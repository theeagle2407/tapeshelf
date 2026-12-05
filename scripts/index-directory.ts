import {writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {directoryProbeHead,probeFirstCircuit,checkDirectoryProbeHead} from '../src/lib/xlayer.ts';
import {readSharedIndex,nextProcessor,mergeProbe,sharedEntries,type ProbeRow} from '../src/lib/shared-index.ts';
import data from '../src/lib/shared-index-data.ts';
import {catalog} from '../src/lib/catalog.ts';
function arg(name:string,fallback:number){const i=process.argv.indexOf(name);if(i<0)return fallback;const v=process.argv[i+1];if(!v||!/^(0|[1-9]\d*)$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('Invalid '+name);return Number(v);}
async function main(){
 const prior=readSharedIndex(data), start=arg('--from',nextProcessor(prior)), limit=arg('--limit',40);if(limit<1||limit>500)throw Error('Choose a limit between 1 and 500.');
 const head=await directoryProbeHead();const end=Math.min(start+limit,head.count);if(start>=end)throw Error('No processors in this range. Use --from to recheck earlier processors.');
 console.log(`X Layer ${head.blockNumber}: probing circuit #1 on processors ${start}–${end-1} (${head.count} processors observed).`);
 let state=prior;const path=fileURLToPath(new URL('../src/lib/shared-index-data.ts',import.meta.url));
 for(let i=start;i<end;i+=4){const rows:ProbeRow[]=await Promise.all(Array.from({length:Math.min(4,end-i)},(_,j)=>probeFirstCircuit(i+j,head)));await checkDirectoryProbeHead(head);state=mergeProbe(state,rows,head.count,new Date().toISOString());await writeFile(path+'.tmp','// Generated from X Layer RPC observations; not a complete index.\nexport default '+JSON.stringify(state,null,2)+';\n');await rename(path+'.tmp',path);for(const row of rows)console.log(`${row.processor}: ${row.status}${row.container?' '+row.container:''}`);}
 const sites=sharedEntries(state);console.log(JSON.stringify({processorCount:head.count,probed:state.rows.length,unavailable:state.rows.filter(r=>r.status==='unavailable').length,sites:sites.length,additional:sites.filter(s=>!catalog.some(c=>c.coordinate===s.coordinate)).length, nextUnprobed:nextProcessor(state)},null,2));console.log('Shared snapshot saved. Run npm run build to include it in deployment. Only token #1 and the first 25 file paths were probed; no full coverage claim.');
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
