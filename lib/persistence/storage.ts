import type { Assessment } from '@/lib/schema';

// Where drafts are saved (ARCHITECTURE.md §4, ADR-05). Screens and hooks talk to this
// interface only, so localStorage can be swapped for an in-memory store in tests, or a
// database later, without UI changes. Methods are async so a remote store fits too.

/** Why a storage call failed. Each maps to a designed state (docs/states.md). */
export type StorageErrorKind =
  /** The browser blocks storage, e.g. some private windows or site data turned off: "Storage blocked". */
  | 'unavailable'
  /** Storage for this site is full: "Storage full". */
  | 'full'
  /** Anything else the browser reported. */
  | 'unknown';

export class StorageError extends Error {
  constructor(
    readonly kind: StorageErrorKind,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'StorageError';
  }
}

/** A saved draft that can't be read: shown on Home as "Can't be read", with Delete. */
export interface DamagedDraft {
  id: string;
  /** Why it can't be read, for logs; not shown to users. */
  reason: 'not-json' | 'not-an-assessment';
}

export interface DraftList {
  /** Readable drafts, most recently edited first. */
  drafts: Assessment[];
  damaged: DamagedDraft[];
}

export type GetDraftResult =
  | { status: 'ok'; assessment: Assessment }
  | { status: 'missing' }
  | { status: 'damaged'; reason: DamagedDraft['reason'] };

export interface StorageAdapter {
  /** Every draft in this store. Rejects with StorageError. */
  list(): Promise<DraftList>;
  /** One draft by ID. Rejects with StorageError. */
  get(id: string): Promise<GetDraftResult>;
  /** Creates or replaces a draft. The assessment is validated first. Rejects with StorageError. */
  save(assessment: Assessment): Promise<void>;
  /** Removes a draft, readable or damaged. Removing a missing draft is not an error. */
  delete(id: string): Promise<void>;
}

/** Drafts sorted for Home: most recently edited first. */
export function sortByLastEdited(drafts: Assessment[]): Assessment[] {
  return [...drafts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
