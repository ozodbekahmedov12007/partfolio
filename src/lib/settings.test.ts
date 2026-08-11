import { describe, expect, it } from 'vitest';
import { parseAdminId, stringSettingEntries, toSettingsMap } from './settings';

describe('toSettingsMap', () => {
  it('converts rows into a key/value map', () => {
    expect(
      toSettingsMap([
        { key: 'smtpUser', value: 'a@b.com' },
        { key: 'telegramAdminId', value: '42' },
      ]),
    ).toEqual({ smtpUser: 'a@b.com', telegramAdminId: '42' });
  });

  it('returns an empty map for no rows', () => {
    expect(toSettingsMap([])).toEqual({});
  });

  it('keeps the last value for duplicate keys', () => {
    expect(
      toSettingsMap([
        { key: 'k', value: 'first' },
        { key: 'k', value: 'second' },
      ]),
    ).toEqual({ k: 'second' });
  });
});

describe('stringSettingEntries', () => {
  it('keeps only string valued entries', () => {
    expect(stringSettingEntries({ a: 'x', b: 3, c: null, d: { e: 1 }, f: '' })).toEqual([
      { key: 'a', value: 'x' },
      { key: 'f', value: '' },
    ]);
  });

  it('returns an empty list for non-object bodies', () => {
    expect(stringSettingEntries(undefined)).toEqual([]);
    expect(stringSettingEntries('string')).toEqual([]);
    expect(stringSettingEntries(null)).toEqual([]);
  });
});

describe('parseAdminId', () => {
  it('parses a numeric id', () => {
    expect(parseAdminId('5976393074')).toBe(5976393074);
  });

  it('returns NaN for non-numeric input', () => {
    expect(parseAdminId('abc')).toBeNaN();
  });
});
