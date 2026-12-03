import { expect, test, type Page } from '@playwright/test';
import { completeSampleAnswers, sampleAnswers } from '../../lib/mockData';
import { KEY, draft, project, seed, storedIds } from './drafts';

// Home and Import with real drafts in browser storage (issue #18).

const table = (page: Page) => page.getByRole('table');
const row = (page: Page, name: string) => table(page).getByRole('row').filter({ hasText: name });

test('a new browser shows the empty state and no sample drafts', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'No draft assessments yet' })).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByText(/^Sample:/)).toHaveCount(0);
});

test('"Start new assessment" saves a draft and opens Project details for it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start new assessment' }).first().click();
  await expect(page).toHaveURL(/\/assess\/project\?draft=[\w-]+&new=1$/);
  const id = new URL(page.url()).searchParams.get('draft');
  expect(await storedIds(page)).toEqual([id]);

  await page.goto('/');
  const r = row(page, 'Untitled assessment');
  await expect(r).toContainText('Not started');
  await expect(r.getByRole('link', { name: 'Continue Untitled assessment' })).toHaveAttribute('href', `/assess/project?draft=${id}`);
});

test('drafts show their details, newest first, and open where they left off', async ({ page }) => {
  await seed(page, {
    done: draft('done', { project: { ...project, name: 'Taman Harmoni' }, answers: completeSampleAnswers(), updatedAt: '2026-11-28T09:00:00.000Z' }),
    part: draft('part', { project, answers: sampleAnswers, updatedAt: '2026-12-01T09:00:00.000Z' }),
  });
  await page.goto('/');
  const names = table(page).locator('tbody tr td:first-child');
  await expect(names).toHaveText(['Residensi Block A', 'Taman Harmoni']);

  const part = row(page, 'Residensi Block A');
  await expect(part).toContainText('PR1MA');
  await expect(part).toContainText('480');
  await expect(part).toContainText('0 of 4 pillars');
  await expect(part).toContainText('1 Dec 2026');
  await expect(part.getByRole('link', { name: 'Continue Residensi Block A' })).toHaveAttribute('href', '/assess/passive?draft=part');

  const done = row(page, 'Taman Harmoni');
  await expect(done).toContainText('Complete');
  await expect(done.getByRole('link', { name: 'View results Taman Harmoni' })).toHaveAttribute('href', '/results?draft=done');
});

test('drafts that need attention: older criteria set and damaged data', async ({ page }) => {
  await seed(page, {
    old: draft('old', { project, criteriaSetVersion: '2025.2', answers: { 'PA-04': true } }),
    bad: '{not json',
  });
  await page.goto('/');
  await expect(page.getByText('2 drafts need attention')).toBeVisible();
  const old = row(page, 'Residensi Block A');
  await expect(old).toContainText('Older criteria set (2025.2)');
  const bad = row(page, 'Unnamed draft');
  await expect(bad).toContainText('Can’t be read');

  // Delete the damaged draft: Cancel has focus, Escape closes, Delete draft removes it.
  await bad.getByRole('button', { name: 'Delete Unnamed draft' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete the draft that can’t be read?' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await bad.getByRole('button', { name: 'Delete Unnamed draft' }).click();
  await dialog.getByRole('button', { name: 'Delete draft' }).click();
  await expect(row(page, 'Unnamed draft')).toHaveCount(0);
  expect(await storedIds(page)).toEqual(['old']);
  await expect(page.getByText('1 draft needs attention')).toBeVisible();

  // Update and open: saved under the current set, then opened at its first unfinished step.
  await old.getByRole('button', { name: 'Update and open Residensi Block A' }).click();
  await expect(page).toHaveURL(/\/assess\/passive\?draft=old$/);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(`${key}old`) ?? '{}'), KEY);
  expect(saved.criteriaSetVersion).toBe('2026.1');
  expect(saved.answers).toEqual({ 'PA-04': true });
});

test('delete a draft: modal, Cancel first, removes it from storage', async ({ page }) => {
  await seed(page, { a: draft('a', { project }) });
  await page.goto('/');
  await page.getByRole('button', { name: 'Delete Residensi Block A' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Delete “Residensi Block A”?' });
  await expect(dialog).toHaveAccessibleDescription(/can’t be undone/);
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await expect(dialog.getByRole('button', { name: 'Delete draft' })).toHaveClass(/btn-danger/);
  await dialog.getByRole('button', { name: 'Delete draft' }).click();
  await expect(page.getByRole('heading', { name: 'No draft assessments yet' })).toBeVisible();
  expect(await storedIds(page)).toEqual([]);
});

test('storage blocked shows only the error, not the empty state', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage is blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await expect(page.getByText('This browser is blocking storage, so drafts can’t be saved')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Drafts couldn't be read, so don't suggest there are none.
  await expect(page.getByRole('heading', { name: 'No draft assessments yet' })).toHaveCount(0);
});

const exportFile = (id: string, name: string, over: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: 'gacc-assessment',
    formatVersion: 1,
    exportedAt: '2026-11-30T09:00:00.000Z',
    assessment: draft(id, { project: { ...project, name }, answers: sampleAnswers, ...over }),
  });

const choose = (page: Page, name: string, text: string) =>
  page.getByLabel('Choose a GACC assessment file (.json)').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });

test('import works end to end, and an import already saved here can be kept as a copy', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Import JSON file' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Import JSON file' })).toBeVisible();

  await choose(page, 'flat-desa-indah.json', exportFile('desa', 'Flat Desa Indah'));
  const preview = page.getByRole('heading', { name: 'Flat Desa Indah' });
  await expect(preview).toBeFocused();
  await expect(page.getByText('15 of 19')).toBeVisible();
  await page.getByRole('button', { name: 'Import draft' }).click();

  await expect(page).toHaveURL(/\/\?imported=desa$/);
  await expect(page.getByText('Imported “Flat Desa Indah”')).toBeVisible();
  await expect(row(page, 'Flat Desa Indah')).toBeVisible();

  // The same file again: already saved here, so offer replace or a copy.
  await page.goto('/import');
  await choose(page, 'flat-desa-indah.json', exportFile('desa', 'Flat Desa Indah'));
  await expect(page.getByText('This assessment is already saved in this browser')).toBeVisible();
  await page.getByRole('button', { name: 'Import as a copy' }).click();
  await expect(page.getByText('Imported “Flat Desa Indah”')).toBeVisible();
  await expect(table(page).getByRole('row').filter({ hasText: 'Flat Desa Indah' })).toHaveCount(2);
});

test('dropping a file on the box checks it the same way as choosing it (#26)', async ({ page }) => {
  await page.goto('/import');
  await expect(page.getByText('Or drop the file on this box.')).toBeVisible();
  const box = page.locator('.dropzone');
  const drop = async (name: string, text: string) => {
    const data = await page.evaluateHandle(({ name, text }) => {
      const dt = new DataTransfer();
      dt.items.add(new File([text], name, { type: 'application/json' }));
      return dt;
    }, { name, text });
    await box.dispatchEvent('dragover', { dataTransfer: data });
    await expect(box).toHaveClass(/dropzone-over/);
    await box.dispatchEvent('drop', { dataTransfer: data });
  };

  await drop('site-photos.zip', 'PK');
  await expect(page.getByText('“site-photos.zip” isn’t an assessment file')).toBeVisible();
  await expect(box).not.toHaveClass(/dropzone-over/);

  await drop('flat-desa-indah.json', exportFile('desa', 'Flat Desa Indah'));
  await expect(page.getByRole('heading', { name: 'Flat Desa Indah' })).toBeFocused();
  await page.getByRole('button', { name: 'Import draft' }).click();
  await expect(page).toHaveURL(/\/\?imported=desa$/);
});

test('import refuses the wrong file type and files that fail validation', async ({ page }) => {
  await page.goto('/import');
  await choose(page, 'site-photos.zip', 'PK');
  await expect(page.getByText('“site-photos.zip” isn’t an assessment file')).toBeVisible();
  const picker = page.getByLabel('Choose a GACC assessment file (.json)');
  await expect(picker).toHaveAttribute('aria-invalid', 'true');

  const broken = JSON.parse(exportFile('x', 'Residensi'));
  broken.assessment.project.units = 'many';
  delete broken.assessment.criteriaSetVersion;
  await choose(page, 'residensi-a.json', JSON.stringify(broken));
  await expect(page.getByText('“residensi-a.json” couldn’t be imported')).toBeVisible();
  await expect(page.getByText('We found 2 problems:')).toBeVisible();
  await expect(page.getByText('Project details: number of units is not valid')).toBeVisible();
  await expect(page.getByText('The criteria set version is missing')).toBeVisible();
  expect(await storedIds(page)).toEqual([]);
});

test('importing a file from an older criteria set updates it', async ({ page }) => {
  await page.goto('/import');
  await choose(page, 'taman.json', exportFile('taman', 'Taman Harmoni', { criteriaSetVersion: '2025.2' }));
  await expect(page.getByText('This file was made with an older criteria set (2025.2)')).toBeVisible();
  await expect(page.getByText('2025.2 (older)')).toBeVisible();
  await page.getByRole('button', { name: 'Import and update to 2026.1' }).click();
  await expect(page.getByText('Imported “Taman Harmoni”')).toBeVisible();
  await expect(row(page, 'Taman Harmoni')).not.toContainText('Older criteria set');
});
