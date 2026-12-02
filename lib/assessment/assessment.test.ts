import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentCriteriaSet as set } from '@/config/criteria';
import { sampleAnswers } from '@/lib/mockData';
import { MemoryAdapter, type GetDraftResult } from '@/lib/persistence';
import type { Assessment } from '@/lib/schema';
import { checkAnswer } from './answers';
import { newAssessment, withAnswer, withoutAnswer, withProject } from './draft';
import { progressOf } from './progress';
import { DraftSession, createDraft, criteriaSetFor, type SessionState } from './session';

const T0 = '2026-12-01T10:00:00.000Z';
const T1 = '2026-12-01T10:05:00.000Z';

describe('checkAnswer', () => {
  it('accepts answers that fit their criterion', () => {
    expect(checkAnswer(set, 'PA-04', true).ok).toBe(true); // yes/no
    expect(checkAnswer(set, 'PA-01', 'fully').ok).toBe(true); // select
  });

  it('refuses an unknown criterion', () => {
    expect(checkAnswer(set, 'XX-99', true)).toEqual({ ok: false, problem: 'unknown-criterion' });
  });

  it('refuses an option the criterion does not have', () => {
    expect(checkAnswer(set, 'EE-02', '6-star')).toEqual({ ok: false, problem: 'unknown-option' });
  });

  it('refuses the wrong kind of answer', () => {
    expect(checkAnswer(set, 'PA-04', 'yes')).toEqual({ ok: false, problem: 'wrong-type' });
    expect(checkAnswer(set, 'PA-01', 2)).toEqual({ ok: false, problem: 'wrong-type' });
  });

  it('checks number answers against a number criterion', () => {
    const withNumber = {
      ...set,
      criteria: [...set.criteria, { ...set.criteria[0], id: 'NU-01', input: { kind: 'number' as const, unit: 'kW', bands: [{ points: 0 }] } }],
    };
    expect(checkAnswer(withNumber, 'NU-01', 12.5).ok).toBe(true);
    expect(checkAnswer(withNumber, 'NU-01', -1)).toEqual({ ok: false, problem: 'out-of-range' });
    expect(checkAnswer(withNumber, 'NU-01', Infinity)).toEqual({ ok: false, problem: 'out-of-range' });
    expect(checkAnswer(withNumber, 'NU-01', true)).toEqual({ ok: false, problem: 'wrong-type' });
  });
});

describe('draft changes', () => {
  const a = newAssessment('a', set, T0);

  it('starts empty, on the current criteria set', () => {
    expect(a).toEqual({ id: 'a', project: {}, answers: {}, criteriaSetVersion: set.version, createdAt: T0, updatedAt: T0 });
  });

  it('merges project details and clears fields set to undefined', () => {
    const b = withProject(a, { name: 'Residensi', units: 480 }, T1);
    expect(b.project).toEqual({ name: 'Residensi', units: 480 });
    expect(b.updatedAt).toBe(T1);
    expect(withProject(b, { units: undefined }, T1).project).toEqual({ name: 'Residensi' });
    expect(a.project).toEqual({}); // never mutated
  });

  it('sets and clears answers, and refuses invalid ones without changing the draft', () => {
    const set1 = withAnswer(a, set, 'PA-01', 'fully', T1);
    expect(set1.ok && set1.assessment.answers).toEqual({ 'PA-01': 'fully' });

    expect(withAnswer(a, set, 'PA-01', 'sometimes', T1)).toEqual({ ok: false, problem: 'unknown-option' });
    expect(withAnswer(a, set, 'ZZ-01', true, T1)).toEqual({ ok: false, problem: 'unknown-criterion' });

    if (!set1.ok) throw new Error('expected ok');
    const cleared = withoutAnswer(set1.assessment, 'PA-01', T1);
    expect(cleared.answers).toEqual({});
    expect(withoutAnswer(cleared, 'PA-01', T1)).toBe(cleared); // nothing to clear
  });

  // Issue #12's autosave criterion: safe to call repeatedly (idempotent).
  it('returns the same draft when an answer is set to the value it already has', () => {
    const once = withAnswer(a, set, 'PA-01', 'fully', T0);
    if (!once.ok) throw new Error('expected ok');
    const twice = withAnswer(once.assessment, set, 'PA-01', 'fully', T1);
    expect(twice.ok && twice.assessment).toBe(once.assessment);
    expect(once.assessment.updatedAt).toBe(T0); // "Last edited" doesn't move

    const changed = withAnswer(once.assessment, set, 'PA-01', 'partly', T1);
    expect(changed.ok && changed.assessment.answers).toEqual({ 'PA-01': 'partly' });
    expect(changed.ok && changed.assessment.updatedAt).toBe(T1);
  });

  it('treats only the draft’s own answers as answered, not built-in object keys', () => {
    expect(withoutAnswer(a, 'constructor', T1)).toBe(a);
    expect(withoutAnswer(a, 'toString', T1)).toBe(a);
  });
});

describe('progressOf', () => {
  const withSample: Assessment = { ...newAssessment('a', set, T0), answers: sampleAnswers };

  it('counts answers per pillar and lists the gaps in order', () => {
    const p = progressOf(withSample, set);
    expect(p.pillars).toEqual([
      { pillarId: 'passive', answered: 4, total: 5 },
      { pillarId: 'energy', answered: 4, total: 5 },
      { pillarId: 'water', answered: 3, total: 4 },
      { pillarId: 'materials', answered: 4, total: 5 },
    ]);
    expect(p.answered).toBe(15);
    expect(p.total).toBe(19);
    expect(p.unanswered).toEqual(['PA-04', 'EE-05', 'WE-02', 'SM-02']); // the mockup's Review list
    expect(p.complete).toBe(false);
    expect(p.fraction).toBeCloseTo(15 / 19);
  });

  it('handles nothing answered and everything answered', () => {
    const none = progressOf(newAssessment('a', set, T0), set);
    expect(none.answered).toBe(0);
    expect(none.pillarsComplete).toBe(0);
    expect(none.unanswered).toHaveLength(19);

    const all = Object.fromEntries(set.criteria.map((c) => [c.id, c.input.kind === 'boolean' ? true : c.input.kind === 'select' ? c.input.options[0].value : 0]));
    const full = progressOf({ ...withSample, answers: all }, set);
    expect(full.complete).toBe(true);
    expect(full.pillarsComplete).toBe(4);
    expect(full.fraction).toBe(1);
  });

  it('counts an answer that no longer fits the set as not answered', () => {
    const stale = { ...withSample, answers: { ...sampleAnswers, 'PA-01': 'retired-option', 'OLD-01': true } };
    const p = progressOf(stale, set);
    expect(p.unanswered).toContain('PA-01');
    expect(p.answered).toBe(14);
  });
});

describe('DraftSession (autosave)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function start(adapter = new MemoryAdapter()) {
    const draft = await createDraft(adapter, 'a', T0);
    const session = new DraftSession({ adapter, now: () => T1, saveDelayMs: 400 });
    await session.load(draft.id);
    return { adapter, session };
  }

  const ready = (s: SessionState) => {
    if (s.status !== 'ready') throw new Error(`expected ready, got ${s.status}`);
    return s;
  };
  const saved = async (adapter: MemoryAdapter) => {
    const r: GetDraftResult = await adapter.get('a');
    if (r.status !== 'ok') throw new Error('expected a saved draft');
    return r.assessment;
  };

  it('loads a draft with its criteria set and reports missing or damaged ones', async () => {
    const { session } = await start();
    expect(ready(session.getState())).toMatchObject({ save: 'saved', criteriaSet: set });

    const adapter = new MemoryAdapter();
    adapter.putRaw('bad', '{');
    const other = new DraftSession({ adapter });
    await other.load('nope');
    expect(other.getState()).toEqual({ status: 'missing' });
    await other.load('bad');
    expect(other.getState()).toEqual({ status: 'damaged' });
  });

  it('refuses edits before a draft has loaded', () => {
    const session = new DraftSession({ adapter: new MemoryAdapter() });
    expect(session.setAnswer('PA-01', 'fully')).toEqual({ ok: false, problem: 'not-ready' });
  });

  it('reports storage that cannot be read', async () => {
    const adapter = new MemoryAdapter();
    adapter.failWith = 'unavailable';
    const session = new DraftSession({ adapter });
    await session.load('a');
    expect(session.getState()).toEqual({ status: 'load-failed', error: 'unavailable' });
  });

  it('shows changes at once and saves them once, after a pause', async () => {
    const { adapter, session } = await start();
    const savesBefore = adapter.saveCount;
    const seen: SessionState[] = [];
    session.subscribe(() => seen.push(session.getState()));

    session.setProject({ name: 'Residensi' });
    session.setAnswer('PA-01', 'fully');
    session.setAnswer('PA-04', true);
    expect(ready(session.getState())).toMatchObject({ save: 'saving', assessment: { answers: { 'PA-01': 'fully', 'PA-04': true } } });
    expect(adapter.saveCount).toBe(savesBefore); // not yet

    await vi.advanceTimersByTimeAsync(400);
    expect(adapter.saveCount).toBe(savesBefore + 1); // three changes, one save
    expect(ready(session.getState()).save).toBe('saved');
    expect((await saved(adapter)).answers).toEqual({ 'PA-01': 'fully', 'PA-04': true });
    expect((await saved(adapter)).updatedAt).toBe(T1);
    expect(seen.length).toBeGreaterThan(0);
  });

  it('refuses an invalid answer without saving anything', async () => {
    const { adapter, session } = await start();
    const before = adapter.saveCount;
    expect(session.setAnswer('EE-02', '6-star')).toEqual({ ok: false, problem: 'unknown-option' });
    expect(ready(session.getState()).save).toBe('saved');
    await vi.advanceTimersByTimeAsync(1000);
    expect(adapter.saveCount).toBe(before);
  });

  it('is safe to repeat: the same answer or a second clear changes and saves nothing', async () => {
    const { adapter, session } = await start();
    session.setAnswer('PA-01', 'fully');
    await session.flush();
    const savesAfterFirst = adapter.saveCount;
    const stateAfterFirst = session.getState();

    expect(session.setAnswer('PA-01', 'fully')).toMatchObject({ ok: true });
    expect(session.getState()).toBe(stateAfterFirst); // no re-render, still "saved"
    await vi.advanceTimersByTimeAsync(1000);
    await session.flush();
    expect(adapter.saveCount).toBe(savesAfterFirst);

    session.clearAnswer('PA-01');
    await session.flush();
    const savesAfterClear = adapter.saveCount;
    session.clearAnswer('PA-01');
    session.clearAnswer('constructor');
    await vi.advanceTimersByTimeAsync(1000);
    await session.flush();
    expect(adapter.saveCount).toBe(savesAfterClear);
    expect((await saved(adapter)).answers).toEqual({});
  });

  it('clears an answer and saves it', async () => {
    const { adapter, session } = await start();
    session.setAnswer('PA-01', 'fully');
    await session.flush();
    session.clearAnswer('PA-01');
    await session.flush();
    expect((await saved(adapter)).answers).toEqual({});
  });

  it('saves straight away on flush (page hidden)', async () => {
    const { adapter, session } = await start();
    session.setAnswer('PA-04', true);
    await session.flush();
    expect((await saved(adapter)).answers).toEqual({ 'PA-04': true });
  });

  it('keeps unsaved changes after a failed save, and "Try again" saves them', async () => {
    const { adapter, session } = await start();
    adapter.failWith = 'full';
    session.setAnswer('PA-04', true);
    await vi.advanceTimersByTimeAsync(400);
    expect(ready(session.getState())).toMatchObject({ save: 'failed', saveError: 'full' });
    expect(ready(session.getState()).assessment.answers).toEqual({ 'PA-04': true }); // still on screen

    adapter.failWith = null;
    await session.retry();
    expect(ready(session.getState())).toMatchObject({ save: 'saved', saveError: null });
    expect((await saved(adapter)).answers).toEqual({ 'PA-04': true });
  });

  it('saves changes made while a save was running', async () => {
    const { adapter, session } = await start();
    session.setAnswer('PA-01', 'fully');
    const first = session.flush();
    session.setAnswer('PA-04', true); // arrives mid-save
    await first;
    await session.flush();
    expect((await saved(adapter)).answers).toEqual({ 'PA-01': 'fully', 'PA-04': true });
    expect(ready(session.getState()).save).toBe('saved');
  });

  it('survives a reload: a new session on the same store gets the saved draft', async () => {
    const { adapter, session } = await start();
    session.setProject({ units: 480 });
    session.setAnswer('WE-01', 'some');
    await session.flush();
    const reloaded = new DraftSession({ adapter });
    await reloaded.load('a');
    expect(ready(reloaded.getState()).assessment).toMatchObject({ project: { units: 480 }, answers: { 'WE-01': 'some' } });
  });
});

describe('criteriaSetFor', () => {
  it('uses the draft’s own set, or the current one for an unknown version', () => {
    expect(criteriaSetFor('2026.1')).toBe(set);
    expect(criteriaSetFor('2019.1')).toBe(set);
  });
});
