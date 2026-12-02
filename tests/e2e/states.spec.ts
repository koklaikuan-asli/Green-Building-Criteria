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
          page.getByRole('navigation', { name: 'Design states for this screen' }).getByRole('link', { name: state.label }),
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
