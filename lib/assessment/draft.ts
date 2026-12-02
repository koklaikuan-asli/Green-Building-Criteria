import type { AnswerValue, Assessment, CriteriaSet, ProjectDetailsDraft } from '@/lib/schema';
import { checkAnswer, type AnswerCheck } from './answers';

// Pure changes to a draft (issue #9). Each returns a new assessment and never mutates the
// one passed in. The caller passes the time, so the same input always gives the same output.

export function newAssessment(id: string, set: CriteriaSet, now: string): Assessment {
  return { id, project: {}, answers: {}, criteriaSetVersion: set.version, createdAt: now, updatedAt: now };
}

/** Merges changed project fields. A field set to undefined is cleared. */
export function withProject(a: Assessment, changes: ProjectDetailsDraft, now: string): Assessment {
  const project: ProjectDetailsDraft = { ...a.project, ...changes };
  for (const key of Object.keys(project) as (keyof ProjectDetailsDraft)[]) {
    if (project[key] === undefined) delete project[key];
  }
  return { ...a, project, updatedAt: now };
}

export type AnswerChange = { ok: true; assessment: Assessment } | { ok: false; problem: Exclude<AnswerCheck, { ok: true }>['problem'] };

/** Sets an answer, or refuses one that doesn't fit the criteria set (the draft is unchanged). */
export function withAnswer(a: Assessment, set: CriteriaSet, criterionId: string, value: AnswerValue, now: string): AnswerChange {
  const check = checkAnswer(set, criterionId, value);
  if (!check.ok) return { ok: false, problem: check.problem };
  return { ok: true, assessment: { ...a, answers: { ...a.answers, [criterionId]: value }, updatedAt: now } };
}

/** Clears an answer, so the criterion counts as not answered. */
export function withoutAnswer(a: Assessment, criterionId: string, now: string): Assessment {
  if (!(criterionId in a.answers)) return a;
  const answers = { ...a.answers };
  delete answers[criterionId];
  return { ...a, answers, updatedAt: now };
}
