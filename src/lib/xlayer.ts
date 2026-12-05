import {
  createPublicClient, defineChain, fallback, http, parseAbi, getAddress,
  isAddress, formatEther, keccak256, hexToBytes, bytesToHex, zeroAddress,
  type Address, type Hex,
} from 'viem';
import { parseCoordinate } from './coordinate';
import { staticHtml } from './visual-preview';
import { IMPLEMENTATION_SLOT, ACCEPTED_IMPLEMENTATIONS, implementationAddress, compareImplementation, compareToken, activationStatus, readinessSummary } from './readiness';
import { observationFingerprint, summarizeAgreement, safeTextPreview, receiptPayload, sha256Json, type EndpointResult } from './evidence';
export { parseCoordinate } from './coordinate';

export const RPC_URLS = [
  'https://xlayerrpc.okx.com',
  'https://rpc.xlayer.tech',
  'https://rpc.nodeflare.app/xlayer/public',
] as const;
export const EXPLORER = 'https://www.okx.com/web3/explorer/xlayer';
export const xlayer = defineChain({
  id: 196,
  name: 'X Layer',
  nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: { default: { http: [...RPC_URLS] } },
  blockExplorers: { default: { name: 'OKX Explorer', url: EXPLORER } },
});

// TAP-10 deployments, X Layer / area 2. Source: TapeOutProtocol/TAPs, TAP-10.
export const TAPEOUT = {
  factory: '0x1f09daefa827f02cbb40967cc91b259763760761',
  opener: '0x536add8f30f03b69f6fbf29d425a816a0dc50106',
  siteRegistry: '0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6',
  domainBinding: '0x68809fd2fb343aa57d0aeb7f33defe477c9666f9',
} as const satisfies Record<string, Address>;

function clientFor(urls: readonly string[]) { return createPublicClient({
  chain: xlayer,
  cacheTime: 0,
  transport: fallback(urls.map(url => http(url, { timeout: 9000, retryCount: 0 })), {
    rank: false, retryCount: 1, retryDelay: 350,
  }),
}); }
export const publicClient = clientFor(RPC_URLS);
type ReadClient = ReturnType<typeof clientFor>;

const factoryAbi = parseAbi([
  'function cpuCount() view returns (uint256)',
  'function cpuAt(uint256 i) view returns (address)',
  'function isCPU(address cpu) view returns (bool)',
]);
const openerAbi = parseAbi([
  'function accountOf(address circuits, uint256 tokenId) view returns (address)',
  'function isOpened(address circuits, uint256 tokenId) view returns (bool)',
]);
const processorAbi = parseAbi(['function ownerOf(uint256 tokenId) view returns (address)']);
const registryAbi = parseAbi([
  'function pathCount(address container) view returns (uint256)',
  'function pathsRange(address container, uint256 from, uint256 n) view returns (string[])',
  'function fileInfo(address container, string path) view returns (uint32 size, string contentType, bytes32 sha256Hash, uint40 updatedAt, uint256 chunkCount)',
  'function readRange(address container, string path, uint256 offset, uint256 len) view returns (bytes)',
]);

export function explorerAddress(address: Address) { return `${EXPLORER}/address/${address}`; }

export async function assertChain(client = publicClient) {
  const chainId = await client.getChainId();
  if (chainId !== xlayer.id) throw new Error(`Wrong RPC network: expected 196, received ${chainId}.`);
  return chainId;
}

export async function getTelemetry() {
  const started = performance.now();
  const chainId = await assertChain();
  const [blockNumber, gasPrice] = await Promise.all([
    publicClient.getBlockNumber({ cacheTime: 0 }), publicClient.getGasPrice(),
  ]);
  return { chainId, latencyMs: Math.round(performance.now() - started), blockNumber: blockNumber.toString(), gasPriceWei: gasPrice.toString(), gasPriceOKB: formatEther(gasPrice), observedAt: new Date().toISOString() };
}

async function pinnedBlock() {
  await assertChain();
  const block = await publicClient.getBlock({ blockTag: 'latest' });
  if (block.number === null || block.hash === null) throw new Error('RPC did not return a mined block.');
  return { blockNumber: block.number, blockHash: block.hash };
}

async function addressAt(address: Address, blockNumber: bigint, client: ReadClient = publicClient) {
  const [code, balance, nonce] = await Promise.all([
    client.getBytecode({ address, blockNumber }),
    client.getBalance({ address, blockNumber }),
    client.getTransactionCount({ address, blockNumber }),
  ]);
  const bytecode = code ?? '0x';
  const bytecodeSize = (bytecode.length - 2) / 2;
  return {
    address, explorerUrl: explorerAddress(address),
    status: bytecodeSize > 0 ? 'contract-code-present' as const : 'no-contract-code' as const,
    bytecodeSize, bytecodeKeccak256: keccak256(bytecode),
    balanceWei: balance.toString(), balanceOKB: formatEther(balance),
    transactionCount: nonce, activityObserved: bytecodeSize > 0 || balance > 0n || nonce > 0,
  };
}

async function inspectAddressAt(input: string, client: ReadClient, blockNumber: bigint, blockHash: Hex) {
  const value = input.trim();
  if (!isAddress(value)) throw new Error('Enter a valid EVM address.');
  const address = getAddress(value);
  const result = await addressAt(address, blockNumber, client);
  const isProcessor = await client.readContract({ address: TAPEOUT.factory, abi: factoryAbi, functionName: 'isCPU', args: [address], blockNumber });
  return { chainId: 196, blockNumber: blockNumber.toString(), blockHash, observedAt: new Date().toISOString(), assurance: 'rpc-observation' as const, isProcessor, ...result };
}

async function resolveCoordinateAt(input: string, client: ReadClient, blockNumber: bigint, blockHash: Hex) {
  const coordinate = parseCoordinate(input);
  const count = await client.readContract({ address: TAPEOUT.factory, abi: factoryAbi, functionName: 'cpuCount', blockNumber });
  if (coordinate.processorNumber >= count) throw new Error('Processor number does not exist at the observed block.');
  const processor = await client.readContract({ address: TAPEOUT.factory, abi: factoryAbi, functionName: 'cpuAt', args: [coordinate.processorNumber], blockNumber });
  if (processor === zeroAddress) throw new Error('Factory returned a zero processor address.');
  const [container, holder, opened] = await Promise.all([
    client.readContract({ address: TAPEOUT.opener, abi: openerAbi, functionName: 'accountOf', args: [processor, coordinate.circuitId], blockNumber }),
    client.readContract({ address: processor, abi: processorAbi, functionName: 'ownerOf', args: [coordinate.circuitId], blockNumber }),
    client.readContract({ address: TAPEOUT.opener, abi: openerAbi, functionName: 'isOpened', args: [processor, coordinate.circuitId], blockNumber }),
  ]);
  if (container === zeroAddress || holder === zeroAddress) throw new Error('Invalid container or holder returned by registry.');
  const [inspection, pathCount] = await Promise.all([
    addressAt(container, blockNumber, client),
    opened ? client.readContract({ address: TAPEOUT.siteRegistry, abi: registryAbi, functionName: 'pathCount', args: [container], blockNumber }) : Promise.resolve(0n),
  ]);
  return {
    chainId: 196, areaCode: 2, coordinate: coordinate.canonical,
    circuitId: coordinate.circuitId.toString(), processorNumber: coordinate.processorNumber.toString(),
    processor, holder, container, opened, fileCount: pathCount.toString(),
    blockNumber: blockNumber.toString(), blockHash, observedAt: new Date().toISOString(),
    assurance: 'rpc-observation' as const, ...inspection,
  };
}

class SnapshotMismatch extends Error {}
async function checkBlock(client: ReadClient, blockNumber: bigint, blockHash: Hex) {
  const block = await client.getBlock({ blockNumber });
  if (block.hash?.toLowerCase() !== blockHash.toLowerCase()) throw new SnapshotMismatch('Block hash differs from the observation.');
}
export async function inspectAddress(input: string) {
  const { blockNumber, blockHash } = await pinnedBlock();
  const result = await inspectAddressAt(input, publicClient, blockNumber, blockHash);
  await checkBlock(publicClient, blockNumber, blockHash);
  return result;
}
export async function resolveCoordinate(input: string) {
  const { blockNumber, blockHash } = await pinnedBlock();
  const result = await resolveCoordinateAt(input, publicClient, blockNumber, blockHash);
  await checkBlock(publicClient, blockNumber, blockHash);
  return result;
}

export async function inspect(input: string) {
  return input.trim().startsWith('0x') ? inspectAddress(input) : resolveCoordinate(input);
}

export type ResolvedCircuit = Awaited<ReturnType<typeof resolveCoordinate>>;

const tokenAbi = parseAbi(['function token() view returns (uint256 chainId, address tokenContract, uint256 tokenId)']);
const activationAbi = parseAbi([
  'function isLive(string name, address container) view returns (bool)',
  'function isContainerLive(address container) view returns (bool)',
]);
async function optionalRead<T>(read:()=>Promise<T>):Promise<T|undefined>{try{return await read();}catch{return undefined;}}
/** Read additional protocol readiness evidence at the already inspected block. Not a shell or state proof. */
export async function readSiteReadiness(circuit:ResolvedCircuit){
  await assertChain();
  const blockNumber=BigInt(circuit.blockNumber);
  await checkBlock(publicClient,blockNumber,circuit.blockHash);
  const [siteWord,paymentWord,token]=await Promise.all([
    optionalRead(()=>publicClient.getStorageAt({address:TAPEOUT.siteRegistry,slot:IMPLEMENTATION_SLOT,blockNumber})),
    optionalRead(()=>publicClient.getStorageAt({address:TAPEOUT.domainBinding,slot:IMPLEMENTATION_SLOT,blockNumber})),
    circuit.opened?optionalRead(()=>publicClient.readContract({address:circuit.container,abi:tokenAbi,functionName:'token',blockNumber})):Promise.resolve(undefined),
  ]);
  const siteRegistry=compareImplementation(siteWord,ACCEPTED_IMPLEMENTATIONS.siteRegistry);
  const domainBinding=compareImplementation(paymentWord,ACCEPTED_IMPLEMENTATIONS.domainBinding);
  const tokenCheck=compareToken(token,circuit.processor,circuit.circuitId);
  // Do not trust the activation methods of an unknown payment implementation.
  const [nameLive,containerLive]=circuit.opened&&domainBinding==='matches'?await Promise.all([
    optionalRead(()=>publicClient.readContract({address:TAPEOUT.domainBinding,abi:activationAbi,functionName:'isLive',args:[circuit.coordinate,circuit.container],blockNumber})),
    optionalRead(()=>publicClient.readContract({address:TAPEOUT.domainBinding,abi:activationAbi,functionName:'isContainerLive',args:[circuit.container],blockNumber})),
  ]):[undefined,undefined];
  await checkBlock(publicClient,blockNumber,circuit.blockHash);
  const activation=activationStatus(nameLive,containerLive);
  const checks={opened:circuit.opened,token:tokenCheck,siteRegistry,domainBinding,activation};
  return {...checks,status:readinessSummary(checks),blockNumber:circuit.blockNumber,blockHash:circuit.blockHash,siteImplementation:implementationAddress(siteWord),paymentImplementation:implementationAddress(paymentWord),nameLive,containerLive};
}


export async function listSitePaths(circuit: ResolvedCircuit, from = 0n, count = 25n) {
  if (!circuit.opened) throw new Error('Container has not been opened.');
  if (from < 0n || count < 1n || count > 100n) throw new Error('Invalid file page.');
  const total = BigInt(circuit.fileCount);
  if (from >= total) return [];
  const remaining = total - from;
  await assertChain();
  const blockNumber = BigInt(circuit.blockNumber);
  await checkBlock(publicClient, blockNumber, circuit.blockHash);
  const paths = await publicClient.readContract({ address: TAPEOUT.siteRegistry, abi: registryAbi, functionName: 'pathsRange', args: [circuit.container, from, count < remaining ? count : remaining], blockNumber });
  await checkBlock(publicClient, blockNumber, circuit.blockHash);
  return paths;
}

/** Read a bounded file, compare its actual bytes with the registry SHA-256. Never execute it. */
export async function verifySiteFile(circuit: ResolvedCircuit, path: string) {
  if (!circuit.opened) throw new Error('Container has not been opened.');
  if (!path || path.startsWith('/') || path.length > 1024) throw new Error('Enter an exact registry path, without a leading slash.');
  await assertChain();
  const blockNumber = BigInt(circuit.blockNumber);
  await checkBlock(publicClient, blockNumber, circuit.blockHash);
  const [size, contentType, expectedHash, updatedAt, chunkCount] = await publicClient.readContract({
    address: TAPEOUT.siteRegistry, abi: registryAbi, functionName: 'fileInfo', args: [circuit.container, path], blockNumber,
  });
  if (chunkCount === 0n) throw new Error('File does not exist.');
  if (size > 262144) throw new Error('File exceeds the 256 KiB foundation verification limit.');
  if (/^0x0{64}$/i.test(expectedHash)) throw new Error('Registry contains no declared SHA-256 hash.');
  const bytes = new Uint8Array(size);
  const step = 16384;
  for (let offset = 0; offset < size; offset += step) {
    const length = Math.min(step, size - offset);
    const raw = await publicClient.readContract({ address: TAPEOUT.siteRegistry, abi: registryAbi, functionName: 'readRange', args: [circuit.container, path, BigInt(offset), BigInt(length)], blockNumber });
    const chunk = hexToBytes(raw);
    if (chunk.length !== length) throw new Error('Unexpected file byte length.');
    bytes.set(chunk, offset);
  }
  const actualHash = bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.buffer)));
  await checkBlock(publicClient, blockNumber, circuit.blockHash);
  const matches = actualHash.toLowerCase() === expectedHash.toLowerCase();
  const textPreview = matches ? safeTextPreview(bytes, contentType) : null;
  return { path, size, contentType, expectedHash, actualHash, matches, updatedAt: updatedAt.toString(), chunkCount: chunkCount.toString(), blockNumber: circuit.blockNumber, blockHash: circuit.blockHash, assurance: 'rpc-observation' as const, preview: textPreview ? { ...textPreview, html: staticHtml(bytes, contentType) } : null };

}

export type Observation = Awaited<ReturnType<typeof inspect>>;
export type FileCheck = Awaited<ReturnType<typeof verifySiteFile>>;

/** Each endpoint is queried separately at the original block, never through the shared fallback. */
export async function compareEndpoints(observation: Observation) {
  const blockNumber = BigInt(observation.blockNumber);
  const target = 'coordinate' in observation ? observation.coordinate : observation.address;
  const expected = observationFingerprint(observation);
  const results = await Promise.all(RPC_URLS.map(async (endpoint): Promise<EndpointResult> => {
    const client = clientFor([endpoint]);
    const started = performance.now();
    try {
      const chainId = await client.getChainId();
      if (chainId !== 196) return { endpoint, status: 'different', detail: `Unexpected chain ${chainId}`, durationMs: Math.round(performance.now()-started) };
      const block = await client.getBlock({ blockNumber });
      if (!block.hash) throw new Error('Missing block hash');
      if (block.hash.toLowerCase() !== observation.blockHash.toLowerCase()) return { endpoint, status: 'different', detail: 'Block hash differs', durationMs: Math.round(performance.now()-started) };
      const actual = 'coordinate' in observation ? await resolveCoordinateAt(target, client, blockNumber, block.hash) : await inspectAddressAt(target, client, blockNumber, block.hash);
      await checkBlock(client, blockNumber, block.hash);
      return { endpoint, status: observationFingerprint(actual) === expected ? 'match' : 'different', detail: observationFingerprint(actual) === expected ? 'Same block and inspected state' : 'Inspected state differs', durationMs: Math.round(performance.now()-started) };
    } catch (error) { return { endpoint, status: error instanceof SnapshotMismatch ? 'different' : 'unavailable', detail: (error instanceof Error ? error.message.split('\n')[0] : String(error)).slice(0,160), durationMs: Math.round(performance.now()-started) }; }
  }));
  return { blockNumber: observation.blockNumber, blockHash: observation.blockHash, checkedAt: new Date().toISOString(), ...summarizeAgreement(results), results };
}
export type Agreement = Awaited<ReturnType<typeof compareEndpoints>>;
export async function makeReceipt(observation: Observation, files: FileCheck[] = [], agreement?: Agreement) {
  const payload = receiptPayload(observation, files, agreement);
  return { ...payload, sha256: await sha256Json(payload) };
}

/** Capture registry metadata, not file bytes, at the inspected block. Bounded to 25 paths. */
export async function captureSnapshot(circuit: ResolvedCircuit) {
  const { MANIFEST_LIMIT, parseSnapshot } = await import('./snapshots');
  const blockNumber=BigInt(circuit.blockNumber);
  await assertChain(); await checkBlock(publicClient,blockNumber,circuit.blockHash);
  const paths=circuit.opened ? await listSitePaths(circuit,0n,BigInt(MANIFEST_LIMIT)) : [];
  const expected=Number(BigInt(circuit.fileCount)<BigInt(MANIFEST_LIMIT)?BigInt(circuit.fileCount):BigInt(MANIFEST_LIMIT));
  if(paths.length!==expected||new Set(paths).size!==paths.length)throw new Error('Registry path coverage was inconsistent. Retry inspection.');
  const files: {path:string;sha256:string;size:number;contentType:string}[]=[];
  for(let i=0;i<paths.length;i+=3){
    const batch=await Promise.all(paths.slice(i,i+3).map(async path=>{
      const [size,contentType,sha256]=await publicClient.readContract({address:TAPEOUT.siteRegistry,abi:registryAbi,functionName:'fileInfo',args:[circuit.container,path],blockNumber});
      return {path,size,contentType,sha256};
    }));files.push(...batch);
  }
  await checkBlock(publicClient,blockNumber,circuit.blockHash);
  return parseSnapshot({schema:'tapeshelf.snapshot.v1',chainId:196,coordinate:circuit.coordinate,blockNumber:circuit.blockNumber,blockHash:circuit.blockHash,observedAt:circuit.observedAt,processor:circuit.processor,holder:circuit.holder,container:circuit.container,opened:circuit.opened,bytecodeKeccak256:circuit.bytecodeKeccak256,balanceWei:circuit.balanceWei,fileCount:circuit.fileCount,complete:BigInt(files.length)===BigInt(circuit.fileCount),files});
}

/** Replay an observation at the receipt's original block, rejecting a different block hash. */
export async function inspectAtBlock(target:string, height:string, hash:Hex) {
  const blockNumber=BigInt(height);
  await assertChain(); await checkBlock(publicClient,blockNumber,hash);
  const result=target.startsWith('0x')?await inspectAddressAt(target,publicClient,blockNumber,hash):await resolveCoordinateAt(target,publicClient,blockNumber,hash);
  await checkBlock(publicClient,blockNumber,hash); return result;
}

/** Bounded direct state probe: only token #1, not an enumeration of every circuit. */
export async function directoryProbeHead(){const {blockNumber,blockHash}=await pinnedBlock();const count=await publicClient.readContract({address:TAPEOUT.factory,abi:factoryAbi,functionName:'cpuCount',blockNumber});if(count>100000n)throw Error('Processor count exceeds local scan limit.');return {blockNumber,blockHash,count:Number(count)};}
export async function probeFirstCircuit(processorNumber:number,head:Awaited<ReturnType<typeof directoryProbeHead>>):Promise<import('./shared-index').ProbeRow>{
  const {blockNumber,blockHash,count}=head;
  if(!Number.isSafeInteger(processorNumber)||processorNumber<0||processorNumber>=count)throw Error('Processor outside observed factory range.');
  const base={processor:processorNumber,block:String(blockNumber),blockHash};
  try {
    const processor=await publicClient.readContract({address:TAPEOUT.factory,abi:factoryAbi,functionName:'cpuAt',args:[BigInt(processorNumber)],blockNumber});
    const opened=await publicClient.readContract({address:TAPEOUT.opener,abi:openerAbi,functionName:'isOpened',args:[processor,1n],blockNumber});
    if(!opened)return {...base,status:'not-opened'};
    const r=await resolveCoordinateAt(`1.2.${processorNumber}.tape`,publicClient,blockNumber,blockHash);
    if(!r.opened||r.bytecodeSize===0) return {...base,status:'unavailable'};
    const paths=await listSitePaths(r);
    if(!paths.some(p=>/\.html?$/i.test(p)))return {...base,status:'no-html-observed'};
    const token=await publicClient.readContract({address:r.container,abi:tokenAbi,functionName:'token',blockNumber});
    if(compareToken(token,r.processor,r.circuitId)!=='matches')return {...base,status:'unavailable'};
    await checkBlock(publicClient,blockNumber,blockHash);
    return {...base,status:'site',container:r.container};
  }catch{return {...base,status:'unavailable'};}
}
export async function checkDirectoryProbeHead(head:Awaited<ReturnType<typeof directoryProbeHead>>){await checkBlock(publicClient,head.blockNumber,head.blockHash);}
