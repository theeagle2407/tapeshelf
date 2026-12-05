import { parseCoordinate } from './coordinate.ts';
import type { Entry } from './catalog.ts';
export const DISCOVERY_KEY = 'tapeshelf.discovery.v1';
export const MAX_CANDIDATES = 500;
export const RANGE = 80n;
export const LOOKBACK = 640n;
export type Candidate = {coordinate:string; container:string; eventBlock:string; checkedBlock?:string; lastAttempt?:number; state:'pending'|'observed'};
export type Discovery = {version:1; chainId:196; start:string; next:string; anchor?:string; candidates:Candidate[]};
const address = /^0x[0-9a-fA-F]{40}$/;
const hash = /^0x[0-9a-fA-F]{64}$/;
const height = (v:unknown): v is string => typeof v==='string' && /^(0|[1-9]\d{0,19})$/.test(v);
export function canonicalName(value:string):string|undefined {
  try { const v=parseCoordinate(value); return v.canonical===value ? v.canonical : undefined; } catch {return undefined;}
}
export function startDiscovery(tip:bigint):Discovery {
  const start=tip>=LOOKBACK-1n?tip-LOOKBACK+1n:0n;
  return {version:1,chainId:196,start:String(start),next:String(start),candidates:[]};
}
export function readDiscovery(raw:string|null):Discovery|undefined {
  try {
    if(!raw||raw.length>300000)return;
    const s=JSON.parse(raw) as Discovery;
    if(!s||s.version!==1||s.chainId!==196||!height(s.start)||!height(s.next)||BigInt(s.start)>BigInt(s.next)||!Array.isArray(s.candidates)||s.candidates.length>MAX_CANDIDATES)return;
    if(BigInt(s.next)>BigInt(s.start) && (typeof s.anchor!=='string'||!hash.test(s.anchor)))return;
    const seen=new Set<string>();
    for(const c of s.candidates){
      if(!c||typeof c.coordinate!=='string'||!canonicalName(c.coordinate)||typeof c.container!=='string'||!address.test(c.container)||seen.has(`${c.coordinate}:${c.container.toLowerCase()}`)||!height(c.eventBlock)||BigInt(c.eventBlock)<BigInt(s.start)||BigInt(c.eventBlock)>=BigInt(s.next)||!['pending','observed'].includes(c.state))return;
      if(c.checkedBlock!==undefined&&(!height(c.checkedBlock)||BigInt(c.checkedBlock)<BigInt(c.eventBlock)))return;
      if(c.state==='observed'&&!c.checkedBlock)return;
      if(c.lastAttempt!==undefined&&(!Number.isSafeInteger(c.lastAttempt)||c.lastAttempt<0))return;
      seen.add(`${c.coordinate}:${c.container.toLowerCase()}`);
    }
    return s;
  }catch{return undefined;}
}
export type BindingLog={domain?:string;container?:string;blockNumber:bigint|null};
export function addRange(s:Discovery, end:bigint, anchor:string, logs:BindingLog[]):Discovery {
  const from=BigInt(s.next);
  if(end<from||end-from>=RANGE||!hash.test(anchor))throw Error('Invalid discovery range.');
  const next=new Map(s.candidates.map(c=>[`${c.coordinate}:${c.container.toLowerCase()}`,c]));
  for(const log of logs){
    if(typeof log.domain!=='string'||!canonicalName(log.domain)||typeof log.container!=='string'||!address.test(log.container)||log.blockNumber===null||log.blockNumber<from||log.blockNumber>end)continue;
    const key=`${log.domain}:${log.container.toLowerCase()}`;
    const previous=next.get(key);
    if(previous&&previous.container.toLowerCase()===log.container.toLowerCase())continue;
    next.set(key,{coordinate:log.domain,container:log.container,eventBlock:String(log.blockNumber),state:'pending'});
  }
  if(next.size>MAX_CANDIDATES)throw Error('Discovery cache is full. Coverage has not advanced.');
  return {...s,next:String(end+1n),anchor,candidates:[...next.values()]};
}
export function dueCandidates(s:Discovery, now:number, limit=2):Candidate[]{
  return s.candidates.filter(c=>c.state==='pending'&&(c.lastAttempt===undefined||now-c.lastAttempt>=120000)).sort((a,b)=>(a.lastAttempt??-1)-(b.lastAttempt??-1)).slice(0,limit);
}
export function recordCandidate(s:Discovery,c:Candidate, result:{coordinate:string;container:string;opened:boolean;bytecodeSize:number;blockNumber:string;paths:readonly string[]}|undefined, now:number):Discovery {
  const observed=!!result&&result.coordinate===c.coordinate&&result.container.toLowerCase()===c.container.toLowerCase()&&result.opened&&result.bytecodeSize>0&&height(result.blockNumber)&&BigInt(result.blockNumber)>=BigInt(c.eventBlock)&&result.paths.some(p=>/\.html?$/i.test(p));
  return {...s,candidates:s.candidates.map(r=>r.coordinate===c.coordinate&&r.container===c.container?{...r,state:observed?'observed':'pending',checkedBlock:observed?result!.blockNumber:undefined,lastAttempt:now}:r)};
}
export function discoveredEntries(s:Discovery|undefined):Entry[]{
  return (s?.candidates??[]).filter(c=>c.state==='observed').map(c=>({name:c.coordinate,coordinate:c.coordinate,category:'Other',pitch:'On-chain site discovered through a name binding and an observed HTML file. Project identity is not established.',discoveredBlock:c.eventBlock,address:c.container}));
}
export function mergeDirectory(curated:Entry[], discovered:Entry[], local:Entry[]):Entry[]{
  // A locally supplied name must never overwrite the curated or observed identity.
  const rows=new Map<string,Entry>();for(const e of [...curated,...discovered])if(!rows.has(e.coordinate))rows.set(e.coordinate,e);
  return [...rows.values(),...local];
}
export function sortDirectory(entries:Entry[], mode:string, observed:Record<string,{bytecodeSize:number}>):Entry[]{
  return [...entries].sort((a,b)=>{
    if(mode==='recent'){const x=BigInt(a.discoveredBlock??'0'),y=BigInt(b.discoveredBlock??'0');if(x!==y)return x>y?-1:1;}
    if(mode==='observed'){const delta=Number(!!observed[b.coordinate]?.bytecodeSize)-Number(!!observed[a.coordinate]?.bytecodeSize);if(delta)return delta;}
    return mode==='name'?a.name.localeCompare(b.name):0;
  });
}
