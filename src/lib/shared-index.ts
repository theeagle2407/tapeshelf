import { canonicalName } from './discovery.ts';
import type { Entry } from './catalog.ts';
export type ProbeRow = {processor:number; block:string; blockHash:string; status:'site'|'not-opened'|'no-html-observed'|'unavailable'; container?:string};
export type SharedIndex = {version:1;chainId:196; updatedAt:string|null; processorCount:number|null; rows:ProbeRow[]};
export const emptyIndex=():SharedIndex=>({version:1,chainId:196,updatedAt:null,processorCount:null,rows:[]});
const addr=/^0x[0-9a-f]{40}$/i, hash=/^0x[0-9a-f]{64}$/i;
export function readSharedIndex(value:unknown):SharedIndex {
  const s=value as SharedIndex;
  if(!s||s.version!==1||s.chainId!==196||!Array.isArray(s.rows)||s.rows.length>10000||(s.updatedAt!==null&&(typeof s.updatedAt!=='string'||!Number.isFinite(Date.parse(s.updatedAt))))||(s.processorCount!==null&&(!Number.isSafeInteger(s.processorCount)||s.processorCount<0)))throw Error('Invalid shared index.');
  const seen=new Set<number>();
  for(const r of s.rows){if(!r||!Number.isSafeInteger(r.processor)||r.processor<0||seen.has(r.processor)||typeof r.block!=='string'||!/^(0|[1-9]\d{0,19})$/.test(r.block)||typeof r.blockHash!=='string'||!hash.test(r.blockHash)||!['site','not-opened','no-html-observed','unavailable'].includes(r.status)||(r.status==='site'&&(typeof r.container!=='string'||!addr.test(r.container))))throw Error('Invalid shared probe row.');seen.add(r.processor);}
  return s;
}
export function nextProcessor(s:SharedIndex):number {const done=new Set(s.rows.map(r=>r.processor));let n=0;while(done.has(n))n++;return n;}
export function mergeProbe(s:SharedIndex,rows:ProbeRow[],count:number,at:string):SharedIndex {const map=new Map(s.rows.map(r=>[r.processor,r]));for(const r of rows){const old=map.get(r.processor);if(old&&BigInt(old.block)>BigInt(r.block))continue;if(old?.status==='site'&&r.status==='unavailable')continue;map.set(r.processor,r);}return readSharedIndex({version:1,chainId:196,updatedAt:at,processorCount:count,rows:[...map.values()].sort((a,b)=>a.processor-b.processor)});}
export function sharedEntries(s:SharedIndex):Entry[]{return s.rows.filter(r=>r.status==='site').map(r=>({name:`1.2.${r.processor}.tape`,coordinate:canonicalName(`1.2.${r.processor}.tape`)!,category:'Other',pitch:'Website candidate found by inspecting circuit #1. Recheck its current state before opening.',address:r.container,sharedObservedBlock:r.block}));}
