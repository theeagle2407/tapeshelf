import { getTelemetry, inspectAddress, resolveCoordinate, TAPEOUT, listSitePaths, verifySiteFile, compareEndpoints, makeReceipt } from '../src/lib/xlayer';

async function main() {
  console.log('TapeShelf — live mainnet read-only check');
  console.log(JSON.stringify(await getTelemetry(), null, 2));
  const factory = await inspectAddress(TAPEOUT.factory);
  if (factory.bytecodeSize === 0) throw new Error('Official TapeOut factory has no code at the observed block.');
  console.log('FACTORY:', JSON.stringify(factory, null, 2));
  const coordinate = process.argv[2] || '1.2.0.tape';
  const circuit = await resolveCoordinate(coordinate);
  console.log('CIRCUIT:', JSON.stringify(circuit, null, 2));
  const agreement = await compareEndpoints(circuit);
  console.log('RPC AGREEMENT:', JSON.stringify(agreement, null, 2));
  if (agreement.status === 'disagreement') throw new Error('RPC endpoints disagree at the pinned block.');
  if (circuit.opened && BigInt(circuit.fileCount) > 0n) {
    const paths = await listSitePaths(circuit);
    console.log('SITE PATHS:', JSON.stringify(paths));
    if (paths.length) {
      const result = await verifySiteFile(circuit, paths.includes('index.html') ? 'index.html' : paths[0]);
      console.log('FILE CHECK:', JSON.stringify(await makeReceipt(circuit, [result], agreement), null, 2));
      if (!result.matches) throw new Error('File does not match its recorded SHA-256.');
    }
  }
  console.log('PASS: live chain and TapeOut coordinate reads completed.');
}
main().catch(error => { console.error('CHECK FAILED:', error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
