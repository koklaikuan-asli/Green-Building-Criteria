import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import { currentFactorSet } from '@/config/factors';
import { sampleAnswers } from '@/lib/mockData';
import type { FactorUsed, ImpactFigures, ImpactResult, Range } from '@/lib/schema';
import { RESULT_LABEL } from '@/lib/schema';
import { buildResult } from './buildResult';
import { factorWarning, formatImpact, impactFigures, rangeBar, unconfirmedCount } from './impact';

const r = (low: number, central: number, high: number): Range => ({ low, central, high });

const household: ImpactFigures = {
  electricityKwh: r(380, 500, 620),
  electricityBillRm: r(80, 100, 130),
  waterM3: r(18, 24, 30),
  waterBillRm: r(5, 15, 20),
  carbonT: r(0.29, 0.39, 0.48),
  utilityCostReductionPct: r(9, 12, 15),
};
const times = (x: Range, n: number) => r(x.low * n, x.central * n, x.high * n);
const project: ImpactFigures = {
  electricityKwh: times(household.electricityKwh, 480),
  electricityBillRm: times(household.electricityBillRm, 480),
  waterM3: times(household.waterM3, 480),
  waterBillRm: times(household.waterBillRm, 480),
  carbonT: times(household.carbonT, 480),
  utilityCostReductionPct: household.utilityCostReductionPct,
};

const factor = (status: FactorUsed['status']): FactorUsed => ({
  factorId: `f-${status}`, name: status, valueText: '1', source: null, effectiveDate: null, status, unconfirmed: status !== 'confirmed',
});

function impact(factorsUsed: FactorUsed[]): ImpactResult {
  return {
    label: RESULT_LABEL, factorSetVersion: '2099.1', perHousehold: household, wholeProject: project, units: 480,
    factorsUsed, hasUnconfirmedFactors: factorsUsed.some((f) => f.unconfirmed),
  };
}

describe('Impact screen helpers (#23)', () => {
  it('shows the five figures from the estimate for each scope', () => {
    const i = impact([factor('confirmed')]);
    expect(impactFigures(i, 'household')).toEqual([
      { id: 'electricity', unit: 'kWh', range: household.electricityKwh },
      { id: 'bill', unit: 'RM', range: r(85, 115, 150) },
      { id: 'cost', unit: 'pct', range: household.utilityCostReductionPct },
      { id: 'carbon', unit: 't', range: household.carbonT },
      { id: 'water', unit: 'm3', range: household.waterM3 },
    ]);
    const whole = impactFigures(i, 'project');
    expect(whole.map((f) => f.id)).toEqual(['electricity', 'bill', 'cost', 'carbon', 'water']);
    expect(whole[0]).toEqual({ id: 'electricity', unit: 'MWh', range: r(182.4, 240, 297.6) });
    expect(whole[1].range).toEqual(r(85 * 480, 115 * 480, 150 * 480));
    expect(whole[2].range).toEqual(household.utilityCostReductionPct);
    expect(whole[3].range).toEqual(project.carbonT);
    expect(whole[4].range).toEqual(project.waterM3);
  });

  it('keeps electricity in kWh below 10,000 kWh', () => {
    const small = impact([]);
    small.wholeProject = { ...project, electricityKwh: r(1000, 2000, 9999) };
    expect(impactFigures(small, 'project')[0].unit).toBe('kWh');
    small.wholeProject = { ...project, electricityKwh: r(5000, 8000, 10_000) };
    expect(impactFigures(small, 'project')[0]).toEqual({ id: 'electricity', unit: 'MWh', range: r(5, 8, 10) });
  });

  it('writes figures with three significant figures and whole percentages', () => {
    expect(formatImpact(500, 'kWh', 'en-GB')).toBe('500 kWh');
    expect(formatImpact(240, 'MWh', 'en-GB')).toBe('240 MWh');
    expect(formatImpact(55_234, 'RM', 'en-GB')).toBe('RM 55,200');
    expect(formatImpact(12.4, 'pct', 'en-GB')).toBe('12%');
    expect(formatImpact(0.3917, 't', 'en-GB')).toBe('0.392 t');
    expect(formatImpact(11_520, 'm3', 'en-GB')).toBe('11,500 m³');
    expect(formatImpact(0, 'RM', 'en-GB')).toBe('RM 0');
  });

  it('places the range bar on a scale where the high end sits at 80%', () => {
    expect(rangeBar(r(50, 75, 100))).toEqual({ low: 40, central: 60 });
    expect(rangeBar(r(0, 0, 0))).toBeNull();
  });

  it('warns while any factor isn’t Confirmed, and stops once all are', () => {
    expect(factorWarning(impact([factor('confirmed'), factor('to-source'), factor('draft')]))).toBe('unsourced');
    expect(factorWarning(impact([factor('confirmed'), factor('to-confirm')]))).toBe('unconfirmed');
    expect(factorWarning(impact([factor('confirmed'), factor('draft')]))).toBe('unconfirmed');
    expect(factorWarning(impact([factor('confirmed'), factor('confirmed')]))).toBeNull();
    expect(unconfirmedCount(impact([factor('confirmed'), factor('draft'), factor('to-source')]))).toBe(2);
  });

  it('warns about the current factor set, whose factors are all still to source', () => {
    const outcome = buildResult(
      {
        id: 'd1', answers: sampleAnswers, criteriaSetVersion: currentCriteriaSet.version, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
        project: { name: 'P', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', floorAreaM2: 85 },
      },
      { factorSetVersion: currentFactorSet.version },
    );
    if (!outcome.ok || !outcome.result.impact) throw new Error('expected an impact estimate');
    expect(factorWarning(outcome.result.impact)).toBe('unsourced');
  });
});
