import { describe, expect, it } from 'vitest';
import { numberFromInput, projectFields, textFromInput, toProjectDraft } from './projectForm';

describe('project form values (#19)', () => {
  it('reads number inputs, treating blank or non-numbers as not given', () => {
    expect(numberFromInput('480')).toBe(480);
    expect(numberFromInput(' 85.5 ')).toBe(85.5);
    expect(numberFromInput(12)).toBe(12);
    expect(numberFromInput('')).toBeUndefined();
    expect(numberFromInput('   ')).toBeUndefined();
    expect(numberFromInput('abc')).toBeUndefined();
    expect(numberFromInput(Number.NaN)).toBeUndefined();
    expect(numberFromInput(undefined)).toBeUndefined();
  });

  it('reads text inputs and selects, treating blank as not given', () => {
    expect(textFromInput('PR1MA')).toBe('PR1MA');
    expect(textFromInput('')).toBeUndefined();
    expect(textFromInput(undefined)).toBeUndefined();
  });

  it('keeps what the user typed for autosave, out-of-range numbers included', () => {
    expect(
      toProjectDraft({ name: 'Residensi', agency: 'PR1MA', state: 'Selangor', units: '0', unitType: 'apartment', floorAreaM2: '850', householdSize: '', stage: '' }),
    ).toEqual({ name: 'Residensi', agency: 'PR1MA', state: 'Selangor', units: 0, unitType: 'apartment', floorAreaM2: 850 });
  });

  it('leaves out values the draft cannot hold', () => {
    expect(toProjectDraft({ agency: 'Unknown', state: 'Atlantis', unitType: 'castle', units: 'x', name: 'a'.repeat(201) })).toEqual({});
  });

  it('lists every field in screen order', () => {
    expect(projectFields).toEqual(['name', 'agency', 'state', 'units', 'unitType', 'floorAreaM2', 'householdSize', 'stage']);
  });
});
