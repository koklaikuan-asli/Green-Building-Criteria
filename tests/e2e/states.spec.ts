import { expect, test } from '@playwright/test';
import { screenStates } from '../../lib/mockStates';
import { draft, project, seed } from './drafts';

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

test('skip link is the first tab stop and jumps past the header', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/review?draft=d1');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: /^1 · Project/ })).toBeFocused();
});

test('keyboard focus stays on the filter after "Show all agencies"', async ({ page }) => {
  await page.goto('/pipeline?state=no-projects');
  await page.getByRole('button', { name: 'Show all agencies' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'All agencies' })).toBeFocused();
  await expect(page.locator('tbody tr')).toHaveCount(8);
});

// Confirm dialogs (issue #5) are tested with real drafts: Home's delete dialog and the import
// flow in home.spec.ts (#18), Project details' discard and leave dialogs in project.spec.ts (#19).

test('Scorecard links to every criterion', async ({ page }) => {
  await page.goto('/results');
  await page.getByRole('link', { name: 'Show all 19 criteria' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'All 19 criteria' })).toBeVisible();
  await expect(page.locator('table.data tbody tr')).toHaveCount(19);
  await expect(page.locator('table.data .pill-amber')).toHaveCount(4);
});
