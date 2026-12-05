import {useEffect,useRef,useState} from 'react';
import {ShieldCheck} from 'lucide-react';
import {readSiteReadiness,type ResolvedCircuit} from './lib/xlayer';
import {ACCEPTED_IMPLEMENTATIONS} from './lib/readiness';

type Result=Awaited<ReturnType<typeof readSiteReadiness>>;
const titles:Record<Result['status'],string>={
  'checks-match':'Readiness checks match', 'implementation-changed':'Implementation differs from published list',
  'binding-mismatch':'Container token binding differs', 'not-opened':'Container not opened',
  'not-activated':'Name not activated at this block', 'unavailable':'Readiness not established',
};
const pretty=(e:unknown)=>(e instanceof Error?e.message.split('\n')[0]:String(e)).slice(0,220);
export default function ReadinessPanel({circuit}:{circuit:ResolvedCircuit}){
  const [result,setResult]=useState<Result>();const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const request=useRef(0);
  useEffect(()=>()=>{request.current++;},[]);
  async function check(){const id=++request.current;setBusy(true);setError('');setResult(undefined);try{const r=await readSiteReadiness(circuit);if(id===request.current)setResult(r);}catch(e){if(id===request.current)setError(pretty(e));}finally{if(id===request.current)setBusy(false);}}
  const label=(value:Result['token'])=>value==='matches'?'Matches':value==='differs'?'Differs':'Unavailable';
  return <section className="panel readiness-panel"><div className="evidence-heading"><div><h3><ShieldCheck size={18}/> DeWEB readiness</h3><p className="muted small">Check activation and protocol identity at the observed block.</p></div><button className="secondary small-button" disabled={busy} onClick={()=>void check()}>{busy?'Checking…':'Check readiness'}</button></div>
    {result&&<div className="readiness-results" aria-live="polite"><div className="evidence-summary"><span className={`chip ${result.status==='checks-match'?'good':'warn'}`}>{titles[result.status]}</span><code className="tiny">#{result.blockNumber}</code></div>
      {([{title:'Reciprocal NFT binding',state:result.token},{title:'SiteRegistry implementation',state:result.siteRegistry},{title:'DomainBinding implementation',state:result.domainBinding}] as const).map(row=><div className="readiness-row" key={row.title}><span>{row.title}</span><span className={`chip ${row.state==='matches'?'good':'warn'}`}>{label(row.state)}</span></div>)}
      <div className="readiness-row"><span>DeWEB name activation</span><span className={`chip ${result.activation==='active'?'good':'warn'}`}>{result.activation==='active'?'Active':result.activation==='inactive'?'Inactive':'Unavailable'}</span></div>
      <details><summary>Readout details</summary><p className="tiny muted">SiteRegistry observed</p><code>{result.siteImplementation||'Unavailable'}</code><p className="tiny muted">Published implementation</p><code>{ACCEPTED_IMPLEMENTATIONS.siteRegistry}</code><p className="tiny muted">DomainBinding observed</p><code>{result.paymentImplementation||'Unavailable'}</code><p className="tiny muted">Published implementation</p><code>{ACCEPTED_IMPLEMENTATIONS.domainBinding}</code><p className="tiny muted">Name-level activation: {String(result.nameLive??'unavailable')} · Container-level activation: {String(result.containerLive??'unavailable')}</p></details>
    </div>}
    {error&&<p className="error-text" role="alert">{error}</p>}
    <p className="tiny muted">Read-only observation; not a guarantee of gateway availability, safety or full TAP-10 compliance. This additional panel is separate from the existing observation receipt. <a className="text-link" href="https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md" target="_blank" rel="noopener noreferrer">Protocol reference</a></p></section>;
}
