import { describe, expect, it } from 'vitest';
import { criteriaHref, destinationHref, impactHref, importedHref, newDraftHref, resultsHref, stepHref } from './routes';

describe('draft links', () => {
  it('names the draft in the draft parameter', () => {
    expect(stepHref('project', 'abc')).toBe('/assess/project?draft=abc');
    expect(stepHref('water', 'abc')).toBe('/assess/water?draft=abc');
    expect(resultsHref('abc')).toBe('/results?draft=abc');
    expect(criteriaHref('abc')).toBe('/results/criteria?draft=abc');
    expect(impactHref('abc')).toBe('/results/impact?draft=abc');
  });

  it('goes to where a draft opens', () => {
    expect(destinationHref({ kind: 'step', step: 'energy' }, 'abc')).toBe('/assess/energy?draft=abc');
    expect(destinationHref({ kind: 'results' }, 'abc')).toBe('/results?draft=abc');
  });

  it('marks a draft just started', () => {
    expect(newDraftHref('abc')).toBe('/assess/project?draft=abc&new=1');
  });

  it('escapes IDs that are not URL-safe', () => {
    expect(stepHref('project', 'a b&c')).toBe('/assess/project?draft=a%20b%26c');
    expect(importedHref('a/b')).toBe('/?imported=a%2Fb');
  });
});
