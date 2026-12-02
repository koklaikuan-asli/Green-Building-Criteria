import type { AnswerValue, Criterion, CriteriaSet } from '@/lib/schema';

// Whether an answer fits its criterion in a criteria set (issue #9). Pure: no React, no storage.

export type AnswerProblem =
  /** No criterion with that ID in the set. */
  | 'unknown-criterion'
  /** e.g. a string for a yes/no criterion. */
  | 'wrong-type'
  /** A select value that isn't one of the criterion's options. */
  | 'unknown-option'
  /** A number that is negative, or not finite. */
  | 'out-of-range';

export type AnswerCheck = { ok: true; criterion: Criterion } | { ok: false; problem: AnswerProblem };

export function checkAnswer(set: CriteriaSet, criterionId: string, value: AnswerValue): AnswerCheck {
  const criterion = set.criteria.find((c) => c.id === criterionId);
  if (!criterion) return { ok: false, problem: 'unknown-criterion' };
  switch (criterion.input.kind) {
    case 'boolean':
      return typeof value === 'boolean' ? { ok: true, criterion } : { ok: false, problem: 'wrong-type' };
    case 'select':
      if (typeof value !== 'string') return { ok: false, problem: 'wrong-type' };
      return criterion.input.options.some((o) => o.value === value)
        ? { ok: true, criterion }
        : { ok: false, problem: 'unknown-option' };
    case 'number':
      if (typeof value !== 'number') return { ok: false, problem: 'wrong-type' };
      return Number.isFinite(value) && value >= 0 ? { ok: true, criterion } : { ok: false, problem: 'out-of-range' };
  }
}
