/* Greedy placement for the Luxury Arcade Lounge attractions.
 *
 * Scanning one item at a time was not enough: four of them want the same
 * back-right corner, because that is the only place a TALL prop can stand
 * without covering something. This places them in priority order and marks
 * the floor as it goes, so later items see earlier ones.
 *
 * Each item may be tried in both rotations. A placement must:
 *   - sit on free floor (furniture, rover route and already-placed items out)
 *   - intersect nothing in 3D
 *   - be >= MINVIS of its own screen rectangle inside the frame
 *   - cover no CRITICAL object by more than its strict bound
 *   - cover no decorative object by more than its loose bound
 *   - not be buried itself
 * Score favours a big, fully-visible, low-occlusion result.
 *
 *   node tools/layout/allocate.mjs room.json
 */
import { readFileSync, writeFileSync } from 'node:fs';

const R = JSON.parse(readFileSync(process.argv[2] || 'tools/layout/room.json', 'utf-8'));
const { ROOM, ROVER, objects, camera } = R;

const SHELL = { x0: -ROOM.w / 2, x1: 6.20, z0: -ROOM.d / 2, z1: 6.00 };
const CELL = 0.20;
const NX = Math.round((SHELL.x1 - SHELL.x0) / CELL);
const NZ = Math.round((SHELL.z1 - SHELL.z0) / CELL);
const cx = (i) => SHELL.x0 + (i + 0.5) * CELL;
const cz = (j) => SHELL.z0 + (j + 0.5) * CELL;
const FREE_ABOVE = 1.35, ROVER_CLEAR = 0.32;
const SKIP = /^(scene_child_|floor|wall|shell|ceil|rafter|stringLights|room$)/;

const cmArg = process.argv.find(a => a.startsWith('--crit='));
const CRITMAX = cmArg ? Number(cmArg.split('=')[1]) : 0.20;

const CRITICAL = new Set([
  'arcade', 'monitorMain', 'monitorSide', 'pcTower', 'keyboard', 'habitat', 'pod',
  'server', 'ArmChair_01', 'printer', 'fridge', 'boombox', 'Ottoman_01',
  'Television_01', 'feeder', 'modern_wooden_cabinet', 'CoffeeTable_01',
  'workshop', 'pinball', 'critter', 'plushie', 'wooden_bookshelf_worn',
  'battlestation', 'fireplace'
]);

/* ---- projection ---- */
const mul = (e, v) => {
  const [x, y, z, w] = v;
  return [e[0]*x + e[4]*y + e[8]*z + e[12]*w, e[1]*x + e[5]*y + e[9]*z + e[13]*w,
          e[2]*x + e[6]*y + e[10]*z + e[14]*w, e[3]*x + e[7]*y + e[11]*z + e[15]*w];
};
function screenBox(b) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9, behind = 0, n = 0;
  for (const X of [b.x0, b.x1]) for (const Y of [b.y0, b.y1]) for (const Z of [b.z0, b.z1]) {
    const view = mul(camera.matrixWorldInverse, [X, Y, Z, 1]);
    const clip = mul(camera.projectionMatrix, view);
    n++;
    if (clip[3] <= 0) { behind++; continue; }
    const px = clip[0] / clip[3], py = clip[1] / clip[3];
    x0 = Math.min(x0, px); x1 = Math.max(x1, px);
    y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  if (behind === n) return null;
  const ox = Math.max(0, Math.min(x1, 1) - Math.max(x0, -1));
  const oy = Math.max(0, Math.min(y1, 1) - Math.max(y0, -1));
  const own = Math.max(1e-9, (x1 - x0) * (y1 - y0));
  return { x0, x1, y0, y1, wFrac: (x1 - x0) / 2, hFrac: (y1 - y0) / 2,
           onScreen: x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1, visibleFrac: (ox * oy) / own };
}
const CAM = [camera.pos.x, camera.pos.y, camera.pos.z];
const distTo = (b) => Math.hypot((b.x0 + b.x1) / 2 - CAM[0], (b.y0 + b.y1) / 2 - CAM[1], (b.z0 + b.z1) / 2 - CAM[2]);
const cover = (a, b) => {           // fraction of `a` covered by `b`
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox <= 0 || oy <= 0) return 0;
  return (ox * oy) / Math.max(1e-9, (a.x1 - a.x0) * (a.y1 - a.y0));
};
const hit3 = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.002 &&
                       Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.002 &&
                       Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.002;

/* ---- occupancy ---- */
const blocked = Array.from({ length: NZ }, () => new Array(NX).fill(false));
const furniture = [];
for (const [name, b] of Object.entries(objects)) {
  if (SKIP.test(name)) continue;
  if ((b.x1 - b.x0) * (b.z1 - b.z0) > 30) continue;
  furniture.push({ name, ...b });
  if (b.y0 > FREE_ABOVE) continue;
  const i0 = Math.floor((b.x0 - 0.05 - SHELL.x0) / CELL), i1 = Math.ceil((b.x1 + 0.05 - SHELL.x0) / CELL);
  const j0 = Math.floor((b.z0 - 0.05 - SHELL.z0) / CELL), j1 = Math.ceil((b.z1 + 0.05 - SHELL.z0) / CELL);
  for (let j = Math.max(0, j0); j < Math.min(NZ, j1); j++)
    for (let i = Math.max(0, i0); i < Math.min(NX, i1); i++) blocked[j][i] = true;
}
for (const [rx, rz] of ROVER)
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++)
    if (Math.hypot(cx(i) - rx, cz(j) - rz) < ROVER_CLEAR) blocked[j][i] = true;

/* ---- the attractions, most visually important first ---- */
/* Zones keep the result legible: the four cue-and-ball games together on the
   right, the bar beside the existing lounge, the agility props near the
   animals. A zone is a preference, not a cage - if nothing fits inside it the
   search widens to the whole floor and the report says which was used. */
const ZONES = {
  gaming: { x0: 3.90, x1: 6.20, z0: -3.90, z1: 2.60 },
  lounge: { x0: -3.90, x1: 0.60, z0: 4.10, z1: 6.00 },
  pets:   { x0: -3.90, x1: 2.20, z0: 1.60, z1: 6.00 },
  any:    { x0: -3.90, x1: 6.20, z0: -3.90, z1: 6.00 }
};

const ITEMS = [
  /* The cockpit is an arcade attraction, so it joins the gaming zone rather
     than competing with the bar for the lounge corner - which is what the
     first run did, leaving the bar homeless. */
  { id: 'poolTable',   w: 1.42, d: 0.86, h: 0.80, label: 'Pool table',              rot: true, zone: 'gaming' },
  { id: 'hoopsCab',    w: 0.92, d: 0.86, h: 1.95, label: 'Dual-hoop basketball',    rot: true, zone: 'gaming' },
  { id: 'racingSim',   w: 0.98, d: 1.42, h: 1.22, label: 'Cyber GP racing cockpit', rot: true, zone: 'gaming' },
  { id: 'foosTable',   w: 1.14, d: 0.70, h: 0.95, label: 'Foosball table',          rot: true, zone: 'gaming' },
  /* Counter height, not a 1.7m back-bar tower. At 1.72 the bar covered the
     coffee table and workshop by 56-90% from this camera; the bottle shelving
     goes on the wall behind it instead of stacking up into the shot. */
  { id: 'miniBar',     w: 1.45, d: 0.60, h: 1.10, label: 'Luxury mini-bar',         rot: true, zone: 'lounge' },
  { id: 'agilityRamp', w: 0.62, d: 0.70, h: 0.46, label: 'Agility A-frame',         rot: true, zone: 'pets'   },
  { id: 'agilityTube', w: 0.78, d: 0.46, h: 0.44, label: 'Agility tunnel',          rot: true, zone: 'pets'   },
  { id: 'agilityPoles',w: 0.74, d: 0.22, h: 0.70, label: 'Weave poles',             rot: true, zone: 'pets'   },
  { id: 'agilityKit',  w: 0.52, d: 0.40, h: 0.34, label: 'Ball launcher + toys',    rot: true, zone: 'pets'   }
];

const placed = [];
const report = [];
for (const it of ITEMS) {
  const forms = it.rot ? [[it.w, it.d, 0], [it.d, it.w, Math.PI / 2]] : [[it.w, it.d, 0]];
  let best = null; const misses = [];
  for (const zoneName of [it.zone || 'any', 'any']) {
    const Z = ZONES[zoneName];
    for (const [w, d, rotY] of forms) {
    for (let x = Math.max(SHELL.x0, Z.x0) + w / 2; x <= Math.min(SHELL.x1, Z.x1) - w / 2 + 1e-9; x += CELL) {
      for (let z = Math.max(SHELL.z0, Z.z0) + d / 2; z <= Math.min(SHELL.z1, Z.z1) - d / 2 + 1e-9; z += CELL) {
        const b = { x0: x - w / 2, x1: x + w / 2, y0: 0, y1: it.h, z0: z - d / 2, z1: z + d / 2 };
        /* footprint on free cells */
        let ok = true;
        const i0 = Math.floor((b.x0 - SHELL.x0) / CELL), i1 = Math.ceil((b.x1 - SHELL.x0) / CELL);
        const j0 = Math.floor((b.z0 - SHELL.z0) / CELL), j1 = Math.ceil((b.z1 - SHELL.z0) / CELL);
        for (let j = j0; j < j1 && ok; j++) for (let i = i0; i < i1 && ok; i++)
          if (i < 0 || j < 0 || i >= NX || j >= NZ || blocked[j][i]) ok = false;
        if (!ok) continue;
        if (furniture.some(f => hit3(b, f))) continue;
        if (placed.some(pp => hit3(b, pp.box))) continue;

        const s = screenBox(b);
        if (!s || !s.onScreen || s.visibleFrac < 0.90) continue;

        const myD = distTo(b);
        let crit = 0, deco = 0, hidden = 0;
        const notes = [];
        for (const f of furniture) {
          const fs = screenBox(f);
          if (!fs || !fs.onScreen) continue;
          const fd = distTo(f);
          if (fd > myD) {
            const c = cover(fs, s);
            if (c > 0.12) notes.push(f.name + ' ' + (c * 100).toFixed(0) + '%');
            if (CRITICAL.has(f.name)) crit = Math.max(crit, c); else deco = Math.max(deco, c);
          } else {
            const c = cover(s, fs);
            if (c > 0.12) notes.push('<' + f.name + ' ' + (c * 100).toFixed(0) + '%');
            hidden = Math.max(hidden, c);
          }
        }
        /* New props may overlap EACH OTHER more freely. Two tables in a games
           room partly in front of one another is how a games room looks; the
           20% bound that protects the user's own furniture would have
           scattered them across the floor instead of grouping them. */
        let peer = 0;
        for (const pp of placed) {
          const ps = screenBox(pp.box);
          if (!ps || !ps.onScreen) continue;
          if (distTo(pp.box) > myD) peer = Math.max(peer, cover(ps, s));
          else hidden = Math.max(hidden, cover(s, ps));
        }
        if (crit > CRITMAX || deco > 0.58 || peer > 0.42 || hidden > 0.34) {
          /* Record why, so a failure explains itself instead of leaving me to
             guess which bound was the binding one. */
          const why = crit > CRITMAX ? 'hides critical ' + (crit * 100).toFixed(0) + '%'
                    : deco > 0.58 ? 'hides decor ' + (deco * 100).toFixed(0) + '%'
                    : peer > 0.42 ? 'hides a new prop ' + (peer * 100).toFixed(0) + '%'
                    : 'itself ' + (hidden * 100).toFixed(0) + '% hidden';
          misses.push({ x, z, w, d, zone: zoneName, why,
                        score: s.wFrac * s.hFrac * s.visibleFrac });
          continue;
        }

        const score = s.wFrac * s.hFrac * s.visibleFrac * (1 - crit) * (1 - 0.5 * hidden);
        if (!best || score > best.score)
          best = { x, z, w, d, rotY, box: b, score, s, crit, deco, hidden, peer, zone: zoneName, notes };
      }
    }
    }
    if (best) break;                 // the preferred zone had room; stop there
  }
  if (best) {
    placed.push({ id: it.id, ...best });
    const i0 = Math.floor((best.box.x0 - SHELL.x0) / CELL), i1 = Math.ceil((best.box.x1 - SHELL.x0) / CELL);
    const j0 = Math.floor((best.box.z0 - SHELL.z0) / CELL), j1 = Math.ceil((best.box.z1 - SHELL.z0) / CELL);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++)
      if (i >= 0 && j >= 0 && i < NX && j < NZ) blocked[j][i] = true;
    report.push({ ...it, placed: true, x: +best.x.toFixed(2), z: +best.z.toFixed(2),
                  rotY: +best.rotY.toFixed(4), fw: best.w, fd: best.d,
                  frame: [+(best.s.wFrac * 100).toFixed(1), +(best.s.hFrac * 100).toFixed(1)],
                  visible: +(best.s.visibleFrac * 100).toFixed(0),
                  hidesCritical: +(best.crit * 100).toFixed(0),
                  hidesDecor: +(best.deco * 100).toFixed(0),
                  hiddenBy: +(best.hidden * 100).toFixed(0),
                  peer: +(best.peer * 100).toFixed(0), zone: best.zone, notes: best.notes });
  } else {
    misses.sort((a, b) => b.score - a.score);
    const near = misses.slice(0, 4).map(m =>
      '(' + m.x.toFixed(2) + ',' + m.z.toFixed(2) + ') ' + m.why);
    report.push({ ...it, placed: false, near });
  }
}

console.log('PLACEMENT PLAN  (camera at ' + CAM.map(v => v.toFixed(1)).join(', ') + ')\n');
for (const r of report) {
  if (!r.placed) {
    console.log('  ' + r.label.padEnd(28) + ' NO FIT at ' + r.w + ' x ' + r.d + ' x ' + r.h +
                (r.near && r.near.length ? '' : '   (no candidate even reached the occlusion test)'));
    (r.near || []).forEach(n => console.log('      near miss ' + n));
    continue;
  }
  console.log('  ' + r.label.padEnd(28) + '(' + r.x.toFixed(2).padStart(5) + ',' + r.z.toFixed(2).padStart(6) + ')  ' +
              r.fw.toFixed(2) + 'x' + r.fd.toFixed(2) + 'x' + r.h.toFixed(2) +
              (r.rotY ? '  rotY 90' : '        ') +
              '  frame ' + r.frame[0] + '%x' + r.frame[1] + '%  vis ' + r.visible + '%' +
              '  crit ' + r.hidesCritical + '% decor ' + r.hidesDecor + '% peer ' + r.peer +
              '% hidden ' + r.hiddenBy + '%  [' + r.zone + ']' +
              (r.notes && r.notes.length ? '\n' + ' '.repeat(32) + 'covers: ' + r.notes.join(', ') : ''));
}
writeFileSync((process.argv[2] || 'tools/layout/room.json').replace(/\.json$/, '-plan.json'),
              JSON.stringify(report, null, 1));
console.log('\nplan written alongside room.json');
