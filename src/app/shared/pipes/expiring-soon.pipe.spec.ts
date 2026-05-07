import { describe, it, expect } from 'vitest';
import { ExpiringSoonPipe } from './expiring-soon.pipe';

describe('ExpiringSoonPipe', () => {
  const pipe = new ExpiringSoonPipe();
  const today = new Date('2026-05-08T12:00:00Z');

  it('returns ok when no expiration is provided', () => {
    expect(pipe.transform(null, today)).toBe('ok');
    expect(pipe.transform(undefined, today)).toBe('ok');
  });

  it('returns urgent when the item already expired', () => {
    expect(pipe.transform('2026-05-06', today)).toBe('urgent');
  });

  it('returns urgent when the item expires today', () => {
    expect(pipe.transform('2026-05-08', today)).toBe('urgent');
  });

  it('returns urgent when the item expires tomorrow (<= 1 day)', () => {
    expect(pipe.transform('2026-05-09', today)).toBe('urgent');
  });

  it('returns soon when the item expires within 3 days', () => {
    expect(pipe.transform('2026-05-11', today)).toBe('soon');
  });

  it('returns ok when the item expires beyond 3 days', () => {
    expect(pipe.transform('2026-05-15', today)).toBe('ok');
  });

  it('returns ok for invalid date strings', () => {
    expect(pipe.transform('not-a-date', today)).toBe('ok');
  });
});
