import { describe, expect, it } from 'vitest';
import { factorSet2026_1 } from '@/config/factors/2026.1';
import type { CriterionScore, Factor, FactorSet, FactorStatus, ScoreResult, TariffBlock } from '@/lib/schema';
import { RESULT_LABEL } from '@/lib/schema';
import {
  blockTariffCost,
  combinedSaving,
  estimateImpact,
  yearlyBillSaving,
  yearlyTariffCost,
  type ImpactInput,
} from './estimateImpact';

// TEST FIXTURES ONLY. These are round numbers picked so results can be worked out by hand.
// They are not real tariffs, emission factors or baselines and must never be copied into config.

const fixtureSource = { name: 'Test fixture (not a real value)' };

/** A copy of `f` with a fixture value, marked Confirmed. */
function fixture<T>(f: Factor<T>, value: T, status: FactorStatus = 'confirmed'): Factor<T> {
  return { ...f, value, source: fixtureSource, effectiveDate: '2099-01-01', status };
}

function mapValues<K extends string, V, W>(rec: Record<K, V>, f: (v: V, k: K) => W): Record<K, W> {
  return Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, f(v as V, k as K)])) as Record<K, W>;
}

/** 0.20 RM up to 100 kWh a month, 0.50 RM above. */
const electricityBlocks: TariffBlock[] = [{ upTo: 100, rate: 0.2 }, { upTo: null, rate: 0.5 }];
/** 1 RM up to 10 m³ a month, 2 RM above. */
const waterBlocks: TariffBlock[] = [{ upTo: 10, rate: 1 }, { upTo: null, rate: 2 }];

const base = factorSet2026_1;
const fixtureSet: FactorSet = {
  ...base,
  version: '2099.1',
  // 2,400 kWh a year = 200 kWh a month.
  baselineElectricityKwh: mapValues(base.baselineElectricityKwh, (f, u) => fixture(f, u === 'apartment' ? 2400 : 3600)),
  electricityTariff: fixture(base.electricityTariff, electricityBlocks),
  gridEmissionKgPerKwh: mapValues(base.gridEmissionKgPerKwh, (f, g) => fixture(f, g === 'peninsular' ? 0.5 : g === 'sabah' ? 0.6 : 0.2)),
  // 60 m³ a person a year; 4 people = 240 m³ a year = 20 m³ a month.
  baselineWaterM3PerPerson: fixture(base.baselineWaterM3PerPerson, 60),
  defaultHouseholdSize: fixture(base.defaultHouseholdSize, 5),
  waterTariff: mapValues(base.waterTariff, (f) => fixture(f, waterBlocks)),
  measureSavings: fixture(base.measureSavings, [
    { criterionId: 'EE-02', points: 1, electricity: { low: 0.1, central: 0.2, high: 0.3 }, water: { low: 0, central: 0, high: 0 } },
    { criterionId: 'PA-04', points: 2, electricity: { low: 0.5, central: 0.5, high: 0.5 }, water: { low: 0, central: 0, high: 0 } },
    { criterionId: 'WE-01', points: 1, electricity: { low: 0, central: 0, high: 0 }, water: { low: 0.2, central: 0.25, high: 0.3 } },
  ]),
};

/** A score result with just the criteria the impact maths reads. */
function scores(earned: Record<string, number>, unanswered: string[] = []): ScoreResult {
  const criteria: CriterionScore[] = [
    ...Object.entries(earned).map(([criterionId, points]) => ({
      criterionId, pillar: 'energy' as const, answered: true, points, maxPoints: 3,
    })),
    ...unanswered.map((criterionId) => ({ criterionId, pillar: 'energy' as const, answered: false, points: 0, maxPoints: 3 })),
  ];
  return { label: RESULT_LABEL, overallPct: 0, band: 'not-ready', pillars: [], criteria, unanswered, gains: [] };
}

const input: ImpactInput = { state: 'Selangor', units: 100, unitType: 'apartment', householdSize: 4 };

describe('blockTariffCost', () => {
  it('costs nothing for no use', () => {
    expect(blockTariffCost(electricityBlocks, 0)).toBe(0);
  });

  it('prices use inside the first block at the first rate', () => {
    expect(blockTariffCost(electricityBlocks, 60)).toBeCloseTo(12, 10);
  });

  it('prices use exactly at a block boundary in the lower block only', () => {
    expect(blockTariffCost(electricityBlocks, 100)).toBeCloseTo(20, 10);
  });

  it('prices each part of the use at its own block rate', () => {
    // 100 × 0.20 + 100 × 0.50
    expect(blockTariffCost(electricityBlocks, 200)).toBeCloseTo(70, 10);
    // Three blocks: 50 × 0.1 + 50 × 0.3 + 25 × 0.6
    expect(blockTariffCost([{ upTo: 50, rate: 0.1 }, { upTo: 100, rate: 0.3 }, { upTo: null, rate: 0.6 }], 125)).toBeCloseTo(35, 10);
  });

  it('treats a single open block as a flat rate', () => {
    expect(blockTariffCost([{ upTo: null, rate: 0.3 }], 250)).toBeCloseTo(75, 10);
  });

  it('is 0 for the placeholder tariff', () => {
    expect(blockTariffCost(factorSet2026_1.electricityTariff.value, 500)).toBe(0);
  });

  it.each([
    ['no blocks', []],
    ['a last block that is not open-ended', [{ upTo: 100, rate: 0.2 }]],
    ['an open block before the last', [{ upTo: null, rate: 0.2 }, { upTo: null, rate: 0.5 }]],
    ['bounds that do not increase', [{ upTo: 100, rate: 0.2 }, { upTo: 100, rate: 0.3 }, { upTo: null, rate: 0.5 }]],
    ['a zero first bound', [{ upTo: 0, rate: 0.2 }, { upTo: null, rate: 0.5 }]],
    ['a negative rate', [{ upTo: null, rate: -0.1 }]],
  ] as [string, TariffBlock[]][])('rejects a tariff with %s', (_label, blocks) => {
    expect(() => blockTariffCost(blocks, 10)).toThrow(RangeError);
  });

  it.each([-1, Number.NaN, Infinity])('rejects a quantity of %s', (q) => {
    expect(() => blockTariffCost(electricityBlocks, q)).toThrow(RangeError);
  });
});

describe('yearly tariff and bill saving', () => {
  it('prices a year as twelve even months', () => {
    expect(yearlyTariffCost(electricityBlocks, 2400)).toBeCloseTo(840, 10);
  });

  it('prices a saving in the blocks it comes off: tariff(baseline) − tariff(baseline − saved)', () => {
    // 200 → 160 kWh a month: all of it off the 0.50 block, 20 RM a month.
    expect(yearlyBillSaving(electricityBlocks, 2400, 480)).toBeCloseTo(240, 10);
    // 200 → 80 kWh a month: 100 kWh off the 0.50 block, 20 off the 0.20 block, 54 RM a month.
    expect(yearlyBillSaving(electricityBlocks, 2400, 1440)).toBeCloseTo(648, 10);
    // A flat-rate estimate (saved × average price) would give a different answer.
    expect(1440 * (840 / 2400)).not.toBeCloseTo(648, 0);
  });

  it('never saves more than the whole bill', () => {
    expect(yearlyBillSaving(electricityBlocks, 2400, 9999)).toBeCloseTo(840, 10);
  });
});

describe('combinedSaving', () => {
  it('stacks measures on what the others leave: 1 − (1 − 0.2)(1 − 0.5)', () => {
    expect(combinedSaving(scores({ 'EE-02': 1, 'PA-04': 2 }), fixtureSet, 'electricity')).toEqual({
      low: expect.closeTo(0.55, 10), central: expect.closeTo(0.6, 10), high: expect.closeTo(0.65, 10),
    });
  });

  it('ignores unanswered criteria, answers that earn nothing, and points the table has no row for', () => {
    expect(combinedSaving(scores({ 'EE-02': 0, 'PA-04': 1 }, ['WE-01']), fixtureSet, 'electricity')).toEqual({ low: 0, central: 0, high: 0 });
  });
});

describe('estimateImpact with a fixture factor set', () => {
  const result = estimateImpact(input, scores({ 'EE-02': 1, 'WE-01': 1 }), fixtureSet);
  const h = result.perHousehold;

  it('saved kWh = baseline kWh × saving %', () => {
    expect(h.electricityKwh).toEqual({ low: expect.closeTo(240, 9), central: expect.closeTo(480, 9), high: expect.closeTo(720, 9) });
  });

  it('saved RM uses the block tariff', () => {
    // 10, 20 and 30 RM a month off the 0.50 block.
    expect(h.electricityBillRm).toEqual({ low: expect.closeTo(120, 9), central: expect.closeTo(240, 9), high: expect.closeTo(360, 9) });
  });

  it('carbon avoided (t) = saved kWh × grid emission factor ÷ 1000, for the state’s grid', () => {
    expect(h.carbonT).toEqual({ low: expect.closeTo(0.12, 9), central: expect.closeTo(0.24, 9), high: expect.closeTo(0.36, 9) });
    const sarawak = estimateImpact({ ...input, state: 'Sarawak' }, scores({ 'EE-02': 1 }), fixtureSet);
    expect(sarawak.perHousehold.carbonT.central).toBeCloseTo(480 * 0.2 / 1000, 9);
  });

  it('water saved and water bill saved use household size and the water tariff', () => {
    // 240 m³ a year × 20 / 25 / 30%.
    expect(h.waterM3).toEqual({ low: expect.closeTo(48, 9), central: expect.closeTo(60, 9), high: expect.closeTo(72, 9) });
    // 4, 5 and 6 m³ a month off the 2 RM block.
    expect(h.waterBillRm).toEqual({ low: expect.closeTo(96, 9), central: expect.closeTo(120, 9), high: expect.closeTo(144, 9) });
  });

  it('utility cost reduction % = both bill savings ÷ both baseline bills', () => {
    // Baseline bills: 70 × 12 + 30 × 12 = 1,200 RM a year.
    expect(h.utilityCostReductionPct).toEqual({
      low: expect.closeTo(((120 + 96) / 1200) * 100, 9),
      central: expect.closeTo(30, 9),
      high: expect.closeTo(((360 + 144) / 1200) * 100, 9),
    });
  });

  it('gives every figure as low ≤ central ≤ high', () => {
    for (const figures of [result.perHousehold, result.wholeProject]) {
      for (const [name, r] of Object.entries(figures)) {
        expect(r.low, name).toBeLessThanOrEqual(r.central);
        expect(r.central, name).toBeLessThanOrEqual(r.high);
      }
    }
  });

  it('whole project = per household × number of units, except the % reduction', () => {
    expect(result.units).toBe(100);
    for (const key of ['electricityKwh', 'electricityBillRm', 'waterM3', 'waterBillRm', 'carbonT'] as const) {
      for (const end of ['low', 'central', 'high'] as const) {
        expect(result.wholeProject[key][end], `${key}.${end}`).toBeCloseTo(h[key][end] * 100, 6);
      }
    }
    expect(result.wholeProject.utilityCostReductionPct).toEqual(h.utilityCostReductionPct);
  });

  it('uses the default household size when the project gives none, and lists it', () => {
    const noSize = estimateImpact({ ...input, householdSize: undefined }, scores({ 'WE-01': 1 }), fixtureSet);
    expect(noSize.perHousehold.waterM3.central).toBeCloseTo(60 * 5 * 0.25, 9);
    expect(noSize.factorsUsed.map((f) => f.factorId)).toContain('default-household-size');
    expect(result.factorsUsed.map((f) => f.factorId)).not.toContain('default-household-size');
  });

  it('is labelled indicative pre-screening', () => {
    expect(result.label).toBe(RESULT_LABEL);
  });

  it('returns the same result for the same input and changes none of its inputs', () => {
    const s = scores({ 'EE-02': 1, 'WE-01': 1 });
    const before = structuredClone({ input, s, fixtureSet });
    expect(estimateImpact(input, s, fixtureSet)).toEqual(estimateImpact(input, s, fixtureSet));
    expect({ input, s, fixtureSet }).toEqual(before);
  });

  it.each([
    ['0 units', { units: 0 }],
    ['a fractional number of units', { units: 2.5 }],
    ['a household size of 0', { householdSize: 0 }],
    ['an unknown state', { state: 'Atlantis' }],
  ])('rejects %s', (_label, change) => {
    expect(() => estimateImpact({ ...input, ...change } as ImpactInput, scores({}), fixtureSet)).toThrow(RangeError);
  });
});

describe('estimateImpact records its factors', () => {
  it('records the factor set version used', () => {
    expect(estimateImpact(input, scores({}), fixtureSet).factorSetVersion).toBe('2099.1');
    expect(estimateImpact(input, scores({}), factorSet2026_1).factorSetVersion).toBe('2026.1');
  });

  it('lists the factors used for this project, with source, effective date and status', () => {
    const result = estimateImpact(input, scores({ 'EE-02': 1 }), fixtureSet);
    expect(result.factorsUsed.map((f) => f.factorId)).toEqual([
      'baseline-electricity-apartment',
      'electricity-tariff-tnb-domestic',
      'grid-emission-peninsular',
      'baseline-water-per-person',
      'water-tariff-selangor',
      'measure-savings',
    ]);
    for (const f of result.factorsUsed) {
      expect(f.source, f.factorId).toEqual(fixtureSource);
      expect(f.effectiveDate, f.factorId).toBe('2099-01-01');
      expect(f.status, f.factorId).toBe('confirmed');
    }
    const text = Object.fromEntries(result.factorsUsed.map((f) => [f.factorId, f.valueText]));
    expect(text['grid-emission-peninsular']).toBe('0.5 kgCO₂e per kWh');
    expect(text['electricity-tariff-tnb-domestic']).toBe('0.2 up to 100; 0.5 above 100 (RM per kWh, by monthly block)');
    expect(text['measure-savings']).toBe('Electricity 20% (10%–30%), water 0% (0%–0%) of household baseline');
  });

  it('flags nothing when every factor used is Confirmed', () => {
    const result = estimateImpact(input, scores({}), fixtureSet);
    expect(result.hasUnconfirmedFactors).toBe(false);
    expect(result.factorsUsed.every((f) => !f.unconfirmed)).toBe(true);
  });

  it.each(['draft', 'to-confirm', 'to-source'] as const)('flags a factor used that is "%s"', (status) => {
    const set: FactorSet = {
      ...fixtureSet,
      gridEmissionKgPerKwh: { ...fixtureSet.gridEmissionKgPerKwh, peninsular: { ...fixtureSet.gridEmissionKgPerKwh.peninsular, status } },
    };
    const result = estimateImpact(input, scores({}), set);
    expect(result.hasUnconfirmedFactors).toBe(true);
    expect(result.factorsUsed.filter((f) => f.unconfirmed).map((f) => f.factorId)).toEqual(['grid-emission-peninsular']);
  });

  it('does not flag an unconfirmed factor the project does not use', () => {
    const set: FactorSet = {
      ...fixtureSet,
      gridEmissionKgPerKwh: { ...fixtureSet.gridEmissionKgPerKwh, sarawak: { ...fixtureSet.gridEmissionKgPerKwh.sarawak, status: 'draft' } },
    };
    expect(estimateImpact(input, scores({}), set).hasUnconfirmedFactors).toBe(false);
  });

  it('with the placeholder set 2026.1, flags every factor, shows no values and estimates 0', () => {
    const result = estimateImpact(input, scores({ 'EE-02': 1, 'PA-04': 2 }), factorSet2026_1);
    expect(result.hasUnconfirmedFactors).toBe(true);
    for (const f of result.factorsUsed) {
      expect(f.unconfirmed, f.factorId).toBe(true);
      expect(f.status, f.factorId).toBe('to-source');
      expect(f.valueText, f.factorId).toBe('Not sourced yet');
    }
    for (const r of [...Object.values(result.perHousehold), ...Object.values(result.wholeProject)]) {
      expect(r).toEqual({ low: 0, central: 0, high: 0 });
    }
  });
});
