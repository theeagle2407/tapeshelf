import { useEffect, useRef, useState } from 'react';
import { Bookmark, Fingerprint, RefreshCw, Trash2, Link2, LoaderCircle } from 'lucide-react';
import type { Entry } from './lib/catalog';
import { captureSnapshot, resolveCoordinate } from './lib/xlayer';
import { compareSnapshots, type Snapshot } from './lib/snapshots';
import { inspectionLink, loadBaseline, shelfCoordinates } from './lib/shelf';

type Result = { baseline: Snapshot; latest: Snapshot; diff: ReturnType<typeof compareSnapshots> };
const fmt = (n: string) => BigInt(n).toLocaleString('en-US');
const errorText = (e: unknown) => (e instanceof Error ? e.message.split('\n')[0] : String(e)).slice(0, 200);
export default function SavedShelf({ saved, entries, onToggle, onInspect, onNotice }: {
  saved: string[]; entries: Entry[]; onToggle: (coordinate: string) => void; onInspect: (coordinate: string) => void; onNotice: (message: string) => void;
}) {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState('');
  const [batch, setBatch] = useState(false);
  const active = useRef(true);
  const running = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  let coordinates = saved;
  try { coordinates = shelfCoordinates(localStorage, saved); } catch { /* storage unavailable */ }
  const rows = coordinates.map(coordinate => ({ coordinate, name: entries.find(a => a.coordinate === coordinate)?.name || coordinate, baseline: (() => { try { return loadBaseline(localStorage, coordinate); } catch { return undefined; } })() }));
  const checkable = rows.filter(row => row.baseline);
  async function check(targets: typeof rows) {
    if (running.current) return;
    running.current = true; setBatch(true);
    try {
      for (const row of targets) {
        if (!active.current || !row.baseline) continue;
        setPending(row.coordinate);
        setErrors(old => ({ ...old, [row.coordinate]: '' }));
        setResults(old => { const next = { ...old }; delete next[row.coordinate]; return next; });
        try {
          const latest = await captureSnapshot(await resolveCoordinate(row.coordinate));
          const diff = compareSnapshots(row.baseline, latest);
          if (active.current) setResults(old => ({ ...old, [row.coordinate]: { baseline: row.baseline!, latest, diff } }));
        } catch (e) { if (active.current) setErrors(old => ({ ...old, [row.coordinate]: errorText(e) })); }
      }
    } finally { running.current = false; if (active.current) { setPending(''); setBatch(false); } }
  }
  async function share(coordinate: string) {
    try { await navigator.clipboard.writeText(inspectionLink(location.origin, location.pathname, coordinate)); onNotice('Inspection link copied.'); }
    catch { onNotice('Could not copy the inspection link.'); }
  }
  return <section className="section shelf-section">
    <div className="section-head"><div><h2>Saved Shelf</h2><p>Return to applications and compare their latest container state with saved baselines.</p></div><button className="primary" disabled={batch || !checkable.length} onClick={() => void check(checkable)}>{batch ? <LoaderCircle className="spin" size={16}/> : <RefreshCw size={16}/>} {batch ? 'Checking…' : 'Check saved baselines'}</button></div>
    <div className="shelf-summary"><span><strong>{rows.length}</strong> circuits</span><span><strong>{checkable.length}</strong> saved baselines</span><span>Stored on this device</span></div>
    {!rows.length && <div className="empty bordered"><Bookmark size={34}/><h3>Your shelf is empty</h3><p>Save an app from Discover or save a baseline in Container X-Ray.</p></div>}
    <div className="shelf-list">{rows.map(row => {
      const result = results[row.coordinate];
      const current = result && row.baseline && result.baseline.blockHash === row.baseline.blockHash && JSON.stringify(result.baseline) === JSON.stringify(row.baseline) ? result : undefined;
      return <article className="panel shelf-row" key={row.coordinate}>
        <div className="shelf-title"><Bookmark size={20}/><div><h3>{row.name}</h3><code>{row.coordinate}</code></div></div>
        <div className="shelf-state"><span className="muted small">Saved baseline</span><strong className="mono">{row.baseline ? `#${fmt(row.baseline.blockNumber)}` : 'Not saved'}</strong>{row.baseline && <span className="tiny muted">{row.baseline.files.length}/{row.baseline.fileCount} paths recorded</span>}</div>
        <div className="shelf-state"><span className="muted small">Latest comparison</span>{pending === row.coordinate ? <span className="small">Reading X Layer…</span> : current ? <><span className={`chip ${current.diff.hasChanges ? 'warn' : 'good'}`}>{current.diff.hasChanges ? 'Changes detected' : current.diff.complete ? 'No differences observed' : 'No differences in compared data'}</span><code className="tiny">#{fmt(current.latest.blockNumber)}</code></> : <span className="small muted">Not checked this session</span>}</div>
        <div className="shelf-actions"><button className="primary small-button" onClick={() => onInspect(row.coordinate)}><Fingerprint size={15}/> Inspect</button><button className="secondary small-button" disabled={batch || !row.baseline} onClick={() => void check([row])}>Recheck</button><button className="icon-button" title="Copy inspection link" aria-label={`Copy inspection link for ${row.name}`} onClick={() => void share(row.coordinate)}><Link2 size={17}/></button>{saved.includes(row.coordinate) && <button className="icon-button" disabled={batch} title="Remove bookmark" aria-label={`Remove bookmark for ${row.name}`} onClick={() => onToggle(row.coordinate)}><Trash2 size={16}/></button>}</div>
        {errors[row.coordinate] && <p className="error-text shelf-details" role="alert">{errors[row.coordinate]}</p>}
        {current && <div className="shelf-details">{!current.diff.complete && <p className="tiny muted">Partial path coverage. Unseen paths cannot be assumed unchanged.</p>}{[...current.diff.state, ...current.diff.changed].map((change, i) => <div className="snapshot-change" key={i}><strong>{change.label}</strong><code>Before: {change.before}</code><code>After: {change.after}</code></div>)}{(['added','removed','unclassified'] as const).map(kind => current.diff[kind].length > 0 && <p key={kind} className="small">{kind === 'unclassified' ? 'Outside comparable coverage' : kind === 'added' ? 'Added' : 'Removed'}: {current.diff[kind].join(', ')}</p>)}</div>}
      </article>;
    })}</div><p className="tiny muted">Checks run only when requested. Baselines remain in Container history even after a bookmark is removed. Comparison results are session-local; file metadata comparison is not a file-byte verification or a security audit.</p>
  </section>;
}
