const MAX_UINT256 = (1n << 256n) - 1n;

export type TapeCoordinate = {
  chainId: 196;
  areaCode: 2;
  circuitId: bigint;
  processorNumber: bigint;
  canonical: string;
};

/** Accepts X Layer canonical names and the documented #ID@area.processor shorthand. */
export function parseCoordinate(input: string): TapeCoordinate {
  const value = input.trim().toLowerCase();
  const match = /^(?:#)?([1-9]\d*)\.(\d+)\.(0|[1-9]\d*)\.tape$/.exec(value)
    ?? /^#([1-9]\d*)@(\d+)\.(0|[1-9]\d*)$/.exec(value);
  if (!match) throw new Error('Enter a coordinate such as 1.2.0.tape or #1@2.0.');
  const [, token, area, processor] = match;
  if (area !== '2') throw new Error('This coordinate is not on X Layer (area code 2).');
  if (token.length > 78 || processor.length > 78) throw new Error('Coordinate exceeds uint256.');
  const circuitId = BigInt(token);
  const processorNumber = BigInt(processor);
  if (circuitId > MAX_UINT256 || processorNumber > MAX_UINT256) throw new Error('Coordinate exceeds uint256.');
  return { chainId: 196, areaCode: 2, circuitId, processorNumber, canonical: `${circuitId}.2.${processorNumber}.tape` };
}
