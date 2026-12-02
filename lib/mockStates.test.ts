import { describe, expect, it } from 'vitest';
import { pickState, screenForPath, screenStates } from './mockStates';

describe('mockup design states', () => {
  it('gives every screen a default state and unique state keys', () => {
    for (const screen of screenStates) {
      const keys = screen.states.map((s) => s.key);
      expect(keys[0], screen.name).toBe('default');
      expect(new Set(keys).size, screen.name).toBe(keys.length);
    }
  });

  it('maps each screen path back to its own states', () => {
    for (const screen of screenStates) {
      expect(screenForPath(screen.path)?.id).toBe(screen.id);
    }
    expect(screenForPath('/assess/water')?.id).toBe('pillar');
    expect(screenForPath('/states')).toBeUndefined();
  });

  it('falls back to default for a missing or unknown state', () => {
    expect(pickState('home', 'empty')).toBe('empty');
    expect(pickState('home', ['empty', 'storage-full'])).toBe('empty');
    expect(pickState('home', undefined)).toBe('default');
    expect(pickState('home', 'complete')).toBe('default');
  });
});
