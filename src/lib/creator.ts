import { parseCoordinate } from './coordinate.ts';
import { categories, type Entry, type Category } from './catalog.ts';
export type ListingDraft = { name:string; category:Category; coordinate:string; address:string; pitch:string };
export type ListingBinding = {coordinate:string; container:string; holder:string; opened:boolean; bytecodeSize:number; fileCount:string; blockNumber:string};
const addressPattern = /^0x[0-9a-fA-F]{40}$/;
export function validateListingBinding(coordinate:string, binding:ListingBinding, expectedAddress='') {
  if (parseCoordinate(coordinate).canonical !== binding.coordinate) throw new Error('Resolved circuit does not match your coordinate.');
  if (!addressPattern.test(binding.container) || !addressPattern.test(binding.holder)) throw new Error('Invalid container or holder returned.');
  if (expectedAddress.trim() && (!addressPattern.test(expectedAddress.trim()) || expectedAddress.trim().toLowerCase() !== binding.container.toLowerCase())) throw new Error('The supplied address does not match the on-chain container.');
  if (!binding.opened || binding.bytecodeSize <= 0 || !/^\d+$/.test(binding.fileCount) || BigInt(binding.fileCount) === 0n) throw new Error('This circuit needs an opened container with registered files.');
  return binding.container;
}
export function createLocalEntry(draft:ListingDraft,binding:ListingBinding):Entry {
  const name=draft.name.trim(),pitch=draft.pitch.trim();
  if(!name||name.length>60||!pitch||pitch.length>150||!categories.includes(draft.category))throw new Error('Enter a valid name, category and short description.');
  const coordinate=parseCoordinate(draft.coordinate).canonical;
  const address=validateListingBinding(coordinate,binding,draft.address);
  return {name,pitch,coordinate,address,category:draft.category,local:true};
}
export function requireHolder(account:string|undefined,binding:ListingBinding) {
  if(!account||!addressPattern.test(account)||account.toLowerCase()!==binding.holder.toLowerCase())throw new Error('The connected wallet is not the current circuit NFT holder.');
}
export function validateAfterSigning(previous:ListingBinding,fresh:ListingBinding,account:string) {
  validateListingBinding(previous.coordinate,fresh,previous.container);
  requireHolder(account,fresh);
  if(BigInt(fresh.blockNumber)<BigInt(previous.blockNumber))throw new Error('RPC returned an older block. Try again.');
}
