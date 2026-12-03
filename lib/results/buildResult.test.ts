import { describe, expect, it } from 'vitest';
import { criteriaSet2026_1 } from '@/config/criteria/2026.1';
import { criteriaSets, currentCriteriaSet } from '@/config/criteria';
import { factorSet2026_1 } from '@/config/factors/2026.1';
import { currentFactorSet, factorSets } from '@/config/factors';
import { sampleAnswers } from '@/lib/mockData';
import type { Assessment, CriteriaSet, Factor, FactorSet, MeasureSaving } from '@/lib/schema';
import { RESULT_LABEL } from '@/lib/schema';
import { scoreAssessment } from '@/lib/scoring';
import { buildResult, type BuildResultOptions } from './buildResult';

// TEST FIXTURES ONLY. Made-up round numbers so a config change visibly moves the result.
// They are not real tariffs, emission factors or baselines and must never be copied into config.

const fixtureSource = { name: 'Test fixture (not a real value)' };
function fixture<T>(f: Factor<T>, value: T): Factor<T> {
  return { ...f, value, source: fixtureSource, effectiveDate: '2099-01-01', status: 'confirmed' };
}
function mapValues<K extends string, V>(rec: Record<K, V>, f: (v: V) => V): Record<K, V> {
  return Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, f(v as V)])) as Record<K, V>;
}

/** A saving row for every scoring answer in the sample, so every measure counts. */
const sampleSavings: MeasureSaving[] = scoreAssessment({ answers: sampleAnswers }, criteriaSet2026_1)
  .criteria.filter((c) => c.points > 0 && c.pillar !== 'materials')
  .map((c) => ({
    criterionId: c.criterionId,
    points: c.points,
    electricity: { low: 0.01, central: 0.02, high: 0.03 },
    water: { low: 0.01, central: 0.02, high: 0.03 },
  }));

/** A factor set with every value set, at `version`, and an electricity rate of `rate` RM per kWh. */
function factorFixture(version: string, rate: number): FactorSet {
  const b = factorSet2026_1;
  return {
    ...b,
    version,
    baselineElectricityKwh: mapValues(b.baselineElectricityKwh, (f) => fixture(f, 3000)),
    electricityTariff: fixture(b.electricityTariff, [{ upTo: 200, rate }, { upTo: null, rate: rate * 2 }]),
    gridEmissionKgPerKwh: mapValues(b.gridEmissionKgPerKwh, (f) => fixture(f, 0.5)),
    baselineWaterM3PerPerson: fixture(b.baselineWaterM3PerPerson, 60),
    defaultHouseholdSize: fixture(b.defaultHouseholdSize, 4),
    waterTariff: mapValues(b.waterTariff, (f) => fixture(f, [{ upTo: null, rate: 1 }])),
    measureSavings: fixture(b.measureSavings, sampleSavings),
  };
}

const factorsV1 = factorFixture('2099.1', 0.2);
/** "Later": the tariff changed. */
const factorsV2 = factorFixture('2099.2', 0.3);

const criteriaV1: CriteriaSet = { ...criteriaSet2026_1, version: '2099.1' };
/** "Later": the weights changed. */
const criteriaV2: CriteriaSet = {
  ...criteriaSet2026_1,
  version: '2099.2',
  pillars: criteriaSet2026_1.pillars.map((p) => ({ ...p, weight: p.id === 'energy' ? 0.4 : 0.2 })),
};

const assessment: Assessment = {
  id: 'a1',
  project: { name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', householdSize: 4 },
  answers: sampleAnswers,
  criteriaSetVersion: '2099.1',
  createdAt: '2026-11-28T09:00:00Z',
  updatedAt: '2026-12-01T14:30:00Z',
};

/** Config as it was when the result was made: only the 2099.1 sets. */
const before: BuildResultOptions = {
  criteriaSets: { [criteriaV1.version]: criteriaV1 },
  factorSets: { [factorsV1.version]: factorsV1 },
  factorSetVersion: factorsV1.version,
};

/** Config after an update: newer sets added, older ones kept. */
const after: BuildResultOptions = {
  criteriaSets: { [criteriaV1.version]: criteriaV1, [criteriaV2.version]: criteriaV2 },
  factorSets: { [factorsV1.version]: factorsV1, [factorsV2.version]: factorsV2 },
};

function built(a: Assessment, options?: BuildResultOptions) {
  const outcome = buildResult(a, options);
  if (!outcome.ok) throw new Error(`expected a result, got ${outcome.problem} ${outcome.version}`);
  return outcome.result;
}

describe('buildResult', () => {
  const result = built(assessment, before);

  it('records the criteria set and factor set versions that produced it', () => {
    expect(result.criteriaSetVersion).toBe('2099.1');
    expect(result.factorSetVersion).toBe('2099.1');
    expect(result.impact?.factorSetVersion).toBe('2099.1');
  });

  it('scores against the criteria set the draft was answered with', () => {
    expect(result.score).toEqual(scoreAssessment({ answers: sampleAnswers }, criteriaV1));
    expect(Math.round(result.score.overallPct)).toBe(57); // the mockup's example
  });

  it('estimates impact with the chosen factor set', () => {
    expect(result.impact).not.toBeNull();
    expect(result.impact!.units).toBe(480);
    expect(result.impact!.perHousehold.electricityKwh.central).toBeGreaterThan(0);
    expect(result.impact!.hasUnconfirmedFactors).toBe(false);
  });

  it('uses the current factor set for a new result', () => {
    const fresh = built({ ...assessment, criteriaSetVersion: currentCriteriaSet.version });
    expect(fresh.factorSetVersion).toBe(currentFactorSet.version);
    expect(fresh.criteriaSetVersion).toBe(currentCriteriaSet.version);
  });

  it('returns the same result for the same input and changes none of it', () => {
    const copy = structuredClone(assessment);
    expect(built(assessment, before)).toEqual(built(assessment, before));
    expect(assessment).toEqual(copy);
  });
});

describe('re-running a result with its recorded versions', () => {
  const original = built(assessment, before);

  it('gives the same numbers after the config changes', () => {
    const rerun = built(assessment, { ...after, factorSetVersion: original.factorSetVersion });
    expect(rerun).toEqual(original);
  });

  it('would give different numbers with the newer sets, so the test above means something', () => {
    const newerFactors = built(assessment, { ...after, factorSetVersion: factorsV2.version });
    expect(newerFactors.impact!.perHousehold.electricityBillRm).not.toEqual(original.impact!.perHousehold.electricityBillRm);
    const newerCriteria = built({ ...assessment, criteriaSetVersion: criteriaV2.version }, { ...after, factorSetVersion: '2099.1' });
    expect(newerCriteria.score.overallPct).not.toBeCloseTo(original.score.overallPct, 5);
  });

  it('refuses a version the app no longer has, instead of using another set', () => {
    expect(buildResult({ ...assessment, criteriaSetVersion: '2098.1' }, after)).toEqual({
      ok: false, problem: 'unknown-criteria-set', version: '2098.1',
    });
    expect(buildResult(assessment, { ...after, factorSetVersion: '2098.1' })).toEqual({
      ok: false, problem: 'unknown-factor-set', version: '2098.1',
    });
    expect(buildResult(assessment, { ...after, factorSetVersion: 'constructor' })).toMatchObject({ ok: false });
  });

  it('keeps every config version loadable by the version it records', () => {
    for (const [key, set] of Object.entries(criteriaSets)) expect(set.version, key).toBe(key);
    for (const [key, set] of Object.entries(factorSets)) expect(set.version, key).toBe(key);
    expect(criteriaSets[currentCriteriaSet.version]).toBe(currentCriteriaSet);
    expect(factorSets[currentFactorSet.version]).toBe(currentFactorSet);
  });
});

describe('what the Scorecard and Impact screens show', () => {
  const result = built(assessment, before);

  it('has the Scorecard header, score, band, pillars, gains and label', () => {
    expect(result.assessmentId).toBe('a1');
    expect(result.project).toMatchObject({ name: 'Residensi Block A', agency: 'PR1MA', units: 480, state: 'Selangor' });
    expect(result.score.label).toBe(RESULT_LABEL);
    expect(result.score.band).toBe('emerging');
    expect(result.score.pillars).toHaveLength(4);
    expect(result.score.gains.length).toBeGreaterThan(0);
  });

  it('has the criteria set for band labels, pillar names and weights, and criterion titles', () => {
    expect(result.criteriaSet).toBe(criteriaV1);
    const titles = new Map(result.criteriaSet.criteria.map((c) => [c.id, c.title]));
    for (const g of result.score.gains) expect(titles.get(g.criterionId), g.criterionId).toBeTruthy();
    expect(result.criteriaSet.bands.map((b) => b.label).length).toBeGreaterThan(0);
  });

  it('has the impact figures, assumptions and warning flag', () => {
    const impact = result.impact!;
    for (const figures of [impact.perHousehold, impact.wholeProject]) {
      expect(Object.keys(figures).sort()).toEqual(
        ['carbonT', 'electricityBillRm', 'electricityKwh', 'utilityCostReductionPct', 'waterBillRm', 'waterM3'],
      );
    }
    expect(impact.factorsUsed.length).toBeGreaterThan(0);
    expect(typeof impact.hasUnconfirmedFactors).toBe('boolean');
    expect(result.impactMissing).toEqual([]);
  });

  it('flags the placeholder factors when built with the real config', () => {
    const real = built({ ...assessment, criteriaSetVersion: currentCriteriaSet.version });
    expect(real.impact?.hasUnconfirmedFactors).toBe(true);
  });
});

describe('"Project details missing"', () => {
  it.each([
    ['nothing filled in', {}, ['state', 'units', 'unitType']],
    ['no state', { units: 480, unitType: 'apartment' }, ['state']],
    ['0 units, half-typed', { state: 'Selangor', units: 0, unitType: 'apartment' }, ['units']],
    ['a fractional number of units', { state: 'Selangor', units: 2.5, unitType: 'apartment' }, ['units']],
    ['a household size out of range', { state: 'Selangor', units: 480, unitType: 'apartment', householdSize: 0 }, ['householdSize']],
  ] as const)('gives no impact, and lists the fields in form order, with %s', (_label, project, missing) => {
    const result = built({ ...assessment, project: { ...project } }, before);
    expect(result.impact).toBeNull();
    expect(result.impactMissing).toEqual(missing);
    expect(result.score.overallPct).toBeCloseTo(56.875, 10); // the scorecard still works
  });

  it('needs no household size: the factor set default is used', () => {
    const result = built({ ...assessment, project: { ...assessment.project, householdSize: undefined } }, before);
    expect(result.impact).not.toBeNull();
    expect(result.impactMissing).toEqual([]);
  });
});
