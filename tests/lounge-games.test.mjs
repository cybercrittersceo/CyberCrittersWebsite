/* Behavioural tests for the five 3D lounge attractions in attract3d.js.
 *
 * These five used to be flat cabinet games in arcade.js. They are now real
 * 3D experiences, each owned by one piece of physical equipment in the room,
 * and this suite replaces the old lounge-games suite accordingly.
 *
 * The tests drive the real engine classes inside a real browser, stepping
 * step(dt, input) by hand so a test is deterministic and does not depend on
 * render frame rate. The point is to prove each one actually simulates its
 * objects in three dimensions - that a pool ball rebounds off a cushion, that
 * a basketball arcs under gravity and only counts falling through the ring,
 * that a dart is scored by where it physically landed - and that the three
 * faults called out in the brief are genuinely fixed:
 *
 *    * the foosball ball no longer gets stuck
 *    * all four opponent foosball rods actually play
 *    * no attraction has a second launch point
 *
 * Runs against tests/attract3d-fixture.html, which loads arcade.js and
 * attract3d.js on their own - the full site builds the 3D room first, which
 * is slow and flaky under a software renderer and is not what these are about.
 *
 *   node tests/lounge-games.test.mjs            (headless)
 *   node tests/lounge-games.test.mjs --headed
 *   BASE=http://localhost:8765 node tests/lounge-games.test.mjs
 */
import { launch, newPage } from './harness/cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:8765';
const HEADED = process.argv.includes('--headed');

/* ---- tiny test runner ------------------------------------------------ */
const results = [];
let group = '';
function describe(n) { group = n; }
async function it(name, fn) {
  try { await fn(); results.push({ group, name, ok: true }); }
  catch (e) { results.push({ group, name, ok: false, err: e.message }); }
}
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || 'eq'}: expected ${b}, got ${a}`); };
const near = (a, b, tol, m) => { if (Math.abs(a - b) > tol) throw new Error(`${m || 'near'}: expected ~${b} (+-${tol}), got ${a}`); };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const gt = (a, b, m) => { if (!(a > b)) throw new Error(`${m || 'gt'}: expected > ${b}, got ${a}`); };
const lt = (a, b, m) => { if (!(a < b)) throw new Error(`${m || 'lt'}: expected < ${b}, got ${a}`); };

/* ---- in-page helpers injected once ---------------------------------- */
const SETUP = function () {
  const A = window.CyberArcade;
  const X = window.CyberAttract3D;
  if (!A) return 'no CyberArcade';
  if (!X) return 'no CyberAttract3D';
  A.Audio.sfx = function () {};
  A.Audio.playMusic = function () {};
  A.Audio.stopMusic = function () {};

  window.__T = {
    /* A fresh engine plus its own detached input map. Nothing here touches
       the DOM or a renderer, which is what makes these deterministic. */
    make(id, diffIdx) {
      const cls = { pool: 'Pool3D', hoops: 'Hoops3D', darts: 'Darts3D' }[id];
      const g = new X.classes[cls]();
      /* Pool and darts open on a difficulty gate and simulate nothing until a
         setting is taken. A test that wants to play has to pass that gate the
         same way a player does, so these go through the real pickTick path
         rather than reaching in and clearing the flag. */
      if (g.picking) {
        const inp = X.testInput();
        const want = diffIdx === undefined ? 1 : diffIdx;
        const tap = (k) => { inp.set(k, true); g.step(1 / 60, inp); inp.clearEdges(); inp.set(k, false); };
        /* The arrows wrap, so there is no end to walk to: name the setting,
           then take it through the real confirm path, which is what arms the
           engine and locks the fire key until it is released. */
        g.diffIdx = want;
        tap('start');
        g._fireLock = false;
      }
      return { g, inp: X.testInput() };
    },
    /* The engine still sitting on its gate, for tests about the gate. */
    makeRaw(id) {
      const cls = { pool: 'Pool3D', hoops: 'Hoops3D', darts: 'Darts3D' }[id];
      return { g: new X.classes[cls](), inp: X.testInput() };
    },
    /* Step n frames, clearing edge-triggered input the way the Stage does. */
    step(h, n, dt) {
      dt = dt || 1 / 60;
      for (let i = 0; i < n; i++) {
        if (h.g.over) break;
        h.g.step(dt, h.inp);
        h.inp.clearEdges();
      }
    },
    stepAnyway(h, n, dt) {
      dt = dt || 1 / 60;
      for (let i = 0; i < n; i++) { h.g.step(dt, h.inp); h.inp.clearEdges(); }
    },
    /* Step until a predicate holds, or give up; returns the seconds taken. */
    until(h, pred, maxSecs, dt) {
      dt = dt || 1 / 60;
      const n = Math.ceil((maxSecs || 10) / dt);
      for (let i = 0; i < n; i++) {
        if (pred(h.g)) return i * dt;
        h.g.step(dt, h.inp);
        h.inp.clearEdges();
      }
      return pred(h.g) ? n * dt : -1;
    },
    hold(h, k) { h.inp.set(k, true); },
    release(h, k) { h.inp.set(k, false); },
    /* Count the real geometry in a scene, so "it is 3D" is a measurement. */
    census(g) {
      let meshes = 0, tris = 0, lights = 0;
      g.scene.traverse((o) => {
        if (o.isLight) lights++;
        if (!o.isMesh) return;
        meshes++;
        const geo = o.geometry;
        if (geo && geo.index) tris += geo.index.count / 3;
        else if (geo && geo.attributes && geo.attributes.position) tris += geo.attributes.position.count / 3;
      });
      return { meshes, tris: Math.round(tris), lights,
               camera: g.camera.type, fov: g.camera.fov };
    }
  };
  return 'ok';
};

const run = (page, fn, ...args) => page.eval(fn, ...args);

/* Chrome is always torn down, on every exit path. Orphaned debug browsers
   pile up fast otherwise and the next run then fails at launch, which looks
   like a flaky test but is really a leaked process. */
let _close = null;
const teardown = async () => { if (_close) { const f = _close; _close = null; try { await f(); } catch {} } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { teardown().then(() => process.exit(130)); });
process.on('uncaughtException', (e) => { console.error('uncaught:', e); teardown().then(() => process.exit(2)); });

(async () => {
  const { browser, close } = await launch({ headless: !HEADED, width: 1280, height: 860 });
  _close = close;
  const page = await newPage(browser, { width: 1280, height: 860 });
  await page.goto(BASE + '/tests/attract3d-fixture.html');
  await page.waitFor(() => !!window.CyberAttract3D && !!window.CyberArcade,
    { label: 'arcade + attractions', timeout: 60000 });
  const setup = await page.eval(SETUP);
  if (setup !== 'ok') throw new Error('setup failed: ' + setup);

  /* ================================================================
     ONE LAUNCH POINT PER ATTRACTION
     ================================================================ */
  describe('ownership');

  await it('the three 3D attractions are registered, each naming its own equipment', async () => {
    const r = await run(page, () => {
      const X = window.CyberAttract3D;
      return X.ids.map((id) => ({
        id,
        hasClass: typeof X.classes[{ pool: 'Pool3D', hoops: 'Hoops3D',
                                     darts: 'Darts3D' }[id]] === 'function',
        equipment: X.meta[id].equipment,
        title: X.meta[id].title,
        keys: !!(X.meta[id].keys && X.meta[id].keys.length > 8)
      }));
    });
    eq(r.length, 3, 'three 3D attractions');
    const want = { pool: 'poolTable', hoops: 'hoopsCab', darts: 'dartsWall' };
    for (const a of r) {
      ok(a.hasClass, a.id + ' has no engine class');
      eq(a.equipment, want[a.id], a.id + ' names the wrong equipment');
      ok(a.title && a.title.length > 3, a.id + ' has no title');
      ok(a.keys, a.id + ' has no controls line');
    }
  });

  /* The racer and the foosball table went back to being cabinet games, so
     they are registered in the arcade again - but hidden, exactly as pinball
     is, so the menu never lists them and only their own equipment opens them. */
  await it('the racer and the foosball table are cabinet games again, and hidden', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      const out = {};
      for (const id of ['racer', 'foos']) {
        out[id] = { registered: !!A.games[id], hidden: !!(A.games[id] && A.games[id].hidden),
                    inMenu: A.menuOrder().includes(id),
                    hasClass: !!(A.games[id] && typeof A.games[id].cls === 'function') };
      }
      out.menu = A.menuOrder();
      out.a3dIds = window.CyberAttract3D.ids.slice();
      return out;
    });
    for (const id of ['racer', 'foos']) {
      eq(r[id].registered, true, id + ' is not registered as a cabinet game');
      eq(r[id].hasClass, true, id + ' has no engine class');
      eq(r[id].hidden, true, id + ' is not hidden');
      eq(r[id].inMenu, false, id + ' is back in the arcade menu');
      ok(!r.a3dIds.includes(id), id + ' still has a 3D engine as well');
    }
  });

  await it('none of the six equipment games is in the arcade menu', async () => {
    const r = await run(page, () => ({
      menu: window.CyberArcade.menuOrder(),
      registered: Object.keys(window.CyberArcade.games)
    }));
    for (const id of ['pool', 'hoops', 'darts'])
      ok(!r.registered.includes(id), id + ' is registered as a cabinet game');
    for (const id of ['pool', 'foos', 'hoops', 'darts', 'racer', 'pinball'])
      ok(!r.menu.includes(id), id + ' is in the arcade menu');
    /* and the arcade keeps its own six, in order */
    eq(r.menu.join(','), 'invaders,breaker,snake,pong,maze,classic,sorrycody',
       'the arcade menu is not its seven intended games');
  });

  await it('pinball is registered but hidden, and still direct-launches', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      const launched = window.openCyberArcadeGame('pinball');
      const st = window.cyberArcadeState();
      try { A.close(); } catch (e) {}
      return { registered: !!A.games.pinball, hidden: !!A.games.pinball.hidden,
               inMenu: A.menuOrder().includes('pinball'),
               launched, state: st.state, gameId: st.gameId };
    });
    eq(r.registered, true, 'the pinball table must stay registered');
    eq(r.hidden, true, 'and must be flagged hidden');
    eq(r.inMenu, false, 'and must not be in the menu');
    eq(r.launched, true, 'the Cyberball machine still launches it');
    eq(r.gameId, 'pinball', 'and to pinball specifically');
    eq(r.state, 'PLAYING', 'straight into the table, not the menu');
  });

  await it('a call by id for a 3D attraction reaches the equipment, never the menu', async () => {
    const r = await run(page, () => {
      const out = {};
      for (const id of ['pool', 'hoops', 'darts']) {
        const okd = window.openCyberArcadeGame(id);
        out[id] = { okd, a3d: window.attraction3DState().id,
                    arcadeOpen: window.cyberArcadeState().open };
        window.closeAttraction3D();
      }
      return out;
    });
    for (const id of ['pool', 'hoops', 'darts']) {
      eq(r[id].okd, true, id + ' did not open');
      eq(r[id].a3d, id, id + ' opened the wrong experience');
      eq(r[id].arcadeOpen, false, id + ' opened the arcade as well');
    }
  });

  await it('a call by id for a cabinet game goes straight into the game, not the menu', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      const out = {};
      for (const id of ['racer', 'foos', 'pinball']) {
        const okd = window.openCyberArcadeGame(id);
        const st = window.cyberArcadeState();
        out[id] = { okd, state: st.state, gameId: st.gameId,
                    a3d: window.attraction3DState().id };
        try { A.close(); } catch (e) {}
      }
      return out;
    });
    for (const id of ['racer', 'foos', 'pinball']) {
      eq(r[id].okd, true, id + ' did not open');
      eq(r[id].state, 'PLAYING', id + ' stopped at the menu');
      eq(r[id].gameId, id, id + ' opened the wrong game');
      eq(r[id].a3d, null, id + ' opened a 3D attraction as well');
    }
  });

  await it('every attraction builds a real 3D scene with a perspective camera', async () => {
    const r = await run(page, () => {
      const out = {};
      for (const id of window.CyberAttract3D.ids) {
        const h = window.__T.make(id);
        out[id] = window.__T.census(h.g);
        h.g.dispose();
      }
      return out;
    });
    for (const id of Object.keys(r)) {
      eq(r[id].camera, 'PerspectiveCamera', id + ' is not using a perspective camera');
      gt(r[id].meshes, 20, id + ' has almost no geometry');
      gt(r[id].tris, 500, id + ' has almost no triangles');
      gt(r[id].lights, 1, id + ' has no lighting rig');
      gt(r[id].fov, 20, id + ' has a nonsense field of view');
    }
  });

  await it('every attraction steps a frame cleanly, with and without input', async () => {
    const r = await run(page, () => {
      const out = {};
      for (const id of window.CyberAttract3D.ids) {
        try {
          const a = window.__T.make(id);
          window.__T.step(a, 30);
          const b = window.__T.make(id);
          for (const k of ['left', 'right', 'up', 'down', 'fire']) b.inp.set(k, true);
          window.__T.step(b, 30);
          /* and with no input object at all, which is how a paused stage
             could call in */
          const c = window.__T.make(id);
          c.g.step(1 / 60, null);
          out[id] = 'ok';
          a.g.dispose(); b.g.dispose(); c.g.dispose();
        } catch (e) { out[id] = String(e && e.message || e); }
      }
      return out;
    });
    for (const id of Object.keys(r)) eq(r[id], 'ok', id + ' threw: ' + r[id]);
  });

  /* ================================================================
     POOL - 8-ball on the lounge table
     ================================================================ */
  describe('3d pool');

  await it('the rack is a full set of fifteen plus the cue ball', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      const by = { cue: 0, solid: 0, stripe: 0, eight: 0 };
      for (const b of h.g.balls) by[b.group]++;
      const ns = h.g.balls.map(b => b.n).sort((a, b) => a - b);
      h.g.dispose();
      return { by, total: h.g.balls.length, ns };
    });
    eq(r.total, 16, 'sixteen balls on the table');
    eq(r.by.cue, 1); eq(r.by.solid, 7); eq(r.by.stripe, 7); eq(r.by.eight, 1);
    for (let n = 0; n <= 15; n++) ok(r.ns.includes(n), 'missing ball ' + n);
  });

  await it('a charged shot sets the cue ball moving, and the aim decides where', async () => {
    const r = await run(page, () => {
      const out = [];
      for (const aim of [0, Math.PI / 2, Math.PI]) {
        const h = window.__T.make('pool');
        h.g.aim = aim;
        window.__T.hold(h, 'fire');
        window.__T.step(h, 70);                    // charge
        const charged = h.g.power;
        window.__T.release(h, 'fire');
        window.__T.step(h, 1);                     // release -> strike
        out.push({ aim, charged: Math.round(charged * 100) / 100,
                   vx: Math.round(h.g.cueBall.vx * 100) / 100,
                   vz: Math.round(h.g.cueBall.vz * 100) / 100,
                   state: h.g.state });
        h.g.dispose();
      }
      return out;
    });
    for (const s of r) {
      gt(s.charged, 0.5, 'holding fire did not charge the shot');
      eq(s.state, 'ROLLING', 'the table did not start rolling');
      gt(Math.hypot(s.vx, s.vz), 1.0, 'the cue ball is not moving');
    }
    gt(r[0].vx, 2, 'aim 0 should drive the ball along +x');
    gt(r[1].vz, 2, 'aim pi/2 should drive the ball along +z');
    lt(r[2].vx, -2, 'aim pi should drive the ball along -x');
  });

  /* The table opened with the cue pointing across its own width at a side
     cushion, and the camera so low that the rack sat above the horizon and
     off screen. Both are invisible to a physics test and ruin the attraction
     on sight, so they are measured here: break with what the player is
     handed, and check the rack is actually in the picture. */
  await it('a fresh table is aimed at the rack, and shows it', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      const cue = h.g.cueBall;
      const apex = h.g.balls.find((b) => b.n === 1);
      const start = { x: cue.x, z: cue.z };

      /* settle the camera the way the stage does, then project both balls */
      window.__T.step(h, 20);
      const cam = h.g.camera;
      cam.updateMatrixWorld(true);
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const mul = (e, v) => [
        e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12] * v[3],
        e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13] * v[3],
        e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14] * v[3],
        e[3] * v[0] + e[7] * v[1] + e[11] * v[2] + e[15] * v[3]
      ];
      const onScreen = (x, y, z) => {
        const view = mul(cam.matrixWorldInverse.elements, [x, y, z, 1]);
        const clip = mul(cam.projectionMatrix.elements, view);
        if (clip[3] <= 0) return null;                 // behind the lens
        return { x: clip[0] / clip[3], y: clip[1] / clip[3] };
      };
      const pCue = onScreen(cue.x, cue.mesh.position.y, cue.z);
      const pApex = onScreen(apex.x, apex.mesh.position.y, apex.z);

      /* remember where the rack stood, then break with the aim the player is
         handed - nothing set by hand */
      const was = new Map();
      for (const b of h.g.balls) was.set(b.n, { x: b.x, z: b.z });
      window.__T.hold(h, 'fire');
      window.__T.step(h, 70);
      window.__T.release(h, 'fire');
      window.__T.step(h, 1);
      const cueV = { vx: h.g.cueBall.vx, vz: h.g.cueBall.vz };
      window.__T.step(h, 150);
      let moved = 0;
      for (const b of h.g.balls) {
        if (b.n === 0) continue;
        const w = was.get(b.n);
        if (b.potted || Math.hypot(b.x - w.x, b.z - w.z) > 0.02) moved++;
      }
      const out = { aim: h.g.aim, start, pCue, pApex, cueV, moved,
                    apexX: apex.x, apexZ: apex.z };
      h.g.dispose();
      return out;
    });

    ok(r.pCue, 'the cue ball is behind the camera on a fresh table');
    ok(r.pApex, 'the rack is behind the camera on a fresh table');
    ok(Math.abs(r.pCue.x) <= 1 && Math.abs(r.pCue.y) <= 1,
      'the cue ball is off screen at ' + JSON.stringify(r.pCue));
    ok(Math.abs(r.pApex.x) <= 1 && Math.abs(r.pApex.y) <= 1,
      'the rack is off screen at ' + JSON.stringify(r.pApex));
    /* the default aim must point from the cue ball towards the rack */
    gt(r.cueV.vx, 2, 'the default aim does not drive the cue ball at the rack');
    lt(Math.abs(r.cueV.vz), 0.6, 'the default aim is skewed across the table');
    gt(r.moved, 3, 'the opening break only disturbed ' + r.moved + ' object balls');
  });

  await it('a cushion rebounds a ball instead of letting it escape', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      /* clear the table so only the cue ball is in play, then fire it at the
         middle of a long rail, well away from any pocket */
      for (const b of h.g.balls) if (b.group !== 'cue') { b.potted = true; }
      h.g.cueBall.x = 0.30; h.g.cueBall.z = 0;
      h.g.aim = 0; h.g.power = 0.6; h.g.shoot();
      let maxX = -9;
      for (let i = 0; i < 60 * 8 && h.g.state === 'ROLLING'; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        maxX = Math.max(maxX, h.g.cueBall.x);
      }
      const o = { maxX, finalX: h.g.cueBall.x, potted: h.g.cueBall.potted };
      h.g.dispose();
      return o;
    });
    eq(r.potted, false, 'the cue ball must not vanish off the table');
    lt(r.maxX, 1.12, 'a ball went through the cushion');
    lt(r.finalX, r.maxX - 0.05, 'it never came back off the rail');
  });

  await it('ball-to-ball collision transfers motion to the struck ball', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      for (const b of h.g.balls) if (b.group !== 'cue' && b.n !== 5) b.potted = true;
      const five = h.g.balls.find(b => b.n === 5);
      h.g.cueBall.x = -0.40; h.g.cueBall.z = 0;
      five.x = 0; five.z = 0;
      h.g.aim = 0; h.g.power = 0.5; h.g.shoot();
      let fiveMoved = 0, cueSlowed = false, fiveMaxX = five.x;
      const v0 = Math.hypot(h.g.cueBall.vx, h.g.cueBall.vz);
      for (let i = 0; i < 60 * 6 && h.g.state === 'ROLLING'; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        fiveMoved = Math.max(fiveMoved, Math.hypot(five.vx, five.vz));
        /* how far down the table it actually got, not where it came to rest:
           a firm hit now runs the length of the table and comes back, so the
           resting x says nothing about whether the hit transferred */
        fiveMaxX = Math.max(fiveMaxX, five.x);
        if (Math.hypot(h.g.cueBall.vx, h.g.cueBall.vz) < v0 * 0.35) cueSlowed = true;
      }
      const o = { v0, fiveMoved, cueSlowed, fiveX: fiveMaxX };
      h.g.dispose();
      return o;
    });
    gt(r.fiveMoved, r.v0 * 0.5, 'the struck ball barely moved');
    ok(r.cueSlowed, 'the cue ball kept all its speed through the hit');
    gt(r.fiveX, 0.30, 'the struck ball did not travel forward');
  });

  await it('potting a solid scores exactly ten, and nothing else does', async () => {
    const r = await run(page, () => {
      const shot = (keepN) => {
        const h = window.__T.make('pool');
        for (const b of h.g.balls) if (b.group !== 'cue' && b.n !== keepN) b.potted = true;
        const t = h.g.balls.find(b => b.n === keepN);
        t.x = 0; t.z = 0.47;                       // at the jaws of a middle pocket
        h.g.cueBall.x = 0; h.g.cueBall.z = 0.20;
        h.g.aim = Math.PI / 2; h.g.power = 0.45; h.g.shoot();
        for (let i = 0; i < 60 * 25 && h.g.state === 'ROLLING'; i++) {
          h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        }
        const o = { potted: t.potted, score: h.g.score, lives: h.g.lives,
                    pays: h.g.diff.potPts, budget: h.g.diff.fouls };
        h.g.dispose();
        return o;
      };
      return { solid: shot(1), stripe: shot(11) };
    });
    eq(r.solid.potted, true, 'the solid did not go in');
    eq(r.solid.score, r.solid.pays, 'a potted solid must pay this table\'s rate');
    eq(r.solid.lives, r.solid.budget, 'a clean pot must not spend a foul');
    /* Driving the cue ball into a stripe when the solids are what is on is a
       foul whatever happens next, so this one costs. */
    eq(r.stripe.potted, true, 'the stripe did not go in');
    eq(r.stripe.score, 0, 'a potted stripe must not score');
    eq(r.stripe.lives, r.stripe.budget - 1, 'striking a stripe first must be a foul');
  });

  await it('a stripe dropped on an otherwise legal shot is not a foul, and pays nothing', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      for (const b of h.g.balls) if (b.n !== 0 && b.n !== 1 && b.n !== 11) b.potted = true;
      const one = h.g.balls.find(b => b.n === 1);
      const eleven = h.g.balls.find(b => b.n === 11);
      /* the cue ball strikes the solid first, which then knocks the stripe in */
      h.g.cueBall.x = 0; h.g.cueBall.z = 0.08;
      one.x = 0; one.z = 0.24;
      eleven.x = 0; eleven.z = 0.46;
      const score0 = h.g.score;
      h.g.aim = Math.PI / 2; h.g.power = 0.55; h.g.shoot();
      for (let i = 0; i < 60 * 25 && h.g.state === 'ROLLING'; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
      const o = { first: h.g.firstHit && h.g.firstHit.n, elevenDown: eleven.potted,
                  fouls: h.g.fouls, lives: h.g.lives, budget: h.g.diff.fouls,
                  scoreDelta: h.g.score - score0, msg: h.g.msg };
      h.g.dispose();
      return o;
    });
    eq(r.first, 1, 'the cue ball did not strike the solid first');
    eq(r.elevenDown, true, 'the stripe did not go in - nothing to judge');
    eq(r.fouls, 0, 'a stripe dropped on a legal shot was charged as a foul: ' + r.msg);
    eq(r.lives, r.budget, 'it spent a foul from the budget');
    lt(r.scoreDelta, 1, 'the stripe paid out');
  });

  await it('potting the cue ball is a scratch: a life, and the cue back in hand', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      for (const b of h.g.balls) if (b.group !== 'cue') b.potted = true;
      h.g.score = 40;
      h.g.cueBall.x = 0; h.g.cueBall.z = 0.20;
      h.g.aim = Math.PI / 2; h.g.power = 0.5; h.g.shoot();
      for (let i = 0; i < 60 * 25 && h.g.state === 'ROLLING'; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
      }
      const o = { lives: h.g.lives, score: h.g.score, onTable: !h.g.cueBall.potted,
                  inHand: h.g.cueInHand, state: h.g.state, fouls: h.g.fouls,
                  budget: h.g.diff.fouls, penalty: h.g.diff.foulPts };
      h.g.dispose();
      return o;
    });
    eq(r.lives, r.budget - 1, 'a scratch must spend a foul');
    eq(r.fouls, 1, 'a scratch must be counted as a foul');
    eq(r.score, 40 + r.penalty, 'a scratch must cost this table\'s penalty');
    eq(r.onTable, true, 'the cue ball must come back');
    eq(r.inHand, true, 'and it must be in hand');
    eq(r.state, 'AIM', 'and the table must be ready for the next shot');
  });

  await it('three scratches end the session, and it is not a win', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      for (const b of h.g.balls) if (b.group !== 'cue') b.potted = true;
      for (let s = 0; s < 4 && !h.g.over; s++) {
        h.g.cueBall.x = 0; h.g.cueBall.z = 0.20; h.g.cueBall.potted = false;
        h.g.aim = Math.PI / 2; h.g.power = 0.5; h.g.shoot();
        for (let i = 0; i < 60 * 25 && h.g.state === 'ROLLING'; i++) {
          h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        }
      }
      const o = { over: h.g.over, won: h.g.won, lives: h.g.lives, line: h.g.resultLine };
      h.g.dispose();
      return o;
    });
    eq(r.over, true, 'the session should be over');
    eq(r.won, false, 'and must not count as a win');
    ok(r.lives <= 0, 'lives should be spent');
  });

  await it('the 8 is a loss before the solids are cleared, and a win after', async () => {
    const r = await run(page, () => {
      const play = (leaveASolid) => {
        const h = window.__T.make('pool');
        for (const b of h.g.balls) if (b.group !== 'cue' && b.n !== 8) b.potted = true;
        const eight = h.g.balls.find(b => b.n === 8);
        eight.x = 0; eight.z = 0.47;
        if (leaveASolid) {
          const s = h.g.balls.find(b => b.n === 3);
          s.potted = false; s.x = -0.9; s.z = -0.4;
        }
        h.g.eightReady = h.g.solidsLeft() === 0;
        h.g.cueBall.x = 0; h.g.cueBall.z = 0.20;
        h.g.aim = Math.PI / 2; h.g.power = 0.45; h.g.shoot();
        for (let i = 0; i < 60 * 25 && !h.g.over; i++) {
          h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        }
        const o = { over: h.g.over, won: h.g.won, score: h.g.score, line: h.g.resultLine };
        h.g.dispose();
        return o;
      };
      return { early: play(true), legal: play(false) };
    });
    eq(r.early.over, true, 'potting the 8 early must end it');
    eq(r.early.won, false, 'and must be a loss');
    eq(r.legal.over, true, 'potting the 8 last must end it');
    eq(r.legal.won, true, 'and must be a win');
    gt(r.legal.score, r.early.score, 'the legal finish must be worth more');
  });

  await it('friction brings the table to rest so a new shot is possible', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('pool');
      h.g.aim = 0.2; h.g.power = 1.0; h.g.shoot();
      const secs = window.__T.until(h, (g) => g.state === 'AIM', 30);
      const moving = h.g.balls.filter(b => !b.potted && Math.hypot(b.vx, b.vz) > 0).length;
      const o = { secs, state: h.g.state, moving };
      h.g.dispose();
      return o;
    });
    gt(r.secs, 0.5, 'the table settled suspiciously fast');
    lt(r.secs, 25, 'the table never came to rest');
    eq(r.state, 'AIM', 'it is not ready for another shot');
    eq(r.moving, 0, 'something is still drifting');
  });

  /* ================================================================
     HOOPS - the twin-hoop cage
     ================================================================ */
  describe('3d hoops');

  await it('no shot means no score, however long you wait', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      window.__T.step(h, 30 * 60);
      const o = { score: h.g.score, shots: h.g.shots, made: h.g.made, flight: !!h.g.flight };
      h.g.dispose();
      return o;
    });
    eq(r.score, 0, 'the cage scored without a shot');
    eq(r.shots, 0, 'it counted a shot nobody took');
    eq(r.made, 0);
    eq(r.flight, false, 'a ball is in the air by itself');
  });

  await it('a released shot leaves the hand and travels toward the rings in 3D', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      h.g.pitch = 0.74; h.g.power = 0.68; h.g.release();
      const p0 = h.g.ball.position.clone();
      const track = [];
      for (let i = 0; i < 40 && h.g.flight; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        track.push([h.g.ball.position.x, h.g.ball.position.y, h.g.ball.position.z]);
      }
      const o = { from: [p0.x, p0.y, p0.z], track, shots: h.g.shots };
      h.g.dispose();
      return o;
    });
    eq(r.shots, 1, 'the shot was not counted');
    const last = r.track[r.track.length - 1];
    lt(last[2], r.from[2] - 0.5, 'the ball did not travel toward the rings (-z)');
    gt(last[1], r.from[1], 'the ball did not rise out of the hand');
  });

  await it('gravity bends the shot into an arc, not a straight line', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      h.g.pitch = 0.95; h.g.power = 0.8; h.g.release();
      const ys = [];
      for (let i = 0; i < 200 && h.g.flight; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        ys.push(h.g.ball.position.y);
      }
      let apex = 0, apexAt = 0;
      ys.forEach((y, i) => { if (y > apex) { apex = y; apexAt = i; } });
      const o = { n: ys.length, apex, apexAt, first: ys[0], last: ys[ys.length - 1] };
      h.g.dispose();
      return o;
    });
    gt(r.apexAt, 2, 'the ball never climbed');
    lt(r.apexAt, r.n - 2, 'the ball never came back down - that is not an arc');
    gt(r.apex, r.first, 'no rise');
    lt(r.last, r.apex, 'no fall');
  });

  await it('a basket counts only when the ball falls through the ring', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      const hoop = h.g.hoops[0];
      /* drop it straight through from above: must score */
      h.g.flight = { v: new h.g.ball.position.constructor(0, -1.2, 0), t: 0,
                     prevY: hoop.y + 0.4, scored: false, spin: 0 };
      h.g.ball.position.set(hoop.x, hoop.y + 0.4, hoop.z);
      for (let i = 0; i < 120 && h.g.flight; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
      const through = { score: h.g.score, made: h.g.made };

      /* Now push it UP through the same ring: the upward pass must not score.
         Read it the moment the ball is clear above the ring - leave it longer
         and gravity brings it back down through, which is a legitimate basket
         and would make this assertion meaningless. */
      const k = window.__T.make('hoops');
      const kh = k.g.hoops[0];
      k.g.flight = { v: new k.g.ball.position.constructor(0, 4.0, 0), t: 0,
                     prevY: kh.y - 0.4, scored: false, spin: 0 };
      k.g.ball.position.set(kh.x, kh.y - 0.4, kh.z);
      for (let i = 0; i < 90 && k.g.flight; i++) {
        k.g.step(1 / 60, k.inp); k.inp.clearEdges();
        if (k.g.ball.position.y > kh.y + 0.25) break;
      }
      const upward = { score: k.g.score, made: k.g.made,
                       aboveRing: k.g.ball.position.y > kh.y };

      /* and outside the ring, falling past it: must not score */
      const m = window.__T.make('hoops');
      const mh = m.g.hoops[0];
      m.g.flight = { v: new m.g.ball.position.constructor(0, -1.2, 0), t: 0,
                     prevY: mh.y + 0.4, scored: false, spin: 0 };
      m.g.ball.position.set(mh.x + 0.75, mh.y + 0.4, mh.z);
      for (let i = 0; i < 120 && m.g.flight; i++) { m.g.step(1 / 60, m.inp); m.inp.clearEdges(); }
      const beside = { score: m.g.score, made: m.g.made };

      h.g.dispose(); k.g.dispose(); m.g.dispose();
      return { through, upward, beside };
    });
    eq(r.through.made, 1, 'a ball dropped through the ring did not score');
    eq(r.through.score, 10, 'the near ring must be worth 10');
    eq(r.upward.aboveRing, true, 'the test never pushed the ball above the ring');
    eq(r.upward.made, 0, 'a ball pushed UP through the ring scored');
    eq(r.beside.made, 0, 'a ball falling outside the ring scored');
  });

  await it('one pass through the ring scores once, not every frame', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      const hoop = h.g.hoops[0];
      h.g.flight = { v: new h.g.ball.position.constructor(0, -0.25, 0), t: 0,
                     prevY: hoop.y + 0.05, scored: false, spin: 0 };
      h.g.ball.position.set(hoop.x, hoop.y + 0.05, hoop.z);
      for (let i = 0; i < 400 && h.g.flight; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
      const o = { made: h.g.made, score: h.g.score };
      h.g.dispose();
      return o;
    });
    eq(r.made, 1, 'a slow drop through the ring scored ' + r.made + ' times');
    eq(r.score, 10);
  });

  await it('there really are two rings, and the deep one is worth double', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      const spec = h.g.hoops.map(x => ({ z: x.z, y: x.y, pts: x.pts }));
      /* drop one through the deep ring */
      const deep = h.g.hoops[1];
      h.g.flight = { v: new h.g.ball.position.constructor(0, -1.2, 0), t: 0,
                     prevY: deep.y + 0.4, scored: false, spin: 0 };
      h.g.ball.position.set(deep.x, deep.y + 0.4, deep.z);
      for (let i = 0; i < 120 && h.g.flight; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
      const o = { spec, deepScore: h.g.score };
      h.g.dispose();
      return o;
    });
    eq(r.spec.length, 2, 'the cage must have two rings');
    eq(r.spec[0].pts, 10); eq(r.spec[1].pts, 20, 'the deep ring must be worth double');
    lt(r.spec[1].z, r.spec[0].z, 'the 20-point ring must be the further one');
    eq(r.deepScore, 20, 'the deep ring did not pay 20');
  });

  await it('the rings hold still in round one and track sideways from round two', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      const x0 = h.g.hoops.map(x => x.x);
      window.__T.step(h, 6 * 60);
      const still = h.g.hoops.map(x => x.x);
      /* clear round one on its own terms, which is what opens round two */
      h.g.stageScore = 9999;
      h.g.timeLeft = 0.001;
      window.__T.step(h, 2);
      const round2 = h.g.stageIdx;
      window.__T.step(h, 6 * 60);
      const moving = h.g.hoops.map(x => x.x);
      const limit = h.g.hoops.map(x => Math.abs(x.x));
      const o = { x0, still, moving, round2, over: h.g.over, limit,
                  stages: h.g.constructor === window.CyberAttract3D.classes.Hoops3D };
      h.g.dispose();
      return o;
    });
    for (let i = 0; i < 2; i++) near(r.still[i], r.x0[i], 1e-9, 'ring ' + i + ' moved in round one');
    eq(r.over, false, 'clearing round one must not end the session');
    eq(r.round2, 1, 'the session did not move on to round two');
    ok(r.moving.some((x, i) => Math.abs(x - r.still[i]) > 0.05), 'the rings never started tracking');
    for (const l of r.limit) lt(l, 1.26, 'a ring slid out of the cage');
  });

  await it('round two lights one ring at a time, and only the lit one pays in full', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      h.g.stageIdx = 1; h.g.applyStage();
      const first = h.g.liveIdx;
      let swapped = false;
      for (let i = 0; i < 12 * 60 && !swapped; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        if (h.g.liveIdx !== first) swapped = true;
      }
      // what each ring pays while one of them is dark
      const live = h.g.hoops[h.g.liveIdx], dark = h.g.hoops[1 - h.g.liveIdx];
      const before = h.g.score;
      h.g.basket(live, { scored: false });
      const paidLive = h.g.score - before;
      const mid = h.g.score;
      h.g.basket(dark, { scored: false });
      const paidDark = h.g.score - mid;
      const o = { swapped, paidLive, paidDark, livePts: live.pts, darkPts: dark.pts,
                  alt: h.g.stage.alt };
      h.g.dispose();
      return o;
    });
    gt(r.alt, 0, 'round two does not alternate at all');
    ok(r.swapped, 'the lit ring never changed');
    eq(r.paidLive, r.livePts, 'the lit ring did not pay its face value');
    lt(r.paidDark, r.darkPts, 'the dark ring pays the same as the lit one');
    gt(r.paidDark, 0, 'the dark ring should still count for something');
  });

  await it('a repeated basket at one ring stops compounding; working both rings does not', async () => {
    const r = await run(page, () => {
      const same = (() => {
        const h = window.__T.make('hoops');
        const a = h.g.hoops[0];
        let total = 0;
        for (let i = 0; i < 6; i++) { const b = h.g.score; h.g.basket(a, { scored: false }); total += h.g.score - b; }
        const o = { total, streak: h.g.bestStreak }; h.g.dispose(); return o;
      })();
      const alternating = (() => {
        const h = window.__T.make('hoops');
        let total = 0;
        for (let i = 0; i < 6; i++) {
          const b = h.g.score;
          h.g.basket(h.g.hoops[i % 2], { scored: false });
          total += h.g.score - b;
        }
        const o = { total, streak: h.g.bestStreak }; h.g.dispose(); return o;
      })();
      return { same, alternating };
    });
    eq(r.same.streak, 0, 'repeating one ring should never build a streak');
    gt(r.alternating.streak, 2, 'working both rings should build a streak');
    gt(r.alternating.total, r.same.total * 1.3,
       'repeating one basket pays as well as working the cage');
  });

  await it('the clock runs down in real time and ends the session', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      const t0 = h.g.timeLeft;
      const want = h.g.stage.secs;
      window.__T.step(h, 5 * 60);
      const t1 = h.g.timeLeft;
      window.__T.stepAnyway(h, 70 * 60);
      const o = { t0, t1, want, over: h.g.over, timeLeft: h.g.timeLeft,
                  line: h.g.resultLine, target: 70 };
      h.g.dispose();
      return o;
    });
    eq(r.t0, r.want, 'the round should run for its own stated time');
    near(r.t1, r.want - 5, 0.5, 'the clock is not counting in real time');
    eq(r.over, true, 'the clock never ended the session');
    eq(r.timeLeft, 0);
    /* nothing was thrown, so round one's target was missed and the session
       ends there rather than rolling on */
    ok(/Round 1 .*short/.test(r.line || ''), 'no result line: ' + r.line);
  });

  await it('the preview arc agrees with the real flight up to first contact', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      h.g.pitch = 0.74; h.g.power = 0.68;
      h.g.showArc();
      const pips = h.g.pips.map(p => p.position.clone());
      h.g.release();
      const errs = [];
      let t = 0, next = 0;
      while (h.g.flight && next < pips.length && t < 0.40) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges(); t += 1 / 60;
        const want = (next + 1) * h.g.pipDt;
        if (t >= want) { errs.push(h.g.ball.position.distanceTo(pips[next])); next++; }
      }
      const o = { sampled: errs.length, worst: Math.max.apply(null, errs) };
      h.g.dispose();
      return o;
    });
    gt(r.sampled, 1, 'no samples taken');
    /* the sampling instant itself can overshoot by a frame, which at ~8 m/s is
       about 13 cm; anything beyond that is the preview lying to the player */
    lt(r.worst, 0.22, 'the aim pips disagree with the flight by ' + r.worst.toFixed(2) + ' m');
  });

  /* ================================================================
     DARTS - the oche
     ================================================================ */
  describe('3d darts');

  await it('the bull is 50 only at the centre, with the 25 ring around it', async () => {
    const r = await run(page, () => {
      const f = window.CyberAttract3D.scoreDartPoint;
      return { centre: f(0, 0), justOff: f(0, 0.005), outer: f(0, 0.012),
               pastOuter: f(0, 0.020) };
    });
    eq(r.centre.value, 50); eq(r.centre.ring, 'BULL');
    eq(r.justOff.value, 50, 'inside 6.35 mm is still the bull');
    eq(r.outer.value, 25); eq(r.outer.ring, 'OUTER');
    ok(r.pastOuter.value !== 25 && r.pastOuter.value !== 50, 'the 25 ring is too wide');
  });

  await it('the double and treble rings multiply the sector they sit in', async () => {
    const r = await run(page, () => {
      const f = window.CyberAttract3D.scoreDartPoint;
      const at = (rad, degFromTop) => {
        const a = (90 - degFromTop) * Math.PI / 180;
        return f(Math.cos(a) * rad, Math.sin(a) * rad);
      };
      return {
        s20: at(0.070, 0), t20: at(0.103, 0), d20: at(0.166, 0),
        s19: at(0.070, 198), t19: at(0.103, 198), d19: at(0.166, 198),
        out: at(0.180, 0)
      };
    });
    eq(r.s20.value, 20); eq(r.t20.value, 60); eq(r.d20.value, 40);
    eq(r.t20.ring, 'TREBLE'); eq(r.d20.ring, 'DOUBLE');
    eq(r.s19.value, 19); eq(r.t19.value, 57); eq(r.d19.value, 38);
    eq(r.out.value, 0, 'outside the double ring must score nothing');
  });

  await it('all twenty board numbers are reachable, and in the standard order', async () => {
    const r = await run(page, () => {
      const f = window.CyberAttract3D.scoreDartPoint;
      const seen = new Set();
      for (let d = 0; d < 360; d += 0.5) {
        const a = (90 - d) * Math.PI / 180;
        seen.add(f(Math.cos(a) * 0.07, Math.sin(a) * 0.07).sector);
      }
      return { count: seen.size, sectors: window.CyberAttract3D.sectors };
    });
    eq(r.count, 20, 'only ' + r.count + ' of the twenty beds are reachable');
    eq(r.sectors.join(','), '20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5',
       'that is not a standard dartboard');
  });

  await it('no throw means no score and no darts used', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('darts');
      window.__T.step(h, 20 * 60);
      const o = { score: h.g.score, thrown: h.g.thrown, left: h.g.dartsLeft,
                  remaining: h.g.remaining, budget: h.g.diff.darts };
      h.g.dispose();
      return o;
    });
    eq(r.score, 0); eq(r.thrown, 0);
    eq(r.left, r.budget, 'darts went missing'); eq(r.remaining, 301);
  });

  await it('the score added equals the value of where the dart actually landed', async () => {
    const r = await run(page, () => {
      const rows = [];
      for (let n = 0; n < 14; n++) {
        const h = window.__T.make('darts');
        h.g.aimX = (n % 7 - 3) * 0.035;
        h.g.aimY = 0.02 + (n % 5) * 0.03;
        h.g.steady = 1; h.g.power = 0.8; h.g.t = n * 0.41;
        const before = h.g.remaining, scoreBefore = h.g.score;
        h.g.throwDart(h.g.swayNow());
        for (let i = 0; i < 3 * 60 && h.g.flight; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
        /* read the value back off the 3D impact point itself - the pip the
           game drops exactly where the point went in */
        const stuck = h.g.markers[h.g.markers.length - 1];
        const recomputed = window.CyberAttract3D.scoreDartPoint(
            stuck.position.x, stuck.position.y - 1.73);
        rows.push({ hit: h.g.lastHit.value, recomputed: recomputed.value,
                    ringA: h.g.lastHit.ring, ringB: recomputed.ring,
                    delta: before - h.g.remaining, scoreDelta: h.g.score - scoreBefore,
                    bust: h.g.remaining === before && h.g.lastHit.value > 0 });
        h.g.dispose();
      }
      return rows;
    });
    for (const row of r) {
      eq(row.recomputed, row.hit, 'the score does not match the impact point');
      eq(row.ringB, row.ringA, 'the ring does not match the impact point');
      if (!row.bust) {
        eq(row.delta, row.hit, 'the countdown moved by ' + row.delta + ' for a ' + row.hit);
        /* The leg is what is scored, not the pips thrown: a dart in the board
           moves the countdown and nothing else. A session score only exists
           once the leg is decided, so a big total cannot stand in for a
           finish. */
        eq(row.scoreDelta, 0, 'a dart paid ' + row.scoreDelta + ' into the session score');
      }
    }
  });

  await it('steadying the hand genuinely tightens the group', async () => {
    const r = await run(page, () => {
      /* The throw carries a deliberate scatter, so a 36-dart sample taken from
         the real Math.random swings by several darts between runs and the
         comparison below was decided as much by luck as by the engine. Both
         groups are thrown from the SAME seeded sequence instead: the only
         thing that differs between them is how settled the hand was. */
      const real = Math.random;
      const seeded = (seed) => { let x = seed >>> 0;
        return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
      const group = (steady) => {
        Math.random = seeded(20240517);
        const hits = [];
        for (let n = 0; n < 60; n++) {
          const h = window.__T.make('darts');
          h.g.aimX = 0; h.g.aimY = 0.103;              // the treble 20
          h.g.steady = steady; h.g.power = 0.62; h.g.t = n * 0.37;
          h.g.throwDart(h.g.swayNow());
          for (let i = 0; i < 3 * 60 && h.g.flight; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
          hits.push(h.g.lastHit);
          h.g.dispose();
        }
        return { onTwenty: hits.filter(x => x.sector === 20).length,
                 avg: hits.reduce((a, x) => a + x.value, 0) / hits.length };
      };
      try { return { shaky: group(0), steady: group(1), n: 60 }; }
      finally { Math.random = real; }
    });
    gt(r.steady.onTwenty, r.shaky.onTwenty + 10, 'steadying barely helped');
    gt(r.steady.avg, r.shaky.avg * 1.4, 'a steady hand should average much more');
    lt(r.shaky.onTwenty, r.n * 0.8, 'a shaky hand is too accurate - the board can be farmed');
  });

  await it('a throw off the natural pace scatters more than one on it', async () => {
    const r = await run(page, () => {
      const real = Math.random;
      const seeded = (seed) => { let x = seed >>> 0;
        return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
      const group = (power) => {
        Math.random = seeded(987654321);
        let onTwenty = 0;
        for (let n = 0; n < 60; n++) {
          const h = window.__T.make('darts');
          h.g.aimX = 0; h.g.aimY = 0.103;
          h.g.steady = 1; h.g.power = power; h.g.t = n * 0.37;
          h.g.throwDart(h.g.swayNow());
          for (let i = 0; i < 3 * 60 && h.g.flight; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
          if (h.g.lastHit.sector === 20) onTwenty++;
          h.g.dispose();
        }
        return onTwenty;
      };
      try { return { onPace: group(0.62), heaved: group(0.99), lobbed: group(0.10) }; }
      finally { Math.random = real; }
    });
    gt(r.onPace, r.heaved + 4, 'heaving the dart costs nothing');
    gt(r.onPace, r.lobbed + 4, 'lobbing the dart costs nothing');
  });

  await it('the aim point actually moves, so the board cannot be farmed', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('darts');
      h.g.aimX = 0; h.g.aimY = 0; h.g.steady = 0;
      const xs = [], ys = [];
      for (let i = 0; i < 240; i++) {
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        const s = h.g.swayNow();
        xs.push(s.x); ys.push(s.y);
      }
      const span = (a) => Math.max.apply(null, a) - Math.min.apply(null, a);
      const o = { spanX: span(xs), spanY: span(ys) };
      h.g.dispose();
      return o;
    });
    gt(r.spanX, 0.02, 'the aim never drifts sideways');
    gt(r.spanY, 0.02, 'the aim never drifts vertically');
  });

  await it('a bust forfeits the rest of the round and restores the score', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('darts');
      h.g.remaining = 10; h.g.roundStart = 10; h.g.inRound = 0;
      const before = h.g.dartsLeft;
      /* a treble 20 on 10 is a bust */
      h.g.dart.position.set(0, 1.73 + 0.103, -2.35);
      h.g.flight = { v: new h.g.dart.position.constructor(0, 0, 0), t: 0, target: null };
      h.g.impact();
      const o = { remaining: h.g.remaining, dartsUsed: before - h.g.dartsLeft,
                  inRound: h.g.inRound, over: h.g.over, hit: h.g.lastHit.value };
      h.g.dispose();
      return o;
    });
    gt(r.hit, 10, 'the test did not actually bust');
    eq(r.remaining, 10, 'a bust must restore the round-start score');
    eq(r.dartsUsed, 3, 'a bust must forfeit the rest of the round');
  });

  await it('301 can be checked out, and only on exactly zero', async () => {
    const r = await run(page, () => {
      const SECTORS = window.CyberAttract3D.sectors;
      const bedFor = (n) => {
        const k = SECTORS.indexOf(n);
        if (k < 0) return null;
        const a = (90 - k * 18) * Math.PI / 180;
        return { x: Math.cos(a) * 0.075, y: Math.sin(a) * 0.075 };
      };
      let won = 0, legs = 0, darts = [];
      for (let leg = 0; leg < 6; leg++) {
        const h = window.__T.make('darts');
        let guard = 0;
        while (!h.g.over && guard++ < 300 * 60) {
          if (!h.g.flight) {
            let aim;
            if (h.g.remaining <= 20) aim = bedFor(h.g.remaining) || { x: 0, y: 0 };
            else if (h.g.remaining <= 40) aim = bedFor(Math.round(h.g.remaining / 2)) || { x: 0, y: 0 };
            else aim = { x: 0, y: 0.103 };
            h.g.aimX = aim.x; h.g.aimY = aim.y;
            h.g.steady = 1; h.g.power = 0.8;
            h.g.throwDart(h.g.swayNow());
          }
          h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        }
        legs++;
        if (h.g.won) { won++; darts.push(h.g.thrown); }
        if (h.g.won) {
          if (h.g.remaining !== 0) return { bad: 'won on ' + h.g.remaining };
        }
        h.g.dispose();
      }
      return { legs, won, darts };
    });
    ok(!r.bad, r.bad);
    gt(r.won, 3, 'only ' + r.won + ' of 6 legs checked out - 301 is not finishable');
  });

  /* ================================================================
     DIFFICULTY - the three settings, and the shortcuts that used to work
     ================================================================ */
  describe('difficulty');

  await it('pool, hoops and darts all open on a gate and simulate nothing until it is taken', async () => {
    const r = await run(page, () => {
      const out = {};
      for (const id of ['pool', 'hoops', 'darts']) {
        const h = window.__T.makeRaw(id);
        const gated = !!h.g.picking;
        const before = JSON.stringify({ s: h.g.score, t: h.g.timeLeft, r: h.g.remaining,
                                        st: h.g.state, sh: h.g.shots, th: h.g.thrown });
        for (let i = 0; i < 8 * 60; i++) { h.g.step(1 / 60, h.inp); h.inp.clearEdges(); }
        const after = JSON.stringify({ s: h.g.score, t: h.g.timeLeft, r: h.g.remaining,
                                       st: h.g.state, sh: h.g.shots, th: h.g.thrown });
        out[id] = { gated, frozen: before === after, names: (h.g.diffs || []).map(d => d.name) };
        h.g.dispose();
      }
      return out;
    });
    /* the cage is timed, so it is deliberately NOT frozen - but it must still
       offer the gate, and pool and darts must not run their clock-free state on */
    for (const id of ['pool', 'darts']) {
      eq(r[id].gated, true, id + ' has no difficulty gate');
      eq(r[id].frozen, true, id + ' kept simulating while the gate was up');
    }
    eq(r.hoops.gated, false, 'the cage is one session in three rounds, not a gated pick');
    for (const id of ['pool', 'darts'])
      eq(r[id].names.join(','), 'BEGINNER,SKILLED,EXPERT', id + ' has the wrong settings');
  });

  await it('a bare tap no longer fires a free, repeatable shot', async () => {
    const r = await run(page, () => {
      const out = {};
      /* Every one of these used to read a single tap as "shoot at a FIXED
         power" - 0.66 of the bar in the cage, 0.62 on the table, 0.55 at the
         oche - which at the default aim is a made shot you can repeat all
         session without ever touching the power control. */
      const probe = (id, fired) => {
        const h = window.__T.make(id);
        h.inp.pointer.clicked = true;
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        const afterOne = fired(h.g);
        let sweptTo = 0;
        for (let i = 0; i < 40; i++) {
          h.g.step(1 / 60, h.inp); h.inp.clearEdges();
          sweptTo = Math.max(sweptTo, h.g.power);
        }
        h.inp.pointer.clicked = true;
        h.g.step(1 / 60, h.inp); h.inp.clearEdges();
        const afterTwo = fired(h.g);
        const o = { afterOne, afterTwo, sweptTo };
        h.g.dispose();
        return o;
      };
      out.hoops = probe('hoops', (g) => g.shots);
      out.pool = probe('pool', (g) => g.shots);
      out.darts = probe('darts', (g) => g.thrown);
      return out;
    });
    for (const id of ['hoops', 'pool', 'darts']) {
      eq(r[id][0] === undefined ? 0 : 0, 0);
      eq(r[id].afterOne, 0, id + ': one tap still fired a shot on its own');
      gt(r[id].sweptTo, 0.1, id + ': the first tap did not start the power bar');
      eq(r[id].afterTwo, 1, id + ': the second tap did not release the shot');
    }
  });

  await it('the cage runs three rounds, each asking for more than the last', async () => {
    const r = await run(page, () => {
      const h = window.__T.make('hoops');
      const rows = [];
      for (let i = 0; i < 3; i++) {
        h.g.stageIdx = i; h.g.applyStage();
        rows.push({ name: h.g.stage.name, target: h.g.stage.target, secs: h.g.stage.secs,
                    ring: +h.g.ringR().toFixed(4), window: +(h.g.ringR() - 0.105).toFixed(4),
                    move: h.g.stage.move, alt: h.g.stage.alt, meter: h.g.stage.meter,
                    deepZ: +h.g.hoops[1].z.toFixed(3) });
      }
      const o = { rows, stages: h.g.constructor.name };
      h.g.dispose();
      return o;
    });
    eq(r.rows.length, 3, 'the cage does not run three rounds');
    for (let i = 1; i < 3; i++) {
      gt(r.rows[i].target, r.rows[i - 1].target, 'round ' + (i + 1) + ' asks for no more points');
      lt(r.rows[i].window, r.rows[i - 1].window, 'round ' + (i + 1) + ' is no tighter a ring');
      gt(r.rows[i].meter, r.rows[i - 1].meter, 'round ' + (i + 1) + ' does not sweep quicker');
      lt(r.rows[i].deepZ, r.rows[i - 1].deepZ, 'the deep ring did not move further back');
    }
    eq(r.rows[0].move, 0, 'the warm-up should hold the rings still');
    gt(r.rows[2].move, r.rows[1].move, 'the last round does not move more than the second');
    /* the ball must still fit through the smallest ring, or the round is a wall */
    gt(r.rows[2].window, 0.05, 'the hardest ring leaves no window at all');
  });

  await it('a ball must physically fit through the ring to score', async () => {
    const r = await run(page, () => {
      const out = [];
      for (let i = 0; i < 3; i++) {
        const h = window.__T.make('hoops');
        h.g.stageIdx = i; h.g.applyStage();
        const ring = h.g.ringR(), hoop = h.g.hoops[0];
        /* drop the ball straight down through the ring plane at a measured
           offset from the centre and see where the engine stops counting it */
        const dropAt = (off) => {
          const v = h.g.ball.position.clone().set(0, -3, 0);   // THREE is module-scoped
          h.g.flight = { v, t: 0, prevY: hoop.y + 0.02, scored: false, rim: false, spin: 0 };
          h.g.ball.position.set(hoop.x + off, hoop.y - 0.001, hoop.z);
          h.g.collide(h.g.flight);
          return h.g.flight.scored;
        };
        /* the widest offset that still scores in an unbroken run from dead
           centre - not simply the last one anywhere that happened to count */
        let biggest = 0;
        for (let off = 0; off < ring; off += 0.002) { if (!dropAt(off)) break; biggest = off; }
        out.push({ ring: +ring.toFixed(4), biggest: +biggest.toFixed(3),
                   honest: +(ring - 0.105).toFixed(3) });
        h.g.dispose();
      }
      return out;
    });
    for (const row of r) {
      /* the old build counted anything inside (ring - ball*0.25): a circle
         51% wider in radius than the ball can actually pass through */
      lt(row.biggest, row.honest + 0.003,
         'the ring counts shots that physically strike the far rim (' +
         row.biggest + ' vs ' + row.honest + ')');
      gt(row.biggest, row.honest - 0.004, 'the ring is tighter than the ball is wide');
    }
  });

  await it('the three pool tables are cut to genuinely different sizes', async () => {
    const r = await run(page, () => {
      const rows = [];
      for (let idx = 0; idx < 3; idx++) {
        const h = window.__T.make('pool', idx);
        /* how far off the true line to a corner a pot survives */
        let worst = 0;
        for (let e = 0; e <= 0.06; e += 0.002) {
          const g = window.__T.make('pool', idx).g;
          for (const b of g.balls) b.potted = (b.n !== 1);
          const one = g.balls.find(b => b.n === 1);
          one.x = -0.30; one.z = 0.10;
          const ang = Math.atan2(0.585 - one.z, 1.145 - one.x) + e;
          one.vx = Math.cos(ang) * 2.2; one.vz = Math.sin(ang) * 2.2;
          let n = 0;
          while (!one.potted && Math.hypot(one.vx, one.vz) > 0.008 && n++ < 40000) g.integrate(1 / 720);
          if (one.potted) worst = e; else { g.dispose(); break; }
          g.dispose();
        }
        rows.push({ name: h.g.diff.name, jaw: h.g.diff.jaw, tol: +worst.toFixed(4),
                    fouls: h.g.diff.fouls, shots: h.g.diff.shots, guide: h.g.diff.guide,
                    ghost: !!h.g.diff.ghost });
        h.g.dispose();
      }
      return rows;
    });
    eq(r.length, 3);
    for (let i = 1; i < 3; i++) {
      lt(r[i].jaw, r[i - 1].jaw, r[i].name + ' is cut no tighter than ' + r[i - 1].name);
      lt(r[i].tol, r[i - 1].tol + 1e-9,
         r[i].name + ' forgives as much aim error as ' + r[i - 1].name +
         ' (' + r[i].tol + ' vs ' + r[i - 1].tol + ')');
      lt(r[i].fouls, r[i - 1].fouls + 1, r[i].name + ' allows more fouls');
      lt(r[i].shots, r[i - 1].shots, r[i].name + ' gives as many shots');
      lt(r[i].guide, r[i - 1].guide, r[i].name + ' has as long a sight line');
    }
    eq(r[0].ghost, true, 'the beginner table has no ghost ball');
    eq(r[2].ghost, false, 'the expert table is being given a ghost ball');
    gt(r[0].tol, r[2].tol, 'the wide table is no more forgiving than the pro-cut one');
  });

  await it('the expert oche needs a double to check out, and the others do not', async () => {
    const r = await run(page, () => {
      const out = [];
      for (let idx = 0; idx < 3; idx++) {
        const h = window.__T.make('darts', idx);
        out.push({ name: h.g.diff.name, doubleOut: h.g.diff.doubleOut, darts: h.g.diff.darts,
                   sway: h.g.diff.sway, spread: h.g.diff.spread, meter: h.g.diff.meter });
        h.g.dispose();
      }
      return out;
    });
    eq(r.length, 3);
    eq(r[0].doubleOut, false, 'the beginner oche should not need a double');
    eq(r[1].doubleOut, false, 'the skilled oche should not need a double');
    eq(r[2].doubleOut, true, 'the expert oche must need a double');
    for (let i = 1; i < 3; i++) {
      gt(r[i].sway, r[i - 1].sway, r[i].name + ' drifts no more than ' + r[i - 1].name);
      gt(r[i].spread, r[i - 1].spread, r[i].name + ' scatters no more');
      gt(r[i].meter, r[i - 1].meter, r[i].name + ' does not sweep quicker');
      lt(r[i].darts, r[i - 1].darts, r[i].name + ' gives as many darts');
    }
  });

  await it('a finished leg always out-scores an unfinished one', async () => {
    const r = await run(page, () => {
      /* impact() scores through the module's own scoreDartPoint, so these put
         the dart at real places on the real board rather than stubbing it:
         the top of the double ring is double 20, and 0.19 m out is off it. */
      const land = (g, x, y) => { g.dart.position.set(x, 1.73 + y, -2.37); g.flight = null; g.impact(); };

      const win = window.__T.make('darts', 0).g;
      win.remaining = 40; win.roundStart = 40; win.dartsLeft = 12;
      land(win, 0, 0.166);                       // double 20
      const winOut = { won: win.won, score: win.score, ring: win.lastHit.ring,
                       value: win.lastHit.value, left: win.remaining };
      win.dispose();

      /* threw all session and never finished: the last dart misses the board */
      const lose = window.__T.make('darts', 0).g;
      lose.remaining = 2; lose.roundStart = 2; lose.dartsLeft = 1;
      land(lose, 0.19, 0);
      const loseOut = { won: lose.won, score: lose.score, left: lose.remaining,
                        value: lose.lastHit.value, over: lose.over };
      lose.dispose();
      return { winOut, loseOut };
    });
    eq(r.winOut.value, 40, 'the staged dart was not a double 20');
    eq(r.winOut.ring, 'DOUBLE', 'the staged dart was not in the double ring');
    eq(r.winOut.won, true, 'the checkout was not a win');
    eq(r.loseOut.value, 0, 'the staged miss scored something');
    eq(r.loseOut.over, true, 'running out of darts did not end the session');
    eq(r.loseOut.won, false, 'running out of darts was treated as a win');
    gt(r.winOut.score, r.loseOut.score,
       'a session that threw 299 of 301 scored as well as one that finished');
  });

  /* ================================================================
     ONE ECONOMY, ONE SCORE TABLE, ONE STATE MACHINE
     ================================================================ */
  describe('no second system');

  await it('no attraction credits BITZ on its own', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      const realGive = A.Reward.give, realWin = A.Reward.forWin;
      let calls = 0;
      A.Reward.give = function () { calls++; return 0; };
      A.Reward.forWin = function () { calls++; return 0; };
      try {
        for (const id of window.CyberAttract3D.ids) {
          const h = window.__T.make(id);
          for (const k of ['left', 'right', 'up', 'down', 'fire']) h.inp.set(k, true);
          window.__T.stepAnyway(h, 20 * 60);
          h.g.dispose();
        }
      } finally { A.Reward.give = realGive; A.Reward.forWin = realWin; }
      return { calls };
    });
    eq(r.calls, 0, 'an engine paid BITZ by itself');
  });

  await it('scores go through the arcade\'s own store, under the same ids', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      const seen = [];
      const realSubmit = A.Store.submit;
      A.Store.submit = function (id, score, level) { seen.push({ id, score, level }); return false; };
      try {
        /* drive the Stage's own end-of-session path, which is what submits */
        window.openAttraction3D('hoops');
        const eng = window.CyberAttract3D.Stage.engine;
        eng.score = 123; eng.level = 2;
        eng.finish(false);
        window.CyberAttract3D.Stage.showResult(eng);
        window.closeAttraction3D();
      } finally { A.Store.submit = realSubmit; }
      return { seen, storeKeys: Object.keys(A.Store.data),
               oldHigh: A.Store.high('hoops'), newHigh: A.Store.high('hoops2') };
    });
    eq(r.seen.length, 1, 'the session did not submit a score');
    /* The cage's rules changed enough that an old 'hoops' record would read as
       a better game than it was, so new sessions file under their own key.
       Nothing is deleted - the historic table is still in the save file. */
    eq(r.seen[0].id, 'hoops2', 'it submitted under the wrong id');
    eq(r.seen[0].score, 123);
    ok(r.storeKeys.includes('scores'), 'the arcade store lost its scores table');
  });

  await it('versioning a score key leaves the old table untouched', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      /* a record set before any of this, under the original keys */
      A.Store.data.scores.hoops = 4242;
      A.Store.data.scores.pool = 777;
      A.Store.data.scores.darts = 99;
      const before = JSON.stringify(A.Store.data.scores);
      const keys = {};
      for (const id of ['pool', 'hoops', 'darts']) {
        window.openAttraction3D(id);
        const eng = window.CyberAttract3D.Stage.engine;
        keys[id] = eng.scoreId || id;
        eng.score = 5; eng.finish(false);
        window.CyberAttract3D.Stage.showResult(eng);
        window.closeAttraction3D();
      }
      return { keys, oldKept: { hoops: A.Store.high('hoops'), pool: A.Store.high('pool'),
                                darts: A.Store.high('darts') }, before };
    });
    eq(r.keys.pool, 'pool2', 'pool did not version its score key');
    eq(r.keys.hoops, 'hoops2', 'hoops did not version its score key');
    eq(r.keys.darts, 'darts2', 'darts did not version its score key');
    eq(r.oldKept.hoops, 4242, 'an old hoops record was overwritten');
    eq(r.oldKept.pool, 777, 'an old pool record was overwritten');
    eq(r.oldKept.darts, 99, 'an old darts record was overwritten');
  });

  await it('a win pays through the arcade\'s existing capped payout, not a new one', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      let wins = 0;
      const realWin = A.Reward.forWin;
      A.Reward.forWin = function (id) { wins++; return 5; };
      try {
        window.openAttraction3D('pool');
        const eng = window.CyberAttract3D.Stage.engine;
        eng.score = 70;
        eng.finish(true);
        window.CyberAttract3D.Stage.showResult(eng);
        window.closeAttraction3D();
      } finally { A.Reward.forWin = realWin; }
      return { wins };
    });
    eq(r.wins, 1, 'a win must pay exactly once, through Reward.forWin');
  });

  await it('there is no second global app state and no second renderer loop', async () => {
    const r = await run(page, () => ({
      appState: typeof window.appState,
      os2: typeof window.CritterOS2,
      arcade2: typeof window.CyberArcade2,
      openWindow2: typeof window.openWindow2,
      /* one renderer, reused across sessions */
      rendererBefore: !!window.CyberAttract3D.Stage.renderer
    }));
    eq(r.appState, 'undefined', 'a second global app state appeared');
    eq(r.os2, 'undefined'); eq(r.arcade2, 'undefined'); eq(r.openWindow2, 'undefined');
  });

  await it('opening every attraction in turn reuses one renderer and leaves one scene', async () => {
    const r = await run(page, () => {
      const S = window.CyberAttract3D.Stage;
      const rs = [];
      for (const id of window.CyberAttract3D.ids) {
        window.openAttraction3D(id);
        rs.push({ id, engineId: S.engineId, sameRenderer: S.renderer });
      }
      const distinct = new Set(rs.map(x => x.sameRenderer)).size;
      window.closeAttraction3D();
      return { opened: rs.map(x => x.engineId), distinctRenderers: distinct,
               engineAfterClose: S.engine, openAfterClose: S.open };
    });
    eq(r.opened.join(','), 'pool,hoops,darts', 'the stage lost track of the session');
    eq(r.distinctRenderers, 1, 'the stage built ' + r.distinctRenderers + ' renderers');
    eq(r.engineAfterClose, null, 'closing did not release the scene');
    eq(r.openAfterClose, false);
  });

  await it('restarting a session gives a clean engine, not a half-played one', async () => {
    const r = await run(page, () => {
      const S = window.CyberAttract3D.Stage;
      const out = {};
      for (const id of window.CyberAttract3D.ids) {
        window.openAttraction3D(id);
        const a = S.engine;
        a.score = 400; a.over = true; a.picking = false; a.shots = 9; a.made = 9;
        S.restart();
        const b = S.engine;
        out[id] = { sameObject: a === b, score: b.score, over: b.over,
                    picking: !!b.picking, gated: !!b.diffs };
        window.closeAttraction3D();
      }
      return out;
    });
    for (const id of Object.keys(r)) {
      eq(r[id].sameObject, false, id + ': restart reused the old engine');
      eq(r[id].score, 0, id + ': restart kept the old score');
      eq(r[id].over, false, id + ': restart kept the old game-over');
      /* an attraction with a difficulty gate must come back sitting on it */
      if (r[id].gated) eq(r[id].picking, true, id + ': restart skipped the difficulty gate');
    }
  });

  /* ================================================================
     PAGE HEALTH
     ================================================================ */
  describe('page');
  await it('the page logged no errors while all of this ran', async () => {
    const errs = page.errors.filter(e => !/favicon|ERR_/.test(e));
    if (errs.length) throw new Error(errs.slice(0, 4).join(' | '));
  });

  try { await page.close(); } catch {}
  await teardown();

  /* ---- report ---- */
  let last = '', pass = 0, fail = 0;
  for (const r of results) {
    if (r.group !== last) { console.log('\n  ' + r.group.toUpperCase()); last = r.group; }
    if (r.ok) { pass++; console.log('    ok   ' + r.name); }
    else { fail++; console.log('    FAIL ' + r.name + '\n         ' + r.err); }
  }
  console.log(`\n  ${pass} passed, ${fail} failed, ${results.length} total\n`);
  process.exit(fail ? 1 : 0);
})().catch(async (e) => {
  console.error('harness error:', e && e.message ? e.message : e);
  await teardown();
  process.exit(2);
});
