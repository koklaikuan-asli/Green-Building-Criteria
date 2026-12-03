import { describe, expect, it } from 'vitest';
import { currentCriteriaSet as set } from '@/config/criteria';
import { sampleAnswers } from '@/lib/mockData';
import type { Assessment, CriteriaSet } from '@/lib/schema';
import { newAssessment } from './draft';
import { stepsOf } from './steps';

const T0 = '2026-12-01T10:00:00.000Z';
const fullProject: Assessment['project'] = {
  name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', floorAreaM2: 85,
};
const allAnswers = () =>
  Object.fromEntries(set.criteria.map((c) => [c.id, c.input.kind === 'boolean' ? true : c.input.kind === 'select' ? c.input.options[0].value : 0]));
const statuses = (a: Assessment, s: CriteriaSet = set) => stepsOf(a, s).map((x) => `${x.id}:${x.status}`);

describe('stepsOf', () => {
  it('lists Project, one step per pillar in config order, then Review, numbered from 1', () => {
    const steps = stepsOf(newAssessment('a', set, T0), set);
    expect(steps.map((s) => s.id)).toEqual(['project', ...set.pillars.map((p) => p.id), 'review']);
    expect(steps.map((s) => s.n)).toEqual(steps.map((_, i) => i + 1));
    expect(steps.map((s) => s.kind)).toEqual(['project', ...set.pillars.map(() => 'pillar'), 'review']);
  });

  it('marks every step not started on a new draft', () => {
    expect(stepsOf(newAssessment('a', set, T0), set).every((s) => s.status === 'not-started')).toBe(true);
  });

  it('marks pillars from progressOf: partly answered, done, not started', () => {
    const a: Assessment = { ...newAssessment('a', set, T0), answers: { ...sampleAnswers, 'PA-04': true } };
    expect(statuses(a)).toEqual([
      'project:not-started', 'passive:done', 'energy:in-progress', 'water:in-progress', 'materials:in-progress', 'review:in-progress',
    ]);
    const onlyWater: Assessment = { ...newAssessment('a', set, T0), answers: { 'WE-03': true } };
    expect(statuses(onlyWater)).toContain('passive:not-started');
    expect(statuses(onlyWater)).toContain('water:in-progress');
  });

  it('does not count answers that no longer fit the criteria set', () => {
    const a: Assessment = { ...newAssessment('a', set, T0), answers: { 'PA-01': 'no-such-option' } };
    expect(statuses(a)).toContain('passive:not-started');
  });

  it('marks Project done only when the details pass the full schema, and partly done when some are filled', () => {
    const some: Assessment = { ...newAssessment('a', set, T0), project: { name: 'Block A' } };
    expect(stepsOf(some, set)[0].status).toBe('in-progress');
    const outOfRange: Assessment = { ...newAssessment('a', set, T0), project: { ...fullProject, units: 0 } };
    expect(stepsOf(outOfRange, set)[0].status).toBe('in-progress');
    const full: Assessment = { ...newAssessment('a', set, T0), project: fullProject };
    expect(stepsOf(full, set)[0].status).toBe('done');
  });

  it('marks Review done only when every other step is done', () => {
    const answered: Assessment = { ...newAssessment('a', set, T0), answers: allAnswers() };
    expect(stepsOf(answered, set).at(-1)?.status).toBe('in-progress'); // project details missing
    expect(stepsOf({ ...answered, project: fullProject }, set).every((s) => s.status === 'done')).toBe(true);
  });

  it('follows the pillars of the criteria set it is given', () => {
    const twoPillars: CriteriaSet = { ...set, pillars: set.pillars.slice(0, 2) };
    expect(stepsOf(newAssessment('a', twoPillars, T0), twoPillars).map((s) => s.id)).toEqual(['project', 'passive', 'energy', 'review']);
  });
});

describe('the mockup sample draft', () => {
  it('is a valid draft, so the step bar shows its real progress', async () => {
    const { sampleAssessment } = await import('@/lib/mockData');
    const { assessmentSchema } = await import('@/lib/schema');
    expect(assessmentSchema.safeParse(sampleAssessment).success).toBe(true);
    expect(statuses(sampleAssessment)).toEqual([
      'project:done', 'passive:in-progress', 'energy:in-progress', 'water:in-progress', 'materials:in-progress', 'review:in-progress',
    ]);
  });
});
