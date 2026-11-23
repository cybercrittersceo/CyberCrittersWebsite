/* ============================================================
   CyberCritters Digital Crib - real-time 3D room
   ------------------------------------------------------------
   A genuine WebGL scene (Three.js): PBR materials, HDRI-based
   image lighting, real shadows, raycast picking.

   The retro Y2K interface in index.html is untouched; this module
   only replaces the room itself and calls the same functions the
   SVG hotspots used to call, so every interaction behaves as before.
   ============================================================ */

import * as THREE from 'three';
import { GLTFLoader }   from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader }   from 'three/addons/loaders/RGBELoader.js';
import { OrbitControls} from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------
// Quality tiers. Low/Medium keep every object and interaction and
// only trade rendering cost, as required.
// ---------------------------------------------------------------
const QUALITY = {
    low:    { dpr: 1.0, shadows: false, shadowMap: 512,  env: true,  aniso: 2,  spin: true },
    medium: { dpr: 1.25, shadows: true, shadowMap: 1024, env: true,  aniso: 4,  spin: true },
    high:   { dpr: 1.75, shadows: true, shadowMap: 2048, env: true,  aniso: 8,  spin: true },
    ultra:  { dpr: 2.0, shadows: true, shadowMap: 4096, env: true,  aniso: 16, spin: true }
};
const QUALITY_KEY = 'cybercritters_crib3d_quality';

function pickDefaultQuality() {
    const mem = navigator.deviceMemory || 4;
    const touch = window.matchMedia('(hover: none)').matches;
    if (touch || mem <= 2) return 'low';
    if (mem <= 4) return 'medium';
    return 'high';
}

function loadQuality() {
    try {
        const saved = window.localStorage.getItem(QUALITY_KEY);
        if (saved && QUALITY[saved]) return saved;
    } catch (e) { /* storage blocked */ }
    return pickDefaultQuality();
}

export const crib3d = {
    ready: false,
    quality: loadQuality(),
    objects: new Map(),     // name -> { mesh, onClick, tooltip }
    mixers: [],
    ticks: []               // per-frame callbacks (fans, RGB, pets)
};

let renderer, scene, camera, controls, raycaster, pointer;
let hovered = null, envMap = null;
const clock = new THREE.Clock();
const PICKABLE = [];

// ---------------------------------------------------------------
// Boot
// ---------------------------------------------------------------
const host = document.getElementById('crib3d');

function fail(msg) {
    if (!host) return;
    host.innerHTML =
        '<div class="absolute inset-0 flex items-center justify-center p-6 text-center">' +
        '<div class="max-w-md border-2 border-[#ff00a0] bg-[#120b24]/95 p-5 rounded">' +
        '<div class="font-pixel text-[11px] text-[#ff00a0] mb-2">3D ROOM UNAVAILABLE</div>' +
        '<p class="text-sm text-cyan-100">' + msg + '</p>' +
        '<p class="text-xs text-gray-400 mt-2">Everything else on this page still works — use the desktop icons and taskbar.</p>' +
        '</div></div>';
    const bar = document.getElementById('crib3dLoader');
    if (bar) bar.style.display = 'none';
}

function webglAvailable() {
    try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
}

function setProgress(pct, label) {
    const fill = document.getElementById('crib3dBar');
    const text = document.getElementById('crib3dStatus');
    if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if (text && label) text.textContent = label;
}

function hideLoader() {
    const el = document.getElementById('crib3dLoader');
    if (!el) return;
    el.style.opacity = '0';
    setTimeout(function () { el.style.display = 'none'; }, 450);
}

// ---------------------------------------------------------------
// Renderer / camera / controls
// ---------------------------------------------------------------
function initRenderer() {
    const q = QUALITY[crib3d.quality];

    renderer = new THREE.WebGLRenderer({ antialias: crib3d.quality !== 'low', powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.dpr));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07040e);
    scene.fog = new THREE.Fog(0x07040e, 42, 96);

    camera = new THREE.PerspectiveCamera(34, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(8.8, 5.3, 10.6);

    // The view is fixed by design: one composed three-quarter shot of the whole
    // room. OrbitControls stays only so the target maths is reused -- every
    // user camera input is disabled, so the framing can never be dragged off,
    // zoomed past the walls, or pushed inside a piece of furniture.
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(ROOM_FOCUS.x, ROOM_FOCUS.y, ROOM_FOCUS.z);
    controls.enableRotate = false;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = false;
    controls.update();
    renderer.domElement.style.cursor = 'default';

    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();
}

// ---------------------------------------------------------------
// Lighting: warm cozy base + the neon accents the brand lives on
// ---------------------------------------------------------------
const NEON = { cyan: 0x00f3ff, pink: 0xff00a0, lime: 0x39ff14, yellow: 0xfff01f, warm: 0xffb45c };

function initLights() {
    const q = QUALITY[crib3d.quality];

    scene.add(new THREE.AmbientLight(0x2a2140, 0.42));

    const key = new THREE.DirectionalLight(0xffd3a0, 0.85);
    key.position.set(5.5, 8.5, 4.5);
    key.castShadow = q.shadows;
    if (q.shadows) {
        key.shadow.mapSize.set(q.shadowMap, q.shadowMap);
        key.shadow.camera.near = 1;
        key.shadow.camera.far = 30;
        key.shadow.camera.left = -8; key.shadow.camera.right = 8;
        key.shadow.camera.top = 8;   key.shadow.camera.bottom = -8;
        key.shadow.bias = -0.0006;
        key.shadow.normalBias = 0.02;
    }
    scene.add(key);

    // Neon accents, positioned at the fixtures they belong to.
    const accents = [
        [NEON.cyan,  4.2, [-2.35, 1.85, -1.90]],   // monitor glow
        [NEON.pink,  3.6, [-0.95, 1.00, -1.60]],   // PC tower RGB
        [NEON.lime,  3.0, [ 2.90, 1.70, -2.00]],   // arcade marquee
        [NEON.warm,  2.2, [ 0.20, 2.70,  0.40]],   // ceiling string lights
        [NEON.cyan,  3.4, [ 0.55, 0.95,  0.75]],   // habitat orb
        [NEON.yellow,1.8, [-3.00, 2.20,  1.70]],   // wall plaque
        [NEON.lime,  2.6, [ 3.30, 1.10, -1.15]],   // teleporter pod
        [NEON.pink,  2.0, [-3.10, 0.70,  1.10]]    // mini-fridge
    ];
    accents.forEach(function (a) {
        const l = new THREE.PointLight(a[0], a[1], 7.5, 1.8);
        l.position.set(a[2][0], a[2][1], a[2][2]);
        scene.add(l);
    });
}

function loadEnvironment() {
    return new Promise(function (resolve) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        new RGBELoader().load('hdri/small_empty_room_2_1k.hdr', function (tex) {
            tex.mapping = THREE.EquirectangularReflectionMapping;
            envMap = pmrem.fromEquirectangular(tex).texture;
            scene.environment = envMap;
            scene.environmentIntensity = 0.30;   // keep neon readable
            tex.dispose(); pmrem.dispose();
            resolve();
        }, undefined, function () {
            // No HDRI: the point lights alone still light the room.
            resolve();
        });
    });
}

// ---------------------------------------------------------------
// Materials
// ---------------------------------------------------------------
const texLoader = new THREE.TextureLoader();
const texCache = new Map();

function loadTex(path, { repeat = [1, 1], srgb = false } = {}) {
    const key = path + repeat.join('x') + srgb;
    if (texCache.has(key)) return texCache.get(key);
    const t = texLoader.load(path);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = QUALITY[crib3d.quality].aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
    return t;
}

function pbr(dir, { repeat = [1, 1], rough = 1, metal = 0, color = 0xffffff, ao = true, metalMap = false } = {}) {
    const m = new THREE.MeshStandardMaterial({
        color: color,
        map: loadTex(`textures/${dir}/Diffuse.jpg`, { repeat, srgb: true }),
        normalMap: loadTex(`textures/${dir}/nor_gl.jpg`, { repeat }),
        roughnessMap: loadTex(`textures/${dir}/Rough.jpg`, { repeat }),
        roughness: rough,
        metalness: metal
    });
    if (ao) { m.aoMap = loadTex(`textures/${dir}/AO.jpg`, { repeat }); m.aoMapIntensity = 0.85; }
    if (metalMap) { m.metalnessMap = loadTex(`textures/${dir}/Metal.jpg`, { repeat }); }
    return m;
}

// Non-textured helpers so every surface still reacts correctly to light.
const mat = {
    plastic:  (c, r = 0.42) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.04 }),
    rubber:   (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, metalness: 0.0 }),
    metal:    (c, r = 0.28) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.95 }),
    alu:      (c = 0x9aa4b2) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.34, metalness: 0.85 }),
    glass:    (c = 0x99ccdd, o = 0.18) => new THREE.MeshPhysicalMaterial({
                  color: c, roughness: 0.04, metalness: 0, transmission: 0.92, thickness: 0.35,
                  transparent: true, opacity: 1, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.05,
                  envMapIntensity: 1.2, side: THREE.DoubleSide }),
    tintGlass:(c = 0x101826) => new THREE.MeshPhysicalMaterial({
                  color: c, roughness: 0.08, metalness: 0.1, transmission: 0.62, thickness: 0.2,
                  transparent: true, ior: 1.5, clearcoat: 1 }),
    emissive: (c, i = 2.2) => new THREE.MeshStandardMaterial({
                  color: 0x05040a, emissive: c, emissiveIntensity: i, roughness: 0.5 }),
    screen:   (c, i = 1.35) => new THREE.MeshStandardMaterial({
                  color: 0x04060c, emissive: c, emissiveIntensity: i, roughness: 0.22, metalness: 0.0 }),
    fabric:   (c) => new THREE.MeshStandardMaterial({
                  color: c, roughness: 0.95, metalness: 0,
                  normalMap: loadTex('textures/fabric_pattern_07/nor_gl.jpg', { repeat: [3, 3] }),
                  roughnessMap: loadTex('textures/fabric_pattern_07/Rough.jpg', { repeat: [3, 3] }) })
};

// ---------------------------------------------------------------
// Scene graph helpers
// ---------------------------------------------------------------
function box(w, h, d, material, x = 0, y = 0, z = 0, parent = null) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
}

function cyl(rt, rb, h, seg, material, x = 0, y = 0, z = 0, parent = null) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
}

function group(name, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    scene.add(g);
    return g;
}

/* LAYOUT SPACING, 2026-11: several pieces were sitting almost shoulder to
   shoulder, worst around the dome and down the right-hand wall. They were
   moved apart by 20-65cm each.

   Anything in PROTECTED / PROTECTED_PROPS feeds the camera's auto-fit, so
   moving it would widen the fitted box and quietly pull the camera back -
   exactly the "solve it by zooming out" the layout is meant to avoid. This
   pins such a piece's FRAMING box to where it used to stand, so the fixed
   shot is unchanged while the object itself breathes.
   `dx`/`dz` are how far the piece actually moved. */
function pinFraming(obj, dx, dz) {
    obj.updateWorldMatrix(true, true);
    obj.userData.fitBox = new THREE.Box3().setFromObject(obj)
        .translate(new THREE.Vector3(-dx, 0, -dz));
}

/* Registers a group as clickable. `tooltip` reuses the same cursor-following
   label the SVG room used, and `action` calls straight into crib.js. */
function interactive(obj, tooltip, action, glow = NEON.cyan) {
    obj.traverse(function (c) { if (c.isMesh) { c.userData.pickRoot = obj; PICKABLE.push(c); } });
    obj.userData.tooltip = tooltip;
    obj.userData.action = action;
    obj.userData.glow = glow;
    crib3d.objects.set(obj.name, obj);
    return obj;
}

// ---------------------------------------------------------------
// ROOM SHELL - floor, walls, trim, rafters
// ---------------------------------------------------------------
const ROOM = { w: 7.8, d: 7.8, h: 3.5 };

/* The furniture occupies one corner of the loft. The shell continues well past
   that corner in +x and +z so a cover-framed camera always looks at real
   floorboards and wall panelling at the edges of frame instead of empty space.
   The inner corner stays exactly where it was, so nothing needs re-placing. */
const SHELL = { farX: 6.20, farZ: 6.00, h: 4.20 };
const SHELL_W = SHELL.farX + ROOM.w / 2;
const SHELL_D = SHELL.farZ + ROOM.d / 2;
const SHELL_CX = (SHELL.farX - ROOM.w / 2) / 2;
const SHELL_CZ = (SHELL.farZ - ROOM.d / 2) / 2;

function buildRoom() {
    const floorMat = pbr('wood_floor_deck', { repeat: [SHELL_W / 1.56, SHELL_D / 1.56], rough: 0.78, metal: 0.02 });
    const wallMat  = pbr('dark_wood',       { repeat: [SHELL_W / 1.56, SHELL.h / 1.46], rough: 0.88, metal: 0.0 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(SHELL_W, SHELL_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(SHELL_CX, 0, SHELL_CZ);
    floor.receiveShadow = true;
    floor.name = 'floor';
    scene.add(floor);

    const back = box(SHELL_W, SHELL.h, 0.18, wallMat, SHELL_CX, SHELL.h / 2, -ROOM.d / 2);
    back.name = 'wallBack';
    const left = box(0.18, SHELL.h, SHELL_D, wallMat, -ROOM.w / 2, SHELL.h / 2, SHELL_CZ);
    left.name = 'wallLeft';

    const trimMat = mat.plastic(0x2a1b33, 0.7);
    box(SHELL_W, 0.22, 0.06, trimMat, SHELL_CX, 0.11, -ROOM.d / 2 + 0.12);
    box(0.06, 0.22, SHELL_D, trimMat, -ROOM.w / 2 + 0.12, 0.11, SHELL_CZ);
    const railMat = mat.plastic(0x3a2744, 0.65);
    box(SHELL_W, 0.07, 0.07, railMat, SHELL_CX, 1.12, -ROOM.d / 2 + 0.13);
    box(0.07, 0.07, SHELL_D, railMat, -ROOM.w / 2 + 0.13, 1.12, SHELL_CZ);

    const beamMat = pbr('dark_wood', { repeat: [1, 0.3], rough: 0.9 });
    const beamSpan = SHELL_D * 0.60;
    const beamZ = -ROOM.d / 2 + beamSpan / 2;
    for (let x = -3.1; x <= SHELL.farX; x += 1.15) {
        const bm = box(0.16, 0.19, beamSpan, beamMat, x, SHELL.h - 0.12, beamZ);
        bm.receiveShadow = true; bm.castShadow = false;
    }
    box(SHELL_W, 0.20, 0.24, beamMat, SHELL_CX, SHELL.h - 0.36, -ROOM.d / 2 + 0.36).castShadow = false;

    const inlay = new THREE.Mesh(
        new THREE.RingGeometry(2.55, 2.72, 72),
        new THREE.MeshStandardMaterial({ color: 0x03040a, emissive: NEON.cyan, emissiveIntensity: 1.5,
                                         side: THREE.DoubleSide, roughness: 0.4 }));
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(0.55, 0.012, 0.75);
    scene.add(inlay);

    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.25, 64), mat.fabric(0x4a2d55));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0.55, 0.008, 0.75);
    rug.receiveShadow = true;
    scene.add(rug);

    const stringG = group('stringLights', 0, 0, 0);
    for (let i = 0; i < 22; i++) {
        const t = i / 21;
        const x = -3.5 + t * (SHELL.farX + 3.0);
        const sag = Math.sin(t * Math.PI * 2.2) * 0.3;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10),
            mat.emissive(i % 3 === 0 ? NEON.warm : (i % 3 === 1 ? NEON.cyan : NEON.pink), 2.6));
        bulb.position.set(x, SHELL.h - 0.62 - sag, -ROOM.d / 2 + 0.45);
        stringG.add(bulb);
    }
}

// ---------------------------------------------------------------
// RGB helpers - driven from the animation loop
// ---------------------------------------------------------------
const rgbMaterials = [];
/* Per-key caps are registered separately so a wave can run ACROSS the board
   rather than cycling the whole keyboard as one block. */
const rgbKeys = [];
/* RGB settings. mode: 'cycle' | 'wave' | 'static' | 'off'.
   brightness scales emissive intensity; there are no extra dynamic lights at
   any setting, so switching modes costs nothing in GPU time. */
const rgbConfig = { mode: 'cycle', brightness: 1.0, hue: 0.52, speed: 0.11 };
function rgbMat(intensity = 2.0) {
    const m = new THREE.MeshStandardMaterial({ color: 0x05040a, emissive: NEON.cyan,
                                               emissiveIntensity: intensity, roughness: 0.4 });
    m.userData.rgbBase = intensity;
    rgbMaterials.push(m);
    return m;
}

/* A key cap that lights. Its own material so it can hold its own hue. */
function rgbKeyMat(col, row) {
    const m = new THREE.MeshStandardMaterial({ color: 0x1a1a22, emissive: NEON.cyan,
                                               emissiveIntensity: 0.85, roughness: 0.55 });
    m.userData.rgbBase = 0.85;
    m.userData.key = { col: col, row: row };
    rgbKeys.push(m);
    return m;
}
const spinners = [];   // { mesh, speed, axis }

// ---------------------------------------------------------------
// GAMING BATTLESTATION
// ---------------------------------------------------------------
function buildBattlestation() {
    const g = group('battlestation', -1.85, 0, -2.90);
    g.rotation.y = 0;

    // --- Desk: solid walnut butcher block on steel legs
    const topMat = pbr('dark_wood', { repeat: [2, 1], rough: 0.55, metal: 0.03 });
    const deskTop = box(3.5, 0.08, 1.25, topMat, 0, 0.76, 0, g);
    box(3.5, 0.12, 0.05, mat.plastic(0x241a2e), 0, 0.68, 0.60, g);          // apron
    [-1.6, 1.6].forEach(function (x) {
        box(0.09, 0.76, 0.09, mat.metal(0x2b2b33, 0.42), x, 0.38, -0.5, g);
        box(0.09, 0.76, 0.09, mat.metal(0x2b2b33, 0.42), x, 0.38,  0.5, g);
        box(0.09, 0.05, 1.08, mat.metal(0x2b2b33, 0.42), x, 0.03,  0.0, g);
    });
    // Underglow strip + a thin edge-lit channel along the front of the top
    const glow = box(3.3, 0.03, 0.03, rgbMat(2.4), 0, 0.66, 0.60, g);
    glow.castShadow = false;
    const edge = box(3.46, 0.012, 0.012, rgbMat(1.3), 0, 0.726, 0.624, g);
    edge.castShadow = false;

    // --- XXL RGB mousepad
    const pad = box(1.5, 0.008, 0.62, mat.rubber(0x15101f), 0.25, 0.805, 0.18, g);
    const padEdge = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.008, 6, 4), rgbMat(1.6));
    padEdge.visible = false; g.add(padEdge);

    // --- Curved ultrawide monitor (real curvature via a lathe-free arc of segments)
    const monG = new THREE.Group(); monG.position.set(-0.15, 0.8, -0.34); g.add(monG);
    cyl(0.16, 0.22, 0.03, 24, mat.metal(0x24242c), 0, 0.01, 0, monG);       // base
    box(0.07, 0.42, 0.07, mat.metal(0x24242c), 0, 0.22, 0, monG);           // stem
    const curve = new THREE.Group(); curve.position.set(0, 0.68, 0); monG.add(curve);
    const SEGS = 13, SPAN = 1.95, R = 2.3;
    for (let i = 0; i < SEGS; i++) {
        const t = (i / (SEGS - 1) - 0.5);
        const ang = t * (SPAN / R);
        const panel = box(SPAN / SEGS + 0.004, 0.52, 0.025,
                          i === 0 || i === SEGS - 1 ? mat.plastic(0x15151c) : mat.screen(0x0a2f45, 1.0),
                          Math.sin(ang) * R, 0, R - Math.cos(ang) * R - 0.02, curve);
        panel.rotation.y = -ang;
        panel.castShadow = false;
    }
    // bezel shell behind the panels
    for (let i = 0; i < SEGS; i++) {
        const t = (i / (SEGS - 1) - 0.5), ang = t * (SPAN / R);
        const b = box(SPAN / SEGS + 0.01, 0.58, 0.03, mat.plastic(0x101016),
                      Math.sin(ang) * R, 0, R - Math.cos(ang) * R - 0.045, curve);
        b.rotation.y = -ang;
    }
    /* Bias lighting: a strip on the BACK of the panel washing the wall behind
       it. Emissive only -- the spill is faked by the strip's own glow, so no
       dynamic light is added. */
    for (let i = 0; i < SEGS; i++) {
        const t2 = (i / (SEGS - 1) - 0.5), ang2 = t2 * (SPAN / R);
        const bias = box(SPAN / SEGS + 0.01, 0.30, 0.012, rgbMat(1.5),
                         Math.sin(ang2) * R, -0.06, R - Math.cos(ang2) * R - 0.072, curve);
        bias.rotation.y = -ang2;
        bias.castShadow = false;
    }
    monG.name = 'monitorMain';
    interactive(monG, '🖥️ GAMING PC // BOOT CRITTEROS',
                function () {
                    // Boots the virtual desktop. Falls back to the blog panel
                    // if pcos.js failed to load, so the monitor is never dead.
                    if (window.openCyberPC) window.openCyberPC();
                    else if (window.openWindow) window.openWindow('win-blog');
                }, NEON.cyan);

    // --- Vertical secondary telemetry monitor
    const mon2 = new THREE.Group(); mon2.position.set(-1.45, 0.8, -0.3); mon2.rotation.y = 0.42; g.add(mon2);
    cyl(0.12, 0.16, 0.025, 20, mat.metal(0x24242c), 0, 0.012, 0, mon2);
    box(0.05, 0.34, 0.05, mat.metal(0x24242c), 0, 0.18, 0, mon2);
    box(0.44, 0.74, 0.03, mat.plastic(0x101016), 0, 0.72, -0.012, mon2);
    box(0.40, 0.69, 0.012, mat.screen(0x0b3a1c, 1.1), 0, 0.72, 0.006, mon2);
    mon2.name = 'monitorSide';
    interactive(mon2, '📊 SECURITY TELEMETRY // SYSTEM TERMINAL',
                function () { window.openWindow && window.openWindow('win-terminal'); }, NEON.lime);

    // --- Tempered-glass RGB PC tower
    const pc = new THREE.Group(); pc.position.set(2.32, 0, -0.14); g.add(pc);
    box(0.52, 1.08, 1.02, mat.plastic(0x0e0e14, 0.5), 0, 0.54, 0, pc);        // chassis
    const sidePanel = box(0.015, 0.98, 0.94, mat.tintGlass(0x0d1420), 0.265, 0.56, 0, pc);
    sidePanel.castShadow = false;
    box(0.40, 0.05, 0.62, mat.alu(0x6f7684), -0.02, 0.92, 0, pc);              // AIO radiator
    const aio = cyl(0.11, 0.11, 0.05, 28, rgbMat(2.2), -0.02, 0.70, 0.18, pc); // pump infinity mirror
    aio.rotation.x = Math.PI / 2;
    [0.26, 0.33].forEach(function (y, i) {                                      // RGB RAM
        box(0.02, 0.22, 0.14, rgbMat(1.8), -0.12 + i * 0.06, 0.62, -0.22, pc);
    });
    box(0.42, 0.10, 0.52, mat.plastic(0x15151d), -0.02, 0.40, -0.02, pc);      // GPU shroud
    box(0.40, 0.012, 0.48, rgbMat(1.4), -0.02, 0.455, -0.02, pc);              // GPU RGB bar
    // Three spinning intake fans
    for (let i = 0; i < 3; i++) {
        const hub = new THREE.Group(); hub.position.set(-0.26, 0.26 + i * 0.31, 0.37); pc.add(hub);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 8, 28), rgbMat(2.0));
        ring.rotation.y = Math.PI / 2; hub.add(ring);
        const blades = new THREE.Group(); hub.add(blades);
        for (let b = 0; b < 9; b++) {
            const bl = box(0.012, 0.105, 0.045, mat.plastic(0x1b1b24, 0.6), 0, 0, 0, blades);
            bl.position.set(0, Math.cos(b / 9 * Math.PI * 2) * 0.062, Math.sin(b / 9 * Math.PI * 2) * 0.062);
            bl.rotation.x = b / 9 * Math.PI * 2;
            bl.castShadow = false;
        }
        spinners.push({ mesh: blades, speed: 7.5 + i * 0.6, axis: 'x' });
    }
    pc.name = 'pcTower';
    interactive(pc, '⚡ LIQUID-COOLED RIG // CLICK TO OVERCLOCK',
                function () { window.inspectGamerGear && window.inspectGamerGear('pc'); }, NEON.pink);

    // --- Per-key RGB mechanical keyboard (individual keycaps)
    const kb = new THREE.Group(); kb.position.set(0.18, 0.812, 0.3); g.add(kb);
    box(0.92, 0.035, 0.32, mat.plastic(0x16161e, 0.55), 0, 0, 0, kb);
    // Each cap carries its own emissive material, so the board can run a
    // wave left-to-right instead of pulsing as one slab.
    for (let r = 0; r < 5; r++) {
        const cols = r === 4 ? 9 : 15;
        for (let c = 0; c < cols; c++) {
            const k = box(r === 4 && c === 4 ? 0.26 : 0.048, 0.016, 0.046, rgbKeyMat(c, r),
                          -0.42 + c * 0.058 + (r === 4 && c > 4 ? 0.21 : 0), 0.026, -0.11 + r * 0.055, kb);
            k.castShadow = false;
        }
    }
    box(0.90, 0.006, 0.30, rgbMat(1.1), 0, 0.008, 0, kb).castShadow = false;  // underglow bleed
    kb.name = 'keyboard';
    interactive(kb, '⌨️ PER-KEY RGB MECHANICAL // TYPE A COMMAND',
                function () { window.openWindow && window.openWindow('win-terminal'); }, NEON.lime);

    // --- Gaming mouse
    const mouse = new THREE.Group(); mouse.position.set(0.86, 0.812, 0.26); g.add(mouse);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
                                 mat.plastic(0x18181f, 0.5));
    shell.scale.set(1, 0.72, 1.5); shell.castShadow = true; mouse.add(shell);
    box(0.012, 0.016, 0.03, rgbMat(1.6), 0, 0.04, -0.02, mouse).castShadow = false;

    // --- Headset on stand
    const hs = new THREE.Group(); hs.position.set(-1.52, 0.8, 0.28); g.add(hs);
    cyl(0.085, 0.105, 0.02, 20, mat.metal(0x26262e), 0, 0.01, 0, hs);
    const hsRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.006, 6, 24), rgbMat(1.4));
    hsRing.rotation.x = Math.PI / 2; hsRing.position.y = 0.022;
    hsRing.castShadow = false; hs.add(hsRing);
    cyl(0.018, 0.018, 0.40, 14, mat.alu(), 0, 0.21, 0, hs);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 10, 26, Math.PI),
                                mat.plastic(0x15151c, 0.55));
    band.position.set(0, 0.42, 0); band.rotation.z = 0; band.castShadow = true; hs.add(band);
    [-0.105, 0.105].forEach(function (x) {
        const cup = cyl(0.062, 0.062, 0.05, 20, mat.plastic(0x141419, 0.6), x, 0.40, 0, hs);
        cup.rotation.z = Math.PI / 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 22), rgbMat(1.9));
        ring.position.set(x * 1.3, 0.40, 0); ring.rotation.y = Math.PI / 2; hs.add(ring);
    });
    hs.name = 'headset';
    interactive(hs, '🎧 RGB HEADSET // SYNTHWAVE BOOMBOX',
                function () { window.openWindow && window.openWindow('win-boombox'); }, NEON.pink);

    // --- Condenser mic on a boom arm
    const boom = new THREE.Group(); boom.position.set(-1.72, 0.8, -0.18); g.add(boom);
    cyl(0.03, 0.04, 0.03, 16, mat.metal(0x202028), 0, 0.015, 0, boom);
    const arm1 = cyl(0.012, 0.012, 0.52, 10, mat.alu(0x3b3b46), 0, 0.28, 0, boom);
    arm1.rotation.z = -0.5;
    const arm2 = cyl(0.012, 0.012, 0.44, 10, mat.alu(0x3b3b46), 0.30, 0.52, 0, boom);
    arm2.rotation.z = 1.25;
    const micBody = cyl(0.035, 0.035, 0.14, 18, mat.metal(0x8d9099, 0.3), 0.50, 0.44, 0, boom);
    micBody.rotation.z = 0.35;
    box(0.055, 0.02, 0.055, rgbMat(1.5), 0.50, 0.53, 0, boom).castShadow = false;

    // --- Stream deck + steaming mug
    const deck = box(0.17, 0.02, 0.12, mat.plastic(0x16161d), -0.95, 0.812, 0.3, g);
    for (let i = 0; i < 15; i++) {
        box(0.024, 0.006, 0.024, mat.screen([NEON.cyan, NEON.pink, NEON.lime][i % 3], 1.0),
            -1.01 + (i % 5) * 0.031, 0.825, 0.265 + Math.floor(i / 5) * 0.032, g).castShadow = false;
    }
    const mugG = new THREE.Group(); mugG.position.set(1.05, 0.8, 0.34); g.add(mugG);
    cyl(0.046, 0.040, 0.105, 24, mat.plastic(0xe8eef5, 0.35), 0, 0.055, 0, mugG);
    cyl(0.040, 0.040, 0.006, 20, mat.plastic(0x4a2d1a, 0.3), 0, 0.106, 0, mugG);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 18, Math.PI * 1.3),
                                  mat.plastic(0xe8eef5, 0.35));
    handle.position.set(0.055, 0.058, 0); handle.rotation.y = Math.PI / 2; mugG.add(handle);

    return g;
}

// ---------------------------------------------------------------
// ARCADE CABINET
// ---------------------------------------------------------------
function buildArcade() {
    // Against the left wall, angled toward the fixed camera.
    const g = group('arcade', -3.20, 0, 2.80);   // +0.35z: was crowding the fridge
    g.rotation.y = -1.25;

    // Compact single-player upright: 0.68 w x 0.80 d x 1.80 h.
    const W = 0.68, D = 0.80, H = 1.80;
    const FRONT = -D / 2, BACK = D / 2;

    const shellMat  = mat.plastic(0x1a1030, 0.52);
    const artMat    = mat.plastic(0x2b1450, 0.46);
    const blackMat  = mat.plastic(0x0b0814, 0.58);

    /* The real silhouette of an upright cabinet, drawn as one closed outline
       so the machine reads as a single moulded body rather than stacked boxes.
       x runs front(-) to back(+), y is height. Every later part is seated into
       a face of this outline, so nothing floats or protrudes oddly. */
    const KICK_X   = FRONT + 0.24;   // recessed kick plate
    const BODY_X   = FRONT + 0.16;   // lower body front
    const DECK_X   = FRONT - 0.04;   // control deck juts forward of the body
    const BEZEL_X  = FRONT + 0.20;   // monitor sits back inside the cabinet
    const MARQ_X   = FRONT + 0.06;   // marquee overhangs the screen
    const DECK_LO  = 0.94, DECK_HI = 1.04;   // sloped control surface
    const BEZEL_LO = 1.06, BEZEL_HI = 1.40;  // monitor opening
    const MARQ_LO  = 1.46, MARQ_HI = 1.73;   // lit topper

    const prof = new THREE.Shape();
    prof.moveTo(KICK_X, 0);            // floor, front of kick plate
    prof.lineTo(BACK, 0);              // floor, back
    prof.lineTo(BACK, H);              // back panel, full height
    prof.lineTo(BACK - 0.30, H);       // top, stepping forward
    prof.lineTo(MARQ_X, MARQ_HI);      // marquee top
    prof.lineTo(MARQ_X, MARQ_LO);      // marquee underside
    prof.lineTo(BEZEL_X, BEZEL_HI);    // brow sloping back to the screen
    prof.lineTo(BEZEL_X, BEZEL_LO);    // monitor opening, lower edge
    prof.lineTo(DECK_X, DECK_LO);      // control deck, sloping forward/down
    prof.lineTo(DECK_X, DECK_LO - 0.11); // deck front edge
    prof.lineTo(BODY_X, DECK_LO - 0.17); // return under the deck
    prof.lineTo(BODY_X, 0.13);         // lower body front, vertical
    prof.lineTo(KICK_X, 0.11);         // step in to the kick plate
    prof.closePath();

    const sideGeo = new THREE.ExtrudeGeometry(prof, {
        depth: W, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2
    });
    // -PI/2 keeps the profile's front facing -z (where every other part is
    // built) and centres the extrusion on x after the translate.
    sideGeo.rotateY(-Math.PI / 2);
    sideGeo.translate(W / 2, 0, 0);
    sideGeo.computeVertexNormals();
    const cab = new THREE.Mesh(sideGeo, shellMat);
    cab.castShadow = true; cab.receiveShadow = true;
    cab.name = 'arcadeBody';
    g.add(cab);

    /* Side panels: the same outline, scaled a touch smaller and laid flat
       against each cheek, so the artwork follows the cabinet's shape instead
       of being a plain rectangle. */
    const artGeo = new THREE.ExtrudeGeometry(prof, { depth: 0.012, bevelEnabled: false });
    artGeo.rotateY(-Math.PI / 2);
    [-1, 1].forEach(function (s) {
        const art = new THREE.Mesh(artGeo, artMat);
        art.scale.set(1, 0.985, 0.985);
        art.position.set(s * (W / 2 + 0.006), H * 0.0075, D * 0.0075);
        art.castShadow = false;
        g.add(art);
        // Glowing T-molding down the front edge of each cheek
        const tm = box(0.024, 0.80, 0.026, rgbMat(2.3),
                       s * (W / 2 + 0.014), 0.52, BODY_X + 0.02, g);
        tm.castShadow = false;
        const tm2 = box(0.024, 0.30, 0.026, rgbMat(2.3),
                        s * (W / 2 + 0.014), MARQ_LO + 0.14, MARQ_X + 0.02, g);
        tm2.castShadow = false;
    });

    // --- Marquee: lit panel seated in the topper face, plus its hood
    box(W - 0.02, MARQ_HI - MARQ_LO - 0.02, 0.012, mat.emissive(NEON.pink, 2.8),
        0, (MARQ_HI + MARQ_LO) / 2, MARQ_X - 0.012, g).castShadow = false;
    box(W + 0.03, 0.035, 0.12, blackMat, 0, MARQ_HI + 0.01, MARQ_X + 0.04, g);
    box(W - 0.04, 0.02, 0.02, mat.emissive(NEON.cyan, 2.2),
        0, MARQ_LO + 0.01, MARQ_X - 0.012, g).castShadow = false;

    // --- Monitor: recessed behind a bezel, with scanlines and glass
    const bezel = box(W - 0.02, BEZEL_HI - BEZEL_LO, 0.05, blackMat,
                      0, (BEZEL_HI + BEZEL_LO) / 2, BEZEL_X + 0.02, g);
    bezel.receiveShadow = true;
    const screen = box(W - 0.16, BEZEL_HI - BEZEL_LO - 0.08, 0.012, mat.screen(0x1636a8, 2.4),
                       0, (BEZEL_HI + BEZEL_LO) / 2, BEZEL_X - 0.008, g);
    screen.castShadow = false;
    screen.name = 'arcadeScreen3D';
    box(W - 0.16, BEZEL_HI - BEZEL_LO - 0.08, 0.004,
        new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.18, roughness: 1 }),
        0, (BEZEL_HI + BEZEL_LO) / 2, BEZEL_X - 0.014, g).castShadow = false;
    box(W - 0.10, BEZEL_HI - BEZEL_LO - 0.02, 0.008,
        new THREE.MeshPhysicalMaterial({ color: 0x0a1424, roughness: 0.06, metalness: 0,
                                         transparent: true, opacity: 0.16,
                                         clearcoat: 1, clearcoatRoughness: 0.04 }),
        0, (BEZEL_HI + BEZEL_LO) / 2, BEZEL_X - 0.022, g).castShadow = false;

    // --- Speaker grille in the brow between marquee and screen
    const grille = new THREE.Group();
    grille.position.set(0, BEZEL_HI + 0.03, BEZEL_X - 0.04);
    g.add(grille);
    for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 12; c++) {
            const h = cyl(0.009, 0.009, 0.012, 6, blackMat, -0.25 + c * 0.045, 0.012 - r * 0.028, 0, grille);
            h.rotation.x = Math.PI / 2; h.castShadow = false;
        }
    }

    /* --- Control deck: a panel laid exactly on the profile's sloped face, so
       it is part of the cabinet rather than bolted on. */
    const deckRise = DECK_HI - DECK_LO, deckRun = BEZEL_X - DECK_X;
    const deckTilt = Math.atan2(deckRise, deckRun);
    const deck = new THREE.Group();
    deck.position.set(0, (DECK_LO + DECK_HI) / 2 + 0.012, (DECK_X + BEZEL_X) / 2);
    deck.rotation.x = -deckTilt;
    g.add(deck);
    const deckLen = Math.hypot(deckRun, deckRise);
    const deckTop = box(W - 0.015, 0.03, deckLen, mat.metal(0x2e3138, 0.38), 0, 0, 0, deck);
    deckTop.receiveShadow = true;
    box(W - 0.015, 0.014, 0.016, rgbMat(1.8), 0, 0.022, -deckLen / 2 + 0.012, deck).castShadow = false;

    // joystick (base, dust washer, shaft, ball top)
    cyl(0.044, 0.050, 0.016, 20, mat.metal(0x6e737e, 0.35), -0.20, 0.022, 0.02, deck);
    cyl(0.031, 0.042, 0.014, 18, mat.rubber(0x15151b), -0.20, 0.036, 0.02, deck);
    cyl(0.011, 0.011, 0.082, 12, mat.metal(0xc3c9d4, 0.22), -0.20, 0.080, 0.02, deck);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 16),
        new THREE.MeshPhysicalMaterial({ color: 0xe8143c, roughness: 0.12, clearcoat: 1,
                                         clearcoatRoughness: 0.05, metalness: 0 }));
    ball.position.set(-0.20, 0.136, 0.02); ball.castShadow = true; deck.add(ball);

    // six action buttons in the classic two-row arc, plus start buttons
    const BTN = [NEON.cyan, NEON.pink, NEON.lime, NEON.yellow, 0xff5e3a, 0x9b5cff];
    for (let i = 0; i < 6; i++) {
        const col = i % 3, row = Math.floor(i / 3);
        const bx = 0.01 + col * 0.078;
        const bz = -0.03 + row * 0.072 + col * 0.010;
        cyl(0.029, 0.029, 0.012, 20, mat.metal(0x53585f, 0.4), bx, 0.020, bz, deck).castShadow = false;
        cyl(0.025, 0.025, 0.015, 20, mat.emissive(BTN[i], 1.7), bx, 0.030, bz, deck).castShadow = false;
    }
    [-0.13, -0.06].forEach(function (x, i) {
        cyl(0.016, 0.016, 0.012, 14, mat.emissive(i ? NEON.lime : NEON.cyan, 1.4),
            x, 0.026, deckLen / 2 - 0.045, deck).castShadow = false;
    });

    // --- Coin door on the lower body front
    box(0.30, 0.24, 0.028, mat.metal(0x6a6f78, 0.34), 0, 0.56, BODY_X - 0.014, g);
    [-0.065, 0.065].forEach(function (x) {
        box(0.05, 0.011, 0.012, blackMat, x, 0.635, BODY_X - 0.03, g).castShadow = false;
    });
    box(0.12, 0.045, 0.012, blackMat, 0, 0.49, BODY_X - 0.03, g).castShadow = false;
    const lock = cyl(0.012, 0.012, 0.016, 12, mat.metal(0xa9b0bb, 0.3), 0, 0.572, BODY_X - 0.03, g);
    lock.rotation.x = Math.PI / 2;

    // --- Kick plate + levellers
    box(W + 0.01, 0.10, 0.026, mat.metal(0x4a4e56, 0.4), 0, 0.055, KICK_X - 0.012, g);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
        cyl(0.020, 0.024, 0.030, 10, mat.metal(0x3a3a42, 0.5),
            s[0] * (W / 2 - 0.06), 0.015, s[1] * (D / 2 - 0.10), g);
    });

    g.name = 'arcade';
    pinFraming(g, 0, 0.35);
    interactive(g, '\ud83d\udd79\ufe0f RETRO ARCADE // PLAY ORB RUNNER',
                function () {
                    /* Opens the full arcade when it is loaded; the original
                       Orb Runner window remains the fallback and is still
                       reachable from the arcade menu. */
                    if (window.openCyberArcade) window.openCyberArcade();
                    else if (window.openWindow) window.openWindow('win-arcade');
                }, NEON.pink);

    // Mirror the live game onto the cabinet screen.
    crib3d.ticks.push(function (t) {
        const src = document.getElementById('arcadeCanvas');
        const running = src && !document.getElementById('win-arcade').classList.contains('hidden');
        if (running) {
            if (!screen.userData.tex) {
                const tex = new THREE.CanvasTexture(src);
                tex.colorSpace = THREE.SRGBColorSpace;
                screen.userData.tex = tex;
                screen.material = new THREE.MeshStandardMaterial({
                    map: tex, emissiveMap: tex, emissive: 0xffffff,
                    emissiveIntensity: 1.3, roughness: 0.25, toneMapped: true });
            }
            screen.userData.tex.needsUpdate = true;
        } else if (!screen.userData.tex && screen.material.emissiveIntensity !== undefined) {
            screen.material.emissiveIntensity = 1.25 + Math.sin(t * 1.6) * 0.3;
        }
    });

    return g;
}

// ---------------------------------------------------------------
// APPLIANCES: mini-fridge, 3D printer, server rack
// ---------------------------------------------------------------
function buildAppliances() {
    // --- RGB gamer mini-fridge
    const fr = group('fridge', -3.25, 0, 1.65);   // +0.40z, evening out the wall run
    fr.rotation.y = 0.5;
    box(0.62, 0.86, 0.60, mat.plastic(0x191426, 0.45), 0, 0.43, 0, fr);
    const door = box(0.03, 0.80, 0.56, mat.plastic(0x221a33, 0.35), 0.315, 0.44, 0, fr);
    box(0.012, 0.56, 0.40, mat.tintGlass(0x0e1a24), 0.332, 0.50, 0, fr).castShadow = false;
    box(0.02, 0.78, 0.02, rgbMat(2.1), 0.33, 0.44, 0.27, fr).castShadow = false;
    box(0.03, 0.16, 0.025, mat.alu(), 0.335, 0.44, -0.22, fr);            // handle
    for (let i = 0; i < 6; i++) {                                          // energy cans inside
        cyl(0.032, 0.032, 0.11, 14, mat.emissive([NEON.lime, NEON.cyan, NEON.pink][i % 3], 1.1),
            0.08, 0.30 + Math.floor(i / 3) * 0.24, -0.14 + (i % 3) * 0.14, fr).castShadow = false;
    }
    fr.name = 'fridge';
    pinFraming(fr, 0, 0.40);
    interactive(fr, '🥤 CYBER-FIZZ FRIDGE // RECHARGE YOUR CRITTER',
                function () { window.inspectGamerGear && window.inspectGamerGear('fridge'); }, NEON.lime);

    // --- 3D printer workbench
    const pr = group('printer', -3.35, 0, -0.60);   // -0.20x, off the armchair
    pr.rotation.y = 0.65;
    box(0.80, 0.06, 0.60, pbr('dark_wood', { repeat: [1, 1], rough: 0.7 }), 0, 0.70, 0, pr);
    [-0.33, 0.33].forEach(function (x) { box(0.06, 0.70, 0.06, mat.metal(0x2c2c34), x, 0.35, -0.22, pr);
                                         box(0.06, 0.70, 0.06, mat.metal(0x2c2c34), x, 0.35,  0.22, pr); });
    box(0.46, 0.44, 0.44, mat.alu(0x4a4f5a), 0, 0.95, 0, pr);              // frame base
    [-0.21, 0.21].forEach(function (x) { cyl(0.014, 0.014, 0.52, 10, mat.alu(0xa8aebb), x, 1.21, -0.16, pr); });
    const gantry = box(0.46, 0.035, 0.035, mat.alu(0xa8aebb), 0, 1.30, -0.16, pr);
    const nozzle = box(0.07, 0.09, 0.07, mat.metal(0x8a6a3a, 0.35), 0, 1.22, -0.10, pr);
    const printed = box(0.12, 0.06, 0.09, mat.emissive(NEON.cyan, 0.9), 0, 1.19, 0.02, pr);
    printed.castShadow = false;
    box(0.40, 0.012, 0.38, mat.plastic(0x15151c, 0.3), 0, 1.175, 0, pr);   // print bed
    crib3d.ticks.push(function (t) { gantry.position.z = -0.16 + Math.sin(t * 1.2) * 0.1;
                                     nozzle.position.z = gantry.position.z + 0.06; });
    pr.name = 'printer';
    pinFraming(pr, -0.20, 0);
    interactive(pr, '🖨️ 3D PRINTER // FABRICATING CYBER-BONE',
                function () { window.inspectGamerGear && window.inspectGamerGear('printer'); }, NEON.yellow);

    // --- Server rack & hardware firewall
    const sv = group('server', 1.60, 0, -3.35);   // +0.30x: it was 16cm from the PC tower
    sv.rotation.y = -0.85;
    box(0.58, 1.62, 0.56, mat.metal(0x1c1f27, 0.5), 0, 0.81, 0, sv);
    box(0.012, 1.46, 0.46, mat.tintGlass(0x101820), 0.30, 0.84, 0, sv).castShadow = false;
    const leds = [];
    for (let i = 0; i < 7; i++) {
        box(0.50, 0.14, 0.50, mat.plastic(0x272b35, 0.55), 0, 0.26 + i * 0.19, 0, sv);
        for (let j = 0; j < 4; j++) {
            const led = box(0.018, 0.018, 0.012, mat.emissive(j % 2 ? NEON.lime : NEON.cyan, 1.6),
                            -0.16 + j * 0.07, 0.26 + i * 0.19, 0.29, sv);
            led.castShadow = false; leds.push(led);
        }
    }
    [-0.18, 0, 0.18].forEach(function (x, i) {                              // Wi-Fi 7 antennas
        const a = cyl(0.009, 0.009, 0.30, 8, mat.plastic(0x15151c), x, 1.78, 0, sv);
        a.rotation.z = (i - 1) * 0.35;
    });
    crib3d.ticks.push(function (t) {
        leds.forEach(function (l, i) {
            l.material.emissiveIntensity = 0.5 + Math.abs(Math.sin(t * 2.2 + i * 0.7)) * 1.6;
        });
    });
    sv.name = 'server';
    pinFraming(sv, 0.30, 0);
    interactive(sv, '🛡️ SERVER RACK & FIREWALL // RUN A SCAN',
                function () { window.inspectGamerGear && window.inspectGamerGear('server'); }, NEON.lime);
}

// ---------------------------------------------------------------
// TELEPORTER ADOPTION POD + HABITAT ORB
// ---------------------------------------------------------------
let habitatOrbGroup = null, podRings = [];

/* Habitat geometry, shared by the dome, the critter placement and the toys so
   none of them can drift out of agreement. HAB.FLOOR is the inside deck
   surface; HAB.R is the glass radius; HAB.USABLE is how far from the centre a
   toy or a paw may go before it would touch the glass. */
const HAB = { CX: 0.55, CZ: 0.75, FLOOR: 0.26, R: 1.02, USABLE: 0.44 };
let habitatLight = null;

function buildPodAndOrb() {
    // --- Adoption teleporter pod
    const pod = group('pod', 3.30, 0, -1.40);   // +0.25x -0.45z: room either side
    cyl(0.62, 0.70, 0.12, 36, mat.metal(0x2a2436, 0.45), 0, 0.06, 0, pod);
    cyl(0.50, 0.50, 0.03, 36, mat.emissive(NEON.lime, 2.0), 0, 0.13, 0, pod).castShadow = false;
    const tube = cyl(0.52, 0.52, 1.5, 40, mat.glass(0x7fe9ff, 0.12), 0, 0.88, 0, pod);
    tube.castShadow = false;
    cyl(0.62, 0.56, 0.14, 36, mat.metal(0x2a2436, 0.45), 0, 1.70, 0, pod);
    for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.012, 8, 44), mat.emissive(NEON.cyan, 2.2));
        r.rotation.x = Math.PI / 2; r.position.y = 0.4 + i * 0.45; pod.add(r); podRings.push(r);
    }
    pod.name = 'pod';
    pinFraming(pod, 0.25, -0.45);
    interactive(pod, '🧬 TELEPORTER POD // ADOPT A CYBERCRITTER',
                function () { window.openWindow && window.openWindow('win-adopt'); }, NEON.lime);

    /* --- Centre habitat: a premium cyber-dog vivarium.
       Sized so a critter plus its toys fit with room to walk: the glass
       hemisphere is HAB.R across and springs from a plinth at HAB.FLOOR, so
       there is HAB.R of clear floor and ~1.0m of headroom inside. The camera
       fit is pinned to the OLD footprint via userData.fitBox (below) so that
       enlarging the dome cannot pull the fixed camera back. */
    const orb = group('habitat', 0.55, 0, 0.75);

    // Plinth: stepped machined base, vent slots, lit rim -- a believable
    // physical object rather than a dome floating on the floorboards.
    cyl(1.12, 1.20, 0.10, 48, mat.metal(0x241d35, 0.52), 0, 0.05, 0, orb);
    cyl(1.06, 1.12, 0.10, 48, mat.metal(0x2d2440, 0.46), 0, 0.15, 0, orb);
    for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const v = box(0.07, 0.045, 0.03, mat.plastic(0x0b0812, 0.7),
                      Math.cos(a) * 1.13, 0.05, Math.sin(a) * 1.13, orb);
        v.rotation.y = -a; v.castShadow = false;
    }
    // deck the critter actually stands on
    cyl(1.02, 1.06, 0.06, 48, mat.rubber(0x0d0a16), 0, 0.23, 0, orb);
    const habRim = cyl(1.03, 1.03, 0.035, 48, rgbMat(1.5), 0, 0.265, 0, orb);
    habRim.castShadow = false;

    // Glass hemisphere + metallic meridian framing
    /* Deliberately NOT mat.glass(): its transmission + 0.35 thickness refracts
       and frosts everything behind it, which hid the critter completely. A
       thin clear-coated pane keeps the glass read while leaving the animal
       plainly visible, which is the whole point of the habitat. */
    const dome = new THREE.Mesh(new THREE.SphereGeometry(HAB.R, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2),
                                new THREE.MeshPhysicalMaterial({
                                    color: 0xcdf2ff, roughness: 0.06, metalness: 0.0,
                                    transparent: true, opacity: 0.13,
                                    clearcoat: 1, clearcoatRoughness: 0.04,
                                    envMapIntensity: 0.85, side: THREE.DoubleSide,
                                    depthWrite: false }));
    dome.renderOrder = 2;
    dome.position.y = HAB.FLOOR; dome.castShadow = false; dome.name = 'habitatDome'; orb.add(dome);
    for (let i = 0; i < 8; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(HAB.R, 0.016, 6, 40, Math.PI),
                                   mat.alu(0x6d6a86));
        rib.position.y = HAB.FLOOR;
        rib.rotation.set(0, (i / 8) * Math.PI, 0);
        rib.castShadow = false; orb.add(rib);
    }
    // base ring + crown of the frame
    const crown = new THREE.Mesh(new THREE.TorusGeometry(HAB.R * 0.30, 0.022, 8, 28), mat.alu(0x6d6a86));
    crown.position.y = HAB.FLOOR + HAB.R * 0.952; crown.rotation.x = Math.PI / 2;
    crown.castShadow = false; orb.add(crown);
    const springRing = new THREE.Mesh(new THREE.TorusGeometry(HAB.R, 0.026, 8, 48), mat.alu(0x6d6a86));
    springRing.position.y = HAB.FLOOR; springRing.rotation.x = Math.PI / 2;
    springRing.castShadow = false; orb.add(springRing);

    // Interior RGB wash -- one cheap light, not a rig of them
    habitatLight = new THREE.PointLight(0xbfefff, 1.7, 3.4, 2.0);
    habitatLight.position.set(0, HAB.FLOOR + 0.70, 0.10);
    orb.add(habitatLight);
    // low fill from the front so the critter is not a silhouette
    const habFill = new THREE.PointLight(0xffe9d2, 1.1, 2.4, 2.0);
    habFill.position.set(0.25, HAB.FLOOR + 0.30, 0.78);
    orb.add(habFill);

    // Nameplate on the plinth
    box(0.62, 0.12, 0.03, mat.plastic(0x120c1f), 0, 0.17, 1.10, orb);
    box(0.55, 0.075, 0.012, mat.emissive(NEON.yellow, 1.1), 0, 0.17, 1.12, orb).castShadow = false;
    orb.name = 'habitat';

    /* Pin the camera: the fit uses this fixed box, which is the dome's
       footprint BEFORE it was enlarged, so the composition the user approved
       is preserved exactly. The glass rim may now reach slightly further. */
    orb.userData.fitBox = new THREE.Box3(new THREE.Vector3(-0.37, 0.00, -0.17),
                                         new THREE.Vector3( 1.47, 1.08,  1.67));
    interactive(orb, '🐾 MASCOT HABITAT // CARE FOR YOUR CRITTER',
                function () { window.openWindow && window.openWindow('win-habitat'); }, NEON.cyan);
    habitatOrbGroup = orb;

    // --- Smart treat feeder + glowing tennis-byte ball
    // Moved out from -0.60 to clear the enlarged dome (which now reaches x -0.63);
    // this spot is clear of the armchair, the ottoman and the mini-fridge.
    const feeder = group('feeder', -1.60, 0, 0.60);
    cyl(0.17, 0.22, 0.34, 24, mat.plastic(0x1d1730, 0.5), 0, 0.17, 0, feeder);
    cyl(0.14, 0.14, 0.22, 24, mat.glass(0xffd27f, 0.15), 0, 0.44, 0, feeder).castShadow = false;
    box(0.12, 0.05, 0.02, mat.emissive(NEON.lime, 1.4), 0, 0.14, 0.18, feeder).castShadow = false;
    feeder.name = 'feeder';
    /* Framing pin: the feeder is in PROTECTED, so relocating it from
       (-0.60, 1.25) would otherwise drag the fixed camera. For fit purposes
       it is still treated as standing in its old spot. */
    feeder.updateWorldMatrix(true, true);
    feeder.userData.fitBox = new THREE.Box3().setFromObject(feeder)
        .translate(new THREE.Vector3(1.00, 0, 0.65));
    interactive(feeder, '🦴 SMART TREAT FEEDER // FEED YOUR CRITTER',
                function () { window.interactCritter && window.interactCritter('feed'); }, NEON.lime);

    /* The loose tennis ball that used to sit on the floorboards is gone: the
       play toy now lives inside the dome and changes with the active dog
       (see setToy), so only the right toy for the right temperament exists. */
}

// ---------------------------------------------------------------
// WALL FIXTURES: skyline window, neon sign, plaque, LED ticker,
// pegboard + gear, holo globe, banner portrait
// ---------------------------------------------------------------
let ledTickerMats = [], globeMesh = null, droneGroup = null, lavaBlobs = [];

function buildWallFixtures() {
    const WX = -ROOM.w / 2 + 0.09;     // inner face of the left wall

    // --- Cyber skyline window (real frame + recessed city)
    const win = group('skylineWindow', WX + 0.02, 2.15, -1.4);
    win.rotation.y = Math.PI / 2;
    box(1.9, 1.3, 0.06, mat.plastic(0x120c1f), 0, 0, -0.04, win);          // reveal
    const sky = box(1.76, 1.16, 0.01, mat.screen(0x0a1030, 0.85), 0, 0, -0.02, win);
    sky.castShadow = false;
    for (let i = 0; i < 16; i++) {                                          // city silhouette
        const h = 0.18 + Math.random() * 0.62;
        const b = box(0.07 + Math.random() * 0.05, h, 0.012,
                      mat.emissive([NEON.cyan, NEON.pink, 0x3a2f66][i % 3], 0.5 + Math.random() * 0.6),
                      -0.80 + i * 0.107, -0.45 + h / 2, -0.01, win);
        b.castShadow = false;
    }
    const moon = cyl(0.14, 0.14, 0.008, 28, mat.emissive(NEON.yellow, 1.6), 0.52, 0.34, -0.012, win);
    moon.rotation.x = Math.PI / 2; moon.castShadow = false;
    [[0, 0], [0, 0.5]].forEach(function () {});
    box(1.9, 0.05, 0.08, mat.plastic(0x241a33), 0, 0.64, 0, win);           // frame
    box(1.9, 0.05, 0.08, mat.plastic(0x241a33), 0, -0.64, 0, win);
    box(0.05, 1.3, 0.08, mat.plastic(0x241a33), -0.92, 0, 0, win);
    box(0.05, 1.3, 0.08, mat.plastic(0x241a33), 0.92, 0, 0, win);
    box(0.04, 1.3, 0.06, mat.plastic(0x241a33), 0, 0, 0, win);              // mullions
    box(1.9, 0.04, 0.06, mat.plastic(0x241a33), 0, 0, 0, win);
    win.name = 'skylineWindow';
    interactive(win, '🌃 CYBER SKYLINE // CUSTOMISE THE CRIB',
                function () { window.openWindow && window.openWindow('win-decor'); }, NEON.cyan);

    // --- Socials neon wall sign
    const sign = group('socialSign', WX + 0.03, 2.9, 0.55);
    sign.rotation.y = Math.PI / 2;
    box(1.25, 0.46, 0.05, mat.plastic(0x150e24), 0, 0, -0.03, sign);
    const neonTube = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 10, 40),
                                    mat.emissive(NEON.pink, 2.6));
    neonTube.position.set(-0.40, 0, 0); sign.add(neonTube);
    box(0.58, 0.05, 0.02, mat.emissive(NEON.cyan, 2.4), 0.18, 0.08, 0, sign).castShadow = false;
    box(0.44, 0.05, 0.02, mat.emissive(NEON.lime, 2.2), 0.11, -0.08, 0, sign).castShadow = false;
    sign.name = 'socialSign';
    interactive(sign, '🌐 SOCIALS & COMMUNITY // DISCORD, REDDIT, FORMS',
                function () { window.openWindow && window.openWindow('win-socials'); }, NEON.pink);

    // --- Locally-owned plaque in a real frame
    const plaque = group('plaque', WX + 0.03, 2.25, 1.95);
    plaque.rotation.y = Math.PI / 2;
    box(0.94, 0.72, 0.05, mat.metal(0x7a4a28, 0.45), 0, 0, -0.03, plaque);
    box(0.84, 0.62, 0.02, mat.plastic(0xf2ece0, 0.65), 0, 0, 0.0, plaque);
    const shield = new THREE.Mesh(new THREE.CircleGeometry(0.19, 6), mat.plastic(0xc85a32, 0.5));
    shield.position.set(0, 0.04, 0.012); shield.rotation.z = Math.PI / 6; plaque.add(shield);
    box(0.44, 0.03, 0.012, mat.plastic(0x2a2a30), 0, -0.19, 0.012, plaque).castShadow = false;
    plaque.name = 'plaque';
    interactive(plaque, '🏅 PROUDLY INDEPENDENT // OWNER CERTIFICATE',
                function () { window.openWindow && window.openWindow('win-cert'); }, NEON.yellow);

    // --- Pixel LED matrix ticker (upper right wall)
    const led = group('ledTicker', 1.4, 2.85, -ROOM.d / 2 + 0.12);
    box(2.3, 0.42, 0.07, mat.plastic(0x0e0a18), 0, 0, -0.02, led);
    for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 28; c++) {
            const m = mat.emissive(NEON.lime, 0.25);
            const px = box(0.058, 0.058, 0.01, m, -1.05 + c * 0.0765, 0.13 - r * 0.065, 0.02, led);
            px.castShadow = false;
            ledTickerMats.push({ m: m, r: r, c: c });
        }
    }
    led.name = 'ledTicker';
    interactive(led, '📟 LED MATRIX // PAW: SECURE!',
                function () { window.inspectGamerGear && window.inspectGamerGear('led'); }, NEON.lime);

    // --- Pegboard with controllers + VR visor
    const peg = group('pegboard', WX + 0.03, 1.5, -3.05);
    peg.rotation.y = Math.PI / 2;
    const pegMat = mat.plastic(0x33241f, 0.8);
    box(1.15, 0.95, 0.04, pegMat, 0, 0, -0.03, peg);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
        const h = cyl(0.008, 0.008, 0.02, 6, mat.plastic(0x1a1210), -0.46 + c * 0.115, 0.38 - r * 0.125, -0.005, peg);
        h.rotation.x = Math.PI / 2; h.castShadow = false;
    }
    // VR visor
    const vr = new THREE.Group(); vr.position.set(0.30, 0.22, 0.09); peg.add(vr);
    box(0.34, 0.16, 0.14, mat.plastic(0x15151d, 0.5), 0, 0, 0, vr);
    box(0.30, 0.10, 0.012, mat.emissive(NEON.cyan, 1.3), 0, 0, 0.075, vr).castShadow = false;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 22, Math.PI), mat.fabric(0x22222a));
    strap.rotation.y = Math.PI / 2; strap.position.set(0, 0.0, -0.08); vr.add(strap);
    peg.name = 'pegboard';
    interactive(peg, '🎮 PEGBOARD // CONTROLLERS, VR VISOR & CABLES',
                function () { window.inspectGamerGear && window.inspectGamerGear('pegboard'); }, NEON.cyan);

    // --- Holographic globe
    const globeG = group('globe', WX + 0.45, 3.05, -0.35);
    const gl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2),
        new THREE.MeshStandardMaterial({ color: 0x0b2740, emissive: NEON.cyan, emissiveIntensity: 1.0,
                                         wireframe: true, roughness: 0.4 }));
    globeG.add(gl); globeMesh = gl;
    cyl(0.12, 0.16, 0.05, 20, mat.metal(0x2a2436), 0, -0.34, 0, globeG);
    cyl(0.02, 0.02, 0.26, 10, mat.alu(), 0, -0.2, 0, globeG);
    globeG.name = 'globe';
    interactive(globeG, '🌍 HOLO-GLOBE // GLOBAL THREAT MAP',
                function () { window.inspectGamerGear && window.inspectGamerGear('globe'); }, NEON.cyan);

    // --- Hovering security drone
    droneGroup = group('drone', 1.0, 2.6, 0.8);
    box(0.22, 0.07, 0.22, mat.plastic(0x1c1c26, 0.45), 0, 0, 0, droneGroup);
    const eye = cyl(0.05, 0.05, 0.03, 18, mat.emissive(NEON.pink, 2.0), 0, -0.05, 0, droneGroup);
    eye.castShadow = false;
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(function (p) {
        cyl(0.012, 0.012, 0.05, 8, mat.alu(0x4a4a55), p[0], 0, p[1], droneGroup);
        const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.005, 0.022), mat.plastic(0x2e2e38, 0.6));
        rotor.position.set(p[0], 0.035, p[1]); rotor.castShadow = false; droneGroup.add(rotor);
        spinners.push({ mesh: rotor, speed: 26, axis: 'y' });
    });
    droneGroup.name = 'drone';
    interactive(droneGroup, '🛸 SECURITY DRONE // RUN PERIMETER SCAN',
                function () { window.inspectGamerGear && window.inspectGamerGear('drone'); }, NEON.pink);

    // --- Lava lamp on the shelf
    const lava = group('lavalamp', 3.15, 1.52, -3.1);
    cyl(0.09, 0.11, 0.06, 20, mat.metal(0x8a6a3a, 0.4), 0, 0, 0, lava);
    const glassBody = cyl(0.055, 0.085, 0.34, 24, mat.glass(0xffb0e0, 0.1), 0, 0.2, 0, lava);
    glassBody.castShadow = false;
    cyl(0.055, 0.03, 0.07, 20, mat.metal(0x8a6a3a, 0.4), 0, 0.40, 0, lava);
    for (let i = 0; i < 4; i++) {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(0.03 + i * 0.006, 14, 10),
                                    mat.emissive(NEON.pink, 1.4));
        blob.position.set(0, 0.1 + i * 0.07, 0); blob.castShadow = false;
        lava.add(blob); lavaBlobs.push({ m: blob, off: i * 1.4 });
    }
}

// ---------------------------------------------------------------
// CC0 GLTF MODELS
// ---------------------------------------------------------------
const MODEL_PLAN = [
    // id,                        pos,                   rotY,  scale, tooltip, action, glow
    // -0.20x -0.20z: it was nearly touching the dome and the printer
    ['ArmChair_01',               [-1.85, 0,    -1.05],  2.50,  1.00,
     '🪑 GAMING CHAIR // TAKE A SEAT', 'chair', NEON.pink, [0.20, 0, 0.20]],
    /* Shelf_01 (a wall-mounted shelf) and the encyclopedia set that stood on
       it were removed: the floor-standing wooden_bookshelf_worn below is the
       single book display now, and two shelving units on the same wall read as
       a duplicate. Shelf_01's trophy-case interaction was not lost -- it moved
       to the trophy on the bookshelf's top shelf (see dressBookshelf). */
    // -0.33x: centred in the gap between the arcade and the coffee table,
    // which its fronds used to bridge
    ['calathea_orbifolia_01',     [-1.43, 0,     3.60],  0.40,  0.74,
     '🌿 BIO-LUMINESCENT MONSTERA', 'plant', NEON.lime],
    // rides on the coffee table, so it moves with it (+0.20z)
    ['boombox',                   [ 0.70, 0.52,  3.15],  2.40,  1.00,
     '📻 SYNTHWAVE BOOMBOX // PLAY A TRACK', 'boombox', NEON.pink, [0, 0, -0.45]],
    // fitOffset: for CAMERA FRAMING only, this prop is treated as still being
    // at z 2.70. It is in PROTECTED_PROPS, so without this the 25cm move would
    // re-fit and shift the fixed camera the user signed off on.
    // +0.20z: only 12cm separated it from the dome. Any further forward and
    // its front corner starts leaving the frame.
    ['CoffeeTable_01',            [ 0.70, 0,     3.15],  2.40,  1.00, null, null, null,
     [0, 0, -0.45]],
    // stands on the cabinet, so it moves with it (+0.20x)
    ['Television_01',             [ 3.45, 0.68,  0.48], -1.85,  1.00,
     '📺 RETRO CRT // SECOND SCREEN', 'tv', NEON.cyan, [-0.20, 0, 0]],
    ['gamepad',                   [-3.50, 1.46, -3.00],  1.20,  1.00, null, null, null],
    ['gaming_console',            [ 3.45, 0.68,  1.82],  1.571, 1.00,
     '🎮 CONSOLE // CYBER-DECK PUZZLE', 'deck', NEON.lime],
    ['desk_lamp_arm_01',          [-0.50, 0.89, -3.18],  0.50,  1.00, null, null, null],
    // +0.20x only. It sat 18cm from the pod and crowded the walkway, but it
    // is the piece closest to the bottom-right frame edge, so the separation
    // is taken from the pod instead - moving this one forward clips it.
    ['modern_wooden_cabinet',     [ 3.45, 0,     1.15],  1.571, 1.00, null, null, null,
     [-0.20, 0, 0]],
    // -0.25x +0.35z: pulled off the dome's shoulder without crowding the
    // arcade, which a bigger sideways move did
    ['Ottoman_01',                [-1.65, 0,     2.20],  0.30,  1.00,
     '🛋️ QUILTED LOUNGER // RELAX', 'ottoman', NEON.yellow, [0.25, 0, -0.35]],
    // Floor-standing bookshelf in the open corner right of the pod, clear of
    // the wall shelf above and the media unit in front.
    // -0.60z: back into the corner, clear of the pod
    ['wooden_bookshelf_worn',     [ 3.62, 0,    -3.05],  0.000, 1.00,
     '📚 SECURITY LIBRARY // READ THE FIELD NOTES', 'library', NEON.yellow],
    // YETI-style insulated tumbler, sitting on the desktop beside the keyboard.
    ['modified_thermos',          [-0.62, 0.80, -2.56],  0.60,  1.00, null, null, null]
];

const MODEL_ACTIONS = {
    chair:   function () { window.inspectGamerGear && window.inspectGamerGear('chair'); },
    // Opens the real blog window - the existing article system, not a copy of it.
    library: function () { window.openWindow && window.openWindow('win-blog'); },
    plant:   function () { window.inspectGamerGear && window.inspectGamerGear('plant'); },
    boombox: function () { window.openWindow && window.openWindow('win-boombox'); },
    tv:      function () { window.openWindow && window.openWindow('win-blog'); },
    deck:    function () { window.openWindow && window.openWindow('win-deck'); },
    ottoman: function () { window.openWindow && window.openWindow('win-deck'); }
};

/* The CC0 shelf ships empty. Board heights were measured off the mesh itself
   (largest up-facing surfaces): 0.11, 0.39, 0.67, 0.96, 1.28, 1.66 in local
   space, inside a 1.38 x 0.58 x 2.06 carcass. Everything below is placed on
   those boards, so nothing floats or passes through a shelf. */
const SHELF_Y = [0.11, 0.39, 0.67, 0.96, 1.28, 1.66];

function dressBookshelf(root) {
    if (!root) return;
    const SPINES = [0x1f3a8a, 0x7a1f3d, 0x1f5f3a, 0x5a3b1f, 0x2b2b55, 0x6b1f5a,
                    0x13404a, 0x4a2f13, 0x332b6b, 0x1a5a4a];
    const ACCENT = [NEON.cyan, NEON.lime, NEON.pink, NEON.yellow];

    for (let s = 0; s < SHELF_Y.length; s++) {
        const y = SHELF_Y[s];
        const gap = (s + 1 < SHELF_Y.length ? SHELF_Y[s + 1] : 2.06) - y;
        // accent strip tucked under the front lip of the board above
        const strip = box(1.22, 0.012, 0.016, mat.emissive(ACCENT[s % 4], 0.85),
                          0, y + gap - 0.035, 0.235, root);
        strip.castShadow = false;

        if (s === 5) {                      // top shelf: collectibles
            /* The trophy is parented to the SCENE, not the shelf, so the
               raycaster treats it as its own object -- picking walks up to the
               nearest scene child, so a nested one would just select the
               bookshelf. This is what carries the trophy-case window that the
               removed Shelf_01 used to open. */
            const tw = new THREE.Vector3(-0.34, 0, 0.02).add(root.position);
            const trophyCase = group('trophyCase', tw.x, 0, tw.z);
            cyl(0.045, 0.07, 0.05, 16, mat.metal(0xd9a53a, 0.3), 0, y + 0.025, 0, trophyCase);
            cyl(0.022, 0.022, 0.09, 12, mat.metal(0xd9a53a, 0.3), 0, y + 0.095, 0, trophyCase);
            const cup = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
                                       mat.metal(0xd9a53a, 0.3));
            cup.position.set(0, y + 0.14, 0); cup.rotation.x = Math.PI; trophyCase.add(cup);
            trophyCase.name = 'trophyCase';
            interactive(trophyCase, '🏆 TROPHY CASE // CRIB BADGES & DEX',
                        function () { window.openWindow && window.openWindow('win-posters'); },
                        NEON.yellow);
            // a small holo cube and a pot plant
            const cube = box(0.085, 0.085, 0.085, mat.emissive(NEON.cyan, 0.9), 0.02, y + 0.045, 0.02, root);
            cube.castShadow = false;
            cyl(0.055, 0.045, 0.07, 14, mat.plastic(0x7a4a2a, 0.8), 0.34, y + 0.035, 0.02, root);
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mat.plastic(0x2f6b33, 0.9));
            leaf.position.set(0.34, y + 0.125, 0.02); leaf.scale.y = 1.25; root.add(leaf);
            continue;
        }

        // rows of books, leaning the last one of each run
        let x = -0.60;
        let run = 0;
        while (x < 0.56) {
            const w = 0.028 + Math.random() * 0.034;
            const h = Math.min(gap - 0.07, 0.16 + Math.random() * 0.08);
            const d = 0.16 + Math.random() * 0.05;
            const lean = (run > 2 && Math.random() < 0.18);
            const bk = box(w, h, d, mat.plastic(SPINES[Math.floor(Math.random() * SPINES.length)], 0.78),
                           x + w / 2, y + h / 2, 0.0, root);
            if (lean) { bk.rotation.z = 0.20; bk.position.y = y + h / 2 - 0.006; }
            // a lit title band on roughly every third spine - the "manuals"
            if (run % 3 === 1) {
                const band = box(w * 0.62, 0.012, 0.012,
                                 mat.emissive(ACCENT[(s + run) % 4], 1.0),
                                 x + w / 2, y + h * 0.72, d / 2 + 0.001, root);
                band.castShadow = false;
            }
            x += w + 0.004 + (Math.random() < 0.12 ? 0.05 : 0);   // occasional gap
            run++;
            if (run > 26) break;
        }
    }
}

function loadModels(onStep) {
    const loader = new GLTFLoader();
    let done = 0;
    return Promise.all(MODEL_PLAN.map(function (spec) {
        const [id, pos, rotY, scale, tooltip, actionKey, glow, fitOffset] = spec;
        return new Promise(function (resolve) {
            loader.load('models/' + id + '/' + id + '_1k.gltf', function (gltf) {
                const root = gltf.scene;
                root.name = id;
                root.position.set(pos[0], pos[1], pos[2]);
                root.rotation.y = rotY;
                root.scale.setScalar(scale);
                root.traverse(function (c) {
                    if (!c.isMesh) return;
                    c.castShadow = true; c.receiveShadow = true;
                    if (c.material) { c.material.envMapIntensity = 0.7; }
                });
                scene.add(root);
                if (id === 'wooden_bookshelf_worn') { dressBookshelf(root); }
                if (fitOffset) {
                    // Framing box = where the prop used to sit, so moving it
                    // for clearance cannot disturb the fixed camera.
                    root.updateWorldMatrix(true, true);
                    const fb = new THREE.Box3().setFromObject(root);
                    fb.translate(new THREE.Vector3(fitOffset[0], fitOffset[1], fitOffset[2]));
                    root.userData.fitBox = fb;
                }
                if (gltf.animations && gltf.animations.length) {
                    const mx = new THREE.AnimationMixer(root);
                    gltf.animations.forEach(function (a) { mx.clipAction(a).play(); });
                    crib3d.mixers.push(mx);
                }
                if (tooltip && actionKey && MODEL_ACTIONS[actionKey]) {
                    interactive(root, tooltip, MODEL_ACTIONS[actionKey], glow || NEON.cyan);
                }
                done++; onStep && onStep(done, MODEL_PLAN.length, id);
                resolve(root);
            }, undefined, function () {
                // A missing model must never stop the room from rendering.
                done++; onStep && onStep(done, MODEL_PLAN.length, id);
                resolve(null);
            });
        });
    }));
}

// ---------------------------------------------------------------
// 3D CYBERCRITTERS
//
// The four mascots are bespoke brand characters with no free model
// anywhere, so they are built from geometry using each critter's own
// palette from CRITTER_DB. Procedural skeletal-style animation gives
// idle breathing, blinking, head turns, walking, eating and sleeping.
// ---------------------------------------------------------------
/* ---------------------------------------------------------------
   THE FOUR CYBERCRITTERS

   Same roster as CRITTER_DB in crib.js -- same ids, names and species.
   Four DIFFERENT animals, not four dog breeds: a Boston terrier, a husky
   pup, a bear cub and a hedgehog.

   No free realistic model exists for any of them (see CREDITS-3D.md), so
   each is sculpted here. The approach is organic rather than mechanical:
   bodies are built from overlapping, non-uniformly scaled ellipsoids so no
   seam reads as a joint, coats use real CC0 fur normal/roughness maps, and
   the fluffy species carry a soft translucent fur shell that gives a hairy
   silhouette instead of a hard edge. Eyes are wet dark spheres with a
   catchlight -- never emissive. The only cyber parts are a thin lit collar
   and a name tag.
   --------------------------------------------------------------- */

/* Fur material from the CC0 coat textures. 'curly' is a deep fluffy pile for
   the husky and bear; 'short' is a fine pile for the terrier and hedgehog. */
function fur(color, { kind = 'short', repeat = [3, 3], nScale = 0.6, rough = 0.95 } = {}) {
    const dir = kind === 'curly' ? 'curly_teddy_natural' : 'polar_fleece';
    const m = new THREE.MeshStandardMaterial({
        color: color,
        normalMap: loadTex(`textures/${dir}/nor_gl.jpg`, { repeat }),
        roughnessMap: loadTex(`textures/${dir}/Rough.jpg`, { repeat }),
        roughness: rough,
        metalness: 0.0
    });
    m.normalScale = new THREE.Vector2(nScale, nScale);
    return m;
}

/* A translucent oversized copy of a body form. Reads as the soft outer layer
   of a double coat, so the silhouette looks hairy rather than moulded. */
function fluffShell(mesh, color, grow, opacity) {
    const s = new THREE.Mesh(mesh.geometry, new THREE.MeshStandardMaterial({
        color: color, roughness: 1.0, metalness: 0,
        transparent: true, opacity: opacity, depthWrite: false
    }));
    s.position.copy(mesh.position);
    s.rotation.copy(mesh.rotation);
    s.scale.copy(mesh.scale).multiplyScalar(grow);
    s.castShadow = false;
    return s;
}

/* An ellipsoid body form: one sphere, scaled per axis. Overlapping several of
   these is what gives a continuous animal body with no visible joins. */
function blob(material, r, sx, sy, sz, x, y, z, parent, seg) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 20, (seg || 20) * 0.7), material);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (parent) parent.add(m);
    return m;
}

const CRITTER_LOOK = {
    iggybyte:  { species: 'terrier',  accent: 0x00f3ff,
                 coat: 0x1c1c22, mark: 0xf4f5f8, muzzle: 0xf4f5f8, nose: 0x15151b,
                 eye: 0x2a1a10, kind: 'short', fluff: 0,
                 personality: 'energetic',   toy: 'ball',
                 pace: 1.25, wag: 1.6, curious: 0.95, bounce: 1.25 },
    kodavolt:  { species: 'husky',    accent: 0x5ad8ff,
                 coat: 0x5b6472, mark: 0xf2f6fa, muzzle: 0xf2f6fa, nose: 0x1a1a20,
                 eye: 0x2e86c7, kind: 'curly', fluff: 0.34,
                 personality: 'adventurous', toy: 'bone',
                 pace: 1.15, wag: 1.1, curious: 1.2, bounce: 1.0 },
    bramcore:  { species: 'bear',     accent: 0xffc24d,
                 coat: 0x5b3b21, mark: 0x7a5433, muzzle: 0xbb9767, nose: 0x1b1410,
                 eye: 0x22150c, kind: 'curly', fluff: 0.30,
                 personality: 'calm',        toy: 'bed',
                 pace: 0.68, wag: 0.5, curious: 0.6, bounce: 0.6 },
    spikenode: { species: 'hedgehog', accent: 0x39ff14,
                 coat: 0x8d6f4e, mark: 0xd9c49c, muzzle: 0xd9c49c, nose: 0x17120f,
                 eye: 0x120d08, kind: 'short', fluff: 0,
                 personality: 'intelligent', toy: 'puzzle',
                 pace: 1.05, wag: 0.5, curious: 1.45, bounce: 0.8 }
};

/* Body plans. Baby-animal proportions throughout: a large head against a small
   body, big eyes set low and wide, short limbs. */
const PLAN = {
    // torso = barrel radius, len = half body length, legL = ground to hip.
    // legL is deliberately > torso so the legs are visible under the body
    // instead of the barrel swallowing them.
    terrier:  { torso: 0.098, len: 0.145, legR: 0.028, legL: 0.185, headR: 0.100,
                snout: 0.046, earH: 0.130, tail: 0.046, scale: 1.26, eyeR: 0.0215 },
    husky:    { torso: 0.102, len: 0.162, legR: 0.029, legL: 0.200, headR: 0.099,
                snout: 0.072, earH: 0.104, tail: 0.135, scale: 1.20, eyeR: 0.0195 },
    bear:     { torso: 0.122, len: 0.148, legR: 0.035, legL: 0.160, headR: 0.110,
                snout: 0.060, earH: 0.060, tail: 0.026, scale: 1.16, eyeR: 0.0170 },
    hedgehog: { torso: 0.112, len: 0.110, legR: 0.019, legL: 0.090, headR: 0.070,
                snout: 0.062, earH: 0.030, tail: 0.018, scale: 1.28, eyeR: 0.0105 }
};

let critterGroup = null, critterParts = null;
let critterState = { action: 'idle', until: 0, look: null, heading: 0, walkT: 0,
                     target: null, blinkNext: 2, blink: 0, react: 0, sniff: 0 };

/* A limb built as tapered organic segments, with a fur mass over the shoulder
   so the hip never reads as a hinge. */
function buildLimb(coatMat, pawMat, P, front, L) {
    const hip = new THREE.Group();
    const r = P.legR;
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(r, L * 0.46, 5, 12), coatMat);
    thigh.position.y = -L * 0.23; thigh.scale.z = 1.12; thigh.castShadow = true; hip.add(thigh);
    // shoulder / haunch mass hides the joint
    blob(coatMat, r * 1.85, 1, 0.95, 1.1, 0, -L * 0.02, front ? 0.01 : -0.01, hip, 14);

    const knee = new THREE.Group(); knee.position.y = -L * 0.46; hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.80, L * 0.40, 5, 12), coatMat);
    shin.position.y = -L * 0.20; shin.castShadow = true; knee.add(shin);
    // paw: rounded pad plus toes
    const paw = blob(pawMat, r * 1.18, 1.05, 0.70, 1.45, 0, -L * 0.44, 0.012, knee, 14);
    for (let i = -1; i <= 1; i++) {
        blob(pawMat, r * 0.40, 1, 0.8, 1, i * r * 0.62, -L * 0.47, r * 1.35, knee, 10);
    }
    return { hip: hip, knee: knee, front: !!front, paw: paw };
}

/* ---------------------------------------------------------------
   REAL ANIMAL MODELS (drop-in)

   The sculpted critters below are a fallback. If a real model is present at
   models/critters/<id>.glb (or .gltf) it is used instead, and this loader
   does the integration work so no code change is needed when one lands:

     - normalises scale to a sane standing height for the species
     - re-centres the origin so the PAWS sit on the habitat deck
     - applies a per-model yaw so the animal faces into the room
     - measures it for the dome containment clamp
     - attaches the cyber collar, sized from the model itself
     - plays skeletal clips if the model is rigged, by fuzzy name match

   See models/critters/MANIFEST.md for which asset goes where.
   --------------------------------------------------------------- */
const CRITTER_MODEL_DIR = 'models/critters/';

/* ---- REAL-WORLD SIZING ----------------------------------------------------
   Models are NOT squeezed to a common height any more. Each species is scaled
   to its own documented real-world size, so a hedgehog really is a fraction of
   a bear cub and the four read as different animals standing in one room.

   witherCm   documented shoulder/withers height (or back height for the
              hedgehog, which has no withers to speak of)
   lengthCm   documented head-and-body length
   postureK   total standing height as a multiple of withers height, i.e. how
              far the head is carried above the shoulder. This is a modelling
              assumption, NOT a measurement -- it is listed per species so it
              can be corrected against the actual model.
   source     where the measurement came from.

   targetH (metres) = witherCm * postureK / 100, and that is what a loaded
   model's bounding height is scaled to.                                      */
const CRITTER_REAL = {
    iggybyte: {
        species: 'Boston Terrier', age: 'adult (small breed, ~15 months)',
        witherCm: 40.5, lengthCm: 48, postureK: 1.26,
        source: 'Britannica / CKC breed standard: 15-17 in (38-43 cm) at withers, 5-11 kg'
    },
    kodavolt: {
        species: 'Siberian Husky', age: 'puppy, ~4 months',
        witherCm: 36.0, lengthCm: 52, postureK: 1.24,
        source: 'FCI Standard 270: adult 53.5-60 cm (male) / 50.5-56 cm (female) at ' +
                'withers. A 4-month pup is ~65% of adult withers height -- the 65% ' +
                'figure is an assumption, the adult range is documented.'
    },
    bramcore: {
        species: 'Brown bear cub', age: 'spring cub, ~6 months',
        witherCm: 50.0, lengthCm: 80, postureK: 1.22,
        source: 'WEIGHT is documented (birth 400-500 g; ~2-9 kg leaving the den). ' +
                'No documented CUB SHOULDER HEIGHT was found, so 50 cm is DERIVED ' +
                'from the den-emergence weight band and flagged as such.'
    },
    spikenode: {
        species: 'European hedgehog', age: 'adult',
        witherCm: 12.0, lengthCm: 22, postureK: 1.10,
        source: 'UK Mammal Society: head-and-body 150-300 mm, 700-1400 g. ' +
                'Back height ~12 cm follows from the body length and build.'
    }
};

/* Derived from the table above - never hand-tuned to make something fit. */
const CRITTER_TARGET_H = (function () {
    const out = {};
    Object.keys(CRITTER_REAL).forEach(function (id) {
        const r = CRITTER_REAL[id];
        out[id] = +(r.witherCm * r.postureK / 100).toFixed(3);
    });
    return out;
})();

/* Does the habitat actually hold these animals? Reported once at startup so a
   model that does not fit is visible rather than silently shrunk. */
function reportHabitatFit() {
    const headroom = HAB.R;                       // floor to apex at the centre
    const span = HAB.R * 2;
    const rows = Object.keys(CRITTER_REAL).map(function (id) {
        const r = CRITTER_REAL[id], h = CRITTER_TARGET_H[id], len = r.lengthCm / 100;
        const okH = h <= headroom - 0.06, okL = len <= span - 0.30;
        return '  ' + id.padEnd(10) + r.species.padEnd(18) +
               'H ' + h.toFixed(2) + 'm  L ' + len.toFixed(2) + 'm   ' +
               (okH && okL ? 'fits' : 'DOES NOT FIT');
    });
    console.info('[crib3d] habitat ' + span.toFixed(2) + 'm across, ' +
                 headroom.toFixed(2) + 'm headroom\n' + rows.join('\n'));
}

/* Per-model corrections, applied after normalisation. Adjust `yaw` if a model
   arrives facing the wrong way (Math.PI turns it around); `lift` nudges it off
   the deck if its own origin is odd. */
/* Blender's glTF exporter maps Blender +Y (the direction these models were
   modelled facing) onto glTF -Z. The heading maths treats +Z as forward, so
   every animal rendered showing its back. Correcting it here, once per model,
   rather than sprinkling rotations through the animation code. */
const CRITTER_MODEL_FIX = {
    iggybyte:  { yaw: Math.PI, lift: 0 },
    kodavolt:  { yaw: Math.PI, lift: 0 },
    bramcore:  { yaw: Math.PI, lift: 0 },
    spikenode: { yaw: Math.PI, lift: 0 }
};

/* Prepared critters are cached: normalising the SAME gltf.scene twice would
   compound its scale, and cloning a skinned mesh with .clone() detaches it
   from its skeleton so the animation would not play. */
const critterPrepared = new Map();

const critterModelCache = new Map();     // id -> gltf | null (null = not supplied)

/* Driven by models/critters/index.json rather than by probing for files.
   Probing meant a 404 in the console for every model not yet downloaded,
   which reads as a broken asset. The index ships listing nothing, so a stock
   checkout makes no failed requests at all. */
function preloadCritterModels() {
    const loader = new GLTFLoader();
    return fetch(CRITTER_MODEL_DIR + 'index.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : { installed: {} }; })
        .catch(function () { return { installed: {} }; })
        .then(function (idx) {
            const map = (idx && idx.installed) || {};
            const ids = Object.keys(CRITTER_LOOK);
            return Promise.all(ids.map(function (id) {
                const file = map[id];
                if (!file) { critterModelCache.set(id, null); return Promise.resolve(null); }
                return new Promise(function (resolve) {
                    // ?v= from index.json: without it a browser happily keeps
                    // serving a cached .glb and a rebuilt animal never appears
                    loader.load(CRITTER_MODEL_DIR + file + (idx.version ? '?v=' + idx.version : ''),
                        function (gltf) { critterModelCache.set(id, gltf); resolve(gltf); },
                        undefined,
                        function (err) {
                            console.warn('[crib3d] critter model listed in index.json but could not be loaded:',
                                         file, err && err.message ? err.message : '');
                            critterModelCache.set(id, null); resolve(null);
                        });
                });
            }));
        });
}

/* Which clip to play for each action, matched loosely on clip name. */
const CLIP_FOR = {
    idle: ['idle', 'breath', 'stand', 'rest_loop'],
    play: ['run', 'jump', 'play', 'trot', 'walk'],
    feed: ['eat', 'feed', 'chew', 'drink'],
    rest: ['sleep', 'lie', 'rest', 'sit'],
    pet:  ['happy', 'react', 'wag', 'bark', 'greet']
};

function buildCritterFromModel(id, gltf) {
    const look = CRITTER_LOOK[id] || CRITTER_LOOK.iggybyte;
    const fix = CRITTER_MODEL_FIX[id] || { yaw: 0, lift: 0 };
    const g = new THREE.Group();

    const src = gltf.scene;          // not cloned - see critterPrepared above

    const inner = new THREE.Group();
    inner.add(src);
    g.add(inner);

    src.traverse(function (c) {
        if (!c.isMesh) return;
        c.castShadow = true; c.receiveShadow = true;
        if (c.material) {
            c.material.envMapIntensity = 0.75;
            /* The cyber accents ride a separate "*Glow" decal shell, and that
               material alone opts OUT of tone mapping.

               The room tone-maps with ACES, which desaturates a bright
               emissive towards white: measured on screen, a pure green glow
               produced exactly ZERO green pixels. Switching tone mapping off
               for the whole coat fixed the colour but bleached the fur with
               it, because one material cannot have a tone-mapped diffuse and
               an untone-mapped emission. Hence the separate shell. */
            if (/Glow$/.test(c.material.name || '')) {
                c.material.toneMapped = false;
                c.material.envMapIntensity = 0.0;
                c.castShadow = false;
                c.receiveShadow = false;
                c.material.needsUpdate = true;
                return;
            }
            // scanned or photogrammetry assets often ship fully rough or fully
            // smooth; nudge toward a believable coat without hiding the texture
            if (c.material.isMeshStandardMaterial) {
                if (c.material.roughness !== undefined && c.material.roughness < 0.35) {
                    c.material.roughness = 0.75;
                }
                c.material.metalness = Math.min(c.material.metalness || 0, 0.1);
            }
        }
    });

    // ---- normalise: scale to target height, paws on the deck, centred ----
    src.updateWorldMatrix(true, true);
    let box = new THREE.Box3().setFromObject(src);
    const size = box.getSize(new THREE.Vector3());
    const target = CRITTER_TARGET_H[id] || 0.45;
    const s = size.y > 1e-5 ? target / size.y : 1;
    src.scale.multiplyScalar(s);

    src.updateWorldMatrix(true, true);
    box = new THREE.Box3().setFromObject(src);
    const c2 = box.getCenter(new THREE.Vector3());
    src.position.x -= c2.x;
    src.position.z -= c2.z;
    src.position.y -= box.min.y;              // paws exactly on y = 0
    src.position.y += fix.lift;
    inner.rotation.y = fix.yaw;

    // ---- cyber collar, sized from the model ----
    const accMat = new THREE.MeshStandardMaterial({ color: 0x07060d, emissive: look.accent,
                                                    emissiveIntensity: 1.5, roughness: 0.45 });
    src.updateWorldMatrix(true, true);
    box = new THREE.Box3().setFromObject(src);
    const sz = box.getSize(new THREE.Vector3());
    const neckR = Math.max(0.03, Math.min(sz.x, sz.z) * 0.36);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(neckR, neckR * 0.11, 8, 28), accMat);
    collar.position.set(0, box.max.y - sz.y * 0.30, sz.z * 0.20);
    collar.rotation.x = Math.PI / 2.1;
    collar.castShadow = false;
    inner.add(collar);
    const tag = new THREE.Mesh(new THREE.SphereGeometry(neckR * 0.22, 10, 8), accMat);
    tag.scale.set(1, 1.25, 0.45);
    tag.position.set(0, collar.position.y - neckR * 0.85, sz.z * 0.20 + neckR * 0.30);
    tag.castShadow = false;
    inner.add(tag);

    // ---- skeletal animation, if the asset is rigged ----
    /* Every clip in the file is made available by its own name, so the
       behaviour state machine can ask for 'walk', 'sniff', 'sit' and so on. */
    let mixer = null, actions = {};
    if (gltf.animations && gltf.animations.length) {
        mixer = new THREE.AnimationMixer(src);
        gltf.animations.forEach(function (cl) {
            actions[(cl.name || '').toLowerCase()] = mixer.clipAction(cl);
        });
        if (!actions.idle) actions.idle = mixer.clipAction(gltf.animations[0]);
    }

    // ---- measure for the dome clamp ----
    g.updateWorldMatrix(true, true);
    let rad = 0, top = 0;
    g.traverse(function (m) {
        if (!m.isMesh || !m.geometry) return;
        m.updateWorldMatrix(true, false);
        const q = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox);
        for (let i = 0; i < 8; i++) {
            const v = new THREE.Vector3(i & 1 ? q.max.x : q.min.x,
                                        i & 2 ? q.max.y : q.min.y,
                                        i & 4 ? q.max.z : q.min.z).applyMatrix4(m.matrixWorld);
            rad = Math.max(rad, Math.hypot(v.x, v.z));
            top = Math.max(top, v.y);
        }
    });

    return { group: g, inner: inner, model: src, isModel: true, id: id,
             mixer: mixer, actions: actions, current: null,
             look: look, species: look.species, scale: 1,
             hipY: top * 0.55, rad: rad, top: top };
}

function buildCritter(id) {
    const look = CRITTER_LOOK[id] || CRITTER_LOOK.iggybyte;
    const P = PLAN[look.species] || PLAN.terrier;
    const sp = look.species;
    const g = new THREE.Group();

    const coatMat  = fur(look.coat,  { kind: look.kind, repeat: [4, 4], nScale: look.kind === 'curly' ? 0.9 : 0.5 });
    const markMat  = fur(look.mark,  { kind: look.kind, repeat: [4, 4], nScale: look.kind === 'curly' ? 0.8 : 0.45 });
    const muzMat   = fur(look.muzzle,{ kind: 'short',   repeat: [6, 6], nScale: 0.35 });
    const pawMat   = fur(look.mark,  { kind: 'short',   repeat: [6, 6], nScale: 0.4, rough: 0.9 });
    const noseMat  = new THREE.MeshStandardMaterial({ color: look.nose, roughness: 0.28, metalness: 0.0 });
    const eyeMat   = new THREE.MeshStandardMaterial({ color: look.eye, roughness: 0.08, metalness: 0.0 });
    const wetMat   = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05 });
    const accMat   = new THREE.MeshStandardMaterial({ color: 0x07060d, emissive: look.accent,
                                                      emissiveIntensity: 1.5, roughness: 0.45 });

    // ---------------- body ----------------
    const body = new THREE.Group(); g.add(body);
    const HIP_Y = P.legL + P.torso * 0.62;

    /* The barrel is a single capsule laid along z. Stacking spheres read as a
       pile of balls under even light -- one continuous surface is what makes
       it look like an animal. Chest and rump only broaden the ends. */
    const torsoGeo = new THREE.CapsuleGeometry(P.torso, P.len * 1.25, 8, 24);
    torsoGeo.rotateX(Math.PI / 2);
    const torso = new THREE.Mesh(torsoGeo, coatMat);
    torso.position.set(0, HIP_Y, 0);
    torso.scale.set(1.0, 0.92, 1.0);
    torso.castShadow = true; body.add(torso);
    const chest = blob(coatMat, P.torso * 1.02, 1.0, 0.94, 0.80,
                       0, HIP_Y + P.torso * 0.04, P.len * 0.56, body, 20);
    const rump  = blob(coatMat, P.torso * (sp === 'bear' ? 1.06 : 0.98), 1.0, 0.96, 0.82,
                       0, HIP_Y + P.torso * 0.02, -P.len * 0.56, body, 20);
    const belly = blob(markMat, P.torso * 0.74, 0.90, 0.56, P.len / P.torso * 1.0,
                       0, HIP_Y - P.torso * 0.46, P.len * 0.04, body, 18);

    // soft outer coat on the fluffy species
    const fluff = [];
    if (look.fluff > 0) {
        /* Kept subtle: at 0.34 opacity and a 42% grow it read as a grey
           bubble around the animal rather than a soft coat edge. */
        [torso, chest, rump].forEach(function (m) {
            const s = fluffShell(m, look.coat, 1 + look.fluff * 0.17, 0.17);
            body.add(s); fluff.push(s);
        });
    }

    // ---------------- legs ----------------
    const legs = [];
    const spreadX = P.torso * (sp === 'hedgehog' ? 0.64 : 0.74);
    const frontZ = P.len * 0.56, backZ = -P.len * 0.54;
    /* Hip sits at ~0.95 of the leg length above the floor, because buildLimb
       runs 0.46 + 0.44 of L from the hip down to the pad. That puts the paws
       ON the deck rather than sunk into it or hovering. */
    const hipY = P.legL * 0.95;
    [[-spreadX, frontZ, 1], [spreadX, frontZ, 1], [-spreadX, backZ, 0], [spreadX, backZ, 0]]
        .forEach(function (q) {
            const L = buildLimb(coatMat, pawMat, P, q[2], P.legL);
            L.hip.position.set(q[0], hipY, q[1]);
            body.add(L.hip); legs.push(L);
        });

    // ---------------- neck + head ----------------
    const neck = new THREE.Group();
    neck.position.set(0, HIP_Y + P.torso * 0.30, P.len * 0.74);
    body.add(neck);
    // a real neck: tapered, angled up and forward out of the shoulders
    const neckGeo = new THREE.CapsuleGeometry(P.torso * 0.46, P.torso * 0.70, 6, 16);
    const neckM = new THREE.Mesh(neckGeo, coatMat);
    neckM.rotation.x = 0.62; neckM.position.set(0, P.torso * 0.22, P.torso * 0.14);
    neckM.castShadow = true; neck.add(neckM);

    const head = new THREE.Group();
    head.position.set(0, P.torso * 0.62, P.torso * 0.44);
    neck.add(head);
    const R = P.headR;

    /* One cranium. The previous build added cheek and brow lumps on top of the
       skull, which under this lighting read as separate balls stuck to a face.
       Shape comes from scaling the single skull instead. */
    const skull = blob(coatMat, R, 1.0, 0.94, 1.02, 0, 0, 0, head, 26);

    // muzzle: species-specific length and width
    const muz = new THREE.Group();
    muz.position.set(0, -R * 0.26, R * 0.66);
    head.add(muz);
    if (sp === 'terrier') {
        blob(muzMat, R * 0.56, 1.08, 0.86, 0.74, 0, 0, 0, muz, 18);       // pushed-in
        blob(muzMat, R * 0.30, 1.3, 0.7, 0.8, 0, -R * 0.14, R * 0.18, muz, 14);
    } else if (sp === 'husky') {
        blob(muzMat, R * 0.42, 1.0, 0.86, 1.65, 0, 0, P.snout * 0.42, muz, 18);
        blob(muzMat, R * 0.30, 1.0, 0.8, 1.1, 0, -R * 0.10, P.snout * 0.80, muz, 14);
    } else if (sp === 'bear') {
        blob(muzMat, R * 0.50, 1.12, 0.84, 1.28, 0, -R * 0.02, P.snout * 0.40, muz, 18);
    } else {                                                               // hedgehog: fine point
        blob(muzMat, R * 0.40, 0.92, 0.82, 1.55, 0, 0, P.snout * 0.44, muz, 16);
        blob(muzMat, R * 0.22, 0.9, 0.8, 1.2, 0, -R * 0.06, P.snout * 0.82, muz, 12);
    }
    const noseZ = sp === 'terrier' ? R * 0.42 : P.snout * (sp === 'hedgehog' ? 1.18 : 1.05);
    /* A real nose leather is a small flattened pad on the end of the muzzle,
       not a sphere: wide, shallow, and pressed back into the snout. */
    const nose = blob(noseMat, R * (sp === 'hedgehog' ? 0.070 : 0.095), 1.30, 0.80, 0.55,
                      0, sp === 'terrier' ? R * 0.02 : -R * 0.05, noseZ, muz, 14);
    [-1, 1].forEach(function (s) {
        blob(noseMat, R * 0.022, 1, 1, 0.6, s * R * 0.045,
             (sp === 'terrier' ? R * 0.02 : -R * 0.05) - R * 0.01, noseZ + R * 0.035, muz, 8);
    });
    // lower jaw, hinged for eating and panting
    const jaw = new THREE.Group();
    jaw.position.set(0, -R * 0.34, R * 0.34); head.add(jaw);
    blob(muzMat, R * 0.40, 1.0, 0.44, sp === 'husky' || sp === 'hedgehog' ? 1.5 : 1.0,
         0, 0, R * 0.22, jaw, 14);

    // facial markings
    if (sp === 'terrier') {                       // tuxedo blaze up the forehead
        blob(markMat, R * 0.30, 0.52, 1.35, 0.5, 0, R * 0.22, R * 0.70, head, 14);
        blob(markMat, R * 0.42, 0.9, 0.5, 0.5, 0, -R * 0.58, R * 0.50, head, 12);
    } else if (sp === 'husky') {                  // the classic mask
        [-1, 1].forEach(function (s) {
            blob(markMat, R * 0.46, 0.92, 1.05, 0.62, s * R * 0.44, -R * 0.06, R * 0.60, head, 14);
        });
        blob(markMat, R * 0.22, 0.6, 1.5, 0.5, 0, R * 0.30, R * 0.74, head, 12);
    } else if (sp === 'hedgehog') {               // pale fur across the face
        blob(markMat, R * 0.74, 1.0, 0.72, 0.8, 0, -R * 0.24, R * 0.30, head, 16);
    }

    // ---------------- eyes ----------------
    const eyes = [], brows = [];
    /* Eyes are small and sunk so only the wet front cap shows. The previous
       build used a 0.034 ball sitting proud of the skull, which read as a
       bulging googly eye rather than an animal's. */
    const eyeX = R * (sp === 'terrier' ? 0.44 : sp === 'hedgehog' ? 0.42 : 0.42);
    const eyeY = R * (sp === 'bear' ? 0.02 : 0.00);
    const eyeZ = R * (sp === 'terrier' ? 0.86 : 0.82);
    [-1, 1].forEach(function (s) {
        const e = new THREE.Group(); e.position.set(eyeX * s, eyeY, eyeZ); head.add(e);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(P.eyeR, 18, 14), eyeMat);
        ball.castShadow = false; e.add(ball);
        // wet highlight, offset toward the key light
        const hi = new THREE.Mesh(new THREE.SphereGeometry(P.eyeR * 0.26, 10, 8), wetMat);
        hi.position.set(P.eyeR * 0.34 * s, P.eyeR * 0.36, P.eyeR * 0.80); e.add(hi);
        const hi2 = new THREE.Mesh(new THREE.SphereGeometry(P.eyeR * 0.12, 8, 6), wetMat);
        hi2.position.set(-P.eyeR * 0.30 * s, -P.eyeR * 0.30, P.eyeR * 0.82); e.add(hi2);
        // fur lid that closes over the eye
        const lid = blob(coatMat, P.eyeR * 1.22, 1.20, 1, 0.70, 0, P.eyeR * 1.25, -P.eyeR * 0.1, e, 12);
        lid.castShadow = false;
        eyes.push(e); brows.push(lid);
    });

    // ---------------- ears ----------------
    const ears = [];
    [-1, 1].forEach(function (s) {
        const pivot = new THREE.Group();
        ears.push(pivot); head.add(pivot);
        if (sp === 'terrier') {                   // tall upright bat ear
            pivot.position.set(R * 0.50 * s, R * 0.78, -R * 0.02);
            pivot.rotation.z = -0.16 * s; pivot.rotation.x = -0.10;
            const e = new THREE.Mesh(new THREE.ConeGeometry(R * 0.34, P.earH, 14), coatMat);
            e.position.y = P.earH * 0.46; e.scale.z = 0.52; e.castShadow = true; pivot.add(e);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(R * 0.19, P.earH * 0.76, 12), muzMat);
            inner.position.set(0, P.earH * 0.42, R * 0.07); inner.scale.z = 0.4; pivot.add(inner);
        } else if (sp === 'husky') {              // thick furred triangle
            pivot.position.set(R * 0.48 * s, R * 0.80, -R * 0.02);
            pivot.rotation.z = -0.20 * s; pivot.rotation.x = -0.08;
            const e = new THREE.Mesh(new THREE.ConeGeometry(R * 0.34, P.earH, 14), coatMat);
            e.position.y = P.earH * 0.44; e.scale.z = 0.58; e.castShadow = true; pivot.add(e);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(R * 0.21, P.earH * 0.72, 12), markMat);
            inner.position.set(0, P.earH * 0.40, R * 0.08); inner.scale.z = 0.42; pivot.add(inner);
        } else if (sp === 'bear') {               // round, set wide and high
            pivot.position.set(R * 0.70 * s, R * 0.74, -R * 0.08);
            const e = blob(coatMat, R * 0.40, 1, 1, 0.42, 0, R * 0.18, 0, pivot, 16);
            e.castShadow = true;
            blob(muzMat, R * 0.24, 1, 1, 0.3, 0, R * 0.18, R * 0.12, pivot, 12);
        } else {                                  // hedgehog: small and low
            pivot.position.set(R * 0.56 * s, R * 0.30, R * 0.04);
            const e = blob(coatMat, R * 0.21, 1, 1, 0.45, 0, R * 0.06, 0, pivot, 12);
            e.castShadow = false;
            blob(muzMat, R * 0.12, 1, 1, 0.35, 0, R * 0.06, R * 0.06, pivot, 10);
        }
    });

    // ---------------- hedgehog spines ----------------
    /* Real hedgehog quills: hundreds of fine tapered shafts, cream with a dark
       band near the tip, lying back along the body. One InstancedMesh keeps it
       to a single draw call. */
    let spines = null;
    if (sp === 'hedgehog') {
        const COUNT = 520;
        const spineGeo = new THREE.ConeGeometry(0.0050, 0.050, 4, 1);
        spineGeo.translate(0, 0.0250, 0);
        const spineMat = new THREE.MeshStandardMaterial({ color: 0x7d6346, roughness: 0.62, metalness: 0.0 });
        spines = new THREE.InstancedMesh(spineGeo, spineMat, COUNT);
        spines.castShadow = true; spines.receiveShadow = false;
        const dummy = new THREE.Object3D();
        const col = new THREE.Color();
        let n = 0;
        /* Spines must sit ON the barrel, not at an arbitrary radius: the body
           is a capsule of radius P.torso with half-length h, so the surface
           radius shrinks over the rounded ends. Placing them at a fixed
           distance from the centre buried most of them inside the body and
           left a one-sided tuft at the rump. */
        const h = P.len * 0.625;
        for (let i = 0; i < COUNT; i++) {
            /* Spread from the rump all the way to the shoulders. The earlier
               range topped out at z +0.04 and left the whole front of the
               back bare; a hedgehog's mantle starts just behind the head. */
            const zFrom = -h - P.torso * 0.75;
            const zTo   =  h + P.torso * 0.30;
            const zz = zFrom + Math.random() * (zTo - zFrom);
            if (zz > P.len * 0.92) continue;              // keep the face clear
            const over = Math.abs(zz) - h;
            const surf = over <= 0 ? P.torso
                       : Math.sqrt(Math.max(0, P.torso * P.torso - over * over));
            if (surf < P.torso * 0.25) continue;
            // theta measured from straight up; cover the top and both flanks
            const th = (Math.random() - 0.5) * 2 * (Math.PI * 0.72);
            const nx = Math.sin(th), ny = Math.cos(th);
            const px = nx * surf;
            const py = HIP_Y + ny * surf * 0.94;
            dummy.position.set(px, py, zz);
            /* Stand mostly along the outward normal with a modest backward
               rake. The previous -1.5 z term swamped the normal, so every
               spine lay flat pointing at the tail and the mantle vanished. */
            dummy.lookAt(px + nx * 3.0, py + ny * 2.8, zz - 0.85);
            dummy.rotateX(Math.PI / 2);
            dummy.rotation.z += (Math.random() - 0.5) * 0.4;
            const len = 0.72 + Math.random() * 0.40;
            dummy.scale.set(1, len, 1);
            dummy.updateMatrix();
            spines.setMatrixAt(n, dummy.matrix);
            const t = Math.random();
            col.setHex(t < 0.42 ? 0xd8c49e : t < 0.78 ? 0x6b5236 : 0x3d2f20);
            spines.setColorAt(n, col);
            n++;
        }
        spines.count = n;
        spines.instanceMatrix.needsUpdate = true;
        if (spines.instanceColor) spines.instanceColor.needsUpdate = true;
        body.add(spines);
    }

    // ---------------- tail ----------------
    const tailBase = new THREE.Group();
    tailBase.position.set(0, HIP_Y + P.torso * 0.34, -P.len * 0.78);
    body.add(tailBase);
    const tailMid = new THREE.Group();
    if (sp === 'husky') {                          // thick fluffy plume, curled up
        const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.30, P.tail * 0.52, 6, 12), coatMat);
        t1.position.y = P.tail * 0.30; t1.castShadow = true; tailBase.add(t1);
        tailMid.position.y = P.tail * 0.58; tailBase.add(tailMid);
        const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.30, P.tail * 0.46, 6, 12), markMat);
        t2.position.y = P.tail * 0.28; t2.castShadow = true; tailMid.add(t2);
        tailMid.rotation.x = -1.05; tailBase.rotation.x = -0.70;
    } else if (sp === 'bear') {                    // nub
        blob(coatMat, P.tail * 1.5, 1, 1, 0.8, 0, P.tail * 0.3, 0, tailBase, 10);
        tailMid.position.y = P.tail * 0.4; tailBase.add(tailMid);
        tailBase.rotation.x = -0.4;
    } else {                                       // short tapered tail
        const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.42, P.tail * 0.8, 5, 10), coatMat);
        t1.position.y = P.tail * 0.42; t1.castShadow = true; tailBase.add(t1);
        tailMid.position.y = P.tail * 0.82; tailBase.add(tailMid);
        const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.30, P.tail * 0.5, 5, 10), coatMat);
        t2.position.y = P.tail * 0.26; tailMid.add(t2);
        tailBase.rotation.x = -0.55;
    }

    // ---------------- the only cyber parts ----------------
    const collar = new THREE.Mesh(
        new THREE.TorusGeometry(P.torso * 0.62, 0.0115, 8, 30), accMat);
    collar.position.set(0, HIP_Y + P.torso * 0.18, P.len * 0.58);
    collar.rotation.x = Math.PI / 2.1; collar.castShadow = false; body.add(collar);
    const tag = blob(accMat, 0.019, 1, 1.25, 0.45,
                     0, HIP_Y - P.torso * 0.26, P.len * 0.62 + 0.02, body, 10);
    tag.castShadow = false;

    g.scale.setScalar(P.scale);

    /* Measure the finished animal so the habitat clamp is geometric. */
    g.updateWorldMatrix(true, true);
    let rad = 0, top = 0;
    g.traverse(function (m) {
        if (!m.isMesh || !m.geometry) return;
        m.updateWorldMatrix(true, false);
        const q = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox);
        for (let i = 0; i < 8; i++) {
            const v = new THREE.Vector3(i & 1 ? q.max.x : q.min.x,
                                        i & 2 ? q.max.y : q.min.y,
                                        i & 4 ? q.max.z : q.min.z).applyMatrix4(m.matrixWorld);
            rad = Math.max(rad, Math.hypot(v.x, v.z));
            top = Math.max(top, v.y);
        }
    });

    return { group: g, body: body, head: head, neck: neck, jaw: jaw, muz: muz,
             eyes: eyes, brows: brows, ears: ears, legs: legs, nose: nose,
             tailBase: tailBase, tailMid: tailMid, torso: torso, fluff: fluff,
             spines: spines, look: look, plan: P, species: sp,
             hipY: HIP_Y * P.scale, scale: P.scale, rad: rad, top: top };
}

/* ---------------- personality toys ----------------
   Each is a real 3D object, sized for the critter and parented into the
   habitat so it can never drift outside the glass. Only the active dog's
   toy is present, so the dome never gets crowded. */
let toyGroup = null, toyParts = null;

function buildToy(kind, accent) {
    const g = new THREE.Group();
    const acc = new THREE.MeshStandardMaterial({ color: 0x05040a, emissive: accent,
                                                 emissiveIntensity: 1.6, roughness: 0.4 });
    if (kind === 'ball') {                    // energetic: glowing tennis-byte
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 22, 16),
                      new THREE.MeshStandardMaterial({ color: 0xcfff4a, emissive: 0x9fdc1a,
                                                       emissiveIntensity: 0.9, roughness: 0.65 }));
        ball.castShadow = true; g.add(ball);
        [0, 1].forEach(function (i) {
            const seam = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.007, 6, 26), acc);
            seam.rotation.set(i ? 0.9 : -0.9, i ? 0.8 : -0.8, 0); seam.castShadow = false; g.add(seam);
        });
        g.position.y = 0.085;
        return { group: g, kind: kind, rest: 0.085, bob: true };
    }
    if (kind === 'bone') {                    // adventurous: cyber chew-bone
        const boneMat = new THREE.MeshStandardMaterial({ color: 0xe9edf5, roughness: 0.5, metalness: 0.15 });
        const shaft = new THREE.Mesh(new THREE.CapsuleGeometry(0.030, 0.16, 6, 12), boneMat);
        shaft.rotation.z = Math.PI / 2; shaft.castShadow = true; g.add(shaft);
        [-1, 1].forEach(function (s) {
            [-1, 1].forEach(function (u) {
                const k = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), boneMat);
                k.position.set(0.115 * s, 0.034 * u, 0); k.castShadow = true; g.add(k);
            });
        });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 6, 20), acc);
        ring.rotation.y = Math.PI / 2; ring.castShadow = false; g.add(ring);
        g.position.y = 0.048;
        return { group: g, kind: kind, rest: 0.048, bob: false };
    }
    if (kind === 'bed') {                      // calm: plush rest pad
        const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.27, 0.07, 28),
                      new THREE.MeshStandardMaterial({ color: 0x5b3f7a, roughness: 0.95 }));
        cushion.castShadow = true; g.add(cushion);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 10, 32),
                      new THREE.MeshStandardMaterial({ color: 0x6d4c8f, roughness: 0.95 }));
        rim.position.y = 0.035; rim.rotation.x = Math.PI / 2; rim.castShadow = true; g.add(rim);
        const piping = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.008, 6, 36), acc);
        piping.position.y = 0.072; piping.rotation.x = Math.PI / 2; piping.castShadow = false; g.add(piping);
        g.position.y = 0.035;
        return { group: g, kind: kind, rest: 0.035, bob: false };
    }
    // intelligent: holographic puzzle cube
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13),
                  new THREE.MeshStandardMaterial({ color: 0x141026, roughness: 0.45, metalness: 0.3 }));
    core.castShadow = true; g.add(core);
    for (let i = 0; i < 3; i++) {
        const sl = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.016, 0.136), acc);
        sl.position.y = -0.042 + i * 0.042; sl.castShadow = false; g.add(sl);
    }
    const shellA = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.007, 6, 30), acc);
    shellA.castShadow = false; g.add(shellA);
    const shellB = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.007, 6, 30), acc);
    shellB.rotation.x = Math.PI / 2; shellB.castShadow = false; g.add(shellB);
    g.position.y = 0.105;
    return { group: g, kind: kind, rest: 0.105, bob: true, shells: [shellA, shellB] };
}

function setToy(kind, accent) {
    if (toyGroup) { habitatOrbGroup.remove(toyGroup); toyGroup = null; toyParts = null; }
    if (!habitatOrbGroup) return;
    const built = buildToy(kind, accent);
    toyParts = built;
    toyGroup = built.group;
    // parked off to one side of the dome floor, well inside the glass
    toyGroup.position.set(0.62, HAB.FLOOR + built.rest, 0.44);
    toyGroup.userData.homeX = 0.62; toyGroup.userData.homeZ = 0.44;
    habitatOrbGroup.add(toyGroup);
    const TIP = { ball:   '🎾 TENNIS-BYTE BALL // PLAY FETCH',
                  bone:   '🦴 CYBER CHEW-BONE // PLAY',
                  bed:    '🛏️ PLUSH REST PAD // SETTLE DOWN',
                  puzzle: '🧩 HOLO PUZZLE CUBE // SOLVE IT' };
    toyGroup.name = 'petToy';
    interactive(toyGroup, TIP[kind] || '🎾 TOY // PLAY',
                function () {
                    window.interactCritter && window.interactCritter(kind === 'bed' ? 'rest' : 'play');
                }, accent);
}

export function setCritter3D(id) {
    if (!scene) return;
    if (critterGroup) { scene.remove(critterGroup); }
    // A real model in models/critters/ wins; otherwise the sculpted fallback.
    const supplied = critterModelCache.get(id);
    let built;
    if (supplied) {
        if (!critterPrepared.has(id)) critterPrepared.set(id, buildCritterFromModel(id, supplied));
        built = critterPrepared.get(id);
        // a re-selected critter starts fresh: no stale state or half-played clip
        built.state = undefined; built.target = null; built.lastCmd = null;
        built.arrived = false; built.current = null;
        if (built.mixer) built.mixer.stopAllAction();
    } else {
        built = buildCritter(id);
    }
    critterParts = built;
    critterGroup = built.group;
    critterGroup.position.set(HAB.CX, HAB.FLOOR, HAB.CZ);
    const petLight = new THREE.PointLight(0xfff4e8, 2.4, 2.2, 2.0);
    petLight.position.set(0.18, 0.78, 0.46);
    critterGroup.add(petLight);
    critterGroup.name = 'critter';
    scene.add(critterGroup);
    critterState.heading = 0; critterState.walkT = 0; critterState.target = null;
    interactive(critterGroup, '🐾 YOUR CRITTER // SAY HELLO',
                function () { window.interactCritter && window.interactCritter('pet'); }, NEON.cyan);
    // the toy that matches this dog's temperament
    setToy(built.look.toy, built.look.accent);
}

const ACTION_SECONDS = { feed: 4.8, play: 7.5, train: 8.0, sleep: 10.0, rest: 10.0, pet: 3.4 };

export function playCritterAction(action) {
    /* PATROL sends 'train' and RECHARGE sends 'sleep'; neither was handled
       before, so those two buttons updated the stats but produced no visible
       reaction at all. */
    critterState.action = action;
    critterState.react = 1;
    critterState.until = clock.getElapsedTime() + (ACTION_SECONDS[action] || 2.5);
    if (action === 'play' && toyGroup) {
        // head for the toy
        critterState.target = { x: toyGroup.position.x, z: toyGroup.position.z };
    }
}

/* Procedural rig driven toward a target pose each frame rather than snapped,
   so transitions between walk / sit / sleep read as movement.

   GAIT is per species, because a hedgehog does not move like a bear: step
   frequency, stride, how much the spine swings and how heavily the body
   rocks all differ. Paws are driven from hip + knee so they plant under the
   body instead of sliding, and forward travel is tied to the step cycle. */
const GAIT = {
    terrier:  { freq: 10.5, hip: 0.52, knee: 0.70, speed: 0.80, rock: 0.045, bob: 0.016, sway: 0.10 },
    husky:    { freq:  8.4, hip: 0.58, knee: 0.74, speed: 0.86, rock: 0.055, bob: 0.020, sway: 0.12 },
    bear:     { freq:  5.4, hip: 0.44, knee: 0.52, speed: 0.46, rock: 0.105, bob: 0.026, sway: 0.18 },
    hedgehog: { freq: 13.0, hip: 0.40, knee: 0.56, speed: 0.52, rock: 0.030, bob: 0.010, sway: 0.06 }
};

/* ---------------------------------------------------------------
   SPECIES BEHAVIOUR

   Each animal runs its own state machine over the skeletal clips baked into
   its GLB (idle / look / walk / sniff / sit / sleep / eat / react). The
   profiles below differ on purpose: a bear cub lumbers and sits on its
   haunches, a terrier works in short excited bursts, a husky ranges and
   sniffs, a hedgehog scuttles, pauses constantly and prefers shelter.

   References: terrier = high-energy companion breed, frequent short play
   bursts and play bows; husky = working breed, exploratory, high sniffing
   drive; brown bear cub = plantigrade, slow lumbering gait, sits upright to
   investigate; European hedgehog = nocturnal insectivore, slow scuttling
   gait, near-constant nose work, curls when startled.
   --------------------------------------------------------------- */
const BEHAVIOUR = {
    iggybyte: {           // Boston Terrier - energetic, social, short bursts
        speed: 0.46, turn: 3.6, clipRate: 1.30, stride: 0.55,
        dwell: [1.1, 2.4], roam: 0.72,
        idleMix: [['idle', 0.26], ['look', 0.20], ['walk', 0.30], ['sniff', 0.14], ['sit', 0.10]],
        playClip: 'walk', playRate: 1.75, eatClip: 'eat', restClip: 'sit', sleepClip: 'sleep',
        patrolRate: 1.5, startle: null
    },
    kodavolt: {           // Husky - exploratory, ranges further, heavy nose use
        speed: 0.54, turn: 2.8, clipRate: 1.10, stride: 0.70,
        dwell: [1.6, 3.4], roam: 0.86,
        idleMix: [['idle', 0.20], ['look', 0.22], ['walk', 0.34], ['sniff', 0.20], ['sit', 0.04]],
        playClip: 'walk', playRate: 1.55, eatClip: 'eat', restClip: 'sit', sleepClip: 'sleep',
        patrolRate: 1.3, startle: null
    },
    bramcore: {           // Brown bear cub - slow, heavy, investigates by sitting up
        speed: 0.26, turn: 1.6, clipRate: 0.80, stride: 0.95,
        dwell: [2.4, 4.6], roam: 0.60,
        idleMix: [['idle', 0.26], ['look', 0.16], ['walk', 0.26], ['sniff', 0.20], ['sit', 0.12]],
        playClip: 'sniff', playRate: 1.0, eatClip: 'eat', restClip: 'sit', sleepClip: 'sleep',
        patrolRate: 0.85, startle: null
    },
    spikenode: {          // Hedgehog - scuttles, pauses constantly, curls up
        speed: 0.16, turn: 2.2, clipRate: 1.5, stride: 0.22,
        dwell: [0.8, 1.8], roam: 0.52,
        idleMix: [['sniff', 0.34], ['idle', 0.22], ['walk', 0.26], ['look', 0.10], ['sleep', 0.08]],
        playClip: 'sniff', playRate: 1.2, eatClip: 'eat', restClip: 'sleep', sleepClip: 'sleep',
        patrolRate: 1.1, startle: 'sleep'   // curls down rather than bolting
    }
};

/* Where the visitor is, so a newly spawned animal looks at them. */
function visitorHeading() {
    if (!camera) return 0;
    return Math.atan2(camera.position.x - HAB.CX, camera.position.z - HAB.CZ);
}

function pickWeighted(mix) {
    let r = Math.random(), acc = 0;
    for (let i = 0; i < mix.length; i++) { acc += mix[i][1]; if (r <= acc) return mix[i][0]; }
    return mix[0][0];
}

/* Clips that are a POSE, not a cycle. Measured in the exported GLB: 'sit'
   ends 65.9 degrees away from where it starts and 'sleep' 57.3 degrees,
   because an animal that sits down stays sat. Looping them made the rig snap
   back to neutral and re-settle every cycle - that was the twitch. Every
   other clip measures 0.0-0.2 degrees end-to-start and loops safely. */
const POSE_CLIPS = { sit: 1, sleep: 1 };

/* Crossfade to a clip. Returns false if the model does not have it. */
function playClip(p, name, rate, loopOnce) {
    if (!p.actions) return false;
    const next = p.actions[name];
    if (!next) return false;
    const once = loopOnce !== undefined ? !!loopOnce : !!POSE_CLIPS[name];
    /* Guard on p.current ALONE. Using next.isRunning() here was the second
       half of the twitch: a LoopOnce action with clampWhenFinished reports
       isRunning() === false once it settles, so every subsequent frame fell
       through to reset() and replayed the clip - snapping the rig back to
       neutral and re-settling, forever. Measured as 65.8 degree jumps, and 35
       of them in nine seconds on the hedgehog. */
    if (p.current === name) { next.timeScale = rate; return true; }
    const prev = p.current ? p.actions[p.current] : null;
    next.reset();
    next.timeScale = rate || 1;
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;          // hold the final pose, do not rewind
    // a longer fade into a settled pose reads as the animal easing down
    next.fadeIn(once ? 0.45 : 0.28).play();
    if (prev && prev !== next) prev.fadeOut(once ? 0.45 : 0.28);
    p.current = name;
    return true;
}

function newTarget(p, B) {
    const r = HAB.R * B.roam * (0.35 + Math.random() * 0.65);
    const a = Math.random() * Math.PI * 2;
    const lim = Math.max(0.05, HAB.R - 0.08 - (p.rad || 0.3));
    const rr = Math.min(r, lim);
    return { x: HAB.CX + Math.sin(a) * rr, z: HAB.CZ + Math.cos(a) * rr };
}

function setState(p, st, dur) {
    p.state = st;
    p.stateUntil = clock.getElapsedTime() + dur;
}

/* The one update for model-backed critters. */
function animateCritterModel(t, dt, p) {
    const B = BEHAVIOUR[p.id] || BEHAVIOUR.iggybyte;
    if (p.mixer) p.mixer.update(dt);

    /* Commanded actions own the animal until they finish. Without this the
       idle controller could cut into an unfinished eat or rest, which looked
       like the animal changing its mind mid-action. */
    const COMMANDED = { EAT:1, REACT:1, APPROACH:1, PLAY:1, PATROL:1, REST:1, SLEEP:1 };
    p.busy = !!COMMANDED[p.state] && clock.getElapsedTime() < critterState.until;

    // ---- an action from a pet button overrides autonomous behaviour ----
    if (critterState.action !== 'idle' && critterState.action !== p.lastCmd) {
        p.lastCmd = critterState.action;
        const a = critterState.action;
        if (a === 'feed') {
            p.target = null; setState(p, 'EAT', 3.2);
        } else if (a === 'play') {
            // head for the toy first, then play
            if (toyGroup) p.target = { x: HAB.CX + toyGroup.position.x, z: HAB.CZ + toyGroup.position.z };
            setState(p, 'APPROACH', 4.5);
        } else if (a === 'train') {                 // PATROL
            p.target = newTarget(p, B); p.patrolLeft = 3; setState(p, 'PATROL', 7.0);
        } else if (a === 'sleep') {                 // RECHARGE
            p.target = null; setState(p, 'REST', 6.0);
        } else if (a === 'pet') {
            p.target = null; setState(p, 'REACT', 2.2);
        }
    }
    if (critterState.action === 'idle') p.lastCmd = null;

    if (p.state === undefined) { setState(p, 'IDLE', 1.0); p.heading = visitorHeading(); }

    const done = t > p.stateUntil;
    let moving = false;

    switch (p.state) {
        case 'EAT':
            playClip(p, B.eatClip, 1.0);
            if (done) setState(p, 'REACT', 1.6);
            break;

        case 'REACT':
            playClip(p, 'react', 1.0);
            if (done) setState(p, 'IDLE', 1.2);
            break;

        case 'APPROACH': {
            moving = true;
            if (!p.target || p.arrived) { setState(p, 'PLAY', 3.0); p.arrived = false; }
            break;
        }

        case 'PLAY':
            playClip(p, B.playClip, B.playRate);
            if (toyParts && toyGroup && toyParts.bob) {
                toyGroup.position.y = HAB.FLOOR + toyParts.rest + Math.abs(Math.sin(t * 6.5)) * 0.10;
                toyGroup.rotation.x = t * 2.4;
            }
            if (done) setState(p, 'IDLE', 1.4);
            break;

        case 'PATROL':
            moving = true;
            if (p.arrived) {
                p.arrived = false;
                if ((p.patrolLeft = (p.patrolLeft || 0) - 1) > 0) {
                    p.target = newTarget(p, B);
                } else { setState(p, 'SNIFF', 1.8); }
            }
            if (done) setState(p, 'IDLE', 1.2);
            break;

        case 'REST':
            p.target = null;
            playClip(p, B.restClip, 0.8);
            if (done) setState(p, 'SLEEP', 4.0);
            break;

        case 'SLEEP':
            p.target = null;
            playClip(p, B.sleepClip, 0.7);
            if (done) setState(p, 'IDLE', 1.2);
            break;

        case 'SNIFF':
            playClip(p, 'sniff', 1.0);
            if (done) setState(p, 'IDLE', 1.0);
            break;

        case 'WALK':
            moving = true;
            if (p.arrived || done) { p.arrived = false; setState(p, 'IDLE', 0.8); }
            break;

        default: {   // IDLE - choose the next autonomous behaviour
            playClip(p, 'idle', 1.0);
            if (done) {
                /* Pick a DIFFERENT activity from last time, and respect a
                   per-activity cooldown. Re-rolling freely is what produced
                   the same two or three actions on a short loop. */
                p.recent = p.recent || {};
                let pick = null;
                for (let tries = 0; tries < 6; tries++) {
                    const c = pickWeighted(B.idleMix);
                    const cool = (p.recent[c] || 0);
                    if (c !== p.lastPick && t > cool) { pick = c; break; }
                }
                if (!pick) pick = pickWeighted(B.idleMix);
                p.lastPick = pick;
                p.recent[pick] = t + 6 + Math.random() * 7;    // do not revisit soon
                const d = B.dwell[0] + Math.random() * (B.dwell[1] - B.dwell[0]);
                if (pick === 'walk') { p.target = newTarget(p, B); setState(p, 'WALK', d + 2.5); }
                else if (pick === 'sniff') setState(p, 'SNIFF', d);
                else if (pick === 'look')  setState(p, 'LOOK', d);
                else if (pick === 'sit')   setState(p, 'REST', d + 1.0);
                else if (pick === 'sleep') setState(p, 'SLEEP', d + 1.5);
                else setState(p, 'IDLE', d);
            }
            break;
        }
    }
    if (p.state === 'LOOK') { playClip(p, 'look', 1.0); if (done) setState(p, 'IDLE', 1.0); }

    // ---- locomotion: body moves, legs drive it, speed matches the clip ----
    if (moving && p.target) {
        const dx = p.target.x - critterGroup.position.x;
        const dz = p.target.z - critterGroup.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.06) {
            p.arrived = true;
        } else {
            p.heading = Math.atan2(dx, dz);
            /* Accelerate away and ease into the stop. Constant velocity with
               an instant halt is most of what read as "mechanical": a real
               animal builds speed and slows as it arrives. */
            const top = B.speed * (p.state === 'APPROACH' ? 1.25 : 1.0);
            const arrive = Math.min(1, d / 0.35);              // slow near the target
            const want = top * (0.35 + 0.65 * arrive);
            p.vel = (p.vel || 0) + (want - (p.vel || 0)) * Math.min(1, dt * 2.6);
            const step = Math.min(d, p.vel * dt);
            critterGroup.position.x += Math.sin(p.heading) * step;
            critterGroup.position.z += Math.cos(p.heading) * step;
            // clip rate tracks ground speed, so the stride matches the travel
            playClip(p, 'walk', B.clipRate * (p.vel / Math.max(0.05, B.speed)));
        }
    }

    /* Walking must not keep cycling once the animal has stopped - a walk clip
       playing under a stationary body is the classic skating artefact. */
    if (!moving || !p.target) {
        p.vel = (p.vel || 0) * Math.max(0, 1 - dt * 4.0);
        if (p.current === 'walk' && p.vel < 0.04) playClip(p, 'idle', 1.0);
    }

    // ---- turn smoothly toward the heading ----
    if (p.heading === undefined) p.heading = visitorHeading();
    let dh = p.heading - critterGroup.rotation.y;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    critterGroup.rotation.y += dh * Math.min(1, dt * B.turn);

    // ---- containment: measured reach, never through the glass ----
    const reach = (p.rad || 0.30) * 1.06;
    const limit = Math.max(0, HAB.R - 0.07 - reach);
    const ox = critterGroup.position.x - HAB.CX, oz = critterGroup.position.z - HAB.CZ;
    const rr = Math.hypot(ox, oz);
    if (rr > limit) {
        critterGroup.position.x = HAB.CX + ox / rr * limit;
        critterGroup.position.z = HAB.CZ + oz / rr * limit;
        p.arrived = true;
    }
    critterGroup.position.y += (HAB.FLOOR - critterGroup.position.y) * Math.min(1, dt * 9);

    // toy idles when it is not being played with
    if (toyParts && toyGroup && p.state !== 'PLAY') {
        toyGroup.position.y += (HAB.FLOOR + toyParts.rest +
            (toyParts.bob ? Math.sin(t * 1.5) * 0.03 : 0) - toyGroup.position.y) * Math.min(1, dt * 9);
        if (toyParts.kind === 'puzzle' && toyParts.shells) {
            toyParts.shells[0].rotation.y = t * 0.9;
            toyParts.shells[1].rotation.z = t * 0.7;
        }
    }
}

function animateCritter(t, dt) {
    if (!critterParts || !critterGroup) return;
    if (critterParts.isModel) return animateCritterModel(t, dt, critterParts);
    const p = critterParts, L = p.look, sp = p.species;
    const G = GAIT[sp] || GAIT.terrier;
    const k = Math.min(1, dt * 9);
    if (t > critterState.until && critterState.action !== 'idle') {
        critterState.action = 'idle';
        critterState.target = null;
    }
    const a = critterState.action;
    critterState.react *= (1 - Math.min(1, dt * 1.6));

    // ---- always on: breathing, blinking, nose ----
    const breath = Math.sin(t * 1.9 * L.pace);
    p.torso.scale.y = 0.95 + breath * 0.022;
    p.torso.scale.x = 1.0 + breath * 0.014;

    if (t > critterState.blinkNext) {
        critterState.blink = 1;
        critterState.blinkNext = t + 1.6 + Math.random() * 3.4;
    }
    critterState.blink = Math.max(0, critterState.blink - dt * 8);
    // the fur lid slides down over the eye rather than the eye squashing
    const shut = a === 'rest' ? 1 : critterState.blink;
    p.brows.forEach(function (lid, i) {
        const open = p.plan.eyeR * 0.95, closed = -p.plan.eyeR * 0.18;
        const want = open + (closed - open) * shut;
        lid.position.y += (want - lid.position.y) * Math.min(1, dt * 18);
    });
    // hedgehogs sniff constantly; the others twitch now and then
    if (p.nose) {
        const sniff = sp === 'hedgehog' ? (0.5 + 0.5 * Math.sin(t * 11)) * 0.6
                                        : (Math.sin(t * 0.8) > 0.93 ? 1 : 0) * 0.4;
        p.nose.scale.set(1.25, 0.9 + sniff * 0.12, 0.85 + sniff * 0.10);
    }

    // ---- pose targets ----
    let bodyY = 0, bodyPitch = 0, bodyRoll = 0, bodyYaw = 0;
    let headPitch = 0, headYaw = 0, headRoll = 0, jawOpen = 0;
    let earFlick = 0, tailWag = 0, tailLift = 0;
    let gait = 0, gaitMul = 1, browLift = 0;

    if (a === 'play') {
        const tx = critterState.target ? critterState.target.x - (critterGroup.position.x - HAB.CX) : 0;
        const tz = critterState.target ? critterState.target.z - (critterGroup.position.z - HAB.CZ) : 0;
        const d = Math.hypot(tx, tz);
        if (d > 0.14) {
            critterState.heading = Math.atan2(tx, tz);
            const step = Math.min(d, dt * G.speed * L.pace);
            critterGroup.position.x += Math.sin(critterState.heading) * step;
            critterGroup.position.z += Math.cos(critterState.heading) * step;
            gait = 1; gaitMul = 1.15;
            tailWag = 1.1 * L.wag; tailLift = 0.30;
            headPitch = -0.08;
        } else {
            // play bow then bounce -- a real dog invitation
            const ph = (t * 1.6) % 2;
            if (ph < 0.8 && sp !== 'hedgehog') {
                bodyPitch = 0.42; headPitch = -0.30; tailWag = 1.5 * L.wag; tailLift = 0.5;
            } else {
                bodyY = Math.abs(Math.sin(t * 6.4 * L.bounce)) * 0.085 * L.bounce;
                bodyPitch = -0.16 + Math.sin(t * 6.4) * 0.10;
                gait = 0.5; gaitMul = 1.3;
                tailWag = 1.6 * L.wag; tailLift = 0.55;
            }
            jawOpen = 0.26 + Math.sin(t * 8) * 0.09;
            earFlick = 0.32; browLift = 0.5;
        }
    } else if (a === 'feed') {
        headPitch = 0.58; bodyPitch = 0.08;
        jawOpen = Math.max(0, Math.sin(t * (sp === 'bear' ? 7 : 10))) * 0.38;
        tailWag = 0.7 * L.wag; tailLift = 0.15; earFlick = 0.12;
        headYaw = Math.sin(t * 1.4) * 0.08;
    } else if (a === 'rest') {
        // curls down on one side; the hedgehog tucks instead
        if (sp === 'hedgehog') {
            bodyY = -(p.hipY - 0.03); bodyPitch = 0.30; bodyRoll = 0.10;
            headPitch = 0.55;
        } else {
            bodyY = -(p.hipY - 0.045);
            bodyPitch = 0.05; bodyRoll = 0.34;
            headPitch = 0.26; headYaw = 0.34; headRoll = 0.16;
        }
        tailWag = 0.08; tailLift = -0.30;
    } else if (a === 'pet' || critterState.react > 0.05) {
        headPitch = -0.24;
        headYaw = Math.sin(t * 2.0) * 0.20;
        headRoll = Math.sin(t * 1.3) * 0.16;          // the head tilt
        tailWag = 1.7 * L.wag; tailLift = 0.55;
        earFlick = 0.45; browLift = 0.85;
        jawOpen = 0.16 + Math.sin(t * 5.5) * 0.07;
        bodyY = Math.abs(Math.sin(t * 4.0)) * 0.028 * L.bounce;
    } else {
        // ---- idle: stand, look about, sit, wander ----
        const cycle = (t * 0.085 + L.curious * 0.37) % 1;
        if (cycle > 0.66) {                            // sitting
            bodyY = -p.hipY * 0.26; bodyPitch = -0.26;
            tailWag = 0.30 * L.wag;
            headYaw = Math.sin(t * 0.42 * L.curious) * 0.42;
            headPitch = Math.sin(t * 0.63) * 0.07;
            headRoll = Math.sin(t * 0.31) * 0.10;
        } else {
            bodyY = Math.sin(t * 1.5) * 0.008;
            headYaw = Math.sin(t * 0.48 * L.curious) * 0.38;
            headPitch = Math.sin(t * 0.83) * 0.08;
            headRoll = Math.sin(t * 0.37) * 0.09;
            tailWag = 0.5 * L.wag; tailLift = 0.08;
            if (cycle > 0.24 && cycle < 0.52) {        // a short wander
                gait = 1;
                critterState.heading += dt * 0.42;
                const nx = critterGroup.position.x + Math.sin(critterState.heading) * dt * G.speed * 0.34;
                const nz = critterGroup.position.z + Math.cos(critterState.heading) * dt * G.speed * 0.34;
                if (Math.hypot(nx - HAB.CX, nz - HAB.CZ) < HAB.R * 0.5) {
                    critterGroup.position.x = nx; critterGroup.position.z = nz;
                }
            }
        }
        if (Math.sin(t * 0.29) > 0.96) earFlick = 0.5;
    }

    /* ---- containment, from the animal's own measured size ---- */
    const reach = (p.rad || 0.40) * 1.30, tall = (p.top || 0.80) * 1.06;
    const limit = Math.max(0, HAB.R - 0.06 - reach);
    const dx = critterGroup.position.x - HAB.CX, dz = critterGroup.position.z - HAB.CZ;
    let rr = Math.hypot(dx, dz);
    if (rr > limit) {
        critterGroup.position.x = HAB.CX + dx / rr * limit;
        critterGroup.position.z = HAB.CZ + dz / rr * limit;
        rr = limit;
    }
    const headroom = Math.sqrt(Math.max(0, HAB.R * HAB.R - (rr + reach) * (rr + reach)));
    const lift = Math.max(0, Math.min(bodyY, headroom - 0.04 - tall));
    critterGroup.position.y += (Math.max(HAB.FLOOR - 0.02, HAB.FLOOR + lift) - critterGroup.position.y) * k;

    /* ---- gait: diagonal pairs, paws planted, body rocks with the stride ---- */
    const phase = t * G.freq * gaitMul * L.pace;
    if (gait > 0.01) {
        bodyY += Math.abs(Math.sin(phase)) * G.bob * gait;
        bodyRoll += Math.sin(phase) * G.rock * gait;
        bodyYaw += Math.sin(phase * 0.5) * G.sway * gait * 0.5;
    }
    p.legs.forEach(function (Lg, i) {
        const off = (i === 0 || i === 3) ? 0 : Math.PI;   // diagonal pairs
        let hipA = 0, kneeA = 0;
        if (gait > 0.01) {
            const s = Math.sin(phase + off);
            hipA = s * G.hip * gait;
            // knee only folds on the swing half, so the planted paw stays put
            kneeA = Math.max(0, Math.sin(phase + off + 1.0)) * G.knee * gait;
        } else if (a === 'rest') {
            hipA = Lg.front ? 0.85 : -0.62; kneeA = Lg.front ? 0.55 : 1.05;
        } else if (bodyPitch < -0.2) {                    // sitting: hocks fold
            hipA = Lg.front ? 0.22 : -0.78; kneeA = Lg.front ? 0.0 : 1.28;
        } else if (bodyPitch > 0.3) {                     // play bow: front down
            hipA = Lg.front ? -0.34 : 0.10; kneeA = Lg.front ? 0.70 : 0.0;
        }
        Lg.hip.rotation.x += (hipA - Lg.hip.rotation.x) * k;
        Lg.knee.rotation.x += (kneeA - Lg.knee.rotation.x) * k;
        // keep the paw level with the ground through the stride
        if (Lg.paw) Lg.paw.rotation.x += ((-hipA - kneeA) * 0.55 - Lg.paw.rotation.x) * k;
    });

    // ---- drive the rig ----
    critterGroup.rotation.y += (critterState.heading - critterGroup.rotation.y) * Math.min(1, dt * 4);
    p.body.position.y += (Math.min(0, bodyY) - p.body.position.y) * k;
    p.body.rotation.x += (bodyPitch - p.body.rotation.x) * k;
    p.body.rotation.z += (bodyRoll - p.body.rotation.z) * k;
    p.body.rotation.y += (bodyYaw - p.body.rotation.y) * k;
    p.neck.rotation.x += (headPitch * 0.42 - p.neck.rotation.x) * k;
    p.head.rotation.x += (headPitch * 0.58 - p.head.rotation.x) * k;
    p.head.rotation.y += (headYaw - p.head.rotation.y) * k;
    p.head.rotation.z += (headRoll - p.head.rotation.z) * k;
    p.jaw.rotation.x += (jawOpen - p.jaw.rotation.x) * Math.min(1, dt * 16);

    p.ears.forEach(function (e, i) {
        const side = i ? -1 : 1;
        const base = sp === 'bear' || sp === 'hedgehog' ? 0 : -0.22 * side;
        const flick = earFlick * (0.22 + Math.sin(t * 8.5 + i * 2.1) * 0.20);
        e.rotation.z += (base - flick * side - e.rotation.z) * k;
        e.rotation.x += (-browLift * 0.10 - e.rotation.x) * k;
    });

    const wagHz = sp === 'bear' ? 4.5 : sp === 'hedgehog' ? 5 : 8;
    p.tailBase.rotation.y += (Math.sin(t * wagHz * L.wag) * tailWag - p.tailBase.rotation.y)
                             * Math.min(1, dt * 14);
    const tBase = sp === 'husky' ? -0.70 : sp === 'bear' ? -0.40 : -0.55;
    p.tailBase.rotation.x += (tBase - tailLift - p.tailBase.rotation.x) * k;
    p.tailMid.rotation.y = Math.sin(t * wagHz * L.wag - 0.5) * tailWag * 0.75;

    // the outer coat lags a touch behind the body, so fluff looks loose
    if (p.fluff && p.fluff.length) {
        const lag = 1 + Math.sin(t * 2.2) * 0.008;
        for (let i = 0; i < p.fluff.length; i++) p.fluff[i].scale.setScalar(
            p.fluff[i].userData.base || (p.fluff[i].userData.base = p.fluff[i].scale.x)
        );
        for (let i = 0; i < p.fluff.length; i++) p.fluff[i].scale.multiplyScalar(lag);
    }

    // ---- toy idle behaviour ----
    if (toyParts && toyGroup && a !== 'play') {
        toyGroup.position.y += (HAB.FLOOR + toyParts.rest +
            (toyParts.bob ? Math.sin(t * 1.5) * 0.03 : 0) - toyGroup.position.y) * k;
        if (toyParts.kind === 'puzzle' && toyParts.shells) {
            toyParts.shells[0].rotation.y = t * 0.9;
            toyParts.shells[1].rotation.z = t * 0.7;
        }
        if (toyParts.kind === 'ball') toyGroup.rotation.x = t * 0.6;
    } else if (toyParts && toyGroup && a === 'play' && toyParts.bob) {
        toyGroup.position.y = HAB.FLOOR + toyParts.rest + Math.abs(Math.sin(t * 7.5)) * 0.16;
        toyGroup.rotation.x = t * 3.0; toyGroup.rotation.z = t * 1.7;
    }
}

/* ---------------------------------------------------------------
   TELEPORT: pod -> habitat dome

   Selecting a critter does not swap the model instantly. The pod charges,
   a holographic column spins up, the dog materialises inside the pod, rides
   a beam across the room and lands in the dome, which flashes in response.
   Timings are in seconds from the start of the sequence.
   --------------------------------------------------------------- */
const TP = { CHARGE: 0.85, FORM: 1.55, FLY: 2.45, LAND: 3.05 };
const POD_AT = { x: 3.05, y: 0.42, z: -0.95 };
let podFX = null;
let teleport = { active: false, t0: 0, warm: 0 };

function buildTeleportFX() {
    // Holographic energy column inside the pod tube
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.46, 1.34, 28, 1, true),
                 new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: 0,
                                               side: THREE.DoubleSide, depthWrite: false,
                                               blending: THREE.AdditiveBlending }));
    col.position.set(POD_AT.x, 0.88, POD_AT.z); col.castShadow = false;
    col.renderOrder = 3; scene.add(col);

    // Pad glow under the pod
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.50, 36),
                 new THREE.MeshBasicMaterial({ color: 0xbaffd1, transparent: true, opacity: 0,
                                               depthWrite: false, blending: THREE.AdditiveBlending }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(POD_AT.x, 0.145, POD_AT.z);
    pad.renderOrder = 3; scene.add(pad);

    // Arced transit beam from the pod to the dome
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(POD_AT.x, 0.75, POD_AT.z),
        new THREE.Vector3((POD_AT.x + HAB.CX) / 2, 1.95, (POD_AT.z + HAB.CZ) / 2),
        new THREE.Vector3(HAB.CX, HAB.FLOOR + 0.35, HAB.CZ)
    ]);
    const beam = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.055, 10, false),
                 new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0,
                                               depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.castShadow = false; beam.renderOrder = 3; scene.add(beam);

    // Arrival flash in the dome
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14),
                  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0,
                                                depthWrite: false, blending: THREE.AdditiveBlending }));
    flash.position.set(HAB.CX, HAB.FLOOR + 0.35, HAB.CZ);
    flash.castShadow = false; flash.renderOrder = 4; scene.add(flash);

    const podLight = new THREE.PointLight(0x7dffb0, 0, 3.2, 2.0);
    podLight.position.set(POD_AT.x, 0.9, POD_AT.z); scene.add(podLight);

    podFX = { col: col, pad: pad, beam: beam, flash: flash, light: podLight, curve: curve };
}

/* Called by the site when the visitor picks a critter. */
export function spawnCritter3D(id) {
    setCritter3D(id);
    if (!podFX || !critterGroup) return;
    teleport.active = true;
    teleport.t0 = clock.getElapsedTime();
    /* Building a critter creates ~50 new meshes, and the first frame that
       renders them pays for shader compilation -- measured at ~1.4s. Starting
       the clock immediately meant that single stalled frame swallowed the
       charge and materialise phases, so the dog appeared already in flight.
       Hold the sequence at its first phase for a few frames to absorb it. */
    teleport.warm = 3;
    critterGroup.visible = false;
    critterGroup.scale.setScalar(0.001);
}

function animateTeleport(t) {
    if (!podFX) return;
    const F = podFX;
    if (!teleport.active) {
        // resting state: everything dark, rings handled by the normal tick
        F.col.material.opacity  += (0 - F.col.material.opacity) * 0.15;
        F.pad.material.opacity  += (0 - F.pad.material.opacity) * 0.15;
        F.beam.material.opacity += (0 - F.beam.material.opacity) * 0.2;
        F.flash.material.opacity += (0 - F.flash.material.opacity) * 0.2;
        F.light.intensity += (0 - F.light.intensity) * 0.15;
        return;
    }
    if (teleport.warm > 0) {
        // keep pinning t0 to now until the build hitch has passed
        teleport.warm--; teleport.t0 = t;
    }
    const e = t - teleport.t0;
    const sc = critterParts ? critterParts.scale : 1.15;

    if (e < TP.CHARGE) {                       // 1-3: lights pulse, column spins up
        const u = e / TP.CHARGE;
        const pulse = 0.5 + 0.5 * Math.sin(e * 22);
        F.col.material.opacity = 0.16 * u + 0.10 * u * pulse;
        F.pad.material.opacity = 0.30 * u + 0.18 * pulse * u;
        F.light.intensity = 2.6 * u * (0.6 + 0.4 * pulse);
        F.col.rotation.y = e * 7;
        if (critterGroup) critterGroup.visible = false;
    } else if (e < TP.FORM) {                  // 4-5: the dog materialises in the pod
        const u = (e - TP.CHARGE) / (TP.FORM - TP.CHARGE);
        F.col.material.opacity = 0.34;
        F.pad.material.opacity = 0.46;
        F.light.intensity = 3.0;
        F.col.rotation.y = e * 9;
        if (critterGroup) {
            critterGroup.visible = true;
            // flicker in rather than pop in
            const flick = u > 0.75 ? 1 : (Math.sin(e * 46) > -0.25 ? 1 : 0.25);
            critterGroup.scale.setScalar(sc * (0.25 + 0.75 * u) * flick);
            critterGroup.position.set(POD_AT.x, POD_AT.y + (1 - u) * 0.18, POD_AT.z);
            critterGroup.rotation.y = u * Math.PI * 2;
        }
    } else if (e < TP.FLY) {                   // 6: rides the beam across
        const u = (e - TP.FORM) / (TP.FLY - TP.FORM);
        const s = u * u * (3 - 2 * u);         // smoothstep
        F.beam.material.opacity = 0.55 * Math.sin(Math.PI * u);
        F.col.material.opacity = 0.34 * (1 - u);
        F.pad.material.opacity = 0.46 * (1 - u);
        F.light.intensity = 3.0 * (1 - u);
        if (critterGroup) {
            const pt = F.curve.getPoint(s);
            critterGroup.position.copy(pt);
            critterGroup.scale.setScalar(sc * (1 - 0.35 * Math.sin(Math.PI * u)));
            critterGroup.rotation.y += 0.22;
        }
    } else if (e < TP.LAND) {                  // 7-8: lands, dome flashes
        const u = (e - TP.FLY) / (TP.LAND - TP.FLY);
        F.beam.material.opacity = 0.55 * (1 - u);
        F.flash.material.opacity = 0.75 * (1 - u);
        if (habitatLight) habitatLight.intensity = 1.5 + 5.5 * (1 - u);
        if (critterGroup) {
            critterGroup.position.set(HAB.CX, HAB.FLOOR, HAB.CZ);
            // squash-and-stretch landing
            const sq = 1 + Math.sin(Math.PI * u) * 0.22;
            critterGroup.scale.set(sc * sq, sc / sq, sc * sq);
            critterGroup.rotation.y = 0;
        }
    } else {                                   // done
        teleport.active = false;
        if (critterGroup) {
            critterGroup.visible = true;
            critterGroup.scale.setScalar(sc);
            critterGroup.position.set(HAB.CX, HAB.FLOOR, HAB.CZ);
        }
        if (habitatLight) habitatLight.intensity = 1.5;
        critterState.action = 'pet';           // greets the visitor on arrival
        critterState.react = 1;
        critterState.until = t + 2.2;
    }
}

/* ---------------------------------------------------------------
   FIREPLACE

   The room is panelled in wood, so this is a sealed electric unit: a
   steel firebox set in a slate (noncombustible) surround, glazed at the
   front, with the wooden mantel held clear of the opening. No open flame
   ever touches timber. It sits in the alcove between the server rack and
   the wall shelf, clear of the arcade, desk, pod and dome.

   The flame is a handful of additive planes, not a particle system, and
   there is exactly ONE dynamic light, switched off with the fire.
   --------------------------------------------------------------- */
let fireplaceFX = null;
let fireplaceOn = true;

function buildFireplace() {
    /* Left wall, in the gap between the 3D printer (ends z -0.12) and the
       mini-fridge (starts z 0.84). The back-wall alcove was tried first and
       measured only 16% visible from the fixed camera -- the teleporter pod
       stands directly in front of it. This spot measures 84%, and the hearth
       reads as the cosy corner it is meant to be.
       Rotated a quarter turn so the firebox faces into the room. */
    const g = group('fireplace', -3.45, 0, 0.56);   // +0.20z: 6cm from the printer
    g.rotation.y = Math.PI / 2;
    /* The gap is 0.96m, so the widest part (the mantel, W + 0.30) is held to
       0.84m, leaving ~6cm either side. */
    const W = 0.54, H = 1.05, D = 0.40;

    const slate  = mat.plastic(0x2b2b31, 0.82);
    const steel  = mat.metal(0x1c1c22, 0.44);
    const mantelMat = pbr('dark_wood', { repeat: [1.2, 0.3], rough: 0.7 });

    // slate hearth + surround (the noncombustible shell)
    box(W + 0.20, 0.09, D + 0.26, slate, 0, 0.045, 0.07, g);          // hearth pad
    box(W, H, 0.10, slate, 0, H / 2 + 0.09, -D / 2, g);               // back slab
    [-1, 1].forEach(function (s) {
        box(0.09, H, D, slate, (W / 2 - 0.045) * s, H / 2 + 0.09, 0, g);  // jambs
    });
    box(W, 0.16, D, slate, 0, H + 0.01, 0, g);                        // lintel

    // steel firebox recessed behind the slate
    box(W - 0.18, H - 0.42, 0.04, steel, 0, 0.62, -D / 2 + 0.07, g);
    [-1, 1].forEach(function (s) {
        box(0.04, H - 0.42, D - 0.14, steel, (W / 2 - 0.11) * s, 0.62, -0.02, g);
    });
    box(W - 0.18, 0.04, D - 0.14, steel, 0, 0.21, -0.02, g);          // firebox floor

    // wooden mantel, held 0.22 clear of the opening
    const mantel = box(W + 0.30, 0.10, D + 0.20, mantelMat, 0, H + 0.14, 0.04, g);
    mantel.castShadow = true;
    box(W + 0.24, 0.05, D + 0.14, mantelMat, 0, H + 0.07, 0.02, g);   // mantel shelf lip

    // ember bed
    const embers = [];
    for (let i = 0; i < 12; i++) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.018 + Math.random() * 0.016, 8, 6),
                   new THREE.MeshStandardMaterial({ color: 0x1a0d06, emissive: 0xff5a14,
                                                    emissiveIntensity: 1.6, roughness: 0.9 }));
        e.position.set((Math.random() - 0.5) * (W - 0.26), 0.245,
                       -0.06 + (Math.random() - 0.5) * 0.16);
        e.castShadow = false; g.add(e); embers.push(e);
    }
    // ceramic log set
    [[-0.17, 0.30, 0.42], [0.14, 0.28, -0.3], [0.0, 0.33, 0.1]].forEach(function (l) {
        const log = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.30, 5, 9),
                     new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.95 }));
        log.rotation.z = Math.PI / 2; log.rotation.y = l[2];
        log.position.set(l[0], l[1], -0.04); log.castShadow = false; g.add(log);
    });

    // flame: layered additive sheets that rise and flicker
    const flames = [];
    for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.068 - i * 0.006, 0.26 + i * 0.038, 8, 1, true),
                   new THREE.MeshBasicMaterial({ color: i < 2 ? 0xffd27a : 0xff7a1e,
                                                 transparent: true, opacity: 0.42,
                                                 depthWrite: false, side: THREE.DoubleSide,
                                                 blending: THREE.AdditiveBlending }));
        f.position.set((i - 2) * 0.072, 0.37 + i * 0.013, -0.05);
        f.castShadow = false; f.renderOrder = 3; g.add(f); flames.push(f);
    }
    // glazed front (sealed unit)
    const glassF = box(W - 0.14, H - 0.46, 0.012, mat.tintGlass(0x11131a), 0, 0.62, D / 2 - 0.05, g);
    glassF.castShadow = false;

    // the single warm light
    const fireLight = new THREE.PointLight(0xff8a3c, 2.2, 4.2, 2.0);
    fireLight.position.set(0, 0.55, 0.26); g.add(fireLight);

    g.name = 'fireplace';
    interactive(g, '🔥 ELECTRIC HEARTH // SWITCH ON OR OFF',
                function () { window.toggleFireplace && window.toggleFireplace(); }, 0xff8a3c);

    fireplaceFX = { flames: flames, embers: embers, light: fireLight, glass: glassF };
}

export function setFireplace(on) {
    fireplaceOn = !!on;
    if (!fireplaceFX) return;
    fireplaceFX.flames.forEach(function (f) { f.visible = fireplaceOn; });
    if (!fireplaceOn) {
        fireplaceFX.light.intensity = 0;
        fireplaceFX.embers.forEach(function (e) { e.material.emissiveIntensity = 0.04; });
    }
    return fireplaceOn;
}

export function toggleFireplace3D() { return setFireplace(!fireplaceOn); }

function animateFireplace(t) {
    if (!fireplaceFX || !fireplaceOn) return;
    const F = fireplaceFX;
    for (let i = 0; i < F.flames.length; i++) {
        const f = F.flames[i], ph = i * 1.7;
        f.scale.y = 0.82 + Math.sin(t * 7.3 + ph) * 0.20 + Math.sin(t * 17 + ph) * 0.07;
        f.scale.x = 0.92 + Math.sin(t * 9.1 + ph) * 0.12;
        f.position.x = (i - 2) * 0.072 + Math.sin(t * 3.1 + ph) * 0.014;
        f.material.opacity = 0.42 + Math.abs(Math.sin(t * 6.1 + ph)) * 0.26;
    }
    for (let i = 0; i < F.embers.length; i++) {
        F.embers[i].material.emissiveIntensity = 1.1 + Math.sin(t * 2.4 + i * 1.3) * 0.75;
    }
    // light flickers with the flames, cheaply
    F.light.intensity = 2.0 + Math.sin(t * 8.2) * 0.28 + Math.sin(t * 19.3) * 0.12;
}

// ---------------------------------------------------------------
// RAYCAST PICKING - hover highlight, tooltip, click
// ---------------------------------------------------------------
function setEmissiveBoost(root, on) {
    root.traverse(function (c) {
        if (!c.isMesh || !c.material) return;
        const m = c.material;
        if (on) {
            if (m.userData._base === undefined) m.userData._base = m.emissiveIntensity || 0;
            if (m.emissive) { m.emissiveIntensity = (m.userData._base || 0) + 0.55; }
            if (!m.emissive || m.userData._base === 0) {
                if (m.userData._col === undefined) m.userData._col = m.color.getHex();
                m.color.offsetHSL(0, 0, 0.055);
            }
        } else {
            if (m.userData._base !== undefined) m.emissiveIntensity = m.userData._base;
            if (m.userData._col !== undefined) { m.color.setHex(m.userData._col); m.userData._col = undefined; }
        }
    });
}
function pick(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    const src = ev.touches ? ev.touches[0] : ev;
    pointer.x = ((src.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((src.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(PICKABLE, false);
    return hits.length ? hits[0].object.userData.pickRoot : null;
}

function onPointerMove(ev) {
    if (!crib3d.ready) return;
    const root = pick(ev);
    if (root === hovered) {
        if (root && window.moveTooltip) window.moveTooltip(ev);
        return;
    }
    if (hovered) { setEmissiveBoost(hovered, false); window.hideTooltip && window.hideTooltip(); }
    hovered = root;
    if (hovered) {
        setEmissiveBoost(hovered, true);
        renderer.domElement.style.cursor = 'pointer';
        window.showTooltip && window.showTooltip(ev, hovered.userData.tooltip || '[ CLICK TO OPEN ]');
    } else {
        renderer.domElement.style.cursor = 'default';
    }
}

function onClick(ev) {
    if (!crib3d.ready) return;
    const root = pick(ev);
    if (!root || !root.userData.action) return;
    // No camera move: the view is fixed, so clicking only runs the action.
    root.userData.action();
}

// Objects that must never be cropped by the cover framing.
const PROTECTED = ['arcade', 'monitorMain', 'monitorSide', 'pcTower', 'keyboard',
                   'habitat', 'pod', 'server', 'ArmChair_01', 'printer', 'fridge',
                   // front row - these sit nearest the camera and were being
                   // clipped by the bottom edge of the frame
                   'boombox', 'Ottoman_01', 'Television_01', 'feeder'];

/* Non-interactive furniture that still must not be cropped - the CRT and the
   boombox read as floating if the cabinet and table under them are cut off by
   the bottom of the frame. */
const PROTECTED_PROPS = ['modern_wooden_cabinet', 'CoffeeTable_01'];

// The one camera direction the room is composed for.
const VIEW_DIR = new THREE.Vector3(0.62, 0.46, 0.78).normalize();
const ROOM_FOCUS = new THREE.Vector3(-0.15, 1.15, -0.55);
let fittedDistance = 14;

function projectedExtent(points) {
    let mx = 0, my = 0;
    for (let i = 0; i < points.length; i++) {
        const v = points[i].clone().project(camera);
        mx = Math.max(mx, Math.abs(v.x));
        my = Math.max(my, Math.abs(v.y));
    }
    return { mx: mx, my: my };
}

/* An object may publish userData.fitBox: a fixed box used for camera framing
   instead of its real bounds. It lets a prop grow visually without moving the
   fixed camera the user signed off on. */
function fitBoxOf(o) {
    if (o.userData && o.userData.fitBox) return o.userData.fitBox.clone();
    return new THREE.Box3().setFromObject(o);
}

function boxCorners(box3) {
    const c = [];
    for (let i = 0; i < 8; i++) {
        c.push(new THREE.Vector3(i & 1 ? box3.max.x : box3.min.x,
                                 i & 2 ? box3.max.y : box3.min.y,
                                 i & 4 ? box3.max.z : box3.min.z));
    }
    return c;
}

/* Cover-style framing: fits the furniture core so it *covers* the viewport --
   the smaller screen axis is filled edge to edge and the larger one overflows
   into the extended loft shell, which is real floor and wall geometry. A
   second pass backs off just enough that no interactive object is clipped. */
function fitCameraToRoom() {
    // Frame what is actually in the room. Fitting the architectural box
    // instead meant distant empty floor and tall walls pushed the camera back
    // and shrank the equipment; this tracks the furniture itself.
    const core = new THREE.Box3();
    for (let i = 0; i < PROTECTED.length; i++) {
        const o = crib3d.objects.get(PROTECTED[i]);
        if (o) core.union(fitBoxOf(o));
    }
    for (let i = 0; i < PROTECTED_PROPS.length; i++) {
        const o = scene.getObjectByName(PROTECTED_PROPS[i]);
        if (o) core.union(fitBoxOf(o));
    }
    if (core.isEmpty()) {
        core.set(new THREE.Vector3(-ROOM.w / 2, 0, -ROOM.d / 2),
                 new THREE.Vector3( ROOM.w / 2, ROOM.h * 0.92, ROOM.d / 2));
    } else {
        core.expandByVector(new THREE.Vector3(0.35, 0.2, 0.35));
    }
    const centre = core.getCenter(new THREE.Vector3());
    const radius = core.getSize(new THREE.Vector3()).length() / 2;

    // Aim at where the furniture actually is rather than the geometric centre
    // of the core box, so the content sits in the middle of frame.
    const contentBox = new THREE.Box3();
    for (let i = 0; i < PROTECTED.length; i++) {
        const o = crib3d.objects.get(PROTECTED[i]);
        if (o) contentBox.union(fitBoxOf(o));
    }
    if (!contentBox.isEmpty()) {
        const c = contentBox.getCenter(new THREE.Vector3());
        ROOM_FOCUS.set(c.x, Math.max(0.9, c.y), c.z);
    } else {
        ROOM_FOCUS.set(centre.x, centre.y * 0.92, centre.z);
    }

    const coreCorners = boxCorners(core);
    const place = function (d) {
        camera.position.copy(ROOM_FOCUS).addScaledVector(VIEW_DIR, d);
        camera.near = Math.max(0.1, d - radius * 3);
        camera.far = d + radius * 6 + 40;
        camera.lookAt(ROOM_FOCUS);
        camera.updateMatrixWorld(true);
        camera.updateProjectionMatrix();
    };

    // Pass 1 - cover: drive the SMALLER projected axis to the frame edge.
    let dist = radius * 2.2;
    for (let i = 0; i < 8; i++) {
        place(dist);
        const e = projectedExtent(coreCorners);
        const cover = Math.min(e.mx, e.my);
        if (Math.abs(cover - 1.0) < 0.01) break;
        dist *= cover / 1.0;
    }

    // Pass 2 - protect: ease back only as far as the worst clipped object needs.
    const guard = [];
    const guardList = PROTECTED.map(function (n) { return crib3d.objects.get(n); })
        .concat(PROTECTED_PROPS.map(function (n) { return scene.getObjectByName(n); }));
    for (let i = 0; i < guardList.length; i++) {
        const o = guardList[i];
        if (!o) continue;
        const b = fitBoxOf(o);
        if (!b.isEmpty()) guard.push.apply(guard, boxCorners(b));
    }
    if (guard.length) {
        for (let i = 0; i < 6; i++) {
            place(dist);
            const e = projectedExtent(guard);
            const worst = Math.max(e.mx, e.my);
            if (worst <= 0.97) break;
            dist *= worst / 0.97;
        }
    }

    place(dist);
    fittedDistance = dist;
    if (controls) { controls.target.copy(ROOM_FOCUS); controls.update(); }
}

export function resetCamera() {
    fitCameraToRoom();
}


// ---------------------------------------------------------------
// ANIMATION LOOP
// ---------------------------------------------------------------
const TICKER_WORDS = ['PAW: SECURE!', 'CRITTERS HQ', 'ZERO TRUST!', '100% UPTIME'];
let tickerPhase = 0;

function animate() {
    renderer.setAnimationLoop(function () {
        const dt = Math.min(clock.getDelta(), 0.1);
        const t = clock.getElapsedTime();

        controls.update();


        // Fans, rotors and anything else that spins
        if (QUALITY[crib3d.quality].spin) {
            for (let i = 0; i < spinners.length; i++) {
                const s = spinners[i];
                s.mesh.rotation[s.axis] += s.speed * dt;
            }
        }

        /* RGB cycle shared by every rgbMat() surface.
           'off' kills emission, 'static' holds one hue, 'wave' sweeps across
           the desk, 'cycle' is the usual slow rainbow. Brightness scales each
           material's authored intensity so nothing blows out. */
        const RB = rgbConfig.brightness, RM = rgbConfig.mode;
        const hue = RM === 'static' ? rgbConfig.hue : (t * rgbConfig.speed) % 1;
        for (let i = 0; i < rgbMaterials.length; i++) {
            const m = rgbMaterials[i], base = m.userData.rgbBase || 1;
            if (RM === 'off') { m.emissiveIntensity = 0; continue; }
            const h = RM === 'wave' ? hue + Math.sin(i * 0.45) * 0.08 : hue + i * 0.012;
            m.emissive.setHSL(h, 1.0, 0.55);
            m.emissiveIntensity = base * RB;
        }
        for (let i = 0; i < rgbKeys.length; i++) {
            const m = rgbKeys[i], k = m.userData.key, base = m.userData.rgbBase || 1;
            if (RM === 'off') { m.emissiveIntensity = 0; continue; }
            // wave runs along the key columns; cycle offsets per column too
            const sweep = RM === 'static' ? 0 : (k.col * 0.035 + k.row * 0.012);
            m.emissive.setHSL(hue + sweep, 1.0, 0.56);
            const pulse = RM === 'wave'
                ? 0.55 + 0.75 * Math.max(0, Math.sin(t * 3.2 - k.col * 0.42))
                : 1.0;
            m.emissiveIntensity = base * RB * pulse;
        }

        // Teleporter rings rise and fade
        for (let i = 0; i < podRings.length; i++) {
            const r = podRings[i];
            r.position.y = 0.35 + ((t * 0.5 + i * 0.33) % 1) * 1.3;
            r.material.emissiveIntensity = 2.4 * (1 - ((t * 0.5 + i * 0.33) % 1));
        }

        // LED matrix scrolls a word
        if (ledTickerMats.length) {
            tickerPhase += dt * 6;
            const word = TICKER_WORDS[Math.floor(t / 5) % TICKER_WORDS.length];
            for (let i = 0; i < ledTickerMats.length; i++) {
                const p = ledTickerMats[i];
                const lit = ((p.c + Math.floor(tickerPhase)) % 9 < 4) && (p.r + word.length) % 5 !== 4;
                p.m.emissiveIntensity = lit ? 1.5 : 0.12;
            }
        }

        if (globeMesh) { globeMesh.rotation.y += dt * 0.45; }
        if (droneGroup) {
            droneGroup.position.y = 2.6 + Math.sin(t * 1.3) * 0.12;
            droneGroup.rotation.y = Math.sin(t * 0.45) * 0.5;
        }
        for (let i = 0; i < lavaBlobs.length; i++) {
            const b = lavaBlobs[i];
            b.m.position.y = 0.1 + ((Math.sin(t * 0.5 + b.off) + 1) / 2) * 0.26;
        }

        for (let i = 0; i < crib3d.ticks.length; i++) crib3d.ticks[i](t, dt);
        for (let i = 0; i < crib3d.mixers.length; i++) crib3d.mixers[i].update(dt);
        animateCritter(t, dt);
        animateTeleport(t);
        animateFireplace(t);


        renderer.render(scene, camera);
    });
}

// The one camera direction the room is composed for: a three-quarter view
// from the open front-right corner, looking back into the two walls.
function onResize() {
    if (!renderer || !host.clientWidth) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight);
    fitCameraToRoom();
}


// ---------------------------------------------------------------
// Quality switching (rebuilds only what depends on the tier)
// ---------------------------------------------------------------
export function setQuality(name) {
    if (!QUALITY[name] || !renderer) return;
    crib3d.quality = name;
    try { window.localStorage.setItem(QUALITY_KEY, name); } catch (e) {}
    const q = QUALITY[name];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.dpr));
    renderer.shadowMap.enabled = q.shadows;
    scene.traverse(function (o) {
        if (o.isDirectionalLight) {
            o.castShadow = q.shadows;
            if (q.shadows) o.shadow.mapSize.set(q.shadowMap, q.shadowMap);
        }
        if (o.isMesh && o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(function (m) {
                if (m.map) { m.map.anisotropy = q.aniso; m.map.needsUpdate = true; }
                m.needsUpdate = true;
            });
        }
    });
    renderer.shadowMap.needsUpdate = true;
    document.querySelectorAll('[data-quality]').forEach(function (b) {
        b.classList.toggle('ring-2', b.dataset.quality === name);
        b.classList.toggle('ring-[#39ff14]', b.dataset.quality === name);
    });
}

// ---------------------------------------------------------------
// Resource disposal (used if the scene is ever torn down)
// ---------------------------------------------------------------
export function dispose() {
    renderer && renderer.setAnimationLoop(null);
    scene && scene.traverse(function (o) {
        if (o.isMesh) {
            o.geometry && o.geometry.dispose();
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(function (m) {
                ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap']
                    .forEach(function (k) { m && m[k] && m[k].dispose(); });
                m && m.dispose();
            });
        }
    });
    envMap && envMap.dispose();
    renderer && renderer.dispose();
}

// ---------------------------------------------------------------
// INIT
// ---------------------------------------------------------------
async function init() {
    if (!host) return;
    if (!webglAvailable()) {
        fail('Your browser or device could not start WebGL, which this 3D room needs.');
        return;
    }

    try {
        setProgress(4, 'STARTING RENDERER…');
        initRenderer();
        initLights();

        setProgress(14, 'LOADING ENVIRONMENT LIGHT…');
        await loadEnvironment();

        setProgress(28, 'BUILDING THE CRIB…');
        buildRoom();

        setProgress(40, 'ASSEMBLING BATTLESTATION…');
        buildBattlestation();
        buildArcade();

        setProgress(54, 'WIRING HARDWARE…');
        buildAppliances();
        buildPodAndOrb();
        buildTeleportFX();
        buildFireplace();
        buildWallFixtures();

        setProgress(62, 'LOADING 3D MODELS…');
        await loadModels(function (done, total, id) {
            setProgress(62 + (done / total) * 32, 'MODEL ' + done + '/' + total + ' — ' + id);
        });

        setProgress(96, 'WAKING YOUR CRITTER…');
        // Look for real animal models first; missing files just fall through
        // to the sculpted critters, so this never blocks the room loading.
        reportHabitatFit();
        await preloadCritterModels();
        const active = (window.state && window.state.activeCritterId) || 'iggybyte';
        setCritter3D(active);
        // Restore the saved hearth setting; defaults to lit.
        if (window.state && typeof window.state.fireplaceOn === 'boolean') {
            setFireplace(window.state.fireplaceOn);
        }

        // Input
        renderer.domElement.addEventListener('pointermove', onPointerMove);
        renderer.domElement.addEventListener('click', onClick);
        renderer.domElement.addEventListener('pointerleave', function () {
            if (hovered) { setEmissiveBoost(hovered, false); hovered = null; }
            window.hideTooltip && window.hideTooltip();
        });
        window.addEventListener('resize', onResize);
        onResize();

        fitCameraToRoom();
        setQuality(crib3d.quality);
        animate();
        crib3d.ready = true;
        setProgress(100, 'READY');
        setTimeout(hideLoader, 320);
    } catch (err) {
        console.error('[crib3d]', err);
        fail('The 3D room hit an error while loading: ' + (err && err.message ? err.message : err));
    }
}

// Expose the bits crib.js needs to drive the scene.
// Exposed for automated visibility/occlusion checks during development.
Object.defineProperty(crib3d, '__cam',   { get: function () { return camera; } });
Object.defineProperty(crib3d, '__scene', { get: function () { return scene; } });
Object.defineProperty(crib3d, '__ray',   { get: function () { return raycaster; } });
Object.defineProperty(crib3d, '__ctl',   { get: function () { return controls; } });

window.crib3d = crib3d;
window.setCritter3D = setCritter3D;
window.spawnCritter3D = spawnCritter3D;
window.playCritterAction = playCritterAction;
window.setFireplace3D = setFireplace;
window.toggleFireplace3D = toggleFireplace3D;
window.setCrib3DQuality = setQuality;
/* RGB control: setCrib3DRGB({ mode:'cycle'|'wave'|'static'|'off', brightness:0..1.5, hue:0..1 }) */
window.setCrib3DRGB = function (opts) {
    if (!opts) return Object.assign({}, rgbConfig);
    if (typeof opts.mode === 'string') rgbConfig.mode = opts.mode;
    if (typeof opts.brightness === 'number') {
        rgbConfig.brightness = Math.max(0, Math.min(1.5, opts.brightness));
    }
    if (typeof opts.hue === 'number') rgbConfig.hue = opts.hue;
    if (typeof opts.speed === 'number') rgbConfig.speed = opts.speed;
    return Object.assign({}, rgbConfig);
};
window.resetCrib3DCamera = resetCamera;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ---------------------------------------------------------------
// Decor hooks - the existing "Crib Decor & Lighting" window drives
// the real 3D room instead of recolouring SVG polygons.
// ---------------------------------------------------------------
const THEME_TINT = {
    cozy:   { wall: 0xffffff, accent: NEON.warm, exposure: 1.05 },
    neon:   { wall: 0x7fa6ff, accent: NEON.cyan, exposure: 1.18 },
    matrix: { wall: 0x8fffa8, accent: NEON.lime, exposure: 0.98 },
    sunset: { wall: 0xffb088, accent: NEON.pink, exposure: 1.12 },
    noir:   { wall: 0x9aa0b4, accent: 0xc8d4ff, exposure: 0.88 }
};

window.setCrib3DTheme = function (theme) {
    const t = THEME_TINT[theme];
    if (!t || !scene) return;
    scene.traverse(function (o) {
        if (o.isMesh && (o.name === 'wallBack' || o.name === 'wallLeft')) {
            o.material.color.setHex(t.wall);
        }
    });
    if (renderer) renderer.toneMappingExposure = t.exposure;
};

window.setCrib3DFloorGlow = function (hex) {
    if (!scene) return;
    const c = new THREE.Color(hex);
    scene.traverse(function (o) {
        if (o.isMesh && o.geometry && o.geometry.type === 'RingGeometry' && o.material.emissive) {
            o.material.emissive.copy(c);
        }
    });
};
