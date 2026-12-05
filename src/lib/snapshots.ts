import { parseCoordinate } from './coordinate.ts';

export const MANIFEST_LIMIT = 25;
export type ManifestFile = { path: string; sha256: string; size: number; contentType: string };
export type Snapshot = {
  schema: 'tapeshelf.snapshot.v1'; chainId: 196; coordinate: string;
  blockNumber: string; blockHash: string; observedAt: string;
  processor: string; holder: string; container: string; opened: boolean;
  bytecodeKeccak256: string; balanceWei: string; fileCount: string;
  complete: boolean; files: ManifestFile[];
};
const uint = (v: unknown): v is string => typeof v === 'string' && /^(0|[1-9]\d{0,77})$/.test(v) && BigInt(v) < 2n ** 256n;
const hex = (v: unknown, bytes: number): v is string => typeof v === 'string' && new RegExp(`^0x[0-9a-fA-F]{${bytes*2}}$`).test(v);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function parseSnapshot(value: unknown): Snapshot {
  if (!object(value)) throw new Error('Invalid snapshot.');
  const v = value;
  if(v.schema!=='tapeshelf.snapshot.v1'||v.chainId!==196||typeof v.coordinate!=='string'||parseCoordinate(v.coordinate).canonical!==v.coordinate||!uint(v.blockNumber)||!hex(v.blockHash,32)||typeof v.observedAt!=='string'||!Number.isFinite(Date.parse(v.observedAt))||!hex(v.processor,20)||!hex(v.holder,20)||!hex(v.container,20)||typeof v.opened!=='boolean'||!hex(v.bytecodeKeccak256,32)||!uint(v.balanceWei)||!uint(v.fileCount)||typeof v.complete!=='boolean'||!Array.isArray(v.files)||v.files.length>MANIFEST_LIMIT) throw new Error('Invalid snapshot fields.');
  const files: ManifestFile[] = [];
  const seen = new Set<string>();
  for(const f of v.files){
    if(!object(f)||typeof f.path!=='string'||!f.path||f.path.length>1024||f.path.startsWith('/')||seen.has(f.path)||!hex(f.sha256,32)||typeof f.size!=='number'||!Number.isInteger(f.size)||f.size<0||f.size>4294967295||typeof f.contentType!=='string'||f.contentType.length>1024)throw new Error('Invalid manifest entry.');
    seen.add(f.path);files.push({path:f.path,sha256:f.sha256.toLowerCase(),size:f.size,contentType:f.contentType});
  }
  if(BigInt(files.length)>BigInt(v.fileCount)||v.complete!==(BigInt(files.length)===BigInt(v.fileCount))||(!v.opened&&(v.fileCount!=='0'||files.length!==0)))throw new Error('Invalid manifest coverage.');
  return {schema:'tapeshelf.snapshot.v1',chainId:196,coordinate:v.coordinate,blockNumber:v.blockNumber,blockHash:v.blockHash.toLowerCase(),observedAt:v.observedAt,processor:v.processor.toLowerCase(),holder:v.holder.toLowerCase(),container:v.container.toLowerCase(),opened:v.opened,bytecodeKeccak256:v.bytecodeKeccak256.toLowerCase(),balanceWei:v.balanceWei,fileCount:v.fileCount,complete:v.complete,files:files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)};
}
export type Change = {label:string; before:string; after:string};
export function compareSnapshots(beforeValue: Snapshot, afterValue: Snapshot) {
  const before=parseSnapshot(beforeValue),after=parseSnapshot(afterValue);
  if(before.coordinate!==after.coordinate)throw new Error('Snapshots must refer to the same circuit.');
  if(BigInt(after.blockNumber)<BigInt(before.blockNumber))throw new Error('Latest RPC block is older than the saved baseline.');
  if(before.blockNumber===after.blockNumber&&before.blockHash!==after.blockHash)throw new Error('Block hash differs at the same height. Recheck the baseline.');
  const state:Change[]=[];
  const fields = [['holder','Circuit holder'],['processor','Processor address'],['container','Container address'],['opened','Opened status'],['bytecodeKeccak256','Runtime bytecode hash'],['balanceWei','Balance (wei)'],['fileCount','Registered file count']] as const;
  for(const [key,label] of fields){if(before[key]!==after[key])state.push({label,before:String(before[key]),after:String(after[key])});}
  const old = new Map(before.files.map(f=>[f.path,f])), next = new Map(after.files.map(f=>[f.path,f]));
  const changed:Change[]=[]; const added:string[]=[]; const removed:string[]=[]; const unclassified:string[]=[];
  for(const [path,f] of next){const prev=old.get(path);if(!prev){(before.complete?added:unclassified).push(path);continue;}if(prev.sha256!==f.sha256||prev.size!==f.size||prev.contentType!==f.contentType)changed.push({label:path,before:`${prev.sha256} · ${prev.size} B · ${prev.contentType}`,after:`${f.sha256} · ${f.size} B · ${f.contentType}`});}
  for(const path of old.keys()){if(!next.has(path))(after.complete?removed:unclassified).push(path);}
  return {state,changed,added,removed,unclassified,complete:before.complete&&after.complete,hasChanges:state.length+changed.length+added.length+removed.length>0};
}
