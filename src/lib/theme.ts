export type Theme = 'dark' | 'light';

export const getStoredTheme = (): Theme => (localStorage.getItem('theme') === 'light' ? 'light' : 'dark');

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem('theme', theme);
}
