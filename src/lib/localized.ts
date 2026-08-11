export type Localizable = Record<string, any>;

/** Reads `${field}_${language}` from a record, falling back to the base field. */
export function localizedField(record: Localizable | null | undefined, field: string, language: string): string {
  if (!record) return '';
  return record[`${field}_${language}`] || record[field] || '';
}

/** Reads `${key}_${language}` from the settings map, falling back to `key` then `fallback`. */
export function localizedSetting(
  settings: Record<string, string>,
  key: string,
  language: string,
  fallback = ''
): string {
  return settings[`${key}_${language}`] || settings[key] || fallback;
}

/** Site wordmark shown in headers and the footer. */
export function siteName(settings: Record<string, string>): string {
  return settings.heroName ? `${settings.heroName.toLowerCase()}.dev` : 'portfolio.dev';
}
