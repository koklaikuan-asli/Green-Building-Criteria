import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { currentCriteriaSet as set } from '../../config/criteria';
import { completeSampleAnswers, sampleAnswers } from '../../lib/mockData';
import { scoreAssessment } from '../../lib/scoring';
import { draft, project, seed, storedDraft, storedIds } from './drafts';

// Review with a real draft (issue #21): gaps, pillar summary, project details, See results
// and Export.

const seeResults = (page: Page) => page.getByRole('link', { name: 'See results' });

test('the gaps match the draft’s answers, and Answer now opens the criterion', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project, answers: sampleAnswers }) });
  await page.goto('/assess/review?draft=d1');
  const gaps = set.criteria.filter((c) => !Object.hasOwn(sampleAnswers, c.id));
  await expect(page.getByRole('heading', { level: 2, name: `${gaps.length} criteria not answered` })).toBeVisible();
  const answerNow = page.getByRole('link', { name: /^Answer now: / });
  await expect(answerNow).toHaveText(gaps.map(() => 'Answer now'));
  for (const c of gaps) {
    await expect(page.getByRole('link', { name: `Answer now: ${c.id} ${c.title}` })).toHaveAttribute('href', `/assess/${c.pillar}?draft=d1#${c.id}`);
  }

  const first = gaps[0];
  await page.getByRole('link', { name: `Answer now: ${first.id} ${first.title}` }).click();
  await expect(page).toHaveURL(new RegExp(`/assess/${first.pillar}[?]draft=d1#${first.id}$`));
  await expect(page.locator(`[id="${first.id}"]`)).toBeInViewport();
  await expect(page.locator(`[id="${first.id}"]`)).toBeFocused();
});

test('each pillar shows its answered count and the scoring engine’s score', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project, answers: sampleAnswers }) });
  await page.goto('/assess/review?draft=d1');
  const score = scoreAssessment({ answers: sampleAnswers }, set);
  for (const [i, p] of set.pillars.entries()) {
    const row = page.locator('.progress-row').filter({ hasText: p.name });
    const s = score.pillars[i];
    await expect(row).toContainText(`${s.answeredCount} of ${s.criteriaCount} answered`);
    await expect(row).toContainText(`${Math.round(s.pct)}%`);
    await expect(row.getByRole('link', { name: `Edit ${p.name}` })).toHaveAttribute('href', `/assess/${p.id}?draft=d1`);
  }
  await expect(page.getByText(`${19 - score.unanswered.length} of 19`, { exact: true })).toBeVisible();
  await expect(page.getByText(`Answered against criteria set ${set.version}`)).toBeVisible();
});

test('results can be seen with gaps', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project, answers: { 'PA-04': true } }) });
  await page.goto('/assess/review?draft=d1');
  await expect(seeResults(page)).toHaveAttribute('href', '/results?draft=d1');
  await expect(seeResults(page)).not.toHaveAttribute('aria-disabled', 'true');
  await seeResults(page).click();
  await expect(page).toHaveURL(/\/results\?draft=d1$/);
});

test('every criterion answered says so', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project, answers: completeSampleAnswers() }) });
  await page.goto('/assess/review?draft=d1');
  await expect(page.getByText('All 19 criteria answered')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Answer now/ })).toHaveCount(0);
});

test('nothing answered points to the first pillar', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/review?draft=d1');
  await expect(page.getByText('No criteria answered yet')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start with Passive architecture' })).toHaveAttribute('href', '/assess/passive?draft=d1');
});

test('missing project details are marked and stop See results', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project: { name: 'Residensi Block A', agency: 'PR1MA', units: 0 }, answers: sampleAnswers }) });
  await page.goto('/assess/review?draft=d1');
  await expect(page.getByText('Results can’t be worked out yet: 4 project details are missing or need fixing')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Add project details' })).toHaveAttribute('href', '/assess/project?draft=d1');

  const facts = page.locator('dl.facts');
  await expect(facts.locator('div').filter({ hasText: /^State/ })).toContainText('Missing');
  await expect(facts.locator('div').filter({ hasText: /^Units/ })).toContainText('0 Needs fixing');
  await expect(facts.locator('div').filter({ hasText: /^Agency/ })).toContainText('PR1MA');
  await expect(facts.locator('div').filter({ hasText: /^Stage/ })).toContainText('–');

  const blocked = page.getByRole('link', { name: 'See results' });
  await expect(blocked).toHaveAttribute('aria-disabled', 'true');
  await expect(blocked).not.toHaveAttribute('href');
  await expect(blocked).toHaveAccessibleDescription('Add the missing project details first.');
});

test('Export downloads a file that imports back cleanly', async ({ page }) => {
  const original = draft('d1', { project, answers: sampleAnswers });
  await seed(page, { d1: original });
  await page.goto('/assess/review?draft=d1');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export answers as JSON' }).click()]);
  expect(download.suggestedFilename()).toMatch(/\.json$/);
  const text = await readFile(await download.path(), 'utf8');

  // Import it into a browser where it isn't saved yet.
  await page.evaluate(() => localStorage.clear());
  expect(await storedIds(page)).toEqual([]);
  await page.goto('/import');
  await page.getByLabel('Choose a GACC assessment file (.json)').setInputFiles({ name: download.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.from(text) });
  await page.getByRole('button', { name: 'Import draft' }).click();
  await expect(page).toHaveURL(/\/\?imported=d1$/);
  const imported = await storedDraft(page, 'd1');
  expect(imported.project).toEqual(original.project);
  expect(imported.answers).toEqual(original.answers);
  expect(imported.criteriaSetVersion).toBe(original.criteriaSetVersion);
});

test('a missing draft or no draft says so and links to Assessments', async ({ page }) => {
  await page.goto('/assess/review?draft=nope');
  await expect(page.getByRole('heading', { level: 1, name: 'Review your answers' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
});
