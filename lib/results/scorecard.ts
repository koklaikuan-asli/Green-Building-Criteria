import type { AnswerValue, BandId, Criterion, CriteriaSet, ScoreResult } from '@/lib/schema';

// What the Results screens show from a result (issue #22): the answer as words, how much the
// unanswered criteria could add, and each band's share of the 0–100 scale. Pure; the numbers
// all come from the scoring engine (#10) through the result (#13).

/** An answer as the Results screens show it, or null when there is none that fits the criterion. */
export function answerText(c: Criterion, value: AnswerValue | undefined, labels: { yes: string; no: string }): string | null {
  if (value === undefined) return null;
  switch (c.input.kind) {
    case 'boolean':
      return typeof value === 'boolean' ? (value ? labels.yes : labels.no) : null;
    case 'select':
      return c.input.options.find((o) => o.value === value)?.label ?? null;
    case 'number':
      return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? `${value} ${c.input.unit}` : null;
  }
}

/** How much the overall score (0–100) could rise if every unanswered criterion got full points. */
export function unansweredGain(score: ScoreResult): number {
  const unanswered = new Set(score.unanswered);
  return score.gains.filter((g) => unanswered.has(g.criterionId)).reduce((sum, g) => sum + g.overallGain, 0);
}

/** Each band's width on the 0–100 band scale, in band order (lowest first). */
export function bandWidths(set: Pick<CriteriaSet, 'bands'>): { id: BandId; label: string; width: number }[] {
  return set.bands.map((b, i) => ({ id: b.id, label: b.label, width: (set.bands[i + 1]?.minPct ?? 100) - b.minPct }));
}

/** Band pill colours. Each pill's text and background pass WCAG AA (scripts/check-contrast.mjs). */
export const bandTone: Record<BandId, 'green' | 'amber' | 'red' | 'strong'> = {
  'not-ready': 'red',
  emerging: 'amber',
  good: 'green',
  strong: 'strong',
};
