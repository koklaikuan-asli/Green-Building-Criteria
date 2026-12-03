import { describe, expect, it } from 'vitest';
import { currentCriteriaSet } from '@/config/criteria';
import type { Criterion } from '@/lib/schema';
import { choicesFor, numberAnswerFromInput, sourcesText } from './pillarForm';

describe('sourcesText (#28)', () => {
  it('joins each scheme and its ref, standing in for a scheme with no equivalent clause', () => {
    expect(sourcesText([{ scheme: 'GBI', ref: 'EQ4 Daylighting' }, { scheme: 'GreenRE', ref: 'RES 1-3 Daylighting' }], '(none)'))
      .toBe('GBI EQ4 Daylighting · GreenRE RES 1-3 Daylighting');
    expect(sourcesText([{ scheme: 'GBI', ref: null }, { scheme: 'GreenRE', ref: 'RES 2-2 Water Usage Monitoring' }], '(none)'))
      .toBe('GBI (none) · GreenRE RES 2-2 Water Usage Monitoring');
  });
});

const labels = { no: 'No', yes: 'Yes' };
const base = { pillar: 'energy' as const, title: 't', description: 'd', sources: [], maxPoints: 4 };

describe('pillar form answers (#20)', () => {
  it('gives a yes/no criterion No for 0 and Yes for its max points', () => {
    const c: Criterion = { ...base, id: 'X-01', input: { kind: 'boolean' } };
    expect(choicesFor(c, labels)).toEqual([
      { label: 'No', points: 0, answer: false },
      { label: 'Yes', points: 4, answer: true },
    ]);
  });

  it('gives a select criterion its options from config, in order', () => {
    const c: Criterion = {
      ...base,
      id: 'X-02',
      input: { kind: 'select', options: [{ value: 'none', label: 'None', points: 0 }, { value: 'all', label: 'All', points: 4 }] },
    };
    expect(choicesFor(c, labels)).toEqual([
      { label: 'None', points: 0, answer: 'none' },
      { label: 'All', points: 4, answer: 'all' },
    ]);
  });

  it('gives a number criterion no buttons', () => {
    const c: Criterion = { ...base, id: 'X-03', input: { kind: 'number', unit: 'kWh', bands: [{ points: 4 }] } };
    expect(choicesFor(c, labels)).toEqual([]);
  });

  it('has buttons for every criterion in the current set that isn’t a number', () => {
    for (const c of currentCriteriaSet.criteria) {
      if (c.input.kind !== 'number') expect(choicesFor(c, labels).length, c.id).toBeGreaterThan(1);
    }
  });

  it('reads a number input: blank clears, negative or not a number is invalid', () => {
    expect(numberAnswerFromInput('')).toEqual({ kind: 'clear' });
    expect(numberAnswerFromInput('  ')).toEqual({ kind: 'clear' });
    expect(numberAnswerFromInput('0')).toEqual({ kind: 'answer', value: 0 });
    expect(numberAnswerFromInput('12.5')).toEqual({ kind: 'answer', value: 12.5 });
    expect(numberAnswerFromInput('-1')).toEqual({ kind: 'invalid' });
    expect(numberAnswerFromInput('abc')).toEqual({ kind: 'invalid' });
  });
});
