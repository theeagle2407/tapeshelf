import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coverage,validatePaths} from '../src/lib/coverage.ts';
const obs={blockNumber:'12',blockHash:'0xabc',fileCount:'2'};
const file=(path:string,matches=true,blockNumber='12')=>({path,matches,blockNumber,blockHash:'0xabc'});
test('all registered files match only with complete same-block coverage',()=>{
 const r=coverage(obs,['a','b'],[file('a'),file('b')]); assert.equal(r.status,'all-match');assert.equal(r.matched,2);
});
test('stale, duplicate and foreign evidence does not inflate coverage',()=>{
 const r=coverage(obs,['a','b'],[file('a'),file('a'),file('b',true,'11'),file('c')]);assert.equal(r.matched,1);assert.equal(r.pending,1);assert.equal(r.status,'pending');
});
test('failed reads are not successful or mismatched hashes',()=>{
 const r=coverage(obs,['a','b'],[file('a')],['b','b']);assert.equal(r.unavailable,1);assert.equal(r.mismatched,0);assert.equal(r.status,'partial');
});
test('a mismatch takes priority even with pending checks',()=>assert.equal(coverage(obs,['a','b'],[file('a',false)]).status,'mismatch'));
test('bounded 25-file checks cannot claim full coverage of a larger site',()=>{
 const paths=Array.from({length:25},(_,i)=>String(i));assert.equal(coverage({...obs,fileCount:'26'},paths,paths.map(p=>file(p))).status,'partial');
});
test('empty, duplicate and inconsistent manifests are handled explicitly',()=>{
 assert.equal(coverage({...obs,fileCount:'0'},[],[]).status,'empty');assert.throws(()=>validatePaths(['a','a'],'2'));assert.throws(()=>validatePaths(['a'],'2'));assert.throws(()=>validatePaths(['/a'],'1'));
});
