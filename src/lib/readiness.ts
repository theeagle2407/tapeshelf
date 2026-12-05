/** X Layer deployment list published in TAP-10, Deployments section. */
export const IMPLEMENTATION_SLOT = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc' as const;
export const ACCEPTED_IMPLEMENTATIONS = {
  siteRegistry: '0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f',
  domainBinding: '0x5ebf29b80789e548907c707530c3c7607c4347df',
} as const;
export type Check = 'matches'|'differs'|'unavailable';
export type Activation = 'active'|'inactive'|'unavailable';
export function implementationAddress(word: string|undefined): string|undefined {
  if (!word || !/^0x0{24}[0-9a-f]{40}$/i.test(word)) return undefined;
  const address = '0x'+word.slice(-40).toLowerCase();
  return /^0x0{40}$/.test(address)?undefined:address;
}
export function compareImplementation(word: string|undefined, expected:string): Check {
  const actual=implementationAddress(word);
  return !actual?'unavailable':actual===expected.toLowerCase()?'matches':'differs';
}
export function compareToken(token:readonly [bigint,string,bigint]|undefined, processor:string,circuitId:string):Check {
  if(!token)return 'unavailable';
  return token[0]===196n&&token[1].toLowerCase()===processor.toLowerCase()&&token[2]===BigInt(circuitId)?'matches':'differs';
}
export function activationStatus(name:boolean|undefined,container:boolean|undefined):Activation {
  if(name===true||container===true)return 'active';
  if(name===false&&container===false)return 'inactive';
  return 'unavailable';
}
export function readinessSummary(input:{opened:boolean; token:Check; siteRegistry:Check; domainBinding:Check; activation:Activation}) {
  if(input.siteRegistry==='differs'||input.domainBinding==='differs')return 'implementation-changed' as const;
  if(input.token==='differs')return 'binding-mismatch' as const;
  if(!input.opened)return 'not-opened' as const;
  if(input.token!=='matches'||input.siteRegistry!=='matches'||input.domainBinding!=='matches')return 'unavailable' as const;
  return input.activation==='active'?'checks-match' as const:input.activation==='inactive'?'not-activated' as const:'unavailable' as const;
}
