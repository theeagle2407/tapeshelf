/** Coverage is a statement about a single observed block, never about app safety. */
export type CheckedFile = {path:string;blockNumber:string;blockHash:string;matches:boolean};
export type CoverageObservation = {blockNumber:string;blockHash:string;fileCount:string};
export const FILE_LIMIT = 25;
export function validatePaths(paths:readonly string[],total:string) {
  if(!/^(0|[1-9]\d*)$/.test(total)) throw new Error('Invalid registered file count.');
  const count=BigInt(total);
  const expected=Number(count>BigInt(FILE_LIMIT)?BigInt(FILE_LIMIT):count);
  if(paths.length!==expected||new Set(paths).size!==paths.length||paths.some(p=>typeof p!=='string'||!p||p.startsWith('/')||p.length>1024)) throw new Error('Registry path coverage is inconsistent. Reinspect the container.');
  return paths;
}
export function coverage(observation:CoverageObservation,paths:readonly string[],checks:readonly CheckedFile[],failed:readonly string[]=[]){
  validatePaths(paths,observation.fileCount);
  const matching=new Map(checks.filter(f=>f.blockNumber===observation.blockNumber&&f.blockHash.toLowerCase()===observation.blockHash.toLowerCase()&&paths.includes(f.path)).map(f=>[f.path,f.matches]));
  const matched=[...matching.values()].filter(Boolean).length;
  const mismatched=matching.size-matched;
  const unavailable=new Set(failed.filter(p=>paths.includes(p)&&!matching.has(p))).size;
  const pending=paths.length-matching.size-unavailable;
  const complete=BigInt(paths.length)===BigInt(observation.fileCount);
  const status=mismatched?'mismatch':!paths.length?'empty':pending?'pending':unavailable||!complete?'partial':'all-match';
  return {total:observation.fileCount,listed:paths.length,matched,mismatched,unavailable,pending,complete,status};
}
