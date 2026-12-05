import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readObservationReceipt,fileEvidenceMatches} from '../src/lib/receipt-review.ts';
import {sha256Json} from '../src/lib/evidence.ts';
import {staticHtml,escapeMarkup} from '../src/lib/visual-preview.ts';
const h='0x'+'a'.repeat(64), address='0x'+'b'.repeat(40);
const observation={chainId:196,coordinate:'1.2.0.tape',areaCode:2,blockNumber:'123',blockHash:h,address,container:address,holder:address,processor:address,bytecodeKeccak256:h,balanceWei:'0',bytecodeSize:173,transactionCount:1,fileCount:'1',opened:true};
const file={path:'index.html',size:15,contentType:'text/html',expectedHash:h,actualHash:h,matches:true,blockNumber:'123',blockHash:h};
const payload={schema:'tapeshelf.observation.v2',observation,files:[file],agreement:null};
async function pack(p:unknown){return JSON.stringify({...p as object,sha256:await sha256Json(p)});}
test('receipt round trip preserves exact target and file evidence',async()=>{const r=await readObservationReceipt(await pack(payload));assert.equal(r.target,'1.2.0.tape');assert.equal(r.blockNumber,'123');assert.ok(fileEvidenceMatches(r.files[0],file));assert.ok(!fileEvidenceMatches(r.files[0],{...file,size:16}));});
test('checksum alteration fails',async()=>{const raw=JSON.parse(await pack(payload));raw.observation.balanceWei='1';await assert.rejects(readObservationReceipt(JSON.stringify(raw)),/checksum/);});
test('recomputed checksum does not bypass chain and file coverage validation',async()=>{for(const p of [{...payload,observation:{...observation,chainId:1}},{...payload,files:[file,file]},{...payload,files:[{...file,blockNumber:'124'}]},{...payload,files:[{...file,matches:false}]},{...payload,files:[{...file,size:262145}]}])await assert.rejects(readObservationReceipt(await pack(p)));});
test('HTML extraction is full bounded UTF-8; escaping removes markup interpretation',()=>{const bytes=new TextEncoder().encode('<h1>Safe</h1>');assert.equal(staticHtml(bytes,'text/html; charset=utf-8'),'<h1>Safe</h1>');assert.equal(staticHtml(bytes,'image/svg+xml'),undefined);assert.equal(staticHtml(new Uint8Array([255]),'text/html'),undefined);assert.equal(staticHtml(new Uint8Array(262145),'text/html'),undefined);assert.equal(escapeMarkup('<script>"&\'</script>'),'&lt;script&gt;&quot;&amp;&#39;&lt;/script&gt;');});
