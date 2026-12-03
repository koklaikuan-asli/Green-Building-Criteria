import { expect, test, type Page } from '@playwright/test';
import { messages } from '../../lib/i18n';
import { draft, project, seed } from './drafts';

// "Leave with unsaved changes" (#26): while saving has failed, every way off a screen that
// edits a draft asks first: the step bar, the main menu, Back and Next. Before #26 only
// Project details' Cancel did.

const t = messages.draftScreen;

/** Storage fills up after the draft has loaded, so the next save fails. Returns a way to free it again. */
async function fillStorage(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { realSetItem?: typeof Storage.prototype.setItem };
    w.realSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  });
  return () => page.evaluate(() => {
    const w = window as unknown as { realSetItem: typeof Storage.prototype.setItem };
    Storage.prototype.setItem = w.realSetItem;
  });
}

const dialog = (page: Page) => page.getByRole('dialog', { name: t.leaveTitle });

test('on a Pillar screen, Next, the step bar and the main menu ask first while saving has failed', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/passive?draft=d1');
  const roof = page.getByRole('group', { name: 'Roof insulation' });
  await expect(roof).toBeVisible();
  const freeStorage = await fillStorage(page);
  await roof.getByRole('button', { name: /^Yes/ }).click();
  await expect(page.getByText('Not saved')).toBeVisible();

  // Next: Stay keeps the user here, with focus on Stay when the dialog opens.
  await page.getByRole('link', { name: 'Next: Energy efficiency' }).click();
  await expect(dialog(page).getByRole('button', { name: t.stay })).toBeFocused();
  await dialog(page).getByRole('button', { name: t.stay }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/\/assess\/passive\?draft=d1$/);

  // The step bar, by keyboard.
  await page.getByRole('navigation', { name: messages.stepper.nav }).getByRole('link', { name: /^4 · Water/ }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/\/assess\/passive\?draft=d1$/);

  // The main menu: Leave goes where the link pointed.
  await page.getByRole('navigation', { name: messages.shell.mainNav }).getByRole('link', { name: messages.shell.navMethodology }).click();
  await dialog(page).getByRole('link', { name: t.leave }).click();
  await expect(page).toHaveURL(/\/methodology$/);

  await freeStorage();
});

test('once saving works again, links leave without asking', async ({ page }) => {
  await seed(page, { d1: draft('d1', { project }) });
  await page.goto('/assess/passive?draft=d1');
  const roof = page.getByRole('group', { name: 'Roof insulation' });
  await expect(roof).toBeVisible();
  const freeStorage = await fillStorage(page);
  await roof.getByRole('button', { name: /^Yes/ }).click();
  await expect(page.getByText('Not saved')).toBeVisible();

  await freeStorage();
  await page.getByRole('button', { name: messages.draftScreen.tryAgain }).click();
  await expect(page.getByText('Saved in this browser')).toBeVisible();
  await page.getByRole('link', { name: 'Next: Energy efficiency' }).click();
  await expect(page).toHaveURL(/\/assess\/energy\?draft=d1$/);
  await expect(dialog(page)).toHaveCount(0);
});

test('on Project details, the step bar asks first while saving has failed', async ({ page }) => {
  await seed(page, { d1: draft('d1') });
  await page.goto('/assess/project?draft=d1');
  await expect(page.getByLabel('Project name')).toBeVisible();
  await fillStorage(page);
  await page.getByLabel('Project name').fill('Not saved');
  await expect(page.getByText('Your latest changes aren’t saved')).toBeVisible();

  await page.getByRole('navigation', { name: messages.stepper.nav }).getByRole('link', { name: /^2 · Passive/ }).click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).getByRole('link', { name: t.leave }).click();
  await expect(page).toHaveURL(/\/assess\/passive\?draft=d1$/);
});
