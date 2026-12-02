import { expect, test } from '@playwright/test';
import { screenStates } from '../../lib/mockStates';

// Every designed state (issue #3) renders with a page title and no console errors.
for (const screen of screenStates) {
  for (const state of screen.states) {
    const url = state.key === 'default' ? screen.path : `${screen.path}?state=${state.key}`;

    test(`${screen.name} · ${state.label}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
      page.on('pageerror', (err) => errors.push(err.message));

      await page.goto(url);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (screen.states.length > 1) {
        await expect(
          page.getByRole('navigation', { name: 'Design states for this screen' }).getByRole('link', { name: state.label, exact: true }),
        ).toHaveAttribute('aria-current', 'true');
      }
      expect(errors).toEqual([]);
    });
  }
}

test('states page links to every state', async ({ page }) => {
  await page.goto('/states');
  const total = screenStates.reduce((n, s) => n + s.states.length, 0);
  await expect(page.getByRole('link', { name: /^Open/ })).toHaveCount(total);
});

test('form errors are tied to their fields', async ({ page }) => {
  await page.goto('/assess/project?state=validation');
  const units = page.getByLabel('Number of units');
  await expect(units).toHaveAttribute('aria-invalid', 'true');
  await expect(units).toHaveAccessibleDescription('Enter a whole number of units from 1 to 20,000');
});

test('skip link is the first tab stop and jumps past the header', async ({ page }) => {
  await page.goto('/assess/project');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '1 · Project' })).toBeFocused();
});

test('keyboard focus stays on the filter after "Show all agencies"', async ({ page }) => {
  await page.goto('/pipeline?state=no-projects');
  await page.getByRole('button', { name: 'Show all agencies' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'All agencies' })).toBeFocused();
  await expect(page.locator('tbody tr')).toHaveCount(8);
});

// Confirm dialogs and the import flow (issue #5).
test('delete dialog is modal, starts on Cancel and closes with Escape', async ({ page }) => {
  await page.goto('/?state=delete-draft');
  const dialog = page.getByRole('dialog', { name: 'Delete “Sample: Residensi Block A”?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription(/can’t be undone/);
  await expect(dialog.getByRole('link', { name: 'Cancel' })).toBeFocused();
  await expect(dialog.getByRole('link', { name: 'Delete draft' })).toHaveClass(/btn-danger/);

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/$/);
  await expect(dialog).toBeHidden();
});

test('leaving with unsaved changes asks first and can stay', async ({ page }) => {
  await page.goto('/assess/project?state=save-failed');
  await page.getByRole('link', { name: 'Cancel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Leave without saving your latest changes?' });
  await expect(dialog.getByRole('link', { name: 'Stay on this page' })).toBeFocused();
  await dialog.getByRole('link', { name: 'Stay on this page' }).click();
  await expect(page).toHaveURL(/state=save-failed$/);
  await expect(dialog).toBeHidden();
});

test('import flow: choose, preview, import', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Import JSON file' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Import JSON file' })).toBeVisible();
  await expect(page.getByLabel('Choose a GACC assessment file (.json)')).toHaveAttribute('accept', '.json,application/json');

  await page.getByRole('link', { name: 'See sample preview' }).click();
  await expect(page.getByRole('heading', { name: 'Sample: Flat Desa Indah' })).toBeVisible();
  await page.getByRole('link', { name: 'Import draft' }).click();
  await expect(page.getByText('Imported “Sample: Flat Desa Indah”')).toBeVisible();
});

test('Scorecard links to every criterion', async ({ page }) => {
  await page.goto('/results');
  await page.getByRole('link', { name: 'Show all 19 criteria' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'All 19 criteria' })).toBeVisible();
  await expect(page.locator('table.data tbody tr')).toHaveCount(19);
  await expect(page.locator('table.data .pill-amber')).toHaveCount(4);
});
