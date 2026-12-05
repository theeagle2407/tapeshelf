import { createHash } from 'node:crypto';
import { readFile, readdir, lstat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const forbidden = /(^|\/)(\.env[^/]*|\.git|node_modules|\.DS_Store)(\/|$)|\.(?:pem|key|p12|pfx|zip|har|map)$/i;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function inventory(dir, prefix = '') {
  const entries = [];
  for (const name of (await readdir(dir)).sort()) {
    const path = join(dir, name), rel = prefix + name;
    const info = await lstat(path);
    if (info.isSymbolicLink() || forbidden.test(rel)) throw new Error(`Unexpected release path: ${rel}`);
    if (info.isDirectory()) entries.push(...await inventory(path, rel + '/'));
    else if (info.isFile()) entries.push({ path: rel, bytes: info.size, sha256: hash(await readFile(path)) });
    else throw new Error(`Unexpected file type: ${rel}`);
  }
  return entries;
}

export async function checkDist(projectRoot = root) {
  const dist = resolve(projectRoot, 'dist');
  const files = await inventory(dist);
  const paths = new Set(files.map(f => f.path));
  for (const required of ['index.html', '_headers']) {
    if (!paths.has(required)) throw new Error(`Missing ${required} in dist. Run npm run build.`);
  }
  const expectedHeaders = await readFile(resolve(projectRoot, 'public/_headers'), 'utf8');
  if (await readFile(join(dist, '_headers'), 'utf8') !== expectedHeaders) throw new Error('Deployed headers do not match public/_headers.');
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
  const styles = [...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css)["'][^>]*>/gi)].map(m => m[1]);
  if (!scripts.length || !styles.length) throw new Error('Built entrypoint is missing its script or stylesheet.');
  for (const asset of [...scripts, ...styles]) {
    if (!/^\.?\/assets\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(asset) || !paths.has(asset.replace(/^\.?\//, ''))) throw new Error(`Unexpected or missing build asset: ${asset}`);
  }
  if (files.some(f => f.path !== 'index.html' && f.path !== '_headers' && !/^assets\/[A-Za-z0-9_.-]+\.(?:js|css|svg|png|webp|woff2?)$/.test(f.path))) throw new Error('Unexpected file in dist; inspect before deployment.');
  return files;
}

async function main() {
  const files = await checkDist();
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  const lock = await readFile(join(root, 'package-lock.json'));
  console.log(`PASS: TapeShelf ${pkg.version} static artifact inventory (${files.length} files).`);
  console.log('PASS: Built entrypoint references existing local assets; security headers match.');
  console.log('Lockfile SHA-256:', hash(lock));
  for (const f of files) console.log(`${f.sha256}  ${f.path} (${f.bytes} bytes)`);
  console.log('This checks the local build inventory, not deployment parity, dependency advisories, or application security.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error('RELEASE CHECK FAILED:', error.message); process.exitCode = 1; });
}
