import { expect, test, type Locator, type Page } from '@playwright/test';
import { currentCriteriaSet } from '../../config/criteria';
import { messages } from '../../lib/i18n';
import { storedDraft } from './drafts';

// The full assessment by keyboard only (issue #26): Tab, Shift+Tab, typing, Space and Enter.
// No clicks. Every control is reached by tabbing to it, which also shows it is in the tab order.

const set = currentCriteriaSet;

/** Presses Tab until `target` has focus. Fails if it isn't reached within `max` presses. */
async function tabTo(page: Page, target: Locator, max = 80) {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Not reached by Tab in ${max} presses: ${target}`);
}

/** Picks a select option by keyboard: focus, then type the start of its label. */
async function chooseOption(page: Page, label: string, typed: string) {
  const select = page.getByLabel(label, { exact: true });
  await tabTo(page, select);
  await page.keyboard.type(typed);
}

test('a full assessment can be completed by keyboard only', async ({ page }) => {
  const f = messages.projectForm;

  // Home: start a new assessment.
  await page.goto('/');
  await tabTo(page, page.getByRole('button', { name: 'Start new assessment' }).first());
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: f.title })).toBeVisible();
  const id = new URL(page.url()).searchParams.get('draft')!;

  // Project details.
  await tabTo(page, page.getByLabel(f.name, { exact: true }));
  await page.keyboard.type('Residensi Keyboard');
  await chooseOption(page, f.agency, 'PR1');
  await chooseOption(page, f.state, 'Sel');
  await tabTo(page, page.getByLabel(f.units, { exact: true }));
  await page.keyboard.type('480');
  await chooseOption(page, f.unitType, 'Apa');
  await tabTo(page, page.getByLabel(f.floorArea, { exact: true }));
  await page.keyboard.type('85');
  await tabTo(page, page.getByRole('button', { name: `Next: ${set.pillars[0].name}` }));
  await page.keyboard.press('Enter');

  // Each pillar: answer every criterion with its last option, then Next.
  for (const [i, pillar] of set.pillars.entries()) {
    await expect(page.getByRole('heading', { level: 1, name: pillar.name })).toBeVisible();
    for (const c of set.criteria.filter((x) => x.pillar === pillar.id)) {
      if (c.input.kind === 'number') {
        await tabTo(page, page.getByLabel(c.title));
        await page.keyboard.type(String(c.input.bands[c.input.bands.length - 1].min));
        continue;
      }
      const group = page.getByRole('group', { name: c.title });
      const last = c.input.kind === 'boolean' ? group.getByRole('button', { name: /^Yes/ }) : group.getByRole('button').last();
      await tabTo(page, last);
      await page.keyboard.press('Space');
      await expect(last).toHaveAttribute('aria-pressed', 'true');
    }
    const next = i + 1 < set.pillars.length ? `Next: ${set.pillars[i + 1].name}` : 'Next: Review answers';
    await tabTo(page, page.getByRole('link', { name: next }));
    await page.keyboard.press('Enter');
  }

  // Review: nothing left to answer, then results.
  await expect(page.getByRole('heading', { level: 1, name: 'Review your answers' })).toBeVisible();
  await expect(page.getByText(`All ${set.criteria.length} criteria answered`)).toBeVisible();
  await tabTo(page, page.getByRole('link', { name: messages.review.seeResults }));
  await page.keyboard.press('Enter');

  // Scorecard, then the Impact estimate.
  await expect(page).toHaveURL(new RegExp(`/results\\?draft=${id}$`));
  await expect(page.getByText(`All ${set.criteria.length} criteria answered.`)).toBeVisible();
  await tabTo(page, page.getByRole('link', { name: messages.scorecard.nextImpact }));
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/results/impact\\?draft=${id}$`));
  await tabTo(page, page.getByRole('button', { name: messages.impact.project }));
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: messages.impact.project })).toHaveAttribute('aria-pressed', 'true');

  // Everything typed and chosen by keyboard was saved to the draft.
  const saved = await storedDraft(page, id);
  expect(saved.project).toMatchObject({ name: 'Residensi Keyboard', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', floorAreaM2: 85 });
  expect(Object.keys(saved.answers)).toHaveLength(set.criteria.length);
});

test('Shift+Tab moves back through the same controls', async ({ page }) => {
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Start new assessment' }).first();
  await tabTo(page, start);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(start).toBeFocused();
});
