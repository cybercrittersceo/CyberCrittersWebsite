/* Does the new furniture physically fit?
 *
 * The room was already full when the Luxury Arcade Lounge work started, and
 * the instruction was explicit: nothing new may clip, overlap or block what
 * is already there. tests/site-integration.test.mjs proves the wall fittings
 * EXIST and are wired up; this suite proves they do not COLLIDE.
 *
 * It is deliberately its own file. It needs one boot of the real 3D room and
 * nothing else, so it can be re-run on its own in a couple of minutes after
 * any change to a prop's position, instead of re-running the fourteen-test
 * integration suite.
 *
 * The three moving systems - ceiling train, drone, floor rover - are checked
 * against the constants in crib3d.js itself, read out of the source here. If
 * someone later widens the drone's oval or shifts the track, this test fails
 * rather than silently passing on numbers that have gone stale.
 *
 *   node tests/clearance.test.mjs
 */
import { launch, newPage } from './harness/cdp.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const BASE = process.env.BASE || 'http://localhost:8765';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const results = [];
let group = '';
function describe(n) { group = n; }
async function it(name, fn) {
  try { await fn(); results.push({ group, name, ok: true }); }
  catch (e) { results.push({ group, name, ok: false, err: e.message }); }
}
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const ge = (a, b, m) => { if (!(a >= b)) throw new Error(`${m || 'ge'}: expected >= ${b}, got ${a}`); };

/* ---------- the room's own numbers, straight out of crib3d.js ---------- */
const SRC = readFileSync(join(ROOT, 'crib3d.js'), 'utf-8');
function obj(name) {
  const m = SRC.match(new RegExp('const ' + name + '\\s*=\\s*\\{([^}]*)\\}'));
  if (!m) throw new Error('could not read ' + name + ' out of crib3d.js');
  const out = {};
  for (const [, k, v] of m[1].matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(-?\d+\.?\d*)/g)) out[k] = Number(v);
  return out;
}
const TRACK = obj('TRACK');
const DRONE = obj('DRONE_PATH');
const ROOM  = obj('ROOM');
const SHELL = obj('SHELL');
const ROVER = (() => {
  const m = SRC.match(/const ROVER_ROUTE\s*=\s*\[([\s\S]*?)\n\];/);
  if (!m) throw new Error('could not read ROVER_ROUTE out of crib3d.js');
  const pts = [...m[1].matchAll(/\[\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\]/g)]
    .map(([, x, z]) => ({ x: Number(x), z: Number(z) }));
  if (pts.length < 20) throw new Error('ROVER_ROUTE looks truncated: ' + pts.length + ' points');
  return pts;
})();

/* Half-sizes of the moving hardware, so clearance is measured against the
   whole vehicle rather than its centre line. */
const DRONE_HALF_W = 0.31;   // 0.62m airframe, per the note above DRONE_PATH
const DRONE_HALF_H = 0.05;
const TRAIN_HALF_W = 0.28;   // generous: the loco body is narrower
const ROVER_HALF_W = 0.22;
const ROVER_TOP    = 0.30;   // nothing on the rover reaches higher

/* The props this suite is about. Anything added to the room later should be
   listed here too. */
const NEW_PROPS = [
  // wall fittings
  'wallPad', 'wallArt',
  // gaming zone
  'poolTable', 'cybergpRig', 'foosball', 'hoopsCab', 'dartsWall', 'cinemaWall',
  // lounge / bar
  'miniBar', 'barGantry', 'barStool',
  // pet agility
  'petMat', 'agilityAFrame', 'agilityWeave', 'agilityTunnel', 'agilityLauncher',
  // displays
  'loungeDisplay', 'trophyTower', 'trophyShelf'
];

/* Pairs where one piece is MEANT to stand on the other's surface. Resting on
   a tabletop or a floor mat is not a collision - but burying a prop inside its
   host is, so the contact is still bounded: it may not sink more than 3cm.
   Matched in both directions, since which name comes first is an accident of
   iteration order. */
const RESTS_ON = {
  loungeDisplay: ['CoffeeTable_01'],
  // the agility equipment stands on the agility mat
  petMat: ['agilityAFrame', 'agilityWeave', 'agilityTunnel', 'agilityLauncher'],
  agilityAFrame: ['petMat'], agilityWeave: ['petMat'],
  agilityTunnel: ['petMat'], agilityLauncher: ['petMat']
};
const RESTS_MAX = 0.03;

let _close = null;
const teardown = async () => { if (_close) { const f = _close; _close = null; try { await f(); } catch {} } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { teardown().then(() => process.exit(130)); });

(async () => {
  const { browser, close } = await launch({ headless: true, width: 1280, height: 860 });
  _close = close;
  const page = await newPage(browser, { width: 1280, height: 860 });
  await page.goto(BASE + '/index.html');
  /* Booting the room means loading every GLTF and rendering through
     SwiftShader. On a loaded machine that genuinely takes minutes, so this
     deadline is long on purpose - a short one reports a slow laptop as a
     broken room. */
  await page.waitFor(() => window.crib3d && window.crib3d.ready,
                     { timeout: 420000, label: 'crib3d ready' })
    .catch(() => { throw new Error('the room did not finish booting in 7 minutes. It loads ' +
                                   'every model and renders in software here, so this is almost ' +
                                   'always machine load - re-run when the box is quieter.'); });

  /* This suite measures geometry, which does not move and does not need to be
     painted. Stop the render loop and shrink the viewport so the scene walk
     below is not queueing behind software-rendered frames. */
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const frozen = await page.eval(() => {
        if (!window.__realRaf) {
          window.__realRaf = window.requestAnimationFrame;
          window.requestAnimationFrame = function () { return 0; };
        }
        return window.requestAnimationFrame(() => {}) === 0;
      });
      if (frozen) { try { await page.setViewport({ width: 640, height: 480 }); } catch {} break; }
    } catch (e) { /* still busy */ }
    await new Promise(r => setTimeout(r, 2000));
  }

  /* World-space boxes for every registered object, computed in the page.
     THREE is not a window global (crib3d.js is a module), so Box3 is reached
     through a geometry's own boundingBox instance. */
  const boxes = await page.eval(() => {
    const out = {};
    window.crib3d.objects.forEach((o, name) => {
      o.updateWorldMatrix(true, true);
      let b = null;
      o.traverse((c) => {
        if (!c.isMesh || !c.geometry) return;
        if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
        if (!c.geometry.boundingBox) return;
        const w = c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld);
        if (!b) {
          b = { x0: w.min.x, y0: w.min.y, z0: w.min.z, x1: w.max.x, y1: w.max.y, z1: w.max.z };
        } else {
          b.x0 = Math.min(b.x0, w.min.x); b.y0 = Math.min(b.y0, w.min.y); b.z0 = Math.min(b.z0, w.min.z);
          b.x1 = Math.max(b.x1, w.max.x); b.y1 = Math.max(b.y1, w.max.y); b.z1 = Math.max(b.z1, w.max.z);
        }
      });
      if (b) out[name] = b;
    });
    return out;
  });

  const overlap = (a, b) => {
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
    return (ox > 0 && oy > 0 && oz > 0) ? Math.min(ox, oy, oz) : 0;
  };

  describe('clearance');

  await it('the room reported a box for each new prop', async () => {
    for (const n of NEW_PROPS) ok(boxes[n], 'no geometry found for ' + n);
  });

  /* Mesh-to-mesh overlap, with a group-box broad phase.
     Group bounding boxes are the wrong shape to collide against. `ceilingTrain`
     is a loop of track on thin posts, so its box is a slab covering most of the
     room and almost all of it air - against that box, every piece of furniture
     under the loop looked like a collision. The cinema wall and the basketball
     cabinet looked like they overlapped for the same reason: the cinema's box
     reaches down to its console shelf, the cabinet's reaches up to its marquee,
     and the two boxes cross in a corner where neither object has any geometry.
     So: use the group boxes only to decide which PAIRS are worth looking at,
     then compare the actual meshes. The work happens in the page; only hits
     come back.

     The mesh comparison is an ORIENTED box test, not an axis-aligned one, and
     that matters as soon as a prop is turned. Box3.applyMatrix4 transforms the
     eight corners and takes their axis-aligned bounds, so a thin shelf rotated
     108 degrees reports a world box far larger than the shelf - its own
     diagonal. When the bar counter was turned to face the room, that inflated
     box swallowed the tap tower standing 0.107m clear of it in front, and the
     suite called it a 0.028m collision. Nothing was touching. A separating-axis
     test on the real oriented boxes is exact for the box geometry these props
     are built from, so it removes that false positive without letting a real
     overlap through: SAT reports a hit whenever one exists. */
  const meshHits = await page.eval((newProps, restsOn, restsMax) => {
    /* An oriented box: world centre, three unit axes, three half-extents. */
    const obbOf = (c) => {
      const bb = c.geometry.boundingBox, m = c.matrixWorld.elements;
      const lc = [(bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2];
      const h = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2];
      const col = [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]];
      const axes = [], ext = [];
      for (let i = 0; i < 3; i++) {
        const L = Math.hypot(col[i][0], col[i][1], col[i][2]) || 1e-9;
        axes.push([col[i][0] / L, col[i][1] / L, col[i][2] / L]);
        ext.push(h[i] * L);
      }
      return { c: [m[0]*lc[0] + m[4]*lc[1] + m[8]*lc[2] + m[12],
                   m[1]*lc[0] + m[5]*lc[1] + m[9]*lc[2] + m[13],
                   m[2]*lc[0] + m[6]*lc[1] + m[10]*lc[2] + m[14]], u: axes, e: ext };
    };
    /* Separating-axis test. Returns the penetration depth, or 0 if any axis
       separates the two boxes. */
    const obbDepth = (A, B) => {
      const d = [B.c[0] - A.c[0], B.c[1] - A.c[1], B.c[2] - A.c[2]];
      const dot = (p, q) => p[0]*q[0] + p[1]*q[1] + p[2]*q[2];
      const axes = [];
      for (let i = 0; i < 3; i++) axes.push(A.u[i]);
      for (let i = 0; i < 3; i++) axes.push(B.u[i]);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const a = A.u[i], b = B.u[j];
        const x = [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
        const L = Math.hypot(x[0], x[1], x[2]);
        if (L > 1e-6) axes.push([x[0]/L, x[1]/L, x[2]/L]);
      }
      let least = Infinity;
      for (const ax of axes) {
        let rA = 0, rB = 0;
        for (let i = 0; i < 3; i++) rA += A.e[i] * Math.abs(dot(ax, A.u[i]));
        for (let i = 0; i < 3; i++) rB += B.e[i] * Math.abs(dot(ax, B.u[i]));
        const gap = (rA + rB) - Math.abs(dot(ax, d));
        if (gap <= 0) return 0;                    // this axis separates them
        if (gap < least) least = gap;
      }
      return least === Infinity ? 0 : least;
    };
    const meshBoxes = (o) => {
      o.updateWorldMatrix(true, true);
      const out = [];
      o.traverse((c) => {
        if (!c.isMesh || !c.geometry) return;
        if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
        if (!c.geometry.boundingBox) return;
        const w = c.geometry.boundingBox.clone().applyMatrix4(c.matrixWorld);
        out.push({ x0: w.min.x, y0: w.min.y, z0: w.min.z, x1: w.max.x, y1: w.max.y, z1: w.max.z,
                   obb: obbOf(c) });
      });
      return out;
    };
    const hull = (list) => {
      let b = null;
      for (const w of list) {
        if (!b) b = Object.assign({}, w);
        else {
          b.x0 = Math.min(b.x0, w.x0); b.y0 = Math.min(b.y0, w.y0); b.z0 = Math.min(b.z0, w.z0);
          b.x1 = Math.max(b.x1, w.x1); b.y1 = Math.max(b.y1, w.y1); b.z1 = Math.max(b.z1, w.z1);
        }
      }
      return b;
    };
    const ov = (a, b) => {
      const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
      const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      const oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
      return (ox > 0 && oy > 0 && oz > 0) ? Math.min(ox, oy, oz) : 0;
    };

    const parts = {}, gross = {};
    window.crib3d.objects.forEach((o, name) => {
      const list = meshBoxes(o);
      if (!list.length) return;
      parts[name] = list;
      gross[name] = hull(list);
    });

    const worst = {};
    for (const n of newProps) {
      if (!parts[n]) continue;
      for (const m of Object.keys(parts)) {
        if (m === n) continue;
        if (!ov(gross[n], gross[m])) continue;             // broad phase
        const rests = (restsOn[n] || []).indexOf(m) >= 0 || (restsOn[m] || []).indexOf(n) >= 0;
        const limit = rests ? restsMax : 0.001;
        let deepest = 0;
        for (const a of parts[n]) for (const b of parts[m]) {
          if (!ov(a, b)) continue;                 // cheap reject before the SAT
          const d = obbDepth(a.obb, b.obb);
          if (d > deepest) deepest = d;
        }
        if (deepest > limit) {
          const k = [n, m].sort().join('|');
          if (!worst[k] || deepest > worst[k].d)
            worst[k] = { n, m, d: deepest, rests, peer: newProps.indexOf(m) >= 0 };
        }
      }
    }
    return Object.values(worst);
  }, NEW_PROPS, RESTS_ON, RESTS_MAX);

  const describeHits = (list) => list.map(h => h.n + ' vs ' + h.m + ' by ' + h.d.toFixed(3) + 'm' +
                                               (h.rests ? ' (rests on it, max ' + RESTS_MAX + 'm)' : ''));

  await it('no new prop overlaps any existing object', async () => {
    const hits = meshHits.filter(h => !h.peer);
    ok(hits.length === 0, 'overlaps found: ' + describeHits(hits).join('; '));
  });

  await it('the new props do not overlap each other', async () => {
    const hits = meshHits.filter(h => h.peer);
    ok(hits.length === 0, 'overlaps found: ' + describeHits(hits).join('; '));
  });

  await it('nothing new stands on the floor, so the rover keeps its route', async () => {
    for (const n of NEW_PROPS) {
      const b = boxes[n];
      if (!b) continue;
      /* Either it is mounted clear above the rover, or it is nowhere near
         the route. Both are fine; standing in the route is not. */
      if (b.y0 > ROVER_TOP) continue;
      let near = Infinity;
      for (const p of ROVER) {
        const dx = Math.max(b.x0 - p.x, 0, p.x - b.x1);
        const dz = Math.max(b.z0 - p.z, 0, p.z - b.z1);
        near = Math.min(near, Math.hypot(dx, dz));
      }
      ge(near, ROVER_HALF_W, n + ' sits in the rover route (' + near.toFixed(2) + 'm from it)');
    }
  });

  await it('the ceiling train passes clear of every new prop', async () => {
    /* The train runs a rectangle at a fixed height. A prop is clear if it
       stops below the rail, or stands outside the rectangle's footprint. */
    const x0 = TRACK.x0 - TRAIN_HALF_W, x1 = TRACK.x1 + TRAIN_HALF_W;
    const z0 = TRACK.z0 - TRAIN_HALF_W, z1 = TRACK.z1 + TRAIN_HALF_W;
    for (const n of NEW_PROPS) {
      const b = boxes[n];
      if (!b) continue;
      const underRail = b.y1 < TRACK.y - 0.10;
      const outsideX = b.x1 < x0 || b.x0 > x1;
      const outsideZ = b.z1 < z0 || b.z0 > z1;
      ok(underRail || outsideX || outsideZ,
         n + ' reaches the track: y up to ' + b.y1.toFixed(2) + ' (rail ' + TRACK.y +
         '), x ' + b.x0.toFixed(2) + '..' + b.x1.toFixed(2) + ', z ' + b.z0.toFixed(2) + '..' + b.z1.toFixed(2));
    }
  });

  await it('the drone oval stays off every new prop', async () => {
    /* Sample the oval and measure the real gap, airframe included. */
    const yLo = DRONE.y - DRONE.bob - DRONE_HALF_H, yHi = DRONE.y + DRONE.bob + DRONE_HALF_H;
    const worst = [];
    for (const n of NEW_PROPS) {
      const b = boxes[n];
      if (!b) continue;
      if (b.y1 < yLo || b.y0 > yHi) continue;        // vertically clear, done
      let near = Infinity;
      for (let i = 0; i < 720; i++) {
        const a = (i / 720) * Math.PI * 2;
        const x = DRONE.cx + Math.cos(a) * DRONE.rx;
        const z = DRONE.cz + Math.sin(a) * DRONE.rz;
        const dx = Math.max(b.x0 - x, 0, x - b.x1);
        const dz = Math.max(b.z0 - z, 0, z - b.z1);
        near = Math.min(near, Math.hypot(dx, dz));
      }
      worst.push(n + ' ' + near.toFixed(2) + 'm');
      ge(near, DRONE_HALF_W, n + ' is inside the drone oval (' + near.toFixed(2) + 'm, needs ' + DRONE_HALF_W + 'm)');
    }
    if (worst.length) console.log('    drone gaps: ' + worst.join(', '));
  });

  await it('every new prop is inside the room shell', async () => {
    /* The walkable floor is the SHELL, not the 7.8 x 7.8 walled box: it runs
       out to SHELL.farX / SHELL.farZ in the two open directions, and there is
       a real wall only at x = -ROOM.w/2 and z = -ROOM.d/2. An earlier version
       of this check used the walled box on both axes, which would have called
       the entire right-hand floor "outside the room". */
    const x0 = -ROOM.w / 2 - 0.2, x1 = SHELL.farX + 0.2;
    const z0 = -ROOM.d / 2 - 0.2, z1 = SHELL.farZ + 0.2;
    for (const n of NEW_PROPS) {
      const b = boxes[n];
      if (!b) continue;
      ok(b.x0 >= x0 && b.x1 <= x1,
         n + ' is outside the floor in x: ' + b.x0.toFixed(2) + '..' + b.x1.toFixed(2) +
         ' (floor ' + x0.toFixed(2) + '..' + x1.toFixed(2) + ')');
      ok(b.z0 >= z0 && b.z1 <= z1,
         n + ' is outside the floor in z: ' + b.z0.toFixed(2) + '..' + b.z1.toFixed(2) +
         ' (floor ' + z0.toFixed(2) + '..' + z1.toFixed(2) + ')');
      ok(b.y1 <= SHELL.h, n + ' pokes through the ceiling (' + b.y1.toFixed(2) + ' > ' + SHELL.h + ')');
    }
  });

  await it('nothing new joined the camera-fitting lists', async () => {
    /* The fixed framing is built from PROTECTED + PROTECTED_PROPS. If a new
       prop were added to either, the camera would quietly pull back to fit
       it - which is exactly the "solve it by zooming out" this layout avoids. */
    const prot = SRC.match(/const PROTECTED\s*=\s*\[([\s\S]*?)\];/);
    const props = SRC.match(/const PROTECTED_PROPS\s*=\s*\[([\s\S]*?)\];/);
    ok(prot && props, 'could not read the camera-fitting lists out of crib3d.js');
    const listed = (prot[1] + props[1]).match(/'([^']+)'/g).map(s2 => s2.slice(1, -1));
    const added = NEW_PROPS.filter(n => listed.includes(n));
    ok(added.length === 0, 'these new props are in the camera-fitting lists: ' + added.join(', '));
  });

  /* ---- report ---- */
  let pass = 0, fail = 0, last = '';
  for (const r of results) {
    if (r.group !== last) { console.log('\n' + r.group); last = r.group; }
    if (r.ok) { pass++; console.log('  ok   ' + r.name); }
    else { fail++; console.log('  FAIL ' + r.name + '\n       ' + r.err); }
  }
  console.log('\nmeasured boxes:');
  for (const n of NEW_PROPS) {
    const b = boxes[n];
    if (b) console.log('  ' + n.padEnd(17) +
      ' x ' + b.x0.toFixed(2) + '..' + b.x1.toFixed(2) +
      '  y ' + b.y0.toFixed(2) + '..' + b.y1.toFixed(2) +
      '  z ' + b.z0.toFixed(2) + '..' + b.z1.toFixed(2));
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
  await teardown();
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error(e); await teardown(); process.exit(1); });
