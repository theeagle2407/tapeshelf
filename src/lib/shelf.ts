import { parseCoordinate } from './coordinate.ts';
import { parseSnapshot, type Snapshot } from './snapshots.ts';

export const SHELF_KEY = 'tapeshelf.saved.v1';
export const BASELINE_PREFIX = 'tapeshelf.baseline.v1:';
export const MAX_SAVED = 50;
export type StorageReader = Pick<Storage, 'length' | 'key' | 'getItem'>;

export function readSaved(raw: string | null): string[] {
  try {
    if (!raw || raw.length > 12000) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const result = new Set<string>();
    for (const value of data.slice(0, MAX_SAVED)) {
      if (typeof value !== 'string') continue;
      try { result.add(parseCoordinate(value).canonical); } catch { /* ignore invalid saved entries */ }
    }
    return [...result];
  } catch { return []; }
}

export function toggleSaved(saved: string[], value: string): string[] {
  const coordinate = parseCoordinate(value).canonical;
  if (saved.includes(coordinate)) return saved.filter(x => x !== coordinate);
  if (saved.length >= MAX_SAVED) throw new Error('Your shelf is full. Remove a saved circuit first.');
  return [coordinate, ...saved];
}

export function loadBaseline(store: Pick<Storage, 'getItem'>, value: string): Snapshot | undefined {
  try {
    const coordinate = parseCoordinate(value).canonical;
    const raw = store.getItem(BASELINE_PREFIX + coordinate);
    if (!raw || raw.length > 180000) return undefined;
    const baseline = parseSnapshot(JSON.parse(raw));
    return baseline.coordinate === coordinate ? baseline : undefined;
  } catch { return undefined; }
}

export function shelfCoordinates(store: StorageReader, saved: string[]): string[] {
  const result = new Set(saved);
  try {
    for (let i = 0; i < store.length && result.size < MAX_SAVED; i++) {
      const key = store.key(i);
      if (!key?.startsWith(BASELINE_PREFIX)) continue;
      const coordinate = key.slice(BASELINE_PREFIX.length);
      if (loadBaseline(store, coordinate)?.coordinate === coordinate) result.add(coordinate);
    }
  } catch { /* bookmarks remain available */ }
  return [...result];
}

export function inspectionLink(origin: string, path: string, coordinate: string): string {
  const url = new URL(path, origin);
  if (url.origin !== new URL(origin).origin) throw new Error('Invalid application origin.');
  url.search = ''; url.hash = '';
  url.searchParams.set('inspect', parseCoordinate(coordinate).canonical);
  return url.toString();
}
