export type Theme = 'light' | 'dark';
export const THEME_KEY = 'tapeshelf.theme.v1';

type PreferenceStore = Pick<Storage, 'getItem' | 'setItem'>;

export function readTheme(storage?: PreferenceStore): Theme {
  try { return storage?.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; }
  catch { return 'light'; }
}

export function saveTheme(theme: Theme, storage?: PreferenceStore): void {
  try { storage?.setItem(THEME_KEY, theme); }
  catch { /* The selected theme still works for the current session. */ }
}

export function nextTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}

export function applyTheme(theme: Theme, doc: Document): void {
  doc.documentElement.dataset.theme = theme;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101512' : '#F7F8F6');
}
