/* Capture a real browser screenshot of the room.
 *
 * The user asked for visual proof, not test output: before / after / close-up
 * frames of the actual rendered scene. This boots index.html exactly as a
 * visitor gets it, lets the renderer paint a real number of frames (headless
 * SwiftShader is slow, so we count frames rather than guess at a sleep), and
 * writes a PNG.
 *
 *   node tools/layout/shoot.mjs shots/before.png
 *   node tools/layout/shoot.mjs shots/closeup.png --cam=7,2,4 --look=5,0.8,1.5
 *   node tools/layout/shoot.mjs shots/wide.png --size=1920x1080 --frames=60
 *
 * --cam/--look move the camera for THIS HEADLESS CAPTURE ONLY. Nothing is
 * written back to the site; the shipped camera stays fixed.
 */
import { launch, newPage } from '../../tests/harness/cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:8765';
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith('--'));
if (!out) { console.error('usage: shoot.mjs <out.png> [--size=WxH] [--frames=N] [--cam=x,y,z --look=x,y,z]'); process.exit(1); }
const flag = (n, d) => { const a = args.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const nums = (s) => s ? s.split(',').map(Number) : null;

const [W, H] = flag('size', '1600x900').split('x').map(Number);
const FRAMES = Number(flag('frames', '40'));
const CAM = nums(flag('cam', null));
const LOOK = nums(flag('look', null));
/* hardware GL by default: software rasterising 1600x900 runs under 1 fps */
const GPU = flag('gpu', '1') !== '0';
const HEADLESS = flag('headless', '1') !== '0';
const CLEAN = flag('clean', '1') !== '0';

(async () => {
  const { browser, close } = await launch({ headless: HEADLESS, width: W, height: H, gpu: GPU });
  const page = await newPage(browser, { width: W, height: H });
  try {
    await page.goto(BASE + '/index.html');
    await page.waitFor(() => window.crib3d && window.crib3d.ready && window.crib3d.camera,
                       { timeout: 420000, label: 'crib3d ready' });

    /* The site opens a panel on boot, and it covers the right half of the
       room - exactly the floor these captures are about. Hide every window so
       the shot is of the ROOM. The site's own chrome (top bar, desktop icons,
       taskbar) stays, because that is what a visitor actually sees. */
    if (CLEAN) {
      await page.eval(() => {
        document.querySelectorAll('[id^="win-"]').forEach(e => e.classList.add('hidden'));
        return true;
      });
    }

    /* count real painted frames: a tick runs once per rAF */
    await page.eval(() => { window.__f = 0; window.crib3d.ticks.push(() => { window.__f++; }); });

    if (CAM || LOOK) {
      await page.eval((c, l) => {
        const cam = window.crib3d.camera;
        if (c) cam.position.set(c[0], c[1], c[2]);
        if (l) cam.lookAt(new (cam.position.constructor)(l[0], l[1], l[2]));
        cam.updateProjectionMatrix();
        /* The render loop calls controls.update() every frame, and that ends
           with object.lookAt(target) - which snapped the camera straight back
           to the room's focus point and quietly produced a close-up of the
           wrong corner. Stubbing lookAt AFTER aiming leaves the new heading in
           place. Position survives on its own: with no user input the controls
           recompute position as target + (position - target), a no-op.
           This only ever runs in the headless capture process. */
        cam.lookAt = function () {};
        return true;
      }, CAM, LOOK);
    }

    /* Poll the counter ourselves and SAY what it is. A bare waitFor that
       times out tells you nothing about whether the loop is slow or stopped. */
    let f = 0;
    for (let i = 0; i < 120; i++) {
      try { f = await page.eval(() => window.__f || 0); } catch (e) { /* busy */ }
      if (f >= FRAMES) break;
      if (i % 6 === 5) console.log('  ... ' + f + '/' + FRAMES + ' frames');
      await new Promise(r => setTimeout(r, 2500));
    }
    if (f < FRAMES) console.log('  note: only ' + f + ' frames painted; capturing anyway');
    await page.screenshot(out);
    console.log('wrote ' + out + '  (' + W + 'x' + H + ', ' + f + ' frames painted)');
  } finally { await close(); }
})().catch(e => { console.error('shoot failed:', e.message); process.exit(1); });
