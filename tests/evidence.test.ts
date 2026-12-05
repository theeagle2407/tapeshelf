import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observationFingerprint, summarizeAgreement, safeTextPreview, receiptPayload, sha256Json, type EndpointResult } from '../src/lib/evidence.ts';
const row = (endpoint: string, status: EndpointResult['status']): EndpointResult => ({endpoint,status,detail:'',durationMs:1});
test('two separately queried endpoints required; any disagreement prevents corroboration',()=>{
  assert.equal(summarizeAgreement([row('a','match'),row('b','match'),row('c','unavailable')]).status,'corroborated');
  assert.equal(summarizeAgreement([row('a','match'),row('a','match')]).status,'insufficient');
  assert.equal(summarizeAgreement([row('a','match'),row('b','match'),row('c','different')]).status,'disagreement');
});
test('fingerprint ignores time and normalizes hex but detects changed holder or balance',()=>{
  const a={chainId:196,holder:'0xAb',balanceWei:'1',observedAt:'a'};
  assert.equal(observationFingerprint(a),observationFingerprint({...a,holder:'0xab',observedAt:'b'}));
  assert.notEqual(observationFingerprint(a),observationFingerprint({...a,balanceWei:'2'}));
  assert.notEqual(observationFingerprint(a),observationFingerprint({...a,holder:'0xac'}));
});
test('preview is bounded UTF-8 text; binary and invalid UTF-8 rejected',()=>{
  const encode=(s:string)=>new TextEncoder().encode(s);
  assert.equal(safeTextPreview(encode('<script>alert(1)</script>'),'text/html')?.text,'<script>alert(1)</script>');
  assert.equal(safeTextPreview(encode('x'.repeat(13000)),'text/plain')?.text.length,12000);
  assert.equal(safeTextPreview(encode('x'),'image/png'),null);
  assert.equal(safeTextPreview(new Uint8Array([255]),'text/plain'),null);
});
test('receipt excludes source content and evidence from a different block',async()=>{
  const o={blockNumber:'1',blockHash:'0xab'};
  const f={...o,path:'index.html',preview:{text:'not in receipt'},matches:true};
  const payload=receiptPayload(o,[f,{...f,blockHash:'0xff',path:'bad'}],{...o,blockNumber:'2'});
  assert.equal(payload.files.length,1);assert.equal(payload.agreement,null);assert.ok(!JSON.stringify(payload).includes('not in receipt'));
  assert.notEqual(await sha256Json(payload),await sha256Json({...payload,files:[]}));
});
