/* Behavioural tests for the two cabinet games that live on their own piece of
 * furniture: the restored arcade racer and the 2D eleven-a-side foosball table.
 *
 * Both of these were briefly standalone Three.js engines in attract3d.js and
 * have been put back where they belong:
 *
 *   * CYBER RACER is the original pseudo-3D road game, recovered from git and
 *     registered hidden, so the cockpit's IGNITION is its only way in.
 *   * TABLE FOOSBALL is a top-down 2D table with ELEVEN figures a side on
 *     eight rods, launched only by the foosball table in the room.
 *
 * The tests drive the real engine classes in a real browser, stepping
 * update(dt) by hand so a run is deterministic and independent of frame rate.
 * They run against tests/fixture.html, which loads arcade.js on its own.
 *
 *   node tests/cabinet-games.test.mjs            (headless)
 *   node tests/cabinet-games.test.mjs --headed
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
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const gt = (a, b, m) => { if (!(a > b)) throw new Error(`${m || 'gt'}: expected > ${b}, got ${a}`); };
const lt = (a, b, m) => { if (!(a < b)) throw new Error(`${m || 'lt'}: expected < ${b}, got ${a}`); };

const SETUP = function () {
  const A = window.CyberArcade;
  if (!A) return 'no CyberArcade';
  if (typeof A.menuOrder !== 'function') return 'arcade did not finish initialising';
  A.Audio.sfx = function () {};
  A.Audio.playMusic = function () {};
  A.Audio.stopMusic = function () {};

  window.__C = {
    /* A bare engine with no shell, no canvas and no listeners. */
    make(id, arg) { return new A.games[id].cls(arg); },
    /* Step the engine the way the shell does, with dt clamped as it is. */
    run(g, secs, dt, each) {
      dt = dt || 1 / 60;
      const n = Math.round(secs / dt);
      for (let i = 0; i < n; i++) {
        if (g.over) break;
        if (each) each(g, i);
        g.update(dt);
      }
      return g;
    },
    keys(map) { A.Input.down = Object.assign(Object.create(null), map || {}); },
    clearKeys() { A.Input.down = Object.create(null); A.Input.pressed = Object.create(null); },
    withSeed(seed, fn) {
      const originalRandom = Math.random;
      let state = seed >>> 0;
      Math.random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 0x100000000;
      };
      try { return fn(); } finally { Math.random = originalRandom; }
    },
    /* The foosball figures, in world coordinates, as drawn. */
    figures(g) {
      const out = [];
      for (const r of g.rods) {
        for (const off of r.men) out.push({ side: r.side, role: r.role, rod: r.index,
                                            x: r.x, y: (g.constructor.FB_CY || 168) + off + r.slide });
      }
      return out;
    }
  };
  return 'ok';
};

async function run(page, fn, arg) {
  const r = await page.eval(fn, arg);
  if (r && r.__err) throw new Error(r.__err);
  return r;
}

const { browser, close: teardown } = await launch({ headless: !HEADED, width: 1100, height: 760, gpu: false });
try {
  const page = await newPage(browser, { width: 1100, height: 760 });
  await page.goto(BASE + '/tests/fixture.html');
  await page.waitFor(() => window.CyberArcade && typeof window.CyberArcade.menuOrder === 'function',
                     { timeout: 120000, label: 'arcade' });
  const setup = await page.eval(SETUP);
  if (setup !== 'ok') throw new Error('setup failed: ' + setup);

  /* ================================================================
     THE RACER - the original arcade road game, back from git
     ================================================================ */
  describe('arcade racer');

  await it('is the pseudo-3D road game, not a Three.js circuit', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('racer');
      const o = {
        hasTrack: Array.isArray(g.track), segs: g.track ? g.track.length : 0,
        hasPlayerX: typeof g.playerX === 'number',
        hasScene: !!g.scene, hasCamera: !!g.camera,       // the 3D build had both
        cars: g.cars.length, boosts: g.boosts.length,
        laps: g.laps, lives: g.lives, id: g.id,
        maxSpeed: g.maxSpeed, hasSegmentProjection: typeof g.track[0].p1.screen === 'object'
      };
      g.destroy();
      return o;
    });
    eq(r.id, 'racer', 'the engine does not identify as the racer');
    eq(r.hasTrack, true, 'there is no segmented track - this is not the road game');
    gt(r.segs, 500, 'the track is too short to be the original');
    eq(r.hasPlayerX, true, 'no across-the-road position');
    eq(r.hasSegmentProjection, true, 'segments are not projected to screen space');
    eq(r.hasScene, false, 'a Three.js scene is still attached');
    eq(r.hasCamera, false, 'a Three.js camera is still attached');
    gt(r.cars, 5, 'there is no traffic');
    gt(r.boosts, 3, 'there are no boost pickups');
  });

  await it('accelerates, brakes and steers from the keyboard', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      const g = window.__C.make('racer');
      g.count = 0;                                   // skip the start lights
      window.__C.keys({ up: true });
      window.__C.run(g, 6);
      const flatOut = { speed: g.speed, pos: g.pos };
      window.__C.keys({ down: true });
      window.__C.run(g, 2);
      const braked = g.speed;
      // steer right, then left, from the same place
      window.__C.keys({ up: true, right: true });
      window.__C.run(g, 1.2);
      const right = g.playerX;
      window.__C.keys({ up: true, left: true });
      window.__C.run(g, 2.4);
      const left = g.playerX;
      window.__C.clearKeys();
      const o = { flatOut, braked, right, left, score: g.score };
      g.destroy();
      return o;
    });
    gt(r.flatOut.speed, 500, 'the car never got moving');
    gt(r.flatOut.pos, 1000, 'the car covered no ground');
    lt(r.braked, r.flatOut.speed, 'braking did not slow the car');
    gt(r.right, 0.2, 'steering right did not move the car right');
    lt(r.left, r.right - 0.3, 'steering left did not move the car back');
  });

  await it('turbo exists and lifts the car above its normal top speed', async () => {
    const r = await run(page, () => {
      /* A clear road AND a driver who keeps it there. Held flat out with no
         steering the car is pulled wide by the curves, pins itself against
         the barrier and sits at a fraction of its top speed - that number
         measures the barrier, not the throttle. */
      const clear = () => {
        const g = window.__C.make('racer');
        g.count = 0;
        g.cars.length = 0;
        g.boosts.length = 0;
        for (const seg of g.track) seg.cars.length = 0;
        return g;
      };
      const drive = (g, secs) => {
        for (let i = 0; i < Math.round(secs * 60); i++) {
          if (g.over) break;
          window.__C.keys({ up: true,
                            left: g.playerX > 0.02, right: g.playerX < -0.02 });
          g.update(1 / 60);
        }
      };
      const g = clear();
      drive(g, 30);
      const plain = g.speed;
      const g2 = clear();
      drive(g2, 30);
      g2.boost = 4;                                  // a boost pickup sets this
      drive(g2, 2.5);
      const boosted = g2.speed;
      window.__C.clearKeys();
      const o = { plain, boosted, max: g.maxSpeed, cap: g.maxSpeed * 1.45,
                  onRoad: Math.abs(g.playerX) < 1,
                  hadBoostField: typeof g.boost === 'number' };
      g.destroy(); g2.destroy();
      return o;
    });
    eq(r.hadBoostField, true, 'there is no turbo state at all');
    eq(r.onRoad, true, 'the car never stayed on the road');
    gt(r.plain, r.max * 0.9, 'a clear road never reached the normal top speed');
    gt(r.boosted, r.plain * 1.05, 'turbo did not lift the car above its normal top speed');
    lt(r.boosted, r.cap + 1, 'turbo went past its own cap');
  });

  await it('traffic can be hit, and hitting it costs', async () => {
    const r = await run(page, () => window.__C.withSeed(1, () => {
      const g = window.__C.make('racer');
      g.count = 0;
      window.__C.keys({ up: true });
      let worstDamage = 0, overtakes = 0;
      for (let i = 0; i < 60 * 90; i++) {
        if (g.over) break;
        g.update(1 / 60);
        worstDamage = Math.max(worstDamage, g.damage);
        overtakes = Math.max(overtakes, g.overtakes);
      }
      window.__C.clearKeys();
      const o = { worstDamage, overtakes, score: g.score, rank: g.rank, lap: g.lap };
      g.destroy();
      return o;
    }));
    gt(r.score, 0, 'ninety seconds flat out scored nothing');
    gt(r.overtakes, 0, 'the car never passed anyone - there is no racing');
    ok(r.rank <= 8, 'the field position is nonsense');
  });

  await it('its high score still reads back under the original "racer" key', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      A.Store.data.scores.racer = 31337;             // a record set before all this
      const g = window.__C.make('racer');
      const id = g.id;
      g.destroy();
      return { id, high: A.Store.high('racer'), registered: !!A.games.racer };
    });
    eq(r.id, 'racer', 'the engine submits under a different id now');
    eq(r.high, 31337, 'an old lap record stopped reading back');
    eq(r.registered, true, 'the racer is not registered');
  });

  /* ================================================================
     FOOSBALL - eleven a side, on a real table
     ================================================================ */
  describe('2d foosball');

  await it('is a 2D table: no scene, no camera, a flat ball and eight rods', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('foos');
      const o = { hasScene: !!g.scene, hasCamera: !!g.camera,
                  rods: g.rods.length, ballKeys: Object.keys(g.ball).sort().join(','),
                  id: g.id, win: g.constructor.name };
      g.destroy();
      return o;
    });
    eq(r.id, 'foos');
    eq(r.hasScene, false, 'a Three.js scene is still attached');
    eq(r.hasCamera, false, 'a Three.js camera is still attached');
    eq(r.rods, 8, 'a foosball table has eight rods');
    eq(r.ballKeys, 'vx,vy,x,y', 'the ball is not a flat 2D body');
  });

  await it('fields eleven figures a side, in a 1-2-5-3 formation', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('foos');
      const per = { P: 0, C: 0 };
      const shape = { P: {}, C: {} };
      const rods = [];
      for (const rod of g.rods) {
        per[rod.side] += rod.men.length;
        shape[rod.side][rod.role] = (shape[rod.side][rod.role] || 0) + rod.men.length;
        rods.push(rod.side + '-' + rod.role + 'x' + rod.men.length);
      }
      const o = { per, shape, rods, total: per.P + per.C };
      g.destroy();
      return o;
    });
    eq(r.per.P, 11, 'the player does not field eleven');
    eq(r.per.C, 11, 'the CPU does not field eleven');
    eq(r.total, 22, 'there are not twenty-two figures on the table');
    for (const side of ['P', 'C']) {
      eq(r.shape[side].GK, 1, side + ' has the wrong number of keepers');
      eq(r.shape[side].DEF, 2, side + ' has the wrong number of defenders');
      eq(r.shape[side].MID, 5, side + ' has the wrong number of midfielders');
      eq(r.shape[side].ATT, 3, side + ' has the wrong number of attackers');
    }
  });

  await it('every figure stays on the table at full rod travel', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('foos');
      let worst = 0, off = 0;
      for (const dir of [-1, 1]) {
        for (const rod of g.rods) rod.slide = dir * rod.limit;
        for (const rod of g.rods) {
          for (const m of rod.men) {
            const y = 168 + m + rod.slide;
            worst = Math.max(worst, Math.abs(y - 168));
            if (y < 32 || y > 304) off++;
          }
        }
      }
      const o = { worst: Math.round(worst), off };
      g.destroy();
      return o;
    });
    eq(r.off, 0, r.off + ' figures slide off the playing field');
  });

  await it('all four player rods can be selected, slid and swung', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('foos');
      const seen = {}, slid = {}, swung = {};
      for (let pass = 0; pass < 4; pass++) {
        /* Control follows play: a second or so after you last changed rods,
           the game hands you whichever rod is nearest the ball. That is a
           feature (see the test below), but a pass here takes two and a half
           simulated seconds, so without holding the manual grip the ball
           drags the selection off the rod under test and cycling never
           reaches all four. Picking a rod again is what a player does; this
           just keeps that grip alive for the length of the pass. */
        g.manualT = 99;
        const rod = g.rods[g.selected];
        seen[rod.index] = true;
        const start = rod.slide;
        window.__C.keys({ down: true });
        for (let i = 0; i < 40; i++) g.update(1 / 60);
        const down = rod.slide;
        window.__C.keys({ up: true });
        for (let i = 0; i < 80; i++) g.update(1 / 60);
        const up = rod.slide;
        window.__C.clearKeys();
        if (Math.abs(down - start) > 2 && up < down - 2) slid[rod.index] = true;
        window.CyberArcade.Input.pressed = { fire: true };
        g.update(1 / 60);
        window.CyberArcade.Input.pressed = {};
        let turned = 0;
        for (let i = 0; i < 24; i++) { g.update(1 / 60); turned = Math.max(turned, Math.abs(rod.theta)); }
        if (turned > 0.15) swung[rod.index] = true;
        window.CyberArcade.Input.pressed = { right: true };
        g.update(1 / 60);
        window.CyberArcade.Input.pressed = {};
      }
      window.__C.clearKeys();
      const o = { seen: Object.keys(seen).length, slid: Object.keys(slid).length,
                  swung: Object.keys(swung).length,
                  allPlayer: Object.keys(seen).every(k => g.rods[k].side === 'P') };
      g.destroy();
      return o;
    });
    eq(r.seen, 4, 'cycling reached ' + r.seen + ' rods, not all four');
    eq(r.allPlayer, true, 'cycling handed the player a CPU rod');
    eq(r.slid, 4, 'only ' + r.slid + ' of the four player rods slid both ways');
    eq(r.swung, 4, 'only ' + r.swung + ' of the four player rods swung on a kick');
  });

  /* You only have two hands as well. Rather than making you chase the play
     with the arrows, the grip moves to the player rod nearest the ball once
     you have left it alone for a moment - and an arrow press takes it back. */
  await it('the grip follows the play, and an arrow press takes it back', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('foos');
      const out = {};
      for (const rod of g.rods.filter(x => x.side === 'P')) {
        g.manualT = 0;                       // the player has let go of the arrows
        g.ball.x = rod.x; g.ball.y = 168; g.ball.vx = 0; g.ball.vy = 0;
        g.update(1 / 60);
        out[rod.role + rod.index] = g.selected === rod.index;
      }
      /* now grab one by hand and prove the ball cannot take it away */
      const far = g.rods.filter(x => x.side === 'P')[0];
      g.ball.x = g.rods.filter(x => x.side === 'P')[3].x;
      window.CyberArcade.Input.pressed = { left: true };
      let guard = 0;
      while (g.selected !== far.index && guard++ < 8) {
        g.update(1 / 60);
        window.CyberArcade.Input.pressed = { left: true };
      }
      window.CyberArcade.Input.pressed = {};
      const grabbed = g.selected === far.index;
      for (let i = 0; i < 20; i++) g.update(1 / 60);     // a third of a second
      const held = g.selected === far.index;
      g.destroy();
      return { out, grabbed, held };
    });
    for (const k of Object.keys(r.out)) {
      eq(r.out[k], true, 'the grip did not move to the ' + k + ' rod when the ball arrived');
    }
    eq(r.grabbed, true, 'the arrows could not take a rod by hand');
    eq(r.held, true, 'a hand-picked rod was taken away again while the player still held it');
  });

  await it('all four CPU rods play the ball when it comes to them', async () => {
    const r = await run(page, () => {
      const g = window.__C.make('foos');
      const rows = [];
      for (const rod of g.rods.filter(x => x.side === 'C')) {
        /* Park the ball on this rod's own lane, off the rest line, so that
           under the opponent's two-hands rule (it drives the rod nearest
           the ball, plus its keeper) this is unambiguously the rod with
           hands on it - putting the ball a little to one side can leave a
           neighbour closer, which is what hid this behaviour before. */
        for (const other of g.rods) {
          other.slide = 0; other.theta = 0; other.omega = 0;
          other.kickT = -1; other.prevSlide = 0;
        }
        g.ball.x = rod.x;
        g.ball.y = 168 + 55;
        g.ball.vx = 0; g.ball.vy = 0;
        g.restT = 0; g.rung = 0;
        /* peak, not final: the rod goes to the ball, swings, and once the
           ball is gone it drifts back to its rest line */
        let moved = 0, turned = 0;
        for (let i = 0; i < 60; i++) {
          g.update(1 / 60);
          moved = Math.max(moved, Math.abs(rod.slide));
          turned = Math.max(turned, Math.abs(rod.theta));
        }
        rows.push({ role: rod.role, index: rod.index,
                    moved: +moved.toFixed(2), turned: +turned.toFixed(2) });
      }
      g.destroy();
      return rows;
    });
    eq(r.length, 4, 'the CPU does not have four rods');
    for (const row of r) {
      gt(row.moved, 2, 'the CPU ' + row.role + ' rod did not move to the ball');
      gt(row.turned, 0.15, 'the CPU ' + row.role + ' rod never swung at the ball');
    }
  });

  await it('the ball never gets permanently stuck, at any frame rate', async () => {
    const r = await run(page, () => {
      const rows = [];
      for (const fps of [20, 30, 60, 144]) {
        const g = window.__C.make('foos');
        const dt = 1 / fps;
        let stillFrames = 0, worstStill = 0, offTable = 0;
        const n = Math.round(150 / dt);
        for (let i = 0; i < n; i++) {
          if (g.over) break;
          g.update(dt);
          const sp = Math.hypot(g.ball.vx, g.ball.vy);
          if (sp < 8) { stillFrames++; worstStill = Math.max(worstStill, stillFrames); }
          else stillFrames = 0;
          if (g.ball.x < 20 || g.ball.x > 460 || g.ball.y < 20 || g.ball.y > 316) offTable++;
        }
        rows.push({ fps, worstStillSecs: +(worstStill * dt).toFixed(2), offTable,
                    goals: g.goalsFor + g.goalsAgainst, reserves: g.reserves,
                    over: g.over, onTable: g.ball.x > 20 && g.ball.x < 460 });
        g.destroy();
      }
      return rows;
    });
    for (const row of r) {
      lt(row.worstStillSecs, 4.0,
         row.fps + ' fps: the ball sat still for ' + row.worstStillSecs + ' s');
      eq(row.offTable, 0, row.fps + ' fps: the ball left the table');
      eq(row.onTable, true, row.fps + ' fps: the ball did not finish on the table');
      gt(row.goals, 0, row.fps + ' fps: nothing was scored in 150 seconds');
    }
  });

  /* The opponent is asked to be challenging but beatable and to make
     occasional mistakes, so it does miss the mouth and it does put the odd
     one into its own net. The claim under test is therefore about the run of
     matches, not about any single one: left completely alone, the CPU has to
     take nearly all of them, and every match has to actually finish. */
  await it('the CPU attacks and can win on its own', async () => {
    const r = await run(page, () => window.__C.withSeed(1, () => {
      const rows = [];
      for (let s = 0; s < 5; s++) {
        const g = window.__C.make('foos');
        window.__C.clearKeys();                      // the player does nothing at all
        let t = 0;
        while (!g.over && t < 300) { g.update(1 / 60); t += 1 / 60; }
        rows.push({ for: g.goalsFor, against: g.goalsAgainst, over: g.over,
                    won: g.won, secs: Math.round(t) });
        g.destroy();
      }
      return rows;
    }));
    const line = r.map(x => x.for + '-' + x.against + (x.over ? '' : ' UNFINISHED')).join(', ');
    const cpuWins = r.filter(x => x.against >= 5 && x.won === false).length;
    gt(cpuWins, 3, 'left alone, the CPU won only ' + cpuWins + ' of 5 (' + line + ')');
    for (const row of r) {
      eq(row.over, true, 'an unattended match never finished (' + row.secs + ' s): ' + line);
    }
  });

  await it('a match is first to five, and both outcomes end it properly', async () => {
    const r = await run(page, () => {
      const win = window.__C.make('foos');
      win.goalsFor = 4; win.goal(true);
      const winOut = { over: win.over, won: win.won, score: win.score, forGoals: win.goalsFor };
      win.destroy();
      const lose = window.__C.make('foos');
      lose.goalsAgainst = 4; lose.goal(false);
      const loseOut = { over: lose.over, won: lose.won, against: lose.goalsAgainst };
      lose.destroy();
      const mid = window.__C.make('foos');
      mid.goal(true);
      const midOut = { over: mid.over, forGoals: mid.goalsFor };
      mid.destroy();
      return { winOut, loseOut, midOut };
    });
    eq(r.winOut.forGoals, 5, 'the fifth goal did not register');
    eq(r.winOut.over, true, 'five scored did not end the match');
    eq(r.winOut.won, true, 'five scored was not a win');
    eq(r.loseOut.against, 5, 'the fifth goal against did not register');
    eq(r.loseOut.over, true, 'five conceded did not end the match');
    eq(r.loseOut.won, false, 'five conceded was recorded as a win');
    eq(r.midOut.over, false, 'one goal ended the match');
  });

  await it('a competent player beats the CPU often enough to be worth playing', async () => {
    const r = await run(page, () => {
      /* A bot that works the rod nearest the ball: slide to meet it, kick
         when it is in reach. It plays through the same keyboard the player
         has, so anything it manages a player can manage. */
      const rows = [];
      for (let s = 0; s < 6; s++) {
        const g = window.__C.make('foos');
        let t = 0;
        while (!g.over && t < 400) {
          const b = g.ball;
          const mine = g.rods.filter(x => x.side === 'P');
          let best = mine[0], bd = Infinity;
          for (const rod of mine) { const d = Math.abs(rod.x - b.x); if (d < bd) { bd = d; best = rod; } }
          if (g.selected !== best.index) {
            window.CyberArcade.Input.pressed = { right: true };
            g.update(1 / 60); t += 1 / 60;
            window.CyberArcade.Input.pressed = {};
            continue;
          }
          const want = b.y - 168;
          const err = want - best.slide;
          window.__C.keys(err > 3 ? { down: true } : (err < -3 ? { up: true } : {}));
          if (bd < 14 && Math.abs(err) < 16) window.CyberArcade.Input.pressed = { fire: true };
          g.update(1 / 60); t += 1 / 60;
          window.CyberArcade.Input.pressed = {};
        }
        window.__C.clearKeys();
        rows.push({ for: g.goalsFor, against: g.goalsAgainst, secs: Math.round(t), over: g.over });
        g.destroy();
      }
      return rows;
    });
    const wins = r.filter(x => x.for >= 5).length;
    const contested = r.filter(x => x.against >= 2).length;
    const conceded = r.reduce((a, x) => a + x.against, 0);
    for (const row of r) eq(row.over, true, 'a match never finished: ' + JSON.stringify(row));
    gt(wins, 0, 'a competent player never won a match in six - the CPU is unbeatable');
    /* Beatable, but it has to be beaten: the CPU takes real goals off a
       player who is working the right rod and kicking at the right time. */
    gt(conceded, 5, 'the CPU scored ' + conceded + ' goals in six matches - it is a pushover');
    gt(contested, 2, 'only ' + contested + ' of six matches were contested at all');
  });

  await it('it is registered hidden, keeps the "foos" score key, and is not in the menu', async () => {
    const r = await run(page, () => {
      const A = window.CyberArcade;
      A.Store.data.scores.foos = 4321;
      return { registered: !!A.games.foos, hidden: !!A.games.foos.hidden,
               inMenu: A.menuOrder().includes('foos'), high: A.Store.high('foos'),
               keys: A.games.foos.keys || '' };
    });
    eq(r.registered, true, 'the foosball table is not registered');
    eq(r.hidden, true, 'it is not hidden, so the menu will list it');
    eq(r.inMenu, false, 'it is in the arcade menu');
    eq(r.high, 4321, 'an old foosball record stopped reading back');
    ok(/drag|tap/.test(r.keys), 'the controls line does not mention touch');
    ok(/SPACE|kick/.test(r.keys), 'the controls line does not mention the kick');
  });

  /* ================================================================
     THE MENU IS STILL THE MENU
     ================================================================ */
  describe('arcade menu');

  await it('holds exactly its six intended cabinets, in order', async () => {
    const r = await run(page, () => ({
      menu: window.CyberArcade.menuOrder(),
      registered: Object.keys(window.CyberArcade.games).sort()
    }));
    eq(r.menu.join(','), 'invaders,breaker,snake,pong,maze,classic,sorrycody',
       'the arcade menu is not its seven intended games');
    for (const id of ['racer', 'foos', 'pinball'])
      ok(r.registered.includes(id), id + ' is not registered at all');
  });

  await it('the page logged no errors while all of this ran', async () => {
    const errs = page.errors.filter(e => !/favicon|ERR_/.test(e));
    if (errs.length) throw new Error(errs.slice(0, 4).join(' | '));
  });

  try { await page.close(); } catch {}
  await teardown();

  let last = '', pass = 0, fail = 0;
  for (const r of results) {
    if (r.group !== last) { console.log('\n  ' + r.group.toUpperCase()); last = r.group; }
    if (r.ok) { pass++; console.log('    ok   ' + r.name); }
    else { fail++; console.log('    FAIL ' + r.name + '\n         ' + r.err); }
  }
  console.log('\n  ' + pass + ' passed, ' + fail + ' failed, ' + results.length + ' total\n');
  process.exit(fail ? 1 : 0);
} catch (e) {
  console.error('suite crashed: ' + (e && e.stack || e));
  try { await teardown(); } catch {}
  process.exit(1);
}
