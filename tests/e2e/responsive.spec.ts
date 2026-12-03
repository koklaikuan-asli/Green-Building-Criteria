import { expect, test } from '@playwright/test';
import { screenStates } from '../../lib/mockStates';
import { sampleAnswers } from '../../lib/mockData';
import { draft, project, seed } from './drafts';

// Phone and tablet layouts (issue #4): no sideways page scroll, touch targets at least 44px.
// Every designed state, plus the screens built on real data (#18–#25) and the ones #26 added:
// the states list and a draft that can't be opened. d1 is a new draft; d2 has project
// details and some answers.
const pages: { name: string; url: string; seed?: true; submit?: true }[] = [
  ...screenStates.flatMap((screen) =>
    screen.states.map((state) => ({
      name: `${screen.name} · ${state.label}`,
      url: state.key === 'default' ? screen.path : `${screen.path}?state=${state.key}`,
    })),
  ),
  { name: 'Home', url: '/' },
  { name: 'Import JSON file', url: '/import' },
  { name: 'Project details', url: '/assess/project?draft=d1', seed: true },
  { name: 'Project details · Validation errors', url: '/assess/project?draft=d1', seed: true, submit: true },
  { name: 'Passive architecture', url: '/assess/passive?draft=d1', seed: true },
  { name: 'Energy efficiency', url: '/assess/energy?draft=d1', seed: true },
  { name: 'Water efficiency', url: '/assess/water?draft=d1', seed: true },
  { name: 'Sustainable materials', url: '/assess/materials?draft=d1', seed: true },
  { name: 'Review · Gaps', url: '/assess/review?draft=d2', seed: true },
  { name: 'Review · Nothing answered, project details missing', url: '/assess/review?draft=d1', seed: true },
  { name: 'Scorecard', url: '/results?draft=d2', seed: true },
  { name: 'All criteria', url: '/results/criteria?draft=d2', seed: true },
  { name: 'Impact estimate', url: '/results/impact?draft=d2', seed: true },
  { name: 'Impact estimate · Project details missing', url: '/results/impact?draft=d1', seed: true },
  { name: 'Methodology', url: '/methodology' },
  { name: 'Screen states', url: '/states' },
  { name: 'Scorecard · Can’t open', url: '/results?draft=missing' },
  { name: 'Project details · Can’t open', url: '/assess/project?draft=missing' },
];

const viewports = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
];

for (const vp of viewports) {
  test.describe(`${vp.name} ${vp.width}px`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const { name, url, seed: withDraft, submit } of pages) {
      test(name, async ({ page }) => {
        if (withDraft) await seed(page, { d1: draft('d1'), d2: draft('d2', { project, answers: sampleAnswers }) });
        await page.goto(url);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (submit) {
          await page.getByRole('button', { name: /^Next/ }).click();
          await expect(page.getByText(/details need fixing/)).toBeVisible();
        }

        const { overflow, small } = await page.evaluate(() => {
          const root = document.documentElement;
          const tooSmall: string[] = [];
          for (const el of Array.from(document.querySelectorAll<HTMLElement>('a, button, input, select, textarea'))) {
            // Exempt: the mockup's design-review bars, and links inside a sentence (WCAG 2.5.8 inline exception).
            if (el.closest('.mockbar, .statebar')) continue;
            if (el.tagName === 'A' && el.closest('p')) continue;
            const box = el.getBoundingClientRect();
            if (box.width === 0 || box.height === 0 || box.bottom < 0) continue; // hidden, or the off-screen skip link
            if (box.width < 44 || box.height < 44) {
              tooSmall.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(box.width)}×${Math.round(box.height)}`);
            }
          }
          return { overflow: root.scrollWidth - root.clientWidth, small: tooSmall };
        });

        expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(0);
        expect(small, 'touch targets under 44px').toEqual([]);
      });
    }
  });
}

test.describe('main menu', () => {
  test('collapses behind a Menu button on phones', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Menu' });
    const pipeline = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Agency pipeline' });

    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(pipeline).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(pipeline).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(pipeline).toBeHidden();

    await toggle.click();
    await pipeline.click();
    await expect(page).toHaveURL(/\/pipeline$/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('is always shown on tablets', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Agency pipeline' })).toBeVisible();
  });
});

test('wide tables become card lists on phones', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  // Home shows a table only when there are drafts: start one, then come back.
  await page.goto('/');
  await page.getByRole('button', { name: 'Start new assessment' }).first().click();
  await expect(page).toHaveURL(/draft=/);
  await page.goto('/');
  await expect(page.getByRole('list', { name: 'Your draft assessments' })).toBeVisible();
  await expect(page.getByRole('table')).toBeHidden();

  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Your draft assessments' })).toBeHidden();
});
