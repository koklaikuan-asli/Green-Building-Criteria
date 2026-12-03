import { expect, test, type Page } from '@playwright/test';
import { draft, project, seed, storedDraft, storedIds } from './drafts';

// Project details with a real draft (issue #19): autosave, validation and Next.

const fill = async (page: Page) => {
  await page.getByLabel('Project name').fill('Residensi Block A');
  await page.getByLabel('Agency').selectOption('PR1MA');
  await page.getByLabel('State').selectOption('Selangor');
  await page.getByLabel('Number of units').fill('480');
  await page.getByLabel('Main unit type').selectOption('apartment');
  await page.getByLabel('Typical floor area (m²)').fill('85');
};

test('entered values are saved and kept after a reload', async ({ page }) => {
  await seed(page, { d1: draft('d1') });
  await page.goto('/assess/project?draft=d1');
  await fill(page);
  await page.getByLabel('Average household size').fill('4.2');
  await expect(page.getByRole('status').filter({ hasText: /^Saved/ })).toBeVisible();
  await expect.poll(async () => (await storedDraft(page, 'd1')).project).toEqual({ ...project, householdSize: 4.2 });

  await page.reload();
  await expect(page.getByLabel('Project name')).toHaveValue('Residensi Block A');
  await expect(page.getByLabel('Agency')).toHaveValue('PR1MA');
  await expect(page.getByLabel('State')).toHaveValue('Selangor');
  await expect(page.getByLabel('Number of units')).toHaveValue('480');
  await expect(page.getByLabel('Main unit type')).toHaveValue('apartment');
  await expect(page.getByLabel('Typical floor area (m²)')).toHaveValue('85');
  await expect(page.getByLabel('Average household size')).toHaveValue('4.2');
});

test('clearing a field removes it from the draft', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/project?draft=d1');
  await page.getByLabel('Number of units').fill('');
  await expect.poll(async () => (await storedDraft(page, 'd1')).project.units).toBeUndefined();
});

test('Next with problems shows a message per field and a summary, and stays', async ({ page }) => {
  await seed(page, { d1: draft('d1') });
  await page.goto('/assess/project?draft=d1');
  await page.getByLabel('Number of units').fill('0');
  await page.getByLabel('Typical floor area (m²)').fill('0');
  await page.getByLabel('Average household size').fill('0');
  await page.getByRole('button', { name: 'Next: Passive architecture' }).click();

  const summary = page.locator('#error-summary');
  await expect(summary).toBeFocused();
  await expect(summary).toContainText('7 details need fixing before you go on');
  await expect(page).toHaveURL(/\/assess\/project\?draft=d1$/);

  for (const [label, message] of [
    ['Project name', 'Enter a project name'],
    ['Agency', 'Choose the agency running the project'],
    ['State', 'Choose the state the project is in'],
    ['Number of units', 'Enter a whole number of units from 1 to 20,000'],
    ['Main unit type', 'Choose the main unit type'],
    ['Typical floor area (m²)', 'Enter a floor area from 20 to 300 m²'],
    ['Average household size', 'Enter a household size from 1 to 15'],
  ] as const) {
    // Household size is optional, but 0 is out of range.
    const field = page.getByLabel(label, { exact: true });
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(message);
  }

  // Each summary link jumps to its field.
  await summary.getByRole('link', { name: 'Enter a whole number of units from 1 to 20,000' }).click();
  await expect(page.getByLabel('Number of units')).toBeFocused();

  // Fixing a field clears its message.
  await page.getByLabel('Number of units').fill('480');
  await expect(page.getByLabel('Number of units')).not.toHaveAttribute('aria-invalid', 'true');
});

test('Next goes to Passive architecture with the draft kept', async ({ page }) => {
  await seed(page, { d1: draft('d1') });
  await page.goto('/assess/project?draft=d1');
  await fill(page);
  await page.getByRole('button', { name: 'Next: Passive architecture' }).click();
  await expect(page).toHaveURL(/\/assess\/passive\?draft=d1$/);
  expect((await storedDraft(page, 'd1')).project).toEqual(project);
});

test('the step bar shows this draft’s progress and links to its steps', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/project?draft=d1');
  const bar = page.getByRole('navigation', { name: 'Assessment steps' });
  await expect(bar.getByRole('link', { name: '1 · Project, done, current step' })).toHaveAttribute('href', '/assess/project?draft=d1');
  await expect(bar.getByRole('link', { name: /^2 · Passive/ })).toHaveAttribute('href', '/assess/passive?draft=d1');
});

test('Cancel on a new draft can keep editing, keep it, or discard it', async ({ page }) => {
  await seed(page, { d1: draft('d1'), d2: draft('d2') });
  await page.goto('/assess/project?draft=d1&new=1');
  await page.getByRole('button', { name: 'Cancel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Discard this new assessment?' });
  await expect(dialog.getByRole('button', { name: 'Keep editing' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(dialog).toBeHidden();

  await page.getByLabel('Project name').fill('Keep me');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await dialog.getByRole('button', { name: 'Keep as a draft' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await storedDraft(page, 'd1')).project).toEqual({ name: 'Keep me' });

  await page.goto('/assess/project?draft=d2&new=1');
  await page.getByLabel('Project name').fill('Gone');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await dialog.getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await storedIds(page)).toEqual(['d1']);
});

test('Cancel on an existing draft saves and goes to Assessments', async ({ page }) => {
  await seed(page, { d1: draft('d1') });
  await page.goto('/assess/project?draft=d1');
  await page.getByLabel('Project name').fill('Saved on cancel');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect((await storedDraft(page, 'd1')).project).toEqual({ name: 'Saved on cancel' });
});

test('when saving fails it says so, and leaving asks first', async ({ page }) => {
  await seed(page, { d1: draft('d1') });
  await page.goto('/assess/project?draft=d1');
  await expect(page.getByLabel('Project name')).toBeVisible();
  // Storage fills up after the draft has loaded.
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await page.getByLabel('Project name').fill('Not saved');
  await expect(page.getByText('Your latest changes aren’t saved')).toBeVisible();

  await page.getByRole('button', { name: 'Cancel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Leave without saving your latest changes?' });
  await expect(dialog.getByRole('button', { name: 'Stay on this page' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Stay on this page' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/assess\/project\?draft=d1$/);

  // Next doesn't move on while the draft isn't saved.
  await page.getByLabel('Agency').selectOption('PR1MA');
  await page.getByLabel('State').selectOption('Selangor');
  await page.getByLabel('Number of units').fill('480');
  await page.getByLabel('Main unit type').selectOption('apartment');
  await page.getByLabel('Typical floor area (m²)').fill('85');
  await page.getByRole('button', { name: 'Next: Passive architecture' }).click();
  await expect(page).toHaveURL(/\/assess\/project\?draft=d1$/);
});

test('a missing draft or no draft says so and links to Assessments', async ({ page }) => {
  await page.goto('/assess/project?draft=nope');
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
  await page.goto('/assess/project');
  await expect(page.getByRole('link', { name: 'Go to Assessments' })).toBeVisible();
});
