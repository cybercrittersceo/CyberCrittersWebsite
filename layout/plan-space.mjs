/* Turn room.json into an answer to "what will actually fit, where, and will
 * anyone see it".
 *
 * Domain note: the walled box is 7.8 x 7.8, but the FLOOR is the shell -
 * roughly x in [-3.9, 6.2], z in [-3.9, 6.0] - and only two walls exist
 * (wallBack at z=-3.9, wallLeft at x=-3.9). The +x / +z sides are open and
 * face the camera. An earlier pass gridded only the walled box and so missed
 * the whole camera-side apron.
 *
 * Projection is done offline from the camera matrices measure-room.mjs
 * recorded, so candidate spots can be tested without re-booting the room.
 *
 *   node tools/layout/plan-space.mjs room.json [--map] [--probe x,z,w,d,h]
 */
import { readFileSync } from 'node:fs';

const R = JSON.parse(readFileSync(process.argv[2] || 'tools/layout/room.json', 'utf-8'));
const { ROOM, TRACK, DRONE, ROVER, objects, camera } = R;

/* ---- floor domain: the shell, not the walled box ---- */
const SHELL = { x0: -ROOM.w / 2, x1: 6.20, z0: -ROOM.d / 2, z1: 6.00 };
const CELL = 0.20;
const NX = Math.round((SHELL.x1 - SHELL.x0) / CELL);
const NZ = Math.round((SHELL.z1 - SHELL.z0) / CELL);
const cx = (i) => SHELL.x0 + (i + 0.5) * CELL;
const cz = (j) => SHELL.z0 + (j + 0.5) * CELL;

const FREE_ABOVE = 1.35;     // above this is overhead, not floor
const ROVER_CLEAR = 0.32;
const SKIP = /^(scene_child_|floor|wall|shell|ceil|rafter|stringLights|room$)/;

/* ---- exact projection through the measured camera ---- */
const mul = (e, v) => {
  const [x, y, z, w] = v;
  return [
    e[0] * x + e[4] * y + e[8] * z + e[12] * w,
    e[1] * x + e[5] * y + e[9] * z + e[13] * w,
    e[2] * x + e[6] * y + e[10] * z + e[14] * w,
    e[3] * x + e[7] * y + e[11] * z + e[15] * w
  ];
};
function ndc(x, y, z) {
  const view = mul(camera.matrixWorldInverse, [x, y, z, 1]);
  const clip = mul(camera.projectionMatrix, view);
  if (clip[3] === 0) return null;
  return { x: clip[0] / clip[3], y: clip[1] / clip[3], z: clip[2] / clip[3], w: clip[3] };
}
/* screen footprint of a world box, in fractions of the frame */
function screenBox(b) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9, behind = 0, n = 0;
  for (const X of [b.x0, b.x1]) for (const Y of [b.y0, b.y1]) for (const Z of [b.z0, b.z1]) {
    const p = ndc(X, Y, Z); n++;
    if (!p || p.w <= 0) { behind++; continue; }
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
  }
  if (behind === n) return { onScreen: false, behind: true };
  const wFrac = (x1 - x0) / 2, hFrac = (y1 - y0) / 2;   // NDC spans 2 units
  const inside = x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1;
  const fully  = x0 >= -1 && x1 <= 1 && y0 >= -1 && y1 <= 1;
  /* How much of the prop's own screen rectangle survives the frame edges.
     Demanding full containment rejected every table in the room, which is
     wrong: real furniture is allowed to sit at the edge of a shot. What
     matters is whether enough of it is on screen to be recognizable. */
  const ox = Math.max(0, Math.min(x1, 1) - Math.max(x0, -1));
  const oy = Math.max(0, Math.min(y1, 1) - Math.max(y0, -1));
  const own = Math.max(1e-9, (x1 - x0) * (y1 - y0));
  const visibleFrac = (ox * oy) / own;
  return { onScreen: inside, fully, behindCorners: behind,
           wFrac, hFrac, visibleFrac, ndc: { x0, x1, y0, y1 } };
}

/* Not all occlusion is equal. Covering half a low floor plant is ordinary
   furnishing; covering half the electronics lab or the animal dome is not.
   CRITICAL is the camera's PROTECTED/PROTECTED_PROPS lists plus the pieces
   the brief names as must-preserve, and it gets a tight bound. Everything
   else is decoration and gets a loose one. */
const CRITICAL = new Set([
  'arcade', 'monitorMain', 'monitorSide', 'pcTower', 'keyboard', 'habitat', 'pod',
  'server', 'ArmChair_01', 'printer', 'fridge', 'boombox', 'Ottoman_01',
  'Television_01', 'feeder', 'modern_wooden_cabinet', 'CoffeeTable_01',
  'workshop', 'pinball', 'critter', 'plushie', 'wooden_bookshelf_worn',
  'battlestation', 'fireplace'
]);

/* ---- occlusion ----
   The camera is high at +x +z, so a prop at large x sits BETWEEN the lens and
   the room core and can hide it. Screen rectangles that overlap are compared
   by distance: whichever is nearer wins the pixels. Approximate (boxes, not
   meshes) but enough to catch a cabinet planted in front of the dome. */
const CAM = [camera.pos.x, camera.pos.y, camera.pos.z];
const distTo = (b) => {
  const cxm = (b.x0 + b.x1) / 2, cym = (b.y0 + b.y1) / 2, czm = (b.z0 + b.z1) / 2;
  return Math.hypot(cxm - CAM[0], cym - CAM[1], czm - CAM[2]);
};
const rectsOverlap = (a, b) => {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox <= 0 || oy <= 0) return 0;
  const own = Math.max(1e-9, (a.x1 - a.x0) * (a.y1 - a.y0));
  return (ox * oy) / own;
};
function occlusion(b) {
  const mine = screenBox(b);
  if (!mine.ndc) return { hides: [], hiddenBy: [] };
  const myD = distTo(b);
  const hides = [], hiddenBy = [];
  for (const [n, o] of Object.entries(objects)) {
    if (SKIP.test(n)) continue;
    if ((o.x1 - o.x0) * (o.z1 - o.z0) > 30) continue;
    const s = screenBox(o);
    if (!s.ndc || !s.onScreen) continue;
    const theirD = distTo(o);
    const ovMine = rectsOverlap(mine.ndc, s.ndc);      // fraction of ME covered
    const ovTheirs = rectsOverlap(s.ndc, mine.ndc);    // fraction of THEM covered
    if (theirD > myD && ovTheirs > 0.18) hides.push(n + ' ' + (ovTheirs * 100).toFixed(0) + '%');
    if (theirD < myD && ovMine > 0.18) hiddenBy.push(n + ' ' + (ovMine * 100).toFixed(0) + '%');
  }
  return { hides, hiddenBy };
}

/* ---- occupancy ---- */
const blocked = Array.from({ length: NZ }, () => new Array(NX).fill(''));
const mark = (i, j, c) => { if (i >= 0 && j >= 0 && i < NX && j < NZ && !blocked[j][i]) blocked[j][i] = c; };
let considered = 0;
for (const [name, b] of Object.entries(objects)) {
  if (SKIP.test(name)) continue;
  if (b.y0 > FREE_ABOVE) continue;
  if ((b.x1 - b.x0) * (b.z1 - b.z0) > 30) continue;
  considered++;
  const i0 = Math.floor((b.x0 - 0.05 - SHELL.x0) / CELL), i1 = Math.ceil((b.x1 + 0.05 - SHELL.x0) / CELL);
  const j0 = Math.floor((b.z0 - 0.05 - SHELL.z0) / CELL), j1 = Math.ceil((b.z1 + 0.05 - SHELL.z0) / CELL);
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) mark(i, j, name[0].toUpperCase());
}
for (const [rx, rz] of ROVER) {
  const i0 = Math.floor((rx - ROVER_CLEAR - SHELL.x0) / CELL), i1 = Math.ceil((rx + ROVER_CLEAR - SHELL.x0) / CELL);
  const j0 = Math.floor((rz - ROVER_CLEAR - SHELL.z0) / CELL), j1 = Math.ceil((rz + ROVER_CLEAR - SHELL.z0) / CELL);
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++)
    if (Math.hypot(cx(i) - rx, cz(j) - rz) < ROVER_CLEAR) mark(i, j, 'r');
}

/* ---- maximal free rectangles ---- */
const free = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && !blocked[j][i];
const cand = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  if (!free(i, j)) continue;
  let maxW = NX - i;
  for (let h = 1; j + h <= NZ; h++) {
    let w = 0; while (w < maxW && free(i + w, j + h - 1)) w++;
    maxW = Math.min(maxW, w);
    if (!maxW) break;
    cand.push({ i, j, w: maxW, h, area: maxW * h * CELL * CELL });
  }
}
cand.sort((a, b) => b.area - a.area);
const keep = [];
for (const r of cand) {
  if (keep.some(k => r.i >= k.i && r.j >= k.j && r.i + r.w <= k.i + k.w && r.j + r.h <= k.j + k.h)) continue;
  keep.push(r);
  if (keep.length >= 40) break;
}

/* ---- output ---- */
if (process.argv.includes('--map')) {
  console.log('FLOOR MAP  . free  letter=object  r=rover   x right, z down; camera at +x +z');
  let hdr = '      ';
  for (let i = 0; i < NX; i += 5) hdr += ('x' + cx(i).toFixed(1)).padEnd(5);
  console.log(hdr);
  for (let j = 0; j < NZ; j++) {
    let row = cz(j).toFixed(1).padStart(5) + ' ';
    for (let i = 0; i < NX; i++) row += blocked[j][i] || '.';
    console.log(row);
  }
}

const probe = process.argv.find(a => a.startsWith('--probe='));
if (probe) {
  /* x,z,w,d,h[,y0] - y0 lets a wall-mounted item be probed at its real
     height, which is the only way to tell whether it clears what stands in
     front of it. */
  const [x, z, w, d, h, y0 = 0] = probe.split('=')[1].split(',').map(Number);
  const b = { x0: x - w / 2, x1: x + w / 2, y0: y0, y1: y0 + h, z0: z - d / 2, z1: z + d / 2 };
  const s = screenBox(b);
  const hits = Object.entries(objects).filter(([n, o]) => !SKIP.test(n) &&
      (o.x1 - o.x0) * (o.z1 - o.z0) < 30 &&
      Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0) > 0.001 &&
      Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0) > 0.001 &&
      Math.min(b.z1, o.z1) - Math.max(b.z0, o.z0) > 0.001)
    .map(([n]) => n);
  console.log('PROBE ' + w + ' x ' + d + ' x ' + h + ' at (' + x + ', ' + z + ')  y ' +
              b.y0.toFixed(2) + '..' + b.y1.toFixed(2));
  console.log('  on screen: ' + (s.onScreen ? 'YES' : 'NO') + (s.fully ? ' (fully)' : ' (partly)') +
              '   frame share: ' + (s.wFrac * 100).toFixed(1) + '% wide x ' + (s.hFrac * 100).toFixed(1) + '% tall');
  console.log('  ndc x ' + s.ndc.x0.toFixed(2) + '..' + s.ndc.x1.toFixed(2) +
              '  y ' + s.ndc.y0.toFixed(2) + '..' + s.ndc.y1.toFixed(2));
  console.log('  collides with: ' + (hits.length ? hits.join(', ') : 'nothing'));
  const oc = occlusion(b);
  console.log('  would hide:    ' + (oc.hides.length ? oc.hides.join(', ') : 'nothing'));
  console.log('  hidden by:     ' + (oc.hiddenBy.length ? oc.hiddenBy.join(', ') : 'nothing'));
  process.exit(0);
}

/* ---- scan: where can a box of this size go and still read on screen? ----
   Answers the real question directly instead of probing guesses one by one.
   A spot qualifies only if the footprint is free, it hits nothing, and the
   whole box lands inside the frame. Sorted by how much of the frame it fills,
   because "recognizable from the normal camera view" means big enough to see. */
const scan = process.argv.find(a => a.startsWith('--scan='));
if (scan) {
  const [w, d, h] = scan.split('=')[1].split(',').map(Number);
  const mv = process.argv.find(a => a.startsWith('--minvis='));
  const MINVIS = mv ? Number(mv.split('=')[1]) : 0.92;
  const mh = process.argv.find(a => a.startsWith('--maxhide='));
  const MAXHIDE = mh ? Number(mh.split('=')[1]) : 0.55;
  const st = process.argv.find(a => a.startsWith('--strict='));
  const STRICT = st ? Number(st.split('=')[1]) : 0.20;
  const out = [];
  const collides = (b) => Object.entries(objects).some(([n, o]) => !SKIP.test(n) &&
      (o.x1 - o.x0) * (o.z1 - o.z0) < 30 &&
      Math.min(b.x1, o.x1) - Math.max(b.x0, o.x0) > 0.001 &&
      Math.min(b.y1, o.y1) - Math.max(b.y0, o.y0) > 0.001 &&
      Math.min(b.z1, o.z1) - Math.max(b.z0, o.z0) > 0.001);
  const footFree = (b) => {
    const i0 = Math.floor((b.x0 - SHELL.x0) / CELL), i1 = Math.ceil((b.x1 - SHELL.x0) / CELL);
    const j0 = Math.floor((b.z0 - SHELL.z0) / CELL), j1 = Math.ceil((b.z1 - SHELL.z0) / CELL);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) if (!free(i, j)) return false;
    return true;
  };
  for (let x = SHELL.x0 + w / 2; x <= SHELL.x1 - w / 2 + 1e-9; x += CELL)
    for (let z = SHELL.z0 + d / 2; z <= SHELL.z1 - d / 2 + 1e-9; z += CELL) {
      const b = { x0: x - w / 2, x1: x + w / 2, y0: 0, y1: h, z0: z - d / 2, z1: z + d / 2 };
      if (!footFree(b) || collides(b)) continue;
      const sc = screenBox(b);
      if (!sc.onScreen || sc.visibleFrac < MINVIS) continue;
      /* A spot is no good if it buries existing furniture or is itself
         buried. This is the check that ruled out the obvious-looking front
         placements, which would have sat on top of the electronics lab. */
      const oc = occlusion(b);
      const parse = (h) => ({ name: h.replace(/ \d+%$/, ''), f: Number(h.match(/(\d+)%$/)[1]) / 100 });
      const hides = oc.hides.map(parse), hid = oc.hiddenBy.map(parse);
      const worstCrit = Math.max(0, ...hides.filter(h => CRITICAL.has(h.name)).map(h => h.f));
      const worstDeco = Math.max(0, ...hides.filter(h => !CRITICAL.has(h.name)).map(h => h.f));
      const worstHid  = Math.max(0, ...hid.map(h => h.f));
      if (worstCrit > STRICT || worstDeco > MAXHIDE || worstHid > MAXHIDE) continue;
      const worstHide = Math.max(worstCrit, worstDeco);
      out.push({ x, z, area: sc.wFrac * sc.hFrac * sc.visibleFrac,
                 w: sc.wFrac, h: sc.hFrac, vis: sc.visibleFrac,
                 hide: worstHide, hid: worstHid, hides: oc.hides.join(',') });
    }
  out.sort((a, b) => b.area - a.area);
  console.log('SCAN ' + w + ' x ' + d + ' x ' + h + '  (>=' + (MINVIS * 100).toFixed(0) +
              '% on screen, critical<=' + (STRICT * 100).toFixed(0) +
              '%, decor<=' + (MAXHIDE * 100).toFixed(0) + '%) -> ' + out.length + ' spots');
  console.log('   centre          frame share       vis  hides  hidden');
  for (const o of out.slice(0, 14))
    console.log('  (' + o.x.toFixed(2).padStart(5) + ',' + o.z.toFixed(2).padStart(6) + ')    ' +
                (o.w * 100).toFixed(1).padStart(5) + '% x ' + (o.h * 100).toFixed(1).padStart(5) + '%  ' +
                (o.vis * 100).toFixed(0).padStart(4) + '% ' +
                (o.hide * 100).toFixed(0).padStart(5) + '% ' +
                (o.hid * 100).toFixed(0).padStart(6) + '%' +
                (o.hides ? '   [' + o.hides + ']' : ''));
  process.exit(0);
}

const freeCells = blocked.flat().filter(c => !c).length;
console.log('FLOOR DOMAIN x ' + SHELL.x0 + '..' + SHELL.x1 + '  z ' + SHELL.z0 + '..' + SHELL.z1 +
            '   (' + ((SHELL.x1 - SHELL.x0) * (SHELL.z1 - SHELL.z0)).toFixed(1) + ' m2)' +
            '   furniture: ' + considered);
console.log('free floor: ' + (freeCells * CELL * CELL).toFixed(1) + ' m2 (' +
            (100 * freeCells / (NX * NZ)).toFixed(0) + '%)\n');
console.log('FREE RECTANGLES >= 0.7m on both sides, with a 1.0m-tall box projected:');
console.log('   w  x   d     centre        on screen   frame share (w x h)');
for (const r of keep) {
  const w = r.w * CELL, d = r.h * CELL;
  if (w < 0.7 || d < 0.7) continue;
  const mx = SHELL.x0 + r.i * CELL + w / 2, mz = SHELL.z0 + r.j * CELL + d / 2;
  const s = screenBox({ x0: mx - w / 2, x1: mx + w / 2, y0: 0, y1: 1.0, z0: mz - d / 2, z1: mz + d / 2 });
  console.log('  ' + w.toFixed(2) + ' x ' + d.toFixed(2) + '   (' +
              mx.toFixed(2).padStart(5) + ',' + mz.toFixed(2).padStart(6) + ')   ' +
              (s.onScreen ? (s.fully ? 'fully    ' : 'partly   ') : 'NO       ') + '  ' +
              (s.wFrac * 100).toFixed(1) + '% x ' + (s.hFrac * 100).toFixed(1) + '%');
}
