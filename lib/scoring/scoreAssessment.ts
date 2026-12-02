import type {
  AnswerValue,
  Answers,
  BandId,
  BandThreshold,
  Criterion,
  CriteriaSet,
  CriterionScore,
  PillarScore,
  PointsGain,
  ScoreResult,
} from '@/lib/schema';
import { RESULT_LABEL } from '@/lib/schema';

// The scoring engine (issue #10, ARCHITECTURE.md §5.2). Pure TypeScript (ADR-03):
// no React, no I/O, no clock, no randomness. Same input, same output.

/** What the engine needs from an assessment: its answers, keyed by criterion ID. */
export interface AssessmentInput {
  answers: Answers;
}

/**
 * Points an answer earns on its criterion, from 0 to `maxPoints`, or null when the answer
 * doesn't fit the criterion's input rule (wrong type, unknown option, negative or non-finite
 * number). An answer that doesn't fit is scored as unanswered.
 */
export function pointsForAnswer(criterion: Criterion, value: AnswerValue): number | null {
  const { input, maxPoints } = criterion;
  let points: number;
  switch (input.kind) {
    case 'boolean':
      if (typeof value !== 'boolean') return null;
      points = value ? maxPoints : 0;
      break;
    case 'select': {
      if (typeof value !== 'string') return null;
      const option = input.options.find((o) => o.value === value);
      if (!option) return null;
      points = option.points;
      break;
    }
    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
      const band = input.bands.find((b) => (b.min === undefined || value >= b.min) && (b.max === undefined || value < b.max));
      points = band?.points ?? 0;
      break;
    }
  }
  return Math.min(Math.max(points, 0), maxPoints);
}

/**
 * The band for an overall score. Uses the score rounded to a whole percent, as screens show it,
 * so the band pill never disagrees with the number beside it (e.g. 39.6 shows as "40%, Emerging").
 */
export function bandForScore(overallPct: number, bands: BandThreshold[]): BandId {
  const shown = Math.round(overallPct);
  let band = bands[0];
  for (const b of bands) if (shown >= b.minPct) band = b;
  return band.id;
}

export function scoreAssessment(input: AssessmentInput, set: CriteriaSet): ScoreResult {
  const criteria: CriterionScore[] = set.criteria.map((c) => {
    const value = Object.hasOwn(input.answers, c.id) ? input.answers[c.id] : undefined;
    const points = value === undefined ? null : pointsForAnswer(c, value);
    return { criterionId: c.id, pillar: c.pillar, answered: points !== null, points: points ?? 0, maxPoints: c.maxPoints };
  });

  const pillars: PillarScore[] = set.pillars.map((p) => {
    const inPillar = criteria.filter((c) => c.pillar === p.id);
    const earned = inPillar.reduce((n, c) => n + c.points, 0);
    const available = inPillar.reduce((n, c) => n + c.maxPoints, 0);
    return {
      pillar: p.id,
      earned,
      available,
      pct: available > 0 ? (earned / available) * 100 : 0,
      answeredCount: inPillar.filter((c) => c.answered).length,
      criteriaCount: inPillar.length,
    };
  });

  const overallPct = set.pillars.reduce((sum, p, i) => sum + p.weight * pillars[i].pct, 0);

  // Gain to the overall score if a criterion were maxed: its missing points as a share of
  // its pillar, times the pillar's weight. Largest first; ties keep criteria set order.
  const gains: PointsGain[] = criteria
    .map((c) => {
      const pillarIndex = set.pillars.findIndex((p) => p.id === c.pillar);
      const available = pillarIndex === -1 ? 0 : pillars[pillarIndex].available;
      const weight = pillarIndex === -1 ? 0 : set.pillars[pillarIndex].weight;
      const overallGain = available > 0 ? ((c.maxPoints - c.points) / available) * weight * 100 : 0;
      return { criterionId: c.criterionId, overallGain };
    })
    .filter((g) => g.overallGain > 0)
    .sort((a, b) => b.overallGain - a.overallGain);

  return {
    label: RESULT_LABEL,
    overallPct,
    band: bandForScore(overallPct, set.bands),
    pillars,
    criteria,
    unanswered: criteria.filter((c) => !c.answered).map((c) => c.criterionId),
    gains,
  };
}
