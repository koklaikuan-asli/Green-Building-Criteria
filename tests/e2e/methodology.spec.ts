import { expect, test } from '@playwright/test';
import { currentCriteriaSet } from '../../config/criteria';
import { allFactors, currentFactorSet } from '../../config/factors';
import { format, messages } from '../../lib/i18n';
import { bandRanges, pillarWeights } from '../../lib/results';

// Methodology and assumptions (issue #24): every table comes from the current criteria set
// (#7) and factor set (#8), not from mock data.

const t = messages.methodology;
const criteria = currentCriteriaSet;
const factors = currentFactorSet;
const suffix = criteria.status === 'draft' ? t.draftSuffix : '';

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/methodology');
  await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible();
});

test('pillar weights and bands come from the criteria set', async ({ page }) => {
  const weights = page.getByRole('table', { name: t.weights });
  const weightRows = weights.locator('tbody tr');
  await expect(weightRows).toHaveCount(criteria.pillars.length);
  for (const [i, w] of pillarWeights(criteria).entries()) {
    await expect(weightRows.nth(i)).toHaveText(`${w.name}${format(t.weight, { pct: w.pct })}${suffix}`);
  }

  const bandRows = page.getByRole('table', { name: t.bands }).locator('tbody tr');
  await expect(bandRows).toHaveCount(criteria.bands.length);
  for (const [i, b] of bandRanges(criteria).entries()) {
    await expect(bandRows.nth(i)).toHaveText(`${b.label}${format(t.range, { from: b.from, to: b.to })}${suffix}`);
  }

  await expect(page.getByText(format(t.scoringStep3, { n: criteria.pillars.length }))).toBeVisible();
});

test('the factor register lists every factor in the factor set', async ({ page }) => {
  const rows = page.locator('#factors table tbody tr');
  const list = allFactors(factors);
  await expect(rows).toHaveCount(list.length);
  for (const [i, f] of list.entries()) {
    await expect(rows.nth(i).locator('td').first()).toHaveText(f.name);
  }
  // Every factor in set 2026.1 is still to source (#8): no placeholder value is shown as real.
  const toSource = list.filter((f) => f.status === 'to-source').length;
  await expect(rows.filter({ hasText: t.notSourced })).toHaveCount(toSource);
  await expect(rows.filter({ hasText: t.toSource })).toHaveCount(toSource);
});

test('versions name both sets and mark drafts', async ({ page }) => {
  const versions = page.locator('#versions');
  const criteriaSet = versions.locator('dd').nth(0);
  const factorSet = versions.locator('dd').nth(1);
  await expect(criteriaSet).toContainText(format(t.criteriaSetValue, { version: criteria.version, n: criteria.criteria.length }));
  await expect(factorSet).toContainText(format(t.factorSetValue, { version: factors.version, n: allFactors(factors).length }));
  // Both sets are drafts for now (#7, #8).
  await expect(criteriaSet.getByText(t.draftBadge, { exact: true })).toBeVisible();
  await expect(factorSet.getByText(t.draftBadge, { exact: true })).toBeVisible();
});

test('has no mockup state switches and no console errors', async ({ page }) => {
  await expect(page.getByRole('navigation', { name: messages.stateBar.nav })).toHaveCount(0);
  expect(errors).toEqual([]);
});
