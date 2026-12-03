// The scorecard definition (ARCHITECTURE.md §5.1). Values live in config/criteria/ (#7).
// Plain types: the config is checked at compile time and by its own unit tests.

export const pillarIds = ['passive', 'energy', 'water', 'materials'] as const;
export type PillarId = (typeof pillarIds)[number];

/** Where a criterion comes from, so every score can be traced (quality goal 1). */
export interface CriterionSource {
  scheme: 'GBI' | 'GreenRE';
  /**
   * The scheme's item code and title, e.g. "EQ4 Daylighting" (#28). Never the scheme's own
   * criteria text: we paraphrase and cite (ARCHITECTURE.md ADR-07). `null` when the scheme
   * has no equivalent clause.
   */
  ref: string | null;
}

export interface SelectOption {
  /** Stable value stored in answers, e.g. "partly". */
  value: string;
  label: string;
  points: number;
}

/** Points for a number answer between `min` (inclusive) and `max` (exclusive). Open-ended when omitted. */
export interface NumberBand {
  min?: number;
  max?: number;
  points: number;
}

export type CriterionInput =
  /** Yes scores `maxPoints`, No scores 0. */
  | { kind: 'boolean' }
  | { kind: 'select'; options: SelectOption[] }
  | { kind: 'number'; unit: string; bands: NumberBand[] };

export interface Criterion {
  /** e.g. "EE-03" */
  id: string;
  pillar: PillarId;
  title: string;
  description: string;
  /** One or more scheme references (the Pillar screens show GBI and GreenRE side by side). */
  sources: CriterionSource[];
  input: CriterionInput;
  maxPoints: number;
}

export interface Pillar {
  id: PillarId;
  /** e.g. "Passive architecture" */
  name: string;
  /** e.g. "Passive", used in "Passive score" */
  shortName: string;
  /** One-line intro under the Pillar screen title. */
  intro: string;
  /** Share of the overall score. Weights in a set sum to 1. */
  weight: number;
}

export const bandIds = ['not-ready', 'emerging', 'good', 'strong'] as const;
export type BandId = (typeof bandIds)[number];

export interface BandThreshold {
  id: BandId;
  label: string;
  /** Lowest overall score (0–100) in this band. */
  minPct: number;
}

export interface CriteriaSet {
  /** e.g. "2026.1" */
  version: string;
  /** Draft sets are shown with a "(draft)" label. */
  status: 'draft' | 'final';
  pillars: Pillar[];
  criteria: Criterion[];
  /** Lowest band first. */
  bands: BandThreshold[];
}

/** Criteria set versions look like "2026.1". */
export const versionPattern = /^\d{4}\.\d+$/;
