import { assessmentSchema, type Assessment } from '@/lib/schema';
import {
  StorageError,
  sortByLastEdited,
  type DamagedDraft,
  type DraftList,
  type GetDraftResult,
  type StorageAdapter,
} from './storage';

/**
 * Each draft is its own key, so one damaged draft can't take the others with it.
 * The "v1" is the storage format version: a future format gets a new prefix and a
 * migration, and keys it doesn't recognise are left alone.
 */
export const DRAFT_KEY_PREFIX = 'gacc:v1:draft:';

const draftKey = (id: string) => `${DRAFT_KEY_PREFIX}${id}`;
const PROBE_KEY = 'gacc:probe';

/** The part of the Web Storage API the adapter uses, so tests can pass a fake. */
export type WebStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

/** True for the errors browsers throw when the site's storage quota is used up. */
export function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { name, code } = error as { name?: unknown; code?: unknown };
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014;
}

function toStorageError(error: unknown, action: string): StorageError {
  if (error instanceof StorageError) return error;
  if (isQuotaError(error)) return new StorageError('full', `Browser storage is full (${action})`, { cause: error });
  if (typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'SecurityError') {
    return new StorageError('unavailable', `Browser storage is blocked (${action})`, { cause: error });
  }
  return new StorageError('unknown', `Browser storage failed (${action})`, { cause: error });
}

function parseDraft(raw: string): GetDraftResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { status: 'damaged', reason: 'not-json' };
  }
  const result = assessmentSchema.safeParse(json);
  return result.success ? { status: 'ok', assessment: result.data } : { status: 'damaged', reason: 'not-an-assessment' };
}

/**
 * Saves drafts in the browser's localStorage (ADR-01). Pass a storage to use another
 * (tests); by default it uses `window.localStorage`, looked up on first use, because
 * even reading that property throws when the browser blocks storage.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private storage: WebStorage | null;
  private checked = false;

  constructor(storage?: WebStorage) {
    this.storage = storage ?? null;
  }

  /** The storage, after checking once that it can be written to. */
  private open(): WebStorage {
    if (!this.storage) {
      try {
        this.storage = window.localStorage;
      } catch (error) {
        throw new StorageError('unavailable', 'Browser storage is blocked', { cause: error });
      }
      if (!this.storage) throw new StorageError('unavailable', 'Browser storage is not available');
    }
    if (!this.checked) {
      try {
        this.storage.setItem(PROBE_KEY, '1');
        this.storage.removeItem(PROBE_KEY);
      } catch (error) {
        // A quota error means storage works but is full. Reading and deleting must still
        // work, so Home can list drafts and the user can delete some to make room; only
        // save() reports "full".
        if (!isQuotaError(error)) throw new StorageError('unavailable', 'Browser storage is blocked', { cause: error });
      }
      this.checked = true;
    }
    return this.storage;
  }

  async list(): Promise<DraftList> {
    try {
      const storage = this.open();
      const drafts: Assessment[] = [];
      const damaged: DamagedDraft[] = [];
      const keys: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith(DRAFT_KEY_PREFIX)) keys.push(key);
      }
      for (const key of keys) {
        const raw = storage.getItem(key);
        if (raw === null) continue;
        const id = key.slice(DRAFT_KEY_PREFIX.length);
        const result = parseDraft(raw);
        if (result.status === 'ok') drafts.push(result.assessment);
        else if (result.status === 'damaged') damaged.push({ id, reason: result.reason });
      }
      return { drafts: sortByLastEdited(drafts), damaged };
    } catch (error) {
      throw toStorageError(error, 'list');
    }
  }

  async get(id: string): Promise<GetDraftResult> {
    try {
      const raw = this.open().getItem(draftKey(id));
      return raw === null ? { status: 'missing' } : parseDraft(raw);
    } catch (error) {
      throw toStorageError(error, 'get');
    }
  }

  async save(assessment: Assessment): Promise<void> {
    // A bug that builds a bad draft must not overwrite a good one.
    const valid = assessmentSchema.parse(assessment);
    try {
      this.open().setItem(draftKey(valid.id), JSON.stringify(valid));
    } catch (error) {
      throw toStorageError(error, 'save');
    }
  }

  async delete(id: string): Promise<void> {
    try {
      this.open().removeItem(draftKey(id));
    } catch (error) {
      throw toStorageError(error, 'delete');
    }
  }
}
