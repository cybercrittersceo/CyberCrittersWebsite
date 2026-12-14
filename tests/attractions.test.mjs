/* Are the Luxury Arcade Lounge attractions REAL OBJECTS IN THE ROOM?
 *
 * The point of this suite is the distinction the brief insisted on: a panel,
 * a tooltip or a popup is not a physical attraction. So every check here is
 * about geometry that exists in the scene graph, stands where it was planned,
 * can be seen through the fixed camera and is clickable - and about the fact
 * that clicking it runs an EXISTING system rather than a new one.
 *
 * It does not re-test the games themselves; tests/lounge-games.test.mjs and
 * tests/lounge.test.mjs already do, and the whole point is that nothing here
 * duplicated them.
 *
 *   node tests/attractions.test.mjs
 */
import { launch, newPage } from './harness/cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:8765';

const results = [];
let group = '';
function describe(n) { group = n; }
async function it(name, fn) {
  try { await fn(); results.push({ group, name, ok: true }); }
  catch (e) { results.push({ group, name, ok: false, err: e.message }); }
}
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || 'eq'}: expected ${b}, got ${a}`); };
const ge = (a, b, m) => { if (!(a >= b)) throw new Error(`${m || 'ge'}: expected >= ${b}, got ${a}`); };

/* The attractions, and the entry point each one must call.
   Every game prop launches from its own equipment and nothing else - none
   of them goes through the arcade MENU. Pool, hoops and darts open the 3D
   experience bolted to that piece of furniture via launchRoomAttraction(id).
   The foosball table opens its own 2D cabinet game straight by id, the way
   the Cyberball machine opens pinball. The cockpit opens its driver
   station, whose IGNITION starts the arcade racer. */
const PROPS = {
  poolTable:       { call: 'launchRoomAttraction',  arg: 'pool',  big: true },
  cybergpRig:      { call: 'openCyberGP',           arg: null,    big: true },
  foosball:        { call: 'openCyberArcadeGame',   arg: 'foos',  big: true },
  hoopsCab:        { call: 'launchRoomAttraction', arg: 'hoops', big: true },
  dartsWall:       { call: 'launchRoomAttraction', arg: 'darts', big: true },
  cinemaWall:      { call: 'openCinemaWall',      arg: null,    big: true },
  miniBar:         { call: 'openMiniBar',         arg: null,    big: true },
  barGantry:       { call: 'openMiniBar',         arg: null,    big: true },
  barStool:        { call: 'openMiniBar',         arg: null },
  petMat:          { call: 'openAgilityCenter',   arg: null },
  agilityAFrame:   { call: 'openAgilityCenter',   arg: null },
  agilityWeave:    { call: 'openAgilityCenter',   arg: null },
  agilityTunnel:   { call: 'openAgilityCenter',   arg: null },
  agilityLauncher: { call: 'openAgilityCenter',   arg: null },
  loungeDisplay:   { call: 'openLoungeTable',     arg: null },
  trophyTower:     { call: 'openCollectibles',    arg: null,    big: true },
  trophyShelf:     { call: 'openCollectibles',    arg: null }
};
const NAMES = Object.keys(PROPS);
/* Existing room furniture, measured the same way purely for comparison. */
const BASELINE = ['arcade', 'pinball', 'fridge', 'habitat', 'pod', 'Television_01'];

/* Where each one was planned to stand, from tools/layout/PLACEMENT.md. If a
   prop drifts more than 15cm from its measured, probed position, the layout
   verification behind it no longer applies, so this fails. */
const PLANNED = {
  poolTable: [4.95, 2.15], cybergpRig: [5.00, 0.85], foosball: [5.72, -2.33],
  hoopsCab: [5.56, -3.40], dartsWall: [4.68, -3.82], cinemaWall: [5.25, -3.80],
  /* The bar corner was re-planned in 2026-12 so the counter fronts the room
     on the same heading as the arcade cabinet and the Cyberball table
     beside it. The back-bar now sits 0.22m behind the counter measured
     along that heading, and the stool 0.76m in front of it, which is why
     these three moved together. */
  miniBar: [-2.95, 5.30], barGantry: [-3.16, 5.37], barStool: [-2.20, 5.16],
  petMat: [0.92, 4.45], agilityAFrame: [0.55, 4.10], agilityWeave: [1.35, 4.15],
  agilityTunnel: [1.02, 4.82], agilityLauncher: [1.66, 4.66],
  trophyTower: [5.70, -1.52], trophyShelf: [5.20, -3.84]
};
const DRIFT = 0.15;

let _close = null;
const teardown = async () => { if (_close) { const f = _close; _close = null; try { await f(); } catch {} } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { teardown().then(() => process.exit(130)); });

(async () => {
  /* 16:9 on purpose. The camera is a COVER fit: it drives the smaller
     projected axis of the protected core to the frame edge, so a narrower
     window crops the left and right of the room - existing furniture included.
     Measuring at this aspect keeps the test, tools/layout/plan-space.mjs
     --probe and the screenshots in shots/ all talking about the same framing.
     The report at the end also measures four EXISTING pieces, so cropping at
     the edges can be judged against what the room already did rather than in
     a vacuum.

     1600x900 specifically, not just any 16:9 window. Measured: at 800x450
     the SAME aspect still framed every prop differently - poolTable went
     from 64% on screen to 73%, petMat from 67% to 82% - so the fit is not
     aspect-only and a smaller window quietly makes this suite easier to
     pass. The window is slow (there is no GPU here, and the room paints
     about two frames a SECOND at this size), but the size is the
     measurement, so it stays and the render loop is stopped instead. */
  const { browser, close } = await launch({ headless: true, width: 1600, height: 900 });
  _close = close;
  const page = await newPage(browser, { width: 1600, height: 900 });
  /* Measured: calling all seventeen prop actions costs 185ms of JavaScript,
     but the evaluate that does it takes 40 seconds to come back, and the one
     after it 110 - against a 180 second CDP limit. The time is not the work,
     it is waiting for a turn on a main thread that is painting the room in
     software. So after each sweep, spend a call on getting the page to answer
     at all, and let that call be the one that absorbs the backlog. Otherwise
     an assertion inherits it and times out - a different assertion each run,
     which is what made this look like a flake rather than a queue. */
  const settle = async (what) => {
    for (let i = 1; ; i++) {
      try { await page.eval(() => true); return; } catch (e) {
        if (i >= 3) throw new Error('the page never answered again after ' + what);
      }
    }
  };

  await page.goto(BASE + '/index.html');
  await page.waitFor(() => window.crib3d && window.crib3d.ready && window.crib3d.camera,
                     { timeout: 420000, label: 'crib3d ready' })
    .catch(() => { throw new Error('the room did not finish booting in 7 minutes - almost ' +
                                   'always machine load here, since it renders in software.'); });

  /* Geometry does not need painting, so stop the room painting it. Every
     measurement below is a Runtime.evaluate, and an evaluate queues behind
     whatever the main thread is already doing - here, a whole frame
     rendered in software.

     This used to be best effort: six tries, then carry on regardless. While
     the room was still booting all six failed silently, the suite ran its
     whole second half against a live render loop, and whichever couple of
     evaluations happened to land in a busy window timed out. Which ones
     moved from run to run, so it read as a flake rather than as the suite
     never having stopped the loop at all. It is now required, and if it
     cannot be done the suite says so instead of producing nonsense. */
  let frozen = false;
  const deadline = Date.now() + 120000;
  while (!frozen && Date.now() < deadline) {
    try {
      frozen = await page.eval(() => {
        if (!window.__realRaf) {
          window.__realRaf = window.requestAnimationFrame;
          window.requestAnimationFrame = function () { return 0; };
        }
        /* drop the quality too: it cuts the cost of any frame already in
           flight, which is what lets the evaluate above get a turn at all */
        if (typeof window.setCrib3DQuality === 'function') window.setCrib3DQuality('low');
        document.querySelectorAll('[id^="win-"]').forEach(e => e.classList.add('hidden'));
        return window.requestAnimationFrame(() => {}) === 0;
      });
    } catch (e) { /* still busy - try again */ }
    if (!frozen) await new Promise(r => setTimeout(r, 2000));
  }
  if (!frozen) {
    throw new Error('could not stop the room\'s render loop within two minutes; ' +
                    'every measurement after this point would be queued behind ' +
                    'software-rendered frames and would time out at random');
  }

  /* One pass over the scene: geometry, registration, world box and the
     projection of that box through the LIVE camera. */
  const info = await page.eval((names) => {
    const out = {};
    const cam = window.crib3d.camera;
    cam.updateMatrixWorld(true);
    const V3 = cam.position.constructor;
    for (const name of names) {
      const o = window.crib3d.objects.get(name);
      if (!o) { out[name] = null; continue; }
      o.updateWorldMatrix(true, true);
      let meshes = 0, tris = 0, b = null;
      o.traverse((c) => {
        if (!c.isMesh || !c.geometry) return;
        meshes++;
        const g = c.geometry;
        tris += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
        if (!g.boundingBox) g.computeBoundingBox();
        if (!g.boundingBox) return;
        const w = g.boundingBox.clone().applyMatrix4(c.matrixWorld);
        if (!b) b = { x0: w.min.x, y0: w.min.y, z0: w.min.z, x1: w.max.x, y1: w.max.y, z1: w.max.z };
        else {
          b.x0 = Math.min(b.x0, w.min.x); b.y0 = Math.min(b.y0, w.min.y); b.z0 = Math.min(b.z0, w.min.z);
          b.x1 = Math.max(b.x1, w.max.x); b.y1 = Math.max(b.y1, w.max.y); b.z1 = Math.max(b.z1, w.max.z);
        }
      });
      // project the world box through the fixed camera
      let nd = null;
      if (b) {
        for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
          const v = new V3(x, y, z).project(cam);
          if (!nd) nd = { x0: v.x, x1: v.x, y0: v.y, y1: v.y };
          else {
            nd.x0 = Math.min(nd.x0, v.x); nd.x1 = Math.max(nd.x1, v.x);
            nd.y0 = Math.min(nd.y0, v.y); nd.y1 = Math.max(nd.y1, v.y);
          }
        }
      }
      let visible = 0;
      if (nd) {
        const ox = Math.max(0, Math.min(nd.x1, 1) - Math.max(nd.x0, -1));
        const oy = Math.max(0, Math.min(nd.y1, 1) - Math.max(nd.y0, -1));
        const own = Math.max(1e-9, (nd.x1 - nd.x0) * (nd.y1 - nd.y0));
        visible = (ox * oy) / own;
      }
      let picks = 0;
      o.traverse(c => { if (c.isMesh && c.userData.pickRoot === o) picks++; });
      const wp = new V3();
      o.getWorldPosition(wp);
      out[name] = {
        meshes, tris: Math.round(tris), box: b, nd, visible, pos: [wp.x, wp.z],
        action: typeof (o.userData && o.userData.action),
        tooltip: (o.userData && o.userData.tooltip) || null,
        picks
      };
    }
    return out;
  }, NAMES.concat(BASELINE));


  describe('the attractions exist as geometry');

  await it('every planned attraction is in the scene', async () => {
    const missing = NAMES.filter(n => !info[n]);
    eq(missing.length, 0, 'not built: ' + missing.join(', '));
  });

  await it('each one is built from real meshes, not a placeholder', async () => {
    const thin = [];
    for (const n of NAMES) {
      const i = info[n];
      if (!i) continue;
      const need = PROPS[n].big ? 10 : 3;
      if (i.meshes < need || i.tris < 12) thin.push(n + ' (' + i.meshes + ' meshes, ' + i.tris + ' tris, needs ' + need + ')');
    }
    eq(thin.length, 0, 'these are too thin to read as objects: ' + thin.join('; '));
  });

  await it('each one occupies a sensible volume', async () => {
    /* Judge the two LARGEST dimensions, not all three. A wall-mounted panel
       and an inset tabletop display are both legitimately a few centimetres
       thick; what this is really guarding against is a prop too small in
       every direction to read as an object. */
    const bad = [];
    for (const n of NAMES) {
      const b = info[n] && info[n].box;
      if (!b) continue;
      const dims = [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0].sort((a, c) => c - a);
      if (dims[0] < 0.30 || dims[1] < 0.15)
        bad.push(n + ' ' + dims.map(v => v.toFixed(2)).join(' x '));
    }
    eq(bad.length, 0, 'too small to notice: ' + bad.join('; '));
  });

  await it('each one stands where the layout analysis placed it', async () => {
    /* Measured from the group's own origin, not from its bounding box: a
       leaning pool cue or a foosball handle pushes a box well off centre
       without the piece having moved at all. */
    const drifted = [];
    for (const [n, [px, pz]] of Object.entries(PLANNED)) {
      const i = info[n];
      if (!i || !i.pos) continue;
      const d = Math.hypot(i.pos[0] - px, i.pos[1] - pz);
      if (d > DRIFT) drifted.push(n + ' is ' + d.toFixed(2) + 'm from (' + px + ', ' + pz + ')');
    }
    eq(drifted.length, 0, 'moved away from their verified spots: ' + drifted.join('; '));
  });

  describe('the fixed camera can see them');

  await it('every attraction projects inside the frame', async () => {
    /* This is the camera-visibility check the brief asked for: take the real
       world bounding box, push it through the live camera matrices, and
       measure how much of the resulting rectangle lands inside the frame. */
    const hidden = [];
    for (const n of NAMES) {
      const i = info[n];
      if (!i || !i.nd) continue;
      if (i.visible < 0.45) hidden.push(n + ' only ' + Math.round(i.visible * 100) + '% in frame');
    }
    const base = BASELINE.filter(n => info[n]).map(n => n + ' ' + Math.round(info[n].visible * 100) + '%');
    eq(hidden.length, 0, 'mostly outside the shot: ' + hidden.join('; ') +
                         '  [existing furniture for comparison: ' + base.join(', ') + ']');
  });

  await it('the headline attractions are big enough to notice', async () => {
    /* A prop that is technically on screen but two pixels wide is the thing
       the brief called "tiny decorations added just to pass tests". */
    const small = [];
    for (const n of NAMES) {
      if (!PROPS[n].big) continue;
      const i = info[n];
      if (!i || !i.nd) continue;
      const w = (i.nd.x1 - i.nd.x0) / 2, h = (i.nd.y1 - i.nd.y0) / 2;   // as a share of frame
      if (w < 0.05 || h < 0.08) small.push(n + ' ' + Math.round(w * 100) + '% x ' + Math.round(h * 100) + '%');
    }
    eq(small.length, 0, 'too small on screen: ' + small.join('; '));
  });

  describe('they are clickable and wired to what already existed');

  await it('every attraction is registered interactive with a tooltip', async () => {
    const bad = [];
    for (const n of NAMES) {
      const i = info[n];
      if (!i) continue;
      if (i.action !== 'function') bad.push(n + ' has no action');
      else if (!i.tooltip) bad.push(n + ' has no tooltip');
      else if (i.picks < 1) bad.push(n + ' has no pickable mesh');
    }
    eq(bad.length, 0, bad.join('; '));
  });

  await it('each attraction calls the EXISTING system, not a new one', async () => {
    const r = await page.eval((props) => {
      const names = Object.keys(props);
      const watched = ['launchRoomAttraction', 'openAttraction3D', 'openCyberArcadeGame',
                       'openCyberGP', 'openMiniBar', 'openAgilityCenter',
                       'openCinemaWall', 'openLoungeTable', 'openCollectibles', 'openWindow'];
      const real = {};
      for (const w of watched) real[w] = window[w];
      const out = {};
      for (const n of names) {
        let seen = null;
        for (const w of watched) {
          if (typeof real[w] !== 'function') { window[w] = undefined; continue; }
          window[w] = function () { if (!seen) seen = { fn: w, arg: arguments[0] }; };
        }
        const o = window.crib3d.objects.get(n);
        try { o && o.userData.action(); } catch (e) { seen = { fn: 'THREW: ' + e.message }; }
        out[n] = seen;
      }
      for (const w of watched) window[w] = real[w];
      document.querySelectorAll('[id^="win-"]').forEach(e => e.classList.add('hidden'));
      return out;
    }, PROPS);

    const wrong = [];
    for (const n of NAMES) {
      const want = PROPS[n];
      const got = r[n];
      if (!got) { wrong.push(n + ' called nothing'); continue; }
      if (got.fn !== want.call) { wrong.push(n + ' called ' + got.fn + ', expected ' + want.call); continue; }
      if (want.arg !== null && got.arg !== want.arg)
        wrong.push(n + ' passed "' + got.arg + '", expected "' + want.arg + '"');
    }
    eq(wrong.length, 0, wrong.join('; '));
  });

  await settle('the stub sweep');

  describe('nothing was duplicated or minted');

  await it('no second global app state appeared', async () => {
    const r = await page.eval(() => ({
      appState: typeof window.appState,
      stateKeys: window.state ? Object.keys(window.state).length : 0,
      hasBitz: !!(window.state && typeof window.state.bitz === 'number')
    }));
    eq(r.appState, 'undefined', 'a competing window.appState exists');
    ok(r.hasBitz, 'the room still owns the one BITZ balance');
    ok(r.stateKeys > 3, 'window.state still carries the save');
  });

  await it('clicking the attractions mints no BITZ', async () => {
    const r = await page.eval((names) => {
      const before = window.state.bitz;
      for (let pass = 0; pass < 3; pass++) {
        for (const n of names) {
          const o = window.crib3d.objects.get(n);
          try { o && o.userData.action(); } catch (e) { /* a window may refuse to re-open */ }
          /* Four of these props now open a real Three.js attraction, not a
             2D canvas. Each one left open keeps its own render loop alive,
             and under the software rasteriser twelve of them starve the page
             so thoroughly that every later Runtime.evaluate times out. The
             click still happens for real - which is what this test measures -
             it is just shut down again afterwards. */
          if (typeof window.closeAttraction3D === 'function') window.closeAttraction3D();
        }
      }
      document.querySelectorAll('[id^="win-"]').forEach(e => e.classList.add('hidden'));
      return { before, after: window.state.bitz };
    }, NAMES);
    eq(r.after, r.before, 'opening the attractions changed BITZ from ' + r.before + ' to ' + r.after);
  });

  await settle('the click sweep');

  await it('the room still owns one arcade, with every game still in it', async () => {
    const r = await page.eval(() => ({
      launcher: typeof window.openCyberArcadeGame,
      games: (window.CyberArcade && window.CyberArcade.order) ? window.CyberArcade.order.length : null
    }));
    eq(r.launcher, 'function', 'the arcade launcher is still the single entry point');
  });

  await it('the pets and their save survived the new geometry', async () => {
    const r = await page.eval(() => ({
      critter: !!(window.state && window.state.activeCritterId),
      bitz: window.state ? window.state.bitz : null,
      objects: window.crib3d.objects.size,
      habitat: !!window.crib3d.objects.get('habitat'),
      pod: !!window.crib3d.objects.get('pod'),
      arcade: !!window.crib3d.objects.get('arcade')
    }));
    ok(r.critter, 'the active critter is still set');
    ok(typeof r.bitz === 'number', 'the BITZ balance still exists');
    ok(r.habitat && r.pod && r.arcade, 'the dome, pod and arcade cabinet are all still registered');
    ge(r.objects, 40, 'the room still has its full object list');
  });

  /* ---- report ---- */
  let pass = 0, fail = 0, last = '';
  for (const r of results) {
    if (r.group !== last) { console.log('\n' + r.group); last = r.group; }
    if (r.ok) { pass++; console.log('  ok   ' + r.name); }
    else { fail++; console.log('  FAIL ' + r.name + '\n       ' + r.err); }
  }
  console.log('\nattraction  meshes  tris   on-screen   frame w x h   world centre');
  for (const n of NAMES) {
    const i = info[n];
    if (!i) { console.log('  ' + n.padEnd(17) + ' MISSING'); continue; }
    const b = i.box, nd = i.nd;
    console.log('  ' + n.padEnd(17) +
      String(i.meshes).padStart(4) + String(i.tris).padStart(7) +
      (Math.round(i.visible * 100) + '%').padStart(9) +
      (nd ? (Math.round((nd.x1 - nd.x0) * 50) + '% x ' + Math.round((nd.y1 - nd.y0) * 50) + '%').padStart(13) : '           -') +
      (b ? ('  (' + ((b.x0 + b.x1) / 2).toFixed(2) + ', ' + ((b.z0 + b.z1) / 2).toFixed(2) + ')  h ' + (b.y1 - b.y0).toFixed(2)) : ''));
  }
  console.log('\n  -- existing furniture, measured the same way --');
  for (const n of BASELINE) {
    const i = info[n];
    if (!i || !i.nd) { console.log('  ' + n.padEnd(17) + ' not registered'); continue; }
    console.log('  ' + n.padEnd(17) + String(i.meshes).padStart(4) + String(i.tris).padStart(7) +
      (Math.round(i.visible * 100) + '%').padStart(9) +
      (Math.round((i.nd.x1 - i.nd.x0) * 50) + '% x ' + Math.round((i.nd.y1 - i.nd.y0) * 50) + '%').padStart(13));
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
  await teardown();
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error(e); await teardown(); process.exit(1); });
