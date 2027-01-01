/* The real page, not the fixture.
 *
 * tests/lounge-games.test.mjs runs the games against tests/fixture.html so
 * it is fast and stable. That deliberately stops covering one thing: that
 * index.html really ships the arcade, with a cache token that matches the
 * file on disk. A stale token is the exact bug that once made a fix look
 * unapplied, so it is checked here against the live site.
 *
 *   node tests/site-integration.test.mjs
 */
import { launch, newPage } from './harness/cdp.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || 'eq'}: expected ${b}, got ${a}`); };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const gt = (a, b, m) => { if (!(a > b)) throw new Error(`${m || 'gt'}: expected > ${b}, got ${a}`); };

let _close = null;
const teardown = async () => { if (_close) { const f = _close; _close = null; try { await f(); } catch {} } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { teardown().then(() => process.exit(130)); });

(async () => {
  /* ---- cache tokens are checked on disk, no browser needed ---- */
  describe('cache tokens');
  await it('every ?v= token matches its file\'s current content hash', async () => {
    const pages = ['index.html', 'team.html', 'history.html', 'article-editor.html',
                   'faq.html', 'blog.html', 'article.html'];
    const bad = [];
    for (const pg of pages) {
      let html;
      try { html = readFileSync(join(ROOT, pg), 'utf8'); } catch { continue; }
      for (const m of html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=([a-f0-9]+)"/g)) {
        const [, file, tok] = m;
        let buf;
        try { buf = readFileSync(join(ROOT, file)); } catch { bad.push(`${pg}: ${file} missing`); continue; }
        const want = createHash('md5').update(buf).digest('hex').slice(0, tok.length);
        if (want !== tok) bad.push(`${pg}: ${file} token ${tok} but file hashes ${want}`);
      }
    }
    if (bad.length) throw new Error(bad.join(' | '));
  });

  /* ---- the live site ---- */
  const { browser, close } = await launch({ headless: true, width: 1440, height: 900 });
  _close = close;
  const page = await newPage(browser, { width: 1440, height: 900 });
  await page.goto(BASE + '/index.html');
  await page.waitFor(() => !!window.CyberArcade && !!window.CyberArcade.games,
                     { timeout: 120000, label: 'CyberArcade on the real site' });

  describe('live site');
  await it('CritterOS keeps its existing desktop data and launches the new apps', async () => {
    await page.eval(() => window.openCyberPC());
    await page.waitFor(() => window.CyberPC && window.CyberPC.Desktop.booted,
                       { timeout: 15000, label: 'CritterOS desktop boot' });
    const r = await page.eval(() => {
      const ids = Array.from(document.querySelectorAll('.pc-ico')).map((icon) => icon.dataset.id);
      window.CyberPC.apps.launch('academy');
      window.CyberPC.apps.launch('iggy-adventure');
      const titles = Array.from(document.querySelectorAll('.pc-ti')).map((node) => node.textContent);
      const academy = window.CyberPC._wins.get('academy');
      const desk = window.CyberPC._shellRefs().deskEl;
      const maxButton = academy.el.querySelector('[data-a="max"]');
      maxButton.click();
      const maximized = academy.max && academy.el.offsetWidth === desk.clientWidth &&
        academy.el.offsetHeight === desk.clientHeight;
      maxButton.click();
      const restored = !academy.max && academy.el.offsetWidth <= desk.clientWidth &&
        academy.el.offsetHeight <= desk.clientHeight;
      academy.el.querySelector('[data-a="min"]').click();
      const minimized = academy.min && academy.el.style.display === 'none';
      window.CyberPC.WM.focus(academy);
      const restoredFromMinimize = !academy.min && academy.el.style.display !== 'none';
      const result = {
        appsPresent: ids.includes('app-iggy-adventure') && ids.includes('app-academy'),
        existingAppsPresent: ids.includes('app-paint') && ids.includes('app-passforge') && ids.includes('app-articles'),
        windows: titles,
        windowControls: { maximized, restored, minimized, restoredFromMinimize }
      };
      window.CyberPC.WM.close('academy');
      window.CyberPC.WM.close('iggy-adventure');
      window.closeCyberPC();
      return result;
    });
    eq(r.appsPresent, true, 'both new apps are in the desktop launcher');
    eq(r.existingAppsPresent, true, 'pre-existing applications stay available');
    ok(r.windows.includes('Critter Academy'), 'the academy launches in CritterOS');
    ok(r.windows.includes('Legend of Iggy'), 'the adventure launches in CritterOS');
    for (const [control, worked] of Object.entries(r.windowControls))
      eq(worked, true, 'CritterOS ' + control + ' window control works');
    await page.waitFor(() => !document.getElementById('cyber-pc'),
                       { timeout: 5000, label: 'CritterOS shutdown' });
  });

  /* The arcade menu carries only the six games that belong in its own
     cabinets. Every other activity is launched by the piece of furniture it
     belongs to and must not appear in the menu: pinball from the Cyberball
     machine, the racer from the cockpit and foosball from its table (all
     three registered `hidden` and launched straight by id), and pool, hoops
     and darts as 3D attractions owned by their own props. */
  await it('the arcade menu ships its own cabinets and none of the room\'s attractions', async () => {
    const r = await page.eval(() => ({
      registered: Object.keys(window.CyberArcade.games).sort(),
      hidden: Object.keys(window.CyberArcade.games).filter(k => window.CyberArcade.games[k].hidden).sort(),
      menu: window.CyberArcade.menuOrder()
    }));
    for (const id of ['invaders', 'breaker', 'snake', 'pong', 'maze', 'classic', 'sorrycody']) {
      ok(r.registered.indexOf(id) !== -1, 'missing on the live site: ' + id);
      ok(r.menu.indexOf(id) !== -1, 'dropped out of the menu: ' + id);
    }
    eq(r.menu.length, 7, 'seven games in the menu, got ' + r.menu.join(','));
    for (const id of ['pool', 'hoops', 'darts']) {
      ok(r.registered.indexOf(id) === -1, id + ' is still a registered cabinet game');
      ok(r.menu.indexOf(id) === -1, id + ' is still in the arcade menu');
    }
    for (const id of ['pinball', 'racer', 'foos']) {
      ok(r.registered.indexOf(id) !== -1, id + ' must stay registered for its own equipment');
      ok(r.hidden.indexOf(id) !== -1, id + ' must be registered hidden');
      ok(r.menu.indexOf(id) === -1, id + ' must not be in the arcade menu');
    }
  });

  await it('the three 3D attractions are live, each owning its own experience', async () => {
    await page.waitFor(() => typeof window.openAttraction3D === 'function',
                       { timeout: 120000, label: 'attract3d.js on the real site' });
    const r = await page.eval(() => {
      const out = { ids: window.CyberAttract3D.ids, each: {} };
      for (const id of out.ids) {
        const okd = window.openAttraction3D(id);
        const st = window.attraction3DState();
        const eng = window.CyberAttract3D.Stage.engine;
        let meshes = 0;
        if (eng) eng.scene.traverse((o) => { if (o.isMesh) meshes++; });
        out.each[id] = { okd, id: st.id, open: st.open, meshes,
                         camera: eng ? eng.camera.type : null,
                         arcadeOpen: window.cyberArcadeState().open };
        window.closeAttraction3D();
      }
      return out;
    });
    eq(r.ids.join(','), 'pool,hoops,darts', 'wrong attraction set');
    for (const id of r.ids) {
      const e = r.each[id];
      eq(e.okd, true, id + ' did not open on the live site');
      eq(e.id, id, id + ' opened the wrong experience');
      eq(e.camera, 'PerspectiveCamera', id + ' is not a 3D scene');
      ok(e.meshes > 20, id + ' has almost no geometry: ' + e.meshes);
      eq(e.arcadeOpen, false, id + ' opened the arcade as well');
    }
  });

  await it('the pinball cabinet still launches straight into pinball', async () => {
    const r = await page.eval(() => {
      const launched = window.openCyberArcadeGame('pinball');
      const st = window.cyberArcadeState();
      window.CyberArcade.close();
      return { launched, state: st.state, gameId: st.gameId };
    });
    eq(r.launched, true, 'direct launch returned true');
    eq(r.state, 'PLAYING', 'went straight to the table');
    eq(r.gameId, 'pinball', 'and to pinball specifically');
  });

  await it('an old call by cabinet id lands on the equipment, not the arcade', async () => {
    const r = await page.eval(() => {
      const out = {};
      for (const id of ['pool', 'hoops', 'darts']) {
        const okd = window.openCyberArcadeGame(id);
        out[id] = { okd, a3d: window.attraction3DState().id,
                    arcadeOpen: window.cyberArcadeState().open };
        window.closeAttraction3D();
      }
      return out;
    });
    for (const id of Object.keys(r)) {
      eq(r[id].okd, true, id + ' did not open on the live site');
      eq(r[id].a3d, id, id + ' opened the wrong experience');
      eq(r[id].arcadeOpen, false, id + ' fell back to the arcade menu');
    }
  });

  /* The two cabinet games that live on furniture go the other way: straight
     into the game by id, with no 3D attraction session and no menu. */
  await it('the cockpit racer and the foosball table launch straight into their game', async () => {
    const r = await page.eval(() => {
      const out = {};
      for (const id of ['racer', 'foos']) {
        const okd = window.openCyberArcadeGame(id);
        const st = window.cyberArcadeState();
        out[id] = { okd, state: st.state, gameId: st.gameId,
                    a3dOpen: window.attraction3DState().open };
        window.CyberArcade.close();
      }
      return out;
    });
    for (const id of Object.keys(r)) {
      eq(r[id].okd, true, id + ' did not launch on the live site');
      eq(r[id].state, 'PLAYING', id + ' showed a menu instead of starting');
      eq(r[id].gameId, id, id + ' started the wrong game');
      eq(r[id].a3dOpen, false, id + ' opened a 3D attraction as well');
    }
  });

  await it('the 3D room still loaded alongside the arcade', async () => {
    // crib3d.js is an ES module, so THREE is not a window global - the room
    // is observed through what the module actually publishes.
    // The room loads GLTF models and renders through SwiftShader here, so
    // booting it takes far longer than any script-only check. This is a slow
    // boot, not a hang - give it room rather than reporting a false failure.
    await page.waitFor(() => window.crib3d && window.crib3d.ready,
                       { timeout: 420000, label: 'crib3d ready' })
      .catch(() => { throw new Error('the room did not finish booting in 7 minutes. It loads ' +
                                     'every model and renders through SwiftShader here, so a ' +
                                     'miss is almost always machine load. If the checks below ' +
                                     'this one passed, the room did boot - only this deadline ' +
                                     'expired first.'); });
    const r = await page.eval(() => ({
      crib: !!window.crib3d,
      ready: !!(window.crib3d && window.crib3d.ready),
      objects: window.crib3d ? window.crib3d.objects.size : 0,
      ticks: window.crib3d ? window.crib3d.ticks.length : 0,
      rover: typeof window.claimRoverScan === 'function'
    }));
    eq(r.crib, true, 'crib3d present');
    eq(r.ready, true, 'the room finished booting');
    ok(r.objects > 10, 'the room has its interactive objects (' + r.objects + ')');
    ok(r.ticks > 0, 'per-frame room callbacks are registered');
    eq(r.rover, true, 'the rover scan hook is still there');
  });

  await it('all six critters render in the habitat and appear in the adoption roster', async () => {
    const r = await page.eval(() => {
      const ids = ['iggybyte', 'kodavolt', 'gettyspaghetti', 'hamster', 'bramcore', 'spikenode'];
      let scene = window.crib3d.objects.values().next().value;
      while (scene && scene.parent) scene = scene.parent;
      window.openWindow('win-adopt');
      const roster = document.getElementById('adoptListContainer').textContent;
      const rendered = ids.map(id => {
        window.setCritter3D(id);
        const group = scene && scene.getObjectByName('critter');
        let meshes = 0, bones = 0, verts = 0;
        if (group) group.traverse(o => {
          if (o.isMesh) meshes++;
          if (o.isSkinnedMesh) { bones = o.skeleton.bones.length; verts = o.geometry.attributes.position.count; }
        });
        return { id, meshes, bones, verts };
      });
      return { roster, rendered };
    });
    for (const name of ['BLIZZARD-BOLT', 'GEDDY-SPAGHETTI', 'HAMSTER-PLUMBER']) {
      ok(r.roster.includes(name), 'missing from adoption roster: ' + name);
    }
    for (const pet of r.rendered) {
      // Built from many parts, or one full sculpt on a complete skeleton
      ok(pet.meshes > 20 || (pet.bones >= 19 && pet.verts > 10000), pet.id + ' did not build a complete 3D critter');
    }
  });

  await it('opening an article keeps the blog window bounded and the iframe inside it', async () => {
    await page.waitFor(() => Array.isArray(window.cribArticles) && window.cribArticles.length > 0,
                       { timeout: 120000, label: 'blog articles' });
    const r = await page.eval(() => {
      window.openWindow('win-blog');
      const readButton = document.querySelector('#blogListView [data-blog-read-id]');
      if (readButton) readButton.click();
      const win = document.getElementById('win-blog');
      const content = document.getElementById('blog-window-content');
      const frame = document.getElementById('cribArticleFrame');
      const rect = frame && frame.getBoundingClientRect();
      const winRect = win.getBoundingClientRect();
      return {
        opened: !!frame,
        frameHeight: rect ? rect.height : 0,
        contentHeight: content.clientHeight,
        contentScrollHeight: content.scrollHeight,
        contentOverflow: getComputedStyle(content).overflowY,
        windowFits: winRect.top >= 0 && winRect.bottom <= window.innerHeight + 1
      };
    });
    eq(r.opened, true, 'the article iframe opened');
    gt(r.frameHeight, 100, 'the article has a usable bounded reading viewport');
    ok(r.frameHeight <= r.contentHeight, 'the iframe escaped its window');
    ok(r.contentScrollHeight <= r.contentHeight + 1, 'article mode leaves content overflowing its window');
    eq(r.contentOverflow, 'hidden', 'the outer window does not become the article scroller');
    eq(r.windowFits, true, 'the blog window extends beyond the viewport');
  });

  await it('the blog close button unloads its article and reopens cleanly', async () => {
    const r = await page.eval(() => {
      document.querySelector('[aria-label="Close blog window"]').click();
      const win = document.getElementById('win-blog');
      const content = document.getElementById('blog-window-content');
      const reader = document.getElementById('blogReaderView');
      const closed = {
        hidden: win.classList.contains('hidden'),
        display: getComputedStyle(win).display,
        frameRemoved: !document.getElementById('cribArticleFrame'),
        articleModeRemoved: !content.classList.contains('blog-window-article-open'),
        readerHidden: reader.classList.contains('hidden'),
        readerEmpty: reader.childElementCount === 0
      };
      window.openWindow('win-blog');
      return {
        closed,
        reopened: !win.classList.contains('hidden'),
        reopenedWithoutReader: !document.getElementById('cribArticleFrame')
          && reader.classList.contains('hidden')
      };
    });
    eq(r.closed.hidden, true, 'X closes the entire blog window');
    eq(r.closed.display, 'none', 'the closed blog window is no longer rendered');
    eq(r.closed.frameRemoved, true, 'the article iframe was discarded');
    eq(r.closed.articleModeRemoved, true, 'the article layout was reset');
    eq(r.closed.readerHidden, true, 'the reader was hidden');
    eq(r.closed.readerEmpty, true, 'the reader DOM was cleared');
    eq(r.reopened, true, 'the blog window can be opened again');
    eq(r.reopenedWithoutReader, true, 'reopening starts at the article list');
  });

  /* Run while the page is still idle: no lounge panel has been opened yet, so
     the main thread is only carrying the 3D render loop. Walking the scene
     after eight panels are up times out under a software renderer. */
  await it('the train, drone and rover are all still moving', async () => {
    /* Everything happens inside the room's own per-frame tick, including the
       one-off scene walk that resolves the nodes.

       Doing that walk from an evaluation is what kept timing out: under a
       software renderer a frame can hold the main thread for seconds, and the
       protocol call waits behind it. Inside a tick we are already on the main
       thread at a moment the renderer has yielded, so the same work costs
       nothing extra. The evaluations on this side only install a function and
       later read a small summary. */
    const setup = await page.eval(() => {
      window.__mv = { frames: 0, ready: false, nodes: {}, range: {}, found: [] };
      window.__mvTick = function () {
        const mv = window.__mv;
        if (!mv.ready) {
          // first frame: resolve the nodes once, here rather than from outside
          const names = ['trainLocomotive', 'drone', 'rover'];
          let scene = window.crib3d.objects.values().next().value;
          while (scene && scene.parent) scene = scene.parent;
          if (!scene) return;
          const groups = {};
          scene.traverse(n => { if (names.indexOf(n.name) !== -1 && !groups[n.name]) groups[n.name] = n; });
          for (const k of Object.keys(groups)) {
            const list = [];
            groups[k].traverse(x => { if (list.length < 40) list.push(x); });
            mv.nodes[k] = list; mv.range[k] = [];
          }
          mv.found = Object.keys(groups);
          mv.ready = true;
        }
        mv.frames++;
        for (const k of mv.found) {
          const list = mv.nodes[k], r = mv.range[k];
          for (let i = 0; i < list.length; i++) {
            const n = list[i];
            const vals = [n.position.x, n.position.y, n.position.z, n.rotation.y];
            for (let v = 0; v < 4; v++) {
              const idx = i * 4 + v, val = vals[v];
              if (!r[idx]) r[idx] = [val, val];
              else { if (val < r[idx][0]) r[idx][0] = val; if (val > r[idx][1]) r[idx][1] = val; }
            }
          }
        }
      };
      window.crib3d.ticks.push(window.__mvTick);
      return { installed: true, ticks: window.crib3d.ticks.length };
    });
    eq(setup.installed, true, 'recorder installed');

    /* Wait for FRAMES, not for wall-clock. This machine renders the room in
       software and can drop below a frame every ten seconds when it is busy;
       a fixed 15s wait then sampled a single frame, across which nothing can
       have moved, and reported that as a stopped train. Poll the counter
       instead and only judge movement once there is enough to judge. */
    const WANT_FRAMES = 4, DEADLINE = Date.now() + 300000;
    let frames = 0;
    while (Date.now() < DEADLINE) {
      await new Promise(r => setTimeout(r, 3000));
      /* A poll that times out is a MISSED SAMPLE, not a failed test. The
         protocol call sits behind the render loop, so when the machine is
         busy some polls never come back inside the harness's own window.
         Swallowing that and trying again is correct; letting it throw threw
         away a run that was working. */
      try { frames = await page.eval(() => (window.__mv && window.__mv.frames) || 0); }
      catch (e) { continue; }
      if (frames >= WANT_FRAMES) break;
    }

    /* The summary read is the one call that must land - it carries every
       sample. Give it three attempts before giving up. */
    let r = null, readErr = null;
    for (let attempt = 1; attempt <= 3 && !r; attempt++) {
      try { r = await readMotion(); } catch (e) { readErr = e; }
    }
    if (!r) throw new Error('could not read the motion samples back after 3 attempts (' +
                            (readErr && readErr.message) + '). The room was rendering but the ' +
                            'page never freed the main thread long enough to answer - machine ' +
                            'load, not a stopped system.');

    function readMotion() { return page.eval(() => {
      const mv = window.__mv, moved = {};
      for (const k of mv.found) {
        let max = 0;
        const rg = mv.range[k] || [];
        for (let i = 0; i < rg.length; i++) if (rg[i]) max = Math.max(max, rg[i][1] - rg[i][0]);
        moved[k] = max;
      }
      const i = window.crib3d.ticks.indexOf(window.__mvTick);
      if (i !== -1) window.crib3d.ticks.splice(i, 1);
      return { moved, frames: mv.frames, found: mv.found };
    }); }
    gt(r.frames, 1,
       'the room rendered only ' + r.frames + ' frame(s) in 300s, so motion could not be ' +
       'observed at all. That is this machine being too loaded to render, not a stopped ' +
       'system - re-run when the box is quieter.');
    ok(r.found.length >= 2, 'found the moving systems, got (' + r.found.join(',') + ')');
    const all = r.found.map(n => n + '=' + (r.moved[n] || 0).toFixed(5)).join(' ');
    for (const k of r.found)
      gt(r.moved[k], 1e-4, k + ' did not move over ' + r.frames + ' frames (' + all + ')');
  });

  /* ------------------------------------------------------------------
     Everything from here on is structural: the DOM, the scene graph, the
     wiring. None of it needs the room to keep painting, and painting is
     exactly what makes it fragile - under SwiftShader on a loaded machine a
     single Runtime.evaluate can queue behind the render loop for minutes and
     time out, which then reads as eight broken features.

     So quiesce the page once, here, and prove it took: stub rAF, drop the
     viewport to a handful of pixels, and close the panels. Each step is
     retried, because the first attempt is the one most likely to be stuck
     behind a frame, and a freeze that silently failed used to cascade into
     every test after it.
     ------------------------------------------------------------------ */
  /* Best-effort, and deliberately so. An earlier version threw when it could
     not freeze the page, which turned a slow machine into a suite that ran no
     tests at all - strictly worse than the cascade it was meant to prevent.
     If the freeze does not take, the checks below still run; they are simply
     slower, and each reports its own failure in its own terms. */
  async function quiesce() {
    /* Don't let one stuck attempt burn the harness's whole 180s window: race
       it, abandon it, try again. The busiest moment on this page is the end of
       the boot, which is exactly when the first attempt lands. */
    const race = (p, ms) => Promise.race([
      p, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms))
    ]);
    for (let attempt = 1; attempt <= 8; attempt++) {
      try {
        const frozen = await race(page.eval(() => {
          if (!window.__realRaf) {
            window.__realRaf = window.requestAnimationFrame;
            window.requestAnimationFrame = function () { return 0; };
          }
          document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden'));
          return window.requestAnimationFrame(() => {}) === 0;
        }), 20000);
        if (frozen) {
          /* Only worth shrinking once the loop is actually stopped. */
          try { await page.setViewport({ width: 640, height: 480 }); } catch {}
          return true;
        }
      } catch (e) { /* main thread still busy - try again */ }
      await new Promise(r => setTimeout(r, 2000));
    }
    console.log('    note: could not freeze the render loop; the structural checks below ' +
                'will run against a still-painting page and may be slow');
    return false;
  }
  await quiesce();

  await it('raycasting still picks the right object after the new props', async () => {
    const r = await page.eval(() => {
      const o = window.crib3d.objects;
      let live = 0; const broken = [];
      o.forEach((e, name) => {
        if (!e.userData || typeof e.userData.action !== 'function') return;
        live++;
        let found = false;
        e.traverse(c => { if (!found && c.isMesh && c.userData.pickRoot === e) found = true; });
        if (!found) broken.push(name);
      });
      return { live, broken };
    });
    gt(r.live, 10, 'the room has its interactive objects');
    eq(r.broken.length, 0, 'objects with no pickable mesh: ' + r.broken.join(','));
  });

  describe('lounge on the live site');

  /* Each open lounge panel runs its own draw loop. Left open on top of the 3D
     render loop under a software renderer, they saturate the main thread and
     later evaluations crawl. Close them between tests. */
  const closePanels = () => page.eval(() => {
    document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden'));
    return true;
  });

  await it('the lounge loads and its taskbar button is present', async () => {
    const r = await page.eval(() => ({
      api: !!window.CribLounge,
      globals: ['openLoungeHub','openCyberGP','openMiniBar','openAgilityCenter',
                'openLoungeTable','openCinemaWall','openFloorplan','openCollectibles']
               .every(g => typeof window[g] === 'function'),
      taskbar: !!Array.from(document.querySelectorAll('footer button'))
                      .find(b => /Lounge/i.test(b.textContent)),
      light: !!document.getElementById('smartLightSection'),
      habitat: !!document.getElementById('agilityLaunchRow')
    }));
    eq(r.api, true, 'CribLounge present');
    eq(r.globals, true, 'all lounge entry points present');
    eq(r.taskbar, true, 'Lounge button in the taskbar');
    eq(r.light, true, 'smart lighting installed into the Decor Studio');
    eq(r.habitat, true, 'agility link added to the habitat window');
  });

  await it('the new room props are wired to the lounge, and the old ones still work', async () => {
    const r = await page.eval(() => {
      const o = window.crib3d.objects;
      const g = (n) => { const e = o.get(n); return e && e.userData
        ? { tip: e.userData.tooltip || null, act: typeof e.userData.action } : null; };
      return {
        table: g('CoffeeTable_01'), gamepad: g('n64Controller'),
        tv: g('Television_01'), fridge: g('fridge'),
        boombox: g('boombox'), habitat: g('habitat'),
        bookshelf: g('wooden_bookshelf_worn'), arcade: g('arcade'),
        count: o.size
      };
    });
    // newly interactive
    ok(/SMART LOUNGE TABLE/.test(r.table.tip), 'coffee table carries the smart surface');
    eq(r.table.act, 'function', 'and is clickable');
    ok(/CYBER GP/.test(r.gamepad.tip), 'gamepad opens the racing cockpit');
    ok(/CRITTER SMASH MELEE/.test(r.tv.tip), 'the CRT keeps its direct Critter Smash launch');
    eq(r.tv.act, 'function', 'and still opens its game');
    // untouched
    ok(/BOOMBOX/.test(r.boombox.tip), 'the boombox is unchanged');
    eq(r.boombox.act, 'function', 'and still clickable');
    ok(/HABITAT/.test(r.habitat.tip), 'the habitat dome is unchanged');
    ok(/LIBRARY/.test(r.bookshelf.tip), 'the bookshelf is unchanged');
    eq(r.fridge.act, 'function', 'the fridge still has its action');
    gt(r.count, 30, 'the room still has all its objects');
  });

  await it('the wall fittings are mounted, interactive and off the floor', async () => {
    const r = await page.eval(() => {
      const o = window.crib3d.objects;
      const g = (n) => { const e = o.get(n); return e ? {
        tip: e.userData.tooltip, act: typeof e.userData.action,
        x: e.position.x, y: e.position.y, z: e.position.z } : null; };
      return { pad: g('wallPad'), art: g('wallArt') };
    });
    ok(r.pad, 'the smart wall panel exists');
    ok(r.art, 'the gallery wall exists');
    ok(/DECOR STUDIO/.test(r.pad.tip), 'the panel says it opens the Decor Studio');
    eq(r.pad.act, 'function', 'the panel is clickable');
    eq(r.art.act, 'function', 'the gallery is clickable');
    // mounted on the back wall rather than standing on the floor
    ok(r.pad.z < -3.5, 'the panel is on the back wall (z=' + r.pad.z + ')');
    ok(r.art.z < -3.5, 'the gallery is on the back wall (z=' + r.art.z + ')');
  });

  await it('the smart wall panel opens the EXISTING decor studio', async () => {
    const r = await page.eval(() => {
      const decor = document.getElementById('win-decor');
      decor.classList.add('hidden');
      const before = decor.classList.contains('hidden');
      window.crib3d.objects.get('wallPad').userData.action();
      const after = decor.classList.contains('hidden');
      decor.classList.add('hidden');
      return { before, after,
               // and it must not have created a lighting controller of its own
               sections: document.querySelectorAll('#smartLightSection').length,
               decorCount: document.querySelectorAll('[id^="win-decor"]').length };
    });
    eq(r.before, true, 'studio started closed');
    eq(r.after, false, 'the panel opened it');
    eq(r.decorCount, 1, 'there is exactly one Decor Studio');
    eq(r.sections, 1, 'exactly one smart lighting section');
  });

  await it('clicking the gallery actually changes the artwork', async () => {
    const r = await page.eval(() => {
      const art = window.crib3d.objects.get('wallArt');
      const idx = () => (art.userData.frames || []).map(f => f.userData.artIndex);
      const maps = () => (art.userData.frames || []).map(f => f.material.map && f.material.map.uuid);
      const a = { i: idx(), m: maps() };
      art.userData.action();
      const b = { i: idx(), m: maps() };
      art.userData.action();
      const c = { i: idx(), m: maps() };
      return { a, b, c, n: (art.userData.frames || []).length };
    });
    eq(r.n, 3, 'three frames on the wall');
    ok(r.a.i.join() !== r.b.i.join(), 'the artwork index changed on click');
    ok(r.b.i.join() !== r.c.i.join(), 'and again on the next click');
    ok(r.a.m.join() !== r.b.m.join(), 'the textures were actually swapped, not just the index');
  });

  await it('opening every lounge panel never moves or re-frames the camera', async () => {
    // The camera is module-private, so this watches the two things that could
    // move it: the viewport it is fitted to, and the room's own camera calls.
    const before = await page.eval(() => {
      const c = document.querySelector('canvas').getBoundingClientRect();
      window.__camWatch = { resets: 0, resizes: 0 };
      const real = window.resetCrib3DCamera;
      window.__realReset = real;
      window.resetCrib3DCamera = function () {
        window.__camWatch.resets++;
        return real && real.apply(this, arguments);
      };
      window.__onResize = () => {
        const viewport = document.querySelector('canvas');
        const next = viewport && viewport.getBoundingClientRect();
        if (!next || next.width !== c.width || next.height !== c.height) {
          window.__camWatch.resizes++;
        }
      };
      window.addEventListener('resize', window.__onResize);
      return { w: c.width, h: c.height };
    });

    // one panel per evaluation, so no single call blocks the page
    for (const k of ['hub', 'gp', 'bar', 'agility', 'table', 'cinema', 'map', 'trophy']) {
      await page.eval((key) => {
        try { window.CribLounge.open(key); } catch (e) { return 'threw: ' + e.message; }
        return true;
      }, k);
    }

    const after = await page.eval(() => {
      const c = document.querySelector('canvas').getBoundingClientRect();
      window.removeEventListener('resize', window.__onResize);
      window.resetCrib3DCamera = window.__realReset;
      const w = window.__camWatch;
      document.querySelectorAll('.y2k-window').forEach(x => x.classList.add('hidden'));
      return { w: c.width, h: c.height, resets: w.resets, resizes: w.resizes };
    });

    eq(before.w, after.w, 'the 3D viewport width changed');
    eq(before.h, after.h, 'the 3D viewport height changed');
    eq(after.resets, 0, 'a lounge panel called resetCrib3DCamera');
    eq(after.resizes, 0, 'a lounge panel triggered a resize, which would re-fit the camera');
  });

  await it('the page logged no errors', async () => {
    const localBase = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\b/.test(BASE);
    const errs = page.errors.filter(e => !/favicon|ERR_/.test(e) &&
      !(localBase && /status of 404/.test(e) &&
        /\/_vercel\/(?:insights|speed-insights)\/script\.js/.test(e)));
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
