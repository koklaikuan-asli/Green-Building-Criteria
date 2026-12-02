import { assessmentSchema, type Assessment } from '@/lib/schema';
import { StorageError, sortByLastEdited, type DamagedDraft, type StorageAdapter, type StorageErrorKind } from './storage';

/**
 * Keeps drafts in memory: for tests, and anywhere browser storage isn't wanted.
 * `failWith` makes every call fail, to test the "Storage full" and "Storage blocked" paths.
 */
export class MemoryAdapter implements StorageAdapter {
  private readonly drafts = new Map<string, string>();
  failWith: StorageErrorKind | null = null;
  /** How many saves went through, for autosave tests. */
  saveCount = 0;

  constructor(initial: Assessment[] = []) {
    for (const a of initial) this.drafts.set(a.id, JSON.stringify(a));
  }

  /** Puts raw text under an ID, e.g. to test a damaged draft. */
  putRaw(id: string, raw: string): void {
    this.drafts.set(id, raw);
  }

  private check(action: string) {
    if (this.failWith) throw new StorageError(this.failWith, `Memory storage set to fail (${action})`);
  }

  async list() {
    this.check('list');
    const drafts: Assessment[] = [];
    const damaged: DamagedDraft[] = [];
    for (const id of this.drafts.keys()) {
      const result = await this.get(id);
      if (result.status === 'ok') drafts.push(result.assessment);
      else if (result.status === 'damaged') damaged.push({ id, reason: result.reason });
    }
    return { drafts: sortByLastEdited(drafts), damaged };
  }

  async get(id: string) {
    this.check('get');
    const raw = this.drafts.get(id);
    if (raw === undefined) return { status: 'missing' } as const;
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return { status: 'damaged', reason: 'not-json' } as const;
    }
    const result = assessmentSchema.safeParse(json);
    return result.success
      ? ({ status: 'ok', assessment: result.data } as const)
      : ({ status: 'damaged', reason: 'not-an-assessment' } as const);
  }

  async save(assessment: Assessment) {
    const valid = assessmentSchema.parse(assessment);
    this.check('save');
    this.drafts.set(valid.id, JSON.stringify(valid));
    this.saveCount++;
  }

  async delete(id: string) {
    this.check('delete');
    this.drafts.delete(id);
  }
}
