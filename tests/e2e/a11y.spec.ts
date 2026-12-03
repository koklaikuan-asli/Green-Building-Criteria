import { expect, test, type Page } from '@playwright/test';
import { messages } from '../../lib/i18n';
import { sampleAnswers } from '../../lib/mockData';
import { axeFindings } from './axe';
import { draft, project, seed } from './drafts';

// Accessibility (issue #26, WCAG 2.1 AA, ARCHITECTURE.md §8). An axe scan of every screen and
// the states that change it (dialogs, errors, empty states), at desktop and phone widths, then
// checks of the accessibility tree for forms, answer buttons, tables and charts. These stand
// in for a screen reader pass: no NVDA or VoiceOver run is part of this suite.

/** d1 is new; d2 has project details and the sample answers; bad is damaged data. */
const drafts = { d1: draft('d1'), d2: draft('d2', { project, answers: sampleAnswers }), bad: '{not json' };

interface Screen {
  name: string;
  url: string;
  /** Puts the page in the state to scan, after it has loaded. */
  act?: (page: Page) => Promise<void>;
}

const screens: Screen[] = [
  { name: 'Home', url: '/' },
  {
    name: 'Home · delete dialog',
    url: '/',
    act: async (page) => {
      await page.getByRole('button', { name: /^Delete/ }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  { name: 'Import', url: '/import' },
  {
    name: 'Import · wrong file type',
    url: '/import',
    act: async (page) => {
      await page.getByLabel(messages.importFlow.picker).setInputFiles({ name: 'site-photos.zip', mimeType: 'application/zip', buffer: Buffer.from('PK') });
      await expect(page.getByText('“site-photos.zip” isn’t an assessment file')).toBeVisible();
    },
  },
  { name: 'Your data', url: '/your-data' },
  { name: 'Screen states', url: '/states' },
  { name: 'Methodology', url: '/methodology' },
  { name: 'Agency pipeline', url: '/pipeline' },
  { name: 'Agency pipeline · No projects', url: '/pipeline?state=no-projects' },
  { name: 'Project details', url: '/assess/project?draft=d1' },
  {
    name: 'Project details · validation errors',
    url: '/assess/project?draft=d1',
    act: async (page) => {
      await page.getByRole('button', { name: /^Next/ }).click();
      await expect(page.getByText(/details need fixing/)).toBeVisible();
    },
  },
  {
    name: 'Project details · discard dialog',
    url: '/assess/project?draft=d1&new=1',
    act: async (page) => {
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  { name: 'Project details · damaged draft', url: '/assess/project?draft=bad' },
  { name: 'Passive architecture', url: '/assess/passive?draft=d2' },
  { name: 'Energy efficiency', url: '/assess/energy?draft=d2' },
  { name: 'Water efficiency', url: '/assess/water?draft=d1' },
  { name: 'Sustainable materials', url: '/assess/materials?draft=d2' },
  { name: 'Review · gaps', url: '/assess/review?draft=d2' },
  { name: 'Review · details missing', url: '/assess/review?draft=d1' },
  { name: 'Scorecard', url: '/results?draft=d2' },
  { name: 'Scorecard · no draft', url: '/results?draft=missing' },
  { name: 'All criteria', url: '/results/criteria?draft=d2' },
  { name: 'Impact estimate', url: '/results/impact?draft=d2' },
  { name: 'Impact estimate · details missing', url: '/results/impact?draft=d1' },
];

for (const width of [1280, 375]) {
  test.describe(`axe at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const s of screens) {
      test(s.name, async ({ page }) => {
        await seed(page, drafts);
        await page.goto(s.url);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await s.act?.(page);
        expect(await axeFindings(page)).toEqual([]);
      });
    }
  });
}

test('a Pillar screen with saving failed and the leave dialog open passes axe', async ({ page }) => {
  await seed(page, drafts);
  await page.goto('/assess/passive?draft=d2');
  await expect(page.getByRole('group', { name: 'Roof insulation' })).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  await page.getByRole('group', { name: 'Roof insulation' }).getByRole('button', { name: /^No/ }).click();
  await expect(page.getByText(messages.saveStatus.failed)).toBeVisible();
  expect(await axeFindings(page)).toEqual([]);
  await page.getByRole('link', { name: /^Next/ }).click();
  await expect(page.getByRole('dialog', { name: messages.draftScreen.leaveTitle })).toBeVisible();
  expect(await axeFindings(page)).toEqual([]);
});

// What a screen reader announces, read from the accessibility tree.

test('form fields have labels, and an invalid field says why', async ({ page }) => {
  await seed(page, drafts);
  await page.goto('/assess/project?draft=d1');
  const t = messages.projectForm;
  for (const label of [t.name, t.agency, t.state, t.units, t.unitType, t.floorArea, t.householdSize, t.stage]) {
    await expect(page.getByLabel(label, { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: /^Next/ }).click();
  const name = page.getByLabel(t.name, { exact: true });
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAccessibleDescription(/Enter a project name/);
});

test('answer buttons sit in a group named by the criterion and say which is chosen', async ({ page }) => {
  await seed(page, drafts);
  await page.goto('/assess/passive?draft=d2');
  const groups = page.getByRole('main').getByRole('group');
  await expect(groups.first()).toBeVisible();
  for (const group of await groups.all()) {
    await expect(group).toHaveAccessibleName(/\S/);
    const buttons = group.getByRole('button');
    for (const b of await buttons.all()) await expect(b).toHaveAttribute('aria-pressed', /^(true|false)$/);
  }
  // PA-01 (Building orientation) is answered "Fully" in the sample: that button alone is pressed.
  const orientation = page.getByRole('group', { name: 'Building orientation' });
  await expect(orientation.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(orientation.getByRole('button', { name: /^Fully/ })).toHaveAttribute('aria-pressed', 'true');
});

test('tables have a name and column headers', async ({ page }) => {
  await seed(page, drafts);
  for (const url of ['/', '/results?draft=d2', '/results/criteria?draft=d2', '/results/impact?draft=d2', '/methodology', '/pipeline']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const table of await page.getByRole('table').all()) {
      if (!(await table.isVisible())) continue;
      await expect(table.getByRole('columnheader').first(), url).toBeVisible();
      // Named by its caption, or by the labelled scroll box around it.
      const named = (await table.getAttribute('aria-label')) || (await table.locator('caption').count())
        || (await table.locator('xpath=ancestor::*[@role="region"][@aria-label]').count());
      expect(named, url).toBeTruthy();
    }
  }
});

test('charts have a text alternative: bars are named or hidden, and the numbers are text', async ({ page }) => {
  await seed(page, drafts);
  for (const url of ['/assess/passive?draft=d2', '/assess/review?draft=d2', '/results?draft=d2', '/results/impact?draft=d2', '/pipeline']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // Bars that screen readers can reach are progress bars with a name and a value.
    for (const bar of await page.getByRole('progressbar').all()) {
      await expect(bar, url).toHaveAccessibleName(/\S/);
      await expect(bar, url).toHaveAttribute('aria-valuenow', /^\d+$/);
    }
    // Any other drawn bar repeats a number shown as text, so it is hidden.
    for (const drawn of await page.locator('.range, .bar:not([role="progressbar"])').all()) {
      await expect(drawn, url).toHaveAttribute('aria-hidden', 'true');
    }
  }
});
