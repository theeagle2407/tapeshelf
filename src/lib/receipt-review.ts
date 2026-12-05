import { parseCoordinate } from './coordinate.ts';
import { sha256Json } from './evidence.ts';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const hex=(v:unknown,n:number):v is string=>typeof v==='string'&&new RegExp(`^0x[0-9a-fA-F]{${n*2}}$`).test(v);
const uint=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9]\d{0,77})$/.test(v)&&BigInt(v)<2n**256n;
const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
export type ReceiptFile={path:string;size:number;contentType:string;expectedHash:string;actualHash:string;matches:boolean;blockNumber:string;blockHash:string};
export type ReceiptReview={target:string;blockNumber:string;blockHash:string;observation:Record<string,unknown>;files:ReceiptFile[];sha256:string};
export async function readObservationReceipt(text:string):Promise<ReceiptReview>{
  if(text.length>256000)throw new Error('Receipt exceeds the 256 KB limit.');
  const v:unknown=JSON.parse(text);
  if(!object(v)||v.schema!=='tapeshelf.observation.v2'||!hex(v.sha256,32)||!object(v.observation)||!Array.isArray(v.files)||v.files.length>25||!Object.hasOwn(v,'agreement')||Object.keys(v).some(k=>!['schema','observation','files','agreement','sha256'].includes(k)))throw new Error('Unsupported observation receipt.');
  const {sha256,...payload}=v;
  if((await sha256Json(payload)).toLowerCase()!==sha256.toLowerCase())throw new Error('Receipt checksum does not match.');
  const o=v.observation;
  if(o.chainId!==196||!uint(o.blockNumber)||!hex(o.blockHash,32)||!hex(o.address,20)||!hex(o.bytecodeKeccak256,32)||!uint(o.balanceWei)||!integer(o.bytecodeSize)||!integer(o.transactionCount))throw new Error('Invalid X Layer observation.');
  let target=o.address;
  if(Object.hasOwn(o,'coordinate')){
    if(typeof o.coordinate!=='string'||parseCoordinate(o.coordinate).canonical!==o.coordinate||!hex(o.container,20)||!hex(o.holder,20)||!hex(o.processor,20)||o.container.toLowerCase()!==o.address.toLowerCase()||o.areaCode!==2||!uint(o.fileCount)||typeof o.opened!=='boolean')throw new Error('Invalid circuit observation.');
    target=o.coordinate;
  }else if(v.files.length)throw new Error('An address-only receipt cannot contain site files.');
  const files:ReceiptFile[]=[];const paths=new Set<string>();
  for(const f of v.files){
    if(!object(f)||typeof f.path!=='string'||!f.path||f.path.startsWith('/')||f.path.length>1024||paths.has(f.path)||!integer(f.size)||f.size>262144||typeof f.contentType!=='string'||f.contentType.length>1024||!hex(f.expectedHash,32)||!hex(f.actualHash,32)||typeof f.matches!=='boolean'||f.matches!==(f.expectedHash.toLowerCase()===f.actualHash.toLowerCase())||f.blockNumber!==o.blockNumber||!hex(f.blockHash,32)||f.blockHash.toLowerCase()!==o.blockHash.toLowerCase())throw new Error('Invalid or mixed-block file evidence.');
    paths.add(f.path);files.push({path:f.path,size:f.size,contentType:f.contentType,expectedHash:f.expectedHash,actualHash:f.actualHash,matches:f.matches,blockNumber:o.blockNumber,blockHash:o.blockHash});
  }
  return {target,blockNumber:o.blockNumber,blockHash:o.blockHash,observation:o,files,sha256};
}
export function fileEvidenceMatches(a:ReceiptFile,b:ReceiptFile){return a.path===b.path&&a.size===b.size&&a.contentType===b.contentType&&a.expectedHash.toLowerCase()===b.expectedHash.toLowerCase()&&a.actualHash.toLowerCase()===b.actualHash.toLowerCase()&&a.matches===b.matches&&a.blockNumber===b.blockNumber&&a.blockHash.toLowerCase()===b.blockHash.toLowerCase();}
