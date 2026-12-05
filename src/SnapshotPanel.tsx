import { useEffect, useRef, useState } from 'react';
import { History, LoaderCircle, Download, Trash2 } from 'lucide-react';
import { captureSnapshot, resolveCoordinate, type ResolvedCircuit } from './lib/xlayer';
import { parseSnapshot, compareSnapshots, type Snapshot } from './lib/snapshots';
import { sha256Json } from './lib/evidence';
const keyFor=(coordinate:string)=>`tapeshelf.baseline.v1:${coordinate}`;
function load(coordinate:string): Snapshot|undefined {
  try { const raw=localStorage.getItem(keyFor(coordinate)); if(!raw||raw.length>180000)return; const result=parseSnapshot(JSON.parse(raw)); return result.coordinate===coordinate?result:undefined; } catch{return undefined;}
}
const fmt=(n:string)=>BigInt(n).toLocaleString('en-US');
export default function SnapshotPanel({circuit}:{circuit:ResolvedCircuit}) {
  const [baseline,setBaseline]=useState<Snapshot|undefined>(()=>load(circuit.coordinate));
  const [latest,setLatest]=useState<Snapshot>(); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  async function capture(replace:boolean){
    if(busy)return;setBusy(true);setError('');setLatest(undefined);
    try{
      const next=await captureSnapshot(await resolveCoordinate(circuit.coordinate));
      if(!active.current)return;
      if(replace){localStorage.setItem(keyFor(circuit.coordinate),JSON.stringify(next));setBaseline(next);}
      else if(baseline){compareSnapshots(baseline,next);setLatest(next);}
    }catch(e){if(active.current)setError(e instanceof Error?e.message.split('\n')[0]:String(e));}
    finally{if(active.current)setBusy(false);}
  }
  const diff=baseline&&latest?compareSnapshots(baseline,latest):undefined;
  async function download(){if(!baseline||!latest||!diff)return;try{const payload={schema:'tapeshelf.change-report.v1',baseline,latest,differences:diff};const receipt={...payload,sha256:await sha256Json(payload)};const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`tapeshelf-${circuit.coordinate}-changes.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError(e instanceof Error?e.message:String(e));}}
  return <section className="panel snapshot-panel"><div className="evidence-heading"><div><h3><History size={19}/> Container history</h3><p className="muted small">Save a baseline and check for changes in ownership, code, balance and registered file metadata.</p></div><button className="secondary small-button" disabled={busy} onClick={()=>void capture(!baseline)}>{busy?<><LoaderCircle className="spin" size={15}/> Reading…</>:baseline?'Check for changes':'Save baseline'}</button></div>
    {baseline?<><div className="snapshot-grid"><div className="snapshot-block"><span>Saved baseline</span><strong>#{fmt(baseline.blockNumber)}</strong><small>{baseline.files.length}/{baseline.fileCount} paths recorded</small></div><div className="snapshot-block"><span>Latest check</span><strong>{latest?`#${fmt(latest.blockNumber)}`:'Not checked'}</strong><small>{latest?`${latest.files.length}/${latest.fileCount} paths recorded`:'Run a fresh mainnet read'}</small></div></div>
    {diff&&<div className="snapshot-result" aria-live="polite"><div className="evidence-summary"><span className={`chip ${diff.hasChanges?'warn':'good'}`}>{diff.hasChanges?'Changes detected':diff.complete?'No differences observed':'No differences in compared data'}</span><code>{diff.state.length+diff.changed.length+diff.added.length+diff.removed.length} changes</code></div>{!diff.complete&&<p className="tiny muted">Partial file coverage. Unseen paths cannot be assumed unchanged or removed.</p>}{[...diff.state,...diff.changed].map((r,i)=><div className="snapshot-change" key={i}><strong>{r.label}</strong><code>Before: {r.before}</code><code>After: {r.after}</code></div>)}{(['added','removed','unclassified'] as const).map(kind=>diff[kind].length>0&&<div className="snapshot-change" key={kind}><strong>{kind==='added'?'Added registered paths':kind==='removed'?'Removed registered paths':'Outside comparable coverage'}</strong>{diff[kind].map(p=><code key={p}>{p}</code>)}</div>)}<button className="secondary small-button" onClick={()=>void download()}><Download size={15}/> Export comparison</button></div>}
    <div className="button-row snapshot-actions"><button className="text-button" disabled={busy} onClick={()=>{if(confirm('Replace the saved baseline with a fresh mainnet observation?'))void capture(true);}}>Replace baseline</button><button className="text-button" disabled={busy} onClick={()=>{try{localStorage.removeItem(keyFor(circuit.coordinate));setBaseline(undefined);setLatest(undefined);setError('');}catch{setError('Could not remove local baseline.');}}}><Trash2 size={14}/> Remove baseline</button></div></>:<p className="small muted">No baseline saved for this circuit.</p>}
    {error&&<p className="error-text" role="alert">{error}</p>}<p className="tiny muted">Snapshots are stored on this browser only. Checks run on demand, not in the background. Up to 25 registry paths per snapshot; recorded hashes are metadata, not verified file bytes. This compares RPC observations, not finality or an independent audit.</p></section>;
}
