import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocalEntry,validateListingBinding,requireHolder,validateAfterSigning,type ListingBinding,type ListingDraft} from '../src/lib/creator.ts';
const container='0x'+'a'.repeat(40),holder='0x'+'b'.repeat(40);
const binding:ListingBinding={coordinate:'6.2.272.tape',container,holder,opened:true,bytecodeSize:173,fileCount:'2',blockNumber:'123'};
const draft:ListingDraft={coordinate:'#6@2.272',address:'',name:' Example ',pitch:' Test app ',category:'Developer Tools'};
test('listing auto-resolves the container from the observed binding without a manually entered address',()=>{assert.deepEqual(createLocalEntry(draft,binding),{coordinate:binding.coordinate,address:container,name:'Example',pitch:'Test app',category:'Developer Tools',local:true});});
test('rejects a mismatched supplied address or coordinate',()=>{assert.throws(()=>createLocalEntry({...draft,address:holder},binding));assert.throws(()=>validateListingBinding('1.2.0.tape',binding));});
test('rejects unopened, code-free and file-free containers',()=>{for(const patch of [{opened:false},{bytecodeSize:0},{fileCount:'0'}])assert.throws(()=>createLocalEntry(draft,{...binding,...patch}));});
test('only the observed holder may sign, and matching is case insensitive',()=>{assert.doesNotThrow(()=>requireHolder('0x'+'B'.repeat(40),binding));assert.throws(()=>requireHolder(container,binding));assert.throws(()=>requireHolder(undefined,binding));});
test('fresh post-signature check rejects transferred, changed, empty or older containers',()=>{assert.doesNotThrow(()=>validateAfterSigning(binding,{...binding,blockNumber:'124'},holder));for(const patch of [{holder:container},{container:holder},{opened:false},{fileCount:'0'},{blockNumber:'122'}])assert.throws(()=>validateAfterSigning(binding,{...binding,...patch},holder));});

test('Other is accepted for a valid local creator listing',()=>{assert.equal(createLocalEntry({...draft,category:'Other'},binding).category,'Other');});
