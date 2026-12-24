/* The pet and its toys answer real clicks through the dome's glass, and the
   dome itself still opens the habitat window.
     BASE=http://127.0.0.1:8765 node tests/dome-clicks.test.mjs */
import { launch, newPage, sleep } from './harness/cdp.mjs';
import assert from 'node:assert/strict';

const base = process.env.BASE || 'http://127.0.0.1:8765';
const { browser, close } = await launch({ gpu: true });
let code = 0;
try {
  const p = await newPage(browser, { width: 1440, height: 900 });
  await p.goto(base + '/');
  await p.waitFor(() => window.crib3d?.ready, { timeout: 90000, label: 'room' });
  await p.eval(() => {
    document.querySelector('[data-tour=skip]')?.click();
    [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'CRITTER').click();
    window.calls = [];
    window.interactCritter = a => { calls.push(a); };
    const open = window.openWindow;
    window.openWindow = id => { calls.push(id); if (id !== 'win-habitat') open(id); };
  });
  await sleep(3500);
  await p.eval(() => document.querySelectorAll('.y2k-window').forEach(w => w.classList.add('hidden')));
  // A screen point where `name` is the nearest solid thing: the pet wanders, so look each time
  const find = name => p.eval(name => {
    const shown = o => !o || (o.visible && shown(o.parent)), ray = crib3d.__ray, cam = crib3d.__cam, g = crib3d.objects.get(name), solid = [];
    const r = crib3d.__renderer.domElement.getBoundingClientRect();
    crib3d.__scene.traverse(o => { if (o.isMesh && o.userData.pickRoot && !o.userData.seeThrough && shown(o)) solid.push(o); });
    const c = g.getWorldPosition(g.position.clone()).project(cam);
    const cx = r.left + (c.x + 1) / 2 * r.width, cy = r.top + (1 - c.y) / 2 * r.height;
    for (let d = 0; d < 90; d += 6) for (let a = 0; a < 12; a++) {
      const x = Math.round(cx + d * Math.cos(a * Math.PI / 6)), y = Math.round(cy + d * Math.sin(a * Math.PI / 6));
      if (document.elementFromPoint(x, y) !== crib3d.__renderer.domElement) continue;
      const on = (x, y) => {
        ray.setFromCamera({ x: (x - r.left) / r.width * 2 - 1, y: 1 - (y - r.top) / r.height * 2 }, cam);
        return ray.intersectObjects(solid, false)[0]?.object.userData.pickRoot === g;
      };
      // Well inside it, so a walking pet is still under the pointer when the click lands
      const m = name === 'critter' ? 22 : 3;
      if (on(x, y) && on(x - m, y) && on(x + m, y) && on(x, y - m) && on(x, y + m)) return { x, y };
    }
    return null;
  }, name);
  const click = async name => {
    for (let tries = 0; tries < 12; tries++) {
      const at = await find(name);
      if (!at) { await sleep(700); continue; }      // a bouncing ball can cover it for a moment
      const mouse = (type, button) => browser.send('Input.dispatchMouseEvent', { type, ...at, button, clickCount: button === 'left' ? 1 : 0 }, p.sessionId);
      await p.eval(() => { calls.length = 0; });
      await mouse('mouseMoved', 'none'); await mouse('mousePressed', 'left'); await mouse('mouseReleased', 'left');
      await sleep(150);
      return p.eval(() => calls.join());
    }
    throw Error(name + ' never came into view');
  };
  assert.equal(await click('critter'), 'pet');
  await p.eval(() => { crib3d.scene.getObjectByName('critter').visible = false; });   // it wanders in front of the toys
  for (const toy of ['domeToyBone', 'domeToyRope', 'domeToyRing']) assert.equal(await click(toy), 'play', toy);
  assert.equal(await click('domeToyCushion'), 'rest');
  assert.equal(await click('habitat'), 'win-habitat');
  console.log('ok dome-clicks');
} catch (e) { code = 1; console.error(e); } finally { await close(); }
process.exit(code);
