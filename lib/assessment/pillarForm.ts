import type { AnswerValue, Criterion, CriterionSource } from '@/lib/schema';

// The Pillar screens (issue #20): the answer buttons for a criterion from its input in the
// criteria set (#7). Pure; the screen text comes from the caller.

/**
 * A criterion's scheme references on one line, e.g. "GBI EQ4 Daylighting · GreenRE RES 1-3 Daylighting".
 * `noEquivalent` stands in for a scheme with no equivalent clause.
 */
export function sourcesText(sources: CriterionSource[], noEquivalent: string): string {
  return sources.map((s) => `${s.scheme} ${s.ref ?? noEquivalent}`).join(' · ');
}

/** One answer button. */
export interface Choice {
  label: string;
  points: number;
  answer: AnswerValue;
}

/**
 * The answer buttons for a yes/no or select criterion, in config order (No before Yes).
 * A number criterion has none: it takes a number input instead.
 */
export function choicesFor(c: Criterion, labels: { no: string; yes: string }): Choice[] {
  switch (c.input.kind) {
    case 'boolean':
      return [
        { label: labels.no, points: 0, answer: false },
        { label: labels.yes, points: c.maxPoints, answer: true },
      ];
    case 'select':
      return c.input.options.map((o) => ({ label: o.label, points: o.points, answer: o.value }));
    case 'number':
      return [];
  }
}

/** What a number input holds, as an answer: blank clears it; a negative or non-number isn't valid. */
export function numberAnswerFromInput(text: string): { kind: 'clear' } | { kind: 'answer'; value: number } | { kind: 'invalid' } {
  if (text.trim() === '') return { kind: 'clear' };
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? { kind: 'answer', value: n } : { kind: 'invalid' };
}
