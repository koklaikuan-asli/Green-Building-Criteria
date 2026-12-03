import { describe, expect, it } from 'vitest';
import { currentCriteriaSet as set } from '@/config/criteria';
import { completeSampleAnswers, sampleAnswers } from '@/lib/mockData';
import type { Assessment } from '@/lib/schema';
import { scoreAssessment } from '@/lib/scoring';
import { reviewOf } from './review';

const project = { name: 'Residensi', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', floorAreaM2: 85 } as const;
const draft = (over: Partial<Assessment> = {}): Assessment => ({
  id: 'd1',
  project: { ...project },
  answers: {},
  criteriaSetVersion: set.version,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...over,
});

describe('review (#21)', () => {
  it('lists the unanswered criteria in criteria-set order, with their pillar', () => {
    const r = reviewOf(draft({ answers: sampleAnswers }), set);
    const expected = set.criteria.filter((c) => !Object.hasOwn(sampleAnswers, c.id));
    expect(r.gaps.map((g) => g.criterion.id)).toEqual(expected.map((c) => c.id));
    for (const g of r.gaps) expect(g.pillar.id).toBe(g.criterion.pillar);
  });

  it('counts an answer that doesn’t fit its criterion as a gap', () => {
    const r = reviewOf(draft({ answers: { 'PA-01': 'not-an-option', 'PA-04': true } }), set);
    expect(r.gaps.map((g) => g.criterion.id)).toContain('PA-01');
    expect(r.gaps.map((g) => g.criterion.id)).not.toContain('PA-04');
  });

  it('has no gaps when every criterion is answered', () => {
    const r = reviewOf(draft({ answers: completeSampleAnswers() }), set);
    expect(r.gaps).toEqual([]);
    expect(r.progress.complete).toBe(true);
  });

  it('gives each pillar its answered count and the scoring engine’s score', () => {
    const r = reviewOf(draft({ answers: sampleAnswers }), set);
    const score = scoreAssessment({ answers: sampleAnswers }, set);
    expect(r.pillars.map((p) => p.pillar.id)).toEqual(set.pillars.map((p) => p.id));
    r.pillars.forEach((p, i) => {
      expect(p.score).toEqual(score.pillars[i]);
      expect(p.answered).toBe(score.pillars[i].answeredCount);
      expect(p.total).toBe(score.pillars[i].criteriaCount);
    });
  });

  it('lists project details that are missing or out of range, in form order', () => {
    expect(reviewOf(draft(), set).projectProblems).toEqual([]);
    expect(reviewOf(draft({ project: { name: 'x', units: 0 } }), set).projectProblems).toEqual(['agency', 'state', 'units', 'unitType', 'floorAreaM2']);
    expect(reviewOf(draft({ project: { ...project, householdSize: 40 } }), set).projectProblems).toEqual(['householdSize']);
  });
});
