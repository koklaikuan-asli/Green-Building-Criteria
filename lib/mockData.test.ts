import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import type { AnswerValue, Criterion } from '@/lib/schema';
import { bandFor, pillarResults, sampleAnswers } from './mockData';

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
