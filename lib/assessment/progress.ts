import type { Assessment, CriteriaSet, PillarId } from '@/lib/schema';
import { checkAnswer } from './answers';

// How much of an assessment is answered (issue #9): for the Home progress column,
// the Pillar side panels and the Review gaps list. Pure.

export interface PillarProgress {
  pillarId: PillarId;
  answered: number;
  total: number;
}

export interface Progress {
  pillars: PillarProgress[];
  answered: number;
  total: number;
  /** Share answered, 0–1. */
  fraction: number;
  /** Pillars with every criterion answered, e.g. "2 of 4 pillars" on Home. */
  pillarsComplete: number;
  complete: boolean;
  /** IDs of criteria not answered, in criteria-set order (Review "Answer now" list). */
  unanswered: string[];
}

/**
 * Counts only answers that fit the criteria set, so a leftover answer for a removed
 * criterion or option (e.g. from an older set) counts as not answered.
 */
export function progressOf(a: Assessment, set: CriteriaSet): Progress {
  const isAnswered = (id: string) => Object.hasOwn(a.answers, id) && checkAnswer(set, id, a.answers[id]).ok;
  const pillars = set.pillars.map((p) => {
    const inPillar = set.criteria.filter((c) => c.pillar === p.id);
    return { pillarId: p.id, answered: inPillar.filter((c) => isAnswered(c.id)).length, total: inPillar.length };
  });
  const total = set.criteria.length;
  const unanswered = set.criteria.filter((c) => !isAnswered(c.id)).map((c) => c.id);
  const answered = total - unanswered.length;
  return {
    pillars,
    answered,
    total,
    fraction: total === 0 ? 0 : answered / total,
    pillarsComplete: pillars.filter((p) => p.total > 0 && p.answered === p.total).length,
    complete: unanswered.length === 0,
    unanswered,
  };
}
