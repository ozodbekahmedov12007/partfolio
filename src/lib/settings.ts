export interface SettingRow {
  key: string;
  value: string;
}

export function toSettingsMap(settings: SettingRow[]): Record<string, string> {
  return settings.reduce((acc, setting) => {
    acc[setting.key] = setting.value;
    return acc;
  }, {} as Record<string, string>);
}

export function stringSettingEntries(body: unknown): SettingRow[] {
  if (!body || typeof body !== 'object') return [];
  return Object.entries(body as Record<string, unknown>)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([key, value]) => ({ key, value }));
}

export function parseAdminId(value: string): number {
  return parseInt(value);
}
