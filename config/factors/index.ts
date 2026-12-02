// Versioned factor sets (ARCHITECTURE.md §5.3, §8). Add a new file per version and keep old
// ones, so a saved result can be re-run with the factors it was made with.

import type {
  Factor,
  FactorSet,
  GridRegion,
  MalaysianState,
  MeasureSaving,
  TariffBlock,
  UnitType,
} from '@/lib/schema';
import { factorSet2026_1 } from './2026.1';

/** Every factor set the app knows, by version. */
export const factorSets: Readonly<Record<string, FactorSet>> = {
  [factorSet2026_1.version]: factorSet2026_1,
};

/** The set new estimates use. */
export const currentFactorSet: FactorSet = factorSet2026_1;

// Lookup helpers. Pure: same set and input, same answer.

/** The grid a state is on: Peninsular, Sabah (with Labuan) or Sarawak. */
export function gridRegionFor(set: FactorSet, state: MalaysianState): GridRegion {
  return set.stateGrid[state];
}

/** Grid emission factor for the grid the state is on. */
export function gridEmissionFor(set: FactorSet, state: MalaysianState): Factor<number> {
  return set.gridEmissionKgPerKwh[gridRegionFor(set, state)];
}

/** Domestic water tariff for the state. */
export function waterTariffFor(set: FactorSet, state: MalaysianState): Factor<TariffBlock[]> {
  return set.waterTariff[state];
}

/** Baseline household electricity use for the unit type. */
export function baselineElectricityFor(set: FactorSet, unitType: UnitType): Factor<number> {
  return set.baselineElectricityKwh[unitType];
}

/** Saving for earning `points` on a criterion, or undefined when that answer saves nothing. */
export function measureSavingFor(set: FactorSet, criterionId: string, points: number): MeasureSaving | undefined {
  return set.measureSavings.value.find((m) => m.criterionId === criterionId && m.points === points);
}

/** Every factor in the set, for the Methodology factor register and the Impact assumptions table. */
export function allFactors(set: FactorSet): Factor<unknown>[] {
  return [
    ...Object.values(set.baselineElectricityKwh),
    set.electricityTariff,
    ...Object.values(set.gridEmissionKgPerKwh),
    set.baselineWaterM3PerPerson,
    set.defaultHouseholdSize,
    ...Object.values(set.waterTariff),
    set.measureSavings,
  ];
}
