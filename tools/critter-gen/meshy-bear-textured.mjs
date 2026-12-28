// Turns a TEXTURED, straight-standing Meshy bear into the site's rigged Bram-Core.
// Keeps Meshy's own fur and UVs (meshy-bear.mjs repaints a bare sculpt instead).
//   npm i --no-save meshoptimizer   (build-time only; also needs ffmpeg)
//   node tools/critter-gen/meshy-bear-textured.mjs <meshy.glb> models/critters/bramcore-meshy.glb
//   npm run build:assets            (refreshes the ?v= tokens and *.min.js)
// The joint and paint numbers below were measured off this one sculpt: units are
// "1.77 tall, paws at y 0, nose towards +z, body slid back 0.15".
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
const [, , src, out] = process.argv, TALL = 1.77, BACK = 0.15, TRIS = 30000, SZ = 2048;
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

// ---------- read
const file = fs.readFileSync(src), jl = file.readUInt32LE(12), gj = JSON.parse(file.subarray(20, 20 + jl)), bin = file.subarray(28 + jl);
const acc = i => {
  const a = gj.accessors[i], v = gj.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
  const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0);
  if (v.byteStride && v.byteStride !== k * T.BYTES_PER_ELEMENT) throw new Error('interleaved buffers are not supported');
  return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * k * T.BYTES_PER_ELEMENT));
};
const prim = gj.meshes[0].primitives[0], mat = gj.materials[prim.material];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bram-'));
const picture = (texture, size) => {
  const v = gj.bufferViews[gj.images[gj.textures[texture.index].source].bufferView], f = path.join(tmp, 'in' + texture.index);
  fs.writeFileSync(f, bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
  return execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-vf', `scale=${size}:${size}`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
};
let P = acc(prim.attributes.POSITION), Nn = acc(prim.attributes.NORMAL), UV = acc(prim.attributes.TEXCOORD_0), F = new Uint32Array(acc(prim.indices));
let lo = 9, hi = -9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); }
const S = TALL / (hi - lo); for (let i = 0; i < P.length; i += 3) { P[i] *= S; P[i + 1] = (P[i + 1] - lo) * S; P[i + 2] = P[i + 2] * S - BACK; }

// ---------- slim, keeping UV seams, and drop unused points
await MS.ready;
const [slim] = MS.simplify(F, P, 3, TRIS * 3, 0.01, []);
{ const m = new Map(), p = [], n = [], u = [];
  F = Uint32Array.from(slim, i => { if (!m.has(i)) { m.set(i, m.size); p.push(...P.subarray(3 * i, 3 * i + 3)); n.push(...Nn.subarray(3 * i, 3 * i + 3)); u.push(...UV.subarray(2 * i, 2 * i + 2)); } return m.get(i); });
  P = Float32Array.from(p); Nn = Float32Array.from(n); UV = Float32Array.from(u); }
const N = P.length / 3;

// ---------- joints. Names and order match the parts animateRig() drives.
const J = [['body', -1, 0, 0, 0], ['neck', 0, 0, 1.10, .10], ['head', 1, 0, 1.24, .42], ['jaw', 2, 0, 1.12, .74], ['ear0', 2, -.27, 1.60, .52], ['ear1', 2, .27, 1.60, .52]];
[[-.27, .68, .06], [.27, .68, .06], [-.27, .72, -.90], [.27, .72, -.90]].forEach(([x, y, z], i) => {
  const b = J.length, f = i < 2; J.push(['hip' + i, 0, x, y, z], ['knee' + i, b, x, .36, f ? .04 : -.99], ['paw' + i, b + 1, x, .13, f ? .08 : -1.05]); });
J.push(['tail', 0, 0, 1.06, -1.28]);
const id = Object.fromEntries(J.map((j, i) => [j[0], i]));

// ---------- weights, blended across the seams by welding points that touch
const weld = new Map(), W2 = new Int32Array(N);
for (let i = 0; i < N; i++) { const k = [0, 1, 2].map(a => Math.round(P[3 * i + a] * 1e5)).join(); if (!weld.has(k)) weld.set(k, weld.size); W2[i] = weld.get(k); }
const M = weld.size, at = new Float32Array(M * 3), A = Array.from({ length: M }, () => new Set());
for (let i = 0; i < N; i++) at.set(P.subarray(3 * i, 3 * i + 3), 3 * W2[i]);
for (let i = 0; i < F.length; i += 3) for (let k = 0; k < 3; k++) { const a = W2[F[i + k]], b = W2[F[i + (k + 1) % 3]]; if (a !== b) { A[a].add(b); A[b].add(a); } }
let W = Array.from({ length: M }, (_, i) => {
  const x = at[3 * i], y = at[3 * i + 1], z = at[3 * i + 2], ax = Math.abs(x), s = x < 0 ? 0 : 1, w = new Float32Array(J.length);
  const d = (z - .30) * .891 + (y - 1.20) * .454, hd = ss(.03, .20, d), nk = ss(-.36, -.06, d) * (1 - hd); let rest = 1 - hd - nk, h = hd;
  const er = hd * ss(.0, .09, (ax - .25) * .5 + (y - 1.60) * .86) * ss(.22, .32, z) * ss(.76, .68, z); w[id['ear' + s]] = er; h -= er;
  const jw = h * ss(1.122, 1.098, y) * ss(.74, .82, z) * ss(.24, .17, ax); w[id.jaw] = jw; w[id.head] = h - jw; w[id.neck] = nk;
  const tl = rest * ss(-1.27, -1.33, z) * ss(.85, .93, y) * ss(.16, .09, ax); w[id.tail] = tl; rest -= tl;
  const lg = rest * ss(.84, .46, y) * ss(.02, .13, ax);
  for (const [k, m] of [[s, ss(-.34, -.12, z)], [s + 2, ss(-.52, -.72, z)]]) {
    const l = lg * m, kn = ss(.46, .27, y), pw = ss(.20, .09, y);
    w[id['hip' + k]] = l * (1 - kn); w[id['knee' + k]] = l * kn * (1 - pw); w[id['paw' + k]] = l * kn * pw; rest -= l; }
  w[id.body] = Math.max(0, rest); return w; });
const jawKeep = W.map(w => w[id.jaw]);
for (let it = 0; it < 8; it++) W = W.map((w, i) => { const o = new Float32Array(w.length), n = A[i].size || 1; for (const v of A[i]) for (let k = 0; k < o.length; k++) o[k] += W[v][k] / n; for (let k = 0; k < o.length; k++) o[k] = (o[k] + w[k]) / 2; return o; });
// the lips must part, not stretch: put the jaw's crisp edge back
W.forEach((w, i) => { const was = w[id.jaw], want = mix(was, jawKeep[i], .8); w[id.head] = Math.max(0, w[id.head] + was - want); w[id.jaw] = want; });

// ---------- paint over Meshy's fur: sockets for the site's eyes, and the flank circuits
const col = Buffer.from(picture(mat.pbrMetallicRoughness.baseColorTexture, SZ)), emi = Buffer.alloc(SZ * SZ * 3), own = new Uint8Array(SZ * SZ);
const GOLD = [255, 194, 77], LIME = [57, 255, 20], SEAM = [20, 14, 10], SOCKET = [46, 27, 16];
const HUB = [-.50, 1.02], PORT = [-.26, .94];
const LINES = [[GOLD, .0105, [HUB, [-.42, 1.10], [-.16, 1.10], [-.07, 1.18]]], [GOLD, .0095, [[-.47, 1.05], [-.47, 1.13], [-.40, 1.21], [-.30, 1.21]]], [GOLD, .0105, [HUB, [-.58, 1.10], [-.70, 1.10], [-.78, 1.18]]],
  [LIME, .0105, [HUB, [-.80, 1.02]]], [LIME, .0105, [HUB, [-.42, .94], PORT, [-.18, 1.01], [-.03, 1.01]]], [LIME, .009, [[-.64, 1.02], [-.70, .94], [-.70, .82]]],
  [GOLD, .0095, [PORT, [-.34, .85], [-.47, .85]]], [LIME, .009, [[-.50, .93], [-.57, .86], [-.57, .77]]]];
const seg = (p, q, x, y) => { const a = q[0] - p[0], b = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * a + (y - p[1]) * b) / (a * a + b * b))); return Math.hypot(x - p[0] - t * a, y - p[1] - t * b); };
const hex = (c, x, y) => { x = Math.abs(x - c[0]); y = Math.abs(y - c[1]); return Math.max(x * .866 + y * .5, y); };
const circuit = (z, y) => { let best = { k: 0, dark: 0, glow: 0, c: GOLD };
  const put = (d, w, c) => { const k = ss(w + .002, w - .002, d), glow = .22 * Math.exp(-((d / (w * 3)) ** 2)); best.dark = Math.max(best.dark, ss(w + .011, w + .004, d)); if (k + glow > best.k + best.glow) { best.k = k; best.glow = glow; best.c = c; } };
  for (const [c, w, p] of LINES) { for (let i = 1; i < p.length; i++) put(seg(p[i - 1], p[i], z, y), w, c);
    for (const e of [p[0], p.at(-1)]) if (e !== HUB && e !== PORT) put(Math.abs(Math.hypot(z - e[0], y - e[1]) - .017), .007, c); }
  put(Math.abs(hex(HUB, z, y) - .034), .010, GOLD); put(Math.abs(hex(PORT, z, y) - .025), .008, LIME); return best; };
const paint = (o, p, n) => {
  const [x, y, z] = p, ax = Math.abs(x), c = [col[3 * o], col[3 * o + 1], col[3 * o + 2]];
  if (z > .7) { const k = ss(.088, .058, Math.hypot(ax - .135, (y - 1.37) * 1.05)); for (let i = 0; i < 3; i++) c[i] = mix(c[i], SOCKET[i], k); }
  let e = [0, 0, 0];
  const m = ss(.35, .55, Math.abs(n[0])) * ss(.2, .3, ax);
  if (m > 0 && z > -.9 && z < .06 && y > .7 && y < 1.3) { const q = circuit(z, y); for (let i = 0; i < 3; i++) { c[i] = mix(mix(c[i], SEAM[i], q.dark * .85 * m), q.c[i], q.k * m); e[i] = q.c[i] * Math.min(1, q.k + q.glow) * m; } }
  // Meshy's own thin gold lines on the chest and forelegs light up too
  else if (z > -.15 && y < 1.12 && y > .15) { const [r, g, b] = c, k = ss(.70, .82, g / (r + 1)) * ss(.62, .50, b / (r + 1)) * ss(80, 130, r); e = GOLD.map(v => v * k * .85); }
  for (let i = 0; i < 3; i++) { col[3 * o + i] = Math.round(c[i]); emi[3 * o + i] = Math.round(e[i]); }
};
for (let t = 0; t < F.length; t += 3) {
  const I = [F[t], F[t + 1], F[t + 2]], U = I.map(i => [UV[2 * i] * SZ, UV[2 * i + 1] * SZ]), D = (U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (U[1][1] - U[0][1]); if (Math.abs(D) < 1e-7) continue;
  const X = U.map(u => u[0]), Y = U.map(u => u[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...Y)) - 2); y < Math.min(SZ, Math.max(...Y) + 2); y++) for (let x = Math.max(0, Math.floor(Math.min(...X)) - 2); x < Math.min(SZ, Math.max(...X) + 2); x++) {
    const o = y * SZ + x; if (own[o]) continue; const dx = x + .5 - U[0][0], dy = y + .5 - U[0][1];
    const b = (dx * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * dy) / D, g = ((U[1][0] - U[0][0]) * dy - dx * (U[1][1] - U[0][1])) / D, w = [1 - b - g, b, g]; if (Math.min(...w) < -.02) continue;
    own[o] = 1; const p = [0, 0, 0], n = [0, 0, 0]; I.forEach((i, q) => { for (let k = 0; k < 3; k++) { p[k] += w[q] * P[3 * i + k]; n[k] += w[q] * Nn[3 * i + k]; } }); paint(o, p, n);
  } }
// bleed two texels past each chart so seams stay clean when the picture shrinks
for (let r = 1; r < 3; r++) for (let o = SZ; o < SZ * (SZ - 1); o++) if (!own[o]) for (const d of [1, -1, SZ, -SZ]) if (own[o + d] && own[o + d] <= r) { own[o] = r + 1; for (let k = 0; k < 3; k++) { col[3 * o + k] = col[3 * (o + d) + k]; emi[3 * o + k] = emi[3 * (o + d) + k]; } break; }
const jpg = (buf, from, to, q) => execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${from}x${from}`, '-i', '-', '-vf', `scale=${to}:${to}`, '-q:v', String(q), '-f', 'mjpeg', '-'], { input: buf, maxBuffer: 1 << 28 });
const pics = [jpg(col, SZ, SZ, 4), jpg(emi, SZ, 1024, 3), jpg(picture(mat.normalTexture, 1024), 1024, 1024, 3)];
fs.rmSync(tmp, { recursive: true });

// ---------- write GLB
const jo = new Uint8Array(N * 4), we = new Uint8Array(N * 4), nor = new Int8Array(N * 4);
for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) nor[4 * i + k] = Math.round(127 * Nn[3 * i + k]);
  const t = [...W[W2[i]]].map((w, k) => [w, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = t.reduce((a, b) => a + b[0], 0); let r = 255;
  t.forEach(([w, k], q) => { const v = Math.floor(255 * w / s); jo[4 * i + q] = v ? k : 0; we[4 * i + q] = v; r -= v; }); we[4 * i] += r; }
const ibm = new Float32Array(J.flatMap(([, , x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1]));
const bv = [], bufs = []; let off = 0;
const add = (b, target, byteStride) => { b = Buffer.isBuffer(b) ? b : Buffer.from(b.buffer, b.byteOffset, b.byteLength); const pad = (4 - b.length % 4) % 4; bv.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}), ...(byteStride ? { byteStride } : {}) }); bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; return bv.length - 1; };
const mm = [[9, 9, 9], [-9, -9, -9]]; P.forEach((v, i) => { mm[0][i % 3] = Math.min(mm[0][i % 3], v); mm[1][i % 3] = Math.max(mm[1][i % 3], v); });
const idx = N < 65536 ? new Uint16Array(F) : F;
const accessors = [{ bufferView: add(P, 34962), componentType: 5126, count: N, type: 'VEC3', min: mm[0], max: mm[1] }, { bufferView: add(nor, 34962, 4), componentType: 5120, normalized: true, count: N, type: 'VEC3' }, { bufferView: add(UV, 34962), componentType: 5126, count: N, type: 'VEC2' },
  { bufferView: add(jo, 34962), componentType: 5121, count: N, type: 'VEC4' }, { bufferView: add(we, 34962), componentType: 5121, normalized: true, count: N, type: 'VEC4' }, { bufferView: add(idx, 34963), componentType: N < 65536 ? 5123 : 5125, count: F.length, type: 'SCALAR' }, { bufferView: add(ibm), componentType: 5126, count: J.length, type: 'MAT4' }];
const nodes = J.map(([name, pa, x, y, z], i) => { const q = pa < 0 ? [0, 0, 0] : J[pa].slice(2), c = J.flatMap((j, m) => j[1] === i ? [m] : []); return { name, translation: [x - q[0], y - q[1], z - q[2]], ...(c.length ? { children: c } : {}) }; });
nodes.push({ name: 'BramCore', mesh: 0, skin: 0 });
const doc = { asset: { version: '2.0', generator: 'CyberCritters meshy-bear-textured' }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0, nodes.length - 1] }], nodes,
  skins: [{ joints: J.map((_, i) => i), inverseBindMatrices: 6, skeleton: 0 }], meshes: [{ name: 'BramCore', primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2, JOINTS_0: 3, WEIGHTS_0: 4 }, indices: 5, material: 0 }] }],
  materials: [{ name: 'BramCoat', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: .8 }, emissiveTexture: { index: 1 }, emissiveFactor: [1, 1, 1], normalTexture: { index: 2 } }],
  textures: pics.map((_, source) => ({ source, sampler: 0 })), samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images: pics.map(p => ({ bufferView: add(p), mimeType: 'image/jpeg' })), accessors, bufferViews: bv, buffers: [{ byteLength: off }] };
let js = Buffer.from(JSON.stringify(doc)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]);
const body = Buffer.concat(bufs), head = Buffer.alloc(20), bh = Buffer.alloc(8);
head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + body.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); bh.writeUInt32LE(body.length, 0); bh.write('BIN\0', 4);
fs.writeFileSync(out, Buffer.concat([head, js, bh, body]));
console.log({ tris: F.length / 3, verts: N, joints: J.length, KB: (28 + js.length + body.length) >> 10, picturesKB: pics.map(p => p.length >> 10) });
