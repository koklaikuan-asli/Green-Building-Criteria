import { describe, expect, it } from 'vitest';
import { currentCriteriaSet as set } from '@/config/criteria';
import { completeSampleAnswers, sampleAnswers } from '@/lib/mockData';
import type { Criterion } from '@/lib/schema';
import { scoreAssessment } from '@/lib/scoring';
import { answerText, bandWidths, unansweredGain } from './scorecard';

const labels = { yes: 'Yes', no: 'No' };
const base = { pillar: 'energy' as const, title: 't', description: 'd', sources: [], maxPoints: 4 };

describe('scorecard helpers (#22)', () => {
  it('shows a yes/no, select or number answer as words', () => {
    const yesNo: Criterion = { ...base, id: 'X-01', input: { kind: 'boolean' } };
    const select: Criterion = { ...base, id: 'X-02', input: { kind: 'select', options: [{ value: 'all', label: 'All units', points: 4 }] } };
    const num: Criterion = { ...base, id: 'X-03', input: { kind: 'number', unit: 'kWh', bands: [{ points: 4 }] } };
    expect(answerText(yesNo, true, labels)).toBe('Yes');
    expect(answerText(yesNo, false, labels)).toBe('No');
    expect(answerText(select, 'all', labels)).toBe('All units');
    expect(answerText(num, 12, labels)).toBe('12 kWh');
  });

  it('shows nothing for a missing answer or one that doesn’t fit', () => {
    const select: Criterion = { ...base, id: 'X-02', input: { kind: 'select', options: [{ value: 'all', label: 'All units', points: 4 }] } };
    expect(answerText(select, undefined, labels)).toBeNull();
    expect(answerText(select, 'gone', labels)).toBeNull();
    expect(answerText(select, true, labels)).toBeNull();
  });

  it('adds up what the unanswered criteria could add to the overall score', () => {
    const score = scoreAssessment({ answers: sampleAnswers }, set);
    const expected = score.gains.filter((g) => score.unanswered.includes(g.criterionId)).reduce((n, g) => n + g.overallGain, 0);
    expect(unansweredGain(score)).toBeCloseTo(expected);
    expect(unansweredGain(score)).toBeGreaterThan(0);
    expect(unansweredGain(scoreAssessment({ answers: completeSampleAnswers() }, set))).toBe(0);
  });

  it('gives each band its share of the scale, adding up to 100', () => {
    const widths = bandWidths(set);
    expect(widths.map((b) => b.id)).toEqual(set.bands.map((b) => b.id));
    expect(widths.reduce((n, b) => n + b.width, 0)).toBe(100);
    expect(bandWidths({ bands: [{ id: 'not-ready', label: 'A', minPct: 0 }, { id: 'good', label: 'B', minPct: 70 }] }).map((b) => b.width)).toEqual([70, 30]);
  });
});
