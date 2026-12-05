import {writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {directoryProbeHead,probeFirstCircuit,checkDirectoryProbeHead} from '../src/lib/xlayer.ts';
import {readSharedIndex,mergeProbe} from '../src/lib/shared-index.ts';
import {planProbes} from '../src/lib/public-index.ts';
import data from '../src/lib/shared-index-data.ts';
async function main(){
 let state=readSharedIndex(data);const head=await directoryProbeHead();const plan=planProbes(state,head.count,12,Math.floor(Date.now()/1800000)*12);const path=fileURLToPath(new URL('../src/lib/shared-index-data.ts',import.meta.url));
 for(let i=0;i<plan.length;i+=4){const rows=await Promise.all(plan.slice(i,i+4).map(p=>probeFirstCircuit(p,head)));await checkDirectoryProbeHead(head);state=mergeProbe(state,rows,head.count,new Date().toISOString());await writeFile(path+'.tmp','// Generated from X Layer RPC observations; not a complete index.\nexport default '+JSON.stringify(state,null,2)+';\n');await rename(path+'.tmp',path);console.log(rows.map(r=>`${r.processor}: ${r.status}`).join('\n'));}
 console.log(`Refreshed ${plan.length} circuit #1 probes at block ${head.blockNumber}.`);
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
