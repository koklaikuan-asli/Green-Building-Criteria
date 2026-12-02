import { criteriaSets, currentCriteriaSet } from '@/config/criteria';
import type { AnswerValue, Assessment, CriteriaSet, ProjectDetailsDraft } from '@/lib/schema';
import { StorageError, type StorageAdapter, type StorageErrorKind } from '@/lib/persistence';
import { newAssessment, withAnswer, withoutAnswer, withProject, type AnswerChange } from './draft';

// The assessment being edited, with autosave (issue #9). Plain TypeScript, no React, so it
// can be unit-tested with an in-memory adapter; useAssessment() is a thin hook over it.

/** Matches the autosave indicator (components/SaveStatus). */
export type SaveState = 'saved' | 'saving' | 'failed';

export type SessionState =
  | { status: 'loading' }
  | { status: 'ready'; assessment: Assessment; criteriaSet: CriteriaSet; save: SaveState; saveError: StorageErrorKind | null }
  | { status: 'missing' }
  /** Saved data is damaged: "Draft can't be read". */
  | { status: 'damaged' }
  /** Storage couldn't be read at all: "Storage blocked" and similar. */
  | { status: 'load-failed'; error: StorageErrorKind };

export interface SessionOptions {
  adapter: StorageAdapter;
  /** Current time as an ISO date-time. */
  now?: () => string;
  /** Wait after the last change before saving, so typing doesn't save on every key. */
  saveDelayMs?: number;
}

/**
 * The criteria set a draft was made with, or the current one if that version isn't known.
 * Updating a draft from an older set (and telling the user) is Home's job, #18.
 */
export function criteriaSetFor(version: string): CriteriaSet {
  return criteriaSets[version] ?? currentCriteriaSet;
}

const errorKind = (e: unknown): StorageErrorKind => (e instanceof StorageError ? e.kind : 'unknown');

/** Starts a new, empty draft and saves it straight away. Rejects with StorageError. */
export async function createDraft(adapter: StorageAdapter, id: string, now: string, set: CriteriaSet = currentCriteriaSet) {
  const assessment = newAssessment(id, set, now);
  await adapter.save(assessment);
  return assessment;
}

export class DraftSession {
  private state: SessionState = { status: 'loading' };
  private readonly listeners = new Set<() => void>();
  private readonly adapter: StorageAdapter;
  private readonly now: () => string;
  private readonly delay: number;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** True while the draft in memory has changes the store doesn't have. */
  private dirty = false;
  private saving: Promise<void> | null = null;

  constructor(options: SessionOptions) {
    this.adapter = options.adapter;
    this.now = options.now ?? (() => new Date().toISOString());
    this.delay = options.saveDelayMs ?? 400;
  }

  getState = (): SessionState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(state: SessionState) {
    this.state = state;
    for (const l of this.listeners) l();
  }

  async load(id: string): Promise<void> {
    this.set({ status: 'loading' });
    try {
      const result = await this.adapter.get(id);
      if (result.status === 'ok') {
        const assessment = result.assessment;
        this.set({ status: 'ready', assessment, criteriaSet: criteriaSetFor(assessment.criteriaSetVersion), save: 'saved', saveError: null });
      } else {
        this.set({ status: result.status });
      }
    } catch (e) {
      this.set({ status: 'load-failed', error: errorKind(e) });
    }
  }

  setProject(changes: ProjectDetailsDraft): void {
    const s = this.ready();
    if (s) this.change(withProject(s.assessment, changes, this.now()));
  }

  /**
   * Sets an answer. An answer that doesn't fit the criteria set is refused and nothing changes.
   * Setting the answer it already has changes nothing and saves nothing (safe to repeat).
   */
  setAnswer(criterionId: string, value: AnswerValue): AnswerChange | { ok: false; problem: 'not-ready' } {
    const s = this.ready();
    if (!s) return { ok: false, problem: 'not-ready' };
    const result = withAnswer(s.assessment, s.criteriaSet, criterionId, value, this.now());
    if (result.ok && result.assessment !== s.assessment) this.change(result.assessment);
    return result;
  }

  /** Clears an answer. Clearing one that isn't answered changes nothing and saves nothing. */
  clearAnswer(criterionId: string): void {
    const s = this.ready();
    if (!s) return;
    const next = withoutAnswer(s.assessment, criterionId, this.now());
    if (next !== s.assessment) this.change(next);
  }

  /** Saves now instead of waiting: when the page is hidden, and for "Try again". */
  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.saving) await this.saving;
    const s = this.ready();
    if (!s || !this.dirty) return;

    this.dirty = false;
    const snapshot = s.assessment;
    if (s.save !== 'saving') this.set({ ...s, save: 'saving' });
    this.saving = this.adapter
      .save(snapshot)
      .then(() => {
        const now = this.ready();
        if (now && !this.dirty) this.set({ ...now, save: 'saved', saveError: null });
      })
      .catch((e: unknown) => {
        // Keep the change in memory so "Try again" or the next edit can save it.
        this.dirty = true;
        const now = this.ready();
        if (now) this.set({ ...now, save: 'failed', saveError: errorKind(e) });
      })
      .finally(() => {
        this.saving = null;
      });
    await this.saving;

    // Changes made while that save ran: save them too, unless it just failed.
    const after = this.ready();
    if (this.dirty && after && after.save !== 'failed') await this.flush();
  }

  /** "Try again" after a failed save. */
  retry(): Promise<void> {
    return this.flush();
  }

  private ready() {
    return this.state.status === 'ready' ? this.state : null;
  }

  private change(assessment: Assessment) {
    const s = this.ready();
    if (!s) return;
    this.dirty = true;
    this.set({ ...s, assessment, save: 'saving' });
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.delay);
  }
}
