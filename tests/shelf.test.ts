import test from 'node:test';
import assert from 'node:assert/strict';
import { readSaved, toggleSaved, loadBaseline, shelfCoordinates, inspectionLink, BASELINE_PREFIX } from '../src/lib/shelf.ts';
import type { Snapshot } from '../src/lib/snapshots.ts';
const coord='6.2.272.tape';
const snapshot:Snapshot={schema:'tapeshelf.snapshot.v1',chainId:196,coordinate:coord,blockNumber:'42',blockHash:'0x'+'a'.repeat(64),observedAt:'2026-12-05T00:00:00Z',processor:'0x'+'1'.repeat(40),holder:'0x'+'2'.repeat(40),container:'0x'+'3'.repeat(40),opened:true,bytecodeKeccak256:'0x'+'b'.repeat(64),balanceWei:'0',fileCount:'0',complete:true,files:[]};
function storage(entries:Record<string,string>){const keys=Object.keys(entries);return {length:keys.length,key:(i:number)=>keys[i]??null,getItem:(k:string)=>entries[k]??null};}
test('saved shelf normalizes, deduplicates, and ignores invalid coordinates',()=>{assert.deepEqual(readSaved(JSON.stringify([coord,'#6@2.272','1.1.0.tape',null])),[coord]);assert.deepEqual(readSaved('invalid'),[]);});
test('bookmark toggling and limit',()=>{assert.deepEqual(toggleSaved([],coord),[coord]);assert.deepEqual(toggleSaved([coord],'#6@2.272'),[]);assert.throws(()=>toggleSaved(Array.from({length:50},(_,i)=>`${i+1}.2.0.tape`),coord));});
test('saved baseline is discovered without bookmark and mismatched baseline is rejected',()=>{const store=storage({[BASELINE_PREFIX+coord]:JSON.stringify(snapshot),[BASELINE_PREFIX+'1.2.0.tape']:JSON.stringify(snapshot)});assert.equal(loadBaseline(store,coord)?.blockNumber,'42');assert.equal(loadBaseline(store,'1.2.0.tape'),undefined);assert.deepEqual(shelfCoordinates(store,['2.2.0.tape']),['2.2.0.tape',coord]);});
test('inspection link uses canonical coordinate and same origin only',()=>{assert.equal(inspectionLink('https://example.com','/app?old=x#listing=foo','#6@2.272'),'https://example.com/app?inspect=6.2.272.tape');assert.throws(()=>inspectionLink('https://example.com','https://elsewhere.example/',coord));});
