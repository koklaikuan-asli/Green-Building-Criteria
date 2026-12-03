import type { Page } from '@playwright/test';

// Drafts in browser storage for the specs that use real drafts (#18, #19).

export const KEY = 'gacc:v1:draft:';
export const project = { name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', floorAreaM2: 85 };

export function draft(id: string, over: Record<string, unknown> = {}) {
  return {
    id,
    project: {},
    answers: {},
    criteriaSetVersion: '2026.1',
    createdAt: '2026-11-20T09:00:00.000Z',
    updatedAt: '2026-11-20T09:00:00.000Z',
    ...over,
  };
}

/** Puts drafts in localStorage before the app loads. A string is saved as it is (damaged data). */
export async function seed(page: Page, drafts: Record<string, unknown>) {
  await page.addInitScript(
    ({ key, entries }) => {
      // Only on the first load, so later navigations see what the app saved.
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [id, value] of entries) localStorage.setItem(key + id, typeof value === 'string' ? value : JSON.stringify(value));
    },
    { key: KEY, entries: Object.entries(drafts) },
  );
}

export const storedIds = (page: Page) =>
  page.evaluate((key) => Object.keys(localStorage).filter((k) => k.startsWith(key)).map((k) => k.slice(key.length)).sort(), KEY);

/** The stored draft, parsed. */
export const storedDraft = (page: Page, id: string) =>
  page.evaluate(({ key, id }) => JSON.parse(localStorage.getItem(key + id) ?? 'null'), { key: KEY, id });
