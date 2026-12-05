import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {readPublicIndex,selectPublicIndex,MAX_INDEX_BYTES,type PublicIndex} from '../src/lib/public-index.ts';
import {readSharedIndex} from '../src/lib/shared-index.ts';
import {readMetadata} from '../src/lib/site-metadata.ts';
import shared from '../src/lib/shared-index-data.ts';
import metadata from '../src/lib/site-metadata-data.ts';
const path=fileURLToPath(new URL('../directory/index.json',import.meta.url));
async function main(){
 let previous:PublicIndex|undefined;
 try{previous=readPublicIndex(JSON.parse(await readFile(path,'utf8')));}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 let recent=previous?.recent??null, recentIssue=previous?.recentIssue??'', target=previous?.target??null;
 if(process.argv.includes('--sync')){
  const {syncDiscovery}=await import('../src/lib/live-discovery.ts');
  const result=await syncDiscovery(recent??undefined,s=>{recent=s;},64);recent=result.state;target=result.tip;recentIssue=result.issue;
  if(recentIssue)console.warn('Partial recent scan:',recentIssue);
 }
 const next=readPublicIndex({version:1,chainId:196,publishedAt:new Date().toISOString(),snapshot:readSharedIndex(shared),metadata:readMetadata(metadata),recent,recentIssue,target});
 if(previous&&selectPublicIndex(previous,next)!==next)throw Error('Publication would regress directory coverage.');
 const json=JSON.stringify(next,null,2)+'\n';if(Buffer.byteLength(json)>MAX_INDEX_BYTES)throw Error('Index too large.');
 await mkdir(dirname(path),{recursive:true});await writeFile(path+'.tmp',json);await rename(path+'.tmp',path);
 console.log(`Public directory written: ${next.snapshot.rows.length} processor observations; ${next.metadata.length} metadata records; ${next.recent?.candidates.filter(c=>c.state==='observed').length??0} recent observed candidates.`);
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
