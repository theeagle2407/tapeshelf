import { categories, type Entry, type Category } from './catalog.ts';
import { parseCoordinate } from './coordinate.ts';

const PURPOSE = 'TapeShelf shareable directory listing (no transaction or spending permission)';
const addr = /^0x[0-9a-fA-F]{40}$/;
const sig = /^0x[0-9a-fA-F]{130}$/;
export function shareMessage(entry: Entry, origin: string, block: string, issuedAt: string, nonce: string) {
  return JSON.stringify({purpose:PURPOSE,origin,chainId:196,coordinate:entry.coordinate,container:entry.address,name:entry.name,category:entry.category,description:entry.pitch,block,issuedAt,nonce});
}
export function readSharedListing(raw: string, origin: string): Entry {
  if(raw.length>6000) throw new Error('Listing exceeds the size limit.');
  const x: unknown=JSON.parse(raw);
  if(!x||typeof x!=='object'||Array.isArray(x))throw new Error('Invalid listing.');
  const r=x as Record<string,unknown>;
  const fields=['schema','name','category','coordinate','pitch','address','signer','signature','signedMessage'];
  if(Object.keys(r).length!==fields.length||fields.some(k=>!Object.hasOwn(r,k))||r.schema!=='tapeshelf.listing.v2')throw new Error('Unsupported listing format.');
  if(typeof r.name!=='string'||!r.name.trim()||r.name.length>60||typeof r.pitch!=='string'||!r.pitch.trim()||r.pitch.length>150||typeof r.category!=='string'||!categories.includes(r.category as Category)||typeof r.coordinate!=='string'||parseCoordinate(r.coordinate).canonical!==r.coordinate||typeof r.address!=='string'||!addr.test(r.address)||typeof r.signer!=='string'||!addr.test(r.signer)||typeof r.signature!=='string'||!sig.test(r.signature)||typeof r.signedMessage!=='string'||r.signedMessage.length>3000)throw new Error('Malformed listing fields.');
  const entry:Entry={name:r.name,category:r.category as Category,coordinate:r.coordinate,pitch:r.pitch,address:r.address,signer:r.signer,signature:r.signature,signedMessage:r.signedMessage,local:true};
  const m=JSON.parse(r.signedMessage);
  if(!m||typeof m.block!=='string'||!/^\d{1,78}$/.test(m.block)||typeof m.issuedAt!=='string'||!Number.isFinite(Date.parse(m.issuedAt))||typeof m.nonce!=='string'||!m.nonce||m.nonce.length>100||shareMessage(entry,origin,m.block,m.issuedAt,m.nonce)!==r.signedMessage)throw new Error('Signature message does not authorize this listing on this site.');
  return entry;
}
export function exportListing(entry: Entry, origin: string) {
  const raw=JSON.stringify({schema:'tapeshelf.listing.v2',name:entry.name,category:entry.category,coordinate:entry.coordinate,pitch:entry.pitch,address:entry.address,signer:entry.signer,signature:entry.signature,signedMessage:entry.signedMessage});
  readSharedListing(raw,origin);
  return raw;
}
export function listingLink(entry:Entry,origin:string,pathname:string) {
  return `${origin}${pathname}#listing=${encodeURIComponent(exportListing(entry,origin))}`;
}
export function readListingFragment(hash:string,origin:string) {
  if(!hash.startsWith('#listing='))return null;
  if(hash.length>24000)throw new Error('Listing link exceeds the size limit.');
  return readSharedListing(decodeURIComponent(hash.slice(9)),origin);
}
