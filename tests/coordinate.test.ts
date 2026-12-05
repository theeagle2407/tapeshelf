import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCoordinate } from '../src/lib/coordinate.ts';

test('canonical X Layer name', () => {
  assert.deepEqual(parseCoordinate('1.2.0.tape'), { chainId: 196, areaCode: 2, circuitId: 1n, processorNumber: 0n, canonical: '1.2.0.tape' });
});
test('shorthand and optional hash prefix normalize', () => {
  assert.equal(parseCoordinate('#12@2.7').canonical, '12.2.7.tape');
  assert.equal(parseCoordinate('#12.2.7.tape').canonical, '12.2.7.tape');
});
test('wrong chain, malformed and leading-zero coordinates are rejected', () => {
  for (const value of ['1.3.0.tape', '1.0.tape', '01.2.0.tape', '0.2.0.tape', '1.2.01.tape', '1.02.0.tape', '#1@2.-1', '1.2.0.tape/path', 'hello']) assert.throws(() => parseCoordinate(value));
});
test('large IDs retain precision and uint256 overflow is rejected', () => {
  assert.equal(parseCoordinate('9007199254740993.2.0.tape').circuitId, 9007199254740993n);
  assert.throws(() => parseCoordinate(`${1n << 256n}.2.0.tape`));
});
