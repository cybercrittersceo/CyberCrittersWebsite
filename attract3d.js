/* ============================================================
   CyberCritters - 3D LOUNGE ATTRACTIONS
   ------------------------------------------------------------
   Real WebGL experiences for the three lounge attractions that are
   played in 3D at their own equipment: the pool table, the
   twin-hoop cabinet and the dartboard.

   Each one is a genuine Three.js scene with a perspective camera
   placed where a player would stand at that piece of equipment, 3D
   geometry that matches the prop in the room, and a simulation that
   runs in three dimensions (the ball leaves the table surface in
   hoops and darts; the pool balls are spheres on a felt plane).

   The other equipment in the room launches a 2D cabinet game from
   arcade.js instead, by id and never through the arcade menu: the
   cockpit's ignition starts CYBER RACER, the foosball table starts
   the 11-a-side table game, and the Cyberball machine starts
   pinball. Those three are the games that read better flat, and
   the room still only ever opens them from their own object.

   All three of these engines open on a difficulty gate - BEGINNER,
   SKILLED, EXPERT, or the three hoops rounds - and will not accept
   aim or power until the visitor has picked one.

   Three rules this module keeps:

     1. ONE launch point per attraction. Each experience is opened
        only by its own physical object in the room. They are not in
        the arcade menu, not on the cinema wall and not reachable
        from any second list. Pinball is the mirror image of this:
        it stays an arcade cabinet game and belongs only to the
        Cyberball machine.

     2. NO second economy and NO second score table. High scores go
        through window.CyberArcade.Store and the BITZ payout through
        window.CyberArcade.Reward, which is the same capped,
        once-per-win payout the arcade already used.

     3. NO second renderer running at once. The room's renderer in
        crib3d.js keeps its own loop; this module builds its own
        renderer on first use, reuses it for every attraction, and
        releases scene resources when a session closes.

   Every engine is constructible and steppable without a WebGL
   context so the suite can drive the simulation headlessly.
   ============================================================ */

import * as THREE from 'three';

/* ------------------------------------------------------------------
   Host bridges. Everything optional - the engines must run in a bare
   page (that is how the tests drive them).
   ------------------------------------------------------------------ */
function arcade() { return window.CyberArcade || null; }

function sfx(name) {
    const a = arcade();
    if (a && a.Audio && a.Audio.ctx) { try { a.Audio.sfx(name); return; } catch (e) {} }
    if (typeof window.playSfx === 'function') { try { window.playSfx('click'); } catch (e) {} }
}
function resumeAudio() {
    const a = arcade();
    if (!a || !a.Audio) return;
    try {
        if (a.Audio.init) a.Audio.init();
        if (a.Audio.resume) a.Audio.resume();
        if (a.Audio.applyVolumes) a.Audio.applyVolumes();
    } catch (e) {}
}
/* The attractions use the arcade's own sequencer and its own tunes - the same
   tracks these five activities played before they moved out of the cabinet.
   No new audio engine and no new assets. */
const MUSIC_FOR = { pool: 'pong', hoops: 'breaker', darts: 'maze', pinball: 'pinball' };
function startMusic(id) {
    const a = arcade();
    if (a && a.Audio && a.Audio.playMusic) { try { a.Audio.playMusic(MUSIC_FOR[id] || id); } catch (e) {} }
}
function stopMusic() {
    const a = arcade();
    if (a && a.Audio && a.Audio.stopMusic) { try { a.Audio.stopMusic(); } catch (e) {} }
}
function highScore(id) {
    const a = arcade();
    return (a && a.Store) ? (a.Store.high(id) || 0) : 0;
}
function submitScore(id, score, level) {
    const a = arcade();
    if (a && a.Store) { try { return a.Store.submit(id, Math.round(score), level); } catch (e) {} }
    return false;
}
/* The arcade's own win payout. Not a new currency and not a new rule:
   same function, same cap, same sync back into window.state.bitz. */
function payWin(id) {
    const a = arcade();
    if (a && a.Reward) { try { return a.Reward.forWin(id); } catch (e) {} }
    return 0;
}
function say(t) {
    if (typeof window.cribFeedback === 'function') { try { window.cribFeedback(t); } catch (e) {} }
}

const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));

/* Canvas text that fits the panel it is drawn on. The readouts are 512 px
   wide and a difficulty blurb is a sentence, not a label. */
function wrapText(ctx, str, x, y, maxW, lineH) {
    const words = String(str).split(' ');
    let line = '', ly = y;
    for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, x, ly); ly += lineH; line = word;
        } else line = test;
    }
    if (line) ctx.fillText(line, x, ly);
    return ly + lineH;
}
const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------
   INPUT

   One edge-triggered keyboard/pointer map shared by every engine, with
   the same key names the arcade used so the muscle memory carries over.
   testInput() returns the same shape with no listeners attached, which
   is what lets the suite step an engine without a browser event loop.
   ------------------------------------------------------------------ */
const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
    ShiftLeft: 'left', ShiftRight: 'right', KeyZ: 'left', Slash: 'right',
    Space: 'fire', Enter: 'start', KeyP: 'pause', Escape: 'back',
    KeyQ: 'prev', KeyE: 'next', KeyV: 'view',
    KeyG: 'magna', KeyX: 'magna',
    Digit1: 'cam0', Digit2: 'cam1', Digit3: 'cam2', Digit4: 'cam3', Digit5: 'cam4', Digit6: 'cam5',
    Equal: 'zoomIn', NumpadAdd: 'zoomIn', BracketRight: 'zoomIn',
    Minus: 'zoomOut', NumpadSubtract: 'zoomOut', BracketLeft: 'zoomOut',
    KeyM: 'dmdToggle'
};

function makeInputCore() {
    return {
        _down: Object.create(null),
        _hit: Object.create(null),
        pointer: { x: 0, y: 0, dx: 0, dy: 0, active: false, clicked: false },
        down(k) { return !!this._down[k]; },
        hit(k) { if (this._hit[k]) { this._hit[k] = false; return true; } return false; },
        set(k, v) {
            if (v) { if (!this._down[k]) this._hit[k] = true; this._down[k] = true; }
            else { this._down[k] = false; }
        },
        axisX() { return (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0); },
        axisY() { return (this.down('up') ? 1 : 0) - (this.down('down') ? 1 : 0); },
        clearEdges() {
            for (const k in this._hit) this._hit[k] = false;
            this.pointer.dx = 0; this.pointer.dy = 0; this.pointer.clicked = false;
        },
        releaseAll() {
            for (const k in this._down) this._down[k] = false;
            this.clearEdges();
        }
    };
}

/* ------------------------------------------------------------------
   Scene teardown. Three.js does not free GPU buffers on garbage
   collection, so a session that is opened and closed repeatedly leaks
   without this.
   ------------------------------------------------------------------ */
function disposeScene(root) {
    if (!root) return;
    const seenGeo = new Set(), seenMat = new Set(), seenTex = new Set();
    root.traverse((o) => {
        if (o.geometry && !seenGeo.has(o.geometry) && !(o.geometry.userData && o.geometry.userData._cached)) {
            seenGeo.add(o.geometry); o.geometry.dispose();
        }
        const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        for (const m of mats) {
            if (seenMat.has(m) || (m.userData && m.userData._cached)) continue;
            seenMat.add(m);
            for (const key in m) {
                const v = m[key];
                if (v && v.isTexture && !seenTex.has(v) && !(v.userData && v.userData._cached)) {
                    seenTex.add(v); v.dispose();
                }
            }
            m.dispose();
        }
    });
    while (root.children.length) root.remove(root.children[0]);
}

/* ------------------------------------------------------------------
   Shared cached materials / geometries. Cuts hundreds of duplicate
   GPU buffer uploads & WebGL shader-state switches on every open!
   `M.glow` stays uncached because pulsing lamps mutate emissiveIntensity.
   ------------------------------------------------------------------ */
const _matCache = new Map();
const _geoCache = new Map();
function _cachedMat(key, factory) {
    let m = _matCache.get(key);
    if (!m) {
        m = factory();
        if (!m.userData) m.userData = {};
        m.userData._cached = true;
        _matCache.set(key, m);
    }
    return m;
}
function _cachedGeo(key, factory) {
    let g = _geoCache.get(key);
    if (!g) {
        g = factory();
        if (!g.userData) g.userData = {};
        g.userData._cached = true;
        _geoCache.set(key, g);
    }
    return g;
}
const M = {
    std(color, rough, metal) {
        const r = rough === undefined ? 0.6 : rough;
        const mt = metal === undefined ? 0.05 : metal;
        return _cachedMat(`std|${color}|${r}|${mt}`, () => new THREE.MeshStandardMaterial({
            color, roughness: r, metalness: mt
        }));
    },
    phys(color, rough, metal, clearcoat, ccRough, envInt) {
        const r = rough === undefined ? 0.14 : rough;
        const mt = metal === undefined ? 0.05 : metal;
        const cc = clearcoat === undefined ? 0.85 : clearcoat;
        const cr = ccRough === undefined ? 0.06 : ccRough;
        const ei = envInt === undefined ? 1.25 : envInt;
        return _cachedMat(`phys|${color}|${r}|${mt}|${cc}|${cr}|${ei}`, () => {
            if (THREE.MeshPhysicalMaterial) {
                return new THREE.MeshPhysicalMaterial({
                    color, roughness: r, metalness: mt,
                    clearcoat: cc, clearcoatRoughness: cr, envMapIntensity: ei
                });
            }
            return new THREE.MeshStandardMaterial({ color, roughness: r, metalness: mt });
        });
    },
    felt(color) {
        const c = color || 0x0f6b39;
        return _cachedMat(`felt|${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.96, metalness: 0 }));
    },
    metal(color, rough) {
        const c = color || 0xb9c4d2;
        const r = rough === undefined ? 0.24 : rough;
        return _cachedMat(`metal|${c}|${r}`, () => new THREE.MeshStandardMaterial({
            color: c, roughness: r, metalness: 0.90, envMapIntensity: 1.35
        }));
    },
    glow(color, i) {
        return new THREE.MeshStandardMaterial({
            color: 0x0a0d14, emissive: color, emissiveIntensity: i === undefined ? 1.6 : i,
            roughness: 0.35, metalness: 0.05
        });
    },
    flat(color) {
        return _cachedMat(`flat|${color}`, () => new THREE.MeshBasicMaterial({ color }));
    }
};

function makeContactShadowTex() {
    return canvasPanel(128, 128, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(0,0,0,0.62)');
        g.addColorStop(0.52, 'rgba(0,0,0,0.28)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    }).tex;
}

function makeWoodTex(baseHex, grainHex, warmHex) {
    const p = canvasPanel(512, 256, (ctx, w, h) => {
        ctx.fillStyle = baseHex || '#4e2412';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 95; i++) {
            const y = (i / 95) * h;
            const amp = 3 + (i % 7);
            ctx.strokeStyle = i % 3 === 0 ? (grainHex || 'rgba(18,7,2,0.28)') : (warmHex || 'rgba(165,92,42,0.14)');
            ctx.lineWidth = 1.2 + (i % 4) * 0.6;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 24) {
                const yy = y + Math.sin(x * 0.018 + i * 0.4) * amp;
                if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
        const vg = ctx.createLinearGradient(0, 0, 0, h);
        vg.addColorStop(0, 'rgba(0,0,0,0.16)');
        vg.addColorStop(0.5, 'rgba(255,220,170,0.06)');
        vg.addColorStop(1, 'rgba(0,0,0,0.18)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    });
    p.tex.wrapS = THREE.RepeatWrapping; p.tex.wrapT = THREE.RepeatWrapping;
    return p.tex;
}

function makePoolBallTex(n, hexCol, isStripe) {
    const css = '#' + hexCol.toString(16).padStart(6, '0');
    const p = canvasPanel(512, 256, (ctx, w, h) => {
        if (n === 0) {
            ctx.fillStyle = '#f8f5ec'; ctx.fillRect(0, 0, w, h);
            // Aramith Pro-Cup 6 red spin-indicator dots
            ctx.fillStyle = '#dc2626';
            [[0.25, 0.5], [0.75, 0.5], [0.5, 0.5], [0.0, 0.5], [0.5, 0.16], [0.5, 0.84]].forEach(([u, v]) => {
                ctx.beginPath(); ctx.arc(u * w, v * h, 10, 0, Math.PI * 2); ctx.fill();
            });
            return;
        }
        ctx.fillStyle = isStripe ? '#f6f2e8' : css;
        ctx.fillRect(0, 0, w, h);
        if (isStripe) {
            ctx.fillStyle = css;
            ctx.fillRect(0, h * 0.23, w, h * 0.54);
            ctx.fillStyle = 'rgba(0,0,0,0.10)';
            ctx.fillRect(0, h * 0.23, w, 3);
            ctx.fillRect(0, h * 0.77 - 3, w, 3);
        }
        // Subtle glossy radial warmth shading & crisp opposing number medallions
        [w * 0.25, w * 0.75].forEach((cx) => {
            ctx.fillStyle = '#f8f5ee';
            ctx.beginPath(); ctx.arc(cx, h * 0.5, 42, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3; ctx.stroke();
            ctx.fillStyle = '#111827';
            ctx.font = 'bold 46px system-ui,sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(String(n), cx, h * 0.5 + 3);
            if (n === 6 || n === 9) {
                ctx.fillRect(cx - 13, h * 0.5 + 22, 26, 4);
            }
        });
    });
    return p.tex;
}

function makeBraidedNetTex() {
    const p = canvasPanel(256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(248,250,252,0.92)';
        ctx.lineWidth = 6;
        const step = 32;
        for (let i = -h; i < w + h; i += step) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(180,210,235,0.45)';
        ctx.lineWidth = 2;
        for (let y = 0; y < h; y += step) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
    });
    p.tex.wrapS = THREE.RepeatWrapping; p.tex.wrapT = THREE.RepeatWrapping;
    p.tex.repeat.set(2, 1);
    return p.tex;
}

function buildStudioEnv(rd) {
    try {
        if (!THREE.PMREMGenerator || !rd || !rd.domElement) return null;
        const pm = new THREE.PMREMGenerator(rd);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x0b101d);
        const addPanel = (col, inten, x, y, z, w, h, rx, ry) => {
            const m = new THREE.Mesh(
                new THREE.PlaneGeometry(w, h),
                new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
            );
            m.material.color.multiplyScalar(inten);
            m.position.set(x, y, z);
            m.rotation.set(rx || 0, ry || 0, 0);
            envScene.add(m);
        };
        // Overhead warm softbox + cool cyan left rim + electric magenta right fill + crisp key card
        addPanel(0xfff4df, 3.2, 0, 6.0, 0, 8, 5, Math.PI / 2, 0);
        addPanel(0x9be8ff, 2.4, -6.5, 2.2, 1.5, 5, 5, 0, Math.PI / 2);
        addPanel(0xff84d8, 1.9, 6.5, 2.2, -1.5, 5, 5, 0, -Math.PI / 2);
        addPanel(0xffffff, 2.8, 1.5, 3.8, 6.0, 6, 3.2, 0.3, Math.PI);
        addPanel(0x1f2d45, 0.8, 0, -4.0, 0, 14, 14, -Math.PI / 2, 0);
        const rt = pm.fromScene(envScene, 0.035);
        pm.dispose();
        return rt.texture;
    } catch (e) { return null; }
}

function mesh(geo, material, x, y, z, parent) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(m);
    return m;
}
function boxM(w, h, d, material, x, y, z, parent) {
    const geo = _cachedGeo(`box|${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}`, () => new THREE.BoxGeometry(w, h, d));
    return mesh(geo, material, x, y, z, parent);
}
function cylM(rt, rb, h, seg, material, x, y, z, parent) {
    const s = seg || 16;
    const geo = _cachedGeo(`cyl|${rt.toFixed(4)}|${rb.toFixed(4)}|${h.toFixed(4)}|${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
    return mesh(geo, material, x, y, z, parent);
}
function sphM(r, material, x, y, z, parent, seg) {
    const s = seg || 20;
    const hSeg = (s / 2) | 0;
    const geo = _cachedGeo(`sph|${r.toFixed(4)}|${s}|${hSeg}`, () => new THREE.SphereGeometry(r, s, hSeg));
    return mesh(geo, material, x, y, z, parent);
}

/* A canvas-backed emissive texture, used for the equipment's own screens
   and signage so the attractions read as the same hardware as the room. */
function canvasPanel(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    if (draw) draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = (Stage && Stage.renderer && Stage.renderer.capabilities)
        ? Math.min(8, Stage.renderer.capabilities.getMaxAnisotropy() || 4) : 4;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return { cv, ctx, tex };
}

/* Lighting rig shared by the attractions: a key light, a cool fill and a
   neon rim, matching the room's palette so the equipment looks like it is
   still standing in the lounge. */
function lightRig(scene, opts) {
    const o = opts || {};
    const amb = new THREE.HemisphereLight(0xb8e0ff, 0x1a1526, o.amb === undefined ? 0.62 : o.amb);
    scene.add(amb);
    const key = new THREE.DirectionalLight(0xfff6e8, o.key === undefined ? 1.32 : o.key);
    key.position.set(o.kx === undefined ? 2.4 : o.kx, o.ky === undefined ? 4.4 : o.ky,
                     o.kz === undefined ? 2.9 : o.kz);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x88ccff, o.fill === undefined ? 0.42 : o.fill);
    fill.position.set(-3.2, 2.0, 2.2);
    scene.add(fill);
    const rimA = new THREE.PointLight(0x00f3ff, o.rim === undefined ? 1.75 : o.rim, o.rimD || 15);
    rimA.position.set(-3.2, 2.4, -2.2);
    scene.add(rimA);
    const rimB = new THREE.PointLight(0xff00a0, o.rim === undefined ? 1.4 : o.rim, o.rimD || 15);
    rimB.position.set(3.2, 2.1, -2.6);
    scene.add(rimB);
    return { amb, key, fill, rimA, rimB };
}

/* ------------------------------------------------------------------
   BASE CLASS

   Every attraction is a scene + a camera + a step(). The stage knows
   nothing else about them, which is what keeps them independently
   testable.
   ------------------------------------------------------------------ */
class Attraction {
    constructor(id) {
        this.id = id;
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.05, 400);
        this.score = 0;
        this.level = 1;
        this.over = false;
        this.won = false;
        this.paused = false;
        this.msg = '';
        this.msgT = 0;
        this.t = 0;
    }
    flash(text, secs) { this.msg = text; this.msgT = secs === undefined ? 1.6 : secs; }

    /* ---------------- difficulty gate ----------------

       The attractions with difficulty settings share this. The scene is
       built and on screen, but nothing simulates until a setting is chosen,
       which is also where the rules get read. An engine opts in from its
       constructor and starts its tick() with:

           if (this.picking) { this.pickTick(input); return; }
    */
    offerDifficulty(list, startIdx) {
        this.diffs = list;
        this.diffIdx = startIdx === undefined ? 0 : startIdx;
        this.picking = true;
    }
    get diff() { return this.diffs ? this.diffs[this.diffIdx] : null; }

    pickTick(input) {
        if (!input) return;
        const n = this.diffs.length;
        let moved = 0;
        if (input.hit('left') || input.hit('prev') || input.hit('down')) moved = -1;
        if (input.hit('right') || input.hit('next') || input.hit('up')) moved = 1;
        if (moved) {
            this.diffIdx = (this.diffIdx + moved + n) % n;
            sfx('blip');
            if (this.onPickMove) this.onPickMove();
        }
        const go = input.hit('fire') || input.hit('start') ||
                   (input.pointer && input.pointer.clicked);
        if (go) {
            this.picking = false;
            /* The same key press that confirmed must not also be read as the
               start of a shot, so fire is ignored until it comes back up. */
            this._fireLock = true;
            sfx('select');
            if (this.onPicked) this.onPicked(this.diff);
        }
    }

    /* Use instead of input.down('fire') in engines behind a gate. */
    fireHeld(input) {
        if (!input) return false;
        if (this._fireLock) {
            if (input.down('fire')) return false;
            this._fireLock = false;
        }
        return input.down('fire');
    }

    /* Called by the stage every frame; engines override tick(). */
    step(dt, input) {
        if (this.over) return;
        this.t += dt;
        if (this.msgT > 0) this.msgT = Math.max(0, this.msgT - dt);
        this.tick(dt, input);
    }
    tick() {}
    hud() { return { score: Math.round(this.score) }; }
    resize(w, h) {
        if (!this.camera.isPerspectiveCamera) return;
        this.camera.aspect = Math.max(0.2, w / Math.max(1, h));
        this.camera.updateProjectionMatrix();
    }
    finish(won) {
        if (this.over) return;
        this.over = true;
        this.won = !!won;
    }
    dispose() { disposeScene(this.scene); }
}

/* ==================================================================
   STAGE - the overlay that hosts one attraction at a time.

   Deliberately NOT the arcade shell: there is no cabinet frame, no
   scanline CRT and no pixel canvas, because the point of these five
   is that they are not cabinet games. The chrome is a thin equipment
   bar plus a readout, so the 3D scene fills the panel.
   ================================================================== */
const Stage = {
    root: null, holder: null, renderer: null, hudEl: null, titleEl: null,
    hintEl: null, bestEl: null, overEl: null,
    input: null, open: false, engine: null, engineId: null,
    _raf: null, _last: 0, _onKeyDown: null, _onKeyUp: null, _onResize: null,
    _resultShown: false, _dpr: 1,

    /* ---------------- DOM ---------------- */
    build() {
        if (this.root) return this.root;
        const r = document.createElement('div');
        r.id = 'attract3d';
        r.setAttribute('role', 'dialog');
        r.setAttribute('aria-label', '3D attraction');
        r.innerHTML =
          '<div class="a3-frame">' +
            '<div class="a3-bar">' +
              '<span class="a3-title"></span>' +
              '<span class="a3-best"></span>' +
              '<span class="a3-btns">' +
                '<button class="a3-b" data-a="restart" title="Restart">↻</button>' +
                '<button class="a3-b" data-a="pause" title="Pause">⏸</button>' +
                '<button class="a3-b a3-x" data-a="close" title="Close">✕</button>' +
              '</span>' +
            '</div>' +
            '<div class="a3-stage">' +
              '<div class="a3-hud"></div>' +
              '<div class="a3-over"></div>' +
            '</div>' +
            '<div class="a3-pb-cambar" role="group" aria-label="Pro Pinball camera views">' +
              '<button type="button" class="a3-cam-pill" data-cam="0" title="Classic Pro Pinball View — Full Table + DMD (1)">1 PRO PLAY</button>' +
              '<button type="button" class="a3-cam-pill" data-cam="1" title="Low Standing Arcade View into Ramps & DMD (2)">2 LOW ARCADE</button>' +
              '<button type="button" class="a3-cam-pill" data-cam="2" title="Steep Tournament Overhead View (3)">3 TOURNAMENT</button>' +
              '<button type="button" class="a3-cam-pill" data-cam="3" title="Smooth Dynamic Ball-Tracking Action Cam (4)">4 ACTION CAM</button>' +
              '<button type="button" class="a3-cam-pill" data-cam="4" title="3/4 Angled Toys, Cyber-Ring & Hydra Hero View (5)">5 TOYS HERO</button>' +
              '<button type="button" class="a3-cam-pill" data-cam="5" title="Zoomed Backbox & Live Animated DMD Screen (6)">6 DMD &amp; GLASS</button>' +
              '<span class="a3-cam-sep"></span>' +
              '<button type="button" class="a3-cam-pill a3-cam-z" data-zoom="-1" title="Zoom Out (-)">−</button>' +
              '<button type="button" class="a3-cam-pill a3-cam-z" data-zoom="0" title="Reset Zoom"><span class="a3-zoom-val">100%</span></button>' +
              '<button type="button" class="a3-cam-pill a3-cam-z" data-zoom="1" title="Zoom In (+)">+</button>' +
              '<button type="button" class="a3-cam-pill a3-cam-dmd" data-dmd-toggle="1" title="Toggle Floating DMD Animation Screen (M)">📺 DMD: <b class="a3-dmd-lbl">ON</b></button>' +
            '</div>' +
            '<div class="a3-pb-dmd-pip" title="Click to resize live DMD animation screen (M)">' +
              '<canvas class="a3-pb-dmd-cv" width="512" height="128"></canvas>' +
            '</div>' +
            '<div class="a3-pb-zones" aria-hidden="true">' +
              '<div class="a3-pb-zone a3-pb-zone-l" data-pk="left"><span>L FLIP</span></div>' +
              '<div class="a3-pb-zone a3-pb-zone-r" data-pk="right"><span>R FLIP</span></div>' +
            '</div>' +
            '<div class="a3-foot">' +
              '<span class="a3-hint"></span>' +
              '<span class="a3-pad">' +
                '<button class="a3-pb" data-k="left">◀</button>' +
                '<button class="a3-pb" data-k="up">▲</button>' +
                '<button class="a3-pb" data-k="down">▼</button>' +
                '<button class="a3-pb" data-k="right">▶</button>' +
                '<button class="a3-pb a3-fire" data-k="fire">ACT</button>' +
              '</span>' +
            '<div class="a3-game-top">' +
              '<div class="a3-top-pool">' +
                '<div class="a3-top-pills">' +
                  '<span class="a3-pill a3-pill-cyan"><small>TABLE</small><b class="a3p-diff">SKILLED</b></span>' +
                  '<span class="a3-pill a3-pill-gold"><small>SCORE</small><b class="a3p-score">0</b></span>' +
                  '<span class="a3-pill a3-pill-lime"><small>SHOTS</small><b class="a3p-shots">20</b></span>' +
                  '<span class="a3-pill a3-pill-pink"><small>FOULS</small><b class="a3p-fouls">●●●</b></span>' +
                '</div>' +
                '<div class="a3-pool-rack" aria-label="Solid balls remaining">' +
                  '<span class="a3-ball b1" data-b="1">1</span>' +
                  '<span class="a3-ball b2" data-b="2">2</span>' +
                  '<span class="a3-ball b3" data-b="3">3</span>' +
                  '<span class="a3-ball b4" data-b="4">4</span>' +
                  '<span class="a3-ball b5" data-b="5">5</span>' +
                  '<span class="a3-ball b6" data-b="6">6</span>' +
                  '<span class="a3-ball b7" data-b="7">7</span>' +
                  '<span class="a3-ball b8" data-b="8">8</span>' +
                '</div>' +
              '</div>' +
              '<div class="a3-top-hoops">' +
                '<div class="a3-hp-jumb">' +
                  '<div class="a3-hp-cell"><small>ROUND</small><b class="a3h-round">1/3</b></div>' +
                  '<div class="a3-hp-cell a3-hp-clk"><small>CLOCK</small><b class="a3h-time">45s</b></div>' +
                  '<div class="a3-hp-cell"><small>SCORE</small><b class="a3h-score">0</b></div>' +
                  '<div class="a3-hp-cell"><small>STREAK</small><b class="a3h-streak">-</b></div>' +
                  '<div class="a3-hp-cell"><small>FG</small><b class="a3h-fg">0/0</b></div>' +
                  '<div class="a3-hp-cell a3-hp-ring"><small>LIVE RING</small><b class="a3h-ring">BOTH</b></div>' +
                '</div>' +
                '<div class="a3-hp-goal">' +
                  '<span class="a3h-need-lbl">ROUND GOAL: 0 / 50</span>' +
                  '<span class="a3-hp-track"><i class="a3h-need-fill"></i></span>' +
                '</div>' +
              '</div>' +
              '<div class="a3-top-darts">' +
                '<div class="a3-dt-main">' +
                  '<div class="a3-dt-rem"><small>REMAINING</small><b class="a3d-rem">301</b></div>' +
                  '<div class="a3-dt-mid">' +
                    '<div class="a3-dt-row">' +
                      '<span class="a3-dt-tag">CHECKOUT: <b class="a3d-out">-</b></span>' +
                      '<span class="a3-dt-tag">LAST HIT: <b class="a3d-last">-</b></span>' +
                    '</div>' +
                    '<div class="a3-dt-row">' +
                      '<span class="a3-dt-flights" aria-label="Turn darts"><i class="a3d-f0">🎯</i><i class="a3d-f1">🎯</i><i class="a3d-f2">🎯</i></span>' +
                      '<span class="a3-dt-tag">RND <b class="a3d-rnd">1</b> · LEFT <b class="a3d-left">18</b></span>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="a3-pick-card">' +
                '<div class="a3-pick-head">SELECT TABLE / DIFFICULTY</div>' +
                '<div class="a3-pick-opts"></div>' +
                '<div class="a3-pick-blurb"></div>' +
                '<div class="a3-pick-rules"></div>' +
                '<button type="button" class="a3-pick-go">▶ START SESSION</button>' +
              '</div>' +
              '<div class="a3-top-flash"></div>' +
            '</div>' +
            '<div class="a3-pb-deck" role="group" aria-label="Pinball controls">' +
                '<button type="button" class="a3-pbtn a3-pbtn-l" data-k="left">' +
                  '<span class="a3-pbtn-lbl">◀ LEFT FLIP</span>' +
                  '<kbd class="a3-kbd">A / ← / L-SHIFT</kbd>' +
                '</button>' +
                '<div class="a3-pb-mid">' +
                  '<div class="a3-pb-nudges">' +
                    '<button type="button" class="a3-pbtn a3-pbtn-sm" data-k="prev" title="Nudge Left (Q)">⇠ <kbd class="a3-kbd">Q</kbd></button>' +
                    '<button type="button" class="a3-pbtn a3-pbtn-sm" data-k="up" title="Bump Up (W / ↑)">▲ NUDGE <kbd class="a3-kbd">W</kbd></button>' +
                    '<button type="button" class="a3-pbtn a3-pbtn-sm" data-k="next" title="Nudge Right (E)">⇢ <kbd class="a3-kbd">E</kbd></button>' +
                    '<button type="button" class="a3-pbtn a3-pbtn-sm a3-pbtn-magna" data-k="magna" title="Magna-Save Pulse (G)">🧲 <span class="a3-magna-lbl">SAVE!</span> <kbd class="a3-kbd">G</kbd></button>' +
                    '<button type="button" class="a3-pbtn a3-pbtn-cam" data-k="view" title="Switch Camera (V)">🎥 <span class="a3-cam-lbl">PLAYER</span> <kbd class="a3-kbd">V</kbd></button>' +
                  '</div>' +
                  '<div class="a3-pb-launch-row">' +
                    '<button type="button" class="a3-pbtn a3-pbtn-plunge" data-k="fire">' +
                      '<span class="a3-plunge-txt">🚀 HOLD TO PLUNGE</span>' +
                      '<span class="a3-plunge-bar"><i class="a3-plunge-fill"></i><em class="a3-plunge-sweet"></em></span>' +
                      '<kbd class="a3-kbd">SPACE / ↓</kbd>' +
                    '</button>' +
                    '<div class="a3-tilt-box" title="Tilt warning meter">' +
                      '<span class="a3-tilt-lbl">TILT</span>' +
                      '<span class="a3-tilt-bar"><i class="a3-tilt-fill"></i></span>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<button type="button" class="a3-pbtn a3-pbtn-r" data-k="right">' +
                  '<span class="a3-pbtn-lbl">RIGHT FLIP ▶</span>' +
                  '<kbd class="a3-kbd">D / → / R-SHIFT</kbd>' +
                '</button>' +
              '</div>' +
              '<div class="a3-pool-deck" role="group" aria-label="Pool controls">' +
                '<div class="a3-pool-aim">' +
                  '<button type="button" class="a3-pbtn a3-pbtn-c" data-k="left"><span class="a3-pbtn-lbl">◀ AIM L</span><kbd class="a3-kbd">← / A</kbd></button>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-c" data-k="right"><span class="a3-pbtn-lbl">AIM R ▶</span><kbd class="a3-kbd">→ / D</kbd></button>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-sm a3p-hand-btn" data-k="up" title="Ball in hand up">▲ HAND</button>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-sm a3p-hand-btn" data-k="down" title="Ball in hand down">▼ HAND</button>' +
                '</div>' +
                '<button type="button" class="a3-pbtn a3-pbtn-strike" data-k="fire">' +
                  '<span class="a3p-pwr-txt">🎱 HOLD &amp; RELEASE TO STRIKE</span>' +
                  '<span class="a3-meter-bar"><i class="a3p-pwr-fill"></i></span>' +
                  '<kbd class="a3-kbd">SPACE</kbd>' +
                '</button>' +
                '<button type="button" class="a3-pbtn a3-pbtn-cam" data-k="view" title="Toggle Cue / Overhead Camera (V)">' +
                  '<span class="a3-pbtn-lbl">🎥 <b class="a3p-view-lbl">CUE</b></span>' +
                  '<kbd class="a3-kbd">V</kbd>' +
                '</button>' +
              '</div>' +
              '<div class="a3-hoops-deck" role="group" aria-label="Twin-Hoop controls">' +
                '<div class="a3-hoops-aim">' +
                  '<button type="button" class="a3-pbtn a3-pbtn-c" data-k="left"><span class="a3-pbtn-lbl">◀ LEFT</span><kbd class="a3-kbd">←</kbd></button>' +
                  '<div class="a3-hoops-arc">' +
                    '<button type="button" class="a3-pbtn a3-pbtn-sm" data-k="up">▲ HIGH ARC <kbd class="a3-kbd">↑</kbd></button>' +
                    '<button type="button" class="a3-pbtn a3-pbtn-sm" data-k="down">▼ LOW ARC <kbd class="a3-kbd">↓</kbd></button>' +
                  '</div>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-c" data-k="right"><span class="a3-pbtn-lbl">RIGHT ▶</span><kbd class="a3-kbd">→</kbd></button>' +
                '</div>' +
                '<button type="button" class="a3-pbtn a3-pbtn-shoot" data-k="fire">' +
                  '<span class="a3h-pwr-txt">🏀 HOLD &amp; RELEASE TO SHOOT</span>' +
                  '<span class="a3-meter-bar"><i class="a3h-pwr-fill"></i><em class="a3-sweet-zone"></em></span>' +
                  '<kbd class="a3-kbd">SPACE / TAP</kbd>' +
                '</button>' +
              '</div>' +
              '<div class="a3-darts-deck" role="group" aria-label="Darts controls">' +
                '<div class="a3-darts-aim">' +
                  '<button type="button" class="a3-pbtn a3-pbtn-sm a3d-u" data-k="up">▲</button>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-sm a3d-l" data-k="left">◀</button>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-sm a3d-d" data-k="down">▼</button>' +
                  '<button type="button" class="a3-pbtn a3-pbtn-sm a3d-r" data-k="right">▶</button>' +
                '</div>' +
                '<div class="a3-darts-meters">' +
                  '<div class="a3-dt-m-row"><span>HAND STEADY</span><b class="a3d-steady-txt">DRIFT</b></div>' +
                  '<span class="a3-meter-bar a3-meter-sm"><i class="a3d-steady-fill"></i></span>' +
                  '<div class="a3-dt-m-row"><span>THROW POWER</span><b class="a3d-pwr-val">0%</b></div>' +
                  '<span class="a3-meter-bar a3-meter-sm"><i class="a3d-pwr-fill"></i><em class="a3-sweet-dart"></em></span>' +
                '</div>' +
                '<button type="button" class="a3-pbtn a3-pbtn-throw" data-k="fire">' +
                  '<span class="a3-pbtn-lbl a3d-btn-txt">🎯 HOLD TO THROW</span>' +
                  '<kbd class="a3-kbd">SPACE / TAP</kbd>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        document.body.appendChild(r);
        this.root = r;
        this.holder = r.querySelector('.a3-stage');
        this.hudEl = r.querySelector('.a3-hud');
        this.overEl = r.querySelector('.a3-over');
        this.titleEl = r.querySelector('.a3-title');
        this.bestEl = r.querySelector('.a3-best');
        this.hintEl = r.querySelector('.a3-hint');
        this.pbPlungeFill = r.querySelector('.a3-plunge-fill');
        this.pbPlungeTxt = r.querySelector('.a3-plunge-txt');
        this.pbTiltFill = r.querySelector('.a3-tilt-fill');
        this.pbMagnaLbl = r.querySelector('.a3-magna-lbl');
        this.pbCamLbl = r.querySelector('.a3-cam-lbl');
        this.pbZoomVal = r.querySelector('.a3-zoom-val');
        this.pbDmdLbl = r.querySelector('.a3-dmd-lbl');
        this.pbCamBar = r.querySelector('.a3-pb-cambar');
        this.pbDmdPip = r.querySelector('.a3-pb-dmd-pip');
        this.pbDmdCv = r.querySelector('.a3-pb-dmd-cv');
        this.pbDmdCtx = this.pbDmdCv ? this.pbDmdCv.getContext('2d') : null;
        this.pbDmdMode = 1; // 0: OFF, 1: COMPACT, 2: ZOOMED
        this.pbZones = r.querySelector('.a3-pb-zones');
        // Keep pbCamBar inside .a3-frame so flex order places it cleanly between title bar and 3D stage (ZERO overlap!)
        if (this.pbDmdPip && this.holder) this.holder.appendChild(this.pbDmdPip);
        this.gameTop = r.querySelector('.a3-game-top');
        this.pickCard = r.querySelector('.a3-pick-card');
        this.pickOpts = r.querySelector('.a3-pick-opts');
        this.pickBlurb = r.querySelector('.a3-pick-blurb');
        this.pickRules = r.querySelector('.a3-pick-rules');
        this.pickGo = r.querySelector('.a3-pick-go');
        this.topFlash = r.querySelector('.a3-top-flash');
        if (this.gameTop && this.holder) this.holder.appendChild(this.gameTop);
        if (this.pbZones && this.holder) this.holder.appendChild(this.pbZones);
        if (this.pickCard) this.pickCard.addEventListener('pointerdown', (e) => e.stopPropagation());
        if (this.pickGo) {
            this.pickGo.addEventListener('click', (e) => {
                e.stopPropagation();
                resumeAudio();
                const eng = this.engine;
                if (eng && eng.picking) {
                    eng.picking = false;
                    eng._fireLock = false;
                    sfx('select');
                    if (eng.onPicked) eng.onPicked(eng.diff);
                }
            });
        }

        const cycleDmdOverlay = () => {
            this.pbDmdMode = (this.pbDmdMode + 1) % 3;
            this.syncDmdOverlay();
            sfx('blip');
        };
        this.cycleDmdOverlay = cycleDmdOverlay;
        this.syncDmdOverlay = () => {
            if (!this.pbDmdPip) return;
            this.pbDmdPip.classList.toggle('off', this.pbDmdMode === 0);
            this.pbDmdPip.classList.toggle('zoomed', this.pbDmdMode === 2);
            if (this.pbDmdLbl) this.pbDmdLbl.textContent = ['OFF', 'ON', 'ZOOM'][this.pbDmdMode];
        };
        this.syncDmdOverlay();

        r.querySelectorAll('[data-cam]').forEach((b) => {
            b.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
            b.addEventListener('click', (e) => {
                e.stopPropagation();
                resumeAudio();
                if (this.engine && this.engineId === 'pinball') {
                    this.engine.setCameraMode(Number(b.getAttribute('data-cam')) || 0);
                    sfx('blip');
                }
            });
        });
        r.querySelectorAll('[data-zoom]').forEach((b) => {
            b.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
            b.addEventListener('click', (e) => {
                e.stopPropagation();
                resumeAudio();
                if (this.engine && this.engineId === 'pinball') {
                    const dz = Number(b.getAttribute('data-zoom'));
                    if (dz === 0) this.engine.camZoom = 1.0;
                    else this.engine.adjustZoom(dz > 0 ? -0.12 : 0.12);
                    sfx('blip');
                }
            });
        });
        const dmdToggleBtn = r.querySelector('[data-dmd-toggle]');
        if (dmdToggleBtn) {
            dmdToggleBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
            dmdToggleBtn.addEventListener('click', (e) => { e.stopPropagation(); cycleDmdOverlay(); });
        }
        if (this.pbDmdPip) {
            this.pbDmdPip.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
            this.pbDmdPip.addEventListener('click', (e) => { e.stopPropagation(); cycleDmdOverlay(); });
        }
        if (this.holder) {
            this.holder.addEventListener('wheel', (e) => {
                if (!this.open || this.engineId !== 'pinball' || !this.engine) return;
                e.preventDefault();
                this.engine.adjustZoom(e.deltaY > 0 ? 0.08 : -0.08);
            }, { passive: false });
        }

        r.querySelector('[data-a="close"]').addEventListener('click', () => this.close());
        r.querySelector('[data-a="restart"]').addEventListener('click', () => this.restart());
        r.querySelector('[data-a="pause"]').addEventListener('click', () => this.togglePause());

        /* Multi-touch safe pointer tracker per logical key so holding both flippers works seamlessly on mobile & desktop. */
        const activePointers = Object.create(null);
        const bindControl = (el, k) => {
            const dn = (e) => {
                e.preventDefault();
                e.stopPropagation();
                resumeAudio();
                if (!activePointers[k]) activePointers[k] = new Set();
                activePointers[k].add(e.pointerId);
                el.classList.add('active');
                if (this.input) this.input.set(k, true);
                if (navigator.vibrate && (k === 'left' || k === 'right' || k === 'fire')) {
                    try { navigator.vibrate(10); } catch (err) {}
                }
                try { el.setPointerCapture(e.pointerId); } catch (err) {}
            };
            const up = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (activePointers[k]) activePointers[k].delete(e.pointerId);
                el.classList.remove('active');
                if (this.input && (!activePointers[k] || activePointers[k].size === 0)) {
                    this.input.set(k, false);
                }
                try { el.releasePointerCapture(e.pointerId); } catch (err) {}
            };
            el.addEventListener('pointerdown', dn);
            el.addEventListener('pointerup', up);
            el.addEventListener('pointercancel', up);
        };
        r.querySelectorAll('[data-k]').forEach((btn) => bindControl(btn, btn.getAttribute('data-k')));
        r.querySelectorAll('[data-pk]').forEach((z) => bindControl(z, z.getAttribute('data-pk')));
        return r;
    },

    /* Pointer aiming straight on the 3D view. Engines read
       input.pointer.dx / .dy, so dragging aims and a tap acts. */
    wirePointer() {
        const h = this.holder;
        let dragging = false, lx = 0, ly = 0, moved = 0;
        h.addEventListener('pointerdown', (e) => {
            dragging = true; moved = 0;
            lx = e.clientX; ly = e.clientY;
            const b = h.getBoundingClientRect();
            this.input.pointer.x = (e.clientX - b.left) / Math.max(1, b.width) * 2 - 1;
            this.input.pointer.y = -((e.clientY - b.top) / Math.max(1, b.height) * 2 - 1);
            this.input.pointer.active = true;
            resumeAudio();
            try { h.setPointerCapture(e.pointerId); } catch (err) {}
        });
        h.addEventListener('pointermove', (e) => {
            const b = h.getBoundingClientRect();
            this.input.pointer.x = (e.clientX - b.left) / Math.max(1, b.width) * 2 - 1;
            this.input.pointer.y = -((e.clientY - b.top) / Math.max(1, b.height) * 2 - 1);
            if (!dragging) return;
            const dx = (e.clientX - lx) / Math.max(1, b.width);
            const dy = (e.clientY - ly) / Math.max(1, b.height);
            this.input.pointer.dx += dx; this.input.pointer.dy += dy;
            moved += Math.abs(dx) + Math.abs(dy);
            lx = e.clientX; ly = e.clientY;
        });
        const end = (e) => {
            if (!dragging) return;
            dragging = false;
            this.input.pointer.active = false;
            /* A tap, not a drag, counts as the action button. */
            if (moved < 0.012) this.input.pointer.clicked = true;
            try { h.releasePointerCapture(e.pointerId); } catch (err) {}
        };
        h.addEventListener('pointerup', end);
        h.addEventListener('pointercancel', end);
    },

    /* ---------------- lifecycle ---------------- */
    show(id) {
        const def = ATTRACTIONS[id];
        if (!def) return false;
        this.build();
        if (!this.input) { this.input = makeInputCore(); this.wirePointer(); }

        if (this.open && this.engineId === id) {        // already here: just restart
            this.restart();
            return true;
        }
        if (this.engine) this.teardown();

        this.engineId = id;
        if (this._warm && this._warm[id]) {
            this.engine = this._warm[id];
            this._warm[id] = null;
            this._warmedRender = true;
        } else if (id === 'pinball' && this._warmPinball) {
            this.engine = this._warmPinball;
            this._warmPinball = null;
            this._warmedRender = true;
        } else {
            this.engine = new def.cls();
            this._warmedRender = false;
        }
        this.titleEl.textContent = (def.icon ? def.icon + '  ' : '') + def.title;
        this.hintEl.textContent = def.keys || '';
        this.refreshBest();
        this.overEl.textContent = '';
        this.overEl.classList.remove('on');
        this._resultShown = false;

        ['pinball', 'pool', 'hoops', 'darts'].forEach((gid) => {
            this.root.classList.toggle('a3-' + gid, id === gid);
        });
        this._pickSig = '';
        this.root.classList.add('on');
        this.open = true;
        document.body.classList.add('a3d-open');
        this.ensureRenderer();
        this.layout();
        if (!this._warmedRender && this.renderer && this.engine && this.engine.scene && this.engine.camera) {
            try { this.renderer.compile(this.engine.scene, this.engine.camera); } catch (e) {}
        }
        this.bindKeys();
        resumeAudio();
        startMusic(id);
        sfx('select');
        this._last = 0;
        this._lastHudHtml = '';
        this._lastPipStamp = -1;
        this._lastPlungePct = -1;
        this._lastPlungeTxt = '';
        this._lastTiltPct = -1;
        this._lastTiltCol = '';
        this._lastMagnaTxt = '';
        this._lastCamVm = -1;
        this._lastZoomTxt = '';
        this._lastTopFlash = '';
        this.loop();
        return true;
    },

    prewarm() {
        if (this._prewarmed || this.open) return;
        this._prewarmed = true;
        this.build();
        const rd = this.ensureRenderer();
        if (!rd) return;
        if (!this._warm) this._warm = {};
        const queue = ['pinball', 'pool', 'darts', 'hoops'].filter((id) => ATTRACTIONS[id] && !this._warm[id]);
        const step = () => {
            if (this.open || !queue.length) return;
            const id = queue.shift();
            if (!this._warm[id] && ATTRACTIONS[id]) {
                try {
                    const inst = new ATTRACTIONS[id].cls();
                    if (this._envTex) inst.scene.environment = this._envTex;
                    rd.setSize(640, 360, false);
                    inst.resize(640, 360);
                    rd.compile(inst.scene, inst.camera);
                    rd.render(inst.scene, inst.camera);
                    this._warm[id] = inst;
                    if (id === 'pinball') this._warmPinball = inst;
                } catch (e) {
                    this._warm[id] = null;
                }
            }
            if (queue.length && !this.open) {
                if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(step, { timeout: 1800 });
                else setTimeout(step, 180);
            }
        };
        step();
    },

    ensureRenderer() {
        if (this.renderer) {
            if (this.renderer.domElement.parentNode !== this.holder) {
                this.holder.insertBefore(this.renderer.domElement, this.hudEl);
            }
            return this.renderer;
        }
        let rd = null;
        try {
            rd = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
        } catch (e) {
            /* No WebGL at all: say so rather than showing a dead black box. */
            this.overEl.textContent = '3D is not available in this browser.';
            this.overEl.classList.add('on');
            return null;
        }
        const isMob = (window.innerWidth <= 768) || (navigator.maxTouchPoints > 0 && window.innerWidth <= 960);
        this._dpr = Math.min(window.devicePixelRatio || 1, isMob ? 1.5 : 2);
        rd.setPixelRatio(this._dpr);
        rd.shadowMap.enabled = false;              // crisp contact shadows + PMREM studio env keep mobile silky-fast
        if ('outputColorSpace' in rd) rd.outputColorSpace = THREE.SRGBColorSpace;
        if ('toneMapping' in rd && THREE.ACESFilmicToneMapping !== undefined) {
            rd.toneMapping = THREE.ACESFilmicToneMapping;
            rd.toneMappingExposure = 1.16;
        }
        if (!this._envTex) this._envTex = buildStudioEnv(rd);
        rd.domElement.className = 'a3-canvas';
        this.holder.insertBefore(rd.domElement, this.hudEl);
        this.renderer = rd;
        return rd;
    },

    layout() {
        if (!this.holder) return;
        const b = this.holder.getBoundingClientRect();
        const w = Math.max(160, Math.round(b.width));
        const h = Math.max(120, Math.round(b.height));
        if (this.renderer) this.renderer.setSize(w, h, false);
        if (this.engine) this.engine.resize(w, h);
    },

    bindKeys() {
        if (this._onKeyDown) return;
        this._onKeyDown = (e) => {
            if (!this.open) return;
            const k = KEYMAP[e.code];
            if (!k) return;
            e.preventDefault();
            if (k === 'back') { this.close(); return; }
            if (k === 'pause') { this.togglePause(); return; }
            if (k === 'start' && this.engine && this.engine.over) { this.restart(); return; }
            this.input.set(k, true);
        };
        this._onKeyUp = (e) => {
            const k = KEYMAP[e.code];
            if (!k) return;
            e.preventDefault();
            this.input.set(k, false);
        };
        this._onResize = () => this.layout();
        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        window.addEventListener('resize', this._onResize);
    },

    unbindKeys() {
        if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
        if (this._onKeyUp) window.removeEventListener('keyup', this._onKeyUp);
        if (this._onResize) window.removeEventListener('resize', this._onResize);
        this._onKeyDown = this._onKeyUp = this._onResize = null;
    },

    togglePause() {
        if (!this.engine || this.engine.over) return;
        this.engine.paused = !this.engine.paused;
        this.overEl.textContent = this.engine.paused ? 'PAUSED' : '';
        this.overEl.classList.toggle('on', this.engine.paused);
        sfx('blip');
    },

    restart() {
        if (!this.engineId) return;
        const def = ATTRACTIONS[this.engineId];
        if (this.engine) { this.engine.dispose(); }
        this.engine = new def.cls();
        this.overEl.textContent = '';
        this.overEl.classList.remove('on');
        this._resultShown = false;
        this.input.releaseAll();
        this.layout();
        this.refreshBest();
        startMusic(this.engineId);
        sfx('select');
    },

    /* Which key a session's score is filed under. An engine whose rules
       changed enough that an old record would flatter a new run sets its own
       scoreId; everything historic stays in the save file under the old key,
       it is simply no longer the number a new session is measured against. */
    storeKey() {
        const eng = this.engine;
        return (eng && eng.scoreId) || this.engineId;
    },

    refreshBest() {
        if (!this.bestEl || !this.engineId) return;
        const hi = highScore(this.storeKey());
        this.bestEl.textContent = hi ? ('BEST ' + hi) : 'BEST --';
    },

    loop() {
        if (this._raf) return;
        const frame = (ms) => {
            if (!this.open) { this._raf = null; return; }
            const t = ms / 1000;
            let dt = this._last ? t - this._last : 1 / 60;
            this._last = t;
            /* A tab that was in the background hands back a huge dt; stepping
               the physics with it would teleport the ball through a wall. */
            dt = clamp(dt, 0, 1 / 20);
            const eng = this.engine;
            if (eng) {
                if (!eng.paused) eng.step(dt, this.input);
                this.input.clearEdges();
                this.paintHud(eng);
                if (eng.over && !this._resultShown) this.showResult(eng);
                if (this.renderer) {
                    if (this._envTex && eng.scene && !eng.scene.environment) {
                        eng.scene.environment = this._envTex;
                    }
                    try { this.renderer.render(eng.scene, eng.camera); } catch (e) {}
                }
            }
            this._raf = requestAnimationFrame(frame);
        };
        this._raf = requestAnimationFrame(frame);
    },

    paintHud(eng) {
        const h = eng.hud() || {};
        const bits = [];
        for (const k in h) {
            if (h[k] === null || h[k] === undefined || h[k] === '') continue;
            bits.push('<i>' + esc(k.replace(/_/g, ' ')) + '</i><b>' + esc(String(h[k])) + '</b>');
        }
        let html = '<div class="a3-rows">' + bits.join('') + '</div>';
        if (eng.msgT > 0 && eng.msg) html += '<div class="a3-flash">' + esc(eng.msg) + '</div>';
        if (this._lastHudHtml !== html) {
            this._lastHudHtml = html;
            this.hudEl.innerHTML = html;
        }
        if (this.engineId === 'pinball' && eng) {
            if (this.pbPlungeFill) {
                const p = Math.round((eng.plunge || 0) * 100);
                if (this._lastPlungePct !== p) {
                    this._lastPlungePct = p;
                    this.pbPlungeFill.style.width = p + '%';
                }
            }
            if (this.pbPlungeTxt) {
                const waiting = eng.balls && eng.balls.some((b) => b.inLane && Math.abs(b.vz) < 0.15 && b.z > 0.65);
                const pt = waiting
                    ? (eng.plungeHeld ? '⚡ RELEASE TO LAUNCH!' : '🚀 HOLD TO PLUNGE')
                    : (eng.ballSaveT > 0 ? '🛡️ BALL SAVE ' + Math.ceil(eng.ballSaveT) + 's' : '⚡ DUAL FLIP / SKILL');
                if (this._lastPlungeTxt !== pt) {
                    this._lastPlungeTxt = pt;
                    this.pbPlungeTxt.textContent = pt;
                }
            }
            if (this.pbTiltFill) {
                const th = Math.round(clamp(((eng.tiltHeat || 0) / 3.2) * 100, 0, 100));
                const tc = th > 72 ? '#ff3366' : (th > 42 ? '#facc15' : '#39ff14');
                if (this._lastTiltPct !== th) {
                    this._lastTiltPct = th;
                    this.pbTiltFill.style.width = th + '%';
                }
                if (this._lastTiltCol !== tc) {
                    this._lastTiltCol = tc;
                    this.pbTiltFill.style.background = tc;
                }
            }
            if (this.pbMagnaLbl) {
                const mcd = eng.magnaCD || 0;
                const mt = mcd > 0 ? Math.ceil(mcd) + 's' : 'SAVE!';
                if (this._lastMagnaTxt !== mt) {
                    this._lastMagnaTxt = mt;
                    this.pbMagnaLbl.textContent = mt;
                }
            }
            const cams = ['PRO PLAY', 'LOW ARCADE', 'TOURNAMENT', 'ACTION CAM', 'TOYS HERO', 'DMD & GLASS'];
            const vm = (eng.viewMode || 0) % cams.length;
            if (this._lastCamVm !== vm) {
                this._lastCamVm = vm;
                if (this.pbCamLbl) this.pbCamLbl.textContent = cams[vm];
                if (this.pbCamBar) {
                    this.pbCamBar.querySelectorAll('[data-cam]').forEach((pill) => {
                        pill.classList.toggle('active', Number(pill.getAttribute('data-cam')) === vm);
                    });
                }
            }
            const zt = Math.round((1 / (eng.camZoom || 1)) * 100) + '%';
            if (this.pbZoomVal && this._lastZoomTxt !== zt) {
                this._lastZoomTxt = zt;
                this.pbZoomVal.textContent = zt;
            }
            if (eng.dmdToggleReq) {
                eng.dmdToggleReq = false;
                if (this.cycleDmdOverlay) this.cycleDmdOverlay();
            }
            if (this.pbDmdCtx && this.pbDmdMode !== 0 && eng.dmd && eng.dmd.cv) {
                const stamp = eng._dmdStamp || 0;
                if (this._lastPipStamp !== stamp) {
                    this._lastPipStamp = stamp;
                    this.pbDmdCtx.drawImage(eng.dmd.cv, 0, 0, this.pbDmdCv.width, this.pbDmdCv.height);
                }
                const dCol = (eng.dmdAnim && eng.dmdAnim.color) || '#ff9f1c';
                if (this.pbDmdPip && this._lastPipCol !== dCol) {
                    this._lastPipCol = dCol;
                    this.pbDmdPip.style.borderColor = dCol;
                }
            }
        }
        if (this.topFlash) {
            const showF = (eng && eng.msgT > 0 && eng.msg) ? eng.msg : '';
            if (this._lastTopFlash !== showF) {
                this._lastTopFlash = showF;
                this.topFlash.textContent = showF;
                this.topFlash.classList.toggle('on', !!showF);
            }
        }
        if (this.pickCard) {
            const isPick = !!(eng && eng.picking && eng.diffs && eng.diffs.length);
            this.pickCard.classList.toggle('on', isPick);
            if (isPick) {
                const sig = this.engineId + ':' + eng.diffIdx;
                if (this._pickSig !== sig) {
                    this._pickSig = sig;
                    this.pickOpts.textContent = '';
                    eng.diffs.forEach((d, idx) => {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'a3-pick-opt' + (idx === eng.diffIdx ? ' active' : '');
                        b.textContent = d.name;
                        b.addEventListener('click', (e) => {
                            e.stopPropagation();
                            resumeAudio();
                            eng.diffIdx = idx;
                            sfx('blip');
                            if (eng.onPickMove) eng.onPickMove();
                        });
                        this.pickOpts.appendChild(b);
                    });
                    this.pickBlurb.textContent = eng.diff ? (eng.diff.blurb || '') : '';
                    if (this.engineId === 'pool') {
                        this.pickRules.textContent = 'Pot SOLIDS 1–7, then sink the 8-BALL. Avoid scratches & wrong-ball fouls.';
                        this.pickGo.textContent = '🎱 BREAK OFF (' + eng.diff.name + ')';
                    } else if (this.engineId === 'darts') {
                        this.pickRules.textContent = 'Start on 301 · ' + eng.diff.darts + ' darts total · ' +
                            (eng.diff.doubleOut ? 'DOUBLE OUT required to finish on zero.' : 'Straight out — land exactly on zero.');
                        this.pickGo.textContent = '🎯 STEP TO OCHE (' + eng.diff.name + ')';
                    }
                }
            }
        }
        if (this.engineId === 'pool' && eng) {
            const r = this.root;
            const q = (s) => r.querySelector(s);
            const setTxt = (s, v) => { const el = q(s); if (el) el.textContent = v; };
            setTxt('.a3p-diff', eng.diff ? eng.diff.name : 'SKILLED');
            setTxt('.a3p-score', String(Math.round(eng.score)));
            setTxt('.a3p-shots', String(eng.shotsLeft != null ? eng.shotsLeft : '-'));
            setTxt('.a3p-fouls', '●'.repeat(Math.max(0, eng.lives || 0)) || '0');
            setTxt('.a3p-view-lbl', eng.view === 'table' ? 'OVERHEAD' : 'CUE');
            const pwr = Math.round((eng.power || 0) * 100);
            const pf = q('.a3p-pwr-fill'); if (pf) pf.style.width = pwr + '%';
            setTxt('.a3p-pwr-txt', eng.state === 'ROLLING' ? '🎱 BALLS ROLLING…' :
                (eng.charging ? '⚡ RELEASE TO STRIKE (' + pwr + '%)' : (eng.eightReady ? '🎱 SHOOT THE 8-BALL!' : '🎱 HOLD & RELEASE TO STRIKE')));
            r.querySelectorAll('.a3p-hand-btn').forEach((hb) => hb.classList.toggle('lit', !!eng.cueInHand));
            const alive = new Set((eng.balls || []).filter((b) => !b.potted).map((b) => b.n));
            r.querySelectorAll('.a3-ball').forEach((el) => {
                const n = Number(el.getAttribute('data-b'));
                el.classList.toggle('potted', !alive.has(n));
                el.classList.toggle('ready', n === 8 && !!eng.eightReady);
            });
        } else if (this.engineId === 'hoops' && eng) {
            const r = this.root;
            const q = (s) => r.querySelector(s);
            const setTxt = (s, v) => { const el = q(s); if (el) el.textContent = v; };
            const st = eng.stage || { name: 'ROUND 1', target: 50, alt: 0 };
            const secs = Math.ceil(Math.max(0, eng.timeLeft || 0));
            setTxt('.a3h-round', (eng.stageIdx + 1) + '/3 ' + st.name.split(' ')[0]);
            setTxt('.a3h-time', String(secs) + 's');
            const clk = q('.a3-hp-clk'); if (clk) clk.classList.toggle('low', secs <= 10);
            setTxt('.a3h-score', String(Math.round(eng.score)));
            setTxt('.a3h-streak', eng.streak > 1 ? ('×' + eng.streak + '🔥') : '-');
            setTxt('.a3h-fg', eng.made + '/' + eng.shots);
            setTxt('.a3h-ring', st.alt > 0 ? (eng.hoops[eng.liveIdx].pts + 'PT LIT') : 'BOTH LIVE');
            setTxt('.a3h-need-lbl', 'ROUND GOAL: ' + Math.round(eng.stageScore) + ' / ' + st.target);
            const nf = q('.a3h-need-fill');
            if (nf) nf.style.width = clamp(Math.round((eng.stageScore / Math.max(1, st.target)) * 100), 0, 100) + '%';
            const pwr = Math.round((eng.power || 0) * 100);
            const pf = q('.a3h-pwr-fill'); if (pf) pf.style.width = pwr + '%';
            setTxt('.a3h-pwr-txt', eng.flight ? '🏀 IN FLIGHT…' :
                (eng.charging ? '🔥 RELEASE TO SHOOT (' + pwr + '%)' : '🏀 HOLD & RELEASE TO SHOOT'));
        } else if (this.engineId === 'darts' && eng) {
            const r = this.root;
            const q = (s) => r.querySelector(s);
            const setTxt = (s, v) => { const el = q(s); if (el) el.textContent = v; };
            setTxt('.a3d-rem', String(eng.remaining));
            setTxt('.a3d-out', eng.checkoutHint ? eng.checkoutHint() : '-');
            setTxt('.a3d-last', eng.lastHit ? (eng.lastHit.ring + ' ' + eng.lastHit.value) : '-');
            setTxt('.a3d-rnd', String(eng.round));
            setTxt('.a3d-left', String(eng.dartsLeft));
            for (let fi = 0; fi < 3; fi++) {
                const fe = q('.a3d-f' + fi);
                if (fe) fe.classList.toggle('spent', fi < (eng.inRound || 0));
            }
            const stPct = Math.round(clamp(eng.steady || 0, 0, 1) * 100);
            const sf = q('.a3d-steady-fill'); if (sf) sf.style.width = stPct + '%';
            setTxt('.a3d-steady-txt', eng.flight ? 'FLYING' : (stPct >= 85 ? 'LOCKED!' : (eng.charging ? 'SETTLING' : 'DRIFT')));
            const pwr = Math.round((eng.power || 0) * 100);
            const pf = q('.a3d-pwr-fill'); if (pf) pf.style.width = pwr + '%';
            setTxt('.a3d-pwr-val', pwr + '%');
            setTxt('.a3d-btn-txt', eng.flight ? '🎯 DART IN FLIGHT…' :
                (eng.charging ? '⚡ RELEASE TO THROW' : '🎯 HOLD TO THROW'));
        }
    },

    /* The end-of-session card. Scores and the BITZ payout go through the
       arcade's own Store/Reward, so there is one score table on the site. */
    showResult(eng) {
        this._resultShown = true;
        const record = submitScore(this.storeKey(), eng.score, eng.level);
        let bitz = 0;
        if (eng.won) bitz = payWin(this.engineId);
        this.refreshBest();
        stopMusic();
        sfx(eng.won ? 'victory' : 'gameover');
        const lines = [
            '<strong class="' + (eng.won ? 'win' : 'lose') + '">' + (eng.won ? 'WELL PLAYED' : 'SESSION OVER') + '</strong>',
            '<span>SCORE <b>' + Math.round(eng.score) + '</b></span>'
        ];
        if (eng.resultLine) lines.push('<span>' + esc(eng.resultLine) + '</span>');
        if (record) lines.push('<span class="rec">NEW PERSONAL BEST</span>');
        if (bitz) lines.push('<span class="rec">+' + bitz + ' BITZ</span>');
        lines.push('<span class="sm">ENTER play again  &middot;  ESC leave the ' + esc(ATTRACTIONS[this.engineId].noun || 'table') + '</span>');
        this.overEl.innerHTML = lines.join('');
        this.overEl.classList.add('on');
        say(ATTRACTIONS[this.engineId].title + ': ' + (eng.won ? 'win' : 'session over') + ', ' + Math.round(eng.score) + ' points.');
    },

    teardown() {
        if (this.engine) { this.engine.dispose(); this.engine = null; }
    },

    close() {
        if (!this.open) return;
        const closedId = this.engineId;
        this.open = false;
        if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
        this.unbindKeys();
        stopMusic();
        if (this.input) this.input.releaseAll();
        this.teardown();
        this.engineId = null;
        if (this.root) {
            this.root.classList.remove('on', 'a3-pinball', 'a3-pool', 'a3-hoops', 'a3-darts');
        }
        document.body.classList.remove('a3d-open');
        this.hudEl.innerHTML = '';
        this.overEl.textContent = '';
        this.overEl.classList.remove('on');
        sfx('blip');
        // Gently re-prime the closed game during idle so repeat opens stay instantaneous too
        if (closedId && (!this._warm || !this._warm[closedId])) {
            this._prewarmed = false;
            const rearm = () => { if (!this.open) this.prewarm(); };
            if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(rearm, { timeout: 2200 });
            else setTimeout(rearm, 1200);
        }
    }
};

function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
}

/* ==================================================================
   1. POOL 3D  -  8-ball on the lounge's own table

   A full 8-ball rack: sixteen spheres on a felt plane, six pockets,
   real cushions and a cue stick that pulls back and strikes. The
   camera sits behind the cue ball at cue height and swings with the
   aim, which is the thing the flat version could not do - you are
   looking down the shot, not at a diagram of one.

   Rules, single player: pot the solids (1-7), then the 8. A stripe
   is a foul. Potting the cue ball is a scratch and costs a life.
   Potting the 8 early loses outright.
   ================================================================== */
const PT = {
    X: 1.12, Z: 0.56,          // half extents of the playing surface (2.24 x 1.12 m)
    R: 0.0286,                 // ball radius (57 mm)
    SURF: 0.78,                // felt height above the floor
    FRICTION: 0.58,            // m/s^2 of rolling resistance
    REST: 0.013,               // below this a ball is at rest
    /* A cushion at 0.93 gave the table almost no memory: a firm shot ran
       four rails and finished anywhere, so where the cue ball stopped was
       luck rather than a decision. Real cloth-covered rubber returns about
       0.7, and it scrubs speed along the rail as well as into it. */
    CUSHION: 0.72,
    RAIL_DRAG: 0.94,           // speed kept ALONG the rail through a contact
    BALL_E: 0.95,              // ball-to-ball restitution
    MAXV: 5.4,                 // speed of a fully charged break
    /* Pocket jaws. The capture point sits BEHIND the rail line, as a real
       pocket does, and the cushion has a gap across the mouth. Without the
       gap the rails ran unbroken past the middle pockets and any ball
       rolling along a long rail was swallowed as it went by - the single
       biggest source of baskets nobody aimed. */
    JAW_OUT: 0.025,            // how far behind the rail line a pocket sits
    MOUTH_C: 0.095,            // corner mouth half-width
    MOUTH_S: 0.085,            // middle mouth half-width
    /* A middle pocket is cut square into the rail, so it takes a ball
       coming at it and turns away one running past. This is the share of
       a ball's speed that has to be heading into the rail for a middle
       pocket to accept it - about 17 degrees off the cushion. Corners
       have no such test: a ball along either rail belongs to them. */
    SIDE_BITE: 0.30
};

const BALL_COLOUR = {
    1: 0xf2c200, 2: 0x1b47c4, 3: 0xd01f1f, 4: 0x6b2bb5, 5: 0xe8730c,
    6: 0x118c3c, 7: 0x8a2b1f, 8: 0x101418,
    9: 0xf2c200, 10: 0x1b47c4, 11: 0xd01f1f, 12: 0x6b2bb5, 13: 0xe8730c,
    14: 0x118c3c, 15: 0x8a2b1f
};
/* Standard rack shape: apex on the foot spot, the 8 in the middle of the
   third row, and one of each group in the back corners. */
const RACK_ROWS = [[1], [9, 2], [10, 8, 11], [3, 12, 4, 13], [14, 5, 15, 6, 7]];

const JO = PT.JAW_OUT;
const POCKETS = [
    { x: -(PT.X + JO), z: -(PT.Z + JO), mouth: PT.MOUTH_C, side: false },
    { x: 0,            z: -(PT.Z + JO), mouth: PT.MOUTH_S, side: true },
    { x:  (PT.X + JO), z: -(PT.Z + JO), mouth: PT.MOUTH_C, side: false },
    { x: -(PT.X + JO), z:  (PT.Z + JO), mouth: PT.MOUTH_C, side: false },
    { x: 0,            z:  (PT.Z + JO), mouth: PT.MOUTH_S, side: true },
    { x:  (PT.X + JO), z:  (PT.Z + JO), mouth: PT.MOUTH_C, side: false }
];

/* Beginner still has to aim, pot in order and finish on the 8; what it gets
   is a longer sight line, a ghost ball showing where the cue ball will make
   contact, pockets cut a little wider and room to foul. Expert plays the
   same table with pro-cut pockets, a stub of a sight line and almost no
   margin for a bad shot. Nothing here is randomised: the difference is how
   much the table forgives, which is how real handicapping works. */
const POOL_DIFFS = [
    { key: 'beginner', name: 'BEGINNER', jaw: 1.14, guide: 1.30, ghost: true,
      fouls: 6, shots: 46, potPts: 10, foulPts: -8,
      blurb: 'Wide pockets, a long sight line and a ghost ball. Six fouls.' },
    { key: 'skilled',  name: 'SKILLED',  jaw: 1.00, guide: 0.55, ghost: false,
      fouls: 4, shots: 38, potPts: 14, foulPts: -12,
      blurb: 'Standard pockets, a short sight line, no ghost ball. Four fouls.' },
    { key: 'expert',   name: 'EXPERT',   jaw: 0.86, guide: 0.22, ghost: false,
      fouls: 3, shots: 32, potPts: 20, foulPts: -18,
      blurb: 'Pro-cut pockets, a stub sight line, three fouls. Miss nothing.' }
];

class Pool3D extends Attraction {
    constructor() {
        super('pool');
        /* Fouls and scratches share one budget now. A scratch used to be the
           only thing that cost anything, so missing the object ball entirely,
           or smashing a stripe in, was free. */
        this.fouls = 0;
        this.lives = 3;
        /* The rack is laid out along +x from footX, and the cue ball sits
           at x = -0.56, so aim 0 is straight down the table at the apex
           ball. Anything else starts the player pointing at a cushion. */
        this.aim = 0;                     // radians in the xz plane
        this.power = 0;
        this.charging = false;
        this.state = 'AIM';               // AIM | ROLLING
        this.shots = 0;
        this.view = 'cue';                // cue | table
        this.eightReady = false;
        this.cueInHand = false;
        this.balls = [];
        /* The rules and the penalties both changed, so an old 'pool' record
           would read as a better game than it was. New sessions file under
           their own key and the historic table is left where it is. */
        this.scoreId = 'pool2';
        this.buildScene();
        this.rack();
        this.offerDifficulty(POOL_DIFFS, 1);
        this.showJaws();
        this.drawBoard();
    }

    onPickMove() { this.drawBoard(); this.showJaws(); }
    onPicked(d) {
        this.lives = d.fouls;
        this.shotsLeft = d.shots;
        this.level = this.diffIdx + 1;
        this.showJaws();
        this.flash(d.name + ' - clear the solids, then the 8', 2.6);
        this.drawBoard();
    }
    /* The rail markers grow and shrink with the cut, so the difference
       between a wide table and a pro-cut one is on the table, not in a menu. */
    showJaws() {
        if (!this.jawMarks) return;
        const jaw = this.diff ? this.diff.jaw : 1;
        for (const grp of this.jawMarks) grp.scale.set(jaw, 1, jaw);
    }

    /* ---------------- scene ---------------- */
    buildScene() {
        const s = this.scene;
        s.background = new THREE.Color(0x070b12);
        s.fog = new THREE.Fog(0x070b12, 5.5, 13);
        lightRig(s, { key: 0.6, amb: 0.42 });

        /* A dedicated low lamp over the table, the way a real table is lit. */
        const lamp = new THREE.SpotLight(0xfff0d0, 90, 6, 0.85, 0.45, 1.6);
        lamp.position.set(0, PT.SURF + 1.55, 0);
        lamp.target.position.set(0, PT.SURF, 0);
        s.add(lamp); s.add(lamp.target);

        const table = new THREE.Group();
        s.add(table);
        this.table = table;

        // Rich tournament baize felt texture with woven wool grain, break line & inlaid logo
        const feltTex = canvasPanel(512, 1024, (ctx, w, h) => {
            const fg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, h * 0.58);
            fg.addColorStop(0, '#178a4c'); fg.addColorStop(0.65, '#0f6c3a'); fg.addColorStop(1, '#094425');
            ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 4200; i++) {
                const gx = (i * 197) % w, gy = (i * 313) % h;
                ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.045)';
                ctx.fillRect(gx, gy, 2, 2);
            }
            // Crisp chalk baize head-string line, D-arc, foot spot & diamond center inlay
            ctx.strokeStyle = 'rgba(255,255,255,0.56)'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(24, h * 0.25); ctx.lineTo(w - 24, h * 0.25); ctx.stroke();
            ctx.beginPath(); ctx.arc(w / 2, h * 0.25, 76, Math.PI, 0, true); ctx.stroke();
            // subtle brushed nap streaks & faint tournament chalk line
            for (let s = 0; s < 140; s++) {
                const sy = (s * 43) % h;
                ctx.fillStyle = s % 2 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.022)';
                ctx.fillRect(0, sy, w, 2);
            }
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(w / 2, h * 0.72, 7.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#090f18'; ctx.beginPath(); ctx.arc(w / 2, h * 0.72, 2.5, 0, Math.PI * 2); ctx.fill();
            // Center watermark emblem with double ring
            ctx.strokeStyle = 'rgba(0,243,255,0.22)'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(w / 2, h * 0.5, 86, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,0,160,0.16)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(w / 2, h * 0.5, 96, 0, Math.PI * 2); ctx.stroke();
            ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.20)';
            ctx.font = 'bold 26px monospace'; ctx.fillText('CYBERCRITTERS', w / 2, h * 0.5 - 6);
            ctx.font = 'bold 18px monospace'; ctx.fillText('8-BALL LOUNGE', w / 2, h * 0.5 + 22);
        });
        feltTex.tex.anisotropy = 4;
        const feltBump = canvasPanel(256, 512, (ctx, w, h) => {
            ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 6500; i++) {
                ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
                ctx.fillRect((i * 131) % w, (i * 257) % h, 2, 1);
            }
        }).tex;
        const feltMat = new THREE.MeshStandardMaterial({
            map: feltTex.tex, bumpMap: feltBump, bumpScale: 0.004, roughness: 0.94, metalness: 0.0
        });
        const felt = boxM(PT.X * 2, 0.04, PT.Z * 2, feltMat, 0, PT.SURF - 0.02, 0, table);
        felt.receiveShadow = false;

        // cushions + rich lacquered mahogany wood-grain rails with mother-of-pearl aiming diamonds!
        const railWoodTex = makeWoodTex('#4d2110', 'rgba(20,7,2,0.32)', 'rgba(170,96,44,0.16)');
        railWoodTex.repeat.set(3, 1);
        const rail = M.phys(0xffffff, 0.28, 0.06, 0.65, 0.14, 1.0);
        rail.map = railWoodTex;
        const cush = M.felt(0x0c552e);
        const pearl = M.phys(0xf6f8fb, 0.16, 0.25, 0.9, 0.08, 1.2);
        const CH = 0.045, RW = 0.075;
        for (const sz of [-1, 1]) {
            boxM(PT.X * 2, CH, 0.03, cush, 0, PT.SURF + CH / 2, sz * (PT.Z + 0.015), table);
            boxM(PT.X * 2 + RW * 2, 0.055, RW, rail, 0, PT.SURF + 0.02, sz * (PT.Z + 0.03 + RW / 2), table);
            for (const dx of [-0.46, 0, 0.46]) {
                const dm = boxM(0.018, 0.008, 0.018, pearl, dx, PT.SURF + 0.048, sz * (PT.Z + 0.03 + RW / 2), table);
                dm.rotation.y = Math.PI / 4;
            }
        }
        for (const sx of [-1, 1]) {
            boxM(0.03, CH, PT.Z * 2, cush, sx * (PT.X + 0.015), PT.SURF + CH / 2, 0, table);
            boxM(RW, 0.055, PT.Z * 2 + RW * 2, rail, sx * (PT.X + 0.03 + RW / 2), PT.SURF + 0.02, 0, table);
            for (const dz of [-0.96, -0.48, 0.48, 0.96]) {
                const dm = boxM(0.018, 0.008, 0.018, pearl, sx * (PT.X + 0.03 + RW / 2), PT.SURF + 0.048, dz, table);
                dm.rotation.y = Math.PI / 4;
            }
        }
        // Brass corner castings with rivets + leather apron collars + side pocket trim plates
        const cBrass = M.metal(0xdab640, 0.20);
        const rivetMat = M.metal(0xfff1a8, 0.16);
        const leatherMat = M.std(0x23140e, 0.72, 0.05);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            boxM(0.115, 0.060, 0.115, cBrass, sx * (PT.X + 0.056), PT.SURF + 0.020, sz * (PT.Z + 0.056), table);
            cylM(0.062, 0.048, 0.09, 14, leatherMat, sx * PT.X, PT.SURF - 0.10, sz * PT.Z, table);
            for (const rx of [-0.032, 0.032]) {
                cylM(0.005, 0.005, 0.006, 8, rivetMat, sx * (PT.X + 0.056) + rx, PT.SURF + 0.051, sz * (PT.Z + 0.056), table);
            }
        }
        for (const sx of [-1, 1]) {
            boxM(0.082, 0.059, 0.105, cBrass, sx * (PT.X + 0.068), PT.SURF + 0.020, 0, table);
            cylM(0.056, 0.042, 0.09, 14, leatherMat, sx * PT.X, PT.SURF - 0.10, 0, table);
            cylM(0.005, 0.005, 0.006, 8, rivetMat, sx * (PT.X + 0.068), PT.SURF + 0.051, -0.028, table);
            cylM(0.005, 0.005, 0.006, 8, rivetMat, sx * (PT.X + 0.068), PT.SURF + 0.051, 0.028, table);
        }
        // Overhead emerald-beveled Tiffany billiard pendant light canopy + brass gallery & twin rods
        const emeraldShade = M.phys(0x0b6b43, 0.18, 0.12, 0.90, 0.08, 1.1);
        boxM(1.40, 0.085, 0.36, emeraldShade, 0, PT.SURF + 1.63, 0, table);
        boxM(1.44, 0.016, 0.40, cBrass, 0, PT.SURF + 1.586, 0, table);
        boxM(1.30, 0.020, 0.24, M.glow(0xfff1c9, 2.05), 0, PT.SURF + 1.574, 0, table);
        for (const lz of [-0.36, 0.36]) {
            cylM(0.009, 0.009, 0.9, 10, cBrass, 0, PT.SURF + 2.09, lz, table);
            cylM(0.028, 0.020, 0.036, 12, cBrass, 0, PT.SURF + 1.678, lz, table);
        }

        // pockets: a dark well plus a brass ring & corner bracket casting
        const well = new THREE.MeshBasicMaterial({ color: 0x04070c });
        const brass = M.metal(0xd4af37);
        this.jawMarks = POCKETS.map((p) => {
            const px = clamp(p.x, -PT.X, PT.X), pz = clamp(p.z, -PT.Z, PT.Z);
            const grp = new THREE.Group();
            grp.position.set(px, 0, pz);
            table.add(grp);
            const w = cylM(p.mouth, p.mouth * 0.8, 0.14, 20, well, 0, PT.SURF - 0.075, 0, grp);
            w.rotation.x = 0;
            const r = mesh(new THREE.TorusGeometry(p.mouth, 0.010, 10, 24), brass, 0, PT.SURF + 0.004, 0, grp);
            r.rotation.x = Math.PI / 2;
            const collar = mesh(new THREE.TorusGeometry(p.mouth + 0.018, 0.006, 8, 22), M.std(0x2a1409, 0.5, 0.2), 0, PT.SURF + 0.012, 0, grp);
            collar.rotation.x = Math.PI / 2;
            return grp;
        });

        // body apron + turned tapered mahogany legs with brass claw ferrules & stretcher bars
        boxM(PT.X * 2 + 0.16, 0.22, PT.Z * 2 + 0.16, rail, 0, PT.SURF - 0.16, 0, table);
        boxM(PT.X * 2 + 0.18, 0.024, PT.Z * 2 + 0.18, cBrass, 0, PT.SURF - 0.268, 0, table);
        const legH = PT.SURF - 0.27;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            const lx = sx * (PT.X - 0.08), lz = sz * (PT.Z - 0.08);
            cylM(0.068, 0.048, legH, 16, rail, lx, legH / 2, lz, table);
            cylM(0.060, 0.068, 0.055, 16, cBrass, lx, 0.032, lz, table);
            cylM(0.074, 0.070, 0.040, 16, cBrass, lx, legH - 0.02, lz, table);
        }
        // Lower stretcher frame + blue chalk cubes resting on rail corners
        boxM(PT.X * 2 - 0.16, 0.042, 0.052, rail, 0, 0.18, PT.Z - 0.08, table);
        boxM(PT.X * 2 - 0.16, 0.042, 0.052, rail, 0, 0.18, -(PT.Z - 0.08), table);
        boxM(0.028, 0.025, 0.028, M.std(0x0284c7, 0.85, 0.02), -(PT.X + 0.066), PT.SURF + 0.062, -0.58, table);
        boxM(0.028, 0.025, 0.028, M.std(0x0284c7, 0.85, 0.02), (PT.X + 0.066), PT.SURF + 0.062, 0.62, table);
        // neon under-rail strip: the same accent the prop in the room wears
        const strip = boxM(PT.X * 2, 0.012, PT.Z * 2, M.glow(0x39ff14, 1.4), 0, PT.SURF - 0.055, 0, table);
        strip.scale.set(0.98, 1, 0.98);

        // dark-slate geometric lounge floor tiles so the table reads grounded
        const pFloorTex = canvasPanel(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#0c131f'; ctx.fillRect(0, 0, w, h);
            for (let y = 0; y < h; y += 64) {
                for (let x = 0; x < w; x += 64) {
                    const alt = ((x + y) / 64) % 2 === 0;
                    ctx.fillStyle = alt ? '#111b2c' : '#0d1522';
                    ctx.fillRect(x + 1, y + 1, 62, 62);
                }
            }
            ctx.strokeStyle = 'rgba(0,243,255,0.08)'; ctx.lineWidth = 2;
            ctx.strokeRect(0, 0, w, h);
            ctx.fillStyle = 'rgba(212,175,55,0.18)';
            for (let y = 0; y <= h; y += 64) for (let x = 0; x <= w; x += 64) ctx.fillRect(x - 2, y - 2, 4, 4);
        });
        pFloorTex.tex.anisotropy = 4;
        pFloorTex.tex.wrapS = THREE.RepeatWrapping; pFloorTex.tex.wrapT = THREE.RepeatWrapping;
        pFloorTex.tex.repeat.set(8, 8);
        const floor = mesh(new THREE.PlaneGeometry(26, 26),
            new THREE.MeshStandardMaterial({ map: pFloorTex.tex, roughness: 0.68, metalness: 0.12 }), 0, 0, 0, s);
        floor.rotation.x = -Math.PI / 2;

        /* ---- cue stick (figured curly-maple shaft, ivory ferrule, chalked tip, brass joint, inlaid butt) ---- */
        const cue = new THREE.Group();
        const mapleTex = makeWoodTex('#e2bd82', 'rgba(130,84,32,0.22)', 'rgba(255,244,214,0.25)');
        const mapleMat = M.phys(0xffffff, 0.24, 0.04, 0.65, 0.12, 1.0); mapleMat.map = mapleTex;
        const shaft = cylM(0.007, 0.0125, 1.06, 16, mapleMat, 0, 0, 0, cue);
        shaft.rotation.z = Math.PI / 2; shaft.position.x = -0.54;
        const ferrule = cylM(0.0069, 0.007, 0.022, 14, M.phys(0xf8fafc, 0.18, 0.04, 0.7, 0.1, 1.0), -0.014, 0, 0, cue);
        ferrule.rotation.z = Math.PI / 2;
        const tip = cylM(0.0067, 0.0069, 0.014, 14, M.std(0x1d4ed8, 0.85, 0.02), -0.002, 0, 0, cue);
        tip.rotation.z = Math.PI / 2;
        const joint = cylM(0.0128, 0.0128, 0.028, 16, M.metal(0xe2b24e, 0.18), -1.07, 0, 0, cue);
        joint.rotation.z = Math.PI / 2;
        const wrap = cylM(0.0132, 0.0144, 0.34, 16, M.std(0x16181c, 0.82, 0.08), -1.25, 0, 0, cue);
        wrap.rotation.z = Math.PI / 2;
        const buttCap = cylM(0.0145, 0.0150, 0.026, 16, M.phys(0xf8fafc, 0.2, 0.05, 0.7, 0.1, 1.0), -1.43, 0, 0, cue);
        buttCap.rotation.z = Math.PI / 2;
        const buttRing = cylM(0.0146, 0.0146, 0.012, 16, M.glow(0x00f3ff, 1.3), -1.415, 0, 0, cue);
        buttRing.rotation.z = Math.PI / 2;
        s.add(cue);
        this.cue = cue;

        /* ---- aim line: a thin bar that stretches along the shot ---- */
        const guide = boxM(1, 0.004, 0.004, M.glow(0x00f3ff, 2.0), 0, 0, 0, s);
        guide.geometry.translate(0.5, 0, 0);     // grow forward from the ball
        this.guide = guide;

        /* ---- the beginner table's ghost ball: a hollow shell sitting where
           the cue ball will be when it makes contact ---- */
        const ghost = sphM(PT.R, new THREE.MeshStandardMaterial({
            color: 0x9fe8ff, emissive: 0x2a86b8, emissiveIntensity: 0.9,
            transparent: true, opacity: 0.30, wireframe: true
        }), 0, -1, 0, s, 14);
        ghost.visible = false;
        this.ghost = ghost;


        /* ---- a scoreboard on the wall behind the table ---- */
        const sb = canvasPanel(512, 256);
        this.sb = sb;
        mesh(new THREE.PlaneGeometry(1.5, 0.75),
            new THREE.MeshStandardMaterial({
                map: sb.tex, emissiveMap: sb.tex, emissive: 0xffffff,
                emissiveIntensity: 1.15, roughness: 0.3, metalness: 0
            }), 0, 1.72, -2.45, s);
        this.drawBoard();
    }

    rack() {
        for (const b of this.balls) {
            if (b.mesh) this.scene.remove(b.mesh);
            if (b.shadow) this.scene.remove(b.shadow);
        }
        this.balls = [];
        if (!this._ballShTex) this._ballShTex = makeContactShadowTex();
        const shMat = new THREE.MeshBasicMaterial({
            map: this._ballShTex, transparent: true, opacity: 0.72, depthWrite: false
        });
        const mk = (n, x, z) => {
            const g = new THREE.Group();
            const isStripe = n >= 9;
            const col = n === 0 ? 0xf7f5ee : BALL_COLOUR[n];
            const bTex = makePoolBallTex(n, col, isStripe);
            const bMat = M.phys(0xffffff, 0.045, 0.06, 1.0, 0.03, 1.45);
            bMat.map = bTex;
            sphM(PT.R, bMat, 0, 0, 0, g, 32);
            g.position.set(x, PT.SURF + PT.R, z);
            this.scene.add(g);
            const shadow = mesh(new THREE.PlaneGeometry(PT.R * 2.55, PT.R * 2.55), shMat, x, PT.SURF + 0.0022, z, this.scene);
            shadow.rotation.x = -Math.PI / 2;
            const ball = {
                n, mesh: g, shadow, x, z, vx: 0, vz: 0, potted: false,
                group: n === 0 ? 'cue' : (n === 8 ? 'eight' : (n < 8 ? 'solid' : 'stripe'))
            };
            this.balls.push(ball);
            return ball;
        };

        this.cueBall = mk(0, -0.56, 0);
        const dx = PT.R * 2 * Math.cos(Math.PI / 6) + 0.0012;
        const footX = 0.50;
        for (let i = 0; i < RACK_ROWS.length; i++) {
            const row = RACK_ROWS[i];
            for (let j = 0; j < row.length; j++) {
                mk(row[j], footX + i * dx, (-(row.length - 1) / 2 + j) * (PT.R * 2 + 0.0008));
            }
        }
        this.state = 'AIM';
        this.power = 0;
    }

    /* ---------------- helpers ---------------- */
    liveBalls() { return this.balls.filter((b) => !b.potted); }
    solidsLeft() { return this.balls.filter((b) => b.group === 'solid' && !b.potted).length; }
    allRest() {
        for (const b of this.liveBalls()) {
            if (Math.hypot(b.vx, b.vz) > PT.REST) return false;
        }
        return true;
    }

    drawBoard() {
        // buildScene paints the panel once before the gate exists
        if (!this.diffs) return;
        const { ctx, tex } = this.sb;
        const w = 512, h = 256;
        ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#1d3a52'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, w - 12, h - 12);

        if (this.picking) {
            /* The rules live here, on the cabinet, before the first shot -
               not in a tooltip somebody has to go looking for. */
            ctx.fillStyle = '#39ff14'; ctx.font = 'bold 24px monospace';
            ctx.fillText('8-BALL  ·  PICK A TABLE', 22, 40);
            const d = this.diff;
            ctx.font = 'bold 30px monospace'; ctx.fillStyle = '#ffe14d';
            ctx.fillText('◀  ' + d.name + '  ▶', 22, 80);
            ctx.font = '15px monospace'; ctx.fillStyle = '#cfe9ff';
            wrapText(ctx, d.blurb, 22, 104, w - 44, 19);
            ctx.fillStyle = '#7fa8c4'; ctx.font = '14px monospace';
            const rules = [
                'Pot the SOLIDS (1-7). Stripes are not yours.',
                'Hit a solid FIRST, or it is a foul.',
                'After contact a ball must drop or reach a rail.',
                'Scratch = foul. Fouls spend your budget.',
                'The 8 only after the solids - early is a loss.'
            ];
            rules.forEach((r, i) => ctx.fillText('· ' + r, 22, 158 + i * 18));
            ctx.fillStyle = '#39ff14'; ctx.font = 'bold 15px monospace';
            ctx.fillText('SPACE / ENTER / tap to break', 22, 248);
            tex.needsUpdate = true;
            return;
        }

        const d = this.diff;
        ctx.fillStyle = '#39ff14'; ctx.font = 'bold 26px monospace';
        ctx.fillText('8-BALL  ·  ' + d.name, 26, 46);
        ctx.font = 'bold 54px monospace'; ctx.fillStyle = '#ffe14d';
        ctx.fillText(String(Math.round(this.score)), 26, 118);
        ctx.font = '22px monospace'; ctx.fillStyle = '#9fe8ff';
        ctx.fillText('SOLIDS LEFT  ' + this.solidsLeft(), 26, 156);
        ctx.fillStyle = this.lives <= 1 ? '#ff5fa2' : '#9fe8ff';
        ctx.fillText('FOULS LEFT  ' + this.lives, 26, 186);
        ctx.fillStyle = this.shotsLeft <= 5 ? '#ff5fa2' : '#9fe8ff';
        ctx.fillText('SHOTS  ' + this.shotsLeft, 240, 186);
        ctx.fillStyle = this.eightReady ? '#ff5fa2' : '#4a6478';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(this.eightReady ? '>> THE 8 IS ON <<' : 'clear the solids first', 26, 222);
        tex.needsUpdate = true;
    }

    /* ---------------- simulation ---------------- */
    tick(dt, input) {
        if (this.picking) {
            this.pickTick(input);
            this.guide.visible = false; this.cue.visible = false;
            if (this.ghost) this.ghost.visible = false;
            this.updateCamera(dt);
            return;
        }
        if (this.state === 'AIM') this.aimPhase(dt, input);
        else this.rollPhase(dt);
        this.syncMeshes();
        this.updateCamera(dt);
        if (Math.floor(this.t * 4) !== this._boardAt) { this._boardAt = Math.floor(this.t * 4); this.drawBoard(); }
    }

    aimPhase(dt, input) {
        if (input) {
            const ax = input.axisX();
            /* Fine aim on a held key. One speed meant the only way to make a
               thin cut was to tap the key and hope; holding now creeps. */
            const fine = input.down('fire') ? 0.34 : 1.0;
            if (ax) this.aim += ax * dt * 1.5 * fine;
            if (input.pointer && input.pointer.dx) this.aim += input.pointer.dx * 3.2;

            const held = this.fireHeld(input);
            if (held) {
                this.charging = true;
                this.power = clamp(this.power + dt * 1.25, 0, 1);
            } else if (this.charging && !this._tapCue) {
                /* Only a charge begun on the KEY ends when the key comes up.
                   Without this guard a tap started the cue going back and the
                   very next frame read "fire is not held" and struck the ball
                   at almost no power - a tap could not play a shot at all. */
                this.charging = false;
                this.shoot();
            }
            /* Touch and mouse: tap to start the cue going back, tap to strike.
               The old build fired a FIXED 0.62 power on any tap, so a whole
               side of the controls skipped the one decision a shot asks for. */
            if (input.pointer && input.pointer.clicked) {
                if (this.charging) { this.charging = false; this.shoot(); }
                else { this.charging = true; this.power = 0; this._tapCue = true; }
            }
            if (this._tapCue && this.charging && !held) {
                this.power = clamp(this.power + dt * 1.25, 0, 1);
            }
            if (input.hit('view')) this.view = this.view === 'cue' ? 'table' : 'cue';
            /* After a foul the cue ball is in hand: slide it along the head
               string before shooting, exactly as the real rule allows. */
            if (this.cueInHand) {
                const ay = input.axisY();
                if (ay) {
                    this.cueBall.z = clamp(this.cueBall.z + ay * dt * 0.5, -PT.Z + PT.R * 2, PT.Z - PT.R * 2);
                }
            }
        }
        // guide + cue stick follow the aim
        const c = this.cueBall;
        const dirx = Math.cos(this.aim), dirz = Math.sin(this.aim);
        const d = this.diff;
        this.guide.position.set(c.x, PT.SURF + PT.R, c.z);
        this.guide.rotation.y = -this.aim;
        /* The sight line is the handicap. It used to grow with power, which
           told the player about the shot's strength and nothing about where
           the cue ball was pointed; now its length is the table you chose. */
        this.guide.scale.x = d.guide;
        this.guide.visible = true;
        this.showGhost(c, dirx, dirz);
        const pull = 0.05 + this.power * 0.26;
        this.cue.visible = true;
        this.cue.position.set(c.x - dirx * (PT.R + pull), PT.SURF + PT.R + 0.012, c.z - dirz * (PT.R + pull));
        this.cue.rotation.set(0, -this.aim, -0.07);
    }

    /* Beginner's ghost ball: where the cue ball will be at first contact.
       It is a readout of the aim already on screen, not new information
       about the shot - the cut angle still has to be judged. */
    showGhost(c, dirx, dirz) {
        if (!this.ghost) return;
        if (!this.diff.ghost) { this.ghost.visible = false; return; }
        const hit = this.firstHitAlong(c.x, c.z, dirx, dirz);
        if (!hit) { this.ghost.visible = false; return; }
        this.ghost.position.set(hit.x, PT.SURF + PT.R, hit.z);
        this.ghost.visible = true;
    }

    /* March the cue-ball centre along the aim and report where it first
       touches another ball. Pure geometry on the same radii the simulation
       uses, so the ghost cannot disagree with what happens. */
    firstHitAlong(x0, z0, dx, dz) {
        let best = null;
        for (const b of this.liveBalls()) {
            if (b === this.cueBall) continue;
            const ex = b.x - x0, ez = b.z - z0;
            const along = ex * dx + ez * dz;
            if (along <= 0) continue;
            const perp2 = ex * ex + ez * ez - along * along;
            const rr = (PT.R * 2) * (PT.R * 2);
            if (perp2 >= rr) continue;
            const t = along - Math.sqrt(rr - perp2);
            if (t < 0) continue;
            if (!best || t < best.t) best = { t, x: x0 + dx * t, z: z0 + dz * t, ball: b };
        }
        return best;
    }

    shoot() {
        const p = this.power;
        if (p < 0.045) { this.power = 0; this._tapCue = false; return; }
        const c = this.cueBall;
        const v = PT.MAXV * p;
        c.vx = Math.cos(this.aim) * v;
        c.vz = Math.sin(this.aim) * v;
        this.power = 0;
        this._tapCue = false;
        this.shots++;
        this.shotsLeft--;
        this.cueInHand = false;
        this.state = 'ROLLING';
        this.pottedThisShot = [];
        /* What the referee watches for: the first ball the cue ball touches,
           and whether anything reached a rail afterwards. Neither was
           recorded before, so a complete miss or a hit on the wrong group
           cost nothing at all. */
        this.firstHit = null;
        this.railAfter = false;
        this.cue.visible = false;
        this.guide.visible = false;
        if (this.ghost) this.ghost.visible = false;
        sfx('paddle');
    }

    rollPhase(dt) {
        /* Fixed sub-steps: a ball at full break speed covers 4.5 cm in a
           60 Hz frame, nearly a ball radius, which is enough to miss a
           cushion or pass through a neighbour. */
        const steps = 6;
        const h = dt / steps;
        for (let s = 0; s < steps; s++) this.integrate(h);

        if (this.allRest()) {
            for (const b of this.liveBalls()) { b.vx = 0; b.vz = 0; }
            this.resolveShot();
        }
    }

    /* Which pocket mouth, if any, a ball is inside, at this table's cut. */
    mouthAt(b) {
        const jaw = this.diff ? this.diff.jaw : 1;
        for (const p of POCKETS) {
            const d = Math.hypot(b.x - p.x, b.z - p.z);
            if (d < p.mouth * jaw) return { p, d, mouth: p.mouth * jaw };
        }
        return null;
    }

    integrate(h) {
        const live = this.liveBalls();
        for (const b of live) {
            const sp = Math.hypot(b.vx, b.vz);
            if (sp <= 0) continue;
            // rolling resistance
            const ns = Math.max(0, sp - PT.FRICTION * h);
            const k = ns / sp;
            b.vx *= k; b.vz *= k;
            b.x += b.vx * h;
            b.z += b.vz * h;
        }

        /* Pockets and cushions are one decision, in this order, because they
           occupy the same place on the table. A ball inside a mouth is in the
           gap between two cushions: it is not bounced, it either drops or
           runs out the other side. Testing cushions first - as the first
           build did - reversed every ball that drove at a pocket, and then
           tested a receding ball for capture. */
        const lim = { x: PT.X - PT.R, z: PT.Z - PT.R };
        for (const b of live) {
            const m = this.mouthAt(b);
            if (m) {
                const approach = (m.p.x - b.x) * b.vx + (m.p.z - b.z) * b.vz;
                /* Dropping needs the ball to be going INTO the pocket, and a
                   middle pocket needs it to be coming at the rail rather than
                   running along it. The old capture circle asked for neither,
                   so every ball that passed a middle pocket was swallowed. */
                let bite = true;
                if (m.p.side) {
                    const sp = Math.hypot(b.vx, b.vz);
                    bite = sp > 1e-6 && Math.abs(b.vz) / sp > PT.SIDE_BITE;
                }
                if (bite && approach > 0 && m.d < m.mouth * 0.74) { this.pot(b); continue; }
                // gone past the rail line inside the gap: it has fallen in
                if (Math.abs(b.x) > PT.X + 0.045 || Math.abs(b.z) > PT.Z + 0.045) { this.pot(b); continue; }
                continue;                       // no cushion across a mouth
            }
            if (b.x < -lim.x) { b.x = -lim.x; if (b.vx < 0) { b.vx = -b.vx * PT.CUSHION; b.vz *= PT.RAIL_DRAG; this.bump(b); } }
            else if (b.x > lim.x) { b.x = lim.x; if (b.vx > 0) { b.vx = -b.vx * PT.CUSHION; b.vz *= PT.RAIL_DRAG; this.bump(b); } }
            if (b.z < -lim.z) { b.z = -lim.z; if (b.vz < 0) { b.vz = -b.vz * PT.CUSHION; b.vx *= PT.RAIL_DRAG; this.bump(b); } }
            else if (b.z > lim.z) { b.z = lim.z; if (b.vz > 0) { b.vz = -b.vz * PT.CUSHION; b.vx *= PT.RAIL_DRAG; this.bump(b); } }
        }

        // ball-to-ball
        for (let i = 0; i < live.length; i++) {
            for (let j = i + 1; j < live.length; j++) {
                const a = live[i], b = live[j];
                let nx = b.x - a.x, nz = b.z - a.z;
                let d = Math.hypot(nx, nz);
                const min = PT.R * 2;
                if (d >= min || d === 0) continue;
                nx /= d; nz /= d;
                const push = (min - d) / 2 + 1e-5;
                a.x -= nx * push; a.z -= nz * push;
                b.x += nx * push; b.z += nz * push;
                const rvn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
                if (rvn <= 0) continue;                // separating already
                // equal masses: the impulse along the line of centres
                const jmp = (1 + PT.BALL_E) / 2 * rvn;
                a.vx -= jmp * nx; a.vz -= jmp * nz;
                b.vx += jmp * nx; b.vz += jmp * nz;
                /* The referee's note: the first ball the cue ball touched. */
                if (this.firstHit === null) {
                    if (a === this.cueBall) this.firstHit = b;
                    else if (b === this.cueBall) this.firstHit = a;
                }
                if (rvn > 0.3) sfx('blip');
            }
        }
    }

    bump(b) {
        /* A rail contact after the first ball contact is what makes a shot
           legal when nothing drops. */
        if (this.firstHit) this.railAfter = true;
        if (Math.hypot(b.vx, b.vz) > 0.6) sfx('wall');
    }

    pot(b) {
        b.potted = true;
        b.vx = 0; b.vz = 0;
        if (b.mesh) b.mesh.visible = false;
        if (b.shadow) b.shadow.visible = false;
        (this.pottedThisShot || (this.pottedThisShot = [])).push(b);
        sfx('coin');
    }

    /* Everything has stopped: apply the 8-ball rules to what went down.

       A shot is legal when the cue ball strikes a ball of the group that is
       ON first, and then something is potted or some ball reaches a rail.
       Everything else is a foul, and a foul costs points, costs the shooter
       the table and spends one of a small budget. */
    resolveShot() {
        const got = this.pottedThisShot || [];
        const d = this.diff;
        let scratched = false, gained = 0, sunkEight = false, potted = 0;
        const wasReady = this.eightReady;

        for (const b of got) {
            if (b.group === 'cue') { scratched = true; }
            else if (b.group === 'solid') { gained += d.potPts; potted++; }
            else if (b.group === 'stripe') { potted++; }
            else if (b.group === 'eight') { sunkEight = true; potted++; }
        }

        // --- what the referee saw
        const legalTarget = wasReady ? 'eight' : 'solid';
        let why = null;
        if (!this.firstHit) why = 'NO CONTACT';
        else if (this.firstHit.group !== legalTarget) {
            why = wasReady ? 'WRONG BALL - THE 8 IS ON'
                           : (this.firstHit.group === 'eight' ? 'WRONG BALL - THE 8 IS NOT YOURS'
                                                              : 'WRONG BALL - THAT IS A STRIPE');
        } else if (!potted && !this.railAfter) why = 'NO RAIL AFTER CONTACT';
        if (scratched) why = 'SCRATCH';

        /* A stripe going down is not a foul - in 8-ball an opponent's ball
           stays down and the shooter simply gets nothing for it. It still
           costs here, because clearing a table of balls you were never
           asked to pot is not progress. */
        const stripes = got.filter((b) => b.group === 'stripe').length;
        if (stripes) gained -= Math.round(d.potPts * 0.5) * stripes;

        this.score = Math.max(0, this.score + gained);
        this.eightReady = this.solidsLeft() === 0;

        // --- the 8 settles the game either way
        if (sunkEight) {
            if (wasReady && !scratched && !why) {
                this.score += 60 + Math.max(0, this.shotsLeft) * 2;
                this.resultLine = d.name + ': solids cleared, then the 8 - a legal finish in ' +
                                  this.shots + ' shots with ' + this.lives + ' foul' +
                                  (this.lives === 1 ? '' : 's') + ' to spare.';
                this.flash('8-BALL - YOU WIN', 3);
                this.finish(true);
                return;
            }
            this.resultLine = wasReady
                ? 'The 8 dropped, but the shot was a foul (' + (why || 'illegal') + '). That is a loss.'
                : 'The 8 went down with ' + this.solidsLeft() + ' solid' +
                  (this.solidsLeft() === 1 ? '' : 's') + ' still on the table. Loss on the spot.';
            this.flash('THE 8 - GAME OVER', 3);
            this.finish(false);
            return;
        }

        if (why) {
            this.fouls++;
            this.lives--;
            this.score = Math.max(0, this.score + d.foulPts);
            /* Ball in hand behind the head string, which is the penalty that
               actually matters: you give the table back in a worse place. */
            this.cueBall.potted = false;
            if (this.cueBall.mesh) this.cueBall.mesh.visible = true;
            this.cueBall.x = -0.56; this.cueBall.z = 0;
            this.cueBall.vx = this.cueBall.vz = 0;
            this.cueInHand = true;
            this.aim = 0;
            this.flash('FOUL - ' + why + '  (' + Math.max(0, this.lives) + ' left)', 2.2);
            sfx('hurt');
            if (this.lives <= 0) {
                this.resultLine = d.name + ': ' + this.fouls + ' fouls, last one - ' +
                                  why.toLowerCase() + '. ' + (7 - this.solidsLeft()) +
                                  ' of 7 solids potted.';
                this.finish(false);
                return;
            }
        } else if (gained > 0) {
            this.flash('POTTED  +' + gained);
            this.level = Math.max(this.level, this.diffIdx + 1);
        } else if (stripes) {
            this.flash('STRIPE DOWN - NO SCORE', 1.2);
        } else {
            this.flash('LEGAL SAFETY', 0.9);
        }

        if (this.shotsLeft <= 0) {
            this.resultLine = d.name + ': out of shots with ' + this.solidsLeft() +
                              ' solid' + (this.solidsLeft() === 1 ? '' : 's') + ' left.';
            this.finish(false);
            return;
        }

        this.state = 'AIM';
        this.pottedThisShot = [];
        this.drawBoard();
    }

    syncMeshes() {
        for (const b of this.balls) {
            if (!b.mesh || b.potted) continue;
            b.mesh.position.set(b.x, PT.SURF + PT.R, b.z);
        if (b.shadow) b.shadow.position.set(b.x, PT.SURF + 0.0022, b.z);
            const sp = Math.hypot(b.vx, b.vz);
            if (sp > 0.004) {
                /* roll about the axis perpendicular to travel, so the number
                   patch tumbles the way a struck ball does */
                const ang = sp * 0.016 / PT.R;
                const ax = -b.vz / sp, az = b.vx / sp;
                b.mesh.rotateOnWorldAxis(new THREE.Vector3(ax, 0, az), ang);
            }
        }
    }

    updateCamera(dt) {
        const c = this.cueBall;
        if (this.picking) {
            /* A three-quarter look down the rack while the rules are read.
               The wall panel carries them too, but it is 2.4 m back and its
               small type does not survive the distance - the HUD above the
               view is the copy meant to be read. */
            this.camera.position.set(0, PT.SURF + 1.42, 1.38);
            this.camera.lookAt(0, PT.SURF, -0.12);
            return;
        }
        if (this.view === 'table') {
            this.camera.position.set(0, PT.SURF + 2.25, 0.9);
            this.camera.lookAt(0, PT.SURF, -0.05);
            return;
        }
        /* Stood behind the cue ball, chin over the shot. The eye height and
           the pull-back are chosen together so the frame runs from just
           behind the cue ball to the far cushion: 0.75 m up and 0.68 m back
           puts the cue ball about a fifth from the bottom edge and the far
           cushion about a fifth from the top. Dropping the eye towards the
           cloth looks dramatic and is unplayable - the table collapses into
           a band and the object balls vanish above the horizon. */
        const dirx = Math.cos(this.aim), dirz = Math.sin(this.aim);
        if (!this._camWant) this._camWant = new THREE.Vector3();
        this._camWant.set(c.x - dirx * 0.68, PT.SURF + 0.75, c.z - dirz * 0.68);
        if (!this._camInit) { this.camera.position.copy(this._camWant); this._camInit = true; }
        else this.camera.position.lerp(this._camWant, clamp(dt * 7.5, 0, 1));
        this.camera.lookAt(c.x + dirx * 0.49, PT.SURF, c.z + dirz * 0.49);
    }

    hud() {
        if (this.picking) {
            /* The whole rulebook, in the one place on screen that renders
               as real text rather than a texture. */
            return {
                TABLE: '◀  ' + this.diff.name + '  ▶',
                THIS_ONE: this.diff.blurb,
                YOURS: 'the SOLIDS, 1 to 7. Stripes are not yours.',
                TO_WIN: 'pot all seven, then pot the 8.',
                FOUL: 'wrong ball struck first, no rail after contact, or a scratch.',
                A_FOUL_COSTS: 'points, the cue ball in hand, and one of your few.',
                INSTANT_LOSS: 'the 8 down early, or the 8 on a foul.',
                ALSO_ENDS_IT: 'fouls all spent, or the shot count run out.',
                START: 'SPACE / ENTER / tap to break'
            };
        }
        return {
            TABLE: this.diff.name,
            SCORE: Math.round(this.score),
            SOLIDS: this.solidsLeft(),
            FOULS: this.lives + ' left',
            SHOTS: this.shotsLeft,
            SHOT: this.state === 'AIM' ? (Math.round(this.power * 100) + '%') : 'rolling',
            ON: this.eightReady ? 'THE 8' : 'solids',
            CUE: this.cueInHand ? '↑↓ in hand' : null
        };
    }
}

/* ==================================================================
   3. HOOPS 3D  -  the twin-hoop cabinet in the lounge

   The ball is a sphere with a real ballistic arc in three dimensions:
   yaw across the cage, pitch up, and gravity pulling it down. It can
   hit the front of the ring, kiss the backboard and drop in, or rattle
   out - because the ring is collided against as a circle in 3D, not
   tested as a rectangle on a flat canvas.

   Two rings, as the cabinet in the room has: the near one is worth 10,
   the deep one 20. They hold still for the first level and start
   tracking sideways once it turns over.
   ================================================================== */
const HP = {
    G: 9.81,
    /* Cabinet proportions, not regulation ones. A 0.215 m ring with a 0.118 m
       ball left no usable window at all; a twin-hoop cabinet uses an oversized
       ring and an undersized ball for exactly that reason, so these follow it.
       The ring the ball is TESTED against is the ring you see - see basket(). */
    BALL: 0.105,
    RING: 0.260,
    TUBE: 0.016,
    CAGE_W: 1.35,              // half width of the cabinet's cage
    CAGE_H: 3.05,
    HAND: new THREE.Vector3(0, 1.16, 0.08),
    /* Rim and board are springy, not absorbent. The first version reflected
       0.18 of the normal speed and then scaled the WHOLE vector by 0.62,
       leaving an effective restitution near 0.11: iron swallowed the ball and
       dropped it through. A shot that catches rim should mostly come back out.
       Nothing here is random - the same contact always gives the same bounce. */
    RIM_E: 0.48, RIM_T: 0.86,
    BOARD_E: 0.56, BOARD_T: 0.88,
    /* The launch-speed window. Solving the arc for the default 0.74 rad
       release puts the near ring at 7.4 m/s and the deep ring at 8.1 m/s, so
       this range lands them at roughly 59% and 72% of the power bar. */
    MAXV: 9.6,
    MINV: 4.2,
    PIP_DT: 0.085           // seconds between aim pips; see showArc()
};

/* Three rounds, each on its own clock, scored cumulatively.

   rim scales BOTH the ring you see and the ring the ball is tested against,
   so "smaller scoring tolerance" is a visibly smaller hoop and never a hidden
   number. move scales how far the rings track sideways, alt is how long one
   ring stays live before the other takes over, and meter is how fast the
   power bar sweeps - the later rounds ask for aim and timing together.
   dz/dy push the DEEP ring further back and higher each round, which is what
   makes the twenty-point basket the one you have to earn. */
const HOOP_STAGES = [
    { name: 'WARM-UP',       secs: 45, target:  70, rim: 1.00, move: 0.00, alt: 0,   meter: 0.60, dz:  0.00, dy: 0.00 },
    { name: 'SHARPSHOOTER',  secs: 45, target: 100, rim: 0.94, move: 0.30, alt: 5.0, meter: 0.76, dz: -0.20, dy: 0.10 },
    { name: 'PRO CHALLENGE', secs: 50, target: 115, rim: 0.90, move: 0.42, alt: 3.5, meter: 0.88, dz: -0.30, dy: 0.16 }
];

class Hoops3D extends Attraction {
    constructor() {
        super('hoops');
        /* The rules changed enough that an old 'hoops' record would flatter a
           new session, so new scores go to their own key. Nothing is deleted:
           the historic 'hoops' table is still in the save file, untouched. */
        this.scoreId = 'hoops2';
        this.stageIdx = 0;
        this.level = 1;
        this.timeLeft = HOOP_STAGES[0].secs;
        this.stageScore = 0;
        this.shots = 0;
        this.made = 0;
        this.streak = 0;
        this.bestStreak = 0;
        this.power = 0;
        this.charging = false;
        this.tapHold = false;      // a charge begun by a tap waits for a second tap
        this.chargeT = 0;
        this.yaw = 0;
        this.pitch = 0.74;
        this.flight = null;            // null while the ball is in hand
        this.lastScored = null;
        this.lastHoop = null;          // the ring the last basket went through
        this.liveIdx = 0;              // which ring is lit when the round alternates
        this.altT = 0;
        this.hoops = [
            { z0: -2.62, y0: 2.42, x: 0, amp: 0.46, w: 0.85, pts: 10, phase: 0, deep: false },
            { z0: -3.95, y0: 2.62, x: 0, amp: 0.66, w: 1.25, pts: 20, phase: Math.PI * 0.6, deep: true }
        ];
        /* A tighter lens than the other attractions. The shooting mark is
           3.7 m off the near ring, and at the default 50 degrees the whole
           cage shrank to a fifth of the frame with black all round it. */
        this.pipDt = HP.PIP_DT;        // read by the preview-vs-flight test
        this.camera.fov = 48;
        this.camera.updateProjectionMatrix();
        this.buildScene();
        this.applyStage();
    }

    get stage() { return HOOP_STAGES[this.stageIdx]; }

    /* The ring the ball must pass through, in metres, for this round. */
    ringR() { return HP.RING * this.stage.rim; }

    buildScene() {
        const s = this.scene;
        s.background = new THREE.Color(0x060a11);
        s.fog = new THREE.Fog(0x060a11, 6, 15);
        lightRig(s, { key: 1.0, amb: 0.5, kx: 1.2, ky: 4.0, kz: 2.0 });

        // Glossy varnished hardwood maple court lane with crisp key & 3-point markings
        const laneTex = canvasPanel(512, 1024, (ctx, w, h) => {
            const g = ctx.createLinearGradient(0, 0, w, 0);
            g.addColorStop(0, '#7c431e'); g.addColorStop(0.5, '#9b5a2b'); g.addColorStop(1, '#753d1b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 48; i++) {
                ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.065)' : 'rgba(255,235,195,0.045)';
                ctx.fillRect(0, i * (h / 48), w, h / 48);
            }
            for (let p = 0; p < 16; p++) {
                ctx.fillStyle = p % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.025)';
                ctx.fillRect(p * (w / 16), 0, 2, h);
            }
            ctx.strokeStyle = 'rgba(0,243,255,0.85)'; ctx.lineWidth = 8;
            ctx.strokeRect(18, 18, w - 36, h - 36);
            // Glowing directional court-edge chevrons guiding eye to the rims
            ctx.strokeStyle = 'rgba(57,255,20,0.52)'; ctx.lineWidth = 5;
            for (let cy = 340; cy < h - 220; cy += 120) {
                ctx.beginPath(); ctx.moveTo(42, cy + 28); ctx.lineTo(62, cy); ctx.lineTo(82, cy + 28); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(w - 82, cy + 28); ctx.lineTo(w - 62, cy); ctx.lineTo(w - 42, cy + 28); ctx.stroke();
            }
            // Glossy varnished court center reflection streak
            const gloss = ctx.createLinearGradient(w * 0.3, 0, w * 0.7, 0);
            gloss.addColorStop(0, 'rgba(255,255,255,0)'); gloss.addColorStop(0.5, 'rgba(255,255,255,0.08)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gloss; ctx.fillRect(w * 0.25, 0, w * 0.5, h);
            ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.arc(w / 2, h - 180, 148, Math.PI, 0); ctx.stroke();
            ctx.fillStyle = 'rgba(255,0,160,0.18)'; ctx.fillRect(w / 2 - 90, 26, 180, 240);
            ctx.strokeStyle = '#ff00a0'; ctx.lineWidth = 5; ctx.strokeRect(w / 2 - 90, 26, 180, 240);
            ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.26)';
            ctx.font = 'bold 28px monospace'; ctx.fillText('CYBERCRITTERS ARENA', w / 2, h * 0.56);
        });
        laneTex.tex.anisotropy = 4;
        const laneMat = M.phys(0xffffff, 0.24, 0.06, 0.72, 0.12, 1.15);
        laneMat.map = laneTex.tex;
        const lane = mesh(new THREE.PlaneGeometry(HP.CAGE_W * 2, 6.4), laneMat,
            0, 0, -2.0, s);
        lane.rotation.x = -Math.PI / 2;

        /* ---- cage: side netting panels and a back wall, painted with a lit
           mesh. Flat near-black planes against a near-black fog made the whole
           cage vanish and the shot read as a hoop floating in a void. */
        const meshTex = canvasPanel(512, 256, (ctx, w, h) => {
            ctx.fillStyle = '#0d1826'; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(0,243,255,0.30)'; ctx.lineWidth = 2;
            for (let x = 0; x <= w; x += 32) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
            }
            for (let y = 0; y <= h; y += 32) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(0,243,255,0.75)'; ctx.lineWidth = 5;
            ctx.strokeRect(2, 2, w - 4, h - 4);
        });
        meshTex.tex.anisotropy = 4;
        const netMat = new THREE.MeshStandardMaterial({
            map: meshTex.tex, color: 0x9fd8ff, roughness: 0.75, metalness: 0.2,
            transparent: true, opacity: 0.62, side: THREE.DoubleSide
        });
        for (const sx of [-1, 1]) {
            const p = mesh(new THREE.PlaneGeometry(6.4, HP.CAGE_H), netMat,
                sx * HP.CAGE_W, HP.CAGE_H / 2, -2.0, s);
            p.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        }
        const backTex = canvasPanel(512, 512, (ctx, w, h) => {
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#1e0b3a'); g.addColorStop(0.55, '#0f233f'); g.addColorStop(1, '#080e1a');
            ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(0,243,255,0.18)'; ctx.lineWidth = 2;
            for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
            for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
            ctx.strokeStyle = '#ff00a0'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, w - 24, 92);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#00f3ff'; ctx.font = 'bold 34px monospace'; ctx.fillText('TWIN-HOOP', w / 2, 52);
            ctx.fillStyle = '#fde047'; ctx.font = 'bold 20px monospace'; ctx.fillText('CYBERCRITTERS ARENA', w / 2, 86);
        });
        backTex.tex.anisotropy = 4;
        mesh(new THREE.PlaneGeometry(HP.CAGE_W * 2, HP.CAGE_H),
            new THREE.MeshStandardMaterial({ map: backTex.tex, roughness: 0.9, metalness: 0.05 }),
            0, HP.CAGE_H / 2, -5.2, s);

        /* Light strips down both sides of the lane at floor level and top rim,
           leaving the sightline to both backboards & 10PT/20PT badges completely clear. */
        for (const sx of [-1, 1]) {
            boxM(0.05, 0.05, 6.3, M.glow(0x00f3ff, 1.5), sx * (HP.CAGE_W - 0.04), 0.03, -2.0, s);
            boxM(0.04, 0.04, 6.3, M.glow(0x3a6ea8, 0.7), sx * (HP.CAGE_W - 0.04), HP.CAGE_H - 0.05, -2.0, s);
        }
        for (const z of [-0.6, -5.0]) {
            boxM(HP.CAGE_W * 2, 0.04, 0.04, M.glow(0x163a55, 0.55), 0, HP.CAGE_H - 0.02, z, s);
        }

        // frame rails in the room's neon
        for (const sx of [-1, 1]) {
            boxM(0.05, HP.CAGE_H, 0.05, M.std(0x1b2634, 0.5, 0.5), sx * HP.CAGE_W, HP.CAGE_H / 2, 0.2, s);
            boxM(0.05, HP.CAGE_H, 0.05, M.std(0x1b2634, 0.5, 0.5), sx * HP.CAGE_W, HP.CAGE_H / 2, -5.1, s);
        }
        boxM(HP.CAGE_W * 2, 0.12, 0.06, M.glow(0xfff01f, 1.8), 0, HP.CAGE_H - 0.05, 0.2, s);

        /* ---- the two hoops.

           Everything in a hoop is built around a local origin AT THE RING,
           so a round that raises or retreats a basket only has to move the
           group. The first version baked h.y into every child's position and
           could not move a basket at all. */
        this.hoops.forEach((h, i) => {
            const g = new THREE.Group();
            s.add(g);
            h.group = g;

            // backboard heavy anodized frame + steel corner brackets + translucent glass + shooter square
            boxM(1.16, 0.74, 0.032, M.metal(0x161f2d), 0, 0.26, -0.326, g);
            for (const bx of [-0.55, 0.55]) for (const by of [-0.08, 0.60]) {
                boxM(0.08, 0.06, 0.042, M.metal(0x64748b), bx, by, -0.318, g);
            }
            mesh(new THREE.PlaneGeometry(1.08, 0.66),
                new THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
                    color: 0xe6f2ff, roughness: 0.05, metalness: 0.12,
                    clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.4,
                    transparent: true, opacity: 0.44, side: THREE.DoubleSide
                }) : new THREE.MeshStandardMaterial({
                    color: 0xe6f2ff, roughness: 0.07, metalness: 0.16,
                    transparent: true, opacity: 0.48, side: THREE.DoubleSide
                }), 0, 0.26, -0.30, g);
            // foam bottom backboard safety guard pad
            boxM(1.16, 0.055, 0.046, M.std(0x111827, 0.85, 0.04), 0, -0.105, -0.320, g);
            // board outline + illuminated shooter square + top LED shot-clock bar
            const line = M.glow(i ? 0xff00a0 : 0x00f3ff, 1.85);
            boxM(1.08, 0.024, 0.014, line, 0, 0.59, -0.305, g);
            boxM(1.08, 0.024, 0.014, line, 0, -0.07, -0.305, g);
            boxM(0.40, 0.018, 0.014, line, 0, 0.30, -0.302, g);
            boxM(0.018, 0.26, 0.014, line, -0.20, 0.17, -0.302, g);
            boxM(0.018, 0.26, 0.018, line, 0.20, 0.17, -0.302, g);
            boxM(0.44, 0.036, 0.028, M.std(0x0b101b, 0.4, 0.6), 0, 0.64, -0.308, g);
            boxM(0.36, 0.012, 0.010, M.glow(i ? 0xff2bb5 : 0x39ff14, 2.0), 0, 0.64, -0.292, g);

            // ring - its own material so the live ring can be lit + heavy bolted mounting flange
            const ringMat = new THREE.MeshStandardMaterial({
                color: 0xff6a1f, roughness: 0.30, metalness: 0.65,
                emissive: 0xff6a1f, emissiveIntensity: 0
            });
            const ring = mesh(new THREE.TorusGeometry(HP.RING, HP.TUBE, 12, 32), ringMat, 0, 0, 0, g);
            ring.rotation.x = Math.PI / 2;
            h.ring = ring; h.ringMat = ringMat;
            boxM(0.05, 0.035, 0.30, M.metal(0x283546), 0, 0, -0.155, g);
            boxM(0.16, 0.12, 0.028, M.metal(0xd9561a), 0, 0.01, -0.294, g);
            for (const rx of [-0.055, 0.055]) for (const ry of [-0.035, 0.05]) {
                cylM(0.008, 0.008, 0.016, 8, M.metal(0xe2e8f0), rx, ry, -0.280, g).rotation.x = Math.PI / 2;
            }

            // net: authentic braided diamond-weave translucent nylon net (replaces plain wireframe)
            if (!this._netTex) this._netTex = makeBraidedNetTex();
            const net = mesh(new THREE.CylinderGeometry(HP.RING * 0.96, HP.RING * 0.46, 0.36, 20, 3, true),
                new THREE.MeshStandardMaterial({
                    color: 0xf8fafc, map: this._netTex, alphaMap: this._netTex, roughness: 0.82, metalness: 0,
                    transparent: true, opacity: 0.85, side: THREE.DoubleSide, alphaTest: 0.08
                }), 0, -0.17, 0, g);
            h.net = net;

            // the points value, lit under the board
            const tag = canvasPanel(128, 64, (ctx, w, hh) => {
                ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, w, hh);
                ctx.fillStyle = i ? '#ff5fa2' : '#7df9ff';
                ctx.font = 'bold 40px monospace'; ctx.textAlign = 'center';
                ctx.fillText(h.pts + 'PT', w / 2, 46);
            });
            mesh(new THREE.PlaneGeometry(0.34, 0.17),
                new THREE.MeshStandardMaterial({
                    map: tag.tex, emissiveMap: tag.tex, emissive: 0xffffff,
                    emissiveIntensity: 1.5, roughness: 0.3, metalness: 0
                }), 0, 0.70, -0.295, g);
        });

        // ---- the ball (pebbled leather orange grain + recessed dark channels)
        const ballTex = canvasPanel(512, 256, (ctx, w, h) => {
            const bg = ctx.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, '#ea7926'); bg.addColorStop(0.5, '#d25f18'); bg.addColorStop(1, '#b84c0e');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 2400; i++) {
                ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,216,166,0.10)';
                ctx.beginPath(); ctx.arc((i * 97) % w, (i * 53) % h, 1.3, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = '#1f1208'; ctx.lineWidth = 8;
            ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(w * 0.25, 0); ctx.lineTo(w * 0.25, h); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.75, h); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(w * 0.5, h / 2, w * 0.22, h * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,180,100,0.22)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, h / 2 - 5); ctx.lineTo(w, h / 2 - 5); ctx.stroke();
        });
        ballTex.tex.anisotropy = 4;
        const bBump = canvasPanel(256, 128, (ctx, w, h) => {
            ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 2400; i++) {
                ctx.fillStyle = i % 2 ? '#a8a8a8' : '#585858';
                ctx.fillRect((i * 97) % w, (i * 53) % h, 2, 2);
            }
            ctx.strokeStyle = '#202020'; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
        }).tex;
        this.ball = sphM(HP.BALL, new THREE.MeshStandardMaterial({
            map: ballTex.tex, bumpMap: bBump, bumpScale: 0.008, roughness: 0.50, metalness: 0.06
        }), HP.HAND.x, HP.HAND.y, HP.HAND.z, s, 32);
        this.ballShadow = mesh(new THREE.PlaneGeometry(HP.BALL * 3.0, HP.BALL * 3.0),
            new THREE.MeshBasicMaterial({ map: makeContactShadowTex(), transparent: true, opacity: 0.55, depthWrite: false }),
            HP.HAND.x, 0.008, HP.HAND.z, s);
        this.ballShadow.rotation.x = -Math.PI / 2;

        /* ---- the aim trail. Short, and it stops at the first basket plane it
           would cross: a full solved arc drawn to the floor is a targeting
           computer, and it was doing the aiming the player is here to do. */
        this.pips = [];
        for (let i = 0; i < 9; i++) {
            const p = sphM(0.022, M.glow(0x39ff14, 2.2), 0, -5, 0, s, 8);
            this.pips.push(p);
        }

        // ---- ball return ramp, as the cabinet in the room has
        const ramp = boxM(0.70, 0.05, 2.0, M.std(0x24303f, 0.6, 0.2), 0, 0.30, -0.6, s);
        ramp.rotation.x = 0.10;
        for (const sx of [-1, 1]) boxM(0.04, 0.17, 2.0, M.std(0x39ff14, 0.5, 0.2), sx * 0.35, 0.40, -0.6, s);

        // ---- the cabinet's own readout (mounted cleanly below both nets so nothing obscures it)
        const sb = canvasPanel(512, 256);
        this.sb = sb;
        mesh(new THREE.PlaneGeometry(1.42, 0.71),
            new THREE.MeshStandardMaterial({
                map: sb.tex, emissiveMap: sb.tex, emissive: 0xffffff,
                emissiveIntensity: 1.25, roughness: 0.3, metalness: 0
            }), 0, 1.32, -5.14, s);
        this.drawBoard();
    }

    /* Put the rings where this round wants them and size them to its rim. */
    applyStage() {
        const st = this.stage;
        for (const h of this.hoops) {
            h.y = h.y0 + (h.deep ? st.dy : 0);
            h.z = h.z0 + (h.deep ? st.dz : 0);
            h.x = 0;
            if (h.ring) h.ring.scale.set(st.rim, st.rim, 1);
            if (h.net) h.net.scale.set(st.rim, 1, st.rim);
            if (h.group) h.group.position.set(h.x, h.y, h.z);
        }
        this.liveIdx = 0;
        this.altT = 0;
        this.paintRings();
    }

    /* The lit ring is the one worth full points this round. */
    paintRings() {
        const alt = this.stage.alt > 0;
        this.hoops.forEach((h, i) => {
            if (!h.ringMat) return;
            const live = !alt || i === this.liveIdx;
            h.ringMat.emissiveIntensity = live ? 1.05 : 0;
            h.ringMat.color.setHex(live ? 0xff6a1f : 0x5d4636);
            if (h.net) h.net.material.opacity = live ? 0.38 : 0.16;
        });
    }

    isLive(h) {
        if (this.stage.alt <= 0) return true;
        return this.hoops[this.liveIdx] === h;
    }

    drawBoard() {
        const { ctx, tex } = this.sb;
        const w = 512, h = 256;
        const st = this.stage;
        ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#3a2c12'; ctx.lineWidth = 5; ctx.strokeRect(7, 7, w - 14, h - 14);
        ctx.font = 'bold 22px monospace'; ctx.fillStyle = '#fff01f';
        ctx.fillText('ROUND ' + (this.stageIdx + 1) + '/3  ' + st.name, 24, 44);
        ctx.font = 'bold 70px monospace'; ctx.fillStyle = '#ffffff';
        ctx.fillText(String(Math.round(this.score)), 24, 118);
        ctx.font = '22px monospace';
        ctx.fillStyle = this.stageScore >= st.target ? '#39ff14' : '#ff9d4d';
        ctx.fillText('ROUND  ' + Math.round(this.stageScore) + ' / ' + st.target, 24, 156);
        ctx.fillStyle = '#9fe8ff';
        ctx.fillText('TIME  ' + Math.ceil(Math.max(0, this.timeLeft)) +
                     '   MADE  ' + this.made + '/' + this.shots, 24, 188);
        ctx.fillStyle = this.streak > 1 ? '#39ff14' : '#4a6478';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(this.streak > 1 ? ('STREAK x' + this.streak) : 'no streak', 24, 222);
        tex.needsUpdate = true;
    }

    /* ---------------- simulation ---------------- */
    tick(dt, input) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) { this.timeLeft = 0; this.endStage(); return; }

        const st = this.stage;

        // rings track sideways from round two
        if (st.move > 0) {
            for (const h of this.hoops) {
                h.phase += dt * h.w;
                const lim = HP.CAGE_W - this.ringR() - 0.1;
                h.x = clamp(Math.sin(h.phase) * h.amp * st.move, -lim, lim);
                if (h.group) h.group.position.x = h.x;
            }
        }

        /* Alternating targets. Only the lit ring pays in full, so the same
           shot taken over and over stops paying - the player has to re-aim
           at whichever basket is live and get the shot away inside its
           window. The ball already in flight keeps the ring it was aimed at,
           so a switch mid-flight never steals a basket that was earned. */
        if (st.alt > 0) {
            this.altT += dt;
            if (this.altT >= st.alt && !this.flight) {
                this.altT = 0;
                this.liveIdx = 1 - this.liveIdx;
                this.paintRings();
                sfx('blip');
            }
        }

        if (!this.flight) this.aimPhase(dt, input);
        else this.flyPhase(dt);

        this.updateCamera(dt);
        if (Math.floor(this.t * 5) !== this._boardAt) { this._boardAt = Math.floor(this.t * 5); this.drawBoard(); }
    }

    endStage() {
        const st = this.stage;
        if (this.stageScore < st.target) {
            this.resultLine = 'Round ' + (this.stageIdx + 1) + ' (' + st.name + ') short: ' +
                              Math.round(this.stageScore) + ' of ' + st.target + ' needed. ' +
                              this.made + ' of ' + this.shots + ' fell.';
            this.finish(false);
            return;
        }
        if (this.stageIdx >= HOOP_STAGES.length - 1) {
            this.resultLine = 'All three rounds cleared - ' + this.made + ' of ' + this.shots +
                              ' from the cage, best streak ' + this.bestStreak + '.';
            this.finish(true);
            return;
        }
        this.stageIdx++;
        this.level = this.stageIdx + 1;
        this.stageScore = 0;
        this.timeLeft = this.stage.secs;
        this.streak = 0;
        this.lastHoop = null;
        this.flight = null;
        this.charging = false; this.tapHold = false; this.power = 0; this.chargeT = 0;
        this.ball.position.copy(HP.HAND);
        for (const p of this.pips) p.visible = false;
        this.applyStage();
        this.flash('ROUND ' + (this.stageIdx + 1) + '  ' + this.stage.name, 2.2);
        sfx('powerup');
        this.drawBoard();
    }

    /* The power bar sweeps up and back down while you hold, so it has to be
       released on the number you want. Holding to the top and letting go is
       no longer a free maximum, and the sweep gets quicker each round. */
    meterAt(tt) {
        const u = (tt * this.stage.meter) % 1;
        return u < 0.5 ? u * 2 : (1 - u) * 2;
    }

    aimPhase(dt, input) {
        if (input) {
            const ax = input.axisX(), ay = input.axisY();
            if (ax) this.yaw = clamp(this.yaw + ax * dt * 0.42, -0.40, 0.40);
            if (ay) this.pitch = clamp(this.pitch + ay * dt * 0.48, 0.34, 1.18);
            if (input.pointer) {
                if (input.pointer.dx) this.yaw = clamp(this.yaw + input.pointer.dx * 1.1, -0.40, 0.40);
                if (input.pointer.dy) this.pitch = clamp(this.pitch - input.pointer.dy * 1.1, 0.34, 1.18);
            }

            // keyboard: hold to charge, let go to shoot
            if (input.down('fire')) {
                if (!this.charging) { this.charging = true; this.chargeT = 0; this.tapHold = false; }
            } else if (this.charging && !this.tapHold) {
                this.charging = false;
                this.release();
            }
            /* Touch and mouse: tap once to start the bar, tap again to shoot.
               The old build fired a FIXED 0.66 power on any tap, and 0.66 at
               the default arc is the near ring's exact solution - a tap was a
               guaranteed basket you could repeat all round. */
            if (input.pointer && input.pointer.clicked) {
                if (this.charging) { this.charging = false; this.release(); }
                else { this.charging = true; this.chargeT = 0; this.tapHold = true; }
            }
        }
        if (this.charging) { this.chargeT += dt; this.power = this.meterAt(this.chargeT); }
        this.ball.position.copy(HP.HAND);
        this.ball.position.y += Math.sin(this.t * 2.4) * 0.012;      // a held ball breathes
        this.showArc();
    }

    launchVector() {
        const sp = HP.MINV + (HP.MAXV - HP.MINV) * this.power;
        const cp = Math.cos(this.pitch), sp2 = Math.sin(this.pitch);
        return new THREE.Vector3(
            Math.sin(this.yaw) * cp * sp,
            sp2 * sp,
            -Math.cos(this.yaw) * cp * sp
        );
    }

    /* The pips show the first part of the arc only - enough to read the line
       and the loft, not enough to tell you whether the shot goes in. */
    showArc() {
        const v = this.launchVector();
        for (let i = 0; i < this.pips.length; i++) {
            const tt = (i + 1) * HP.PIP_DT;
            const pip = this.pips[i];
            pip.position.set(
                HP.HAND.x + v.x * tt,
                HP.HAND.y + v.y * tt - 0.5 * HP.G * tt * tt,
                HP.HAND.z + v.z * tt);
            pip.visible = pip.position.y > 0.05 && this.power > 0.02;
        }
    }

    release() {
        if (this.power < 0.05) { this.power = 0; this.tapHold = false; return; }
        this.shots++;
        this.flight = {
            v: this.launchVector(),
            t: 0,
            prevY: HP.HAND.y,
            scored: false,
            rim: false,
            spin: 0
        };
        this.ball.position.copy(HP.HAND);
        this.power = 0;
        this.chargeT = 0;
        this.tapHold = false;
        for (const p of this.pips) p.visible = false;
        sfx('paddle');
    }

    flyPhase(dt) {
        const f = this.flight;
        /* Eight sub-steps, not four. A 0.105 m ball at 8 m/s moves 0.13 m in a
           sixtieth of a second, which is further than the ball is wide: at four
           steps it could pass straight through the far side of the ring without
           ever being tested against it. */
        const steps = 8, h = dt / steps;
        for (let s = 0; s < steps; s++) {
            f.prevY = this.ball.position.y;
            f.v.y -= HP.G * h;
            this.ball.position.addScaledVector(f.v, h);
            f.t += h;
            this.collide(f);
            if (f.done) break;
        }
        this.ball.rotation.x += dt * 5.5;
        this.ball.rotation.z += dt * f.spin * 0.2;

        const p = this.ball.position;
        if (f.done || p.y < HP.BALL * 0.6 || p.z < -5.3 || f.t > 4.2) this.endFlight();
    }

    collide(f) {
        const p = this.ball.position;
        const R = this.ringR();

        // cage sides and back
        const lx = HP.CAGE_W - HP.BALL;
        if (p.x < -lx) { p.x = -lx; f.v.x = Math.abs(f.v.x) * 0.55; }
        else if (p.x > lx) { p.x = lx; f.v.x = -Math.abs(f.v.x) * 0.55; }

        /* ---- the basket, judged on where the ball actually FLEW, before any
           contact is resolved.

           Resolving the rim first moved the ball to wherever it had to go to
           stop overlapping the iron - which for a shot that caught the inside
           of the ring was a shove of eleven centimetres straight into the
           middle of the hoop. The old order then tested that corrected point
           and counted the basket, so a ball whose centre was two millimetres
           inside the rim scored instead of rattling out. The ball must cross
           the ring plane, travelling down, inside (ring - ball), on the line
           it was on - and only once per flight. */
        if (!f.scored && f.v.y < 0) {
            for (const h of this.hoops) {
                if (f.prevY > h.y && p.y <= h.y &&
                    Math.hypot(p.x - h.x, p.z - h.z) < R - HP.BALL) {
                    this.basket(h, f);
                    break;
                }
            }
        }

        for (const h of this.hoops) {
            const hx = h.x, hy = h.y, hz = h.z;

            // ---- backboard (a plane 0.30 behind the ring)
            const bz = hz - 0.30;
            if (Math.abs(p.x - hx) < 0.54 + HP.BALL && p.y > hy - 0.07 && p.y < hy + 0.59 + HP.BALL) {
                if (p.z < bz + HP.BALL && p.z > bz - 0.25) {
                    p.z = bz + HP.BALL;
                    if (f.v.z < 0) {
                        // reflect the component into the board, shave the rest
                        f.v.z = -f.v.z * HP.BOARD_E;
                        f.v.x *= HP.BOARD_T; f.v.y *= HP.BOARD_T;
                        f.rim = true;
                        sfx('wall');
                    }
                }
            }

            // ---- the ring, collided as a circle in 3D at this round's radius
            const dx = p.x - hx, dz = p.z - hz;
            const L = Math.hypot(dx, dz);
            if (L > 1e-4 && Math.abs(p.y - hy) < HP.BALL + HP.TUBE + 0.02) {
                const nx = hx + (dx / L) * R;
                const nz = hz + (dz / L) * R;
                let ox = p.x - nx, oy = p.y - hy, oz = p.z - nz;
                const d = Math.hypot(ox, oy, oz);
                const minD = HP.BALL + HP.TUBE;
                if (d < minD && d > 1e-5) {
                    ox /= d; oy /= d; oz /= d;
                    p.x = nx + ox * minD; p.y = hy + oy * minD; p.z = nz + oz * minD;
                    const vn = f.v.x * ox + f.v.y * oy + f.v.z * oz;
                    if (vn < 0) {
                        /* Split into the part along the contact normal and the
                           part across it: bounce the first, shave the second.
                           Iron now throws the ball back out the way real iron
                           does, and it does it the same way every time. */
                        const tx = f.v.x - vn * ox, ty = f.v.y - vn * oy, tz = f.v.z - vn * oz;
                        f.v.set(tx * HP.RIM_T - vn * HP.RIM_E * ox,
                                ty * HP.RIM_T - vn * HP.RIM_E * oy,
                                tz * HP.RIM_T - vn * HP.RIM_E * oz);
                        f.rim = true;
                        sfx('blip');
                    }
                }
            }

        }
    }

    basket(h, f) {
        f.scored = true;
        this.made++;
        const live = this.isLive(h);
        /* A streak only builds when you move to the OTHER ring. Standing on
           one spot and repeating a shot that works still scores, but it stops
           compounding, so the multipliers belong to a player working the whole
           cage - which is the point of a twin-hoop cabinet. */
        if (live) {
            if (this.lastHoop && this.lastHoop !== h) {
                this.streak++;
                this.bestStreak = Math.max(this.bestStreak, this.streak);
            } else if (this.streak < 1) {
                this.streak = 1;
            }
            this.lastHoop = h;
        }
        const mult = !live ? 1 : (this.streak >= 5 ? 3 : (this.streak >= 3 ? 2 : 1));
        /* The dark ring still counts - a basket is a basket - but it pays a
           quarter and builds no streak, so the round is won on the lit one. */
        const pts = live ? h.pts * mult : Math.max(2, Math.round(h.pts * 0.25));
        this.score += pts;
        this.stageScore += pts;
        this.lastScored = h.pts;
        const tag = live ? ((h.pts === 20 ? 'DEEP ' : '') + '+' + pts + (mult > 1 ? '  x' + mult : ''))
                         : ('DARK RING  +' + pts);
        this.flash(tag, 1.3);
        sfx(live ? 'coin' : 'blip');
        if (h.net) h.net.material.opacity = 0.75;
        this.drawBoard();
    }

    endFlight() {
        const f = this.flight;
        if (f && !f.scored) {
            this.streak = 0;
            this.lastHoop = null;
            this.flash(f.rim ? 'OFF THE IRON' : 'MISS', 0.7);
            sfx('hurt');
        }
        this.paintRings();
        this.flight = null;
        this.ball.position.copy(HP.HAND);
        this.drawBoard();
    }

    updateCamera(dt) {
        /* Over the shoulder from the shooting mark, rising a little with the
           aim so a high lob still shows the ring. */
        if (!this._camWant) { this._camWant = new THREE.Vector3(); this._camLookTmp = new THREE.Vector3(); }
        this._camWant.set(Math.sin(this.yaw) * 0.25, 1.62 + this.pitch * 0.14, 1.85);
        if (!this._camInit) { this.camera.position.copy(this._camWant); this._camInit = true; }
        else this.camera.position.lerp(this._camWant, clamp(dt * 4.0, 0, 1));
        if (this.flight) this._camLookTmp.set(this.ball.position.x * 0.5, clamp(this.ball.position.y, 1.25, 2.95), -2.4);
        else this._camLookTmp.set(Math.sin(this.yaw) * 1.4, 2.02, -2.9);
        if (this.ballShadow) {
            const bp = this.ball.position;
            const sc = clamp(1.0 + (bp.y - 1.0) * 0.16, 0.85, 1.85);
            this.ballShadow.position.set(bp.x, 0.008, clamp(bp.z, -5.0, 2.0));
            this.ballShadow.scale.setScalar(sc);
            this.ballShadow.material.opacity = clamp(0.62 - bp.y * 0.14, 0.14, 0.60);
        }
        this.camera.lookAt(this._camLookTmp);
    }

    hud() {
        const st = this.stage;
        return {
            ROUND: (this.stageIdx + 1) + '/3  ' + st.name,
            SCORE: Math.round(this.score),
            NEED: Math.round(this.stageScore) + '/' + st.target,
            TIME: Math.ceil(Math.max(0, this.timeLeft)),
            MADE: this.made + '/' + this.shots,
            TARGET: st.alt > 0 ? (this.hoops[this.liveIdx].pts + 'PT RING LIT') : 'both rings live',
            STREAK: this.streak > 1 ? ('x' + this.streak) : '-',
            POWER: this.flight ? 'in flight'
                 : (this.charging ? Math.round(this.power * 100) + '%  ' + (this.tapHold ? '(tap to shoot)' : '(release)')
                                  : 'hold SPACE / tap')
        };
    }
}

/* ==================================================================
   5. DARTS 3D  -  the wall-mounted board in the lounge

   A regulation board at regulation distance: 2.37 m from the oche, the
   bull 1.73 m off the floor, and the real ring radii in millimetres.
   The dart is an object that leaves your hand, arcs under gravity and
   sticks where it lands, and the score comes from reading the 3D impact
   point off the board - radius for the ring, angle for the sector.

   Game: 301, straight in, and you must finish exactly on zero. Go below
   and the round is a bust, which is the rule that makes the last few
   darts worth thinking about.
   ================================================================== */
const DB = {
    R_BULL: 0.00635,           // 50
    R_OUTER: 0.0159,           // 25
    R_TREB_IN: 0.0990,
    R_TREB_OUT: 0.1070,
    R_DBL_IN: 0.1620,
    R_DBL_OUT: 0.1700,
    R_BOARD: 0.2255,           // including the number ring
    Z: -2.37,                  // the oche distance
    Y: 1.73,                   // bull height
    /* Held up at sighting height, not down by the hip. A thrower lines the
       dart up with their eye and the bed; dropping it to 1.52 also put it
       21 degrees below the view axis, which fell outside the frame once the
       lens was tightened to make the beds legible. throwDart solves the
       ballistic arc to the target, so the launch height does not move where
       a dart lands - only how the throw looks. */
    HAND: new THREE.Vector3(0.17, 1.66, -0.12),
    START: 301,
    DARTS: 27,
    G: 9.81
};
/* Beginner has a steadier hand, a slower bar and a straight finish; expert
   shakes more, times tighter, and has to land the last dart in a double.
   The spread is governed by how settled the hand is and how far the throw is
   from an easy pace - it is not a dice roll bolted onto a good aim. */
const DART_DIFFS = [
    { key: 'beginner', name: 'BEGINNER', sway: 0.020, spread: 0.0165, meter: 0.55,
      settle: 1.9, darts: 24, doubleOut: false,
      blurb: 'A steady hand, a slow power bar, and any finish that lands on zero.' },
    { key: 'skilled',  name: 'SKILLED',  sway: 0.029, spread: 0.0215, meter: 0.82,
      settle: 1.3, darts: 21, doubleOut: false,
      blurb: 'More drift, a quicker bar, fewer darts. Still finishes on zero.' },
    { key: 'expert',   name: 'EXPERT',   sway: 0.036, spread: 0.0265, meter: 1.08,
      settle: 1.0, darts: 20, doubleOut: true,
      blurb: 'Real drift, a fast bar, and a double or the bull to check out.' }
];

/* Standard board, clockwise from 20 at the top. */
const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/* Score a point on the board face, in metres relative to the bull.
   Exported on the module API so the suite can check the scoring rules
   against the same function the game uses. */
function scoreDartPoint(x, y) {
    const r = Math.hypot(x, y);
    if (r > DB.R_DBL_OUT) return { value: 0, ring: 'OUT', sector: 0 };
    if (r <= DB.R_BULL) return { value: 50, ring: 'BULL', sector: 50 };
    if (r <= DB.R_OUTER) return { value: 25, ring: 'OUTER', sector: 25 };
    const ang = Math.atan2(y, x) * 180 / Math.PI;
    let k = Math.round((90 - ang) / 18) % 20;
    if (k < 0) k += 20;
    const sector = SECTORS[k];
    if (r >= DB.R_TREB_IN && r <= DB.R_TREB_OUT) return { value: sector * 3, ring: 'TREBLE', sector };
    if (r >= DB.R_DBL_IN) return { value: sector * 2, ring: 'DOUBLE', sector };
    return { value: sector, ring: 'SINGLE', sector };
}

class Darts3D extends Attraction {
    constructor() {
        super('darts');
        this.remaining = DB.START;
        this.dartsLeft = DB.DARTS;
        this.round = 1;
        this.inRound = 0;
        this.roundStart = DB.START;
        this.aimX = 0;
        this.aimY = 0.02;
        this.power = 0;
        this.charging = false;
        this.tapHold = false;
        this.holdT = 0;
        this.steady = 0;
        this.flight = null;
        this.landed = [];
        this.lastHit = null;
        this.thrown = 0;
        this.turnLog = [];
        /* A session is now scored on the finish, not on the pips thrown, so an
           old 'darts' record is not comparable. The historic table stays. */
        this.scoreId = 'darts2';
        /* The oche is a real 2.37 m back, which at the default 50 degrees
           left a 451 mm board filling a ninth of the frame - authentic and
           unreadable. 36 keeps the distance honest and the beds legible. */
        this.camera.fov = 36;
        this.camera.updateProjectionMatrix();
        this.buildScene();
        this.offerDifficulty(DART_DIFFS, 1);
        this.drawBoard();
    }

    onPickMove() { this.drawBoard(); }
    onPicked(d) {
        this.dartsLeft = d.darts;
        this.level = this.diffIdx + 1;
        this.flash(d.name + (d.doubleOut ? '  -  DOUBLE OUT' : '  -  straight out'), 2.6);
        this.drawBoard();
    }

    /* ---------------- scene ---------------- */
    buildScene() {
        const s = this.scene;
        s.background = new THREE.Color(0x06090f);
        lightRig(s, { key: 0.75, amb: 0.42, kx: 0.6, ky: 2.8, kz: 1.4 });

        // the board's own downlight, as a real setup has
        const lamp = new THREE.SpotLight(0xfff4e0, 42, 4.2, 0.7, 0.4, 1.6);
        lamp.position.set(0, DB.Y + 1.0, DB.Z + 0.75);
        lamp.target.position.set(0, DB.Y, DB.Z);
        s.add(lamp); s.add(lamp.target);

        // ---- room shell: dark-walnut vertical-slat pub wall, warm hardwood floor, LED halo & oche
        const pubWallTex = canvasPanel(512, 256, (ctx, w, h) => {
            ctx.fillStyle = '#18101e'; ctx.fillRect(0, 0, w, h);
            for (let x = 0; x < w; x += 16) {
                ctx.fillStyle = x % 32 ? '#211526' : '#140d19';
                ctx.fillRect(x, 0, 14, h);
                ctx.fillStyle = 'rgba(0,0,0,0.35)';
                ctx.fillRect(x + 14, 0, 2, h);
            }
            const rg = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.48, 160);
            rg.addColorStop(0, 'rgba(255,214,140,0.16)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
        });
        pubWallTex.tex.anisotropy = 4;
        mesh(new THREE.PlaneGeometry(7, 3.4),
            new THREE.MeshStandardMaterial({ map: pubWallTex.tex, roughness: 0.85, metalness: 0.05 }),
            0, 1.7, DB.Z - 0.08, s);
        boxM(4.2, 0.022, 0.022, M.glow(0x00f3ff, 1.4), 0, 2.72, DB.Z - 0.06, s);
        boxM(4.2, 0.022, 0.022, M.glow(0xff00a0, 1.2), 0, 0.58, DB.Z - 0.06, s);
        const floor = mesh(new THREE.PlaneGeometry(9, 9), M.std(0x16111c, 0.82, 0.04), 0, 0, -1, s);
        floor.rotation.x = -Math.PI / 2;
        // Dark rubber tournament oche mat + illuminated throw line
        boxM(0.86, 0.008, 2.52, M.std(0x11131a, 0.92, 0.04), 0, 0.004, -1.18, s);
        boxM(1.5, 0.035, 0.08, M.glow(0xfff01f, 1.4), 0, 0.018, 0.06, s);
        // Hinged luxury walnut pub dartboard cabinet with OPEN wing doors + chalk slates + brass hinges!
        const dWoodTex = makeWoodTex('#452312', 'rgba(18,7,2,0.34)', 'rgba(155,88,42,0.16)');
        const cabWood = M.phys(0xffffff, 0.42, 0.05, 0.42, 0.22, 0.9);
        cabWood.map = dWoodTex;
        const slateMat = M.std(0x13221c, 0.92, 0.02);
        boxM(0.68, 0.72, 0.055, cabWood, 0, DB.Y, DB.Z - 0.038, s);
        for (const sx of [-1, 1]) {
            boxM(0.038, 0.74, 0.085, cabWood, sx * 0.355, DB.Y, DB.Z - 0.022, s);
            // Open hinged wing door angled subtly outward with chalk slate inset
            const wing = new THREE.Group();
            wing.position.set(sx * 0.374, DB.Y, DB.Z + 0.015);
            wing.rotation.y = sx * -0.45;
            s.add(wing);
            boxM(0.30, 0.70, 0.022, cabWood, sx * 0.15, 0, 0, wing);
            const chalkTex = canvasPanel(128, 256, (ctx, w, h) => {
                ctx.fillStyle = '#12241d'; ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
                ctx.strokeRect(8, 8, w - 16, h - 16);
                ctx.fillStyle = 'rgba(248,250,242,0.85)'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center';
                ctx.fillText(sx < 0 ? 'CRICKET' : '301 OUT', w / 2, 34);
                ctx.font = 'bold 16px monospace'; ctx.fillStyle = 'rgba(180,255,210,0.68)';
                (sx < 0 ? ['20','19','18','17','16','15','BULL'] : ['T20=60','D20=40','BULL=50','170 MAX','CHECK','OUTS']).forEach((ln, li) => {
                    ctx.fillText(ln, w / 2, 68 + li * 26);
                });
            }).tex;
            mesh(new THREE.PlaneGeometry(0.24, 0.60),
                new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.92, metalness: 0.0 }),
                sx * 0.15, 0, 0.012, wing);
            // Brass hinges
            for (const hy of [-0.24, 0.24]) boxM(0.022, 0.044, 0.028, M.metal(0xdab640, 0.22), 0, hy, 0.008, wing);
            const sconce = sphM(0.034, M.glow(0xffdfa0, 2.0), sx * 0.48, DB.Y + 0.30, DB.Z - 0.015, s, 14);
            sconce.scale.set(1, 1.3, 0.8);
            cylM(0.010, 0.014, 0.075, 10, M.metal(0xd4af37, 0.22), sx * 0.48, DB.Y + 0.24, DB.Z - 0.025, s);
        }
        boxM(0.75, 0.042, 0.092, cabWood, 0, DB.Y + 0.375, DB.Z - 0.018, s);
        boxM(0.75, 0.042, 0.092, cabWood, 0, DB.Y - 0.375, DB.Z - 0.018, s);
        // Brass corner brackets + vertical neon accent strips + chalk shelf rail under the cabinet
        for (const sx of [-1, 1]) {
            boxM(0.010, 0.66, 0.012, M.glow(sx < 0 ? 0x00f3ff : 0xff00a0, 1.45), sx * 0.332, DB.Y, DB.Z + 0.018, s);
            for (const sy of [-1, 1]) {
                boxM(0.055, 0.018, 0.098, M.metal(0xd4af37), sx * 0.352, DB.Y + sy * 0.372, DB.Z - 0.018, s);
            }
        }
        boxM(0.70, 0.018, 0.045, M.std(0x28160c, 0.65, 0.08), 0, DB.Y - 0.402, DB.Z + 0.025, s);
        // Pro tournament overhead bristle-board light ring halo
        mesh(new THREE.TorusGeometry(DB.R_BOARD + 0.16, 0.012, 10, 56),
            M.glow(0xfff5db, 1.65), 0, DB.Y, DB.Z + 0.14, s);

        // ---- surround and board + 4 brass number-ring mounting clips
        const surround = cylM(DB.R_BOARD + 0.055, DB.R_BOARD + 0.055, 0.035, 48,
            M.std(0x14181f, 0.68, 0.10), 0, DB.Y, DB.Z - 0.004, s);
        surround.rotation.x = Math.PI / 2;
        for (let ci = 0; ci < 4; ci++) {
            const ca = ci * Math.PI / 2 + Math.PI / 4;
            const cr = DB.R_BOARD + 0.010;
            const clip = boxM(0.022, 0.010, 0.014, M.metal(0xe2b24e), Math.cos(ca) * cr, DB.Y + Math.sin(ca) * cr, DB.Z + 0.018, s);
            clip.rotation.z = ca;
        }

        const face = canvasPanel(1024, 1024, (ctx, w, h) => this.paintBoard(ctx, w, h));
        face.tex.anisotropy = 4;
        const sisalBump = canvasPanel(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 9000; i++) {
                const a = (i * 2.3999) % (Math.PI * 2), r = Math.sqrt(i / 9000) * 240;
                ctx.fillStyle = i % 2 ? '#b8b8b8' : '#4a4a4a';
                ctx.fillRect(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 2, 2);
            }
        }).tex;
        this.boardFace = mesh(new THREE.PlaneGeometry(DB.R_BOARD * 2, DB.R_BOARD * 2),
            new THREE.MeshStandardMaterial({
                map: face.tex, bumpMap: sisalBump, bumpScale: 0.0055, roughness: 0.82, metalness: 0.03
            }),
            0, DB.Y, DB.Z + 0.016, s);

        // the wire spider, in front of the face, so the board has depth
        const wire = M.metal(0xd8dee8);
        for (let k = 0; k < 20; k++) {
            const a = (90 - (k * 18 + 9)) * Math.PI / 180;
            const bar = boxM(DB.R_DBL_OUT - DB.R_OUTER, 0.0016, 0.0016, wire,
                Math.cos(a) * (DB.R_OUTER + (DB.R_DBL_OUT - DB.R_OUTER) / 2),
                DB.Y + Math.sin(a) * (DB.R_OUTER + (DB.R_DBL_OUT - DB.R_OUTER) / 2),
                DB.Z + 0.019, s);
            bar.rotation.z = a;
        }
        for (const r of [DB.R_OUTER, DB.R_TREB_IN, DB.R_TREB_OUT, DB.R_DBL_IN, DB.R_DBL_OUT]) {
            mesh(new THREE.TorusGeometry(r, 0.0013, 6, 64), wire, 0, DB.Y, DB.Z + 0.019, s);
        }

        // the LED ring the prop in the room wears; it lights on a scoring hit
        this.led = mesh(new THREE.TorusGeometry(DB.R_BOARD + 0.055, 0.009, 8, 56),
            M.glow(0x39ff14, 0.35), 0, DB.Y, DB.Z + 0.004, s);

        // ---- the dart in hand
        this.dart = this.makeDart();
        this.scene.add(this.dart);

        // ---- the reticle: a ring sitting on the board plane where you are aiming
        this.reticle = mesh(new THREE.TorusGeometry(0.019, 0.0028, 6, 20),
            M.glow(0x00f3ff, 2.6), 0, DB.Y, DB.Z + 0.028, s);
        this.reticleDot = sphM(0.0042, M.glow(0xff00a0, 2.8), 0, DB.Y, DB.Z + 0.030, s, 8);

        // ---- scoreboard beside the board, the way a pub board has one
        const sb = canvasPanel(512, 384);
        this.sb = sb;
        mesh(new THREE.PlaneGeometry(0.68, 0.51),
            new THREE.MeshStandardMaterial({
                map: sb.tex, emissiveMap: sb.tex, emissive: 0xffffff,
                emissiveIntensity: 1.3, roughness: 0.3, metalness: 0
            }), 0.80, DB.Y + 0.04, DB.Z - 0.05, s);
        this.drawBoard();
    }

    paintBoard(ctx, w, h) {
        const cx = w / 2, cy = h / 2;
        const S = (w / 2) / DB.R_BOARD;             // metres -> pixels
        ctx.fillStyle = '#0b0d11'; ctx.fillRect(0, 0, w, h);
        // number ring backing
        ctx.beginPath(); ctx.arc(cx, cy, DB.R_BOARD * S, 0, Math.PI * 2);
        ctx.fillStyle = '#15181d'; ctx.fill();

        const BLACK = '#17191c', CREAM = '#e4d7b4', RED = '#c6202a', GREEN = '#15803d';
        const wedge = (r0, r1, k, colour) => {
            const a0 = -(90 - (k * 18 - 9)) * Math.PI / 180;
            const a1 = -(90 - (k * 18 + 9)) * Math.PI / 180;
            ctx.beginPath();
            ctx.arc(cx, cy, r1 * S, a0, a1, true);
            ctx.arc(cx, cy, r0 * S, a1, a0, false);
            ctx.closePath();
            ctx.fillStyle = colour; ctx.fill();
        };
        for (let k = 0; k < 20; k++) {
            const dark = k % 2 === 0;
            wedge(DB.R_OUTER, DB.R_TREB_IN, k, dark ? BLACK : CREAM);
            wedge(DB.R_TREB_IN, DB.R_TREB_OUT, k, dark ? RED : GREEN);
            wedge(DB.R_TREB_OUT, DB.R_DBL_IN, k, dark ? BLACK : CREAM);
            wedge(DB.R_DBL_IN, DB.R_DBL_OUT, k, dark ? RED : GREEN);
        }
        // bulls + subtle metallic bullseye ring highlights
        ctx.beginPath(); ctx.arc(cx, cy, DB.R_OUTER * S, 0, Math.PI * 2);
        ctx.fillStyle = GREEN; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, DB.R_BULL * S, 0, Math.PI * 2);
        ctx.fillStyle = RED; ctx.fill();
        ctx.strokeStyle = 'rgba(255,235,190,0.35)'; ctx.lineWidth = 2; ctx.stroke();
        // Realistic radial sisal bristle fiber streaks across the playing face
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, DB.R_DBL_OUT * S, 0, Math.PI * 2); ctx.clip();
        for (let i = 0; i < 420; i++) {
            const ang = (i / 420) * Math.PI * 2;
            const r0 = (16 + ((i * 37) % 140));
            const r1 = r0 + 36 + (i % 5) * 14;
            ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.055)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
            ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
            ctx.stroke();
        }
        ctx.restore();
        // Outer soft vignette ring along the number track
        ctx.beginPath(); ctx.arc(cx, cy, DB.R_DBL_OUT * S + 4, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(226,178,78,0.42)'; ctx.lineWidth = 3; ctx.stroke();

        // the numbers round the outside
        ctx.fillStyle = '#f4f1e6';
        ctx.font = 'bold ' + Math.round(S * 0.034) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const rn = (DB.R_DBL_OUT + DB.R_BOARD) / 2;
        for (let k = 0; k < 20; k++) {
            const a = (90 - k * 18) * Math.PI / 180;
            ctx.fillText(String(SECTORS[k]), cx + Math.cos(a) * rn * S, cy - Math.sin(a) * rn * S);
        }
    }

    makeDart() {
        const g = new THREE.Group();
        const tip = cylM(0.0004, 0.0017, 0.030, 10, M.metal(0xdbe4f0), 0, 0, 0.015, g);
        tip.rotation.x = Math.PI / 2;
        const barrel = cylM(0.0040, 0.0036, 0.048, 12, M.metal(0x3a4250), 0, 0, 0.054, g);
        barrel.rotation.x = Math.PI / 2;
        // Knurled tungsten grip bands + glowing accent collar
        for (const bz of [0.040, 0.050, 0.060, 0.070]) {
            const band = mesh(new THREE.TorusGeometry(0.0039, 0.0007, 6, 12),
                bz === 0.050 ? M.glow(0x00f3ff, 1.8) : M.metal(0xc9a227), 0, 0, bz, g);
            band.rotation.x = 0;
        }
        const shaft = cylM(0.0018, 0.0018, 0.034, 8, M.std(0x11141a, 0.45, 0.35), 0, 0, 0.095, g);
        shaft.rotation.x = Math.PI / 2;
        const flightShape = new THREE.Shape();
        flightShape.moveTo(-0.012, -0.014);
        flightShape.lineTo(0.012, -0.014);
        flightShape.lineTo(0.016, 0.005);
        flightShape.lineTo(0.002, 0.015);
        flightShape.lineTo(-0.002, 0.015);
        flightShape.lineTo(-0.016, 0.005);
        flightShape.closePath();
        const flightGeo = new THREE.ShapeGeometry(flightShape);
        flightGeo.rotateX(Math.PI / 2);
        for (let i = 0; i < 2; i++) {
            const fl = mesh(flightGeo,
                THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial({
                    color: i ? 0x39ff14 : 0x00f3ff, emissive: i ? 0x15803d : 0x0369a1,
                    emissiveIntensity: 0.42, roughness: 0.22, clearcoat: 0.8, transparent: true, opacity: 0.90,
                    side: THREE.DoubleSide
                }) : new THREE.MeshStandardMaterial({
                    color: i ? 0x39ff14 : 0x00f3ff, emissive: i ? 0x15803d : 0x0369a1,
                    emissiveIntensity: 0.35, roughness: 0.42, side: THREE.DoubleSide
                }), 0, 0, 0.123, g);
            fl.rotation.z = i * Math.PI / 2;
        }
        return g;
    }

    drawBoard() {
        if (!this.diffs) return;         // buildScene paints once before the gate
        const { ctx, tex } = this.sb;
        const w = 512, h = 384;
        ctx.fillStyle = '#04070d'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#1d3a52'; ctx.lineWidth = 5; ctx.strokeRect(7, 7, w - 14, h - 14);

        if (this.picking) {
            const d = this.diff;
            ctx.font = 'bold 24px monospace'; ctx.fillStyle = '#39ff14';
            ctx.fillText('301  ·  PICK A GAME', 22, 44);
            ctx.font = 'bold 34px monospace'; ctx.fillStyle = '#ffe14d';
            ctx.fillText('◀  ' + d.name + '  ▶', 22, 92);
            ctx.font = '16px monospace'; ctx.fillStyle = '#cfe9ff';
            wrapText(ctx, d.blurb, 22, 120, w - 44, 21);
            ctx.font = '15px monospace'; ctx.fillStyle = '#7fa8c4';
            const rules = [
                'Everyone starts on 301.',
                'Three darts a turn. Each one comes off your total.',
                'Finish EXACTLY on zero.',
                d.doubleOut ? 'The last dart must be a double or the bull.'
                            : 'Any bed may finish it.',
                'Go below zero' + (d.doubleOut ? ', or to one,' : '') + ' and the turn busts:',
                'the score goes back to where the turn began.',
                d.darts + ' darts in all. Run out and the game is over.'
            ];
            rules.forEach((r, i) => ctx.fillText('· ' + r, 22, 190 + i * 22));
            ctx.fillStyle = '#39ff14'; ctx.font = 'bold 16px monospace';
            ctx.fillText('SPACE / ENTER / tap to step to the oche', 22, 362);
            tex.needsUpdate = true;
            return;
        }

        ctx.font = 'bold 24px monospace'; ctx.fillStyle = '#39ff14';
        ctx.fillText('301  ·  ' + this.diff.name +
                     (this.diff.doubleOut ? '  ·  DOUBLE OUT' : ''), 22, 44);
        ctx.font = 'bold 110px monospace'; ctx.fillStyle = '#ffffff';
        ctx.fillText(String(this.remaining), 22, 150);
        ctx.font = '21px monospace'; ctx.fillStyle = '#9fe8ff';
        ctx.fillText('ROUND ' + this.round + '    DART ' + (this.inRound + 1) + '/3', 22, 192);
        ctx.fillText('DARTS LEFT  ' + this.dartsLeft, 22, 220);
        ctx.font = 'bold 26px monospace';
        ctx.fillStyle = this.lastHit ? '#ffe14d' : '#4a6478';
        ctx.fillText(this.lastHit
            ? (this.lastHit.ring + '  ' + (this.lastHit.sector || '') + '  =  ' + this.lastHit.value)
            : 'throw to start', 22, 262);
        ctx.font = '19px monospace'; ctx.fillStyle = '#7fa8c4';
        ctx.fillText('this turn: ' + (this.turnLog.length ? this.turnLog.join('  ') : '-'), 22, 300);
        ctx.fillStyle = '#5f7f96';
        ctx.fillText(this.checkoutHint(), 22, 330);
        tex.needsUpdate = true;
    }

    /* What is actually left to do, spelled out. Under double-out a total of
       one cannot be finished at all, and that is worth saying before a player
       throws themselves into it. */
    checkoutHint() {
        const dbl = this.diff.doubleOut;
        if (this.remaining === 1 && dbl) return 'one left - every dart busts now';
        if (!dbl) return this.remaining <= 60 ? ('needs ' + this.remaining + ' exactly') : 'keep the big beds';
        if (this.remaining <= 40 && this.remaining % 2 === 0) return 'double ' + (this.remaining / 2) + ' finishes it';
        if (this.remaining === 50) return 'the bull finishes it';
        if (this.remaining <= 40) return 'odd - leave yourself an even number';
        return this.remaining <= 100 ? 'set up a double' : 'keep the big beds';
    }

    /* ---------------- throwing ---------------- */
    tick(dt, input) {
        if (this.picking) {
            this.pickTick(input);
            this.reticle.visible = false; this.reticleDot.visible = false;
            this.updateCamera(dt);
            return;
        }
        const sway = this.swayNow();

        if (!this.flight) {
            if (input) {
                const ax = input.axisX(), ay = input.axisY();
                if (ax) this.aimX = clamp(this.aimX + ax * dt * 0.115, -DB.R_BOARD, DB.R_BOARD);
                if (ay) this.aimY = clamp(this.aimY + ay * dt * 0.115, -DB.R_BOARD, DB.R_BOARD);
                if (input.pointer) {
                    if (input.pointer.dx) this.aimX = clamp(this.aimX + input.pointer.dx * 0.60, -DB.R_BOARD, DB.R_BOARD);
                    if (input.pointer.dy) this.aimY = clamp(this.aimY - input.pointer.dy * 0.60, -DB.R_BOARD, DB.R_BOARD);
                }
                const held = this.fireHeld(input);
                if (held) {
                    if (!this.charging) { this.charging = true; this.holdT = 0; this.tapHold = false; }
                } else if (this.charging && !this.tapHold) {
                    this.charging = false;
                    this.throwDart(sway);
                }
                /* Touch and mouse: tap to pick the dart up, tap to let it go.
                   The old build threw at a FIXED 0.55 on any tap, which is a
                   comfortable pace - a tap was a free, repeatable throw. */
                if (input.pointer && input.pointer.clicked) {
                    if (this.charging) { this.charging = false; this.throwDart(sway); }
                    else { this.charging = true; this.holdT = 0; this.tapHold = true; }
                }
                if (this.charging) {
                    this.holdT += dt;
                    this.power = this.meterAt(this.holdT);
                    this.steady = this.steadyAt(this.holdT);
                } else {
                    this.steady = Math.max(0, this.steady - dt * 1.4);
                }
            }
            // dart held, just off the aim line
            this.dart.position.set(DB.HAND.x, DB.HAND.y + Math.sin(this.t * 2.1) * 0.006, DB.HAND.z);
            this.dart.rotation.set(-0.30, 0.22, 0);
        } else {
            this.flyDart(dt);
        }

        // reticle sits on the board plane where the dart is pointed
        this.reticle.position.set(this.aimX + sway.x, DB.Y + this.aimY + sway.y, DB.Z + 0.028);
        this.reticleDot.position.set(this.aimX + sway.x, DB.Y + this.aimY + sway.y, DB.Z + 0.030);
        const vis = !this.flight;
        this.reticle.visible = vis; this.reticleDot.visible = vis;
        this.reticle.scale.setScalar(1 + (1 - this.steady) * 0.9);

        // the LED ring fades back down after a hit
        const li = this.led.material.emissiveIntensity;
        if (li > 0.35) this.led.material.emissiveIntensity = Math.max(0.35, li - dt * 2.2);

        this.updateCamera(dt);
        if (Math.floor(this.t * 5) !== this._boardAt) { this._boardAt = Math.floor(this.t * 5); this.drawBoard(); }
    }

    swayNow() {
        const amp = (this.diff ? this.diff.sway : 0.029) * (1 - this.steady * 0.78);
        return {
            x: Math.sin(this.t * 1.9) * amp + Math.sin(this.t * 4.3) * amp * 0.35,
            y: Math.cos(this.t * 2.4) * amp + Math.cos(this.t * 5.1) * amp * 0.30
        };
    }

    /* The power bar sweeps up and back down, so a throw has to be released on
       a chosen pace rather than wound to the top and let go. */
    meterAt(tt) {
        const u = (tt * this.diff.meter) % 1;
        return u < 0.5 ? u * 2 : (1 - u) * 2;
    }

    /* How settled the hand is after holding for tt seconds: it comes up over
       the first three quarters of a second, sits in a window, and then goes
       again, because nobody holds a dart up indefinitely. Holding used to be
       free - more power AND less shake, forever - so there was no throw to
       time and the right play was always to wait. */
    steadyAt(tt) {
        const hold = this.diff.settle;
        if (tt < 0.75) return clamp(tt / 0.75, 0, 1);
        if (tt < hold) return 1;
        return clamp(1 - (tt - hold) / 0.85, 0, 1);
    }

    /* The pace that throws truest. Away from it the dart scatters - a lob and
       a heave are both harder to put where you meant. */
    paceError() {
        const p = this.power;
        return clamp(Math.abs(p - 0.62) / 0.38, 0, 1);
    }

    throwDart(sway) {
        if (this.power < 0.05) { this.power = 0; this.tapHold = false; return; }
        if (this.dartsLeft <= 0) return;

        /* Where it actually lands: the aim, the sway at the instant of release,
           and a spread set by how settled the hand was and how far off an easy
           pace the throw was. Nothing snaps to a ring. Both terms are things
           the player controls, which is the difference between a hard game and
           an unfair one. */
        const d = this.diff;
        const spread = d.spread * (1 - this.steady * 0.62) * (1 + this.paceError() * 1.5)
                     + d.spread * 0.22;
        const tx = this.aimX + sway.x + (Math.random() - 0.5) * spread * 2;
        const ty = this.aimY + sway.y + (Math.random() - 0.5) * spread * 2;

        const target = new THREE.Vector3(tx, DB.Y + ty, DB.Z + 0.018);
        const hand = DB.HAND.clone();
        const speed = 7.2 + this.power * 6.0;
        const T = hand.distanceTo(target) / speed;
        const v = target.clone().sub(hand).divideScalar(T);
        v.y += 0.5 * DB.G * T;                     // so gravity brings it to the target

        this.dart.position.copy(hand);
        this.flight = { v, t: 0, target: target.clone() };
        this.power = 0;
        this.holdT = 0;
        this.tapHold = false;
        this.steady = 0;
        this.thrown++;
        sfx('laser');
    }

    flyDart(dt) {
        const f = this.flight;
        const steps = 4, h = dt / steps;
        for (let i = 0; i < steps; i++) {
            const prevZ = this.dart.position.z;
            f.v.y -= DB.G * h;
            this.dart.position.addScaledVector(f.v, h);
            f.t += h;
            if (this.dart.position.z <= DB.Z + 0.018 && prevZ > DB.Z + 0.018) {
                this.impact();
                return;
            }
            if (f.t > 2.0) { this.impact(); return; }
        }
        // point the dart along its own flight
        const d = f.v.clone().normalize();
        this.dart.lookAt(this.dart.position.clone().sub(d));
    }

    impact() {
        const p = this.dart.position;
        const x = p.x, y = p.y - DB.Y;
        const hit = scoreDartPoint(x, y);
        this.lastHit = hit;
        this.dartsLeft--;
        this.inRound++;

        /* A dart that misses the board does not hang in mid-air: it drops to
           the floor at the foot of the wall, which is the clearest feedback
           there is that the throw went nowhere near. */
        const offBoard = Math.hypot(x, y) > DB.R_BOARD;
        const stuck = this.makeDart();
        if (offBoard) {
            stuck.position.set(clamp(x, -1.4, 1.4), 0.03, DB.Z + 0.22);
            stuck.rotation.set(-1.45, Math.random() * 6.28, 0);
        } else {
            stuck.position.set(x, DB.Y + y, DB.Z + 0.020);
            stuck.rotation.set(-0.16 + (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.14, Math.random() * 6.28);
        }
        this.scene.add(stuck);
        this.landed.push(stuck);

        /* A bright pip exactly where the point went in, so a near miss on a
           treble reads as a near miss and not simply as a smaller number. */
        if (!offBoard) {
            if (!this.markers) this.markers = [];
            const pip = sphM(0.0042, M.glow(hit.value > 0 ? 0x39ff14 : 0xff5fa2, 3.0),
                             x, DB.Y + y, DB.Z + 0.026, this.scene, 8);
            this.markers.push(pip);
            this.landed.push(pip);
        }

        this.flight = null;
        this.dart.position.copy(DB.HAND);

        if (hit.value > 0) {
            this.led.material.emissiveIntensity = 3.2;
            sfx('coin');
        } else {
            sfx('hurt');
        }

        /* ---- 301.

           Three darts a turn, each one off the total, and the game is won by
           landing on exactly zero - never by piling up a big score. Under
           double-out the last dart has to be a double or the bull, and a
           total of one cannot be finished at all, so it busts. A bust puts
           the score back to where the turn began and ends the turn, which is
           what makes the last hundred the hard part. */
        const dbl = this.diff.doubleOut;
        const after = this.remaining - hit.value;
        const finisher = !dbl || hit.ring === 'DOUBLE' || hit.ring === 'BULL';
        const label = hit.ring + (hit.sector && hit.ring !== 'BULL' && hit.ring !== 'OUTER'
                                  ? ' ' + hit.sector : '') + '  ' + hit.value;
        this.turnLog.push(hit.value > 0 ? (hit.ring[0] + (hit.sector || '')) : 'miss');

        let bust = null;
        if (after === 0 && !finisher) bust = 'NOT A DOUBLE';
        else if (after < 0) bust = 'TOO MANY';
        else if (after === 1 && dbl) bust = 'LEFT ON ONE';

        if (after === 0 && finisher) {
            this.remaining = 0;
            /* Scored on the finish, and on how few darts it took. A session
               that never checks out cannot out-score one that did, however
               many treble twenties went in on the way. */
            this.score = 400 + this.dartsLeft * 14 + this.diffIdx * 120;
            this.flash('CHECKOUT!  ' + label, 3);
            this.resultLine = this.diff.name + ': checked out 301 in ' + this.thrown +
                              ' darts' + (dbl ? ' on ' + label.trim() : '') + '.';
            this.finish(true);
            return;
        }

        if (bust) {
            this.flash('BUST - ' + bust, 1.9);
            sfx('explode');
            this.dartsLeft -= (3 - this.inRound);       // the rest of the turn is gone
            this.remaining = this.roundStart;
            this.inRound = 3;
            this.turnLog.push('BUST');
        } else {
            this.remaining = after;
            if (hit.value > 0) this.flash(label, 1.1);
            else this.flash('OFF THE BOARD', 1.1);
        }

        if (this.inRound >= 3) {
            this.inRound = 0;
            this.round++;
            this.roundStart = this.remaining;
            this.turnLog = [];
            this.clearBoard();
        }
        this.level = this.diffIdx + 1;

        if (this.dartsLeft <= 0) {
            /* Not a win, and the score says so: a part-finished leg is worth
               a fraction of a checkout, never more. */
            this.score = Math.round((DB.START - this.remaining) * 0.35);
            this.resultLine = this.diff.name + ': out of darts on ' + this.remaining +
                              ' after ' + this.thrown + ' throws.';
            this.finish(false);
        }
        this.drawBoard();
    }

    clearBoard() {
        for (const d of this.landed) { this.scene.remove(d); }
        this.landed = [];
    }

    updateCamera(dt) {
        /* Stood at the oche. The camera drifts a little with the aim so the
           board is read from where the dart is pointed. */
        if (!this._camWant) this._camWant = new THREE.Vector3();
        this._camWant.set(this.aimX * 0.30, DB.Y + 0.02 + this.aimY * 0.20, 0.46);
        if (!this._camInit) { this.camera.position.copy(this._camWant); this._camInit = true; }
        else this.camera.position.lerp(this._camWant, clamp(dt * 3.4, 0, 1));
        this.camera.lookAt(this.aimX * 0.6, DB.Y + this.aimY * 0.6, DB.Z);
    }

    hud() {
        if (this.picking) {
            const d = this.diff;
            return {
                GAME: '◀  ' + d.name + '  ▶',
                THIS_ONE: d.blurb,
                START_ON: '301. Three darts a turn, each one off your total.',
                TO_WIN: d.doubleOut ? 'land exactly on zero with a double or the bull.'
                                    : 'land exactly on zero.',
                BUST: 'go under zero' + (d.doubleOut ? ', or leave one,' : '') +
                      ' and the turn resets to where it began.',
                DARTS: d.darts + ' in all',
                START: 'SPACE / ENTER / tap'
            };
        }
        return {
            LEFT: this.remaining,
            NEEDS: this.checkoutHint(),
            ROUND: this.round,
            DART: (this.inRound + 1) + '/3',
            DARTS: this.dartsLeft,
            LAST: this.lastHit ? (this.lastHit.ring + ' ' + this.lastHit.value) : '-',
            HAND: this.flight ? '-' : (this.steady > 0.85 ? 'settled'
                                     : (this.charging ? 'settling' : 'drifting')),
            POWER: this.flight ? 'in flight'
                 : (this.charging ? Math.round(this.power * 100) + '%  ' +
                                    (this.tapHold ? '(tap to throw)' : '(release)')
                                  : 'hold SPACE / tap')
        };
    }
}

/* ==================================================================
   4. CYBERCRITTERS: FELLOWSHIP OF THE PAW (ULTRA-DETAILED 3D PINBALL)

   Inspired by the iconic Stern Lord of the Rings pinball layout,
   reimagined in full CyberCritters neon-cyberpunk detail:
     • Sculpted Cyber-Core Ring (One Ring) magnet capture & orbit arch
     • Motorized Swinging Cyber-Hydra Boss Toy (Balrog) guarding the ramp
     • Right-Side Cyber-Blade Lock Ramp (Anduril) with 3 glowing Lock Orbs
     • Upper-Left Elevated Packet-Path Mini-Ramp (Paths of the Dead) with
       3D chrome wireform habitrail returning balls directly to the inlane
     • Twin Citadel Towers: Zero-Day Spire with scanning Eye + Paw Bastion
     • Lower-Playfield Fellowship Ring Wheel (9 mode inserts) + 6-Critter
       Squad Medallion Arc (IGGY, BLIZZARD, GETTY, HAMSTER, BRAM, SPIKE)
     • 3 Multi-Tier Cyber-Paw Pop Bumpers, Acrylic Slingshots, 3 Sinking
       Drop Targets, A-B-C Top Rollovers, Left Orbit Spinner, Skill Shot
     • Side Cabinet Flipper Buttons, Glass Sheen, Particle Sparks, 3D
       Backbox with Iggy-Byte Boston Terrier Backglass, Twin Speakers &
       Live Animated Amber/RGB Dot-Matrix Display (DMD)
     • 3 Camera Modes (Player, Close-Up, Dynamic Follow) + L/C/R Nudge
   ================================================================== */
const PB = {
    W: 1.16, L: 2.20,
    HW: 0.58, HL: 1.10,
    LANE_X: 0.43,
    BALL_R: 0.031,
    GRAV: 2.22,
    FLIP_Y: 0.82,
    L_PIV: { x: -0.315, z: 0.82 },
    R_PIV: { x:  0.165, z: 0.82 },
    FLIP_LEN: 0.205,
    FLIP_R: 0.022,
    SLOPE: 0.148
};

const PB_BUMPERS = [
    { x:  0.20,  z: -0.65, r: 0.055, col: 0xff00a0, pts: 200, tag: 'FIREWALL POP' },
    { x:  0.285, z: -0.45, r: 0.055, col: 0x00f3ff, pts: 200, tag: 'PACKET POP' },
    { x:  0.155, z: -0.28, r: 0.055, col: 0x39ff14, pts: 250, tag: 'KERNEL POP' }
];

const PB_SLINGS = [
    { x1: -0.46, z1: 0.36, x2: -0.28, z2: 0.65, nx:  0.86, nz: -0.51, col: 0xff00a0 },
    { x1:  0.38, z1: 0.36, x2:  0.20, z2: 0.65, nx: -0.86, nz: -0.51, col: 0x00f3ff }
];

const PB_TARGETS = [
    { x: -0.52, z: -0.02, col: 0x39ff14 },
    { x: -0.52, z:  0.13, col: 0xfacc15 },
    { x: -0.52, z:  0.28, col: 0xff00a0 }
];

const PB_LANES = [
    { ch: 'P', x: -0.24, z: -0.88 },
    { ch: 'A', x: -0.06, z: -0.88 },
    { ch: 'W', x:  0.12, z: -0.88 }
];

const PB_SQUAD = [
    { id: 'IGGY',     col: 0xff2bb5 },
    { id: 'BLIZZ',    col: 0x38bdf8 },
    { id: 'GETTY',    col: 0xfb923c },
    { id: 'HAMSTER',  col: 0x39ff14 },
    { id: 'BRAM',     col: 0xfacc15 },
    { id: 'SPIKE',    col: 0xa855f7 }
];

const PB_MODES = [
    'PHISHING SIEGE', 'ZERO-DAY RUSH', 'PATCH FRENZY',
    'BOTNET AMBUSH', 'CIPHER LOCK', 'KERNEL OVERDRIVE',
    'FIREWALL BREACH', 'PACKET STORM', 'PAW VICTORY'
];

const PB_STANDUPS = [
    { ch: 'C', x: 0.385, z: -0.17, col: 0x00f3ff },
    { ch: 'R', x: 0.385, z: -0.08, col: 0xff00a0 },
    { ch: 'I', x: 0.385, z:  0.01, col: 0xfacc15 },
    { ch: 'T', x: 0.385, z:  0.10, col: 0x39ff14 }
];

const PB_UPPER_PIV = { x: 0.395, z: 0.23 };
const PB_UPPER_LEN = 0.145;
const PB_VAULT = { x: -0.355, z: 0.04 };

class Pinball3D extends Attraction {
    constructor() {
        super('pinball');
        this.ballsLeft = 3;
        this.mult = 1;
        this.combo = 0;
        this.comboT = 0;
        this.plunge = 0;
        this.plungeHeld = false;
        this.ballSaveT = 0;
        this.jackpotLit = false;
        this.multiballActive = false;
        this.nudgeCD = 0;
        this.tiltHeat = 0;
        this.tilted = false;
        this.shakeX = 0;
        this.shakeZ = 0;
        this.shakeT = 0;
        this.viewMode = 0; // 0: Full, 1: Pro Low, 2: Playfield, 3: Upper Toys, 4: DMD Zoom, 5: Follow
        this.camZoom = 1.0;
        this.dmdToggleReq = false;
        this.targets = PB_TARGETS.map((t) => ({ ...t, down: false, mesh: null }));
        this.lanes = PB_LANES.map((l) => ({ ...l, lit: false, cd: 0, mesh: null }));
        this.bumperFlash = PB_BUMPERS.map(() => 0);
        this.slingFlash = PB_SLINGS.map(() => 0);

        // Stern LOTR-inspired CyberCritters progressive mechanics
        this.ringProgress = 0;     // 0..3 -> Ring Magnet / Destroy Malware mode
        this.ringFlash = 0;
        this.ringHoldBall = null;
        this.ringHoldT = 0;
        this.ringCD = 0;

        this.bossHP = 3;           // Cyber-Hydra (Balrog) toy hits
        this.bossSwing = 0;        // current swing angle
        this.bossSwingTarget = 0;
        this.bossFlash = 0;
        this.bossCD = 0;
        this.bossDefeated = false;

        this.bladeLocks = 0;       // 0..3 locked orbs along Cyber-Blade ramp
        this.bladeCD = 0;
        this.rampCD = 0;           // left elevated Packet-Path ramp cooldown

        this.squadLit = PB_SQUAD.map((_, i) => i === 0); // IGGY starts lit
        this.wheelLit = PB_MODES.map((_, i) => i === 0);
        this.modeIdx = 0;
        this.skillShotOpen = false;
        this.skillShotT = 0;

        this.standups = PB_STANDUPS.map((s) => ({ ...s, lit: false, cd: 0, mesh: null, mat: null }));
        this.vaultBall = null;
        this.vaultHoldT = 0;
        this.vaultCD = 0;
        this.vaultAwards = 0;
        this.flasherBurst = 0;
        this.iggyCheerT = 0;
        this.spinnerAng = 0;
        this.spinnerVel = 0;
        this.spinnerCD = 0;
        this.leftFlip = { ang: 0.42, vel: 0, rest: 0.42, up: -0.52 };
        this.rightFlip = { ang: -0.42, vel: 0, rest: -0.42, up: 0.52 };
        this.upperFlip = { ang: -0.38, vel: 0, rest: -0.38, up: 0.52 };
        this.balls = [];
        this.sparks = [];
        this.shockwaves = [];
        this.plungerCoils = [];
        this.bossWings = [];
        this.bossLunge = 0;
        this.impactLightT = 0;
        this.lightshowT = 0;
        this.overdriveT = 0;
        this.novaLit = false;
        this.magnaCD = 0;
        this.magnaPulseT = 0;
        this.sideLedMats = [];
        this.rareCornerMats = [];
        this.underglowMat = null;
        this.overheadBarMat = null;
        this.saveLaserMat = null;
        this.dmdAnim = { text: 'HYPERNOVA', sub: 'FELLOWSHIP OF THE PAW', color: '#00f3ff', mode: 'attract', t: 0, dur: 4.5, prevColor: '#ff9f1c' };
        this.dmdDirty = true;
        this._dmdPaintT = 0;
        this._dmdShownScore = 0;
        this._dmdScoreFlash = 0;
        this._dmdLastScore = 0;
        this._dmdDotMask = null;
        this._dmdSeqIdx = 0;

        // ---- HIDDEN TARGETS, SECRET BUMPERS, TRAPDOOR, SWITCHES, RELICS & POP-UP CHARACTERS ----
        this.codyBankOpen = false;
        this.codyBank = [
            { ch: 'C', x: -0.45, z: -0.34, hit: false, cd: 0, mesh: null, mat: null },
            { ch: 'O', x: -0.45, z: -0.22, hit: false, cd: 0, mesh: null, mat: null },
            { ch: 'D', x:  0.35, z: -0.44, hit: false, cd: 0, mesh: null, mat: null },
            { ch: 'Y', x:  0.35, z: -0.32, hit: false, cd: 0, mesh: null, mat: null }
        ];
        this.secretBumpersOpen = false;
        this.secretBumpers = [
            { tag: 'COUCH POP',   x: -0.22, z: -0.68, r: 0.044, col: 0xf472b6, flash: 0, grp: null, mat: null },
            { tag: 'BISCUIT POP', x:  0.08, z: -0.66, r: 0.044, col: 0xfde047, flash: 0, grp: null, mat: null }
        ];
        this.starSwitches = [
            { x: -0.32, z: -0.58, lit: false, cd: 0, dip: 0, mesh: null, mat: null },
            { x:  0.115, z: -0.12, lit: false, cd: 0, dip: 0, mesh: null, mat: null },
            { x: -0.22, z:  0.42, lit: false, cd: 0, dip: 0, mesh: null, mat: null },
            { x:  0.14, z:  0.42, lit: false, cd: 0, dip: 0, mesh: null, mat: null },
            { x: -0.05, z:  0.72, lit: false, cd: 0, dip: 0, mesh: null, mat: null }
        ];
        this.trapdoor = { x: -0.355, z: 0.22, open: false, cd: 0, ball: null, holdT: 0, visits: 0, lid: null, rimMat: null };
        this.flipSeq = []; // tracks L / R codes
        this.lastNudgeT = -99;
        this.trifecta = { leftRampT: -99, bladeT: -99, done: false };
        this.discoT = 0;
        this.sorryModeT = 0;
        this.ufoFlyT = 0;
        this.rareCd = 0;
        this.rareHits = 0;
        this.rareActive = false;
        this.rareRampY = -0.18;
        this.rareHatchOpen = 0;
        this.rareHatch = null;
        this.rareRamp = null;
        this.rareRampChevrons = [];
        this.rareRampCurve = null;
        this.rareBeamMat = null;
        this.rareRingMat = null;
        this.popupModel = null; // { id, rarity, name, col, pts, multAdd, t, dur, hit, hitT, mesh, anim }
        this.popupStage = null;
        this.relicNodes = {};
        this.pbRelics = [
            { id: 'pb_collar_tag',     x: -0.44, z: -0.42, visible: false, got: false },
            { id: 'pb_pixel_bone',     x: -0.32, z: -0.28, visible: false, got: false },
            { id: 'pb_mini_couch',     x: -0.08, z:  0.18, visible: false, got: false },
            { id: 'pb_secret_quarter', x:  0.24, z:  0.05, visible: false, got: false },
            { id: 'pb_mystery_key',    x: -0.08, z:  0.34, visible: false, got: false },
            { id: 'pb_neon_star',      x:  0.02, z: -0.48, visible: false, got: false },
            { id: 'pb_golden_cup',     x: -0.04, z: -0.22, visible: false, got: false }
        ];
        this._camInit = false;
        this._camLook = new THREE.Vector3(0, 0.14, -0.22);
        this.camera.fov = 44;
        this.camera.updateProjectionMatrix();
        this.buildScene();
        this.spawnBallInLane(false);
    }

    buildScene() {
        this.scene.background = new THREE.Color(0x070609);
        this.scene.fog = new THREE.Fog(0x070609, 14, 38);
        lightRig(this.scene, { amb: 0.72, key: 1.62, kx: 0.9, ky: 4.9, kz: 2.9, rim: 2.5, rimD: 15 });

        // Warm halogen showroom overhead lights + subtle cool rim so walnut, brass & clearcoat GLEAM!
        const playSpot = new THREE.PointLight(0xffe6c0, 2.35, 6.8);
        playSpot.position.set(0, 1.62, 0.16);
        this.scene.add(playSpot);
        const flipSpot = new THREE.PointLight(0xfff0d6, 1.35, 3.8);
        flipSpot.position.set(0, 0.84, 1.10);
        this.scene.add(flipSpot);
        const giLeft = new THREE.PointLight(0xffb347, 0.85, 2.2);
        giLeft.position.set(-0.40, 0.22, 0.56);
        this.scene.add(giLeft);
        const giRight = new THREE.PointLight(0x38e8ff, 0.65, 2.1);
        giRight.position.set(0.32, 0.22, 0.56);
        this.scene.add(giRight);
        const ringLight = new THREE.PointLight(0xffbe38, 2.5, 2.8);
        ringLight.position.set(-0.04, 0.50, -0.46);
        this.scene.add(ringLight);
        this.ringLight = ringLight;

        // Sleek dark obsidian arcade showroom dome (high contrast so antique gold & emerald inserts POP!)
        if (!Pinball3D._pbSpaceTex) {
            const st = new THREE.TextureLoader().load('images/space-void.webp?v=1ff099280cdd');
            st.colorSpace = THREE.SRGBColorSpace;
            st.wrapS = THREE.RepeatWrapping;
            st.wrapT = THREE.ClampToEdgeWrapping;
            st.userData = { _cached: true };
            Pinball3D._pbSpaceTex = st;
        }
        const pbSpaceTex = Pinball3D._pbSpaceTex;
        this.pbSpaceDome = mesh(
            new THREE.SphereGeometry(18, 48, 28),
            new THREE.MeshBasicMaterial({ map: pbSpaceTex, color: 0x2c2838, transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }),
            0, 0, 0, this.scene
        );
        this.pbSpaceDome.renderOrder = -100;
        this.pbSpaceVeil = null;

        // Sloped cabinet root group
        const cab = new THREE.Group();
        cab.rotation.x = PB.SLOPE;
        this.scene.add(cab);
        this.cab = cab;

        // Stern 2003 Collector's Edition Material Palette: varnished espresso walnut, antique brass, forged steel, stained acrylic!
        const walnutTex = canvasPanel(512, 256, (cx, w, h) => {
            cx.fillStyle = '#1b0f0a'; cx.fillRect(0, 0, w, h);
            for (let y = 0; y < h; y += 2) {
                const wave = Math.sin(y * 0.11) * 10 + Math.sin(y * 0.037) * 6;
                cx.fillStyle = (y % 6 === 0) ? 'rgba(66,34,18,0.42)' : 'rgba(12,6,4,0.34)';
                cx.fillRect(0, y, w, 2);
                if (y % 14 === 0) {
                    cx.fillStyle = 'rgba(120,66,30,0.16)';
                    cx.fillRect((wave + w) % w, y, w * 0.7, 1.5);
                }
            }
        });
        walnutTex.tex.wrapS = walnutTex.tex.wrapT = THREE.RepeatWrapping;
        const bodyMat = new THREE.MeshStandardMaterial({ map: walnutTex.tex, roughness: 0.28, metalness: 0.14 });
        const trimPink = M.glow(0xffa928, 1.55);   // warm amber left accent rail
        const trimCyan = M.glow(0x1ee6c8, 1.55);   // cyber-emerald right accent rail
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b54c, roughness: 0.20, metalness: 0.94, emissive: 0x5c3800, emissiveIntensity: 0.28 });
        const brassDark = new THREE.MeshStandardMaterial({ color: 0x9f752b, roughness: 0.28, metalness: 0.90 });
        const chrome = new THREE.MeshStandardMaterial({ color: 0xeaf2fb, roughness: 0.08, metalness: 0.98 });
        const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1d1a1a, roughness: 0.34, metalness: 0.80 });
        const acrylicCyan = new THREE.MeshPhysicalMaterial({ color: 0x20e5d8, emissive: 0x008078, emissiveIntensity: 0.38, transparent: true, opacity: 0.50, roughness: 0.10, metalness: 0.08, clearcoat: 1.0 });
        const acrylicPink = new THREE.MeshPhysicalMaterial({ color: 0xffa630, emissive: 0xa85200, emissiveIntensity: 0.42, transparent: true, opacity: 0.52, roughness: 0.10, metalness: 0.08, clearcoat: 1.0 });

        // ---- STERN 2003 LOTR-INSPIRED COLLECTOR'S EDITION CABINET EXTERIOR ----
        const hullMat = new THREE.MeshStandardMaterial({ map: walnutTex.tex, color: 0xd8c3aa, roughness: 0.26, metalness: 0.16 });
        boxM(PB.W + 0.16, 0.28, PB.L + 0.18, hullMat, 0, -0.15, 0, cab);
        // Subtle warm amber floor underglow pool beneath the cabinet
        this.underglowMat = new THREE.MeshBasicMaterial({
            color: 0xffb347, transparent: true, opacity: 0.20,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        const ugPool = mesh(new THREE.PlaneGeometry(PB.W + 1.05, PB.L + 1.15), this.underglowMat, 0, -1.10, 0, cab);
        ugPool.rotation.x = -Math.PI / 2;
        for (const s of [-1, 1]) {
            boxM(0.014, 0.014, PB.L + 0.20, s < 0 ? trimPink : trimCyan, s * (PB.HW + 0.090), -0.295, 0, cab);
        }
        boxM(PB.W + 0.18, 0.014, 0.014, goldMat, 0, -0.295, PB.HL + 0.095, cab);

        const sideArt = canvasPanel(768, 192, (x, w, h) => {
            const g = x.createLinearGradient(0, 0, w, h);
            g.addColorStop(0, '#140c08'); g.addColorStop(0.5, '#0b221e'); g.addColorStop(1, '#1a0f07');
            x.fillStyle = g; x.fillRect(0, 0, w, h);
            // Ornate antique-gold border frame + filigree corner brackets
            x.strokeStyle = '#d9a441'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
            x.strokeStyle = 'rgba(230,181,76,0.45)'; x.lineWidth = 2; x.strokeRect(18, 18, w - 36, h - 36);
            // Subtle spun-gold ring watermark behind typography
            x.strokeStyle = 'rgba(255,196,74,0.25)'; x.lineWidth = 10;
            x.beginPath(); x.arc(w * 0.5, h * 0.5, 68, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = '#20e5d8'; x.lineWidth = 3;
            x.beginPath(); x.moveTo(42, h * 0.5); x.lineTo(185, h * 0.5); x.moveTo(w - 185, h * 0.5); x.lineTo(w - 42, h * 0.5); x.stroke();
            x.fillStyle = '#f6d88b'; x.font = 'bold 48px Georgia, serif'; x.textAlign = 'center';
            x.fillText('CYBERCRITTERS', w * 0.5, 92);
            x.fillStyle = '#4be9dc'; x.font = 'bold 20px monospace';
            x.fillText('★ FELLOWSHIP OF THE PAW · COLLECTOR EDITION ★', w * 0.5, 134);
        });
        const sideArtMat = new THREE.MeshStandardMaterial({ map: sideArt.tex, emissiveMap: sideArt.tex, emissive: 0xffd27a, emissiveIntensity: 0.22, roughness: 0.20, metalness: 0.42 });
        this.sideBtnL = null; this.sideBtnR = null;
        for (const s of [-1, 1]) {
            boxM(0.08, 0.20, PB.L + 0.20, hullMat, s * (PB.HW + 0.044), 0.06, 0, cab);
            const dec = mesh(new THREE.PlaneGeometry(PB.L - 0.18, 0.23), sideArtMat, s * (PB.HW + 0.086), -0.075, -0.06, cab);
            dec.rotation.y = s * Math.PI / 2;
            // Antique-gold brushed brass siderails + clean end corner trims (never obstructing side art lettering!)
            boxM(0.032, 0.030, PB.L + 0.24, goldMat, s * (PB.HW + 0.054), 0.168, 0, cab);
            boxM(0.010, 0.010, PB.L + 0.20, brassDark, s * (PB.HW + 0.072), 0.166, 0, cab);
            [-(PB.HL + 0.075), PB.HL + 0.075].forEach((rz) => {
                boxM(0.020, 0.26, 0.032, brassDark, s * (PB.HW + 0.090), -0.055, rz, cab);
            });
            boxM(0.020, 0.110, 0.15, goldMat, s * (PB.HW + 0.092), 0.085, 0.90, cab);
            // Physical arcade flipper button ringed in brass, tucked forward clear of text!
            const btn = cylM(0.026, 0.026, 0.028, 18, M.glow(s < 0 ? 0xffaa28 : 0x20e5d8, 2.2), s * (PB.HW + 0.100), 0.085, 0.90, cab);
            btn.rotation.z = Math.PI / 2;
            if (s < 0) this.sideBtnL = btn; else this.sideBtnR = btn;
        }
        // Back wall, brushed antique-brass lockdown bar with engraved crest, & bronze coin vault
        boxM(PB.W + 0.18, 0.20, 0.08, hullMat, 0, 0.06, -(PB.HL + 0.06), cab);
        boxM(PB.W + 0.20, 0.090, 0.12, goldMat, 0, 0.118, PB.HL + 0.072, cab);
        boxM(0.42, 0.022, 0.016, darkMetal, 0, 0.132, PB.HL + 0.134, cab);
        boxM(0.36, 0.010, 0.018, M.glow(0xffbe3b, 1.9), 0, 0.132, PB.HL + 0.136, cab);
        boxM(0.14, 0.018, 0.018, M.glow(0x22e58b, 2.1), 0.34, 0.132, PB.HL + 0.134, cab);
        boxM(PB.W + 0.18, 0.16, 0.06, darkMetal, 0, -0.08, PB.HL + 0.065, cab);
        // Classic bronze coin door + twin glowing amber coin-reject buttons + emerald START button
        boxM(0.32, 0.26, 0.04, brassDark, -0.06, -0.27, PB.HL + 0.085, cab);
        for (const cx of [-0.13, 0.01]) {
            boxM(0.046, 0.062, 0.016, M.glow(0xff9420, 1.85), cx, -0.24, PB.HL + 0.11, cab);
            boxM(0.044, 0.036, 0.014, darkMetal, cx, -0.32, PB.HL + 0.11, cab);
        }
        boxM(0.052, 0.034, 0.018, M.glow(0x28e882, 2.0), -0.38, 0.02, PB.HL + 0.10, cab);
        // Brushed-gold cabinet legs + ornate corner brackets + rubber leveling feet
        for (const [lx, lz] of [[-0.58, -0.96], [0.58, -0.96], [-0.58, 0.96], [0.58, 0.96]]) {
            cylM(0.030, 0.023, 0.94, 14, brassDark, lx, -0.64, lz, cab);
            boxM(0.074, 0.13, 0.074, goldMat, lx, -0.20, lz, cab);
            boxM(0.078, 0.020, 0.078, chrome, lx, -0.13, lz, cab);
            cylM(0.036, 0.040, 0.022, 12, darkMetal, lx, -1.11, lz, cab);
        }

        // ---- STERN 2003 LOTR COLLECTOR'S EDITION PLAYFIELD ART (1024x1920 Lacquered Maple!) ----
        const pf = canvasPanel(1024, 1920, (x, w, h) => {
            // Deep forest-emerald, midnight-sapphire & warm parchment cartography playfield (Stern 2003 LOTR inspired!)
            const bg = x.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, '#0a090d');
            bg.addColorStop(0.22, '#0c231c');
            bg.addColorStop(0.46, '#2b2419');
            bg.addColorStop(0.70, '#102430');
            bg.addColorStop(0.90, '#1c120d');
            bg.addColorStop(1, '#090707');
            x.fillStyle = bg; x.fillRect(0, 0, w, h);

            // Soft heritage parchment-map contour rings echoing Middle-earth cartography
            x.save();
            x.strokeStyle = 'rgba(222,184,116,0.11)'; x.lineWidth = 2.5;
            [[446, 860, 290, 210], [446, 860, 390, 280], [210, 1280, 140, 100]].forEach(([mx, my, rx, ry]) => {
                x.beginPath(); x.ellipse(mx, my, rx, ry, 0.14, 0, Math.PI * 2); x.stroke();
            });
            // Subtle crimson molten path ascending center toward the Cyber-Ring!
            const lava = x.createLinearGradient(446, 1020, 446, 560);
            lava.addColorStop(0, 'rgba(204,54,18,0.0)');
            lava.addColorStop(0.45, 'rgba(232,78,24,0.22)');
            lava.addColorStop(1, 'rgba(255,190,56,0.34)');
            x.fillStyle = lava;
            x.fillRect(386, 560, 120, 460);
            x.restore();

            // Subtle real maple wood-grain undertone under clearcoat lacquer
            x.strokeStyle = 'rgba(232,190,120,0.038)'; x.lineWidth = 2;
            for (let gy = 0; gy < h; gy += 16) {
                x.beginPath(); x.moveTo(0, gy);
                x.bezierCurveTo(w * 0.33, gy + Math.sin(gy * 0.02) * 8, w * 0.66, gy - Math.cos(gy * 0.02) * 8, w, gy);
                x.stroke();
            }
            // Ornate antique-gold outer border pinstriping & compass rings
            x.strokeStyle = 'rgba(230,181,76,0.45)'; x.lineWidth = 4;
            x.strokeRect(20, 20, w - 40, h - 40);
            x.strokeStyle = 'rgba(230,181,76,0.18)'; x.lineWidth = 2;
            x.strokeRect(32, 32, w - 64, h - 64);

            // Warm golden illumination bloom radiating around the Fellowship Ring Wheel & Upper Cyber-Ring!
            const nova = x.createRadialGradient(446, 1130, 36, 446, 1130, 560);
            nova.addColorStop(0, 'rgba(255,196,74,0.16)');
            nova.addColorStop(0.45, 'rgba(32,229,216,0.08)');
            nova.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = nova; x.fillRect(0, 0, w, h);

            // Subtle compass rose radial guide lines (refined heritage cartography — zero noisy grids!)
            x.save(); x.translate(446, 1130);
            x.strokeStyle = 'rgba(230,181,76,0.075)'; x.lineWidth = 2;
            for (let ri = 0; ri < 12; ri++) {
                x.rotate(Math.PI / 6);
                x.beginPath(); x.moveTo(212, 0); x.lineTo(540, 0); x.stroke();
            }
            x.restore();

            // Upper-center Golden Cyber-Ring Sanctum forge-ember halo
            const rg = x.createRadialGradient(446, 576, 28, 446, 576, 175);
            rg.addColorStop(0, 'rgba(255,192,48,0.45)');
            rg.addColorStop(0.55, 'rgba(218,92,24,0.20)');
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = rg; x.beginPath(); x.arc(446, 576, 175, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#e6b54c'; x.lineWidth = 6;
            x.beginPath(); x.arc(446, 576, 108, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = 'rgba(32,229,216,0.55)'; x.lineWidth = 2.5;
            x.beginPath(); x.arc(446, 576, 122, 0, Math.PI * 2); x.stroke();

            // Crisp dark-espresso pill plaque helper framed in antique gold!
            const drawPill = (tx, ty, txt, fg, border, sz) => {
                x.save();
                x.font = `bold ${sz || 18}px Georgia, serif`;
                x.textAlign = 'center'; x.textBaseline = 'middle';
                const tw = x.measureText(txt).width + 26;
                const th = (sz || 18) + 12;
                x.fillStyle = 'rgba(14,10,8,0.94)';
                x.fillRect(tx - tw / 2, ty - th / 2, tw, th);
                x.strokeStyle = border || '#e6b54c'; x.lineWidth = 3;
                x.strokeRect(tx - tw / 2, ty - th / 2, tw, th);
                x.fillStyle = fg;
                x.fillText(txt, tx, ty + 1);
                x.restore();
            };

            // Upper-right Pop Bumper Nest rings (gold-rimmed recessed decals matching PB_BUMPERS!)
            [[688, 393, '#ff9f28'], [764, 567, '#20e5d8'], [649, 716, '#39e66b']].forEach(([bx, by, bc]) => {
                x.strokeStyle = '#e6b54c'; x.lineWidth = 7;
                x.beginPath(); x.arc(bx, by, 66, 0, Math.PI * 2); x.stroke();
                x.strokeStyle = bc; x.lineWidth = 3;
                x.beginPath(); x.arc(bx, by, 58, 0, Math.PI * 2); x.stroke();
            });

            // Iconic 2003 Stern LOTR Lower-Center FELLOWSHIP RING WHEEL!
            const wx = 446, wy = 1130;
            const wg = x.createRadialGradient(wx, wy, 40, wx, wy, 232);
            wg.addColorStop(0, 'rgba(255,196,74,0.28)');
            wg.addColorStop(0.65, 'rgba(20,164,132,0.16)');
            wg.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = wg; x.beginPath(); x.arc(wx, wy, 232, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#e6b54c'; x.lineWidth = 10;
            x.beginPath(); x.arc(wx, wy, 200, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = '#20e5d8'; x.lineWidth = 3;
            x.beginPath(); x.arc(wx, wy, 136, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = '#e6b54c'; x.lineWidth = 5;
            x.beginPath(); x.arc(wx, wy, 128, 0, Math.PI * 2); x.stroke();

            // Center dark-ebony medallion + golden filigree rim (CyberCritters Paw PNG drops cleanly inside!)
            x.fillStyle = '#0c0a0e';
            x.beginPath(); x.arc(wx, wy, 122, 0, Math.PI * 2); x.fill();
            x.strokeStyle = 'rgba(230,181,76,0.70)'; x.lineWidth = 2.5;
            x.beginPath(); x.arc(wx, wy, 114, 0, Math.PI * 2); x.stroke();
            x.textAlign = 'center';
            x.fillStyle = '#f6d88b'; x.font = 'bold 21px Georgia, serif';
            x.fillText('CYBERCRITTERS', wx, wy + 46);
            x.fillStyle = '#4be9dc'; x.font = 'bold 11px monospace';
            x.fillText('FELLOWSHIP OF THE PAW', wx, wy + 68);

            // Beveled Acrylic Shot Insert Chevron Ladders (classic dark-ink outlined Stern acrylic inserts!)
            const drawArrow = (ax, ay, ang, col, lbl, lyOff) => {
                x.save(); x.translate(ax, ay); x.rotate(ang);
                for (let ci = 1; ci <= 2; ci++) {
                    const cy = ci * 38;
                    x.fillStyle = '#090708';
                    x.beginPath(); x.moveTo(0, cy - 22); x.lineTo(19, cy + 12); x.lineTo(0, cy + 5); x.lineTo(-19, cy + 12); x.closePath(); x.fill();
                    x.fillStyle = col; x.globalAlpha = 0.72 - ci * 0.16;
                    x.beginPath(); x.moveTo(0, cy - 17); x.lineTo(14, cy + 8); x.lineTo(0, cy + 2); x.lineTo(-14, cy + 8); x.closePath(); x.fill();
                    x.strokeStyle = '#e6b54c'; x.lineWidth = 1.8; x.stroke();
                }
                x.globalAlpha = 1;
                x.fillStyle = '#090708';
                x.beginPath(); x.moveTo(0, -35); x.lineTo(26, 20); x.lineTo(0, 8); x.lineTo(-26, 20); x.closePath(); x.fill();
                x.fillStyle = col;
                x.beginPath(); x.moveTo(0, -29); x.lineTo(20, 14); x.lineTo(0, 4); x.lineTo(-20, 14); x.closePath(); x.fill();
                x.strokeStyle = '#fff8dc'; x.lineWidth = 2.6; x.stroke();
                x.restore();
                if (lbl) drawPill(ax, ay + (lyOff || -52), lbl, '#f6d88b', col, 15);
            };
            drawArrow(116, 875, -0.14, '#20e5d8', 'PACKET RAMP', -48);
            drawArrow(250, 828,  0.04, '#e84a2a', 'HYDRA BOSS', 38);
            drawPill(476, 622, 'RING SHOT', '#f6d88b', '#f6b82e', 14);
            drawArrow(785, 815,  0.14, '#36e06a', 'BLADE LOCK', -48);

            // Critter Squad gold-trimmed semicircular arc
            x.strokeStyle = 'rgba(230,181,76,0.72)'; x.lineWidth = 4;
            x.beginPath(); x.arc(446, 1615, 255, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
            drawPill(446, 1428, 'CRITTER SQUAD', '#f6d88b', '#e6b54c', 16);

            // Authentic Brushed-Steel Diamond-Plate Shooter Lane + Skill Shot Gauges!
            x.fillStyle = '#181e28';
            x.fillRect(884, 240, 128, 1620);
            x.fillStyle = 'rgba(220,232,248,0.16)';
            for (let dy = 260; dy < 1850; dy += 28) {
                for (let dx = 898; dx < 1002; dx += 26) {
                    x.save(); x.translate(dx + ((dy / 28) % 2 ? 12 : 0), dy); x.rotate(Math.PI / 4);
                    x.fillRect(-5, -2, 10, 4); x.restore();
                }
            }
            x.strokeStyle = '#e6b54c'; x.lineWidth = 5;
            x.beginPath(); x.moveTo(882, 240); x.lineTo(882, 1860); x.stroke();
            for (let si = 0; si < 5; si++) {
                x.fillStyle = si === 2 ? '#36e06a' : 'rgba(230,181,76,0.78)';
                x.fillRect(900, 1180 + si * 90, 94, 10);
            }
            drawPill(947, 1142, 'MAX', '#f5a623', '#e6b54c', 15);
            drawPill(947, 1345, '★ SKILL', '#36e06a', '#36e06a', 14);
            drawPill(947, 1590, 'LOW', '#4be9dc', '#20e5d8', 15);
        });
        const pfMesh = mesh(
            new THREE.PlaneGeometry(PB.W, PB.L),
            new THREE.MeshPhysicalMaterial({
                map: pf.tex, emissiveMap: pf.tex, emissive: 0xfff3dc, emissiveIntensity: 0.42,
                roughness: 0.12, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.06
            }),
            0, 0, 0, cab
        );
        pfMesh.rotation.x = -Math.PI / 2;
        // Center Fellowship medallion paw crest framed in antique gold!
        const pfPawImg = new Image();
        pfPawImg.onload = () => {
            const x = pf.ctx, wx = 446, wy = 1130;
            x.save();
            x.fillStyle = '#0c0a0e';
            x.beginPath(); x.arc(wx, wy, 122, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#e6b54c'; x.lineWidth = 6;
            x.beginPath(); x.arc(wx, wy, 123, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = 'rgba(32,229,216,0.55)'; x.lineWidth = 2;
            x.beginPath(); x.arc(wx, wy, 114, 0, Math.PI * 2); x.stroke();
            const g = x.createRadialGradient(wx, wy - 28, 6, wx, wy - 28, 66);
            g.addColorStop(0, 'rgba(255,196,74,0.34)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = g; x.beginPath(); x.arc(wx, wy - 28, 66, 0, Math.PI * 2); x.fill();
            x.drawImage(pfPawImg, wx - 56, wy - 92, 112, 112);
            x.textAlign = 'center';
            x.fillStyle = '#f6d88b'; x.font = 'bold 21px Georgia, serif';
            x.fillText('CYBERCRITTERS', wx, wy + 46);
            x.fillStyle = '#4be9dc'; x.font = 'bold 11px monospace';
            x.fillText('FELLOWSHIP OF THE PAW', wx, wy + 68);
            x.restore();
            pf.tex.needsUpdate = true;
        };
        pfPawImg.src = 'images/cyber-paw-logo.png';

        // Inner warm mirror-gold side blades + 16 recessed jewel LED lenses lining both walls!
        const mirrorBladeMat = new THREE.MeshStandardMaterial({ color: 0xbda272, roughness: 0.08, metalness: 0.94 });
        this.sideLedMats = [];
        for (const s of [-1, 1]) {
            boxM(0.012, 0.16, PB.L + 0.02, mirrorBladeMat, s * (PB.HW - 0.002), 0.082, 0, cab);
            for (let li = 0; li < 8; li++) {
                const lz = -0.78 + li * 0.22;
                const lm = M.glow(s < 0 ? 0xffae34 : 0x20e5d8, 1.45);
                boxM(0.008, 0.014, 0.15, lm, s * (PB.HW - 0.010), 0.148, lz, cab);
                this.sideLedMats.push({ mat: lm, side: s, idx: li });
            }
        }
        // Overhead warm tungsten lightbar under backbox brow
        this.overheadBarMat = M.glow(0xffd27a, 1.9);
        boxM(PB.W - 0.06, 0.016, 0.030, this.overheadBarMat, 0, 0.22, -(PB.HL + 0.01), cab);
        this.flasherLight = new THREE.PointLight(0xffb347, 0.0, 3.8);
        this.flasherLight.position.set(-0.08, 0.55, 0.02);
        cab.add(this.flasherLight);

        // Dark-Bronze Metal Apron with 2 Authentic Cream-Parchment Arcade Instruction Cards!
        boxM(PB.W - 0.14, 0.036, 0.20, darkMetal, -0.07, 0.020, PB.HL - 0.075, cab);
        boxM(PB.W - 0.12, 0.010, 0.014, goldMat, -0.07, 0.040, PB.HL - 0.172, cab);
        const makeRuleCard = (title, l1, l2, l3, accent) => canvasPanel(256, 144, (x, w, h) => {
            x.fillStyle = '#f2e4c2'; x.fillRect(0, 0, w, h);
            x.strokeStyle = '#3b2410'; x.lineWidth = 6; x.strokeRect(4, 4, w - 8, h - 8);
            x.strokeStyle = accent; x.lineWidth = 2.5; x.strokeRect(10, 10, w - 20, h - 20);
            x.textAlign = 'center';
            x.fillStyle = '#3b1d08'; x.font = 'bold 19px Georgia, serif'; x.fillText(title, w / 2, 34);
            x.fillStyle = '#1e1610'; x.font = 'bold 13.5px monospace';
            x.fillText(l1, w / 2, 68); x.fillText(l2, w / 2, 95); x.fillText(l3, w / 2, 122);
        });
        const cardL = makeRuleCard('CYBERCRITTERS', 'SHOOT RING = LOCK', 'SMASH HYDRA = BOSS', 'SCOOP = MYSTERY', '#b45309');
        const cardR = makeRuleCard('FELLOWSHIP PAW', '3 BLADE LOCKS = MB', 'CLEAR C-R-I-T = JP', 'UPPER FLIP = SCOOP', '#0f766e');
        const cLMesh = mesh(new THREE.PlaneGeometry(0.30, 0.155), new THREE.MeshBasicMaterial({ map: cardL.tex }), -0.34, 0.041, PB.HL - 0.072, cab);
        cLMesh.rotation.x = -Math.PI / 2;
        const cRMesh = mesh(new THREE.PlaneGeometry(0.30, 0.155), new THREE.MeshBasicMaterial({ map: cardR.tex }), 0.20, 0.041, PB.HL - 0.072, cab);
        cRMesh.rotation.x = -Math.PI / 2;

        // Mechanical Chrome One-Way Wire Gate at top of shooter lane
        const gateGrp = new THREE.Group();
        gateGrp.position.set(0.495, 0.068, -0.68);
        cab.add(gateGrp);
        boxM(0.11, 0.008, 0.008, chrome, 0, 0, 0, gateGrp);
        for (let gi = -2; gi <= 2; gi++) boxM(0.004, 0.052, 0.004, chrome, gi * 0.020, -0.026, 0, gateGrp);

        // Low-glare arcade tempered playfield glass reflection
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xfff8eb, transparent: true, opacity: 0.045, roughness: 0.04, metalness: 0.12, depthWrite: false
        });
        const glassMesh = mesh(new THREE.PlaneGeometry(PB.W + 0.04, PB.L + 0.04), glassMat, 0, 0.23, 0, cab);
        glassMesh.rotation.x = -Math.PI / 2;

        // Shooter lane polished steel divider rail + ornate top arch
        boxM(0.022, 0.058, 1.80, chrome, PB.LANE_X, 0.029, 0.18, cab);
        const topArch = mesh(
            new THREE.TorusGeometry(0.575, 0.014, 10, 40, Math.PI),
            goldMat, 0, 0.032, -0.52, cab
        );
        topArch.rotation.x = Math.PI / 2;
        topArch.rotation.z = Math.PI;
        const topArchRail = mesh(
            new THREE.TorusGeometry(0.575, 0.020, 10, 40, Math.PI),
            chrome, 0, 0.016, -0.52, cab
        );
        topArchRail.rotation.x = Math.PI / 2;
        topArchRail.rotation.z = Math.PI;

        // ---- 1. CENTERPIECE ORNATE CYBER-SANCTUARY ARCH & GOLDEN CYBER-RING (WIDE ±0.150 & TALL y=0.252 CLEARANCE!) ----
        const ringGrp = new THREE.Group();
        ringGrp.position.set(-0.04, 0, -0.46);
        cab.add(ringGrp);
        for (const s of [-1, 1]) {
            cylM(0.024, 0.034, 0.032, 8, brassDark, s * 0.150, 0.016, -0.018, ringGrp);
            mesh(new THREE.TorusGeometry(0.027, 0.0045, 8, 16), goldMat, s * 0.150, 0.032, -0.018, ringGrp).rotation.x = Math.PI / 2;
            cylM(0.014, 0.016, 0.200, 12, darkMetal, s * 0.150, 0.132, -0.018, ringGrp);
            boxM(0.034, 0.014, 0.050, goldMat, s * 0.150, 0.232, -0.018, ringGrp);
            // Warm glowing gothic lantern sconce on each arch pillar!
            sphM(0.011, M.glow(0xffc940, 2.2), s * 0.150, 0.168, 0.014, ringGrp, 10);
        }
        boxM(0.356, 0.034, 0.058, brassDark, 0, 0.252, -0.018, ringGrp);
        boxM(0.378, 0.012, 0.064, goldMat, 0, 0.272, -0.018, ringGrp);
        boxM(0.22, 0.018, 0.024, goldMat, 0, 0.285, -0.014, ringGrp);
        const archSign = canvasPanel(512, 96, (cx, w, h) => {
            cx.fillStyle = '#140c06'; cx.fillRect(0, 0, w, h);
            cx.strokeStyle = '#e6b54c'; cx.lineWidth = 8; cx.strokeRect(4, 4, w - 8, h - 8);
            cx.strokeStyle = '#20e5d8'; cx.lineWidth = 2.5; cx.strokeRect(12, 12, w - 24, h - 24);
            cx.textAlign = 'center'; cx.textBaseline = 'middle';
            cx.fillStyle = '#f6d88b'; cx.font = 'bold 48px Georgia, serif'; cx.fillText('CYBER-RING', w / 2, h / 2 + 2);
        });
        mesh(new THREE.PlaneGeometry(0.27, 0.040),
            new THREE.MeshBasicMaterial({ map: archSign.tex }), 0, 0.252, 0.013, ringGrp);
        for (const s of [-1, 1]) {
            const fin = mesh(new THREE.ConeGeometry(0.015, 0.052, 6), goldMat, s * 0.166, 0.298, -0.016, ringGrp);
            fin.rotation.z = -s * 0.42;
        }
        // Suspended Spun-Gold One Ring with glowing cyan circuit rune inscription!
        // Plus iconic 2003 Stern LOTR burnt-orange molten semicircular backing plate with 7 amber dome lights!
        const ringHalo = mesh(
            new THREE.CircleGeometry(0.118, 28, 0, Math.PI),
            new THREE.MeshStandardMaterial({ color: 0x99340a, emissive: 0xd95810, emissiveIntensity: 0.72, roughness: 0.28, metalness: 0.45, side: THREE.DoubleSide }),
            0, 0.105, -0.056, ringGrp
        );
        mesh(new THREE.TorusGeometry(0.118, 0.008, 8, 28, Math.PI), goldMat, 0, 0.105, -0.054, ringGrp);
        for (let hi = 0; hi < 7; hi++) {
            const ha = Math.PI * (0.12 + (hi / 6) * 0.76);
            sphM(0.0085, M.glow(hi % 2 ? 0xffbe3b : 0xff5a18, 2.5), Math.cos(ha) * 0.098, 0.105 + Math.sin(ha) * 0.098, -0.048, ringGrp, 8);
        }
        this.cyberRingPivot = new THREE.Group();
        this.cyberRingPivot.position.set(0, 0.128, -0.008);
        ringGrp.add(this.cyberRingPivot);
        this.cyberRingMat = new THREE.MeshStandardMaterial({
            color: 0xffd24d, emissive: 0xd98200, emissiveIntensity: 1.35, roughness: 0.12, metalness: 0.96
        });
        this.cyberRingMesh = mesh(new THREE.TorusGeometry(0.056, 0.0125, 18, 42), this.cyberRingMat, 0, 0, 0, this.cyberRingPivot);
        this.cyberRingInner = mesh(new THREE.TorusGeometry(0.040, 0.0038, 10, 32), M.glow(0x20e5d8, 2.3), 0, 0, 0, this.cyberRingPivot);
        this.cyberRingOuter = mesh(new THREE.TorusGeometry(0.070, 0.0028, 8, 36), M.glow(0xffb830, 1.8), 0, 0, 0, this.cyberRingPivot);
        for (let ni = 0; ni < 6; ni++) {
            const na = (ni / 6) * Math.PI * 2;
            sphM(0.0052, M.glow(ni % 2 ? 0x20e5d8 : 0xffdf7a, 2.6), Math.cos(na) * 0.070, Math.sin(na) * 0.070, 0, this.cyberRingOuter, 10);
        }
        this.ringBeamMat = new THREE.MeshBasicMaterial({ color: 0xffcc44, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
        this.ringBeam = cylM(0.034, 0.056, 0.36, 16, this.ringBeamMat, 0, 0.18, -0.008, ringGrp);
        this.ringPadMat = M.glow(0xffbe2e, 1.6);
        this.rPad = mesh(new THREE.RingGeometry(0.038, 0.058, 12), this.ringPadMat, 0, 0.006, 0.012, ringGrp);
        this.rPad.rotation.x = -Math.PI / 2;
        this.rPadIn = mesh(new THREE.RingGeometry(0.016, 0.030, 8), M.glow(0x20e5d8, 2.0), 0, 0.007, 0.012, ringGrp);
        this.rPadIn.rotation.x = -Math.PI / 2;

        // ---- 2. MOTORIZED SWINGING CYBER-HYDRA BOSS TOY (faceted armored dragon-mech + membrane wings!) ----
        this.bossPivot = new THREE.Group();
        this.bossPivot.position.set(-0.34, 0.01, -0.22);
        cab.add(this.bossPivot);
        const bossArm = new THREE.Group();
        bossArm.position.set(0.09, 0, 0);
        this.bossArm = bossArm;
        this.bossPivot.add(bossArm);
        this.bossGlowMat = M.glow(0xff4a14, 2.5);
        const bossArmor = new THREE.MeshStandardMaterial({ color: 0x5c180c, emissive: 0x7c1c08, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.56 });
        const wingMembrane = new THREE.MeshStandardMaterial({
            color: 0xe64515, emissive: 0xff3b08, emissiveIntensity: 0.85, transparent: true, opacity: 0.82, roughness: 0.25, side: THREE.DoubleSide
        });
        // Riveted antique-bronze foundry grate pedestal ring under the Hydra (Balrog) boss
        cylM(0.056, 0.064, 0.014, 16, brassDark, 0, 0.007, 0, bossArm);
        mesh(new THREE.TorusGeometry(0.058, 0.0055, 8, 24), M.glow(0xff6b1a, 2.1), 0, 0.014, 0, bossArm).rotation.x = Math.PI / 2;
        // Faceted armored torso, ribbed gold belt, beveled pauldrons, sculpted snout & brow visor!
        cylM(0.044, 0.036, 0.105, 6, bossArmor, 0, 0.068, 0, bossArm);
        boxM(0.096, 0.022, 0.072, goldMat, 0, 0.120, 0, bossArm);
        boxM(0.054, 0.052, 0.062, bossArmor, 0, 0.158, 0.012, bossArm);
        boxM(0.046, 0.020, 0.038, M.std(0x160c24, 0.28, 0.72), 0, 0.146, 0.036, bossArm); // armored snout
        boxM(0.044, 0.014, 0.044, goldMat, 0, 0.130, 0.024, bossArm); // lower jaw trim
        boxM(0.044, 0.010, 0.014, this.bossGlowMat, 0, 0.168, 0.044, bossArm); // fierce glowing brow visor
        for (const s of [-1, 1]) {
            sphM(0.0085, M.glow(0xffe066, 2.8), s * 0.014, 0.166, 0.049, bossArm, 10);
            const horn = mesh(new THREE.ConeGeometry(0.010, 0.062, 8), goldMat, s * 0.028, 0.205, -0.002, bossArm);
            horn.rotation.z = -s * 0.42;
            const spike = mesh(new THREE.ConeGeometry(0.010, 0.032, 6), this.bossGlowMat, s * 0.052, 0.136, 0, bossArm);
            spike.rotation.z = -s * 0.75;
            // Articulated ribbed cyber-wings with translucent glowing plasma membranes!
            const wPiv = new THREE.Group();
            wPiv.position.set(s * 0.042, 0.122, -0.022);
            bossArm.add(wPiv);
            const spar = boxM(0.072, 0.012, 0.014, chrome, s * 0.034, 0.044, 0.002, wPiv);
            spar.rotation.z = s * 0.44;
            const wing = boxM(0.068, 0.074, 0.008, wingMembrane, s * 0.032, 0.012, 0, wPiv);
            wing.rotation.z = s * 0.44;
            const strut = boxM(0.060, 0.007, 0.012, darkMetal, s * 0.030, 0.008, 0.003, wPiv);
            strut.rotation.z = s * 0.20;
            this.bossWings.push({ piv: wPiv, s });
        }
        // Ribbed glowing chest reactor core
        mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 18), goldMat, 0, 0.082, 0.036, bossArm);
        sphM(0.016, this.bossGlowMat, 0, 0.082, 0.038, bossArm, 12);

        // ---- 3. RIGHT-SIDE CYBER-BLADE LOCK RAMP (clear of bumpers & habitrail!) ----
        const bladeGrp = new THREE.Group();
        bladeGrp.position.set(0.34, 0.01, 0.04);
        bladeGrp.rotation.y = -0.08;
        cab.add(bladeGrp);
        // Sculpted glowing plasma broadsword resting over the right lock lane
        boxM(0.030, 0.014, 0.48, chrome, 0, 0.145, -0.06, bladeGrp);
        boxM(0.013, 0.018, 0.44, M.glow(0x39ff14, 2.1), 0, 0.152, -0.06, bladeGrp);
        // Crossguard & glowing hilt pommel
        boxM(0.12, 0.022, 0.024, goldMat, 0, 0.148, 0.18, bladeGrp);
        cylM(0.014, 0.014, 0.09, 10, darkMetal, 0, 0.148, 0.24, bladeGrp).rotation.x = Math.PI / 2;
        sphM(0.020, M.glow(0x00f3ff, 2.3), 0, 0.148, 0.29, bladeGrp, 12);
        // 3 Physical Glowing Lock Orbs resting in gold cradle rings along the blade ramp!
        this.lockOrbMats = [];
        for (let li = 0; li < 3; li++) {
            const oz = 0.06 - li * 0.115;
            mesh(new THREE.TorusGeometry(0.023, 0.0045, 8, 18), goldMat, 0, 0.162, oz, bladeGrp).rotation.x = Math.PI / 2;
            const lm = M.glow(0x39ff14, 0.24);
            sphM(0.020, lm, 0, 0.175, oz, bladeGrp, 14);
            this.lockOrbMats.push(lm);
        }
        // Travelling glowing plasma pulse racing along the Cyber-Blade spine!
        this.bladePulse = sphM(0.014, M.glow(0x00f3ff, 3.0), 0, 0.162, 0.15, bladeGrp, 10);
        // Dynamic local impact light that teleports & flashes in the exact color of every hit!
        this.impactLight = new THREE.PointLight(0x00f3ff, 0.0, 1.8);
        this.impactLight.position.set(0, 0.16, 0);
        cab.add(this.impactLight);

        // ---- 4. TWIN CITADEL TOWERS (cleanly seated BEHIND the cyan arch — ZERO clipping!) ----
        // Upper-Right: Detailed CYBER-LIGHTHOUSE (Zero-Day Spire) with striped tower, gallery deck, glass Fresnel room & twin rotating beams!
        const spire = new THREE.Group();
        spire.position.set(0.36, 0, -0.96);
        cab.add(spire);
        const lhWhite = M.std(0xeef4ff, 0.34, 0.18);
        const lhRed = M.std(0xc81e3a, 0.36, 0.24);
        // Tiered octagonal armored plinth foundation
        cylM(0.088, 0.104, 0.044, 8, brassDark, 0, 0.022, 0, spire);
        mesh(new THREE.TorusGeometry(0.092, 0.006, 8, 24), M.glow(0xffbe3b, 1.8), 0, 0.044, 0, spire).rotation.x = Math.PI / 2;
        // Alternating striped lighthouse shaft (5 precision bands + recessed glowing portholes)
        cylM(0.068, 0.078, 0.056, 20, lhWhite, 0, 0.072, 0, spire);
        cylM(0.060, 0.068, 0.052, 20, lhRed,   0, 0.126, 0, spire);
        cylM(0.053, 0.060, 0.052, 20, lhWhite, 0, 0.178, 0, spire);
        cylM(0.046, 0.053, 0.052, 20, lhRed,   0, 0.230, 0, spire);
        // Vertical glowing slit windows up the tower face
        for (let wy of [0.072, 0.126, 0.178, 0.230]) {
            boxM(0.014, 0.024, 0.012, M.glow(0xfff0aa, 2.2), 0, wy, 0.068 - (wy * 0.08), spire);
        }
        // Cantilevered observation gallery deck + railing posts + antique-brass handrail ring
        cylM(0.074, 0.052, 0.020, 22, darkMetal, 0, 0.266, 0, spire);
        mesh(new THREE.TorusGeometry(0.072, 0.0045, 8, 28), goldMat, 0, 0.294, 0, spire).rotation.x = Math.PI / 2;
        for (let ri = 0; ri < 8; ri++) {
            const ra = (ri / 8) * Math.PI * 2;
            cylM(0.003, 0.003, 0.026, 6, chrome, Math.cos(ra) * 0.069, 0.281, Math.sin(ra) * 0.069, spire);
        }
        // Translucent 360° glass lantern room + 4 vertical brass mullions
        const lanternGlass = new THREE.MeshStandardMaterial({
            color: 0xdff8ff, emissive: 0x00a8cc, emissiveIntensity: 0.35, transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.15
        });
        cylM(0.044, 0.044, 0.068, 20, lanternGlass, 0, 0.310, 0, spire);
        for (let mi = 0; mi < 4; mi++) {
            const ma = (mi / 4) * Math.PI * 2 + Math.PI / 4;
            cylM(0.0035, 0.0035, 0.070, 6, goldMat, Math.cos(ma) * 0.045, 0.310, Math.sin(ma) * 0.045, spire);
        }
        // Bright rotating Fresnel beacon core + twin sweeping light beams!
        this.eyeMat = M.glow(0xffdd66, 3.4);
        this.eyeMesh = new THREE.Group();
        this.eyeMesh.position.set(0, 0.310, 0);
        spire.add(this.eyeMesh);
        sphM(0.026, this.eyeMat, 0, 0, 0, this.eyeMesh, 16);
        const laserBeamMat = new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
        this.eyeBeam = new THREE.Group();
        this.eyeBeam.position.set(0, 0.310, 0);
        spire.add(this.eyeBeam);
        const b1 = mesh(new THREE.ConeGeometry(0.11, 0.56, 16, 1, true), laserBeamMat, 0, 0, 0.28, this.eyeBeam);
        b1.rotation.x = -Math.PI / 2;
        const b2 = mesh(new THREE.ConeGeometry(0.11, 0.56, 16, 1, true), laserBeamMat, 0, 0, -0.28, this.eyeBeam);
        b2.rotation.x = Math.PI / 2;
        // Conical copper cupola roof + brass lightning mast + warm amber beacon tip!
        cylM(0.006, 0.052, 0.058, 20, M.metal(0xc87544), 0, 0.372, 0, spire);
        cylM(0.004, 0.004, 0.042, 8, goldMat, 0, 0.418, 0, spire);
        sphM(0.010, M.glow(0xffa928, 2.5), 0, 0.440, 0, spire, 10);

        // Upper-Left: HEROIC CLOAKED IGGY-BYTE FIGURINE standing on a compact illuminated pedestal!
        const bastion = new THREE.Group();
        bastion.position.set(-0.46, 0, -0.96);
        cab.add(bastion);
        // Low sculpted octagonal trophy pedestal
        cylM(0.088, 0.102, 0.032, 8, darkMetal, 0, 0.016, 0, bastion);
        cylM(0.076, 0.082, 0.024, 16, M.std(0x1f2f52, 0.30, 0.65), 0, 0.044, 0, bastion);
        mesh(new THREE.TorusGeometry(0.080, 0.0055, 8, 26), M.glow(0x62f2e4, 2.3), 0, 0.056, 0, bastion).rotation.x = Math.PI / 2;
        // Full-scale sculpted Iggy-Byte Boston Terrier Figurine wearing a flowing Fellowship Ranger Cloak!
        const iggyToy = new THREE.Group();
        iggyToy.position.set(0, 0.058, 0);
        bastion.add(iggyToy);
        this.iggyToy = iggyToy;
        const toyBlk = M.std(0x151824, 0.34, 0.12);
        const toyWht = M.std(0xf8fafc, 0.36, 0.04);
        const toyPnk = M.std(0xf28db2, 0.42, 0.04);
        const cloakMat = M.std(0x0d5c46, 0.68, 0.08);
        const cloakTrim = M.metal(0xf5c542);
        // Glowing floating halo behind figurine
        mesh(new THREE.TorusGeometry(0.088, 0.005, 8, 28), M.glow(0xffe066, 1.8), 0, 0.210, -0.040, iggyToy);
        // Planted tuxedo legs & white paws
        for (const s of [-1, 1]) {
            cylM(0.015, 0.013, 0.068, 10, toyBlk, s * 0.026, 0.036, 0.016, iggyToy);
            sphM(0.017, toyWht, s * 0.026, 0.012, 0.026, iggyToy, 10).scale.set(1, 0.65, 1.35);
            cylM(0.017, 0.014, 0.056, 10, toyBlk, s * 0.032, 0.030, -0.026, iggyToy);
            sphM(0.017, toyWht, s * 0.032, 0.011, -0.020, iggyToy, 10).scale.set(1, 0.65, 1.3);
        }
        // Muscular Boston Terrier torso + bright white tuxedo chest shirt!
        sphM(0.048, toyBlk, 0, 0.105, 0, iggyToy, 16).scale.set(1.0, 1.25, 0.92);
        sphM(0.032, toyWht, 0, 0.112, 0.030, iggyToy, 14).scale.set(0.95, 1.25, 0.55);
        // Flowing Emerald-Teal & Gold-Trimmed Fellowship Ranger Cloak (animated slight flutter!)
        const cloakPivot = new THREE.Group();
        cloakPivot.position.set(0, 0.160, -0.018);
        iggyToy.add(cloakPivot);
        this.iggyCloak = cloakPivot;
        // Draped hood bunched behind shoulders + gold shoulder trim + leaf clasp pin on chest!
        mesh(new THREE.TorusGeometry(0.048, 0.018, 10, 20), cloakMat, 0, 0.008, 0.006, cloakPivot).rotation.x = Math.PI / 2.2;
        const capeMain = mesh(new THREE.CylinderGeometry(0.044, 0.098, 0.150, 16, 1, true, Math.PI * 0.58, Math.PI * 0.84),
            new THREE.MeshStandardMaterial({ color: 0x0f6b50, roughness: 0.66, metalness: 0.08, side: THREE.DoubleSide }),
            0, -0.068, -0.012, cloakPivot);
        capeMain.rotation.x = 0.24;
        const capeTrim = mesh(new THREE.TorusGeometry(0.096, 0.0055, 8, 18, Math.PI * 0.82), cloakTrim, 0, -0.140, -0.028, cloakPivot);
        capeTrim.rotation.x = Math.PI / 2 + 0.24;
        capeTrim.rotation.z = Math.PI * 0.59;
        // Golden Leaf Clasp & Glowing Mint-Aqua Cyber Collar (⊗ chest badge!)
        mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 22), M.glow(0x62f2e4, 2.2), 0, 0.158, 0.006, iggyToy).rotation.x = Math.PI / 2;
        sphM(0.011, cloakTrim, 0, 0.148, 0.046, iggyToy, 10).scale.set(1.2, 1.5, 0.5);
        // Sculpted Boston Terrier Head, white blaze, expressive eyes, cute muzzle & pink-lined bat ears!
        sphM(0.045, toyBlk, 0, 0.205, 0.010, iggyToy, 18);
        boxM(0.015, 0.048, 0.012, toyWht, 0, 0.220, 0.048, iggyToy);
        sphM(0.024, toyWht, 0, 0.186, 0.045, iggyToy, 14).scale.set(1.15, 0.86, 0.92);
        sphM(0.010, M.std(0x090a10, 0.2, 0.2), 0, 0.194, 0.065, iggyToy, 10);
        for (const s of [-1, 1]) {
            sphM(0.012, toyWht, s * 0.020, 0.212, 0.044, iggyToy, 12);
            sphM(0.008, M.std(0x3a2010, 0.15, 0.1), s * 0.021, 0.212, 0.052, iggyToy, 10);
            sphM(0.0035, M.glow(0xffffff, 2.0), s * 0.023, 0.216, 0.058, iggyToy, 6);
            sphM(0.007, toyPnk, s * 0.028, 0.194, 0.040, iggyToy, 8); // cute blush cheek
            const ear = mesh(new THREE.ConeGeometry(0.018, 0.062, 8), toyBlk, s * 0.030, 0.258, 0.004, iggyToy);
            ear.rotation.z = -s * 0.22; ear.scale.z = 0.5;
            const iEar = mesh(new THREE.ConeGeometry(0.011, 0.040, 6), toyPnk, s * 0.030, 0.254, 0.012, iggyToy);
            iEar.rotation.z = -s * 0.22; iEar.scale.z = 0.35;
        }

        // ---- 4B. CYBER-VAULT MYSTERY SCOOP HOLE + 4-BANK C-R-I-T STANDUPS + 5 FLASHER DOMES + STANCHIONS ----
        // Cyber-Vault Mystery Scoop Hole (left-mid playfield)
        const vaultGrp = new THREE.Group();
        vaultGrp.position.set(PB_VAULT.x, 0, PB_VAULT.z);
        cab.add(vaultGrp);
        const vHole = mesh(new THREE.CircleGeometry(0.044, 20), M.flat(0x030208), 0, 0.004, 0, vaultGrp);
        vHole.rotation.x = -Math.PI / 2;
        this.vaultRingMat = M.glow(0x00f3ff, 2.4);
        const vRim = mesh(new THREE.TorusGeometry(0.048, 0.009, 10, 24), this.vaultRingMat, 0, 0.010, 0, vaultGrp);
        vRim.rotation.x = Math.PI / 2;
        // Sculpted metallic Mystery Scoop hood with chrome bevel trim & printed MYSTERY plaque!
        boxM(0.116, 0.058, 0.056, darkMetal, 0, 0.030, -0.042, vaultGrp);
        boxM(0.122, 0.010, 0.062, chrome, 0, 0.061, -0.042, vaultGrp);
        const mystSign = canvasPanel(384, 96, (cx, w, h) => {
            cx.fillStyle = '#0f0624'; cx.fillRect(0, 0, w, h);
            cx.strokeStyle = '#ff00a0'; cx.lineWidth = 8; cx.strokeRect(4, 4, w - 8, h - 8);
            cx.textAlign = 'center'; cx.textBaseline = 'middle';
            cx.fillStyle = '#00f3ff'; cx.font = 'bold 54px monospace'; cx.fillText('MYSTERY', w / 2, h / 2 + 2);
        });
        mesh(new THREE.PlaneGeometry(0.102, 0.028), new THREE.MeshBasicMaterial({ map: mystSign.tex }), 0, 0.040, -0.012, vaultGrp);
        for (const s of [-1, 1]) sphM(0.009, M.glow(0xffb347, 2.4), s * 0.050, 0.068, -0.020, vaultGrp, 8);

        // 4-Bank Cyber Standup Targets (C-R-I-T) along right-mid playfield!
        this.standups.forEach((st) => {
            const sm = M.glow(st.col, 1.4);
            st.mesh = boxM(0.020, 0.066, 0.064, sm, st.x, 0.034, st.z, cab);
            st.mat = sm;
            // Glowing floor insert arrow next to each standup
            const ins = mesh(new THREE.CircleGeometry(0.018, 12), sm, st.x - 0.046, 0.005, st.z, cab);
            ins.rotation.x = -Math.PI / 2;
        });

        // 5 Sculpted Translucent Flasher Domes positioned cleanly clear of ramps & bumpers!
        this.flasherMats = [];
        [
            [-0.48, -0.74, 0xffd54a],
            [ 0.38, -0.76, 0xff00a0],
            [-0.49,  0.22, 0x00f3ff],
            [ 0.37,  0.44, 0x39ff14],
            [-0.04, -0.96, 0xff3311]
        ].forEach(([fx, fz, fc]) => {
            cylM(0.025, 0.030, 0.022, 14, darkMetal, fx, 0.011, fz, cab);
            const fm = new THREE.MeshStandardMaterial({
                color: fc, emissive: fc, emissiveIntensity: 1.35, transparent: true, opacity: 0.85, roughness: 0.12
            });
            sphM(0.024, fm, fx, 0.034, fz, cab, 14);
            this.flasherMats.push(fm);
        });

        // Chrome Wireform Support Stanchions + Stretched Rubber Bumper Posts!
        [[-0.52, -0.10, 0.135], [-0.51, 0.34, 0.088], [0.39, -0.04, 0.140], [0.37, 0.34, 0.095]].forEach(([sx, sz, sh]) => {
            cylM(0.007, 0.009, sh, 8, chrome, sx, sh * 0.5, sz, cab);
        });
        [[-0.49, 0.36], [0.34, 0.36], [-0.200, -0.072], [0.050, -0.072]].forEach(([px, pz]) => {
            cylM(0.014, 0.016, 0.054, 10, chrome, px, 0.027, pz, cab);
            mesh(new THREE.TorusGeometry(0.017, 0.006, 8, 14), M.std(0xf8fafc, 0.65, 0.0), px, 0.026, pz, cab).rotation.x = Math.PI / 2;
            sphM(0.011, M.glow(px < 0 ? 0xff00a0 : 0x00f3ff, 1.9), px, 0.058, pz, cab, 10);
        });

        // ---- 5. UPPER-LEFT ELEVATED PACKET-PATH MINI-RAMP + GILDED BRASS/GOLD WIREFORM HABITRAILS (Stern 2003 LOTR!) ----
        const rampDeck = boxM(0.112, 0.012, 0.48, acrylicPink, -0.46, 0.125, -0.42, cab);
        rampDeck.rotation.x = -0.14;
        for (const s of [-1, 1]) {
            const sideWall = boxM(0.009, 0.034, 0.48, goldMat, -0.46 + s * 0.056, 0.140, -0.42, cab);
            sideWall.rotation.x = -0.14;
        }
        // Gleaming brushed-brass/gold twin-tube wireform habitrails returning smoothly to inlanes!
        const goldWireMat = new THREE.MeshStandardMaterial({ color: 0xe8b948, roughness: 0.14, metalness: 0.96, emissive: 0x3b2400, emissiveIntensity: 0.14 });
        const leftHabitrail = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.46, 0.160, -0.66),
            new THREE.Vector3(-0.525, 0.165, -0.48),
            new THREE.Vector3(-0.525, 0.130, -0.10),
            new THREE.Vector3(-0.51, 0.088,  0.34),
            new THREE.Vector3(-0.46, 0.042,  0.62)
        ]);
        this.leftHabitrailCurve = leftHabitrail;
        mesh(new THREE.TubeGeometry(leftHabitrail, 40, 0.0052, 10, false), goldWireMat, -0.013, 0, 0, cab);
        mesh(new THREE.TubeGeometry(leftHabitrail, 40, 0.0052, 10, false), goldWireMat,  0.013, 0, 0, cab);
        for (let ri = 0; ri < 7; ri++) {
            const p = leftHabitrail.getPoint(0.08 + ri * 0.14);
            cylM(0.0034, 0.0034, 0.028, 6, goldWireMat, p.x, p.y - 0.002, p.z, cab).rotation.z = Math.PI / 2;
        }
        // Right gilded wireform return rail tucked cleanly right of PACKET POP bumper!
        const rightHabitrail = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.38, 0.155, -0.32),
            new THREE.Vector3(0.395, 0.140, -0.04),
            new THREE.Vector3(0.385, 0.095,  0.34),
            new THREE.Vector3(0.33, 0.042,  0.62)
        ]);
        this.rightHabitrailCurve = rightHabitrail;
        mesh(new THREE.TubeGeometry(rightHabitrail, 34, 0.0052, 10, false), goldWireMat, -0.013, 0, 0, cab);
        mesh(new THREE.TubeGeometry(rightHabitrail, 34, 0.0052, 10, false), goldWireMat,  0.013, 0, 0, cab);
        for (let ri = 0; ri < 5; ri++) {
            const p = rightHabitrail.getPoint(0.10 + ri * 0.20);
            cylM(0.0034, 0.0034, 0.028, 6, goldWireMat, p.x, p.y - 0.002, p.z, cab).rotation.z = Math.PI / 2;
        }

        // ---- 6. FELLOWSHIP RING WHEEL (9 LIT MODE INSERTS) + 6 SQUAD MEDALLIONS ----
        this.wheelMats = [];
        for (let wi = 0; wi < PB_MODES.length; wi++) {
            const ang = (wi / PB_MODES.length) * Math.PI * 2 - Math.PI / 2;
            const wm = M.glow(wi % 2 ? 0x00f3ff : 0xff00a0, wi === 0 ? 2.4 : 0.16);
            const wx = -0.075 + Math.cos(ang) * 0.185;
            const wz = 0.18 + Math.sin(ang) * 0.185;
            const wedge = cylM(0.018, 0.024, 0.008, 6, wm, wx, 0.005, wz, cab);
            wedge.rotation.y = -ang;
            this.wheelMats.push(wm);
        }
        this.squadMats = [];
        PB_SQUAD.forEach((sq, idx) => {
            const frac = idx / (PB_SQUAD.length - 1);
            const ang = Math.PI * 1.18 + frac * Math.PI * 0.64;
            const sm = M.glow(sq.col, idx === 0 ? 2.6 : 0.18);
            const sx = -0.075 + Math.cos(ang) * 0.285;
            const sz = 0.72 + Math.sin(ang) * 0.255;
            cylM(0.025, 0.025, 0.008, 16, sm, sx, 0.005, sz, cab);
            this.squadMats.push(sm);
        });

        // Multiplier diamonds (crisp 2X/3X/4X/5X printed badges!) + glare-free ★ JACKPOT ★ + Ball Save SAVE ring!
        const mkTopBadge = (txt, bg, fg, sz) => canvasPanel(128, 128, (cx, w, h) => {
            cx.clearRect(0, 0, w, h);
            cx.fillStyle = bg;
            cx.beginPath(); cx.arc(w / 2, h / 2, 54, 0, Math.PI * 2); cx.fill();
            cx.strokeStyle = fg; cx.lineWidth = 6; cx.stroke();
            cx.textAlign = 'center'; cx.textBaseline = 'middle';
            cx.fillStyle = fg; cx.font = `bold ${sz || 46}px monospace`;
            cx.fillText(txt, w / 2, h / 2 + 2);
        });
        this.multMats = [];
        [2, 3, 4, 5].forEach((m, i) => {
            const mm = M.glow(0xfacc15, 0.15);
            const mx = -0.075 + (i - 1.5) * 0.088;
            const dia = boxM(0.044, 0.008, 0.044, mm, mx, 0.005, 0.62, cab);
            dia.rotation.y = Math.PI / 4;
            const mLbl = mkTopBadge(m + 'X', 'rgba(14,10,24,0.88)', '#ffe066', 44);
            const ml = mesh(new THREE.PlaneGeometry(0.044, 0.044), new THREE.MeshBasicMaterial({ map: mLbl.tex, transparent: true }), mx, 0.010, 0.62, cab);
            ml.rotation.x = -Math.PI / 2;
            this.multMats.push(mm);
        });
        this.jackpotMat = M.glow(0xff00a0, 0.22);
        boxM(0.215, 0.012, 0.048, goldMat, -0.075, 0.006, -0.072, cab);
        const jpSign = canvasPanel(512, 128, (cx, w, h) => {
            cx.fillStyle = '#120624'; cx.fillRect(0, 0, w, h);
            cx.strokeStyle = '#ff00a0'; cx.lineWidth = 10; cx.strokeRect(5, 5, w - 10, h - 10);
            cx.strokeStyle = '#ffd54a'; cx.lineWidth = 4; cx.strokeRect(14, 14, w - 28, h - 28);
            cx.textAlign = 'center'; cx.textBaseline = 'middle';
            cx.fillStyle = '#ffe66d'; cx.font = 'bold 58px monospace'; cx.fillText('★ JACKPOT ★', w / 2, h / 2 + 2);
        });
        // Positioned cleanly between rareHatch (-0.289..-0.141) and the center wheel rim (-0.032)!
        const jpPlane = mesh(new THREE.PlaneGeometry(0.200, 0.042),
            new THREE.MeshBasicMaterial({ map: jpSign.tex }),
            -0.075, 0.013, -0.072, cab);
        jpPlane.rotation.x = -Math.PI / 2;
        boxM(0.198, 0.008, 0.042, this.jackpotMat, -0.075, 0.004, -0.072, cab);
        this.ballSaveMat = M.glow(0x39ff14, 2.2);
        const bsRing = mesh(new THREE.RingGeometry(0.036, 0.058, 24), this.ballSaveMat, -0.075, 0.006, 0.94, cab);
        bsRing.rotation.x = -Math.PI / 2;
        // Glowing Laser Shield Barrier spanning the flipper drain gap while Ball Save is active!
        this.saveLaserMat = new THREE.MeshBasicMaterial({
            color: 0x39ff14, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
        });
        const laserBar = boxM(0.24, 0.012, 0.016, this.saveLaserMat, -0.075, 0.024, 0.88, cab);
        laserBar.castShadow = false;
        const bsLbl = mkTopBadge('SAVE', 'rgba(8,24,14,0.92)', '#39ff14', 32);
        const bsPlane = mesh(new THREE.PlaneGeometry(0.062, 0.062), new THREE.MeshBasicMaterial({ map: bsLbl.tex, transparent: true }), -0.075, 0.008, 0.94, cab);
        bsPlane.rotation.x = -Math.PI / 2;

        // Drain apron guides + glowing inlane dividers + Left Outlane Kickback Bumper!
        for (const s of [-1, 1]) {
            const gBar = boxM(0.32, 0.054, 0.032, chrome, s < 0 ? -0.445 : 0.298, 0.028, 0.72, cab);
            gBar.rotation.y = s < 0 ? -0.62 : 0.62;
            boxM(0.012, 0.046, 0.34, s < 0 ? acrylicPink : acrylicCyan, s < 0 ? -0.49 : 0.34, 0.026, 0.56, cab);
        }
        // Solid lower-left corner wedge & glowing automatic kickback post so balls never die in bottom-left!
        this.kickbackMat = M.glow(0x39ff14, 2.2);
        cylM(0.030, 0.034, 0.046, 14, this.kickbackMat, -0.505, 0.024, 0.575, cab);
        boxM(0.24, 0.042, 0.08, M.std(0x1e1b4b, 0.4, 0.5), -0.47, 0.021, 0.86, cab).rotation.y = -0.48;
        boxM(0.24, 0.042, 0.08, M.std(0x1e1b4b, 0.4, 0.5),  0.32, 0.021, 0.86, cab).rotation.y =  0.48;
        this.kickbackCD = 0;

        // ---- 7. 3D ULTRA-DEFINED CYBER-PAW POP BUMPERS (concentric decals, chrome skirts, halo rings) ----
        this.bumperMeshes = PB_BUMPERS.map((b) => {
            const grp = new THREE.Group();
            grp.position.set(b.x, 0, b.z);
            cab.add(grp);
            const hexCol = '#' + b.col.toString(16).padStart(6, '0');
            const capTex = canvasPanel(256, 256, (cx, w, h) => {
                const cg = cx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, 120);
                cg.addColorStop(0, '#0d0822'); cg.addColorStop(0.55, hexCol); cg.addColorStop(1, '#090514');
                cx.fillStyle = cg; cx.fillRect(0, 0, w, h);
                cx.strokeStyle = '#ffffff'; cx.lineWidth = 8;
                cx.beginPath(); cx.arc(w / 2, h / 2, 106, 0, Math.PI * 2); cx.stroke();
                cx.strokeStyle = '#fde047'; cx.lineWidth = 5;
                cx.beginPath(); cx.arc(w / 2, h / 2, 76, 0, Math.PI * 2); cx.stroke();
                cx.fillStyle = '#ffffff'; cx.font = 'bold 34px monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
                cx.fillText(String(b.pts), w / 2, h / 2 - 12);
                cx.fillStyle = '#fde047'; cx.font = 'bold 18px monospace';
                cx.fillText(b.tag.split(' ')[0], w / 2, h / 2 + 22);
            });
            // Sculpted Stern 2003 Pop Bumper: mirror-brass skirt + ivory bounce cuff + incandescent LED coil ring + glossy dome!
            const baseHalo = mesh(new THREE.TorusGeometry(b.r * 1.12, 0.0055, 8, 28), M.glow(b.col, 1.35), 0, 0.005, 0, grp);
            baseHalo.rotation.x = Math.PI / 2;
            cylM(b.r * 0.90, b.r * 1.02, 0.020, 28, goldMat, 0, 0.010, 0, grp);
            mesh(new THREE.TorusGeometry(b.r * 0.98, 0.0072, 10, 28), M.std(0xfdf8ee, 0.48, 0.05), 0, 0.024, 0, grp).rotation.x = Math.PI / 2;
            const glowMat = M.glow(b.col, 1.75);
            cylM(b.r * 0.78, b.r * 0.88, 0.036, 28, glowMat, 0, 0.042, 0, grp);
            mesh(new THREE.TorusGeometry(b.r * 0.92, 0.005, 10, 28), goldMat, 0, 0.060, 0, grp).rotation.x = Math.PI / 2;
            const capGrp = new THREE.Group();
            capGrp.position.y = 0.064;
            grp.add(capGrp);
            const domeGeo = new THREE.SphereGeometry(b.r * 0.98, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
            const domeMat = new THREE.MeshPhysicalMaterial({
                color: b.col, emissive: b.col, emissiveIntensity: 0.42,
                roughness: 0.10, metalness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.06,
                transparent: true, opacity: 0.92
            });
            const capDome = mesh(domeGeo, domeMat, 0, 0.0, 0, capGrp);
            capDome.scale.set(1, 0.54, 1);
            mesh(new THREE.TorusGeometry(b.r * 0.97, 0.006, 8, 28), chrome, 0, 0.002, 0, capGrp).rotation.x = Math.PI / 2;
            const decal = mesh(new THREE.CircleGeometry(b.r * 0.62, 24),
                new THREE.MeshStandardMaterial({ map: capTex.tex, emissiveMap: capTex.tex, emissive: 0xffffff, emissiveIntensity: 0.92, roughness: 0.14 }),
                0, b.r * 0.52 + 0.003, 0, capGrp);
            decal.rotation.x = -Math.PI / 2;
            return { grp, glowMat, cap: capGrp };
        });

        // ---- 8. SCULPTED ACRYLIC SLINGSHOTS ----
        this.slingMats = PB_SLINGS.map((sl) => {
            const gm = M.glow(sl.col, 1.4);
            const midX = (sl.x1 + sl.x2) * 0.5, midZ = (sl.z1 + sl.z2) * 0.5;
            const len = Math.hypot(sl.x2 - sl.x1, sl.z2 - sl.z1);
            const bar = boxM(len, 0.052, 0.028, gm, midX, 0.028, midZ, cab);
            bar.rotation.y = -Math.atan2(sl.z2 - sl.z1, sl.x2 - sl.x1);
            const slRub = boxM(len + 0.014, 0.018, 0.036, M.std(0xf8fafc, 0.62, 0.04), midX, 0.026, midZ, cab);
            slRub.rotation.y = bar.rotation.y;
            // Acrylic decorative cap plate above slingshot triangle
            const plate = boxM(len * 0.85, 0.008, 0.085, sl.x1 < 0 ? acrylicPink : acrylicCyan, midX + (sl.x1 < 0 ? -0.032 : 0.032), 0.062, midZ + 0.01, cab);
            plate.rotation.y = bar.rotation.y;
            cylM(0.024, 0.024, 0.072, 12, chrome, sl.x1, 0.036, sl.z1, cab);
            cylM(0.024, 0.024, 0.072, 12, chrome, sl.x2, 0.036, sl.z2, cab);
            cylM(0.024, 0.024, 0.072, 12, chrome, sl.x1, 0.036, sl.z2 + 0.04, cab);
            cylM(0.026, 0.026, 0.016, 12, M.std(sl.col, 0.45, 0.12), sl.x1, 0.026, sl.z1, cab);
            cylM(0.026, 0.026, 0.016, 12, M.std(sl.col, 0.45, 0.12), sl.x2, 0.026, sl.z2, cab);
            return gm;
        });

        // ---- 9. 3 SINKING DROP TARGETS, P-A-W TOP ROLLOVERS, & SPINNER ----
        this.targets.forEach((tg) => {
            const mat = M.glow(tg.col, 2.0);
            tg.mesh = boxM(0.024, 0.078, 0.108, mat, tg.x, 0.038, tg.z, cab);
            tg.mat = mat;
        });
        this.lanes.forEach((ln) => {
            const lm = M.glow(0x00f3ff, 0.25);
            ln.mesh = cylM(0.030, 0.030, 0.014, 16, lm, ln.x, 0.008, ln.z, cab);
            ln.mat = lm;
            boxM(0.015, 0.048, 0.11, chrome, ln.x + 0.09, 0.024, ln.z, cab);
        });
        this.spinnerPivot = new THREE.Group();
        this.spinnerPivot.position.set(-0.48, 0.068, -0.50);
        cab.add(this.spinnerPivot);
        boxM(0.092, 0.056, 0.010, M.glow(0xfacc15, 2.2), 0, 0, 0, this.spinnerPivot);
        for (const s of [-1, 1]) cylM(0.007, 0.007, 0.11, 8, chrome, -0.48 + s * 0.056, 0.058, -0.50, cab);

        // ---- 10. ICONIC 2003 STERN LOTR GOLDEN-YELLOW FLIPPER BATS + RUBY-RED RUBBER RINGS! ----
        const makeFlipper = (piv, col, dir) => {
            const g = new THREE.Group();
            g.position.set(piv.x, 0.030, piv.z);
            cab.add(g);
            cylM(0.032, 0.032, 0.054, 18, M.std(0xf4c542, 0.18, 0.16), 0, 0, 0, g);
            cylM(0.014, 0.014, 0.062, 14, goldMat, 0, 0.002, 0, g);
            boxM(PB.FLIP_LEN, 0.048, 0.046, M.std(0xf4c542, 0.20, 0.14), dir * PB.FLIP_LEN * 0.5, 0, 0, g);
            boxM(PB.FLIP_LEN * 1.02, 0.030, 0.054, M.std(col, 0.55, 0.04), dir * PB.FLIP_LEN * 0.5, -0.002, 0, g);
            boxM(PB.FLIP_LEN * 0.90, 0.008, 0.014, M.std(0xfff4c2, 0.22, 0.28), dir * PB.FLIP_LEN * 0.5, 0.026, 0, g);
            cylM(0.019, 0.019, 0.056, 16, M.std(col, 0.28, 0.20), dir * PB.FLIP_LEN, 0, 0, g);
            return g;
        };
        this.leftFlipMesh = makeFlipper(PB.L_PIV, 0xb91c1c, 1);
        this.rightFlipMesh = makeFlipper(PB.R_PIV, 0xb91c1c, -1);
        // 3rd Flipper: Upper-Right Mini-Flipper synced with Right Flipper for cross-table Cyber-Vault Scoop shots!
        const ug = new THREE.Group();
        ug.position.set(PB_UPPER_PIV.x, 0.030, PB_UPPER_PIV.z);
        cab.add(ug);
        cylM(0.024, 0.024, 0.050, 14, M.std(0xfdf8ee, 0.20, 0.10), 0, 0, 0, ug);
        boxM(PB_UPPER_LEN, 0.044, 0.036, M.std(0xfdf8ee, 0.22, 0.08), -PB_UPPER_LEN * 0.5, 0, 0, ug);
        boxM(PB_UPPER_LEN * 0.92, 0.048, 0.014, M.glow(0xf5b335, 1.6), -PB_UPPER_LEN * 0.5, 0, -0.015, ug);
        cylM(0.015, 0.015, 0.050, 12, M.std(0xd97706, 0.28, 0.22), -PB_UPPER_LEN, 0, 0, ug);
        this.upperFlipMesh = ug;

        // ---- 11. SPRING-LOADED CHROME PLUNGER WITH TURNED WALNUT/AMBER KNOB & BRASS COILS ----
        this.plungerGrp = new THREE.Group();
        this.plungerGrp.position.set(0.505, 0.01, PB.HL + 0.09);
        cab.add(this.plungerGrp);
        const pShaft = cylM(0.013, 0.013, 0.19, 10, chrome, 0, 0, 0.02, this.plungerGrp);
        pShaft.rotation.x = Math.PI / 2;
        sphM(0.031, new THREE.MeshPhysicalMaterial({ color: 0xb45309, roughness: 0.16, metalness: 0.20, clearcoat: 1.0 }), 0, 0, 0.118, this.plungerGrp, 16);
        this.plungerCoils = [];
        for (let i = 0; i < 6; i++) {
            const c = mesh(new THREE.TorusGeometry(0.019, 0.004, 6, 12), goldMat, 0, 0, -0.045 + i * 0.019, this.plungerGrp);
            this.plungerCoils.push(c);
        }

        // ---- 12. STERN 2003 COLLECTOR'S EDITION WALNUT & BRASS BACKBOX + AMBER DMD ----
        const bb = new THREE.Group();
        bb.position.set(0, 0.66, -(PB.HL + 0.07));
        bb.rotation.x = -PB.SLOPE * 0.72;
        cab.add(bb);
        boxM(PB.W + 0.26, 1.02, 0.30, bodyMat, 0, 0, -0.15, bb);
        boxM(PB.W + 0.28, 0.028, 0.32, goldMat, 0, 0.515, -0.15, bb);
        boxM(PB.W + 0.26, 0.022, 0.30, brassDark, 0, -0.512, -0.15, bb);
        // Ornate Antique-Gold Cyber-Ring Topper Crest + crisp nameplate + swept brass wings (zero overlap!)
        boxM(0.58, 0.135, 0.064, darkMetal, 0, 0.59, -0.10, bb);
        boxM(0.54, 0.088, 0.024, M.glow(0xffa928, 1.55), 0, 0.59, -0.068, bb);
        const topperPlate = canvasPanel(512, 96, (cx, w, h) => {
            cx.fillStyle = '#140c06'; cx.fillRect(0, 0, w, h);
            cx.strokeStyle = '#e6b54c'; cx.lineWidth = 8; cx.strokeRect(4, 4, w - 8, h - 8);
            cx.textAlign = 'center'; cx.textBaseline = 'middle';
            cx.fillStyle = '#ffe6a3'; cx.font = 'bold 42px Georgia, serif';
            cx.fillText('★ HYPERNOVA ★', w / 2, h / 2 + 2);
        });
        mesh(new THREE.PlaneGeometry(0.51, 0.076),
            new THREE.MeshBasicMaterial({ map: topperPlate.tex }), 0, 0.59, -0.054, bb);
        for (const s of [-1, 1]) {
            const wing = boxM(0.26, 0.068, 0.022, brassDark, s * 0.42, 0.57, -0.11, bb);
            wing.rotation.z = s * 0.28;
            const wNeon = boxM(0.24, 0.014, 0.026, goldMat, s * 0.42, 0.595, -0.105, bb);
            wNeon.rotation.z = s * 0.28;
            const fin = mesh(new THREE.ConeGeometry(0.034, 0.15, 4), goldMat, s * 0.57, 0.65, -0.11, bb);
            fin.rotation.z = -s * 0.92;
        }
        // Brass mounting stem + elevated topper ring clearing the crest bar completely (bottom y=0.668 > bar top 0.658)
        boxM(0.044, 0.030, 0.028, goldMat, 0, 0.668, -0.08, bb);
        this.bbTopperRing = mesh(new THREE.TorusGeometry(0.118, 0.019, 14, 32), goldMat, 0, 0.805, -0.08, bb);
        mesh(new THREE.TorusGeometry(0.084, 0.008, 8, 26), M.glow(0x20e5d8, 2.2), 0, 0.805, -0.08, bb);
        this.crownBulbs = [];
        for (let i = 0; i < 9; i++) {
            const bm = M.glow([0xffcb5c, 0x20e5d8, 0xff8c24][i % 3], 1.15);
            sphM(0.020, bm, -0.48 + i * 0.12, 0.46, 0.02, bb, 10);
            this.crownBulbs.push(bm);
        }

        // Heritage Painted Collector's Edition Backglass: Emerald-Cloaked Iggy-Byte & Spun-Gold Cyber-Ring!
        const bgPanel = canvasPanel(768, 432, (x, w, h) => {
            const g = x.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#090d14'); g.addColorStop(0.45, '#1d1424'); g.addColorStop(0.75, '#3b1d0f'); g.addColorStop(1, '#091418');
            x.fillStyle = g; x.fillRect(0, 0, w, h);
            x.strokeStyle = '#e6b54c'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
            x.strokeStyle = '#20e5d8'; x.lineWidth = 3; x.strokeRect(18, 18, w - 36, h - 36);
            // Warm glowing Golden Ring halo behind Iggy-Byte
            const rg = x.createRadialGradient(384, 210, 48, 384, 210, 178);
            rg.addColorStop(0, 'rgba(255,204,74,0.68)'); rg.addColorStop(0.55, 'rgba(218,92,24,0.28)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = rg; x.beginPath(); x.arc(384, 210, 178, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#f6c858'; x.lineWidth = 12;
            x.beginPath(); x.arc(384, 210, 124, 0, Math.PI * 2); x.stroke();
            // Twin citadel towers flanking backglass (Helm's Deep / Orthanc nod)
            x.fillStyle = '#0d090a';
            x.fillRect(46, 130, 68, 286); x.fillRect(654, 102, 68, 314);
            x.fillStyle = '#ff922b'; x.beginPath(); x.ellipse(688, 90, 30, 15, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#20e5d8'; x.beginPath(); x.arc(80, 118, 18, 0, Math.PI * 2); x.fill();
            // Heroic Emerald-Cloaked Iggy-Byte Boston Terrier Portrait!
            x.fillStyle = '#0e5a44';
            x.beginPath(); x.moveTo(298, 250); x.quadraticCurveTo(384, 215, 470, 250); x.lineTo(486, 336); x.lineTo(282, 336); x.closePath(); x.fill();
            x.strokeStyle = '#e6b54c'; x.lineWidth = 4; x.stroke();
            x.fillStyle = '#11141e';
            x.beginPath(); x.moveTo(324, 184); x.lineTo(304, 100); x.lineTo(360, 154); x.closePath(); x.fill();
            x.beginPath(); x.moveTo(444, 184); x.lineTo(464, 100); x.lineTo(408, 154); x.closePath(); x.fill();
            x.fillStyle = '#f29eb6';
            x.beginPath(); x.moveTo(328, 174); x.lineTo(314, 120); x.lineTo(352, 156); x.closePath(); x.fill();
            x.beginPath(); x.moveTo(440, 174); x.lineTo(454, 120); x.lineTo(416, 156); x.closePath(); x.fill();
            x.fillStyle = '#11141e'; x.beginPath(); x.arc(384, 212, 64, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#f8fafc';
            x.fillRect(372, 150, 24, 62);
            x.beginPath(); x.ellipse(384, 238, 42, 28, 0, 0, Math.PI * 2); x.fill();
            [354, 414].forEach((ex) => {
                x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex, 200, 15, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#472610'; x.beginPath(); x.arc(ex, 200, 10, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex + 3.5, 195, 4, 0, Math.PI * 2); x.fill();
            });
            x.fillStyle = '#090b10'; x.beginPath(); x.ellipse(384, 228, 14, 9, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#f472b6'; x.beginPath(); x.ellipse(384, 254, 11, 13, 0, 0, Math.PI * 2); x.fill();
            // Gold-beveled embossed collar & leaf brooch
            x.fillStyle = '#18d4c4'; x.fillRect(342, 272, 84, 16);
            x.fillStyle = '#e6b54c'; x.beginPath(); x.arc(384, 280, 12, 0, Math.PI * 2); x.fill();
            // Heritage gold-trimmed title crest!
            x.textAlign = 'center';
            x.strokeStyle = '#0f0804'; x.lineWidth = 10;
            x.font = 'bold 58px Georgia, serif'; x.strokeText('CYBERCRITTERS', 384, 348);
            const tg = x.createLinearGradient(0, 300, 0, 360);
            tg.addColorStop(0, '#fff4cf'); tg.addColorStop(0.55, '#f4c052'); tg.addColorStop(1, '#c97a16');
            x.fillStyle = tg; x.fillText('CYBERCRITTERS', 384, 348);
            x.fillStyle = '#4be9dc'; x.font = 'bold 24px monospace';
            x.fillText('★ FELLOWSHIP OF THE PAW · COLLECTOR EDITION ★', 384, 392);
        });
        mesh(
            new THREE.PlaneGeometry(PB.W + 0.12, 0.58),
            new THREE.MeshBasicMaterial({ map: bgPanel.tex }),
            0, 0.16, 0.008, bb
        );

        // Classic 2003 Stern Brushed Black-Steel Speaker Panel + Antique-Brass Woven Grilles + Bronze DMD Bezel!
        boxM(PB.W + 0.14, 0.30, 0.04, darkMetal, 0, -0.30, 0.002, bb);
        boxM(0.80, 0.256, 0.020, goldMat, 0, -0.30, 0.015, bb);
        boxM(0.774, 0.232, 0.018, M.std(0x0b0807, 0.4, 0.5), 0, -0.30, 0.019, bb);
        [[-0.386, -0.194], [0.386, -0.194], [-0.386, -0.406], [0.386, -0.406]].forEach(([bx, by]) => {
            cylM(0.007, 0.007, 0.012, 8, goldMat, bx, by, 0.028, bb).rotation.x = Math.PI / 2;
        });
        this.spkRingMats = [];
        for (const s of [-1, 1]) {
            const spkCol = s < 0 ? 0xffae34 : 0x20e5d8;
            const spk = cylM(0.094, 0.094, 0.016, 26, darkMetal, s * 0.48, -0.30, 0.020, bb);
            spk.rotation.x = Math.PI / 2;
            const cone = cylM(0.068, 0.032, 0.018, 22, M.std(0x161412, 0.55, 0.25), s * 0.48, -0.30, 0.024, bb);
            cone.rotation.x = Math.PI / 2;
            const dust = sphM(0.022, brassDark, s * 0.48, -0.30, 0.028, bb, 14);
            dust.scale.z = 0.55;
            const outerRingMat = M.glow(spkCol, 1.35);
            mesh(new THREE.TorusGeometry(0.096, 0.009, 8, 28), goldMat, s * 0.48, -0.30, 0.028, bb);
            mesh(new THREE.TorusGeometry(0.080, 0.004, 6, 24), outerRingMat, s * 0.48, -0.30, 0.030, bb);
            for (let sl = -3; sl <= 3; sl++) {
                boxM(0.142, 0.0045, 0.006, darkMetal, s * 0.48, -0.30 + sl * 0.022, 0.031, bb);
            }
            this.spkRingMats.push(outerRingMat);
        }
        // Floating glowing cosmic energy motes drifting gently above the playfield under the glass!
        this.playfieldMotes = [];
        const moteCols = [0x00f3ff, 0xff2bb5, 0xffe066, 0x39ff14, 0xa855f7];
        for (let mi = 0; mi < 22; mi++) {
            const mx = ((mi * 0.37) % 1 - 0.5) * (PB.W - 0.24);
            const mz = ((mi * 0.53) % 1 - 0.5) * (PB.L - 0.36);
            const my = 0.06 + (mi % 4) * 0.032;
            const mMesh = sphM(0.0065, M.glow(moteCols[mi % moteCols.length], 2.2), mx, my, mz, cab, 6);
            this.playfieldMotes.push({ mesh: mMesh, baseY: my, baseX: mx, phase: mi * 0.85, spd: 0.9 + (mi % 5) * 0.28 });
        }
        // Add crisp letter badges right on P-A-W rollover lanes, C-R-I-T standups & Squad medallions!
        const sqAbbr = ['IG', 'BL', 'GT', 'HM', 'BR', 'SP'];
        this.squadMats.forEach((_, idx) => {
            const frac = idx / (PB_SQUAD.length - 1);
            const ang = Math.PI * 1.18 + frac * Math.PI * 0.64;
            const sx = -0.075 + Math.cos(ang) * 0.285;
            const sz = 0.72 + Math.sin(ang) * 0.255;
            const sqLbl = mkTopBadge(sqAbbr[idx], 'rgba(10,8,24,0.88)', '#' + PB_SQUAD[idx].col.toString(16).padStart(6, '0'), 44);
            const sp = mesh(new THREE.PlaneGeometry(0.044, 0.044), new THREE.MeshBasicMaterial({ map: sqLbl.tex, transparent: true }), sx, 0.010, sz, cab);
            sp.rotation.x = -Math.PI / 2;
        });
        this.lanes.forEach((ln) => {
            const lLbl = mkTopBadge(ln.ch, 'rgba(6,14,28,0.92)', '#7df9ff', 58);
            const lp = mesh(new THREE.PlaneGeometry(0.050, 0.050), new THREE.MeshBasicMaterial({ map: lLbl.tex, transparent: true }), ln.x, 0.017, ln.z, cab);
            lp.rotation.x = -Math.PI / 2;
        });
        this.standups.forEach((st) => {
            const stLbl = mkTopBadge(st.ch, 'rgba(10,6,22,0.92)', '#' + st.col.toString(16).padStart(6, '0'), 58);
            const stp = mesh(new THREE.PlaneGeometry(0.048, 0.048), new THREE.MeshBasicMaterial({ map: stLbl.tex, transparent: true }), st.x - 0.012, 0.034, st.z, cab);
            stp.rotation.y = -Math.PI / 2;
        });
        this.dmd = canvasPanel(1024, 256);
        this.dmdMesh = mesh(
            new THREE.PlaneGeometry(0.76, 0.22),
            new THREE.MeshBasicMaterial({ map: this.dmd.tex }),
            0, -0.30, 0.032, bb
        );

        // ---- HIDDEN C-O-D-Y TARGETS, SECRET BUMPERS, TRAPDOOR, SWITCHES, RELICS & POP-UP STAGE ----
        this.codyBank.forEach((tg) => {
            const m = M.glow(0xfde047, 2.2);
            const bm = boxM(0.020, 0.068, 0.070, m, tg.x, -0.042, tg.z, cab);
            tg.mesh = bm; tg.mat = m;
        });
        this.secretBumpers.forEach((sb) => {
            const grp = new THREE.Group();
            grp.position.set(sb.x, -0.08, sb.z);
            cab.add(grp);
            const sm = M.glow(sb.col, 2.4);
            cylM(sb.r, sb.r * 1.05, 0.062, 18, sm, 0, 0.032, 0, grp);
            cylM(sb.r * 0.72, sb.r * 0.85, 0.022, 16, chrome, 0, 0.068, 0, grp);
            mesh(new THREE.TorusGeometry(sb.r * 1.12, 0.005, 8, 22), M.glow(0xffffff, 1.4), sb.x, 0.005, sb.z, cab).rotation.x = Math.PI / 2;
            sb.grp = grp; sb.mat = sm;
        });
        this.starSwitches.forEach((sw) => {
            const sm = M.glow(0x38bdf8, 0.45);
            const m = cylM(0.024, 0.028, 0.012, 5, sm, sw.x, 0.008, sw.z, cab);
            sw.mesh = m; sw.mat = sm;
        });
        // Secret Bonus Trapdoor Hatch (Couch-Bounce Mini-Chamber!)
        const tdGrp = new THREE.Group();
        tdGrp.position.set(this.trapdoor.x, 0, this.trapdoor.z);
        cab.add(tdGrp);
        const hole = mesh(new THREE.CircleGeometry(0.056, 20), M.flat(0x05020d), 0, 0.004, 0, tdGrp);
        hole.rotation.x = -Math.PI / 2;
        this.trapdoor.rimMat = M.glow(0xfacc15, 0.45);
        mesh(new THREE.TorusGeometry(0.058, 0.008, 8, 24), this.trapdoor.rimMat, 0, 0.009, 0, tdGrp).rotation.x = Math.PI / 2;
        const lidPiv = new THREE.Group();
        lidPiv.position.set(0, 0.012, -0.052);
        tdGrp.add(lidPiv);
        boxM(0.106, 0.012, 0.104, M.std(0x312e81, 0.35, 0.6), 0, 0, 0.052, lidPiv);
        boxM(0.082, 0.014, 0.018, M.glow(0x39ff14, 1.4), 0, 0.004, 0.052, lidPiv);
        this.trapdoor.lid = lidPiv;

        // Floating Mini UFO Saucer Flyover (rare Easter Egg!)
        this.pbUfo = new THREE.Group();
        this.pbUfo.visible = false;
        this.pbUfo.position.set(-0.5, 0.46, -0.25);
        cab.add(this.pbUfo);
        if (window.CyberTrophyModels && window.CyberTrophyModels.buildUfoSaucer) {
            const um = window.CyberTrophyModels.buildUfoSaucer(THREE);
            um.scale.setScalar(0.32);
            this.pbUfo.add(um);
        } else {
            sphM(0.09, chrome, 0, 0, 0, this.pbUfo, 14).scale.set(1, 0.28, 1);
            sphM(0.045, M.glow(0x00f3ff, 2.0), 0, 0.03, 0, this.pbUfo, 12);
        }

        // Hidden 3D Collectibles perched right around the playfield!
        this.pbRelics.forEach((rl) => {
            let rm;
            if (window.CyberTrophyModels && window.CyberTrophyModels.buildCollectibleMesh) {
                rm = window.CyberTrophyModels.buildCollectibleMesh(rl.id);
                rm.scale.setScalar(0.24);
            } else {
                rm = new THREE.Group();
                mesh(new THREE.OctahedronGeometry(0.034), M.glow(0xfde047, 2.2), 0, 0.04, 0, rm);
            }
            rm.position.set(rl.x, 0.042, rl.z);
            rm.visible = false;
            cab.add(rm);
            this.relicNodes[rl.id] = rm;
        });

        // Dedicated Rare Vault Floor Hatch + Retractable Interactive Launch Ramp (clear between ring pad & JACKPOT!)
        const RX = -0.045, RZ = -0.215;
        const hatchGrp = new THREE.Group();
        hatchGrp.position.set(RX, -0.003, RZ);
        cab.add(hatchGrp);
        // Dark shaft well
        const well = mesh(new THREE.CylinderGeometry(0.080, 0.076, 0.24, 8), M.flat(0x04020a), 0, -0.118, 0, hatchGrp);
        well.material.side = THREE.DoubleSide;
        this.rareRingMat = M.glow(0x475569, 0.12);
        mesh(new THREE.TorusGeometry(0.082, 0.0055, 8, 8), this.rareRingMat, 0, 0.005, 0, hatchGrp).rotation.x = Math.PI / 2;
        // Split armored floor hatch doors that slide open sideways when a rare object emerges!
        const doorMat = M.std(0x0f1629, 0.24, 0.84);
        const hatchDoorL = boxM(0.090, 0.008, 0.132, doorMat, -0.045, 0.004, 0, hatchGrp);
        const hatchDoorR = boxM(0.090, 0.008, 0.132, doorMat,  0.045, 0.004, 0, hatchGrp);
        boxM(0.006, 0.009, 0.104, M.glow(0x00f3ff, 0.55),  0.041, 0.005, 0, hatchDoorL);
        boxM(0.006, 0.009, 0.104, M.glow(0xff2bb5, 0.55), -0.041, 0.005, 0, hatchDoorR);
        // 4 Corner Warning Strobe Beacons framing the secret floor vault (dim flush until vault opens!)
        this.rareCornerMats = [];
        [[-0.094, -0.072], [0.094, -0.072], [-0.094, 0.072], [0.094, 0.072]].forEach(([bx, bz]) => {
            const bm = M.glow(0xfde047, 0.10);
            sphM(0.007, bm, bx, 0.008, bz, hatchGrp, 8);
            this.rareCornerMats.push(bm);
        });
        this.rareHatch = { x: RX, z: RZ, doorL: hatchDoorL, doorR: hatchDoorR };

        // Dramatic rising spotlight beam cone from the open floor vault
        this.rareBeamMat = new THREE.MeshBasicMaterial({
            color: 0xfde047, transparent: true, opacity: 0.0,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.105, 0.56, 16, 1, true), this.rareBeamMat);
        beam.position.set(RX, 0.28, RZ);
        cab.add(beam);

        // Rising Pop-Up Pedestal Stage (emerges dramatically straight out of the floor hatch!)
        this.popupStage = new THREE.Group();
        this.popupStage.position.set(RX, -0.44, RZ);
        cab.add(this.popupStage);
        cylM(0.088, 0.102, 0.032, 16, darkMetal, 0, 0, 0, this.popupStage);
        this.rareStageRingMat = M.glow(0xfde047, 2.2);
        mesh(new THREE.TorusGeometry(0.098, 0.008, 8, 24), this.rareStageRingMat, 0, 0.016, 0, this.popupStage).rotation.x = Math.PI / 2;
        this.popupSpot = new THREE.PointLight(0xfde047, 0.0, 2.2);
        this.popupSpot.position.set(RX, 0.52, RZ + 0.08);
        cab.add(this.popupSpot);

        // Retractable Interactive Launch Ramp aimed straight at the emerged 3D object!
        this.rareRampCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(RX, 0.010, 0.26),
            new THREE.Vector3(RX, 0.068, 0.14),
            new THREE.Vector3(RX, 0.148, 0.03),
            new THREE.Vector3(RX, 0.215, RZ + 0.04)
        ]);
        const rampGrp = new THREE.Group();
        rampGrp.position.set(0, -0.18, 0);
        cab.add(rampGrp);
        const rampDeckMat = new THREE.MeshStandardMaterial({
            color: 0x0f172a, emissive: 0x00f3ff, emissiveIntensity: 0.42,
            roughness: 0.22, metalness: 0.72, transparent: true, opacity: 0.88
        });
        const rampRailMat = M.glow(0xfde047, 2.2);
        const deckPts = 14;
        for (let i = 0; i < deckPts; i++) {
            const p0 = this.rareRampCurve.getPoint(i / deckPts);
            const p1 = this.rareRampCurve.getPoint((i + 1) / deckPts);
            const mid = p0.clone().add(p1).multiplyScalar(0.5);
            const segLen = p0.distanceTo(p1);
            const seg = boxM(0.118, 0.008, segLen + 0.006, rampDeckMat, mid.x, mid.y - 0.006, mid.z, rampGrp);
            seg.lookAt(p1);
        }
        // Dual glowing neon side rails along the ramp
        [-0.062, 0.062].forEach((ox) => {
            const rCurve = new THREE.CatmullRomCurve3(
                this.rareRampCurve.getPoints(10).map((p) => new THREE.Vector3(p.x + ox, p.y + 0.014, p.z))
            );
            const railMesh = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 18, 0.006, 6, false), rampRailMat);
            rampGrp.add(railMesh);
        });
        // Pulsing launch chevrons pointing straight up toward the rare model!
        this.rareRampChevrons = [];
        for (let ci = 0; ci < 4; ci++) {
            const u = 0.14 + ci * 0.22;
            const pt = this.rareRampCurve.getPoint(u);
            const nxt = this.rareRampCurve.getPoint(Math.min(1, u + 0.06));
            const cm = M.glow(0x00f3ff, 2.4);
            const arrow = mesh(new THREE.ConeGeometry(0.028, 0.042, 3), cm, pt.x, pt.y + 0.006, pt.z, rampGrp);
            arrow.lookAt(nxt.x, nxt.y + 0.006, nxt.z);
            arrow.rotateX(Math.PI / 2);
            arrow.scale.set(1.0, 1.0, 0.22);
            this.rareRampChevrons.push(cm);
        }
        this.rareRampDeckMat = rampDeckMat;
        this.rareRampRailMat = rampRailMat;
        this.rareRamp = rampGrp;

        this.paintDMD();
    }

    spawnSparks(x, z, col, count) {
        const n = Math.min(count || 7, 10);
        const cHex = col || 0xfacc15;
        if (!this._sparkGeo) this._sparkGeo = new THREE.SphereGeometry(0.010, 6, 4);
        if (!this._sparkMats) this._sparkMats = new Map();
        let sm = this._sparkMats.get(cHex);
        if (!sm) { sm = M.glow(cHex, 2.8); this._sparkMats.set(cHex, sm); }
        // Hard cap active sparks so rapid multiball never bloats scene graph
        while (this.sparks.length + n > 64) {
            const old = this.sparks.shift();
            this.cab.remove(old.mesh);
        }
        for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.5 + Math.random() * 1.4;
            const p = new THREE.Mesh(this._sparkGeo, sm);
            p.position.set(x, 0.055, z);
            this.cab.add(p);
            this.sparks.push({ mesh: p, vx: Math.cos(ang) * spd, vy: 0.65 + Math.random() * 0.7, vz: Math.sin(ang) * spd, life: 0.32 + Math.random() * 0.18 });
        }
        if (this.impactLight) {
            this.impactLight.color.setHex(col || 0x00f3ff);
            this.impactLight.position.set(x, 0.18, z);
            this.impactLightT = 0.24;
        }
    }

    spawnShockwave(x, z, col, maxR) {
        if (!this._swGeo) this._swGeo = new THREE.RingGeometry(0.022, 0.044, 24);
        if (this.shockwaves.length >= 12) {
            const old = this.shockwaves.shift();
            this.cab.remove(old.mesh);
            if (old.mat) old.mat.dispose();
        }
        const rm = new THREE.MeshBasicMaterial({
            color: col || 0x00f3ff, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false
        });
        const ring = new THREE.Mesh(this._swGeo, rm);
        ring.position.set(x, 0.014, z);
        ring.rotation.x = -Math.PI / 2;
        this.cab.add(ring);
        this.shockwaves.push({ mesh: ring, mat: rm, life: 0.42, maxLife: 0.42, maxR: maxR || 4.8 });
    }

    setDMD(text, sub, color, mode, dur) {
        const prevCol = (this.dmdAnim && this.dmdAnim.color) || '#00f3ff';
        const prevMode = (this.dmdAnim && this.dmdAnim.mode) || 'score';
        this.dmdAnim = {
            text, sub: sub || '', color: color || '#00f3ff', mode: mode || 'hit',
            t: 0, dur: dur || 1.9, prevColor: prevCol, prevMode: prevMode
        };
        this.dmdDirty = true;
    }

    _ensureDmdDotMask() {
        if (this._dmdDotMask) return this._dmdDotMask;
        const mcv = document.createElement('canvas');
        mcv.width = 1024; mcv.height = 256;
        const mc = mcv.getContext('2d');
        // Authentic 128x32 RGB LED cavity grille (crisp circular phosphor apertures + sleek bezel trim)
        mc.fillStyle = 'rgba(3,2,8,0.40)';
        mc.fillRect(0, 0, 1024, 256);
        mc.globalCompositeOperation = 'destination-out';
        for (let py = 4; py < 256; py += 8) {
            for (let px = 4; px < 1024; px += 8) {
                mc.beginPath();
                mc.arc(px, py, 3.22, 0, Math.PI * 2);
                mc.fill();
            }
        }
        mc.globalCompositeOperation = 'source-over';
        const topSheen = mc.createLinearGradient(0, 0, 0, 106);
        topSheen.addColorStop(0, 'rgba(255,255,255,0.08)');
        topSheen.addColorStop(0.6, 'rgba(0,243,255,0.02)');
        topSheen.addColorStop(1, 'rgba(255,255,255,0)');
        mc.fillStyle = topSheen;
        mc.fillRect(0, 0, 1024, 106);
        mc.strokeStyle = 'rgba(255,255,255,0.12)';
        mc.lineWidth = 4;
        mc.strokeRect(2, 2, 1020, 252);
        this._dmdDotMask = mcv;
        return mcv;
    }

    paintDMD() {
        if (!this.dmd || !this.dmd.ctx) return;
        const x = this.dmd.ctx, W = 1024, H = 256;
        const a = this.dmdAnim;
        const T = this.t;
        const at = a.t || 0;
        const pulse = 0.58 + 0.42 * Math.sin(T * 14);
        const scorePulse = Math.max(0, Math.min(1, this._dmdScoreFlash || 0));

        x.save();
        // Authentic 2003 Stern warm-amber phosphor chamber with radial orange LED glow
        x.fillStyle = '#090401'; x.fillRect(0, 0, W, H);
        const amb = x.createRadialGradient(W / 2, H / 2, 24, W / 2, H / 2, 540);
        amb.addColorStop(0, 'rgba(255,148,28,0.28)');
        amb.addColorStop(0.62, 'rgba(130,44,4,0.16)');
        amb.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = amb; x.fillRect(0, 0, W, H);

        // Ambient twinkling phosphor dust pixels (gives idle & alerts real depth)
        for (let si = 0; si < 18; si++) {
            const tw = 0.25 + 0.75 * Math.max(0, Math.sin(T * 3.4 + si * 2.17));
            const sx = ((si * 173 + 37) % (W - 40)) + 20;
            const sy = ((si * 97 + 19) % (H - 36)) + 18;
            x.fillStyle = si % 3 === 0 ? a.color : (si % 2 ? '#fde047' : '#ffffff');
            x.globalAlpha = tw * 0.22;
            x.fillRect(sx, sy, 6, 6);
        }
        x.globalAlpha = 1;

        // Helper: animated miniature Iggy-Byte Boston Terrier mascot on HD DMD!
        const drawDmdIggy = (cx, cy, sc, blink, happy) => {
            x.save(); x.translate(cx, cy); x.scale(sc, sc);
            const earBob = Math.sin(T * (happy ? 10 : 6)) * (happy ? 4 : 2.5);
            x.shadowColor = '#62f2e4'; x.shadowBlur = 10;
            x.strokeStyle = '#62f2e4'; x.lineWidth = 3.5;
            x.beginPath(); x.arc(0, 2, 34, 0, Math.PI * 2); x.stroke();
            x.shadowBlur = 0;
            x.fillStyle = '#181c28';
            x.beginPath(); x.moveTo(-18, -8); x.lineTo(-26, -34 + earBob); x.lineTo(-6, -18); x.closePath(); x.fill();
            x.beginPath(); x.moveTo( 18, -8); x.lineTo( 26, -34 - earBob); x.lineTo( 6, -18); x.closePath(); x.fill();
            x.fillStyle = '#f28db2';
            x.beginPath(); x.moveTo(-16, -10); x.lineTo(-22, -28 + earBob); x.lineTo(-9, -17); x.closePath(); x.fill();
            x.beginPath(); x.moveTo( 16, -10); x.lineTo( 22, -28 - earBob); x.lineTo( 9, -17); x.closePath(); x.fill();
            x.fillStyle = '#181c28'; x.beginPath(); x.arc(0, 0, 22, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#f8fafc'; x.fillRect(-4, -20, 8, 22);
            x.beginPath(); x.ellipse(0, 10, 14, 9, 0, 0, Math.PI * 2); x.fill();
            [-9, 9].forEach((ex) => {
                if (blink) {
                    x.strokeStyle = '#ffffff'; x.lineWidth = 2.5;
                    x.beginPath(); x.moveTo(ex - 4, -2); x.lineTo(ex + 4, -2); x.stroke();
                } else if (happy) {
                    x.strokeStyle = '#fde047'; x.lineWidth = 3;
                    x.beginPath(); x.arc(ex, 0, 4.5, Math.PI, 0); x.stroke();
                } else {
                    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex, -2, 5.5, 0, Math.PI * 2); x.fill();
                    x.fillStyle = '#4a2610'; x.beginPath(); x.arc(ex, -2, 3.6, 0, Math.PI * 2); x.fill();
                    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex + 1.5, -3.5, 1.4, 0, Math.PI * 2); x.fill();
                }
            });
            x.fillStyle = '#f28db2';
            x.beginPath(); x.arc(-16, 6, 3.5, 0, Math.PI * 2); x.arc(16, 6, 3.5, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#090b10'; x.beginPath(); x.ellipse(0, 6, 5, 3.2, 0, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#62f2e4'; x.lineWidth = 2.5;
            x.beginPath(); x.moveTo(-14, 24); x.lineTo(14, 24); x.stroke();
            x.fillStyle = '#0a1220'; x.beginPath(); x.arc(0, 24, 5, 0, Math.PI * 2); x.fill(); x.stroke();
            x.restore();
        };
        // Helper: retro bowling-alley flying pin silhouette!
        const drawPin = (px, py, rot, sc, col) => {
            x.save(); x.translate(px, py); x.rotate(rot); x.scale(sc, sc);
            x.fillStyle = col || '#f8fafc';
            x.beginPath(); x.ellipse(0, 14, 11, 20, 0, 0, Math.PI * 2); x.fill();
            x.beginPath(); x.arc(0, -14, 7.5, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#ff0066'; x.fillRect(-7, -5, 14, 5);
            x.restore();
        };
        // Helper: chunky glowing phosphor arcade banner headline!
        const drawBannerText = (txt, cy, sz, fg, sh) => {
            x.save();
            x.font = `bold ${sz}px monospace`;
            x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillStyle = sh || '#0b031a';
            x.fillText(txt, W / 2 + 5, cy + 5);
            x.lineWidth = 9; x.strokeStyle = '#090418'; x.strokeText(txt, W / 2, cy);
            x.shadowColor = fg; x.shadowBlur = 18;
            x.fillStyle = fg; x.fillText(txt, W / 2, cy);
            x.shadowBlur = 0;
            // Crisp bright inner core highlight on top half
            x.globalAlpha = 0.28;
            x.fillStyle = '#ffffff';
            x.fillText(txt, W / 2, cy - 2);
            x.restore();
        };

        // ---- EXPANDED ARCADE DMD MINI-MOVIE ENGINE (1024×256) ----
        // Auto-detect richer animation mode from alert text/sub without touching callers
        const _txt = String(a.text || '').toUpperCase();
        const _sub = String(a.sub || '').toUpperCase();
        const isLaunchReady = _sub.includes('LAUNCH') || _txt.includes('HOLD SPACE');
        let dMode = a.mode || 'hit';
        if (isLaunchReady) dMode = 'ready';
        else if (_txt.includes('GAME OVER')) dMode = 'gameover';
        else if (_txt.includes('HIGH SCORE') || _txt.includes('NEW RECORD')) dMode = 'highscore';
        else if (_txt.includes('EXTRA BALL')) dMode = 'extra';
        else if (_txt.includes('SKILL')) dMode = 'skill';
        else if (_txt.includes('COMBO')) dMode = 'combo';
        else if (_txt.includes('RAMP') || _txt.includes('ORBIT') || _txt.includes('LOOP')) dMode = 'ramp';
        else if (_txt.includes('BONUS')) dMode = 'bonus';
        else if (_txt.includes('BUMPER') || _txt.includes('SLING')) dMode = 'bumper';
        else if (_txt.includes('TILT')) dMode = 'tilt';
        else if (_txt.includes('SAVE') || _txt.includes('SHIELD')) dMode = 'save';

        // Helper: pixel firework burst
        const drawFirework = (cx, cy, phase, colA, colB, rad) => {
            const p = phase % 1;
            const rays = 14;
            const r = p * (rad || 88);
            const alpha = Math.max(0, 1 - p * 0.90);
            x.save();
            x.globalAlpha = alpha;
            for (let i = 0; i < rays; i++) {
                const ang = (i / rays) * Math.PI * 2 + phase * 0.4;
                const fx = cx + Math.cos(ang) * r;
                const fy = cy + Math.sin(ang) * r * 0.68;
                x.fillStyle = (i % 2 === 0) ? colA : colB;
                x.shadowColor = x.fillStyle; x.shadowBlur = 8;
                x.fillRect(fx - 4, fy - 4, 8, 8);
                // Short spark tail
                x.fillRect(cx + Math.cos(ang) * r * 0.72 - 2, cy + Math.sin(ang) * r * 0.48 - 2, 4, 4);
            }
            x.restore();
        };

        // Helper: cyber-paw emblem
        const drawCyberPaw = (cx, cy, sc, col) => {
            x.save(); x.translate(cx, cy); x.scale(sc, sc);
            x.fillStyle = col;
            x.shadowColor = col; x.shadowBlur = 10;
            x.beginPath(); x.ellipse(0, 10, 20, 15, 0, 0, Math.PI * 2); x.fill();
            [[-18,-10],[-6,-20],[8,-20],[20,-10]].forEach((t) => {
                x.beginPath(); x.ellipse(t[0], t[1], 7, 9, 0, 0, Math.PI * 2); x.fill();
            });
            x.restore();
        };

        // Smooth phosphor shutter/wipe transition on first 0.28s of any new DMD screen
        const transEase = (at < 0.28 && dMode !== 'score' && dMode !== 'attract') ? (1 - at / 0.28) : 0;
        if (transEase > 0) {
            const ease = transEase * transEase;
            const prevCol = a.prevColor || a.color;
            x.fillStyle = prevCol;
            x.globalAlpha = ease * 0.22;
            x.fillRect(0, 0, W, H);
            const wipeX = W * (1 - ease);
            x.fillStyle = a.color;
            x.globalAlpha = ease * 0.72;
            x.fillRect(wipeX - 30, 0, 38, H);
            x.fillStyle = '#ffffff';
            x.globalAlpha = ease * 0.45;
            x.fillRect(wipeX - 6, 0, 8, H);
            x.globalAlpha = 1;
        }

        if (dMode === 'ready') {
            // Cycling attract/launch showcase (6 distinct animations every 3.0s + segmented LED plunger meter!)
            const cycle = Math.floor(T / 3.0) % 6;
            const charge = Math.max(0, Math.min(1, this.plungerCharge || 0));
            if (cycle === 0) {
                // Synthwave perspective horizon grid + neon sun
                const sunG = x.createRadialGradient(W / 2, 138, 12, W / 2, 138, 140);
                sunG.addColorStop(0, 'rgba(255,224,102,0.55)');
                sunG.addColorStop(0.5, 'rgba(255,0,160,0.22)');
                sunG.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = sunG; x.fillRect(0, 0, W, H);
                x.strokeStyle = 'rgba(0,243,255,0.42)'; x.lineWidth = 2.5;
                for (let gx = -5; gx <= 5; gx++) {
                    x.beginPath(); x.moveTo(W / 2 + gx * 48, 152); x.lineTo(W / 2 + gx * 140, H); x.stroke();
                }
                for (let gy = 0; gy < 6; gy++) {
                    const f = ((gy / 6 + T * 0.45) % 1);
                    const y = 152 + f * f * (H - 152);
                    x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke();
                }
            } else if (cycle === 1) {
                // Sweeping sonar / radar waves with target blips
                [136, W - 136].forEach((cx) => {
                    const r = 24 + ((T * 78) % 92);
                    x.strokeStyle = 'rgba(0,243,255,0.55)'; x.lineWidth = 4;
                    x.beginPath(); x.arc(cx, H / 2, r, 0, Math.PI * 2); x.stroke();
                    x.strokeStyle = '#39ff14'; x.lineWidth = 3;
                    const ang = T * 3.8;
                    x.beginPath(); x.moveTo(cx, H / 2); x.lineTo(cx + Math.cos(ang) * 84, H / 2 + Math.sin(ang) * 84); x.stroke();
                    x.fillStyle = '#fde047';
                    x.beginPath(); x.arc(cx + Math.cos(ang - 0.5) * 48, H / 2 + Math.sin(ang - 0.5) * 48, 5, 0, Math.PI * 2); x.fill();
                });
            } else if (cycle === 2) {
                // Classic bowling pin burst + rolling comet ball
                const pT = (T * 0.75) % 1;
                drawPin(128 - pT * 34, 126 - Math.sin(pT * Math.PI) * 38, -T * 5.5, 1.08, '#ffffff');
                drawPin(W - 128 + pT * 34, 126 - Math.sin(pT * Math.PI) * 38, T * 5.5, 1.08, '#ffe066');
                const bx = ((T * 420) % (W + 140)) - 70;
                const cg = x.createLinearGradient(bx - 160, 0, bx, 0);
                cg.addColorStop(0, 'rgba(0,243,255,0)'); cg.addColorStop(1, '#00f3ff');
                x.strokeStyle = cg; x.lineWidth = 10;
                x.beginPath(); x.moveTo(bx - 160, H - 36); x.lineTo(bx, H - 36); x.stroke();
                x.fillStyle = '#fff'; x.beginPath(); x.arc(bx, H - 36, 9, 0, Math.PI * 2); x.fill();
            } else if (cycle === 3) {
                // CyberCritters cyber-paw matrix + sparkling fireworks
                drawCyberPaw(120, 128, 1.15 + Math.sin(T * 5) * 0.08, 'rgba(0,243,255,0.45)');
                drawCyberPaw(W - 120, 128, 1.15 + Math.cos(T * 5) * 0.08, 'rgba(255,45,166,0.45)');
                drawFirework(230, 88, T * 0.9, '#00f3ff', '#ffe066', 64);
                drawFirework(W - 230, 96, T * 0.9 + 0.45, '#ff2da6', '#39ff14', 68);
            } else if (cycle === 4) {
                // Racing neon chevrons & strobe light chase
                for (let ch = 0; ch < 9; ch++) {
                    const cx = ((ch * 130 + T * 340) % (W + 130)) - 65;
                    x.strokeStyle = ch % 2 ? 'rgba(0,243,255,0.38)' : 'rgba(255,45,166,0.32)';
                    x.lineWidth = 10;
                    x.beginPath(); x.moveTo(cx - 24, 34); x.lineTo(cx + 16, H / 2); x.lineTo(cx - 24, H - 34); x.stroke();
                }
            } else {
                // CyberCritter Parade — bouncing Iggy mascots & spinning paw emblems across the matrix
                const pxA = ((T * 210) % (W + 180)) - 90;
                const pxB = (pxA + W * 0.5 + 90) % (W + 180) - 90;
                drawDmdIggy(pxA, 128 + Math.sin(T * 10) * 18, 1.35, (T % 2.4) > 2.25, true);
                drawCyberPaw(pxB, 128 + Math.cos(T * 10) * 14, 1.25, 'rgba(0,243,255,0.65)');
                drawFirework(W / 2, 72, T * 0.9, '#fde047', '#ff2da6', 78);
            }
            // Segmented LED plunger power bar at bottom whenever holding launch!
            if (charge > 0.02) {
                const segs = 24, bw = W - 430, sw = bw / segs;
                x.fillStyle = 'rgba(8,10,20,0.92)'; x.fillRect(184, H - 46, bw + 122, 24);
                const lit = Math.ceil(charge * segs);
                for (let si = 0; si < segs; si++) {
                    const col = si < 11 ? '#39ff14' : (si < 18 ? '#fde047' : '#ff2255');
                    x.fillStyle = si < lit ? col : 'rgba(255,255,255,0.08)';
                    x.shadowColor = si < lit ? col : 'transparent'; x.shadowBlur = si < lit ? 8 : 0;
                    x.fillRect(190 + si * sw + 2, H - 41, sw - 5, 14);
                }
                x.shadowBlur = 0;
                x.strokeStyle = charge > 0.82 ? '#fde047' : '#00f3ff'; x.lineWidth = 2.5;
                x.strokeRect(184, H - 46, bw + 122, 24);
                x.font = 'bold 17px monospace'; x.textAlign = 'right';
                x.fillStyle = charge > 0.82 ? '#fde047' : '#67e8f9';
                x.fillText(`PWR ${Math.round(charge * 100)}%`, 184 + bw + 114, H - 28);
            }
        } else if (dMode === 'ring') {
            const grad = x.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 520);
            grad.addColorStop(0, `rgba(255,212,60,${0.48 * pulse})`);
            grad.addColorStop(0.45, 'rgba(0,243,255,0.22)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = grad; x.fillRect(0, 0, W, H);
            for (let ri = 0; ri < 6; ri++) {
                const rad = (((T * 180 + ri * 90) % 540) + 18);
                x.strokeStyle = ri % 2 ? 'rgba(255,213,74,0.55)' : 'rgba(0,243,255,0.45)';
                x.lineWidth = 5;
                x.beginPath(); x.ellipse(W / 2, H / 2, rad * 1.4, rad * 0.45, 0, 0, Math.PI * 2); x.stroke();
            }
            const rx = Math.max(14, Math.abs(Math.cos(T * 6.0)) * 74);
            [115, W - 115].forEach((cx) => {
                x.strokeStyle = '#ffd54a'; x.lineWidth = 12;
                x.beginPath(); x.ellipse(cx, H / 2, rx, 76, 0, 0, Math.PI * 2); x.stroke();
                x.strokeStyle = '#00f3ff'; x.lineWidth = 4;
                x.beginPath(); x.arc(cx, H / 2, 28 + ((T * 80) % 48), 0, Math.PI * 2); x.stroke();
            });
            for (let si = 0; si < 12; si++) {
                const ang = (si / 12) * Math.PI * 2 + T * 2.2;
                const d = 60 + ((T * 240 + si * 35) % 420);
                x.fillStyle = si % 2 ? '#ffe066' : '#ff2bb5';
                x.beginPath(); x.arc(W / 2 + Math.cos(ang) * d, H / 2 + Math.sin(ang) * d * 0.36, 7, 0, Math.PI * 2); x.fill();
            }
        } else if (dMode === 'boss') {
            const fire = x.createLinearGradient(0, H, 0, 0);
            fire.addColorStop(0, `rgba(255,50,15,${0.48 * pulse})`);
            fire.addColorStop(1, 'rgba(20,5,30,0)');
            x.fillStyle = fire; x.fillRect(0, 0, W, H);
            const prog = Math.min(1, at * 2.2);
            const shake = prog > 0.35 && prog < 0.78 ? Math.sin(T * 58) * 14 : 0;
            const bx = Math.min(W * 0.5 - 30, 40 + prog * 680);
            const bg = x.createLinearGradient(Math.max(0, bx - 180), 0, bx, 0);
            bg.addColorStop(0, 'rgba(0,243,255,0)'); bg.addColorStop(1, '#ffe066');
            x.strokeStyle = bg; x.lineWidth = 18;
            x.beginPath(); x.moveTo(Math.max(0, bx - 180), H / 2); x.lineTo(bx, H / 2); x.stroke();
            x.fillStyle = '#ffffff'; x.beginPath(); x.arc(bx, H / 2, 19, 0, Math.PI * 2); x.fill();
            const flap = Math.sin(T * 18) * 26;
            [125, W - 125].forEach((cx) => {
                x.save(); x.translate(cx + shake, 128);
                x.strokeStyle = '#ff4d2e'; x.lineWidth = 8;
                x.beginPath(); x.moveTo(-24, 0); x.lineTo(-76, -42 + flap); x.lineTo(-64, 30);
                x.moveTo( 24, 0); x.lineTo( 76, -42 + flap); x.lineTo( 64, 30); x.stroke();
                x.fillStyle = '#241232'; x.fillRect(-30, -36, 60, 66);
                x.fillStyle = '#ff2200';
                x.beginPath(); x.arc(-11, -10, 8, 0, Math.PI * 2); x.arc(11, -10, 8, 0, Math.PI * 2); x.fill();
                x.restore();
            });
            const hpPct = this.bossDefeated ? 0 : (this.bossHP / 3);
            x.fillStyle = '#1f0b14'; x.fillRect(282, 214, 460, 20);
            x.fillStyle = '#ff3311'; x.fillRect(282, 214, 460 * hpPct, 20);
            x.strokeStyle = '#fde047'; x.lineWidth = 3; x.strokeRect(282, 214, 460, 20);
        } else if (dMode === 'blade') {
            const sweep = Math.min(1, at * 2.5);
            x.strokeStyle = 'rgba(57,255,20,0.45)'; x.lineWidth = 34;
            x.beginPath(); x.moveTo(40, 224); x.lineTo(40 + 944 * sweep, 26); x.stroke();
            x.strokeStyle = '#39ff14'; x.lineWidth = 14;
            x.beginPath(); x.moveTo(40, 224); x.lineTo(40 + 944 * sweep, 26); x.stroke();
            x.strokeStyle = '#ffffff'; x.lineWidth = 5;
            x.beginPath(); x.moveTo(40, 224); x.lineTo(40 + 944 * sweep, 26); x.stroke();
            for (let li = 0; li < 3; li++) {
                const on = li < this.bladeLocks || this.multiballActive;
                x.fillStyle = on ? '#39ff14' : '#1e293b';
                x.beginPath(); x.arc(352 + li * 160, 218, 17, 0, Math.PI * 2); x.fill();
                x.strokeStyle = '#fde047'; x.lineWidth = 4; x.stroke();
            }
        } else if (dMode === 'multiball' || dMode === 'jackpot') {
            const sq = 32;
            const rb = ['#ff3b5c', '#ff9f43', '#ffe066', '#39ff14', '#00f3ff', '#a855f7', '#ff2bb5'];
            for (let c = 0; c < Math.ceil(W / sq); c++) {
                x.fillStyle = rb[(c + Math.floor(T * 10)) % rb.length];
                x.fillRect(c * sq, 0, sq - 2, 18);
                x.fillRect(c * sq, H - 18, sq - 2, 18);
            }
            const bg = x.createLinearGradient(0, 0, W, 0);
            bg.addColorStop(0, `rgba(255,0,160,${0.36 * pulse})`);
            bg.addColorStop(0.5, `rgba(255,214,60,${0.40 * pulse})`);
            bg.addColorStop(1, `rgba(0,243,255,${0.36 * pulse})`);
            x.fillStyle = bg; x.fillRect(0, 18, W, H - 36);
            x.fillStyle = 'rgba(255,255,255,0.11)';
            for (let r = -2; r < 10; r++) {
                const rx = ((r * 148 + T * 300) % (W + 280)) - 140;
                x.beginPath(); x.moveTo(rx, 0); x.lineTo(rx + 56, 0); x.lineTo(rx - 44, H); x.lineTo(rx - 100, H); x.closePath(); x.fill();
            }
            drawFirework(165, 92, T * 1.4, '#ffe066', '#00f3ff', 92);
            drawFirework(W - 165, 92, T * 1.4 + 0.5, '#ff2da6', '#39ff14', 92);
            const pT = (at * 0.9) % 1.0;
            for (let pi = 0; pi < 6; pi++) {
                const dir = pi < 3 ? -1 : 1;
                const k = pi % 3;
                const px = W / 2 + dir * (160 + pT * 310 + k * 42);
                const py = 128 + (k - 1) * 44 - Math.sin(pT * Math.PI) * 58;
                drawPin(px, py, dir * (T * 9 + k * 1.4), 1.05, pi % 2 ? '#ffffff' : '#ffe066');
            }
            if (dMode === 'multiball') {
                // Multi-orb vortex on flanks
                [108, W - 108].forEach((cx) => {
                    for (let m = 0; m < 3; m++) {
                        const ma = T * 7 + (m * Math.PI * 2) / 3;
                        x.fillStyle = m === 0 ? '#fff' : (m === 1 ? '#00f3ff' : '#ff2da6');
                        x.beginPath(); x.arc(cx + Math.cos(ma) * 34, 128 + Math.sin(ma) * 34, 11, 0, Math.PI * 2); x.fill();
                    }
                });
            }
        } else if (dMode === 'bumper') {
            // Expanding shockwave rings + spark bursts on both flanks
            [116, W - 116].forEach((cx) => {
                for (let ri = 0; ri < 3; ri++) {
                    const rr = ((at * 260 + ri * 38) % 98) + 12;
                    x.strokeStyle = ri === 0 ? '#ffe066' : a.color;
                    x.lineWidth = 5;
                    x.globalAlpha = Math.max(0.1, 1 - rr / 110);
                    x.beginPath(); x.arc(cx, H / 2, rr, 0, Math.PI * 2); x.stroke();
                }
            });
            x.globalAlpha = 1;
            drawFirework(116, H / 2, at * 2.2, '#ffffff', a.color, 76);
            drawFirework(W - 116, H / 2, at * 2.2 + 0.25, '#ffe066', a.color, 76);
        } else if (dMode === 'combo') {
            // Jagged lightning bolts flashing across sides
            [92, W - 92].forEach((cx) => {
                x.strokeStyle = pulse > 0.5 ? '#ffe066' : '#00f3ff';
                x.lineWidth = 7;
                x.beginPath();
                x.moveTo(cx - 18, 28);
                x.lineTo(cx + 22, 92);
                x.lineTo(cx - 12, 118);
                x.lineTo(cx + 26, 224);
                x.stroke();
            });
        } else if (dMode === 'ramp') {
            // Diagonal speedlines + sweeping comet arc
            x.strokeStyle = 'rgba(0,243,255,0.42)'; x.lineWidth = 6;
            for (let s = 0; s < 10; s++) {
                const sy = ((s * 34 + T * 240) % H);
                x.beginPath(); x.moveTo(0, sy + 28); x.lineTo(W, sy - 28); x.stroke();
            }
            const rp = (at * 1.4) % 1;
            const rx = 60 + rp * (W - 120);
            const ry = 196 - Math.sin(rp * Math.PI) * 145;
            x.fillStyle = '#ffe066'; x.beginPath(); x.arc(rx, ry, 14, 0, Math.PI * 2); x.fill();
        } else if (dMode === 'skill') {
            // Crosshair lock-on + burst
            [116, W - 116].forEach((cx) => {
                const r = 46 + Math.sin(T * 18) * 10;
                x.strokeStyle = '#39ff14'; x.lineWidth = 4;
                x.beginPath(); x.arc(cx, H / 2, r, 0, Math.PI * 2); x.stroke();
                x.beginPath();
                x.moveTo(cx - r - 14, H / 2); x.lineTo(cx + r + 14, H / 2);
                x.moveTo(cx, H / 2 - r - 14); x.lineTo(cx, H / 2 + r + 14);
                x.stroke();
            });
            drawFirework(W / 2, H / 2, at * 1.5, '#39ff14', '#ffe066', 110);
        } else if (dMode === 'bonus') {
            // Animated ticker bar + firework pops
            for (let b = 0; b < 14; b++) {
                const on = ((b + Math.floor(T * 16)) % 3) === 0;
                x.fillStyle = on ? '#ffe066' : 'rgba(0,243,255,0.22)';
                x.fillRect(60 + b * 66, 20, 48, 12);
                x.fillRect(60 + b * 66, H - 32, 48, 12);
            }
            drawFirework(140, 128, T * 1.1, '#00f3ff', '#ffe066', 74);
            drawFirework(W - 140, 128, T * 1.1 + 0.5, '#39ff14', '#ff2da6', 74);
        } else if (dMode === 'extra') {
            // Pulsing golden starburst
            [116, W - 116].forEach((cx) => {
                x.strokeStyle = '#fde047'; x.lineWidth = 6;
                for (let k = 0; k < 10; k++) {
                    const ang = (k / 10) * Math.PI * 2 + T * 4;
                    x.beginPath();
                    x.moveTo(cx + Math.cos(ang) * 18, H / 2 + Math.sin(ang) * 18);
                    x.lineTo(cx + Math.cos(ang) * (58 + pulse * 26), H / 2 + Math.sin(ang) * (58 + pulse * 26));
                    x.stroke();
                }
            });
        } else if (dMode === 'highscore') {
            // Confetti shower + shimmering crowns
            const cols = ['#ffe066', '#00f3ff', '#ff2da6', '#39ff14', '#ffffff'];
            for (let c = 0; c < 36; c++) {
                const cx = (c * 37 + Math.sin(T * 3 + c) * 18) % W;
                const cy = (c * 29 + T * (90 + (c % 5) * 28)) % H;
                x.fillStyle = cols[c % cols.length];
                x.fillRect(cx, cy, 10, 6);
            }
            [116, W - 116].forEach((cx) => {
                x.fillStyle = '#fde047';
                x.beginPath();
                x.moveTo(cx - 32, 162); x.lineTo(cx - 36, 108); x.lineTo(cx - 14, 134);
                x.lineTo(cx, 96); x.lineTo(cx + 14, 134); x.lineTo(cx + 36, 108);
                x.lineTo(cx + 32, 162); x.closePath(); x.fill();
            });
        } else if (dMode === 'gameover') {
            // Retro CRT scanline power-down + rising pixel embers
            const band = Math.max(8, H * Math.max(0.18, 1 - at * 0.45));
            x.fillStyle = 'rgba(255,30,70,0.16)';
            x.fillRect(0, (H - band) / 2, W, band);
            for (let e = 0; e < 24; e++) {
                const ex = (e * 47 + Math.sin(T * 2 + e) * 12) % W;
                const ey = H - ((e * 31 + T * 75) % H);
                x.fillStyle = e % 2 ? '#ff3355' : '#ff9933';
                x.fillRect(ex, ey, 6, 6);
            }
        } else if (dMode === 'vault') {
            const wc = ['#ff2bb5', '#00f3ff', '#ffe066', '#39ff14', '#a855f7', '#ff6b1a'];
            [124, W - 124].forEach((cx) => {
                x.save(); x.translate(cx, H / 2); x.rotate(T * 5.2);
                for (let sp = 0; sp < 6; sp++) {
                    const a0 = (sp / 6) * Math.PI * 2, a1 = ((sp + 1) / 6) * Math.PI * 2;
                    x.fillStyle = wc[sp]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 72, a0, a1); x.closePath(); x.fill();
                }
                x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 72, 0, Math.PI * 2); x.stroke();
                x.restore();
            });
        } else if (dMode === 'launch') {
            const prog = Math.min(1, at * 1.9);
            for (let ch = 0; ch < 8; ch++) {
                const cx = ((ch * 140 + T * 520) % (W + 120)) - 60;
                x.strokeStyle = 'rgba(0,243,255,0.45)'; x.lineWidth = 10;
                x.beginPath(); x.moveTo(cx - 26, 36); x.lineTo(cx + 16, H / 2); x.lineTo(cx - 26, H - 36); x.stroke();
            }
            const bx = 90 + prog * 844;
            const gr = x.createLinearGradient(Math.max(20, bx - 240), 0, bx, 0);
            gr.addColorStop(0, 'rgba(0,243,255,0)'); gr.addColorStop(1, '#39ff14');
            x.strokeStyle = gr; x.lineWidth = 22;
            x.beginPath(); x.moveTo(Math.max(20, bx - 240), 212); x.lineTo(bx, 212); x.stroke();
            x.fillStyle = '#ffffff'; x.beginPath(); x.arc(bx, 212, 18, 0, Math.PI * 2); x.fill();
        } else if (dMode === 'tilt') {
            const sw = Math.sin(T * 24) * 52;
            // Glitch static bars
            for (let g = 0; g < 5; g++) {
                const gy = ((g * 53 + Math.floor(T * 60) * 19) % H);
                x.fillStyle = 'rgba(255,34,68,0.22)';
                x.fillRect(0, gy, W, 6);
            }
            [112, W - 112].forEach((cx) => {
                x.strokeStyle = '#ff2244'; x.lineWidth = 8;
                x.beginPath(); x.moveTo(cx, 32); x.lineTo(cx + sw, 172); x.stroke();
                x.fillStyle = '#ff2244'; x.beginPath(); x.arc(cx + sw, 180, 24, 0, Math.PI * 2); x.fill();
            });
        } else if (dMode === 'save') {
            [116, W - 116].forEach((cx) => {
                x.strokeStyle = '#39ff14'; x.lineWidth = 8;
                x.beginPath(); x.arc(cx, H / 2, 36 + pulse * 36, 0, Math.PI * 2); x.stroke();
                x.beginPath(); x.arc(cx, H / 2, 18 + pulse * 18, 0, Math.PI * 2); x.stroke();
                x.fillStyle = 'rgba(57,255,20,0.22)';
                x.beginPath(); x.arc(cx, H / 2, 32, 0, Math.PI * 2); x.fill();
            });
        } else if (dMode === 'score' || dMode === 'attract') {
            const blink = (T % 3.4) > 3.22;
            drawDmdIggy(116, 128, 2.25, blink);
            // Stereo multi-band phosphor equalizer + 6 Squad progress pips on right flank!
            const eqLeft = W - 182;
            for (let b = 0; b < 6; b++) {
                const bh = 22 + Math.abs(Math.sin(T * 5.2 + b * 0.9)) * 78;
                const litSquad = !!this.squadLit[b];
                const eqCol = litSquad ? '#39ff14' : (b % 2 ? '#00f3ff' : '#ff2da6');
                x.fillStyle = eqCol + (litSquad ? 'ee' : '66');
                x.fillRect(eqLeft + b * 24, H - 56 - bh, 16, bh);
                // Top peak cap pixel
                x.fillStyle = litSquad ? '#fef08a' : '#7dd3fc';
                x.fillRect(eqLeft + b * 24, H - 62 - bh, 16, 4);
                // Individual Squad medallion dot underneath
                x.fillStyle = litSquad ? '#' + PB_SQUAD[b].col.toString(16).padStart(6, '0') : 'rgba(148,163,184,0.22)';
                x.beginPath(); x.arc(eqLeft + b * 24 + 8, H - 34, 6.5, 0, Math.PI * 2); x.fill();
                x.strokeStyle = litSquad ? '#ffffff' : 'rgba(148,163,184,0.35)'; x.lineWidth = 1.5; x.stroke();
            }
            if (this.ballSaveT > 0) {
                const shOn = Math.sin(T * 18) > 0;
                x.fillStyle = shOn ? 'rgba(57,255,20,0.24)' : 'rgba(15,61,26,0.5)';
                x.fillRect(W - 178, 22, 140, 30);
                x.strokeStyle = shOn ? '#39ff14' : '#166534'; x.lineWidth = 2; x.strokeRect(W - 178, 22, 140, 30);
                x.fillStyle = shOn ? '#86efac' : '#4ade80';
                x.font = 'bold 20px monospace'; x.textAlign = 'center';
                x.fillText('🛡 SHIELD', W - 108, 43);
            }
        } else {
            for (let ch = 0; ch < 6; ch++) {
                const cx = ((ch * 180 + T * 360) % (W + 100)) - 50;
                x.strokeStyle = a.color + '44'; x.lineWidth = 10;
                x.beginPath(); x.moveTo(cx - 22, 42); x.lineTo(cx + 12, H / 2); x.lineTo(cx - 22, H - 42); x.stroke();
            }
            const scP = Math.min(1, at * 1.4);
            drawPin(118 - scP * 38, 128 - scP * 28, -at * 10, 1.15, '#ffffff');
            drawPin(W - 118 + scP * 38, 128 - scP * 28, at * 10, 1.15, '#ffe066');
            x.strokeStyle = a.color; x.lineWidth = 5;
            for (let r = 0; r < 8; r++) {
                const ang = (r / 8) * Math.PI * 2 + T * 7;
                [108, W - 108].forEach((cx) => {
                    x.beginPath();
                    x.moveTo(cx + Math.cos(ang) * 26, 128 + Math.sin(ang) * 26);
                    x.lineTo(cx + Math.cos(ang) * (54 + pulse * 24), 128 + Math.sin(ang) * (54 + pulse * 24));
                    x.stroke();
                });
            }
        }

        // Classic 2003 Stern amber LED marquee perimeter frame + brass rivet accents
        x.strokeStyle = '#ff9f1c'; x.lineWidth = 6; x.strokeRect(4, 4, W - 8, H - 8);
        const dotStep = 32;
        const dotShift = Math.floor(T * 14);
        for (let dx = 16; dx < W; dx += dotStep) {
            const on = ((Math.floor(dx / dotStep) + dotShift) % 5) === 0;
            x.fillStyle = on ? '#ffffff' : a.color;
            x.globalAlpha = on ? 0.95 : 0.35;
            x.fillRect(dx - 4, 8, 8, 5);
            x.fillRect(dx - 4, H - 13, 8, 5);
        }
        x.globalAlpha = 1;
        x.textAlign = 'center';
        if (a.mode === 'score') {
            const shown = Math.round(this._dmdShownScore !== undefined ? this._dmdShownScore : this.score);
            const scoreStr = String(shown).padStart(7, '0');
            // Mode ribbon at top center
            const modeTag = this.balls.length > 1 ? `MULTIBALL ×${this.balls.length}` : PB_MODES[this.modeIdx].slice(0, 18);
            x.fillStyle = 'rgba(0,243,255,0.16)'; x.fillRect(298, 22, 448, 30);
            x.strokeStyle = this.balls.length > 1 ? '#ff2da6' : 'rgba(0,243,255,0.68)'; x.lineWidth = 2; x.strokeRect(298, 22, 448, 30);
            x.font = 'bold 20px monospace'; x.fillStyle = this.balls.length > 1 ? '#f472b6' : '#67e8f9';
            x.fillText(`● ${modeTag} ●`, 522, 43);
            // Rolling amber->gold->white phosphor score numeral with pop glow!
            const scScale = 1 + scorePulse * 0.055;
            x.save();
            x.translate(522, 128);
            x.scale(scScale, scScale);
            x.font = 'bold 104px monospace';
            x.fillStyle = '#471f04';
            x.fillText(scoreStr, 5, 22);
            x.shadowColor = scorePulse > 0.2 ? '#fde047' : '#ff9f1c';
            x.shadowBlur = 16 + scorePulse * 18;
            const sg = x.createLinearGradient(0, -60, 0, 28);
            sg.addColorStop(0, scorePulse > 0.3 ? '#ffffff' : '#fef08a');
            sg.addColorStop(0.55, '#ffaa2b');
            sg.addColorStop(1, '#ff6a00');
            x.fillStyle = sg;
            x.fillText(scoreStr, 0, 16);
            x.shadowBlur = 0;
            x.restore();
            // Bottom telemetry readout pills
            const pillY = 194, pills = [
                [`BALL ${4 - this.ballsLeft}/3`, '#00f3ff'],
                [`${this.mult}X MULT`, '#39ff14'],
                [`LOCK ${this.bladeLocks}/3`, '#fde047']
            ];
            pills.forEach((pl, pi) => {
                const px = 278 + pi * 166;
                x.fillStyle = 'rgba(10,16,30,0.92)'; x.fillRect(px, pillY, 152, 32);
                x.strokeStyle = pl[1] + 'aa'; x.lineWidth = 2; x.strokeRect(px, pillY, 152, 32);
                x.fillStyle = pl[1]; x.font = 'bold 20px monospace';
                x.fillText(pl[0], px + 76, pillY + 23);
            });
            // Happy mascot bounce whenever scoring actively
            if (scorePulse > 0.2) {
                drawDmdIggy(116, 128 - scorePulse * 6, 2.25, false, true);
            }
        } else {
            // Framed corner telemetry pills during gameplay alerts
            if (this.score > 0 || this.ballsLeft < 3) {
                x.fillStyle = 'rgba(8,14,28,0.88)';
                x.fillRect(18, 16, 152, 26); x.fillRect(W - 170, 16, 152, 26);
                x.strokeStyle = 'rgba(0,243,255,0.45)'; x.lineWidth = 1.5;
                x.strokeRect(18, 16, 152, 26); x.strokeRect(W - 170, 16, 152, 26);
                x.font = 'bold 16px monospace'; x.fillStyle = '#e2f6ff';
                x.textAlign = 'left'; x.fillText(`B${4 - this.ballsLeft}/3 · ${this.mult}X`, 28, 34);
                x.textAlign = 'right'; x.fillStyle = '#fde047'; x.fillText(`${String(Math.round(this.score)).padStart(7, '0')}`, W - 28, 34);
                x.textAlign = 'center';
            }
            const sz = a.text.length > 15 ? 58 : 82;
            const popIn = at < 0.26 ? (1 - at / 0.26) : 0;
            const bounce = Math.sin(popIn * Math.PI) * -14;
            const scalePop = 1 + popIn * 0.14;
            x.save();
            x.translate(W / 2, 108 + bounce);
            x.scale(scalePop, scalePop);
            x.translate(-W / 2, -(108 + bounce));
            drawBannerText(a.text, 108 + bounce, sz, a.color, '#120424');
            x.restore();
            x.font = 'bold 36px monospace'; x.lineWidth = 7; x.strokeStyle = '#090314';
            const sub = a.sub || `SCORE ${Math.round(this.score)}`;
            x.strokeText(sub, W / 2, 190);
            x.shadowColor = '#fde047'; x.shadowBlur = 12;
            x.fillStyle = '#fef08a'; x.fillText(sub, W / 2, 190);
            x.shadowBlur = 0;
        }

        // Authentic cached 128x32 circular LED dot-matrix grille + glass sheen overlay
        x.drawImage(this._ensureDmdDotMask(), 0, 0);
        x.restore();
        this.dmd.tex.needsUpdate = true;
        this.dmdDirty = false;
        this._dmdStamp = (this._dmdStamp || 0) + 1;
    }

    spawnBallInLane(autoLaunch) {
        const bm = M.phys(0xf2f7ff, 0.035, 1.0, 1.0, 0.02, 1.55);
        const m = sphM(PB.BALL_R, bm, 0.505, PB.BALL_R, 0.88, this.cab, 24);
        if (!this._pbShTex) this._pbShTex = makeContactShadowTex();
        const sh = mesh(
            new THREE.PlaneGeometry(PB.BALL_R * 2.9, PB.BALL_R * 2.9),
            new THREE.MeshBasicMaterial({ map: this._pbShTex, transparent: true, opacity: 0.72, depthWrite: false }),
            0.505, 0.004, 0.88, this.cab
        );
        sh.rotation.x = -Math.PI / 2;
        const trail = [];
        for (let ti = 0; ti < 4; ti++) {
            const tm = sphM(PB.BALL_R * (0.72 - ti * 0.14),
                new THREE.MeshBasicMaterial({ color: ti % 2 ? 0x00f3ff : 0xff00a0, transparent: true, opacity: 0.42 - ti * 0.09, depthWrite: false }),
                0.505, PB.BALL_R, 0.88, this.cab, 8);
            trail.push({ mesh: tm, x: 0.505, y: PB.BALL_R, z: 0.88 });
        }
        const b = {
            x: 0.505, y: PB.BALL_R, z: 0.88,
            vx: 0, vz: autoLaunch ? -3.10 : 0,
            inLane: true,
            rail: null, railT: 0,
            mesh: m, sh, trail
        };
        this.balls.push(b);
        if (!autoLaunch) {
            this.ballSaveT = 0;
            this.tilted = false;
            this.tiltHeat = 0;
            this.skillShotOpen = true;
            this.skillShotT = 0;
            this.setDMD('BALL ' + (4 - this.ballsLeft), 'HOLD SPACE TO LAUNCH!', '#00f3ff', 'hit', 4.5);
        } else {
            this.ballSaveT = Math.max(this.ballSaveT, 12.0);
        }
        return b;
    }

    removeBall(i) {
        const b = this.balls[i];
        if (!b) return;
        if (this.ringHoldBall === b) { this.ringHoldBall = null; this.ringHoldT = 0; }
        if (this.vaultBall === b) { this.vaultBall = null; this.vaultHoldT = 0; }
        this.cab.remove(b.mesh);
        this.cab.remove(b.sh);
        if (b.trail) b.trail.forEach((tr) => this.cab.remove(tr.mesh));
        this.balls.splice(i, 1);
    }

    shiftLanes(dir) {
        const arr = this.lanes.map((l) => l.lit);
        for (let i = 0; i < arr.length; i++) {
            this.lanes[i].lit = arr[(i - dir + arr.length) % arr.length];
        }
    }

    advanceSquad() {
        const nextIdx = this.squadLit.findIndex((v) => !v);
        if (nextIdx >= 0) {
            this.squadLit[nextIdx] = true;
            this.addScore(1000, PB_SQUAD[nextIdx].id + ' JOINED!', '#' + PB_SQUAD[nextIdx].col.toString(16).padStart(6, '0'), 'hit');
            if (this.squadLit.every(Boolean)) {
                this.jackpotLit = true;
                this.triggerMultiball('FELLOWSHIP MULTIBALL!');
            }
        }
    }

    advanceWheel() {
        this.modeIdx = (this.modeIdx + 1) % PB_MODES.length;
        this.wheelLit[this.modeIdx] = true;
        if (this.wheelLit.every(Boolean)) {
            this.wheelLit = PB_MODES.map((_, i) => i === 0);
            this.mult = Math.min(10, this.mult + 1);
            this.addScore(5000, 'PAW VICTORY +5000!', '#fde047', 'jackpot');
        }
    }

    addScore(pts, label, col, mode) {
        if (this.comboT > 0) this.combo = Math.min(20, this.combo + 1);
        else this.combo = 1;
        this.comboT = 3.4;
        const comboBoost = this.combo >= 10 ? 3.0 : (this.combo >= 6 ? 2.0 : (this.combo >= 3 ? 1.5 : 1.0));
        const gain = Math.round(pts * this.mult * comboBoost);
        this.score += gain;
        this._dmdScoreFlash = Math.min(1, (this._dmdScoreFlash || 0) + 0.85);
        // Rare lucky floor-vault surge ONLY on very high combos when 90s cooldown is clear (genuinely rare!)
        if (!this.rareActive && this.rareCd <= 0 && this.combo >= 10 && Math.random() < 0.012) {
            this.triggerRarePopup(null, 'LUCKY VAULT SURGE!');
        }
        const storedHi = (typeof Store !== 'undefined' && Store.high) ? (Store.high('pinball') || 0) : 0;
        if (storedHi > 0 && this.score > storedHi && !this._dmdBeatHighShown) {
            this._dmdBeatHighShown = true;
            this.flash('NEW HIGH SCORE!!', 2.0);
            this.setDMD('NEW HIGH SCORE!!', `${Math.round(this.score)} PTS · RECORD BROKEN!`, '#fde047', 'highscore', 2.3);
            return;
        }
        if (label) {
            const effMode = (this.combo >= 4 && (!mode || mode === 'hit') && gain >= 300) ? 'combo' : (mode || 'hit');
            this.flash(`${label} +${gain}`, 1.2);
            this.setDMD(label, `+${gain} PTS (${this.mult}X · COMBO ${this.combo})`, col || '#00f3ff', effMode, 1.55);
        }
    }

    /* ---- RARE 3D OBJECT / CREATURE / COLLECTIBLE POP-UPS & INTERACTIVE LAUNCH RAMP ---- */
    _rareCatalog() {
        return [
            { id: 'crystal_geode',   name: 'EMERALD GEODE',    rarity: 'UNCOMMON',  col: 0x38bdf8, pts: 3500,  mult: 1, weight: 32, bonus: 'SAVE' },
            { id: 'boston_os_box',   name: "BOSTON-O'S MINI",  rarity: 'RARE',      col: 0xffca05, pts: 6000,  mult: 2, weight: 20, bonus: 'SAVE' },
            { id: 'clockwork_owl',   name: 'CLOCKWORK OWL',    rarity: 'RARE',      col: 0xf59e0b, pts: 6500,  mult: 2, weight: 16, bonus: 'SAVE' },
            { id: 'sunken_chest',    name: 'SUNKEN CHEST',     rarity: 'RARE',      col: 0xfb923c, pts: 7000,  mult: 2, weight: 14, bonus: 'RELIC' },
            { id: 'cyber_jellyfish', name: 'NEON JELLYFISH',   rarity: 'EPIC',      col: 0xc084fc, pts: 10000, mult: 2, weight: 8,  bonus: 'RELIC' },
            { id: 'golden_duck',     name: 'ROYAL DUCKIE',     rarity: 'EPIC',      col: 0xfde047, pts: 11000, mult: 2, weight: 7,  bonus: 'DISCO' },
            { id: 'ufo_artifact',    name: 'ALIEN SAUCER',     rarity: 'EPIC',      col: 0x22d3ee, pts: 12000, mult: 2, weight: 6,  bonus: 'UFO' },
            { id: 'dragon_egg',      name: 'OBSIDIAN EGG',     rarity: 'LEGENDARY', col: 0xf43f5e, pts: 18000, mult: 3, weight: 3,  bonus: 'MULTI' },
            { id: 'star_compass',    name: 'ASTRAL ORRERY',    rarity: 'LEGENDARY', col: 0x34d399, pts: 20000, mult: 3, weight: 2,  bonus: 'MULTI' },
            { id: 'prism_phoenix',   name: 'PRISM PHOENIX',    rarity: 'MYTHIC',    col: 0xff2bb5, pts: 30000, mult: 4, weight: 1,  bonus: 'EXTRA' }
        ];
    }

    _buildRareModel(id) {
        const g = new THREE.Group();
        const std = (c, r = 0.35, m = 0.25, em = 0, ei = 0) =>
            new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: em, emissiveIntensity: ei });
        const glow = (c, ei = 2.0) => M.glow(c, ei);
        let anim = (t, hitT) => { g.rotation.y = t * 1.4 + (hitT > 0 ? hitT * 9 : 0); };

        if (id === 'boston_os_box') {
            // Mini glowing yellow Boston-O's Cereal Box + cherry-red bowl + orbiting toasted O's!
            const boxTex = canvasPanel(128, 176, (x, w, h) => {
                x.fillStyle = '#ffca05'; x.fillRect(0, 0, w, h);
                x.fillStyle = '#c81e1e'; x.fillRect(0, 0, w, 16);
                x.fillStyle = '#18181d'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center';
                x.fillText("BOSTON-O'S", w / 2, 46);
                x.fillStyle = '#dc2626'; x.beginPath(); x.arc(w / 2, 126, 34, 0, Math.PI); x.fill();
                x.fillStyle = '#fffef5'; x.beginPath(); x.ellipse(w / 2, 124, 34, 10, 0, 0, Math.PI * 2); x.fill();
                x.strokeStyle = '#d4963c'; x.lineWidth = 5;
                [[-14, 122], [0, 118], [14, 122]].forEach(([ox, oy]) => {
                    x.beginPath(); x.arc(w / 2 + ox, oy, 7, 0, Math.PI * 2); x.stroke();
                });
                x.fillStyle = '#18181d'; x.beginPath(); x.arc(w / 2, 86, 19, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#fffdf7'; x.beginPath(); x.ellipse(w / 2, 92, 11, 7, 0, 0, Math.PI * 2); x.fill();
            }).tex;
            const sideM = std(0xffca05, 0.35, 0.06, 0x000000, 0);
            const frontM = std(0xffffff, 0.35, 0.05, 0x000000, 0);
            frontM.map = boxTex;
            const bm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.122, 0.032), [sideM, sideM, sideM, sideM, frontM, frontM]);
            bm.position.set(-0.015, 0.095, 0); bm.rotation.y = 0.22; g.add(bm);
            // Tiny red bowl + milk
            const bw = mesh(new THREE.CylinderGeometry(0.034, 0.022, 0.026, 16), std(0xdc2626, 0.2, 0.1), 0.038, 0.048, 0.025, g);
            mesh(new THREE.CylinderGeometry(0.029, 0.028, 0.004, 14), std(0xfffdf5, 0.15, 0), 0.038, 0.060, 0.025, g);
            // Orbiting toasted Cheerios halo!
            const halo = new THREE.Group(); halo.position.y = 0.105; g.add(halo);
            const oMat = std(0xe6b662, 0.8, 0.02, 0xd4963c, 0.22);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const o = mesh(new THREE.TorusGeometry(0.011, 0.0045, 8, 14), oMat, Math.cos(a) * 0.072, Math.sin(a * 2) * 0.012, Math.sin(a) * 0.072, halo);
                o.rotation.set(a, a * 0.7, 0);
            }
            anim = (t, hitT) => {
                g.rotation.y = t * 1.45 + (hitT > 0 ? hitT * 10 : 0);
                halo.rotation.y = -t * 3.2;
                halo.scale.setScalar(hitT > 0 ? 1.0 + Math.sin(hitT * 14) * 0.35 : 1.0);
                bw.position.y = 0.048 + Math.sin(t * 4) * 0.003;
            };
        } else if (id === 'crystal_geode') {
            // Cracked dark basalt shell revealing glowing cyan/emerald crystal spires!
            const rock = mesh(new THREE.DodecahedronGeometry(0.068, 0), std(0x1e293b, 0.9, 0.1), 0, 0.076, 0, g);
            rock.scale.set(1.08, 0.82, 0.92);
            const shards = [];
            for (let i = 0; i < 7; i++) {
                const a = (i / 7) * Math.PI * 2;
                const sh = mesh(new THREE.OctahedronGeometry(0.022 + (i % 2) * 0.009, 0), glow(i % 2 ? 0x38bdf8 : 0x34d399, 2.3),
                    Math.cos(a) * 0.036, 0.11 + (i % 3) * 0.016, Math.sin(a) * 0.036, g);
                sh.scale.set(0.65, 1.85, 0.65); sh.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4);
                shards.push(sh);
            }
            anim = (t, hitT) => {
                g.rotation.y = t * 1.6 + (hitT > 0 ? hitT * 12 : 0);
                shards.forEach((s, i) => { s.position.y = 0.11 + (i % 3) * 0.016 + Math.sin(t * 4 + i) * 0.008 + (hitT > 0 ? 0.035 * Math.sin(hitT * 8) : 0); });
            };
        } else if (id === 'clockwork_owl') {
            // Mechanical brass owl with flapping gear-wings & glowing amber lens eyes!
            const brass = std(0xd99b26, 0.28, 0.86);
            const copper = std(0xb45309, 0.35, 0.72);
            cylM(0.044, 0.052, 0.092, 12, brass, 0, 0.088, 0, g);
            const head = new THREE.Group(); head.position.set(0, 0.146, 0); g.add(head);
            sphM(0.038, brass, 0, 0, 0, head, 12);
            [-0.016, 0.016].forEach((ex) => {
                mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 12), copper, ex, 0.006, 0.032, head);
                sphM(0.008, glow(0xfde047, 2.8), ex, 0.006, 0.033, head, 8);
                mesh(new THREE.ConeGeometry(0.010, 0.026, 6), copper, ex * 1.6, 0.036, 0, head).rotation.z = -ex * 12;
            });
            mesh(new THREE.ConeGeometry(0.009, 0.022, 6), std(0xf59e0b, 0.25, 0.8), 0, -0.006, 0.040, head).rotation.x = Math.PI / 2;
            const wings = [];
            [-1, 1].forEach((sd) => {
                const wp = new THREE.Group(); wp.position.set(sd * 0.046, 0.105, 0); g.add(wp);
                mesh(new THREE.TorusGeometry(0.026, 0.006, 6, 12), copper, sd * 0.022, 0, 0, wp).scale.set(1.2, 0.8, 0.4);
                boxM(0.052, 0.012, 0.032, brass, sd * 0.026, 0.002, -0.008, wp);
                wings.push({ wp, sd });
            });
            anim = (t, hitT) => {
                const sp = hitT > 0 ? 22 : 6;
                wings.forEach(({ wp, sd }) => { wp.rotation.z = sd * (0.25 + Math.sin(t * sp) * 0.55); });
                head.rotation.y = Math.sin(t * 2.5) * 0.45;
                g.rotation.y = Math.sin(t * 0.9) * 0.5 + (hitT > 0 ? hitT * 10 : 0);
            };
        } else if (id === 'sunken_chest') {
            // Banded oak & brass treasure chest whose lid opens revealing pulsing gold coins!
            const wood = std(0x7c3f1c, 0.72, 0.08), gold = std(0xfbbf24, 0.2, 0.9, 0xf59e0b, 0.35);
            boxM(0.118, 0.058, 0.082, wood, 0, 0.058, 0, g);
            [-0.042, 0.042].forEach((bx) => boxM(0.012, 0.062, 0.086, gold, bx, 0.058, 0, g));
            const lid = new THREE.Group(); lid.position.set(0, 0.087, -0.041); g.add(lid);
            const lidM = cylM(0.041, 0.041, 0.118, 12, wood, 0, 0, 0.041, lid);
            lidM.rotation.z = Math.PI / 2;
            const gems = [];
            for (let i = 0; i < 6; i++) {
                gems.push(sphM(0.014, glow(i % 2 ? 0xfde047 : 0xf43f5e, 2.6), (i - 2.5) * 0.017, 0.095, (i % 2 - 0.5) * 0.025, g, 8));
            }
            anim = (t, hitT) => {
                lid.rotation.x = -0.65 - Math.abs(Math.sin(t * 2.2)) * 0.45 - (hitT > 0 ? 0.5 : 0);
                gems.forEach((gm, i) => { gm.position.y = 0.098 + Math.sin(t * 5 + i) * 0.008 + (hitT > 0 ? 0.045 * Math.sin(hitT * 8) : 0); });
                g.rotation.y = t * 1.1 + (hitT > 0 ? hitT * 8 : 0);
            };
        } else if (id === 'cyber_jellyfish') {
            // Bioluminescent neon jellyfish with pulsing bell & 6 waving tentacles!
            const bellMat = new THREE.MeshStandardMaterial({
                color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.4,
                transparent: true, opacity: 0.78, roughness: 0.12
            });
            const bell = sphM(0.062, bellMat, 0, 0.125, 0, g, 16); bell.scale.set(1.0, 0.72, 1.0);
            sphM(0.026, glow(0x22d3ee, 3.0), 0, 0.118, 0, g, 10);
            const tents = [];
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const tp = new THREE.Group(); tp.position.set(Math.cos(a) * 0.036, 0.105, Math.sin(a) * 0.036); g.add(tp);
                cylM(0.005, 0.002, 0.075, 6, glow(i % 2 ? 0xe879f9 : 0x38bdf8, 2.2), 0, -0.038, 0, tp);
                tents.push({ tp, a });
            }
            anim = (t, hitT) => {
                const p = 1.0 + Math.sin(t * (hitT > 0 ? 14 : 4.2)) * 0.14;
                bell.scale.set(p, 0.72 / p, p);
                tents.forEach(({ tp, a }) => { tp.rotation.x = Math.sin(t * 5 + a) * 0.42; tp.rotation.z = Math.cos(t * 4 + a) * 0.35; });
                g.rotation.y = t * 1.3;
            };
        } else if (id === 'golden_duck') {
            // Royal Golden Rubber Duckie with jeweled crown & wing flap!
            const gold = std(0xfde047, 0.18, 0.85, 0xf59e0b, 0.35);
            const beak = std(0xf97316, 0.32, 0.1);
            sphM(0.056, gold, 0, 0.068, -0.01, g, 14).scale.set(1.0, 0.82, 1.24);
            sphM(0.038, gold, 0, 0.128, 0.028, g, 14);
            mesh(new THREE.ConeGeometry(0.018, 0.038, 8), beak, 0, 0.122, 0.068, g).rotation.x = Math.PI / 2;
            [-0.018, 0.018].forEach((ex) => sphM(0.007, std(0x09090b, 0.1, 0.2), ex, 0.140, 0.056, g, 8));
            // Tiny golden crown
            cylM(0.022, 0.016, 0.020, 6, glow(0xfde047, 1.4), 0, 0.168, 0.026, g);
            sphM(0.007, glow(0xff2bb5, 3.0), 0, 0.180, 0.026, g, 8);
            const dWings = [];
            [-1, 1].forEach((sd) => {
                const w = sphM(0.026, gold, sd * 0.055, 0.075, -0.01, g, 10); w.scale.set(0.35, 0.65, 1.15);
                dWings.push({ w, sd });
            });
            anim = (t, hitT) => {
                g.rotation.y = t * 1.9 + (hitT > 0 ? hitT * 14 : 0);
                dWings.forEach(({ w, sd }) => { w.rotation.z = sd * (0.2 + Math.abs(Math.sin(t * (hitT > 0 ? 18 : 6))) * 0.45); });
            };
        } else if (id === 'ufo_artifact') {
            // Brushed metallic UFO saucer with glowing dome, port lights & tractor beam!
            const chrm = std(0xdbeafe, 0.16, 0.94);
            sphM(0.088, chrm, 0, 0.105, 0, g, 18).scale.set(1.0, 0.26, 1.0);
            sphM(0.042, glow(0x22d3ee, 2.2), 0, 0.128, 0, g, 14);
            const lights = new THREE.Group(); lights.position.y = 0.102; g.add(lights);
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                sphM(0.009, glow(i % 2 ? 0x39ff14 : 0xff2bb5, 3.0), Math.cos(a) * 0.082, 0, Math.sin(a) * 0.082, lights, 6);
            }
            const tBeam = mesh(new THREE.CylinderGeometry(0.032, 0.076, 0.088, 14, 1, true),
                new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 0.056, 0, g);
            anim = (t, hitT) => {
                lights.rotation.y = t * (hitT > 0 ? 14 : 4.2);
                g.rotation.z = Math.sin(t * 2.5) * 0.16;
                tBeam.material.opacity = 0.24 + Math.abs(Math.sin(t * 8)) * 0.22 + (hitT > 0 ? 0.35 : 0);
            };
        } else if (id === 'dragon_egg') {
            // Volcanic obsidian dragon egg with pulsing magma seams & floating ember shards!
            const egg = sphM(0.064, std(0x18181b, 0.36, 0.45), 0, 0.102, 0, g, 10);
            egg.scale.set(0.86, 1.24, 0.86);
            const magmaMat = glow(0xf43f5e, 2.8);
            mesh(new THREE.TorusGeometry(0.054, 0.007, 6, 12), magmaMat, 0, 0.095, 0, g).rotation.set(0.8, 0.4, 0);
            mesh(new THREE.TorusGeometry(0.050, 0.006, 6, 12), glow(0xfb923c, 2.6), 0, 0.118, 0, g).rotation.set(-0.7, 0.8, 0.2);
            const embers = new THREE.Group(); embers.position.y = 0.105; g.add(embers);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                mesh(new THREE.OctahedronGeometry(0.012, 0), glow(i % 2 ? 0xfb923c : 0xfde047, 3.0), Math.cos(a) * 0.082, Math.sin(a * 3) * 0.02, Math.sin(a) * 0.082, embers);
            }
            anim = (t, hitT) => {
                egg.rotation.z = Math.sin(t * (hitT > 0 ? 28 : 9)) * (hitT > 0 ? 0.22 : 0.06);
                embers.rotation.y = t * 2.8;
                magmaMat.emissiveIntensity = 2.0 + Math.sin(t * 7) * 1.1;
            };
        } else if (id === 'star_compass') {
            // Nested counter-rotating brass & emerald astral orrery rings around blazing star core!
            const r1 = mesh(new THREE.TorusGeometry(0.074, 0.006, 8, 28), std(0xd4a948, 0.22, 0.92), 0, 0.108, 0, g);
            const r2 = mesh(new THREE.TorusGeometry(0.054, 0.006, 8, 24), glow(0x34d399, 2.4), 0, 0.108, 0, g);
            const r3 = mesh(new THREE.TorusGeometry(0.036, 0.005, 8, 20), glow(0xfde047, 2.8), 0, 0.108, 0, g);
            const core = mesh(new THREE.OctahedronGeometry(0.022, 0), glow(0xffffff, 3.6), 0, 0.108, 0, g);
            anim = (t, hitT) => {
                const f = hitT > 0 ? 3.2 : 1.0;
                r1.rotation.set(t * 1.1 * f, t * 0.7 * f, 0);
                r2.rotation.set(-t * 1.6 * f, 0, t * 1.2 * f);
                r3.rotation.set(0, t * 2.5 * f, -t * 1.8 * f);
                core.rotation.y = -t * 3.0;
                core.scale.setScalar(1.0 + Math.sin(t * 8) * 0.16 + (hitT > 0 ? 0.35 : 0));
            };
        } else {
            // MYTHIC: Prism Crystal Phoenix — sweeping articulated wings & radiant halo crest!
            const body = mesh(new THREE.OctahedronGeometry(0.042, 0), glow(0xff2bb5, 2.4), 0, 0.102, 0, g);
            body.scale.set(0.75, 1.35, 0.75);
            const crest = mesh(new THREE.TorusGeometry(0.056, 0.005, 8, 20), glow(0xfde047, 3.0), 0, 0.155, -0.015, g);
            const head = sphM(0.022, glow(0x00f3ff, 2.8), 0, 0.155, 0.022, g, 10);
            mesh(new THREE.ConeGeometry(0.008, 0.024, 5), glow(0xfde047, 2.8), 0, 0.152, 0.044, g).rotation.x = Math.PI / 2;
            const pWings = [];
            [-1, 1].forEach((sd) => {
                const wp = new THREE.Group(); wp.position.set(sd * 0.025, 0.118, -0.005); g.add(wp);
                const w1 = mesh(new THREE.ConeGeometry(0.036, 0.105, 4), glow(sd > 0 ? 0x00f3ff : 0xfde047, 2.4), sd * 0.048, 0.016, 0, wp);
                w1.rotation.z = -sd * 1.15; w1.scale.set(0.9, 1.0, 0.25);
                const w2 = mesh(new THREE.ConeGeometry(0.022, 0.072, 4), glow(0xff2bb5, 2.6), sd * 0.072, -0.018, -0.008, wp);
                w2.rotation.z = -sd * 1.48; w2.scale.set(0.9, 1.0, 0.25);
                pWings.push({ wp, sd });
            });
            anim = (t, hitT) => {
                const sp = hitT > 0 ? 20 : 7.5;
                pWings.forEach(({ wp, sd }) => { wp.rotation.y = sd * (Math.sin(t * sp) * 0.42); wp.rotation.z = sd * Math.sin(t * sp) * 0.28; });
                crest.rotation.z = t * 2.5;
                head.position.y = 0.155 + Math.sin(t * 5) * 0.005;
                g.rotation.y = t * 1.6 + (hitT > 0 ? hitT * 10 : 0);
            };
        }

        return { group: g, anim };
    }

    _pickRareSpec(minTier) {
        const tiers = { UNCOMMON: 0, RARE: 1, EPIC: 2, LEGENDARY: 3, MYTHIC: 4 };
        const minN = minTier ? (tiers[minTier] || 0) : 0;
        const pool = this._rareCatalog().filter((it) => tiers[it.rarity] >= minN);
        const total = pool.reduce((s, it) => s + it.weight, 0);
        let r = Math.random() * total;
        for (const it of pool) { r -= it.weight; if (r <= 0) return it; }
        return pool[pool.length - 1];
    }

    triggerRarePopup(forcedId, bannerText, minTier) {
        if (!this.popupStage) return null;
        // Map any legacy character ID cleanly onto an object/creature collectible
        const alias = {
            mr_cody: 'boston_os_box', golden_cody: 'prism_phoenix', sir_quacks: 'golden_duck',
            ufo_saucer: 'ufo_artifact', couch_goblin: 'sunken_chest', iggy_hero: 'clockwork_owl',
            brother_max: 'crystal_geode', brother_leo: 'cyber_jellyfish'
        };
        const cat = this._rareCatalog();
        const rawId = alias[forcedId] || forcedId;
        const spec = (rawId && cat.find((x) => x.id === rawId)) || this._pickRareSpec(minTier);
        if (this.popupModel && this.popupModel.mesh) {
            this.popupStage.remove(this.popupModel.mesh);
        }
        const built = this._buildRareModel(spec.id);
        built.group.scale.setScalar(1.38);
        built.group.position.y = 0.018;
        this.popupStage.add(built.group);
        const dur = spec.rarity === 'MYTHIC' ? 12.0 : (spec.rarity === 'LEGENDARY' ? 10.5 : 9.0);
        this.popupModel = {
            id: spec.id, name: spec.name, rarity: spec.rarity, col: spec.col,
            pts: spec.pts, mult: spec.mult, bonus: spec.bonus,
            mesh: built.group, anim: built.anim, t: 0, dur, hit: false, hitT: 0
        };
        this.rareActive = true;
        this.rareCd = 90.0;
        const hex = '#' + spec.col.toString(16).padStart(6, '0');
        if (this.rareBeamMat) this.rareBeamMat.color.setHex(spec.col);
        if (this.rareRingMat) this.rareRingMat.color.setHex(spec.col);
        if (this.rareStageRingMat) this.rareStageRingMat.color.setHex(spec.col);
        if (this.rareRampRailMat) this.rareRampRailMat.color.setHex(spec.col);
        if (this.popupSpot) { this.popupSpot.color.setHex(spec.col); this.popupSpot.intensity = 2.2; }
        this.flash(bannerText || `${spec.rarity} ${spec.name}! SHOOT RAMP!`, 3.4);
        this.setDMD(spec.name, `${spec.rarity} · SHOOT CENTER RAMP!`, hex, 'highscore', 3.4);
        this.spawnSparks(-0.04, -0.22, spec.col, 10);
        this.spawnShockwave(-0.04, -0.22, spec.col, 6.2);
        this.lightshowT = Math.max(this.lightshowT, 3.6);
        sfx('trapdoor');
        sfx('secret');
        return this.popupModel;
    }

    hitRarePopup(ball) {
        if (!this.popupModel || this.popupModel.hit) return;
        const p = this.popupModel;
        p.hit = true;
        // Disappear the popped-up 3D item, spotlight beam, ramp & hatch IMMEDIATELY on impact!
        if (this.popupStage && p.mesh) this.popupStage.remove(p.mesh);
        this.popupModel = null;
        this.rareActive = false;
        this.rareRampY = -0.18;
        this.rareHatchOpen = 0;
        if (this.rareRamp) { this.rareRamp.position.y = -0.18; this.rareRamp.visible = false; }
        if (this.rareHatch) {
            this.rareHatch.doorL.position.x = -0.045;
            this.rareHatch.doorR.position.x =  0.045;
        }
        if (this.popupStage) this.popupStage.position.y = -0.44;
        if (this.popupSpot) this.popupSpot.intensity = 0;
        if (this.rareBeamMat) this.rareBeamMat.opacity = 0;
        if (this.rareRingMat) this.rareRingMat.emissiveIntensity = 0.12;
        this.rareHits++;
        this.mult = Math.min(10, this.mult + p.mult);
        const hex = '#' + p.col.toString(16).padStart(6, '0');
        this.spawnSparks(-0.02, -0.10, p.col, 10);
        this.spawnShockwave(-0.02, -0.10, p.col, 7.2);
        this.spawnShockwave(-0.02, -0.10, 0xffffff, 5.2);
        this.impactLightT = 0.24;
        this.lightshowT = Math.max(this.lightshowT, 4.0);
        this.shakeT = 0.22;
        if (p.bonus === 'SAVE') this.ballSaveT = Math.max(this.ballSaveT, 12.0);
        else if (p.bonus === 'RELIC') this.revealPinballRelic('pb_secret_quarter');
        else if (p.bonus === 'DISCO') this.discoT = Math.max(this.discoT, 10.0);
        else if (p.bonus === 'UFO') this.triggerUfoFlyover(true);
        else if (p.bonus === 'MULTI') this.triggerMultiball(`${p.name} MULTIBALL!`);
        else if (p.bonus === 'EXTRA') {
            this.ballsLeft = Math.min(5, this.ballsLeft + 1);
            this.triggerMultiball('MYTHIC EXTRA BALL!!');
        }
        this.addScore(p.pts, `${p.name} HIT!`, hex, 'jackpot');
        const sv = window.CyberSecrets;
        if (sv) sv.bumpStat('pbRareHits', 1);
        sfx('victory'); sfx('chime');
        if (ball) {
            ball.rail = null; ball.railT = 0;
            ball.x = -0.02; ball.y = PB.BALL_R; ball.z = 0.04;
            ball.vx = (Math.random() > 0.5 ? 1 : -1) * 0.72;
            ball.vz = 1.25;
        }
    }

    popCharacter(id, label, color, dur = 3.8) {
        return this.triggerRarePopup(id, label);
    }

    revealPinballRelic(id) {
        const rl = this.pbRelics.find((r) => r.id === id);
        if (!rl || rl.got) return;
        rl.visible = true;
        const m = this.relicNodes[id];
        if (m) m.visible = true;
        this.spawnSparks(rl.x, rl.z, 0xfde047, 9);
        this.spawnShockwave(rl.x, rl.z, 0xfde047, 4.4);
    }

    collectPinballRelic(id) {
        const rl = this.pbRelics.find((r) => r.id === id);
        if (!rl || rl.got) return;
        rl.got = true; rl.visible = false;
        const m = this.relicNodes[id];
        if (m) m.visible = false;
        const sv = window.CyberSecrets;
        if (sv) sv.unlockCollectible(id);
        this.addScore(2000, 'SECRET RELIC!', '#fde047', 'highscore');
        sfx('chime');
    }

    recordFlip(side) {
        this.flipSeq.push(side);
        if (this.flipSeq.length > 8) this.flipSeq.shift();
        const s = this.flipSeq.join('');
        if (s.endsWith('LLRRLR')) {
            this.flipSeq = [];
            this.sorryModeT = 10.0;
            this.mult = Math.min(10, this.mult + 2);
            this.codyBankOpen = true;
            this.secretBumpersOpen = true;
            this.trapdoor.open = true;
            this.revealPinballRelic('pb_mini_couch');
            this.addScore(4500, 'SORRY MR. CODY!', '#ff2bb5', 'jackpot');
            if (this.rareCd <= 0) {
                this.triggerRarePopup('boston_os_box', "RARE BOSTON-O'S VAULT!!");
            }
            sfx('sorry');
            const sv = window.CyberSecrets;
            if (sv) { sv.unlockSecret('sec_pb_sorry'); sv.unlockModel('mr_cody'); sv.bumpStat('pbCodes', 1); }
        } else if (s.endsWith('RLRLRR')) {
            this.flipSeq = [];
            this.discoT = 14.0;
            this.secretBumpersOpen = true;
            this.addScore(3500, 'DISCO FLIPPER CODE!', '#00f3ff', 'multiball');
            if (this.rareCd <= 0) {
                this.triggerRarePopup('golden_duck', 'RARE ROYAL DUCKIE!!');
            }
            sfx('disco'); sfx('quack');
            const sv = window.CyberSecrets;
            if (sv) { sv.unlockSecret('sec_pb_disco'); sv.unlockModel('sir_quacks'); sv.bumpStat('pbCodes', 1); }
        }
    }

    unlockCodyBank() {
        if (this.codyBankOpen) return;
        this.codyBankOpen = true;
        this.secretBumpersOpen = true;
        this.trapdoor.open = true;
        this.revealPinballRelic('pb_pixel_bone');
        this.revealPinballRelic('pb_collar_tag');
        this.flash('SECRET C-O-D-Y TARGETS OPEN!!', 2.4);
        this.setDMD('SECRET HATCH OPEN', 'HIT C-O-D-Y + BONUS BUMPERS!', '#fde047', 'ring', 2.4);
        sfx('trapdoor');
    }

    checkTrifecta() {
        if (this.trifecta.done) return;
        if (this.t - this.trifecta.leftRampT <= 12 && this.t - this.trifecta.bladeT <= 12) {
            this.trifecta.done = true;
            this.mult = Math.min(10, this.mult + 3);
            this.revealPinballRelic('pb_golden_cup');
            this.addScore(10000, 'HYPER TRIFECTA!!', '#fde047', 'highscore');
            const sv = window.CyberSecrets;
            if (sv) {
                sv.unlockSecret('sec_pb_trifecta');
                if (this.codyBank.every((x) => x.hit) || this.sorryModeT > 0) {
                    sv.unlockModel('golden_cody');
                    this.triggerRarePopup('prism_phoenix', 'MYTHIC PRISM PHOENIX!!');
                } else {
                    this.triggerRarePopup(null, 'LEGENDARY VAULT!!', 'LEGENDARY');
                }
            }
            this.triggerMultiball('TRIFECTA MULTIBALL!');
        }
    }

    triggerUfoFlyover(skipPopup) {
        this.ufoFlyT = 6.5;
        if (this.pbUfo) this.pbUfo.visible = true;
        this.revealPinballRelic('pb_neon_star');
        if (!skipPopup) this.triggerRarePopup('ufo_artifact', 'RARE ALIEN SAUCER!!');
        sfx('ufo');
        const sv = window.CyberSecrets;
        if (sv) { sv.unlockSecret('sec_pb_ufo'); sv.unlockModel('ufo_saucer'); }
    }

    triggerMultiball(title) {
        this.multiballActive = true;
        this.jackpotLit = true;
        this.flasherBurst = 1.0;
        this.iggyCheerT = 3.2; this.lightshowT = 4.5;
        this.ballSaveT = Math.max(this.ballSaveT, 14.0);
        this.addScore(2500, title || 'CYBER MULTIBALL!', '#ff00a0', 'multiball');
        this.setDMD(title || 'MULTIBALL!!', '3 BALLS LIVE · RING JACKPOT LIT!', '#ff00a0', 'multiball', 3.0);
        sfx('victory');
        while (this.balls.length < 3) {
            this.spawnBallInLane(true);
        }
    }

    triggerMagnaSave() {
        if (this.tilted || this.magnaCD > 0) return false;
        this.magnaCD = 10.0;
        this.magnaPulseT = 0.85;
        let saved = 0;
        this.balls.forEach((b) => {
            if (!b.inLane && !b.rail && b.z > 0.35 && b.vz > -0.2) {
                const dx = -0.075 - b.x;
                b.vx = clamp(dx * 2.4, -1.65, 1.65);
                b.vz = -2.25;
                saved++;
            }
        });
        this.spawnShockwave(-0.34, 0.72, 0x00f3ff, 5.4);
        this.spawnShockwave(0.19, 0.72, 0x00f3ff, 5.4);
        this.spawnSparks(-0.075, 0.74, 0x00f3ff, 12);
        this.flash(saved > 0 ? '🧲 MAGNA-SAVE!!' : '🧲 MAGNA PULSE!', 1.5);
        this.setDMD('MAGNA-SAVE', saved > 0 ? 'BALL RESCUED!' : 'FIELD CHARGED!', '#00f3ff', 'save', 1.4);
        sfx('victory');
        return true;
    }

    doNudge(dx, dz) {
        if (this.nudgeCD > 0 || this.tilted) return;
        this.nudgeCD = 0.48;
        this.tiltHeat += 1.05;
        this.shakeT = 0.18;
        this.lastNudgeT = this.t;
        this.shakeX = dx * 0.032;
        this.shakeZ = dz * 0.022;
        if (this.tiltHeat >= 3.2) {
            this.tilted = true;
            this.setDMD('TILT!!', 'FLIPPERS LOCKED THIS BALL', '#ff2244', 'tilt', 2.8);
            this.flash('TILT!!', 2.0);
            sfx('hurt');
        } else if (this.tiltHeat >= 2.1) {
            this.setDMD('DANGER!', 'ONE MORE NUDGE = TILT!', '#ff9f1c', 'tilt', 1.5);
            this.balls.forEach((b) => { if (!b.inLane && !b.rail) { b.vx += dx * 0.55; b.vz += dz * 0.35; } });
            sfx('hurt');
        } else {
            this.balls.forEach((b) => { if (!b.inLane && !b.rail) { b.vx += dx * 0.55; b.vz += dz * 0.35; } });
            sfx('blip');
        }
    }

    /* Authentic electromechanical pinball foley (solenoids, bells, rubber, springs) */
    mechSfx(kind) {
        try {
            const a = arc();
            if (!a || !a.Audio || !a.Audio.ctx || a.Audio.cfg.muted) return;
            const ctx = a.Audio.ctx;
            if (ctx.state === 'suspended') return;
            const now = ctx.currentTime;
            const bus = a.Audio.sfxBus || ctx.destination;
            const mk = (type, f0, f1, dur, vol, tOff = 0) => {
                const o = ctx.createOscillator(), g = ctx.createGain();
                o.type = type;
                o.frequency.setValueAtTime(f0, now + tOff);
                if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + tOff + dur);
                g.gain.setValueAtTime(0.0001, now + tOff);
                g.gain.exponentialRampToValueAtTime(vol, now + tOff + 0.006);
                g.gain.exponentialRampToValueAtTime(0.0001, now + tOff + dur);
                o.connect(g); g.connect(bus);
                o.start(now + tOff); o.stop(now + tOff + dur + 0.01);
            };
            if (kind === 'flipper') {
                mk('triangle', 220, 95, 0.055, 0.16);
                mk('square', 1100, 320, 0.018, 0.06);
            } else if (kind === 'bumper') {
                mk('triangle', 340, 110, 0.085, 0.20);
                mk('sine', 1320, 1280, 0.14, 0.09, 0.004);
            } else if (kind === 'slingshot') {
                mk('sawtooth', 260, 105, 0.065, 0.12);
                mk('triangle', 680, 420, 0.04, 0.07, 0.006);
            } else if (kind === 'plunger') {
                mk('sawtooth', 140, 520, 0.11, 0.11);
                mk('triangle', 280, 160, 0.16, 0.09, 0.03);
            }
        } catch (e) {}
    }

    tick(dt, input) {
        if (input) {
            if (input.hit('view')) this.setCameraMode((this.viewMode + 1) % 6);
            for (let ci = 0; ci < 6; ci++) {
                if (input.hit('cam' + ci)) this.setCameraMode(ci);
            }
            if (input.hit('zoomIn')) this.adjustZoom(-0.12);
            if (input.hit('zoomOut')) this.adjustZoom(0.12);
            if (input.hit('dmdToggle')) this.dmdToggleReq = true;
        }
        if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
        if (this.ballSaveT > 0) this.ballSaveT = Math.max(0, this.ballSaveT - dt);
        if (this.nudgeCD > 0) this.nudgeCD -= dt;
        if (this.ringCD > 0) this.ringCD -= dt;
        if (this.bossCD > 0) this.bossCD -= dt;
        if (this.bladeCD > 0) this.bladeCD -= dt;
        if (this.rampCD > 0) this.rampCD -= dt;
        if (this.tiltHeat > 0 && !this.tilted) this.tiltHeat = Math.max(0, this.tiltHeat - dt * 0.42);
        if (this.skillShotOpen) {
            this.skillShotT += dt;
            if (this.skillShotT > 7.5) this.skillShotOpen = false;
        }
        if (this.shakeT > 0) {
            this.shakeT = Math.max(0, this.shakeT - dt);
            const k = Math.sin(this.t * 85) * (this.shakeT / 0.18);
            this.cab.position.x = this.shakeX * k;
            this.cab.position.z = this.shakeZ * k;
        } else {
            this.cab.position.x = 0;
            this.cab.position.z = 0;
        }

        // Flippers + Plunger (SPACE or DOWN) + Left/Center/Right Nudge (Q / W-UP / E)
        const fire = input && (input.down('fire') || input.down('down'));
        const laneBall = this.balls.some((b) => b.inLane && Math.abs(b.vz) < 0.15 && b.z > 0.68);
        const lWant = !this.tilted && input && (input.down('left') || (!laneBall && input.down('fire')));
        const rWant = !this.tilted && input && (input.down('right') || (!laneBall && input.down('fire')));
        if (!this.tilted && input && input.hit('left')) { this.shiftLanes(-1); this.recordFlip('L'); this.mechSfx('flipper'); sfx('flipper'); }
        if (!this.tilted && input && input.hit('right')) { this.shiftLanes(1); this.recordFlip('R'); this.mechSfx('flipper'); sfx('flipper'); }

        // Animate physical cabinet side flipper buttons
        if (this.sideBtnL) this.sideBtnL.position.x = -(PB.HW + (lWant ? 0.082 : 0.092));
        if (this.sideBtnR) this.sideBtnR.position.x =  (PB.HW + (rWant ? 0.082 : 0.092));

        const prevL = this.leftFlip.ang, prevR = this.rightFlip.ang;
        const speedUp = 24.5, speedDn = 14.5;
        this.leftFlip.ang = clamp(this.leftFlip.ang + (lWant ? -speedUp : speedDn) * dt, this.leftFlip.up, this.leftFlip.rest);
        this.rightFlip.ang = clamp(this.rightFlip.ang + (rWant ? speedUp : -speedDn) * dt, this.rightFlip.rest, this.rightFlip.up);
        this.leftFlip.vel = (this.leftFlip.ang - prevL) / Math.max(0.001, dt);
        this.rightFlip.vel = (this.rightFlip.ang - prevR) / Math.max(0.001, dt);
        const prevU = this.upperFlip.ang;
        this.upperFlip.ang = clamp(this.upperFlip.ang + (rWant ? speedUp : -speedDn) * dt, this.upperFlip.rest, this.upperFlip.up);
        this.upperFlip.vel = (this.upperFlip.ang - prevU) / Math.max(0.001, dt);
        this.leftFlipMesh.rotation.y = -this.leftFlip.ang;
        this.rightFlipMesh.rotation.y = -this.rightFlip.ang;
        if (this.upperFlipMesh) this.upperFlipMesh.rotation.y = -this.upperFlip.ang;

        // Spring Plunger + Skill Shot Sweet Spot (0.62..0.82 power!)
        if (laneBall && fire) {
            this.plungeHeld = true;
            this.plunge = Math.min(1, this.plunge + dt * 1.12);
        } else if (this.plungeHeld && !fire) {
            const pwr = Math.max(0.42, this.plunge);
            const sweet = pwr >= 0.62 && pwr <= 0.84;
            this.balls.forEach((b) => {
                if (b.inLane && b.z > 0.68) { b.vz = -(2.55 + pwr * 1.55); b.vx = -0.02; }
            });
            this.ballSaveT = Math.max(this.ballSaveT, 11.0);
            this.plungeHeld = false; this.plunge = 0;
            if (sweet) {
                if (this.t - this.lastNudgeT <= 6.0) {
                    this.revealPinballRelic('pb_secret_quarter');
                    this.collectPinballRelic('pb_secret_quarter');
                }
                this.spawnShockwave(0.48, -0.55, 0x39ff14, 5.5); this.addScore(1500, 'SKILL SHOT!', '#39ff14', 'launch');
                this.mechSfx('plunger'); sfx('victory');
            } else {
                this.setDMD('LAUNCHED!', 'SHOOT THE CYBER-RING!', '#ffbe3b', 'launch', 1.6);
                this.mechSfx('plunger'); sfx('select');
            }
        }
        this.plungerGrp.position.z = PB.HL + 0.09 + this.plunge * 0.15;
        if (this.plungerCoils && this.plungerCoils.length) {
            const comp = 1 - this.plunge * 0.58;
            for (let ci = 0; ci < this.plungerCoils.length; ci++) {
                this.plungerCoils[ci].position.z = -0.045 - this.plunge * 0.04 + ci * 0.019 * comp;
            }
        }

        // Directional Table Nudges + Magna-Save panic magnet (G / X / HUD button!)
        if (input && input.hit('up')) this.doNudge((Math.random() - 0.5) * 0.4, -1.0);
        if (input && input.hit('prev')) this.doNudge(1.0, -0.45);
        if (input && input.hit('next')) this.doNudge(-1.0, -0.45);
        if (input && input.hit('magna')) this.triggerMagnaSave();
        if (this.magnaCD > 0) this.magnaCD = Math.max(0, this.magnaCD - dt);
        if (this.magnaPulseT > 0) this.magnaPulseT = Math.max(0, this.magnaPulseT - dt);

        if (this.vaultCD > 0) this.vaultCD -= dt;
        if (this.flasherBurst > 0) this.flasherBurst = Math.max(0, this.flasherBurst - dt * 2.2);
        if (this.iggyCheerT > 0) this.iggyCheerT = Math.max(0, this.iggyCheerT - dt);
        if (this.discoT > 0) this.discoT = Math.max(0, this.discoT - dt);
        if (this.sorryModeT > 0) this.sorryModeT = Math.max(0, this.sorryModeT - dt);
        if (this.overdriveT > 0) this.overdriveT = Math.max(0, this.overdriveT - dt);
        if (this.rareCd > 0) this.rareCd = Math.max(0, this.rareCd - dt);
        if (this.kickbackCD > 0) this.kickbackCD = Math.max(0, this.kickbackCD - dt);
        if (this.trapdoor.cd > 0) this.trapdoor.cd -= dt;

        // Animate hidden C-O-D-Y targets, pop-up bumpers, trapdoor lid, star switches, relics, UFO & pop-up stage!
        this.codyBank.forEach((tg) => {
            if (tg.cd > 0) tg.cd -= dt;
            if (tg.mesh) tg.mesh.position.y = lerp(tg.mesh.position.y, this.codyBankOpen && !tg.hit ? 0.036 : -0.046, clamp(dt * 10, 0, 1));
            if (tg.mat) tg.mat.emissiveIntensity = tg.hit ? 0.25 : 2.5 + Math.sin(this.t * 8) * 0.5;
        });
        this.secretBumpers.forEach((sb) => {
            sb.flash = Math.max(0, sb.flash - dt * 5);
            if (sb.grp) sb.grp.position.y = lerp(sb.grp.position.y, this.secretBumpersOpen ? 0.0 : -0.08, clamp(dt * 8, 0, 1));
            if (sb.mat) sb.mat.emissiveIntensity = 1.9 + sb.flash * 4.0;
        });
        this.starSwitches.forEach((sw) => {
            if (sw.cd > 0) sw.cd -= dt;
            sw.dip = Math.max(0, sw.dip - dt * 4);
            if (sw.mesh) sw.mesh.position.y = 0.008 - sw.dip * 0.005;
            if (sw.mat) sw.mat.emissiveIntensity = sw.lit ? 2.8 : 0.4;
        });
        if (this.trapdoor.lid) {
            this.trapdoor.lid.rotation.x = lerp(this.trapdoor.lid.rotation.x, this.trapdoor.open ? -1.35 : 0, clamp(dt * 8, 0, 1));
        }
        if (this.trapdoor.rimMat) {
            this.trapdoor.rimMat.emissiveIntensity = this.trapdoor.open ? (2.2 + Math.sin(this.t * 14) * 1.1) : 0.35;
        }
        this.pbRelics.forEach((rl, i) => {
            const m = this.relicNodes[rl.id];
            if (m && m.visible) { m.rotation.y += dt * 2.8; m.position.y = 0.048 + Math.sin(this.t * 4 + i) * 0.015; }
        });
        if (this.ufoFlyT > 0) {
            this.ufoFlyT -= dt;
            if (this.pbUfo) {
                this.pbUfo.visible = this.ufoFlyT > 0;
                this.pbUfo.position.set(Math.sin(this.t * 2.2) * 0.42, 0.44 + Math.sin(this.t * 5) * 0.03, -0.25 + Math.cos(this.t * 1.7) * 0.35);
                this.pbUfo.rotation.y += dt * 3.5;
            }
        }
        // Animate split floor hatch, rising spotlight beam, rare 3D object/creature & retractable launch ramp!
        if (this.popupModel && this.popupStage) {
            this.popupModel.t += dt;
            const p = this.popupModel;
            if (p.hit) p.hitT += dt;
            const rise = p.t < 0.65 ? (1 - Math.pow(1 - p.t / 0.65, 3)) : (p.t > p.dur - 0.6 ? Math.max(0, (p.dur - p.t) / 0.6) : 1);
            this.rareHatchOpen = lerp(this.rareHatchOpen, rise > 0.02 ? 1 : 0, clamp(dt * 9, 0, 1));
            this.rareRampY = lerp(this.rareRampY, rise > 0.25 && !p.hit ? 0.0 : -0.18, clamp(dt * 7, 0, 1));
            const hop = p.hit ? Math.abs(Math.sin(p.hitT * 12)) * 0.065 : Math.sin(this.t * 4.2) * 0.014 * rise;
            this.popupStage.position.y = lerp(-0.44, 0.20, rise) + hop;
            if (p.anim) p.anim(this.t, p.hitT);
            else p.mesh.rotation.y += dt * 1.8;
            if (this.rareBeamMat) this.rareBeamMat.opacity = rise * (0.14 + Math.sin(this.t * 7) * 0.05 + (p.hit ? 0.16 : 0));
            if (this.rareRingMat) this.rareRingMat.emissiveIntensity = 1.6 + Math.sin(this.t * 10) * 0.8 + (p.hit ? 1.8 : 0);
            if (this.rareRampChevrons.length) {
                this.rareRampChevrons.forEach((cm, ci) => {
                    cm.emissiveIntensity = 0.5 + Math.max(0, Math.sin(this.t * 11 - ci * 1.1)) * 3.0;
                });
            }
            if (p.t >= p.dur) {
                this.popupStage.remove(p.mesh);
                this.popupModel = null;
                this.rareActive = false;
                if (this.popupSpot) this.popupSpot.intensity = 0;
            }
        } else {
            this.rareHatchOpen = lerp(this.rareHatchOpen, 0, clamp(dt * 7, 0, 1));
            this.rareRampY = lerp(this.rareRampY, -0.18, clamp(dt * 7, 0, 1));
            if (this.popupStage) this.popupStage.position.y = lerp(this.popupStage.position.y, -0.44, clamp(dt * 6, 0, 1));
            if (this.rareBeamMat) this.rareBeamMat.opacity = lerp(this.rareBeamMat.opacity, 0, clamp(dt * 8, 0, 1));
            if (this.rareRingMat) this.rareRingMat.emissiveIntensity = lerp(this.rareRingMat.emissiveIntensity, 0.12, clamp(dt * 5, 0, 1));
        }
        if (this.rareHatch) {
            this.rareHatch.doorL.position.x = -0.045 - this.rareHatchOpen * 0.092;
            this.rareHatch.doorR.position.x =  0.045 + this.rareHatchOpen * 0.092;
        }
        if (this.rareRamp) {
            this.rareRamp.position.y = this.rareRampY;
            this.rareRamp.visible = this.rareRampY > -0.172;
        }
        if (this.trapdoor.ball) {
            this.trapdoor.holdT -= dt;
            const tb = this.trapdoor.ball;
            tb.x = this.trapdoor.x; tb.z = this.trapdoor.z; tb.y = -0.02; tb.vx = 0; tb.vz = 0;
            if (this.trapdoor.holdT <= 0) {
                tb.y = PB.BALL_R;
                tb.vx = (Math.random() > 0.5 ? 1 : -1) * 1.25;
                tb.vz = -1.65;
                this.trapdoor.ball = null;
                this.trapdoor.cd = 3.2;
                this.spawnSparks(this.trapdoor.x, this.trapdoor.z, 0x39ff14, 10);
                sfx('boing');
            }
        }

        // Cyber-Vault Mystery Scoop Capture & Kick-Out!
        if (this.vaultBall) {
            this.vaultHoldT -= dt;
            const vb = this.vaultBall;
            vb.x = PB_VAULT.x; vb.z = PB_VAULT.z; vb.y = 0.012;
            vb.vx = 0; vb.vz = 0;
            if (this.vaultHoldT <= 0) {
                vb.vx = 1.45 + Math.random() * 0.35;
                vb.vz = 0.85;
                vb.y = PB.BALL_R;
                this.vaultBall = null;
                this.vaultCD = 2.0;
                this.flasherBurst = 1.0;
                this.spawnSparks(PB_VAULT.x, PB_VAULT.z, 0x00f3ff, 10);
                sfx('select');
            }
        }

        // Ring Magnet Capture Release
        if (this.ringHoldBall) {
            this.ringHoldT -= dt;
            const b = this.ringHoldBall;
            const ang = this.t * 14;
            b.x = -0.04 + Math.cos(ang) * 0.022;
            b.z = -0.44 + Math.sin(ang) * 0.022;
            b.y = PB.BALL_R + 0.015;
            b.vx = 0; b.vz = 0;
            if (this.ringHoldT <= 0) {
                b.vx = (Math.random() > 0.5 ? 1 : -1) * 0.65;
                b.vz = 1.65;
                b.y = PB.BALL_R;
                this.ringHoldBall = null;
                this.ringCD = 1.8;
                sfx('select');
            }
        }

        // High-precision 6x physics substeps (eliminates flipper tunneling & improves live-catch feel!)
        const SUB = 6, sdt = dt / SUB;
        for (let s = 0; s < SUB; s++) this.substep(sdt);

        // Visual feedback animations
        for (let i = 0; i < this.bumperFlash.length; i++) {
            this.bumperFlash[i] = Math.max(0, this.bumperFlash[i] - dt * 5.0);
            const f = this.bumperFlash[i];
            this.bumperMeshes[i].glowMat.emissiveIntensity = 1.7 + f * 4.0;
            this.bumperMeshes[i].cap.position.y = 0.088 + f * 0.030;
        }
        for (let i = 0; i < this.slingFlash.length; i++) {
            this.slingFlash[i] = Math.max(0, this.slingFlash[i] - dt * 5.5);
            this.slingMats[i].emissiveIntensity = 1.3 + this.slingFlash[i] * 3.8;
        }
        this.targets.forEach((tg) => {
            tg.mesh.position.y = lerp(tg.mesh.position.y, tg.down ? -0.025 : 0.038, clamp(dt * 12, 0, 1));
            tg.mat.emissiveIntensity = tg.down ? 0.18 : 2.1;
        });
        this.lanes.forEach((ln) => {
            if (ln.cd > 0) ln.cd -= dt;
            ln.mat.emissiveIntensity = ln.lit ? 2.9 : 0.22;
        });
        this.multMats.forEach((mm, idx) => { mm.emissiveIntensity = this.mult >= idx + 2 ? 2.8 : 0.14; });
        this.squadMats.forEach((sm, idx) => { sm.emissiveIntensity = this.squadLit[idx] ? (2.2 + Math.sin(this.t * 6 + idx) * 0.5) : 0.16; });
        this.wheelMats.forEach((wm, idx) => { wm.emissiveIntensity = this.wheelLit[idx] ? (idx === this.modeIdx ? 3.2 : 1.8) : 0.14; });
        this.lockOrbMats.forEach((lm, idx) => { lm.emissiveIntensity = idx < this.bladeLocks ? (2.4 + Math.sin(this.t * 9 + idx) * 0.6) : 0.15; });
        this.jackpotMat.emissiveIntensity = this.jackpotLit ? (1.7 + Math.sin(this.t * 14) * 1.2) : 0.12;
        this.ballSaveMat.emissiveIntensity = this.ballSaveT > 0
            ? (this.ballSaveT < 3.0 ? (Math.sin(this.t * 24) > 0 ? 3.0 : 0.2) : 2.6) : 0.15;
        if (this.saveLaserMat) {
            this.saveLaserMat.opacity = this.ballSaveT > 0
                ? (this.ballSaveT < 3.0 ? (Math.sin(this.t * 24) > 0 ? 0.92 : 0.08) : 0.65 + Math.sin(this.t * 14) * 0.22)
                : 0.0;
        }
        // Hypernova Addressable Side-Wall Chasing LEDs, Cabinet Underglow & Vault Beacons!
        if (this.sideLedMats && this.sideLedMats.length) {
            const turbo = this.multiballActive || this.overdriveT > 0 || this.discoT > 0 || this.lightshowT > 0;
            this.sideLedMats.forEach((sl) => {
                const wave = Math.sin(this.t * (turbo ? 16 : 6.5) + sl.idx * 0.85);
                if (this.discoT > 0 || this.multiballActive) {
                    sl.mat.emissive.setHSL((this.t * 0.9 + sl.idx * 0.12 + (sl.side > 0 ? 0.5 : 0)) % 1, 1, 0.55);
                } else if (this.sorryModeT > 0) {
                    sl.mat.emissive.setHex(sl.idx % 2 ? 0xfde047 : 0xff2bb5);
                } else if (this.overdriveT > 0) {
                    sl.mat.emissive.setHex(0x39ff14);
                } else {
                    sl.mat.emissive.setHex(sl.side < 0 ? 0xff00a0 : 0x00f3ff);
                }
                sl.mat.emissiveIntensity = 0.75 + Math.max(0, wave) * (turbo ? 3.1 : 1.9);
            });
        }
        if (this.underglowMat) {
            if (this.discoT > 0 || this.multiballActive) this.underglowMat.color.setHSL((this.t * 0.65) % 1, 1, 0.55);
            else if (this.sorryModeT > 0) this.underglowMat.color.setHex(0xff2bb5);
            else if (this.overdriveT > 0) this.underglowMat.color.setHex(0x39ff14);
            else this.underglowMat.color.setHex(0x00f3ff);
            this.underglowMat.opacity = 0.22 + (this.flasherBurst * 0.20) + Math.sin(this.t * 3.8) * 0.05;
        }
        if (this.overheadBarMat) {
            this.overheadBarMat.emissiveIntensity = 1.6 + this.flasherBurst * 2.2 + Math.sin(this.t * 6) * 0.35;
        }
        if (this.rareCornerMats && this.rareCornerMats.length) {
            this.rareCornerMats.forEach((bm, bi) => {
                bm.emissiveIntensity = this.rareActive
                    ? (1.2 + Math.max(0, Math.sin(this.t * 16 + bi * 1.5)) * 3.2) : 0.25;
            });
        }

        // Cyber-Ring Gyroscopic Precession, Capture Plasma Beam, Swirling Vortex Floor & Cloak Flutter!
        this.ringFlash = Math.max(0, this.ringFlash - dt * 3.0);
        const ringBob = 0.128 + Math.sin(this.t * 2.8) * 0.008 + (this.ringHoldBall ? 0.012 : 0);
        if (this.cyberRingPivot) {
            this.cyberRingPivot.position.y = ringBob;
            this.cyberRingPivot.rotation.y = this.t * (this.ringHoldBall ? 11.0 : 1.9);
        }
        if (this.cyberRingMesh) {
            this.cyberRingMesh.rotation.x = Math.sin(this.t * 1.6) * 0.34;
        }
        if (this.cyberRingInner) {
            this.cyberRingInner.rotation.z = -this.t * (this.ringHoldBall ? 9.0 : 3.4);
            this.cyberRingInner.rotation.x = Math.cos(this.t * 2.1) * 0.55;
        }
        if (this.cyberRingOuter) {
            this.cyberRingOuter.rotation.z = this.t * (this.ringHoldBall ? 8.5 : 2.2);
            this.cyberRingOuter.rotation.y = Math.sin(this.t * 1.4) * 0.48;
        }
        if (this.ringBeamMat) {
            this.ringBeamMat.opacity = this.ringHoldBall ? (0.34 + Math.sin(this.t * 28) * 0.12) : (0.04 + this.ringFlash * 0.24);
        }
        if (this.rPad) this.rPad.rotation.z = this.t * 0.9;
        if (this.rPadIn) this.rPadIn.rotation.z = -this.t * 1.8;
        this.cyberRingMat.emissiveIntensity = 1.45 + this.ringFlash * 3.4 + Math.sin(this.t * 5) * 0.3;
        this.ringLight.intensity = 1.7 + this.ringFlash * 3.4;

        this.bossFlash = Math.max(0, this.bossFlash - dt * 4.2);
        this.bossLunge = Math.max(0, this.bossLunge - dt * 3.8);
        this.bossSwing = lerp(this.bossSwing, this.bossSwingTarget, clamp(dt * 8, 0, 1));
        this.bossPivot.rotation.y = this.bossSwing + Math.sin(this.t * 2.6) * 0.06;
        if (this.bossArm) {
            this.bossArm.position.z = Math.sin(this.bossLunge * Math.PI) * 0.075;
            this.bossArm.position.y = Math.sin(this.t * 4.2) * 0.008;
        }
        if (this.bossWings) {
            const flapAng = Math.sin(this.t * (this.bossFlash > 0.1 ? 22 : 6.5)) * (0.28 + this.bossFlash * 0.38);
            this.bossWings.forEach(({ piv, s }) => { piv.rotation.y = -s * (0.32 + flapAng); });
        }
        this.bossGlowMat.emissiveIntensity = 1.9 + this.bossFlash * 4.2 + Math.sin(this.t * 7) * 0.35;

        // Travelling glowing plasma pulse along Cyber-Blade Lock Ramp
        if (this.bladePulse) {
            const bp = (this.t * (0.85 + this.bladeLocks * 0.45)) % 1.0;
            this.bladePulse.position.z = 0.16 - bp * 0.46;
            this.bladePulse.scale.setScalar(0.85 + Math.sin(this.t * 14) * 0.25);
        }

        // Dynamic impact flash light decay + expanding 3D playfield shockwave rings!
        if (this.impactLightT > 0) {
            this.impactLightT = Math.max(0, this.impactLightT - dt);
            if (this.impactLight) this.impactLight.intensity = (this.impactLightT / 0.24) * 4.0;
        } else if (this.impactLight) {
            this.impactLight.intensity = 0;
        }
        for (let si = this.shockwaves.length - 1; si >= 0; si--) {
            const sw = this.shockwaves[si];
            sw.life -= dt;
            if (sw.life <= 0) {
                this.cab.remove(sw.mesh);
                if (sw.mat) sw.mat.dispose();
                this.shockwaves.splice(si, 1);
                continue;
            }
            const p = 1 - sw.life / sw.maxLife;
            sw.mesh.scale.setScalar(1 + p * sw.maxR);
            sw.mat.opacity = (1 - p) * 0.85;
        }
        // Coordinated Playfield Lightshow Ripple during Multiball / Ring Lock / Jackpot!
        if (this.lightshowT > 0) {
            this.lightshowT = Math.max(0, this.lightshowT - dt);
            this.wheelMats.forEach((wm, idx) => {
                wm.emissiveIntensity = 0.5 + Math.max(0, Math.sin(this.t * 14 - idx * 0.7)) * 3.4;
            });
            this.squadMats.forEach((sm, idx) => {
                sm.emissiveIntensity = 0.6 + Math.max(0, Math.sin(this.t * 12 + idx * 0.9)) * 3.2;
            });
        }

        if (this.eyeMesh) {
            this.eyeMesh.rotation.y = this.t * 1.45;
            this.eyeMat.emissiveIntensity = 2.6 + Math.sin(this.t * 5) * 0.65;
        }
        if (this.eyeBeam) {
            this.eyeBeam.rotation.y = this.t * 1.45;
        }
        if (this.spkRingMats) {
            const beat = 1.65 + Math.abs(Math.sin(this.t * (this.multiballActive ? 14 : 6))) * (this.flasherBurst > 0.1 ? 2.6 : 1.1);
            this.spkRingMats.forEach((rm, idx) => { rm.emissiveIntensity = beat + (idx === 0 ? 0 : Math.sin(this.t * 4) * 0.35); });
        }
        if (this.playfieldMotes) {
            for (let mi = 0; mi < this.playfieldMotes.length; mi++) {
                const mt = this.playfieldMotes[mi];
                mt.mesh.position.y = mt.baseY + Math.sin(this.t * mt.spd + mt.phase) * 0.024;
                mt.mesh.position.x = mt.baseX + Math.cos(this.t * mt.spd * 0.6 + mt.phase) * 0.018;
            }
        }
        if (this.pbSpaceDome) {
            this.pbSpaceDome.rotation.y += dt * 0.006;
        }
        if (this.pbSpaceVeil) {
            this.pbSpaceVeil.rotation.y -= dt * 0.012;
            this.pbSpaceVeil.material.opacity = 0.28 + Math.sin(this.t * 0.4) * 0.08;
        }
        if (this.bbTopperRing) {
            this.bbTopperRing.rotation.y = Math.sin(this.t * 1.3) * 0.35;
        }
        if (this.iggyToy) {
            if (this.iggyCheerT > 0) {
                this.iggyToy.position.y = 0.058 + Math.abs(Math.sin(this.t * 16)) * 0.055;
                this.iggyToy.rotation.y = this.t * 8.0;
            } else {
                this.iggyToy.position.y = 0.058;
                this.iggyToy.rotation.y = Math.sin(this.t * 1.4) * 0.28 + 0.32;
            }
        }
        if (this.iggyCloak) {
            this.iggyCloak.rotation.x = Math.sin(this.t * 2.8) * 0.08 + (this.iggyCheerT > 0 ? 0.22 : 0.0);
        }
        if (this.standups) {
            this.standups.forEach((st) => {
                if (st.cd > 0) st.cd -= dt;
                st.mat.emissiveIntensity = st.lit ? 3.2 : 0.75;
            });
        }
        if (this.vaultRingMat) {
            this.vaultRingMat.emissiveIntensity = 1.6 + Math.sin(this.t * 8) * 0.8 + (this.vaultBall ? 2.4 : 0);
        }
        if (this.flasherMats) {
            const burst = this.flasherBurst + (this.multiballActive ? 0.55 : 0) + (this.discoT > 0 ? 0.9 : 0);
            this.flasherMats.forEach((fm, idx) => {
                fm.emissiveIntensity = 0.8 + Math.max(0, Math.sin(this.t * 9 + idx * 1.3)) * (1.2 + burst * 3.8);
                if (this.discoT > 0) fm.emissive.setHSL((this.t * 1.5 + idx * 0.2) % 1, 1, 0.55);
                else if (this.sorryModeT > 0) fm.emissive.setHex(idx % 2 ? 0xfde047 : 0xff2bb5);
            });
            if (this.flasherLight) {
                this.flasherLight.intensity = burst > 0.05 ? (burst * 3.2 * (0.5 + 0.5 * Math.sin(this.t * 28))) : 0;
                if (this.discoT > 0) this.flasherLight.color.setHSL((this.t * 1.8) % 1, 1, 0.55);
                else if (this.sorryModeT > 0) this.flasherLight.color.setHex(0xffaa00);
            }
        }

        // Spinner & Crown Marquee
        this.spinnerAng += this.spinnerVel * dt;
        this.spinnerVel *= Math.pow(0.28, dt);
        this.spinnerPivot.rotation.x = this.spinnerAng;
        if (this.spinnerCD > 0) this.spinnerCD -= dt;
        const chase = Math.floor(this.t * 8) % this.crownBulbs.length;
        this.crownBulbs.forEach((bm, idx) => {
            bm.emissiveIntensity = idx === chase ? 3.5 : (this.multiballActive ? 2.0 : 0.75);
        });

        // Update 3D spark particles
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const p = this.sparks[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.cab.remove(p.mesh);
                this.sparks.splice(i, 1);
                continue;
            }
            p.vy -= 3.2 * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y = Math.max(0.01, p.mesh.position.y + p.vy * dt);
            p.mesh.position.z += p.vz * dt;
            p.mesh.scale.setScalar(clamp(p.life * 3.0, 0.1, 1));
        }

        // DMD rolling score odometer, flash decay & smooth alert cadence
        const curSc = Math.round(this.score || 0);
        if (this._dmdShownScore === undefined) this._dmdShownScore = curSc;
        if (this._dmdShownScore < curSc) {
            const step = Math.max(1, Math.ceil((curSc - this._dmdShownScore) * Math.min(1, dt * 11)));
            this._dmdShownScore = Math.min(curSc, this._dmdShownScore + step);
            this._dmdScoreFlash = Math.max(this._dmdScoreFlash || 0, 0.72);
        } else if (this._dmdShownScore > curSc) {
            this._dmdShownScore = curSc;
        }
        if ((this._dmdScoreFlash || 0) > 0) this._dmdScoreFlash = Math.max(0, this._dmdScoreFlash - dt * 2.2);

        if (this.dmdAnim.mode !== 'score') {
            this.dmdAnim.t += dt;
            if (this.dmdAnim.t >= this.dmdAnim.dur) this.setDMD('', '', '#00f3ff', 'score', 999);
        }
        this._dmdPaintT += dt;
        const counting = this.dmdAnim.mode === 'score' && this._dmdShownScore < curSc;
        const dmdInterval = counting ? 0.055 : (this.dmdAnim.mode === 'score' ? 0.14 : 0.075);
        if (this.dmdDirty || this._dmdPaintT >= dmdInterval) {
            this._dmdPaintT = 0;
            this.paintDMD();
        }
        this.updateCamera(dt);
    }

    substep(dt) {
        for (let i = this.balls.length - 1; i >= 0; i--) {
            const b = this.balls[i];
            if (b === this.ringHoldBall || b === this.vaultBall) {
                b.mesh.position.set(b.x, b.y, b.z);
                b.sh.position.set(b.x, 0.004, b.z);
                continue;
            }
            // Elevated 3D Wireform Habitrail or Rare Vault Interactive Launch Ramp Ride!
            if (b.rail === 'rare' && this.rareRampCurve) {
                b.railT += dt * 2.25;
                if (b.railT >= 0.88) {
                    this.hitRarePopup(b);
                    continue;
                }
                const pt = this.rareRampCurve.getPoint(b.railT);
                b.x = pt.x; b.y = pt.y + PB.BALL_R * 0.7; b.z = pt.z;
                b.mesh.position.set(b.x, b.y, b.z);
                b.sh.position.set(b.x, 0.004, b.z);
                continue;
            }
            if (b.rail) {
                const curve = b.rail === 'left' ? this.leftHabitrailCurve : this.rightHabitrailCurve;
                b.railT += dt * 1.35;
                if (b.railT >= 1.0) {
                    const endPt = curve.getPoint(1.0);
                    b.x = endPt.x; b.y = PB.BALL_R; b.z = endPt.z;
                    b.vx = b.rail === 'left' ? 0.25 : -0.25;
                    b.vz = 0.85;
                    b.rail = null; b.railT = 0;
                    this.mechSfx('slingshot'); sfx('blip');
                } else {
                    const pt = curve.getPoint(b.railT);
                    b.x = pt.x; b.y = pt.y + PB.BALL_R * 0.65; b.z = pt.z;
                    b.mesh.position.set(b.x, b.y, b.z);
                    b.sh.position.set(b.x, 0.004, b.z);
                    continue;
                }
            }

            b.vz += PB.GRAV * dt;
            b.vx *= Math.pow(0.992, dt * 60);
            b.vz *= Math.pow(0.992, dt * 60);
            b.x += b.vx * dt;
            b.z += b.vz * dt;
            b.y = PB.BALL_R;

            const spd = Math.hypot(b.vx, b.vz);
            if (spd > 4.3) { b.vx *= 4.3 / spd; b.vz *= 4.3 / spd; }

            // Anti-loop & anti-stall physics guard (prevents endless horizontal ping-pong or trapped balls!)
            if (!b.inLane && !b.rail && b !== this.ringHoldBall && b !== this.vaultBall) {
                // 1) Dead stall detector
                if (spd < 0.09) {
                    b.stallT = (b.stallT || 0) + dt;
                    if (b.stallT > 0.70) {
                        b.vx += (Math.random() - 0.5) * 0.65;
                        b.vz = 0.82;
                        b.stallT = 0;
                    }
                } else { b.stallT = 0; }
                // 2) Pure horizontal ping-pong detector
                if (Math.abs(b.vz) < 0.34 && Math.abs(b.vx) > 0.45) {
                    b.horizT = (b.horizT || 0) + dt;
                    if (b.horizT > 0.55) {
                        b.vz += 0.68;
                        b.vx *= 0.80;
                        b.horizT = 0;
                    }
                } else { b.horizT = Math.max(0, (b.horizT || 0) - dt * 0.5); }
                // 3) Repeated narrow Z-band trap detector (catches bouncing endlessly between two bumpers/slingshots)
                if (Math.abs(b.z - (b.bandZ || b.z)) < 0.095 && b.z < 0.68) {
                    b.bandT = (b.bandT || 0) + dt;
                    if (b.bandT > 1.25) {
                        b.vx += (b.x > 0 ? -0.45 : 0.45) + (Math.random() - 0.5) * 0.25;
                        b.vz = 0.96;
                        b.bandT = 0;
                    }
                } else {
                    b.bandZ = b.z;
                    b.bandT = 0;
                }
                // 4) Midfield oscillation breaker (guarantees zero endless sling/target/standup/bumper ping-pong)
                if (b.z > -0.15 && b.z < 0.65) {
                    b.oscT = (b.oscT || 0) + dt;
                    if (b.oscT > 2.6) {
                        b.vx *= 0.60;
                        b.vz = Math.max(b.vz + 0.85, 1.05);
                        b.oscT = 0;
                    }
                } else { b.oscT = 0; }
                if (b.bumperChainT > 0) b.bumperChainT -= dt;
                else b.bumperChain = 0;
                if (b.slingCd0 > 0) b.slingCd0 -= dt;
                if (b.slingCd1 > 0) b.slingCd1 -= dt;
                if (b.slingChainT > 0) b.slingChainT -= dt;
                else b.slingChain = 0;
            }

            // Outer walls (damped + downward spin break prevents straight horizontal wall-to-wall bounce)
            if (b.x > PB.HW - PB.BALL_R) {
                b.x = PB.HW - PB.BALL_R; b.vx = -Math.abs(b.vx) * 0.70;
                if (!b.inLane && Math.abs(b.vz) < 0.32) b.vz += 0.38;
            }
            if (b.x < -PB.HW + PB.BALL_R) {
                b.x = -PB.HW + PB.BALL_R; b.vx = Math.abs(b.vx) * 0.70;
                if (!b.inLane && Math.abs(b.vz) < 0.32) b.vz += 0.38;
            }

            // Top curved arch deflector
            if (b.z < -0.52) {
                const dx = b.x, dz = b.z + 0.52;
                const dist = Math.hypot(dx, dz);
                const maxR = 0.553 - PB.BALL_R;
                if (dist > maxR) {
                    const nx = dx / dist, nz = dz / dist;
                    b.x = nx * maxR;
                    b.z = -0.52 + nz * maxR;
                    const dot = b.vx * nx + b.vz * nz;
                    if (dot > 0) { b.vx -= 1.65 * dot * nx; b.vz -= 1.65 * dot * nz; }
                    if (!b.inLane && Math.abs(b.vx) < 0.14 && b.z < -0.92) b.vx += (Math.random() > 0.5 ? 0.24 : -0.24);
                    if (b.inLane && b.x < PB.LANE_X - 0.04) b.inLane = false;
                }
            }

            // Shooter-lane divider wall
            if (b.z > -0.72 && b.z < 1.08) {
                const halfD = 0.011 + PB.BALL_R;
                if (Math.abs(b.x - PB.LANE_X) < halfD) {
                    if (b.inLane || b.x > PB.LANE_X) { b.x = PB.LANE_X + halfD; b.vx = Math.abs(b.vx) * 0.65; }
                    else {
                        b.x = PB.LANE_X - halfD; b.vx = -Math.abs(b.vx) * 0.64;
                        if (Math.abs(b.vz) < 0.32) b.vz += 0.38;
                    }
                }
            }
            if (b.inLane && b.z > 0.88) { b.z = 0.88; if (b.vz > 0) b.vz = -b.vz * 0.25; }

            if (!b.inLane) {
                // 0. Interactive Rare-Vault Launch Ramp -> Shoot straight up into the emerged 3D object!
                if (this.rareActive && this.popupModel && !this.popupModel.hit && this.rareRampY > -0.06 && b.vz < -0.50) {
                    const hitMouth = Math.abs(b.x + 0.02) < 0.082 && b.z < 0.27 && b.z > 0.14;
                    const hitHatch = Math.hypot(b.x + 0.02, b.z + 0.10) < 0.10;
                    if (hitMouth) {
                        b.rail = 'rare'; b.railT = 0;
                        this.spawnSparks(-0.02, 0.24, this.popupModel.col, 6);
                        sfx('select');
                        continue;
                    } else if (hitHatch) {
                        this.hitRarePopup(b);
                        continue;
                    }
                }

                // 1. Centerpiece CYBER-RING Shot (Magnet Capture + Ring Mode!)
                if (this.ringCD <= 0 && !this.ringHoldBall && b.vz < -0.55 && Math.hypot(b.x + 0.04, b.z + 0.46) < 0.085) {
                    this.ringHoldBall = b;
                    this.ringHoldT = 0.68;
                    this.ringFlash = 1.0;
                    this.ringProgress = (this.ringProgress + 1) % 3;
                    this.spawnSparks(-0.04, -0.46, 0xffd54a, 9); this.spawnShockwave(-0.04, -0.46, 0xffd54a, 6.2); this.lightshowT = 2.4;
                    this.advanceWheel();
                    this.checkTrifecta();
                    if (this.jackpotLit) {
                        this.jackpotLit = false;
                        this.addScore(6000, 'RING JACKPOT!!', '#ffd54a', 'ring');
                        sfx('victory');
                    } else if (this.novaLit) {
                        this.novaLit = false;
                        this.overdriveT = Math.max(this.overdriveT, 12.0);
                        this.lightshowT = 4.5;
                        this.spawnShockwave(-0.04, -0.46, 0xff2bb5, 7.5);
                        this.addScore(12000, 'HYPERNOVA SUPER JP!!', '#ff2bb5', 'jackpot');
                        if (this.rareCd <= 0) this.triggerRarePopup(null, 'HYPERNOVA VAULT!!', 'RARE');
                        sfx('victory');
                    } else if (this.ringProgress === 0) {
                        this.triggerMultiball('CYBER-RING MULTIBALL!');
                    } else {
                        this.addScore(1200, `CYBER-RING ${this.ringProgress}/3`, '#ffd54a', 'ring');
                        sfx('victory');
                    }
                }

                // 2. Swinging CYBER-HYDRA BOSS Toy (Balrog smash!)
                if (!this.bossDefeated && this.bossCD <= 0 && Math.hypot(b.x + 0.25, b.z + 0.22) < 0.090) {
                    this.bossCD = 0.42;
                    this.bossFlash = 1.0;
                    this.bossLunge = 1.0;
                    this.spawnShockwave(-0.25, -0.22, 0xff3311, 5.5);
                    this.bossHP--;
                    b.vx = 0.95 + Math.random() * 0.4;
                    b.vz = 1.35;
                    this.spawnSparks(-0.25, -0.22, 0xff3311, 8);
                    if (this.bossHP <= 0) {
                        this.bossDefeated = true;
                        this.bossSwingTarget = -1.15; // swings wide open!
                        this.bossHP = 3;
                        this.advanceSquad();
                        this.triggerMultiball('HYDRA DEFEATED!');
                    } else {
                        this.bossSwingTarget = -0.35 * (3 - this.bossHP);
                        this.addScore(800, `HYDRA HIT! (${this.bossHP} LEFT)`, '#ff4d2e', 'boss');
                        sfx('coin');
                    }
                }

                // 3. Upper-Left PACKET-PATH Elevated Ramp -> 3D Habitrail Return!
                if (this.rampCD <= 0 && b.vz < -0.85 && Math.abs(b.x + 0.46) < 0.080 && b.z < -0.50 && b.z > -0.72) {
                    this.rampCD = 1.6;
                    this.trifecta.leftRampT = this.t;
                    b.rail = 'left'; b.railT = 0;
                    this.advanceSquad();
                    this.unlockCodyBank();
                    this.addScore(1400, 'PACKET RAMP!', '#00f3ff', 'hit');
                    this.spawnSparks(-0.46, -0.62, 0x00f3ff, 7);
                    sfx('victory');
                    continue;
                }

                // 4. Right-Side CYBER-BLADE Lock Ramp -> Lock Orbs + Habitrail Return!
                if (this.bladeCD <= 0 && b.vz < -0.75 && Math.abs(b.x - 0.34) < 0.080 && b.z < -0.18 && b.z > -0.40) {
                    this.bladeCD = 1.6;
                    this.trifecta.bladeT = this.t;
                    b.rail = 'right'; b.railT = 0;
                    this.bladeLocks++;
                    this.spawnSparks(0.34, -0.26, 0x39ff14, 8);
                    if (this.bladeLocks >= 3) {
                        this.bladeLocks = 0;
                        this.bossDefeated = false;
                        this.bossSwingTarget = 0;
                        this.triggerMultiball('BLADE MULTIBALL!!');
                    } else {
                        this.spawnShockwave(0.34, -0.26, 0x39ff14, 5.2); this.addScore(1100, `BLADE LOCK ${this.bladeLocks}/3!`, '#39ff14', 'blade');
                        sfx('victory');
                    }
                    continue;
                }

                // 5. Pop bumpers (wider clearances + minimum vertical angle + 4-hit chain exit!)
                PB_BUMPERS.forEach((bp, idx) => {
                    const dx = b.x - bp.x, dz = b.z - bp.z;
                    const dist = Math.hypot(dx, dz);
                    const minD = bp.r + PB.BALL_R;
                    if (dist < minD && dist > 0.0001) {
                        const nx = dx / dist, nz = dz / dist;
                        b.x = bp.x + nx * minD; b.z = bp.z + nz * minD;
                        b.bumperChain = (b.bumperChain || 0) + 1;
                        b.bumperChainT = 1.1;
                        const jitter = (Math.random() - 0.5) * 0.24;
                        let outNz = nz;
                        if (Math.abs(outNz) < 0.34) outNz = outNz >= -0.05 ? 0.44 : -0.44;
                        if (b.bumperChain >= 4) {
                            b.vx = -Math.sign(b.x || 1) * 0.75 + jitter;
                            b.vz = 1.65;
                            b.bumperChain = 0;
                        } else {
                            b.vx = (nx + jitter) * 1.85;
                            b.vz = outNz * 1.85;
                        }
                        this.bumperFlash[idx] = 1.0;
                        this.spawnSparks(bp.x + nx * bp.r, bp.z + nz * bp.r, bp.col, 5); this.spawnShockwave(bp.x, bp.z, bp.col, 3.8);
                        if (this.jackpotLit) {
                            this.jackpotLit = false;
                            this.addScore(5000, 'CORE JACKPOT!!', '#fde047', 'jackpot');
                            sfx('victory');
                        } else {
                            this.addScore(bp.pts, bp.tag, '#' + bp.col.toString(16).padStart(6, '0'), 'hit');
                            this.mechSfx('bumper'); sfx('bumper');
                        }
                    }
                });

                // 5B. Secret Pop-Up Mini Bumpers (COUCH POP & BISCUIT POP!)
                if (this.secretBumpersOpen) {
                    this.secretBumpers.forEach((sb) => {
                        const dx = b.x - sb.x, dz = b.z - sb.z;
                        const dist = Math.hypot(dx, dz), minD = sb.r + PB.BALL_R;
                        if (dist < minD && dist > 0.0001) {
                            const nx = dx / dist, nz = dz / dist;
                            b.x = sb.x + nx * minD; b.z = sb.z + nz * minD;
                            b.vx = nx * 1.95; b.vz = nz * 1.95;
                            sb.flash = 1.0;
                            this.spawnSparks(sb.x, sb.z, sb.col, 6);
                            this.addScore(600, sb.tag + '!', '#fde047', 'combo');
                            sfx('boing');
                        }
                    });
                }

                // 5C. Hidden C-O-D-Y Retractable Wall Targets!
                if (this.codyBankOpen) {
                    this.codyBank.forEach((tg) => {
                        if (!tg.hit && tg.cd <= 0 && Math.abs(b.x - tg.x) < PB.BALL_R + 0.025 && Math.abs(b.z - tg.z) < 0.048) {
                            tg.hit = true; tg.cd = 0.5;
                            b.vx = -Math.sign(tg.x) * 1.15; b.vz = Math.max(b.vz, 0.55);
                            this.spawnSparks(tg.x, tg.z, 0xfde047, 8);
                            if (this.codyBank.every((x) => x.hit)) {
                                this.codyBank.forEach((x) => { x.hit = false; });
                                this.mult = Math.min(10, this.mult + 2);
                                this.revealPinballRelic('pb_pixel_bone');
                                this.collectPinballRelic('pb_pixel_bone');
                                this.triggerRarePopup(null, 'C-O-D-Y RARE VAULT!', 'RARE');
                                this.addScore(4000, 'C-O-D-Y BANK CLEARED!', '#fde047', 'jackpot');
                                const sv = window.CyberSecrets;
                                if (sv) { sv.unlockSecret('sec_pb_cody_bank'); sv.unlockModel('mr_cody'); }
                                sfx('sorry');
                            } else {
                                this.addScore(650, 'SECRET ' + tg.ch + '!', '#fde047', 'ring');
                                sfx('chime');
                            }
                        }
                    });
                }

                // 5D. 5 Mechanical Star Rollover Switches!
                this.starSwitches.forEach((sw) => {
                    if (sw.cd <= 0 && Math.hypot(b.x - sw.x, b.z - sw.z) < 0.045) {
                        sw.cd = 0.65; sw.dip = 1.0;
                        if (!sw.lit) {
                            sw.lit = true;
                            if (this.starSwitches.every((x) => x.lit)) {
                                this.starSwitches.forEach((x) => { x.lit = false; });
                                this.mult = Math.min(10, this.mult + 1);
                                this.unlockCodyBank();
                                this.addScore(1800, 'ALL 5 STARS! ' + this.mult + 'X!', '#38bdf8', 'bonus');
                                sfx('chime');
                            } else {
                                this.addScore(225, 'STAR SWITCH!', '#38bdf8', 'hit');
                                sfx('blip');
                            }
                        }
                    }
                });

                // 5E. Hidden Bonus Trapdoor Hatch (Couch-Bounce Mini-Chamber!)
                if (this.trapdoor.open && this.trapdoor.cd <= 0 && !this.trapdoor.ball && Math.hypot(b.x - this.trapdoor.x, b.z - this.trapdoor.z) < 0.062) {
                    this.trapdoor.ball = b;
                    this.trapdoor.holdT = 1.25;
                    this.trapdoor.visits++;
                    this.revealPinballRelic('pb_mystery_key');
                    this.collectPinballRelic('pb_mystery_key');
                    const sv = window.CyberSecrets;
                    if (sv) {
                        sv.unlockSecret('sec_pb_trapdoor');
                        if (this.trapdoor.visits >= 3) {
                            sv.unlockModel('couch_goblin');
                            if (this.rareCd <= 0) this.triggerRarePopup('cyber_jellyfish', 'EPIC JELLYFISH VAULT!');
                        }
                    }
                    this.addScore(3500, 'BONUS COUCH-BOUNCE!', '#39ff14', 'bonus');
                    sfx('trapdoor');
                    continue;
                }

                // 5F. Physical Hidden Collectible Pickup!
                this.pbRelics.forEach((rl) => {
                    if (rl.visible && !rl.got && Math.hypot(b.x - rl.x, b.z - rl.z) < 0.075) {
                        this.collectPinballRelic(rl.id);
                    }
                });

                // 6. Slingshots (active front face only, per-ball cooldown, anti-ping-pong chain drop!)
                PB_SLINGS.forEach((sl, idx) => {
                    const lx = sl.x2 - sl.x1, lz = sl.z2 - sl.z1;
                    const t = clamp(((b.x - sl.x1) * lx + (b.z - sl.z1) * lz) / (lx * lx + lz * lz), 0, 1);
                    const px = sl.x1 + lx * t, pz = sl.z1 + lz * t;
                    const dx = b.x - px, dz = b.z - pz;
                    const dist = Math.hypot(dx, dz);
                    if (dist < PB.BALL_R + 0.020) {
                        const frontDot = dx * sl.nx + dz * sl.nz;
                        const cdKey = idx === 0 ? 'slingCd0' : 'slingCd1';
                        if (frontDot >= -0.005 && (b[cdKey] || 0) <= 0) {
                            b[cdKey] = 0.14;
                            b.slingChain = (b.slingChain || 0) + 1;
                            b.slingChainT = 1.5;
                            b.x = px + sl.nx * (PB.BALL_R + 0.024);
                            b.z = pz + sl.nz * (PB.BALL_R + 0.024);
                            const jx = (Math.random() - 0.5) * 0.18;
                            if (b.slingChain >= 2) {
                                // Break cross-table ping-pong smoothly back toward flippers
                                b.vx = sl.nx * 1.05 + jx;
                                b.vz = 0.38;
                                b.slingChain = 0;
                            } else {
                                b.vx = sl.nx * 1.52 + jx;
                                b.vz = sl.nz * 1.28;
                            }
                            this.slingFlash[idx] = 1.0;
                            this.mechSfx('slingshot');
                            this.spawnSparks(px, pz, sl.col, 4);
                            this.addScore(125, 'SLINGSHOT!', '#' + sl.col.toString(16).padStart(6, '0'), 'hit');
                            sfx('blip');
                        } else if (dist > 0.0001) {
                            const nx = dx / dist, nz = dz / dist;
                            b.x = px + nx * (PB.BALL_R + 0.021);
                            b.z = pz + nz * (PB.BALL_R + 0.021);
                            const dot = b.vx * nx + b.vz * nz;
                            if (dot < 0) { b.vx -= 1.30 * dot * nx; b.vz -= 1.30 * dot * nz; }
                        }
                    }
                });

                // 7. Continuous corner apron funnel guides + Left Outlane Kickback Saver!
                const guideHit = (x1, z1, x2, z2) => {
                    const lx = x2 - x1, lz = z2 - z1;
                    const t = clamp(((b.x - x1) * lx + (b.z - z1) * lz) / (lx * lx + lz * lz), 0, 1);
                    const px = x1 + lx * t, pz = z1 + lz * t;
                    const dx = b.x - px, dz = b.z - pz;
                    const dist = Math.hypot(dx, dz);
                    if (dist < PB.BALL_R + 0.017 && dist > 0.0001) {
                        const nx = dx / dist, nz = dz / dist;
                        b.x = px + nx * (PB.BALL_R + 0.017);
                        b.z = pz + nz * (PB.BALL_R + 0.017);
                        const dot = b.vx * nx + b.vz * nz;
                        if (dot < 0) { b.vx -= 1.48 * dot * nx; b.vz -= 1.48 * dot * nz; }
                        // Gentle inward feed so balls roll cleanly onto the flippers instead of trapping in corners!
                        if (px < -0.32 && b.vx < 0.25) b.vx += 0.22;
                        if (px >  0.17 && b.vx > -0.25) b.vx -= 0.22;
                    }
                };
                // Steeper main funnels right to the flipper pivot collars + solid backstops!
                guideHit(-0.58, 0.62, -0.312, 0.82);
                guideHit(-0.58, 0.78, -0.310, 0.92);
                guideHit( 0.43, 0.62,  0.162, 0.82);
                guideHit( 0.43, 0.78,  0.160, 0.92);
                // Hard lower-left pocket safety deflection back toward playfield center!
                if (b.x < -0.36 && b.z > 0.74) {
                    b.vx = Math.max(b.vx, 0.75);
                    b.vz = Math.min(b.vz, -0.85);
                }
                // Automatic Left Outlane Kickback Post!
                if (this.kickbackCD <= 0 && Math.hypot(b.x + 0.505, b.z - 0.575) < 0.068 && b.vz > -0.2) {
                    this.kickbackCD = 1.6;
                    b.x = -0.42; b.z = 0.50;
                    b.vx = 1.05; b.vz = -1.95;
                    this.spawnSparks(-0.505, 0.575, 0x39ff14, 9);
                    this.spawnShockwave(-0.505, 0.575, 0x39ff14, 4.2);
                    this.addScore(350, 'LEFT KICKBACK!', '#39ff14', 'save');
                    sfx('boing');
                }

                // 8. Drop targets on left bank (clean push-out + damped downward deflection)
                this.targets.forEach((tg) => {
                    if (tg.down) return;
                    if (Math.abs(b.x - tg.x) < PB.BALL_R + 0.026 && Math.abs(b.z - tg.z) < 0.064) {
                        tg.down = true;
                        b.x = tg.x + PB.BALL_R + 0.027;
                        b.vx = Math.max(0.68, Math.min(1.55, Math.abs(b.vx) * 0.70 + 0.35));
                        if (b.vz < 0.42) b.vz = 0.45 + Math.random() * 0.24;
                        this.spawnSparks(tg.x, tg.z, tg.col, 6);
                        const cleared = this.targets.filter((t) => t.down).length;
                        if (cleared === this.targets.length) {
                            this.targets.forEach((t) => { t.down = false; });
                            this.mult = Math.min(5, this.mult + 1);
                            this.advanceSquad();
                            this.triggerMultiball('SQUAD MULTIBALL!');
                        } else {
                            this.addScore(450, `DROP TARGET ${cleared}/3`, '#39ff14', 'hit');
                            sfx('coin');
                        }
                    }
                });

                // 9. P-A-W Top Rollovers
                this.lanes.forEach((ln) => {
                    if (ln.cd <= 0 && Math.hypot(b.x - ln.x, b.z - ln.z) < 0.068) {
                        ln.cd = 0.8;
                        if (!ln.lit) {
                            ln.lit = true;
                            if (this.lanes.every((l) => l.lit)) {
                                this.lanes.forEach((l) => { l.lit = false; });
                                this.mult = Math.min(10, this.mult + 1);
                                this.novaLit = true;
                                this.advanceWheel();
                                this.unlockCodyBank();
                                this.addScore(2000, `P-A-W NOVA LIT ${this.mult}X!`, '#facc15', 'jackpot');
                                sfx('victory');
                            } else {
                                this.addScore(300, `LANE ${ln.ch}`, '#00f3ff', 'hit');
                                sfx('blip');
                            }
                        }
                    }
                });

                // 10. Left orbit spinner gate
                if (this.spinnerCD <= 0 && Math.abs(b.x + 0.48) < 0.068 && Math.abs(b.z + 0.50) < 0.052) {
                    this.spinnerCD = 0.35;
                    this.spinnerVel = 30.0 + Math.abs(b.vz) * 14.0;
                    this.spinnerHits = (this.spinnerHits || 0) + 1;
                    if (this.spinnerHits === 1) this.revealPinballRelic('pb_collar_tag');
                    if (this.spinnerHits >= 2) this.trapdoor.open = true;
                    if (this.spinnerHits % 3 === 0) {
                        this.overdriveT = Math.max(this.overdriveT, 10.0);
                        this.lightshowT = Math.max(this.lightshowT, 2.2);
                        this.addScore(750, 'TURBINE OVERDRIVE 2X!', '#39ff14', 'combo');
                    } else {
                        this.addScore(this.overdriveT > 0 ? 700 : 350, this.overdriveT > 0 ? 'OVERDRIVE SPIN!' : 'TURBINE SPIN!', '#facc15', 'hit');
                    }
                    sfx('coin');
                }

                // 11. Sweeping flipper collisions
                const hitFlipper = (piv, flip, dir) => {
                    const ca = Math.cos(flip.ang), sa = Math.sin(flip.ang);
                    const ex = piv.x + dir * ca * PB.FLIP_LEN;
                    const ez = piv.z + dir * sa * PB.FLIP_LEN;
                    const lx = ex - piv.x, lz = ez - piv.z;
                    const t = clamp(((b.x - piv.x) * lx + (b.z - piv.z) * lz) / (lx * lx + lz * lz), 0, 1);
                    const px = piv.x + lx * t, pz = piv.z + lz * t;
                    const dx = b.x - px, dz = b.z - pz;
                    const dist = Math.hypot(dx, dz);
                    const minD = PB.BALL_R + PB.FLIP_R;
                    if (dist < minD && dist > 0.0001) {
                        const nx = dx / dist, nz = dz / dist;
                        b.x = px + nx * minD; b.z = pz + nz * minD;
                        const activeSwing = (dir > 0 ? flip.vel < -0.5 : flip.vel > 0.5);
                        if (activeSwing) {
                            const boost = 2.25 + t * 1.62;
                            const aimSpread = (t - 0.50) * 2.15 * dir;
                            b.vx = nx * boost * 0.62 + aimSpread + (Math.random() - 0.5) * 0.08;
                            b.vz = -Math.abs(boost * 1.28);
                            this.spawnSparks(px, pz, dir > 0 ? 0xff00a0 : 0x00f3ff, 4);
                            sfx('blip');
                        } else {
                            // Live-catch cradle damping when flipper is held steady up!
                            const heldUp = (dir > 0 ? flip.ang < -0.35 : flip.ang > 0.35);
                            const dot = b.vx * nx + b.vz * nz;
                            if (dot < 0) {
                                const bounce = heldUp ? 1.12 : 1.38;
                                b.vx -= bounce * dot * nx; b.vz -= bounce * dot * nz;
                                if (heldUp) { b.vx *= 0.82; b.vz *= 0.82; }
                            }
                        }
                    }
                };
                // 10B. Cyber-Vault Mystery Scoop capture!
                if (this.vaultCD <= 0 && !this.vaultBall && Math.hypot(b.x - PB_VAULT.x, b.z - PB_VAULT.z) < 0.062) {
                    this.vaultBall = b;
                    this.vaultHoldT = 0.72;
                    this.vaultAwards++;
                    this.iggyCheerT = 2.2;
                    this.flasherBurst = 1.0;
                    const sv = window.CyberSecrets;
                    if (sv) {
                        const v = sv.bumpStat('pbVaults', 1);
                        if (v === 1 && sv.unlockModel('geddy_cat')) this.popCharacter('geddy_cat', 'GEDDY PEEKED OUT!', '#fb923c', 3.8);
                        if (v >= 3 && sv.unlockModel('couch_goblin')) this.popCharacter('couch_goblin', 'COUCH GOBLIN!', '#a855f7', 4.2);
                    }
                    if (Math.random() < 0.22 || this.vaultAwards === 2) this.triggerUfoFlyover();
                    const awardIdx = this.vaultAwards % 4;
                    if (awardIdx === 1) {
                        this.spawnShockwave(PB_VAULT.x, PB_VAULT.z, 0x00f3ff, 5.5); this.addScore(3000, 'CYBER-VAULT +3000!', '#00f3ff', 'vault');
                    } else if (awardIdx === 2) {
                        this.ballSaveT = Math.max(this.ballSaveT, 15.0);
                        this.spawnShockwave(PB_VAULT.x, PB_VAULT.z, 0x39ff14, 5.5); this.addScore(1500, 'VAULT: SHIELD 15s!', '#39ff14', 'vault');
                    } else if (awardIdx === 3) {
                        this.advanceSquad();
                        this.spawnShockwave(PB_VAULT.x, PB_VAULT.z, 0xfacc15, 5.5); this.addScore(2000, 'VAULT: SQUAD BOOST!', '#facc15', 'vault');
                    } else {
                        this.triggerMultiball('VAULT MULTIBALL!!');
                    }
                    sfx('victory');
                    continue;
                }

                // 10C. 4-Bank Cyber Standup Targets (C-R-I-T: clean push-out + damped downward deflection)
                this.standups.forEach((st) => {
                    if (st.cd <= 0 && Math.abs(b.x - st.x) < PB.BALL_R + 0.024 && Math.abs(b.z - st.z) < 0.044) {
                        st.cd = 0.35;
                        b.x = st.x - (PB.BALL_R + 0.025);
                        b.vx = -Math.max(0.72, Math.min(1.58, Math.abs(b.vx) * 0.70 + 0.36));
                        if (b.vz < 0.42) b.vz = 0.45 + Math.random() * 0.24;
                        this.spawnSparks(st.x, st.z, st.col, 6);
                        if (!st.lit) {
                            st.lit = true;
                            if (this.standups.every((x) => x.lit)) {
                                this.standups.forEach((x) => { x.lit = false; });
                                this.jackpotLit = true;
                                this.unlockCodyBank();
                                this.flasherBurst = 1.0;
                                this.iggyCheerT = 2.4;
                                this.addScore(3500, 'C-R-I-T JACKPOT LIT!', '#fde047', 'jackpot');
                                sfx('victory');
                            } else {
                                this.addScore(400, 'TARGET ' + st.ch + '!', '#' + st.col.toString(16).padStart(6, '0'), 'hit');
                                sfx('coin');
                            }
                        } else {
                            this.addScore(200, 'CRIT HIT!', '#00f3ff', 'hit');
                            sfx('blip');
                        }
                    }
                });

                // 11. Main Twin Flippers + 3rd Upper-Right Mini-Flipper!
                hitFlipper(PB.L_PIV, this.leftFlip, 1);
                hitFlipper(PB.R_PIV, this.rightFlip, -1);
                // Upper-Right Mini-Flipper collision
                {
                    const ca = Math.cos(this.upperFlip.ang), sa = Math.sin(this.upperFlip.ang);
                    const ex = PB_UPPER_PIV.x - ca * PB_UPPER_LEN;
                    const ez = PB_UPPER_PIV.z - sa * PB_UPPER_LEN;
                    const lx = ex - PB_UPPER_PIV.x, lz = ez - PB_UPPER_PIV.z;
                    const t = clamp(((b.x - PB_UPPER_PIV.x) * lx + (b.z - PB_UPPER_PIV.z) * lz) / (lx * lx + lz * lz), 0, 1);
                    const px = PB_UPPER_PIV.x + lx * t, pz = PB_UPPER_PIV.z + lz * t;
                    const dx = b.x - px, dz = b.z - pz;
                    const dist = Math.hypot(dx, dz);
                    const minD = PB.BALL_R + 0.019;
                    if (dist < minD && dist > 0.0001) {
                        const nx = dx / dist, nz = dz / dist;
                        b.x = px + nx * minD; b.z = pz + nz * minD;
                        if (this.upperFlip.vel > 0.5) {
                            const boost = 1.9 + t * 1.35;
                            b.vx = -Math.abs(boost * 0.96);
                            b.vz = -Math.abs(boost * 0.88);
                            sfx('blip');
                        } else {
                            const dot = b.vx * nx + b.vz * nz;
                            if (dot < 0) { b.vx -= 1.28 * dot * nx; b.vz -= 1.28 * dot * nz; }
                            if (Math.abs(b.vz) < 0.28) b.vz += 0.32;
                        }
                    }
                }

                // 11B. Active Green Laser Shield Bounce across drain gap while Ball Save is active!
                if (this.ballSaveT > 0 && !this.tilted && b.vz > 0 && b.z >= 0.86 && b.z <= 0.94 && Math.abs(b.x + 0.075) < 0.14) {
                    b.z = 0.84;
                    b.vx = (Math.random() - 0.5) * 0.85;
                    b.vz = -2.45;
                    this.spawnShockwave(-0.075, 0.88, 0x39ff14, 5.2);
                    this.spawnSparks(b.x, 0.88, 0x39ff14, 9);
                    this.setDMD('LASER SAVED!', 'SHIELD BOUNCE!', '#39ff14', 'save', 1.6);
                    this.flash('LASER SHIELD BOUNCE!', 1.3);
                    sfx('boing');
                    continue;
                }

                // 12. Drain check
                if (b.z > PB.HL + 0.05) {
                    this.removeBall(i);
                    if (this.balls.length === 0) {
                        if (this.ballSaveT > 0 && !this.tilted) {
                            this.ballSaveT = 0;
                            this.spawnShockwave(-0.075, 0.94, 0x39ff14, 5.2); this.setDMD('BALL SAVED!', 'SHIELD AUTO-LAUNCH!', '#39ff14', 'save', 2.0);
                            this.flash('BALL SAVED!', 1.5);
                            sfx('select');
                            this.spawnBallInLane(true);
                        } else {
                            this.multiballActive = false;
                            this.ballsLeft--;
                            if (this.ballsLeft <= 0) {
                                this.resultLine = `Final score ${Math.round(this.score)} · Max Mult ${this.mult}X`;
                                this.finish(this.score >= 2500);
                                return;
                            } else {
                                this.mult = 1;
                                this.setDMD('BALL DRAIN', `${this.ballsLeft} BALL${this.ballsLeft > 1 ? 'S' : ''} LEFT`, '#ff4466', 'hit', 2.2);
                                sfx('hurt');
                                this.spawnBallInLane(false);
                            }
                        }
                    } else if (this.balls.length === 1) {
                        this.multiballActive = false;
                    }
                    continue;
                }
            }

            b.mesh.position.set(b.x, b.y, b.z);
            b.sh.position.set(b.x, 0.004, b.z);
            if (b.trail) {
                let tx = b.x, ty = b.y, tz = b.z;
                for (let ti = 0; ti < b.trail.length; ti++) {
                    const tr = b.trail[ti];
                    tr.x = lerp(tr.x, tx, 0.42);
                    tr.y = lerp(tr.y, ty, 0.42);
                    tr.z = lerp(tr.z, tz, 0.42);
                    tr.mesh.position.set(tr.x, tr.y, tr.z);
                    tx = tr.x; ty = tr.y; tz = tr.z;
                }
            }
        }

        // Elastic ball-to-ball collisions during Multiball
        for (let i = 0; i < this.balls.length; i++) {
            for (let j = i + 1; j < this.balls.length; j++) {
                const a = this.balls[i], c = this.balls[j];
                if (a.rail || c.rail) continue;
                const dx = c.x - a.x, dz = c.z - a.z;
                const d = Math.hypot(dx, dz), minD = PB.BALL_R * 2;
                if (d < minD && d > 0.0001) {
                    const nx = dx / d, nz = dz / d, ov = (minD - d) * 0.5;
                    a.x -= nx * ov; a.z -= nz * ov;
                    c.x += nx * ov; c.z += nz * ov;
                    const rvx = c.vx - a.vx, rvz = c.vz - a.vz;
                    const velN = rvx * nx + rvz * nz;
                    if (velN < 0) {
                        const imp = -velN * 0.94;
                        a.vx -= imp * nx; a.vz -= imp * nz;
                        c.vx += imp * nx; c.vz += imp * nz;
                        if (Math.abs(velN) > 0.45) {
                            this.spawnSparks((a.x + c.x) * 0.5, (a.z + c.z) * 0.5, 0xffffff, 4);
                            sfx('coin');
                        }
                    }
                }
            }
        }
    }

    setCameraMode(mode) {
        this.viewMode = ((mode % 6) + 6) % 6;
        const names = ['PRO PLAY (FULL + DMD)', 'LOW ARCADE STANDING', 'TOURNAMENT OVERHEAD', 'ACTION BALL FOLLOW', '3/4 TOYS HERO CAM', 'DMD & BACKGLASS ZOOM'];
        this.flash('CAM ' + (this.viewMode + 1) + ': ' + names[this.viewMode], 1.15);
    }

    adjustZoom(delta) {
        this.camZoom = clamp(this.camZoom + delta, 0.48, 1.48);
    }

    updateCamera(dt) {
        if (!this._camWant) {
            this._camWant = new THREE.Vector3();
            this._camLookTmp = new THREE.Vector3();
            this._camZoomed = new THREE.Vector3();
        }
        const want = this._camWant;
        const look = this._camLookTmp;
        if (this.viewMode === 0) {
            // 1. PRO PLAY: Ideal tournament-pro framing — flippers crisp at bottom, entire playfield + backbox cleanly framed below HUD!
            want.set(0.0, 2.06, 2.74);
            look.set(0.0, 0.28, -0.22);
        } else if (this.viewMode === 1) {
            // 2. LOW ARCADE: Standing right over the lockdown bar peering cleanly across the playfield into the live DMD!
            want.set(0.0, 1.06, 2.16);
            look.set(0.0, 0.24, -0.46);
        } else if (this.viewMode === 2) {
            // 3. TOURNAMENT: Steep, razor-sharp overhead angle for surgical flipper shots & clear Cyber-Paw medallion!
            want.set(0.0, 2.48, 0.88);
            look.set(0.0, -0.02, 0.06);
        } else if (this.viewMode === 3) {
            // 4. ACTION CAM: Smooth Pinball-FX ball-tracking glide between flippers, ramps, and upper toys!
            const b = this.balls[0];
            const bz = b ? clamp(b.z, -0.82, 0.82) : 0.10;
            const bx = b ? clamp(b.x * 0.22, -0.18, 0.18) : 0;
            want.set(bx, 1.52 + (0.34 - bz * 0.22), 1.84 + bz * 0.44);
            look.set(bx * 0.32, 0.12, bz * 0.40 - 0.16);
        } else if (this.viewMode === 4) {
            // 5. TOYS HERO: Dramatic cinematic 3/4 showcase of Cyber-Ring, Hydra, Bastion, Iggy, Lighthouse & rainbow nebula!
            const sway = Math.sin(this.t * 0.42) * 0.10;
            want.set(-0.82 + sway, 1.08, 0.92);
            look.set(0.04, 0.22, -0.48);
        } else {
            // 6. DMD & GLASS: Crisp straight-on zoom onto the live animated DMD screen, pulsing speakers & Backglass!
            want.set(0.0, 0.92, 0.54);
            look.set(0.0, 0.72, -1.06);
        }
        // Apply continuous Pro-Pinball zoom multiplier smoothly along the camera look vector
        const zFactor = this.camZoom || 1.0;
        const zoomed = this._camZoomed.copy(want).sub(look).multiplyScalar(zFactor).add(look);
        if (!this._camInit) {
            this.camera.position.copy(zoomed);
            this._camLook.copy(look);
            this._camInit = true;
        } else {
            this.camera.position.lerp(zoomed, clamp(dt * 6.5, 0, 1));
            this._camLook.lerp(look, clamp(dt * 7.0, 0, 1));
        }
        this.camera.lookAt(this._camLook);
    }

    hud() {
        const sqDone = this.squadLit.filter(Boolean).length;
        const codyDone = this.codyBank.filter((x) => x.hit).length;
        const relDone = window.CyberSecrets ? window.CyberSecrets.counts().colDone : 0;
        return {
            SCORE: Math.round(this.score),
            BALL: (4 - this.ballsLeft) + '/3',
            MULT: this.mult + 'X',
            LOCK: this.bladeLocks + '/3',
            SQUAD: sqDone + '/6',
            CODY: this.codyBankOpen ? (codyDone + '/4') : 'LOCK',
            RELICS: relDone + '/14',
            MODE: this.sorryModeT > 0 ? 'SORRY MR. CODY!' : (this.discoT > 0 ? 'DISCO MODE!' : (this.balls.length > 1 ? 'MULTIBALL ×' + this.balls.length : (this.jackpotLit ? 'RING JACKPOT!' : PB_MODES[this.modeIdx])))
        };
    }

    dispose() {
        super.dispose();
        if (this._sparkGeo) { this._sparkGeo.dispose(); this._sparkGeo = null; }
        if (this._swGeo) { this._swGeo.dispose(); this._swGeo = null; }
        if (this._sparkMats) {
            this._sparkMats.forEach((m) => m && m.dispose());
            this._sparkMats.clear();
        }
        this.sparks.length = 0;
        this.shockwaves.length = 0;
    }
}

/* ==================================================================
   REGISTRY

   One entry per piece of physical equipment in the room. The id is the
   same id the arcade's score store already used for that activity, so
   a high score set before this change is still the high score now -
   nothing in window.CyberArcade.Store had to be migrated or reset.
   ================================================================== */
const ATTRACTIONS = {
    pool: {
        cls: Pool3D, title: 'LOUNGE 8-BALL', icon: '\u{1F3B1}', noun: 'table',
        equipment: 'poolTable',
        keys: '← → pick a table, SPACE to start  ·  ← → aim (hold SPACE for fine)  ·  release to strike  ·  V overhead'
    },
    hoops: {
        cls: Hoops3D, title: 'TWIN-HOOP CAGE', icon: '\u{1F3C0}', noun: 'cage',
        equipment: 'hoopsCab',
        keys: '← → aim  ·  ↑ ↓ arc  ·  hold SPACE, the bar sweeps - release on your number  ·  touch: tap to start it, tap to shoot'
    },
    darts: {
        cls: Darts3D, title: 'TUNGSTEN 301', icon: '\u{1F3AF}', noun: 'oche',
        equipment: 'dartsWall',
        keys: '← → pick a game, SPACE to start  ·  ← → ↑ ↓ aim  ·  hold SPACE - the hand settles, the bar sweeps - release to throw'
    },
    pinball: {
        cls: Pinball3D, title: 'CYBERCRITTERS PINBALL // FELLOWSHIP OF THE PAW', icon: '\u{1F52E}', noun: 'machine',
        equipment: 'pinball',
        keys: 'A/← Left  ·  D/→ Right  ·  SPACE/↓ Plunge  ·  Q/W/E Nudge  ·  1-6 / V Angles  ·  +/- Zoom  ·  M DMD Screen'
    }
};

/* ==================================================================
   PUBLIC API

   window.openAttraction3D(id) is the ONLY way in. It is called by the
   physical object in the room and by nothing else - there is no menu
   of these five anywhere on the site, which is the whole point.
   ================================================================== */
window.openAttraction3D = function (id) {
    if (!ATTRACTIONS[id]) return false;
    const okay = Stage.show(id);
    return okay && Stage.open && Stage.engineId === id;
};

window.closeAttraction3D = function () { Stage.close(); };

/* Lets a test, and the room's props, see what is running. */
window.attraction3DState = function () {
    return {
        open: Stage.open,
        id: Stage.engineId,
        over: Stage.engine ? !!Stage.engine.over : false,
        score: Stage.engine ? Math.round(Stage.engine.score) : 0
    };
};

window.CyberAttract3D = {
    ids: Object.keys(ATTRACTIONS),
    meta: ATTRACTIONS,
    Stage,
    /* The engines, for headless simulation in the suite. Each one can be
       constructed and stepped with no renderer and no DOM events. */
    classes: { Pool3D, Hoops3D, Darts3D, Pinball3D },
    /* Pure scoring function shared with the darts engine. */
    scoreDartPoint,
    sectors: SECTORS.slice(),
    /* A detached input map with the same shape the Stage feeds the engines. */
    testInput: makeInputCore,
    open(id) { return window.openAttraction3D(id); },
    prewarm() { try { Stage.prewarm(); } catch (e) {} },
    close() { Stage.close(); }
};

/* A room prop calls this; it keeps the click from being dead if this module
   has not finished loading, without ever opening a different game. */
window.launchRoomAttraction = function (id) {
    if (typeof window.openAttraction3D === 'function' && window.openAttraction3D(id)) return true;
    if (typeof window.cribFeedback === 'function') {
        const m = ATTRACTIONS[id];
        window.cribFeedback((m ? m.title : 'That attraction') + ' is still loading - try again in a moment.');
    }
    return false;
};
