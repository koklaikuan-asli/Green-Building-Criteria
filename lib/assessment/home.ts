import { criteriaSets as knownCriteriaSets, currentCriteriaSet } from '@/config/criteria';
import type { DamagedDraft, DraftList } from '@/lib/persistence';
import type { Assessment, CriteriaSet } from '@/lib/schema';
import { compareVersions, updateAnswers } from '@/lib/transfer/importDraft';
import { progressOf, type Progress } from './progress';
import { criteriaSetFor } from './session';
import { stepsOf, type StepId } from './steps';

// The drafts on Home (issue #18): what each row shows and where Continue goes. Pure.

/** Where opening a draft goes: its first unfinished step, or Results when nothing is left. */
export type DraftDestination = { kind: 'step'; step: StepId } | { kind: 'results' };

/**
 * The first step that isn't done (Project details, then the pillars in order), or Results
 * when project details and every pillar are done. Review has nothing of its own to finish.
 */
export function destinationOf(a: Assessment, set: CriteriaSet): DraftDestination {
  const open = stepsOf(a, set).find((s) => s.kind !== 'review' && s.status !== 'done');
  return open ? { kind: 'step', step: open.id } : { kind: 'results' };
}

export interface DraftRow {
  id: string;
  assessment: Assessment;
  /** Progress against the draft's own criteria set. */
  progress: Progress;
  destination: DraftDestination;
  /** The draft's criteria set version when it is older than the current one, else null. */
  olderSet: string | null;
}

export interface HomeDrafts {
  /** Readable drafts, most recently edited first (the order the store gives). */
  rows: DraftRow[];
  damaged: DamagedDraft[];
  /** Drafts that need attention: made with an older criteria set, or can't be read. */
  needAttention: number;
}

export function homeDrafts(list: DraftList, current: CriteriaSet = currentCriteriaSet): HomeDrafts {
  const rows = list.drafts.map((assessment): DraftRow => {
    const set = criteriaSetFor(assessment.criteriaSetVersion);
    const older = compareVersions(assessment.criteriaSetVersion, current.version) < 0;
    return {
      id: assessment.id,
      assessment,
      progress: progressOf(assessment, set),
      destination: destinationOf(assessment, set),
      olderSet: older ? assessment.criteriaSetVersion : null,
    };
  });
  return { rows, damaged: list.damaged, needAttention: rows.filter((r) => r.olderSet).length + list.damaged.length };
}

/**
 * A draft from an older criteria set, updated to the current one ("Update and open"): answers
 * to unchanged criteria are kept, changed and removed ones are cleared (the same rule as
 * importing an older file, #14). Dated `now`, because its answers changed.
 */
export function updateToCurrentSet(
  a: Assessment,
  now: string,
  sets: Readonly<Record<string, CriteriaSet>> = knownCriteriaSets,
  current: CriteriaSet = currentCriteriaSet,
): Assessment {
  const from = Object.hasOwn(sets, a.criteriaSetVersion) ? sets[a.criteriaSetVersion] : undefined;
  const { answers } = updateAnswers(a.answers, from, current);
  return { ...a, answers, criteriaSetVersion: current.version, updatedAt: now };
}
