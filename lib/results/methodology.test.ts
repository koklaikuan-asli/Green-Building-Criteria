import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import { allFactors, currentFactorSet } from '@/config/factors';
import type { CriteriaSet, Factor, FactorSet, MeasureSaving, TariffBlock } from '@/lib/schema';
import { bandRanges, factorRegister, isDraftFactorSet, pillarWeights, savingPillars } from './methodology';

const criteria = currentCriteriaSet;
const factors = currentFactorSet;

/** Every factor in the set marked confirmed, with a source and date, so values are shown. */
function confirmed(set: FactorSet): FactorSet {
  const c = <T>(f: Factor<T>): Factor<T> => ({ ...f, status: 'confirmed', source: { name: 'Test source' }, effectiveDate: '2026-01-01' });
  const each = <K extends string, T>(r: Record<K, Factor<T>>) =>
    Object.fromEntries(Object.entries(r).map(([k, f]) => [k, c(f as Factor<T>)])) as Record<K, Factor<T>>;
  return {
    ...set,
    baselineElectricityKwh: each(set.baselineElectricityKwh),
    electricityTariff: c(set.electricityTariff),
    gridEmissionKgPerKwh: each(set.gridEmissionKgPerKwh),
    baselineWaterM3PerPerson: c(set.baselineWaterM3PerPerson),
    defaultHouseholdSize: c(set.defaultHouseholdSize),
    waterTariff: each(set.waterTariff),
    measureSavings: c(set.measureSavings),
  };
}

describe('pillarWeights', () => {
  it('lists each pillar of the set with its weight as a whole percentage', () => {
    expect(pillarWeights(criteria)).toEqual(criteria.pillars.map((p) => ({ id: p.id, name: p.name, pct: Math.round(p.weight * 100) })));
  });

  it('follows a change to a weight in the set', () => {
    const changed: CriteriaSet = {
      ...criteria,
      pillars: criteria.pillars.map((p, i) => ({ ...p, weight: i === 0 ? 0.4 : 0.2 })),
    };
    expect(pillarWeights(changed).map((w) => w.pct)).toEqual([40, 20, 20, 20]);
  });
});

describe('bandRanges', () => {
  it('runs each band up to one below the next, and the top band to 100', () => {
    expect(bandRanges(criteria)).toEqual([
      { id: 'not-ready', label: 'Not ready', from: 0, to: 39 },
      { id: 'emerging', label: 'Emerging', from: 40, to: 59 },
      { id: 'good', label: 'Good', from: 60, to: 79 },
      { id: 'strong', label: 'Strong', from: 80, to: 100 },
    ]);
  });

  it('follows a change to a threshold in the set', () => {
    const bands = criteria.bands.map((b) => (b.id === 'good' ? { ...b, minPct: 65 } : b));
    const ranges = bandRanges({ bands });
    expect(ranges.find((b) => b.id === 'emerging')?.to).toBe(64);
    expect(ranges.find((b) => b.id === 'good')?.from).toBe(65);
  });
});

describe('savingPillars', () => {
  it('names the pillars with a criterion in the saving table, in pillar order', () => {
    expect(savingPillars(criteria, factors)).toEqual(['Passive architecture', 'Energy efficiency', 'Water efficiency']);
  });

  it('follows the saving table', () => {
    const only: MeasureSaving[] = factors.measureSavings.value.filter((m) => m.criterionId.startsWith('WE-'));
    expect(savingPillars(criteria, { measureSavings: { ...factors.measureSavings, value: only } })).toEqual(['Water efficiency']);
  });
});

describe('isDraftFactorSet', () => {
  it('is a draft while any factor is not confirmed', () => {
    expect(isDraftFactorSet(factors)).toBe(true);
    const all = confirmed(factors);
    expect(isDraftFactorSet(all)).toBe(false);
    expect(isDraftFactorSet({ ...all, electricityTariff: { ...all.electricityTariff, status: 'to-confirm' } })).toBe(true);
  });
});

describe('factorRegister', () => {
  it('lists every factor in the set, with its source, date and status', () => {
    const rows = factorRegister(factors);
    const list = allFactors(factors);
    expect(rows.map((r) => r.id)).toEqual(list.map((f) => f.id));
    rows.forEach((row, i) => {
      expect(row.name).toBe(list[i].name);
      expect(row.source).toBe(list[i].source);
      expect(row.effectiveDate).toBe(list[i].effectiveDate);
      expect(row.status).toBe(list[i].status);
    });
  });

  it('shows no value for a factor still to source', () => {
    for (const row of factorRegister(factors).filter((r) => r.status === 'to-source')) {
      expect(row.value).toEqual({ kind: 'unsourced' });
    }
  });

  it('shows numbers, tariffs and the saving table once a factor has a value', () => {
    const tariff: TariffBlock[] = [{ upTo: 200, rate: 0.218 }, { upTo: null, rate: 0.334 }];
    const set = confirmed(factors);
    const withValues: FactorSet = {
      ...set,
      gridEmissionKgPerKwh: { ...set.gridEmissionKgPerKwh, peninsular: { ...set.gridEmissionKgPerKwh.peninsular, value: 0.758 } },
      electricityTariff: { ...set.electricityTariff, value: tariff },
    };
    const byId = new Map(factorRegister(withValues).map((r) => [r.id, r.value]));

    const grid = withValues.gridEmissionKgPerKwh.peninsular;
    expect(byId.get(grid.id)).toEqual({ kind: 'text', text: `0.758 ${grid.unit}` });
    expect(byId.get(withValues.electricityTariff.id)).toEqual({
      kind: 'text', text: `0.218 up to 200; 0.334 above 200 (${withValues.electricityTariff.unit})`,
    });
    const savings = withValues.measureSavings.value;
    expect(byId.get(withValues.measureSavings.id)).toEqual({
      kind: 'savings', entries: savings.length, criteria: new Set(savings.map((m) => m.criterionId)).size,
    });
  });
});
