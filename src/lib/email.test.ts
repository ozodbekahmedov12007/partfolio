import { describe, expect, it } from 'vitest';
import { isSmtpConfigured, normalizeSmtpPass, normalizeSmtpUser } from './email';

describe('normalizeSmtpUser', () => {
  it('trims surrounding whitespace', () => {
    expect(normalizeSmtpUser('  user@example.com \n')).toBe('user@example.com');
  });
});

describe('normalizeSmtpPass', () => {
  it('strips all whitespace from app passwords', () => {
    expect(normalizeSmtpPass('abcd efgh ijkl mnop')).toBe('abcdefghijklmnop');
  });
});

describe('isSmtpConfigured', () => {
  it('is true only with an email-like user and a password', () => {
    expect(isSmtpConfigured('user@example.com', 'pass')).toBe(true);
  });

  it('is false when the user is not an email or the password is empty', () => {
    expect(isSmtpConfigured('user', 'pass')).toBe(false);
    expect(isSmtpConfigured('user@example.com', '')).toBe(false);
    expect(isSmtpConfigured('', '')).toBe(false);
  });
});
