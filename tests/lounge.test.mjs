/* Behavioural tests for the Luxury Arcade Lounge features in lounge.js.
 *
 * Runs against tests/lounge-fixture.html, which loads the real lounge.js and
 * the real arcade.js but stands in for crib.js and crib3d.js with recording
 * stubs. Because the stubs record, these tests can assert that a feature
 * actually drove the site's own hook with the right argument - that a
 * lighting scene called setCrib3DTheme, that an agility station called
 * playCritterAction - rather than only that a button exists.
 *
 *   node tests/lounge.test.mjs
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
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || 'eq'}: expected ${b}, got ${a}`); };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const gt = (a, b, m) => { if (!(a > b)) throw new Error(`${m || 'gt'}: expected > ${b}, got ${a}`); };
const has = (s, sub, m) => { if (!String(s).toLowerCase().includes(sub.toLowerCase())) throw new Error(`${m || 'has'}: "${sub}" not in "${String(s).slice(0,120)}"`); };
const hasNot = (s, sub, m) => { if (String(s).toLowerCase().includes(sub.toLowerCase())) throw new Error(`${m || 'hasNot'}: "${sub}" WAS in text`); };
const hasNoWord = (s, word, m) => { if (new RegExp(`\\b${word}\\b`, 'i').test(String(s))) throw new Error(`${m || 'hasNoWord'}: "${word}" WAS in text`); };

let _close = null;
const teardown = async () => { if (_close) { const f = _close; _close = null; try { await f(); } catch {} } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { teardown().then(() => process.exit(130)); });

(async () => {
  const { browser, close } = await launch({ headless: true, width: 1280, height: 900 });
  _close = close;
  const page = await newPage(browser, { width: 1280, height: 900 });
  await page.goto(BASE + '/tests/lounge-fixture.html');
  await page.waitFor(() => !!window.CribLounge && !!window.CyberArcade, { timeout: 60000, label: 'fixture' });
  const run = (fn, ...a) => page.eval(fn, ...a);
  // a clean slate between tests
  const reset = () => run(() => {
    window.__calls = []; window.__acted = []; window.__claimed = {};
    window.state = { bitz: 250, energy: 95, activeCritterId: 'iggybyte' };
    document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden'));
    /* A 3D attraction is not a .y2k-window, so hiding the panels does not stop
       it. Left open it keeps its own render loop running, and under a software
       rasteriser that starves the page's timers - which shows up as a later
       animation-driven test timing out rather than as anything to do with the
       attraction. Shut any session down explicitly. */
    if (typeof window.closeAttraction3D === 'function') window.closeAttraction3D();
    const L = window.CribLounge;
    L.bar.poured = false; L.bar.lastServe = 0; L.bar.served = 0;
    L.agility.running = false; L.agility.lastRun = 0;
    return true;
  });

  /* ================= api ================= */
  describe('lounge api');
  await it('every lounge panel is registered and opens with content', async () => {
    await reset();
    const r = await run(() => {
      const ids = { hub:'win-lounge-hub', gp:'win-cybergp', bar:'win-minibar', agility:'win-agility',
                    table:'win-lounge', cinema:'win-cinema', map:'win-map', trophy:'win-trophy' };
      const out = {};
      for (const k of Object.keys(ids)) {
        window.CribLounge.open(k);
        const w = document.getElementById(ids[k]);
        out[k] = { open: !!(w && !w.classList.contains('hidden')), len: w ? w.textContent.length : 0 };
      }
      return out;
    });
    for (const k of Object.keys(r)) {
      eq(r[k].open, true, k + ' did not open');
      gt(r[k].len, 60, k + ' panel looks empty');
    }
  });

  await it('the documented globals all exist', async () => {
    const r = await run(() => ['openLoungeHub','openCyberGP','openMiniBar','openAgilityCenter',
      'openLoungeTable','openCinemaWall','openFloorplan','openCollectibles']
      .map(g => [g, typeof window[g]]));
    for (const [g, t] of r) eq(t, 'function', g);
  });

  /* ================= cyber gp ================= */
  describe('cyber gp');
  /* The cockpit fronts the original pseudo-3D arcade racer in arcade.js.
     The important half of this test is the second half: igniting must drop
     straight into the game by id and never show the arcade MENU, because the
     racer is registered hidden and the cockpit is its only way in. */
  await it('ignition starts the arcade racer directly, never the arcade menu', async () => {
    await reset();
    const r = await run(() => {
      window.openCyberGP();
      const launched = window.CribLounge.gp.launch();
      const arc = window.cyberArcadeState();
      const a3 = window.attraction3DState();
      try { window.CyberArcade.close(); } catch (e) {}
      try { window.closeAttraction3D(); } catch (e) {}
      return { launched, arcadeOpen: arc.open, arcadeGame: arc.gameId,
               arcadeState: arc.state, a3Open: a3.open };
    });
    eq(r.launched, true, 'launch reported success');
    eq(r.arcadeOpen, true, 'the arcade shell is up');
    eq(r.arcadeGame, 'racer', 'it started the racer specifically');
    eq(r.arcadeState, 'PLAYING', 'it went straight into the game, not the menu');
    eq(r.a3Open, false, 'no 3D attraction session may open');
  });

  await it('the cockpit holds no race logic of its own', async () => {
    const r = await run(() => {
      const gp = window.CribLounge.gp;
      return { update: typeof gp.update, score: typeof gp.score,
               lap: typeof gp.lap, keys: Object.keys(gp) };
    });
    eq(r.update, 'undefined', 'cockpit must not run its own update loop');
    eq(r.score, 'undefined', 'cockpit must not keep its own score');
    eq(r.lap, 'undefined', 'cockpit must not keep its own lap state');
  });

  await it('opening or revving the cockpit never pays BITZ', async () => {
    await reset();
    const r = await run(() => {
      const before = window.state.bitz;
      window.openCyberGP();
      for (let i = 0; i < 12; i++) window.CribLounge.gp.rev();
      window.CribLounge.gp.refreshBest();
      return { before, after: window.state.bitz,
               claims: window.__calls.filter(c => c.name === 'claimOnce').length };
    });
    eq(r.after, r.before, 'BITZ unchanged');
    eq(r.claims, 0, 'no payout attempted');
  });

  await it('the panel says plainly that the dials are not telemetry', async () => {
    const t = await run(() => { window.openCyberGP(); return document.getElementById('win-cybergp').textContent; });
    has(t, 'not telemetry', 'honesty note');
    has(t, 'CYBER RACER', 'says what ignition actually opens');
    has(t, 'high-score entry', 'says the old best still reads back');
  });

  /* ================= mini-bar ================= */
  describe('smart mini-bar');
  await it('choosing a drink changes the selection and the fridge light', async () => {
    await reset();
    const r = await run(() => {
      window.openMiniBar();
      const L = window.CribLounge.bar;
      L.select('bytefizz');
      const a = { id: L.sel.id, line: document.getElementById('barSelLine').textContent };
      L.select('critbrew');
      return { a, b: { id: L.sel.id, line: document.getElementById('barSelLine').textContent } };
    });
    eq(r.a.id, 'bytefizz'); has(r.a.line, 'BYTE-FIZZ LIME');
    eq(r.b.id, 'critbrew'); has(r.b.line, 'CRITTER-BREW');
  });

  await it('pouring actually fills the glass in the drink\'s own colour', async () => {
    await reset();
    /* Wait for the pour to LAND, not for a stopwatch. Sleeping 1700ms for a
       1450ms animation is a race: when the host machine is loaded the page's
       timers are throttled and the read lands mid-pour, which looks like a
       broken feature but is only a slow laptop. Poll the state the feature
       itself sets. */
    const before = await run(() => {
      window.openMiniBar();
      const L = window.CribLounge.bar;
      L.select('punch');
      const h = L.glassFill.style.height || '0%';
      L.pour();
      return h;
    });
    await page.waitFor(() => !!window.CribLounge.bar.poured,
                       { timeout: 60000, interval: 100, label: 'pour to finish' });
    const r = await run(() => {
      const L = window.CribLounge.bar;
      return { after: L.glassFill.style.height,
               colour: L.glassFill.style.background, poured: !!L.poured };
    });
    eq(before, '0%', 'glass started empty');
    eq(r.after, '78%', 'glass filled');
    has(r.colour, 'rgb', 'fill carries a colour');
    eq(r.poured, true, 'marked as poured');
  });

  await it('serving an empty glass is refused', async () => {
    await reset();
    const r = await run(() => {
      window.openMiniBar();
      window.CribLounge.bar.poured = false;
      const before = window.state.bitz;
      window.CribLounge.bar.serve();
      return { before, after: window.state.bitz, msg: document.getElementById('barStatus').textContent };
    });
    eq(r.after, r.before, 'nothing paid for an empty glass');
    has(r.msg, 'Pour a drink first');
  });

  await it('the refreshment bonus pays once ever, however many times you serve', async () => {
    await reset();
    const r = await run(() => {
      window.openMiniBar();
      const L = window.CribLounge.bar;
      const start = window.state.bitz;
      const gains = [];
      for (let i = 0; i < 5; i++) {
        L.poured = true;
        const b = window.state.bitz;
        L.serve();
        gains.push(window.state.bitz - b);
      }
      return { start, gains, end: window.state.bitz };
    });
    eq(r.gains[0], 15, 'first serve pays 15');
    for (let i = 1; i < r.gains.length; i++) eq(r.gains[i], 0, 'serve ' + (i + 1) + ' pays nothing');
    eq(r.end - r.start, 15, 'total gain is one payout');
  });

  await it('the pet top-up is capped and rate limited', async () => {
    await reset();
    const r = await run(() => {
      window.openMiniBar();
      const L = window.CribLounge.bar;
      window.state.energy = 50;
      L.poured = true; L.serve();
      const first = window.state.energy;
      L.poured = true; L.serve();          // immediately again
      const second = window.state.energy;
      window.state.energy = 99; L.lastServe = 0;
      L.poured = true; L.serve();
      return { first, second, capped: window.state.energy };
    });
    gt(r.first, 50, 'first serve refreshed the pet');
    eq(r.second, r.first, 'an immediate second serve gives nothing');
    ok(r.capped <= 100, 'energy never exceeds 100, got ' + r.capped);
  });

  await it('the bar is drinks only - no purchasing and no alcohol', async () => {
    const r = await run(() => {
      window.openMiniBar();
      const win = document.getElementById('win-minibar');
      // The honesty note deliberately contains words like "no checkout", so the
      // commerce check looks at the CONTROLS and the drinks, not at the note.
      const note = win.querySelector('p.font-silk:last-of-type');
      const controls = Array.from(win.querySelectorAll('button')).map(b => b.textContent).join(' ');
      const drinks = window.CribLounge.DRINKS;
      return { controls, note: note ? note.textContent : '',
               names: drinks.map(d => d.name).join(' '),
               notes: drinks.map(d => d.note).join(' '),
               allZeroProof: drinks.every(d => /zero proof/i.test(d.note)) };
    });
    // the disclaimers are present
    has(r.note, 'no purchasing'); has(r.note, 'no alcohol');
    // and the actual controls and products carry no commerce or alcohol
    for (const word of ['buy', 'checkout', 'cart', 'price', '$', 'pay'])
      hasNot(r.controls, word, 'a control offered commerce');
    for (const word of ['beer', 'vodka', 'whisky', 'whiskey', 'wine', 'rum', 'gin'])
      { hasNoWord(r.names, word, 'drink name'); hasNoWord(r.notes, word, 'drink description'); }
    eq(r.allZeroProof, true, 'every drink is labelled zero proof');
  });

  /* ================= agility ================= */
  describe('pet agility center');
  await it('there is a suitable course for each of the six available animals', async () => {
    const r = await run(() => {
      const C = window.CribLounge.COURSES;
      return Object.keys(C).map(id => ({ id, kind: C[id].kind, n: C[id].stations.length,
                                         name: window.CribLounge.PET_NAMES[id] }));
    });
    eq(r.length, 6, 'six courses');
    const ids = r.map(x => x.id).sort().join(',');
    eq(ids, 'bramcore,gettyspaghetti,hamster,iggybyte,kodavolt,spikenode', 'the six available animals');
    for (const c of r) { gt(c.n, 2, c.id + ' has stations'); ok(c.name, c.id + ' has a display name'); }
    eq(r.find(c => c.id === 'gettyspaghetti').kind, 'enrichment', 'the cat gets feline enrichment');
    eq(r.find(c => c.id === 'hamster').kind, 'enrichment', 'the hamster gets a small-animal course');
    eq(r.find(c => c.id === 'hamster').name, 'HAMSTER-PLUMBER', 'the hamster display name');
  });

  await it('the bear and the hedgehog get enrichment, not dog agility', async () => {
    const r = await run(() => {
      const C = window.CribLounge.COURSES;
      // Only the STATION NAMES are checked: the 'why' text explains what the
      // animal is NOT put through ("no jumps, no climbing"), so including it
      // would match the very words it rules out.
      const stations = (id) => C[id].stations.map(s => s.n).join(' ').toLowerCase();
      return { bearKind: C.bramcore.kind, hogKind: C.spikenode.kind,
               dog1: C.iggybyte.kind, dog2: C.kodavolt.kind,
               bear: stations('bramcore'), hog: stations('spikenode'),
               dogStations: stations('iggybyte') + ' ' + stations('kodavolt'),
               bearWhy: C.bramcore.why, hogWhy: C.spikenode.why };
    });
    eq(r.dog1, 'agility', 'terrier runs agility');
    eq(r.dog2, 'agility', 'husky runs agility');
    eq(r.bearKind, 'enrichment', 'bear cub is on an enrichment circuit');
    eq(r.hogKind, 'enrichment', 'hedgehog is on an enrichment circuit');
    for (const word of ['hurdle', 'a-frame', 'weave pole', 'jump'])
      { hasNot(r.bear, word, 'bear station list'); hasNot(r.hog, word, 'hedgehog station list'); }
    // and the dogs really do get the agility equipment
    ok(/weave|hurdle|a-frame/.test(r.dogStations), 'the dogs get real agility equipment');
    // the reasoning is recorded for each
    has(r.bearWhy, 'not run through dog agility', 'bear reasoning stated');
    has(r.hogWhy, 'no jumps', 'hedgehog reasoning stated');
  });

  await it('choosing an animal makes it the active critter in the room', async () => {
    await reset();
    const r = await run(() => {
      window.openAgilityCenter();
      window.CribLounge.agility.choose('kodavolt');
      const calls = window.__calls.filter(c => c.name === 'setCritter3D');
      return { pet: window.CribLounge.agility.pet, last: calls.length ? calls[calls.length-1].args[0] : null };
    });
    eq(r.pet, 'kodavolt');
    eq(r.last, 'kodavolt', 'the room was told to switch animal');
  });

  await it('running a course drives the real animation controller, station by station', async () => {
    await reset();
    /* Same reason as the pour: the course is a chain of setTimeouts whose
       total is only a lower bound on real elapsed time. run() flips running
       to true synchronously, so once this eval returns it is safe to poll
       for the course having finished. */
    const want = await run(() => {
      window.openAgilityCenter();
      const L = window.CribLounge.agility;
      L.choose('spikenode');
      window.__calls = [];
      L.run();
      return window.CribLounge.COURSES.spikenode.stations.map(s => s.clip);
    });
    await page.waitFor(() => window.CribLounge.agility.running === false,
                       { timeout: 120000, interval: 150, label: 'agility course to finish' });
    const r = await run(() => ({
      acts: window.__calls.filter(c => c.name === 'playCritterAction').map(c => c.args[0]),
      running: window.CribLounge.agility.running,
      status: document.getElementById('agStatus').textContent,
    }));
    r.want = want;
    for (const clip of r.want)
      ok(r.acts.indexOf(clip) !== -1, 'station clip "' + clip + '" was never played (got ' + r.acts.join(',') + ')');
    eq(r.running, false, 'the run finished');
    has(r.status, 'enrichment circuit', 'reported as an enrichment circuit');
  });

  await it('a course pays once per animal and costs energy', async () => {
    await reset();
    const r = await run(() => {
      const L = window.CribLounge.agility;
      window.openAgilityCenter();
      L.pet = 'iggybyte';
      window.state.energy = 90;
      const b1 = window.state.bitz; L.finish(); const g1 = window.state.bitz - b1;
      const e1 = window.state.energy;
      const b2 = window.state.bitz; L.finish(); const g2 = window.state.bitz - b2;
      L.pet = 'bramcore';
      const b3 = window.state.bitz; L.finish(); const g3 = window.state.bitz - b3;
      return { g1, g2, g3, energyAfter: e1 };
    });
    eq(r.g1, 20, 'first completion pays 20');
    eq(r.g2, 0, 'repeating the same animal pays nothing');
    eq(r.g3, 20, 'a different animal has its own first completion');
    ok(r.energyAfter < 90, 'the run cost energy, got ' + r.energyAfter);
  });

  await it('a tired animal and a recent run are both refused', async () => {
    await reset();
    const r = await run(() => {
      const L = window.CribLounge.agility;
      window.openAgilityCenter();
      window.state.energy = 5; L.lastRun = 0; L.running = false;
      L.run();
      const tired = { running: L.running, msg: document.getElementById('agStatus').textContent };
      window.state.energy = 95; L.lastRun = Date.now(); L.running = false;
      L.run();
      const cool = { running: L.running, msg: document.getElementById('agStatus').textContent };
      return { tired, cool };
    });
    eq(r.tired.running, false, 'a tired animal does not run');
    has(r.tired.msg, 'tired');
    eq(r.cool.running, false, 'a second run straight away is refused');
    has(r.cool.msg, 'breather');
  });

  /* ================= lounge table ================= */
  describe('smart lounge table');
  await it('it has all three modes and says which readings are simulated', async () => {
    await reset();
    const r = await run(() => {
      const L = window.CribLounge.table;
      window.openLoungeTable();
      const out = {};
      for (const m of ['eq', 'climate', 'radar']) {
        L.setMode(m);
        out[m] = { mode: L.mode, note: document.getElementById('ltNote').textContent };
      }
      return out;
    });
    eq(r.eq.mode, 'eq'); eq(r.climate.mode, 'climate'); eq(r.radar.mode, 'radar');
    has(r.climate.note, 'simulated', 'climate is labelled simulated');
    has(r.climate.note, 'not connected to a thermostat', 'climate disclaims real sensors');
    has(r.eq.note, 'real playing state', 'EQ follows the real boombox');
    has(r.radar.note, 'actual object positions', 'radar uses the real room');
  });

  await it('the EQ follows the boombox rather than inventing a signal', async () => {
    await reset();
    const r = await run(() => {
      const L = window.CribLounge.table;
      window.openLoungeTable(); L.setMode('eq');
      window.__setPlaying(false);
      const stopped = L.audioPlaying();
      window.__setPlaying(true);
      const playing = L.audioPlaying();
      return { stopped, playing, track: L.trackName() };
    });
    eq(r.stopped, false, 'reads stopped when the boombox is stopped');
    eq(r.playing, true, 'reads playing when it is playing');
    has(r.track, 'Y2K CRIB ANTHEM', 'reads the real track name');
  });

  await it('the radar plots the room\'s real objects and can open one', async () => {
    await reset();
    const r = await run(() => {
      const L = window.CribLounge.table;
      window.openLoungeTable(); L.setMode('radar');
      const pts = L.radarPoints();
      const tv = pts.find(p => p.name === 'Television_01');
      if (tv && typeof tv.act === 'function') tv.act();
      L.draw();                                   // force one radar frame
      return { n: pts.length, plotted: (L._hit || []).length,
               hasTv: !!tv, tvX: tv ? tv.x : null, acted: window.__acted.slice() };
    });
    eq(r.n, 8, 'all eight room objects are plotted');
    ok(r.plotted === r.n, 'every plotted object survived the radar scaling (' + r.plotted + '/' + r.n + ')');
    eq(r.hasTv, true, 'the CRT is on the radar');
    eq(r.tvX, 3.45, 'at its real x position');
    ok(r.acted.indexOf('tv') !== -1, 'clicking it ran its own interaction');
  });

  /* ================= cinema wall ================= */
  describe('cinema gaming wall');
  /* The wall lists the arcade's cabinets and nothing else. It used to walk
     Object.keys(A.games), which made it a second launcher for every lounge
     attraction and for the pinball table - the duplicate entry point the
     room's equipment is meant to own. */
  await it('it lists the arcade cabinets, and none of the room\'s attractions', async () => {
    await reset();
    const r = await run(() => {
      window.openCinemaWall();
      const btns = Array.from(document.querySelectorAll('#cwGames button')).map(b => b.textContent);
      return { n: btns.length, btns, want: window.CyberArcade.menuOrder().length };
    });
    eq(r.n, r.want, 'one channel per cabinet in the arcade menu');
    for (const want of ['NEON INVADERS', 'FIREWALL BREAKER', 'BYTE SNAKE',
                        'CYBER PONG', 'CIRCUIT MAZE', 'ORB RUNNER'])
      ok(r.btns.some(b => b.includes(want)), 'missing channel: ' + want);
    /* the five attractions and the pinball table must be absent */
    for (const banned of ['POOL', '8-BALL', 'FOOSBALL', 'HOOP', 'DART', 'OCHE',
                          'RACER', 'CYBER GP', 'CYBERBALL', 'PINBALL'])
      ok(!r.btns.some(b => b.toUpperCase().includes(banned)),
         'the wall must not launch ' + banned + ': got ' + r.btns.join(' / '));
  });

  await it('a cabinet channel launches that cabinet', async () => {
    await reset();
    const r = await run(() => {
      window.openCinemaWall();
      const b = Array.from(document.querySelectorAll('#cwGames button'))
                     .find(x => x.textContent.includes('NEON INVADERS'));
      b.click();
      const st = window.cyberArcadeState();
      try { window.CyberArcade.close(); } catch (e) {}
      return { gameId: st.gameId, state: st.state };
    });
    eq(r.gameId, 'invaders', 'launched the invaders cabinet');
    eq(r.state, 'PLAYING');
  });

  await it('it is a launcher, not a second operating system', async () => {
    const t = await run(() => { window.openCinemaWall(); return document.getElementById('win-cinema').textContent; });
    has(t, 'not a second operating system');
    has(t, 'CritterOS remains the only one');
    const r = await run(() => ({ os: typeof window.CritterOS2, wm: typeof window.openWindow2 }));
    eq(r.os, 'undefined'); eq(r.wm, 'undefined');
  });

  /* ================= floorplan ================= */
  describe('interactive floorplan');
  await it('the map is generated from the live room, not fixed coordinates', async () => {
    await reset();
    const r = await run(() => {
      const M = window.CribLounge.map;
      window.openFloorplan();
      const a = M.scan();
      // move a real object and rescan: a live map must follow it
      window.crib3d.objects.get('gamepad').position.x = -5.5;
      const b = M.scan();
      window.crib3d.objects.get('gamepad').position.x = -3.50;
      return { aMin: a.min[0], bMin: b.min[0], n: a.items.length };
    });
    eq(r.n, 8, 'eight objects scanned');
    ok(r.bMin < r.aMin, 'the extents followed the object that moved (' + r.aMin + ' -> ' + r.bMin + ')');
  });

  await it('the room it draws matches the real room, not the demo\'s 16x14', async () => {
    const r = await run(() => {
      const s = window.CribLounge.map.scan();
      return { w: +(s.max[0] - s.min[0]).toFixed(2), d: +(s.max[1] - s.min[1]).toFixed(2) };
    });
    ok(r.w < 14, 'width ' + r.w + 'm is this room, not the demo\'s 16m');
    ok(r.d < 12, 'depth ' + r.d + 'm is this room, not the demo\'s 14m');
  });

  await it('clicking a blip runs that object\'s own interaction', async () => {
    await reset();
    const r = await run(() => {
      const M = window.CribLounge.map;
      window.openFloorplan();
      M.draw();
      const p = M.pts.find(q => q.it.name === 'fridge');
      if (!p) return { found: false };
      const rect = M.cv.getBoundingClientRect();
      const sx = rect.width / M.cv.width, sy = rect.height / M.cv.height;
      M.onClick({ clientX: rect.left + p.px * sx, clientY: rect.top + p.pz * sy });
      return { found: true, acted: window.__acted.slice() };
    });
    eq(r.found, true, 'the fridge blip was drawn');
    ok(r.acted.indexOf('fridge') !== -1, 'its own interaction ran');
  });

  await it('the map never moves or re-frames the camera', async () => {
    await reset();
    const r = await run(() => {
      window.openFloorplan();
      const M = window.CribLounge.map;
      M.draw(); M.toggle(); M.toggle();
      const p = M.pts[0];
      if (p) {
        const rect = M.cv.getBoundingClientRect();
        M.onClick({ clientX: rect.left + p.px, clientY: rect.top + p.pz });
      }
      const banned = ['resetCrib3DCamera','fitCameraToRoom','setCrib3DCamera'];
      return { calls: window.__calls.filter(c => banned.indexOf(c.name) !== -1).length,
               src: window.CribLounge.map.draw.toString() + window.CribLounge.map.onClick.toString() };
    });
    eq(r.calls, 0, 'no camera call was made');
    hasNot(r.src, 'camera', 'the map code does not touch a camera');
  });

  await it('it collapses and expands', async () => {
    await reset();
    const r = await run(() => {
      window.openFloorplan();
      const M = window.CribLounge.map;
      const body = document.getElementById('win-map').querySelector('[data-body]');
      M.collapsed = false;
      M.toggle(); const a = body.style.display;
      M.toggle(); const b = body.style.display;
      return { a, b };
    });
    eq(r.a, 'none', 'collapsed hides the body');
    eq(r.b, '', 'expanding restores it');
  });

  /* ================= smart lighting ================= */
  describe('smart lighting');
  await it('it installs into the EXISTING decor studio', async () => {
    const r = await run(() => {
      const sec = document.getElementById('smartLightSection');
      return { inside: !!(sec && sec.closest('#win-decor')),
               scenes: document.querySelectorAll('#smartLightSection button').length,
               picker: !!document.getElementById('accentPicker') };
    });
    eq(r.inside, true, 'the section lives inside win-decor');
    gt(r.scenes, 4, 'scene buttons present');
    eq(r.picker, true, 'a custom accent picker is present');
  });

  await it('each scene drives the room\'s own theme, RGB and floor hooks', async () => {
    const r = await run(() => {
      const out = [];
      for (const sc of window.CribLounge.LIGHT_SCENES) {
        window.__calls = [];
        window.CribLounge.light.apply(sc);
        const by = (n) => window.__calls.filter(c => c.name === n);
        out.push({ id: sc.id,
                   theme: by('setCrib3DTheme').map(c => c.args[0])[0],
                   rgb: by('setCrib3DRGB').map(c => c.args[0])[0],
                   floor: by('setCrib3DFloorGlow').map(c => c.args[0])[0] });
      }
      return out;
    });
    eq(r.length, 5, 'five scenes');
    for (const s of r) {
      ok(s.theme, s.id + ' set a room theme');
      ok(s.rgb && typeof s.rgb.hue === 'number', s.id + ' set the RGB rig');
      ok(/^#/.test(s.floor || ''), s.id + ' set the floor glow');
    }
  });

  await it('the accent picker converts a colour and drives the same hooks', async () => {
    const r = await run(() => {
      const L = window.CribLounge.light;
      const hues = { red: L.hexHue('#ff0000'), green: L.hexHue('#00ff00'), blue: L.hexHue('#0000ff') };
      window.__calls = [];
      L.accent('#ff2d78');
      const by = (n) => window.__calls.filter(c => c.name === n);
      return { hues, rgb: by('setCrib3DRGB')[0], floor: by('setCrib3DFloorGlow')[0],
               label: document.getElementById('accentHexLabel').textContent };
    });
    ok(Math.abs(r.hues.red - 0) < 0.01, 'red -> hue 0, got ' + r.hues.red);
    ok(Math.abs(r.hues.green - 1/3) < 0.01, 'green -> hue 1/3, got ' + r.hues.green);
    ok(Math.abs(r.hues.blue - 2/3) < 0.01, 'blue -> hue 2/3, got ' + r.hues.blue);
    ok(r.rgb, 'the RGB rig was driven');
    eq(r.floor.args[0], '#ff2d78', 'the floor glow took the exact colour');
    eq(r.label, '#FF2D78', 'the label shows it');
  });

  await it('lighting never recolours an animal or an unrelated object', async () => {
    const r = await run(() => {
      window.__calls = [];
      window.CribLounge.light.apply(window.CribLounge.LIGHT_SCENES[1]);
      window.CribLounge.light.accent('#00ff88');
      const names = window.__calls.map(c => c.name);
      const allowed = ['setCrib3DTheme','setCrib3DRGB','setCrib3DFloorGlow','syncDecorStudioUI',
                       'saveCribProgress','playSfx','cribFeedback'];
      return { bad: names.filter(n => allowed.indexOf(n) === -1),
               critter: names.filter(n => /Critter|critter/.test(n)) };
    });
    eq(r.bad.length, 0, 'unexpected hooks called: ' + r.bad.join(','));
    eq(r.critter.length, 0, 'lighting touched a critter hook');
  });

  /* ================= collectibles ================= */
  describe('collectibles');
  await it('it reads the arcade\'s own records and awards nothing', async () => {
    await reset();
    const r = await run(() => {
      const before = window.state.bitz;
      window.openCollectibles();
      const t = document.getElementById('win-trophy').textContent;
      return { before, after: window.state.bitz, t,
               claims: window.__calls.filter(c => c.name === 'claimOnce').length };
    });
    eq(r.after, r.before, 'opening the cabinet pays nothing');
    eq(r.claims, 0, 'no payout attempted');
    has(r.t, 'CABINET RECORDS');
    has(r.t, 'ACHIEVEMENTS');
    has(r.t, 'unlocks nothing');
  });

  /* ================= economy ================= */
  describe('economy safety');
  await it('no lounge feature touches the arcade reward system', async () => {
    const r = await run(() => {
      const src = Object.keys(window.CribLounge)
        .map(k => { try { return JSON.stringify(window.CribLounge[k], (a, b) => typeof b === 'function' ? b.toString() : b); }
                    catch (e) { return ''; } }).join(' ');
      return { give: /Reward\s*\.\s*give/.test(src), forWin: /Reward\s*\.\s*forWin/.test(src) };
    });
    eq(r.give, false, 'lounge code must not call Reward.give');
    eq(r.forWin, false, 'lounge code must not call Reward.forWin');
  });

  await it('hammering every panel cannot inflate BITZ', async () => {
    await reset();
    const r = await run(() => {
      const L = window.CribLounge, start = window.state.bitz;
      for (let i = 0; i < 20; i++) {
        L.open('hub'); L.open('gp'); L.open('cinema'); L.open('map'); L.open('trophy');
        L.gp.rev(); L.table.setMode('radar'); L.table.setMode('eq');
      }
      return { start, end: window.state.bitz };
    });
    eq(r.end, r.start, 'BITZ unchanged after 20 rounds of clicking');
  });

  await it('every sound it asks for is one the site actually implements', async () => {
    // playSfx falls through silently on an unknown name: it builds an
    // oscillator and never starts it, so a typo is inaudible rather than loud.
    const r = await run(() => {
      const asked = new Set();
      const real = window.playSfx;
      window.playSfx = function (n) { asked.add(n); };
      try {
        const L = window.CribLounge;
        ['hub','gp','bar','agility','table','cinema','map','trophy'].forEach(k => L.open(k));
        L.gp.rev();
        L.bar.select('volt'); L.bar.poured = false; L.bar.serve();
        L.bar.poured = true; L.bar.serve(); L.bar.clearGlass();
        L.agility.choose('bramcore');
        L.agility.lastRun = Date.now(); L.agility.running = false; L.agility.run();
        window.state.energy = 2; L.agility.lastRun = 0; L.agility.run();
        L.table.setMode('climate'); L.table.setMode('radar'); L.table.setMode('eq');
        L.light.apply(L.LIGHT_SCENES[0]); L.map.toggle(); L.map.toggle();
      } finally { window.playSfx = real; }
      return [...asked];
    });
    // the names crib.js actually branches on
    const SUPPORTED = ['click', 'coin', 'glitch', 'hit', 'orb', 'plush', 'powerup', 'whistle'];
    const bad = r.filter(n => SUPPORTED.indexOf(n) === -1);
    eq(bad.length, 0, 'unsupported sound name(s): ' + bad.join(', ') + ' (asked: ' + r.join(', ') + ')');
    gt(r.length, 1, 'the lounge does make sounds (' + r.join(', ') + ')');
  });

  /* ================= mobile layout ================= */
  describe('mobile layout');

  await it('every panel fits inside a phone viewport', async () => {
    const phone = await newPage(browser, { width: 390, height: 844 });
    try {
      await phone.goto(BASE + '/tests/lounge-fixture.html');
      await phone.waitFor(() => !!window.CribLounge, { timeout: 60000, label: 'fixture on phone' });
      const r = await phone.eval(() => {
        const ids = { hub:'win-lounge-hub', gp:'win-cybergp', bar:'win-minibar', agility:'win-agility',
                      table:'win-lounge', cinema:'win-cinema', map:'win-map', trophy:'win-trophy' };
        const out = {};
        for (const k of Object.keys(ids)) {
          document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden'));
          window.CribLounge.open(k);
          const w = document.getElementById(ids[k]);
          const b = w.getBoundingClientRect();
          out[k] = { w: Math.round(b.width), h: Math.round(b.height),
                     left: Math.round(b.left), right: Math.round(b.right),
                     vw: window.innerWidth, vh: window.innerHeight };
        }
        return out;
      });
      for (const k of Object.keys(r)) {
        const p = r[k];
        ok(p.w <= p.vw + 1, k + ' is wider than the phone screen (' + p.w + ' > ' + p.vw + ')');
        ok(p.w > 100, k + ' collapsed to nothing on mobile (' + p.w + 'px)');
      }
    } finally { try { await phone.close(); } catch {} }
  });

  await it('the panels\' controls are reachable with a thumb', async () => {
    const phone = await newPage(browser, { width: 390, height: 844 });
    try {
      await phone.goto(BASE + '/tests/lounge-fixture.html');
      await phone.waitFor(() => !!window.CribLounge, { timeout: 60000, label: 'fixture on phone' });
      const r = await phone.eval(() => {
        const out = {};
        for (const k of ['hub','gp','bar','agility','cinema','trophy']) {
          document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden'));
          window.CribLounge.open(k);
          const win = document.querySelector('.y2k-window:not(.hidden)');
          const btns = Array.from(win.querySelectorAll('button'));
          // every control must have real tappable area and start on screen
          const bad = btns.filter(b => {
            const r = b.getBoundingClientRect();
            return r.width < 20 || r.height < 14 || r.left < -2 || r.left > window.innerWidth;
          }).length;
          out[k] = { n: btns.length, bad };
        }
        return out;
      });
      for (const k of Object.keys(r)) {
        ok(r[k].n > 0, k + ' has no controls at all');
        eq(r[k].bad, 0, k + ' has ' + r[k].bad + ' controls that are too small or off-screen');
      }
    } finally { try { await phone.close(); } catch {} }
  });

  await it('the canvas panels scale down instead of overflowing', async () => {
    const phone = await newPage(browser, { width: 390, height: 844 });
    try {
      await phone.goto(BASE + '/tests/lounge-fixture.html');
      await phone.waitFor(() => !!window.CribLounge, { timeout: 60000, label: 'fixture on phone' });
      const r = await phone.eval(() => {
        const out = {};
        for (const [k, id] of [['table','win-lounge'], ['cinema','win-cinema'], ['map','win-map']]) {
          document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden'));
          window.CribLounge.open(k);
          const cv = document.getElementById(id).querySelector('canvas');
          const b = cv.getBoundingClientRect();
          out[k] = { drawW: cv.width, cssW: Math.round(b.width), vw: window.innerWidth };
        }
        return out;
      });
      for (const k of Object.keys(r)) {
        ok(r[k].cssW <= r[k].vw, k + ' canvas overflows the screen (' + r[k].cssW + ' > ' + r[k].vw + ')');
        ok(r[k].cssW > 50, k + ' canvas collapsed (' + r[k].cssW + 'px)');
      }
    } finally { try { await phone.close(); } catch {} }
  });

  /* ================= page health ================= */
  describe('page');
  await it('no errors were logged while all of this ran', async () => {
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
  console.log(`\n  ${pass} passed, ${fail} failed, ${results.length} total\n`);
  process.exit(fail ? 1 : 0);
})().catch(async (e) => {
  console.error('harness error:', e && e.message ? e.message : e);
  await teardown();
  process.exit(2);
});
