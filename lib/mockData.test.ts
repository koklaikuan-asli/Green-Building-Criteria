import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import type { AnswerValue, Criterion } from '@/lib/schema';
import { completeSampleAnswers, sampleAnswers } from './mockData';

const { criteria } = currentCriteriaSet;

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

});

describe('complete sample answers', () => {
  it('answer every criterion with an answer that fits it', () => {
    const complete = completeSampleAnswers();
    for (const c of criteria) expect(pointsFor(c, complete[c.id]), c.id).toBeDefined();
  });
});
