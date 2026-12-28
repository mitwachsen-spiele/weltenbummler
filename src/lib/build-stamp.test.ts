import { describe, expect, it } from 'vitest';
import { berlinTime, buildCommit, buildStamp, shortCommit } from './build-stamp';

const SHA = '5fc64cb0e1d2a3b4c5d6e7f8091a2b3c4d5e6f70';

describe('Stand des Builds für Eltern', () => {
  it('zeigt Zeit in deutscher Zeit und den kurzen Commit', () => {
    expect(buildStamp(new Date('2026-12-27T17:04:00Z'), '5fc64cb')).toBe('Stand: 27.12.2026, 18:04 · 5fc64cb');
  });

  it('rechnet Winter- und Sommerzeit um, auch über Mitternacht', () => {
    expect(berlinTime(new Date('2026-12-31T23:30:00Z'))).toBe('01.01.2027, 00:30');
    expect(berlinTime(new Date('2026-07-01T22:05:00Z'))).toBe('02.07.2026, 00:05');
    expect(berlinTime(new Date('2026-03-29T00:59:00Z'))).toBe('29.03.2026, 01:59');
    expect(berlinTime(new Date('2026-03-29T01:00:00Z'))).toBe('29.03.2026, 03:00');
    expect(berlinTime(new Date('2026-06-05T07:09:00Z'))).toBe('05.06.2026, 09:09');
  });

  it('sagt „lokal“, wenn es keinen Commit gibt', () => {
    expect(buildStamp(new Date('2026-12-27T17:04:00Z'), undefined)).toBe('Stand: 27.12.2026, 18:04 · lokal');
  });

  it('kürzt einen Commit auf sieben Zeichen und nimmt nur Hex', () => {
    expect(shortCommit(SHA)).toBe('5fc64cb');
    expect(shortCommit(` ${SHA.toUpperCase()}\n`)).toBe('5fc64cb');
    expect(shortCommit('5fc64cb')).toBe('5fc64cb');
    expect(shortCommit('5fc64c')).toBeUndefined();
    expect(shortCommit('')).toBeUndefined();
    expect(shortCommit(undefined)).toBeUndefined();
    expect(shortCommit('fatal: not a git repository')).toBeUndefined();
  });

  it('nimmt den Commit der Pipeline vor git', () => {
    expect(buildCommit({ GITHUB_SHA: SHA }, () => 'abcdef0123')).toBe('5fc64cb');
  });

  it('fällt lokal auf git zurück', () => {
    expect(buildCommit({}, () => 'abcdef0123\n')).toBe('abcdef0');
    expect(buildCommit({ GITHUB_SHA: '' }, () => 'abcdef0123')).toBe('abcdef0');
  });

  it('bricht nie ab, wenn git fehlt oder scheitert', () => {
    expect(
      buildCommit({}, () => {
        throw new Error('git: not found');
      }),
    ).toBeUndefined();
    expect(buildCommit({}, () => undefined)).toBeUndefined();
  });
});
