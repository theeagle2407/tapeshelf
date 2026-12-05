export type EndpointResult = { endpoint: string; status: 'match' | 'different' | 'unavailable'; detail: string; durationMs: number };

/** Compare only pinned, deterministic fields; exclude wall-clock time and UI metadata. */
export function observationFingerprint(value: object): string {
  const record = value as Record<string, unknown>;
  const keys = ['chainId','blockNumber','blockHash','address','bytecodeSize','bytecodeKeccak256','balanceWei','transactionCount','isProcessor','areaCode','coordinate','circuitId','processorNumber','processor','holder','container','opened','fileCount'];
  return JSON.stringify(keys.map(key => {
    const v = record[key];
    return [key, typeof v === 'string' && /^0x[0-9a-f]+$/i.test(v) ? v.toLowerCase() : v ?? null];
  }));
}
export function summarizeAgreement(results: EndpointResult[]) {
  const unique = new Map(results.map(r => [r.endpoint, r]));
  const rows = [...unique.values()];
  const matches = rows.filter(r => r.status === 'match').length;
  const differences = rows.filter(r => r.status === 'different').length;
  return { matches, differences, status: differences ? 'disagreement' as const : matches >= 2 ? 'corroborated' as const : 'insufficient' as const };
}
/** Untrusted bytes are displayed only as React-escaped text. No markup, script or network execution. */
export function safeTextPreview(bytes: Uint8Array, contentType: string): { text: string; truncated: boolean } | null {
  const type = contentType.split(';')[0].trim().toLowerCase();
  if (!type.startsWith('text/') && !['application/json','application/javascript','application/xml','application/xhtml+xml','image/svg+xml'].includes(type)) return null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (text.includes('\u0000')) return null;
    return { text: text.slice(0,12000), truncated: text.length > 12000 };
  } catch { return null; }
}
type Snapshot = { blockNumber: string; blockHash: string };
export function receiptPayload<O extends Snapshot, F extends Snapshot & {path: string; preview?: unknown}, A extends Snapshot>(observation: O, files: F[], agreement?: A) {
  const same = (v: Snapshot) => v.blockNumber === observation.blockNumber && v.blockHash.toLowerCase() === observation.blockHash.toLowerCase();
  return { schema: 'tapeshelf.observation.v2', observation, files: files.filter(same).map(({preview: _preview, ...f}) => f).sort((a,b)=>a.path.localeCompare(b.path)), agreement: agreement && same(agreement) ? agreement : null };
}
export async function sha256Json(payload: unknown): Promise<string> {
  const data = new TextEncoder().encode(JSON.stringify(payload));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',data));
  return '0x'+Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
}
