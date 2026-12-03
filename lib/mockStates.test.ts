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
    expect(screenForPath('/states')).toBeUndefined();
  });

  it('has no switches for screens built on real data (#18–#24)', () => {
    expect(screenForPath('/')).toBeUndefined();
    expect(screenForPath('/import')).toBeUndefined();
    expect(screenForPath('/assess/project')).toBeUndefined();
    expect(screenForPath('/assess/water')).toBeUndefined();
    expect(screenForPath('/assess/review')).toBeUndefined();
    expect(screenForPath('/results')).toBeUndefined();
    expect(screenForPath('/results/criteria')).toBeUndefined();
    expect(screenForPath('/results/impact')).toBeUndefined();
    expect(screenForPath('/methodology')).toBeUndefined();
  });

  it('falls back to default for a missing or unknown state', () => {
    expect(pickState('pipeline', 'no-projects')).toBe('no-projects');
    expect(pickState('pipeline', ['no-projects', 'default'])).toBe('no-projects');
    expect(pickState('pipeline', undefined)).toBe('default');
    expect(pickState('pipeline', 'empty')).toBe('default');
  });
});
