import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { currentFactorSet } from '../../config/factors';
import { messages } from '../../lib/i18n';
import { sampleAnswers } from '../../lib/mockData';
import { buildResult, formatImpact, impactFigures, type ImpactScope } from '../../lib/results';
import type { Assessment, ImpactResult } from '../../lib/schema';
import { draft, project, seed } from './drafts';

// The Impact estimate with a real draft (issue #23): every figure from the estimate (#11) for
// both scopes, the assumptions from the factors used, and the warning from factor status.

const withProject = draft('d1', { project, answers: sampleAnswers }) as Assessment;
const locale = messages.meta.locale;
const t = messages.impact;

function impactOf(a: Assessment): ImpactResult {
  const outcome = buildResult(a);
  if (!outcome.ok || !outcome.result.impact) throw new Error('expected an impact estimate');
  return outcome.result.impact;
}

const names = { electricity: t.electricity, bill: t.bill, cost: t.cost, carbon: t.carbon, water: t.water };
const card = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

async function expectFigures(page: Page, impact: ImpactResult, scope: ImpactScope) {
  for (const f of impactFigures(impact, scope)) {
    const c = card(page, names[f.id]);
    await expect(c).toContainText(formatImpact(f.range.central, f.unit, locale));
    await expect(c).toContainText(`Range ${formatImpact(f.range.low, f.unit, locale)} to ${formatImpact(f.range.high, f.unit, locale)}`);
  }
}

test('the five figures come from the estimate, per household and for the whole project', async ({ page }) => {
  await seed(page, { d1: withProject });
  await page.goto('/results/impact?draft=d1');
  const impact = impactOf(withProject);
  const scope = page.getByRole('group', { name: 'Show results for' });

  await expect(page.getByRole('heading', { level: 1, name: 'Pre-screening results' })).toBeVisible();
  await expect(scope.getByRole('button', { name: 'Per household' })).toHaveAttribute('aria-pressed', 'true');
  await expectFigures(page, impact, 'household');
  await expect(card(page, t.bill)).toContainText('electricity and water, per year');

  await scope.getByRole('button', { name: 'Whole project' }).click();
  await expect(scope.getByRole('button', { name: 'Whole project' })).toHaveAttribute('aria-pressed', 'true');
  await expectFigures(page, impact, 'project');
  await expect(card(page, t.electricity)).toContainText('per year, 480 units');
});

test('the assumptions list every factor used, with its value, source and status', async ({ page }) => {
  await seed(page, { d1: withProject });
  await page.goto('/results/impact?draft=d1');
  const impact = impactOf(withProject);
  const rows = page.getByRole('region', { name: 'Assumptions' }).locator('tbody tr');
  await expect(rows).toHaveCount(impact.factorsUsed.length);
  for (const [i, f] of impact.factorsUsed.entries()) {
    await expect(rows.nth(i)).toContainText(f.name);
    await expect(rows.nth(i)).toContainText(f.valueText);
    if (!f.source) await expect(rows.nth(i)).toContainText('Not sourced yet');
  }
});

test('the warning shows while factors are not Confirmed', async ({ page }) => {
  await seed(page, { d1: withProject });
  await page.goto('/results/impact?draft=d1');
  const impact = impactOf(withProject);
  // Every factor in the current set is still to source (#8), so the warning must show.
  expect(impact.hasUnconfirmedFactors).toBe(true);
  await expect(page.getByText(t.unsourcedTitle)).toBeVisible();
  await expect(page.getByRole('link', { name: 'See the factor register' })).toHaveAttribute('href', '/methodology#factors');
});

test('missing project details stop the estimate and link to Project details', async ({ page }) => {
  const noState = draft('d1', { project: { name: 'Residensi Block A', agency: 'PR1MA', unitType: 'apartment' }, answers: sampleAnswers });
  await seed(page, { d1: noState });
  await page.goto('/results/impact?draft=d1');
  await expect(page.getByText('Impact can’t be estimated yet')).toBeVisible();
  await expect(page.getByText('Add these project details: State, Number of units.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Add project details' })).toHaveAttribute('href', '/assess/project?draft=d1');
  await expect(page.getByText('No estimate yet')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Show results for' })).toHaveCount(0);
  await expect(page.getByText(t.unsourcedTitle)).toHaveCount(0);
});

test('the header keeps the draft, and the export records the factor set', async ({ page }) => {
  await seed(page, { d1: withProject });
  await page.goto('/results/impact?draft=d1');
  const tabs = page.getByRole('navigation', { name: 'Results views' });
  await expect(tabs.getByRole('link', { name: 'Impact estimate' })).toHaveAttribute('aria-current', 'page');
  await expect(tabs.getByRole('link', { name: 'Scorecard' })).toHaveAttribute('href', '/results?draft=d1');
  await expect(page.getByRole('link', { name: 'Edit answers' })).toHaveAttribute('href', '/assess/review?draft=d1');
  await expect(page.getByRole('link', { name: 'See where to gain points' })).toHaveAttribute('href', '/results?draft=d1');
  await expect(page.getByText(`Factor set ${currentFactorSet.version}`)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export JSON' }).click()]);
  const file = JSON.parse(await readFile(await download.path(), 'utf8'));
  expect(file.factorSetVersion).toBe(currentFactorSet.version);
  expect(file.assessment.answers).toEqual(sampleAnswers);
});

test('a missing draft or no draft says so and links to Assessments', async ({ page }) => {
  await page.goto('/results/impact?draft=nope');
  await expect(page.getByRole('heading', { level: 1, name: 'Impact estimate' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
  await page.goto('/results/impact');
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
});
