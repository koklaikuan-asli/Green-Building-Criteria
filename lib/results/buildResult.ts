import { criteriaSets as knownCriteriaSets } from '@/config/criteria';
import { currentFactorSet, factorSets as knownFactorSets } from '@/config/factors';
import { estimateImpact, impactInputSchema } from '@/lib/impact';
import type { Assessment, AssessmentResult, CriteriaSet, FactorSet, ProjectDetails } from '@/lib/schema';
import { projectDetailsSchema } from '@/lib/schema';
import { scoreAssessment } from '@/lib/scoring';

// The result builder (issue #13, ARCHITECTURE.md §8). Pure TypeScript (ADR-03): no React,
// no I/O, no clock, no randomness. Same assessment, versions and config, same result.

export interface BuildResultOptions {
  /**
   * The factor set to estimate impact with. Leave it out for a new result (the current set);
   * pass a result's `factorSetVersion` to re-run it with the factors it was made with.
   */
  factorSetVersion?: string;
  /** Every criteria set by version. Defaults to config; tests pass their own. */
  criteriaSets?: Readonly<Record<string, CriteriaSet>>;
  /** Every factor set by version. Defaults to config; tests pass their own. */
  factorSets?: Readonly<Record<string, FactorSet>>;
}

export type BuildResultOutcome =
  | { ok: true; result: AssessmentResult }
  /**
   * A version the app no longer has. Never fall back to another set: the numbers would change
   * without saying so.
   */
  | { ok: false; problem: 'unknown-criteria-set' | 'unknown-factor-set'; version: string };

/** ProjectDetails fields in form order, so missing fields are listed the way the form shows them. */
const fieldOrder = Object.keys(projectDetailsSchema.shape) as (keyof ProjectDetails)[];

/**
 * Scores an assessment against the criteria set it was answered with and estimates its impact
 * with the chosen factor set, recording both versions.
 *
 * Impact is null, with the fields listed in `impactMissing`, while the project details it needs
 * (state, units, unit type, and household size if given) are missing or out of range.
 */
export function buildResult(assessment: Assessment, options: BuildResultOptions = {}): BuildResultOutcome {
  const criteriaSets = options.criteriaSets ?? knownCriteriaSets;
  const factorSets = options.factorSets ?? knownFactorSets;
  const factorSetVersion = options.factorSetVersion ?? currentFactorSet.version;

  const criteriaSet = Object.hasOwn(criteriaSets, assessment.criteriaSetVersion) ? criteriaSets[assessment.criteriaSetVersion] : undefined;
  if (!criteriaSet) return { ok: false, problem: 'unknown-criteria-set', version: assessment.criteriaSetVersion };
  const factorSet = Object.hasOwn(factorSets, factorSetVersion) ? factorSets[factorSetVersion] : undefined;
  if (!factorSet) return { ok: false, problem: 'unknown-factor-set', version: factorSetVersion };

  const score = scoreAssessment({ answers: assessment.answers }, criteriaSet);

  const inputs = impactInputSchema.safeParse(assessment.project);
  const impact = inputs.success ? estimateImpact(inputs.data, score, factorSet) : null;
  const failed = new Set(inputs.success ? [] : inputs.error.issues.map((i) => i.path[0]));
  const impactMissing = fieldOrder.filter((f) => failed.has(f));

  return {
    ok: true,
    result: {
      assessmentId: assessment.id,
      project: assessment.project,
      criteriaSet,
      score,
      impact,
      impactMissing,
      criteriaSetVersion: criteriaSet.version,
      factorSetVersion: factorSet.version,
    },
  };
}
