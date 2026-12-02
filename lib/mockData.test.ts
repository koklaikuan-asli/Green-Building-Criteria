import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import type { AnswerValue, Criterion } from '@/lib/schema';
import { bandFor, completeSampleAnswers, gains, pillarResults, sampleAnswers, sampleCriterionRows } from './mockData';

const { criteria, pillars } = currentCriteriaSet;

/** Points a sample answer earns, or undefined if it doesn't fit the criterion. */
function pointsFor(c: Criterion, answer: AnswerValue): number | undefined {
  switch (c.input.kind) {
    case 'boolean':
      return typeof answer === 'boolean' ? (answer ? c.maxPoints : 0) : undefined;
    case 'select':
      return c.input.options.find((o) => o.value === answer)?.points;
    case 'number':
      return undefined;
  }
}

describe('mock sample answers', () => {
  it('only answer criteria in the current set, with a valid answer', () => {
    for (const [id, answer] of Object.entries(sampleAnswers)) {
      const c = criteria.find((x) => x.id === id);
      expect(c, id).toBeDefined();
      expect(pointsFor(c!, answer), id).toBeDefined();
    }
  });

  it('add up to the points and answered counts the mock results show', () => {
    for (const p of pillars) {
      const inPillar = criteria.filter((c) => c.pillar === p.id);
      const answered = inPillar.filter((c) => c.id in sampleAnswers);
      const earned = answered.reduce((sum, c) => sum + pointsFor(c, sampleAnswers[c.id])!, 0);
      const available = inPillar.reduce((sum, c) => sum + c.maxPoints, 0);
      const result = pillarResults.find((r) => r.key === p.id);
      expect(result?.name).toBe(p.name);
      expect(result?.answered).toBe(`${answered.length} of ${inPillar.length} answered`);
      expect(result?.points).toBe(`${earned} of ${available} pts`);
    }
  });
});

describe('bandFor', () => {
  it('uses the band thresholds from the criteria set', () => {
    expect(bandFor(0).label).toBe('Not ready');
    expect(bandFor(39).label).toBe('Not ready');
    expect(bandFor(40).label).toBe('Emerging');
    expect(bandFor(59).label).toBe('Emerging');
    expect(bandFor(60).label).toBe('Good');
    expect(bandFor(79).label).toBe('Good');
    expect(bandFor(80).label).toBe('Strong');
    expect(bandFor(100)).toEqual({ label: 'Strong', className: 'pill pill-strong' });
  });
});

describe('sample criterion rows (All criteria view)', () => {
  const rows = sampleCriterionRows();

  it('has one row per criterion, with the 4 gaps the Scorecard reports', () => {
    expect(rows.map((r) => r.id)).toEqual(criteria.map((c) => c.id));
    expect(rows.filter((r) => r.answer === null).map((r) => r.id)).toEqual(['PA-04', 'EE-05', 'WE-02', 'SM-02']);
    for (const r of rows.filter((x) => x.answer === null)) expect(r.points).toBe(0);
  });

  it('adds up to the pillar points the mock results show', () => {
    for (const p of pillarResults) {
      const inPillar = rows.filter((r) => r.pillar === p.key);
      const earned = inPillar.reduce((n, r) => n + r.points, 0);
      const available = inPillar.reduce((n, r) => n + r.maxPoints, 0);
      expect(p.points).toBe(`${earned} of ${available} pts`);
    }
  });

  it('matches the overall gains on the Scorecard', () => {
    for (const g of gains) {
      const row = rows.find((r) => r.id === g.id);
      expect(`+${row!.overallGain.toFixed(1)} pts`, g.id).toBe(g.gain);
    }
  });

  it('leaves nothing to gain once every criterion is maxed', () => {
    const complete = sampleCriterionRows(completeSampleAnswers());
    expect(complete.every((r) => r.answer !== null)).toBe(true);
    // Gaps are filled with the top option; criteria answered below the top still have a gain.
    expect(complete.find((r) => r.id === 'WE-02')?.overallGain).toBe(0);
  });
});
