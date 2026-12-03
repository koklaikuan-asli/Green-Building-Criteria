import { describe, expect, it } from 'vitest';
import { en } from './en';
import { format, formatDate, messages } from './index';

describe('message catalog', () => {
  it('uses English', () => {
    expect(messages).toBe(en);
  });

  it('has no empty messages', () => {
    for (const [section, entries] of Object.entries(en)) {
      for (const [key, text] of Object.entries(entries)) {
        expect(text.trim(), `${section}.${key}`).not.toBe('');
      }
    }
  });
});

describe('format', () => {
  it('fills placeholders, numbers included', () => {
    expect(format('{n} · {label}, {status}', { n: 2, label: 'Passive', status: 'done' })).toBe('2 · Passive, done');
  });

  it('fills a placeholder used twice', () => {
    expect(format('{a} and {a}', { a: 'x' })).toBe('x and x');
  });

  it('leaves a placeholder with no value as it is', () => {
    expect(format('{n} of {total}', { n: 1 })).toBe('1 of {total}');
  });

  it('ignores inherited keys', () => {
    expect(format('{toString}', {})).toBe('{toString}');
  });
});

describe('formatDate', () => {
  it('shows a short date', () => {
    expect(formatDate('2026-12-01T12:00:00.000Z')).toBe('1 Dec 2026');
  });

  it('gives back text that is not a date', () => {
    expect(formatDate('not a date')).toBe('not a date');
  });
});
