import { expect, test, type Page } from '@playwright/test';
import { completeSampleAnswers, sampleAnswers } from '../../lib/mockData';
import { draft, project, seed } from './drafts';

// App shell (issue #17): every route reachable from the nav and step bar, keyboard navigation
// across header, nav and step bar, and the step bar showing real progress.

const mainNav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
const stepBar = (page: Page) => page.getByRole('navigation', { name: 'Assessment steps' });

/** A draft with project details and some answers, as the Pillar screens need one (#20). */
const seedDraft = (page: Page) =>
  seed(page, {
    d1: draft('d1', { project, answers: sampleAnswers }),
    empty: draft('empty'),
    full: draft('full', { project, answers: completeSampleAnswers() }),
  });

test('every main route opens from the main nav', async ({ page }) => {
  await page.goto('/methodology');
  for (const [name, url, heading] of [
    ['Assessments', /\/$/, 'green-building criteria'],
    ['Agency pipeline', /\/pipeline$/, 'Agency pipeline'],
    ['Methodology', /\/methodology$/, 'Methodology and assumptions'],
  ] as const) {
    await mainNav(page).getByRole('link', { name }).click();
    await expect(page).toHaveURL(url);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
    await expect(mainNav(page).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
  }
});

test('every assessment step opens from the step bar', async ({ page }) => {
  await seedDraft(page);
  await page.goto('/assess/project?draft=d1');
  const steps = [
    ['2 · Passive', '/assess/passive', 'Passive architecture'],
    ['3 · Energy', '/assess/energy', 'Energy efficiency'],
    ['4 · Water', '/assess/water', 'Water efficiency'],
    ['5 · Materials', '/assess/materials', 'Sustainable materials'],
    ['6 · Review', '/assess/review', 'Review your answers'],
    ['1 · Project', '/assess/project', 'Project details'],
  ] as const;
  for (const [name, path, heading] of steps) {
    await stepBar(page).getByRole('link', { name: new RegExp(`^${name}`) }).click();
    await expect(page).toHaveURL(new RegExp(`${path}[?]draft=d1$`));
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(stepBar(page).getByRole('link', { name: new RegExp(`^${name}`) })).toHaveAttribute('aria-current', 'step');
  }
});

test('the step bar shows each step’s progress from the draft', async ({ page }) => {
  await seedDraft(page);
  await page.goto('/assess/passive?draft=d1');
  const step = (name: string) => stepBar(page).getByRole('link', { name });
  await expect(step('1 · Project, done')).toHaveClass(/\bdone\b/);
  await expect(step('2 · Passive, partly answered, current step')).toHaveClass(/\bstarted\b/);

  // Answering the last Passive criterion finishes the pillar.
  await page.getByRole('group', { name: 'Roof insulation' }).getByRole('button', { name: /^Yes/ }).click();
  await expect(step('2 · Passive, done, current step')).toHaveClass(/\bdone\b/);

  await page.goto('/assess/review?draft=d1');
  await expect(step('6 · Review, partly answered, current step')).toBeVisible();
  await page.goto('/assess/review?draft=empty');
  await expect(step('1 · Project, not started')).toBeVisible();
  await expect(step('2 · Passive, not started')).toBeVisible();
  await page.goto('/assess/review?draft=full');
  await expect(step('6 · Review, done, current step')).toBeVisible();
});

test('keyboard reaches the skip link, header, nav and step bar in order', async ({ page }) => {
  await seedDraft(page);
  await page.goto('/assess/water?draft=d1');
  const order: string[] = [];
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return (el?.getAttribute('aria-label') ?? el?.textContent ?? '').trim();
    }));
  }
  const at = (text: string) => order.findIndex((t) => t.startsWith(text));
  expect(at('Skip to main content')).toBe(0);
  expect(at('GreenAfford')).toBeGreaterThan(0);
  expect(at('Assessments')).toBeGreaterThan(at('GreenAfford'));
  expect(at('Methodology')).toBeGreaterThan(at('Assessments'));
  expect(at('1 · Project')).toBeGreaterThan(at('Methodology'));
  expect(at('6 · Review')).toBeGreaterThan(at('1 · Project'));

  // Enter on a focused step follows it.
  await page.getByRole('link', { name: /^3 · Energy/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/assess\/energy\?draft=d1$/);

  // The skip link moves focus to the page content.
  await page.goto('/assess/water?draft=d1');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#content')).toBeFocused();
});

test.describe('phone menu', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('opens and closes by keyboard, and Escape returns focus to Menu', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Menu' });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await expect(mainNav(page).getByRole('link', { name: 'Assessments' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });
});
