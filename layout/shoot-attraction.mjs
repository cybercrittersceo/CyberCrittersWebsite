/* Capture a real browser screenshot of one 3D lounge attraction.
 *
 * The brief asked for visual proof that these five are no longer flat retro
 * minigames. This boots index.html exactly as a visitor gets it, opens the
 * attraction through the SAME public entry point the room's prop uses
 * (window.openAttraction3D), plays it for a while so the scene is in a
 * representative state rather than frame zero, and writes a PNG of the real
 * overlay - HUD, equipment bar and all.
 *
 *   node tools/layout/shoot-attraction.mjs shots/a-pool.png pool
 *   node tools/layout/shoot-attraction.mjs shots/a-hoops.png hoops --pick=1 --warm=6
 *
 * --warm is seconds of real play before the shot. --keys holds input during
 * that warm-up, e.g. --keys=up so a game that needs a held key is moving.
 * --pick=N answers the difficulty gate the way a visitor does (N is the index
 * in the game's own list) so the shot shows play rather than the rulebook;
 * leave it off to photograph the gate itself.
 */
import { launch, newPage } from '../../tests/harness/cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:8765';
const args = process.argv.slice(2);
const plain = args.filter(a => !a.startsWith('--'));
const out = plain[0], id = plain[1];
if (!out || !id) {
  console.error('usage: shoot-attraction.mjs <out.png> <pool|hoops|darts> [--warm=S] [--keys=a,b] [--pick=N]');
  process.exit(1);
}
const flag = (n, d) => { const a = args.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };

const [W, H] = flag('size', '1440x810').split('x').map(Number);
const WARM = Number(flag('warm', '4'));
const KEYS = (flag('keys', '') || '').split(',').filter(Boolean);
const PICK = flag('pick', '');
/* hardware GL by default: software rasterising at this size runs under 1 fps */
const GPU = flag('gpu', '1') !== '0';
const HEADLESS = flag('headless', '1') !== '0';

(async () => {
  const { browser, close } = await launch({ headless: HEADLESS, width: W, height: H, gpu: GPU });
  const page = await newPage(browser, { width: W, height: H });
  try {
    await page.goto(BASE + '/index.html');
    await page.waitFor(() => typeof window.openAttraction3D === 'function',
                       { timeout: 300000, label: 'attract3d.js loaded' });
    /* Hide the desktop windows so the overlay is not sitting under a panel. */
    await page.eval(() => {
      document.querySelectorAll('[id^="win-"]').forEach(w => w.classList.add('hidden'));
    });

    const opened = await page.eval((which) => window.openAttraction3D(which), id);
    if (!opened) throw new Error('openAttraction3D("' + id + '") returned false');

    /* Answer the difficulty gate, if asked to. Done through the stage's own
       input so the engine takes the same path a visitor's keypress takes -
       setting `picking = false` by hand would skip onPicked() and leave the
       scene dressed for the wrong setting. */
    if (PICK !== '') {
      await page.eval((n) => {
        const e = window.CyberAttract3D.Stage.engine;
        if (e && e.picking) { e.diffIdx = n; window.CyberAttract3D.Stage.input.set('start', true); }
      }, Number(PICK));
      await new Promise(r => setTimeout(r, 600));
      const picked = await page.eval(() => {
        const S = window.CyberAttract3D.Stage;
        S.input.set('start', false);
        const e = S.engine;
        return e ? { picking: !!e.picking, diff: e.diff ? e.diff.name : null } : null;
      });
      if (picked && picked.picking) throw new Error('the difficulty gate did not take the pick');
      if (picked) console.log('   picked: ' + picked.diff);
    }

    /* Count real painted frames rather than guessing at a sleep: the stage
       renders on its own rAF loop and a loaded machine paints slowly. */
    await page.eval((keys) => {
      const S = window.CyberAttract3D.Stage;
      window.__painted = 0;
      const rd = S.renderer;
      if (rd) {
        const real = rd.render.bind(rd);
        rd.render = function (a, b) { window.__painted++; return real(a, b); };
      }
      for (const k of keys) S.input.set(k, true);
    }, KEYS);

    const wantFrames = Math.max(20, Math.round(WARM * 18));
    const t0 = Date.now();
    let painted = 0;
    while (Date.now() - t0 < Math.max(20000, WARM * 4000)) {
      painted = await page.eval(() => window.__painted || 0);
      if (painted >= wantFrames) break;
      await new Promise(r => setTimeout(r, 500));
    }

    const state = await page.eval(() => {
      const S = window.CyberAttract3D.Stage;
      const e = S.engine;
      let meshes = 0;
      if (e) e.scene.traverse(o => { if (o.isMesh) meshes++; });
      return { id: S.engineId, open: S.open, meshes,
               hud: S.hudEl ? S.hudEl.textContent.replace(/\s+/g, ' ').trim() : '',
               over: e ? e.over : null, score: e ? Math.round(e.score) : null };
    });

    await page.screenshot(out);           // the harness writes the file itself
    console.log(`wrote ${out}  (${W}x${H}, ${painted} frames painted, ${state.meshes} meshes)`);
    console.log(`   session: ${state.id}  score ${state.score}  hud: ${state.hud.slice(0, 110)}`);
  } catch (e) {
    console.error('failed:', e && e.message ? e.message : e);
    process.exitCode = 1;
  } finally {
    await close();
  }
})();
