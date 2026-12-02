import { describe, expect, it } from 'vitest';
import { pillarOrder, pillars } from './mockData';

describe('mock pillar data', () => {
  it('lists every pillar exactly once in the step order', () => {
    expect(new Set(pillarOrder).size).toBe(pillarOrder.length);
    expect([...pillarOrder].sort()).toEqual(Object.keys(pillars).sort());
  });
});
