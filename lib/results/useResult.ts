'use client';

import { useMemo } from 'react';
import { useAssessment } from '@/lib/assessment/useAssessment';
import { buildResult, type BuildResultOutcome } from './buildResult';

/**
 * The result for a draft, for the Scorecard and Impact screens (issue #13). Loads the draft
 * like the other screens do, so `state` gives the same loading, missing, damaged and
 * storage-error states. `outcome` is null until the draft is ready, and is rebuilt only when
 * the draft or the factor set version changes.
 *
 * Leave `factorSetVersion` out for a new result (the current factor set); pass a result's
 * recorded `factorSetVersion` to re-run it with the factors it was made with.
 */
export function useResult(
  id: string,
  factorSetVersion?: string,
): { state: ReturnType<typeof useAssessment>['state']; outcome: BuildResultOutcome | null } {
  const { state } = useAssessment(id);
  const assessment = state.status === 'ready' ? state.assessment : null;
  const outcome = useMemo(
    () => (assessment ? buildResult(assessment, { factorSetVersion }) : null),
    [assessment, factorSetVersion],
  );
  return { state, outcome };
}
