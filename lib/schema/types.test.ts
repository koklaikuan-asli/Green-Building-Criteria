import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  answerValueSchema,
  gridRegions,
  malaysianStates,
  pillarIds,
  RESULT_LABEL,
  unitTypes,
  type Answers,
  type AssessmentResult,
  type CriteriaSet,
  type Factor,
  type FactorSet,
  type TariffBlock,
} from './index';

// These samples show the shapes #7 (criteria), #8 (factors) and #10/#11/#13 (results) fill in.
// They are type-checked by `npm run typecheck`; the values are placeholders, not real data.

const sampleCriteria = {
  version: '2026.1',
  status: 'draft',
  pillars: pillarIds.map((id) => ({ id, name: id, shortName: id, intro: '', weight: 0.25 })),
  criteria: [
    { id: 'PA-04', pillar: 'passive', title: 'Roof insulation', description: '', sources: [{ scheme: 'GBI', ref: '[ref]' }], input: { kind: 'boolean' }, maxPoints: 2 },
    {
      id: 'PA-01', pillar: 'passive', title: 'Building orientation', description: '',
      sources: [{ scheme: 'GBI', ref: '[ref]' }, { scheme: 'GreenRE', ref: '[ref]' }],
      input: { kind: 'select', options: [{ value: 'none', label: 'Not considered', points: 0 }, { value: 'fully', label: 'Fully', points: 2 }] },
      maxPoints: 2,
    },
    {
      id: 'EE-05', pillar: 'energy', title: 'Envelope heat gain (OTTV)', description: '', sources: [{ scheme: 'GBI', ref: '[ref]' }],
      input: { kind: 'number', unit: 'W/m²', bands: [{ min: 50, points: 0 }, { min: 45, max: 50, points: 1 }, { max: 45, points: 2 }] },
      maxPoints: 2,
    },
  ],
  bands: [
    { id: 'not-ready', label: 'Not ready', minPct: 0 },
    { id: 'emerging', label: 'Emerging', minPct: 40 },
    { id: 'good', label: 'Good', minPct: 60 },
    { id: 'strong', label: 'Strong', minPct: 80 },
  ],
} satisfies CriteriaSet;

const placeholder = <T,>(id: string, value: T, unit: string): Factor<T> => ({
  id, name: id, value, unit, source: null, effectiveDate: null, status: 'to-source',
});
const tariff: TariffBlock[] = [{ upTo: 200, rate: 0 }, { upTo: null, rate: 0 }];

const sampleFactors = {
  version: '2026.1',
  baselineElectricityKwh: Object.fromEntries(unitTypes.map((u) => [u, placeholder(`baseline-${u}`, 0, 'kWh per year')])) as FactorSet['baselineElectricityKwh'],
  electricityTariff: placeholder('tnb-domestic', tariff, 'RM per kWh'),
  stateGrid: Object.fromEntries(malaysianStates.map((s) => [s, s === 'Sabah' || s === 'W.P. Labuan' ? 'sabah' : s === 'Sarawak' ? 'sarawak' : 'peninsular'])) as FactorSet['stateGrid'],
  gridEmissionKgPerKwh: Object.fromEntries(gridRegions.map((g) => [g, placeholder(`grid-${g}`, 0, 'kgCO₂e per kWh')])) as FactorSet['gridEmissionKgPerKwh'],
  baselineWaterM3PerPerson: placeholder('water-baseline', 0, 'm³ per person per year'),
  defaultHouseholdSize: placeholder('household-size', 4, 'people'),
  waterTariff: Object.fromEntries(malaysianStates.map((s) => [s, placeholder(`water-${s}`, tariff, 'RM per m³')])) as FactorSet['waterTariff'],
  measureSavings: placeholder('savings', [{ criterionId: 'PA-04', points: 2, electricity: { low: 0, central: 0, high: 0 }, water: { low: 0, central: 0, high: 0 } }], 'share of baseline'),
} satisfies FactorSet;

describe('shared types', () => {
  it('fit a criteria set with every input kind', () => {
    expect(sampleCriteria.criteria.map((c) => c.input.kind)).toEqual(['boolean', 'select', 'number']);
    expect(sampleCriteria.pillars.reduce((sum, p) => sum + p.weight, 0)).toBe(1);
  });

  it('fit a factor set covering every state, unit type and grid', () => {
    expect(Object.keys(sampleFactors.stateGrid)).toHaveLength(16);
    expect(Object.keys(sampleFactors.waterTariff)).toHaveLength(16);
    expect(Object.keys(sampleFactors.baselineElectricityKwh)).toEqual([...unitTypes]);
  });

  it('keep answers and results in step with their schemas', () => {
    expectTypeOf<Answers[string]>().toEqualTypeOf<boolean | string | number>();
    expect(answerValueSchema.safeParse('fully').success).toBe(true);
    expectTypeOf<AssessmentResult['score']['label']>().toEqualTypeOf<typeof RESULT_LABEL>();
    expectTypeOf<AssessmentResult['impact']>().toBeNullable();
  });
});
