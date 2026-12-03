import { expect, test } from '@playwright/test';

// The full flow (issues #2, #26): Home, Project details, every pillar, Review, then each
// Results screen, with no Content Security Policy violations on the way.

test('home → start an assessment → answer every pillar → review → every results screen', async ({ page }) => {
  const cspViolations: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && /Content Security Policy/i.test(msg.text())) cspViolations.push(msg.text());
  });

  const response = await page.goto('/');
  expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");
  await expect(page.getByRole('heading', { level: 1 })).toContainText('green-building criteria');

  await page.getByRole('button', { name: 'Start new assessment' }).first().click();
  await expect(page).toHaveURL(/\/assess\/project\?draft=/);
  await expect(page.getByRole('heading', { level: 1, name: 'Project details' })).toBeVisible();

  await page.getByLabel('Project name').fill('Residensi Block A');
  await page.getByLabel('Agency').selectOption('PR1MA');
  await page.getByLabel('State').selectOption('Selangor');
  await page.getByLabel('Number of units').fill('480');
  await page.getByLabel('Main unit type').selectOption('apartment');
  await page.getByLabel('Typical floor area (m²)').fill('85');
  await page.getByRole('button', { name: 'Next: Passive architecture' }).click();
  await expect(page).toHaveURL(/\/assess\/passive\?draft=/);

  // One answer in each pillar, then on to the next.
  const steps = [
    { pillar: 'Passive architecture', next: 'Next: Energy efficiency' },
    { pillar: 'Energy efficiency', next: 'Next: Water efficiency' },
    { pillar: 'Water efficiency', next: 'Next: Sustainable materials' },
    { pillar: 'Sustainable materials', next: 'Next: Review answers' },
  ];
  for (const { pillar, next } of steps) {
    await expect(page.getByRole('heading', { level: 1, name: pillar })).toBeVisible();
    const answer = page.getByRole('main').getByRole('group').first().getByRole('button').last();
    await answer.click();
    await expect(answer).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Saved in this browser')).toBeVisible();
    await page.getByRole('link', { name: next }).click();
  }

  await expect(page.getByRole('heading', { level: 1, name: 'Review your answers' })).toBeVisible();
  await page.getByRole('link', { name: 'See results' }).click();

  await expect(page).toHaveURL(/\/results\?draft=/);
  await expect(page.getByRole('heading', { level: 1, name: 'Pre-screening results' })).toBeVisible();
  await expect(page.getByText('Indicative pre-screening only. This is not a GBI Malaysia or GreenRE rating.')).toBeVisible();

  await page.getByRole('link', { name: /^Show all \d+ criteria$/ }).click();
  await expect(page).toHaveURL(/\/results\/criteria\?draft=/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('link', { name: '← Scorecard' }).click();

  await page.getByRole('link', { name: 'Next: Impact estimate' }).click();
  await expect(page).toHaveURL(/\/results\/impact\?draft=/);
  await expect(page.getByRole('heading', { level: 2, name: 'Estimated yearly savings' })).toBeVisible();
  await page.getByRole('button', { name: 'Whole project' }).click();
  await expect(page.getByText('per year, 480 units').first()).toBeVisible();

  expect(cspViolations).toEqual([]);
});
