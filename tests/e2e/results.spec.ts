import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { currentCriteriaSet as set } from '../../config/criteria';
import { currentFactorSet } from '../../config/factors';
import { completeSampleAnswers, sampleAnswers } from '../../lib/mockData';
import { buildResult } from '../../lib/results';
import type { Assessment } from '../../lib/schema';
import { draft, project, seed } from './drafts';

// The Scorecard and All criteria with a real draft (issue #22): every number from the result
// (#13), versions on the page and in the export.

const withGaps = draft('d1', { project, answers: sampleAnswers }) as Assessment;
const resultOf = (a: Assessment) => {
  const outcome = buildResult(a);
  if (!outcome.ok) throw new Error(outcome.problem);
  return outcome.result;
};
const overallCard = (page: Page) => page.locator('section').filter({ hasText: 'Overall score' }).first();

test('the overall score, band and pillar scores come from the result', async ({ page }) => {
  await seed(page, { d1: withGaps });
  await page.goto('/results?draft=d1');
  const r = resultOf(withGaps);
  const band = set.bands.find((b) => b.id === r.score.band)!;

  await expect(page.getByRole('heading', { level: 1, name: 'Pre-screening results' })).toBeVisible();
  await expect(overallCard(page).getByText(`${Math.round(r.score.overallPct)}%`, { exact: true })).toBeVisible();
  await expect(overallCard(page).getByText(band.label, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('img', { name: `Score bands: ${Math.round(r.score.overallPct)}%, ${band.label}` })).toBeVisible();

  for (const [i, p] of set.pillars.entries()) {
    const s = r.score.pillars[i];
    const row = page.locator('.split-main .stack').filter({ hasText: p.name });
    await expect(row).toContainText(`${s.earned} of ${s.available} pts · ${Math.round(s.pct)}%`);
    await expect(row.getByRole('progressbar', { name: p.name })).toHaveAttribute('aria-valuenow', String(Math.round(s.pct)));
  }
});

test('gaps say how many and how much they could add', async ({ page }) => {
  await seed(page, { d1: withGaps });
  await page.goto('/results?draft=d1');
  const r = resultOf(withGaps);
  const n = r.score.unanswered.length;
  const gain = r.score.gains.filter((g) => r.score.unanswered.includes(g.criterionId)).reduce((s, g) => s + g.overallGain, 0);
  await expect(page.getByText(`${n} of 19 criteria not answered, so this score may be too low`)).toBeVisible();
  await expect(page.getByText(`can raise the overall score by up to ${Math.round(gain)} points`)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Answer the missing criteria' })).toHaveAttribute('href', '/assess/review?draft=d1');
});

test('where to gain points lists the largest gains from the result', async ({ page }) => {
  await seed(page, { d1: withGaps });
  await page.goto('/results?draft=d1');
  const r = resultOf(withGaps);
  const table = page.getByRole('region', { name: 'Where to gain points' }).getByRole('table');
  const rows = table.locator('tbody tr');
  const top = r.score.gains.slice(0, 5);
  await expect(rows).toHaveCount(top.length);
  for (const [i, g] of top.entries()) {
    await expect(rows.nth(i)).toContainText(g.criterionId);
    await expect(rows.nth(i)).toContainText(`+${g.overallGain.toFixed(1)} pts`);
  }
});

test('a complete draft has no gap warning', async ({ page }) => {
  const full = draft('d1', { project, answers: completeSampleAnswers() }) as Assessment;
  await seed(page, { d1: full });
  await page.goto('/results?draft=d1');
  await expect(page.getByText('All 19 criteria answered.')).toBeVisible();
  await expect(page.getByText(/criteria not answered, so this score may be too low/)).toHaveCount(0);
});

test('the disclaimer and versions are shown, and the export records both versions', async ({ page }) => {
  await seed(page, { d1: withGaps });
  await page.goto('/results?draft=d1');
  await expect(page.getByText('Indicative pre-screening only. This is not a GBI Malaysia or GreenRE rating.')).toBeVisible();
  const draftSuffix = set.status === 'draft' ? ' (draft)' : '';
  await expect(page.getByText(`Criteria set ${set.version}${draftSuffix} · factor set ${currentFactorSet.version}`)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()]);
  const file = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(file.factorSetVersion).toBe(currentFactorSet.version);
  expect(file.assessment.criteriaSetVersion).toBe(set.version);
  expect(file.assessment.answers).toEqual(sampleAnswers);
});

test('the header, tabs and links keep the draft', async ({ page }) => {
  await seed(page, { d1: withGaps });
  await page.goto('/results?draft=d1');
  await expect(page.getByText('Residensi Block A · PR1MA · 480 units · Selangor')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit answers' })).toHaveAttribute('href', '/assess/review?draft=d1');
  const tabs = page.getByRole('navigation', { name: 'Results views' });
  await expect(tabs.getByRole('link', { name: 'Scorecard' })).toHaveAttribute('aria-current', 'page');
  await expect(tabs.getByRole('link', { name: 'Impact estimate' })).toHaveAttribute('href', '/results/impact?draft=d1');
  await expect(page.getByRole('link', { name: 'Next: Impact estimate' })).toHaveAttribute('href', '/results/impact?draft=d1');
});

test('All criteria lists every criterion with its answer, points and gain', async ({ page }) => {
  await seed(page, { d1: withGaps });
  await page.goto('/results?draft=d1');
  await page.getByRole('link', { name: 'Show all 19 criteria' }).click();
  await expect(page).toHaveURL(/\/results\/criteria\?draft=d1$/);
  await expect(page.getByRole('heading', { level: 1, name: 'All 19 criteria' })).toBeVisible();

  const r = resultOf(withGaps);
  await expect(page.locator('table.data tbody tr')).toHaveCount(19);
  await expect(page.locator('table.data .pill-amber')).toHaveCount(r.score.unanswered.length);
  for (const [i, p] of set.pillars.entries()) {
    const s = r.score.pillars[i];
    await expect(page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: p.name }) }))
      .toContainText(`${s.earned} of ${s.available} pts · weight ${Math.round(p.weight * 100)}%`);
  }

  // A select answer shows its option's label; an unanswered criterion links to answer it.
  const pa01 = set.criteria.find((c) => c.id === 'PA-01')!;
  const label = pa01.input.kind === 'select' ? pa01.input.options.find((o) => o.value === sampleAnswers['PA-01'])!.label : '';
  await expect(page.locator('table.data tbody tr').filter({ hasText: 'PA-01' })).toContainText(label);
  const gap = r.score.unanswered[0];
  const gapCriterion = set.criteria.find((c) => c.id === gap)!;
  await expect(page.locator('table.data tbody tr').filter({ hasText: gap }).getByRole('link', { name: `Answer ${gap}` }))
    .toHaveAttribute('href', `/assess/${gapCriterion.pillar}?draft=d1#${gap}`);

  await page.getByRole('link', { name: '← Scorecard' }).click();
  await expect(page).toHaveURL(/\/results\?draft=d1$/);
});

test('a draft from a criteria set this app doesn’t have says results can’t be worked out', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project, criteriaSetVersion: '2099.1' }) });
  await page.goto('/results?draft=d1');
  await expect(page.getByText('Results can’t be worked out for this draft')).toBeVisible();
  await expect(page.getByText(/criteria set 2099\.1/)).toBeVisible();
});

test('a missing draft or no draft says so and links to Assessments', async ({ page }) => {
  await page.goto('/results?draft=nope');
  await expect(page.getByRole('heading', { level: 1, name: 'Pre-screening results' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
  await page.goto('/results/criteria');
  await expect(page.getByRole('heading', { level: 1, name: 'All criteria' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
});
