import type { MalaysianState, UnitType } from './project';

// Impact factors (ARCHITECTURE.md §5.3). Values live in config/factors/ (#8).
// Every value is an assumption with a source, an effective date and a status,
// so the UI can show what an estimate rests on.

/** "To source" and "To confirm" values are placeholders and must not be presented as real. */
export const factorStatuses = ['to-source', 'to-confirm', 'draft', 'confirmed'] as const;
export type FactorStatus = (typeof factorStatuses)[number];

export const factorStatusLabels: Record<FactorStatus, string> = {
  'to-source': 'To source',
  'to-confirm': 'To confirm',
  draft: 'Draft',
  confirmed: 'Confirmed',
};

export interface FactorSource {
  /** e.g. "Energy Commission (ST)" */
  name: string;
  /** Document, table or clause, e.g. "Grid emission factor 2024" */
  ref?: string;
  url?: string;
}

export interface Factor<T> {
  id: string;
  /** e.g. "Grid emission factor" */
  name: string;
  value: T;
  /** e.g. "kgCO₂e per kWh" */
  unit: string;
  /** null while the factor is "To source". */
  source: FactorSource | null;
  /** ISO date (YYYY-MM-DD) the value applies from; null if unknown. */
  effectiveDate: string | null;
  status: FactorStatus;
  note?: string;
}

/** One block of a block tariff. Blocks are listed in order; the last has `upTo: null`. */
export interface TariffBlock {
  /** Upper bound of the block in kWh or m³ per month, or null for "and above". */
  upTo: number | null;
  /** Price per kWh or m³ in RM. */
  rate: number;
}

/** Estimates are ranges, never single exact figures (ADR-04). */
export interface Range {
  low: number;
  central: number;
  high: number;
}

/** Saving from earning `points` on a criterion, as a share of the household baseline (0–1). */
export interface MeasureSaving {
  criterionId: string;
  points: number;
  electricity: Range;
  water: Range;
}

export const gridRegions = ['peninsular', 'sabah', 'sarawak'] as const;
export type GridRegion = (typeof gridRegions)[number];

export interface FactorSet {
  /** e.g. "2026.1" */
  version: string;
  baselineElectricityKwh: Record<UnitType, Factor<number>>;
  electricityTariff: Factor<TariffBlock[]>;
  /** Which grid each state is on (ARCHITECTURE.md Q4). */
  stateGrid: Record<MalaysianState, GridRegion>;
  gridEmissionKgPerKwh: Record<GridRegion, Factor<number>>;
  baselineWaterM3PerPerson: Factor<number>;
  /** Used when the project has no average household size. */
  defaultHouseholdSize: Factor<number>;
  waterTariff: Record<MalaysianState, Factor<TariffBlock[]>>;
  measureSavings: Factor<MeasureSaving[]>;
}
