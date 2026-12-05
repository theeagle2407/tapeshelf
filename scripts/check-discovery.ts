import { syncDiscovery } from '../src/lib/live-discovery.ts';
import { discoveredEntries } from '../src/lib/discovery.ts';
async function main(){
  console.log('TapeShelf — recent X Layer name discovery (read-only)');
  const result=await syncDiscovery(undefined,s=>console.log(`Scanned through ${BigInt(s.next)-1n}; ${s.candidates.length} binding candidates`),8);
  console.log(JSON.stringify({chainId:196,start:result.state.start,next:result.state.next,target:result.tip,issue:result.issue,candidates:result.state.candidates,discovered:discoveredEntries(result.state)},null,2));
  if(result.issue)throw Error('Discovery log reads incomplete: '+result.issue);
  if(BigInt(result.state.next)<=BigInt(result.tip))throw Error('The selected scan has not reached its target.');
  console.log('PASS: selected recent ranges scanned. Zero new sites is a valid result; this is not a full historical index.');
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
