import { beforeAll, describe, expect, it } from 'vitest';
import i18n from './i18n';

const LANGUAGES = ['en', 'uz', 'ru'] as const;

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => flattenKeys(item, `${prefix}[${index}]`));
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      flattenKeys(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [prefix];
}

function keysFor(language: string): string[] {
  return flattenKeys(i18n.getResourceBundle(language, 'translation')).sort();
}

describe('i18n', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });

  it('is initialised with a fallback language of en', () => {
    expect(i18n.options.fallbackLng).toEqual(['en']);
  });

  it('registers every supported language', () => {
    for (const language of LANGUAGES) {
      expect(i18n.getResourceBundle(language, 'translation')).toBeDefined();
    }
  });

  it('has the same translation keys in every language', () => {
    const englishKeys = keysFor('en');
    expect(englishKeys.length).toBeGreaterThan(0);
    for (const language of LANGUAGES) {
      expect({ language, keys: keysFor(language) }).toEqual({ language, keys: englishKeys });
    }
  });

  it('has no empty translation values', () => {
    for (const language of LANGUAGES) {
      const bundle = i18n.getResourceBundle(language, 'translation');
      for (const key of keysFor(language)) {
        expect(i18n.getFixedT(language)(key.replace(/\[(\d+)\]/g, '.$1'), { defaultValue: '' })).not.toBe('');
      }
      expect(bundle).toBeTypeOf('object');
    }
  });

  it('translates a known key per language', async () => {
    expect(i18n.getFixedT('en')('nav.about')).toBe('About');
    expect(i18n.getFixedT('uz')('nav.about')).not.toBe('nav.about');
    expect(i18n.getFixedT('ru')('nav.about')).not.toBe('nav.about');
  });

  it('falls back to en for a language without the key', () => {
    expect(i18n.t('nav.about', { lng: 'de' })).toBe('About');
  });
});
