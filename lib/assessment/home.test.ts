import { describe, expect, it } from 'vitest';
import { criteriaSet2026_1 } from '@/config/criteria/2026.1';
import { sampleAnswers } from '@/lib/mockData';
import type { Assessment, CriteriaSet } from '@/lib/schema';
import { newAssessment } from './draft';
import { destinationOf, homeDrafts, updateToCurrentSet } from './home';

const set = criteriaSet2026_1;
const T0 = '2026-12-01T10:00:00.000Z';
const T1 = '2026-12-02T10:00:00.000Z';
const fullProject: Assessment['project'] = {
  name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', floorAreaM2: 85,
};
const allAnswers = () =>
  Object.fromEntries(set.criteria.map((c) => [c.id, c.input.kind === 'boolean' ? true : c.input.kind === 'select' ? c.input.options[0].value : 0]));
const draft = (over: Partial<Assessment> = {}): Assessment => ({ ...newAssessment('a', set, T0), ...over });

describe('destinationOf', () => {
  it('opens Project details first while they are incomplete', () => {
    expect(destinationOf(draft(), set)).toEqual({ kind: 'step', step: 'project' });
    expect(destinationOf(draft({ answers: allAnswers() }), set)).toEqual({ kind: 'step', step: 'project' });
  });

  it('opens the first pillar that is not done', () => {
    expect(destinationOf(draft({ project: fullProject }), set)).toEqual({ kind: 'step', step: 'passive' });
    const passiveDone = { ...sampleAnswers, 'PA-04': true };
    expect(destinationOf(draft({ project: fullProject, answers: passiveDone }), set)).toEqual({ kind: 'step', step: 'energy' });
  });

  it('opens Results once project details and every pillar are done', () => {
    expect(destinationOf(draft({ project: fullProject, answers: allAnswers() }), set)).toEqual({ kind: 'results' });
  });
});

describe('homeDrafts', () => {
  const older: CriteriaSet = { ...set, version: '2025.2' };

  it('keeps the store order and works out progress and where each draft opens', () => {
    const a = draft({ id: 'a', project: fullProject, answers: sampleAnswers, updatedAt: T1 });
    const b = draft({ id: 'b' });
    const home = homeDrafts({ drafts: [a, b], damaged: [] }, set);
    expect(home.rows.map((r) => r.id)).toEqual(['a', 'b']);
    expect(home.rows[0].progress.answered).toBe(15);
    expect(home.rows[0].destination).toEqual({ kind: 'step', step: 'passive' });
    expect(home.rows[1].progress.answered).toBe(0);
    expect(home.rows.every((r) => r.olderSet === null)).toBe(true);
    expect(home.needAttention).toBe(0);
  });

  it('marks drafts from an older criteria set and counts them with damaged drafts', () => {
    const old = draft({ id: 'old', criteriaSetVersion: older.version });
    const home = homeDrafts({ drafts: [old], damaged: [{ id: 'x', reason: 'not-json' }] }, set);
    expect(home.rows[0].olderSet).toBe('2025.2');
    expect(home.damaged).toEqual([{ id: 'x', reason: 'not-json' }]);
    expect(home.needAttention).toBe(2);
  });

  it('shows nothing for an empty store', () => {
    expect(homeDrafts({ drafts: [], damaged: [] }, set)).toEqual({ rows: [], damaged: [], needAttention: 0 });
  });
});

describe('updateToCurrentSet', () => {
  // A made-up older set where PA-01 had different points, and EE-09 has since been removed.
  const pa01 = set.criteria.find((c) => c.id === 'PA-01')!;
  const older: CriteriaSet = {
    ...set,
    version: '2025.2',
    criteria: [
      ...set.criteria.map((c) =>
        c.id === 'PA-01' && c.input.kind === 'select'
          ? { ...c, input: { ...c.input, options: c.input.options.map((o) => ({ ...o, points: o.points + 1 })) } }
          : c,
      ),
      { ...pa01, id: 'EE-09', pillar: 'energy' as const },
    ],
  };
  const sets = { '2025.2': older, '2026.1': set };
  const old = draft({ criteriaSetVersion: '2025.2', answers: { 'PA-01': 'fully', 'PA-04': true, 'EE-09': 'fully' } });

  it('keeps answers to unchanged criteria and clears changed and removed ones', () => {
    const updated = updateToCurrentSet(old, T1, sets, set);
    expect(updated.criteriaSetVersion).toBe('2026.1');
    expect(updated.answers).toEqual({ 'PA-04': true });
    expect(updated.updatedAt).toBe(T1);
    expect(updated.id).toBe(old.id);
    expect(old.answers).toHaveProperty('PA-01'); // the original isn't changed
  });

  it('keeps answers that fit the current set when the older set is not known', () => {
    const unknown = { ...old, criteriaSetVersion: '2024.1' };
    expect(updateToCurrentSet(unknown, T1, sets, set).answers).toEqual({ 'PA-01': 'fully', 'PA-04': true });
  });
});
