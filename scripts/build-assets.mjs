// Builds minified *.min.js and *.min.css from readable sources (keeps sources untouched for collaborators and tests).
// Usage: npm run build:assets
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const md5LF = (rel) => {
  const full = path.join(ROOT, rel);
  const raw = fs.readFileSync(full);
  const isText = /\.(js|mjs|css|html|json|svg)$/i.test(rel);
  const buf = isText ? Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : raw;
  return crypto.createHash('md5').update(buf).digest('hex').slice(0, 12);
};

// 1. Refresh leaf asset tokens inside source modules first (GLBs in meshy-critters.js, modules in crib3d.js/tour.js)
function refreshRefs(rel) {
  const full = path.join(ROOT, rel);
  let s = fs.readFileSync(full, 'utf8');
  let changed = 0;
  const next = s.replace(/((?:\.\/)?[A-Za-z0-9_./-]+\.(?:js|css|webp|jpg|png|mp3|glb))\?v=([0-9a-f]{12})/g, (m, ref, old) => {
    const clean = ref.replace(/^\.\//, '');
    if (!fs.existsSync(path.join(ROOT, clean))) return m;
    const tok = md5LF(clean);
    if (tok !== old) changed++;
    return `${ref}?v=${tok}`;
  });
  if (changed > 0) fs.writeFileSync(full, next, 'utf8');
  return changed;
}

refreshRefs('meshy-critters.js');
refreshRefs('tour.js');
refreshRefs('crib.css');
refreshRefs('attract3d.js');
refreshRefs('crib3d.js');

// 2. Minify JS & CSS bundles via esbuild (non-bundled, LF-normalized outputs)
const JS_TARGETS = [
  { src: 'crib3d.js', out: 'crib3d.min.js', format: 'esm' },
  { src: 'attract3d.js', out: 'attract3d.min.js', format: 'esm' },
  { src: 'sorry-mr-cody.js', out: 'sorry-mr-cody.min.js', format: 'esm' },
  { src: 'site.js', out: 'site.min.js', format: 'esm' },
  { src: 'crib.js', out: 'crib.min.js', format: undefined },
  { src: 'lounge.js', out: 'lounge.min.js', format: undefined },
  { src: 'pcos.js', out: 'pcos.min.js', format: undefined },
  { src: 'iggy-adventure.js', out: 'iggy-adventure.min.js', format: undefined },
  { src: 'critter-academy.js', out: 'critter-academy.min.js', format: undefined },
  { src: 'arcade.js', out: 'arcade.min.js', format: undefined },
  { src: 'legend-of-iggy.js', out: 'legend-of-iggy.min.js', format: undefined }
];

const CSS_TARGETS = [
  { src: 'crib.css', out: 'crib.min.css' },
  { src: 'pcos.css', out: 'pcos.min.css' },
  { src: 'styles.css', out: 'styles.min.css' },
  { src: 'inline-styles.css', out: 'inline-styles.min.css' }
];

const builtTokens = new Map();
let totalSrc = 0, totalMin = 0;

for (const t of JS_TARGETS) {
  const srcPath = path.join(ROOT, t.src);
  const outPath = path.join(ROOT, t.out);
  const opts = {
    entryPoints: [srcPath],
    outfile: outPath,
    bundle: false,
    minify: true,
    target: ['es2020'],
    legalComments: 'none',
    logLevel: 'silent'
  };
  if (t.format) opts.format = t.format;
  await esbuild.build(opts);
  const minBuf = Buffer.from(fs.readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n'), 'utf8');
  fs.writeFileSync(outPath, minBuf);
  const srcSize = fs.statSync(srcPath).size;
  totalSrc += srcSize; totalMin += minBuf.length;
  const tok = crypto.createHash('md5').update(minBuf).digest('hex').slice(0, 12);
  builtTokens.set(t.src, { out: t.out, tok });
  builtTokens.set(t.out, { out: t.out, tok });
  console.log(`  ${t.src} -> ${t.out}: ${srcSize} B -> ${minBuf.length} B (-${Math.round((1 - minBuf.length / srcSize) * 100)}%) | ?v=${tok}`);
}

for (const t of CSS_TARGETS) {
  const srcPath = path.join(ROOT, t.src);
  const outPath = path.join(ROOT, t.out);
  await esbuild.build({
    entryPoints: [srcPath],
    outfile: outPath,
    bundle: false,
    minify: true,
    loader: { '.css': 'css' },
    legalComments: 'none',
    logLevel: 'silent'
  });
  const minBuf = Buffer.from(fs.readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n'), 'utf8');
  fs.writeFileSync(outPath, minBuf);
  const srcSize = fs.statSync(srcPath).size;
  totalSrc += srcSize; totalMin += minBuf.length;
  const tok = crypto.createHash('md5').update(minBuf).digest('hex').slice(0, 12);
  builtTokens.set(t.src, { out: t.out, tok });
  builtTokens.set(t.out, { out: t.out, tok });
  console.log(`  ${t.src} -> ${t.out}: ${srcSize} B -> ${minBuf.length} B (-${Math.round((1 - minBuf.length / srcSize) * 100)}%) | ?v=${tok}`);
}

console.log(`TOTAL: ${totalSrc} B -> ${totalMin} B (-${Math.round((1 - totalMin / totalSrc) * 100)}%)`);

// 3. Point HTML pages at *.min.{js,css} and refresh ALL ?v= tokens across HTML
const htmls = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
for (const h of htmls) {
  const fp = path.join(ROOT, h);
  let s = fs.readFileSync(fp, 'utf8');
  const updated = s.replace(/(href|src)="((?:\.\/)?[A-Za-z0-9_./-]+\.(?:js|css|webp|jpg|png|mp3|glb))\?v=([0-9a-f]{12})"/g, (m, attr, ref, old) => {
    const clean = ref.replace(/^\.\//, '');
    if (builtTokens.has(clean)) {
      const b = builtTokens.get(clean);
      return `${attr}="${b.out}?v=${b.tok}"`;
    }
    if (!fs.existsSync(path.join(ROOT, clean))) return m;
    return `${attr}="${ref}?v=${md5LF(clean)}"`;
  });
  if (updated !== s) fs.writeFileSync(fp, updated, 'utf8');
}

// 4. Keep versioned asset tokens in sw.js PRECACHE_URLS synced with built bundles
const swPath = path.join(ROOT, 'sw.js');
if (fs.existsSync(swPath)) {
  const swOrig = fs.readFileSync(swPath, 'utf8');
  const swNext = swOrig.replace(/("\/([A-Za-z0-9_./-]+\.(?:js|css)))\?v=([0-9a-f]{12})"/g, (m, pre, clean) => {
    if (builtTokens.has(clean)) return `"/${builtTokens.get(clean).out}?v=${builtTokens.get(clean).tok}"`;
    if (!fs.existsSync(path.join(ROOT, clean))) return m;
    return `${pre}?v=${md5LF(clean)}"`;
  });
  if (swNext !== swOrig) fs.writeFileSync(swPath, swNext, 'utf8');
}
