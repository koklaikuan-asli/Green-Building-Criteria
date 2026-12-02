import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import { gains as mockGains, sampleAnswers, sampleCriterionRows } from '@/lib/mockData';
import type { Answers, CriteriaSet, Criterion } from '@/lib/schema';
import { RESULT_LABEL } from '@/lib/schema';
import { bandForScore, pointsForAnswer, scoreAssessment } from './scoreAssessment';

const set = currentCriteriaSet;
const pillar = (result: ReturnType<typeof scoreAssessment>, id: string) => result.pillars.find((p) => p.pillar === id)!;
const gainOf = (result: ReturnType<typeof scoreAssessment>, id: string) =>
  result.gains.find((g) => g.criterionId === id)?.overallGain;

/** Every criterion answered with its top-scoring answer. */
function maxedAnswers(s: CriteriaSet): Answers {
  const answers: Answers = {};
  for (const c of s.criteria) {
    if (c.input.kind === 'boolean') answers[c.id] = true;
    else if (c.input.kind === 'select') answers[c.id] = c.input.options.reduce((a, b) => (b.points > a.points ? b : a)).value;
    else answers[c.id] = c.input.bands.reduce((a, b) => (b.points > a.points ? b : a)).min ?? 0;
  }
  return answers;
}

describe('scoreAssessment: the mockup example', () => {
  const result = scoreAssessment({ answers: sampleAnswers }, set);

  it('scores Passive 7/10, Energy 6/10, Water 3/8, Materials 6/10', () => {
    expect(result.pillars.map((p) => [p.pillar, p.earned, p.available])).toEqual([
      ['passive', 7, 10],
      ['energy', 6, 10],
      ['water', 3, 8],
      ['materials', 6, 10],
    ]);
    expect(pillar(result, 'water').pct).toBe(37.5);
    expect(result.pillars.map((p) => `${p.answeredCount} of ${p.criteriaCount}`)).toEqual([
      '4 of 5',
      '4 of 5',
      '3 of 4',
      '4 of 5',
    ]);
  });

  it('gives 57% overall, Emerging, labelled indicative pre-screening', () => {
    expect(result.overallPct).toBeCloseTo(56.875, 10);
    expect(Math.round(result.overallPct)).toBe(57);
    expect(result.band).toBe('emerging');
    expect(result.label).toBe(RESULT_LABEL);
  });

  it('lists the 4 unanswered criteria, scored 0, in criteria set order', () => {
    expect(result.unanswered).toEqual(['PA-04', 'EE-05', 'WE-02', 'SM-02']);
    for (const id of result.unanswered) {
      const c = result.criteria.find((x) => x.criterionId === id)!;
      expect(c).toMatchObject({ answered: false, points: 0 });
    }
  });

  it('has one breakdown row per criterion, in criteria set order', () => {
    expect(result.criteria.map((c) => c.criterionId)).toEqual(set.criteria.map((c) => c.id));
  });

  it('matches the gains on the Scorecard (WE-02 +6.3 pts, PA-04 +5.0 pts)', () => {
    expect(gainOf(result, 'WE-02')).toBeCloseTo(6.25, 10);
    expect(gainOf(result, 'PA-04')).toBeCloseTo(5, 10);
    for (const g of mockGains) expect(`+${gainOf(result, g.id)!.toFixed(1)} pts`, g.id).toBe(g.gain);
  });

  it('lists gains largest first, ties in criteria set order, and leaves out maxed criteria', () => {
    expect(result.gains.slice(0, 5).map((g) => g.criterionId)).toEqual(['WE-02', 'WE-04', 'PA-04', 'EE-05', 'SM-02']);
    for (let i = 1; i < result.gains.length; i++) {
      expect(result.gains[i - 1].overallGain).toBeGreaterThanOrEqual(result.gains[i].overallGain);
    }
    expect(gainOf(result, 'PA-01')).toBeUndefined(); // "Fully", already maxed
  });

  it('agrees with the mockup helper for every criterion', () => {
    for (const row of sampleCriterionRows()) {
      const c = result.criteria.find((x) => x.criterionId === row.id)!;
      expect(c.points, row.id).toBe(row.points);
      expect(gainOf(result, row.id) ?? 0, row.id).toBeCloseTo(row.overallGain, 10);
    }
  });
});

describe('scoreAssessment: edge cases', () => {
  it('scores nothing answered as 0%, Not ready, with everything listed', () => {
    const result = scoreAssessment({ answers: {} }, set);
    expect(result.overallPct).toBe(0);
    expect(result.band).toBe('not-ready');
    expect(result.unanswered).toEqual(set.criteria.map((c) => c.id));
    for (const p of result.pillars) expect(p).toMatchObject({ earned: 0, pct: 0, answeredCount: 0 });
    expect(result.gains).toHaveLength(set.criteria.length);
    // Total available gain is the whole score.
    expect(result.gains.reduce((n, g) => n + g.overallGain, 0)).toBeCloseTo(100, 10);
  });

  it('scores everything maxed as 100%, Strong, with nothing to gain', () => {
    const result = scoreAssessment({ answers: maxedAnswers(set) }, set);
    expect(result.overallPct).toBeCloseTo(100, 10);
    expect(result.band).toBe('strong');
    expect(result.unanswered).toEqual([]);
    expect(result.gains).toEqual([]);
    for (const p of result.pillars) expect(p.pct).toBe(100);
  });

  it('treats an answer that does not fit its criterion as unanswered, and ignores unknown IDs', () => {
    const result = scoreAssessment({ answers: { 'PA-01': 'not-an-option', 'PA-04': 'yes', 'XX-99': true } }, set);
    expect(result.unanswered).toContain('PA-01');
    expect(result.unanswered).toContain('PA-04');
    expect(result.criteria.map((c) => c.criterionId)).not.toContain('XX-99');
    expect(result.overallPct).toBe(0);
  });

  it('scores a No as answered with 0 points', () => {
    const result = scoreAssessment({ answers: { 'PA-04': false } }, set);
    expect(result.criteria.find((c) => c.criterionId === 'PA-04')).toMatchObject({ answered: true, points: 0 });
    expect(result.unanswered).not.toContain('PA-04');
  });
});

describe('scoreAssessment: determinism', () => {
  it('gives the same output for the same input', () => {
    const a = scoreAssessment({ answers: sampleAnswers }, set);
    const b = scoreAssessment({ answers: { ...sampleAnswers } }, set);
    expect(b).toEqual(a);
    expect(JSON.stringify(scoreAssessment({ answers: sampleAnswers }, set))).toBe(JSON.stringify(a));
  });

  it('does not depend on the order answers were given in', () => {
    const reversed = Object.fromEntries(Object.entries(sampleAnswers).reverse());
    expect(scoreAssessment({ answers: reversed }, set)).toEqual(scoreAssessment({ answers: sampleAnswers }, set));
  });

  it('does not change its inputs', () => {
    const answers = { ...sampleAnswers };
    const snapshot = structuredClone(set);
    scoreAssessment({ answers }, set);
    expect(answers).toEqual(sampleAnswers);
    expect(set).toEqual(snapshot);
  });
});

describe('scoreAssessment: weights and number criteria', () => {
  const numberCriterion: Criterion = {
    id: 'EE-09',
    pillar: 'energy',
    title: 'Test number criterion',
    description: '',
    sources: [],
    maxPoints: 4,
    input: {
      kind: 'number',
      unit: 'W/m²',
      bands: [
        { max: 30, points: 4 },
        { min: 30, max: 45, points: 2 },
        { min: 45, points: 0 },
      ],
    },
  };
  const testSet: CriteriaSet = {
    ...set,
    pillars: set.pillars.map((p) => ({ ...p, weight: p.id === 'energy' ? 0.7 : 0.1 })),
    criteria: [...set.criteria, numberCriterion],
  };

  it('scores a number by its bands, min inclusive and max exclusive', () => {
    expect(pointsForAnswer(numberCriterion, 0)).toBe(4);
    expect(pointsForAnswer(numberCriterion, 29.9)).toBe(4);
    expect(pointsForAnswer(numberCriterion, 30)).toBe(2);
    expect(pointsForAnswer(numberCriterion, 45)).toBe(0);
    expect(pointsForAnswer(numberCriterion, -1)).toBeNull();
    expect(pointsForAnswer(numberCriterion, '30')).toBeNull();
  });

  it('scores a number that falls in no band as 0', () => {
    const gappy: Criterion = { ...numberCriterion, input: { kind: 'number', unit: 'x', bands: [{ min: 10, max: 20, points: 3 }] } };
    expect(pointsForAnswer(gappy, 5)).toBe(0);
    expect(pointsForAnswer(gappy, 15)).toBe(3);
  });

  it('caps points at maxPoints', () => {
    const generous: Criterion = { ...numberCriterion, input: { kind: 'number', unit: 'x', bands: [{ points: 9 }] } };
    expect(pointsForAnswer(generous, 1)).toBe(4);
  });

  it('weights pillars by the weights in config', () => {
    const result = scoreAssessment({ answers: { 'EE-09': 20 } }, testSet);
    expect(pillar(result, 'energy')).toMatchObject({ earned: 4, available: 14, criteriaCount: 6 });
    expect(result.overallPct).toBeCloseTo((4 / 14) * 100 * 0.7, 10);
    expect(gainOf(result, 'EE-01')).toBeCloseTo((2 / 14) * 0.7 * 100, 10);
    expect(gainOf(result, 'PA-01')).toBeCloseTo((2 / 10) * 0.1 * 100, 10);
  });
});

describe('bandForScore', () => {
  it('uses the thresholds from config, on the score as shown', () => {
    expect(bandForScore(0, set.bands)).toBe('not-ready');
    expect(bandForScore(39.4, set.bands)).toBe('not-ready');
    expect(bandForScore(39.6, set.bands)).toBe('emerging');
    expect(bandForScore(59.999999, set.bands)).toBe('good');
    expect(bandForScore(79, set.bands)).toBe('good');
    expect(bandForScore(80, set.bands)).toBe('strong');
    expect(bandForScore(100, set.bands)).toBe('strong');
  });
});
