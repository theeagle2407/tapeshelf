import type { Entry } from './catalog.ts';
import type { ProbeRow } from './shared-index.ts';
export type SiteMetadata = {processor:number; container:string; block:string; blockHash:string; path:string; sha256:string; title:string; description:string};
const address=/^0x[0-9a-f]{40}$/i, hash=/^0x[0-9a-f]{64}$/i;
export function cleanMetadata(value:string,limit:number):string {
  return Array.from(value.replace(/[\p{Cc}\p{Cf}]/gu,c=>/\s/u.test(c)?' ':'').replace(/\s+/gu,' ').trim()).slice(0,limit).join('').trim();
}
export function readMetadata(input:unknown):SiteMetadata[] {
  if(!Array.isArray(input)||input.length>10000)throw Error('Invalid site metadata index.');
  const seen=new Set<number>();
  for(const r of input){
    if(!r||!Number.isSafeInteger(r.processor)||r.processor<0||seen.has(r.processor)||typeof r.container!=='string'||!address.test(r.container)||typeof r.block!=='string'||! /^(0|[1-9]\d{0,19})$/.test(r.block)||typeof r.blockHash!=='string'||!hash.test(r.blockHash)||typeof r.sha256!=='string'||!hash.test(r.sha256)||/^0x0{64}$/i.test(r.sha256)||typeof r.path!=='string'||!r.path||r.path.length>1024||r.path.startsWith('/')||! /\.html?$/i.test(r.path)||typeof r.title!=='string'||typeof r.description!=='string'||r.title!==cleanMetadata(r.title,60)||r.description!==cleanMetadata(r.description,150))throw Error('Invalid site metadata record.');
    seen.add(r.processor);
  }
  return input as SiteMetadata[];
}
export function matchingMetadata(row:ProbeRow,records:readonly SiteMetadata[]):SiteMetadata|undefined {
  return row.status==='site'?records.find(m=>m.processor===row.processor&&m.container.toLowerCase()===row.container?.toLowerCase()&&m.block===row.block&&m.blockHash.toLowerCase()===row.blockHash.toLowerCase()):undefined;
}
export function enrichShared(entries:Entry[],rows:ProbeRow[],records:SiteMetadata[]):Entry[]{
  const byProcessor=new Map(rows.map(r=>[`1.2.${r.processor}.tape`,r]));
  return entries.map(e=>{const row=byProcessor.get(e.coordinate);const m=row&&matchingMetadata(row,records);if(!m||(!m.title&&!m.description))return e;return {...e,name:m.title||e.name,pitch:m.description||'Website discovered on X Layer. No description provided.',metadataSource:{path:m.path,sha256:m.sha256,block:m.block}};});
}
