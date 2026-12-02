import { describe, expect, it } from 'vitest';
import { impactInputsSchema, projectDetailsDraftSchema, projectDetailsSchema, projectMessages } from './project';

const valid = {
  name: 'Residensi Block A',
  agency: 'PR1MA',
  state: 'Selangor',
  units: 480,
  unitType: 'apartment',
  floorAreaM2: 85,
  householdSize: 4,
  stage: 'design',
};

/** Error messages by field, for asserting what the form would show. */
function errorsFor(input: unknown): Record<string, string> {
  const result = projectDetailsSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((i) => [String(i.path[0]), i.message]));
}

describe('projectDetailsSchema (Project details form)', () => {
  it('accepts complete details', () => {
    expect(projectDetailsSchema.parse(valid)).toEqual(valid);
  });

  it('accepts details without the optional household size and stage', () => {
    const required = { ...valid, householdSize: undefined, stage: undefined };
    expect(projectDetailsSchema.safeParse(required).success).toBe(true);
  });

  it('trims the project name', () => {
    expect(projectDetailsSchema.parse({ ...valid, name: '  Residensi Block A  ' }).name).toBe('Residensi Block A');
  });

  it('gives the docs/states.md message for every missing required field', () => {
    expect(errorsFor({})).toEqual({
      name: projectMessages.name,
      agency: projectMessages.agency,
      state: projectMessages.state,
      units: projectMessages.units,
      unitType: projectMessages.unitType,
      floorAreaM2: projectMessages.floorAreaM2,
    });
  });

  it('rejects a blank project name', () => {
    expect(errorsFor({ ...valid, name: '   ' })).toEqual({ name: projectMessages.name });
  });

  it.each([
    ['zero units', { units: 0 }, 'units'],
    ['too many units', { units: 20_001 }, 'units'],
    ['a fraction of a unit', { units: 480.5 }, 'units'],
    ['units typed as text', { units: '480' }, 'units'],
    ['an empty number field', { units: Number.NaN }, 'units'],
    ['a floor area too small', { floorAreaM2: 19 }, 'floorAreaM2'],
    ['a floor area too large', { floorAreaM2: 850 }, 'floorAreaM2'],
    ['a household size of 0', { householdSize: 0 }, 'householdSize'],
    ['an unknown agency', { agency: 'JKR' }, 'agency'],
    ['an unknown state', { state: 'Singapore' }, 'state'],
    ['an unknown unit type', { unitType: 'bungalow' }, 'unitType'],
    ['an unknown stage', { stage: 'occupied' }, 'stage'],
  ])('rejects %s', (_label, change, field) => {
    expect(errorsFor({ ...valid, ...change })).toEqual({ [field]: projectMessages[field as keyof typeof projectMessages] });
  });

  it('accepts the range limits themselves', () => {
    expect(projectDetailsSchema.safeParse({ ...valid, units: 1, floorAreaM2: 20, householdSize: 1 }).success).toBe(true);
    expect(projectDetailsSchema.safeParse({ ...valid, units: 20_000, floorAreaM2: 300, householdSize: 15 }).success).toBe(true);
  });
});

describe('projectDetailsDraftSchema (saved while typing)', () => {
  it('accepts empty and partly filled details', () => {
    expect(projectDetailsDraftSchema.safeParse({}).success).toBe(true);
    expect(projectDetailsDraftSchema.safeParse({ name: 'Residensi', units: 0 }).success).toBe(true);
  });

  it('still rejects values of the wrong type or outside the choices', () => {
    expect(projectDetailsDraftSchema.safeParse({ units: '480' }).success).toBe(false);
    expect(projectDetailsDraftSchema.safeParse({ agency: 'JKR' }).success).toBe(false);
  });
});

describe('impactInputsSchema (before estimating impact)', () => {
  it('accepts a draft with state, units and unit type in range, ignoring other fields', () => {
    expect(impactInputsSchema.safeParse({ state: 'Sabah', units: 220, unitType: 'terrace', name: '' }).success).toBe(true);
  });

  it.each([
    ['missing units', { state: 'Sabah', unitType: 'terrace' }],
    ['zero units', { state: 'Sabah', units: 0, unitType: 'terrace' }],
    ['negative units', { state: 'Sabah', units: -5, unitType: 'terrace' }],
    ['missing state', { units: 220, unitType: 'terrace' }],
  ])('rejects %s', (_label, input) => {
    expect(impactInputsSchema.safeParse(input).success).toBe(false);
  });
});
