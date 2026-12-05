import { parseAbiItem } from 'viem';
import { publicClient, assertChain, TAPEOUT, resolveCoordinate, listSitePaths } from './xlayer';
import { addRange, dueCandidates, recordCandidate, startDiscovery, RANGE, type Discovery } from './discovery';
const boundEvent=parseAbiItem('event Bound(bytes32 indexed domainHash, string domain, address indexed container, uint40 paidUntil, uint256 paid)');
/** Narrow, resumable recent canonical-name index. Not a full registry census. */
export async function syncDiscovery(initial:Discovery|undefined, onProgress:(s:Discovery)=>void, ranges=4){
  await assertChain();
  const head=await publicClient.getBlockNumber({cacheTime:0});
  const tip=head>12n?head-12n:0n;
  let s=initial??startDiscovery(tip);
  if(s.anchor){const anchor=await publicClient.getBlock({blockNumber:BigInt(s.next)-1n});if(anchor.hash?.toLowerCase()!==s.anchor.toLowerCase())throw Error('Saved scan block changed. Reset discovery to begin again.');}
  let issue='';
  try {
    for(let i=0;i<ranges&&BigInt(s.next)<=tip;i++){
      const from=BigInt(s.next),end=from+RANGE-1n<tip?from+RANGE-1n:tip;
      const before=await publicClient.getBlock({blockNumber:end});if(!before.hash)throw Error('Scan block unavailable.');
      const logs=await publicClient.getLogs({address:TAPEOUT.domainBinding,event:boundEvent,fromBlock:from,toBlock:end,strict:true});
      const after=await publicClient.getBlock({blockNumber:end});if(after.hash!==before.hash)throw Error('Scan block changed. Retry discovery.');
      s=addRange(s,end,before.hash,logs.map(log=>({domain:log.args.domain,container:log.args.container,blockNumber:log.blockNumber})));
      onProgress(s);
    }
  } catch(e){issue=e instanceof Error?e.message.split('\n')[0].slice(0,180):'Log query unavailable';}
  // Failed reads and names bound before publication remain eligible for retry.
  for(const c of dueCandidates(s,Date.now())){
    try{const r=await resolveCoordinate(c.coordinate);const paths=r.opened&&r.bytecodeSize?await listSitePaths(r):[];s=recordCandidate(s,c,{...r,paths},Date.now());}
    catch{s=recordCandidate(s,c,undefined,Date.now());}
    onProgress(s);
  }
  return {state:s,tip:String(tip),issue};
}
