// Builds minified crib3d.min.js from readable crib3d.js (keeps crib3d.js untouched for collaborators).
// Usage: npm run build:crib3d
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'crib3d.js');
const OUT = path.join(ROOT, 'crib3d.min.js');
const INDEX = path.join(ROOT, 'index.html');

// Run esbuild directly via its JS API when available
const esbuild = await import('esbuild');
const res = await esbuild.build({
  entryPoints: [SRC],
  outfile: OUT,
  bundle: false,
  minify: true,
  format: 'esm',
  target: ['es2020'],
  legalComments: 'none',
  logLevel: 'info'
});

const srcSize = fs.statSync(SRC).size;
const minBuf = Buffer.from(fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'), 'utf8');
fs.writeFileSync(OUT, minBuf);
const minSize = minBuf.length;
const md5Hex = crypto.createHash('md5')
  .update(minBuf)
  .digest('hex').slice(0, 12);

let idx = fs.readFileSync(INDEX, 'utf8');
idx = idx.replace(/crib3d(?:\.min)?\.js\?v=[0-9a-f]{12}/g, `crib3d.min.js?v=${md5Hex}`);
fs.writeFileSync(INDEX, idx, 'utf8');
console.log(`Built crib3d.min.js: ${srcSize} B -> ${minSize} B (-${Math.round((1 - minSize / srcSize) * 100)}%) | ?v=${md5Hex}`);
