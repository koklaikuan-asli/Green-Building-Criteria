import { expect, test, type Page } from '@playwright/test';
import { currentCriteriaSet } from '../../config/criteria';
import { sourcesText } from '../../lib/assessment/pillarForm';
import { messages } from '../../lib/i18n';
import { sampleAnswers } from '../../lib/mockData';
import { scoreAssessment } from '../../lib/scoring';
import { draft, project, seed, storedDraft } from './drafts';

// The Pillar screens with a real draft (issue #20): criteria from config, answers saved,
// and the side panel's score from the scoring engine.

const set = currentCriteriaSet;
const group = (page: Page, title: string) => page.getByRole('group', { name: title });

test('every criterion comes from the criteria set, with its source reference', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  let shown = 0;
  for (const pillar of set.pillars) {
    await page.goto(`/assess/${pillar.id}?draft=d1`);
    await expect(page.getByRole('heading', { level: 1, name: pillar.name })).toBeVisible();
    await expect(page.getByText(pillar.intro)).toBeVisible();
    const criteria = set.criteria.filter((c) => c.pillar === pillar.id);
    await expect(page.locator('.criterion-id')).toHaveText(criteria.map((c) => c.id));
    for (const c of criteria) {
      await expect(page.getByRole('heading', { level: 2, name: c.title })).toBeVisible();
      await expect(page.getByText(`Source: ${sourcesText(c.sources, messages.pillarForm.noEquivalent)}`, { exact: true }).first()).toBeVisible();
      if (c.input.kind === 'select') {
        for (const o of c.input.options) await expect(group(page, c.title).getByRole('button', { name: new RegExp(`^${o.label} · `) })).toBeVisible();
      }
    }
    shown += criteria.length;
  }
  expect(shown).toBe(19);
});

test('answers are saved, marked pressed, and kept after a reload', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/passive?draft=d1');
  const roof = group(page, 'Roof insulation');
  await roof.getByRole('button', { name: /^Yes/ }).click();
  await expect(roof.getByRole('button', { name: /^Yes/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(roof.getByRole('button', { name: /^No/ })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await storedDraft(page, 'd1')).answers).toEqual({ 'PA-04': true });

  await page.reload();
  await expect(group(page, 'Roof insulation').getByRole('button', { name: /^Yes/ })).toHaveAttribute('aria-pressed', 'true');

  // Changing an answer replaces it.
  await group(page, 'Roof insulation').getByRole('button', { name: /^No/ }).click();
  await expect.poll(async () => (await storedDraft(page, 'd1')).answers).toEqual({ 'PA-04': false });
});

test('the pillar score and counts match the scoring engine', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project, answers: sampleAnswers }) });
  for (const [i, pillar] of set.pillars.entries()) {
    await page.goto(`/assess/${pillar.id}?draft=d1`);
    const expected = scoreAssessment({ answers: sampleAnswers }, set).pillars[i];
    const panel = page.locator('aside');
    await expect(panel.getByText(`${Math.round(expected.pct)}%`, { exact: true })).toBeVisible();
    await expect(panel.getByText(`${expected.earned} of ${expected.available} points`)).toBeVisible();
    await expect(panel.getByText(`${expected.answeredCount} of ${expected.criteriaCount} criteria answered`)).toBeVisible();
  }

  // Answering updates the score at once.
  await page.goto('/assess/passive?draft=d1');
  await group(page, 'Roof insulation').getByRole('button', { name: /^Yes/ }).click();
  const after = scoreAssessment({ answers: { ...sampleAnswers, 'PA-04': true } }, set).pillars[0];
  await expect(page.locator('aside').getByText(`${Math.round(after.pct)}%`, { exact: true })).toBeVisible();
  await expect(page.locator('aside').getByText(`${after.answeredCount} of ${after.criteriaCount} criteria answered`)).toBeVisible();
});

test('the side panel shows every pillar’s status', async ({ page }) => {
  const energy = set.criteria.filter((c) => c.pillar === 'energy');
  const answers = { 'PA-01': 'fully', ...Object.fromEntries(energy.map((c) => [c.id, c.input.kind === 'select' ? c.input.options[0].value : false])) };
  await seed(page, { d1: draft('d1', { project, answers }) });
  await page.goto('/assess/water?draft=d1');
  const list = page.locator('aside').getByRole('list');
  const passiveCount = set.criteria.filter((c) => c.pillar === 'passive').length;
  await expect(list.getByRole('listitem').filter({ hasText: 'Passive architecture' })).toContainText(`1 of ${passiveCount} answered`);
  await expect(list.getByRole('listitem').filter({ hasText: 'Energy efficiency' })).toContainText('Done');
  await expect(list.getByRole('listitem').filter({ hasText: 'Water efficiency' })).toContainText('Not started');
});

test('Back and Next keep the draft', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/passive?draft=d1');
  await expect(page.getByRole('link', { name: 'Back: Project details' })).toHaveAttribute('href', '/assess/project?draft=d1');
  await page.getByRole('link', { name: 'Next: Energy efficiency' }).click();
  await expect(page).toHaveURL(/\/assess\/energy\?draft=d1$/);
  await expect(page.getByRole('link', { name: 'Back: Passive architecture' })).toHaveAttribute('href', '/assess/passive?draft=d1');
  await page.goto('/assess/materials?draft=d1');
  await expect(page.getByRole('link', { name: 'Next: Review answers' })).toHaveAttribute('href', '/assess/review?draft=d1');
});

test('when saving fails it says so, with Try again and Export JSON', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/passive?draft=d1');
  await expect(group(page, 'Roof insulation')).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await group(page, 'Roof insulation').getByRole('button', { name: /^Yes/ }).click();
  await expect(page.getByText('Your latest answer isn’t saved')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export JSON' })).toBeVisible();
});

test('a missing draft or no draft says so and links to Assessments', async ({ page }) => {
  await page.goto('/assess/energy?draft=nope');
  await expect(page.getByRole('heading', { level: 1, name: 'Energy efficiency' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
  await page.goto('/assess/energy');
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
});
