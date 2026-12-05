import {readSharedIndex,sharedEntries,type SharedIndex} from './shared-index.ts';
import {readMetadata,enrichShared,type SiteMetadata} from './site-metadata.ts';
import {readDiscovery,discoveredEntries,type Discovery} from './discovery.ts';
export const MAX_INDEX_BYTES=4*1024*1024;
export type PublicIndex={version:1;chainId:196;publishedAt:string; snapshot:SharedIndex;metadata:SiteMetadata[];recent:Discovery|null;recentIssue:string;target:string|null};
export function readPublicIndex(value:unknown):PublicIndex{
 const v=value as PublicIndex;
 if(!v||v.version!==1||v.chainId!==196||typeof v.publishedAt!=='string'||!Number.isFinite(Date.parse(v.publishedAt))||typeof v.recentIssue!=='string'||v.recentIssue.length>220||!(v.target===null||typeof v.target==='string'&&/^(0|[1-9]\d{0,19})$/.test(v.target)))throw Error('Invalid public directory.');
 const snapshot=readSharedIndex(v.snapshot),metadata=readMetadata(v.metadata);
 const recent=v.recent===null?null:readDiscovery(JSON.stringify(v.recent));
 if(v.recent!==null&&!recent)throw Error('Invalid recent index.');
 return {...v,snapshot,metadata,recent:recent??null};
}
export function publicIndexUrl(repository:unknown):string|undefined{
 if(typeof repository!=='string'||! /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}$/.test(repository)||repository.split('/')[1]==='.'||repository.split('/')[1]==='..')return;
 return `https://raw.githubusercontent.com/${repository}/main/directory/index.json`;
}
export function selectPublicIndex(current:PublicIndex, incoming:PublicIndex):PublicIndex{
 if(Date.parse(incoming.publishedAt)<Date.parse(current.publishedAt))return current;
 const byProcessor=new Map(incoming.snapshot.rows.map(r=>[r.processor,r]));
 // Never replace a more complete/newer baseline with a stale or truncated publication.
 if(current.snapshot.rows.some(r=>{const n=byProcessor.get(r.processor);return !n||BigInt(n.block)<BigInt(r.block)||(r.status==='site'&&n.status==='unavailable');}))return current;
 if(current.recent&&(!incoming.recent||BigInt(incoming.recent.next)<BigInt(current.recent.next)||incoming.recent.start!==current.recent.start))return current;
 return incoming;
}
export function publicEntries(index:PublicIndex){
 const shared=enrichShared(sharedEntries(index.snapshot),index.snapshot.rows,index.metadata);
 const seen=new Set(shared.map(e=>e.coordinate));
 return [...shared,...discoveredEntries(index.recent??undefined).filter(e=>!seen.has(e.coordinate))];
}
export function planProbes(index:SharedIndex,count:number,limit=12,offset=0):number[]{
 if(!Number.isSafeInteger(count)||count<0||count>10000||!Number.isSafeInteger(limit)||limit<1||limit>40)throw Error('Unsupported processor probe range.');
 const rows=new Map(index.rows.map(r=>[r.processor,r]));
 const missing=Array.from({length:count},(_,i)=>i).filter(i=>!rows.has(i));
 const available=index.rows.filter(r=>r.processor<count).map(r=>r.processor).sort((a,b)=>a-b);
 const start=available.length?Math.abs(Math.trunc(offset))%available.length:0;
 // Rotate existing observations even if some old reads repeatedly fail.
 return [...missing.slice(0,limit),...available.slice(start),...available.slice(0,start)].slice(0,limit);
}
export async function fetchPublicIndex(url:string,signal:AbortSignal):Promise<PublicIndex>{
 const response=await fetch(url,{signal,cache:'no-cache',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 if(!response.ok||!response.body)throw Error(`Shared directory unavailable (${response.status}).`);
 const reader=response.body.getReader();let bytes=0;const decoder=new TextDecoder('utf-8',{fatal:true});let text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_INDEX_BYTES)throw Error('Shared directory exceeds size limit.');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return readPublicIndex(JSON.parse(text));
}
