// Factor set 2026.1 (placeholder), issue #8. Typed config, not hard-coded logic (ADR-02).
//
// No value here is real yet. Every factor is "To source" with a value of 0, no source and no
// effective date, until the sources in ARCHITECTURE.md Q2 and Q4 are in hand: the TNB tariff
// schedule, the ST/SEDA grid emission factors, state water tariffs and B40/M40 baselines.
// Never replace a 0 with an estimate: put in a sourced value with its source, effective date
// and status, or leave it.

import { criteriaSet2026_1 } from '@/config/criteria/2026.1';
import {
  gridRegions,
  malaysianStates,
  unitTypeLabels,
  unitTypes,
  type Factor,
  type FactorSet,
  type GridRegion,
  type MalaysianState,
  type MeasureSaving,
  type Range,
  type TariffBlock,
} from '@/lib/schema';

/** A factor with no value yet. 0 is a marker, not an estimate. */
function toSource<T>(id: string, name: string, value: T, unit: string, note: string): Factor<T> {
  return { id, name, value, unit, source: null, effectiveDate: null, status: 'to-source', note };
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** One block, no rate: the real block boundaries and rates are still to source. */
const noBlocks = (): TariffBlock[] => [{ upTo: null, rate: 0 }];

const zero: Range = { low: 0, central: 0, high: 0 };

const gridNames: Record<GridRegion, string> = {
  peninsular: 'Peninsular Malaysia',
  sabah: 'Sabah and Labuan',
  sarawak: 'Sarawak',
};

/**
 * Which grid each state is on (ARCHITECTURE.md Q4). This is geography, not a factor value:
 * Sabah and Labuan share the Sabah grid, Sarawak has its own, and the rest are on the
 * Peninsular grid.
 */
const stateGrid = Object.fromEntries(
  malaysianStates.map((s) => [s, s === 'Sabah' || s === 'W.P. Labuan' ? 'sabah' : s === 'Sarawak' ? 'sarawak' : 'peninsular']),
) as Record<MalaysianState, GridRegion>;

/**
 * One saving entry for every answer that earns points on a criterion that saves electricity
 * (Passive, Energy) or water (Water). Materials criteria don't change household bills.
 */
function measureSavingRows(): MeasureSaving[] {
  const rows: MeasureSaving[] = [];
  for (const c of criteriaSet2026_1.criteria) {
    if (c.pillar === 'materials') continue;
    const points =
      c.input.kind === 'boolean' ? [c.maxPoints]
        : c.input.kind === 'select' ? c.input.options.map((o) => o.points)
          : c.input.bands.map((b) => b.points);
    for (const p of [...new Set(points)].filter((x) => x > 0).sort((a, b) => a - b)) {
      rows.push({ criterionId: c.id, points: p, electricity: { ...zero }, water: { ...zero } });
    }
  }
  return rows;
}

export const factorSet2026_1: FactorSet = {
  version: '2026.1',

  baselineElectricityKwh: Object.fromEntries(
    unitTypes.map((u) => [
      u,
      toSource(
        `baseline-electricity-${u}`, `Baseline electricity use, ${unitTypeLabels[u].toLowerCase()}`, 0, 'kWh per household per year',
        'To source: B40/M40 household consumption for this unit type (survey or utility data).',
      ),
    ]),
  ) as FactorSet['baselineElectricityKwh'],

  electricityTariff: toSource(
    'electricity-tariff-tnb-domestic', 'Electricity tariff, TNB domestic', noBlocks(), 'RM per kWh, by monthly block',
    'To source: block boundaries and rates from the current TNB domestic tariff schedule, with its effective date.',
  ),

  stateGrid,

  gridEmissionKgPerKwh: Object.fromEntries(
    gridRegions.map((g) => [
      g,
      toSource(
        `grid-emission-${g}`, `Grid emission factor, ${gridNames[g]}`, 0, 'kgCO₂e per kWh',
        'To source: published grid emission factor from the Energy Commission (ST) or SEDA, with its year.',
      ),
    ]),
  ) as FactorSet['gridEmissionKgPerKwh'],

  baselineWaterM3PerPerson: toSource(
    'baseline-water-per-person', 'Baseline water use per person', 0, 'm³ per person per year',
    'To source: domestic water use per person (water operator or national statistics).',
  ),

  defaultHouseholdSize: toSource(
    'default-household-size', 'Default household size', 0, 'people',
    'To source: average household size (national statistics). Used only when a project gives none.',
  ),

  waterTariff: Object.fromEntries(
    malaysianStates.map((s) => [
      s,
      toSource(
        `water-tariff-${slug(s)}`, `Water tariff, ${s}`, noBlocks(), 'RM per m³, by monthly block',
        `To source: domestic block tariff from the water operator for ${s}, with its effective date.`,
      ),
    ]),
  ) as FactorSet['waterTariff'],

  measureSavings: toSource(
    'measure-savings', 'Saving per measure', measureSavingRows(), 'share of household baseline (0–1)',
    'To source: saving ranges per criterion answer from GBI / GreenRE guidance and studies.',
  ),
};
