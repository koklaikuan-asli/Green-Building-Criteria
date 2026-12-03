import type { Assessment, CriteriaSet, Criterion, Pillar, PillarScore } from '@/lib/schema';
import { projectDetailsSchema } from '@/lib/schema';
import { scoreAssessment } from '@/lib/scoring';
import { progressOf, type Progress } from './progress';
import { projectFields, type ProjectField } from './projectForm';

// The Review step (issue #21): what is still unanswered, each pillar's progress and score,
// and which project details stop results being worked out. Pure.

export interface ReviewGap {
  criterion: Criterion;
  pillar: Pillar;
}

export interface ReviewPillar {
  pillar: Pillar;
  answered: number;
  total: number;
  /** From the scoring engine (#10); unanswered criteria score 0. */
  score: PillarScore;
}

export interface Review {
  progress: Progress;
  /** Unanswered criteria, in criteria-set order. */
  gaps: ReviewGap[];
  pillars: ReviewPillar[];
  /** Project details that are missing or fail the project schema (#6), in form order. */
  projectProblems: ProjectField[];
}

export function reviewOf(a: Assessment, set: CriteriaSet): Review {
  const progress = progressOf(a, set);
  const score = scoreAssessment({ answers: a.answers }, set);
  const pillarOf = (c: Criterion) => set.pillars.find((p) => p.id === c.pillar);

  const gaps: ReviewGap[] = progress.unanswered.flatMap((id) => {
    const criterion = set.criteria.find((c) => c.id === id);
    const pillar = criterion && pillarOf(criterion);
    return criterion && pillar ? [{ criterion, pillar }] : [];
  });

  const pillars: ReviewPillar[] = set.pillars.map((pillar, i) => ({
    pillar,
    answered: progress.pillars[i].answered,
    total: progress.pillars[i].total,
    score: score.pillars[i],
  }));

  const checked = projectDetailsSchema.safeParse(a.project);
  const failed = new Set(checked.success ? [] : checked.error.issues.map((issue) => issue.path[0]));
  const projectProblems = projectFields.filter((f) => failed.has(f));

  return { progress, gaps, pillars, projectProblems };
}
