import {writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {inspectAtBlock,listSitePaths,verifySiteFile} from '../src/lib/xlayer.ts';
import {readSharedIndex} from '../src/lib/shared-index.ts';
import {cleanMetadata,matchingMetadata,readMetadata,type SiteMetadata} from '../src/lib/site-metadata.ts';
import shared from '../src/lib/shared-index-data.ts';
import metadata from '../src/lib/site-metadata-data.ts';
import {catalog} from '../src/lib/catalog.ts';
const file=fileURLToPath(new URL('../src/lib/site-metadata-data.ts',import.meta.url));
const parser=fileURLToPath(new URL('./extract-metadata.py',import.meta.url));
async function main(){
  execFileSync('python3',['--version'],{stdio:'ignore',timeout:5000});
  const index=readSharedIndex(shared), prior=readMetadata(metadata);
  const sites=index.rows.filter(r=>r.status==='site'&&!catalog.some(c=>c.coordinate===`1.2.${r.processor}.tape`));
  const records=new Map(prior.filter(m=>sites.some(r=>matchingMetadata(r,[m]))).map(m=>[m.processor,m]));
  let checked=0, named=0, unavailable=0;
  if(!sites.length)throw Error('No shared non-curated website candidates. Run index:directory first.');
  const save=async()=>{const rows=readMetadata([...records.values()].sort((a,b)=>a.processor-b.processor));await writeFile(file+'.tmp','// Generated from hash-matched registered HTML; website-supplied metadata, not identity proof.\nexport default '+JSON.stringify(rows,null,2)+';\n');await rename(file+'.tmp',file);};
  for(const row of sites){
    if(records.has(row.processor))continue;
    const coordinate=`1.2.${row.processor}.tape`;
    try{
      const r=await inspectAtBlock(coordinate,row.block,row.blockHash as `0x${string}`);
      if(!('coordinate' in r)||!r.opened||!r.bytecodeSize||r.container.toLowerCase()!==row.container?.toLowerCase())throw Error('Snapshot binding differs');
      const paths=await listSitePaths(r);
      const htmlPaths=paths.filter(p=>/\.html?$/i.test(p));
      const path=htmlPaths.find(p=>p==='index.html')??htmlPaths.find(p=>p==='index.htm')??htmlPaths.find(p=>!p.includes('/'))??htmlPaths[0];
      if(!path)throw Error('No HTML in observed paths');
      const checkedFile=await verifySiteFile(r,path);
      const html=checkedFile.preview?.html;
      if(!checkedFile.matches||html===undefined)throw Error('No bounded hash-matched UTF-8 HTML');
      const parsed=JSON.parse(execFileSync('python3',[parser],{input:html,encoding:'utf8',timeout:5000,maxBuffer:16384}));
      if(typeof parsed.title!=='string'||typeof parsed.description!=='string')throw Error('Invalid parser output');
      const record:SiteMetadata={processor:row.processor,container:r.container,block:r.blockNumber,blockHash:r.blockHash,path,sha256:checkedFile.actualHash,title:cleanMetadata(parsed.title,60),description:cleanMetadata(parsed.description,150)};
      readMetadata([record]);records.set(row.processor,record);await save();checked++;if(record.title)named++;
      console.log(`${coordinate}: ${JSON.stringify(record.title||'(no title supplied)')}`);
    }catch(e){unavailable++;console.log(`${coordinate}: unavailable (${(e instanceof Error?e.message:String(e)).split('\n')[0].slice(0,160)})`);}
  }
  await save();console.log(JSON.stringify({candidates:sites.length,newlyChecked:checked,newTitles:named,unavailable,totalChecked:records.size,totalTitles:[...records.values()].filter(m=>m.title).length},null,2));console.log('Metadata saved. Run npm run build. Website titles and descriptions are not creator identity or safety proof.');
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
