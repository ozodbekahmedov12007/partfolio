import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';

/** Loads the public site settings map used across the public pages. */
export function useSettings() {
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    apiGet<Record<string, string>>('/api/settings').then(setSettings).catch(console.error);
  }, []);

  return settings;
}
