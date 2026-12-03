import type { BandId, CriteriaSet, PillarId } from './criteria';
import type { FactorSource, FactorStatus, Range } from './factors';
import type { ProjectDetails, ProjectDetailsDraft } from './project';

// What the scoring engine (#10), impact calculators (#11) and result builder (#13) return.
// Computed in the browser from an Assessment plus config; never stored as the source of truth.

/** Every result carries this label (ADR-04): it is not a GBI or GreenRE rating. */
export const RESULT_LABEL = 'indicative-pre-screening' as const;

export interface CriterionScore {
  criterionId: string;
  pillar: PillarId;
  answered: boolean;
  /** 0 when unanswered. */
  points: number;
  maxPoints: number;
}

export interface PillarScore {
  pillar: PillarId;
  earned: number;
  available: number;
  /** earned ÷ available, 0–100. */
  pct: number;
  answeredCount: number;
  criteriaCount: number;
}

/** "Where to gain points" on the Scorecard. */
export interface PointsGain {
  criterionId: string;
  /** Points the overall score (0–100) would rise by if this criterion were maxed. */
  overallGain: number;
}

export interface ScoreResult {
  label: typeof RESULT_LABEL;
  /** Weighted overall score, 0–100. */
  overallPct: number;
  band: BandId;
  pillars: PillarScore[];
  criteria: CriterionScore[];
  /** IDs of unanswered criteria, in criteria set order. They score 0. */
  unanswered: string[];
  /** Largest gain first. */
  gains: PointsGain[];
}

/** One set of impact figures. Each is a low / central / high range per year (ADR-04). */
export interface ImpactFigures {
  electricityKwh: Range;
  electricityBillRm: Range;
  waterM3: Range;
  waterBillRm: Range;
  carbonT: Range;
  /** Combined electricity and water bill saving as a share of the baseline bill, 0–100. */
  utilityCostReductionPct: Range;
}

/** A factor as the Impact screen's "Assumptions" table shows it. */
export interface FactorUsed {
  factorId: string;
  name: string;
  /** Value as text, e.g. "0.758 kgCO₂e per kWh" or "TNB domestic block tariff". */
  valueText: string;
  source: FactorSource | null;
  effectiveDate: string | null;
  status: FactorStatus;
  /** True when `status` is not "Confirmed": the value is a placeholder or still being checked. */
  unconfirmed: boolean;
}

export interface ImpactResult {
  label: typeof RESULT_LABEL;
  /** The factor set the estimate was made with, e.g. "2026.1" (ARCHITECTURE.md §8). */
  factorSetVersion: string;
  perHousehold: ImpactFigures;
  /** perHousehold × number of units; `utilityCostReductionPct` is the same as per household. */
  wholeProject: ImpactFigures;
  units: number;
  factorsUsed: FactorUsed[];
  /** True while any factor used is not "Confirmed" (To source, To confirm or Draft): show the warning. */
  hasUnconfirmedFactors: boolean;
}

/**
 * Everything the Scorecard and Impact screens show for one assessment (#13). Built by
 * `buildResult`; never stored or imported.
 */
export interface AssessmentResult {
  assessmentId: string;
  /** The Scorecard header: project, agency, units, state. */
  project: ProjectDetailsDraft;
  /** The set the answers were scored against: pillar names and weights, criterion titles, band labels. */
  criteriaSet: CriteriaSet;
  score: ScoreResult;
  /** null when project details needed for impact are missing or out of range. */
  impact: ImpactResult | null;
  /** The project details that stop impact being estimated, in form order. Empty when `impact` isn't null. */
  impactMissing: (keyof ProjectDetails)[];
  /** Versions that produced this result, so it can be reproduced later (ARCHITECTURE.md §8). */
  criteriaSetVersion: string;
  factorSetVersion: string;
}
