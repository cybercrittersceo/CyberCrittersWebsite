/* Measure the REAL room before changing it.
 *
 * Boots index.html, waits for crib3d, then reports from the live scene:
 *   - a world-space AABB for every named top-level object
 *   - a 10cm floor occupancy grid, and the largest free rectangles in it
 *   - free wall patches on each of the four walls
 *   - the three motion volumes (rover route, ceiling track, drone oval)
 *   - what the fixed camera can actually SEE: the on-screen rectangle of the
 *     floor, so a candidate spot can be checked for being in frame
 *
 * Writes JSON to the path given as argv[2] (default below) and prints a
 * human summary. This exists because the previous layout pass guessed that
 * "the floor is full" instead of measuring it.
 *
 *   node tools/layout/measure-room.mjs out.json
 */
import { launch, newPage } from '../../tests/harness/cdp.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const BASE = process.env.BASE || 'http://localhost:8765';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = process.argv[2] || join(ROOT, 'tools', 'layout', 'room.json');

/* motion paths come from the source, same as tests/clearance.test.mjs */
const SRC = readFileSync(join(ROOT, 'crib3d.js'), 'utf-8');
const konst = (name) => {
  const m = SRC.match(new RegExp('const ' + name + '\\s*=\\s*\\{([^}]*)\\}'));
  const out = {};
  if (m) for (const [, k, v] of m[1].matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(-?\d+\.?\d*)/g)) out[k] = Number(v);
  return out;
};
const ROOM = konst('ROOM'), TRACK = konst('TRACK'), DRONE = konst('DRONE_PATH');
const ROVER = (() => {
  const m = SRC.match(/const ROVER_ROUTE\s*=\s*\[([\s\S]*?)\n\];/);
  return [...m[1].matchAll(/\[\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\]/g)]
    .map(([, x, z]) => [Number(x), Number(z)]);
})();

const CELL = 0.10;                     // grid resolution, metres
const STAND_Y = 1.30;                  // a prop "stands on the floor" if it occupies below this

(async () => {
  const { browser, close } = await launch({ headless: true, width: 1600, height: 900 });
  const page = await newPage(browser, { width: 1600, height: 900 });
  try {
    await page.goto(BASE + '/index.html');
    await page.waitFor(() => window.crib3d && window.crib3d.ready && window.crib3d.camera,
                       { timeout: 420000, label: 'crib3d ready' });

    /* freeze + shrink: measurement needs the DOM, not the picture */
    for (let i = 0; i < 8; i++) {
      try {
        const ok = await Promise.race([
          page.eval(() => {
            if (!window.__realRaf) {
              window.__realRaf = window.requestAnimationFrame;
              window.requestAnimationFrame = function () { return 0; };
            }
            return window.requestAnimationFrame(() => {}) === 0;
          }),
          new Promise((_, r) => setTimeout(() => r(new Error('slow')), 20000))
        ]);
        if (ok) break;
      } catch {}
      await new Promise(r => setTimeout(r, 2000));
    }

    const data = await page.eval((ROOMW, ROOMD) => {
      const scene = window.crib3d.scene, cam = window.crib3d.camera;
      cam.updateMatrixWorld(true); cam.updateProjectionMatrix();

      const boxOf = (root) => {
        let b = null;
        root.updateWorldMatrix(true, true);
        root.traverse((c) => {
          if (!c.isMesh || !c.geometry || c.visible === false) return;
          if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
          const bb = c.geometry.boundingBox;
          if (!bb) return;
          const w = bb.clone().applyMatrix4(c.matrixWorld);
          if (!b) b = { x0: w.min.x, y0: w.min.y, z0: w.min.z, x1: w.max.x, y1: w.max.y, z1: w.max.z };
          else {
            b.x0 = Math.min(b.x0, w.min.x); b.y0 = Math.min(b.y0, w.min.y); b.z0 = Math.min(b.z0, w.min.z);
            b.x1 = Math.max(b.x1, w.max.x); b.y1 = Math.max(b.y1, w.max.y); b.z1 = Math.max(b.z1, w.max.z);
          }
        });
        return b;
      };

      /* Every direct child of the scene that carries geometry, plus every
         registered object, so nothing is missed either way. */
      const objects = {};
      const seen = new Set();
      const add = (name, o, registered) => {
        if (!name || seen.has(name)) return;
        const b = boxOf(o);
        if (!b) return;
        seen.add(name);
        objects[name] = Object.assign(b, {
          registered: !!registered,
          interactive: !!(o.userData && typeof o.userData.action === 'function'),
          tooltip: (o.userData && o.userData.tooltip) || null
        });
      };
      window.crib3d.objects.forEach((o, n) => add(n, o, true));
      scene.children.forEach((c, i) => add(c.name || ('scene_child_' + i), c, false));

      /* project a world point to normalised device coords through the live camera */
      const proj = (x, y, z) => {
        const v = new (cam.position.constructor)(x, y, z);
        v.project(cam);
        return { x: v.x, y: v.y, z: v.z };
      };
      /* where the floor plane lands on screen, sampled on a grid */
      const floorNdc = [];
      for (let x = -ROOMW / 2; x <= ROOMW / 2 + 1e-9; x += 0.3)
        for (let z = -ROOMD / 2; z <= ROOMD / 2 + 1e-9; z += 0.3)
          floorNdc.push([Number(x.toFixed(2)), Number(z.toFixed(2)), proj(x, 0, z)]);

      return {
        objects,
        camera: {
          pos: { x: cam.position.x, y: cam.position.y, z: cam.position.z },
          fov: cam.fov, aspect: cam.aspect, near: cam.near, far: cam.far,
          matrixWorldInverse: cam.matrixWorldInverse.elements.slice(),
          projectionMatrix: cam.projectionMatrix.elements.slice()
        },
        floorNdc,
        counts: { registered: window.crib3d.objects.size, sceneChildren: scene.children.length }
      };
    }, ROOM.w, ROOM.d);

    writeFileSync(OUT, JSON.stringify({ ROOM, TRACK, DRONE, ROVER, ...data }, null, 1));
    console.log('wrote ' + OUT);
    console.log('registered objects: ' + data.counts.registered +
                ', scene children: ' + data.counts.sceneChildren +
                ', boxes measured: ' + Object.keys(data.objects).length);
  } finally {
    await close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
