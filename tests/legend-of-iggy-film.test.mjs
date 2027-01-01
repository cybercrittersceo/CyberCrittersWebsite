import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, newPage } from './harness/cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:8765';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(ROOT, 'legend-of-iggy.js'), 'utf8');
const room = readFileSync(join(ROOT, 'crib3d.js'), 'utf8');
const index = readFileSync(join(ROOT, 'index.html'), 'utf8');
const bundle = readFileSync(join(ROOT, 'legend-of-iggy.min.js'));
const bundleHash = createHash('md5').update(bundle).digest('hex').slice(0, 12);

assert.ok(index.includes(`legend-of-iggy.min.js?v=${bundleHash}`),
  'the live page must load the compiled short film with its current hash');
assert.doesNotMatch(source, /\b(?:Zelda|Hyrule|Ganondorf|Ganon|Hylian|Triforce|Wind.?Waker|King of Red Lions)\b/i,
  'the replacement film must use its own fantasy setting and designs');
assert.match(room, /openLegendOfIggy/,
  'the sailing-ship collectible must keep launching the replacement film');

let closeBrowser = null;
const teardown = async () => {
  if (!closeBrowser) return;
  const close = closeBrowser;
  closeBrowser = null;
  try { await close(); } catch {}
};
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => { teardown().then(() => process.exit(130)); });
}

(async () => {
  const { browser, close } = await launch({ width: 1280, height: 900 });
  closeBrowser = close;
  try {
    const page = await newPage(browser, { width: 1280, height: 900 });
    await page.goto(BASE + '/tests/legend-of-iggy-fixture.html');
    await page.waitFor(() => typeof window.openLegendOfIggy === 'function',
      { label: 'Legend of Iggy film script' });
    await page.eval(() => {
      window.openLegendOfIggy();
      window.LegendOfIggy.playing = false;
      window.LegendOfIggy.seek(0);
    });

    const film = await page.eval(() => {
      const player = window.LegendOfIggy;
      const canvas = document.querySelector('#loiCanvas');
      const signature = () => {
        const pixels = player.ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let hash = 2166136261;
        for (let y = 0; y < canvas.height; y += 6) {
          for (let x = 0; x < canvas.width; x += 6) {
            const i = (y * canvas.width + x) * 4;
            hash = Math.imul(hash ^ pixels[i], 16777619);
            hash = Math.imul(hash ^ pixels[i + 1], 16777619);
            hash = Math.imul(hash ^ pixels[i + 2], 16777619);
          }
        }
        return (hash >>> 0).toString(16);
      };
      const scenes = [2, 17, 30, 44, 59].map((time) => {
        player.seek(time);
        const snap = signature();
        const text = document.querySelector('#loiCaption').textContent;
        const track = document.querySelector('#loiTrack').getAttribute('aria-valuenow');
        return { time, snap, text, track };
      });
      player.seek(2);
      const movingStart = signature();
      player.seek(2.2);
      const movingEnd = signature();
      document.querySelector('#loiCloseBtn').click();
      const closed = !document.querySelector('#legend-of-iggy-modal').classList.contains('is-open')
        && !document.body.classList.contains('loi-open');
      const root = document.querySelector('#legend-of-iggy-modal');
      player.open();
      player.playing = false;
      return {
        dimensions: [canvas.width, canvas.height],
        scenes,
        moving: movingStart !== movingEnd,
        closed,
        reusedRoot: root === document.querySelector('#legend-of-iggy-modal'),
        reopened: document.querySelector('#legend-of-iggy-modal').classList.contains('is-open'),
        fullscreenButton: !!document.querySelector('#loiFsBtn')
      };
    });

    assert.deepEqual(film.dimensions, [1280, 720], 'the cinematic canvas keeps its 16:9 frame');
    assert.equal(new Set(film.scenes.map((scene) => scene.snap)).size, 5,
      'the meadow, encounter, battle, victory, and ending render distinct frames');
    assert.equal(film.scenes[1].text, 'The Static Warden: "This sky is mine now!"',
      'the encounter caption matches the replacement story');
    assert.equal(film.scenes[2].text, 'SWISH! A leaping lightglass arc sent the storm spinning!',
      'the battle caption matches the new action');
    assert.equal(film.scenes[4].text, "LEGEND OF IGGY — A Dog's Bravery.",
      'the ending title remains accessible through captions');
    assert.equal(film.scenes[4].track, '59', 'seeking updates the accessible timeline');
    assert.ok(film.moving, 'the meadow animates between nearby timeline positions');
    assert.ok(film.closed, 'the close control fully closes the cinema');
    assert.ok(film.reusedRoot && film.reopened, 'reopening reuses the cinematic player');
    assert.ok(film.fullscreenButton, 'the player retains its fullscreen control');
    assert.deepEqual(page.errors, [], 'the film renders without browser errors');
    await page.close();
    console.log('Legend of Iggy cinematic replacement renders its story scenes, animation, and player controls.');
  } finally {
    await teardown();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
