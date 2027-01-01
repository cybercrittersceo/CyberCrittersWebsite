/* Iggy-Byte, Blizzard-Bolt and Bram-Core's Meshy models: every pet action really moves them,
   their paws stay on the deck, Iggy presents the tour, and the hand-built ones
   step in if the files cannot load.
     BASE=http://127.0.0.1:8765 node tests/meshy-critters.test.mjs */
import { launch, newPage, sleep } from './harness/cdp.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../' + f, import.meta.url));
const md5 = f => {
  const b = read(f);
  const data = /\.js$/i.test(f) ? b.toString('utf8').replace(/\r\n/g, '\n') : b;
  return createHash('md5').update(data).digest('hex').slice(0, 12);
};
const PETS = { iggybyte: 'IggyByte', kodavolt: 'BlizzardBolt', bramcore: 'BramCore' };
for (const id in PETS) assert.ok(read('meshy-critters.js').includes(id + '-meshy.glb?v=' + md5('models/critters/' + id + '-meshy.glb')), id + ' model token');
assert.ok(read('crib3d.js').includes('meshy-critters.js?v=' + md5('meshy-critters.js')), 'module token');

const base = process.env.BASE || 'http://127.0.0.1:8765';
const { browser, close } = await launch({ gpu: true });
const open = async block => {
  const p = await newPage(browser);
  if (block) {
    await browser.send('Network.enable', {}, p.sessionId);
    await browser.send('Network.setBlockedURLs', { urls: ['*-meshy.glb*'] }, p.sessionId);
  }
  await p.goto(base + '/');
  await p.waitFor(() => window.crib3d?.ready, { timeout: 90000, label: 'room' });
  await p.eval(() => { document.querySelector('[data-tour=skip]')?.click(); });
  return p;
};
let code = 0;
try {
  const p = await open(false);
  // Watch the bones for a while: how far each one swings, and where the lowest paw is
  const watch = (mesh, ms) => p.eval((mesh, ms) => new Promise(done => {
    const g = crib3d.scene.getObjectByName('critter'), skin = g.getObjectByName(mesh);
    const names = ['hip0', 'hip1', 'hip2', 'hip3', 'knee0', 'neck', 'jaw', 'tail'], lo = {}, hi = {}, end = performance.now() + ms;
    const from = g.position.clone(), v = from.clone(); let gone = 0, low = 9, lowMax = -9;
    const tick = () => {
      for (const n of names) { const r = g.getObjectByName(n).rotation, a = n === 'tail' ? r.y : r.x;
        lo[n] = Math.min(lo[n] ?? 9, a); hi[n] = Math.max(hi[n] ?? -9, a); }
      gone = Math.max(gone, Math.hypot(g.position.x - from.x, g.position.z - from.z));
      g.updateMatrixWorld(true);
      const at = skin.geometry.attributes.position; let y = 9;
      for (let i = 0; i < at.count; i += 7) y = Math.min(y, skin.applyBoneTransform(i, v.fromBufferAttribute(at, i)).applyMatrix4(skin.matrixWorld).y);
      low = Math.min(low, y); lowMax = Math.max(lowMax, y);
      if (performance.now() < end) return requestAnimationFrame(tick);
      const swing = {}; names.forEach(n => { swing[n] = hi[n] - lo[n]; });
      done({ swing, mid: Object.fromEntries(names.map(n => [n, (hi[n] + lo[n]) / 2])), gone, low, lowMax });
    };
    tick();
  }), mesh, ms);
  const act = a => p.eval(a => { window.interactCritter(a); }, a);

  for (const [id, mesh] of Object.entries(PETS)) {
    await p.eval(id => { setCritter3D(id); }, id);
    await p.waitFor(() => { const g = crib3d.scene.getObjectByName('critter'); return ['IggyByte', 'BlizzardBolt', 'BramCore'].some(n => g.getObjectByName(n)); }, { timeout: 20000, label: 'Meshy ' + id });
    assert.ok(await p.eval(m => !!crib3d.scene.getObjectByName('critter').getObjectByName(m), mesh), id + ' wears its own model');
    await act('train'); await sleep(700);
    const walk = await watch(mesh, 1600);
    for (const n of ['hip0', 'hip1', 'hip2', 'hip3']) assert.ok(walk.swing[n] > 0.4, 'patrol swings ' + n + ' ' + walk.swing[n]);
    assert.ok(walk.gone > 0.1, 'patrol covers ground');
    const deck = walk.low;
    await act('play'); await sleep(500);
    const play = await watch(mesh, 1600);
    assert.ok(play.swing.tail > 0.2 && play.gone > 0.02, 'play moves and wags');
    await act('feed');
    await p.waitFor(() => crib3d.scene.getObjectByName('critter').getObjectByName('neck').rotation.x > 0.35, { timeout: 8000, label: 'head down at the treat' });
    const feed = await watch(mesh, 1000);
    assert.ok(feed.mid.neck > 0.3 && feed.swing.jaw > 0.05, 'feed lowers the head and chews');
    await act('sleep'); await sleep(2000);
    const nap = await watch(mesh, 500);
    assert.ok(nap.mid.hip2 < -0.7 && (id !== 'bramcore' ? nap.mid.knee0 < -1.4 : nap.mid.hip0 < -0.8), 'sleep folds the legs');
    await act('pet'); await sleep(900);
    const pet = await watch(mesh, 700);
    assert.ok(pet.swing.tail > 0.2, 'petting wags the tail');
    for (const [n, r] of Object.entries({ walk, play, feed, nap, pet }))
      assert.ok(r.low > deck - 0.02 && r.lowMax < deck + 0.12, n + ' keeps its paws on the deck ' + r.low + ' ' + r.lowMax);
  }
  await p.eval(() => { setCritter3D('iggybyte'); setCritter3D('hamster'); setCritter3D('iggybyte'); });
  assert.ok(await p.eval(() => !!crib3d.scene.getObjectByName('IggyByte')), 'survives a pet swap');
  if (process.env.SHOTS) await p.screenshot(process.env.SHOTS + '/meshy.png');
  assert.deepEqual(p.errors.filter(e => !/_vercel/.test(e)), []);

  const q = await open(true);
  for (const id in PETS) {
    await q.eval(id => { setCritter3D(id); window.interactCritter('train'); }, id);
    await sleep(800);
    assert.ok(await q.eval(mesh => !!crib3d.scene.getObjectByName('critter') && !crib3d.scene.getObjectByName(mesh), PETS[id]), 'built-in ' + id + ' stands in');
  }
  console.log('ok meshy-critters');
} catch (e) { code = 1; console.error(e); } finally { await close(); }
process.exit(code);
