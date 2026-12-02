import { describe, expect, it } from 'vitest';
import type { Assessment } from '@/lib/schema';
import {
  DRAFT_KEY_PREFIX,
  LocalStorageAdapter,
  MemoryAdapter,
  StorageError,
  isQuotaError,
  type StorageAdapter,
  type WebStorage,
} from './index';

/** A Web Storage stand-in that can be told to fail like a full or blocked browser store. */
class FakeStorage implements WebStorage {
  readonly items = new Map<string, string>();
  failOnWrite: 'quota' | 'security' | null = null;
  failOnRead = false;

  get length() {
    return this.items.size;
  }
  key(i: number) {
    return [...this.items.keys()][i] ?? null;
  }
  getItem(k: string) {
    if (this.failOnRead) throw Object.assign(new Error('denied'), { name: 'SecurityError' });
    return this.items.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failOnWrite === 'quota') throw Object.assign(new Error('full'), { name: 'QuotaExceededError', code: 22 });
    if (this.failOnWrite === 'security') throw Object.assign(new Error('denied'), { name: 'SecurityError' });
    this.items.set(k, v);
  }
  removeItem(k: string) {
    this.items.delete(k);
  }
}

const draft = (id: string, updatedAt = '2026-12-01T10:00:00.000Z'): Assessment => ({
  id,
  project: { name: `Project ${id}`, state: 'Selangor', units: 480 },
  answers: { 'PA-01': 'fully', 'PA-04': true },
  criteriaSetVersion: '2026.1',
  createdAt: '2026-11-30T09:00:00.000Z',
  updatedAt,
});

async function rejection(p: Promise<unknown>): Promise<StorageError> {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(StorageError);
    return e as StorageError;
  }
  throw new Error('expected the call to fail');
}

// The same behaviour from both adapters: screens can use either (ADR-05).
const adapters: [string, () => StorageAdapter][] = [
  ['LocalStorageAdapter', () => new LocalStorageAdapter(new FakeStorage())],
  ['MemoryAdapter', () => new MemoryAdapter()],
];

for (const [name, make] of adapters) {
  describe(name, () => {
    it('saves, gets, lists and deletes drafts', async () => {
      const store = make();
      await store.save(draft('a', '2026-12-01T10:00:00.000Z'));
      await store.save(draft('b', '2026-12-02T10:00:00.000Z'));

      expect(await store.get('a')).toEqual({ status: 'ok', assessment: draft('a', '2026-12-01T10:00:00.000Z') });
      expect((await store.list()).drafts.map((d) => d.id)).toEqual(['b', 'a']); // last edited first

      await store.delete('a');
      expect(await store.get('a')).toEqual({ status: 'missing' });
      await store.delete('a'); // deleting a missing draft is fine
      expect((await store.list()).drafts.map((d) => d.id)).toEqual(['b']);
    });

    it('replaces a draft saved under the same ID', async () => {
      const store = make();
      await store.save(draft('a'));
      await store.save({ ...draft('a'), answers: {} });
      const got = await store.get('a');
      expect(got.status === 'ok' && got.assessment.answers).toEqual({});
    });

    it('refuses to save an invalid draft', async () => {
      const store = make();
      await expect(store.save({ ...draft('a'), criteriaSetVersion: 'latest' })).rejects.toThrow();
      expect(await store.get('a')).toEqual({ status: 'missing' });
    });
  });
}

describe('LocalStorageAdapter', () => {
  it('keeps drafts across a page reload (a new adapter on the same storage)', async () => {
    const storage = new FakeStorage();
    await new LocalStorageAdapter(storage).save(draft('a'));
    const afterReload = new LocalStorageAdapter(storage);
    expect(await afterReload.get('a')).toEqual({ status: 'ok', assessment: draft('a') });
  });

  it('stores each draft under a versioned key and ignores other keys', async () => {
    const storage = new FakeStorage();
    storage.items.set('someone-else', 'x');
    storage.items.set('gacc:v0:draft:old', '{}');
    await new LocalStorageAdapter(storage).save(draft('a'));
    expect([...storage.items.keys()]).toContain(`${DRAFT_KEY_PREFIX}a`);
    expect(DRAFT_KEY_PREFIX).toBe('gacc:v1:draft:');
    const list = await new LocalStorageAdapter(storage).list();
    expect(list.drafts.map((d) => d.id)).toEqual(['a']);
    expect(list.damaged).toEqual([]);
    expect(storage.items.get('someone-else')).toBe('x');
  });

  it('reports damaged drafts without losing the readable ones', async () => {
    const storage = new FakeStorage();
    const store = new LocalStorageAdapter(storage);
    await store.save(draft('good'));
    storage.items.set(`${DRAFT_KEY_PREFIX}broken`, '{"id": "broken", ');
    storage.items.set(`${DRAFT_KEY_PREFIX}wrong`, JSON.stringify({ id: 'wrong', answers: 'none' }));

    const list = await store.list();
    expect(list.drafts.map((d) => d.id)).toEqual(['good']);
    expect(list.damaged).toEqual([
      { id: 'broken', reason: 'not-json' },
      { id: 'wrong', reason: 'not-an-assessment' },
    ]);
    expect(await store.get('broken')).toEqual({ status: 'damaged', reason: 'not-json' });

    await store.delete('broken'); // "Delete" on a "Can't be read" draft
    expect((await store.list()).damaged.map((d) => d.id)).toEqual(['wrong']);
  });

  it('reports a full store as "full" and keeps the last saved version', async () => {
    const storage = new FakeStorage();
    const store = new LocalStorageAdapter(storage);
    await store.save(draft('a'));
    storage.failOnWrite = 'quota';
    const error = await rejection(store.save({ ...draft('a'), answers: {} }));
    expect(error.kind).toBe('full');
    const got = await store.get('a');
    expect(got.status === 'ok' && got.assessment.answers).toEqual(draft('a').answers);
  });

  it('still lists, gets and deletes when storage is already full on page load; only saving fails', async () => {
    const storage = new FakeStorage();
    await new LocalStorageAdapter(storage).save(draft('a'));
    await new LocalStorageAdapter(storage).save(draft('b'));
    storage.failOnWrite = 'quota';

    const fresh = new LocalStorageAdapter(storage); // a new page, store already full
    expect((await fresh.list()).drafts.map((d) => d.id).sort()).toEqual(['a', 'b']);
    expect((await fresh.get('a')).status).toBe('ok');
    expect((await rejection(fresh.save(draft('c')))).kind).toBe('full');
    await fresh.delete('a'); // delete to make room
    expect((await fresh.get('a')).status).toBe('missing');
  });

  it('reports blocked storage as "unavailable"', async () => {
    const blocked = new FakeStorage();
    blocked.failOnWrite = 'security';
    expect((await rejection(new LocalStorageAdapter(blocked).list())).kind).toBe('unavailable');

    const unreadable = new FakeStorage();
    unreadable.failOnRead = true;
    expect((await rejection(new LocalStorageAdapter(unreadable).get('a'))).kind).toBe('unavailable');
  });

  it('reports "unavailable" when there is no browser storage at all', async () => {
    // No storage passed and no window: the server, or storage turned off.
    expect((await rejection(new LocalStorageAdapter().list())).kind).toBe('unavailable');
  });

  it('recognises quota errors from different browsers', () => {
    expect(isQuotaError({ name: 'QuotaExceededError' })).toBe(true);
    expect(isQuotaError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true);
    expect(isQuotaError({ code: 22 })).toBe(true);
    expect(isQuotaError({ code: 1014 })).toBe(true);
    expect(isQuotaError(new Error('other'))).toBe(false);
    expect(isQuotaError(null)).toBe(false);
  });
});

describe('MemoryAdapter', () => {
  it('can be told to fail, to test error states', async () => {
    const store = new MemoryAdapter();
    store.failWith = 'full';
    expect((await rejection(store.save(draft('a')))).kind).toBe('full');
  });

  it('reports a damaged draft', async () => {
    const store = new MemoryAdapter();
    store.putRaw('x', 'not json');
    expect(await store.get('x')).toEqual({ status: 'damaged', reason: 'not-json' });
  });
});
