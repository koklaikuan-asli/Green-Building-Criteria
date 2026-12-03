import { expect, test } from '@playwright/test';

test('home → start an assessment → reach results', async ({ page }) => {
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

  await page.getByRole('group', { name: 'Roof insulation' }).getByRole('button', { name: /^Yes/ }).click();
  await page.getByRole('link', { name: 'Next: Energy efficiency' }).click();
  await page.getByRole('link', { name: 'Next: Water efficiency' }).click();
  await page.getByRole('link', { name: 'Next: Sustainable materials' }).click();
  await page.getByRole('link', { name: 'Next: Review answers' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Review your answers' })).toBeVisible();

  await page.getByRole('link', { name: 'See results' }).click();
  await expect(page).toHaveURL(/\/results\?draft=/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  expect(cspViolations).toEqual([]);
});
