import { describe, expect, it } from 'vitest';
import { criteriaSet2026_1 } from '@/config/criteria/2026.1';
import {
  factorStatuses,
  gridRegions,
  malaysianStates,
  unitTypes,
  versionPattern,
  type Factor,
  type FactorSet,
  type TariffBlock,
} from '@/lib/schema';
import { factorSet2026_1 as set } from './2026.1';
import {
  allFactors,
  baselineElectricityFor,
  currentFactorSet,
  factorSets,
  gridEmissionFor,
  gridRegionFor,
  measureSavingFor,
  waterTariffFor,
} from './index';

/** Every number a factor's value holds (rates, ranges, plain numbers). */
function numbersIn(value: unknown): number[] {
  if (typeof value === 'number') return [value];
  if (Array.isArray(value)) return value.flatMap(numbersIn);
  if (value && typeof value === 'object') {
    // Block boundaries and measure points are structure, not values.
    return Object.entries(value).filter(([k]) => k !== 'upTo' && k !== 'points').flatMap(([, v]) => numbersIn(v));
  }
  return [];
}

describe('factor set 2026.1', () => {
  it('is the current set and listed by version', () => {
    expect(set.version).toMatch(versionPattern);
    expect(set.version).toBe('2026.1');
    expect(currentFactorSet).toBe(set);
    expect(factorSets['2026.1']).toBe(set);
  });

  it('covers every unit type, grid and state', () => {
    expect(Object.keys(set.baselineElectricityKwh).sort()).toEqual([...unitTypes].sort());
    expect(Object.keys(set.gridEmissionKgPerKwh).sort()).toEqual([...gridRegions].sort());
    expect(Object.keys(set.stateGrid).sort()).toEqual([...malaysianStates].sort());
    expect(Object.keys(set.waterTariff).sort()).toEqual([...malaysianStates].sort());
  });

  it('gives every factor a unique id, a name, a unit and a known status', () => {
    const factors = allFactors(set);
    expect(new Set(factors.map((f) => f.id)).size).toBe(factors.length);
    for (const f of factors) {
      expect(f.name, f.id).not.toBe('');
      expect(f.unit, f.id).not.toBe('');
      expect(factorStatuses, f.id).toContain(f.status);
      if (f.effectiveDate !== null) expect(f.effectiveDate, f.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  // ARCHITECTURE.md Q2: no real values yet, so nothing may look like one.
  it('marks every factor without a source "To source", and holds no number in it', () => {
    for (const f of allFactors(set)) {
      if (f.source !== null) continue;
      expect(f.status, f.id).toBe('to-source');
      expect(f.effectiveDate, f.id).toBeNull();
      expect(f.note, f.id).toMatch(/^To source:/);
      expect(numbersIn(f.value).every((n) => n === 0), f.id).toBe(true);
    }
  });

  it('only calls a factor "Confirmed" when it has a source and an effective date', () => {
    for (const f of allFactors(set).filter((x) => x.status === 'confirmed')) {
      expect(f.source, f.id).not.toBeNull();
      expect(f.effectiveDate, f.id).not.toBeNull();
    }
  });

  it('models tariffs as ordered blocks ending in an open block', () => {
    const tariffs: Factor<TariffBlock[]>[] = [set.electricityTariff, ...Object.values(set.waterTariff)];
    for (const t of tariffs) {
      const blocks = t.value;
      expect(blocks.length, t.id).toBeGreaterThan(0);
      expect(blocks.at(-1)?.upTo, t.id).toBeNull();
      const bounds = blocks.slice(0, -1).map((b) => b.upTo as number);
      expect(bounds.every((b, i) => b > 0 && (i === 0 || b > bounds[i - 1])), t.id).toBe(true);
    }
  });

  it('has a saving entry for every scoring answer on Passive, Energy and Water criteria', () => {
    const rows = set.measureSavings.value;
    const expected = criteriaSet2026_1.criteria
      .filter((c) => c.pillar !== 'materials')
      .flatMap((c) => {
        const pts =
          c.input.kind === 'boolean' ? [c.maxPoints]
            : c.input.kind === 'select' ? c.input.options.map((o) => o.points)
              : c.input.bands.map((b) => b.points);
        return pts.filter((p) => p > 0).map((p) => `${c.id}:${p}`);
      });
    expect(rows.map((r) => `${r.criterionId}:${r.points}`).sort()).toEqual([...new Set(expected)].sort());
    expect(rows.some((r) => r.criterionId.startsWith('SM-'))).toBe(false);
    for (const r of rows) {
      for (const range of [r.electricity, r.water]) {
        expect(range.low, r.criterionId).toBeGreaterThanOrEqual(0);
        expect(range.low, r.criterionId).toBeLessThanOrEqual(range.central);
        expect(range.central, r.criterionId).toBeLessThanOrEqual(range.high);
        expect(range.high, r.criterionId).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('factor lookups', () => {
  it('puts each state on its grid', () => {
    expect(gridRegionFor(set, 'Selangor')).toBe('peninsular');
    expect(gridRegionFor(set, 'W.P. Kuala Lumpur')).toBe('peninsular');
    expect(gridRegionFor(set, 'Sabah')).toBe('sabah');
    expect(gridRegionFor(set, 'W.P. Labuan')).toBe('sabah');
    expect(gridRegionFor(set, 'Sarawak')).toBe('sarawak');
    const peninsular = malaysianStates.filter((s) => !['Sabah', 'W.P. Labuan', 'Sarawak'].includes(s));
    expect(peninsular.every((s) => gridRegionFor(set, s) === 'peninsular')).toBe(true);
  });

  it('finds the grid emission factor by state', () => {
    expect(gridEmissionFor(set, 'Johor').id).toBe('grid-emission-peninsular');
    expect(gridEmissionFor(set, 'W.P. Labuan').id).toBe('grid-emission-sabah');
    expect(gridEmissionFor(set, 'Sarawak').id).toBe('grid-emission-sarawak');
  });

  it('finds the water tariff by state', () => {
    expect(waterTariffFor(set, 'Pulau Pinang').id).toBe('water-tariff-pulau-pinang');
    expect(waterTariffFor(set, 'W.P. Putrajaya').id).toBe('water-tariff-w-p-putrajaya');
  });

  it('finds the baseline electricity use by unit type', () => {
    expect(baselineElectricityFor(set, 'apartment').id).toBe('baseline-electricity-apartment');
    expect(baselineElectricityFor(set, 'terrace').id).toBe('baseline-electricity-terrace');
    expect(baselineElectricityFor(set, 'townhouse').id).toBe('baseline-electricity-townhouse');
  });

  it('finds a measure saving by criterion and points', () => {
    expect(measureSavingFor(set, 'PA-04', 2)?.criterionId).toBe('PA-04');
    expect(measureSavingFor(set, 'EE-02', 1)?.points).toBe(1);
    expect(measureSavingFor(set, 'EE-02', 0)).toBeUndefined();
    expect(measureSavingFor(set, 'SM-01', 2)).toBeUndefined();
    expect(measureSavingFor(set, 'XX-99', 2)).toBeUndefined();
  });

  it('works on any factor set, not just the current one', () => {
    const other: FactorSet = { ...set, version: '2099.1', stateGrid: { ...set.stateGrid, Selangor: 'sabah' } };
    expect(gridRegionFor(other, 'Selangor')).toBe('sabah');
    expect(gridRegionFor(set, 'Selangor')).toBe('peninsular');
  });
});
