import { projectDetailsSchema, type Assessment, type CriteriaSet, type PillarId } from '@/lib/schema';
import { progressOf, type Progress } from './progress';

// The assessment's steps and how far each one has got, for the step bar (issue #17).
// Project details, one step per pillar in the criteria set, then Review. Pure.

export type StepStatus = 'done' | 'in-progress' | 'not-started';

export type StepId = 'project' | PillarId | 'review';

export interface Step {
  id: StepId;
  kind: 'project' | 'pillar' | 'review';
  /** 1-based, as shown in the step bar. */
  n: number;
  status: StepStatus;
}

function projectStatus(a: Assessment): StepStatus {
  if (projectDetailsSchema.safeParse(a.project).success) return 'done';
  return Object.values(a.project).some((v) => v !== undefined) ? 'in-progress' : 'not-started';
}

/**
 * The steps of an assessment with their status. A pillar is done when every criterion in it
 * is answered, using progressOf(). Project details are done when they pass the full project
 * schema. Review has nothing of its own to answer, so it is done when every other step is.
 */
export function stepsOf(a: Assessment, set: CriteriaSet, progress: Progress = progressOf(a, set)): Step[] {
  const project = projectStatus(a);
  const pillars: Step[] = set.pillars.map((p, i) => {
    const pp = progress.pillars.find((x) => x.pillarId === p.id);
    const answered = pp?.answered ?? 0;
    const total = pp?.total ?? 0;
    // A pillar with no criteria has nothing to answer, so it counts as done.
    const status: StepStatus = answered === total ? 'done' : answered > 0 ? 'in-progress' : 'not-started';
    return { id: p.id, kind: 'pillar', n: i + 2, status };
  });
  const before = [project, ...pillars.map((s) => s.status)];
  const review: StepStatus = before.every((s) => s === 'done')
    ? 'done'
    : before.some((s) => s !== 'not-started')
      ? 'in-progress'
      : 'not-started';
  return [{ id: 'project', kind: 'project', n: 1, status: project }, ...pillars, { id: 'review', kind: 'review', n: pillars.length + 2, status: review }];
}
