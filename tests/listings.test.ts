import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareMessage, exportListing, readSharedListing, readListingFragment, listingLink } from '../src/lib/listings.ts';
import type { Entry } from '../src/lib/catalog.ts';
const origin='https://example.com';
const entry:Entry={name:'Test',category:'Developer Tools',coordinate:'1.2.0.tape',pitch:'A test fixture',address:'0x'+'a'.repeat(40),signer:'0x'+'b'.repeat(40),signature:'0x'+'c'.repeat(130),local:true};
entry.signedMessage=shareMessage(entry,origin,'123','2026-12-05T12:00:00Z','fixture');
test('share link and JSON preserve exact signed fields (structural fixture, not a valid signature)',()=>{assert.deepEqual(readSharedListing(exportListing(entry,origin),origin),entry);assert.deepEqual(readListingFragment(new URL(listingLink(entry,origin,'/')).hash,origin),entry);});
test('changed metadata, origin, or extra fields rejected',()=>{const raw=JSON.parse(exportListing(entry,origin));assert.throws(()=>readSharedListing(JSON.stringify({...raw,name:'changed'}),origin));assert.throws(()=>readSharedListing(JSON.stringify(raw),'https://other.example'));assert.throws(()=>readSharedListing(JSON.stringify({...raw,extra:true}),origin));});
test('unsigned, malformed and oversized listings rejected',()=>{assert.throws(()=>exportListing({...entry,signature:undefined},origin));assert.throws(()=>readListingFragment('#listing='+ 'x'.repeat(25000),origin));assert.throws(()=>readSharedListing('{}',origin));assert.throws(()=>readListingFragment('#listing=%',origin));});

test('Other survives signed listing serialization and category tampering is rejected',()=>{const other:Entry={...entry,category:'Other'};other.signedMessage=shareMessage(other,origin,'123','2026-12-05T12:00:00Z','fixture');const raw=exportListing(other,origin);assert.deepEqual(readSharedListing(raw,origin),other);assert.deepEqual(readListingFragment(new URL(listingLink(other,origin,'/')).hash,origin),other);assert.throws(()=>readSharedListing(JSON.stringify({...JSON.parse(raw),category:'Developer Tools'}),origin));});
