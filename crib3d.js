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
// Single balanced render profile — crisp, smooth & interactive
// across desktop and mobile without a manual quality picker.
// ---------------------------------------------------------------
const RENDER_PROFILE = {
    dpr: 1.0,
    antialias: true,
    shadows: true,
    shadowMap: 512,
    aniso: 2,
    motes: 40
};

export const crib3d = {
    ready: false,
    objects: new Map(),     // name -> { mesh, onClick, tooltip }
    mixers: [],
    ticks: [],              // per-frame callbacks (fans, RGB, pets)
    /* Read-only handles for measurement. The layout work needs to ask the
       REAL room where things are and whether a new prop actually lands in
       frame, which means projecting a world box through the live camera.
       The scene was already reachable (walk any object's .parent chain); the
       camera was not. Nothing in the site reads these - they exist so the
       tests and the layout tooling can measure instead of guess. */
    scene: null,
    camera: null
};

let renderer, scene, camera, controls, raycaster, pointer;
let hovered = null, envMap = null;
let activeTheme = 'cozy';
let roomExposureScale = 1.0;
let roomAmbientLight = null;
let floorGlowRingMesh = null;
let floorGlowHex = '#00f3ff';
let floorRugMesh = null;
let floorRugHex = '#4a2d55';
let stringLightBulbs = [];
let stringLightMode = 'trio';
let dustMotesPoints = null;
let dustMotesMode = 'soft';
let skylineFX = null;
let skylineMode = 'night';
let spaceDomeMesh = null;
let spaceAuroraVeil = null;
let spaceStarfield = null;
let spaceTwinkleStars = null;
let spaceDiamondStars = null;
let spaceNebulaClouds = [];
let camMoving = false;
let hearthIntensity = 1.0;
let roverMode = 'patrol';
let droneMode = 'patrol';
let ledTickerText = 'CYBERCRITTERS SECURE YOUR PAW!';
let ledTickerColor = '#39ff14';
let ledTickerMode = 'color';
let ledTickerBaseHex = '#39ff14';
const ledTickerBaseCol = new THREE.Color('#39ff14');
const clock = new THREE.Clock();
const PICKABLE = [];

// ---------------------------------------------------------------
// Boot
// ---------------------------------------------------------------
const host = document.getElementById('crib3d');

function fail(msg) {
    if (!host) return;
    host.textContent = '';
    const outer = document.createElement('div');
    outer.className = 'absolute inset-0 flex items-center justify-center p-6 text-center';
    const card = document.createElement('div');
    card.className = 'max-w-md border-2 border-[#ff00a0] bg-[#120b24]/95 p-5 rounded';
    const title = document.createElement('div');
    title.className = 'font-pixel text-[11px] text-[#ff00a0] mb-2';
    title.textContent = '3D ROOM UNAVAILABLE';
    const detail = document.createElement('p');
    detail.className = 'text-sm text-cyan-100';
    detail.textContent = String(msg == null ? '' : msg);
    const hint = document.createElement('p');
    hint.className = 'text-xs text-gray-400 mt-2';
    hint.textContent = 'Everything else on this page still works — use the desktop icons and taskbar.';
    card.appendChild(title);
    card.appendChild(detail);
    card.appendChild(hint);
    outer.appendChild(card);
    host.appendChild(outer);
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
let webglContextLost = false;

function initRenderer() {
    const q = RENDER_PROFILE;

    renderer = new THREE.WebGLRenderer({ antialias: q.antialias, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Throttle shadow-map redraws in animate() (~18Hz) instead of re-rasterizing
    // hundreds of static furniture meshes every single 60Hz frame.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.background = '#07040e';
    renderer.domElement.style.touchAction = 'none';
    webglContextLost = false;
    renderer.setClearColor(0x0b0716, 1);
    renderer.domElement.addEventListener('webglcontextlost', function (ev) {
        ev.preventDefault();
        webglContextLost = true;
        renderer.setAnimationLoop(null);
    }, false);
    renderer.domElement.addEventListener('webglcontextrestored', function () {
        webglContextLost = false;
        if (renderer && renderer.shadowMap) renderer.shadowMap.needsUpdate = true;
        if (typeof onResize === 'function') onResize();
        animate();
    }, false);
    host.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x160a38);
    scene.fog = new THREE.Fog(0x160a38, 68, 195);

    // 360° Hyper-Detailed CyberCritters Rainbow Nebula Sky Dome (2048x1024 baked ONCE onto ONE opaque sphere = ZERO dome overdraw!)
    let spSeed = 20990711;
    const sRand = () => { spSeed = (Math.imul(spSeed, 1664525) + 1013904223) >>> 0; return spSeed / 4294967295; };

    const skyW = 2048, skyH = 1024;
    const skyCv = document.createElement('canvas');
    skyCv.width = skyW; skyCv.height = skyH;
    const sctx = skyCv.getContext('2d');
    const paintEnrichedSpaceSky = (img) => {
        // Rich luminous violet-indigo-midnight base (zero dead black void!)
        const baseG = sctx.createLinearGradient(0, 0, 0, skyH);
        baseG.addColorStop(0.0, '#160842');
        baseG.addColorStop(0.28, '#230b52');
        baseG.addColorStop(0.52, '#2d1058');
        baseG.addColorStop(0.76, '#1c0c48');
        baseG.addColorStop(1.0, '#130738');
        sctx.fillStyle = baseG;
        sctx.fillRect(0, 0, skyW, skyH);

        // 14-color cosmic rainbow palette
        const nebColors = [
            'rgba(255,36,120,0.44)',  'rgba(255,94,162,0.38)', 'rgba(255,107,53,0.36)',
            'rgba(255,179,43,0.34)',  'rgba(255,230,66,0.30)', 'rgba(132,255,64,0.30)',
            'rgba(34,255,153,0.34)',  'rgba(0,255,213,0.38)',  'rgba(0,243,255,0.44)',
            'rgba(56,189,248,0.40)',  'rgba(79,124,255,0.42)', 'rgba(124,58,237,0.44)',
            'rgba(192,132,252,0.40)', 'rgba(255,0,225,0.42)'
        ];
        sctx.save();
        sctx.globalCompositeOperation = 'lighter';

        // 42 seamless horizontally-wrapped rainbow nebula blooms filling all 360°
        for (let i = 0; i < 42; i++) {
            const nx = sRand() * skyW;
            const ny = (0.05 + sRand() * 0.90) * skyH;
            const nr = 130 + sRand() * 240;
            const col = nebColors[i % nebColors.length];
            const mid = col.replace(/[\d.]+\)$/, '0.16)');
            [0, -skyW, skyW].forEach((ox) => {
                if (nx + ox + nr < 0 || nx + ox - nr > skyW) return;
                const rg = sctx.createRadialGradient(nx + ox, ny, 0, nx + ox, ny, nr);
                rg.addColorStop(0.0, col);
                rg.addColorStop(0.45, mid);
                rg.addColorStop(1.0, 'rgba(0,0,0,0)');
                sctx.fillStyle = rg;
                sctx.beginPath(); sctx.arc(nx + ox, ny, nr, 0, Math.PI * 2); sctx.fill();
            });
        }

        // 18 flowing luminous aurora plasma ribbons seamlessly wrapped around the sphere
        for (let r = 0; r < 18; r++) {
            const yBase = (0.12 + sRand() * 0.76) * skyH;
            const amp = 28 + sRand() * 64;
            const freq = 1 + Math.floor(sRand() * 3);
            const ph = sRand() * Math.PI * 2;
            sctx.strokeStyle = nebColors[(r * 3) % nebColors.length].replace(/[\d.]+\)$/, '0.22)');
            sctx.lineWidth = 18 + sRand() * 28;
            sctx.lineCap = 'round';
            sctx.beginPath();
            for (let x = 0; x <= skyW; x += 48) {
                const yy = yBase + Math.sin((x / skyW) * Math.PI * 2 * freq + ph) * amp;
                if (x === 0) sctx.moveTo(x, yy); else sctx.lineTo(x, yy);
            }
            sctx.stroke();
        }

        // Fuse original detailed CyberCritters nebula artwork right into the dome
        if (img) {
            sctx.globalCompositeOperation = 'screen';
            sctx.globalAlpha = 0.62;
            sctx.drawImage(img, 0, 0, skyW, skyH);
            sctx.globalAlpha = 1.0;
        }

        // 420 lush glowing colorful bokeh orbs baked directly onto the dome (0 extra draw calls!)
        sctx.globalCompositeOperation = 'lighter';
        const orbHex = [
            '#ff2478', '#ff5fa2', '#ff7a35', '#ffb84d', '#ffe042', '#9aff40', '#22ff99',
            '#00ffd5', '#00f3ff', '#38bdf8', '#60a5fa', '#a855f7', '#e879f9', '#ffffff'
        ];
        for (let b = 0; b < 420; b++) {
            const bx = sRand() * skyW, by = sRand() * skyH, br = 4 + sRand() * 20;
            const col = orbHex[b % orbHex.length];
            const rg = sctx.createRadialGradient(bx, by, 0, bx, by, br);
            rg.addColorStop(0.0, '#ffffff');
            rg.addColorStop(0.30, col);
            rg.addColorStop(1.0, 'rgba(0,0,0,0)');
            sctx.globalAlpha = 0.50 + sRand() * 0.45;
            sctx.fillStyle = rg;
            sctx.beginPath(); sctx.arc(bx, by, br, 0, Math.PI * 2); sctx.fill();
        }

        // 2,800 crisp sparkling stars + 180 4-point diamond flares baked into the dome
        for (let st = 0; st < 2800; st++) {
            const sx = sRand() * skyW, sy = sRand() * skyH;
            const big = st % 10 === 0;
            sctx.globalAlpha = big ? 0.96 : (0.45 + sRand() * 0.52);
            sctx.fillStyle = orbHex[st % orbHex.length];
            const sz = big ? 2.8 : 1.5;
            sctx.fillRect(sx, sy, sz, sz);
            if (st % 16 === 0) {
                const len = 5 + (st % 4) * 2.5;
                sctx.fillRect(sx - len, sy + sz * 0.25, len * 2 + sz, 1.2);
                sctx.fillRect(sx + sz * 0.25, sy - len, 1.2, len * 2 + sz);
                sctx.fillStyle = '#ffffff';
                sctx.fillRect(sx, sy, sz, sz);
            }
        }
        sctx.restore();
    };
    paintEnrichedSpaceSky(null);

    const spaceTex = new THREE.CanvasTexture(skyCv);
    spaceTex.colorSpace = THREE.SRGBColorSpace;
    spaceTex.wrapS = THREE.RepeatWrapping;
    spaceTex.wrapT = THREE.ClampToEdgeWrapping;
    spaceTex.repeat.set(1, 1);
    spaceTex.anisotropy = 1;
    const skyImgLoader = new THREE.ImageLoader();
    skyImgLoader.load('images/space-void.jpg?v=5cea26ac8df3', function (img) {
        spSeed = 20990711;
        paintEnrichedSpaceSky(img);
        spaceTex.needsUpdate = true;
    });

    spaceDomeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(170, 32, 18),
        new THREE.MeshBasicMaterial({
            map: spaceTex,
            side: THREE.BackSide,
            depthWrite: false,
            fog: false,
            toneMapped: false
        })
    );
    spaceDomeMesh.name = 'spaceNebulaDome';
    spaceDomeMesh.renderOrder = -1000;
    spaceDomeMesh.frustumCulled = false;
    spaceDomeMesh.raycast = function () {};
    scene.add(spaceDomeMesh);

    spaceAuroraVeil = null;

    // Soft radial glow sprite texture so space lights read as luminous bokeh orbs (never hard squares!)
    const glowCv = document.createElement('canvas'); glowCv.width = 64; glowCv.height = 64;
    const gctx = glowCv.getContext('2d');
    const gg = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    gg.addColorStop(0.22, 'rgba(255,255,255,0.85)');
    gg.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    gg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    gctx.fillStyle = gg; gctx.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(glowCv);
    glowTex.colorSpace = THREE.SRGBColorSpace;

    // Re-seed for uniform 3D parallax star layers (small crisp footprints = low overdraw + rich depth!)
    let spPSeed = 88172645;
    const spRand = () => { spPSeed = (Math.imul(spPSeed, 1664525) + 1013904223) >>> 0; return spPSeed / 4294967295; };

    // 1,250 vibrant 14-color bokeh orbs uniformly scattered across ALL 360°!
    const STAR_COUNT = 1250;
    const starPos = new Float32Array(STAR_COUNT * 3);
    const starCol = new Float32Array(STAR_COUNT * 3);
    const starPalette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xff2478),
        new THREE.Color(0xff5fa2),
        new THREE.Color(0xff7a35),
        new THREE.Color(0xffb84d),
        new THREE.Color(0xffe042),
        new THREE.Color(0x9aff40),
        new THREE.Color(0x22ff99),
        new THREE.Color(0x00ffd5),
        new THREE.Color(0x00f3ff),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0x60a5fa),
        new THREE.Color(0xa855f7),
        new THREE.Color(0xe879f9)
    ];
    for (let i = 0; i < STAR_COUNT; i++) {
        const theta = spRand() * Math.PI * 2;
        const u = spRand() * 2 - 1;
        const r = 74 + spRand() * 76;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        starPos[i * 3]     = r * s * Math.cos(theta);
        starPos[i * 3 + 1] = r * u;
        starPos[i * 3 + 2] = r * s * Math.sin(theta);
        const c = starPalette[Math.floor(spRand() * starPalette.length)];
        starCol[i * 3]     = c.r;
        starCol[i * 3 + 1] = c.g;
        starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    spaceStarfield = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({
            map: glowTex,
            size: 3.4,
            vertexColors: true,
            transparent: true,
            opacity: 0.96,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            sizeAttenuation: true
        })
    );
    spaceStarfield.name = 'spaceStarfield';
    spaceStarfield.renderOrder = -998;
    spaceStarfield.frustumCulled = false;
    spaceStarfield.raycast = function () {};
    scene.add(spaceStarfield);

    // 1,600 crisp twinkling colorful pinpoint stars uniformly scattered everywhere!
    const TWK_COUNT = 1600;
    const twkPos = new Float32Array(TWK_COUNT * 3);
    const twkCol = new Float32Array(TWK_COUNT * 3);
    for (let i = 0; i < TWK_COUNT; i++) {
        const theta = spRand() * Math.PI * 2;
        const u = spRand() * 2 - 1;
        const r = 92 + spRand() * 68;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        twkPos[i * 3]     = r * s * Math.cos(theta);
        twkPos[i * 3 + 1] = r * u;
        twkPos[i * 3 + 2] = r * s * Math.sin(theta);
        const c = starPalette[Math.floor(spRand() * starPalette.length)];
        twkCol[i * 3]     = Math.min(1, c.r * 0.6 + 0.4);
        twkCol[i * 3 + 1] = Math.min(1, c.g * 0.6 + 0.4);
        twkCol[i * 3 + 2] = Math.min(1, c.b * 0.6 + 0.4);
    }
    const twkGeo = new THREE.BufferGeometry();
    twkGeo.setAttribute('position', new THREE.BufferAttribute(twkPos, 3));
    twkGeo.setAttribute('color', new THREE.BufferAttribute(twkCol, 3));
    spaceTwinkleStars = new THREE.Points(
        twkGeo,
        new THREE.PointsMaterial({
            map: glowTex,
            size: 1.95,
            vertexColors: true,
            transparent: true,
            opacity: 0.94,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            sizeAttenuation: true
        })
    );
    spaceTwinkleStars.name = 'spaceTwinkleStars';
    spaceTwinkleStars.renderOrder = -997;
    spaceTwinkleStars.frustumCulled = false;
    spaceTwinkleStars.raycast = function () {};
    scene.add(spaceTwinkleStars);

    // 4-point diffraction-spike diamond starlight texture for ultra-detailed sparkling cosmos!
    const diaCv = document.createElement('canvas'); diaCv.width = 64; diaCv.height = 64;
    const dctx = diaCv.getContext('2d');
    const dg = dctx.createRadialGradient(32, 32, 0, 32, 32, 18);
    dg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    dg.addColorStop(0.28, 'rgba(255,255,255,0.75)');
    dg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    dctx.fillStyle = dg; dctx.fillRect(0, 0, 64, 64);
    dctx.fillStyle = 'rgba(255,255,255,0.92)';
    dctx.beginPath(); dctx.moveTo(32, 2); dctx.lineTo(35, 29); dctx.lineTo(62, 32); dctx.lineTo(35, 35);
    dctx.lineTo(32, 62); dctx.lineTo(29, 35); dctx.lineTo(2, 32); dctx.lineTo(29, 29); dctx.closePath(); dctx.fill();
    const diamondTex = new THREE.CanvasTexture(diaCv);
    diamondTex.colorSpace = THREE.SRGBColorSpace;

    // 640 crisp twinkling 8-ray/4-point diamond stars scattered uniformly across ALL 360°!
    const DIA_COUNT = 640;
    const diaPos = new Float32Array(DIA_COUNT * 3);
    const diaCol = new Float32Array(DIA_COUNT * 3);
    for (let i = 0; i < DIA_COUNT; i++) {
        const theta = sRand() * Math.PI * 2;
        const u = sRand() * 2 - 1;
        const r = 84 + sRand() * 72;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        diaPos[i * 3]     = r * s * Math.cos(theta);
        diaPos[i * 3 + 1] = r * u;
        diaPos[i * 3 + 2] = r * s * Math.sin(theta);
        const c = starPalette[Math.floor(sRand() * starPalette.length)];
        diaCol[i * 3]     = Math.min(1, c.r * 0.55 + 0.45);
        diaCol[i * 3 + 1] = Math.min(1, c.g * 0.55 + 0.45);
        diaCol[i * 3 + 2] = Math.min(1, c.b * 0.55 + 0.45);
    }
    const diaGeo = new THREE.BufferGeometry();
    diaGeo.setAttribute('position', new THREE.BufferAttribute(diaPos, 3));
    diaGeo.setAttribute('color', new THREE.BufferAttribute(diaCol, 3));
    spaceDiamondStars = new THREE.Points(
        diaGeo,
        new THREE.PointsMaterial({
            map: diamondTex,
            size: 5.2,
            vertexColors: true,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            sizeAttenuation: true
        })
    );
    spaceDiamondStars.name = 'spaceDiamondStars';
    spaceDiamondStars.renderOrder = -996;
    spaceDiamondStars.frustumCulled = false;
    spaceDiamondStars.raycast = function () {};
    scene.add(spaceDiamondStars);

    // 42 compact luminous floating 14-color rainbow orb sprites around the room (giant clouds baked into sky dome!)
    spaceNebulaClouds = [];
    const cloudMatDefs = [
        { col: 0xff2478, op: 0.84 }, { col: 0xff5fa2, op: 0.80 }, { col: 0xff7a35, op: 0.80 },
        { col: 0xffb84d, op: 0.78 }, { col: 0xffe042, op: 0.78 }, { col: 0x9aff40, op: 0.80 },
        { col: 0x22ff99, op: 0.82 }, { col: 0x00ffd5, op: 0.82 }, { col: 0x00f3ff, op: 0.86 },
        { col: 0x38bdf8, op: 0.82 }, { col: 0x60a5fa, op: 0.82 }, { col: 0xa855f7, op: 0.84 },
        { col: 0xe879f9, op: 0.82 }, { col: 0xff00d4, op: 0.84 }
    ];
    for (let li = 0; li < 42; li++) {
        const theta = spRand() * Math.PI * 2;
        const u = spRand() * 2 - 1;
        const dist = 22 + spRand() * 44;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        const def = cloudMatDefs[li % cloudMatDefs.length];
        const orbMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: def.col,
            transparent: true,
            opacity: def.op,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        const orb = new THREE.Sprite(orbMat);
        orb.position.set(dist * s * Math.cos(theta), dist * u, dist * s * Math.sin(theta));
        const sc = 1.7 + spRand() * 2.1;
        orb.scale.set(sc, sc, 1);
        orb.renderOrder = -995;
        orb.raycast = function () {};
        scene.add(orb);
        spaceNebulaClouds.push({ spr: orb, mat: orbMat, baseOp: def.op, phase: spRand() * 6.28 });
    }

    camera = new THREE.PerspectiveCamera(34, host.clientWidth / host.clientHeight, 0.15, 420);
    camera.position.set(8.8, 5.3, 10.6);
    crib3d.scene = scene;
    crib3d.camera = camera;

    // Interactive 360° orbit + smooth zoom + bounded pan.
    // Auto-cutaway walls keep the room fully visible from every azimuth angle.
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(ROOM_FOCUS.x, ROOM_FOCUS.y, ROOM_FOCUS.z);
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.095;
    controls.rotateSpeed = 0.92;
    controls.zoomSpeed = 1.05;
    controls.panSpeed = 0.7;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 2.2;
    controls.maxDistance = 28;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 2.0;
    controls.addEventListener('start', function () { cancelCameraAnim(); });
    controls.update();
    renderer.domElement.style.cursor = 'grab';

    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2();
}

// ---------------------------------------------------------------
// Lighting: warm cozy base + the neon accents the brand lives on
// ---------------------------------------------------------------
const NEON = { cyan: 0x00f3ff, pink: 0xff00a0, lime: 0x39ff14, yellow: 0xfff01f, warm: 0xffb45c };

function initLights() {
    const q = RENDER_PROFILE;

    roomAmbientLight = new THREE.AmbientLight(0x2a2140, 0.42);
    scene.add(roomAmbientLight);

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

    // Core neon accents (removed 2 minor emissive-only lights to cut per-pixel PBR shader cost 25%).
    const accents = [
        [NEON.cyan,  4.2, [-2.35, 1.85, -1.90]],   // monitor glow
        [NEON.pink,  3.6, [-0.95, 1.00, -1.60]],   // PC tower RGB
        [NEON.lime,  3.0, [ 2.90, 1.70, -2.00]],   // arcade marquee
        [NEON.warm,  2.4, [ 0.20, 2.70,  0.40]],   // ceiling string lights (themeAccent)
        [NEON.cyan,  3.4, [ 0.55, 0.95,  0.75]]    // habitat orb
    ];
    accents.forEach(function (a, i) {
        const l = new THREE.PointLight(a[0], a[1], 7.5, 1.8);
        l.position.set(a[2][0], a[2][1], a[2][2]);
        // Index 3 is the ceiling string-light wash: the one accent that should
        // follow the room theme. The rest are hardware LEDs and keep their
        // own colour so a theme change does not flatten the room.
        if (i === 3) { l.userData.themeAccent = true; }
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
    t.anisotropy = RENDER_PROFILE.aniso;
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
    glass:    (c = 0x99ccdd, o = 0.20) => new THREE.MeshPhysicalMaterial({
                  color: c, roughness: 0.05, metalness: 0.05,
                  transparent: true, opacity: Math.max(0.14, Math.min(0.45, o)),
                  clearcoat: 1, clearcoatRoughness: 0.05,
                  envMapIntensity: 1.25, side: THREE.DoubleSide, depthWrite: false }),
    tintGlass:(c = 0x101826) => new THREE.MeshPhysicalMaterial({
                  color: c, roughness: 0.08, metalness: 0.12,
                  transparent: true, opacity: 0.34, clearcoat: 1, depthWrite: false }),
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
// Scene graph helpers (pooled immutable geometries for lower VRAM & faster boot)
// ---------------------------------------------------------------
const _boxGeoCache = new Map();
const _cylGeoCache = new Map();
const _sphGeoCache = new Map();
const _torusGeoCache = new Map();

function getBoxGeo(w, h, d) {
    const k = w.toFixed(4) + '_' + h.toFixed(4) + '_' + d.toFixed(4);
    let g = _boxGeoCache.get(k);
    if (!g) { g = new THREE.BoxGeometry(w, h, d); _boxGeoCache.set(k, g); }
    return g;
}
function getCylGeo(rt, rb, h, seg) {
    const k = rt.toFixed(4) + '_' + rb.toFixed(4) + '_' + h.toFixed(4) + '_' + seg;
    let g = _cylGeoCache.get(k);
    if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); _cylGeoCache.set(k, g); }
    return g;
}
function getSphGeo(r, seg) {
    const hSeg = Math.max(6, seg >> 1);
    const k = r.toFixed(4) + '_' + seg + '_' + hSeg;
    let g = _sphGeoCache.get(k);
    if (!g) { g = new THREE.SphereGeometry(r, seg, hSeg); _sphGeoCache.set(k, g); }
    return g;
}
function getTorusGeo(rOuter, thick, seg) {
    const k = rOuter.toFixed(4) + '_' + thick.toFixed(4) + '_' + seg;
    let g = _torusGeoCache.get(k);
    if (!g) { g = new THREE.TorusGeometry(rOuter, thick, 8, seg); _torusGeoCache.set(k, g); }
    return g;
}

function box(w, h, d, material, x = 0, y = 0, z = 0, parent = null) {
    const m = new THREE.Mesh(getBoxGeo(w, h, d), material);
    m.position.set(x, y, z);
    // Skip shadow casting on sub-4.5cm micro-details (invisible in shadow map, big GPU win)
    m.castShadow = (w >= 0.045 || h >= 0.045 || d >= 0.045);
    m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
}

function cyl(rt, rb, h, seg, material, x = 0, y = 0, z = 0, parent = null) {
    const m = new THREE.Mesh(getCylGeo(rt, rb, h, seg), material);
    m.position.set(x, y, z);
    m.castShadow = (rt >= 0.025 || rb >= 0.025 || h >= 0.045);
    m.receiveShadow = true;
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

/* Registers/unregisters a group for raycast picking cleanly so replaced
   objects never leak stale meshes into PICKABLE. */
function uninteractive(obj) {
    if (!obj) return;
    for (let i = PICKABLE.length - 1; i >= 0; i--) {
        if (PICKABLE[i] && PICKABLE[i].userData && PICKABLE[i].userData.pickRoot === obj) {
            PICKABLE.splice(i, 1);
        }
    }
    if (hovered === obj) {
        hovered = null;
        window.hideTooltip && window.hideTooltip();
    }
}

function interactive(obj, tooltip, action, glow = NEON.cyan) {
    uninteractive(obj);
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
const SHELL = { farX: 7.05, farZ: 6.75, h: 4.30 };
const SHELL_W = SHELL.farX + ROOM.w / 2;
const SHELL_D = SHELL.farZ + ROOM.d / 2;
const SHELL_CX = (SHELL.farX - ROOM.w / 2) / 2;
const SHELL_CZ = (SHELL.farZ - ROOM.d / 2) / 2;

const cutaway = {
    backShell: [],
    leftShell: [],
    backHidden: false,
    leftHidden: false
};
const BACK_WALL_MOUNTS = ['hexWall', 'vinylTrio', 'holoDisplay', 'wallPad', 'wallArt', 'ledTicker', 'dartsWall', 'cinemaWall', 'trophyShelf'];
const LEFT_WALL_MOUNTS = ['skylineWindow', 'socialSign', 'plaque', 'netRack', 'posterRF', 'posterPaw', 'posterScope', 'posterRobotics'];

function buildRoom() {
    const floorMat = pbr('wood_floor_deck', { repeat: [SHELL_W / 1.56, SHELL_D / 1.56], rough: 0.78, metal: 0.02 });
    const wallBackMat = pbr('dark_wood',    { repeat: [SHELL_W / 1.56, SHELL.h / 1.46], rough: 0.88, metal: 0.0 });
    const wallLeftMat = wallBackMat.clone();

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(SHELL_W, SHELL_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(SHELL_CX, 0, SHELL_CZ);
    floor.receiveShadow = true;
    floor.name = 'floor';
    scene.add(floor);

    const back = box(SHELL_W, SHELL.h, 0.18, wallBackMat, SHELL_CX, SHELL.h / 2, -ROOM.d / 2);
    back.name = 'wallBack';
    const left = box(0.18, SHELL.h, SHELL_D, wallLeftMat, -ROOM.w / 2, SHELL.h / 2, SHELL_CZ);
    left.name = 'wallLeft';

    const trimMat = mat.plastic(0x2a1b33, 0.7);
    const backTrim = box(SHELL_W, 0.22, 0.06, trimMat, SHELL_CX, 0.11, -ROOM.d / 2 + 0.12);
    const leftTrim = box(0.06, 0.22, SHELL_D, trimMat, -ROOM.w / 2 + 0.12, 0.11, SHELL_CZ);
    const railMat = mat.plastic(0x3a2744, 0.65);
    const backRail = box(SHELL_W, 0.07, 0.07, railMat, SHELL_CX, 1.12, -ROOM.d / 2 + 0.13);
    const leftRail = box(0.07, 0.07, SHELL_D, railMat, -ROOM.w / 2 + 0.13, 1.12, SHELL_CZ);

    cutaway.backShell = [back, backTrim, backRail];
    cutaway.leftShell = [left, leftTrim, leftRail];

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
    inlay.name = 'floorGlowRing';
    floorGlowRingMesh = inlay;
    scene.add(inlay);

    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.25, 64), mat.fabric(0x4a2d55));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0.55, 0.008, 0.75);
    rug.receiveShadow = true;
    rug.name = 'floorRug';
    floorRugMesh = rug;
    scene.add(rug);

    const stringG = group('stringLights', 0, 0, 0);
    stringLightBulbs = [];
    for (let i = 0; i < 22; i++) {
        const t = i / 21;
        const x = -3.5 + t * (SHELL.farX + 3.0);
        const sag = Math.sin(t * Math.PI * 2.2) * 0.3;
        const baseCol = i % 3 === 0 ? NEON.warm : (i % 3 === 1 ? NEON.cyan : NEON.pink);
        const bulbMat = mat.emissive(baseCol, 2.4);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), bulbMat);
        bulb.position.set(x, SHELL.h - 0.62 - sag, -ROOM.d / 2 + 0.45);
        stringG.add(bulb);
        stringLightBulbs.push({ mat: bulbMat, idx: i, trioColor: baseCol });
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

    // --- Curved ultrawide monitor (centered over mousepad, crisp 1024x512 curved CanvasTexture!)
    const monG = new THREE.Group(); monG.position.set(0.22, 0.8, -0.36); g.add(monG);
    cyl(0.16, 0.22, 0.03, 24, mat.metal(0x24242c), 0, 0.01, 0, monG);       // base
    box(0.07, 0.42, 0.07, mat.metal(0x24242c), 0, 0.22, 0, monG);           // stem
    const curve = new THREE.Group(); curve.position.set(0, 0.68, 0); monG.add(curve);
    const SEGS = 13, SPAN = 1.95, R = 2.3;
    // Bezel shell behind the curved screen
    for (let i = 0; i < SEGS; i++) {
        const t = (i / (SEGS - 1) - 0.5), ang = t * (SPAN / R);
        const b = box(SPAN / SEGS + 0.01, 0.58, 0.03, mat.plastic(0x101016),
                      Math.sin(ang) * R, 0, R - Math.cos(ang) * R - 0.045, curve);
        b.rotation.y = -ang;
    }
    // Bias lighting strip washing the wall behind (emissive only, zero dynamic lights)
    for (let i = 0; i < SEGS; i++) {
        const t2 = (i / (SEGS - 1) - 0.5), ang2 = t2 * (SPAN / R);
        const bias = box(SPAN / SEGS + 0.01, 0.30, 0.012, rgbMat(1.5),
                         Math.sin(ang2) * R, -0.06, R - Math.cos(ang2) * R - 0.072, curve);
        bias.rotation.y = -ang2;
        bias.castShadow = false;
    }

    // High-res curved screen canvas (1024x512) with Cyber Paw logo + instant vector fallback
    const monCv = document.createElement('canvas');
    monCv.width = 1024; monCv.height = 512;
    const mx = monCv.getContext('2d');
    const monTex = new THREE.CanvasTexture(monCv);
    monTex.colorSpace = THREE.SRGBColorSpace;

    function drawVectorPaw(ctx, cx, cy, s) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = '#00f3ff';
        ctx.strokeStyle = '#39ff14';
        ctx.lineWidth = Math.max(2, s * 0.05);
        // Main pad
        ctx.beginPath();
        ctx.ellipse(0, s * 0.16, s * 0.30, s * 0.24, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // 4 toe pads
        [[-0.32, -0.14, -0.35], [-0.12, -0.32, -0.12], [0.12, -0.32, 0.12], [0.32, -0.14, 0.35]].forEach(function (tp) {
            ctx.beginPath();
            ctx.ellipse(tp[0] * s, tp[1] * s, s * 0.12, s * 0.16, tp[2], 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        });
        ctx.restore();
    }

    function drawMainMonitor(logoImg) {
        // Sleek dark-cyber gradient backdrop (no status bars or HUD clutter)
        const bg = mx.createLinearGradient(0, 0, 1024, 512);
        bg.addColorStop(0, '#030812');
        bg.addColorStop(0.5, '#071428');
        bg.addColorStop(1, '#030812');
        mx.fillStyle = bg; mx.fillRect(0, 0, 1024, 512);

        // Soft ambient radial glow behind centered emblem & wordmark
        const rg = mx.createRadialGradient(512, 224, 16, 512, 224, 290);
        rg.addColorStop(0, 'rgba(0, 243, 255, 0.22)');
        rg.addColorStop(0.55, 'rgba(57, 255, 20, 0.06)');
        rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        mx.fillStyle = rg; mx.fillRect(0, 0, 1024, 512);

        // Cyber Paw logo (real PNG when loaded, instant vector fallback before)
        if (logoImg) {
            const lw = 216, lh = 216;
            mx.drawImage(logoImg, 512 - lw / 2, 198 - lh / 2, lw, lh);
        } else {
            drawVectorPaw(mx, 512, 204, 172);
        }

        // Single crisp wordmark: CritterOS
        mx.fillStyle = '#e0f2fe';
        mx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
        mx.textAlign = 'center';
        mx.textBaseline = 'middle';
        mx.shadowColor = 'rgba(0, 243, 255, 0.55)';
        mx.shadowBlur = 18;
        mx.fillText('CritterOS', 512, 378);
        mx.shadowBlur = 0;

        // Subtle inner edge frame for clean bezel integration
        mx.strokeStyle = 'rgba(0, 243, 255, 0.22)';
        mx.lineWidth = 4;
        mx.strokeRect(2, 2, 1020, 508);

        monTex.needsUpdate = true;
    }
    drawMainMonitor(null);
    try {
        const pawImg = new Image();
        pawImg.crossOrigin = 'anonymous';
        pawImg.onload = function () { drawMainMonitor(pawImg); };
        pawImg.src = 'images/cyber-paw-logo.png';
    } catch (_) {}

    // Full-coverage curved screen mesh spanning exact bezel arc edge-to-edge (zero peeking strips, zero z-fighting)
    const screenSpan = SPAN + SPAN / SEGS + 0.008;
    const screenGeo = new THREE.PlaneGeometry(screenSpan, 0.576, 32, 1);
    const spPos = screenGeo.attributes.position;
    if (spPos && spPos.count) {
        for (let vi = 0; vi < spPos.count; vi++) {
            const vx = spPos.getX(vi);
            const va = vx / R;
            spPos.setXYZ(vi, Math.sin(va) * R, spPos.getY(vi), R - Math.cos(va) * R - 0.024);
        }
        spPos.needsUpdate = true;
        if (screenGeo.computeVertexNormals) screenGeo.computeVertexNormals();
    }
    const screenMesh = new THREE.Mesh(
        screenGeo,
        new THREE.MeshBasicMaterial({ map: monTex })
    );
    screenMesh.castShadow = false;
    curve.add(screenMesh);

    monG.name = 'monitorMain';
    interactive(monG, '🖥️ GAMING PC // BOOT CRITTEROS',
                function () {
                    // Boots the virtual desktop. Falls back to the blog panel
                    // if pcos.js failed to load, so the monitor is never dead.
                    if (window.openCyberPC) window.openCyberPC();
                    else if (window.openWindow) window.openWindow('win-blog');
                }, NEON.cyan);

    // --- Small Tabletop Portrait of "The Real Life Iggy" right under the monitor beside the stand
    const iggyPortrait = new THREE.Group();
    iggyPortrait.position.set(0.60, 0.80, -0.24);
    iggyPortrait.rotation.y = -0.18;
    g.add(iggyPortrait);

    const frameHolder = new THREE.Group();
    frameHolder.position.set(0, 0.128, 0);
    frameHolder.rotation.x = -0.15;
    iggyPortrait.add(frameHolder);

    const frameWood = mat.plastic(0x1b1528, 0.36);
    const frameTrim = mat.emissive(NEON.cyan, 1.35);
    const matBoard  = mat.plastic(0xf6f7fb, 0.72);
    // Outer sleek dark frame + subtle neon edge rim
    box(0.194, 0.252, 0.012, frameWood, 0, 0, -0.006, frameHolder);
    box(0.198, 0.005, 0.014, frameTrim, 0,  0.126, -0.004, frameHolder).castShadow = false;
    box(0.198, 0.005, 0.014, frameTrim, 0, -0.126, -0.004, frameHolder).castShadow = false;
    box(0.005, 0.252, 0.014, frameTrim, -0.097, 0, -0.004, frameHolder).castShadow = false;
    box(0.005, 0.252, 0.014, frameTrim,  0.097, 0, -0.004, frameHolder).castShadow = false;
    // White inner portrait mat
    box(0.176, 0.232, 0.004, matBoard, 0, 0, 0.001, frameHolder).castShadow = false;
    // Real-life Iggy photo texture (771x1024 -> 3:4 portrait aspect)
    const realIggyTex = texLoader.load('images/real-iggy.jpg');
    realIggyTex.colorSpace = THREE.SRGBColorSpace;
    realIggyTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const realIggyMat = new THREE.MeshStandardMaterial({
        map: realIggyTex,
        emissiveMap: realIggyTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.34,
        roughness: 0.24,
        metalness: 0.02
    });
    const iggyPhotoMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.162, 0.216), realIggyMat);
    iggyPhotoMesh.position.set(0, 0.002, 0.0045);
    frameHolder.add(iggyPhotoMesh);
    // Tiny brass nameplate strip at the bottom of the frame
    box(0.072, 0.009, 0.004, mat.metal(0xeab308, 0.26), 0, -0.118, 0.003, frameHolder).castShadow = false;
    // Rear easel kickstand resting on the desk
    const easelLeg = box(0.036, 0.16, 0.007, mat.metal(0x23232e, 0.45), 0, 0.078, -0.044, iggyPortrait);
    easelLeg.rotation.x = 0.42;

    iggyPortrait.name = 'realIggyPortrait';
    interactive(iggyPortrait, '🐾 THE REAL LIFE IGGY // CLICK TO VIEW PORTRAIT',
                function () {
                    window.playSfx && window.playSfx('click');
                    window.openWindow && window.openWindow('win-real-iggy');
                }, NEON.pink);

    // --- Vertical secondary telemetry monitor (SOC Threat Radar — shifted slightly right, crisp gap from ultrawide)
    const mon2 = new THREE.Group(); mon2.position.set(-1.16, 0.8, -0.28); mon2.rotation.y = 0.30; g.add(mon2);
    cyl(0.12, 0.16, 0.025, 20, mat.metal(0x24242c), 0, 0.012, 0, mon2);
    box(0.05, 0.34, 0.05, mat.metal(0x24242c), 0, 0.18, 0, mon2);
    box(0.44, 0.74, 0.03, mat.plastic(0x101016), 0, 0.72, -0.012, mon2);
    const socScreen = box(0.40, 0.69, 0.012, mat.screen(0x0b3a1c, 1.1), 0, 0.72, 0.006, mon2);
    buildSocRadar(socScreen);
    mon2.name = 'monitorSide';
    interactive(mon2, '📊 SOC THREAT RADAR (SIMULATED) // OPEN TERMINAL',
                function () { window.openWindow && window.openWindow('win-terminal'); }, NEON.lime);

    // --- UNBRANDED PANORAMIC TEMPERED-GLASS RGB GAMING PC (ULTRA-DETAILED INTERIOR) ---
    const pc = new THREE.Group();
    pc.position.set(2.32, 0, -0.14);
    g.add(pc);

    const pcBlk    = mat.plastic(0x111319, 0.38);  // Matte-charcoal chassis steel
    const pcDark   = mat.plastic(0x0b0d12, 0.44);  // Deep matte interior backing
    const pcGun    = mat.metal(0x282d38, 0.28);    // Gunmetal heatsinks & brackets
    const pcSteel  = mat.metal(0x6e778a, 0.24);    // Brushed aluminum & chrome trim
    const pcCopper = mat.metal(0xb86f43, 0.26);    // Copper heatpipes & coldplate rim
    const pcGlass  = mat.tintGlass(0x090f18);      // Frameless aquarium tempered glass

    // Brushed dark-anodized case feet with rubber anti-vibration pads
    [[-0.20, -0.42], [0.20, -0.42], [-0.20, 0.42], [0.20, 0.42]].forEach(function (ft) {
        box(0.082, 0.024, 0.102, pcGun, ft[0], 0.018, ft[1], pc).castShadow = false;
        box(0.078, 0.008, 0.098, mat.rubber(0x0c0e13), ft[0], 0.004, ft[1], pc).castShadow = false;
    });

    // Clean panoramic structural frame (NO front-right corner pillar, NO logos, NO decorative fascia)
    box(0.54, 0.04, 1.04, pcBlk, 0, 0.05, 0, pc);          // bottom floor plate
    box(0.54, 0.05, 1.04, pcBlk, 0, 1.06, 0, pc);          // top roof plate
    box(0.54, 0.98, 0.06, pcBlk, 0, 0.56, -0.49, pc);      // rear exhaust wall
    // Slim-bezel corner rails on desk-facing (-X) side (replaces solid opaque side wall so RGB fans shine toward desk!)
    box(0.032, 0.98, 0.042, pcBlk, -0.252, 0.56, -0.49, pc).castShadow = false; // rear-left slim pillar
    box(0.032, 0.98, 0.042, pcBlk, -0.252, 0.56,  0.49, pc).castShadow = false; // front-left slim pillar
    // Clear low-tint tempered glass panel on the desk-facing (-X) side
    const pcDeskGlass = box(0.008, 0.78, 0.94, pcGlass, -0.264, 0.66, 0, pc);
    pcDeskGlass.castShadow = false;
    // Perforated matte-dark top mesh strip (subtle ventilation)
    box(0.32, 0.008, 0.78, pcGun, 0.02, 1.088, -0.02, pc).castShadow = false;

    // Clean matte-dark perforated PSU shroud (NO logo / badge)
    const shroudCv = document.createElement('canvas');
    shroudCv.width = 512; shroudCv.height = 128;
    const scx = shroudCv.getContext('2d');
    scx.fillStyle = '#10131a'; scx.fillRect(0, 0, 512, 128);
    scx.fillStyle = '#07090d';
    for (let sx = 28; sx < 484; sx += 16) {
        for (let sy = 24; sy < 104; sy += 16) {
            scx.fillRect(sx, sy, 8, 8);
        }
    }
    const shroudTex = new THREE.CanvasTexture(shroudCv);
    shroudTex.colorSpace = THREE.SRGBColorSpace;
    box(0.48, 0.20, 0.96, pcBlk, 0.01, 0.17, 0, pc);
    const shroudPerf = new THREE.Mesh(
        new THREE.PlaneGeometry(0.17, 0.92),
        new THREE.MeshStandardMaterial({ map: shroudTex, roughness: 0.58, metalness: 0.35 })
    );
    shroudPerf.rotation.x = -Math.PI / 2;
    shroudPerf.position.set(0.02, 0.272, 0);
    pc.add(shroudPerf);
    // Rubber cable pass-through grommets along PSU shroud top
    [0.16, 0.02, -0.18].forEach(function (gz) {
        box(0.055, 0.010, 0.085, mat.rubber(0x090b10), -0.08, 0.274, gz, pc).castShadow = false;
    });

    // Frameless aquarium tempered glass side (+X) & front (+Z) panels (clean, unbranded)
    const pcSideGlass = box(0.008, 0.78, 0.96, pcGlass, 0.268, 0.66, 0, pc);
    pcSideGlass.castShadow = false;
    const pcFrontGlass = box(0.46, 0.78, 0.008, pcGlass, 0.03, 0.66, 0.512, pc);
    pcFrontGlass.castShadow = false;

    // Top I/O panel: unbranded circular power button LED ring, reset button, USB-A/C & audio jacks
    const pwrRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0045, 8, 22), rgbMat(2.1));
    pwrRing.rotation.x = Math.PI / 2;
    pwrRing.position.set(0.15, 1.09, 0.41);
    pwrRing.castShadow = false; pc.add(pwrRing);
    cyl(0.017, 0.017, 0.008, 16, pcBlk, 0.15, 1.09, 0.41, pc).castShadow = false;
    cyl(0.007, 0.007, 0.008, 12, pcSteel, 0.09, 1.09, 0.41, pc).castShadow = false; // reset
    [-0.12, -0.06, 0.00].forEach(function (ux) {
        box(0.030, 0.008, 0.015, pcSteel, ux, 1.09, 0.41, pc).castShadow = false; // USB ports
    });
    cyl(0.006, 0.006, 0.008, 10, pcGun, 0.045, 1.09, 0.41, pc).castShadow = false; // 3.5mm audio

    // --- FULL-ATX MOTHERBOARD (silkscreen traces, VRM fins, chokes, caps, CMOS, PCIe x16, headers) ---
    const moboCv = document.createElement('canvas');
    moboCv.width = 512; moboCv.height = 768;
    const mbx = moboCv.getContext('2d');
    mbx.fillStyle = '#0c0f16'; mbx.fillRect(0, 0, 512, 768);
    // Fine copper/slate silkscreen trace bundles
    mbx.strokeStyle = '#1d2b40'; mbx.lineWidth = 2;
    for (let ti = 0; ti < 32; ti++) {
        mbx.beginPath();
        mbx.moveTo(16 + ti * 15, 10);
        mbx.lineTo(16 + ti * 15, 360 + (ti % 5) * 40);
        mbx.lineTo(40 + ((ti * 19) % 420), 758);
        mbx.stroke();
    }
    // Horizontal memory bus routing between CPU socket and DIMM area
    mbx.strokeStyle = '#2b4a6e'; mbx.lineWidth = 2;
    for (let my = 180; my < 360; my += 10) {
        mbx.beginPath(); mbx.moveTo(210, my); mbx.lineTo(395, my); mbx.stroke();
    }
    // Audio PCB isolation line (bottom-left amber trace)
    mbx.strokeStyle = '#b45309'; mbx.lineWidth = 2;
    mbx.beginPath(); mbx.moveTo(14, 520); mbx.lineTo(98, 520); mbx.lineTo(98, 754); mbx.stroke();
    // Standoff solder pads & border silkscreen
    mbx.strokeStyle = '#28364a'; mbx.lineWidth = 3;
    mbx.strokeRect(12, 12, 488, 744);
    [[26,26],[256,26],[486,26],[26,384],[256,384],[486,384],[26,742],[256,742],[486,742]].forEach(function (sp) {
        mbx.fillStyle = '#94a3b8';
        mbx.beginPath(); mbx.arc(sp[0], sp[1], 7, 0, Math.PI * 2); mbx.fill();
        mbx.fillStyle = '#0c0f16';
        mbx.beginPath(); mbx.arc(sp[0], sp[1], 3.5, 0, Math.PI * 2); mbx.fill();
    });
    // Technical silkscreen slot markings (no brand names)
    mbx.fillStyle = '#475569'; mbx.font = 'bold 14px monospace';
    mbx.fillText('DDR5_A1/A2/B1/B2', 310, 148);
    mbx.fillText('PCIEX16_G5', 140, 444);
    mbx.fillText('M.2_NVME_1', 150, 392);
    mbx.fillText('M.2_NVME_2', 150, 560);
    mbx.fillText('SATA6G_1-4', 392, 610);
    const moboTex = new THREE.CanvasTexture(moboCv);
    moboTex.colorSpace = THREE.SRGBColorSpace;
    const moboPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.72),
        new THREE.MeshStandardMaterial({ map: moboTex, roughness: 0.52, metalness: 0.22, side: THREE.FrontSide })
    );
    moboPlane.rotation.y = Math.PI / 2;
    moboPlane.position.set(-0.184, 0.63, -0.07);
    pc.add(moboPlane);

    // Sleek unbranded matte-dark motherboard tray / chamber divider behind PCB only
    // Ends at z = +0.23 so the 3 side-intake RGB fans at z = +0.34 stay completely open & visible from the desk (-X)!
    box(0.016, 0.76, 0.60, pcDark, -0.194, 0.63, -0.07, pc).castShadow = false;
    // Clean subtle backside rubber cable-pass-through grommets facing the desk (-X) — zero branding
    [-0.14, 0.08].forEach(function (gy) {
        box(0.008, 0.14, 0.048, mat.rubber(0x161a22), -0.203, 0.63 + gy, 0.14, pc).castShadow = false;
        box(0.006, 0.11, 0.018, pcGun, -0.205, 0.63 + gy, 0.14, pc).castShadow = false;
    });
    // Vertical beveled trim edge framing the tray/fan-bay divider
    box(0.022, 0.78, 0.016, pcGun, -0.194, 0.63, 0.232, pc).castShadow = false;

    // Rear I/O shroud & finned VRM heatsinks (rear vertical + top horizontal)
    box(0.056, 0.24, 0.088, pcGun, -0.156, 0.79, -0.31, pc).castShadow = false;
    for (let vf = 0; vf < 7; vf++) {
        box(0.062, 0.012, 0.076, pcSteel, -0.152, 0.69 + vf * 0.032, -0.31, pc).castShadow = false;
    }
    box(0.048, 0.068, 0.24, pcGun, -0.156, 0.90, -0.14, pc).castShadow = false;
    for (let tf = 0; tf < 8; tf++) {
        box(0.052, 0.058, 0.010, pcSteel, -0.152, 0.90, -0.24 + tf * 0.028, pc).castShadow = false;
    }

    // VRM chokes (square matte blocks) & solid aluminum capacitors
    for (let ci = 0; ci < 7; ci++) {
        box(0.022, 0.022, 0.022, pcDark, -0.172, 0.67 + ci * 0.032, -0.245, pc).castShadow = false;
        const cap = cyl(0.008, 0.008, 0.024, 10, pcSteel, -0.172, 0.67 + ci * 0.032, -0.222, pc);
        cap.rotation.z = Math.PI / 2; cap.castShadow = false;
    }
    // Top VRM chokes & caps
    for (let ci = 0; ci < 6; ci++) {
        box(0.022, 0.022, 0.022, pcDark, -0.172, 0.848, -0.20 + ci * 0.032, pc).castShadow = false;
        const tCap = cyl(0.008, 0.008, 0.022, 10, pcSteel, -0.172, 0.824, -0.20 + ci * 0.032, pc);
        tCap.rotation.z = Math.PI / 2; tCap.castShadow = false;
    }

    // Silver CR2032 CMOS coin battery in dark retention holder
    const cmosHolder = cyl(0.026, 0.026, 0.012, 18, pcDark, -0.178, 0.52, -0.22, pc);
    cmosHolder.rotation.z = Math.PI / 2; cmosHolder.castShadow = false;
    const cmosCell = cyl(0.021, 0.021, 0.010, 20, pcSteel, -0.174, 0.52, -0.22, pc);
    cmosCell.rotation.z = Math.PI / 2; cmosCell.castShadow = false;

    // Chipset (PCH) heatsink with machined ribs
    box(0.028, 0.13, 0.15, pcGun, -0.170, 0.36, 0.09, pc).castShadow = false;
    for (let pf = 0; pf < 5; pf++) {
        box(0.032, 0.012, 0.135, pcSteel, -0.168, 0.31 + pf * 0.024, 0.09, pc).castShadow = false;
    }

    // Reinforced steel PCIe x16 primary slot + secondary PCIe x4/x1 slots
    box(0.028, 0.024, 0.25, pcSteel, -0.172, 0.455, -0.14, pc).castShadow = false;
    box(0.024, 0.016, 0.23, pcDark,  -0.168, 0.455, -0.14, pc).castShadow = false;
    box(0.024, 0.018, 0.11, pcDark,  -0.172, 0.36,  -0.21, pc).castShadow = false;
    box(0.024, 0.016, 0.07, pcDark,  -0.172, 0.32,  -0.23, pc).castShadow = false;

    // Motherboard headers: 24-pin ATX, 8-pin EPS, SATA port stack, fan/RGB headers
    box(0.028, 0.145, 0.028, pcDark, -0.170, 0.64, 0.16, pc).castShadow = false;  // 24-pin ATX
    box(0.026, 0.028, 0.056, pcDark, -0.170, 0.94, -0.26, pc).castShadow = false; // 8-pin EPS
    box(0.034, 0.088, 0.042, pcGun,  -0.168, 0.39, 0.19, pc).castShadow = false;  // 4-port SATA stack
    [-0.14, -0.06, 0.02, 0.10].forEach(function (hz) {
        box(0.018, 0.016, 0.032, pcSteel, -0.175, 0.295, hz, pc).castShadow = false; // fan/RGB headers
    });

    // --- STORAGE: Dual M.2 NVMe SSDs with ribbed thermal heatsinks + 2.5" SATA SSD ---
    // M.2 #1 (above GPU)
    box(0.020, 0.036, 0.165, pcGun, -0.172, 0.56, -0.12, pc).castShadow = false;
    for (let m1 = 0; m1 < 4; m1++) {
        box(0.024, 0.005, 0.155, pcSteel, -0.169, 0.548 + m1 * 0.008, -0.12, pc).castShadow = false;
    }
    const m2Screw1 = cyl(0.005, 0.005, 0.012, 8, pcSteel, -0.164, 0.56, -0.04, pc);
    m2Screw1.rotation.z = Math.PI / 2; m2Screw1.castShadow = false;
    // M.2 #2 (below GPU)
    box(0.020, 0.034, 0.165, pcGun, -0.172, 0.38, -0.09, pc).castShadow = false;
    for (let m2 = 0; m2 < 3; m2++) {
        box(0.024, 0.005, 0.155, pcSteel, -0.169, 0.369 + m2 * 0.010, -0.09, pc).castShadow = false;
    }
    // 2.5" SATA SSD tucked cleanly on rear tray well clear of ALL side-intake RGB fans
    box(0.018, 0.145, 0.14, pcGun, -0.176, 0.62, -0.34, pc).castShadow = false;
    box(0.005, 0.125, 0.12, pcDark, -0.165, 0.62, -0.34, pc).castShadow = false;

    // --- SWAPPABLE COOLING: AIO LIQUID (240mm / 360mm) vs DUAL-TOWER AIR COOLER ---
    box(0.022, 0.155, 0.155, pcSteel, -0.174, 0.70, -0.12, pc).castShadow = false; // CPU socket frame
    const coldPlate = cyl(0.088, 0.088, 0.018, 28, pcCopper, -0.160, 0.70, -0.12, pc);
    coldPlate.rotation.z = Math.PI / 2; coldPlate.castShadow = false;

    const aioGroup = new THREE.Group();
    pc.add(aioGroup);
    const aioRadGroup = new THREE.Group();
    aioRadGroup.position.set(0.02, 1.005, -0.01);
    aioGroup.add(aioRadGroup);
    box(0.32, 0.052, 0.78, pcGun, 0, 0, 0, aioRadGroup).castShadow = false; // top radiator core
    box(0.325, 0.056, 0.055, pcDark, 0, 0, 0.37, aioRadGroup).castShadow = false; // rad front tank
    box(0.325, 0.056, 0.055, pcDark, 0, 0, -0.37, aioRadGroup).castShadow = false; // rad rear tank
    const aioFan3rd = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 20), rgbMat(1.6));
    aioFan3rd.rotation.x = Math.PI / 2; aioFan3rd.position.set(0.02, 0.973, -0.24); aioFan3rd.castShadow = false;
    aioGroup.add(aioFan3rd);
    const aioFanPair = [-0.12, 0.12].map(fz => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 8, 20), rgbMat(1.6));
        ring.rotation.x = Math.PI / 2; ring.position.set(0.02, 0.973, fz); ring.castShadow = false;
        aioGroup.add(ring); return ring;
    });
    const aioBody = cyl(0.084, 0.088, 0.062, 28, pcDark, -0.126, 0.70, -0.12, aioGroup);
    aioBody.rotation.z = Math.PI / 2;
    const aioRingMat = rgbMat(2.0);
    const aioRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0085, 10, 28), aioRingMat);
    aioRing.rotation.y = Math.PI / 2; aioRing.position.set(-0.094, 0.70, -0.12); aioGroup.add(aioRing);
    const aioCap = cyl(0.054, 0.054, 0.008, 24, pcGun, -0.096, 0.70, -0.12, aioGroup);
    aioCap.rotation.z = Math.PI / 2; aioCap.castShadow = false;
    [-0.026, 0.026].forEach(function (hz) {
        const hose = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.10, 0.72 + hz * 0.5, -0.04 + hz),
                new THREE.Vector3( 0.03, 0.85, 0.17 + hz),
                new THREE.Vector3( 0.03, 0.99, 0.32 + hz * 0.5)
            ]), 20, 0.0125, 8, false),
            mat.rubber(0x1a1d24)
        );
        hose.castShadow = false; aioGroup.add(hose);
    });

    // Unbranded Dual-Tower Finned Air Cooler (shown when cooler === 'air')
    const airCoolerGroup = new THREE.Group();
    airCoolerGroup.visible = false;
    airCoolerGroup.position.set(-0.065, 0.70, -0.12);
    pc.add(airCoolerGroup);
    // Twin aluminum fin stacks
    [-0.052, 0.052].forEach(function (tz) {
        for (let fi = 0; fi < 7; fi++) {
            box(0.165, 0.165, 0.006, pcSteel, 0, 0, tz + (fi - 3) * 0.010, airCoolerGroup).castShadow = false;
        }
        // Top dark anodized heatsink cap
        box(0.170, 0.170, 0.068, pcDark, 0.088, 0, tz, airCoolerGroup).castShadow = false;
    });
    // 6 protruding copper heatpipe caps through each tower face
    [-0.052, 0.052].forEach(function (tz) {
        [-0.05, 0, 0.05].forEach(function (hy) {
            const hpCap = cyl(0.007, 0.007, 0.022, 10, pcCopper, 0.122, hy, tz, airCoolerGroup);
            hpCap.rotation.z = Math.PI / 2; hpCap.castShadow = false;
        });
    });
    // Spinning RGB center fan between the two brushed aluminum fin towers
    const airRgbMat = mat.emissive(NEON.cyan, 1.8);
    const airFanSpin = new THREE.Group();
    airFanSpin.position.set(0.0, 0, 0.0);
    airCoolerGroup.add(airFanSpin);
    const airRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.007, 8, 24), airRgbMat);
    airRing.rotation.y = Math.PI / 2; airRing.castShadow = false; airCoolerGroup.add(airRing);
    for (let bi = 0; bi < 7; bi++) {
        const ba = (bi / 7) * Math.PI * 2;
        const bl = box(0.012, 0.052, 0.018, pcSteel, 0, Math.sin(ba) * 0.032, Math.cos(ba) * 0.032, airFanSpin);
        bl.rotation.x = -ba; bl.rotation.y = 0.45; bl.castShadow = false;
    }
    const airHub = cyl(0.022, 0.022, 0.020, 14, pcDark, 0, 0, 0, airFanSpin);
    airHub.rotation.z = Math.PI / 2; airHub.castShadow = false;
    // Front slim intake fan frame on right tower
    const cf = box(0.155, 0.155, 0.022, pcDark, 0, 0, 0.104, airCoolerGroup);
    cf.castShadow = false;
    const cHub = cyl(0.024, 0.024, 0.024, 14, pcGun, 0, 0, 0.104, airCoolerGroup);
    cHub.rotation.x = Math.PI / 2; cHub.castShadow = false;

    // --- 2ND M.2 NVMe HEATSINK (visible for 4TB Gen5 RAID-0) ---
    const nvme2Mesh = box(0.018, 0.036, 0.135, pcSteel, -0.166, 0.505, -0.10, pc);
    nvme2Mesh.castShadow = false;
    const nvme2Stripe = box(0.020, 0.006, 0.115, mat.emissive(NEON.cyan, 1.3), -0.165, 0.520, -0.10, pc);
    nvme2Stripe.castShadow = false;
    nvme2Mesh.visible = false;
    nvme2Stripe.visible = false;

    // --- PSU TIER LED TRIM INDICATOR ON SHROUD ---
    const psuLedMat = mat.emissive(0xe2e8f0, 1.35);
    const psuLedStrip = box(0.012, 0.014, 0.24, psuLedMat, 0.172, 0.22, -0.26, pc);
    psuLedStrip.castShadow = false;

    // --- 4x DETAILED DDR5 RAM STICKS (individual groups toggled 2 vs 4 sticks!) ---
    const ramMats = [];
    const ramStickGroups = [];
    for (let r = 0; r < 4; r++) {
        const rz = 0.025 + r * 0.027;
        const rMat = mat.emissive(r % 2 === 0 ? NEON.cyan : NEON.pink, 2.0);
        ramMats.push(rMat);
        // DIMM slot latch clips stay on motherboard even when slot is empty
        box(0.024, 0.016, 0.018, pcSteel, -0.172, 0.805, rz, pc).castShadow = false;
        box(0.024, 0.016, 0.018, pcSteel, -0.172, 0.595, rz, pc).castShadow = false;
        const stickG = new THREE.Group();
        pc.add(stickG);
        ramStickGroups.push(stickG);
        // Machined dark heatspreader body
        box(0.068, 0.188, 0.014, pcGun, -0.142, 0.70, rz, stickG).castShadow = false;
        // Diffused RGB light bar along top edge
        box(0.016, 0.188, 0.012, rMat,  -0.105, 0.70, rz, stickG).castShadow = false;
    }

    // --- MASSIVE TRIPLE-FAN UNBRANDED FLAGSHIP GPU (scalable group + live LED strip) ---
    const gpuY = 0.475; // generous clear air gap above all 3 bottom intake RGB fans
    const gpuZ = -0.07;
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(-0.02, gpuY, gpuZ);
    pc.add(gpuGroup);
    box(0.295, 0.092, 0.64, pcDark, 0, 0, 0, gpuGroup); // outer shroud body
    // Vented brushed aluminum backplate with flow-through cutout
    box(0.300, 0.012, 0.44, pcSteel, 0, 0.052, -0.10, gpuGroup).castShadow = false;
    box(0.300, 0.012, 0.14, pcGun,   0, 0.052,  0.25, gpuGroup).castShadow = false;
    // Exposed horizontal aluminum fin stack along the +X glass-facing edge
    for (let gf = 0; gf < 16; gf++) {
        box(0.018, 0.072, 0.010, pcSteel, 0.146, -0.002, -0.27 + gf * 0.036, gpuGroup).castShadow = false;
    }
    // 3 exposed copper heatpipes running along GPU edge
    [-0.022, 0.0, 0.022].forEach(function (hy) {
        const hp = cyl(0.007, 0.007, 0.54, 10, pcCopper, 0.144, hy, -0.01, gpuGroup);
        hp.rotation.x = Math.PI / 2; hp.castShadow = false;
    });
    // Subtle unbranded RGB edge accent strip on GPU side
    const gpuLedMat = rgbMat(2.0);
    box(0.010, 0.012, 0.52, gpuLedMat, 0.154, 0.038, -0.02, gpuGroup).castShadow = false;
    // PCIe steel rear I/O retention bracket
    box(0.048, 0.115, 0.018, pcSteel, -0.14, gpuY, -0.455, pc).castShadow = false;
    // Minimalist rear-corner anti-sag bracket (100% clear of all 3 bottom intake fans!)
    box(0.020, 0.145, 0.020, pcGun, -0.155, 0.355, -0.37, pc).castShadow = false;
    box(0.045, 0.012, 0.026, pcSteel, -0.135, 0.428, -0.37, pc).castShadow = false;

    // --- COMBED SLEEVED CABLES (24-pin ATX, 8-pin EPS, 12VHPWR GPU) ---
    // 24-pin ATX (4 bundled strands + 2 cable combs)
    [-0.024, -0.008, 0.008, 0.024].forEach(function (cz) {
        const strand = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.158, 0.64, 0.16 + cz * 0.6),
                new THREE.Vector3(-0.088, 0.60, 0.22 + cz * 0.6),
                new THREE.Vector3(-0.082, 0.42, 0.20 + cz * 0.6),
                new THREE.Vector3(-0.082, 0.27, 0.16 + cz * 0.6)
            ]), 14, 0.006, 6, false),
            cz < 0 ? pcSteel : pcGun
        );
        strand.castShadow = false; pc.add(strand);
    });
    box(0.022, 0.014, 0.048, pcDark, -0.086, 0.50, 0.21, pc).castShadow = false; // 24-pin comb
    box(0.022, 0.014, 0.048, pcDark, -0.082, 0.36, 0.185, pc).castShadow = false; // 24-pin comb

    // 8-pin EPS CPU power cable routed cleanly to top rear corner
    [-0.008, 0.008].forEach(function (ez) {
        const eps = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.160, 0.94, -0.26 + ez),
                new THREE.Vector3(-0.125, 0.98, -0.32 + ez),
                new THREE.Vector3(-0.175, 1.00, -0.37 + ez)
            ]), 12, 0.0055, 6, false),
            pcGun
        );
        eps.castShadow = false; pc.add(eps);
    });

    // 12VHPWR GPU power cable routed UP & BACK into motherboard grommet (bottom fans 100% clear!)
    [-0.010, 0.010].forEach(function (gz) {
        const gCab = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.110, gpuY + 0.015, 0.04 + gz),
                new THREE.Vector3(0.060, gpuY + 0.055, 0.14 + gz),
                new THREE.Vector3(-0.145, gpuY + 0.050, 0.175 + gz)
            ]), 14, 0.007, 6, false),
            pcDark
        );
        gCab.castShadow = false; pc.add(gCab);
    });
    box(0.022, 0.014, 0.034, pcSteel, 0.055, gpuY + 0.055, 0.14, pc).castShadow = false; // GPU comb

    // --- SPINNING RGB HALO FANS (square frame, corner pads, hub, curved blades, RGB ring) ---
    function addRgbFan(fx, fy, fz, radius, axis, speed) {
        const hub = new THREE.Group();
        hub.position.set(fx, fy, fz);
        pc.add(hub);
        // Smooth RGB diffuser halo cleanly INSIDE bezel frame (zero z-fighting or jagged clipping!)
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.86, 0.0082, 12, 36), rgbMat(2.15));
        if (axis === 'x') { ring.rotation.y = Math.PI / 2; ring.position.x = 0.003; }
        else if (axis === 'y') { ring.rotation.x = Math.PI / 2; ring.position.y = 0.003; }
        else { ring.position.z = 0.003; }
        ring.castShadow = false; hub.add(ring);
        // Open-through slim bezel frame wider than RGB ring so edges stay razor-sharp
        const fSize = radius * 2.24;
        const rimT = 0.011;
        if (axis === 'x') {
            box(0.016, rimT, fSize, pcDark, 0,  fSize * 0.5, 0, hub).castShadow = false;
            box(0.016, rimT, fSize, pcDark, 0, -fSize * 0.5, 0, hub).castShadow = false;
            box(0.016, fSize, rimT, pcDark, 0, 0,  fSize * 0.5, hub).castShadow = false;
            box(0.016, fSize, rimT, pcDark, 0, 0, -fSize * 0.5, hub).castShadow = false;
        } else if (axis === 'y') {
            box(fSize, 0.016, rimT, pcDark, 0, 0,  fSize * 0.5, hub).castShadow = false;
            box(fSize, 0.016, rimT, pcDark, 0, 0, -fSize * 0.5, hub).castShadow = false;
            box(rimT, 0.016, fSize, pcDark,  fSize * 0.5, 0, 0, hub).castShadow = false;
            box(rimT, 0.016, fSize, pcDark, -fSize * 0.5, 0, 0, hub).castShadow = false;
        } else {
            box(fSize, rimT, 0.016, pcDark, 0,  fSize * 0.5, 0, hub).castShadow = false;
            box(fSize, rimT, 0.016, pcDark, 0, -fSize * 0.5, 0, hub).castShadow = false;
            box(rimT, fSize, 0.016, pcDark,  fSize * 0.5, 0, 0, hub).castShadow = false;
            box(rimT, fSize, 0.016, pcDark, -fSize * 0.5, 0, 0, hub).castShadow = false;
        }
        // Center motor hub
        const mHub = cyl(radius * 0.26, radius * 0.26, 0.022, 16, pcGun, 0, 0, 0, hub);
        if (axis === 'x') mHub.rotation.z = Math.PI / 2;
        else if (axis === 'z') mHub.rotation.x = Math.PI / 2;
        mHub.castShadow = false;
        // 9 angled spinning fan blades
        const blades = new THREE.Group();
        hub.add(blades);
        for (let b = 0; b < 9; b++) {
            const ang = (b / 9) * Math.PI * 2;
            const bl = box(axis === 'x' ? 0.012 : radius * 0.68,
                           axis === 'y' ? 0.012 : radius * 0.26,
                           axis === 'z' ? 0.012 : radius * 0.26,
                           pcSteel, 0, 0, 0, blades);
            if (axis === 'x') {
                bl.position.set(0, Math.cos(ang) * radius * 0.50, Math.sin(ang) * radius * 0.50);
                bl.rotation.x = ang;
                bl.rotation.y = 0.26;
            } else if (axis === 'y') {
                bl.position.set(Math.cos(ang) * radius * 0.50, 0, Math.sin(ang) * radius * 0.50);
                bl.rotation.y = ang;
                bl.rotation.z = 0.26;
            } else {
                bl.position.set(Math.cos(ang) * radius * 0.50, Math.sin(ang) * radius * 0.50, 0);
                bl.rotation.z = ang;
                bl.rotation.x = 0.26;
            }
            bl.castShadow = false;
        }
        spinners.push({ mesh: blades, speed: speed, axis: axis });
    }

    // 3 side intake RGB fans
    for (let i = 0; i < 3; i++) addRgbFan(-0.205, 0.41 + i * 0.23, 0.34, 0.102, 'x', 7.8 + i * 0.5);
    // Double-sided subtle RGB diffuser ring trim facing the desk (-X) for crisp angle visibility
    for (let i = 0; i < 3; i++) {
        const dHalo = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0075, 12, 36), rgbMat(2.1));
        dHalo.rotation.y = Math.PI / 2;
        dHalo.position.set(-0.236, 0.41 + i * 0.23, 0.34);
        dHalo.castShadow = false; pc.add(dHalo);
    }
    // 1 rear exhaust RGB fan
    addRgbFan(0.02, 0.72, -0.455, 0.108, 'z', 8.4);
    // 3 top radiator RGB fans
    for (let i = 0; i < 3; i++) addRgbFan(0.02, 0.968, -0.24 + i * 0.24, 0.098, 'y', 8.0 + i * 0.4);
    // 3 bottom PSU-shroud intake RGB fans
    for (let i = 0; i < 3; i++) addRgbFan(0.02, 0.302, -0.22 + i * 0.22, 0.088, 'y', 7.2 + i * 0.35);

    // --- NZXT KRAKEN ELITE 360 ROUND LCD SCREEN (live CPU temp CanvasTexture) ---
    const lcdCv = document.createElement('canvas');
    lcdCv.width = 128; lcdCv.height = 128;
    const lcdCtx = lcdCv.getContext('2d');
    const lcdTex = new THREE.CanvasTexture(lcdCv);
    lcdTex.colorSpace = THREE.SRGBColorSpace;
    function drawKrakenLcd(tempC, accent) {
        lcdCtx.fillStyle = '#040814';
        lcdCtx.fillRect(0, 0, 128, 128);
        lcdCtx.strokeStyle = accent || '#00f3ff';
        lcdCtx.lineWidth = 8;
        lcdCtx.beginPath(); lcdCtx.arc(64, 64, 52, 0, Math.PI * 2); lcdCtx.stroke();
        lcdCtx.fillStyle = '#e2e8f0';
        lcdCtx.textAlign = 'center';
        lcdCtx.font = 'bold 14px monospace';
        lcdCtx.fillText('CPU TEMP', 64, 48);
        lcdCtx.fillStyle = accent || '#00f3ff';
        lcdCtx.font = 'bold 34px monospace';
        lcdCtx.fillText(Math.round(tempC) + '°C', 64, 84);
        lcdTex.needsUpdate = true;
    }
    drawKrakenLcd(42, '#00f3ff');
    const krakenLcdMesh = new THREE.Mesh(
        new THREE.CircleGeometry(0.056, 28),
        new THREE.MeshBasicMaterial({ map: lcdTex })
    );
    krakenLcdMesh.rotation.y = Math.PI / 2;
    krakenLcdMesh.position.set(-0.090, 0.70, -0.12);
    aioGroup.add(krakenLcdMesh);

    // --- EKWB QUANTUM CUSTOM LIQUID LOOP (acrylic pump-res cylinder + hardline coolant tubes + compression fittings) ---
    const customLoopGroup = new THREE.Group();
    customLoopGroup.visible = false;
    pc.add(customLoopGroup);
    const coolantMat = mat.emissive(0x00f3ff, 1.9);
    // Clear acrylic pump-reservoir cylinder cleanly on right side (zero overlap with bottom fans!)
    const resGlass = cyl(0.036, 0.036, 0.34, 24, mat.glass(0xd8f4ff, 0.24), 0.13, 0.72, 0.26, customLoopGroup);
    resGlass.castShadow = false;
    const resFluid = cyl(0.029, 0.029, 0.24, 20, coolantMat, 0.13, 0.69, 0.26, customLoopGroup);
    resFluid.castShadow = false;
    cyl(0.040, 0.040, 0.035, 20, pcDark, 0.13, 0.535, 0.26, customLoopGroup).castShadow = false; // pump base
    cyl(0.040, 0.040, 0.024, 20, pcSteel, 0.13, 0.90, 0.26, customLoopGroup).castShadow = false; // top cap
    // Slim clear CPU waterblock
    box(0.042, 0.105, 0.105, mat.glass(0xd8f4ff, 0.3), -0.145, 0.70, -0.12, customLoopGroup).castShadow = false;
    box(0.020, 0.072, 0.072, coolantMat, -0.155, 0.70, -0.12, customLoopGroup).castShadow = false;
    // Hardline coolant tubes + metallic compression fittings
    [
        [new THREE.Vector3(0.13, 0.89, 0.26), new THREE.Vector3(0.13, 0.97, 0.22), new THREE.Vector3(0.02, 0.97, 0.14)],
        [new THREE.Vector3(-0.13, 0.72, -0.07), new THREE.Vector3(-0.04, 0.84, 0.10), new THREE.Vector3(0.10, 0.84, 0.26)],
        [new THREE.Vector3(0.13, 0.55, 0.26), new THREE.Vector3(0.13, 0.50, 0.20), new THREE.Vector3(0.08, 0.49, 0.02)]
    ].forEach(function (pts) {
        const hardTube = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.0095, 10, false),
            coolantMat
        );
        hardTube.castShadow = false;
        customLoopGroup.add(hardTube);
        pts.slice(0, 1).concat(pts.slice(-1)).forEach(function (fp) {
            const fit = cyl(0.0135, 0.0135, 0.016, 12, pcSteel, fp.x, fp.y, fp.z, customLoopGroup);
            fit.castShadow = false;
        });
    });

    // --- PSU SHROUD LIVE BRAND BADGE (CanvasTexture cutout on lower-left shroud side!) ---
    const psuBadgeCv = document.createElement('canvas');
    psuBadgeCv.width = 256; psuBadgeCv.height = 64;
    const psuBadgeCtx = psuBadgeCv.getContext('2d');
    const psuBadgeTex = new THREE.CanvasTexture(psuBadgeCv);
    psuBadgeTex.colorSpace = THREE.SRGBColorSpace;
    const psuBadges = {
        seasonic: { text: 'SEASONIC TX-1600', col: '#00f3ff', bg: '#0c1220' },
        corsair:  { text: 'CORSAIR AX1600i',  col: '#facc15', bg: '#111116' },
        bequiet:  { text: 'BE QUIET! 1300W',  col: '#e2e8f0', bg: '#0a0a0d' },
        evga:     { text: 'EVGA 1000 G7',     col: '#ffffff', bg: '#141923' }
    };
    function drawPsuBadge(id) {
        const b = psuBadges[id] || psuBadges.seasonic;
        psuBadgeCtx.fillStyle = b.bg;
        psuBadgeCtx.fillRect(0, 0, 256, 64);
        psuBadgeCtx.strokeStyle = b.col;
        psuBadgeCtx.lineWidth = 4;
        psuBadgeCtx.strokeRect(3, 3, 250, 58);
        psuBadgeCtx.fillStyle = b.col;
        psuBadgeCtx.font = 'bold 21px monospace';
        psuBadgeCtx.textAlign = 'center';
        psuBadgeCtx.fillText(b.text, 128, 40);
        psuBadgeTex.needsUpdate = true;
    }
    drawPsuBadge('seasonic');
    const psuBadgeMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.070),
        new THREE.MeshBasicMaterial({ map: psuBadgeTex })
    );
    psuBadgeMesh.rotation.y = Math.PI / 2;
    psuBadgeMesh.position.set(0.175, 0.14, -0.26);
    pc.add(psuBadgeMesh);

    // Grab GPU shroud body material for live brand color swaps (FE / ROG / Suprim / Aero / Nitro+ / XFX)
    const gpuShroudMat = gpuGroup.children[0].material;
    const gpuBaseColor = gpuShroudMat && gpuShroudMat.color ? gpuShroudMat.color.getHex() : 0x161922;
    const airFrameMat = cf.material;
    const airBladeMat = airFanSpin.children[0] ? airFanSpin.children[0].material : pcSteel;
    const ramSpreaderMats = ramStickGroups.map(sg => sg.children[0].material);
    const nvmeAccentMat = nvme2Stripe.material;

    // Live customizable PC hardware & RGB theme state (updated by #pcSpecsModal)
    let pcRgbTheme = 'rainbow';
    let pcGpuLedMult = 1.0;
    let lastLcdTemp = 42;
    let lcdTick = -1;
    const pcAccentMats = [aioRingMat, gpuLedMat, airRgbMat, coolantMat];

    window.applyPcConfig3D = function (cfg) {
        if (!cfg || typeof cfg !== 'object') return;
        if (typeof cfg.rgb === 'string') pcRgbTheme = cfg.rgb;

        // 1. RAM brand & stick count (Kingston Fury = 2 sticks; G.Skill / Dominator / T-Force = 4 sticks)
        const dimms = cfg.ram === 'fury32' ? 2 : 4;
        const ramScaleY = cfg.ram === 'dom96' ? 1.14 : (cfg.ram === 'fury32' ? 0.90 : 1.0);
        const ramHex = cfg.ram === 'tforce64' ? 0xe5e7eb : (cfg.ram === 'dom96' ? 0x334155 : (cfg.ram === 'fury32' ? 0x111827 : 0x94a3b8));
        for (let r = 0; r < ramStickGroups.length; r++) {
            ramStickGroups[r].visible = (r < dimms);
            ramStickGroups[r].scale.set(1, ramScaleY, 1);
            if (ramSpreaderMats[r] && ramSpreaderMats[r].color) ramSpreaderMats[r].color.setHex(ramHex);
        }

        // 2. Cooling swap: Air (Noctua / Dark Rock) vs AIO (Corsair / Kraken LCD / ARCTIC 240) vs EKWB Custom Loop
        const isAir = (cfg.cooler === 'noctua' || cfg.cooler === 'darkrock' || cfg.cooler === 'air');
        const isCustom = (cfg.cooler === 'ekwb');
        airCoolerGroup.visible = isAir;
        customLoopGroup.visible = isCustom;
        aioGroup.visible = !isAir && !isCustom;
        if (isAir) {
            if (airFrameMat && airFrameMat.color) airFrameMat.color.setHex(cfg.cooler === 'noctua' ? 0xd4b895 : 0x16181f);
            if (airBladeMat && airBladeMat.color) airBladeMat.color.setHex(cfg.cooler === 'noctua' ? 0x6b3f2a : 0x262932);
        } else if (!isCustom) {
            const is240 = (cfg.cooler === 'arctic' || cfg.cooler === '240');
            aioRadGroup.scale.set(1, 1, is240 ? 0.72 : 1.0);
            aioFan3rd.visible = !is240;
            krakenLcdMesh.visible = (cfg.cooler === 'kraken');
            lastLcdTemp = cfg.cpu === '9950x3d' || cfg.cpu === '285k' ? 54 : 42;
            if (krakenLcdMesh.visible) drawKrakenLcd(lastLcdTemp, pcRgbTheme === 'magenta' ? '#ff00a0' : '#00f3ff');
        }

        // 3. GPU brand shroud color, material tint, physical scale & LED brightness
        const gpuMap = {
            '5090fe':   { sx: 1.00, sy: 1.00, sz: 0.96, col: 0x3b3f4a, mult: 1.1 },
            '5090rog':  { sx: 1.06, sy: 1.14, sz: 1.05, col: 0x12141a, mult: 1.45 },
            '5080msi':  { sx: 0.98, sy: 0.98, sz: 0.96, col: 0x8b929e, mult: 1.15 },
            '5070aero': { sx: 0.92, sy: 0.88, sz: 0.90, col: 0xe5e7eb, mult: 1.05 },
            '9070sap':  { sx: 0.96, sy: 0.94, sz: 0.95, col: 0x4b5563, mult: 1.35 },
            '9070xfx':  { sx: 0.95, sy: 0.92, sz: 0.94, col: 0x141519, mult: 1.0 }
        };
        const gm = gpuMap[cfg.gpu] || gpuMap['5090fe'];
        gpuGroup.scale.set(gm.sx, gm.sy, gm.sz);
        pcGpuLedMult = gm.mult;
        if (gpuShroudMat && gpuShroudMat.color) gpuShroudMat.color.setHex(gm.col);

        // 4. Storage 1 vs 2 visible ribbed M.2 NVMe heatsinks + brand accent stripe
        const showNvme2 = (cfg.ssd === 'wd4tb' || cfg.ssd === 'cru4tb' || cfg.ssd === '4tb');
        nvme2Mesh.visible = showNvme2;
        nvme2Stripe.visible = showNvme2;
        if (nvmeAccentMat && nvmeAccentMat.emissive) {
            if (cfg.ssd === 'wd4tb') nvmeAccentMat.emissive.setHex(0xf59e0b);
            else if (cfg.ssd === 'cru4tb') nvmeAccentMat.emissive.setHex(0x38bdf8);
            else nvmeAccentMat.emissive.setHex(0xf97316);
        }

        // 5. PSU shroud live brand badge & LED trim
        drawPsuBadge(cfg.psu);
        if (psuLedMat && psuLedMat.emissive) {
            const pCol = cfg.psu === 'corsair' ? 0xfacc15 : (cfg.psu === 'bequiet' ? 0xe2e8f0 : (cfg.psu === 'evga' ? 0xffffff : 0x00f3ff));
            psuLedMat.emissive.setHex(pCol);
        }
    };

    crib3d.ticks.push(function (t) {
        if (airCoolerGroup.visible) airFanSpin.rotation.x = t * 9.5;
        if (aioGroup.visible && krakenLcdMesh.visible && Math.floor(t * 2) !== lcdTick) {
            lcdTick = Math.floor(t * 2);
            const liveTemp = lastLcdTemp + Math.sin(t * 0.7) * 2.5;
            drawKrakenLcd(liveTemp, pcRgbTheme === 'magenta' ? '#ff00a0' : (pcRgbTheme === 'amber' ? '#f59e0b' : '#00f3ff'));
        }
        const applyMatTheme = (m, idx, mult) => {
            if (!m || !m.emissive) return;
            if (pcRgbTheme === 'off') { m.emissiveIntensity = 0.0; }
            else if (pcRgbTheme === 'cyan') { m.emissive.setHex(0x00f3ff); m.emissiveIntensity = (1.6 + Math.sin(t * 3.0 + idx * 0.5) * 0.45) * mult; }
            else if (pcRgbTheme === 'magenta') { m.emissive.setHex(0xff00a0); m.emissiveIntensity = (1.6 + Math.sin(t * 3.0 + idx * 0.5) * 0.45) * mult; }
            else if (pcRgbTheme === 'white') { m.emissive.setHex(0xe2e8f0); m.emissiveIntensity = 1.45 * mult; }
            else if (pcRgbTheme === 'amber') { m.emissive.setHex(0xf59e0b); m.emissiveIntensity = (1.55 + Math.sin(t * 2.8 + idx * 0.5) * 0.4) * mult; }
            else if (pcRgbTheme === 'ice') { m.emissive.setHex(0x7dd3fc); m.emissiveIntensity = (1.65 + Math.sin(t * 2.4 + idx * 0.5) * 0.4) * mult; }
            else {
                if (m.emissive.setHSL) m.emissive.setHSL((t * 0.18 + idx * 0.16) % 1, 0.95, 0.55);
                m.emissiveIntensity = (1.6 + Math.sin(t * 3.2 + idx * 0.8) * 0.5) * mult;
            }
        };
        for (let r = 0; r < ramMats.length; r++) applyMatTheme(ramMats[r], r, 1.0);
        for (let a = 0; a < pcAccentMats.length; a++) {
            applyMatTheme(pcAccentMats[a], a + 2, pcAccentMats[a] === gpuLedMat ? pcGpuLedMult : 1.0);
        }
    });

    pc.name = 'pcTower';
    interactive(pc, '🌈 CUSTOM RGB RIG // CLICK TO INSPECT',
                function () {
                    if (typeof window.openPcSpecsModal === 'function') window.openPcSpecsModal();
                    if (typeof window.inspectGamerGear === 'function') window.inspectGamerGear('pctower');
                }, NEON.cyan);

    // --- Custom 75% / TKL RGB Mechanical Keyboard (CNC wedge chassis, sculpted PBT keycaps, volume knob, coiled aviator cable)
    const kb = new THREE.Group();
    kb.position.set(0.18, 0.812, 0.30);
    g.add(kb);

    const kbDeck = new THREE.Group();
    kbDeck.rotation.x = 0.065; // ergonomic typing tilt toward the user
    kb.add(kbDeck);

    const kbCaseMat  = mat.metal(0x181b26, 0.34);
    const kbTrimMat  = mat.metal(0x32374a, 0.24);
    const kbKeyDark  = mat.plastic(0x1b1e2c, 0.42);
    const kbKeyMod   = mat.plastic(0x2b3044, 0.40);
    const kbKeyCyan  = mat.plastic(0x06b6d4, 0.32);
    const kbKeyPink  = mat.plastic(0xec4899, 0.32);

    // CNC dark aluminum angled wedge body + chamfered top bezel rails + perimeter RGB diffuser
    box(0.95, 0.028, 0.34, kbCaseMat, 0, 0.012, 0, kbDeck);
    box(0.96, 0.008, 0.348, rgbMat(1.25), 0, 0.003, 0, kbDeck).castShadow = false; // perimeter underglow bar
    // Raised anodized aluminum top bezel frame around the recessed key well
    box(0.95, 0.012, 0.018, kbTrimMat, 0, 0.028, -0.161, kbDeck);
    box(0.95, 0.010, 0.018, kbTrimMat, 0, 0.026,  0.161, kbDeck);
    box(0.018, 0.011, 0.34, kbTrimMat, -0.466, 0.027, 0, kbDeck);
    box(0.018, 0.011, 0.34, kbTrimMat,  0.466, 0.027, 0, kbDeck);
    // Glowing recessed RGB switch plate beneath the keycaps (shines through gaps!)
    box(0.91, 0.004, 0.30, rgbMat(1.15), 0, 0.0265, 0, kbDeck).castShadow = false;

    // 5-row sculpted PBT keycaps with per-key RGB under-glow legends, accent WASD/ESC/Enter & realistic key widths
    const kbRows = [
        // Row 0: Esc + numbers + Backspace + Del
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8, 1],
        // Row 1: Tab + QWERTY + \ + PgUp
        [1.4, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.4, 1],
        // Row 2: Caps + ASDF + Enter + PgDn
        [1.65, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.15, 1],
        // Row 3: Shift + ZXCV + RShift + Up
        [2.1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.7, 1, 1],
        // Row 4: Ctrl Win Alt Spacebar Alt Fn Left Down Right
        [1.25, 1.25, 1.25, 6.25, 1.15, 1.15, 1, 1, 1]
    ];
    const unitW = 0.055;
    kbRows.forEach(function (row, r) {
        let curX = -0.442;
        const z = -0.118 + r * 0.058;
        row.forEach(function (u, c) {
            const w = u * unitW - 0.007;
            const cx = curX + (u * unitW) / 2;
            curX += u * unitW;
            // Pick keycap color (ESC pink, Enter cyan, WASD cyan accent, modifiers slate, alphas charcoal)
            let capMat = kbKeyDark;
            if (r === 0 && c === 0) capMat = kbKeyPink;
            else if (r === 2 && c === 12) capMat = kbKeyCyan;
            else if ((r === 1 && c === 2) || (r === 2 && (c === 1 || c === 2 || c === 3))) capMat = kbKeyCyan;
            else if (u > 1.2 || r === 4 || (r === 3 && c >= 12) || (r <= 2 && c === row.length - 1)) capMat = kbKeyMod;
            // Sculpted tapered dark PBT keycap body
            box(w, 0.015, 0.044, capMat, cx, 0.0355, z, kbDeck).castShadow = false;
            // Per-key RGB backlit shine-through legend bar on top of each cap
            box(Math.min(w * 0.56, 0.028), 0.0022, 0.008, rgbKeyMat(c, r), cx, 0.0436, z - 0.005, kbDeck).castShadow = false;
        });
    });

    // Top-right CNC knurled aluminum volume knob + 3 micro status LEDs
    cyl(0.017, 0.018, 0.020, 18, kbTrimMat, 0.432, 0.038, -0.118, kbDeck);
    cyl(0.014, 0.014, 0.003, 18, mat.metal(0xcbd5e1, 0.22), 0.432, 0.049, -0.118, kbDeck).castShadow = false;
    [NEON.cyan, NEON.pink, NEON.lime].forEach(function (col, i) {
        box(0.009, 0.003, 0.004, mat.emissive(col, 2.0), 0.36 + i * 0.016, 0.0345, -0.158, kbDeck).castShadow = false;
    });

    // Coiled cyan/black aviator USB-C keyboard cable exiting the back-left edge
    const kbCablePts = [new THREE.Vector3(-0.34, 0.016, -0.17)];
    for (let i = 0; i < 24; i++) {
        const a = i * 1.15;
        kbCablePts.push(new THREE.Vector3(-0.34 + i * 0.0075, 0.013 + Math.sin(a) * 0.007, -0.23 + Math.cos(a) * 0.007));
    }
    kbCablePts.push(new THREE.Vector3(-0.10, 0.010, -0.24), new THREE.Vector3(-0.08, 0.006, -0.38));
    const kbCable = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kbCablePts), 44, 0.0032, 6, false),
        mat.plastic(0x172536, 0.5)
    );
    kbCable.castShadow = false;
    kb.add(kbCable);
    // Silver GX16 metallic aviator connector barrel
    const avConn = cyl(0.0075, 0.0075, 0.044, 12, mat.metal(0xb8c4d6, 0.22), -0.135, 0.012, -0.235, kb);
    avConn.rotation.z = Math.PI / 2;

    kb.name = 'keyboard';
    interactive(kb, '⌨️ CUSTOM RGB MECHANICAL KEYBOARD // TYPE A COMMAND',
                function () { window.openWindow && window.openWindow('win-terminal'); }, NEON.lime);

    // --- Futuristic Open-Frame Magnesium Exo-Skeleton Wireless Cyber Mouse (Finalmouse / GravaStar style + 8K wireless receiver puck)
    const mouse = new THREE.Group();
    mouse.position.set(0.86, 0.810, 0.25);
    mouse.rotation.y = -0.10;
    g.add(mouse);

    const exoMetal  = mat.metal(0x282d3a, 0.24);
    const exoSilver = mat.metal(0x9aa6bd, 0.18);
    const exoCarbon = mat.plastic(0x12141b, 0.38);
    const exoCyan   = mat.emissive(NEON.cyan, 2.2);
    const exoPink   = mat.emissive(NEON.pink, 2.0);

    // Sculpted split base rails + PTFE skate runners
    box(0.068, 0.004, 0.132, exoCarbon, 0, 0.0025, 0, mouse);
    [-0.032, 0.032].forEach(function (sx) {
        box(0.007, 0.008, 0.124, exoMetal, sx, 0.007, 0.002, mouse);
    });
    // Suspended glowing dual-tone Cyber Core & optical sensor PCB visible THROUGH the open exoskeleton!
    const corePcb = box(0.044, 0.006, 0.088, mat.plastic(0x0b1624, 0.4), 0, 0.010, 0.008, mouse);
    corePcb.castShadow = false;
    const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 1), exoCyan);
    coreOrb.scale.set(1.1, 0.65, 1.45);
    coreOrb.position.set(0, 0.020, 0.020);
    coreOrb.castShadow = false;
    mouse.add(coreOrb);
    // Subtle pink internal accent rail flanking the core
    [-0.022, 0.022].forEach(function (sx) {
        box(0.003, 0.005, 0.072, exoPink, sx, 0.015, 0.014, mouse).castShadow = false;
    });

    // Open-frame arched Magnesium-Titanium Exoskeleton Ribs curving over the glowing core
    [-0.010, 0.008, 0.026, 0.044].forEach(function (rz, idx) {
        const archR = [0.034, 0.037, 0.035, 0.028][idx];
        const archH = [0.008, 0.010, 0.009, 0.007][idx];
        const rib = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.0036, 7, 18, Math.PI), idx % 2 === 0 ? exoMetal : exoSilver);
        rib.position.set(0, archH, rz);
        rib.scale.set(1.0, 0.82, 1.0);
        rib.castShadow = true;
        mouse.add(rib);
    });
    // Central dorsal magnesium spine beam linking the exoskeleton ribs
    const spine = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.030, -0.014),
            new THREE.Vector3(0, 0.040,  0.016),
            new THREE.Vector3(0, 0.030,  0.046),
            new THREE.Vector3(0, 0.010,  0.066)
        ]), 14, 0.0042, 7, false),
        exoSilver
    );
    spine.castShadow = true;
    mouse.add(spine);

    // Floating cantilevered Left & Right split mechanical click blades + exposed cyan optical switches
    [-1, 1].forEach(function (s) {
        const blade = box(0.029, 0.006, 0.064, exoMetal, s * 0.019, 0.024, -0.036, mouse);
        blade.rotation.x = 0.24;
        blade.rotation.z = -s * 0.07;
        // Exposed glowing optical micro-switch cube beneath each click blade
        box(0.009, 0.008, 0.012, exoCyan, s * 0.018, 0.013, -0.042, mouse).castShadow = false;
        // Sharp forward fang tip accent
        box(0.006, 0.005, 0.016, exoSilver, s * 0.029, 0.012, -0.062, mouse).castShadow = false;
    });
    // Machined spoked silver-alloy scroll wheel with glowing cyan hub
    const scrollWheel = cyl(0.0115, 0.0115, 0.009, 16, exoSilver, 0, 0.028, -0.038, mouse);
    scrollWheel.rotation.z = Math.PI / 2;
    const wheelHub = cyl(0.007, 0.007, 0.0105, 14, exoCyan, 0, 0.028, -0.038, mouse);
    wheelHub.rotation.z = Math.PI / 2; wheelHub.castShadow = false;
    // Sleek metallic left thumb rest + 2 angled chrome thumb buttons
    box(0.014, 0.005, 0.056, exoMetal, -0.040, 0.005, 0.008, mouse);
    box(0.005, 0.008, 0.020, exoSilver, -0.036, 0.020, -0.012, mouse).castShadow = false;
    box(0.005, 0.008, 0.018, exoSilver, -0.036, 0.020,  0.012, mouse).castShadow = false;

    mouse.name = 'exoCyberMouse';
    interactive(mouse, '🖱️ EXO-MAGNESIUM 8K WIRELESS MOUSE // 26,000 DPI',
                function () {
                    window.playSfx && window.playSfx('click');
                    window.showToast && window.showToast('🖱️ Exo-Magnesium 8K Mouse: 26,000 DPI • 8000Hz Hyper-Polling Active!');
                }, NEON.cyan);

    // (8K receiver dongle cleanly removed to keep Iggy's portrait area uncluttered!)

    // --- 4-Tube Live Real-Time Glowing Nixie Desk Clock (under left side of curved monitor, synced to local time!)
    const nixie = new THREE.Group();
    nixie.position.set(-0.22, 0.80, -0.24);
    nixie.rotation.y = 0.16;
    g.add(nixie);
    const nxBaseWood = mat.plastic(0x281810, 0.48);
    const nxBrass    = mat.metal(0xd4a442, 0.25);
    const nxBackMat  = mat.plastic(0x110c09, 0.80);
    const nxGlass    = new THREE.MeshPhysicalMaterial({
        color: 0xe6f6ff, transparent: true, opacity: 0.16,
        roughness: 0.06, metalness: 0.05, clearcoat: 1.0, depthWrite: false
    });
    const nxAmber = mat.emissive(0xff6b1a, 2.8);
    // Sleek walnut & brass plinth base
    box(0.216, 0.022, 0.068, nxBaseWood, 0, 0.011, 0, nixie);
    box(0.220, 0.005, 0.072, nxBrass, 0, 0.023, 0, nixie).castShadow = false;
    // 4 vertical glass vacuum tubes displaying live real-time glowing orange Nixie digits
    const nxTubeTxs = [-0.074, -0.026, 0.026, 0.074];
    const nxCanvases = [];
    const nxTextures = [];
    nxTubeTxs.forEach(function (tx) {
        // Brass tube socket collar + dark internal cathode backing so digits pop sharply!
        cyl(0.0165, 0.018, 0.009, 16, nxBrass, tx, 0.029, 0, nixie);
        box(0.022, 0.054, 0.003, nxBackMat, tx, 0.062, -0.005, nixie).castShadow = false;
        // Clear glass vacuum tube dome (depthWrite: false so glowing digits shine crisp!)
        const tCyl = cyl(0.016, 0.016, 0.060, 16, nxGlass, tx, 0.063, 0, nixie);
        tCyl.castShadow = false; tCyl.renderOrder = 3;
        const tDome = sph(0.016, 12, nxGlass, tx, 0.093, 0, nixie);
        tDome.castShadow = false; tDome.renderOrder = 3;
        // Live-updated glowing Nixie cathode digit plane inside the glass tube
        const dc = document.createElement('canvas');
        dc.width = 64; dc.height = 96;
        const dt = new THREE.CanvasTexture(dc);
        dt.colorSpace = THREE.SRGBColorSpace;
        const dm = new THREE.Mesh(
            new THREE.PlaneGeometry(0.025, 0.048),
            new THREE.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, side: THREE.DoubleSide })
        );
        dm.position.set(tx, 0.062, 0.003);
        dm.renderOrder = 2;
        nixie.add(dm);
        nxCanvases.push(dc);
        nxTextures.push(dt);
        // Subtle warm base glow inside tube
        cyl(0.010, 0.010, 0.004, 12, nxAmber, tx, 0.035, 0, nixie).castShadow = false;
    });
    // Twin pulsing amber neon colon bulbs between hours & minutes
    const nxColonTop = sph(0.0036, 8, nxAmber.clone(), 0, 0.070, 0.003, nixie);
    const nxColonBot = sph(0.0036, 8, nxAmber.clone(), 0, 0.052, 0.003, nixie);
    nxColonTop.castShadow = false; nxColonBot.castShadow = false;

    function drawNixieDigit(canvas, tex, ch) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 64, 96);
        // Dark warm tube halo backdrop
        const rad = ctx.createRadialGradient(32, 50, 4, 32, 50, 34);
        rad.addColorStop(0, 'rgba(255, 90, 0, 0.42)');
        rad.addColorStop(1, 'rgba(255, 60, 0, 0)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, 64, 96);
        // Outer fiery orange glow + blazing hot pale-amber cathode filament core
        ctx.font = 'bold 78px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#ff4800';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#ff6a00';
        ctx.lineWidth = 5;
        ctx.strokeText(ch, 32, 52);
        ctx.fillStyle = '#fff0c8';
        ctx.fillText(ch, 32, 52);
        tex.needsUpdate = true;
    }

    nixie.name = 'nixieDeskClock';
    interactive(nixie, '🕰️ LIVE NIXIE TUBE CLOCK // ACCURATE LOCAL TIME',
                function () {
                    const now = new Date();
                    const ts = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    window.playSfx && window.playSfx('click');
                    window.showToast && window.showToast('🕰️ Nixie Tube Clock: Live Local Time ' + ts);
                }, 0xff7722);

    // --- Authentic Fallout 3 / New Vegas RobCo Pip-Boy 3000 on Angled Desk Display Stand (between Nixie Clock & SOC Monitor!)
    const pip = new THREE.Group();
    pip.position.set(-0.68, 0.80, -0.24);
    pip.rotation.y = 0.24;
    g.add(pip);

    const pbBody   = mat.metal(0x4b5349, 0.48);   // Authentic weathered RobCo olive-gunmetal cast alloy
    const pbCast   = mat.metal(0x3a403a, 0.54);   // Deeper gunmetal cast side bumper & hood
    const pbSteel  = mat.metal(0x88918a, 0.28);   // Brushed steel bolts, dials, clamp & radio bezel
    const pbBrass  = mat.metal(0xb89642, 0.30);   // Vintage brass latch & tube socket
    const pbDark   = mat.metal(0x1b1f1e, 0.52);   // Deep recessed CRT frame & dark hardware
    const pbRubber = mat.rubber(0x151817);        // Ribbed cuff padding & thick braided left conduit hose
    const pbAmber  = mat.emissive(0xffaa22, 2.3); // Warm glowing left Geiger / vacuum tube bulb
    const pbRedLed = mat.emissive(0xff2a2a, 1.8); // RAD warning LED
    const pbPwrLed = mat.emissive(0x28ff4c, 2.2); // Phosphor power status LED

    // Heavy matte-black RobCo Industries display stand with Vault-Tec yellow/blue trim plaque
    box(0.194, 0.014, 0.138, pbDark, 0, 0.007, 0, pip);
    box(0.196, 0.004, 0.010, mat.plastic(0xfacc15, 0.36), 0, 0.015, 0.065, pip).castShadow = false;
    box(0.064, 0.004, 0.010, mat.plastic(0x1d4ed8, 0.38), 0, 0.0155, 0.0655, pip).castShadow = false;
    box(0.156, 0.056, 0.054, pbDark, 0, 0.036, -0.024, pip);

    // Main Pip-Boy 3000 Gauntlet tilted ~34 deg toward the viewer on the cradle!
    const pbUnit = new THREE.Group();
    pbUnit.position.set(0, 0.090, 0.004);
    pbUnit.rotation.x = 0.58;
    pip.add(pbUnit);

    // Contoured asymmetrical wrist-cuff gauntlet barrel (tapers slightly wrist-to-forearm like the real Pip-Boy 3000!)
    const cuffOuter = cyl(0.052, 0.062, 0.184, 24, pbBody, 0, -0.014, 0, pbUnit);
    cuffOuter.rotation.z = Math.PI / 2;
    const cuffPad = cyl(0.041, 0.049, 0.190, 20, pbRubber, 0, -0.014, 0, pbUnit);
    cuffPad.rotation.z = Math.PI / 2; cuffPad.castShadow = false;
    // Left & right thick contoured cuff collars + heavy brass/steel biometric hinge clasp on right!
    [-0.082, 0.082].forEach(function (cx, idx) {
        const r = idx === 0 ? 0.058 : 0.052;
        const collar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0075, 8, 22), pbCast);
        collar.rotation.y = Math.PI / 2; collar.position.set(cx, -0.014, 0);
        pbUnit.add(collar);
    });
    // Iconic right-side biometric latch clasp & bolts
    box(0.018, 0.028, 0.044, pbSteel, 0.086, 0.012, 0.022, pbUnit);
    box(0.012, 0.012, 0.026, pbBrass, 0.092, 0.014, 0.022, pbUnit).castShadow = false;

    // Iconic asymmetrical Pip-Boy 3000 upper deck: chunky LEFT control turret + CENTER-RIGHT curved CRT hood!
    box(0.168, 0.036, 0.112, pbBody, 0, 0.036, 0, pbUnit);
    // Heavy cast-alloy left protective bumper guard rail (iconic Pip-Boy 3000 silhouette!)
    box(0.024, 0.048, 0.118, pbCast, -0.078, 0.040, 0, pbUnit);
    // Raised heavy beveled CRT screen hood framing the glowing curved phosphor display
    box(0.110, 0.018, 0.082, pbCast, 0.020, 0.056, -0.008, pbUnit);
    box(0.100, 0.010, 0.074, pbDark, 0.020, 0.061, -0.008, pbUnit);

    // Live-Synced Phosphor CRT Screen on the 3D Pip-Boy 3000 (syncs tab & phosphor color with the interactive UI!)
    const pbCanvas = document.createElement('canvas');
    pbCanvas.width = 256; pbCanvas.height = 180;
    const pbTex = new THREE.CanvasTexture(pbCanvas);
    pbTex.colorSpace = THREE.SRGBColorSpace;
    let pb3DState = { mode: 'STATS', color: '#28ff4c', bg: '#031908' };

    function drawPipBoy3DScreen() {
        const ctx = pbCanvas.getContext('2d');
        const col = pb3DState.color || '#28ff4c';
        const bg  = pb3DState.bg    || '#031908';
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 256, 180);
        // Subtle CRT phosphor scanlines + corner vignette
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        for (let y = 0; y < 180; y += 4) ctx.fillRect(0, y, 256, 1.4);
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.strokeRect(7, 7, 242, 166);
        // Authentic Fallout 3 Pip-Boy header bar
        ctx.fillStyle = col;
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('PIP-IGGY ' + pb3DState.mode, 16, 28);
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'right';
        ctx.fillText('HP 100/100  AP 95', 240, 27);
        ctx.fillRect(12, 34, 232, 2);
        // Iconic Pip-Boy Vault-Iggy (Boston Terrier!) status silhouette
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.8;
        // Tall pointed Boston Terrier bat ears
        ctx.beginPath();
        ctx.moveTo(116, 56); ctx.lineTo(110, 38); ctx.lineTo(123, 50);
        ctx.moveTo(140, 56); ctx.lineTo(146, 38); ctx.lineTo(133, 50);
        ctx.stroke();
        // Round head, expressive eyes, button nose & happy tongue
        ctx.beginPath(); ctx.ellipse(128, 63, 15, 13, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillRect(121, 59, 3.5, 3.5); ctx.fillRect(132, 59, 3.5, 3.5);
        ctx.fillRect(126, 65, 4, 3);
        ctx.beginPath(); ctx.arc(128, 70, 4, 0, Math.PI); ctx.stroke();
        // Vault-Iggy body, waving paw & legs
        ctx.strokeRect(115, 78, 26, 30);
        ctx.beginPath(); ctx.moveTo(115, 83); ctx.lineTo(97, 98); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(141, 83); ctx.lineTo(160, 72); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(121, 108); ctx.lineTo(115, 132); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(135, 108); ctx.lineTo(141, 132); ctx.stroke();
        // Classic 6 limb condition bars
        [[116, 36], [72, 86], [164, 86], [76, 122], [160, 122], [116, 114]].forEach(function (b) {
            ctx.fillRect(b[0], b[1], 24, 5);
        });
        // Bottom classic Pip-Boy sub-tab bar
        ctx.fillRect(12, 145, 232, 2);
        ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
        ctx.fillText('STATUS   S.P.E.C.I.A.L.   SKILLS   PERKS', 128, 165);
        pbTex.needsUpdate = true;
    }
    drawPipBoy3DScreen();

    const pbScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.094, 0.068),
        new THREE.MeshStandardMaterial({
            map: pbTex, emissiveMap: pbTex,
            emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.08,
            roughness: 0.12, metalness: 0.08
        })
    );
    pbScreen.rotation.x = -Math.PI / 2;
    pbScreen.position.set(0.020, 0.0666, -0.008);
    pbUnit.add(pbScreen);

    // === LEFT ICONIC PIP-BOY 3000 CONTROL CLUSTER ===
    // 1. Chunky top-left cylindrical vacuum-tube / sensor turret + brass collar + warm amber bulb
    cyl(0.012, 0.013, 0.022, 14, pbCast, -0.056, 0.056, -0.036, pbUnit);
    cyl(0.009, 0.010, 0.006, 12, pbBrass, -0.056, 0.068, -0.036, pbUnit);
    sph(0.0075, 10, pbAmber, -0.056, 0.075, -0.036, pbUnit).castShadow = false;
    // 2. Iconic Analog Semi-Circular RAD / Geiger Gauge Dial right below the turret (warm cream dial + red needle!)
    box(0.030, 0.012, 0.026, pbDark, -0.054, 0.056, -0.002, pbUnit);
    const radCanvas = document.createElement('canvas');
    radCanvas.width = 64; radCanvas.height = 64;
    const rx = radCanvas.getContext('2d');
    rx.fillStyle = '#d7cfa8'; rx.fillRect(0, 0, 64, 64);
    rx.strokeStyle = '#1f2422'; rx.lineWidth = 4;
    rx.beginPath(); rx.arc(32, 48, 24, Math.PI * 1.1, Math.PI * 1.9); rx.stroke();
    rx.strokeStyle = '#dc2626'; rx.lineWidth = 4;
    rx.beginPath(); rx.moveTo(32, 48); rx.lineTo(18, 22); rx.stroke();
    rx.fillStyle = '#111'; rx.font = 'bold 12px monospace'; rx.textAlign = 'center';
    rx.fillText('RAD', 32, 58);
    const radTex = new THREE.CanvasTexture(radCanvas);
    radTex.colorSpace = THREE.SRGBColorSpace;
    const radDial = new THREE.Mesh(
        new THREE.PlaneGeometry(0.024, 0.020),
        new THREE.MeshBasicMaterial({ map: radTex })
    );
    radDial.rotation.x = -Math.PI / 2;
    radDial.position.set(-0.054, 0.0626, -0.002);
    pbUnit.add(radDial);
    // 3. Signature protruding horizontal ribbed thumb-scroll wheel on the far-left flank!
    const thumbRoller = cyl(0.016, 0.016, 0.028, 16, pbSteel, -0.094, 0.034, 0.008, pbUnit);
    thumbRoller.rotation.x = Math.PI / 2;
    // 4. Lower-left status indicator bulbs (PWR green, RAD red, LIGHT amber)
    sph(0.0036, 8, pbPwrLed, -0.062, 0.058, 0.026, pbUnit).castShadow = false;
    sph(0.0036, 8, pbRedLed, -0.050, 0.058, 0.026, pbUnit).castShadow = false;
    sph(0.0036, 8, pbAmber,  -0.038, 0.058, 0.026, pbUnit).castShadow = false;
    // 5. Thick ribbed dark-rubber conduit tube looping around the left forearm cuff!
    const pbHose = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.064, 0.044, 0.044),
            new THREE.Vector3(-0.096, 0.016, 0.050),
            new THREE.Vector3(-0.094, -0.018, 0.022),
            new THREE.Vector3(-0.072, -0.030, -0.018)
        ]), 14, 0.0056, 8, false),
        pbRubber
    );
    pbUnit.add(pbHose);

    // === BOTTOM 3 ILLUMINATED PIP-BOY 3000 MODE BUTTONS (STATS / ITEMS / DATA) ===
    const pbBtnLedMats = [];
    [-0.014, 0.020, 0.054].forEach(function (bx, idx) {
        box(0.026, 0.010, 0.014, pbSteel, bx, 0.057, 0.044, pbUnit).castShadow = false;
        const lm = mat.emissive(0x28ff4c, idx === 0 ? 2.4 : 0.45);
        pbBtnLedMats.push(lm);
        box(0.018, 0.0025, 0.004, lm, bx, 0.0628, 0.044, pbUnit).castShadow = false;
    });
    // Right-side tactile rotary radio/page tuning dial
    const rightKnob = cyl(0.013, 0.013, 0.012, 16, pbSteel, 0.088, 0.036, -0.016, pbUnit);
    rightKnob.rotation.z = Math.PI / 2;

    // Allow the interactive Pip-Boy 3000 modal to live-sync the 3D desk Pip-Boy screen & button LEDs!
    window.setPipBoy3DState = function (mode, colorHex, bgHex) {
        if (mode) pb3DState.mode = mode;
        if (colorHex) {
            pb3DState.color = colorHex;
            pbPwrLed.color.set(colorHex); pbPwrLed.emissive.set(colorHex);
        }
        if (bgHex) pb3DState.bg = bgHex;
        const idxMap = { STATS: 0, ITEMS: 1, DATA: 2 };
        const activeIdx = idxMap[pb3DState.mode] || 0;
        pbBtnLedMats.forEach(function (m, i) {
            if (colorHex) { m.color.set(colorHex); m.emissive.set(colorHex); }
            m.emissiveIntensity = i === activeIdx ? 2.4 : 0.35;
        });
        drawPipBoy3DScreen();
    };

    pip.name = 'critterCoPipIggy';
    interactive(pip, '📟 CRITTERCO INDUSTRIES // PIP-IGGY 3000',
                function () {
                    window.playSfx && window.playSfx('click');
                    if (window.openPipBoy3000) window.openPipBoy3000();
                }, 0x28ff4c);

    // --- Google Pixel 9 Pro running GrapheneOS on Brushed Aluminum Wireless Stand
    const phoneStand = new THREE.Group();
    phoneStand.position.set(0.98, 0.80, -0.22);
    phoneStand.rotation.y = -0.32;
    g.add(phoneStand);
    const alMat    = mat.metal(0x94a3b8, 0.22);
    const pxFrame  = mat.metal(0x2a2d34, 0.20);   // Polished Obsidian/Hazel Pixel 9 Pro flat rail
    const pxBack   = mat.plastic(0x1f2228, 0.48); // Matte silk obsidian back glass
    const pxVisor  = mat.metal(0x525866, 0.18);   // Iconic Pixel 9 Pro floating pill camera bar!
    const pxLens   = mat.plastic(0x06070a, 0.10);
    // Weighted circular aluminum charging stand base + angled brushed riser neck
    cyl(0.044, 0.048, 0.009, 22, alMat, 0, 0.0045, 0, phoneStand);
    const stNeck = box(0.022, 0.115, 0.008, alMat, 0, 0.058, -0.014, phoneStand);
    stNeck.rotation.x = 0.24;
    // Pixel 9 Pro body docked at ergonomic viewing angle
    const phoneBody = new THREE.Group();
    phoneBody.position.set(0, 0.100, 0.008);
    phoneBody.rotation.x = -0.34;
    phoneStand.add(phoneBody);
    box(0.068, 0.140, 0.0085, pxFrame, 0, 0, 0, phoneBody);
    box(0.064, 0.136, 0.002, pxBack, 0, 0, -0.0045, phoneBody).castShadow = false;
    // Signature Pixel 9 Pro horizontal pill-shaped rear camera visor bar + triple lenses + flash
    box(0.048, 0.017, 0.0055, pxVisor, 0, 0.044, -0.007, phoneBody);
    cyl(0.0085, 0.0085, 0.0055, 14, pxVisor, -0.024, 0.044, -0.007, phoneBody).rotation.x = Math.PI / 2;
    cyl(0.0085, 0.0085, 0.0055, 14, pxVisor,  0.024, 0.044, -0.007, phoneBody).rotation.x = Math.PI / 2;
    // Dark inner camera pill window + 3 pro lenses (Wide, Ultrawide, 5x Telephoto) + LED flash
    box(0.036, 0.011, 0.002, pxLens, -0.005, 0.044, -0.0095, phoneBody).castShadow = false;
    [-0.016, -0.004, 0.008].forEach(function (lx) {
        cyl(0.0036, 0.0036, 0.0025, 12, mat.metal(0x1f2937, 0.12), lx, 0.044, -0.0102, phoneBody).rotation.x = Math.PI / 2;
    });
    cyl(0.0022, 0.0022, 0.002, 10, mat.emissive(0xfef3c7, 0.8), 0.020, 0.047, -0.0098, phoneBody).rotation.x = Math.PI / 2;

    // Authentic Minimalist GrapheneOS Boot Splash Screen (pure OLED black + crisp white GrapheneOS logo ONLY!)
    const phCanvas = document.createElement('canvas');
    phCanvas.width = 1024; phCanvas.height = 2048;
    const phTex = new THREE.CanvasTexture(phCanvas);
    phTex.colorSpace = THREE.SRGBColorSpace;
    phTex.minFilter = THREE.LinearMipmapLinearFilter;
    phTex.magFilter = THREE.LinearFilter;
    phTex.generateMipmaps = true;
    try { phTex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy()); } catch (_) {}
    (function drawGrapheneLogoOnly() {
        const px = phCanvas.getContext('2d');
        // Pure OLED black screen
        px.fillStyle = '#050608';
        px.fillRect(0, 0, 180, 360);
        // Pixel 9 Pro subtle centered front punch-hole camera dot
        px.fillStyle = '#000000';
        px.beginPath(); px.arc(90, 16, 5.2, 0, Math.PI * 2); px.fill();
        // Iconic Monochrome White GrapheneOS Carbon-Lattice Logo centered cleanly
        const cx = 90, cy = 180, R = 48, rIn = 23;
        px.strokeStyle = '#ffffff';
        px.fillStyle = '#ffffff';
        px.lineCap = 'round';
        px.lineJoin = 'round';
        // Outer hexagon lattice ring
        px.lineWidth = 7;
        px.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
            const hx = cx + Math.cos(a) * R, hy = cy + Math.sin(a) * R;
            if (k === 0) px.moveTo(hx, hy); else px.lineTo(hx, hy);
        }
        px.closePath(); px.stroke();
        // Inner hexagon ring
        px.lineWidth = 5.5;
        px.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
            const hx = cx + Math.cos(a) * rIn, hy = cy + Math.sin(a) * rIn;
            if (k === 0) px.moveTo(hx, hy); else px.lineTo(hx, hy);
        }
        px.closePath(); px.stroke();
        // Radial graphene bonds + circular carbon vertex nodes on outer & inner rings
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
            const ox = cx + Math.cos(a) * R, oy = cy + Math.sin(a) * R;
            const ix = cx + Math.cos(a) * rIn, iy = cy + Math.sin(a) * rIn;
            px.lineWidth = 5;
            px.beginPath(); px.moveTo(ix, iy); px.lineTo(ox, oy); px.stroke();
            px.beginPath(); px.arc(ox, oy, 7.5, 0, Math.PI * 2); px.fill();
        }
        phTex.needsUpdate = true;
    })();

    // Live sync function for the 4-Tube Nixie Desk Clock (accurate local time!)
    let lastDeskClockStr = '';
    function syncDeskClocks() {
        const now = new Date();
        let h = now.getHours() % 12;
        if (h === 0) h = 12;
        const hh = String(h).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const key = hh + mm;
        if (key !== lastDeskClockStr) {
            lastDeskClockStr = key;
            for (let i = 0; i < 4; i++) {
                drawNixieDigit(nxCanvases[i], nxTextures[i], key[i]);
            }
        }
    }
    syncDeskClocks();
    crib3d.ticks.push(function (t) {
        const blink = Math.floor(t * 2) % 2 === 0;
        nxColonTop.material.emissiveIntensity = blink ? 2.8 : 0.45;
        nxColonBot.material.emissiveIntensity = blink ? 2.8 : 0.45;
        if (Math.floor(t) !== Math.floor(t - 0.03)) syncDeskClocks();
    });

    const phScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.062, 0.132),
        new THREE.MeshStandardMaterial({
            map: phTex, emissiveMap: phTex,
            emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.78,
            roughness: 0.10, metalness: 0.08
        })
    );
    phScreen.position.z = 0.0046;
    phoneBody.add(phScreen);

    // Paint ONLY the crisp 4K Cyber Paw logo onto the Pixel 9 Pro front OLED screen & rear glass decal (zero text)
    const cyberPaw4kUrl = 'images/cyber-paw-logo-4k.png';
    const maxAniso = (function () {
        try { return Math.min(16, renderer.capabilities.getMaxAnisotropy()); } catch (_) { return 4; }
    })();
    const pawScreenImg = new Image();
    pawScreenImg.onload = function () {
        const px = phCanvas.getContext('2d');
        px.fillStyle = '#05070c';
        px.fillRect(0, 0, 1024, 2048);
        // Subtle radial neon cyan/pink ambient glow behind the paw
        const grad = px.createRadialGradient(512, 1024, 60, 512, 1024, 480);
        grad.addColorStop(0, 'rgba(0, 243, 255, 0.24)');
        grad.addColorStop(0.55, 'rgba(255, 0, 160, 0.08)');
        grad.addColorStop(1, 'rgba(5, 7, 12, 0)');
        px.fillStyle = grad;
        px.fillRect(0, 0, 1024, 2048);
        // Punch-hole front camera dot
        px.fillStyle = '#000000';
        px.beginPath(); px.arc(512, 92, 28, 0, Math.PI * 2); px.fill();
        // Centered 4K-sharp Cyber Paw logo ONLY (no text)
        px.imageSmoothingEnabled = true;
        px.imageSmoothingQuality = 'high';
        px.drawImage(pawScreenImg, 64, 576, 896, 896);
        phTex.needsUpdate = true;
    };
    pawScreenImg.src = cyberPaw4kUrl;

    const pawLoader = new THREE.TextureLoader();
    const pawBackTex = pawLoader.load(cyberPaw4kUrl);
    pawBackTex.colorSpace = THREE.SRGBColorSpace;
    pawBackTex.minFilter = THREE.LinearMipmapLinearFilter;
    pawBackTex.magFilter = THREE.LinearFilter;
    pawBackTex.anisotropy = maxAniso;
    const pawBackDecal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.032, 0.032),
        new THREE.MeshStandardMaterial({
            map: pawBackTex,
            transparent: true,
            roughness: 0.24,
            metalness: 0.14,
            emissive: new THREE.Color(0x00f3ff),
            emissiveMap: pawBackTex,
            emissiveIntensity: 0.28
        })
    );
    pawBackDecal.rotation.y = Math.PI;
    pawBackDecal.position.set(0, -0.012, -0.0058);
    phoneBody.add(pawBackDecal);
    phoneStand.name = 'pixel9ProGraphene';
    interactive(phoneStand, '📱 PIXEL 9 PRO // CYBERCRITTER ANDROIDOS',
                function () {
                    window.playSfx && window.playSfx('click');
                    if (typeof window.openPixelAndroidModal === 'function') {
                        window.openPixelAndroidModal();
                    } else {
                        window.showToast && window.showToast('📱 Pixel 9 Pro (CyberCritter AndroidOS): Essentials Drawer');
                    }
                }, 0x38bdf8);

    // --- Potted Miniature Sunflower in Geometric Hex Planter (back-left corner behind pink headset stand!)
    const sunf = new THREE.Group();
    sunf.position.set(-1.54, 0.80, -0.26);
    sunf.rotation.y = 0.42;
    g.add(sunf);
    const potMat    = mat.plastic(0xeef2f7, 0.36);
    const soilMat   = mat.plastic(0x2a1d15, 0.90);
    const stemGreen = mat.plastic(0x2e8b3c, 0.56);
    const leafGreen = mat.plastic(0x22c55e, 0.52);
    const petalYel  = mat.plastic(0xfacc15, 0.40);
    const petalGold = mat.plastic(0xeab308, 0.42);
    const seedBrown = mat.plastic(0x3b1d0c, 0.78);
    // Faceted 6-sided white ceramic geometric planter + cheerful golden-yellow rim stripe
    cyl(0.056, 0.044, 0.082, 6, potMat, 0, 0.041, 0, sunf);
    cyl(0.057, 0.055, 0.008, 6, mat.emissive(NEON.yellow, 0.85), 0, 0.072, 0, sunf).castShadow = false;
    cyl(0.049, 0.048, 0.008, 6, soilMat, 0, 0.080, 0, sunf).castShadow = false;
    // Sturdy green sunflower stalk rising cleanly from the soil
    cyl(0.0055, 0.0075, 0.135, 10, stemGreen, 0, 0.145, 0, sunf);
    // Two broad cheerful green sunflower leaves flanking the stem
    [-1, 1].forEach(function (s, idx) {
        const lf = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), leafGreen);
        lf.scale.set(0.036, 0.008, 0.050);
        lf.position.set(s * 0.028, 0.118 + idx * 0.018, 0.006);
        lf.rotation.set(0.25, s * 0.35, -s * 0.42);
        lf.castShadow = false;
        sunf.add(lf);
    });
    // Radiant Sunflower Bloom tilted warmly toward the room/chair!
    const bloom = new THREE.Group();
    bloom.position.set(0, 0.214, 0.010);
    bloom.rotation.x = 0.22;
    sunf.add(bloom);
    // Green sepal cup behind the bloom
    const sepal = cyl(0.030, 0.012, 0.016, 12, stemGreen, 0, 0, -0.010, bloom);
    sepal.rotation.x = Math.PI / 2;
    // Textured rich dark chocolate-brown seed disk center
    const disk = cyl(0.026, 0.028, 0.014, 18, seedBrown, 0, 0, 0.002, bloom);
    disk.rotation.x = Math.PI / 2;
    const diskRing = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0035, 6, 18), mat.plastic(0x5c2e12, 0.72));
    diskRing.position.z = 0.008; diskRing.castShadow = false;
    bloom.add(diskRing);
    // Double ring of 16 vibrant golden-yellow sunflower petals fanning out radially!
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const inner = i % 2 === 1;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), inner ? petalGold : petalYel);
        p.scale.set(0.013, 0.034, 0.0055);
        const rad = inner ? 0.034 : 0.038;
        p.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, inner ? 0.004 : -0.001);
        p.rotation.z = ang - Math.PI / 2;
        p.castShadow = false;
        bloom.add(p);
    }

    // --- Logitech G435 LIGHTSPEED "Cotton Candy" (Blue & Raspberry) on sleek PINK headset stand
    const hs = new THREE.Group(); hs.position.set(-1.52, 0.8, 0.28); hs.rotation.y = 0.28; g.add(hs);
    const ccBlue = mat.fabric(0x4bc3f7);
    const ccBlueShell = mat.plastic(0x43b5ec, 0.42);
    const ccPink = mat.plastic(0xff3e9d, 0.36);
    const ccPinkFoam = mat.fabric(0xff4da6);
    const hsStandPink = mat.plastic(0xff5cab, 0.26);
    const hsStandDeep = mat.plastic(0xec2b8a, 0.30);
    // Glossy pink desktop headset stand with glowing cotton-candy neon rim
    cyl(0.082, 0.098, 0.018, 22, hsStandPink, 0, 0.009, 0, hs);
    const hsRing = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.0055, 6, 24), mat.emissive(NEON.cyan, 1.8));
    hsRing.rotation.x = Math.PI / 2; hsRing.position.y = 0.020; hsRing.castShadow = false; hs.add(hsRing);
    cyl(0.014, 0.016, 0.38, 12, hsStandPink, 0, 0.20, 0, hs);
    box(0.068, 0.016, 0.048, hsStandDeep, 0, 0.395, 0, hs);
    // Lightweight sky-blue fabric headband arch + soft pink inner cushion
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.020, 10, 26, Math.PI), ccBlue);
    band.position.set(0, 0.36, 0); band.castShadow = true; hs.add(band);
    const bandInner = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.009, 8, 24, Math.PI), ccPinkFoam);
    bandInner.position.set(0, 0.36, 0); bandInner.castShadow = false; hs.add(bandInner);
    // Iconic G435 sculpted oval sky-blue earcups + raspberry-pink sliders & foam cushions
    [-1, 1].forEach(function (s) {
        // Signature bright raspberry-pink vertical adjustment slider arm
        box(0.012, 0.088, 0.022, ccPink, s * 0.112, 0.34, 0, hs);
        // Sculpted soft-oval sky-blue outer earcup shell
        const cup = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 14), ccBlueShell);
        cup.scale.set(0.55, 1.18, 0.94);
        cup.position.set(s * 0.098, 0.31, 0);
        cup.castShadow = true; hs.add(cup);
        // Plush raspberry-pink inner memory-foam ear cushion
        const pad = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.017, 10, 22), ccPinkFoam);
        pad.scale.set(0.92, 1.16, 1.0);
        pad.rotation.y = Math.PI / 2;
        pad.position.set(s * 0.072, 0.31, 0);
        pad.castShadow = false; hs.add(pad);
        // Pink oval accent ring & tactile volume/mute micro-buttons on left cup
        const accent = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 8, 20), mat.emissive(0xff4da6, 1.3));
        accent.scale.set(0.90, 1.16, 1.0);
        accent.rotation.y = Math.PI / 2;
        accent.position.set(s * 0.128, 0.31, 0);
        accent.castShadow = false; hs.add(accent);
    });
    // Left-cup tactile pink volume +/- & mute buttons
    box(0.012, 0.014, 0.010, ccPink, -0.118, 0.275, -0.042, hs).castShadow = false;
    box(0.012, 0.014, 0.010, ccPink, -0.118, 0.295, -0.046, hs).castShadow = false;
    hs.name = 'headset';
    interactive(hs, '🎧 LOGITECH G435 COTTON CANDY // SYNTHWAVE BOOMBOX',
                function () { window.openWindow && window.openWindow('win-boombox'); }, 0xff4da6);

    // --- Joby Wavo POD Studio USB Condenser Microphone (desktop yoke + pop filter)
    const wavo = new THREE.Group();
    wavo.position.set(-0.62, 0.80, 0.14);
    wavo.rotation.y = 0.36;
    g.add(wavo);

    const wavoBlack = mat.plastic(0x16181f, 0.42);
    const wavoMetal = mat.metal(0x232630, 0.32);
    const wavoRed   = mat.plastic(0xe11d48, 0.30);
    // Weighted matte-black circular desktop base + signature Joby red trim ring
    cyl(0.068, 0.074, 0.014, 28, wavoMetal, 0, 0.007, 0, wavo);
    cyl(0.062, 0.068, 0.006, 28, wavoBlack, 0, 0.017, 0, wavo);
    const baseRedRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0032, 8, 32), wavoRed);
    baseRedRing.rotation.x = Math.PI / 2;
    baseRedRing.position.y = 0.015;
    wavo.add(baseRedRing);
    // Short desktop riser stem
    cyl(0.012, 0.014, 0.048, 16, wavoMetal, 0, 0.042, 0, wavo);
    // U-shaped black aluminum yoke cradle + Joby red side thumbscrews
    box(0.112, 0.012, 0.020, wavoMetal, 0, 0.068, 0, wavo);
    [-0.052, 0.052].forEach(function (sx) {
        box(0.010, 0.118, 0.018, wavoMetal, sx, 0.126, 0, wavo);
        // Signature red side thumbscrew knob
        const knob = cyl(0.012, 0.012, 0.016, 16, wavoRed, sx + (sx < 0 ? -0.011 : 0.011), 0.172, 0, wavo);
        knob.rotation.z = Math.PI / 2;
        const cap = cyl(0.007, 0.007, 0.004, 12, wavoBlack, sx + (sx < 0 ? -0.019 : 0.019), 0.172, 0, wavo);
        cap.rotation.z = Math.PI / 2;
    });
    // Tilted cylindrical Joby Wavo POD capsule assembly
    const podBody = new THREE.Group();
    podBody.position.set(0, 0.172, 0);
    podBody.rotation.x = -0.14;
    wavo.add(podBody);
    // Perforated acoustic grille canvas texture for the upper capsule
    const grilleCanvas = document.createElement('canvas');
    grilleCanvas.width = 128; grilleCanvas.height = 128;
    const gctx = grilleCanvas.getContext('2d');
    gctx.fillStyle = '#252934';
    gctx.fillRect(0, 0, 128, 128);
    gctx.fillStyle = '#0c0e13';
    for (let gy = 4; gy < 128; gy += 8) {
        for (let gx = 4; gx < 128; gx += 8) {
            gctx.beginPath();
            gctx.arc(gx + ((gy / 8) % 2) * 4, gy, 2.2, 0, Math.PI * 2);
            gctx.fill();
        }
    }
    const grilleTex = new THREE.CanvasTexture(grilleCanvas);
    grilleTex.wrapS = grilleTex.wrapT = THREE.RepeatWrapping;
    grilleTex.repeat.set(3, 2);
    const grilleMat = new THREE.MeshStandardMaterial({
        map: grilleTex, color: 0xb8c2d4, roughness: 0.42, metalness: 0.58
    });
    // Lower satin-black housing + red Joby collar band
    cyl(0.034, 0.032, 0.088, 24, wavoBlack, 0, -0.022, 0, podBody);
    cyl(0.0355, 0.0355, 0.008, 24, wavoRed, 0, 0.024, 0, podBody);
    // Upper perforated gunmetal mesh capsule + domed crown
    cyl(0.034, 0.034, 0.084, 24, grilleMat, 0, 0.068, 0, podBody);
    const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.034, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        grilleMat
    );
    crown.position.y = 0.109; crown.castShadow = true; podBody.add(crown);
    // Front knurled gain/mute dial with glowing LED status ring
    const dial = cyl(0.011, 0.011, 0.012, 16, mat.metal(0x4b5563, 0.25), 0, -0.018, 0.034, podBody);
    dial.rotation.x = Math.PI / 2;
    const dialLed = new THREE.Mesh(
        new THREE.TorusGeometry(0.0125, 0.0022, 8, 20),
        mat.emissive(NEON.cyan, 2.0)
    );
    dialLed.position.set(0, -0.018, 0.035);
    dialLed.castShadow = false;
    podBody.add(dialLed);
    // Signature curved black foam Joby Wavo POD pop filter mounted out front
    const popArm = cyl(0.0032, 0.0032, 0.072, 8, wavoMetal, 0.044, 0.012, 0.030, podBody);
    popArm.rotation.x = 0.72; popArm.rotation.z = 0.52;
    const popFrame = box(0.076, 0.094, 0.010, mat.plastic(0x111218, 0.82), 0, 0.066, 0.056, podBody);
    popFrame.castShadow = true;
    const popAccent = box(0.079, 0.005, 0.012, wavoRed, 0, 0.020, 0.056, podBody);
    popAccent.castShadow = false;
    wavo.name = 'jobyWavoPod';
    interactive(wavo, '🎙️ JOBY WAVO POD // STUDIO USB MIC & AUDIO DECK',
                function () {
                    window.playSfx && window.playSfx('click');
                    window.showToast && window.showToast('🎙️ Joby Wavo POD: Studio gain locked • Pop filter active!');
                    window.openWindow && window.openWindow('win-boombox');
                }, NEON.pink);

    // --- John Deere Tractor Desk Lamp (right beside the Iggy-Byte figurine!)
    const jdLamp = new THREE.Group();
    jdLamp.position.set(1.30, 0.80, -0.32);
    jdLamp.rotation.y = -0.62;
    g.add(jdLamp);

    const jdGreen  = mat.plastic(0x367c2b, 0.30);
    const jdYellow = mat.plastic(0xffde00, 0.32);
    const jdTire   = mat.rubber(0x14161a);
    const jdDark   = mat.metal(0x20242a, 0.42);
    const jdBrass  = mat.metal(0xd4af37, 0.28);
    // Wooden oval display plinth under the tractor lamp
    cyl(0.155, 0.168, 0.016, 24, mat.plastic(0x24170f, 0.65), 0, 0.008, 0, jdLamp);
    // Tractor chassis + iconic John Deere green engine hood + yellow racing stripes
    box(0.11, 0.058, 0.17, jdGreen, 0, 0.088, 0.025, jdLamp);           // engine hood
    box(0.114, 0.013, 0.168, jdYellow, 0, 0.094, 0.025, jdLamp).castShadow = false; // yellow side stripes
    box(0.092, 0.044, 0.016, jdDark, 0, 0.086, 0.112, jdLamp);          // front radiator grille
    // Twin warm glowing tractor headlights
    [-0.036, 0.036].forEach(function (hx) {
        sph(0.011, 10, mat.emissive(0xfff0a0, 2.0), hx, 0.094, 0.118, jdLamp).castShadow = false;
    });
    // Vertical black exhaust smokestack on hood
    cyl(0.006, 0.007, 0.075, 10, jdDark, 0.036, 0.145, 0.055, jdLamp);
    // Open rear cab fenders, yellow operator seat & steering wheel
    box(0.13, 0.035, 0.085, jdGreen, 0, 0.078, -0.068, jdLamp);
    box(0.056, 0.032, 0.046, jdYellow, 0, 0.112, -0.072, jdLamp);       // yellow seat
    box(0.056, 0.046, 0.012, jdYellow, 0, 0.132, -0.092, jdLamp);       // seat backrest
    const sWheel = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 14), jdDark);
    sWheel.position.set(0, 0.132, -0.032); sWheel.rotation.x = 0.6; jdLamp.add(sWheel);
    // Chunky rear tractor tires with signature John Deere yellow wheel rims
    [-0.082, 0.082].forEach(function (wx) {
        const rTire = cyl(0.056, 0.056, 0.042, 18, jdTire, wx, 0.072, -0.062, jdLamp);
        rTire.rotation.z = Math.PI / 2;
        const rRim = cyl(0.031, 0.031, 0.046, 16, jdYellow, wx, 0.072, -0.062, jdLamp);
        rRim.rotation.z = Math.PI / 2; rRim.castShadow = false;
        // Smaller front steering tires with yellow hubs
        const fTire = cyl(0.033, 0.033, 0.026, 16, jdTire, wx * 0.88, 0.049, 0.078, jdLamp);
        fTire.rotation.z = Math.PI / 2;
        const fRim = cyl(0.018, 0.018, 0.030, 14, jdYellow, wx * 0.88, 0.049, 0.078, jdLamp);
        fRim.rotation.z = Math.PI / 2; fRim.castShadow = false;
    });
    // Lamp post rising cleanly from behind the tractor seat + green & yellow shade!
    cyl(0.010, 0.012, 0.25, 12, jdBrass, 0, 0.23, -0.048, jdLamp);
    const jdShadeMat = new THREE.MeshStandardMaterial({
        color: 0x367c2b, emissive: 0x4ca638, emissiveIntensity: 0.45,
        roughness: 0.65, metalness: 0.05, side: THREE.DoubleSide
    });
    const jdShade = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.145, 24, 1, true), jdShadeMat);
    jdShade.position.set(0, 0.37, -0.048); jdShade.castShadow = true; jdLamp.add(jdShade);
    // Signature John Deere yellow top & bottom shade trim bands + yellow leaping-deer crest badge
    const topBand = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.006, 8, 24), jdYellow);
    topBand.rotation.x = Math.PI / 2; topBand.position.set(0, 0.44, -0.048); jdLamp.add(topBand);
    const botBand = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.007, 8, 24), jdYellow);
    botBand.rotation.x = Math.PI / 2; botBand.position.set(0, 0.30, -0.048); jdLamp.add(botBand);
    box(0.058, 0.038, 0.008, jdYellow, 0, 0.37, 0.078, jdLamp).castShadow = false;
    // Glowing warm lamp bulb + cozy desk pool light
    const jdBulbMat = mat.emissive(0xffe599, 2.4);
    sph(0.030, 12, jdBulbMat, 0, 0.34, -0.048, jdLamp).castShadow = false;
    const jdLight = new THREE.PointLight(0xffdd88, 1.4, 2.8, 2.0);
    jdLight.position.set(0, 0.29, -0.048);
    jdLamp.add(jdLight);
    let jdLampOn = true;
    jdLamp.name = 'johnDeereLamp';
    interactive(jdLamp, '🚜 JOHN DEERE TRACTOR LAMP // TOGGLE DESK LIGHT',
                function () {
                    jdLampOn = !jdLampOn;
                    jdLight.intensity = jdLampOn ? 1.4 : 0.0;
                    jdBulbMat.emissiveIntensity = jdLampOn ? 2.4 : 0.15;
                    jdShadeMat.emissiveIntensity = jdLampOn ? 0.45 : 0.04;
                    window.playSfx && window.playSfx('click');
                    window.cribFeedback && window.cribFeedback(jdLampOn ? '🚜 John Deere Tractor Lamp: ON!' : '🚜 John Deere Tractor Lamp: Dimmed.');
                }, 0xffde00);

    // --- Collectible Iggy-Byte Desk Figurine right beside the John Deere tractor lamp
    const iggyFig = new THREE.Group();
    iggyFig.position.set(1.44, 0.80, 0.06);
    iggyFig.rotation.y = -0.52;
    g.add(iggyFig);

    const figBlack = mat.plastic(0x151822, 0.34);
    const figWhite = mat.plastic(0xf4f7fb, 0.36);
    const figPink  = mat.plastic(0xf472b6, 0.45);
    const figEye   = mat.plastic(0x3a2010, 0.14);
    // Glowing collectible display plinth with printed gold "IGGY-BYTE" nameplate
    cyl(0.088, 0.098, 0.020, 16, mat.metal(0x1b172c, 0.34), 0, 0.010, 0, iggyFig);
    const igPlateCv = document.createElement('canvas'); igPlateCv.width = 160; igPlateCv.height = 40;
    const ipx = igPlateCv.getContext('2d');
    ipx.fillStyle = '#0f172a'; ipx.fillRect(0, 0, 160, 40);
    ipx.strokeStyle = '#00f3ff'; ipx.lineWidth = 4; ipx.strokeRect(2, 2, 156, 36);
    ipx.fillStyle = '#facc15'; ipx.font = 'bold 20px monospace'; ipx.textAlign = 'center';
    ipx.fillText('IGGY-BYTE', 80, 27);
    const igPlateTex = new THREE.CanvasTexture(igPlateCv); igPlateTex.colorSpace = THREE.SRGBColorSpace;
    const igPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.072, 0.018),
        new THREE.MeshBasicMaterial({ map: igPlateTex })
    );
    igPlate.position.set(0, 0.010, 0.096); iggyFig.add(igPlate);
    const figRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.086, 0.0045, 8, 24),
        mat.emissive(NEON.cyan, 2.2)
    );
    figRing.rotation.x = Math.PI / 2; figRing.position.y = 0.021; figRing.castShadow = false;
    iggyFig.add(figRing);
    // Sitting Boston Terrier body + white tuxedo chest blaze
    const figTorso = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), figBlack);
    figTorso.scale.set(0.92, 1.18, 1.06); figTorso.position.set(0, 0.072, -0.005); figTorso.castShadow = true;
    iggyFig.add(figTorso);
    const figPcb = makeBostonChestCircuitTex();
    const figChestMat = new THREE.MeshStandardMaterial({
        map: figPcb.map, emissiveMap: figPcb.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.4,
        roughness: 0.34, metalness: 0.22
    });
    const figChest = new THREE.Mesh(
        new THREE.SphereGeometry(0.044, 18, 14, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.18, Math.PI * 0.64),
        figChestMat
    );
    figChest.scale.set(0.94, 1.14, 0.85); figChest.position.set(0, 0.072, 0.014);
    iggyFig.add(figChest);
    // Glowing cyan + pink cyber flank circuit traces
    [-1, 1].forEach(function (s) {
        box(0.004, 0.026, 0.042, mat.emissive(NEON.cyan, 2.0), s * 0.044, 0.072, -0.008, iggyFig).castShadow = false;
        box(0.004, 0.012, 0.028, mat.emissive(NEON.pink, 2.0), s * 0.045, 0.080, -0.005, iggyFig).castShadow = false;
    });
    // Planted white front legs & cute haunches
    [-0.022, 0.022].forEach(function (lx) {
        cyl(0.011, 0.010, 0.056, 10, figWhite, lx, 0.048, 0.032, iggyFig);
        sph(0.012, 10, figWhite, lx, 0.025, 0.040, iggyFig);
        const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), figBlack);
        haunch.scale.set(0.85, 0.95, 1.25); haunch.position.set(lx * 1.45, 0.042, -0.024);
        iggyFig.add(haunch);
        sph(0.011, 10, figWhite, lx * 1.4, 0.025, -0.005, iggyFig);
    });
    // Stubby Boston Terrier tail
    sph(0.010, 8, figBlack, 0, 0.052, -0.056, iggyFig);
    // Logo-matched dark cyber collar with mint-aqua rim + circular 'X' tag
    const figCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.034, 0.007, 8, 22),
        mat.metal(0x141a24, 0.34)
    );
    figCollar.rotation.x = Math.PI / 2; figCollar.position.set(0, 0.116, 0.008); figCollar.castShadow = false;
    iggyFig.add(figCollar);
    const figColRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.035, 0.0022, 6, 22),
        mat.emissive(0x62f2e4, 1.8)
    );
    figColRim.rotation.x = Math.PI / 2; figColRim.position.set(0, 0.121, 0.008); figColRim.castShadow = false;
    iggyFig.add(figColRim);
    const figXTag = new THREE.Mesh(
        new THREE.CircleGeometry(0.010, 16),
        new THREE.MeshBasicMaterial({ map: makeCollarXTagTex() })
    );
    figXTag.position.set(0, 0.115, 0.045); iggyFig.add(figXTag);
    // Expressive Boston Terrier head group (gently bobs!)
    const figHead = new THREE.Group();
    figHead.position.set(0, 0.152, 0.014);
    iggyFig.add(figHead);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.046, 18, 16), figBlack);
    skull.scale.set(1.06, 0.98, 0.96); skull.castShadow = true; figHead.add(skull);
    // White forehead blaze + short white muzzle
    box(0.014, 0.046, 0.012, figWhite, 0, 0.014, 0.040, figHead).castShadow = false;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), figWhite);
    muzzle.scale.set(1.18, 0.78, 0.85); muzzle.position.set(0, -0.014, 0.038); figHead.add(muzzle);
    // Glossy black button nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), mat.plastic(0x0b0c10, 0.15));
    nose.scale.set(1.3, 0.85, 0.9); nose.position.set(0, -0.006, 0.058); figHead.add(nose);
    // Big round eyes + white catchlights + cute pink cheeks + tall bat ears
    [-1, 1].forEach(function (s) {
        sph(0.013, 12, figWhite, s * 0.021, 0.008, 0.036, figHead);
        sph(0.010, 10, figEye,   s * 0.022, 0.008, 0.042, figHead);
        sph(0.0035, 8, figWhite, s * 0.024, 0.012, 0.050, figHead).castShadow = false;
        // Rosy blush cheek
        sph(0.007, 8, figPink, s * 0.034, -0.010, 0.030, figHead).castShadow = false;
        // Pointed upright bat ear with pink inner triangle
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.054, 4), figBlack);
        ear.position.set(s * 0.028, 0.056, 0.002);
        ear.rotation.z = -s * 0.22; ear.rotation.y = Math.PI / 4;
        ear.scale.set(1.0, 1.0, 0.55); ear.castShadow = true;
        figHead.add(ear);
        const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.036, 4), figPink);
        innerEar.position.set(s * 0.028, 0.053, 0.009);
        innerEar.rotation.z = -s * 0.22; innerEar.rotation.y = Math.PI / 4;
        innerEar.scale.set(1.0, 1.0, 0.35);
        figHead.add(innerEar);
    });
    crib3d.ticks.push(function (t) {
        figHead.rotation.z = Math.sin(t * 1.9) * 0.07;
        figHead.rotation.y = Math.sin(t * 1.1) * 0.12;
        dialLed.material.emissiveIntensity = 1.6 + Math.sin(t * 3.0) * 0.4;
    });
    iggyFig.name = 'iggyDeskFigurine';
    interactive(iggyFig, '🐶 IGGY-BYTE DESK FIGURINE // SECURE YOUR PAW!',
                function () {
                    window.playSfx && window.playSfx('click');
                    window.showToast && window.showToast('🐶 Iggy-Byte Figurine: "Stay patched & Secure Your Paw!"');
                    window.openWindow && window.openWindow('win-habitat');
                }, NEON.cyan);

    // --- Detailed Cyber Stream Deck+ (15 LCD keys, OLED touch strip, 4 knurled rotary dials, angled stand & USB-C cable)
    const sd = new THREE.Group();
    sd.position.set(-0.96, 0.80, 0.27);
    sd.rotation.y = 0.26;
    g.add(sd);

    const sdShell   = mat.plastic(0x13151d, 0.44);
    const sdMetal   = mat.metal(0x2c303e, 0.28);
    const sdSilver  = mat.metal(0x8c96aa, 0.22);
    const sdRubber  = mat.rubber(0x0d0e14);
    const sdLens    = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, transparent: true, opacity: 0.22,
        roughness: 0.08, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.08
    });

    // Weighted non-slip desktop stand base + subtle RGB under-trim
    box(0.200, 0.010, 0.136, sdRubber, 0, 0.005, -0.004, sd);
    box(0.194, 0.004, 0.130, rgbMat(1.2), 0, 0.011, -0.004, sd).castShadow = false;
    // Angled rear aluminum cradle wedge supporting the deck
    const sdCradle = box(0.172, 0.068, 0.068, sdMetal, 0, 0.044, -0.036, sd);
    sdCradle.rotation.x = 0.42;
    // Recessed USB-C connector + braided cable routing cleanly toward desk rear
    cyl(0.0055, 0.0055, 0.018, 10, sdMetal, 0, 0.026, -0.072, sd).rotation.x = Math.PI / 2;
    const sdCable = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.025, -0.078),
            new THREE.Vector3(0, 0.010, -0.14),
            new THREE.Vector3(0.05, 0.005, -0.26),
            new THREE.Vector3(0.02, 0.005, -0.42)
        ]), 14, 0.0032, 6, false),
        sdRubber
    );
    sdCable.castShadow = false;
    sd.add(sdCable);

    // Tilted Stream Deck+ main faceplate (angled ~33 deg toward the desk chair)
    const sdFace = new THREE.Group();
    sdFace.position.set(0, 0.064, 0.006);
    sdFace.rotation.x = 0.58;
    sd.add(sdFace);

    // Matte beveled chassis + brushed gunmetal side trim rails
    box(0.214, 0.020, 0.158, sdShell, 0, 0, 0, sdFace);
    box(0.008, 0.022, 0.156, sdMetal, -0.107, 0.001, 0, sdFace);
    box(0.008, 0.022, 0.156, sdMetal,  0.107, 0.001, 0, sdFace);
    box(0.218, 0.005, 0.008, sdMetal, 0, 0.009, -0.078, sdFace).castShadow = false;
    box(0.218, 0.005, 0.008, sdMetal, 0, 0.009,  0.078, sdFace).castShadow = false;
    // Tiny illuminated status indicator LED in top-right corner
    sph(0.0028, 8, mat.emissive(NEON.lime, 2.2), 0.094, 0.011, -0.070, sdFace).castShadow = false;

    // Procedural high-res 5x3 LCD key icons canvas (15 iconic cyber/creator shortcuts)
    const sdKeys = [
        { lbl: 'LIVE', sym: '●', col: '#ff2a78', bg: '#2b091a' },
        { lbl: 'MIC',  sym: '🎙', col: '#00f3ff', bg: '#07222e' },
        { lbl: 'CAM',  sym: '🎥', col: '#39ff14', bg: '#0b2610' },
        { lbl: 'VPN',  sym: '🛡', col: '#38bdf8', bg: '#0a1f36' },
        { lbl: 'LOCK', sym: '🔒', col: '#fff01f', bg: '#2a2408' },
        { lbl: 'SOC',  sym: '📡', col: '#39ff14', bg: '#092413' },
        { lbl: 'SFX',  sym: '⚡', col: '#f472b6', bg: '#2b0e24' },
        { lbl: 'RGB',  sym: '🌈', col: '#c084fc', bg: '#221036' },
        { lbl: 'IGGY', sym: '🐾', col: '#00f3ff', bg: '#082630' },
        { lbl: 'CLI',  sym: '>_', col: '#39ff14', bg: '#071f0e' },
        { lbl: 'NET',  sym: '🔌', col: '#22d3ee', bg: '#07242b' },
        { lbl: 'MUTE', sym: '🔇', col: '#fb7185', bg: '#2b0d17' },
        { lbl: 'REC',  sym: '⏺', col: '#f97316', bg: '#2c1408' },
        { lbl: 'CHAT', sym: '💬', col: '#a855f7', bg: '#1e1033' },
        { lbl: 'BOSS', sym: '★', col: '#facc15', bg: '#2b2207' }
    ];
    const sdKeyCanvas = document.createElement('canvas');
    sdKeyCanvas.width = 512; sdKeyCanvas.height = 312;
    const skx = sdKeyCanvas.getContext('2d');
    skx.fillStyle = '#07080d';
    skx.fillRect(0, 0, 512, 312);
    const cellW = 512 / 5, cellH = 312 / 3;
    sdKeys.forEach(function (k, idx) {
        const colIdx = idx % 5, rowIdx = Math.floor(idx / 5);
        const x = colIdx * cellW + 7, y = rowIdx * cellH + 7;
        const w = cellW - 14, h = cellH - 14;
        // Rounded glowing LCD key tile
        skx.fillStyle = k.bg;
        skx.strokeStyle = k.col;
        skx.lineWidth = 3;
        skx.beginPath();
        skx.roundRect(x, y, w, h, 10);
        skx.fill();
        skx.stroke();
        // Top highlight gloss bar
        skx.fillStyle = 'rgba(255,255,255,0.10)';
        skx.fillRect(x + 6, y + 5, w - 12, 12);
        // Center icon glyph
        skx.fillStyle = k.col;
        skx.font = 'bold 34px sans-serif';
        skx.textAlign = 'center';
        skx.textBaseline = 'middle';
        skx.fillText(k.sym, x + w / 2, y + h * 0.42);
        // Bottom crisp pixel label
        skx.fillStyle = '#f8fafc';
        skx.font = 'bold 16px monospace';
        skx.fillText(k.lbl, x + w / 2, y + h * 0.80);
    });
    const sdKeyTex = new THREE.CanvasTexture(sdKeyCanvas);
    sdKeyTex.colorSpace = THREE.SRGBColorSpace;
    sdKeyTex.anisotropy = 4;
    const sdKeyPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.184, 0.088),
        new THREE.MeshStandardMaterial({
            map: sdKeyTex, emissiveMap: sdKeyTex,
            emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.92,
            roughness: 0.18, metalness: 0.05
        })
    );
    sdKeyPanel.rotation.x = -Math.PI / 2;
    sdKeyPanel.position.set(0, 0.0112, -0.028);
    sdFace.add(sdKeyPanel);

    // Physical raised translucent glossy acrylic keycaps + dark bezel grid dividers over the 15 LCD tiles
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
            const kx = -0.0736 + c * 0.0368;
            const kz = -0.0573 + r * 0.0293;
            const cap = box(0.0295, 0.0055, 0.0225, sdLens, kx, 0.0142, kz, sdFace);
            cap.castShadow = false;
        }
    }
    // Dark physical grid dividers between key columns & rows
    for (let c = 1; c < 5; c++) {
        box(0.0032, 0.0038, 0.090, sdShell, -0.092 + c * 0.0368, 0.0122, -0.028, sdFace).castShadow = false;
    }
    for (let r = 1; r < 3; r++) {
        box(0.186, 0.0038, 0.0032, sdShell, 0, 0.0122, -0.072 + r * 0.0293, sdFace).castShadow = false;
    }

    // Dynamic OLED Touch Strip (Stream Deck+ style 4-channel telemetry bar!)
    const sdOledCanvas = document.createElement('canvas');
    sdOledCanvas.width = 512; sdOledCanvas.height = 64;
    const ox = sdOledCanvas.getContext('2d');
    ox.fillStyle = '#05070f';
    ox.fillRect(0, 0, 512, 64);
    const oledCh = [
        { name: 'MIC GAIN', val: '82%', pct: 0.82, col: '#00f3ff' },
        { name: 'SFX BUS',  val: '64%', pct: 0.64, col: '#ff00a0' },
        { name: 'BOOMBOX',  val: '90%', pct: 0.90, col: '#39ff14' },
        { name: 'ROOM RGB', val: '75%', pct: 0.75, col: '#fff01f' }
    ];
    oledCh.forEach(function (ch, idx) {
        const bx = idx * 128;
        if (idx > 0) {
            ox.fillStyle = 'rgba(255,255,255,0.14)';
            ox.fillRect(bx, 6, 2, 52);
        }
        ox.fillStyle = ch.col;
        ox.font = 'bold 14px monospace';
        ox.fillText(ch.name, bx + 10, 22);
        ox.fillStyle = '#ffffff';
        ox.font = 'bold 13px monospace';
        ox.fillText(ch.val, bx + 92, 22);
        // Channel level bar
        ox.fillStyle = '#1b2030';
        ox.fillRect(bx + 10, 34, 108, 16);
        ox.fillStyle = ch.col;
        ox.fillRect(bx + 10, 34, Math.round(108 * ch.pct), 16);
    });
    const sdOledTex = new THREE.CanvasTexture(sdOledCanvas);
    sdOledTex.colorSpace = THREE.SRGBColorSpace;
    const sdOled = new THREE.Mesh(
        new THREE.PlaneGeometry(0.184, 0.019),
        new THREE.MeshStandardMaterial({
            map: sdOledTex, emissiveMap: sdOledTex,
            emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.05,
            roughness: 0.12, metalness: 0.08
        })
    );
    sdOled.rotation.x = -Math.PI / 2;
    sdOled.position.set(0, 0.0114, 0.028);
    sdFace.add(sdOled);

    // 4 Knurled Metallic Rotary Encoder Dials with color-coded glowing halo rings
    const dialColors = [NEON.cyan, NEON.pink, NEON.lime, NEON.yellow];
    dialColors.forEach(function (dCol, i) {
        const dx = -0.069 + i * 0.046;
        const dz = 0.056;
        // Glowing base halo ring around each dial
        const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0018, 6, 20), mat.emissive(dCol, 1.9));
        dRing.rotation.x = Math.PI / 2;
        dRing.position.set(dx, 0.0115, dz);
        dRing.castShadow = false;
        sdFace.add(dRing);
        // Knurled metallic rotary knob + brushed silver cap + indicator tick
        cyl(0.0125, 0.0132, 0.016, 18, sdMetal, dx, 0.0185, dz, sdFace);
        cyl(0.0108, 0.0112, 0.003, 18, sdSilver, dx, 0.0272, dz, sdFace).castShadow = false;
        box(0.0022, 0.0018, 0.006, mat.emissive(dCol, 1.8), dx, 0.0290, dz - 0.004, sdFace).castShadow = false;
    });

    sd.name = 'cyberStreamDeck';
    interactive(sd, '🎛️ CYBER STREAM DECK+ // MACRO & STUDIO LIGHTING',
                function () {
                    window.playSfx && window.playSfx('click');
                    window.showToast && window.showToast('🎛️ Cyber Stream Deck+: Studio Macro & RGB Control ready!');
                    window.openWindow && window.openWindow('win-decor');
                }, NEON.cyan);

    // --- Ultra-Accurate Extruded-Bevel Nintendo 64 (N64) 3-Prong Trident Controller on left side of desk
    const n64 = new THREE.Group();
    n64.position.set(-1.28, 0.80, 0.42);
    n64.rotation.y = 0.28;
    g.add(n64);

    const n64Gray    = mat.plastic(0x9ea5b1, 0.38);
    const n64BotGray = mat.plastic(0x7e8592, 0.44);
    const n64Dark    = mat.plastic(0x4a505d, 0.46);
    const n64Stick   = mat.plastic(0xd8dde6, 0.34);
    const n64Blue    = mat.plastic(0x1d4ed8, 0.26);
    const n64Green   = mat.plastic(0x15803d, 0.26);
    const n64Yellow  = mat.plastic(0xfacc15, 0.26);
    const n64Red     = mat.plastic(0xef4444, 0.26);

    // Authentic unified M-shaped N64 silhouette via smooth bezier Shape + beveled ExtrudeGeometry
    const n64Shape = new THREE.Shape();
    n64Shape.moveTo(0, -0.068);
    // Right top bridge -> sweeping right shoulder & rounded button pod
    n64Shape.bezierCurveTo(0.052, -0.068, 0.098, -0.056, 0.100, -0.016);
    // Right prong outer taper -> rounded tip -> inner edge
    n64Shape.bezierCurveTo(0.102, 0.022, 0.088, 0.072, 0.074, 0.092);
    n64Shape.bezierCurveTo(0.066, 0.102, 0.050, 0.100, 0.045, 0.086);
    n64Shape.bezierCurveTo(0.039, 0.064, 0.038, 0.030, 0.034, 0.018);
    // Deep smooth U-notch between right & center prongs
    n64Shape.bezierCurveTo(0.030, 0.008, 0.024, 0.008, 0.022, 0.020);
    // Center prong straight downward grip + rounded tip
    n64Shape.bezierCurveTo(0.021, 0.054, 0.020, 0.086, 0.013, 0.098);
    n64Shape.bezierCurveTo(0.006, 0.106, -0.006, 0.106, -0.013, 0.098);
    n64Shape.bezierCurveTo(-0.020, 0.086, -0.021, 0.054, -0.022, 0.020);
    // Deep smooth U-notch between center & left prongs
    n64Shape.bezierCurveTo(-0.024, 0.008, -0.030, 0.008, -0.034, 0.018);
    // Left prong inner edge -> rounded tip -> outer taper
    n64Shape.bezierCurveTo(-0.038, 0.030, -0.039, 0.064, -0.045, 0.086);
    n64Shape.bezierCurveTo(-0.050, 0.100, -0.066, 0.102, -0.074, 0.092);
    n64Shape.bezierCurveTo(-0.088, 0.072, -0.102, 0.022, -0.100, -0.016);
    // Left rounded shoulder -> back to top bridge center
    n64Shape.bezierCurveTo(-0.098, -0.056, -0.052, -0.068, 0, -0.068);

    const n64Geo = new THREE.ExtrudeGeometry(n64Shape, {
        depth: 0.014,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.0065,
        bevelSegments: 4,
        curveSegments: 16
    });
    const n64Body = new THREE.Mesh(n64Geo, [n64Gray, n64BotGray]);
    n64Body.rotation.x = Math.PI / 2;
    n64Body.position.y = 0.022;
    n64Body.castShadow = true;
    n64Body.receiveShadow = true;
    n64.add(n64Body);

    // Subtle contoured L & R shoulder trigger bumpers hugging top-left and top-right curves
    [-1, 1].forEach(function (s) {
        const bumper = box(0.048, 0.011, 0.014, n64Dark, s * 0.062, 0.021, -0.069, n64);
        bumper.rotation.y = -s * 0.24;
    });
    // Classic recessed oval "Nintendo" forehead emblem badge above START
    cyl(0.016, 0.016, 0.003, 18, n64BotGray, 0, 0.0305, -0.046, n64).scale.set(1.35, 1, 0.55);
    // Bright crimson-red circular START button centered right above the joystick well
    cyl(0.0085, 0.0092, 0.008, 16, n64Red, 0, 0.032, -0.022, n64).castShadow = false;
    // Authentic dark recessed octagonal analog gate + slender tall N64 gray joystick & concentric thumb cap
    cyl(0.0165, 0.018, 0.005, 8, n64Dark, 0, 0.031, 0.020, n64).castShadow = false;
    cyl(0.0045, 0.0058, 0.024, 14, n64Stick, 0, 0.042, 0.020, n64);
    cyl(0.0118, 0.0095, 0.0055, 16, n64Stick, 0, 0.054, 0.020, n64);
    const stickRing = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0012, 6, 16), n64BotGray);
    stickRing.rotation.x = Math.PI / 2; stickRing.position.set(0, 0.0568, 0.020); stickRing.castShadow = false;
    n64.add(stickRing);
    // Left wing: raised circular D-pad dish + crisp dark-gray + D-pad cross
    cyl(0.024, 0.026, 0.004, 18, n64BotGray, -0.066, 0.031, -0.016, n64).castShadow = false;
    box(0.036, 0.008, 0.011, n64Dark, -0.066, 0.035, -0.016, n64).castShadow = false;
    box(0.011, 0.008, 0.036, n64Dark, -0.066, 0.035, -0.016, n64).castShadow = false;
    // Right wing: authentic N64 button layout — Green B (upper-left), Blue A (lower-right), 4 Yellow C-buttons diamond!
    cyl(0.0092, 0.0096, 0.0085, 16, n64Green, 0.048, 0.033, -0.008, n64).castShadow = false; // B (green)
    cyl(0.0092, 0.0096, 0.0085, 16, n64Blue,  0.062, 0.033,  0.007, n64).castShadow = false; // A (blue)
    [[0.075, -0.036], [0.075, -0.014], [0.063, -0.025], [0.087, -0.025]].forEach(function (cp) {
        cyl(0.0056, 0.0060, 0.008, 14, n64Yellow, cp[0], 0.033, cp[1], n64).castShadow = false;
    });
    // Top strain-relief collar + authentic gray N64 cord exiting center top
    cyl(0.006, 0.0075, 0.016, 10, n64Dark, 0, 0.017, -0.078, n64).rotation.x = Math.PI / 2;
    const n64Cord = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.016, -0.084),
            new THREE.Vector3(-0.01, 0.006, -0.15),
            new THREE.Vector3(0.05, 0.005, -0.23),
            new THREE.Vector3(0.01, 0.005, -0.34)
        ]), 14, 0.0028, 6, false),
        n64Dark
    );
    n64Cord.castShadow = false;
    n64.add(n64Cord);

    n64.name = 'n64Controller';
    interactive(n64, '🎮 NINTENDO 64 CONTROLLER // LAUNCH CYBER GP RACING',
                function () {
                    window.playSfx && window.playSfx('click');
                    if (window.openCyberGP) window.openCyberGP();
                    else if (window.openCyberArcadeGame) window.openCyberArcadeGame('racer');
                }, NEON.pink);

    // --- Handcrafted Wooden Coaster + Plain White Ceramic Coffee Mug
    const mugG = new THREE.Group();
    mugG.position.set(1.05, 0.80, 0.34);
    mugG.rotation.y = 0.25;
    g.add(mugG);
    // Warm turned natural oak/walnut round wooden coaster beneath the mug
    const woodCoasterOuter = mat.plastic(0xa97142, 0.62);
    const woodCoasterInset = mat.plastic(0x7c4e29, 0.72);
    cyl(0.060, 0.063, 0.008, 24, woodCoasterOuter, 0, 0.004, 0, mugG);
    cyl(0.052, 0.052, 0.002, 24, woodCoasterInset, 0, 0.0082, 0, mugG).castShadow = false;
    const mugCeramic = mat.plastic(0xf6f8fb, 0.22);
    // Plain glossy white ceramic body + thick rounded lip torus (resting cleanly on wooden coaster!)
    cyl(0.047, 0.043, 0.108, 24, mugCeramic, 0, 0.062, 0, mugG);
    const mugLip = new THREE.Mesh(new THREE.TorusGeometry(0.0445, 0.0045, 8, 24), mugCeramic);
    mugLip.rotation.x = Math.PI / 2; mugLip.position.y = 0.116; mugLip.castShadow = false; mugG.add(mugLip);
    // Rich dark-roast espresso coffee surface cleanly visible right inside the ceramic lip + warm crema ring
    cyl(0.0415, 0.0415, 0.004, 22, mat.plastic(0x2b160b, 0.14), 0, 0.1162, 0, mugG).castShadow = false;
    const crema = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0028, 6, 20), mat.plastic(0x9c6132, 0.40));
    crema.rotation.x = Math.PI / 2; crema.position.y = 0.1185; crema.castShadow = false; mugG.add(crema);
    // Properly oriented & fused plain white C-shaped ceramic handle
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0072, 10, 22, Math.PI), mugCeramic);
    handle.position.set(0.043, 0.064, 0);
    handle.rotation.z = -Math.PI / 2;
    handle.castShadow = true;
    mugG.add(handle);

    // --- Cyber Ergonomic Mesh Office Chair (replaces ArmChair_01 with sleek cyber seating)
    const ch = group('ArmChair_01', -1.85, 0, -1.05);
    ch.rotation.y = 2.65;
    pinFraming(ch, 0.20, 0.20);
    const chMetal = mat.metal(0x232734, 0.30);
    const chShell = mat.plastic(0x141620, 0.44);
    const chMesh  = mat.fabric(0x1a1e2b);
    const chTrim  = mat.emissive(NEON.cyan, 1.7);
    const chPink  = mat.emissive(NEON.pink, 1.7);
    // 5-star rolling caster base + twin wheels + subtle cyan under-hub glow
    cyl(0.042, 0.050, 0.075, 16, chMetal, 0, 0.12, 0, ch);
    const hubGlow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 8, 20), chTrim);
    hubGlow.rotation.x = Math.PI / 2; hubGlow.position.y = 0.088; hubGlow.castShadow = false; ch.add(hubGlow);
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spoke = box(0.042, 0.032, 0.34, chMetal, Math.sin(a) * 0.17, 0.095, Math.cos(a) * 0.17, ch);
        spoke.rotation.y = a;
        const wheel = cyl(0.032, 0.032, 0.040, 12, mat.rubber(0x0d0f14), Math.sin(a) * 0.32, 0.032, Math.cos(a) * 0.32, ch);
        wheel.rotation.z = Math.PI / 2; wheel.rotation.y = a;
        cyl(0.012, 0.012, 0.042, 8, chMetal, Math.sin(a) * 0.32, 0.068, Math.cos(a) * 0.32, ch);
    }
    // Hydraulic pneumatic gas lift + tilt box
    cyl(0.030, 0.034, 0.30, 16, mat.metal(0x101218, 0.22), 0, 0.27, 0, ch);
    box(0.22, 0.07, 0.26, chMetal, 0, 0.43, 0, ch);
    // Contoured ergonomic seat cushion + neon cyan front trim
    box(0.54, 0.085, 0.52, chMesh, 0, 0.495, 0.02, ch);
    box(0.56, 0.020, 0.54, chShell, 0, 0.455, 0.02, ch);
    box(0.52, 0.014, 0.014, chTrim, 0, 0.495, 0.285, ch).castShadow = false;
    // Tall S-curve cyber ergonomic exoskeleton backrest + lumbar arch + headrest
    const backG = new THREE.Group();
    backG.position.set(0, 0.52, -0.23);
    backG.rotation.x = -0.14;
    ch.add(backG);
    box(0.11, 0.68, 0.045, chMetal, 0, 0.34, -0.028, backG);
    [-0.23, 0.23].forEach(function (sx) {
        box(0.055, 0.64, 0.055, chShell, sx, 0.35, 0.015, backG);
        box(0.012, 0.56, 0.012, sx < 0 ? chTrim : chPink, sx * 1.08, 0.35, 0.035, backG).castShadow = false;
    });
    box(0.42, 0.56, 0.038, chMesh, 0, 0.35, 0.010, backG);
    box(0.44, 0.13, 0.065, chShell, 0, 0.22, 0.025, backG);
    box(0.32, 0.014, 0.014, chTrim, 0, 0.22, 0.060, backG).castShadow = false;
    box(0.50, 0.09, 0.052, chShell, 0, 0.64, 0.015, backG);
    box(0.06, 0.12, 0.030, chMetal, 0, 0.72, -0.005, backG);
    box(0.28, 0.13, 0.068, chMesh,  0, 0.80, 0.022, backG);
    box(0.24, 0.012, 0.012, chPink, 0, 0.865, 0.045, backG).castShadow = false;
    // 4D T-shaped adjustable cyber armrests
    [-0.31, 0.31].forEach(function (ax) {
        box(0.036, 0.22, 0.045, chMetal, ax, 0.58, -0.02, ch);
        box(0.088, 0.034, 0.28, chShell, ax, 0.70, 0.03, ch);
        box(0.010, 0.010, 0.24, chTrim, ax + (ax < 0 ? -0.042 : 0.042), 0.70, 0.03, ch).castShadow = false;
    });
    ch.name = 'ArmChair_01';
    interactive(ch, '🪑 CYBER ERGONOMIC OFFICE CHAIR // TAKE A SEAT',
                function () { window.inspectGamerGear && window.inspectGamerGear('chair'); }, NEON.cyan);

    return g;
}


// ---------------------------------------------------------------
// WALL & CEILING DECOR
//
// Everything in here mounts on a wall, hangs from the ceiling or floats in
// the air. None of it stands on the floor, so the open walking space the room
// was deliberately cleared of clutter for stays open: the habitat, the
// teleporter pod, the desk, the arcade, the bookshelf, the fireplace and the
// routes between them are untouched.
//
// None of these groups joins PROTECTED / PROTECTED_PROPS either, so the
// camera auto-fit cannot see them and the signed-off view does not move.
// ---------------------------------------------------------------

const BACK_Z = -ROOM.d / 2 + 0.12;     // inner face of the back wall

/* A small canvas sign. Built once per caller and cached by its text, so the
   animation loop never creates one. */
const labelCache = new Map();
function labelTexture(text, bg, fg, accent, w = 512, h = 128) {
    const key = text + bg + fg + accent + w + 'x' + h;
    if (labelCache.has(key)) return labelCache.get(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = accent; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12);
    x.fillStyle = fg;
    x.font = 'bold ' + Math.round(h * 0.26) + 'px monospace';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    labelCache.set(key, tex);
    return tex;
}

/* 1. Nanoleaf-style hex tile cluster, on the back wall above the desk.
   Uses rgbMat so the tiles belong to the room's ONE RGB rig and follow the
   Decor Studio's mode/hue/brightness like every other light. */
function buildHexWall() {
    /* y 2.15 keeps the cluster on the open wall above the monitors and below
       the ceiling beams -- high enough to clear the desk, low enough that the
       rafters do not cut across it from the room's fixed viewpoint. */
    const g = group('hexWall', -2.05, 2.18, BACK_Z);
    const R = 0.17;                                  // hex circumradius
    const dx = R * 1.5, dy = R * Math.sqrt(3);
    //      col, row  (an offset honeycomb, deliberately irregular)
    const cells = [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2],[3,-1],[-1,1]];
    cells.forEach(function (c, i) {
        const geo = new THREE.CylinderGeometry(R * 0.94, R * 0.94, 0.035, 6);
        const tile = new THREE.Mesh(geo, rgbMat(1.5 + (i % 3) * 0.25));
        tile.rotation.x = Math.PI / 2;               // face into the room
        tile.position.set(c[0] * dx, c[1] * dy + (c[0] % 2 ? dy / 2 : 0), 0);
        tile.castShadow = false; tile.receiveShadow = false;
        g.add(tile);
    });
    interactive(g, '⬢ HEX LIGHT WALL // CYCLE THE RGB PRESET',
                function () { window.cycleNanoleafColors && window.cycleNanoleafColors(); }, NEON.pink);
    return g;
}

/* 2. Vinyl trio - three sleeves on the back wall above the bookshelf. */
function buildVinylTrio() {
    const g = group('vinylTrio', 3.55, 2.52, BACK_Z);
    const SLEEVE = [0xff2d78, 0x1fb6ff, 0xffd400];
    [-0.56, 0, 0.56].forEach(function (x, i) {
        const sleeve = box(0.46, 0.46, 0.018, mat.plastic(SLEEVE[i], 0.62), x, 0, 0, g);
        sleeve.castShadow = false;
        // the record peeking out of the sleeve
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.195, 36),
                                    mat.plastic(0x0b0b10, 0.35));
        disc.position.set(x, 0, 0.012); g.add(disc);
        const label = new THREE.Mesh(new THREE.CircleGeometry(0.062, 24),
                                     mat.emissive(i === 1 ? NEON.cyan : NEON.lime, 0.7));
        label.position.set(x, 0, 0.0135); g.add(label);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.105, 0.112, 40),
                                    mat.plastic(0x2a2a33, 0.4));
        ring.position.set(x, 0, 0.0132); g.add(ring);
    });
    interactive(g, '💿 VINYL TRIO // SPIN UP THE BOOMBOX',
                function () { window.openWindow && window.openWindow('win-boombox'); }, NEON.yellow);
    return g;
}

/* 3. Floating display shelf with the holo-crystal and the cyber cube.
   Wall-mounted between the desk and the LED ticker, so it costs no floor. */
function buildHoloDisplay() {
    const g = group('holoDisplay', -0.30, 2.18, BACK_Z - 0.02);

    const shelf = box(0.86, 0.045, 0.22, pbr('dark_wood', { repeat: [1, 1], rough: 0.6 }), 0, 0, 0.11, g);
    shelf.castShadow = false;
    const underglow = box(0.80, 0.012, 0.012, rgbMat(1.4), 0, -0.032, 0.20, g);
    underglow.castShadow = false;

    // Holo-crystal: a faceted bipyramid that turns and bobs.
    const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.115, 0),
        new THREE.MeshPhysicalMaterial({
            color: 0x7fe9ff, emissive: NEON.cyan, emissiveIntensity: 0.95,
            roughness: 0.08, metalness: 0.05, clearcoat: 1,
            transparent: true, opacity: 0.78, depthWrite: false
        })
    );
    crystal.position.set(-0.23, 0.155, 0.11);
    crystal.castShadow = false;
    g.add(crystal);

    const pedestal = cyl(0.075, 0.09, 0.025, 20, mat.metal(0x2b2b36, 0.4), -0.23, 0.035, 0.11, g);
    pedestal.castShadow = false;

    // Cyber cube: a wireframe shell around a glowing core.
    const cubeG = new THREE.Group(); cubeG.position.set(0.24, 0.145, 0.11); g.add(cubeG);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17),
        new THREE.MeshBasicMaterial({ color: NEON.lime, wireframe: true, transparent: true, opacity: 0.85 }));
    cubeG.add(shell);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), rgbMat(2.2));
    cubeG.add(core);

    crib3d.ticks.push(function (t) {
        crystal.rotation.y = t * 0.6;
        crystal.position.y = 0.155 + Math.sin(t * 1.3) * 0.016;
        cubeG.rotation.y = -t * 0.45;
        cubeG.rotation.x = Math.sin(t * 0.5) * 0.3;
    });

    interactive(g, '🔮 HOLO-CRYSTAL & CYBER CUBE // INSPECT THE SHELF',
                function () { window.inspectGamerGear && window.inspectGamerGear('shelf'); }, NEON.cyan);
    return g;
}

/* 4. Ceiling RGB cove strip, tucked up against the rafters. Part of the same
   single rig, so it is never a second controller. */
function buildCeilingRGB() {
    const g = group('ceilingRGB', 0, 0, 0);
    const y = SHELL.h - 0.16;
    const x0 = -ROOM.w / 2 + 0.25, x1 = SHELL.farX - 0.25;
    const z0 = -ROOM.d / 2 + 0.25, z1 = SHELL.farZ - 0.25;
    const run = function (w, d, x, z, base) {
        const s = box(w, 0.035, d, rgbMat(base), x, y, z, g);
        s.castShadow = false; s.receiveShadow = false;
        return s;
    };
    run(x1 - x0, 0.05, (x0 + x1) / 2, z0, 1.7);     // along the back wall
    run(0.05, z1 - z0, x0, (z0 + z1) / 2, 1.7);     // along the left wall
    return g;
}

/* 5. Dust motes - slow drifting specks caught in the light. Drawn as one
   Points object, so the whole effect is a single draw call. */
function buildDustMotes() {
    const COUNT = RENDER_PROFILE.motes;
    const pos = new Float32Array(COUNT * 3);
    const drift = [];
    const minX = -ROOM.w / 2 + 0.4, spanX = SHELL.farX - minX - 0.4;
    const minZ = -ROOM.d / 2 + 0.4, spanZ = SHELL.farZ - minZ - 0.4;
    for (let i = 0; i < COUNT; i++) {
        pos[i * 3]     = minX + Math.random() * spanX;
        pos[i * 3 + 1] = 0.5 + Math.random() * 2.9;
        pos[i * 3 + 2] = minZ + Math.random() * spanZ;
        drift.push({ s: 0.012 + Math.random() * 0.03, p: Math.random() * Math.PI * 2 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
        color: 0xffd9a8, size: 0.022, transparent: true, opacity: 0.5,
        depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending
    }));
    points.name = 'dustMotes';
    points.frustumCulled = false;
    dustMotesPoints = points;
    scene.add(points);

    crib3d.ticks.push(function (t, dt) {
        if (!points.visible) return;
        const speedMul = dustMotesMode === 'magic' ? 1.8 : 1.0;
        const a = geo.attributes.position.array;
        for (let i = 0; i < COUNT; i++) {
            const d = drift[i];
            a[i * 3 + 1] += d.s * speedMul * dt;
            a[i * 3]     += Math.sin(t * 0.3 + d.p) * 0.0025 * speedMul;
            if (a[i * 3 + 1] > 3.6) { a[i * 3 + 1] = 0.45; }   // recycle at the bottom
        }
        geo.attributes.position.needsUpdate = true;
        if (dustMotesMode === 'magic') {
            points.material.color.setHSL((t * 0.08) % 1, 0.85, 0.72);
        }
    });
    return points;
}


/* ---------------------------------------------------------------
   PACKET EXPRESS - CEILING MODEL RAILWAY

   A closed loop suspended under the rafters. Every number below came
   from measuring the room, not from the reference demo:

     track height 3.45m
       .. rafter beams start at 3.985m  -> 0.20m above the tallest car
       .. the drone patrols 2.42-2.62m  -> 0.83m below the roadbed
       .. string lights occupy 3.23-3.93m at z -3.5..-3.4, so the back
          run is inset to z -2.9 and misses them entirely
       .. the holo-globe tops out at 3.3m across x -3.71..-3.01, so the
          left run is inset to x -2.9 and never crosses it

   The loop is centred on (0.6, 0.6) with a 3.5m half-extent, which a
   visibility sweep confirmed is inside the fixed camera frame at every
   angle. Ties and roadbed are instanced, so the whole railway is a
   handful of draw calls.
   --------------------------------------------------------------- */
const TRACK = { y: 3.45, x0: -3.00, x1: 4.10, z0: -3.15, z1: 4.10, cr: 0.80 };
const TRAIN_SPEEDS = { stop: 0.000, scenic: 0.020, cruise: 0.042, fast: 0.068, hyper: 0.098 };
const TRAIN_SPEED_ORDER = ['stop', 'scenic', 'cruise', 'fast', 'hyper'];
const TRAIN_SPEED_MPH   = { stop: 0, scenic: 22, cruise: 45, fast: 76, hyper: 110 };

let trackPath = null;
let trainCars = [];
let trainWheels = [];
let trainRods = [];
let trainRunning = true;
let trainSpeedMode = 'cruise';
let trainCurSpeed = TRAIN_SPEEDS.cruise;
let trainU = 0;
let trainPhase = 0;
let trainBoost = 0;
let steamPuffs = [];
let crossbuckLeds = [];
let trainLoco = null;

function buildCeilingTrain() {
    const g = group('ceilingTrain', 0, 0, 0);
    const Y = TRACK.y, CR = TRACK.cr;
    const { x0, x1, z0, z1 } = TRACK;

    // Closed rounded rectangle: four straights joined by four quadratic corners.
    const V = (x, z) => new THREE.Vector3(x, Y, z);
    trackPath = new THREE.CurvePath();
    trackPath.add(new THREE.LineCurve3(V(x0 + CR, z0), V(x1 - CR, z0)));
    trackPath.add(new THREE.QuadraticBezierCurve3(V(x1 - CR, z0), V(x1, z0), V(x1, z0 + CR)));
    trackPath.add(new THREE.LineCurve3(V(x1, z0 + CR), V(x1, z1 - CR)));
    trackPath.add(new THREE.QuadraticBezierCurve3(V(x1, z1 - CR), V(x1, z1), V(x1 - CR, z1)));
    trackPath.add(new THREE.LineCurve3(V(x1 - CR, z1), V(x0 + CR, z1)));
    trackPath.add(new THREE.QuadraticBezierCurve3(V(x0 + CR, z1), V(x0, z1), V(x0, z1 - CR)));
    trackPath.add(new THREE.LineCurve3(V(x0, z1 - CR), V(x0, z0 + CR)));
    trackPath.add(new THREE.QuadraticBezierCurve3(V(x0, z0 + CR), V(x0, z0), V(x0 + CR, z0)));

    // Procedural 512px riveted brushed-steel, painted panel, weathered oak deck, and cryo-vault textures
    const makeTrainPlateTex = (base, seam, rivet, vertical = false, opts = {}) => {
        const S = 512;
        const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
        const c = cv.getContext('2d');
        c.fillStyle = base; c.fillRect(0, 0, S, S);
        // Subtle panel-to-panel tonal variation for realism
        const panels = 4;
        const pw = S / panels;
        for (let pi = 0; pi < panels; pi++) {
            c.fillStyle = pi % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.045)';
            if (vertical) c.fillRect(pi * pw, 0, pw, S);
            else c.fillRect(0, pi * pw, S, pw);
        }
        // Fine brushed-metal grain lines
        for (let i = 0; i < 2400; i++) {
            const x = (i * 113) % S, y = (i * 197) % S;
            const len = 12 + (i % 28);
            c.fillStyle = i % 2 ? 'rgba(255,255,255,0.026)' : 'rgba(0,0,0,0.042)';
            if (vertical) c.fillRect(x, y, 1.5, len);
            else c.fillRect(x, y, len, 1.5);
        }
        // Subtle bottom-edge sheen & weathering patina
        const patina = c.createLinearGradient(0, 0, 0, S);
        patina.addColorStop(0.0, 'rgba(255,255,255,0.06)');
        patina.addColorStop(0.5, 'rgba(0,0,0,0)');
        patina.addColorStop(1.0, 'rgba(0,0,0,0.18)');
        c.fillStyle = patina; c.fillRect(0, 0, S, S);
        // Beveled seam grooves + highlight edge
        for (let p = 0; p <= S; p += pw) {
            c.strokeStyle = seam; c.lineWidth = 5;
            c.beginPath();
            if (vertical) { c.moveTo(p, 0); c.lineTo(p, S); }
            else { c.moveTo(0, p); c.lineTo(S, p); }
            c.stroke();
            c.strokeStyle = 'rgba(255,255,255,0.09)'; c.lineWidth = 2;
            c.beginPath();
            if (vertical) { c.moveTo(p + 3.5, 0); c.lineTo(p + 3.5, S); }
            else { c.moveTo(0, p + 3.5); c.lineTo(S, p + 3.5); }
            c.stroke();
        }
        // Embossed 3D rivets (shadow halo + body + specular highlight)
        if (!opts.noRivets) {
            for (let p = pw; p <= S; p += pw) {
                for (let r = 18; r < S; r += 32) {
                    const rx = vertical ? p - 10 : r, ry = vertical ? r : p - 10;
                    c.fillStyle = 'rgba(0,0,0,0.42)';
                    c.beginPath(); c.arc(rx + 1.2, ry + 1.4, 3.6, 0, Math.PI * 2); c.fill();
                    c.fillStyle = rivet;
                    c.beginPath(); c.arc(rx, ry, 3.0, 0, Math.PI * 2); c.fill();
                    c.fillStyle = 'rgba(255,255,255,0.38)';
                    c.beginPath(); c.arc(rx - 0.9, ry - 0.9, 1.1, 0, Math.PI * 2); c.fill();
                }
            }
        }
        const tx = new THREE.CanvasTexture(cv);
        tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping;
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        return tx;
    };
    const makeDeckPlankTex = () => {
        const S = 512;
        const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
        const c = cv.getContext('2d');
        const tones = ['#5a3921', '#4f311c', '#654127', '#482c18', '#5e3b22'];
        const pw = S / 8;
        for (let i = 0; i < 8; i++) {
            c.fillStyle = tones[i % tones.length];
            c.fillRect(i * pw, 0, pw - 3, S);
            c.fillStyle = 'rgba(18,9,3,0.72)';
            c.fillRect((i + 1) * pw - 3, 0, 3, S);
            // Wood grain fibers
            for (let g = 0; g < 140; g++) {
                const gx = i * pw + ((g * 37) % (pw - 5));
                const gy = (g * 71) % S;
                c.fillStyle = g % 2 ? 'rgba(255,215,170,0.06)' : 'rgba(20,9,3,0.16)';
                c.fillRect(gx, gy, 1.5, 22 + (g % 36));
            }
            // Forged deck spikes along cross-bearers
            [64, 192, 320, 448].forEach(sy => {
                [i * pw + 12, (i + 1) * pw - 15].forEach(sx => {
                    c.fillStyle = '#1b1d22';
                    c.beginPath(); c.arc(sx, sy, 2.4, 0, Math.PI * 2); c.fill();
                });
            });
        }
        const tx = new THREE.CanvasTexture(cv);
        tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping;
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        return tx;
    };
    const makeVaultTex = () => {
        const S = 512;
        const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
        const c = cv.getContext('2d');
        const bg = c.createLinearGradient(0, 0, 0, S);
        bg.addColorStop(0, '#1e273d'); bg.addColorStop(0.5, '#151c2e'); bg.addColorStop(1, '#0d1220');
        c.fillStyle = bg; c.fillRect(0, 0, S, S);
        // Vertical corrugated cargo ribs
        for (let rx = 20; rx < S - 20; rx += 28) {
            c.fillStyle = 'rgba(255,255,255,0.045)'; c.fillRect(rx, 44, 6, S - 88);
            c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(rx + 6, 44, 3, S - 88);
        }
        // Louvered cooling vents (no text)
        for (let vy = 108; vy <= 212; vy += 16) {
            c.fillStyle = '#070b14'; c.fillRect(88, vy, 128, 7);
            c.fillStyle = 'rgba(0,243,255,0.18)'; c.fillRect(88, vy + 7, 128, 2);
            c.fillStyle = '#070b14'; c.fillRect(296, vy, 128, 7);
            c.fillStyle = 'rgba(0,243,255,0.18)'; c.fillRect(296, vy + 7, 128, 2);
        }
        // Hazard chevron stripe along bottom sill
        c.save(); c.beginPath(); c.rect(18, S - 52, S - 36, 22); c.clip();
        c.fillStyle = '#f59e0b'; c.fillRect(18, S - 52, S - 36, 22);
        c.fillStyle = '#111827';
        for (let hx = 0; hx < S + 40; hx += 34) {
            c.beginPath(); c.moveTo(hx, S - 52); c.lineTo(hx + 16, S - 52); c.lineTo(hx - 4, S - 30); c.lineTo(hx - 20, S - 30); c.closePath(); c.fill();
        }
        c.restore();
        c.strokeStyle = '#334155'; c.lineWidth = 10; c.strokeRect(12, 12, S - 24, S - 24);
        const tx = new THREE.CanvasTexture(cv);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        return tx;
    };
    const makeCabEmblemTex = (w, h) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const c = cv.getContext('2d');
        const gr = c.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#5a1220'); gr.addColorStop(0.5, '#3b0b15'); gr.addColorStop(1, '#1e060c');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 3) {
            c.fillStyle = y % 6 === 0 ? 'rgba(255,215,170,0.035)' : 'rgba(0,0,0,0.05)';
            c.fillRect(0, y, w, 1.5);
        }
        // Corner brass brackets (zero text, no paw, no wings!)
        c.strokeStyle = '#fde047'; c.lineWidth = 4;
        const br = 18;
        [[6, 6, 1, 1], [w - 6, 6, -1, 1], [6, h - 6, 1, -1], [w - 6, h - 6, -1, -1]].forEach(([x, y, sx, sy]) => {
            c.beginPath(); c.moveTo(x, y + sy * br); c.lineTo(x, y); c.lineTo(x + sx * br, y); c.stroke();
        });
        // Fine horizontal cyan & gold micro-circuit traces meeting center shield
        const mx = w / 2, my = h / 2;
        for (const dir of [-1, 1]) {
            c.strokeStyle = '#00f3ff'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(mx + dir * 32, my - 10); c.lineTo(mx + dir * 82, my - 10); c.lineTo(mx + dir * 94, my - 20); c.stroke();
            c.beginPath(); c.moveTo(mx + dir * 32, my + 10); c.lineTo(mx + dir * 82, my + 10); c.lineTo(mx + dir * 94, my + 20); c.stroke();
            c.fillStyle = '#00f3ff';
            c.beginPath(); c.arc(mx + dir * 96, my - 20, 3, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(mx + dir * 96, my + 20, 3, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fde047';
            c.fillRect(mx + dir * 40 - (dir < 0 ? 44 : 0), my - 2, 44, 4);
        }
        // Central Victorian brass hexagonal shield with glowing cyan 4-point compass star
        const sr = h * 0.34;
        c.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
            const px = mx + Math.cos(a) * sr, py = my + Math.sin(a) * sr;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
        c.fillStyle = '#0d1428'; c.fill();
        c.strokeStyle = '#fde047'; c.lineWidth = 4; c.stroke();
        c.fillStyle = '#00f3ff';
        c.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const r = i % 2 === 0 ? sr * 0.72 : sr * 0.22;
            const px = mx + Math.cos(a) * r, py = my + Math.sin(a) * r;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill();
        c.fillStyle = '#fff6b3';
        c.beginPath(); c.arc(mx, my, 4.2, 0, Math.PI * 2); c.fill();
        const tx = new THREE.CanvasTexture(cv);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        return tx;
    };
    const makeTenderLiveryTex = (w, h) => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const c = cv.getContext('2d');
        const gr = c.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0, '#0a1026'); gr.addColorStop(0.5, '#19264d'); gr.addColorStop(1, '#0a1026');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        // Vertical brushed seam lines + top/bottom riveted Pullman brass trim rails
        for (let x = 0; x < w; x += 64) {
            c.fillStyle = 'rgba(0,0,0,0.34)'; c.fillRect(x, 0, 2.5, h);
            c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x + 2.5, 0, 1.5, h);
        }
        c.fillStyle = '#fde047';
        c.fillRect(0, 6, w, 4); c.fillRect(0, h - 10, w, 4);
        c.fillStyle = '#00f3ff';
        c.fillRect(0, 14, w, 2); c.fillRect(0, h - 16, w, 2);
        // Stepped Grand Pacific diagonal chevron bars flanking a sleek hollow diamond emblem (no paw, no text!)
        const mx = w / 2, my = h / 2;
        for (const dir of [-1, 1]) {
            const cols = ['#fde047', '#00f3ff', '#ff2bb5', '#fde047'];
            cols.forEach((col, idx) => {
                const bx = mx + dir * (66 + idx * 38);
                c.fillStyle = col;
                c.beginPath();
                c.moveTo(bx, 24);
                c.lineTo(bx + dir * 20, my);
                c.lineTo(bx, h - 24);
                c.lineTo(bx - dir * 12, h - 24);
                c.lineTo(bx + dir * 8, my);
                c.lineTo(bx - dir * 12, 24);
                c.closePath();
                c.fill();
            });
            // Subtle riveted end-cap bars
            c.fillStyle = '#9f1239';
            c.fillRect(dir < 0 ? 10 : w - 34, 24, 24, h - 48);
            c.strokeStyle = '#fde047'; c.lineWidth = 2;
            c.strokeRect(dir < 0 ? 10 : w - 34, 24, 24, h - 48);
        }
        // Central sleek brass diamond lattice frame with glowing magenta core jewel
        c.beginPath();
        c.moveTo(mx, my - 34); c.lineTo(mx + 44, my); c.lineTo(mx, my + 34); c.lineTo(mx - 44, my); c.closePath();
        c.fillStyle = '#090e1f'; c.fill();
        c.strokeStyle = '#fde047'; c.lineWidth = 4; c.stroke();
        c.beginPath();
        c.moveTo(mx, my - 21); c.lineTo(mx + 27, my); c.lineTo(mx, my + 21); c.lineTo(mx - 27, my); c.closePath();
        c.strokeStyle = '#00f3ff'; c.lineWidth = 2.5; c.stroke();
        c.beginPath();
        c.moveTo(mx, my - 11); c.lineTo(mx + 14, my); c.lineTo(mx, my + 11); c.lineTo(mx - 14, my); c.closePath();
        c.fillStyle = '#ff2bb5'; c.fill();
        const tx = new THREE.CanvasTexture(cv);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        return tx;
    };
    const boilerTex = makeTrainPlateTex('#182030', 'rgba(0,0,0,0.58)', 'rgba(210,224,248,0.40)', false);
    const navyPlateTex = makeTrainPlateTex('#131f3d', 'rgba(4,8,20,0.55)', 'rgba(195,216,255,0.34)', true);
    const crimsonPanelTex = makeTrainPlateTex('#ad1824', 'rgba(45,0,4,0.52)', 'rgba(255,222,182,0.36)', true);
    const woodDeckTex = makeDeckPlankTex();
    const vaultTex = makeVaultTex();

    // Rich procedural varnished oak/cedar wooden railroad roadbed + weathered mahogany sleepers (ZERO z-fighting!)
    const makeRoadbedWoodTex = () => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
        const c = cv.getContext('2d');
        c.fillStyle = '#5a351e'; c.fillRect(0, 0, 256, 256);
        for (let x = 0; x < 256; x += 64) {
            c.fillStyle = (x / 64) % 2 ? '#643c22' : '#4e2d18';
            c.fillRect(x, 0, 62, 256);
            c.fillStyle = 'rgba(20,8,2,0.55)';
            c.fillRect(x + 62, 0, 2, 256);
        }
        for (let i = 0; i < 650; i++) {
            c.fillStyle = i % 2 ? 'rgba(255,215,175,0.07)' : 'rgba(20,8,2,0.16)';
            c.fillRect((i * 47) % 256, (i * 29) % 256, 2, 22 + (i % 34));
        }
        c.strokeStyle = 'rgba(255,210,160,0.08)'; c.lineWidth = 2; c.strokeRect(1, 1, 254, 254);
        const tx = new THREE.CanvasTexture(cv);
        tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping;
        tx.colorSpace = THREE.SRGBColorSpace;
        return tx;
    };
    const makeTieWoodTex = () => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
        const c = cv.getContext('2d');
        c.fillStyle = '#3b2112'; c.fillRect(0, 0, 256, 64);
        for (let y = 0; y < 64; y += 2) {
            c.fillStyle = y % 4 === 0 ? 'rgba(255,215,175,0.09)' : 'rgba(0,0,0,0.20)';
            c.fillRect(0, y, 256, 1.5);
        }
        for (let i = 0; i < 320; i++) {
            c.fillStyle = i % 2 ? 'rgba(110,68,38,0.32)' : 'rgba(18,8,4,0.36)';
            c.fillRect((i * 53) % 256, (i * 19) % 64, 18 + (i % 24), 2);
        }
        // Subtle darker weathered oak end-caps
        c.fillStyle = 'rgba(12,5,2,0.45)';
        c.fillRect(0, 0, 12, 64); c.fillRect(244, 0, 12, 64);
        c.strokeStyle = 'rgba(15,6,2,0.52)'; c.lineWidth = 3; c.strokeRect(1, 1, 254, 62);
        const tx = new THREE.CanvasTexture(cv);
        tx.colorSpace = THREE.SRGBColorSpace;
        return tx;
    };

    const railMat = mat.metal(0xe8f1fc, 0.13);
    const steelMat = mat.metal(0x283040, 0.32);
    const darkIron = new THREE.MeshStandardMaterial({ color: 0xffffff, map: boilerTex, metalness: 0.68, roughness: 0.34 });
    const bedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeRoadbedWoodTex(), roughness: 0.78, metalness: 0.05 });
    const tieMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeTieWoodTex(), roughness: 0.84, metalness: 0.04 });
    const stringerMat = new THREE.MeshStandardMaterial({ color: 0x3b2011, roughness: 0.72, metalness: 0.08 });
    const brassMat = mat.metal(0xe2b24e, 0.22);
    const copperMat = mat.metal(0xc87544, 0.28);
    const couplerMat = mat.metal(0x3a4150, 0.42);
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: crimsonPanelTex, metalness: 0.28, roughness: 0.34 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: navyPlateTex, metalness: 0.34, roughness: 0.30 });
    const deckWoodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodDeckTex, metalness: 0.04, roughness: 0.82 });
    const vaultMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: vaultTex, metalness: 0.42, roughness: 0.38 });

    // --- NON-FLICKERING wooden trestle roadbed + oak sleepers + forged tie plates + rail spikes!
    // Exact arc-length segment sizing guarantees ZERO overlap / ZERO z-fighting anywhere around the loop!
    const N = 160;
    const totalLen = trackPath.getLength();
    const segLen = Math.max(0.08, (totalLen / N) - 0.004);
    const bed = new THREE.InstancedMesh(new THREE.BoxGeometry(0.285, 0.022, segLen), bedMat, N);
    const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.275, 0.016, 0.050), tieMat, N);
    const tiePlates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.036, 0.005, 0.044), steelMat, N * 2);
    const tieSpikes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.007, 0.004, 0.007), brassMat, N * 4);
    bed.castShadow = false; bed.receiveShadow = false;
    ties.castShadow = false; ties.receiveShadow = false;
    tiePlates.castShadow = false; tiePlates.receiveShadow = false;
    tieSpikes.castShadow = false; tieSpikes.receiveShadow = false;
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const inner = [], outer = [], strIn = [], strOut = [];

    for (let i = 0; i < N; i++) {
        const u = i / N;
        const pt = trackPath.getPointAt(u);
        const tan = trackPath.getTangentAt(u).normalize();
        const right = new THREE.Vector3().crossVectors(tan, up).normalize();
        const yaw = Math.atan2(tan.x, tan.z);

        // Layer 1 (bottom): Wooden deck plank — top at Y - 0.017
        dummy.position.set(pt.x, Y - 0.028, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix(); bed.setMatrixAt(i, dummy.matrix);

        // Layer 2 (+0.003m gap above deck!): Hand-crafted oak sleeper tie — Y-0.014 .. Y+0.002
        dummy.position.set(pt.x, Y - 0.006, pt.z);
        dummy.updateMatrix(); ties.setMatrixAt(i, dummy.matrix);

        // Layer 3 (+0.0015m gap above tie!): Twin forged steel tie plates — Y+0.0035 .. Y+0.0085
        const lx = pt.x - right.x * 0.090, lz = pt.z - right.z * 0.090;
        const rx = pt.x + right.x * 0.090, rz = pt.z + right.z * 0.090;
        dummy.position.set(lx, Y + 0.006, lz); dummy.updateMatrix(); tiePlates.setMatrixAt(i * 2, dummy.matrix);
        dummy.position.set(rx, Y + 0.006, rz); dummy.updateMatrix(); tiePlates.setMatrixAt(i * 2 + 1, dummy.matrix);

        // Layer 4: Raised brass rail spikes flanking both running rails!
        dummy.position.set(lx - right.x * 0.014, Y + 0.0105, lz - right.z * 0.014); dummy.updateMatrix(); tieSpikes.setMatrixAt(i * 4, dummy.matrix);
        dummy.position.set(lx + right.x * 0.014, Y + 0.0105, lz + right.z * 0.014); dummy.updateMatrix(); tieSpikes.setMatrixAt(i * 4 + 1, dummy.matrix);
        dummy.position.set(rx - right.x * 0.014, Y + 0.0105, rz - right.z * 0.014); dummy.updateMatrix(); tieSpikes.setMatrixAt(i * 4 + 2, dummy.matrix);
        dummy.position.set(rx + right.x * 0.014, Y + 0.0105, rz + right.z * 0.014); dummy.updateMatrix(); tieSpikes.setMatrixAt(i * 4 + 3, dummy.matrix);

        // Running rails sit cleanly at Y + 0.0185 (r = 0.0095 -> bottom flush on Y + 0.0090!)
        inner.push(pt.clone().addScaledVector(right, -0.090).setY(Y + 0.0185));
        outer.push(pt.clone().addScaledVector(right,  0.090).setY(Y + 0.0185));
        // Continuous outer mahogany timber guard stringers beneath deck edges!
        strIn.push(pt.clone().addScaledVector(right, -0.132).setY(Y - 0.044));
        strOut.push(pt.clone().addScaledVector(right,  0.132).setY(Y - 0.044));
    }
    g.add(bed); g.add(ties); g.add(tiePlates); g.add(tieSpikes);

    // --- continuous mahogany side timber stringers (gives trestle warmth & zero seam flicker!)
    [strIn, strOut].forEach(pts => {
        const beam = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 200, 0.012, 6, true), stringerMat);
        beam.castShadow = false;
        g.add(beam);
    });

    // --- twin polished nickel-silver running rails (smooth seamless continuous tubes!)
    [inner, outer].forEach(pts => {
        const rail = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 200, 0.0095, 8, true), railMat);
        rail.castShadow = false;
        g.add(rail);
    });

    // --- outside suspension rods + under-track steel L-brackets (zero rods in the train's path!)
    const loopCenterX = (TRACK.x0 + TRACK.x1) * 0.5;
    const loopCenterZ = (TRACK.z0 + TRACK.z1) * 0.5;
    for (let i = 0; i < 14; i++) {
        const u = i / 14;
        const pt = trackPath.getPointAt(u);
        const tan = trackPath.getTangentAt(u).normalize();
        const out = new THREE.Vector3().crossVectors(tan, up).normalize();
        if (out.x * (pt.x - loopCenterX) + out.z * (pt.z - loopCenterZ) < 0) out.negate();
        const off = 0.22;
        const rodX = pt.x + out.x * off;
        const rodZ = pt.z + out.z * off;
        const h = SHELL.h - (Y - 0.055);
        cyl(0.013, 0.013, h, 6, steelMat, rodX, (Y - 0.055) + h / 2, rodZ, g).castShadow = false;
        const armMidX = pt.x + out.x * (off * 0.5);
        const armMidZ = pt.z + out.z * (off * 0.5);
        const arm = box(0.024, 0.022, off + 0.14, steelMat, armMidX, Y - 0.056, armMidZ, g);
        arm.rotation.y = Math.atan2(out.x, out.z); arm.castShadow = false;
        const brace = box(0.016, 0.014, 0.22, steelMat, pt.x + out.x * (off * 0.65), Y + 0.04, pt.z + out.z * (off * 0.65), g);
        brace.rotation.y = Math.atan2(out.x, out.z); brace.rotation.x = 0.65; brace.castShadow = false;
        sph(0.012, 6, mat.emissive(NEON.cyan, 1.8), rodX, Y - 0.052, rodZ, g).castShadow = false;
    }

    // --- illuminated station sign aligned directly with outside hanger rail
    const signTex = labelTexture('PACKET EXPRESS • LINE 01', '#0c0720', '#00f3ff', '#ff00a0', 512, 96);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.035),
                                new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(1.0, Y + 0.34, TRACK.z0 - 0.22);
    sign.castShadow = false;
    g.add(sign);
    [-0.52, 0.52].forEach(sx => {
        const mh = SHELL.h - (Y + 0.44);
        cyl(0.011, 0.011, mh, 6, steelMat, 1.0 + sx, (Y + 0.44) + mh / 2, TRACK.z0 - 0.22, g).castShadow = false;
    });

    // --- two detailed railroad crossbuck signals with flashing twin red lamps
    [[-1.4, TRACK.z0 - 0.22, 0], [TRACK.x1 + 0.22, 1.6, Math.PI / 2]].forEach(([sx, sz, ry]) => {
        const cb = new THREE.Group();
        cb.position.set(sx, Y, sz); cb.rotation.y = ry;
        box(0.022, 0.34, 0.022, steelMat, 0, 0.17, 0, cb).castShadow = false;
        box(0.048, 0.030, 0.048, darkIron, 0, 0.015, 0, cb).castShadow = false;
        [0.6, -0.6].forEach(rot => {
            const arm = box(0.18, 0.028, 0.011, mat.plastic(0xffffff, 0.5), 0, 0.28, 0.014, cb);
            arm.rotation.z = rot; arm.castShadow = false;
        });
        const lamps = [];
        [-0.055, 0.055].forEach((lx, k) => {
            box(0.046, 0.046, 0.012, darkIron, lx, 0.20, 0.012, cb).castShadow = false;
            const m = mat.emissive(0xff2a3c, k === 0 ? 2.4 : 0.2);
            const l = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), m);
            l.position.set(lx, 0.20, 0.022); l.castShadow = false;
            cb.add(l); lamps.push(m);
        });
        crossbuckLeds.push(lamps);
        g.add(cb);
    });

    // ---- WHEEL / BOGIE TRUCK / COUPLER BUILDERS ----
    const addBogieTruck = (parent, centerZ) => {
        // Side frames + leaf-spring bolster + dual flanged wheelsets!
        for (const s of [-1, 1]) {
            box(0.014, 0.032, 0.145, darkIron, s * 0.106, 0.042, centerZ, parent).castShadow = false;
            box(0.018, 0.022, 0.032, brassMat, s * 0.108, 0.044, centerZ, parent).castShadow = false;
        }
        [centerZ - 0.052, centerZ + 0.052].forEach(z => {
            const axle = cyl(0.008, 0.008, 0.20, 8, steelMat, 0, 0.036, z, parent);
            axle.rotation.z = Math.PI / 2; axle.castShadow = false;
            [-0.094, 0.094].forEach(x => {
                const wGrp = new THREE.Group();
                wGrp.position.set(x, 0.036, z);
                const tire = cyl(0.036, 0.036, 0.016, 14, railMat, 0, 0, 0, wGrp);
                tire.rotation.z = Math.PI / 2; tire.castShadow = false;
                const flange = cyl(0.042, 0.042, 0.005, 14, railMat, x > 0 ? -0.007 : 0.007, 0, 0, wGrp);
                flange.rotation.z = Math.PI / 2; flange.castShadow = false;
                const hub = cyl(0.024, 0.024, 0.018, 10, crimsonMat, 0, 0, 0, wGrp);
                hub.rotation.z = Math.PI / 2; hub.castShadow = false;
                parent.add(wGrp);
                trainWheels.push(wGrp);
            });
        });
    };

    const addCoupler = (parent, zPos) => {
        box(0.026, 0.016, 0.050, couplerMat, 0, 0.064, zPos, parent).castShadow = false;
        box(0.044, 0.024, 0.020, couplerMat, 0, 0.064, zPos + Math.sign(zPos) * 0.024, parent).castShadow = false;
        // Curved brass brake air-hose arch tucked cleanly beside coupler
        const hose = ring(0.018, 0.0035, 8, copperMat, 0.024, 0.050, zPos, parent);
        hose.rotation.y = Math.PI / 2; hose.castShadow = false;
    };
    const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x4b1d12, roughness: 0.42, metalness: 0.08 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x6b1024, roughness: 0.65, metalness: 0.06 });

    // =========================================================================
    // 1. MASTERWORK 4-6-2 PACIFIC CYBER-STEAM LOCOMOTIVE (ZERO TEXT!)
    // =========================================================================
    const loco = new THREE.Group();
    // Heavy cast-iron chassis frame + red buffer beam + glowing cyan skirt accent
    box(0.215, 0.056, 0.74, darkIron, 0, 0.076, 0.01, loco).castShadow = false;
    box(0.244, 0.034, 0.032, crimsonMat, 0, 0.088, 0.372, loco).castShadow = false;
    box(0.236, 0.012, 0.68, mat.emissive(NEON.cyan, 1.5), 0, 0.106, 0, loco).castShadow = false;

    // Angled steel cowcatcher pilot plow (9 forged bars + bottom V-frame + front knuckle coupler)
    for (let ci = -4; ci <= 4; ci++) {
        const bar = box(0.009, 0.078, 0.013, steelMat, ci * 0.024, 0.055, 0.392 - Math.abs(ci) * 0.009, loco);
        bar.rotation.x = -0.54; bar.castShadow = false;
    }
    box(0.18, 0.012, 0.020, darkIron, 0, 0.026, 0.41, loco).castShadow = false;
    addCoupler(loco, 0.40);

    // Side running boards with white trim, polished brass handrails, air-brake reservoirs & twin steam cylinders!
    for (const s of [-1, 1]) {
        box(0.024, 0.010, 0.50, steelMat, s * 0.118, 0.122, 0.09, loco).castShadow = false;
        box(0.004, 0.010, 0.50, mat.emissive(0xfacc15, 1.0), s * 0.130, 0.122, 0.09, loco).castShadow = false;
        // Polished brass boiler handrail + 4 stanchions
        cyl(0.0045, 0.0045, 0.46, 6, brassMat, s * 0.116, 0.212, 0.11, loco).rotation.x = Math.PI / 2;
        [-0.08, 0.04, 0.16, 0.28].forEach(hz => {
            box(0.018, 0.006, 0.006, brassMat, s * 0.106, 0.212, hz, loco).castShadow = false;
        });
        // Copper steam delivery pipe & compressed-air tank tucked beneath running board
        cyl(0.007, 0.007, 0.40, 8, copperMat, s * 0.105, 0.145, 0.09, loco).rotation.x = Math.PI / 2;
        cyl(0.022, 0.022, 0.14, 10, steelMat, s * 0.114, 0.100, -0.02, loco).rotation.x = Math.PI / 2;
        // Heavy front steam cylinder housing + piston guide rod!
        const cylH = cyl(0.036, 0.036, 0.125, 14, darkIron, s * 0.120, 0.068, 0.285, loco);
        cylH.rotation.x = Math.PI / 2; cylH.castShadow = false;
        const cylCap = cyl(0.038, 0.038, 0.014, 14, brassMat, s * 0.120, 0.068, 0.348, loco);
        cylCap.rotation.x = Math.PI / 2; cylCap.castShadow = false;
    }

    // Heavy riveted cylindrical boiler (uses boilerTex!) + 4 polished brass bands + conical smokebox front!
    const boiler = cyl(0.096, 0.104, 0.46, 24, darkIron, 0, 0.205, 0.12, loco);
    boiler.rotation.x = Math.PI / 2; boiler.castShadow = false;
    [-0.06, 0.06, 0.18, 0.30].forEach((bz) => {
        ring(0.103, 0.0055, 22, brassMat, 0, 0.205, bz, loco).castShadow = false;
    });
    const smokeFront = cyl(0.088, 0.098, 0.030, 18, darkIron, 0, 0.205, 0.352, loco);
    smokeFront.rotation.x = Math.PI / 2; smokeFront.castShadow = false;
    const smokeHub = cyl(0.042, 0.056, 0.022, 16, darkIron, 0, 0.205, 0.370, loco);
    smokeHub.rotation.x = Math.PI / 2; smokeHub.castShadow = false;
    // Center smokebox badge + dual green brass classification marker lamps!
    cyl(0.022, 0.022, 0.008, 14, brassMat, 0, 0.205, 0.382, loco).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
        cyl(0.012, 0.012, 0.028, 10, brassMat, s * 0.082, 0.275, 0.345, loco).castShadow = false;
        sph(0.011, 8, mat.emissive(NEON.lime, 2.4), s * 0.082, 0.278, 0.358, loco).castShadow = false;
    }

    // Polished brass steam dome, sand dome, swinging brass bell in arched yoke, twin whistle chimes & flared smokestack!
    cyl(0.044, 0.052, 0.080, 16, brassMat, 0, 0.305, 0.01, loco).castShadow = false;
    sph(0.044, 14, brassMat, 0, 0.344, 0.01, loco).castShadow = false;
    // Twin brass steam whistle pipes right beside steam dome
    [-0.032, -0.050].forEach((wx, wi) => {
        cyl(0.006, 0.006, 0.058 + wi * 0.016, 8, brassMat, wx, 0.325, -0.04, loco).castShadow = false;
    });
    cyl(0.038, 0.045, 0.068, 14, mat.metal(0x1f2638, 0.32), 0, 0.300, 0.13, loco).castShadow = false;
    sph(0.038, 12, mat.metal(0x1f2638, 0.32), 0, 0.332, 0.13, loco).castShadow = false;
    // Brass bell in curved yoke
    for (const s of [-1, 1]) box(0.007, 0.046, 0.007, steelMat, s * 0.022, 0.315, 0.215, loco).castShadow = false;
    cyl(0.011, 0.022, 0.028, 14, brassMat, 0, 0.316, 0.215, loco).castShadow = false;
    // Tall flared diamond smokestack with brass crown
    cyl(0.046, 0.028, 0.145, 16, darkIron, 0, 0.342, 0.295, loco).castShadow = false;
    ring(0.048, 0.008, 16, brassMat, 0, 0.414, 0.295, loco).rotation.x = Math.PI / 2;

    // Bright brass headlamp housing + glowing glass lens + volumetric warm headlamp beam cone!
    const lampH = cyl(0.036, 0.038, 0.048, 14, brassMat, 0, 0.285, 0.365, loco);
    lampH.rotation.x = Math.PI / 2; lampH.castShadow = false;
    sph(0.030, 12, mat.emissive(0xfff6d6, 3.2), 0, 0.285, 0.388, loco).castShadow = false;
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2c2, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
    const headBeam = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 16, 1, true), beamMat);
    headBeam.rotation.x = -Math.PI / 2; headBeam.position.set(0, 0.285, 0.75); headBeam.castShadow = false;
    loco.add(headBeam);

    // Detailed Engineer Cab with overhanging pitched roof, framed warm windows, glowing firebox, & Art-Deco paw plates!
    box(0.228, 0.235, 0.25, navyMat, 0, 0.225, -0.21, loco).castShadow = false;
    box(0.268, 0.022, 0.30, crimsonMat, 0, 0.352, -0.215, loco).castShadow = false;
    box(0.272, 0.008, 0.304, brassMat, 0, 0.364, -0.215, loco).castShadow = false;
    // Glowing orange firebox grate tucked under the cab!
    box(0.15, 0.042, 0.12, mat.emissive(0xff4d00, 2.4), 0, 0.105, -0.20, loco).castShadow = false;
    // Twin framed glowing cab windows on each side
    for (const s of [-1, 1]) {
        [-0.15, -0.25].forEach(wz => {
            box(0.008, 0.088, 0.078, brassMat, s * 0.115, 0.262, wz, loco).castShadow = false;
            box(0.010, 0.072, 0.062, mat.emissive(NEON.warm, 2.1), s * 0.116, 0.262, wz, loco).castShadow = false;
        });
    }
    // Crimson & brass hexagonal compass-star cab emblem plate (distinct from tender, zero text, no paw!)
    const cabCrestTex = makeCabEmblemTex(256, 96);
    const cabCrestMat = new THREE.MeshBasicMaterial({ map: cabCrestTex });
    for (const s of [-1, 1]) {
        const np = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.046), cabCrestMat);
        np.position.set(s * 0.117, 0.165, -0.21);
        np.rotation.y = s * Math.PI / 2;
        loco.add(np);
    }

    // Large Crimson-Spoked Driving Wheels (3 pairs) + Leading Pilot Wheels + Animated Side Connecting Rods!
    [-0.10, 0.04, 0.18].forEach((wz) => {
        for (const s of [-1, 1]) {
            const dw = new THREE.Group();
            dw.position.set(s * 0.096, 0.056, wz);
            const tire = cyl(0.056, 0.056, 0.018, 18, railMat, 0, 0, 0, dw);
            tire.rotation.z = Math.PI / 2; tire.castShadow = false;
            const hub = cyl(0.044, 0.044, 0.020, 14, crimsonMat, 0, 0, 0, dw);
            hub.rotation.z = Math.PI / 2; hub.castShadow = false;
            const cw = box(0.022, 0.040, 0.014, brassMat, 0, -0.018, 0, dw); // counterweight
            cw.castShadow = false;
            loco.add(dw);
            trainWheels.push(dw);
        }
    });
    // Small front leading truck & rear trailing truck wheels
    [0.31, -0.26].forEach((wz) => {
        for (const s of [-1, 1]) {
            const pw = new THREE.Group();
            pw.position.set(s * 0.095, 0.034, wz);
            cyl(0.032, 0.032, 0.016, 12, railMat, 0, 0, 0, pw).rotation.z = Math.PI / 2;
            cyl(0.020, 0.020, 0.018, 10, crimsonMat, 0, 0, 0, pw).rotation.z = Math.PI / 2;
            loco.add(pw);
            trainWheels.push(pw);
        }
    });
    // Animated oscillating steel side connecting rods (driven in updateTrain!)
    for (const s of [-1, 1]) {
        const rodGrp = new THREE.Group();
        rodGrp.position.set(s * 0.114, 0.056, 0.04);
        box(0.009, 0.016, 0.34, railMat, 0, 0, 0, rodGrp).castShadow = false;
        [-0.14, 0, 0.14].forEach(pz => {
            cyl(0.011, 0.011, 0.014, 8, brassMat, 0, 0, pz, rodGrp).rotation.z = Math.PI / 2;
        });
        loco.add(rodGrp);
        trainRods.push({ obj: rodGrp, baseY: 0.056, baseZ: 0.04, phaseOff: s < 0 ? 0 : Math.PI * 0.5 });
    }
    addCoupler(loco, -0.375);
    g.add(loco); trainLoco = loco;

    // =========================================================================
    // 2. ORNATE VICTORIAN COAL & PLASMA-CRYSTAL TENDER (ZERO TEXT!)
    // =========================================================================
    const tender = new THREE.Group();
    box(0.228, 0.048, 0.54, darkIron, 0, 0.072, 0, tender).castShadow = false;
    box(0.220, 0.165, 0.48, navyMat, 0, 0.175, -0.01, tender).castShadow = false;
    // Vintage flared mahogany & brass bunker coping rim!
    box(0.244, 0.018, 0.506, mahoganyMat, 0, 0.258, -0.01, tender).castShadow = false;
    box(0.248, 0.007, 0.510, brassMat, 0, 0.269, -0.01, tender).castShadow = false;
    box(0.236, 0.009, 0.485, mat.emissive(NEON.cyan, 1.3), 0, 0.110, -0.01, tender).castShadow = false;
    // Grand Pacific Art-Deco chevron tender side livery panel (distinct from cab, zero text, no paw!)
    const tendTex = makeTenderLiveryTex(512, 128);
    const tendMat = new THREE.MeshBasicMaterial({ map: tendTex });
    for (const s of [-1, 1]) {
        const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.11), tendMat);
        tp.position.set(s * 0.112, 0.178, -0.01);
        tp.rotation.y = s * Math.PI / 2;
        tender.add(tp);
        cyl(0.0038, 0.0038, 0.15, 6, brassMat, s * 0.104, 0.178, -0.256, tender).castShadow = false;
    }
    // Heaped anthracite coal mound + glowing faceted Cyan & Magenta Cyber-Crystal energy shards!
    for (let ci = 0; ci < 12; ci++) {
        const cx = ((ci * 37) % 10 - 4.5) * 0.014;
        const cz = -0.15 + (ci / 11) * 0.30;
        const isShard = ci % 3 === 0;
        if (isShard) {
            const sh = cyl(0.004, 0.018, 0.056, 6, mat.emissive(ci % 2 ? NEON.cyan : NEON.pink, 2.3),
                cx, 0.285 + Math.sin((ci / 11) * Math.PI) * 0.022, cz, tender);
            sh.rotation.z = (ci % 4 - 1.5) * 0.22; sh.rotation.x = 0.15; sh.castShadow = false;
        } else {
            sph(0.032 + (ci % 3) * 0.007, 7, mat.plastic(0x16181f, 0.92),
                cx, 0.268 + Math.sin((ci / 11) * Math.PI) * 0.024, cz, tender).castShadow = false;
        }
    }
    // Brass hinged water hatch + rear hooded oil lantern + rear brass ladder!
    cyl(0.030, 0.030, 0.018, 12, brassMat, 0, 0.272, -0.205, tender).castShadow = false;
    ring(0.015, 0.003, 10, copperMat, 0, 0.284, -0.205, tender).rotation.x = Math.PI / 2;
    box(0.032, 0.038, 0.026, brassMat, 0, 0.222, -0.258, tender).castShadow = false;
    sph(0.015, 8, mat.emissive(0xfff5d6, 2.4), 0, 0.222, -0.272, tender).castShadow = false;
    for (let r = 0; r < 4; r++) {
        box(0.048, 0.005, 0.005, brassMat, -0.068, 0.105 + r * 0.040, -0.254, tender).castShadow = false;
    }
    addCoupler(tender, 0.285); addCoupler(tender, -0.285);
    addBogieTruck(tender, 0.16); addBogieTruck(tender, -0.16);
    g.add(tender);

    // =========================================================================
    // 3. 1890s GRAND PULLMAN CLERESTORY PALACE OBSERVATION COACH (ZERO TEXT!)
    // =========================================================================
    const coach = new THREE.Group();
    box(0.228, 0.042, 0.64, darkIron, 0, 0.070, 0, coach).castShadow = false;
    box(0.222, 0.195, 0.54, navyMat, 0, 0.185, 0, coach).castShadow = false;
    // Mahogany Pullman belt rail + brass & neon cyan pinstripes
    box(0.230, 0.016, 0.546, mahoganyMat, 0, 0.125, 0, coach).castShadow = false;
    box(0.232, 0.007, 0.548, brassMat, 0, 0.135, 0, coach).castShadow = false;
    box(0.230, 0.009, 0.548, mat.emissive(NEON.cyan, 1.35), 0, 0.275, 0, coach).castShadow = false;
    // Double-decked Victorian clerestory roof with tiny glowing transom lights along BOTH sides!
    const coachRoof = cyl(0.114, 0.114, 0.60, 16, mahoganyMat, 0, 0.275, 0, coach, 0, Math.PI);
    coachRoof.rotation.x = Math.PI / 2; coachRoof.scale.set(1.0, 1.0, 0.36); coachRoof.castShadow = false;
    box(0.140, 0.022, 0.52, crimsonMat, 0, 0.312, 0, coach).castShadow = false;
    box(0.144, 0.010, 0.50, mat.emissive(0xffbe55, 1.45), 0, 0.312, 0, coach).castShadow = false;
    // 5 Warm Glowing Framed Palladian Windows per side with brass mullions!
    for (const s of [-1, 1]) {
        for (let wi = -2; wi <= 2; wi++) {
            box(0.008, 0.084, 0.076, brassMat, s * 0.112, 0.198, wi * 0.100, coach).castShadow = false;
            box(0.010, 0.068, 0.062, mat.emissive(0xffd27d, 2.0), s * 0.113, 0.198, wi * 0.100, coach).castShadow = false;
            box(0.012, 0.005, 0.064, mahoganyMat, s * 0.114, 0.214, wi * 0.100, coach).castShadow = false;
        }
        // Ornate open wrought-iron & brass end vestibule balconies + hanging brass coach lanterns!
        [-0.295, 0.295].forEach(vz => {
            cyl(0.0045, 0.0045, 0.145, 6, brassMat, s * 0.098, 0.155, vz, coach).castShadow = false;
            sph(0.008, 6, mat.emissive(0xffe49a, 2.2), s * 0.098, 0.232, vz, coach).castShadow = false;
        });
    }
    // Iconic Ornate Brass-Ribbed Glass Palace Observatory Cupola with velvet seats & mini holo-lantern!
    const domeGlass = new THREE.MeshStandardMaterial({
        color: 0x99f2ff, emissive: 0x00a8cc, emissiveIntensity: 0.48, transparent: true, opacity: 0.50, roughness: 0.10, metalness: 0.22
    });
    box(0.186, 0.086, 0.26, domeGlass, 0, 0.348, 0, coach).castShadow = false;
    box(0.200, 0.016, 0.28, mahoganyMat, 0, 0.396, 0, coach).castShadow = false;
    box(0.204, 0.007, 0.284, brassMat, 0, 0.406, 0, coach).castShadow = false;
    // Decorative brass observatory spire finial
    cyl(0.004, 0.012, 0.046, 8, brassMat, 0, 0.432, 0, coach).castShadow = false;
    sph(0.009, 8, mat.emissive(NEON.cyan, 2.4), 0, 0.456, 0, coach).castShadow = false;
    [-0.08, 0, 0.08].forEach(dz => {
        box(0.192, 0.088, 0.010, brassMat, 0, 0.348, dz, coach).castShadow = false;
        box(0.125, 0.036, 0.040, velvetMat, 0, 0.320, dz, coach).castShadow = false;
    });
    // Tiny glowing cyan parlor chandelier orb inside the observatory dome
    sph(0.015, 8, mat.emissive(NEON.cyan, 2.2), 0, 0.372, 0, coach).castShadow = false;
    addCoupler(coach, 0.335); addCoupler(coach, -0.335);
    addBogieTruck(coach, 0.20); addBogieTruck(coach, -0.20);
    g.add(coach);

    // =========================================================================
    // 4. VICTORIAN TIMBER & BRASS CYBER-CARGO FLATCAR (ZERO TEXT!)
    // =========================================================================
    const flat = new THREE.Group();
    box(0.232, 0.044, 0.58, steelMat, 0, 0.072, 0, flat).castShadow = false;
    box(0.228, 0.009, 0.56, deckWoodMat, 0, 0.098, 0, flat).castShadow = false;
    for (const s of [-1, 1]) {
        [-0.22, -0.07, 0.08, 0.23].forEach(pz => {
            box(0.012, 0.024, 0.020, darkIron, s * 0.118, 0.076, pz, flat).castShadow = false;
            box(0.014, 0.008, 0.022, brassMat, s * 0.118, 0.092, pz, flat).castShadow = false;
        });
    }
    box(0.242, 0.015, 0.032, mat.emissive(0xfacc15, 1.3), 0, 0.074, 0.275, flat).castShadow = false;
    box(0.242, 0.015, 0.032, mat.emissive(0xfacc15, 1.3), 0, 0.074, -0.275, flat).castShadow = false;
    // Front cargo: "Cryo-Babbage" Brass & Louvered-Steel Vault with twin Tesla-coil glass capacitors!
    box(0.184, 0.160, 0.23, vaultMat, 0, 0.176, 0.115, flat).castShadow = false;
    box(0.192, 0.016, 0.205, mat.emissive(NEON.cyan, 1.95), 0, 0.196, 0.115, flat).castShadow = false;
    box(0.188, 0.012, 0.234, brassMat, 0, 0.258, 0.115, flat).castShadow = false;
    [-0.048, 0.048].forEach(tx => {
        cyl(0.020, 0.024, 0.068, 10, copperMat, tx, 0.296, 0.115, flat).castShadow = false;
        ring(0.026, 0.004, 12, mat.emissive(NEON.cyan, 2.4), tx, 0.305, 0.115, flat).rotation.x = Math.PI / 2;
        sph(0.014, 8, brassMat, tx, 0.335, 0.115, flat).castShadow = false;
    });
    [0.048, 0.180].forEach(sz => {
        box(0.196, 0.172, 0.015, mat.plastic(0x9a5b1e, 0.55), 0, 0.177, sz, flat).castShadow = false;
        box(0.036, 0.018, 0.024, brassMat, 0, 0.268, sz, flat).castShadow = false;
    });
    // Rear cargo: Giant Brass-Flanged Fiber-Optic Conduit Spool + antique brass-bound tool chest!
    const spool = cyl(0.068, 0.068, 0.112, 18, mat.emissive(NEON.cyan, 1.25), 0, 0.172, -0.145, flat);
    spool.rotation.z = Math.PI / 2; spool.castShadow = false;
    ring(0.072, 0.006, 18, mat.emissive(NEON.warm, 1.7), 0, 0.172, -0.145, flat).rotation.y = Math.PI / 2;
    for (const s of [-1, 1]) {
        const fl = cyl(0.088, 0.088, 0.014, 20, mahoganyMat, s * 0.062, 0.172, -0.145, flat);
        fl.rotation.z = Math.PI / 2; fl.castShadow = false;
        ring(0.088, 0.004, 20, brassMat, s * 0.068, 0.172, -0.145, flat).rotation.y = Math.PI / 2;
        box(0.15, 0.022, 0.026, mahoganyMat, 0, 0.108, -0.145 + s * 0.072, flat).castShadow = false;
    }
    addCoupler(flat, 0.305); addCoupler(flat, -0.305);
    addBogieTruck(flat, 0.19); addBogieTruck(flat, -0.19);
    g.add(flat);

    // =========================================================================
    // 5. CYBERCRITTERS EXPRESS BOXCAR (1024x384 high-res livery + real paw logo + roofwalk + ladders)
    // =========================================================================
    const boxcar = new THREE.Group();
    const bcCv = document.createElement('canvas'); bcCv.width = 1024; bcCv.height = 384;
    const bx = bcCv.getContext('2d');
    const drawBoxcarSide = (pawImg) => {
        const bcBg = bx.createLinearGradient(0, 0, 0, 384);
        bcBg.addColorStop(0, '#0f0726'); bcBg.addColorStop(0.5, '#1d1042'); bcBg.addColorStop(1, '#0c061d');
        bx.fillStyle = bcBg; bx.fillRect(0, 0, 1024, 384);

        // Corrugated steel side ribs with specular highlights + riveted top/bottom sill plates
        for (let rx = 28; rx < 996; rx += 38) {
            bx.fillStyle = 'rgba(255,255,255,0.055)'; bx.fillRect(rx, 20, 8, 344);
            bx.fillStyle = 'rgba(0,0,0,0.28)'; bx.fillRect(rx + 8, 20, 4, 344);
            bx.fillStyle = 'rgba(0,243,255,0.03)'; bx.fillRect(rx + 12, 20, 2, 344);
        }
        // Subtle top-to-bottom weathered sheen
        const sheen = bx.createLinearGradient(0, 0, 0, 384);
        sheen.addColorStop(0.0, 'rgba(255,255,255,0.08)');
        sheen.addColorStop(0.48, 'rgba(0,0,0,0)');
        sheen.addColorStop(1.0, 'rgba(0,0,0,0.22)');
        bx.fillStyle = sheen; bx.fillRect(0, 0, 1024, 384);
        for (let rv = 26; rv < 1000; rv += 24) {
            [32, 352].forEach(ry => {
                bx.fillStyle = 'rgba(0,0,0,0.45)';
                bx.beginPath(); bx.arc(rv + 1, ry + 1, 2.8, 0, Math.PI * 2); bx.fill();
                bx.fillStyle = 'rgba(200,232,255,0.42)';
                bx.beginPath(); bx.arc(rv, ry, 2.2, 0, Math.PI * 2); bx.fill();
            });
        }
        // Double neon perimeter frame + corner safety reflectors
        bx.strokeStyle = '#00f3ff'; bx.lineWidth = 8; bx.strokeRect(14, 14, 996, 356);
        bx.strokeStyle = '#ff00a0'; bx.lineWidth = 3; bx.strokeRect(26, 26, 972, 332);
        [[30, 30], [964, 30], [30, 342], [964, 342]].forEach(([rx, ry]) => {
            bx.fillStyle = '#fde047'; bx.fillRect(rx, ry, 30, 12);
        });

        // Sliding steel cargo door on the RIGHT edge + top/bottom guide rails
        bx.fillStyle = 'rgba(10,14,28,0.52)'; bx.fillRect(904, 34, 86, 316);
        bx.strokeStyle = '#64748b'; bx.lineWidth = 4; bx.strokeRect(904, 34, 86, 316);
        bx.fillStyle = '#475569'; bx.fillRect(884, 32, 112, 8); bx.fillRect(884, 344, 112, 8);
        bx.fillStyle = '#cbd5e1'; bx.fillRect(944, 162, 10, 78);
        bx.fillStyle = '#64748b'; bx.fillRect(940, 168, 4, 66);

        // Glowing hexagonal crest on the left housing the real CyberCritters paw logo
        const cx = 178, cy = 192, cr = 112;
        const glow = bx.createRadialGradient(cx, cy, 24, cx, cy, cr + 26);
        glow.addColorStop(0, 'rgba(0,243,255,0.34)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
        bx.fillStyle = glow; bx.beginPath(); bx.arc(cx, cy, cr + 26, 0, Math.PI * 2); bx.fill();
        bx.save();
        bx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = Math.PI / 3 * i - Math.PI / 6;
            const px = cx + Math.cos(a) * cr, py = cy + Math.sin(a) * cr;
            if (i === 0) bx.moveTo(px, py); else bx.lineTo(px, py);
        }
        bx.closePath();
        bx.fillStyle = 'rgba(9,6,26,0.92)'; bx.fill();
        bx.strokeStyle = '#00f3ff'; bx.lineWidth = 5; bx.stroke();
        bx.restore();

        if (pawImg) {
            bx.drawImage(pawImg, cx - 86, cy - 86, 172, 172);
        } else {
            bx.fillStyle = '#00f3ff';
            bx.beginPath(); bx.arc(cx, cy + 20, 34, 0, Math.PI * 2); bx.fill();
            [[cx - 38, cy - 32], [cx - 14, cy - 52], [cx + 14, cy - 52], [cx + 38, cy - 32]].forEach(([px, py]) => {
                bx.beginPath(); bx.arc(px, py, 14, 0, Math.PI * 2); bx.fill();
            });
        }

        // Ultra-clean boxcar logo typography (the ONLY car on the train with text!)
        bx.textAlign = 'center';
        bx.fillStyle = '#39ff14'; bx.font = 'bold 78px monospace'; bx.fillText('CYBERCRITTERS', 600, 178);
        bx.fillStyle = '#00f3ff'; bx.font = 'bold 36px monospace'; bx.fillText('SECURE YOUR PAW!', 600, 246);
    };
    drawBoxcarSide(null);
    const boxTex = new THREE.CanvasTexture(bcCv); boxTex.colorSpace = THREE.SRGBColorSpace; boxTex.anisotropy = 4;
    const pawLogoImg = new Image();
    pawLogoImg.onload = () => { drawBoxcarSide(pawLogoImg); boxTex.needsUpdate = true; };
    pawLogoImg.src = 'images/cyber-paw-logo.png';
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.228, 0.60), [
        new THREE.MeshBasicMaterial({ map: boxTex }), new THREE.MeshBasicMaterial({ map: boxTex }),
        mat.plastic(0x1c1c26, 0.45), mat.plastic(0x1c1c26, 0.45),
        mat.plastic(0x1c1c26, 0.45), mat.plastic(0x1c1c26, 0.45)
    ]);
    body.position.y = 0.19; body.castShadow = false; boxcar.add(body);
    box(0.228, 0.009, 0.62, deckWoodMat, 0, 0.308, 0, boxcar).castShadow = false;
    box(0.082, 0.012, 0.63, mahoganyMat, 0, 0.316, 0, boxcar).castShadow = false;
    [-0.17, 0.17].forEach(vz => {
        cyl(0.044, 0.050, 0.026, 12, brassMat, 0, 0.332, vz, boxcar).castShadow = false;
        ring(0.046, 0.005, 14, mat.emissive(NEON.cyan, 1.7), 0, 0.346, vz, boxcar).rotation.x = Math.PI / 2;
        sph(0.016, 8, copperMat, 0, 0.352, vz, boxcar).castShadow = false;
    });
    for (const s of [-1, 1]) {
        box(0.010, 0.012, 0.30, brassMat, s * 0.118, 0.298, 0, boxcar).castShadow = false;
        box(0.010, 0.012, 0.30, brassMat, s * 0.118, 0.088, 0, boxcar).castShadow = false;
        for (let r = 0; r < 5; r++) box(0.052, 0.006, 0.006, brassMat, 0.068, 0.105 + r * 0.044, s * 0.306, boxcar).castShadow = false;
        [-0.026, 0.026].forEach(lx => cyl(0.003, 0.003, 0.21, 5, brassMat, 0.068 + lx, 0.195, s * 0.306, boxcar).castShadow = false);
    }
    box(0.238, 0.012, 0.56, mat.emissive(NEON.pink, 1.1), 0, 0.084, 0, boxcar).castShadow = false;
    addCoupler(boxcar, 0.315); addCoupler(boxcar, -0.315);
    addBogieTruck(boxcar, 0.20); addBogieTruck(boxcar, -0.20);
    g.add(boxcar);

    // =========================================================================
    // 6. 1890s GRAND CRIMSON CUPOLA OBSERVATION CABOOSE (ZERO TEXT!)
    // =========================================================================
    const caboose = new THREE.Group();
    const darkRed = mahoganyMat;
    box(0.232, 0.032, 0.58, darkIron, 0, 0.074, 0, caboose).castShadow = false;
    box(0.226, 0.195, 0.44, crimsonMat, 0, 0.180, 0.01, caboose).castShadow = false;
    box(0.254, 0.016, 0.53, darkRed, 0, 0.284, 0.01, caboose).castShadow = false;
    box(0.258, 0.007, 0.534, brassMat, 0, 0.294, 0.01, caboose).castShadow = false;
    box(0.196, 0.108, 0.22, crimsonMat, 0, 0.338, 0.01, caboose).castShadow = false;
    box(0.226, 0.016, 0.252, darkRed, 0, 0.398, 0.01, caboose).castShadow = false;
    box(0.230, 0.006, 0.256, brassMat, 0, 0.408, 0.01, caboose).castShadow = false;
    // Copper stove chimney with spark cap + brass weathervane lightning finial!
    cyl(0.013, 0.015, 0.095, 10, copperMat, 0.062, 0.332, 0.155, caboose).castShadow = false;
    cyl(0.024, 0.012, 0.016, 10, brassMat, 0.062, 0.382, 0.155, caboose).castShadow = false;
    cyl(0.0035, 0.008, 0.042, 8, brassMat, 0, 0.430, 0.01, caboose).castShadow = false;
    sph(0.008, 8, mat.emissive(NEON.pink, 2.2), 0, 0.452, 0.01, caboose).castShadow = false;
    // Gold pinstripe, roof grab rails & framed glowing main/cupola windows with brass mullions
    box(0.232, 0.010, 0.445, brassMat, 0, 0.125, 0.01, caboose).castShadow = false;
    box(0.230, 0.007, 0.445, mat.emissive(NEON.cyan, 1.15), 0, 0.102, 0.01, caboose).castShadow = false;
    for (const s of [-1, 1]) {
        cyl(0.0035, 0.0035, 0.46, 6, brassMat, s * 0.106, 0.304, 0.01, caboose).rotation.x = Math.PI / 2;
        cyl(0.0035, 0.0035, 0.20, 6, brassMat, s * 0.090, 0.415, 0.01, caboose).rotation.x = Math.PI / 2;
        [-0.09, 0.11].forEach(wz => {
            box(0.008, 0.078, 0.088, brassMat, s * 0.114, 0.198, wz, caboose).castShadow = false;
            box(0.010, 0.064, 0.074, mat.emissive(NEON.warm, 1.9), s * 0.115, 0.198, wz, caboose).castShadow = false;
            box(0.012, 0.064, 0.005, brassMat, s * 0.116, 0.198, wz, caboose).castShadow = false;
        });
    }
    box(0.206, 0.052, 0.148, mat.emissive(NEON.warm, 1.8), 0, 0.338, 0.01, caboose).castShadow = false;
    // Wrap-around Victorian brass observation porch railing, spoked brake wheel, emerald markers & faceted ruby tail!
    for (const s of [-1, 1]) {
        cyl(0.0055, 0.0055, 0.115, 6, brassMat, s * 0.098, 0.135, -0.272, caboose).castShadow = false;
        cyl(0.004, 0.004, 0.058, 6, brassMat, s * 0.098, 0.188, -0.242, caboose).rotation.x = Math.PI / 2;
        cyl(0.012, 0.012, 0.022, 8, brassMat, s * 0.105, 0.285, -0.225, caboose).castShadow = false;
        sph(0.014, 8, mat.emissive(NEON.lime, 2.3), s * 0.105, 0.296, -0.225, caboose).castShadow = false;
        // Rear wooden porch step treads
        box(0.030, 0.005, 0.022, mahoganyMat, s * 0.100, 0.060, -0.270, caboose).castShadow = false;
    }
    box(0.206, 0.008, 0.008, brassMat, 0, 0.188, -0.272, caboose).castShadow = false;
    ring(0.024, 0.004, 14, brassMat, -0.055, 0.188, -0.268, caboose).castShadow = false;
    sph(0.028, 10, mat.emissive(0xff2a3c, 3.2), 0, 0.188, -0.290, caboose).castShadow = false;
    addCoupler(caboose, 0.305);
    addBogieTruck(caboose, 0.17); addBogieTruck(caboose, -0.17);
    g.add(caboose);

    // 6-car express consist spaced evenly around the track loop so couplings stay tight!
    trainCars = [
        { obj: loco,    off:  0.000 },
        { obj: tender,  off: -0.028 },
        { obj: coach,   off: -0.056 },
        { obj: flat,    off: -0.084 },
        { obj: boxcar,  off: -0.112 },
        { obj: caboose, off: -0.139 }
    ];

    // --- richer 18-puff billowing steam plume from the smokestack
    const puffGeo = new THREE.SphereGeometry(0.048, 8, 8);
    for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? 0xf2faff : 0xd8ecff, transparent: true, opacity: 0, depthWrite: false }));
        m.castShadow = false;
        g.add(m);
        steamPuffs.push({ mesh: m, life: i / 18, driftX: ((i % 5) - 2) * 0.018, driftZ: (((i * 3) % 5) - 2) * 0.018 });
    }

    placeTrain();
    interactive(g, '\u{1F682} PACKET EXPRESS CC-2099 • CLICK FOR THE WHISTLE', blowTrainWhistle, NEON.yellow);
    return g;
}

/* Seats every car on the rails for the current trainU. Called at build time
   too, so the first rendered frame already has the train on its track. */
function placeTrain() {
    if (!trackPath) return;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < trainCars.length; i++) {
        const car = trainCars[i];
        const u = (trainU + car.off + 1) % 1;
        const p = trackPath.getPointAt(u, tmp);
        const tan = trackPath.getTangentAt(u);
        car.obj.position.set(p.x, TRACK.y + 0.024, p.z);
        car.obj.rotation.y = Math.atan2(tan.x, tan.z);
    }
}

function blowTrainWhistle() {
    trainBoost = 1.6;
    if (window.playSfx) { window.playSfx('whistle'); }
    if (window.claimTrainWhistle) { window.claimTrainWhistle(); }
}

function syncTrainCabHud() {
    const mphEl = document.getElementById('trainCabMph');
    const modeEl = document.getElementById('trainCabMode');
    const brakeBtn = document.getElementById('trainBrakeBtn');
    const liveMph = Math.round((trainCurSpeed / TRAIN_SPEEDS.hyper) * 110);
    if (mphEl) mphEl.textContent = String(liveMph).padStart(3, '0') + ' MPH';
    if (modeEl) {
        const tag = (!trainRunning || trainSpeedMode === 'stop') ? 'BRAKED'
            : (trainBoost > 0.1 ? 'WHISTLE SURGE!' : trainSpeedMode.toUpperCase());
        modeEl.textContent = tag;
    }
    if (brakeBtn) {
        const stopped = !trainRunning || trainSpeedMode === 'stop';
        brakeBtn.classList.toggle('cam-preset-active', stopped);
    }
}

let lastTrainHudSync = 0;
const steamWorld = new THREE.Vector3();
function updateTrain(t, dt) {
    if (!trackPath) return;

    const targetSpd = trainRunning ? (TRAIN_SPEEDS[trainSpeedMode] || 0) : 0;
    trainBoost = Math.max(0, trainBoost - dt);
    const goal = targetSpd * (trainBoost > 0 ? 1.55 : 1);
    const accelRate = goal < trainCurSpeed ? 3.2 : 2.1;
    trainCurSpeed += (goal - trainCurSpeed) * Math.min(1, dt * accelRate);
    if (goal === 0 && trainCurSpeed < 0.0005) trainCurSpeed = 0;

    if (trainCurSpeed > 0) {
        trainU = (trainU + dt * trainCurSpeed) % 1;
        const dAng = dt * trainCurSpeed * 150;
        trainPhase += dAng;
        for (let i = 0; i < trainWheels.length; i++) {
            trainWheels[i].rotation.x += dAng;
        }
        // Authentic circular crank-pin oscillation on locomotive side connecting rods!
        for (let i = 0; i < trainRods.length; i++) {
            const r = trainRods[i];
            const a = trainPhase + r.phaseOff;
            r.obj.position.y = r.baseY + Math.sin(a) * 0.018;
            r.obj.position.z = r.baseZ + Math.cos(a) * 0.018;
        }
    }
    placeTrain();
    if (cameraMode === 'train' && t - lastTrainHudSync > 0.12) {
        lastTrainHudSync = t;
        syncTrainCabHud();
    }

    // Billowing steam plume from the flared smokestack
    if (trainLoco) {
        steamWorld.set(0, 0.43, 0.295).applyMatrix4(trainLoco.matrixWorld);
        for (let i = 0; i < steamPuffs.length; i++) {
            const p = steamPuffs[i];
            p.life += dt * (trainRunning ? (trainBoost > 0.1 ? 1.35 : 0.88) : 0.32);
            if (p.life >= 1) {
                p.life = 0;
                p.mesh.position.copy(steamWorld);
            } else {
                p.mesh.position.y += dt * 0.26;
                p.mesh.position.x += dt * p.driftX;
                p.mesh.position.z += dt * p.driftZ;
                p.mesh.scale.setScalar(0.55 + p.life * 2.35);
                p.mesh.material.opacity = (1 - p.life) * (trainBoost > 0.1 ? 0.56 : 0.42);
            }
        }
    }

    const blink = Math.floor(t * 3.2) % 2 === 0;
    for (let i = 0; i < crossbuckLeds.length; i++) {
        crossbuckLeds[i][0].emissiveIntensity = blink ? 2.4 : 0.15;
        crossbuckLeds[i][1].emissiveIntensity = blink ? 0.15 : 2.4;
    }
}

/* ---------------------------------------------------------------
   CYBERBALL 2099 - the physical table

   Stands beside the arcade cabinet against the left wall, forming one
   small arcade corner:

     arcade cabinet   x -3.70..-2.66,  z 2.33..3.26
     Cyberball        x -3.51..-2.79,  z 3.54..4.86   (0.28m gap)

   The bay is bounded by the wall at x -3.81 and the floor plant at
   x -2.40, so the 0.72 x 1.32m cabinet runs its long axis along z and
   keeps 0.30m off the wall and 0.39m off the plant.

   Clicking it launches the pinball table DIRECTLY - never the arcade
   menu. The arcade cabinet next to it still opens the full game list.
   --------------------------------------------------------------- */
let pinballGlassMat = null, pinballScoreTex = null, pinballScoreCv = null;
let pinballTick = -1;

function buildPinball() {
    /* Spaced cleanly along the left arcade wall with generous walkway clearance. */
    const g = group('pinball', -2.90, 0, 4.65);
    g.rotation.y = 1.891;   // 108.4 deg - identical heading to the arcade

    const cab = mat.plastic(0x110824, 0.34);
    const chrome = mat.metal(0xe6effc, 0.14);
    const darkMetal = mat.metal(0x1a1f2d, 0.34);
    const rubberMat = mat.rubber(0x111218);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcc44, roughness: 0.22, metalness: 0.90, emissive: 0xff8800, emissiveIntensity: 0.34 });
    const acrylicCyan = new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x00a8cc, emissiveIntensity: 0.45, transparent: true, opacity: 0.52, roughness: 0.14 });
    const acrylicPink = new THREE.MeshStandardMaterial({ color: 0xff40b0, emissive: 0xd9007e, emissiveIntensity: 0.45, transparent: true, opacity: 0.52, roughness: 0.14 });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x8fb4d8, roughness: 0.10, metalness: 0.92 });

    // ---- 1. TAPERED CHROME LEGS, LEVELING FEET, BOLT PLATES & HEX RIVETS ----
    [[-0.31, -0.56], [0.31, -0.56], [-0.31, 0.56], [0.31, 0.56]].forEach(([lx, lz]) => {
        cyl(0.025, 0.018, 0.72, 16, chrome, lx, 0.38, lz, g);
        cyl(0.010, 0.010, 0.04, 10, darkMetal, lx, 0.024, lz, g).castShadow = false;
        cyl(0.030, 0.034, 0.018, 14, rubberMat, lx, 0.009, lz, g);
        box(0.068, 0.135, 0.068, chrome, lx, 0.74, lz, g).castShadow = false;
        box(0.072, 0.018, 0.072, goldMat, lx, 0.812, lz, g).castShadow = false;
        // Twin hex bolt heads per leg plate
        [0.71, 0.77].forEach((by) => {
            cyl(0.007, 0.007, 0.008, 6, darkMetal, lx + (lx > 0 ? 0.036 : -0.036), by, lz, g).rotation.z = Math.PI / 2;
        });
    });

    // ---- 2. HOLLOW RECESSED CABINET TROUGH (zero Z-fighting or playfield clipping!) ----
    // Lower base hull (y 0.72..0.90) + left/right side walls (y 0.72..1.055) + front/rear walls
    box(0.70, 0.18, 1.32, cab, 0, 0.81, 0, g);
    box(0.70, 0.15, 0.24, cab, 0, 0.975, -0.54, g);  // rear deck supporting backbox
    box(0.70, 0.14, 0.055, cab, 0, 0.97, 0.635, g);  // front wall beneath lockbar
    for (const s of [-1, 1]) {
        box(0.042, 0.175, 1.32, cab, s * 0.329, 0.975, 0, g);
        // Reflective inner stainless mirror blades lining the interior playfield walls
        box(0.006, 0.145, 1.04, mirrorMat, s * 0.305, 0.985, 0.10, g).castShadow = false;
    }

    // Side cabinet CyberCritters art decals + sloped brushed chrome siderails + flipper buttons!
    const sideCv = document.createElement('canvas'); sideCv.width = 768; sideCv.height = 192;
    const psx = sideCv.getContext('2d');
    const sg = psx.createLinearGradient(0, 0, 768, 192);
    sg.addColorStop(0, '#09031d'); sg.addColorStop(0.5, '#270a4a'); sg.addColorStop(1, '#071a38');
    psx.fillStyle = sg; psx.fillRect(0, 0, 768, 192);
    psx.strokeStyle = '#ff1ea8'; psx.lineWidth = 7;
    psx.beginPath(); psx.moveTo(0, 144); psx.lineTo(220, 48); psx.lineTo(480, 122); psx.lineTo(768, 32); psx.stroke();
    psx.strokeStyle = '#00f3ff'; psx.lineWidth = 4.5;
    psx.beginPath(); psx.moveTo(0, 164); psx.lineTo(300, 84); psx.lineTo(560, 148); psx.lineTo(768, 72); psx.stroke();
    psx.strokeStyle = '#ffd54a'; psx.lineWidth = 6;
    psx.beginPath(); psx.arc(108, 96, 44, 0, Math.PI * 2); psx.stroke();
    psx.fillStyle = '#00f3ff'; psx.font = 'bold 46px monospace'; psx.textAlign = 'center';
    psx.fillText('CYBERCRITTERS', 432, 94);
    psx.fillStyle = '#fde047'; psx.font = 'bold 23px monospace';
    psx.fillText('FELLOWSHIP OF THE PAW', 432, 134);
    const sideTex = new THREE.CanvasTexture(sideCv); sideTex.colorSpace = THREE.SRGBColorSpace;
    const sideArtMat = new THREE.MeshStandardMaterial({ map: sideTex, emissiveMap: sideTex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.30 });

    for (const s of [-1, 1]) {
        const sDec = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.30), sideArtMat);
        sDec.rotation.y = s * Math.PI / 2; sDec.position.set(s * 0.352, 0.89, 0); g.add(sDec);
        // Brushed chrome siderail flush along top of cabinet wall + flipper ear guard
        box(0.026, 0.022, 1.08, chrome, s * 0.344, 1.066, 0.11, g).castShadow = false;
        box(0.018, 0.125, 0.15, chrome, s * 0.352, 0.96, 0.44, g).castShadow = false;
        box(0.012, 0.012, 1.28, mat.emissive(s > 0 ? NEON.cyan : NEON.pink, 1.6), s * 0.356, 0.73, 0, g).castShadow = false;
        // Side flipper button + Magnasave button
        const fb = cyl(0.021, 0.021, 0.024, 16, mat.emissive(s > 0 ? NEON.cyan : NEON.pink, 2.2), s * 0.362, 0.92, 0.44, g);
        fb.rotation.z = Math.PI / 2; fb.castShadow = false;
        const mb = cyl(0.011, 0.011, 0.018, 12, mat.emissive(NEON.yellow, 1.9), s * 0.362, 0.96, 0.38, g);
        mb.rotation.z = Math.PI / 2; mb.castShadow = false;
    }

    // Front brushed-chrome lockdown bar flush over front glass edge + recessed coin door + Start button
    box(0.74, 0.036, 0.074, chrome, 0, 1.062, 0.648, g);
    box(0.22, 0.014, 0.008, mat.emissive(NEON.cyan, 1.9), 0, 1.064, 0.688, g).castShadow = false;
    box(0.35, 0.25, 0.018, chrome, -0.05, 0.865, 0.662, g);
    box(0.32, 0.225, 0.022, darkMetal, -0.05, 0.865, 0.666, g);
    [-0.12, 0.01].forEach(function (cx) {
        box(0.046, 0.056, 0.012, mat.emissive(0xff6b00, 1.8), cx, 0.91, 0.680, g).castShadow = false;
        box(0.046, 0.034, 0.012, mat.plastic(0x07080d, 0.5), cx, 0.82, 0.680, g).castShadow = false;
    });
    cyl(0.011, 0.011, 0.012, 12, chrome, 0.078, 0.935, 0.682, g).rotation.x = Math.PI / 2;
    box(0.048, 0.072, 0.014, mat.plastic(0x090c14, 0.4), 0.078, 0.855, 0.680, g).castShadow = false;
    box(0.036, 0.008, 0.016, mat.emissive(NEON.lime, 1.8), 0.078, 0.87, 0.682, g).castShadow = false;
    box(0.038, 0.026, 0.016, mat.emissive(NEON.lime, 2.2), -0.26, 0.955, 0.668, g).castShadow = false;
    box(0.024, 0.020, 0.012, mat.emissive(0xff3344, 1.8), -0.26, 0.912, 0.668, g).castShadow = false;

    // ---- 3. RECESSED SLOPED PLAYFIELD (strictly in front of backbox z=-0.41..+0.61 -> ZERO clipping!) ----
    const field = new THREE.Group();
    field.position.set(0, 0.955, 0.105);
    field.rotation.x = 0.085;
    g.add(field);

    const pfCv = document.createElement('canvas'); pfCv.width = 512; pfCv.height = 1024;
    const pfx = pfCv.getContext('2d');
    const pfg = pfx.createLinearGradient(0, 0, 0, 1024);
    pfg.addColorStop(0, '#07031c'); pfg.addColorStop(0.45, '#190a44'); pfg.addColorStop(1, '#080416');
    pfx.fillStyle = pfg; pfx.fillRect(0, 0, 512, 1024);
    pfx.strokeStyle = 'rgba(0,243,255,0.22)'; pfx.lineWidth = 2;
    for (let gy = 0; gy < 1024; gy += 64) { pfx.beginPath(); pfx.moveTo(0, gy); pfx.lineTo(512, gy); pfx.stroke(); }
    for (let gx2 = 0; gx2 < 512; gx2 += 64) { pfx.beginPath(); pfx.moveTo(gx2, 0); pfx.lineTo(gx2, 1024); pfx.stroke(); }
    // Golden Cyber-Ring Sanctuary halo + Fellowship Ring Wheel + Squad Arc + Shot Lane Chevrons
    pfx.strokeStyle = '#ffd54a'; pfx.lineWidth = 6;
    pfx.beginPath(); pfx.arc(224, 300, 62, 0, Math.PI * 2); pfx.stroke();
    pfx.strokeStyle = '#00f3ff'; pfx.lineWidth = 6;
    pfx.beginPath(); pfx.arc(224, 575, 98, 0, Math.PI * 2); pfx.stroke();
    pfx.strokeStyle = '#ff00a0'; pfx.lineWidth = 4.5;
    pfx.beginPath(); pfx.arc(224, 575, 64, 0, Math.PI * 2); pfx.stroke();
    pfx.fillStyle = '#00f3ff';
    pfx.beginPath(); pfx.ellipse(224, 586, 20, 16, 0, 0, Math.PI * 2); pfx.fill();
    [[-22, -12], [-8, -22], [8, -22], [22, -12]].forEach(([ox, oy]) => {
        pfx.beginPath(); pfx.arc(224 + ox, 575 + oy, 8, 0, Math.PI * 2); pfx.fill();
    });
    pfx.strokeStyle = '#39ff14'; pfx.lineWidth = 4;
    pfx.beginPath(); pfx.arc(224, 775, 118, Math.PI * 1.18, Math.PI * 1.82); pfx.stroke();
    pfx.strokeStyle = '#ff00a0'; pfx.lineWidth = 4; pfx.strokeRect(438, 90, 56, 860);
    const pfTex = new THREE.CanvasTexture(pfCv); pfTex.colorSpace = THREE.SRGBColorSpace;
    const miniPfPaw = new Image();
    miniPfPaw.onload = () => {
        pfx.fillStyle = '#0d0622';
        pfx.beginPath(); pfx.arc(224, 575, 62, 0, Math.PI * 2); pfx.fill();
        pfx.strokeStyle = '#ff00a0'; pfx.lineWidth = 4;
        pfx.beginPath(); pfx.arc(224, 575, 63, 0, Math.PI * 2); pfx.stroke();
        pfx.drawImage(miniPfPaw, 186, 520, 76, 76);
        pfx.textAlign = 'center';
        pfx.fillStyle = '#fde047'; pfx.font = 'bold 12px monospace'; pfx.fillText('CYBERCRITTERS', 224, 608);
        pfx.fillStyle = '#ff66cc'; pfx.font = 'bold 7.5px monospace'; pfx.fillText('FELLOWSHIP OF THE PAW', 224, 621);
        pfTex.needsUpdate = true;
    };
    miniPfPaw.src = 'images/cyber-paw-logo.png';
    box(0.60, 0.022, 1.00, new THREE.MeshStandardMaterial({ map: pfTex, emissiveMap: pfTex, emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 0.22 }), 0, 0, 0, field).castShadow = false;

    // 3A. Widened & Raised Centerpiece Golden Cyber-Ring Arch (ZERO clipping with ring or crossbar!)
    for (const s of [-1, 1]) {
        cyl(0.012, 0.015, 0.014, 8, darkMetal, -0.035 + s * 0.072, 0.018, -0.19, field).castShadow = false;
        box(0.014, 0.088, 0.020, darkMetal, -0.035 + s * 0.072, 0.068, -0.19, field).castShadow = false;
        box(0.005, 0.078, 0.006, mat.emissive(s < 0 ? NEON.pink : NEON.cyan, 2.1), -0.035 + s * 0.072, 0.068, -0.178, field).castShadow = false;
    }
    box(0.168, 0.014, 0.024, darkMetal, -0.035, 0.114, -0.19, field).castShadow = false;
    box(0.174, 0.006, 0.026, chrome, -0.035, 0.123, -0.19, field).castShadow = false;
    box(0.130, 0.006, 0.006, mat.emissive(0xffd54a, 2.2), -0.035, 0.114, -0.176, field).castShadow = false;
    const miniRing = ring(0.028, 0.007, 24, goldMat, -0.035, 0.062, -0.19, field);
    miniRing.castShadow = false;
    const miniRingCore = ring(0.019, 0.003, 20, mat.emissive(NEON.cyan, 2.4), -0.035, 0.062, -0.19, field);
    miniRingCore.castShadow = false;

    // 3B. Detailed Mini Cyber-Hydra Boss Toy (faceted armor, gold belt, glowing visor, horns & ruby membrane wings!)
    const miniBoss = new THREE.Group();
    miniBoss.position.set(-0.155, 0.012, -0.105);
    field.add(miniBoss);
    const mBossArmor = mat.metal(0x2a1842, 0.28);
    const mWingMat = new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0xff1144, emissiveIntensity: 0.72, transparent: true, opacity: 0.80, side: THREE.DoubleSide });
    cyl(0.024, 0.028, 0.008, 12, darkMetal, 0, 0.004, 0, miniBoss).castShadow = false;
    ring(0.025, 0.0028, 16, mat.emissive(0xff3311, 2.0), 0, 0.009, 0, miniBoss).rotation.x = Math.PI / 2;
    cyl(0.020, 0.018, 0.044, 6, mBossArmor, 0, 0.030, 0, miniBoss).castShadow = false;
    box(0.042, 0.010, 0.030, goldMat, 0, 0.052, 0, miniBoss).castShadow = false;
    box(0.024, 0.024, 0.026, mBossArmor, 0, 0.068, 0.005, miniBoss).castShadow = false;
    box(0.020, 0.006, 0.008, mat.emissive(0xff3311, 2.6), 0, 0.072, 0.019, miniBoss).castShadow = false;
    sph(0.009, 10, mat.emissive(0xff3311, 2.6), 0, 0.036, 0.018, miniBoss).castShadow = false;
    for (const s of [-1, 1]) {
        const hn = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.028, 6), goldMat);
        hn.position.set(s * 0.012, 0.088, 0); hn.rotation.z = -s * 0.4; miniBoss.add(hn);
        const w = box(0.034, 0.030, 0.005, mWingMat, s * 0.032, 0.050, -0.008, miniBoss);
        w.rotation.z = s * 0.40; w.castShadow = false;
        const we = box(0.036, 0.005, 0.007, chrome, s * 0.032, 0.064, -0.007, miniBoss);
        we.rotation.z = s * 0.40; we.castShadow = false;
    }

    // 3C. Right-Side Cyber-Blade Lock Ramp + Gold Cradle Rings + 3 glowing emerald Lock Orbs
    const miniBlade = box(0.018, 0.007, 0.24, chrome, 0.145, 0.056, -0.04, field);
    miniBlade.rotation.y = -0.12; miniBlade.castShadow = false;
    box(0.007, 0.009, 0.22, mat.emissive(NEON.lime, 2.2), 0.145, 0.060, -0.04, field).rotation.y = -0.12;
    box(0.062, 0.012, 0.014, goldMat, 0.158, 0.058, 0.075, field).castShadow = false;
    for (let li = 0; li < 3; li++) {
        const ox = 0.145 - li * 0.007, oz = 0.015 - li * 0.058;
        ring(0.012, 0.0025, 14, goldMat, ox, 0.064, oz, field).rotation.x = Math.PI / 2;
        sph(0.010, 12, mat.emissive(NEON.lime, 2.4), ox, 0.071, oz, field).castShadow = false;
    }

    // 3D. Upper-Right Striped Cyber-Lighthouse + Upper-Left Cloaked Iggy-Byte Figurine!
    const miniLh = new THREE.Group();
    miniLh.position.set(0.165, 0.012, -0.40);
    field.add(miniLh);
    const lhW = mat.plastic(0xeef4ff, 0.34), lhR = mat.plastic(0xc81e3a, 0.36);
    cyl(0.032, 0.038, 0.016, 8, darkMetal, 0, 0.008, 0, miniLh).castShadow = false;
    ring(0.034, 0.0028, 16, mat.emissive(NEON.cyan, 2.0), 0, 0.016, 0, miniLh).rotation.x = Math.PI / 2;
    cyl(0.025, 0.029, 0.020, 16, lhW, 0, 0.026, 0, miniLh).castShadow = false;
    cyl(0.022, 0.025, 0.019, 16, lhR, 0, 0.045, 0, miniLh).castShadow = false;
    cyl(0.019, 0.022, 0.019, 16, lhW, 0, 0.064, 0, miniLh).castShadow = false;
    cyl(0.017, 0.019, 0.019, 16, lhR, 0, 0.083, 0, miniLh).castShadow = false;
    cyl(0.027, 0.020, 0.008, 16, darkMetal, 0, 0.095, 0, miniLh).castShadow = false;
    ring(0.026, 0.0022, 18, mat.emissive(NEON.cyan, 2.0), 0, 0.103, 0, miniLh).rotation.x = Math.PI / 2;
    const miniEye = sph(0.011, 10, mat.emissive(0xffdd66, 3.0), 0, 0.108, 0, miniLh);
    miniEye.castShadow = false;
    cyl(0.003, 0.019, 0.020, 14, mat.metal(0xc87544, 0.25), 0, 0.125, 0, miniLh).castShadow = false;
    sph(0.0045, 8, mat.emissive(NEON.pink, 2.8), 0, 0.138, 0, miniLh).castShadow = false;

    const miniBast = new THREE.Group();
    miniBast.position.set(-0.235, 0.012, -0.39);
    field.add(miniBast);
    cyl(0.032, 0.038, 0.020, 8, darkMetal, 0, 0.010, 0, miniBast).castShadow = false;
    ring(0.031, 0.0028, 18, mat.emissive(0x62f2e4, 2.2), 0, 0.020, 0, miniBast).rotation.x = Math.PI / 2;
    const miniIggy = new THREE.Group();
    miniIggy.position.set(0, 0.022, 0);
    miniBast.add(miniIggy);
    const mBlk = mat.plastic(0x151824, 0.34), mWht = mat.plastic(0xf8fafc, 0.36), mPnk = mat.plastic(0xf28db2, 0.42);
    const mCloak = new THREE.MeshStandardMaterial({ color: 0x0f6b50, roughness: 0.66, side: THREE.DoubleSide });
    sph(0.019, 12, mBlk, 0, 0.034, 0, miniIggy).scale.set(1, 1.25, 0.9);
    sph(0.012, 10, mWht, 0, 0.036, 0.012, miniIggy).scale.set(0.95, 1.2, 0.5);
    const mCape = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.036, 0.056, 12, 1, true, Math.PI * 0.58, Math.PI * 0.84), mCloak);
    mCape.position.set(0, 0.032, -0.009); mCape.rotation.x = 0.24; miniIggy.add(mCape);
    ring(0.015, 0.003, 14, mat.emissive(0x62f2e4, 2.3), 0, 0.055, 0.002, miniIggy).rotation.x = Math.PI / 2;
    sph(0.0045, 8, goldMat, 0, 0.050, 0.018, miniIggy);
    sph(0.017, 12, mBlk, 0, 0.072, 0.004, miniIggy);
    box(0.006, 0.018, 0.005, mWht, 0, 0.078, 0.019, miniIggy);
    sph(0.009, 10, mWht, 0, 0.066, 0.018, miniIggy);
    for (const s of [-1, 1]) {
        const er = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.024, 6), mBlk);
        er.position.set(s * 0.012, 0.092, 0.002); er.rotation.z = -s * 0.22; miniIggy.add(er);
        const ie = new THREE.Mesh(new THREE.ConeGeometry(0.004, 0.016, 6), mPnk);
        ie.position.set(s * 0.012, 0.091, 0.005); ie.rotation.z = -s * 0.22; miniIggy.add(ie);
    }

    // 3E. 3 Vivid Machined Cyber-Paw Pop Bumpers (chrome outer rings + domed glowing caps!)
    const bumperCaps = [];
    [[0.075, -0.28, NEON.pink], [0.155, -0.20, NEON.cyan], [0.045, -0.16, NEON.lime]].forEach(([bx, bz, col]) => {
        ring(0.045, 0.003, 20, mat.emissive(col, 2.2), bx, 0.013, bz, field).rotation.x = Math.PI / 2;
        cyl(0.038, 0.042, 0.012, 18, chrome, bx, 0.017, bz, field).castShadow = false;
        const cap = cyl(0.035, 0.038, 0.028, 18, mat.emissive(col, 2.2), bx, 0.036, bz, field);
        cap.castShadow = false; bumperCaps.push(cap);
        ring(0.037, 0.0025, 18, chrome, bx, 0.050, bz, field).rotation.x = Math.PI / 2;
        cyl(0.024, 0.028, 0.010, 16, mat.plastic(0xffffff, 0.18), bx, 0.056, bz, field).castShadow = false;
    });

    // 3F. Squad Medallions + Slingshots + Drop Targets + P-A-W Rollovers + Flasher Domes
    for (let si = 0; si < 6; si++) {
        const ang = Math.PI * 1.18 + (si / 5) * Math.PI * 0.64;
        cyl(0.010, 0.010, 0.005, 10, mat.emissive([NEON.pink, NEON.cyan, 0xfb923c, NEON.lime, NEON.yellow, 0xa855f7][si], 2.2),
            -0.035 + Math.cos(ang) * 0.135, 0.014, 0.27 + Math.sin(ang) * 0.115, field).castShadow = false;
    }
    [[-0.195, 0.19, 1], [0.145, 0.19, -1]].forEach(([sx, sz, sdir]) => {
        const sl = box(0.095, 0.026, 0.018, mat.emissive(sdir > 0 ? NEON.pink : NEON.cyan, 2.1), sx, 0.024, sz, field);
        sl.rotation.y = sdir * 0.62; sl.castShadow = false;
        const cap = box(0.082, 0.005, 0.042, sdir > 0 ? acrylicPink : acrylicCyan, sx - sdir * 0.016, 0.040, sz + 0.004, field);
        cap.rotation.y = sdir * 0.62; cap.castShadow = false;
    });
    [-0.04, 0.03, 0.10].forEach((tz, idx) => {
        box(0.012, 0.028, 0.036, mat.emissive([NEON.lime, NEON.yellow, NEON.pink][idx], 2.1), -0.255, 0.025, tz, field).castShadow = false;
    });
    [-0.14, -0.07, 0.00, 0.07].forEach((rx) => box(0.008, 0.024, 0.088, chrome, rx, 0.024, -0.41, field).castShadow = false);
    [-0.105, -0.035, 0.035].forEach((rx, ri) => cyl(0.014, 0.014, 0.005, 12, mat.emissive([NEON.cyan, NEON.yellow, NEON.pink][ri], 2.1), rx, 0.014, -0.41, field).castShadow = false);

    const miniFlashers = [];
    [[-0.25, -0.30, 0xffd54a], [0.19, -0.30, NEON.pink], [-0.25, 0.12, NEON.cyan], [0.18, 0.12, NEON.lime]].forEach(([fx, fz, fc]) => {
        const fd = sph(0.013, 10, mat.emissive(fc, 2.0), fx, 0.034, fz, field);
        fd.castShadow = false; miniFlashers.push(fd);
    });

    // 3G. Clean Inlane Return Guides, Flippers (strictly aligned & properly spaced!), & Dark Apron with Rule Cards!
    const guideL = box(0.11, 0.022, 0.014, chrome, -0.20, 0.022, 0.29, field);
    guideL.rotation.y = -0.45; guideL.castShadow = false;
    const guideR = box(0.11, 0.022, 0.014, chrome, 0.15, 0.022, 0.29, field);
    guideR.rotation.y = 0.45; guideR.castShadow = false;

    const flipL = new THREE.Group();
    flipL.position.set(-0.145, 0.024, 0.335);
    field.add(flipL);
    box(0.105, 0.022, 0.022, mat.plastic(0xf8fafc, 0.26), 0.052, 0, 0, flipL).castShadow = false;
    box(0.096, 0.006, 0.010, mat.emissive(NEON.pink, 2.2), 0.052, 0.013, 0, flipL).castShadow = false;
    cyl(0.014, 0.014, 0.024, 12, mat.plastic(0xf8fafc, 0.26), 0, 0, 0, flipL).castShadow = false;
    cyl(0.007, 0.007, 0.028, 10, goldMat, 0, 0.001, 0, flipL).castShadow = false;

    const flipR = new THREE.Group();
    flipR.position.set(0.095, 0.024, 0.335);
    field.add(flipR);
    box(0.105, 0.022, 0.022, mat.plastic(0xf8fafc, 0.26), -0.052, 0, 0, flipR).castShadow = false;
    box(0.096, 0.006, 0.010, mat.emissive(NEON.cyan, 2.2), -0.052, 0.013, 0, flipR).castShadow = false;
    cyl(0.014, 0.014, 0.024, 12, mat.plastic(0xf8fafc, 0.26), 0, 0, 0, flipR).castShadow = false;
    cyl(0.007, 0.007, 0.028, 10, goldMat, 0, 0.001, 0, flipR).castShadow = false;

    // Metal Playfield Apron sitting cleanly along the front bottom edge with twin rule cards
    box(0.52, 0.022, 0.11, darkMetal, -0.035, 0.022, 0.445, field).castShadow = false;
    box(0.52, 0.006, 0.010, mat.emissive(NEON.cyan, 1.8), -0.035, 0.034, 0.392, field).castShadow = false;
    [-0.16, 0.09].forEach((ax) => box(0.125, 0.003, 0.072, mat.plastic(0x132238, 0.5), ax, 0.034, 0.445, field).castShadow = false);

    // Shooter lane divider rail + cleanly routed stainless wireform ramps (terminating into inlanes BEHIND slingshots!)
    box(0.009, 0.036, 0.80, chrome, 0.215, 0.029, 0.08, field).castShadow = false;
    [[-1, -0.23, -0.245, -0.225], [1, 0.18, 0.195, 0.175]].forEach(([s, xTop, xMid, xEnd]) => {
        const rampCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(xTop, 0.036, -0.34),
            new THREE.Vector3(xMid, 0.068, -0.10),
            new THREE.Vector3(xMid, 0.052,  0.08),
            new THREE.Vector3(xEnd, 0.024,  0.22)
        ]);
        [-0.006, 0.006].forEach((off) => {
            const wf = new THREE.Mesh(new THREE.TubeGeometry(rampCurve, 26, 0.0038, 8, false), chrome);
            wf.position.x = off; wf.castShadow = false; field.add(wf);
        });
        cyl(0.004, 0.004, 0.064, 8, chrome, xMid, 0.034, -0.10, field).castShadow = false;
    });

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.020, 16, 14), chrome);
    ball.position.set(-0.02, 0.032, 0.10); ball.castShadow = false;
    field.add(ball);

    // Crystal-clear low-glare anti-reflective pinball glass recessed flush inside the siderails (ZERO milky haze!)
    pinballGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xeafaff, transparent: true, opacity: 0.09, roughness: 0.06, metalness: 0.08, depthWrite: false
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 1.01), pinballGlassMat);
    glass.rotation.x = -Math.PI / 2;
    glass.position.set(0, 0.094, 0);
    glass.castShadow = false;
    field.add(glass);

    // ---- 4. GRAND STERN-STYLE BACKBOX (speaker panel & DMD 100% clear ABOVE glass!) ----
    box(0.76, 0.86, 0.25, cab, 0, 1.50, -0.535, g);
    box(0.78, 0.030, 0.27, chrome, 0, 1.94, -0.535, g).castShadow = false;
    for (const s of [-1, 1]) {
        box(0.018, 0.26, 0.055, chrome, s * 0.382, 1.15, -0.495, g).castShadow = false;
    }

    // Sleek Flush CyberCritters Neon Marquee Topper (NO floating ring clipping into wall posters!)
    box(0.58, 0.095, 0.055, darkMetal, 0, 2.00, -0.50, g).castShadow = false;
    const topCv = document.createElement('canvas'); topCv.width = 512; topCv.height = 96;
    const tpx = topCv.getContext('2d');
    const tpg = tpx.createLinearGradient(0, 0, 512, 0);
    tpg.addColorStop(0, '#16062c'); tpg.addColorStop(0.5, '#3b0a4d'); tpg.addColorStop(1, '#08203c');
    tpx.fillStyle = tpg; tpx.fillRect(0, 0, 512, 96);
    tpx.strokeStyle = '#ff00a0'; tpx.lineWidth = 6; tpx.strokeRect(4, 4, 504, 88);
    // Golden Cyber-Ring emblem cleanly centered inside the marquee glass!
    tpx.strokeStyle = '#ffd54a'; tpx.lineWidth = 5;
    tpx.beginPath(); tpx.arc(54, 48, 24, 0, Math.PI * 2); tpx.stroke();
    tpx.beginPath(); tpx.arc(458, 48, 24, 0, Math.PI * 2); tpx.stroke();
    tpx.fillStyle = '#00f3ff'; tpx.font = 'bold 34px monospace'; tpx.textAlign = 'center';
    tpx.fillText('★ CYBERCRITTERS ★', 256, 60);
    const topTex = new THREE.CanvasTexture(topCv); topTex.colorSpace = THREE.SRGBColorSpace;
    const topFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.54, 0.082),
        new THREE.MeshBasicMaterial({ map: topTex })
    );
    topFace.position.set(0, 2.00, -0.471); g.add(topFace);

    // 7 Neat chasing marquee LED bulbs seated cleanly along the topper crown rim!
    const topBulbs = [];
    for (let tb = 0; tb < 7; tb++) {
        const b = sph(0.011, 10, mat.emissive([NEON.cyan, NEON.pink, NEON.yellow, NEON.lime][tb % 4], 2.2),
                      -0.24 + tb * 0.08, 2.056, -0.485, g);
        b.castShadow = false; topBulbs.push(b);
    }



    // Speaker Panel & Live Animated DMD cleanly positioned ABOVE the glass back edge (y = 1.21)!
    box(0.74, 0.16, 0.04, mat.plastic(0x090b12, 0.45), 0, 1.21, -0.415, g);
    for (const s of [-1, 1]) {
        cyl(0.056, 0.056, 0.014, 22, mat.metal(0x2a2f3c, 0.38), s * 0.258, 1.21, -0.394, g).rotation.x = Math.PI / 2;
        cyl(0.032, 0.032, 0.016, 16, darkMetal, s * 0.258, 1.21, -0.392, g).rotation.x = Math.PI / 2;
        ring(0.055, 0.0045, 22, mat.emissive(s > 0 ? NEON.cyan : NEON.pink, 1.8), s * 0.258, 1.21, -0.388, g).castShadow = false;
    }

    const dmdCv = document.createElement('canvas'); dmdCv.width = 512; dmdCv.height = 128;
    const dmx = dmdCv.getContext('2d');
    const dmdTex = new THREE.CanvasTexture(dmdCv); dmdTex.colorSpace = THREE.SRGBColorSpace;
    const DMD_FRAMES = [
        ['CYBERCRITTERS',    '★ FELLOWSHIP PAW ★', '#ff9f1c'],
        ['SHOOT THE RING',   'MAGNET LOCK +6000',  '#ffd54a'],
        ['SMASH HYDRA BOSS', '★ BOSS MULTIBALL ★', '#ff00a0'],
        ['CYBER-VAULT SCOOP','MYSTERY MODE LIT!',  '#00f3ff'],
        ['BLADE LOCK 3/3',   '3-BALL MULTIBALL!',  '#39ff14']
    ];
    let lastDmdIdx = -1;
    function paint3dDmd(idx) {
        if (idx === lastDmdIdx) return;
        lastDmdIdx = idx;
        const f = DMD_FRAMES[idx % DMD_FRAMES.length];
        dmx.fillStyle = '#0d0408'; dmx.fillRect(0, 0, 512, 128);
        dmx.strokeStyle = f[2]; dmx.lineWidth = 8; dmx.strokeRect(4, 4, 504, 120);
        dmx.fillStyle = f[2]; dmx.font = 'bold 42px monospace'; dmx.textAlign = 'center';
        dmx.fillText(f[0], 256, 56);
        dmx.font = 'bold 28px monospace'; dmx.fillStyle = '#fef9c3';
        dmx.fillText(f[1], 256, 102);
        dmdTex.needsUpdate = true;
    }
    paint3dDmd(0);
    const dmdMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.35, 0.094),
        new THREE.MeshBasicMaterial({ map: dmdTex })
    );
    dmdMesh.position.set(0, 1.21, -0.391); g.add(dmdMesh);

    // Illustrated High-Res CyberCritters Backglass directly above speaker panel (y 1.31..1.89)
    pinballScoreCv = document.createElement('canvas');
    pinballScoreCv.width = 512; pinballScoreCv.height = 512;
    pinballScoreTex = new THREE.CanvasTexture(pinballScoreCv);
    pinballScoreTex.colorSpace = THREE.SRGBColorSpace;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.58),
                              new THREE.MeshBasicMaterial({ map: pinballScoreTex }));
    bg.position.set(0, 1.60, -0.406);
    g.add(bg);
    drawPinballBackglass();

    // Spring-loaded chrome plunger assembly with shooter bezel plate, coiled spring & magenta knob
    box(0.066, 0.078, 0.012, chrome, 0.245, 0.905, 0.665, g).castShadow = false;
    const pl = cyl(0.010, 0.010, 0.13, 12, chrome, 0.245, 0.905, 0.70, g);
    pl.rotation.x = Math.PI / 2; pl.castShadow = false;
    for (let sp = 0; sp < 6; sp++) {
        ring(0.015, 0.0025, 12, chrome, 0.245, 0.905, 0.672 + sp * 0.014, g).castShadow = false;
    }
    sph(0.023, 14, mat.plastic(0xff00a0, 0.26), 0.245, 0.905, 0.772, g).castShadow = false;

    crib3d.ticks.push(function (t) {
        const chase = Math.floor(t * 7) % topBulbs.length;
        for (let tb = 0; tb < topBulbs.length; tb++) {
            topBulbs[tb].material.emissiveIntensity = tb === chase ? 3.3 : 0.75;
        }
        paint3dDmd(Math.floor(t / 2.2) % DMD_FRAMES.length);
        miniRing.rotation.y = t * 1.9;
        miniRingCore.rotation.z = -t * 3.0;
        miniBoss.rotation.y = Math.sin(t * 2.2) * 0.26;
        miniIggy.rotation.y = Math.sin(t * 1.7) * 0.22;
        miniEye.material.emissiveIntensity = 1.9 + Math.sin(t * 5.2) * 0.85;
        for (let bi = 0; bi < bumperCaps.length; bi++) {
            bumperCaps[bi].material.emissiveIntensity = 1.7 + Math.max(0, Math.sin(t * 4.5 + bi * 2.1)) * 1.3;
        }
        for (let fi = 0; fi < miniFlashers.length; fi++) {
            miniFlashers[fi].material.emissiveIntensity = 1.1 + Math.max(0, Math.sin(t * 6.0 + fi * 1.5)) * 2.0;
        }
        flipL.rotation.y = -0.38 + Math.max(0, Math.sin(t * 3.8)) * 0.65;
        flipR.rotation.y =  0.38 - Math.max(0, Math.sin(t * 3.8 + 1.6)) * 0.65;
        ball.position.x = -0.02 + Math.sin(t * 2.3) * 0.13;
        ball.position.z = 0.04 + Math.cos(t * 3.0) * 0.18;
    });

    interactive(g, '◉ CYBERCRITTERS PINBALL • FELLOWSHIP OF THE PAW (3D)', function () {
        if (window.openAttraction3D && window.openAttraction3D('pinball')) {
            if (window.claimPinballVisit) { window.claimPinballVisit(); }
            return;
        }
        if (window.openCyberArcadeGame) { window.openCyberArcadeGame('pinball'); }
        if (window.claimPinballVisit) { window.claimPinballVisit(); }
    }, NEON.pink);
    return g;
}

/* Crisp high-res CyberCritters Backglass featuring logo-accurate Iggy-Byte
   (closed mouth, round rosy cheeks, cyber-circuit neck & ⊗ collar) + live high score! */
let pinballShownScore = -1;
function drawPinballBackglass() {
    if (!pinballScoreCv) return;
    const hi = (window.CyberArcade && window.CyberArcade.Store)
        ? (window.CyberArcade.Store.high('pinball') || 0) : 0;
    if (hi === pinballShownScore) return;
    pinballShownScore = hi;
    const x = pinballScoreCv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#08031c'); g.addColorStop(0.55, '#220846'); g.addColorStop(1, '#08152c');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = '#ff00a0'; x.lineWidth = 10; x.strokeRect(8, 8, 496, 496);
    // Double mint-aqua & gold CyberCritters Emblem Ring behind Iggy-Byte
    x.fillStyle = '#090e1c';
    x.beginPath(); x.arc(256, 206, 114, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#62f2e4'; x.lineWidth = 8;
    x.beginPath(); x.arc(256, 206, 112, 0, Math.PI * 2); x.stroke();
    x.strokeStyle = '#ffd54a'; x.lineWidth = 4;
    x.beginPath(); x.arc(256, 206, 100, 0, Math.PI * 2); x.stroke();
    // Logo-accurate Iggy-Byte portrait (closed cute mouth, brow dots, pink round cheeks, dark cyber neck + ⊗ collar!)
    x.fillStyle = '#11161e';
    x.fillRect(220, 240, 72, 64); // cyber neck
    x.strokeStyle = '#62f2e4'; x.lineWidth = 3;
    [234, 256, 278].forEach((nx) => { x.beginPath(); x.moveTo(nx, 244); x.lineTo(nx, 300); x.stroke(); });
    // Dark collar with aqua borders + ⊗ center emblem
    x.fillStyle = '#141a24'; x.fillRect(216, 266, 80, 16);
    x.strokeStyle = '#62f2e4'; x.lineWidth = 2.5; x.strokeRect(216, 266, 80, 16);
    x.fillStyle = '#141a24'; x.beginPath(); x.arc(256, 274, 10, 0, Math.PI * 2); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(251, 269); x.lineTo(261, 279); x.moveTo(261, 269); x.lineTo(251, 279); x.stroke();
    // Ears
    x.fillStyle = '#11141e';
    x.beginPath(); x.moveTo(206, 184); x.lineTo(190, 114); x.lineTo(238, 158); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(306, 184); x.lineTo(322, 114); x.lineTo(274, 158); x.closePath(); x.fill();
    x.fillStyle = '#e89eb0';
    x.beginPath(); x.moveTo(210, 176); x.lineTo(199, 130); x.lineTo(230, 160); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(302, 176); x.lineTo(313, 130); x.lineTo(282, 160); x.closePath(); x.fill();
    // Head, forehead blaze, white brow dots, closed muzzle, round rosy cheeks
    x.fillStyle = '#11141e'; x.beginPath(); x.arc(256, 200, 52, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#f8fafc'; x.fillRect(247, 150, 18, 52);
    x.beginPath(); x.ellipse(256, 224, 34, 22, 0, 0, Math.PI * 2); x.fill();
    [234, 278].forEach((bx) => { x.beginPath(); x.arc(bx, 170, 5, 0, Math.PI * 2); x.fill(); });
    [214, 298].forEach((cx) => { x.fillStyle = '#f28db2'; x.beginPath(); x.arc(cx, 214, 9, 0, Math.PI * 2); x.fill(); });
    [232, 280].forEach((ex) => {
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex, 194, 13, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#4a2610'; x.beginPath(); x.arc(ex, 194, 9, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#09090d'; x.beginPath(); x.arc(ex, 194, 5.5, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(ex + 3, 190, 3, 0, Math.PI * 2); x.fill();
    });
    x.fillStyle = '#0b0c10'; x.beginPath(); x.ellipse(256, 216, 12, 8, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#141720'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(256, 224); x.lineTo(256, 234); x.moveTo(240, 236); x.lineTo(256, 231); x.lineTo(272, 236); x.stroke();
    // Title & High Score Readout
    x.textAlign = 'center';
    x.fillStyle = '#00f3ff'; x.font = 'bold 42px monospace';
    x.fillText('CYBERCRITTERS', 256, 66);
    x.fillStyle = '#fde047'; x.font = 'bold 23px monospace';
    x.fillText('FELLOWSHIP OF THE PAW', 256, 344);
    x.fillStyle = '#070312'; x.fillRect(54, 364, 404, 92);
    x.strokeStyle = '#00f3ff'; x.lineWidth = 4; x.strokeRect(54, 364, 404, 92);
    x.fillStyle = '#ff9f1c'; x.font = 'bold 60px monospace';
    x.fillText(String(hi).padStart(7, '0'), 256, 430);
    x.fillStyle = '#94a3b8'; x.font = 'bold 19px monospace';
    x.fillText('HIGH SCORE · CLICK TO PLAY 3D', 256, 486);
    pinballScoreTex.needsUpdate = true;
}

/* ---------------------------------------------------------------
   ELECTRONICS & CYBERSECURITY WORKSHOP

   Sits to the LEFT OF THE PLUSHIE as the fixed camera sees it. Screen-left
   here is world (-0.78, 0, +0.62), not simply -x, so this is settled by
   projection: the bench centre (-1.35, 3.75) lands well left of the
   plushie on screen.

   It stands in the bay the floor plant used to occupy, which keeps it
   clear of the coffee table at x >= -0.20 and of the pinball cabinet at
   x <= -2.49, and leaves the middle of the floor open for the rover.

   It was moved back from the old front-left corner (-1.60, 5.00), where it
   was both crowding the arcade cabinets and hanging off the bottom of the
   frame. All eight corners of the bench are now inside the view.

   Every reading on it is a simulation. Nothing here talks to real
   hardware, and the RF tool performs no wireless scanning of any kind.
   --------------------------------------------------------------- */
function buildWorkshop() {
    /* The turned pinball cabinet took this bay, so the bench moves forward:
       0.26m clear of the coffee table, fully framed, and still well to the
       screen-left of the plushie (ndc.x -0.70 against the plushie's -0.06). */
    /* Swapped with the coffee table (see MODEL_PLAN). Judged in SCREEN space,
       not world x: measured from the fixed camera on the real vertices, the
       bench's right edge now sits 0.020 ndc from the plushie's left edge,
       against 0.377 before, and nothing stands between them -- the table used
       to, and no amount of moving the BENCH could fix that, only moving the
       table out of the band.

       World x alone would be badly misleading here. The bench actually moved
       0.25m FURTHER LEFT in world x, and still crossed most of the screen to
       reach the plushie, because it also came 1.45m nearer the camera: on this
       45-degree view, dropping z carries a piece to the right far faster than
       gaining x does. Anything placed by world coordinates alone would have
       landed in the wrong place.

       Picked by sweeping the floor in the live scene rather than on paper,
       because Box3.setFromObject over-states any ROTATED object (it re-boxes
       an already-rotated box) -- that inflated the plushie by 19cm a side and
       made several spots look illegal that are not. Both pieces are checked
       un-cropped against real vertices at 4:3, 16:10, 16:9 and 21:9; the bench
       sits at 0.70 of the half-frame and the table at 0.92, against a 0.97
       limit. An earlier attempt put the table at (-0.50, 4.90), which measured
       fine at one window shape and then cropped at 16:9 -- hence the sweep
       over five shapes rather than one.

       Rotation is deliberately unchanged: the bench still faces the camera
       broadside as designed, so the soldering station, scope and PCB stay
       readable. */
    // Realistic Industrial Electronics & Soldering Workbench — moved downward toward the obstacle course
    const g = group('workshop', -0.30, 0, 3.45);
    g.rotation.y = 0;

    const steel     = mat.metal(0x1f2430, 0.36);
    const steelDark = mat.metal(0x13161f, 0.42);
    const chrome    = mat.metal(0xd4dce8, 0.18);
    const benchTop  = pbr('dark_wood', { repeat: [2, 1], rough: 0.55, metal: 0.04 });

    // --- 1. Heavy-duty H-frame steel workbench chassis + lower shelf + tool drawer ---
    // Thick butcher-block wood benchtop + protective dark steel edge trim
    box(1.56, 0.055, 0.66, benchTop, 0, 0.80, 0, g);
    box(1.58, 0.018, 0.68, steelDark, 0, 0.768, 0, g);
    // 4 square-tube steel legs + rubber leveling feet
    [[-0.73, -0.28], [0.73, -0.28], [-0.73, 0.28], [0.73, 0.28]].forEach(([lx, lz]) => {
        box(0.052, 0.76, 0.052, steel, lx, 0.39, lz, g);
        cyl(0.032, 0.036, 0.022, 12, mat.rubber(0x0b0c10), lx, 0.011, lz, g);
    });
    // Side tie-bars, rear crossbar & lower steel storage shelf
    [-0.73, 0.73].forEach(lx => { box(0.036, 0.036, 0.56, steel, lx, 0.20, 0, g); });
    box(1.46, 0.036, 0.036, steel, 0, 0.20, -0.28, g);
    box(1.42, 0.022, 0.50, steelDark, 0, 0.215, -0.02, g);
    // Parts organizer bins resting neatly on the lower shelf
    [[-0.45, 0x1d4ed8], [-0.15, 0x15803d], [0.15, 0xb91c1c]].forEach(([bx, col]) => {
        box(0.24, 0.11, 0.32, mat.plastic(col, 0.45), bx, 0.28, 0.02, g);
        box(0.10, 0.028, 0.012, mat.plastic(0xe2e8f0, 0.35), bx, 0.30, 0.182, g).castShadow = false;
    });
    // Under-bench slide-out steel tool drawer on the right with brushed handle
    box(0.56, 0.12, 0.54, steel, 0.40, 0.70, 0.01, g);
    box(0.16, 0.014, 0.022, chrome, 0.40, 0.70, 0.29, g);

    // --- 2. Rear instrument riser shelf + twin-post overhead LED task light gantry ---
    [-0.73, 0.73].forEach(lx => {
        box(0.036, 0.64, 0.036, steel, lx, 1.14, -0.28, g);
        // angled top overhead light arms reaching over the soldering mat
        box(0.030, 0.030, 0.38, steel, lx, 1.45, -0.10, g);
    });
    // Overhead cool-white linear LED workbench light fixture (physically connected to gantry!)
    box(1.48, 0.038, 0.085, steelDark, 0, 1.45, 0.08, g);
    box(1.40, 0.012, 0.056, mat.emissive(0xe6f8ff, 2.2), 0, 1.428, 0.08, g).castShadow = false;
    // Rear raised steel shelf + built-in 6-outlet benchtop power strip
    box(1.48, 0.026, 0.22, steel, 0, 1.07, -0.22, g);
    box(0.52, 0.038, 0.044, steelDark, -0.44, 0.85, -0.29, g);
    box(0.024, 0.018, 0.010, mat.emissive(0xff2e63, 2.0), -0.66, 0.85, -0.265, g).castShadow = false;
    for (let o = 0; o < 5; o++) {
        box(0.028, 0.022, 0.008, mat.plastic(0x050608, 0.8), -0.58 + o * 0.075, 0.85, -0.266, g).castShadow = false;
    }

    // --- 3. Detailed ESD-safe silicone soldering mat with component tray ---
    box(0.98, 0.010, 0.44, mat.rubber(0x0c6aa8), -0.12, 0.833, 0.05, g).castShadow = false;
    // Molded top organizer tray compartments along back of the silicone mat
    for (let c = 0; c < 6; c++) {
        box(0.11, 0.012, 0.065, mat.rubber(0x084d7a), -0.50 + c * 0.145, 0.838, -0.12, g).castShadow = false;
    }

    // --- 4. Hakko/Weller-style Digital Soldering Station + Weighted Cradle + Iron ---
    const stX = -0.50, stZ = 0.02;
    box(0.18, 0.12, 0.19, mat.plastic(0x1d4ed8, 0.35), stX, 0.89, stZ, g);         // blue base unit
    box(0.184, 0.022, 0.194, mat.plastic(0xfacc15, 0.35), stX, 0.84, stZ, g);      // yellow rubber bezel
    const tempTex = labelTexture('350°C', '#06190c', '#39ff14', '#39ff14', 128, 64);
    const temp = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.054), new THREE.MeshBasicMaterial({ map: tempTex }));
    temp.position.set(stX - 0.018, 0.905, stZ + 0.097); g.add(temp);
    // Rotary temperature control dial
    const dial = cyl(0.018, 0.020, 0.022, 14, steelDark, stX + 0.062, 0.895, stZ + 0.096, g);
    dial.rotation.x = Math.PI / 2;
    // Weighted iron stand + angled spring holder + seated soldering iron wand (NOT floating!)
    box(0.11, 0.022, 0.16, steelDark, -0.31, 0.848, 0.08, g);
    const cradle = cyl(0.024, 0.028, 0.11, 14, chrome, -0.31, 0.90, 0.06, g);
    cradle.rotation.x = -0.62;
    const ironHandle = cyl(0.014, 0.016, 0.13, 12, mat.plastic(0x0284c7, 0.38), -0.31, 0.955, 0.105, g);
    ironHandle.rotation.x = -0.62;
    const ironBarrel = cyl(0.006, 0.007, 0.085, 10, chrome, -0.31, 0.895, 0.048, g);
    ironBarrel.rotation.x = -0.62;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.028, 8), mat.emissive(0xff4400, 2.5));
    tip.position.set(-0.31, 0.865, 0.018); tip.rotation.x = -0.62 - Math.PI; tip.castShadow = false; g.add(tip);
    // Brass wool tip-cleaner dome cup + solder-wire spool dispenser on steel frame
    cyl(0.036, 0.042, 0.044, 16, mat.metal(0xd4af37, 0.28), -0.65, 0.86, 0.15, g);
    cyl(0.026, 0.026, 0.012, 12, mat.metal(0xf59e0b, 0.45), -0.65, 0.884, 0.15, g).castShadow = false;
    box(0.085, 0.012, 0.075, steelDark, -0.64, 0.84, -0.12, g);
    cyl(0.005, 0.005, 0.09, 8, chrome, -0.64, 0.89, -0.12, g);
    const spool = cyl(0.036, 0.036, 0.050, 16, mat.metal(0xcbd5e1, 0.22), -0.64, 0.895, -0.12, g);
    spool.rotation.x = Math.PI / 2;

    // --- 5. Realistic Helping-Hands PCB Vise physically clamping a green CyberCritters PCB ---
    box(0.14, 0.024, 0.10, steelDark, -0.02, 0.848, 0.12, g);              // heavy cast-iron base
    cyl(0.006, 0.006, 0.085, 8, chrome, -0.02, 0.895, 0.12, g);            // vertical post
    box(0.18, 0.010, 0.010, chrome, -0.02, 0.92, 0.12, g);                 // horizontal clamp bar
    [-0.095, 0.095].forEach(ax => {
        cyl(0.005, 0.005, 0.038, 8, chrome, -0.02 + ax, 0.935, 0.12, g);   // articulated clamp stems
        box(0.022, 0.014, 0.016, chrome, -0.02 + ax * 0.84, 0.952, 0.12, g); // alligator jaws
    });
    // Green PCB with gold pads, DIP IC chip & tiny capacitors physically gripped between the jaws!
    box(0.16, 0.012, 0.11, mat.plastic(0x15803d, 0.40), -0.02, 0.952, 0.12, g);
    box(0.044, 0.016, 0.044, mat.plastic(0x111218, 0.35), -0.02, 0.964, 0.12, g);
    [-0.05, 0.05].forEach(cx => {
        cyl(0.008, 0.008, 0.020, 8, mat.plastic(0x1e3a8a, 0.4), -0.02 + cx, 0.968, 0.095, g).castShadow = false;
    });
    // Magnifying glass lens mounted on a real articulated chrome arm attached to the helping-hands post
    cyl(0.004, 0.004, 0.10, 8, chrome, -0.02, 0.97, 0.09, g);
    const magRim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.006, 8, 20), chrome);
    magRim.rotation.x = Math.PI / 2 - 0.35; magRim.position.set(-0.02, 1.03, 0.12); g.add(magRim);
    const magGlass = cyl(0.044, 0.044, 0.004, 18, mat.glass(0xc8f4ff, 0.25), -0.02, 1.03, 0.12, g);
    magGlass.rotation.x = -0.35; magGlass.castShadow = false;

    // --- 6. Benchtop Digital Oscilloscope (on rear riser shelf) + Digital Multimeter ---
    box(0.36, 0.20, 0.19, mat.plastic(0xe2e8f0, 0.42), 0.16, 1.185, -0.21, g);     // realistic lab-grey housing
    box(0.34, 0.18, 0.012, steelDark, 0.16, 1.185, -0.114, g).castShadow = false;  // front faceplate
    const oscCv = document.createElement('canvas');
    oscCv.width = 128; oscCv.height = 96;
    const oscTex = new THREE.CanvasTexture(oscCv);
    const osc = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.135), new THREE.MeshBasicMaterial({ map: oscTex }));
    osc.position.set(0.10, 1.19, -0.106); g.add(osc);
    workshopScope = { cv: oscCv, tex: oscTex };
    // Oscilloscope rotary knobs & BNC probe jacks
    for (let k = 0; k < 3; k++) {
        const kn = cyl(0.012, 0.013, 0.014, 12, mat.plastic(0x334155, 0.4), 0.255 + (k % 2) * 0.042, 1.225 - Math.floor(k / 2) * 0.045, -0.106, g);
        kn.rotation.x = Math.PI / 2; kn.castShadow = false;
    }
    // Red & black handheld Digital Multimeter resting on its kickstand on the right benchtop
    const dmm = new THREE.Group();
    dmm.position.set(0.34, 0.875, 0.12);
    dmm.rotation.x = -0.45; dmm.rotation.y = -0.28;
    g.add(dmm);
    box(0.095, 0.155, 0.036, mat.plastic(0xdc2626, 0.40), 0, 0, 0, dmm);
    box(0.080, 0.140, 0.040, steelDark, 0, 0, 0.002, dmm).castShadow = false;
    box(0.068, 0.042, 0.006, mat.emissive(0x86efac, 0.7), 0, 0.040, 0.022, dmm).castShadow = false;
    const dmmDial = cyl(0.022, 0.022, 0.010, 14, mat.plastic(0x334155, 0.4), 0, -0.015, 0.024, dmm);
    dmmDial.rotation.x = Math.PI / 2; dmmDial.castShadow = false;

    // --- 7. Compact 4-node Raspberry Pi Cluster on rear riser + Logic Analyzer ---
    for (let i = 0; i < 4; i++) {
        box(0.15, 0.014, 0.10, mat.plastic(0x166534, 0.45), 0.56, 1.095 + i * 0.042, -0.21, g).castShadow = false;
        const led = box(0.022, 0.010, 0.020, mat.emissive(i % 2 ? NEON.lime : NEON.cyan, 1.8),
                        0.60, 1.104 + i * 0.042, -0.17, g);
        led.castShadow = false;
        workshopLeds.push({ m: led.material, phase: i * 1.3 });
    }
    box(0.13, 0.030, 0.09, steelDark, 0.58, 0.845, 0.10, g).castShadow = false;
    [0xff2a3c, 0xff8200, NEON.yellow, NEON.lime, NEON.cyan].forEach(function (c, i) {
        box(0.006, 0.006, 0.11, mat.emissive(c, 1.1), 0.53 + i * 0.018, 0.845, 0.18, g).castShadow = false;
    });

    // --- 8. Simple Workshop Lab Chair / Swivel Stool tucked neatly in front of the bench ---
    const wChair = new THREE.Group();
    wChair.position.set(-0.08, 0, 0.62);
    wChair.rotation.y = 0.14;
    g.add(wChair);
    const chBaseM = mat.metal(0x20242e, 0.36);
    const chPadM  = mat.fabric(0x1b202c);
    // 5-star caster base + pneumatic stem + chrome foot-ring
    cyl(0.032, 0.038, 0.055, 14, chBaseM, 0, 0.08, 0, wChair);
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = box(0.026, 0.022, 0.24, chBaseM, Math.sin(a) * 0.12, 0.072, Math.cos(a) * 0.12, wChair);
        sp.rotation.y = a;
        cyl(0.022, 0.022, 0.026, 10, mat.rubber(0x0b0c10), Math.sin(a) * 0.23, 0.022, Math.cos(a) * 0.23, wChair);
    }
    cyl(0.020, 0.024, 0.38, 14, chrome, 0, 0.28, 0, wChair);
    const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.009, 8, 22), chrome);
    fRing.rotation.x = Math.PI / 2; fRing.position.y = 0.20; wChair.add(fRing);
    // Cushioned round/contoured seat + simple low-profile curved backrest
    cyl(0.20, 0.19, 0.055, 22, chPadM, 0, 0.49, 0, wChair);
    cyl(0.205, 0.205, 0.014, 22, chBaseM, 0, 0.46, 0, wChair);
    box(0.036, 0.26, 0.020, chBaseM, 0, 0.59, 0.19, wChair);              // rear back bar
    box(0.32, 0.14, 0.042, chPadM,  0, 0.72, 0.18, wChair);               // simple padded backrest
    box(0.13, 0.036, 0.075, mat.plastic(0xf8fafc, 0.4), 0.16, 0.855, 0.20, g).castShadow = false;
    box(0.065, 0.010, 0.046, mat.emissive(0xff8200, 2.0), 0.14, 0.876, 0.20, g).castShadow = false;

    interactive(g, '\u{1F525} SOLDERING STATION // PLAY PCB SOLDER MASTER', function () {
        if (window.openSolderGame) { window.openSolderGame(); }
        else if (window.openWorkshopBench) { window.openWorkshopBench(); }
    }, NEON.lime);
    return g;
}

let workshopScope = null;
const workshopLeds = [];
let workshopTick = -1;

/* Simulated scope trace. Throttled to a few frames a second; the canvas is
   reused, never recreated. */
function updateWorkshop(t) {
    for (let i = 0; i < workshopLeds.length; i++) {
        workshopLeds[i].m.emissiveIntensity = Math.sin(t * 6 + workshopLeds[i].phase) > 0 ? 2.1 : 0.25;
    }
    if (!workshopScope) return;
    const k = Math.floor(t * 8);
    if (k === workshopTick) return;
    workshopTick = k;
    const x = workshopScope.ctx || (workshopScope.ctx = workshopScope.cv.getContext('2d'));
    x.fillStyle = '#03120b'; x.fillRect(0, 0, 128, 96);
    x.strokeStyle = 'rgba(57,255,20,0.18)'; x.lineWidth = 1;
    for (let gx = 0; gx < 128; gx += 16) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 96); x.stroke(); }
    for (let gy = 0; gy < 96; gy += 16) { x.beginPath(); x.moveTo(0, gy); x.lineTo(128, gy); x.stroke(); }
    x.strokeStyle = '#39ff14'; x.lineWidth = 2; x.beginPath();
    for (let px2 = 0; px2 < 128; px2 += 2) {
        const y = 48 + Math.sin(px2 * 0.14 + t * 7) * 22 + Math.cos(px2 * 0.06 - t * 3.5) * 7;
        px2 === 0 ? x.moveTo(px2, y) : x.lineTo(px2, y);
    }
    x.stroke();
    workshopScope.tex.needsUpdate = true;
}


/* ---------------------------------------------------------------
   TECH PLUSHIE ON A NEON BEANBAG

   An original cute gadget-shaped mascot - rounded body, pixel face,
   orange accents - not a copy of any product's branding. Sized down to
   a 0.75m beanbag.

   Moved from the old front nook at (0.80, 5.00), where only five of its
   eight bounding corners were inside the frame, to the open floor at
   (2.50, 3.20): seven of eight corners in view and a clear 8cm to the
   media cabinet.
   --------------------------------------------------------------- */
let plushGroup = null, plushFaceTex = null, plushFaceCv = null;
let plushSquish = 0, plushWave = 0, plushFace = 0, plushWaveRing = null;


/* Shared detailed Indigo Nintendo GameCube controller builder (used on both the
   purple floor seat cushion and the wooden TV table!). Returns { group, cordBoot }. */
function createDetailedGameCubeController() {
    const indigo   = mat.plastic(0x4b3f91, 0.30);
    const indigoDk = mat.plastic(0x352b70, 0.42);
    const faceGrey = mat.plastic(0xd7dae2, 0.40);
    const whiteMat = mat.plastic(0xf2f4f8, 0.36);

    const pad = new THREE.Group();
    const padBody = new THREE.Mesh(new THREE.SphereGeometry(0.046, 22, 16), indigo);
    padBody.scale.set(1.44, 0.34, 0.78); padBody.castShadow = true; pad.add(padBody);
    [-1, 1].forEach(function (s) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.031, 18, 14), indigo);
        wing.scale.set(1.08, 0.48, 1.06);
        wing.position.set(s * 0.050, 0.002, -0.004);
        pad.add(wing);
        const gripG = new THREE.Group();
        gripG.position.set(s * 0.056, -0.002, 0.038);
        gripG.rotation.order = 'YXZ';
        gripG.rotation.y = s * 0.22;
        gripG.rotation.x = Math.PI / 2 - 0.08;
        pad.add(gripG);
        cyl(0.0125, 0.019, 0.088, 18, indigo, 0, 0, 0, gripG);
        sph(0.0125, 16, indigo, 0,  0.044, 0, gripG);
        sph(0.0190, 14, indigo, 0, -0.044, 0, gripG);
        const subPod = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), indigo);
        subPod.scale.set(1.02, 0.54, 1.02);
        subPod.position.set(s * 0.027, -0.001, 0.025);
        pad.add(subPod);
    });
    // Dual contoured analog L & R triggers with rounded top shoulder ridges
    [-1, 1].forEach(function (s) {
        const trig = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.022, 6, 12), faceGrey);
        trig.rotation.z = Math.PI / 2;
        trig.rotation.y = -s * 0.22;
        trig.position.set(s * 0.046, 0.007, -0.038);
        pad.add(trig);
    });
    // Glossy royal-purple Z bumper perched slightly forward above R trigger
    const zBump = new THREE.Mesh(new THREE.CapsuleGeometry(0.0038, 0.016, 6, 10), mat.plastic(0x6d5efc, 0.24));
    zBump.rotation.z = Math.PI / 2; zBump.rotation.y = -0.22;
    zBump.position.set(0.049, 0.0145, -0.032);
    zBump.castShadow = false; pad.add(zBump);

    const cordBoot = cyl(0.0038, 0.0048, 0.018, 12, mat.rubber(0x16171d), 0, 0.002, -0.041, pad);
    cordBoot.rotation.x = Math.PI / 2; cordBoot.castShadow = false;

    // Subtle molded center bridge shell seam & face wells around A/B/X/Y and D-pad
    const abxyWell = cyl(0.024, 0.025, 0.003, 24, indigoDk, 0.047, 0.0125, -0.005, pad);
    abxyWell.castShadow = false;
    const dpadWell = cyl(0.016, 0.017, 0.003, 20, indigoDk, -0.027, 0.0115, 0.025, pad);
    dpadWell.castShadow = false;

    const pcCv = document.createElement('canvas');
    pcCv.width = 256; pcCv.height = 64;
    const pcx = pcCv.getContext('2d');
    pcx.clearRect(0, 0, 256, 64);
    pcx.fillStyle = '#e5e7eb';
    pcx.textAlign = 'center';
    pcx.font = 'bold 18px Arial, sans-serif';
    pcx.fillText('NINTENDO', 128, 24);
    pcx.font = 'bold 26px Arial, sans-serif';
    pcx.fillText('GAMECUBE', 128, 50);
    const pcTex = new THREE.CanvasTexture(pcCv);
    pcTex.colorSpace = THREE.SRGBColorSpace;
    const padLogo = new THREE.Mesh(
        new THREE.PlaneGeometry(0.056, 0.014),
        new THREE.MeshBasicMaterial({ map: pcTex, transparent: true })
    );
    padLogo.rotation.x = -Math.PI / 2;
    padLogo.position.set(0, 0.0176, -0.021);
    pad.add(padLogo);

    // Helper for crisp letter-stamped GameCube button caps
    const makeBtnCapTex = (letter, bg, fg) => {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
        const cx = cv.getContext('2d');
        cx.fillStyle = bg; cx.beginPath(); cx.arc(32, 32, 32, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = fg; cx.font = 'bold 38px Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText(letter, 32, 35);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    };

    // Authentic white octagonal analog gate + concentric ridged grey rubber thumbstick
    cyl(0.0158, 0.0168, 0.004, 8, whiteMat, -0.050, 0.015, -0.006, pad).castShadow = false;
    cyl(0.0048, 0.0055, 0.011, 12, faceGrey, -0.050, 0.018, -0.006, pad).castShadow = false;
    cyl(0.0114, 0.0108, 0.005, 22, mat.rubber(0xcbd5e1), -0.050, 0.024, -0.006, pad).castShadow = false;
    [0.0084, 0.0052].forEach(function (rr) {
        const stickRing = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.0011, 8, 22), whiteMat);
        stickRing.rotation.x = Math.PI / 2;
        stickRing.position.set(-0.050, 0.0268, -0.006);
        stickRing.castShadow = false; pad.add(stickRing);
    });

    // Gray sculpted cross D-pad with slight recessed center dimple
    box(0.021, 0.006, 0.0065, faceGrey, -0.027, 0.014, 0.025, pad).castShadow = false;
    box(0.0065, 0.006, 0.021, faceGrey, -0.027, 0.014, 0.025, pad).castShadow = false;
    cyl(0.0032, 0.0032, 0.002, 12, indigoDk, -0.027, 0.0172, 0.025, pad).castShadow = false;

    // Recessed START/PAUSE pill + micro label
    cyl(0.0050, 0.0054, 0.004, 14, indigoDk, 0, 0.0152, -0.002, pad).castShadow = false;
    cyl(0.0042, 0.0046, 0.006, 14, whiteMat, 0, 0.0168, -0.002, pad).castShadow = false;

    // A / B / X / Y buttons with crisp printed letters & authentic kidney shapes!
    const aCap = new THREE.Mesh(
        new THREE.CircleGeometry(0.0112, 24),
        new THREE.MeshBasicMaterial({ map: makeBtnCapTex('A', '#14b86a', '#064e3b') })
    );
    aCap.rotation.x = -Math.PI / 2; aCap.position.set(0.048, 0.0208, -0.004); pad.add(aCap);
    cyl(0.0118, 0.0124, 0.009, 24, mat.plastic(0x14b86a, 0.18),  0.048, 0.016, -0.004, pad).castShadow = false;

    const bCap = new THREE.Mesh(
        new THREE.CircleGeometry(0.0064, 18),
        new THREE.MeshBasicMaterial({ map: makeBtnCapTex('B', '#e53935', '#fef2f2') })
    );
    bCap.rotation.x = -Math.PI / 2; bCap.position.set(0.030, 0.0193, 0.008); pad.add(bCap);
    cyl(0.0068, 0.0074, 0.008, 20, mat.plastic(0xe53935, 0.20),  0.030, 0.015,  0.008, pad).castShadow = false;

    const xBtn = new THREE.Mesh(new THREE.CapsuleGeometry(0.0040, 0.0122, 6, 14), faceGrey);
    xBtn.rotation.x = Math.PI / 2; xBtn.rotation.z = 0.26;
    xBtn.position.set(0.0648, 0.0165, -0.006); xBtn.castShadow = false; pad.add(xBtn);
    const yBtn = new THREE.Mesh(new THREE.CapsuleGeometry(0.0040, 0.0122, 6, 14), faceGrey);
    yBtn.rotation.z = Math.PI / 2; yBtn.rotation.y = -0.24;
    yBtn.position.set(0.0465, 0.0165, -0.0218); yBtn.castShadow = false; pad.add(yBtn);

    // Iconic Yellow C-stick with octagonal gate & flat-top "C" cap
    cyl(0.0126, 0.0136, 0.004, 8, indigoDk, 0.027, 0.013, 0.025, pad).castShadow = false;
    cyl(0.0052, 0.0058, 0.010, 12, mat.plastic(0xfacc15, 0.24), 0.027, 0.016, 0.025, pad).castShadow = false;
    cyl(0.0084, 0.0076, 0.004, 18, mat.plastic(0xfde047, 0.20), 0.027, 0.0215, 0.025, pad).castShadow = false;
    const cCap = new THREE.Mesh(
        new THREE.CircleGeometry(0.0068, 16),
        new THREE.MeshBasicMaterial({ map: makeBtnCapTex('C', '#fde047', '#92400e') })
    );
    cCap.rotation.x = -Math.PI / 2; cCap.position.set(0.027, 0.0238, 0.025); pad.add(cCap);

    return { group: pad, cordBoot: cordBoot };
}

function buildPlushie() {
    // Simple Cozy Floor Seat Cushion + Indigo GameCube Controller nestled cleanly
    // between the Habitat Pod (0.55, 0.75) and the Wooden TV Table (3.50, 1.25)!
    const g = group('plushie', 2.45, 0, 0.95);
    g.rotation.y = 0.06;

    plushGroup = null;
    plushWaveRing = null;

    // --- 1. Simple Tufted Floor Seat Cushion (rounded square pillow, neat & understated) ---
    const cushM = mat.fabric(0x281c45);
    const trimM = mat.plastic(0x00d4e6, 0.45);
    const tuftM = mat.plastic(0x140d26, 0.65);

    const cW = 0.62, cD = 0.62, cR = 0.12;
    const cShape = new THREE.Shape();
    cShape.moveTo(-cW / 2 + cR, -cD / 2);
    cShape.lineTo( cW / 2 - cR, -cD / 2);
    cShape.quadraticCurveTo( cW / 2, -cD / 2,  cW / 2, -cD / 2 + cR);
    cShape.lineTo( cW / 2,  cD / 2 - cR);
    cShape.quadraticCurveTo( cW / 2,  cD / 2,  cW / 2 - cR,  cD / 2);
    cShape.lineTo(-cW / 2 + cR,  cD / 2);
    cShape.quadraticCurveTo(-cW / 2,  cD / 2, -cW / 2,  cD / 2 - cR);
    cShape.lineTo(-cW / 2, -cD / 2 + cR);
    cShape.quadraticCurveTo(-cW / 2, -cD / 2, -cW / 2 + cR, -cD / 2);

    const cGeo = new THREE.ExtrudeGeometry(cShape, {
        depth: 0.095, bevelEnabled: true, bevelThickness: 0.032, bevelSize: 0.032, bevelSegments: 4
    });
    cGeo.rotateX(-Math.PI / 2);
    const cushion = new THREE.Mesh(cGeo, cushM);
    cushion.position.set(0, 0.032, 0);
    cushion.castShadow = true; cushion.receiveShadow = true;
    g.add(cushion);
    // Subtle cyan stitched edge piping + 4 classic tufted buttons on top
    box(0.64, 0.010, 0.64, trimM, 0, 0.080, 0, g).castShadow = false;
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(function ([tx, tz]) {
        cyl(0.018, 0.018, 0.010, 12, tuftM, tx, 0.158, tz, g).castShadow = false;
    });

    // --- 2. Detailed Indigo GameCube Controller (shared model!) resting beside the cushion ---
    const floorGc = createDetailedGameCubeController();
    const gc = floorGc.group;
    gc.position.set(0.06, 0.026, 0.48);
    gc.rotation.y = 0.55;
    gc.scale.setScalar(1.38);
    g.add(gc);
    // Smooth cord emerging directly out of cordBoot collar back toward the TV cabinet
    gc.updateMatrixWorld(true);
    const floorCordCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.002, -0.046),
        new THREE.Vector3(0.005, -0.006, -0.085),
        new THREE.Vector3(0.045, -0.014, -0.135),
        new THREE.Vector3(0.110, -0.016, -0.175)
    ]);
    const floorCord = new THREE.Mesh(new THREE.TubeGeometry(floorCordCurve, 20, 0.0030, 8, false), mat.rubber(0x16171d));
    floorCord.castShadow = false;
    gc.add(floorCord);

    interactive(g, '🎮 SEAT CUSHION & GAMECUBE CONTROLLER // PLAY CRITTER SMASH MELEE', function () {
        window.playSfx && window.playSfx('click');
        if (window.openSmashGame) window.openSmashGame();
        else if (window.openWindow) window.openWindow('win-arcade');
    }, NEON.cyan);
    return g;
}

const PLUSH_FACES = [
    { mood: 'happy',  mode: 'Sub-GHz',  text: '433.92 MHz IDLE' },
    { mood: 'wink',   mode: 'NFC',      text: 'PAW BADGE OK!' },
    { mood: 'code',   mode: 'BadUSB',   text: 'CRITTER LAB' },
    { mood: 'sleep',  mode: 'GPIO',     text: 'LVL 9 DOLPHIN' }
];
function drawPlushFace(i) {
    if (!plushFaceCv) return;
    const f = PLUSH_FACES[i % PLUSH_FACES.length];
    const x = plushFaceCv.getContext('2d');
    // Authentic backlit Flipper orange monochrome LCD
    x.fillStyle = '#ff8c00'; x.fillRect(0, 0, 256, 128);
    // Subtle LCD pixel grid border
    x.strokeStyle = '#241000'; x.lineWidth = 4; x.strokeRect(4, 4, 248, 120);
    // Top Flipper status bar (SD icon, mode label, battery gauge)
    x.fillStyle = '#1a0a00';
    x.fillRect(10, 10, 236, 18);
    x.fillStyle = '#ff8c00';
    x.font = 'bold 12px monospace'; x.textAlign = 'left';
    x.fillText('SD  ' + f.mode, 16, 23);
    // Battery icon at top-right
    x.strokeStyle = '#ff8c00'; x.lineWidth = 2;
    x.strokeRect(212, 13, 24, 11);
    x.fillRect(215, 16, 16, 5);
    x.fillRect(237, 16, 3, 5);

    // Pixel-art Flipper Cyber-Dolphin silhouette in center
    x.fillStyle = '#1a0a00';
    // Dolphin body + snout + dorsal fin + tail fluke
    x.fillRect(76, 52, 88, 30);
    x.fillRect(92, 42, 60, 12);
    x.fillRect(116, 32, 18, 12);   // dorsal fin
    x.fillRect(160, 62, 24, 14);   // snout
    x.fillRect(54, 58, 24, 12);    // tail stalk
    x.fillRect(42, 46, 16, 14);    // upper tail fluke
    x.fillRect(42, 68, 16, 14);    // lower tail fluke
    x.fillRect(114, 80, 22, 10);   // belly fin
    // Eye & smile pixel cutout in orange
    x.fillStyle = '#ff8c00';
    if (f.mood === 'sleep') {
        x.fillRect(142, 58, 12, 4);
    } else if (f.mood === 'wink') {
        x.fillRect(142, 56, 10, 4);
        x.fillRect(146, 52, 4, 4);
    } else {
        x.fillRect(142, 54, 9, 9);
        x.fillStyle = '#1a0a00';
        x.fillRect(145, 57, 4, 4);
        x.fillStyle = '#ff8c00';
    }
    x.fillRect(156, 68, 16, 4);    // dolphin grin
    // Bottom caption bar
    x.fillStyle = '#1a0a00';
    x.font = 'bold 14px monospace'; x.textAlign = 'center';
    x.fillText(f.text, 128, 114);
    plushFaceTex.needsUpdate = true;
}

function updatePlushie(t, dt) {
    if (!plushGroup) return;
    if (plushSquish > 0) {
        plushSquish = Math.max(0, plushSquish - dt * 1.9);
        const sq = Math.sin(plushSquish * Math.PI);           // squish then bounce back
        plushGroup.scale.set(1 + sq * 0.17, 1 - sq * 0.20, 1 + sq * 0.15);
        plushGroup.position.y = 0.50 + Math.max(0, Math.sin(plushSquish * Math.PI * 2)) * 0.07;
    } else {
        const br = Math.sin(t * 2.0) * 0.022;                 // idle breathing
        plushGroup.scale.set(1 + br, 1 - br, 1 + br);
        plushGroup.position.y = 0.50;
    }
    if (plushWave > 0 && plushWaveRing) {
        plushWave = Math.max(0, plushWave - dt * 1.1);
        const prog = 1 - plushWave;
        plushWaveRing.scale.setScalar(1 + prog * 2.4);
        plushWaveRing.material.opacity = plushWave * 0.8;
    } else if (plushWaveRing) {
        plushWaveRing.material.opacity = 0;
    }
}


/* ---------------------------------------------------------------
   CYBER-ROVER - autonomous floor patrol

   Runs its own oval on the open floorboards at (3.30, 3.85) with 1.25 x
   0.85m radii, which the free-space sweep showed clear of the coffee
   table, the media cabinet, the bookshelf and the pinball bay. It keeps
   entirely separate state from the flying drone: different variables,
   different route, different update function.
   --------------------------------------------------------------- */
/* ---------------------------------------------------------------
   CYBER-ROVER PATROL ROUTE

   A room-wide circuit, not a decorative circle. It was not hand-drawn:
   the route was solved against the FINAL furniture layout (after the
   pinball cabinet and the electronics bench were relocated) by

     1. sampling the floor on a 10cm grid, marking a cell navigable only
        if the rover's 0.44 x 0.52m footprint clears every object in its
        own height band by 7cm AND the cell is inside the fixed camera
        frame,
     2. taking the largest connected component of those cells - 12.74m2
        of floor, spanning x -3.5..5.9 and z -3.5..2.2,
     3. snapping a marker for every landmark that component can actually
        reach (gaming desk, arcade, dome, bookshelf, pod, plushie, media
        cabinet, fireplace, server rack, printer) into it, each placed at
        the closest spot that still keeps 7cm of clearance, so calling at
        a landmark never sets the lap's minimum on its own,
     4. Dijkstra between consecutive markers over a cost that charges
        heavily for driving close to anything, so the route runs down the
        middle of a corridor and accepts a squeeze only at a real pinch,
     5. Douglas-Peucker to keep the tour's shape (a line-of-sight
        shortcut straightens out exactly the excursions that give the
        patrol its coverage), then densifying to 0.3m spacing, and
     6. re-verifying the closed Catmull-Rom itself - not the waypoints -
        with the rover as an ORIENTED rectangle at the path's own heading.

   Measured on the FINAL layout: 146 waypoints, 39.69m a lap (~94s at
   0.42 m/s), spanning 8.03 x 4.77m, minimum clearance 3.2cm, zero
   intersections, zero points outside the camera frame at either 16:10 or
   16:9, and 99.9 per cent of that component within 1.0m of the route.

   One landmark is deliberately NOT on the route. The pinball cabinet
   stands in a part of the floor that is cut off from the main area by a
   0.465m gap between the fridge and the ottoman. The rover is 0.425m wide
   and sweeps a 0.609m circle when it turns, so it cannot thread that gap,
   and forcing it through would mean driving through furniture. It calls as
   close as the geometry allows instead (1.96m).

   Re-validated after the coffee table and the electronics bench changed
   places: the navigable component comes out at 12.74m2 again and every
   figure above is unchanged, because the patrol region only reaches z 2.17
   and both pieces sit forward of that. Re-solving from scratch on the new
   layout produced an equivalent route (144 waypoints, 39.35m, same extent,
   same 99.9 per cent coverage, zero collisions), so this one is kept - it
   is the one that has also passed the yaw-dynamics check at 2, 10, 30, 60
   and 120 fps.

   The swap brought the bench much nearer the patrol - 1.53m from the route,
   against 2.47m before - but still outside the 1.2m that counts as a call,
   so the zone tally stays at 10 of 12. It is not counted as visited.

   The flying drone keeps entirely separate state and is untouched.
   --------------------------------------------------------------- */
const ROVER_ROUTE = [
    [-0.45, -1.58],
    [ 0.14, -1.90],
    [ 0.78, -1.88],
    [ 1.18, -1.55],
    [ 1.16, -1.10],
    [ 0.78, -0.88],
    [ 0.22, -0.86],
    [-0.38, -0.96],
    [-0.66, -1.26]
];
const ROVER_SPEED = 0.42;              // m/s along the path

let roverGroup = null, roverLidar = null, roverWheels = [];
let roverHeadlight = null, roverRadarRing = null, roverDockGroup = null, roverDockLed = null;
let roverChargeSegs = [], roverAntennaTip = null;
let roverPath = [], roverLoopLen = 0, roverDist = 0;
let roverYaw = 0, roverScanUntil = -1, roverPauseUntil = -1, roverNextPause = 7;
let roverPatrolEnabled = true, roverHeadlightsFlashUntil = -1, roverHeadlightsOn = true;
let roverDocked = false, roverReturning = false, roverUndocking = false, roverCharging = false;
let roverRadarPulseAt = -10;
let roverBattery = 92;
let roverTotalDist = 0, roverObstaclesAvoided = 0, roverZoneName = 'Desk Front';
let roverObstaclesCache = [], roverObstaclesBuiltAt = -1;
let roverCurrentTarget = null, roverVisitedMask = 0, roverStuckTime = 0;
let roverNavPhase = 'turn', roverBestDist = Infinity, roverBestDistTime = 0;
let roverUserPaused = false, roverChargeCycles = 1;

// Whole-room exploration waypoints covering open corridors across the entire room
const ROVER_EXPLORE_ZONES = [
    { x: -0.45, z: -1.55, name: 'Desk Front' },
    { x:  0.85, z: -1.55, name: 'Server Rack Corridor' },
    { x:  1.95, z: -1.25, name: 'Northeast Aisle' },
    { x:  2.20, z:  0.15, name: 'TV & GameCube Side' },
    { x:  1.85, z:  1.75, name: 'East Lounge Edge' },
    { x:  0.40, z:  1.95, name: 'Center Rug Edge' },
    { x: -0.75, z:  1.45, name: 'Smart Table Aisle' },
    { x: -2.05, z:  1.20, name: 'Arcade & Trophy Zone' },
    { x: -2.15, z: -0.35, name: 'West Corridor' },
    { x: -1.80, z: -1.65, name: 'Fireplace Front' },
    { x:  0.10, z: -0.15, name: 'Center Floor' },
    { x:  1.25, z:  0.75, name: 'Southeast Corridor' }
];
const ROVER_CLEAR_MARGIN = 0.28;
const ROVER_ROOM_BOUNDS = { minX: -3.25, maxX: 3.15, minZ: -3.15, maxZ: 3.45 };

function collectRoverObstacles(force) {
    if (!force && roverObstaclesCache.length && roverObstaclesBuiltAt >= 0) {
        return roverObstaclesCache;
    }
    const obs = [];
    const skipRe = /rover|floor|rug|carpet|wall|ceil|ceiling|light|lamp|drone|ambient|sky|dust|ember|spark|star|grid|beam|laser|ray|shadow|glow|strip|trim|smoke|steam|cloud|bubble/i;
    try {
        if (typeof scene !== 'undefined' && scene && scene.children && typeof THREE !== 'undefined' && THREE.Box3) {
            const boxTmp = new THREE.Box3();
            for (let i = 0; i < scene.children.length; i++) {
                const ch = scene.children[i];
                if (!ch || ch === roverGroup || ch === roverDockGroup || !ch.visible) continue;
                const nm = String(ch.name || '');
                if (skipRe.test(nm)) continue;
                // Only inspect likely floor-standing objects / groups
                try {
                    boxTmp.setFromObject(ch);
                } catch (_) { continue; }
                if (!isFinite(boxTmp.min.x) || !isFinite(boxTmp.max.x)) continue;
                const w = boxTmp.max.x - boxTmp.min.x;
                const d = boxTmp.max.z - boxTmp.min.z;
                const h = boxTmp.max.y - boxTmp.min.y;
                // Skip huge room shells, tiny debris, or elevated props above rover height
                if (boxTmp.min.y > 0.65 || boxTmp.max.y < 0.08) continue;
                if (w > 4.6 || d > 4.6 || (w < 0.08 && d < 0.08) || h < 0.06) continue;
                obs.push({
                    name: nm || 'Obstacle',
                    minX: boxTmp.min.x - ROVER_CLEAR_MARGIN,
                    maxX: boxTmp.max.x + ROVER_CLEAR_MARGIN,
                    minZ: boxTmp.min.z - ROVER_CLEAR_MARGIN,
                    maxZ: boxTmp.max.z + ROVER_CLEAR_MARGIN
                });
            }
        }
    } catch (_) {}
    roverObstaclesCache = obs;
    roverObstaclesBuiltAt = Date.now();
    return obs;
}

function isPointBlockedForRover(x, z, obs) {
    if (x < ROVER_ROOM_BOUNDS.minX || x > ROVER_ROOM_BOUNDS.maxX ||
        z < ROVER_ROOM_BOUNDS.minZ || z > ROVER_ROOM_BOUNDS.maxZ) return true;
    for (let i = 0; i < obs.length; i++) {
        const o = obs[i];
        if (x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ) return true;
    }
    return false;
}

function resolveRoverClearPosition(x, z, obs) {
    let cx = Math.max(ROVER_ROOM_BOUNDS.minX, Math.min(ROVER_ROOM_BOUNDS.maxX, x));
    let cz = Math.max(ROVER_ROOM_BOUNDS.minZ, Math.min(ROVER_ROOM_BOUNDS.maxZ, z));
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < obs.length; i++) {
            const o = obs[i];
            if (cx > o.minX && cx < o.maxX && cz > o.minZ && cz < o.maxZ) {
                hit = true;
                const dLeft = Math.abs(cx - o.minX);
                const dRight = Math.abs(o.maxX - cx);
                const dMinZ = Math.abs(cz - o.minZ);
                const dMaxZ = Math.abs(o.maxZ - cz);
                const m = Math.min(dLeft, dRight, dMinZ, dMaxZ);
                if (m === dLeft) cx = o.minX - 0.01;
                else if (m === dRight) cx = o.maxX + 0.01;
                else if (m === dMinZ) cz = o.minZ - 0.01;
                else cz = o.maxZ + 0.01;
            }
        }
    }
    cx = Math.max(ROVER_ROOM_BOUNDS.minX, Math.min(ROVER_ROOM_BOUNDS.maxX, cx));
    cz = Math.max(ROVER_ROOM_BOUNDS.minZ, Math.min(ROVER_ROOM_BOUNDS.maxZ, cz));
    return { x: cx, z: cz, collided: hit };
}

function pickNextRoverZone(curX, curZ) {
    const obs = collectRoverObstacles(false);
    const n = ROVER_EXPLORE_ZONES.length;
    if (roverVisitedMask === (1 << n) - 1) roverVisitedMask = 0;
    let bestIdx = -1, bestScore = -1e9;
    for (let i = 0; i < n; i++) {
        if (roverVisitedMask & (1 << i)) continue;
        const z = ROVER_EXPLORE_ZONES[i];
        const clr = resolveRoverClearPosition(z.x, z.z, obs);
        const dist = Math.hypot(clr.x - curX, clr.z - curZ);
        const oppQuad = ((clr.x * curX < 0) ? 1.5 : 0) + ((clr.z * curZ < 0) ? 1.5 : 0);
        // Favor distant reachable zones in a different room quadrant so rover never orbits
        const score = (dist >= 1.6 ? dist + 2.0 : dist * 0.4) + oppQuad + (clr.collided ? -2.5 : 1.0) + Math.random() * 0.9;
        if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    if (bestIdx < 0) { roverVisitedMask = 0; bestIdx = 0; }
    roverVisitedMask |= (1 << bestIdx);
    const chosen = ROVER_EXPLORE_ZONES[bestIdx];
    const safe = resolveRoverClearPosition(chosen.x, chosen.z, obs);
    roverZoneName = chosen.name;
    roverCurrentTarget = { x: safe.x, z: safe.z, name: chosen.name };
    roverNavPhase = 'turn';
    roverBestDist = Math.hypot(safe.x - curX, safe.z - curZ);
    roverBestDistTime = 0;
    return roverCurrentTarget;
}


let roverPlasmaBolts = [], roverEmpRing = null, roverEmpAt = -10, roverRecoilUntil = -10;
let intruderAlertActive = false, intruderAlertReason = '';
let alertStrobeRed = null, alertStrobeAmber = null;
const ROVER_DOCK_POS = { x: -0.95, z: -2.62 };
const ROVER_EXIT_POS = { x: -0.45, z: -1.58 };

/* Expand the waypoints into a dense polyline once, with a running arc
   length, so the rover travels at a constant speed however far apart the
   waypoints happen to be. */
function buildRoverPath() {
    const P = ROVER_ROUTE, n = P.length, pts = [];
    const cr = (p0, p1, p2, p3, t) => {
        const t2 = t * t, t3 = t2 * t;
        return [
            0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
                   (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
                   (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
            0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
                   (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
                   (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        ];
    };
    for (let i = 0; i < n; i++) {
        const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
        for (let k = 0; k < 12; k++) { pts.push(cr(p0, p1, p2, p3, k / 12)); }
    }
    roverPath = [];
    let cum = 0;
    for (let i = 0; i < pts.length; i++) {
        roverPath.push({ x: pts[i][0], z: pts[i][1], cum: cum });
        const q = pts[(i + 1) % pts.length];
        cum += Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]);
    }
    roverLoopLen = cum;
}

/* Where the rover is, a given distance along the loop. */
function roverAt(d) {
    const L = roverLoopLen;
    if (!L) { return { x: ROVER_ROUTE[0][0], z: ROVER_ROUTE[0][1] }; }
    d = ((d % L) + L) % L;
    let lo = 0, hi = roverPath.length - 1;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (roverPath[mid].cum <= d) { lo = mid; } else { hi = mid - 1; }
    }
    const a = roverPath[lo];
    const b = roverPath[(lo + 1) % roverPath.length];
    const bcum = (lo + 1 < roverPath.length) ? roverPath[lo + 1].cum : L;
    const seg = Math.max(1e-6, bcum - a.cum);
    const t = Math.min(1, Math.max(0, (d - a.cum) / seg));
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}

function buildRoverDock() {
    const d = group('roverDock', ROVER_DOCK_POS.x, 0, ROVER_DOCK_POS.z);
    roverDockGroup = d;
    const baseMat = mat.metal(0x1e2430, 0.45);
    const padMat  = mat.metal(0xb8c2d0, 0.25);
    const bumpMat = mat.plastic(0x141720, 0.55);

    // Sloped low-profile ramp base sitting flush under the right side of the desk
    box(0.56, 0.020, 0.62, baseMat, 0, 0.010, 0.04, d);
    const ramp = box(0.52, 0.014, 0.18, baseMat, 0, 0.008, 0.36, d);
    ramp.rotation.x = 0.09;
    // Metallic twin charging contact pads
    [-0.10, 0.10].forEach(function (cx) {
        box(0.065, 0.006, 0.24, padMat, cx, 0.022, 0.06, d).castShadow = false;
    });
    // Angled hooded bumper backstop + wing guide rails
    box(0.56, 0.24, 0.10, bumpMat, 0, 0.12, -0.24, d);
    const hood = box(0.56, 0.03, 0.18, baseMat, 0, 0.23, -0.14, d);
    hood.rotation.x = 0.18;
    [-0.26, 0.26].forEach(function (sx) {
        box(0.035, 0.08, 0.52, bumpMat, sx, 0.045, 0.02, d);
    });
    // Glowing status LED strip (amber idle / cyan approaching / pulsing green charging)
    roverDockLed = box(0.42, 0.022, 0.022, mat.emissive(0xfacc15, 2.0), 0, 0.19, -0.18, d);
    roverDockLed.castShadow = false;

    interactive(d, '🔋 ROVER CHARGING STATION // UNDER-DESK DOCK', function () {
        if (window.roverCommand) window.roverCommand('rechargeStation');
        if (window.openRoverCommand) window.openRoverCommand();
    }, NEON.lime);
    return d;
}

function buildRover() {
    buildRoverPath();
    buildRoverDock();
    const p0 = roverAt(0);
    const g = group('rover', p0.x, 0, p0.z);
    roverGroup = g;
    roverWheels = [];
    roverChargeSegs = [];

    const shell   = mat.plastic(0x1f2430, 0.40);
    const armorDk = mat.plastic(0x141720, 0.52);
    const metalSt = mat.metal(0x6b7280, 0.35);
    const hazardY = mat.plastic(0xf2c94c, 0.36);

    // Main beveled armored lower chassis + stepped top deck
    box(0.32, 0.10, 0.44, armorDk, 0, 0.10, 0, g);
    box(0.34, 0.055, 0.40, shell, 0, 0.165, -0.01, g);
    box(0.28, 0.016, 0.34, rgbMat(1.2), 0, 0.198, -0.01, g).castShadow = false;
    // Dual hazard trim side stripes
    [-1, 1].forEach(function (sx) {
        box(0.012, 0.022, 0.36, hazardY, sx * 0.172, 0.155, -0.01, g).castShadow = false;
    });

    // 6 rugged treaded wheels with hubcaps + visible rocker-bogie suspension struts
    [-0.195, 0.195].forEach(function (sx) {
        const sSign = sx > 0 ? 1 : -1;
        // Rocker-bogie strut beam
        box(0.018, 0.022, 0.34, metalSt, sSign * 0.165, 0.095, 0, g).castShadow = false;
        [-0.165, 0.0, 0.165].forEach(function (sz) {
            const w = cyl(0.058, 0.058, 0.048, 14, mat.rubber(0x14151a), sx, 0.058, sz, g);
            w.rotation.z = Math.PI / 2; w.castShadow = false;
            const hub = cyl(0.026, 0.026, 0.054, 10, metalSt, sx, 0.058, sz, g);
            hub.rotation.z = Math.PI / 2; hub.castShadow = false;
            roverWheels.push(w);
        });
    });

    // Articulated front camera mast + twin stereo lenses + glowing cyan optic bar
    cyl(0.016, 0.020, 0.12, 10, metalSt, 0, 0.25, 0.14, g);
    box(0.16, 0.052, 0.068, shell, 0, 0.315, 0.15, g);
    [-0.042, 0.042].forEach(function (lx) {
        const lens = cyl(0.016, 0.018, 0.022, 12, mat.metal(0x0b0e14, 0.2), lx, 0.315, 0.188, g);
        lens.rotation.x = Math.PI / 2; lens.castShadow = false;
        const eye = cyl(0.010, 0.010, 0.026, 10, mat.emissive(NEON.cyan, 2.2), lx, 0.315, 0.190, g);
        eye.rotation.x = Math.PI / 2; eye.castShadow = false;
    });
    roverHeadlight = box(0.28, 0.024, 0.018, mat.emissive(NEON.cyan, 1.9), 0, 0.168, 0.215, g);
    roverHeadlight.castShadow = false;

    // Detailed spinning LiDAR dome with protective guard ribs
    const lidarBase = cyl(0.082, 0.086, 0.022, 16, armorDk, 0, 0.212, 0.01, g);
    lidarBase.castShadow = false;
    roverLidar = cyl(0.068, 0.068, 0.058, 16, mat.emissive(NEON.lime, 2.0), 0, 0.250, 0.01, g);
    roverLidar.castShadow = false;
    [0, Math.PI / 2].forEach(function (rot) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.006, 6, 16, Math.PI), metalSt);
        rib.position.set(0, 0.222, 0.01);
        rib.rotation.y = rot;
        rib.castShadow = false;
        g.add(rib);
    });

    // Whip comms antenna with blinking red beacon tip
    cyl(0.003, 0.005, 0.26, 6, metalSt, -0.11, 0.32, -0.14, g).castShadow = false;
    roverAntennaTip = sph(0.011, 8, mat.emissive(0xff2a55, 2.4), -0.11, 0.455, -0.14, g);
    roverAntennaTip.castShadow = false;

    // Rear battery pack with 4 glowing segmented charge indicator LEDs
    box(0.26, 0.09, 0.08, armorDk, 0, 0.15, -0.22, g);
    for (let si = 0; si < 4; si++) {
        const seg = box(0.044, 0.020, 0.012, mat.emissive(NEON.lime, 2.0), -0.082 + si * 0.055, 0.16, -0.262, g);
        seg.castShadow = false;
        roverChargeSegs.push(seg);
    }

    // Expanding simulated radar pulse ring (hidden until Ping Radar is triggered)
    try {
        roverRadarRing = new THREE.Mesh(
            new THREE.RingGeometry(0.18, 0.23, 32),
            new THREE.MeshBasicMaterial({
                color: NEON.lime,
                transparent: true,
                opacity: 0.0,
                side: THREE.DoubleSide,
                depthWrite: false
            })
        );
        roverRadarRing.rotation.x = -Math.PI / 2;
        roverRadarRing.position.set(0, 0.03, 0);
        roverRadarRing.visible = false;
        g.add(roverRadarRing);
    } catch (_) { roverRadarRing = null; }

    // Ground attack FX pool: 3 plasma bolts + expanding cyan EMP floor shockwave
    try {
        roverPlasmaBolts = [];
        for (let pi = 0; pi < 3; pi++) {
            const bolt = new THREE.Mesh(
                new THREE.CapsuleGeometry(0.018, 0.12, 4, 8),
                mat.emissive(0xffaa00, 3.2)
            );
            bolt.rotation.x = Math.PI / 2;
            bolt.visible = false;
            bolt.castShadow = false;
            g.add(bolt);
            roverPlasmaBolts.push({ mesh: bolt, active: false, born: -10, delay: pi * 0.12 });
        }
        roverEmpRing = new THREE.Mesh(
            new THREE.RingGeometry(0.20, 0.30, 36),
            new THREE.MeshBasicMaterial({
                color: NEON.cyan, transparent: true, opacity: 0.0,
                side: THREE.DoubleSide, depthWrite: false
            })
        );
        roverEmpRing.rotation.x = -Math.PI / 2;
        roverEmpRing.position.set(0, 0.04, 0);
        roverEmpRing.visible = false;
        g.add(roverEmpRing);
    } catch (_) { roverPlasmaBolts = []; roverEmpRing = null; }

    interactive(g, '\u{1F916} CYBER-ROVER • OPEN COMMAND PANEL', function () {
        try {
            if (typeof clock !== 'undefined' && clock) {
                roverScanUntil = clock.getElapsedTime() + 2.8;
                roverRadarPulseAt = clock.getElapsedTime();
            }
        } catch (_) {}
        if (window.openRoverCommand) { window.openRoverCommand(); }
        else if (window.openRoverReport) { window.openRoverReport(); }
    }, NEON.lime);
    return g;
}

function updateRover(t, dt) {
    if (!roverGroup) { return; }
    let scanning = false;
    let paused = false;
    try {
        scanning = t < roverScanUntil;

        // Battery drain/charge cycle: auto-dock & recharge once battery hits <= 5%
        if (roverCharging || roverDocked) {
            roverBattery = Math.min(100, roverBattery + dt * 14.0);
            if (roverBattery >= 100) {
                roverChargeCycles++;
                roverCharging = false;
                roverDocked = false;
                roverUndocking = true;
                roverUserPaused = false;
            }
        } else if (roverPatrolEnabled && !roverReturning && !roverUndocking) {
            roverBattery = Math.max(0, roverBattery - dt * 0.38);
            if (roverBattery <= 5) {
                roverPatrolEnabled = false;
                roverReturning = true;
            }
        }

        // Stop now and then to look around when patrolling
        if (roverPatrolEnabled && !roverReturning && !roverUndocking && !roverDocked && !roverCharging && !scanning && t > roverNextPause) {
            roverPauseUntil = t + 1.8;
            roverNextPause = t + 16 + Math.random() * 6;
        }
        paused = scanning || (!roverPatrolEnabled && !roverReturning && !roverUndocking) || roverDocked || roverCharging || t < roverPauseUntil;

        let targetX = roverGroup.position.x;
        let targetZ = roverGroup.position.z;

        if (roverReturning) {
            // Drive smoothly straight under the desk to the charging dock
            const dx = ROVER_DOCK_POS.x - targetX;
            const dz = ROVER_DOCK_POS.z - targetZ;
            const dist = Math.hypot(dx, dz);
            const step = ROVER_SPEED * 1.45 * dt;
            if (dist <= step || dist < 0.06) {
                targetX = ROVER_DOCK_POS.x;
                targetZ = ROVER_DOCK_POS.z;
                roverReturning = false;
                roverDocked = true;
                roverCharging = true;
                roverYaw = 0; // face outward (+Z) ready to undock
            } else {
                targetX += (dx / dist) * step;
                targetZ += (dz / dist) * step;
                const tYaw = Math.atan2(dx, dz);
                let dYaw = tYaw - roverYaw;
                while (dYaw > Math.PI) { dYaw -= Math.PI * 2; }
                while (dYaw < -Math.PI) { dYaw += Math.PI * 2; }
                roverYaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, dYaw));
            }
            roverGroup.position.set(targetX, 0, targetZ);
        } else if (roverUndocking) {
            // Drive smoothly back out from under the desk to the open patrol loop
            const dx = ROVER_EXIT_POS.x - targetX;
            const dz = ROVER_EXIT_POS.z - targetZ;
            const dist = Math.hypot(dx, dz);
            const step = ROVER_SPEED * 1.25 * dt;
            if (dist <= step || dist < 0.08) {
                roverDist = 0;
                const p0 = roverAt(0), p1 = roverAt(0.32);
                roverYaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
                roverUndocking = false;
                roverPatrolEnabled = true;
            } else {
                targetX += (dx / dist) * step;
                targetZ += (dz / dist) * step;
                const tYaw = Math.atan2(dx, dz);
                let dYaw = tYaw - roverYaw;
                while (dYaw > Math.PI) { dYaw -= Math.PI * 2; }
                while (dYaw < -Math.PI) { dYaw += Math.PI * 2; }
                roverYaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, dYaw));
                roverGroup.position.set(targetX, 0, targetZ);
            }
        } else if (!roverDocked && !roverCharging) {
            // Smooth continuous open-floor circling oval patrol (zero clipping, fluid tangent steering)
            if (!paused && !roverUserPaused) {
                const here = roverAt(roverDist);
                const ahead = roverAt(roverDist + 0.32);
                let dy = Math.atan2(ahead.x - here.x, ahead.z - here.z) - roverYaw;
                while (dy > Math.PI) { dy -= Math.PI * 2; }
                while (dy < -Math.PI) { dy += Math.PI * 2; }
                const step = ROVER_SPEED * (roverMode === 'turbo' ? 1.85 : 1.0) * dt;
                roverDist += step;
                roverTotalDist += step;
                const p = roverAt(roverDist);
                roverGroup.position.set(p.x, 0, p.z);
                const maxTurn = 2.8 * dt;
                roverYaw += Math.max(-maxTurn, Math.min(maxTurn, dy));
                roverZoneName = (p.z < -1.1) ? 'Desk Front' : (p.x > 0.3 ? 'East Corridor' : 'Center Floor');
            }
        }
        roverGroup.rotation.y = roverYaw;
        // Intruder Alert mode: zero-shader-recompile emissive strobes + rapid LiDAR spin (NO dynamic PointLights!)
        if (intruderAlertActive) {
            if (!alertStrobeRed && scene) {
                const beaconGeo = new THREE.SphereGeometry(0.11, 10, 10);
                alertStrobeRed = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: 0xff1a35, transparent: true, opacity: 0.0, depthWrite: false }));
                alertStrobeRed.position.set(-1.5, 2.55, -2.1);
                alertStrobeRed.visible = false;
                scene.add(alertStrobeRed);
                alertStrobeAmber = new THREE.Mesh(beaconGeo, new THREE.MeshBasicMaterial({ color: 0xff9f0a, transparent: true, opacity: 0.0, depthWrite: false }));
                alertStrobeAmber.position.set(1.5, 2.55, -2.1);
                alertStrobeAmber.visible = false;
                scene.add(alertStrobeAmber);
            }
            const flash = Math.sin(t * 16) > 0;
            if (alertStrobeRed) { alertStrobeRed.visible = true; alertStrobeRed.material.opacity = flash ? 0.92 : 0.14; }
            if (alertStrobeAmber) { alertStrobeAmber.visible = true; alertStrobeAmber.material.opacity = flash ? 0.14 : 0.88; }
            if (roverLidar) roverLidar.rotation.y += dt * 14.0;
            if (roverHeadlight && roverHeadlight.material && roverHeadlight.material.emissive) {
                roverHeadlight.material.emissive.setHex(flash ? 0xff1a35 : 0xffaa00);
                roverHeadlight.material.emissiveIntensity = 3.0;
            }
            if (roverAntennaTip && roverAntennaTip.material && roverAntennaTip.material.emissive) {
                roverAntennaTip.material.emissive.setHex(flash ? 0xffaa00 : 0xff1a35);
            }
            if (t - roverRadarPulseAt > 1.2) roverRadarPulseAt = t;
        } else {
            if (alertStrobeRed && alertStrobeRed.visible) alertStrobeRed.visible = false;
            if (alertStrobeAmber && alertStrobeAmber.visible) alertStrobeAmber.visible = false;
        }

        // Headlight / sensor bar flash effect
        if (roverHeadlight && roverHeadlight.material) {
            if (t < roverHeadlightsFlashUntil) {
                roverHeadlight.material.emissiveIntensity = Math.sin(t * 22) > 0 ? 5.2 : 0.35;
            } else {
                roverHeadlight.material.emissiveIntensity = (roverCharging || roverDocked) ? 0.45 : (roverHeadlightsOn ? 1.9 : 0.12);
            }
        }

        // Antenna red beacon pulse
        if (roverAntennaTip && roverAntennaTip.material) {
            roverAntennaTip.material.emissiveIntensity = Math.sin(t * 5.5) > 0.4 ? 3.2 : 0.3;
        }

        // Rear battery pack segmented charge bar (4 LEDs)
        if (roverChargeSegs && roverChargeSegs.length) {
            for (let si = 0; si < roverChargeSegs.length; si++) {
                const seg = roverChargeSegs[si];
                if (!seg || !seg.material) continue;
                const thresh = (si + 1) * 25 - 12;
                const lit = roverBattery >= thresh;
                const pulse = (roverCharging && lit) ? (0.9 + Math.abs(Math.sin(t * 6 + si)) * 1.8) : (lit ? 1.8 : 0.12);
                seg.material.emissiveIntensity = pulse;
            }
        }

        // Dock station status LED bar
        if (roverDockLed && roverDockLed.material) {
            if (roverCharging) {
                if (roverDockLed.material.color && roverDockLed.material.color.setHex) roverDockLed.material.color.setHex(0x39ff14);
                if (roverDockLed.material.emissive && roverDockLed.material.emissive.setHex) roverDockLed.material.emissive.setHex(0x39ff14);
                roverDockLed.material.emissiveIntensity = 1.6 + Math.abs(Math.sin(t * 5.0)) * 1.8;
            } else if (roverReturning) {
                if (roverDockLed.material.color && roverDockLed.material.color.setHex) roverDockLed.material.color.setHex(0x00ffff);
                if (roverDockLed.material.emissive && roverDockLed.material.emissive.setHex) roverDockLed.material.emissive.setHex(0x00ffff);
                roverDockLed.material.emissiveIntensity = 2.0;
            } else {
                if (roverDockLed.material.color && roverDockLed.material.color.setHex) roverDockLed.material.color.setHex(0xfacc15);
                if (roverDockLed.material.emissive && roverDockLed.material.emissive.setHex) roverDockLed.material.emissive.setHex(0xfacc15);
                roverDockLed.material.emissiveIntensity = 1.1;
            }
        }

        // Expanding radar pulse ring animation
        if (roverRadarRing && roverRadarRing.material) {
            const age = t - roverRadarPulseAt;
            if (age >= 0 && age < 1.6) {
                const prog = age / 1.6;
                roverRadarRing.visible = true;
                const sc = 0.7 + prog * 5.2;
                roverRadarRing.scale.set(sc, sc, 1);
                roverRadarRing.material.opacity = (1 - prog) * 0.85;
            } else {
                roverRadarRing.visible = false;
                roverRadarRing.material.opacity = 0;
            }
        }

        // Ground attack 1: Plasma Turret Burst (3 rapid bolts forward from camera mast)
        if (roverPlasmaBolts && roverPlasmaBolts.length) {
            for (let pi = 0; pi < roverPlasmaBolts.length; pi++) {
                const pb = roverPlasmaBolts[pi];
                if (!pb || !pb.mesh) continue;
                const age = t - pb.born - pb.delay;
                if (pb.active && age >= 0 && age < 0.75) {
                    pb.mesh.visible = true;
                    pb.mesh.position.set(0, 0.31, 0.24 + age * 2.8);
                    if (pb.mesh.material) pb.mesh.material.emissiveIntensity = 3.6 - age * 2.4;
                } else if (age >= 0.75) {
                    pb.active = false;
                    pb.mesh.visible = false;
                }
            }
        }

        // Ground attack 2: EMP Floor Shockwave (expanding electric-cyan ring)
        if (roverEmpRing && roverEmpRing.material) {
            const eAge = t - roverEmpAt;
            if (eAge >= 0 && eAge < 1.1) {
                const p = eAge / 1.1;
                roverEmpRing.visible = true;
                const sc = 0.8 + p * 7.2;
                roverEmpRing.scale.set(sc, sc, 1);
                roverEmpRing.material.opacity = (1 - p) * 0.92;
            } else {
                roverEmpRing.visible = false;
                roverEmpRing.material.opacity = 0;
            }
        }
    } catch (_) {}

    if (roverLidar) {
        roverLidar.rotation.y += dt * (scanning ? 14 : 5);
        roverLidar.material.emissiveIntensity = scanning ? 2.6 + Math.sin(t * 16) * 1.2 : 1.8;
    }
    if (!paused) {
        for (let i = 0; i < roverWheels.length; i++) { roverWheels[i].rotation.x += dt * 7; }
    }
}

function buildExtraDecor() {
    buildCeilingTrain();
    buildPinball();
    buildWorkshop();
    buildPlushie();
    buildRover();
    buildHexWall();
    buildVinylTrio();
    buildHoloDisplay();
    buildCeilingRGB();
    buildDustMotes();
}

// ---------------------------------------------------------------
// SOC THREAT RADAR
//
// A procedurally drawn operations-centre display for the secondary monitor:
// a sweeping radar, a rolling event list and a few counters.
//
// It is a DEMONSTRATION. Every blip and counter comes from this function's
// own scripted sample data. Nothing here reads the visitor's computer,
// network, firewall or location, and no network request is made. The panel
// labels itself "SIMULATED FEED" on screen so it cannot be mistaken for a
// live security tool.
// ---------------------------------------------------------------
const SOC_EVENT_POOL = [
    ['phishing lure', 'blocked'],
    ['credential stuffing', 'blocked'],
    ['port scan', 'logged'],
    ['expired certificate', 'notice'],
    ['outdated plugin', 'patched'],
    ['brute force attempt', 'blocked'],
    ['suspicious attachment', 'quarantined'],
    ['DNS anomaly', 'logged']
];

function buildSocRadar(screenMesh) {
    const W = 256, H = 440;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    screenMesh.material = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff,
        emissiveIntensity: 1.15, roughness: 0.24, metalness: 0.0, toneMapped: true
    });

    // Scripted sample blips. Fixed count, so the display never grows.
    const blips = [];
    for (let i = 0; i < 7; i++) {
        blips.push({
            a: Math.random() * Math.PI * 2,
            r: 0.25 + Math.random() * 0.7,
            level: Math.random() < 0.25 ? 2 : (Math.random() < 0.5 ? 1 : 0)
        });
    }
    const events = [];
    let nextEvent = 0;
    let blocked = 1284, logged = 97;

    const draw = function (t) {
        const cx = W / 2, cy = 150, R = 104;

        ctx.fillStyle = '#04120b';
        ctx.fillRect(0, 0, W, H);

        // --- header
        ctx.fillStyle = '#39ff14';
        ctx.font = 'bold 15px monospace';
        ctx.fillText('SOC THREAT RADAR', 10, 22);
        ctx.fillStyle = '#fff01f';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('\u25cf SIMULATED FEED', 10, 38);
        ctx.fillStyle = '#5a7a68';
        ctx.font = '9px monospace';
        ctx.fillText('demo data \u2014 not your network', 10, 50);

        // --- radar rings
        ctx.strokeStyle = 'rgba(57,255,20,0.30)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
            ctx.beginPath(); ctx.arc(cx, cy, (R * i) / 3, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
        ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();

        // --- sweep
        const sweep = (t * 1.15) % (Math.PI * 2);
        const grad = ctx.createConicGradient ? null : null;
        for (let i = 0; i < 26; i++) {
            const a = sweep - i * 0.045;
            ctx.strokeStyle = 'rgba(57,255,20,' + (0.30 * (1 - i / 26)).toFixed(3) + ')';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke();
        }

        // --- blips, brightest just after the sweep passes them
        const COL = ['#39ff14', '#fff01f', '#ff3b6b'];
        blips.forEach(function (b) {
            let d = sweep - b.a;
            while (d < 0) { d += Math.PI * 2; }
            const fresh = Math.max(0, 1 - d / 1.5);
            const x = cx + Math.cos(b.a) * b.r * R;
            const y = cy + Math.sin(b.a) * b.r * R;
            ctx.fillStyle = COL[b.level];
            ctx.globalAlpha = 0.25 + fresh * 0.75;
            ctx.beginPath(); ctx.arc(x, y, 2.6 + b.level * 1.1 + fresh * 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        });

        // --- counters
        ctx.fillStyle = '#0a2416';
        ctx.fillRect(8, 268, W - 16, 34);
        ctx.strokeStyle = 'rgba(57,255,20,0.35)';
        ctx.strokeRect(8, 268, W - 16, 34);
        ctx.fillStyle = '#39ff14';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('BLOCKED ' + blocked, 16, 290);
        ctx.fillStyle = '#fff01f';
        ctx.fillText('LOGGED ' + logged, 150, 290);

        // --- rolling event list
        ctx.fillStyle = '#5a7a68';
        ctx.font = '9px monospace';
        ctx.fillText('RECENT SAMPLE EVENTS', 10, 322);
        ctx.font = '10px monospace';
        events.forEach(function (e, i) {
            ctx.globalAlpha = Math.max(0.25, 1 - i * 0.13);
            ctx.fillStyle = e.verdict === 'blocked' ? '#ff6b8f'
                          : e.verdict === 'quarantined' ? '#fff01f' : '#39ff14';
            ctx.fillText('\u2022 ' + e.kind, 12, 340 + i * 14);
            ctx.fillStyle = '#4a6a58';
            ctx.fillText(e.verdict, 176, 340 + i * 14);
            ctx.globalAlpha = 1;
        });

        tex.needsUpdate = true;
    };

    let lastSocDraw = -1;
    crib3d.ticks.push(function (t) {
        // Throttle SOC threat radar canvas redraws to 12Hz (~80% less CPU/GPU texture upload!)
        if (lastSocDraw >= 0 && (t - lastSocDraw) < 0.083) return;
        lastSocDraw = t;
        // Add a scripted event every couple of seconds, keeping the list short.
        if (t > nextEvent) {
            nextEvent = t + 1.8 + Math.random() * 1.6;
            const pick = SOC_EVENT_POOL[Math.floor(Math.random() * SOC_EVENT_POOL.length)];
            events.unshift({ kind: pick[0], verdict: pick[1] });
            if (events.length > 6) { events.pop(); }
            if (pick[1] === 'blocked') { blocked++; } else { logged++; }
            // Re-seat one blip so the radar keeps changing.
            const b = blips[Math.floor(Math.random() * blips.length)];
            b.a = Math.random() * Math.PI * 2;
            b.r = 0.25 + Math.random() * 0.7;
        }
        draw(t);
    });

    return screenMesh;
}

// ---------------------------------------------------------------
// ARCADE CABINET
// ---------------------------------------------------------------
function buildArcade() {
    // Against the left wall, angled toward the camera with clean clearance.
    const g = group('arcade', -3.20, 0, 3.25);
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

    // --- Marquee: high-res illuminated CyberCritters Arcade marquee graphic + hood
    const mqCv = document.createElement('canvas'); mqCv.width = 512; mqCv.height = 192;
    const mqx = mqCv.getContext('2d');
    const mqg = mqx.createLinearGradient(0, 0, 512, 192);
    mqg.addColorStop(0, '#1a0633'); mqg.addColorStop(0.5, '#3b0764'); mqg.addColorStop(1, '#0c1938');
    mqx.fillStyle = mqg; mqx.fillRect(0, 0, 512, 192);
    mqx.strokeStyle = '#ff00a0'; mqx.lineWidth = 8; mqx.strokeRect(8, 8, 496, 176);
    mqx.strokeStyle = '#00f3ff'; mqx.lineWidth = 3; mqx.strokeRect(18, 18, 476, 156);
    mqx.fillStyle = '#00f3ff'; mqx.font = 'bold 42px monospace'; mqx.textAlign = 'center';
    mqx.fillText('CYBERCRITTERS', 256, 86);
    mqx.fillStyle = '#facc15'; mqx.font = 'bold 34px monospace';
    mqx.fillText('★ ARCADE ★', 256, 134);
    mqx.fillStyle = '#39ff14'; mqx.font = 'bold 14px monospace';
    mqx.fillText('INSERT COIN  ·  1P / 2P READY', 256, 164);
    const mqTex = new THREE.CanvasTexture(mqCv); mqTex.colorSpace = THREE.SRGBColorSpace;
    const mqFace = new THREE.Mesh(
        new THREE.PlaneGeometry(W - 0.04, MARQ_HI - MARQ_LO - 0.03),
        new THREE.MeshStandardMaterial({ map: mqTex, emissiveMap: mqTex, emissive: 0xffffff, emissiveIntensity: 1.15, roughness: 0.25 })
    );
    mqFace.rotation.y = Math.PI;
    mqFace.position.set(0, (MARQ_HI + MARQ_LO) / 2, MARQ_X - 0.019);
    g.add(mqFace);
    box(W + 0.03, 0.035, 0.12, blackMat, 0, MARQ_HI + 0.01, MARQ_X + 0.04, g);
    box(W - 0.04, 0.02, 0.02, mat.emissive(NEON.cyan, 2.2),
        0, MARQ_LO + 0.01, MARQ_X - 0.012, g).castShadow = false;

    // --- Monitor: recessed behind a bezel, with live retro CRT attract-mode canvas + glass
    const bezel = box(W - 0.02, BEZEL_HI - BEZEL_LO, 0.05, blackMat,
                      0, (BEZEL_HI + BEZEL_LO) / 2, BEZEL_X + 0.02, g);
    bezel.receiveShadow = true;
    const scrCv = document.createElement('canvas'); scrCv.width = 256; scrCv.height = 192;
    const sc2 = scrCv.getContext('2d');
    sc2.fillStyle = '#040a1e'; sc2.fillRect(0, 0, 256, 192);
    // Synthwave horizon grid & stars
    sc2.strokeStyle = '#ff00a0'; sc2.lineWidth = 1.5;
    for (let r = 0; r < 6; r++) { const yy = 108 + r * 14; sc2.beginPath(); sc2.moveTo(0, yy); sc2.lineTo(256, yy); sc2.stroke(); }
    for (let c2 = -5; c2 <= 5; c2++) { sc2.beginPath(); sc2.moveTo(128 + c2 * 10, 108); sc2.lineTo(128 + c2 * 44, 192); sc2.stroke(); }
    sc2.fillStyle = '#facc15'; sc2.beginPath(); sc2.arc(128, 86, 26, Math.PI, 0); sc2.fill();
    sc2.fillStyle = '#00f3ff'; sc2.font = 'bold 20px monospace'; sc2.textAlign = 'center'; sc2.fillText('PRESS START', 128, 56);
    sc2.fillStyle = '#39ff14'; sc2.font = 'bold 12px monospace'; sc2.fillText('HIGH  0048200', 128, 178);
    const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
    const screen = box(W - 0.16, BEZEL_HI - BEZEL_LO - 0.08, 0.012,
                       new THREE.MeshStandardMaterial({ map: scrTex, emissiveMap: scrTex, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.2 }),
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

    // --- Detailed dual-slot coin door on lower body front (glowing 25¢ reject buttons!)
    box(0.32, 0.28, 0.030, mat.metal(0x282d38, 0.36), 0, 0.56, BODY_X - 0.014, g);
    box(0.28, 0.24, 0.012, mat.metal(0x4b5262, 0.34), 0, 0.56, BODY_X - 0.026, g);
    [-0.068, 0.068].forEach(function (x) {
        box(0.054, 0.062, 0.012, mat.emissive(0xff5500, 1.5), x, 0.625, BODY_X - 0.032, g).castShadow = false;
        box(0.018, 0.028, 0.008, blackMat, x, 0.625, BODY_X - 0.039, g).castShadow = false;
    });
    box(0.14, 0.052, 0.014, blackMat, 0, 0.485, BODY_X - 0.032, g).castShadow = false;
    const lock = cyl(0.012, 0.012, 0.016, 12, mat.metal(0xcbd5e1, 0.25), 0, 0.558, BODY_X - 0.032, g);
    lock.rotation.x = Math.PI / 2;

    // --- Kick plate with brushed guard strip + 4 heavy leveling feet
    box(W + 0.01, 0.10, 0.026, mat.metal(0x3a3f4a, 0.4), 0, 0.055, KICK_X - 0.012, g);
    box(W - 0.04, 0.014, 0.010, mat.emissive(NEON.cyan, 1.2), 0, 0.105, KICK_X - 0.020, g).castShadow = false;
    [[-0.28, KICK_X + 0.05], [0.28, KICK_X + 0.05], [-0.28, BACK - 0.06], [0.28, BACK - 0.06]].forEach(function (lf) {
        cyl(0.022, 0.025, 0.020, 10, blackMat, lf[0], 0.010, lf[1], g);
    });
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

    // Mirror the live game onto the cabinet screen (cached DOM lookups + 20Hz GPU upload throttle).
    let cachedArcadeCanvas = null, cachedArcadeWin = null, lastArcadeMirror = 0;
    crib3d.ticks.push(function (t) {
        if (!cachedArcadeCanvas) cachedArcadeCanvas = document.getElementById('arcadeCanvas');
        if (!cachedArcadeWin) cachedArcadeWin = document.getElementById('win-arcade');
        const running = cachedArcadeCanvas && cachedArcadeWin && !cachedArcadeWin.classList.contains('hidden');
        if (running) {
            if (!screen.userData.tex) {
                const tex = new THREE.CanvasTexture(cachedArcadeCanvas);
                tex.colorSpace = THREE.SRGBColorSpace;
                screen.userData.tex = tex;
                screen.material = new THREE.MeshStandardMaterial({
                    map: tex, emissiveMap: tex, emissive: 0xffffff,
                    emissiveIntensity: 1.3, roughness: 0.25, toneMapped: true });
            }
            if (t - lastArcadeMirror >= 0.05) {
                lastArcadeMirror = t;
                screen.userData.tex.needsUpdate = true;
            }
        } else if (!screen.userData.tex && screen.material.emissiveIntensity !== undefined) {
            screen.material.emissiveIntensity = 1.25 + Math.sin(t * 1.6) * 0.3;
        }
    });

    return g;
}

// ---------------------------------------------------------------
// LOUNGE WALL FITTINGS: smart control panel + gallery art
//
// Both are WALL MOUNTED on the back wall. The floor is full -- the
// furniture sits at 0.11-0.18m gaps and fitCameraToRoom() only eases back
// for objects on the protected list, which stays closed -- so anything new
// that stands on the floor risks being cropped with nothing to catch it.
// Hanging these on the wall avoids that entirely: they take no floor, they
// cannot block the rover's patrol, and they sit in the same framed band as
// the desk lamp, the gamepad and the bookshelf that are already there.
// ---------------------------------------------------------------
const ART_TITLES = [
    'SILICON CORE // 64-BIT DIE',
    'SUB-GHZ // RF SPECTRUM',
    'CYBERCRITTERS // PAW SCHEMATIC',
    'OSCILLOSCOPE // SIGNAL LAB',
    'ORBITAL NET // SATELLITE',
    'ROBOTICS // SERVO MK-IV',
    'MATRIX RAIN // BINARY CORE',
    'NEURAL NET // AI TOPOLOGY',
    'QUANTUM QUBIT // BLOCH SPHERE',
    'SYNTHWAVE // CYBER HIGHWAY',
    'CYBER DECK // 8086 PINOUT',
    'FIREWALL // PACKET SHIELD',
    'CONTAINERS // CLUSTER MESH',
    'LINUX // KERNEL PANIC 0x42',
    'GRAPHQL // SCHEMA GRAPH',
    'CRYPTO // SHA-256 BLOCKS',
    'CUDA // TENSOR MATRIX',
    'WIFI 7 // 320 MHZ MIMO',
    'GIT // BRANCH TOPOLOGY',
    'RUST // MEMORY BORROW',
    'PCB // 4-LAYER ROUTING',
    'PHOTONICS // FIBER OPTICS',
    'RADAR // DOPPLER SWEEP',
    'K8S // POD ORCHESTRATOR',
    'AUDIO // FFT SPECTROGRAM',
    'LIDAR // POINT CLOUD SCAN',
    'FPGA // LOGIC GATE ARRAY',
    'SATCOM // PHASED UPLINK',
    'SHADER // RAYMARCH SDF',
    'USB-C // 24-PIN PINOUT',
    'IPV6 // 128-BIT SUBNET',
    'BIO-CHIP // DNA SEQUENCER'
];

/* Cached procedural technology posters & cyber-portraits (reused on cycle so
   switching wall art is instant with zero GPU texture leaks). */
const wallArtTexCache = new Map();
function makeWallArtTex(kind) {
    const k = ((kind % ART_TITLES.length) + ART_TITLES.length) % ART_TITLES.length;
    if (wallArtTexCache.has(k)) return wallArtTexCache.get(k);
    const c = document.createElement('canvas');
    c.width = 320; c.height = 240;
    const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    wallArtTexCache.set(k, tex);

    // Shared dark blueprint background + fine grid
    x.fillStyle = '#060c1b'; x.fillRect(0, 0, 320, 240);
    x.strokeStyle = 'rgba(0,243,255,0.10)'; x.lineWidth = 1;
    for (let gx = 0; gx < 320; gx += 20) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 240); x.stroke(); }
    for (let gy = 0; gy < 240; gy += 20) { x.beginPath(); x.moveTo(0, gy); x.lineTo(320, gy); x.stroke(); }

    if (k === 0) {
        // 1. CPU Silicon Die & Motherboard Blueprint
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
            const o = 44 + i * 19;
            x.beginPath(); x.moveTo(o, 24); x.lineTo(o, 62); x.stroke();
            x.beginPath(); x.moveTo(o, 168); x.lineTo(o, 206); x.stroke();
        }
        for (let i = 0; i < 6; i++) {
            const o = 72 + i * 18;
            x.beginPath(); x.moveTo(32, o); x.lineTo(96, o); x.stroke();
            x.beginPath(); x.moveTo(224, o); x.lineTo(288, o); x.stroke();
        }
        x.fillStyle = '#111827'; x.fillRect(96, 58, 128, 114);
        x.strokeStyle = '#facc15'; x.lineWidth = 3; x.strokeRect(96, 58, 128, 114);
        [[106,68,50,42,'#00f3ff'],[164,68,50,42,'#ff00a0'],[106,118,50,44,'#39ff14'],[164,118,50,44,'#facc15']].forEach(function (b) {
            x.fillStyle = b[4] + '33'; x.fillRect(b[0], b[1], b[2], b[3]);
            x.strokeStyle = b[4]; x.lineWidth = 1.5; x.strokeRect(b[0], b[1], b[2], b[3]);
        });
        x.fillStyle = '#ffffff'; x.font = 'bold 11px monospace'; x.textAlign = 'center';
        x.fillText('CRITTER-9 // 64-BIT CORE', 160, 226);
    } else if (k === 1) {
        // 2. RF Spectrum Waterfall & Antenna Chart
        for (let row = 0; row < 12; row++) {
            for (let col = 0; col < 28; col++) {
                const peak = Math.exp(-Math.pow((col - 14 + Math.sin(row * 0.7) * 2.5) / 3.4, 2));
                const hue = peak > 0.65 ? '#ff00a0' : (peak > 0.35 ? '#facc15' : '#00f3ff');
                x.fillStyle = hue; x.globalAlpha = 0.16 + peak * 0.75;
                x.fillRect(20 + col * 10, 34 + row * 12, 8, 9);
            }
        }
        x.globalAlpha = 1;
        x.strokeStyle = '#39ff14'; x.lineWidth = 2.5; x.beginPath();
        for (let px = 20; px <= 300; px += 4) {
            const py = 186 - Math.exp(-Math.pow((px - 160) / 32, 2)) * 56 - Math.sin(px * 0.25) * 6;
            px === 20 ? x.moveTo(px, py) : x.lineTo(px, py);
        }
        x.stroke();
        x.fillStyle = '#39ff14'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('SUB-GHZ RF SPECTRUM // 433.92 MHz', 160, 224);
    } else if (k === 2) {
        // 3. CyberCritters Cyber-Paw Official Tech Portrait
        const grad = x.createRadialGradient(160, 112, 16, 160, 112, 110);
        grad.addColorStop(0, 'rgba(0,243,255,0.28)'); grad.addColorStop(1, 'rgba(10,12,26,0)');
        x.fillStyle = grad; x.fillRect(0, 0, 320, 240);
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2;
        x.beginPath(); x.arc(160, 110, 82, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = '#ff00a0'; x.setLineDash([6, 5]);
        x.beginPath(); x.arc(160, 110, 92, 0, Math.PI * 2); x.stroke();
        x.setLineDash([]);
        x.fillStyle = '#00f3ff'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('CYBERCRITTERS // SECURE YOUR PAW', 160, 224);
        const img = new Image();
        img.onload = function () { x.drawImage(img, 86, 36, 148, 148); tex.needsUpdate = true; };
        img.src = 'images/cyber-paw-logo.png';
    } else if (k === 3) {
        // 4. Retro CRT Oscilloscope Lissajous Portrait
        x.fillStyle = '#03150e'; x.fillRect(24, 24, 272, 174);
        x.strokeStyle = '#39ff14'; x.lineWidth = 2.5; x.strokeRect(24, 24, 272, 174);
        x.beginPath();
        for (let i = 0; i <= 180; i++) {
            const a = (i / 180) * Math.PI * 2;
            const lx = 160 + Math.sin(a * 3 + 0.5) * 96;
            const ly = 111 + Math.sin(a * 2) * 64;
            i === 0 ? x.moveTo(lx, ly) : x.lineTo(lx, ly);
        }
        x.stroke();
        x.fillStyle = '#7df9ff'; x.font = 'bold 11px monospace'; x.textAlign = 'center';
        x.fillText('SIGNAL LAB // LISSAJOUS 3:2', 160, 224);
    } else if (k === 4) {
        // 5. Orbital Telemetry Satellite Poster
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2;
        x.beginPath(); x.arc(160, 212, 110, Math.PI * 1.12, Math.PI * 1.88); x.stroke();
        x.fillStyle = '#facc15'; x.fillRect(142, 74, 36, 36);
        x.fillStyle = '#0284c7'; x.fillRect(62, 80, 74, 24); x.fillRect(184, 80, 74, 24);
        x.strokeStyle = '#7dd3fc'; x.lineWidth = 1.5;
        x.strokeRect(62, 80, 74, 24); x.strokeRect(184, 80, 74, 24);
        x.strokeStyle = '#ff00a0'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(160, 110); x.lineTo(132, 156); x.moveTo(160, 110); x.lineTo(188, 156); x.stroke();
        x.fillStyle = '#00f3ff'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('ORBITAL MESH // TELEMETRY V4', 160, 224);
    } else if (k === 5) {
        // 6. Robotics Cyber-Arm Servo Blueprint
        x.strokeStyle = '#00f3ff'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(86, 186); x.lineTo(126, 120); x.lineTo(192, 86); x.lineTo(234, 110); x.stroke();
        [[86,186,18],[126,120,14],[192,86,12],[234,110,10]].forEach(function (j) {
            x.fillStyle = '#0f172a'; x.beginPath(); x.arc(j[0], j[1], j[2], 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#ff00a0'; x.lineWidth = 2.5; x.stroke();
        });
        x.strokeStyle = '#39ff14'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(242, 102); x.lineTo(266, 94); x.moveTo(242, 118); x.lineTo(266, 126); x.stroke();
        x.fillStyle = '#facc15'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('CYBERNETICS // SERVO MK-IV', 160, 224);
    } else if (k === 6) {
        // 7. Matrix Binary Rain Poster
        x.fillStyle = '#020d06'; x.fillRect(0, 0, 320, 240);
        const chars = '01ABCDEF9Z';
        x.font = 'bold 13px monospace'; x.textAlign = 'center';
        for (let col = 0; col < 18; col++) {
            const len = 5 + ((col * 7) % 10);
            for (let r = 0; r < len; r++) {
                x.fillStyle = r === len - 1 ? '#d9ffea' : ('rgba(57,255,20,' + (0.22 + (r / len) * 0.72) + ')');
                x.fillText(chars[(col * 3 + r * 5) % chars.length], 18 + col * 17, 26 + r * 14);
            }
        }
        x.fillStyle = '#39ff14'; x.font = 'bold 12px monospace';
        x.fillText('MATRIX RAIN // BINARY CORE', 160, 224);
    } else if (k === 7) {
        // 8. Neural Network AI Topology Poster
        const layers = [[66, [66,112,158]], [132, [48,88,128,168]], [198, [66,112,158]], [258, [90,136]]];
        x.strokeStyle = 'rgba(0,243,255,0.34)'; x.lineWidth = 1.4;
        for (let l = 0; l < layers.length - 1; l++) {
            layers[l][1].forEach(y1 => layers[l + 1][1].forEach(y2 => {
                x.beginPath(); x.moveTo(layers[l][0], y1); x.lineTo(layers[l + 1][0], y2); x.stroke();
            }));
        }
        const cols = ['#00f3ff', '#a855f7', '#ff00a0', '#39ff14'];
        layers.forEach((L, li) => L[1].forEach(ny => {
            x.fillStyle = '#090e1c'; x.beginPath(); x.arc(L[0], ny, 10, 0, Math.PI * 2); x.fill();
            x.strokeStyle = cols[li]; x.lineWidth = 2.5; x.stroke();
        }));
        x.fillStyle = '#a5f3fc'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('NEURAL NET // DEEP TOPOLOGY', 160, 224);
    } else if (k === 8) {
        // 9. Quantum Qubit Bloch Sphere
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2;
        x.beginPath(); x.arc(160, 112, 68, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = 'rgba(0,243,255,0.45)';
        x.beginPath(); x.ellipse(160, 112, 68, 22, 0, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.ellipse(160, 112, 24, 68, 0, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = '#ff00a0'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(160, 112); x.lineTo(204, 66); x.stroke();
        x.fillStyle = '#ff00a0'; x.beginPath(); x.arc(204, 66, 6, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#fde047'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('|0>', 160, 36); x.fillText('|1>', 160, 198);
        x.fillStyle = '#00f3ff'; x.fillText('QUANTUM QUBIT // BLOCH SPHERE', 160, 224);
    } else if (k === 9) {
        // 10. 2000s Synthwave Cyber Highway
        const sg = x.createLinearGradient(0, 0, 0, 130);
        sg.addColorStop(0, '#1a0633'); sg.addColorStop(1, '#ff00a0');
        x.fillStyle = sg; x.fillRect(0, 0, 320, 130);
        x.fillStyle = '#ffe14d'; x.beginPath(); x.arc(160, 112, 38, Math.PI, 0); x.fill();
        x.fillStyle = '#080518'; x.fillRect(0, 130, 320, 110);
        x.strokeStyle = '#00f3ff'; x.lineWidth = 1.5;
        for (let r = 0; r < 6; r++) {
            const yy = 136 + r * r * 3.5;
            x.beginPath(); x.moveTo(0, yy); x.lineTo(320, yy); x.stroke();
        }
        for (let i = -5; i <= 5; i++) {
            x.beginPath(); x.moveTo(160 + i * 14, 130); x.lineTo(160 + i * 62, 240); x.stroke();
        }
        x.fillStyle = '#fff01f'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('SYNTHWAVE // 2000s CYBER DRIVE', 160, 224);
    } else if (k === 10) {
        // 11. Retro 8086 DIP-40 Pinout Schematic
        x.fillStyle = '#0f172a'; x.fillRect(108, 32, 104, 162);
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2.5; x.strokeRect(108, 32, 104, 162);
        x.beginPath(); x.arc(160, 32, 12, 0, Math.PI); x.stroke();
        x.fillStyle = '#39ff14'; x.font = 'bold 10px monospace';
        for (let i = 0; i < 9; i++) {
            const py = 46 + i * 16;
            x.fillRect(92, py - 3, 16, 6); x.fillRect(212, py - 3, 16, 6);
            x.textAlign = 'right'; x.fillText('AD' + i, 86, py + 3);
            x.textAlign = 'left'; x.fillText('D' + (15 - i), 234, py + 3);
        }
        x.fillStyle = '#ffffff'; x.font = 'bold 16px monospace'; x.textAlign = 'center';
        x.fillText('8086', 160, 118);
        x.fillStyle = '#00f3ff'; x.font = 'bold 11px monospace';
        x.fillText('CYBER DECK // DIP-40 PINOUT', 160, 224);
    } else if (k === 11) {
        // 12. Hexagonal Packet Shield Firewall Poster
        x.strokeStyle = '#00f3ff'; x.lineWidth = 3;
        x.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
            const hx = 160 + Math.cos(a) * 62, hy = 112 + Math.sin(a) * 62;
            i === 0 ? x.moveTo(hx, hy) : x.lineTo(hx, hy);
        }
        x.closePath(); x.fillStyle = 'rgba(0,243,255,0.16)'; x.fill(); x.stroke();
        x.strokeStyle = '#ff0055'; x.lineWidth = 2.5;
        [[28,68,96,94],[28,112,92,112],[28,156,96,130]].forEach(l => {
            x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke();
        });
        x.fillStyle = '#39ff14'; x.font = 'bold 14px monospace'; x.textAlign = 'center';
        x.fillText('PAW-FW', 160, 117);
        x.fillStyle = '#39ff14'; x.font = 'bold 12px monospace';
        x.fillText('FIREWALL // ZERO-TRUST SHIELD', 160, 224);
    } else if (k === 12) {
        // 13. Container Cluster Mesh
        const boxCols = ['#0ea5e9', '#38bdf8', '#0284c7', '#22d3ee'];
        for (let r = 0; r < 3; r++) {
            const cnt = 5 - r;
            const startX = 160 - (cnt * 42) / 2;
            for (let c2 = 0; c2 < cnt; c2++) {
                x.fillStyle = boxCols[(r + c2) % boxCols.length] + '33';
                x.strokeStyle = boxCols[(r + c2) % boxCols.length];
                x.lineWidth = 2;
                x.fillRect(startX + c2 * 42, 138 - r * 36, 36, 30);
                x.strokeRect(startX + c2 * 42, 138 - r * 36, 36, 30);
            }
        }
        x.strokeStyle = '#facc15'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(46, 178); x.lineTo(274, 178); x.stroke();
        x.fillStyle = '#38bdf8'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('CONTAINERS // CLUSTER MESH', 160, 224);
    } else if (k === 13) {
        // 14. Linux Kernel Terminal
        x.fillStyle = '#031208'; x.fillRect(18, 20, 284, 184);
        x.strokeStyle = '#39ff14'; x.lineWidth = 2; x.strokeRect(18, 20, 284, 184);
        x.fillStyle = '#39ff14'; x.font = 'bold 10px monospace'; x.textAlign = 'left';
        ['[  0.000] LINUX 6.12 CYBER-ARM', '[  0.142] INIT: PAW-BUS OK', '[  0.388] NET: ETH0 10GBE UP',
         '[  0.710] GPU: TENSOR CORE READY', '[  1.024] KERNEL PANIC 0x42', '  > REBOOTING CRITTERS...',
         '$ uname -a', 'critter-node 6.12 #1 SMP'].forEach((ln, idx) => {
            x.fillStyle = idx === 4 ? '#ff3b6b' : '#39ff14';
            x.fillText(ln, 30, 44 + idx * 20);
        });
        x.fillStyle = '#a7f3d0'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('LINUX // KERNEL PANIC 0x42', 160, 224);
    } else if (k === 14) {
        // 15. GraphQL Schema Graph
        const nodes = [[160,110,'#ff00a0',18],[76,68,'#00f3ff',12],[244,68,'#00f3ff',12],[76,158,'#facc15',12],[244,158,'#39ff14',12],[160,46,'#a855f7',10],[160,180,'#38bdf8',10]];
        x.strokeStyle = 'rgba(255,0,160,0.55)'; x.lineWidth = 2;
        for (let i = 1; i < nodes.length; i++) {
            x.beginPath(); x.moveTo(nodes[0][0], nodes[0][1]); x.lineTo(nodes[i][0], nodes[i][1]); x.stroke();
        }
        x.beginPath(); x.moveTo(76, 68); x.lineTo(160, 46); x.lineTo(244, 68); x.stroke();
        nodes.forEach(n => {
            x.fillStyle = '#090e1c'; x.beginPath(); x.arc(n[0], n[1], n[3], 0, Math.PI * 2); x.fill();
            x.strokeStyle = n[2]; x.lineWidth = 2.5; x.stroke();
        });
        x.fillStyle = '#ff66c4'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('GRAPHQL // SCHEMA GRAPH', 160, 224);
    } else if (k === 15) {
        // 16. Crypto SHA-256 Block Chain
        for (let i = 0; i < 3; i++) {
            const bx = 28 + i * 94;
            x.fillStyle = '#0f172a'; x.fillRect(bx, 68, 76, 92);
            x.strokeStyle = ['#facc15', '#00f3ff', '#39ff14'][i]; x.lineWidth = 2.5; x.strokeRect(bx, 68, 76, 92);
            x.fillStyle = '#e2e8f0'; x.font = 'bold 10px monospace'; x.textAlign = 'center';
            x.fillText('BLK #' + (408 + i), bx + 38, 88);
            x.fillStyle = '#94a3b8'; x.font = '9px monospace';
            x.fillText(['a9f3..e1', '42c8..7b', '91d0..fe'][i], bx + 38, 114);
            x.fillStyle = '#39ff14'; x.fillText('VALID', bx + 38, 140);
            if (i < 2) {
                x.strokeStyle = '#ff00a0'; x.lineWidth = 3;
                x.beginPath(); x.moveTo(bx + 76, 114); x.lineTo(bx + 94, 114); x.stroke();
            }
        }
        x.fillStyle = '#facc15'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('CRYPTO // SHA-256 BLOCKS', 160, 224);
    } else if (k === 16) {
        // 17. CUDA Tensor Matrix
        for (let r = 0; r < 6; r++) {
            for (let c2 = 0; c2 < 10; c2++) {
                const v = (Math.sin(r * 1.1 + c2 * 0.7) + 1) * 0.5;
                x.fillStyle = 'rgba(118,255,3,' + (0.16 + v * 0.76) + ')';
                x.fillRect(36 + c2 * 25, 34 + r * 26, 20, 20);
                x.strokeStyle = '#39ff14'; x.lineWidth = 0.8;
                x.strokeRect(36 + c2 * 25, 34 + r * 26, 20, 20);
            }
        }
        x.fillStyle = '#a3e635'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('CUDA // TENSOR MATRIX', 160, 224);
    } else if (k === 17) {
        // 18. WiFi 7 320 MHz MIMO Waves
        for (let r = 1; r <= 5; r++) {
            x.strokeStyle = r % 2 ? '#00f3ff' : '#a855f7';
            x.lineWidth = 3;
            x.beginPath(); x.arc(160, 178, r * 26, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
        }
        x.fillStyle = '#facc15'; x.beginPath(); x.arc(160, 178, 9, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#7dd3fc'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('WIFI 7 // 320 MHZ MIMO', 160, 224);
    } else if (k === 18) {
        // 19. Git Branch Topology
        const drawBranch = (pts, col) => {
            x.strokeStyle = col; x.lineWidth = 4; x.beginPath();
            pts.forEach((p, idx) => idx === 0 ? x.moveTo(p[0], p[1]) : x.lineTo(p[0], p[1]));
            x.stroke();
            pts.forEach(p => { x.fillStyle = '#090e1c'; x.beginPath(); x.arc(p[0], p[1], 7, 0, Math.PI * 2); x.fill(); x.strokeStyle = col; x.lineWidth = 3; x.stroke(); });
        };
        drawBranch([[40,120],[100,120],[160,120],[220,120],[280,120]], '#00f3ff');
        drawBranch([[100,120],[135,66],[195,66],[220,120]], '#ff00a0');
        drawBranch([[160,120],[195,168],[255,168]], '#39ff14');
        x.fillStyle = '#e2e8f0'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('GIT // BRANCH TOPOLOGY', 160, 224);
    } else if (k === 19) {
        // 20. Rust Memory Borrow Shield
        x.strokeStyle = '#fb923c'; x.lineWidth = 4;
        x.beginPath(); x.arc(160, 108, 62, 0, Math.PI * 2); x.stroke();
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            x.fillStyle = '#fb923c';
            x.fillRect(154 + Math.cos(a) * 66, 102 + Math.sin(a) * 66, 12, 12);
        }
        x.fillStyle = '#fed7aa'; x.font = 'bold 48px monospace'; x.textAlign = 'center';
        x.fillText('R', 160, 125);
        x.fillStyle = '#fb923c'; x.font = 'bold 12px monospace';
        x.fillText('RUST // MEMORY BORROW', 160, 224);
    } else if (k === 20) {
        // 21. PCB 4-Layer Routing
        x.fillStyle = '#032018'; x.fillRect(18, 22, 284, 178);
        x.strokeStyle = '#10b981'; x.lineWidth = 2.5;
        [[26,50,120,50,150,80,290,80],[26,110,88,110,120,142,230,142,258,114,290,114],[26,166,180,166,204,142,290,142]].forEach(tr => {
            x.beginPath(); x.moveTo(tr[0], tr[1]);
            for (let i = 2; i < tr.length; i += 2) x.lineTo(tr[i], tr[i+1]);
            x.stroke();
        });
        [[120,50],[150,80],[88,110],[230,142],[180,166],[258,114]].forEach(v => {
            x.fillStyle = '#fbbf24'; x.beginPath(); x.arc(v[0], v[1], 7, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#032018'; x.beginPath(); x.arc(v[0], v[1], 3, 0, Math.PI * 2); x.fill();
        });
        x.fillStyle = '#34d399'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('PCB // 4-LAYER ROUTING', 160, 224);
    } else if (k === 21) {
        // 22. Photonics Fiber Optics
        x.strokeStyle = 'rgba(0,243,255,0.4)'; x.lineWidth = 3;
        x.strokeRect(24, 62, 272, 92);
        x.strokeStyle = '#ff00a0'; x.lineWidth = 3.5;
        x.beginPath(); x.moveTo(24, 146); x.lineTo(80, 68); x.lineTo(136, 146); x.lineTo(192, 68); x.lineTo(248, 146); x.lineTo(296, 82); x.stroke();
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(24, 82); x.lineTo(80, 146); x.lineTo(136, 68); x.lineTo(192, 146); x.lineTo(248, 68); x.lineTo(296, 134); x.stroke();
        x.fillStyle = '#f472b6'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('PHOTONICS // FIBER OPTICS', 160, 224);
    } else if (k === 22) {
        // 23. Radar Doppler Sweep
        x.fillStyle = '#02140b'; x.fillRect(0, 0, 320, 240);
        [24, 48, 72].forEach(r => { x.strokeStyle = 'rgba(57,255,20,0.45)'; x.lineWidth = 1.5; x.beginPath(); x.arc(160, 112, r, 0, Math.PI * 2); x.stroke(); });
        x.beginPath(); x.moveTo(84, 112); x.lineTo(236, 112); x.moveTo(160, 36); x.lineTo(160, 188); x.stroke();
        const sg = x.createRadialGradient(160, 112, 4, 160, 112, 72);
        sg.addColorStop(0, 'rgba(57,255,20,0.45)'); sg.addColorStop(1, 'rgba(57,255,20,0)');
        x.fillStyle = sg; x.beginPath(); x.moveTo(160, 112); x.arc(160, 112, 72, -0.9, -0.2); x.closePath(); x.fill();
        [[198,82],[122,136],[178,150]].forEach(b => { x.fillStyle = '#ffea00'; x.beginPath(); x.arc(b[0], b[1], 4, 0, Math.PI * 2); x.fill(); });
        x.fillStyle = '#39ff14'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('RADAR // DOPPLER SWEEP', 160, 224);
    } else if (k === 23) {
        // 24. K8s Pod Orchestrator
        x.strokeStyle = '#38bdf8'; x.lineWidth = 3;
        x.beginPath();
        for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
            const px = 160 + Math.cos(a) * 62, py = 110 + Math.sin(a) * 62;
            i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
            x.moveTo(160, 110); x.lineTo(px, py);
        }
        x.closePath(); x.stroke();
        x.fillStyle = '#0ea5e9'; x.beginPath(); x.arc(160, 110, 14, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#7dd3fc'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('K8S // POD ORCHESTRATOR', 160, 224);
    } else if (k === 24) {
        // 25. Audio FFT Spectrogram
        const bars = 20;
        for (let i = 0; i < bars; i++) {
            const bh = 22 + Math.abs(Math.sin(i * 0.55)) * 124;
            const col = i < 7 ? '#00f3ff' : (i < 14 ? '#a855f7' : '#ff00a0');
            x.fillStyle = col;
            x.fillRect(22 + i * 14, 186 - bh, 10, bh);
        }
        x.fillStyle = '#f8fafc'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('AUDIO // FFT SPECTROGRAM', 160, 224);
    } else if (k === 25) {
        // 26. LiDAR Point Cloud Scan
        for (let i = 0; i < 90; i++) {
            const a = i * 0.35;
            const rad = 18 + (i % 6) * 14 + Math.sin(i * 2.1) * 9;
            x.fillStyle = i % 3 === 0 ? '#00f3ff' : (i % 3 === 1 ? '#39ff14' : '#facc15');
            x.fillRect(160 + Math.cos(a) * rad, 110 + Math.sin(a) * rad * 0.8, 3, 3);
        }
        x.strokeStyle = 'rgba(0,243,255,0.4)'; x.lineWidth = 1.5;
        x.beginPath(); x.arc(160, 110, 82, 0, Math.PI * 2); x.stroke();
        x.fillStyle = '#00f3ff'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('LIDAR // POINT CLOUD SCAN', 160, 224);
    } else if (k === 26) {
        // 27. FPGA Logic Gate Array
        x.strokeStyle = '#facc15'; x.lineWidth = 2.5;
        x.beginPath(); x.moveTo(40, 74); x.lineTo(96, 74); x.moveTo(40, 96); x.lineTo(96, 96); x.stroke();
        x.strokeStyle = '#00f3ff'; x.fillStyle = '#0f172a';
        x.beginPath(); x.moveTo(96, 62); x.lineTo(132, 62); x.arc(132, 85, 23, -Math.PI/2, Math.PI/2); x.lineTo(96, 108); x.closePath(); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(155, 85); x.lineTo(208, 110); x.lineTo(208, 134); x.stroke();
        x.strokeStyle = '#ff00a0';
        x.beginPath(); x.moveTo(96, 138); x.lineTo(132, 138); x.lineTo(158, 158); x.lineTo(132, 178); x.lineTo(96, 178); x.closePath(); x.stroke();
        x.strokeStyle = '#39ff14';
        x.beginPath(); x.moveTo(208, 110); x.lineTo(280, 110); x.stroke();
        x.fillStyle = '#fde047'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('FPGA // LOGIC GATE ARRAY', 160, 224);
    } else if (k === 27) {
        // 28. Satcom Phased Uplink
        x.strokeStyle = '#38bdf8'; x.lineWidth = 3;
        x.beginPath(); x.arc(108, 162, 54, -Math.PI * 0.85, -Math.PI * 0.15); x.stroke();
        x.beginPath(); x.moveTo(108, 162); x.lineTo(108, 116); x.stroke();
        x.strokeStyle = '#ff00a0'; x.setLineDash([6, 6]);
        x.beginPath(); x.moveTo(108, 116); x.lineTo(244, 52); x.stroke(); x.setLineDash([]);
        x.fillStyle = '#facc15'; x.fillRect(232, 42, 24, 18);
        x.fillStyle = '#0ea5e9'; x.fillRect(204, 46, 26, 10); x.fillRect(258, 46, 26, 10);
        x.fillStyle = '#38bdf8'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('SATCOM // PHASED UPLINK', 160, 224);
    } else if (k === 28) {
        // 29. Shader Raymarch SDF
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            x.strokeStyle = i % 2 ? '#00f3ff' : '#ff00a0'; x.lineWidth = 2;
            x.beginPath(); x.ellipse(160 + Math.cos(a) * 32, 108 + Math.sin(a) * 20, 28, 18, a, 0, Math.PI * 2); x.stroke();
        }
        x.fillStyle = '#ffffff'; x.font = 'bold 11px monospace'; x.textAlign = 'center';
        x.fillText('length(p) - r', 160, 188);
        x.fillStyle = '#a5f3fc'; x.font = 'bold 12px monospace';
        x.fillText('SHADER // RAYMARCH SDF', 160, 224);
    } else if (k === 29) {
        // 30. USB-C 24-Pin Pinout
        x.fillStyle = '#0f172a'; x.strokeStyle = '#94a3b8'; x.lineWidth = 4;
        x.beginPath(); x.roundRect(44, 72, 232, 76, 36); x.fill(); x.stroke();
        x.fillStyle = '#1e293b'; x.fillRect(66, 102, 188, 16);
        for (let i = 0; i < 12; i++) {
            const px = 72 + i * 15;
            x.fillStyle = i % 3 === 0 ? '#facc15' : (i % 3 === 1 ? '#00f3ff' : '#ff00a0');
            x.fillRect(px, 90, 9, 12); x.fillRect(px, 118, 9, 12);
        }
        x.fillStyle = '#e2e8f0'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('USB-C // 24-PIN PINOUT', 160, 224);
    } else if (k === 30) {
        // 31. IPv6 128-bit Subnet Hex
        const segs = ['2001', '0db8', '85a3', '0000', '0000', '8a2e', '0370', '7334'];
        segs.forEach((sg, idx) => {
            const col = idx < 4 ? '#00f3ff' : '#ff00a0';
            const rx = 28 + (idx % 4) * 68, ry = 62 + Math.floor(idx / 4) * 58;
            x.fillStyle = col + '22'; x.fillRect(rx, ry, 60, 42);
            x.strokeStyle = col; x.lineWidth = 2; x.strokeRect(rx, ry, 60, 42);
            x.fillStyle = '#ffffff'; x.font = 'bold 13px monospace'; x.textAlign = 'center';
            x.fillText(sg, rx + 30, ry + 26);
        });
        x.fillStyle = '#39ff14'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('IPV6 // 128-BIT SUBNET', 160, 224);
    } else {
        // 32. Bio-Chip DNA Sequencer
        x.lineWidth = 3;
        for (let i = 0; i < 22; i++) {
            const py = 28 + i * 7.5;
            const dx = Math.sin(i * 0.45) * 64;
            x.strokeStyle = i % 2 ? '#00f3ff' : '#ff00a0';
            x.beginPath(); x.moveTo(160 - dx, py); x.lineTo(160 + dx, py); x.stroke();
            x.fillStyle = '#39ff14'; x.beginPath(); x.arc(160 - dx, py, 4, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#facc15'; x.beginPath(); x.arc(160 + dx, py, 4, 0, Math.PI * 2); x.fill();
        }
        x.fillStyle = '#7df9ff'; x.font = 'bold 12px monospace'; x.textAlign = 'center';
        x.fillText('BIO-CHIP // DNA SEQUENCER', 160, 224);
    }
    x.strokeStyle = '#00f3ff'; x.lineWidth = 3; x.strokeRect(6, 6, 308, 228);
    tex.needsUpdate = true;
    return tex;
}

function buildTechPoster(name, wx, wy, wz, ry, artIdx, w, h) {
    const p = group(name, wx, wy, wz);
    p.rotation.y = ry;
    box(w + 0.08, h + 0.08, 0.036, mat.plastic(0x161224, 0.5), 0, 0, 0, p);
    const tex = makeWallArtTex(artIdx);
    const face = box(w, h, 0.012, new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 0.85
    }), 0, 0, 0.022, p);
    face.castShadow = false;
    face.userData.artIndex = artIdx;
    // Sleek neon top trim light
    box(w * 0.72, 0.018, 0.022, mat.emissive(artIdx % 2 ? NEON.pink : NEON.cyan, 1.8), 0, h / 2 + 0.055, 0.02, p).castShadow = false;
    interactive(p, '🖼️ TECH POSTER // CYCLE ARTWORK', function () {
        const next = ((face.userData.artIndex || 0) + 1) % ART_TITLES.length;
        face.userData.artIndex = next;
        const nt = makeWallArtTex(next);
        face.material.map = nt; face.material.emissiveMap = nt; face.material.needsUpdate = true;
        window.cribFeedback && window.cribFeedback('Tech Poster: ' + ART_TITLES[next]);
        window.playSfx && window.playSfx('click');
    }, NEON.cyan);
    return p;
}

function buildWallFittings() {
    // --- smart control panel. It OPENS THE EXISTING DECOR STUDIO; it is not
    //     a second lighting controller and owns no lighting state of its own.
    const wp = group('wallPad', -3.10, 0, -3.80);
    box(0.40, 0.28, 0.035, mat.plastic(0x12101c, 0.45), 0, 1.42, 0, wp);
    const face = box(0.345, 0.225, 0.012, mat.emissive(NEON.cyan, 0.75), 0, 1.42, 0.024, wp);
    face.castShadow = false;
    // three little sliders, so it reads as a lighting panel at a glance
    for (let i = 0; i < 3; i++) {
        box(0.26, 0.012, 0.004, mat.emissive(0x061018, 0.2), 0, 1.485 - i * 0.055, 0.031, wp)
            .castShadow = false;
        box(0.035, 0.028, 0.006, mat.emissive([NEON.pink, NEON.lime, NEON.yellow][i], 1.5),
            -0.09 + i * 0.075, 1.485 - i * 0.055, 0.033, wp).castShadow = false;
    }
    wp.name = 'wallPad';
    interactive(wp, '🎛️ SMART WALL PANEL // OPEN DECOR STUDIO',
                function () { window.openWindow && window.openWindow('win-decor'); }, NEON.cyan);

    // --- gallery wall (3 framed tech portraits on back wall, cleanly below LED ticker)
    const art = group('wallArt', 1.65, 0, -3.80);
    const frames = [];
    for (let i = 0; i < 3; i++) {
        const fx = (i - 1) * 0.62;
        box(0.50, 0.40, 0.035, mat.plastic(0x1d1526, 0.6), fx, 1.78, 0, art);
        const tex = makeWallArtTex(i);
        const canvasMesh = box(0.44, 0.34, 0.012, new THREE.MeshStandardMaterial({
            map: tex, emissiveMap: tex,
            emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 0.85
        }), fx, 1.78, 0.024, art);
        canvasMesh.castShadow = false;
        canvasMesh.userData.artIndex = i;
        frames.push(canvasMesh);
        cyl(0.018, 0.018, 0.09, 8, mat.alu(), fx, 2.02, 0.02, art).rotation.z = Math.PI / 2;
    }
    art.name = 'wallArt';
    art.userData.frames = frames;
    interactive(art, '🖼️ TECH GALLERY WALL // CYCLE POSTERS',
                function () {
                    const fs = art.userData.frames || [];
                    for (let i = 0; i < fs.length; i++) {
                        const next = ((fs[i].userData.artIndex || 0) + 1) % ART_TITLES.length;
                        fs[i].userData.artIndex = next;
                        const tex = makeWallArtTex(next);
                        fs[i].material.map = tex;
                        fs[i].material.emissiveMap = tex;
                        fs[i].material.needsUpdate = true;
                    }
                    window.cribFeedback && window.cribFeedback('Gallery wall: ' +
                        ART_TITLES[fs.length ? fs[0].userData.artIndex : 0]);
                    window.playSfx && window.playSfx('click');
                }, NEON.yellow);

    // --- Framed tech posters on the LEFT wall, each with >= 25cm clearance from all neighbours ---
    // Above pegboard (y 2.62, 33cm clear above pegboard top y 1.98)
    buildTechPoster('posterRF', -ROOM.w / 2 + 0.14, 2.62, -3.05, Math.PI / 2, 1, 0.80, 0.54);
    // Centered cleanly below Socials neon sign & above the fireplace globe (bottom y 1.86, top y 2.44)
    buildTechPoster('posterPaw', -ROOM.w / 2 + 0.14, 2.15, 0.55, Math.PI / 2, 2, 0.78, 0.54);
    // Beside Locally Owned Certificate (55cm clear of plaque)
    buildTechPoster('posterScope', -ROOM.w / 2 + 0.14, 2.25, 3.45, Math.PI / 2, 3, 0.82, 0.60);
    // Further along left wall toward arcade/bar corner (50cm clear of posterScope)
    buildTechPoster('posterRobotics', -ROOM.w / 2 + 0.14, 2.25, 4.85, Math.PI / 2, 5, 0.82, 0.60);
}

// ---------------------------------------------------------------
// LUXURY ARCADE LOUNGE - PHYSICAL ATTRACTIONS
//
// Real geometry, not panels. Every placement below was measured against the
// live scene by tools/layout/measure-room.mjs and then checked with
// tools/layout/plan-space.mjs --probe for 3D collisions, for on-screen
// coverage through the actual fixed camera, and for what it would occlude.
// The numbers and the reasoning are written up in tools/layout/PLACEMENT.md.
//
// Three rules this section keeps:
//   1. Nothing here joins PROTECTED / PROTECTED_PROPS, so the fixed camera
//      framing is byte-for-byte what it was.
//   2. Every prop calls an EXISTING action - its own 3D experience in
//      attract3d.js, the arcade's own game ids, or the lounge script's
//      windows. One launch point per attraction and nowhere else: the five
//      lounge activities are not in the arcade menu and not on the cinema
//      wall. No second economy - scores and the BITZ payout still go through
//      window.CyberArcade.Store / .Reward.
//   3. Nothing existing is moved, resized or removed to make room.
// ---------------------------------------------------------------

/* local primitives this section needs and the shared helpers do not provide */
function sph(r, seg, material, x, y, z, parent) {
    const m = new THREE.Mesh(getSphGeo(r, seg), material);
    m.position.set(x, y, z);
    m.castShadow = (r >= 0.022); m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
}
function tube(r, len, seg, material, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg, 1, true), material);
    m.position.set(x, y, z);
    m.rotation.z = Math.PI / 2;            // lie the tube along x
    m.material.side = THREE.DoubleSide;
    m.castShadow = true; m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
}
function ring(rOuter, thick, seg, material, x, y, z, parent) {
    const m = new THREE.Mesh(getTorusGeo(rOuter, thick, seg), material);
    m.position.set(x, y, z);
    m.castShadow = false;
    (parent || scene).add(m);
    return m;
}

/* Opens the 3D experience that belongs to this piece of equipment.
   ------------------------------------------------------------------
   These are NOT in the arcade menu and must never fall back to it: the whole
   point is that the pool table is the only way to 8-ball, the foosball table
   the only way to foosball, and so on. If the script that owns the game has
   not finished loading we leave the click alone rather than opening a
   different game.

   Two of them are cabinet games launched by id - foosball on its own 2D
   table and the racer from the cockpit - exactly as the Cyberball machine
   launches pinball. Being registered `hidden` is what keeps them out of the
   menu. The other three are 3D experiences in attract3d.js. */
function launchAttraction(id) {
    return function () {
        if (window.launchRoomAttraction) { window.launchRoomAttraction(id); }
        else if (window.openAttraction3D) { window.openAttraction3D(id); }
        window.playSfx && window.playSfx('click');
    };
}

/* A cabinet game that belongs to one piece of furniture. Never opens the
   arcade MENU - openCyberArcadeGame goes straight into the game by id. */
function launchCabinet(id) {
    return function () {
        if (window.openCyberArcadeGame) { window.openCyberArcadeGame(id); }
        window.playSfx && window.playSfx('click');
    };
}

const FELT = () => new THREE.MeshStandardMaterial({ color: 0x11713c, roughness: 0.96, metalness: 0.0 });

/* ---- 1. POOL TABLE  (4.95, 2.15)  1.42 x 0.86 x 0.80 -------------------- */
function buildPoolTable() {
    const g = group('poolTable', 5.70, 0, 2.95);
    const wood = mat.plastic(0x2b1a10, 0.6);
    const trim = mat.metal(0xb98a3c, 0.35);

    // carcass + legs
    box(1.42, 0.16, 0.86, wood, 0, 0.70, 0, g);
    for (const [lx, lz] of [[-0.58, -0.31], [0.58, -0.31], [-0.58, 0.31], [0.58, 0.31]]) {
        box(0.14, 0.62, 0.14, wood, lx, 0.31, lz, g);
        box(0.17, 0.05, 0.17, trim, lx, 0.04, lz, g);
    }
    // green felt bed, slightly inset so the rails read as rails
    const bed = box(1.22, 0.03, 0.66, FELT(), 0, 0.795, 0, g);
    bed.castShadow = false;
    // cushions / rails with brass corner pocket castings & pearl diamond sight inlays!
    box(1.42, 0.09, 0.10, wood, 0, 0.825, -0.38, g);
    box(1.42, 0.09, 0.10, wood, 0, 0.825,  0.38, g);
    box(0.10, 0.09, 0.86, wood, -0.66, 0.825, 0, g);
    box(0.10, 0.09, 0.86, wood,  0.66, 0.825, 0, g);
    [-0.45, -0.22, 0.22, 0.45].forEach((dx) => {
        for (const dz of [-0.38, 0.38]) {
            const d = box(0.016, 0.004, 0.016, mat.plastic(0xf8fafc, 0.3), dx, 0.872, dz, g);
            d.rotation.y = Math.PI / 4; d.castShadow = false;
        }
    });
    // Head-string baulk line & chalk cube resting on rail
    box(0.006, 0.004, 0.64, mat.plastic(0xdcfce7, 0.9), -0.34, 0.812, 0, g).castShadow = false;
    box(0.028, 0.024, 0.028, mat.plastic(0x0284c7, 0.8), -0.48, 0.882, 0.38, g);
    // six pockets: dark cups set into the rails with brushed brass rim castings
    const cup = mat.plastic(0x08060a, 0.85);
    for (const [px, pz] of [[-0.60, -0.34], [0, -0.355], [0.60, -0.34],
                            [-0.60,  0.34], [0, 0.355], [0.60,  0.34]]) {
        cyl(0.065, 0.065, 0.055, 14, cup, px, 0.80, pz, g).receiveShadow = false;
        const pRim = ring(0.068, 0.007, 14, trim, px, 0.870, pz, g);
        pRim.rotation.x = Math.PI / 2; pRim.castShadow = false;
        cyl(0.055, 0.03, 0.09, 10, cup, px, 0.74, pz, g);
    }
    // a broken rack of balls, cue ball apart from the pack
    const BALLS = [[0x0f0f14, 0.26, 0.00], [0xffd400, 0.33, -0.07], [0x1446c8, 0.33, 0.07],
                   [0xd01818, 0.40, -0.13], [0x6a1fb8, 0.40, 0.00], [0xff7a18, 0.40, 0.13],
                   [0x0d7a33, -0.18, -0.09], [0x8a2a12, -0.34, 0.12]];
    for (const [c, bx, bz] of BALLS) sph(0.029, 12, mat.plastic(c, 0.18), bx, 0.838, bz, g);
    sph(0.029, 12, mat.plastic(0xf4f1e8, 0.16), -0.46, 0.838, -0.02, g);
    // triangle rack hung on the near rail (pool cues cleanly removed)
    ring(0.085, 0.009, 3, mat.plastic(0x3a2616, 0.6), 0.44, 0.60, 0.44, g).rotation.x = Math.PI / 2;
    // under-rail accent strip, matching the room's neon language
    const lip = box(1.40, 0.018, 0.84, mat.emissive(NEON.lime, 1.5), 0, 0.615, 0, g);
    lip.castShadow = false; lip.receiveShadow = false;

    interactive(g, '\u{1F3B1} POOL TABLE // BREAK OFF IN 3D 8-BALL', launchAttraction('pool'), NEON.lime);
    return g;
}

/* ---- 2. RACING COCKPIT  (5.00, 0.85)  1.42 x 0.98 x 1.22 ----------------
   Laid out with the monitor at the -z end and the seat at +z, so the screen
   faces the camera and the driver faces away from it. */
function buildRacingCockpit() {
    const g = group('cybergpRig', 5.80, 0, 0.95);
    const frame = mat.metal(0x24262e, 0.38);
    const alu = mat.alu(0x8e97a6);

    // RGB floor platform
    box(1.42, 0.07, 0.98, mat.plastic(0x15131d, 0.5), 0, 0.035, 0, g);
    const glowRing = box(1.46, 0.022, 1.02, mat.emissive(NEON.pink, 1.9), 0, 0.012, 0, g);
    glowRing.castShadow = false;

    // chassis rails
    for (const sx of [-0.30, 0.30]) {
        box(0.09, 0.09, 0.92, frame, sx, 0.13, 0.00, g);
        box(0.07, 0.30, 0.07, frame, sx, 0.26, -0.40, g);   // front uprights
        box(0.07, 0.46, 0.07, frame, sx, 0.34, 0.38, g);    // seat mounts
    }
    box(0.70, 0.08, 0.08, frame, 0, 0.42, -0.40, g);        // front cross member

    // bucket seat, tipped back
    const seat = new THREE.Group();
    seat.position.set(0, 0.45, 0.30);
    g.add(seat);
    box(0.46, 0.09, 0.46, mat.fabric(0x1b1b24), 0, 0, 0, seat);          // base
    const back = box(0.44, 0.62, 0.10, mat.fabric(0x1b1b24), 0, 0.33, 0.20, seat);
    back.rotation.x = -0.18;
    for (const sx of [-0.22, 0.22]) {                                     // bolsters
        box(0.07, 0.52, 0.16, mat.fabric(0x2a1230), sx, 0.30, 0.14, seat).rotation.x = -0.18;
        box(0.09, 0.07, 0.42, mat.fabric(0x2a1230), sx, 0.045, -0.02, seat);
    }
    const headrest = box(0.26, 0.16, 0.09, mat.fabric(0x2a1230), 0, 0.66, 0.26, seat);
    headrest.rotation.x = -0.18;
    // Chrome harness passthrough shoulder slots + embroidered racing crest
    for (const sx of [-0.075, 0.075]) {
        const slot = box(0.068, 0.036, 0.022, mat.metal(0x64748b, 0.35), sx, 0.56, 0.155, seat);
        slot.rotation.x = -0.18; slot.castShadow = false;
    }
    const hCrest = labelTexture('CYBER GP', '#2a1230', '#00f3ff', '#ff00a0', 160, 56);
    const hPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.056), new THREE.MeshBasicMaterial({ map: hCrest }));
    hPlate.position.set(0, 0.66, 0.213); hPlate.rotation.x = -0.18; hPlate.rotation.y = Math.PI; seat.add(hPlate);
    // Racing harness straps
    for (const sx of [-0.085, 0.085])
        box(0.048, 0.44, 0.012, mat.plastic(0xd81e5b, 0.6), sx, 0.34, 0.11, seat).rotation.x = -0.2;

    // Carbon-fiber F1 Yoke Steering Wheel, OLED shift strip, paddle shifters & handbrake console!
    const carbonMat = mat.plastic(0x10131a, 0.28);
    const redAnod = mat.metal(0xe11d48, 0.28);
    box(0.46, 0.06, 0.28, alu, 0, 0.60, -0.26, g);
    const hub = cyl(0.056, 0.056, 0.11, 14, mat.metal(0x1e2432, 0.35), 0, 0.68, -0.30, g);
    hub.rotation.x = 1.15;
    const yoke = new THREE.Group();
    yoke.position.set(0, 0.70, -0.325);
    yoke.rotation.x = 1.15 - Math.PI / 2;
    g.add(yoke);
    // Butterfly carbon centerpiece + ergonomic contoured grips
    box(0.24, 0.11, 0.022, carbonMat, 0, 0, 0, yoke);
    for (const s of [-1, 1]) {
        box(0.046, 0.14, 0.028, mat.rubber(0x1b1e28), s * 0.135, 0, 0.004, yoke);
        box(0.012, 0.09, 0.014, redAnod, s * 0.112, -0.02, -0.022, yoke); // aluminum paddle shifters
        sph(0.011, 8, mat.emissive(s < 0 ? NEON.cyan : NEON.pink, 2.0), s * 0.072, -0.025, 0.016, yoke).castShadow = false;
    }
    // Embedded OLED telemetry screen + 7 RPM shift LEDs across the top brow
    const stCv = document.createElement('canvas'); stCv.width = 128; stCv.height = 48;
    const stx = stCv.getContext('2d');
    stx.fillStyle = '#050814'; stx.fillRect(0, 0, 128, 48);
    stx.fillStyle = '#39ff14'; stx.font = 'bold 26px monospace'; stx.textAlign = 'center'; stx.fillText('G6 248', 64, 34);
    const stTex = new THREE.CanvasTexture(stCv); stTex.colorSpace = THREE.SRGBColorSpace;
    const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.042), new THREE.MeshBasicMaterial({ map: stTex }));
    oled.position.set(0, 0.008, 0.013); yoke.add(oled);
    const rpmCols = [0x39ff14, 0x39ff14, 0x39ff14, 0xfacc15, 0xfacc15, 0xff2a3c, 0xff2a3c];
    for (let li = 0; li < 7; li++) {
        sph(0.006, 6, mat.emissive(rpmCols[li], 2.4), -0.054 + li * 0.018, 0.044, 0.014, yoke).castShadow = false;
    }
    // Sequential shifter + hydraulic vertical handbrake console on right side
    box(0.14, 0.04, 0.24, carbonMat, 0.31, 0.56, -0.14, g);
    cyl(0.010, 0.010, 0.22, 10, alu, 0.28, 0.68, -0.20, g);
    sph(0.028, 12, redAnod, 0.28, 0.79, -0.20, g);
    const hb = cyl(0.009, 0.009, 0.24, 10, redAnod, 0.34, 0.69, -0.09, g);
    hb.rotation.x = 0.25;
    box(0.026, 0.075, 0.026, mat.rubber(0x111218), 0.34, 0.79, -0.06, g).rotation.x = 0.25;

    // Perforated aluminum racing pedal box with anodized red grip strips & brake damper
    box(0.38, 0.07, 0.24, alu, 0, 0.19, -0.42, g);
    cyl(0.012, 0.012, 0.14, 8, mat.metal(0x475569, 0.35), 0.02, 0.22, -0.48, g).rotation.x = 1.1;
    for (const px of [-0.11, 0.02, 0.13]) {
        const pedal = box(0.075, 0.16, 0.028, mat.metal(0x8892a4, 0.28), px, 0.28, -0.45, g);
        pedal.rotation.x = -0.5;
        const padStrip = box(0.056, 0.11, 0.010, redAnod, px, 0.288, -0.436, g);
        padStrip.rotation.x = -0.5;
    }

    // Triple-Screen Curved Panoramic Ultrawide Monitor Array + Overhead Flag Lightbar
    box(0.24, 0.05, 0.22, alu, 0, 0.09, -0.46, g);
    box(0.10, 0.58, 0.09, frame, 0, 0.40, -0.46, g);
    const monitor = new THREE.Group();
    monitor.position.set(0, 0.96, -0.44);
    monitor.rotation.x = 0.12;
    g.add(monitor);
    box(0.96, 0.42, 0.045, mat.plastic(0x0b0c12, 0.42), 0, 0, -0.02, monitor);
    const face = box(0.91, 0.37, 0.014, mat.plastic(0x060c1b, 0.3), 0, 0, 0.012, monitor);
    face.castShadow = false;
    buildRacePreview(face);
    // Live side-wing displays: track map + telemetry (left) and wing mirror + tires (right)
    [-1, 1].forEach((s) => {
        const wGrp = new THREE.Group();
        wGrp.position.set(s * 0.48, 0, 0.00);
        wGrp.rotation.y = s * -0.46; // angled inward toward the driver!
        monitor.add(wGrp);
        box(0.42, 0.40, 0.036, mat.plastic(0x0b0c12, 0.45), s * 0.21, 0, -0.018, wGrp);
        const wCv = document.createElement('canvas'); wCv.width = 256; wCv.height = 192;
        const wx = wCv.getContext('2d');
        wx.fillStyle = '#070b18'; wx.fillRect(0, 0, 256, 192);
        wx.strokeStyle = s < 0 ? '#00f3ff' : '#ff00a0'; wx.lineWidth = 4; wx.strokeRect(4, 4, 248, 184);
        if (s < 0) {
            wx.strokeStyle = '#39ff14'; wx.lineWidth = 4;
            wx.beginPath(); wx.moveTo(64, 146); wx.quadraticCurveTo(40, 62, 126, 44);
            wx.quadraticCurveTo(212, 42, 188, 130); wx.quadraticCurveTo(130, 168, 64, 146); wx.stroke();
            wx.fillStyle = '#ff00a0'; wx.beginPath(); wx.arc(146, 54, 7, 0, Math.PI * 2); wx.fill();
            wx.fillStyle = '#00f3ff'; wx.font = 'bold 18px monospace'; wx.fillText('CIRCUIT MAP', 20, 28);
            wx.fillStyle = '#facc15'; wx.font = 'bold 16px monospace'; wx.fillText('DELTA -0.42s', 20, 174);
        } else {
            wx.fillStyle = '#00f3ff'; wx.font = 'bold 18px monospace'; wx.fillText('TELEMETRY', 20, 28);
            [['FL', 94, '#39ff14'], ['FR', 98, '#facc15'], ['RL', 91, '#39ff14'], ['RR', 95, '#39ff14']].forEach(([lb, tp, cl], i) => {
                const tx = 44 + (i % 2) * 92, ty = 58 + Math.floor(i / 2) * 56;
                wx.fillStyle = cl; wx.fillRect(tx, ty, 64, 34);
                wx.fillStyle = '#070b18'; wx.font = 'bold 15px monospace'; wx.fillText(`${lb} ${tp}°`, tx + 5, ty + 22);
            });
            wx.fillStyle = '#ff00a0'; wx.font = 'bold 16px monospace'; wx.fillText('BOOST 100%', 20, 176);
        }
        const wTex = new THREE.CanvasTexture(wCv); wTex.colorSpace = THREE.SRGBColorSpace;
        const wFace = new THREE.Mesh(
            new THREE.PlaneGeometry(0.38, 0.35),
            new THREE.MeshStandardMaterial({ map: wTex, emissiveMap: wTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.25 })
        );
        wFace.position.set(s * 0.21, 0, 0.004);
        wGrp.add(wFace);
    });
    // Overhead racing flag LED strip
    for (let fi = 0; fi < 5; fi++) {
        sph(0.012, 8, mat.emissive(fi % 2 ? NEON.pink : NEON.cyan, 2.0), -0.18 + fi * 0.09, 0.228, 0.015, monitor).castShadow = false;
    }
    const halo = box(1.00, 0.46, 0.012, mat.emissive(NEON.pink, 1.2), 0, 0, -0.05, monitor);
    halo.castShadow = false;

    interactive(g, '\u{1F3CE}\u{FE0F} CYBER GP COCKPIT // START THE RACE',
                MODEL_ACTIONS.cybergp, NEON.pink);
    return g;
}

/* The cockpit monitor runs a scripted chase-cam preview. It is a canvas
   animation, NOT a second racing engine - clicking the rig opens the real
   Cyber Racer. */
function buildRacePreview(screenMesh) {
    const W = 320, H = 126;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    screenMesh.material = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff,
        emissiveIntensity: 1.25, roughness: 0.2, metalness: 0.0, toneMapped: true
    });

    const rivals = [{ u: -0.42, d: 0.62 }, { u: 0.30, d: 0.78 }, { u: 0.08, d: 0.40 }];
    let scroll = 0, curve = 0, lap = 1, next = 0, last = 0;
    const hz = H * 0.34;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, hz);
    skyGrad.addColorStop(0, '#120a2e'); skyGrad.addColorStop(1, '#4b1d5e');

    crib3d.ticks.push(function (t) {
        if (camMoving || t - last < 0.14) { return; }       // ~7fps & pauses during active 360° spin
        const dt = Math.min(0.25, t - last || 0.14);
        last = t;
        scroll = (scroll + dt * 2.6) % 1;
        curve = Math.sin(t * 0.55) * 0.75;
        if (t > next) { next = t + 6.5; lap = lap % 3 + 1; }

        // sky and ground (cached gradient)
        ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, hz);
        ctx.fillStyle = '#0b0b12'; ctx.fillRect(0, hz, W, H - hz);
        // distant skyline
        ctx.fillStyle = '#1d1340';
        for (let i = 0; i < 16; i++) {
            const bw = 10 + ((i * 37) % 13);
            const bh = 6 + ((i * 53) % 22);
            ctx.fillRect(((i * 23) - curve * 14) % (W + 40) - 20, hz - bh, bw, bh);
        }
        // road: a trapezoid bent by `curve`
        const vx = W / 2 + curve * 52;
        ctx.beginPath();
        ctx.moveTo(vx - 9, hz); ctx.lineTo(vx + 9, hz);
        ctx.lineTo(W / 2 + 150, H); ctx.lineTo(W / 2 - 150, H);
        ctx.closePath();
        ctx.fillStyle = '#23242c'; ctx.fill();
        // dashes down the centre, spaced in perspective
        ctx.fillStyle = '#e8e4d0';
        for (let i = 0; i < 9; i++) {
            const p = ((i + scroll) / 9);
            const yy = hz + (H - hz) * p * p;
            const halfW = 9 + (141 * p * p);
            const cxx = vx + (W / 2 - vx) * (p * p);
            const dh = Math.max(1.2, 9 * p * p);
            ctx.fillRect(cxx - halfW * 0.035, yy, Math.max(1.5, halfW * 0.07), dh);
        }
        // kerb stripes
        for (let i = 0; i < 9; i++) {
            const p = ((i + scroll * 1.0) / 9);
            const yy = hz + (H - hz) * p * p;
            const halfW = 9 + (141 * p * p);
            const cxx = vx + (W / 2 - vx) * (p * p);
            ctx.fillStyle = (i % 2) ? '#d81e5b' : '#f4f1e8';
            const kh = Math.max(1.2, 8 * p * p);
            ctx.fillRect(cxx - halfW - 4, yy, Math.max(2, halfW * 0.09), kh);
            ctx.fillRect(cxx + halfW - 1, yy, Math.max(2, halfW * 0.09), kh);
        }
        // rival cars
        for (const r of rivals) {
            r.d = r.d - dt * 0.07;
            if (r.d < 0.18) { r.d = 0.95; r.u = (Math.random() * 1.4) - 0.7; }
            const p = 1 - r.d;
            const yy = hz + (H - hz) * p * p;
            const halfW = 9 + (141 * p * p);
            const cxx = vx + (W / 2 - vx) * (p * p) + r.u * halfW * 0.62;
            const cw = Math.max(3, halfW * 0.30), ch = Math.max(2, cw * 0.56);
            ctx.fillStyle = '#00f3ff';
            ctx.fillRect(cxx - cw / 2, yy - ch, cw, ch);
            ctx.fillStyle = '#fff01f';
            ctx.fillRect(cxx - cw / 2, yy - ch * 0.35, cw, Math.max(1, ch * 0.22));
        }
        // HUD
        ctx.fillStyle = '#39ff14';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('LAP ' + lap + '/3', 8, 17);
        ctx.font = 'bold 20px monospace';
        ctx.fillStyle = '#fff01f';
        const spd = 180 + Math.round(Math.sin(t * 1.3) * 26);
        ctx.fillText(spd + '', W - 72, 22);
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#9fb0c8';
        ctx.fillText('KM/H', W - 30, 22);
        ctx.fillStyle = '#00f3ff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('CYBER GP  //  ATTRACT MODE', 8, H - 7);
        tex.needsUpdate = true;
    });
}
/* ---- 3. FOOSBALL TABLE  (5.65, -2.33) rotY 90  world 0.70 x 1.14 x 0.95 -- */
function buildFoosball() {
    /* x 5.72, not 5.65: the rods and their handles stick out past the
       cabinet on both sides, and at 5.65 the near handles came within 0.11m
       of the rover's route (it needs 0.22m). */
    const g = group('foosball', 6.35, 0, -1.85);
    g.rotation.y = Math.PI / 2;                 // long axis runs along world z
    const shell = mat.plastic(0x171a24, 0.5);
    const alu = mat.alu(0xa6aeba);

    // cabinet
    box(1.04, 0.26, 0.70, shell, 0, 0.78, 0, g);
    const bed = box(0.94, 0.03, 0.60, FELT(), 0, 0.905, 0, g);
    bed.castShadow = false;
    // pitch markings
    for (const [mw, md, mx] of [[0.012, 0.60, 0], [0.012, 0.60, -0.38], [0.012, 0.60, 0.38]])
        box(mw, 0.004, md, mat.emissive(0xf4f1e8, 0.5), mx, 0.922, 0, g).castShadow = false;
    ring(0.12, 0.006, 16, mat.emissive(0xf4f1e8, 0.5), 0, 0.922, 0, g).rotation.x = Math.PI / 2;
    // rails + legs
    box(1.04, 0.10, 0.07, shell, 0, 0.955, -0.345, g);
    box(1.04, 0.10, 0.07, shell, 0, 0.955,  0.345, g);
    for (const [lx, lz] of [[-0.43, -0.28], [0.43, -0.28], [-0.43, 0.28], [0.43, 0.28]])
        box(0.10, 0.65, 0.10, shell, lx, 0.325, lz, g);
    // eight rods with player figures; two teams, cyan and pink
    const ROWS = [[-0.40, 2, 0], [-0.24, 3, 1], [-0.08, 5, 0], [0.04, 2, 1],
                  [0.16, 5, 1], [0.28, 3, 0], [0.40, 2, 1], [0.08, 1, 0]];
    for (const [rx, count, team] of ROWS) {
        const rod = cyl(0.011, 0.011, 0.80, 8, alu, rx, 0.985, 0, g);
        rod.rotation.x = Math.PI / 2;
        const colour = team ? 0xff00a0 : 0x00f3ff;
        for (let i = 0; i < count; i++) {
            const pz = count === 1 ? 0 : -0.21 + (i * 0.42 / (count - 1));
            box(0.035, 0.075, 0.030, mat.plastic(colour, 0.35), rx, 0.955, pz, g);
            box(0.05, 0.028, 0.05, mat.plastic(colour, 0.35), rx, 0.918, pz, g);
            sph(0.021, 8, mat.plastic(0xf0d8b8, 0.4), rx, 0.998, pz, g);
        }
        // handles out both ends
        for (const s of [-1, 1]) {
            const h = cyl(0.019, 0.019, 0.075, 8, mat.rubber(0x0f0f14), rx, 0.985, s * 0.42, g);
            h.rotation.x = Math.PI / 2;
        }
    }
    // the ball, plus score sliders on the end rail
    sph(0.017, 10, mat.plastic(0xfff01f, 0.2), 0.18, 0.936, -0.14, g);
    for (const s of [-1, 1]) {
        const bar = box(0.26, 0.05, 0.03, mat.plastic(0x0b0b12, 0.6), s * 0.28, 1.03, -0.345, g);
        bar.castShadow = false;
        for (let i = 0; i < 5; i++)
            box(0.03, 0.038, 0.012, mat.emissive(s > 0 ? NEON.pink : NEON.cyan, 1.6),
                s * 0.28 - 0.095 + i * 0.0475, 1.03, -0.332, g).castShadow = false;
    }
    // ball return cup on the side + chrome rod bearing collars
    cyl(0.045, 0.045, 0.05, 12, mat.plastic(0x08060a, 0.8), 0.47, 0.80, 0.30, g);
    for (const [rx] of ROWS) {
        for (const s of [-1, 1]) {
            const br = cyl(0.020, 0.020, 0.014, 10, alu, rx, 0.985, s * 0.365, g);
            br.rotation.x = Math.PI / 2; br.castShadow = false;
        }
    }
    // base glow
    const glow = box(1.06, 0.02, 0.72, mat.emissive(NEON.cyan, 1.5), 0, 0.655, 0, g);
    glow.castShadow = false;

    interactive(g, '⚽ FOOSBALL TABLE // ELEVEN A SIDE, FIRST TO FIVE',
                launchCabinet('foos'), NEON.cyan);
    return g;
}

/* ---- 4. BASKETBALL CABINET  (5.56, -3.47)  0.92 x 0.86 x 1.95 ----------
   Backboards at the -z end, ball-return ramp running out toward +z (the
   camera), which is also the side a player would stand on. */
function buildHoopsCabinet() {
    /* z -3.40, not -3.47: the backboard mounting arms reach 0.48m behind the
       cabinet, and at -3.47 they went 0.05m through the back wall. */
    const g = group('hoopsCab', 6.35, 0, -3.30);
    const shell = mat.plastic(0x1a1226, 0.5);
    const alu = mat.alu(0x9aa4b2);

    // base cabinet
    box(0.92, 0.80, 0.84, shell, 0, 0.40, 0, g);
    box(0.96, 0.06, 0.88, mat.plastic(0x0f0b16, 0.6), 0, 0.03, 0, g);
    // side panels with art stripes
    for (const s of [-1, 1]) {
        const stripe = box(0.012, 0.52, 0.70, mat.emissive(s > 0 ? NEON.pink : NEON.cyan, 1.3),
                           s * 0.465, 0.48, 0.02, g);
        stripe.castShadow = false;
    }
    // ball return ramp, tilted toward the player
    const ramp = box(0.86, 0.035, 0.52, mat.plastic(0x241a33, 0.55), 0, 0.90, 0.22, g);
    ramp.rotation.x = -0.22;
    for (const s of [-1, 1]) box(0.04, 0.12, 0.52, shell, s * 0.43, 0.95, 0.22, g).rotation.x = -0.22;
    // two balls resting in the trough
    sph(0.075, 12, mat.rubber(0xd8601c), -0.20, 0.99, 0.40, g);
    sph(0.075, 12, mat.rubber(0xd8601c), 0.02, 0.99, 0.40, g);

    // the two backboards + rims, side by side
    for (const s of [-1, 1]) {
        const bb = new THREE.Group();
        bb.position.set(s * 0.21, 1.46, -0.26);
        g.add(bb);
        box(0.38, 0.30, 0.03, mat.glass(0xcfe6f2, 0.3), 0, 0, 0, bb);
        box(0.40, 0.32, 0.012, mat.emissive(0xf4f1e8, 0.5), 0, 0, -0.018, bb).castShadow = false;
        box(0.18, 0.13, 0.014, mat.emissive(NEON.yellow, 1.2), 0, -0.04, 0.012, bb).castShadow = false;
        // rim + net
        const rim = ring(0.085, 0.009, 16, mat.metal(0xd8601c, 0.3), 0, -0.14, 0.10, bb);
        rim.rotation.x = Math.PI / 2;
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const strand = cyl(0.003, 0.003, 0.12, 4, mat.plastic(0xe8e4d0, 0.8),
                               Math.cos(a) * 0.072, -0.20, 0.10 + Math.sin(a) * 0.072, bb);
            strand.castShadow = false;
        }
        // mounting arm
        box(0.05, 0.05, 0.20, alu, s * 0.21, 1.46, -0.38, g);
    }
    // upright mast behind the boards
    box(0.14, 1.20, 0.10, alu, 0, 1.22, -0.40, g);

    /* Marquee with high-res digital LED scoreboard canvas! */
    const head = box(0.94, 0.26, 0.14, shell, 0, 1.78, -0.26, g);
    const hbCv = document.createElement('canvas'); hbCv.width = 512; hbCv.height = 112;
    const hbx = hbCv.getContext('2d');
    hbx.fillStyle = '#090d1a'; hbx.fillRect(0, 0, 512, 112);
    hbx.strokeStyle = '#facc15'; hbx.lineWidth = 6; hbx.strokeRect(4, 4, 504, 104);
    hbx.fillStyle = '#00f3ff'; hbx.font = 'bold 26px monospace'; hbx.textAlign = 'left'; hbx.fillText('HOME  24', 24, 50);
    hbx.fillStyle = '#ff00a0'; hbx.textAlign = 'right'; hbx.fillText('GUEST  18', 488, 50);
    hbx.fillStyle = '#facc15'; hbx.font = 'bold 28px monospace'; hbx.textAlign = 'center'; hbx.fillText('TIME  0:45', 256, 86);
    const hbTex = new THREE.CanvasTexture(hbCv); hbTex.colorSpace = THREE.SRGBColorSpace;
    const marq = box(0.84, 0.18, 0.015, new THREE.MeshStandardMaterial({ map: hbTex, emissiveMap: hbTex, emissive: 0xffffff, emissiveIntensity: 1.05 }), 0, 1.78, -0.185, g);
    marq.castShadow = false;
    const chasers = [];
    for (let i = 0; i < 7; i++) {
        const bulb = sph(0.016, 8, mat.emissive([NEON.pink, NEON.cyan, NEON.lime][i % 3], 2.0),
                         -0.36 + i * 0.12, 1.91, -0.22, g);
        bulb.castShadow = false;
        chasers.push(bulb);
    }
    // twin score panels on the cabinet front
    for (const s of [-1, 1]) {
        const p = box(0.26, 0.16, 0.014, mat.emissive(s > 0 ? NEON.pink : NEON.cyan, 1.8),
                      s * 0.22, 0.60, 0.425, g);
        p.castShadow = false;
    }
    // chaser lights round the header, reusing the shared tick list
    crib3d.ticks.push(function (t) {
        const on = Math.floor(t * 4) % chasers.length;
        for (let i = 0; i < chasers.length; i++)
            chasers[i].material.emissiveIntensity = (i === on) ? 3.2 : 0.7;
    });

    interactive(g, '\u{1F3C0} TWIN-HOOP CAGE // STEP UP AND SHOOT',
                launchAttraction('hoops'), NEON.yellow);
    return g;
}

/* ---- 5. DARTBOARD  (4.35, -3.82) wall-mounted, y 0.98..1.93 --------------
   Centered cleanly in the 1.03m gap between the bookshelf (x <= 3.82) and the
   cinema wall's console shelf (x >= 4.85), well below vinylTrio (y >= 2.29). */
function buildDartboard() {
    const g = group('dartsWall', 4.35, 0, -3.82);

    // backing cabinet panel
    box(0.80, 0.95, 0.05, mat.plastic(0x1d1526, 0.6), 0, 1.455, -0.025, g);
    // the board itself, facing +z
    const boardTex = makeDartFaceTex();
    const board = new THREE.Mesh(
        new THREE.CylinderGeometry(0.235, 0.235, 0.035, 36),
        new THREE.MeshStandardMaterial({ map: boardTex, emissiveMap: boardTex,
            emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.82, metalness: 0.0 }));
    board.position.set(0, 1.53, 0.035);
    board.rotation.x = Math.PI / 2;
    board.castShadow = true;
    g.add(board);
    // the glowing LED surround
    const led = ring(0.258, 0.013, 36, mat.emissive(NEON.lime, 2.4), 0, 1.53, 0.040, g);
    const led2 = ring(0.282, 0.007, 36, mat.emissive(NEON.cyan, 1.6), 0, 1.53, 0.030, g);
    // wire surround + number ring carrier
    cyl(0.245, 0.245, 0.02, 36, mat.metal(0x55606e, 0.3), 0, 1.53, 0.012, g).rotation.x = Math.PI / 2;
    // three darts stuck in the board
    for (const [dx, dy, ang] of [[0.07, 1.60, 0.5], [-0.10, 1.49, -0.3], [0.03, 1.44, 0.9]]) {
        const shaft = cyl(0.005, 0.005, 0.11, 6, mat.alu(0xc8ccd4), dx, dy, 0.09, g);
        shaft.rotation.x = Math.PI / 2 + 0.22; shaft.rotation.z = ang;
        const fl = box(0.026, 0.026, 0.004, mat.emissive(NEON.pink, 1.4), dx, dy + 0.012, 0.145, g);
        fl.rotation.z = ang; fl.castShadow = false;
    }
    // Digital neon scoreboard strip under the board + chalk/dart tray lip
    const dtCv = document.createElement('canvas'); dtCv.width = 256; dtCv.height = 64;
    const dtx = dtCv.getContext('2d');
    dtx.fillStyle = '#090d1a'; dtx.fillRect(0, 0, 256, 64);
    dtx.strokeStyle = '#facc15'; dtx.lineWidth = 4; dtx.strokeRect(2, 2, 252, 60);
    dtx.fillStyle = '#00f3ff'; dtx.font = 'bold 20px monospace'; dtx.textAlign = 'center'; dtx.fillText('CYBER DARTS 301', 128, 28);
    dtx.fillStyle = '#39ff14'; dtx.font = 'bold 22px monospace'; dtx.fillText('P1: 301   P2: 301', 128, 54);
    const dtTex = new THREE.CanvasTexture(dtCv); dtTex.colorSpace = THREE.SRGBColorSpace;
    const strip = box(0.58, 0.13, 0.018, new THREE.MeshStandardMaterial({ map: dtTex, emissiveMap: dtTex, emissive: 0xffffff, emissiveIntensity: 0.95 }), 0, 1.09, 0.012, g);
    strip.castShadow = false;
    box(0.62, 0.022, 0.068, mat.metal(0x283040, 0.38), 0, 0.995, 0.032, g).castShadow = false; // chalk tray
    box(0.024, 0.024, 0.024, mat.plastic(0x0284c7, 0.8), -0.22, 1.018, 0.040, g).castShadow = false; // chalk cube
    /* No floor oche marker: the rover's route passes under this wall, and a
       floor decal there would be the one new thing standing in its path. */

    // slow pulse on the LED ring
    crib3d.ticks.push(function (t) {
        const p = 1.8 + Math.sin(t * 1.6) * 0.8;
        led.material.emissiveIntensity = p;
        led2.material.emissiveIntensity = 1.0 + Math.sin(t * 1.6 + 1.0) * 0.6;
    });

    interactive(g, '\u{1F3AF} NEON DARTBOARD // 301 AT THE OCHE',
                launchAttraction('darts'), NEON.lime);
    return g;
}

/* 20 alternating wedges, a double and treble band and a bull - drawn once. */
function makeDartFaceTex() {
    const N = 256;
    const cv = document.createElement('canvas');
    cv.width = N; cv.height = N;
    const c = cv.getContext('2d');
    const cx = N / 2, cy = N / 2, R = N / 2 - 2;
    c.fillStyle = '#0b0b12'; c.fillRect(0, 0, N, N);
    const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    for (let i = 0; i < 20; i++) {
        const a0 = (i / 20) * Math.PI * 2 - Math.PI / 20;
        const a1 = a0 + Math.PI / 10;
        // body
        c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * 0.90, a0, a1); c.closePath();
        c.fillStyle = (i % 2) ? '#e8e2cc' : '#14141c'; c.fill();
        // treble band
        c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R * 0.58, a0, a1); c.closePath();
        c.save(); c.clip();
        c.beginPath(); c.arc(cx, cy, R * 0.52, 0, Math.PI * 2); c.lineWidth = R * 0.10;
        c.strokeStyle = (i % 2) ? '#d01818' : '#0d7a33'; c.stroke();
        c.restore();
        // double band at the rim
        c.beginPath(); c.arc(cx, cy, R * 0.855, a0, a1); c.lineWidth = R * 0.085;
        c.strokeStyle = (i % 2) ? '#d01818' : '#0d7a33'; c.stroke();
        // number on the outer ring
        const am = (a0 + a1) / 2;
        c.fillStyle = '#f4f1e8';
        c.font = 'bold 17px monospace';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(NUMS[i]), cx + Math.cos(am) * R * 0.955, cy + Math.sin(am) * R * 0.955);
    }
    // bull + outer bull
    c.beginPath(); c.arc(cx, cy, R * 0.105, 0, Math.PI * 2); c.fillStyle = '#0d7a33'; c.fill();
    c.beginPath(); c.arc(cx, cy, R * 0.046, 0, Math.PI * 2); c.fillStyle = '#d01818'; c.fill();
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}
/* ---- 6. CINEMA WALL  (5.25, -3.80)  1.75 x 0.20, y 2.05..3.15 -----------
   Sits ABOVE the dartboard (top 1.93) and above the hoops cabinet (top 1.95),
   which is how all three fit on the only free run of back wall. */
function buildCinemaWall() {
    const g = group('cinemaWall', 5.75, 0, -3.80);
    const bezel = mat.plastic(0x0c0c13, 0.52);
    const alu = mat.alu(0x8e97a6);

    // backlit wall treatment: strictly separated Z layers (ZERO z-fighting!)
    const wash = box(1.86, 1.30, 0.010, mat.emissive(NEON.pink, 1.15), 0, 2.60, -0.062, g);
    wash.castShadow = false;
    const wash2 = box(1.78, 1.21, 0.010, mat.emissive(NEON.cyan, 0.85), 0, 2.60, -0.046, g);
    wash2.castShadow = false;
    // bezel (z: -0.035..+0.035) + crisp screen (z: +0.036..+0.050, y: 2.14..3.10)
    box(1.75, 1.10, 0.070, bezel, 0, 2.60, 0, g);
    const face = box(1.62, 0.96, 0.014, mat.screen(0x08121e, 0.9), 0, 2.62, 0.043, g);
    face.castShadow = false;
    buildCinemaFeed(face);
    // acoustic side fins flanking bezel cleanly
    for (const s of [-1, 1]) {
        const fin = box(0.10, 1.12, 0.14, mat.fabric(0x201826), s * 0.93, 2.60, 0.03, g);
        fin.rotation.y = -s * 0.22;
        box(0.010, 1.04, 0.012, mat.emissive(s < 0 ? NEON.cyan : NEON.pink, 1.5), s * 0.878, 2.60, 0.048, g).castShadow = false;
    }
    // Glossy neon bezel strips strictly OUTSIDE the screen rectangle (ZERO overlap with face!)
    box(1.66, 0.016, 0.016, mat.emissive(NEON.cyan, 1.8), 0, 3.122, 0.046, g).castShadow = false;
    box(1.66, 0.016, 0.016, mat.emissive(NEON.pink, 1.8), 0, 2.118, 0.046, g).castShadow = false;

    // Soundbar directly under screen: 8 drivers flanking a CLEAR center digital status bay (ZERO overlap/flicker!)
    box(1.32, 0.112, 0.130, bezel, 0, 2.00, 0.050, g);               // front face: z = 0.115
    box(0.24, 0.058, 0.008, mat.plastic(0x070a12, 0.35), 0, 2.00, 0.119, g).castShadow = false;
    box(0.19, 0.014, 0.006, mat.emissive(NEON.cyan, 1.9), 0, 2.012, 0.126, g).castShadow = false;
    [-0.06, -0.02, 0.02, 0.06].forEach((px, pi) => {
        const pip = cyl(0.006, 0.006, 0.006, 8, mat.emissive(pi === 0 ? NEON.lime : (pi === 3 ? NEON.pink : NEON.cyan), 2.1), px, 1.988, 0.126, g);
        pip.rotation.x = Math.PI / 2; pip.castShadow = false;
    });
    const drvMat = mat.plastic(0x1b1e28, 0.72);
    const domeMat = mat.metal(0x64748b, 0.24);
    [-0.54, -0.41, -0.28, -0.17, 0.17, 0.28, 0.41, 0.54].forEach((dx) => {
        const rim = ring(0.032, 0.004, 16, mat.metal(0x475569, 0.35), dx, 2.00, 0.118, g);
        rim.castShadow = false;
        const cone = cyl(0.029, 0.029, 0.008, 16, drvMat, dx, 2.00, 0.119, g);
        cone.rotation.x = Math.PI / 2; cone.castShadow = false;
        const cap = cyl(0.010, 0.010, 0.006, 12, domeMat, dx, 2.00, 0.124, g);
        cap.rotation.x = Math.PI / 2; cap.castShadow = false;
    });
    // Underslung lime accent bar strictly BELOW the soundbar chassis (y = 1.936 < 1.944!)
    const barLed = box(1.24, 0.012, 0.014, mat.emissive(NEON.lime, 1.8), 0, 1.936, 0.106, g);
    barLed.castShadow = false;

    /* Console shelf under the left half - real hardware, not a decal.
       Its span and stand-off are both constrained: it must stop short of the
       basketball cabinet's marquee (which starts at world x 5.08) and stand
       proud of the dartboard, whose glowing LED surround reaches out to world
       z -3.767. Hence 0.66 wide at local x -0.57, and z 0.20 rather than 0.10. */
    box(0.66, 0.045, 0.26, alu, -0.57, 1.80, 0.20, g);
    for (const s of [-1, 1]) box(0.03, 0.17, 0.22, alu, -0.57 + s * 0.30, 1.72, 0.20, g);
    // two consoles and a controller
    box(0.30, 0.075, 0.20, mat.plastic(0x14141c, 0.4), -0.74, 1.86, 0.20, g);
    box(0.22, 0.012, 0.012, mat.emissive(NEON.cyan, 2.0), -0.74, 1.86, 0.302, g).castShadow = false;
    box(0.24, 0.10, 0.19, mat.plastic(0x1e1526, 0.45), -0.46, 1.875, 0.20, g);
    box(0.012, 0.07, 0.012, mat.emissive(NEON.pink, 2.0), -0.46, 1.875, 0.298, g).castShadow = false;
    const pad = box(0.115, 0.035, 0.075, mat.plastic(0x23232e, 0.5), -0.28, 1.84, 0.21, g);
    pad.rotation.y = 0.4;

    interactive(g, '\u{1F6E1}\u{FE0F} CINEMA GAMING WALL // PLAY FIREWALL TOWER DEFENSE',
                function () {
                    if (window.openCinemaGame) { window.openCinemaGame(); }
                    else if (window.openCinemaWall) { window.openCinemaWall(); }
                    window.playSfx && window.playSfx('click');
                }, NEON.pink);
    return g;
}

/* Attract loop for the cinema screen: cached multi-channel live broadcast carousel. */
function buildCinemaFeed(screenMesh) {
    const W = 768, H = 448;
    const CW = 512, CH = 298; // ~2.25x fewer upload bytes while staying sharp at room distance
    const cv = document.createElement('canvas');
    cv.width = CW; cv.height = CH;
    const ctx = cv.getContext('2d');
    ctx.scale(CW / W, CH / H);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 2;
    screenMesh.material = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff,
        emissiveIntensity: 1.25, roughness: 0.18, metalness: 0.0, toneMapped: true
    });

    const CHANNELS = [
        { name: 'CRITTER CAM',   bg0: '#04140d', bg1: '#0a2d1b', accent: '#39ff14', sub: 'PERIMETER SHIELD // SECTOR 01' },
        { name: 'RETRO ARCADE',  bg0: '#160524', bg1: '#2f0a42', accent: '#ff00a0', sub: 'HIGH SCORE LIVE // 24-BAND EQ' },
        { name: 'CYBER GP LIVE', bg0: '#040d24', bg1: '#0c2452', accent: '#00f3ff', sub: 'LAP 2/3  •  POS 1ST  •  312 KM/H' },
        { name: 'DEVLOG',        bg0: '#181104', bg1: '#322108', accent: '#fff01f', sub: 'TELEMETRY // CORE SIGNAL OK' }
    ];
    const chBgs = CHANNELS.map(C => {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, C.bg0); g.addColorStop(0.55, C.bg1); g.addColorStop(1, '#04060c');
        return g;
    });
    const midTop = 64, midBot = H - 68, midH = midBot - midTop;
    const hy = midTop + midH * 0.46;
    const gpSg = ctx.createRadialGradient(W * 0.5, hy - 8, 12, W * 0.5, hy - 8, 118);
    gpSg.addColorStop(0, '#fff29c'); gpSg.addColorStop(0.45, '#ff4da6'); gpSg.addColorStop(1, 'rgba(255,0,160,0)');
    const gpSunG = ctx.createLinearGradient(0, hy - 74, 0, hy);
    gpSunG.addColorStop(0, '#fde047'); gpSunG.addColorStop(1, '#ff00a0');
    const cachedEqG = ctx.createLinearGradient(0, midBot - 24, 0, midTop + 26);
    cachedEqG.addColorStop(0.0, '#00f3ff'); cachedEqG.addColorStop(0.55, '#ff00a0'); cachedEqG.addColorStop(1.0, '#fde047');

    let ch = 2, nextCh = 7.5, last = 0; // start on CYBER GP LIVE so it looks killer immediately!
    const bars = Array.from({ length: 28 }, (_, i) => 0.25 + 0.35 * Math.abs(Math.sin(i * 0.45)));
    const peaks = bars.slice();

    crib3d.ticks.push(function (t) {
        if (camMoving || t - last < 0.18) { return; } // ~5.5fps & pauses during active 360° spin
        last = t;
        if (t > nextCh) { nextCh = t + 7.5; ch = (ch + 1) % CHANNELS.length; }
        const C = CHANNELS[ch];
        const chProg = Math.max(0, Math.min(1, 1 - (nextCh - t) / 7.5));

        ctx.fillStyle = chBgs[ch]; ctx.fillRect(0, 0, W, H);

        // Update animated EQ bar values + peak-hold caps
        for (let i = 0; i < bars.length; i++) {
            const target = 0.14 + 0.78 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 0.42)) * (0.65 + 0.35 * Math.cos(t * 1.1 - i * 0.2));
            bars[i] += (target - bars[i]) * 0.28;
            if (bars[i] >= peaks[i]) peaks[i] = bars[i];
            else peaks[i] = Math.max(bars[i], peaks[i] - 0.022);
        }

        if (ch === 2) {
            // CH 03: CYBER GP LIVE — synthwave sunset + perspective grid highway + racing light-trails!
            ctx.fillStyle = gpSg; ctx.beginPath(); ctx.arc(W * 0.5, hy - 8, 118, 0, Math.PI * 2); ctx.fill();
            // Horizon scan-cut sun disc
            ctx.save(); ctx.beginPath(); ctx.arc(W * 0.5, hy - 8, 66, Math.PI, 0); ctx.closePath(); ctx.clip();
            ctx.fillStyle = gpSunG; ctx.fillRect(W * 0.5 - 70, hy - 76, 140, 80);
            ctx.fillStyle = C.bg1;
            for (let sy = 0; sy < 4; sy++) ctx.fillRect(W * 0.5 - 70, hy - 14 - sy * 13, 140, 3 + sy * 0.8);
            ctx.restore();
            // Perspective scrolling neon road & side grid
            ctx.strokeStyle = 'rgba(0,243,255,0.42)'; ctx.lineWidth = 2;
            const scroll = (t * 2.2) % 1;
            for (let gi = 0; gi < 9; gi++) {
                const p = ((gi + scroll) / 9);
                const yy = hy + p * p * (midBot - hy);
                ctx.beginPath(); ctx.moveTo(20, yy); ctx.lineTo(W - 20, yy); ctx.stroke();
            }
            for (let li = -6; li <= 6; li++) {
                ctx.strokeStyle = Math.abs(li) <= 2 ? 'rgba(255,0,160,0.65)' : 'rgba(0,243,255,0.32)';
                ctx.beginPath(); ctx.moveTo(W * 0.5 + li * 16, hy); ctx.lineTo(W * 0.5 + li * 112, midBot); ctx.stroke();
            }
            // Twin neon racer silhouettes darting up the track
            const rx = W * 0.5 + Math.sin(t * 1.4) * 90;
            ctx.fillStyle = '#00f3ff';
            ctx.beginPath(); ctx.moveTo(rx, midBot - 82); ctx.lineTo(rx - 30, midBot - 36); ctx.lineTo(rx + 30, midBot - 36); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.fillRect(rx - 14, midBot - 44, 28, 6);
            // Compact mini equalizer overlay on bottom-left
            for (let i = 0; i < 10; i++) {
                const bh = 8 + bars[i] * 52;
                ctx.fillStyle = 'rgba(0,243,255,0.75)';
                ctx.fillRect(28 + i * 11, midBot - 14 - bh, 7, bh);
            }
            // Mini race telemetry card on right
            ctx.fillStyle = 'rgba(6,14,32,0.78)'; ctx.fillRect(W - 196, midTop + 16, 172, 92);
            ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 2; ctx.strokeRect(W - 196, midTop + 16, 172, 92);
            ctx.fillStyle = '#39ff14'; ctx.font = 'bold 20px monospace'; ctx.fillText('312 KM/H', W - 180, midTop + 48);
            ctx.fillStyle = '#fde047'; ctx.font = 'bold 16px monospace'; ctx.fillText('LAP 2 / 3', W - 180, midTop + 74);
            ctx.fillStyle = '#ff66cc'; ctx.font = 'bold 15px monospace'; ctx.fillText('POS: 1ST ★', W - 180, midTop + 96);
        } else if (ch === 0) {
            // CH 01: CRITTER CAM — radar sweep scope + telemetry bars
            const cx = W * 0.34, cy = midTop + midH * 0.5, rr = 122;
            ctx.strokeStyle = 'rgba(57,255,20,0.28)'; ctx.lineWidth = 2;
            for (let r = 1; r <= 4; r++) { ctx.beginPath(); ctx.arc(cx, cy, rr * r / 4, 0, Math.PI * 2); ctx.stroke(); }
            ctx.beginPath(); ctx.moveTo(cx - rr, cy); ctx.lineTo(cx + rr, cy); ctx.moveTo(cx, cy - rr); ctx.lineTo(cx, cy + rr); ctx.stroke();
            const ang = (t * 1.9) % (Math.PI * 2);
            ctx.fillStyle = 'rgba(57,255,20,0.20)';
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rr, ang - 0.55, ang); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); ctx.stroke();
            [[0.4, -0.35], [-0.52, 0.28], [0.22, 0.62]].forEach(([bx, by], bi) => {
                ctx.fillStyle = bi === 1 ? '#00f3ff' : '#fde047';
                ctx.beginPath(); ctx.arc(cx + bx * rr, cy + by * rr, 5 + Math.sin(t * 6 + bi) * 1.5, 0, Math.PI * 2); ctx.fill();
            });
            // Right telemetry bars
            for (let i = 0; i < 6; i++) {
                const yy = midTop + 34 + i * 44;
                ctx.fillStyle = 'rgba(57,255,20,0.16)'; ctx.fillRect(W * 0.58, yy, 276, 18);
                ctx.fillStyle = i % 2 ? '#00f3ff' : '#39ff14'; ctx.fillRect(W * 0.58, yy, 276 * bars[i * 3], 18);
            }
        } else if (ch === 1) {
            // CH 02: RETRO ARCADE — segmented neon spectrum analyzer with peak caps!
            const segs = 14, bw = 20, gap = 5, sx0 = 36;
            for (let i = 0; i < bars.length; i++) {
                const lit = Math.max(1, Math.round(bars[i] * segs));
                const pk = Math.min(segs - 1, Math.round(peaks[i] * segs));
                for (let s = 0; s < lit; s++) {
                    ctx.fillStyle = cachedEqG;
                    ctx.fillRect(sx0 + i * (bw + gap), midBot - 22 - s * 18, bw, 13);
                }
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(sx0 + i * (bw + gap), midBot - 22 - pk * 18, bw, 4);
            }
        } else {
            // CH 04: DEVLOG — dual glowing oscilloscope waveforms!
            ctx.strokeStyle = 'rgba(255,240,31,0.16)'; ctx.lineWidth = 1.5;
            for (let gx = 32; gx < W - 32; gx += 48) { ctx.beginPath(); ctx.moveTo(gx, midTop + 16); ctx.lineTo(gx, midBot - 16); ctx.stroke(); }
            for (let gy = midTop + 20; gy < midBot - 10; gy += 48) { ctx.beginPath(); ctx.moveTo(32, gy); ctx.lineTo(W - 32, gy); ctx.stroke(); }
            [['#fff01f', 1.0, 0.0], ['#00f3ff', 1.6, 1.4]].forEach(([col, fq, ph]) => {
                ctx.strokeStyle = col; ctx.lineWidth = 4;
                ctx.beginPath();
                for (let x = 32; x <= W - 32; x += 6) {
                    const y = midTop + midH * 0.5 + Math.sin(x * 0.022 * fq + t * 3.8 + ph) * 76 * Math.cos(x * 0.005 + t * 0.6);
                    if (x === 32) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
            });
        }

        // Subtle CRT scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        for (let sy = midTop; sy < midBot; sy += 6) ctx.fillRect(0, sy, W, 2);

        // Top broadcast bar
        ctx.fillStyle = 'rgba(4,6,14,0.92)'; ctx.fillRect(0, 0, W, midTop);
        ctx.fillStyle = C.accent; ctx.fillRect(0, midTop - 3, W, 3);
        ctx.fillStyle = C.accent; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'left';
        ctx.fillText(C.name, 24, 42);
        ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(W - 226, 14, 96, 34);
        ctx.fillStyle = '#fde047'; ctx.font = 'bold 20px monospace'; ctx.fillText('HD 60P', W - 214, 38);
        ctx.fillStyle = C.accent; ctx.fillRect(W - 118, 14, 94, 34);
        ctx.fillStyle = '#050812'; ctx.font = 'bold 22px monospace'; ctx.fillText('CH 0' + (ch + 1), W - 104, 38);

        // Bottom broadcast ticker bar + channel progress line + blinking LIVE dot
        ctx.fillStyle = 'rgba(4,6,14,0.94)'; ctx.fillRect(0, midBot, W, H - midBot);
        ctx.fillStyle = C.accent; ctx.fillRect(0, midBot, W * chProg, 4);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 19px monospace';
        ctx.fillText('CINEMA GAMING WALL  //  CLICK TO OPEN', 24, H - 30);
        ctx.fillStyle = C.accent; ctx.font = '15px monospace';
        ctx.fillText(C.sub, 24, H - 10);
        // Signal bars + pulsing LIVE pill
        for (let sb = 0; sb < 4; sb++) {
            ctx.fillStyle = '#39ff14';
            ctx.fillRect(W - 156 + sb * 10, H - 22 - sb * 5, 6, 8 + sb * 5);
        }
        const liveOn = Math.floor(t * 2) % 2 === 0;
        ctx.fillStyle = liveOn ? '#ff2244' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(W - 92, H - 30, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 19px monospace';
        ctx.fillText('LIVE', W - 76, H - 24);
        tex.needsUpdate = true;
    });
}

/* The heading the arcade corner is built on. The arcade cabinet reaches it
   with rotation.y -1.25 because its front is its local -z; the Cyberball
   table and the bar counter both front their local +z, so for them the
   bearing IS the rotation. Keep these three in step: if one turns, they all
   look wrong. */
const BAR_FACING = 1.891;          // 108.4 deg - the arcade corner's heading

/* ---- 7. BAR COUNTER  (-2.95, 5.30)  1.10 x 0.60 x 1.10 ------------------
   A decorative beverage station: the taps pour a fictional mixer. There is no
   purchasing and no alcohol-sales behaviour anywhere in it.

   FACING, 2026-12: the bar used to look down the wall (+z) while the arcade
   cabinet and the Cyberball table beside it fronted the room. All three now
   share one heading. The arcade's front is its local -z at rotation.y -1.25,
   which points to world (0.949, -0.315); the pinball's front is its local +z,
   so its rotation.y 1.891 IS that bearing. This counter's front is also its
   local +z - the foot rail, the front panelling, the fridge and the drip tray
   all sit at positive z - so it takes the same 1.891.

   The counter is 1.10m where it used to be 1.45m, and that is the price of
   the turn rather than a style choice. Turned to face the room, the bar's
   length runs along the wall instead of across it, and the wall is full: the
   arcade, the Cyberball table and the floor's near edge leave a 1.42m pocket
   where the old 1.45m counter needed 1.66m once rotated. Sliding the pinball
   back 0.26m - far enough to touch the arcade - still left only 6mm. At 1.10m
   the whole piece fits with real clearance and nothing else in the room had
   to move. Every part below is re-spaced for the shorter top; the group is
   NOT scaled, which would have turned the tap tower, the glasses and the foot
   rail into ellipses. */
function buildBarCounter() {
    const g = group('miniBar', -2.95, 0, 5.95);
    g.rotation.y = BAR_FACING;
    const carcass = mat.plastic(0x2a1c12, 0.6);
    const stone = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.3, metalness: 0.2 });
    const alu = mat.alu(0xb4bcc8);

    // body, toe kick, stone top, brass foot rail & corner kick guards
    box(1.10, 0.96, 0.56, carcass, 0, 0.52, 0, g);
    box(1.04, 0.08, 0.50, mat.plastic(0x16100c, 0.7), 0, 0.04, 0, g);
    box(1.16, 0.06, 0.66, stone, 0, 1.03, 0, g);
    // Subtle dark beveled sub-apron + brass bullnose trim along countertop edge
    box(1.18, 0.018, 0.018, mat.metal(0x1b202b, 0.35), 0, 1.008, 0.326, g).castShadow = false;
    box(1.16, 0.032, 0.032, mat.metal(0xb98a3c, 0.28), 0, 1.068, 0.316, g).castShadow = false;
    // Brushed brass corner bumper strips on front vertical corners
    for (const s of [-1, 1]) {
        box(0.022, 0.92, 0.022, mat.metal(0xb98a3c, 0.28), s * 0.545, 0.52, 0.282, g).castShadow = false;
    }
    const rail = cyl(0.022, 0.022, 0.98, 12, mat.metal(0xb98a3c, 0.26), 0, 0.22, 0.34, g);
    rail.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
        cyl(0.024, 0.024, 0.22, 10, mat.metal(0xb98a3c, 0.26), s * 0.46, 0.11, 0.34, g);
        cyl(0.040, 0.044, 0.012, 12, mat.metal(0x8e6728, 0.32), s * 0.46, 0.006, 0.34, g).castShadow = false;
    }
    // front panelling with vertical walnut tambour slats & brass bay dividers
    for (let i = 0; i < 3; i++) {
        const bx = -0.355 + i * 0.355;
        box(0.32, 0.72, 0.02, mat.plastic(0x33200f, 0.65), bx, 0.56, 0.29, g);
        if (i > 0) {
            for (let sl = -3; sl <= 3; sl++) {
                box(0.016, 0.66, 0.010, mat.plastic(0x422a16, 0.58), bx + sl * 0.036, 0.56, 0.302, g).castShadow = false;
            }
            box(0.30, 0.018, 0.012, mat.metal(0xb98a3c, 0.32), bx, 0.91, 0.302, g).castShadow = false;
            box(0.30, 0.018, 0.012, mat.metal(0xb98a3c, 0.32), bx, 0.21, 0.302, g).castShadow = false;
        }
    }
    // Lower cyan accent kick LED strip + warm under-counter glow strip
    const underLed = box(1.06, 0.016, 0.016, mat.emissive(NEON.warm, 2.0), 0, 0.985, 0.30, g);
    underLed.castShadow = false;
    box(1.00, 0.010, 0.010, mat.emissive(NEON.cyan, 1.3), 0, 0.075, 0.255, g).castShadow = false;

    // --- mini-fridge, glass door, aluminum frame & digital thermostat set into the left bay
    const fr = new THREE.Group();
    fr.position.set(-0.355, 0.50, 0.30);                 // centred on the left bay
    g.add(fr);
    box(0.43, 0.64, 0.022, mat.metal(0x181c26, 0.38), 0, 0, -0.012, fr);
    // Thin brushed aluminum perimeter frame around glass door
    box(0.41, 0.020, 0.026, alu, 0,  0.30, 0.008, fr).castShadow = false;
    box(0.41, 0.020, 0.026, alu, 0, -0.30, 0.008, fr).castShadow = false;
    box(0.020, 0.60, 0.026, alu, -0.195, 0, 0.008, fr).castShadow = false;
    box(0.020, 0.60, 0.026, alu,  0.195, 0, 0.008, fr).castShadow = false;
    box(0.38, 0.58, 0.026, mat.tintGlass(0x0d1a22), 0, 0, 0.005, fr).castShadow = false;
    const chill = box(0.36, 0.56, 0.012, mat.emissive(NEON.cyan, 1.1), 0, 0, -0.02, fr);
    chill.castShadow = false;
    // Tiny top digital temp display inside glass door
    box(0.11, 0.028, 0.010, mat.plastic(0x090d16, 0.4), 0, 0.26, 0.018, fr).castShadow = false;
    box(0.07, 0.012, 0.006, mat.emissive(NEON.cyan, 1.9), 0, 0.26, 0.024, fr).castShadow = false;
    // Wire shelf bars inside bay
    [-0.22, 0.02].forEach(function (sy2) {
        box(0.35, 0.008, 0.09, mat.metal(0x94a3b8, 0.3), 0, sy2, -0.08, fr).castShadow = false;
    });
    // two shelves of CyberCritters neon energy cans behind the fridge glass
    const FRIDGE_CANS = [
        { bg: 0x051428, glow: NEON.cyan },
        { bg: 0x091d0e, glow: NEON.lime },
        { bg: 0x24071c, glow: NEON.pink },
        { bg: 0x241d06, glow: NEON.yellow }
    ];
    for (let row = 0; row < 2; row++)
        for (let i = 0; i < 4; i++) {
            const cSpec = FRIDGE_CANS[(i + row) % FRIDGE_CANS.length];
            const cx = -0.12 + i * 0.08, cy = -0.17 + row * 0.24;
            cyl(0.025, 0.025, 0.088, 12, mat.metal(cSpec.bg, 0.25), cx, cy, -0.08, fr);
            cyl(0.0255, 0.0255, 0.010, 12, alu, cx, cy + 0.044, -0.08, fr);
            cyl(0.026, 0.026, 0.032, 12, mat.emissive(cSpec.glow, 1.35), cx, cy + 0.004, -0.08, fr).castShadow = false;
        }
    cyl(0.011, 0.011, 0.28, 10, alu, 0.155, 0, 0.038, fr);           // vertical chrome pull handle
    box(0.016, 0.014, 0.028, alu, 0.155,  0.12, 0.024, fr).castShadow = false;
    box(0.016, 0.014, 0.028, alu, 0.155, -0.12, 0.024, fr).castShadow = false;

    // --- Countertop flavored syrup pump bottles (left rear corner, clear of back-bar!) ---
    [[-0.44, NEON.pink], [-0.36, NEON.cyan], [-0.28, NEON.lime]].forEach(function (syB) {
        cyl(0.024, 0.026, 0.12, 12, mat.glass(syB[1], 0.35), syB[0], 1.12, 0.02, g);
        cyl(0.010, 0.012, 0.032, 10, mat.plastic(0x1e2432, 0.35), syB[0], 1.195, 0.02, g);
        box(0.008, 0.012, 0.036, mat.plastic(0xe2e8f0, 0.3), syB[0], 1.215, 0.032, g).castShadow = false;
    });

    // --- dual-tap dispenser on the countertop (detailed chrome tower + medallions + collars)
    const tap = new THREE.Group();
    /* z 0.02, not -0.12: the tower is 0.34m tall and at -0.12 it came up
       through the back-bar's bottom shelf by 0.028m. */
    tap.position.set(0.26, 1.06, 0.02);
    g.add(tap);
    cyl(0.088, 0.098, 0.036, 20, mat.metal(0x8892a2, 0.24), 0, 0.018, 0, tap);
    cyl(0.068, 0.078, 0.020, 20, mat.metal(0xc2cad6, 0.18), 0, 0.044, 0, tap);
    cyl(0.038, 0.042, 0.33, 18, mat.metal(0xc8ccd4, 0.16), 0, 0.215, 0, tap);
    // Decorative brushed chrome cap dome on tower top
    cyl(0.042, 0.040, 0.018, 18, mat.metal(0x9aa4b2, 0.20), 0, 0.386, 0, tap);
    const towerCapGlow = ring(0.036, 0.004, 18, mat.emissive(NEON.cyan, 1.6), 0, 0.396, 0, tap);
    towerCapGlow.rotation.x = Math.PI / 2; towerCapGlow.castShadow = false;
    // Small front pressure/temperature gauge on tower column
    const gaugeRim = cyl(0.019, 0.019, 0.012, 16, mat.metal(0x2d3340, 0.3), 0, 0.23, 0.040, tap);
    gaugeRim.rotation.x = Math.PI / 2;
    const gaugeCv = document.createElement('canvas');
    gaugeCv.width = 64; gaugeCv.height = 64;
    const gx = gaugeCv.getContext('2d');
    gx.fillStyle = '#07101f'; gx.beginPath(); gx.arc(32, 32, 30, 0, Math.PI * 2); gx.fill();
    gx.strokeStyle = '#00f3ff'; gx.lineWidth = 4; gx.stroke();
    gx.strokeStyle = '#39ff14'; gx.lineWidth = 3; gx.beginPath(); gx.moveTo(32, 32); gx.lineTo(44, 18); gx.stroke();
    gx.fillStyle = '#facc15'; gx.font = 'bold 12px monospace'; gx.textAlign = 'center'; gx.fillText('36°F', 32, 50);
    const gaugeTex = new THREE.CanvasTexture(gaugeCv); gaugeTex.colorSpace = THREE.SRGBColorSpace;
    const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), new THREE.MeshBasicMaterial({ map: gaugeTex }));
    gaugeFace.position.set(0, 0.23, 0.047); tap.add(gaugeFace);

    const levers = [];
    const TAP_FLAVORS = [
        { col: NEON.cyan, hex: '#00f3ff', label: 'PV', handle: 0x00d8e8 },
        { col: NEON.pink, hex: '#ff00a0', label: 'IB', handle: 0xff00a0 }
    ];
    for (let ti = 0; ti < 2; ti++) {
        const s = ti === 0 ? -1 : 1;
        const tf = TAP_FLAVORS[ti];
        // Chrome faucet shank & collar
        const arm = cyl(0.015, 0.017, 0.165, 12, mat.metal(0xc8ccd4, 0.16), s * 0.065, 0.33, 0.095, tap);
        arm.rotation.z = s * 0.95;
        const collar = cyl(0.022, 0.022, 0.020, 14, mat.metal(0x3a4150, 0.28), s * 0.128, 0.320, 0.135, tap);
        collar.castShadow = false;
        // Curved spout tip
        cyl(0.013, 0.010, 0.065, 12, mat.metal(0xd4d9e2, 0.15), s * 0.128, 0.282, 0.140, tap);
        // Sculpted lever pivot group so tap handle tilts cleanly from the collar
        const pivot = new THREE.Group();
        pivot.position.set(s * 0.128, 0.328, 0.125);
        pivot.rotation.x = -0.35;
        tap.add(pivot);
        cyl(0.006, 0.008, 0.055, 8, mat.metal(0xd8dee9, 0.18), 0, 0.028, 0, pivot);
        cyl(0.015, 0.011, 0.062, 12, mat.plastic(tf.handle, 0.24), 0, 0.072, 0, pivot);
        // Glowing flavor medallion disc on tap handle
        const medCv = document.createElement('canvas'); medCv.width = 64; medCv.height = 64;
        const mx = medCv.getContext('2d');
        mx.fillStyle = '#090e1c'; mx.beginPath(); mx.arc(32, 32, 30, 0, Math.PI * 2); mx.fill();
        mx.strokeStyle = tf.hex; mx.lineWidth = 6; mx.stroke();
        mx.fillStyle = '#ffffff'; mx.font = 'bold 24px monospace'; mx.textAlign = 'center'; mx.fillText(tf.label, 32, 41);
        const medTex = new THREE.CanvasTexture(medCv); medTex.colorSpace = THREE.SRGBColorSpace;
        const med = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ map: medTex }));
        med.position.set(0, 0.105, 0.008); pivot.add(med);
        levers.push(pivot);
    }
    const tapGlow = ring(0.104, 0.008, 22, mat.emissive(NEON.lime, 2.0), 0, 0.048, 0, tap);
    tapGlow.rotation.x = Math.PI / 2; tapGlow.castShadow = false;

    // --- perforated stainless drip tray, detailed poured glass with ice/bubbles/straw, and waiting glass
    box(0.32, 0.020, 0.17, mat.metal(0x525a68, 0.28), 0.26, 1.069, 0.20, g).castShadow = false;
    const grateCv = document.createElement('canvas'); grateCv.width = 128; grateCv.height = 64;
    const grx = grateCv.getContext('2d');
    grx.fillStyle = '#1d222c'; grx.fillRect(0, 0, 128, 64);
    grx.fillStyle = '#8e98a8';
    for (let gy = 4; gy < 62; gy += 8) grx.fillRect(4, gy, 120, 3);
    for (let gx2 = 6; gx2 < 126; gx2 += 14) grx.fillRect(gx2, 4, 2, 56);
    const grateTex = new THREE.CanvasTexture(grateCv); grateTex.colorSpace = THREE.SRGBColorSpace;
    const grate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.30, 0.15),
        new THREE.MeshStandardMaterial({ map: grateTex, roughness: 0.28, metalness: 0.65 })
    );
    grate.rotation.x = -Math.PI / 2; grate.position.set(0.26, 1.080, 0.20); g.add(grate);

    /* The poured glass sits under the LEFT nozzle (bar-local x 0.132, which is
       the tower's own x less 0.128), so the stream below actually lands in it
       rather than beside it. */
    const glassA = cyl(0.041, 0.032, 0.142, 18, mat.glass(0xdaf0ff, 0.14), 0.132, 1.150, 0.16, g);
    const glassRim = ring(0.041, 0.0028, 20, mat.glass(0xeaf7ff, 0.22), 0.132, 1.221, 0.16, g);
    glassRim.rotation.x = Math.PI / 2; glassRim.castShadow = false;
    const fillMat = mat.emissive(0xff8a1e, 0.85);
    const fill = cyl(0.036, 0.029, 0.088, 16, fillMat, 0.132, 1.126, 0.16, g);
    fill.castShadow = false;
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, emissive: 0xffedd5, emissiveIntensity: 0.35, roughness: 0.6 });
    const foam = cyl(0.0365, 0.036, 0.014, 16, foamMat, 0.132, 1.170, 0.16, g);
    foam.castShadow = false;
    // Translucent ice cubes floating near the top
    const iceMat = mat.glass(0xe0f2fe, 0.38);
    const ice1 = box(0.016, 0.015, 0.016, iceMat, 0.121, 1.162, 0.155, g); ice1.rotation.set(0.3, 0.5, 0.2); ice1.castShadow = false;
    const ice2 = box(0.014, 0.014, 0.015, iceMat, 0.142, 1.158, 0.168, g); ice2.rotation.set(-0.2, 0.8, -0.3); ice2.castShadow = false;
    // Rising fizzy carbonation bubbles
    const bubbles = [];
    for (let bi = 0; bi < 6; bi++) {
        const b = sph(0.0038 + (bi % 2) * 0.0014, 6, mat.emissive(0xffffff, 1.1),
                      0.132 + Math.cos(bi * 1.1) * 0.019, 1.11 + bi * 0.012, 0.16 + Math.sin(bi * 1.1) * 0.019, g);
        b.castShadow = false; bubbles.push(b);
    }
    // Neon sipper straw angled inside glassA
    const straw = cyl(0.0032, 0.0032, 0.165, 8, mat.emissive(NEON.pink, 0.8), 0.148, 1.19, 0.16, g);
    straw.rotation.z = -0.22; straw.castShadow = false;

    // the pour itself: nozzle mouth is at y 1.31, the glass rim at y 1.221
    const streamMat = mat.emissive(0xff8a1e, 1.5);
    const stream = cyl(0.0062, 0.0078, 0.115, 10, streamMat, 0.132, 1.255, 0.16, g);
    stream.castShadow = false; stream.receiveShadow = false;

    // Waiting clean glass on neon coaster
    cyl(0.048, 0.050, 0.006, 18, mat.plastic(0x111827, 0.55), 0.36, 1.083, 0.20, g).castShadow = false;
    const coasterGlow = ring(0.047, 0.003, 18, mat.emissive(NEON.cyan, 1.4), 0.36, 1.087, 0.20, g);
    coasterGlow.rotation.x = Math.PI / 2; coasterGlow.castShadow = false;
    cyl(0.040, 0.032, 0.14, 16, mat.glass(0xcfe6f2, 0.14), 0.36, 1.157, 0.20, g);
    // Compact napkin caddy + straw cup beside the bar menu
    box(0.095, 0.068, 0.055, mat.metal(0x283040, 0.35), -0.34, 1.094, 0.17, g);
    for (let ni = 0; ni < 4; ni++) {
        box(0.078, 0.088, 0.005, mat.plastic(0xf1f5f9, 0.9), -0.34, 1.112, 0.155 + ni * 0.009, g).castShadow = false;
    }

    // --- Detailed "CRITTER COOLER" tabletop bar menu easel (replaces blank yellow card!) ---
    const menuStand = new THREE.Group();
    menuStand.position.set(-0.10, 1.062, 0.145);
    g.add(menuStand);
    // Weighted dark slate base slot
    box(0.185, 0.014, 0.048, mat.metal(0x1e2432, 0.4), 0, 0.007, 0, menuStand);
    const menuCv = document.createElement('canvas');
    menuCv.width = 512; menuCv.height = 352;
    const mc = menuCv.getContext('2d');
    // Dark cyber background with vibrant yellow-gold header & neon cyan/pink frame
    mc.fillStyle = '#090d1a'; mc.fillRect(0, 0, 512, 352);
    mc.strokeStyle = '#facc15'; mc.lineWidth = 10; mc.strokeRect(8, 8, 496, 336);
    mc.strokeStyle = '#00f3ff'; mc.lineWidth = 3; mc.strokeRect(18, 18, 476, 316);
    // Bright yellow top header banner
    mc.fillStyle = '#facc15'; mc.fillRect(22, 22, 468, 66);
    mc.fillStyle = '#090d1a'; mc.font = 'bold 30px monospace'; mc.textAlign = 'center';
    mc.fillText('CRITTER COOLER', 256, 56);
    mc.font = 'bold 14px monospace';
    mc.fillText('CYBERCRITTERS SODA & ENERGY BAR', 256, 78);
    // Menu drink list (2 clean columns x 3 rows)
    const menuItems = [
        ['PAW-VOLT',  'Blue-Razz',  '#00f3ff'],
        ['BYTE-FIZZ', 'Citrus Lime','#39ff14'],
        ['IGGY-BERRY','Wild Berry', '#ff00a0'],
        ['CRIT-BREW', 'Vanilla Cola','#facc15'],
        ['GLITCH-GP', 'Holo Grape', '#a855f7'],
        ['KRNL-CRM',  'Amber Cream','#fb923c']
    ];
    menuItems.forEach((it, idx) => {
        const col = idx % 2, row = Math.floor(idx / 2);
        const lx = 38 + col * 228, ly = 114 + row * 56;
        mc.fillStyle = '#11182c'; mc.fillRect(lx, ly, 210, 44);
        mc.fillStyle = it[2]; mc.fillRect(lx, ly, 8, 44);
        mc.font = 'bold 19px monospace'; mc.textAlign = 'left';
        mc.fillText(it[0], lx + 18, ly + 22);
        mc.fillStyle = '#cbd5e1'; mc.font = '13px monospace';
        mc.fillText(it[1], lx + 18, ly + 38);
    });
    // Bottom footer pill badge
    mc.fillStyle = '#ff00a0'; mc.fillRect(38, 286, 436, 36);
    mc.fillStyle = '#ffffff'; mc.font = 'bold 16px monospace'; mc.textAlign = 'center';
    mc.fillText('TAP TO MIX  ·  0.0% PROOF  ·  100% HYPE', 256, 310);
    const menuTex = new THREE.CanvasTexture(menuCv);
    menuTex.colorSpace = THREE.SRGBColorSpace;
    menuTex.anisotropy = 4;
    const cardPivot = new THREE.Group();
    cardPivot.position.set(0, 0.012, 0);
    cardPivot.rotation.x = -0.45;
    menuStand.add(cardPivot);
    // Thin dark backing plate + glowing printed menu face
    box(0.184, 0.128, 0.006, mat.plastic(0x111827, 0.4), 0, 0.064, 0, cardPivot);
    const card = new THREE.Mesh(
        new THREE.PlaneGeometry(0.178, 0.122),
        new THREE.MeshStandardMaterial({ map: menuTex, emissiveMap: menuTex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.35 })
    );
    card.position.set(0, 0.064, 0.004);
    cardPivot.add(card);

    /* Pouring animation, on a 7s loop that cycles through CyberCritters soda
       flavors: the left lever pulls, a stream runs for 1.8s, the glass fills
       with fizz & floating ice, holds, then resets to the next flavor. */
    const POUR_COLORS = [0xfb923c, NEON.cyan, NEON.pink, NEON.lime, 0xa855f7, NEON.yellow];
    const POUR_EVERY = 7.0, POUR_FOR = 1.8, HOLD_FOR = 3.0;
    const FILL_BASE = 1.126 - 0.044;           // where the glass's inside floor is
    crib3d.ticks.push(function (t) {
        tapGlow.material.emissiveIntensity = 1.5 + Math.sin(t * 2.2) * 0.7;
        underLed.material.emissiveIntensity = 1.7 + Math.sin(t * 0.8) * 0.4;
        towerCapGlow.material.emissiveIntensity = 1.3 + Math.sin(t * 1.9) * 0.5;

        const cycleIdx = Math.floor(t / POUR_EVERY) % POUR_COLORS.length;
        const flavorHex = POUR_COLORS[cycleIdx];
        fillMat.color.setHex(flavorHex); fillMat.emissive.setHex(flavorHex);
        streamMat.color.setHex(flavorHex); streamMat.emissive.setHex(flavorHex);

        const ph = t % POUR_EVERY;
        const pouring = ph < POUR_FOR;
        stream.visible = pouring;
        if (pouring) {
            stream.scale.set(0.84 + Math.sin(t * 28) * 0.20, 1, 0.84 + Math.cos(t * 24) * 0.20);
        }
        const level = pouring ? (0.14 + (ph / POUR_FOR) * 0.86)
                              : (ph < POUR_FOR + HOLD_FOR ? 1.0 : 0.14);
        fill.scale.y = level;
        const topY = FILL_BASE + 0.088 * level;
        fill.position.y = FILL_BASE + (0.088 * level) / 2;
        foam.position.y = topY + 0.004;
        foam.scale.setScalar(0.92 + level * 0.08);
        ice1.position.y = Math.max(FILL_BASE + 0.015, topY - 0.004 + Math.sin(t * 3.1) * 0.002);
        ice2.position.y = Math.max(FILL_BASE + 0.015, topY - 0.007 + Math.cos(t * 2.7) * 0.002);
        for (let bi = 0; bi < bubbles.length; bi++) {
            const bt = (t * 0.9 + bi * 0.27) % 1.0;
            bubbles[bi].position.y = FILL_BASE + 0.008 + bt * Math.max(0.012, 0.088 * level - 0.010);
            bubbles[bi].visible = level > 0.2;
        }
        levers[0].rotation.x = pouring ? -1.05 : -0.35;
    });

    interactive(g, '\u{1F378} MINI-BAR // MIX A CRITTER COOLER',
                function () {
                    if (window.openMiniBar) { window.openMiniBar(); }
                    else if (window.inspectGamerGear) { window.inspectGamerGear('fridge'); }
                    window.playSfx && window.playSfx('click');
                }, NEON.warm);
    return g;
}

/* ---- 8. BACK-BAR GANTRY  (-3.159, 5.370)  1.06 x 0.22, y 1.10..1.95 -----
   Free-standing rather than wall-mounted: the left wall at this z is at the
   extreme edge of frame, where only about half of a wall shelf is in view.

   It carries the counter's heading and sits 0.22m behind it, measured along
   that heading rather than along world z - which is why the position is no
   longer the counter's x with a smaller z. Shortened to 1.06m to match the
   1.10m counter it stands behind. */
function buildBarGantry() {
    const g = group('barGantry', -3.159, 0, 6.020);
    g.rotation.y = BAR_FACING;
    const woodDark = mat.plastic(0x241709, 0.62);
    const SHELF_Y = [1.26, 1.52, 1.78];

    // uprights + crown
    for (const s of [-1, 1]) box(0.07, 0.85, 0.20, woodDark, s * 0.495, 1.525, 0, g);
    box(1.06, 0.09, 0.22, woodDark, 0, 1.905, 0, g);
    // back panel, lit from behind
    const panel = box(0.96, 0.78, 0.018, mat.emissive(NEON.pink, 0.9), 0, 1.52, -0.085, g);
    panel.castShadow = false;
    const panel2 = box(0.90, 0.72, 0.012, mat.emissive(NEON.cyan, 0.6), 0, 1.52, -0.072, g);
    panel2.castShadow = false;

    // CyberCritters Drink Bar neon marquee header on the back-bar crown
    const barSignTex = labelTexture('🐾 CYBERCRITTERS DRINKS 🐾', '#070a18', '#00f3ff', '#ff00a0', 256, 48);
    const barSign = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.14),
        new THREE.MeshBasicMaterial({ map: barSignTex })
    );
    barSign.position.set(0, 1.915, 0.114);
    g.add(barSign);

    const CRITTER_DRINKS_3D = [
        { name: 'PAW-VOLT',  hex: '#00f3ff', body: 0x06162b, col: NEON.cyan,   can: true  },
        { name: 'BYTE-FIZZ', hex: '#39ff14', body: 0x091e0e, col: NEON.lime,   can: true  },
        { name: 'IGGY-BERR', hex: '#ff00a0', body: 0x26061d, col: NEON.pink,   can: false },
        { name: 'CRIT-BREW', hex: '#fff01f', body: 0x261d06, col: NEON.yellow, can: false },
        { name: 'GLITCH-GP', hex: '#a855f7', body: 0x1a0b2e, col: 0xa855f7,    can: true  },
        { name: 'KRNL-CRM',  hex: '#fb923c', body: 0x261206, col: 0xfb923c,    can: false }
    ];
    const drinkMats = CRITTER_DRINKS_3D.map(function (dk) {
        const dc = document.createElement('canvas');
        dc.width = 128; dc.height = 128;
        const dx = dc.getContext('2d');
        dx.fillStyle = '#090e1c'; dx.fillRect(0, 0, 128, 128);
        dx.fillStyle = dk.hex; dx.fillRect(0, 10, 128, 12); dx.fillRect(0, 106, 128, 12);
        dx.fillStyle = dk.hex; dx.font = 'bold 18px monospace'; dx.textAlign = 'center';
        dx.fillText('🐾', 64, 52);
        dx.fillStyle = '#ffffff'; dx.font = 'bold 16px monospace';
        dx.fillText(dk.name, 64, 78);
        dx.fillStyle = dk.hex; dx.font = 'bold 11px monospace';
        dx.fillText('CYBERCRITTERS', 64, 96);
        const dt = new THREE.CanvasTexture(dc);
        dt.colorSpace = THREE.SRGBColorSpace;
        return new THREE.MeshStandardMaterial({
            map: dt, emissiveMap: dt, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.45
        });
    });

    const strips = [];
    for (let s = 0; s < SHELF_Y.length; s++) {
        const y = SHELF_Y[s];
        box(0.98, 0.028, 0.19, woodDark, 0, y, 0, g);
        const strip = box(0.96, 0.013, 0.013, mat.emissive(NEON.cyan, 2.0), 0, y + 0.022, 0.088, g);
        strip.castShadow = false;
        strips.push(strip);
        // Stocked exclusively with CyberCritters neon energy cans & craft cyber-soda bottles!
        const n = 6 + (s % 2);
        for (let i = 0; i < n; i++) {
            const bx = -0.40 + i * (0.80 / (n - 1));
            const idx = (i + s * 2) % CRITTER_DRINKS_3D.length;
            const dk = CRITTER_DRINKS_3D[idx];
            if (dk.can || s === 0) {
                // Tall CyberCritters Energy Can
                const ch = 0.135;
                cyl(0.027, 0.027, ch, 14, drinkMats[idx], bx, y + 0.014 + ch / 2, -0.01, g);
                cyl(0.026, 0.027, 0.012, 14, mat.alu(0xdce4f0), bx, y + 0.014 + ch + 0.006, -0.01, g);
                const topGlow = ring(0.024, 0.004, 14, mat.emissive(dk.col, 1.8), bx, y + 0.014 + ch + 0.012, -0.01, g);
                topGlow.rotation.x = Math.PI / 2; topGlow.castShadow = false;
            } else {
                // CyberCritters Craft Soda Bottle with glowing neon cap & printed label
                const bh = 0.155;
                cyl(0.025, 0.028, bh, 14, drinkMats[idx], bx, y + 0.014 + bh / 2, -0.01, g);
                cyl(0.011, 0.022, 0.045, 12, mat.glass(dk.col, 0.28), bx, y + 0.014 + bh + 0.022, -0.01, g);
                cyl(0.013, 0.013, 0.016, 10, mat.emissive(dk.col, 1.7), bx, y + 0.014 + bh + 0.048, -0.01, g).castShadow = false;
            }
        }
        // Chilled neon cyber-tumblers hung under the top shelf
        if (s === SHELF_Y.length - 1) {
            for (let i = 0; i < 5; i++) {
                const gx = -0.32 + i * 0.16;
                cyl(0.022, 0.032, 0.072, 12, mat.glass(0xcfe6f2, 0.12), gx, y - 0.072, 0.055, g);
                const rim = ring(0.024, 0.004, 12, mat.emissive(i % 2 ? NEON.cyan : NEON.pink, 1.5), gx, y - 0.106, 0.055, g);
                rim.rotation.x = Math.PI / 2; rim.castShadow = false;
            }
        }
    }
    // soft chase along the shelf strips
    crib3d.ticks.push(function (t) {
        for (let i = 0; i < strips.length; i++)
            strips[i].material.emissiveIntensity = 1.6 + Math.sin(t * 1.1 + i * 1.3) * 0.6;
        panel.material.emissiveIntensity = 0.7 + Math.sin(t * 0.6) * 0.25;
    });

    interactive(g, '\u{1F964} CYBERCRITTERS DRINK BAR // POUR A CRITTER SODA',
                function () {
                    if (window.openMiniBar) { window.openMiniBar(); }
                    else if (window.inspectGamerGear) { window.inspectGamerGear('fridge'); }
                    window.playSfx && window.playSfx('click');
                }, NEON.cyan);
    return g;
}
/* ---- 9. PET AGILITY AREA  (x 0.1..1.9, z 3.9..5.1) ----------------------
   This is NOT in front of the dome, and that was measured, not chosen: the
   free floor there is screened by `workshop` and `plushie`, which sit between
   it and the lens (an A-frame there came out 86% hidden). This column is the
   nearest clear floor with an open sightline.

   Clicking any piece opens the EXISTING agility centre, which already picks
   suitable activities per species - the bear and the hedgehog are not pushed
   through dog-specific courses. */
function agilityAction() {
    if (window.openAgilityCenter) { window.openAgilityCenter(); }
    else if (window.openWindow) { window.openWindow('win-pet'); }
    window.playSfx && window.playSfx('click');
}

function buildAgilityArea() {
    const made = [];
    const turfBase = new THREE.MeshStandardMaterial({ color: 0x174d2a, roughness: 0.96, metalness: 0.0 });
    const trimMatA = mat.rubber(0x161b26);
    const trimMatB = mat.rubber(0x1f2d45);
    const aluMat = mat.alu(0xb8c5d6);
    const darkFrame = mat.metal(0x181c28, 0.36);

    // --- 1. ULTRA-CLEAN PRO COMPETITION AGILITY TURF MAT (petMat) ---
    const mat0 = group('petMat', 1.35, 0, 5.20);
    const agCv = document.createElement('canvas'); agCv.width = 1024; agCv.height = 832;
    const ax = agCv.getContext('2d');
    ax.fillStyle = '#15592e'; ax.fillRect(0, 0, 1024, 832);

    // Alternating crisp dual-tone mowed field-turf stripes
    for (let s = 0; s < 12; s++) {
        ax.fillStyle = s % 2 ? 'rgba(180,255,110,0.068)' : 'rgba(4,24,12,0.085)';
        ax.fillRect(s * (1024 / 12), 0, 1024 / 12, 832);
    }
    // Fine woven artificial turf micro-grain (subtle & clean, never noisy)
    for (let g = 0; g < 5200; g++) {
        const gx = (g * 227) % 1024, gy = (g * 401) % 832;
        ax.fillStyle = g % 2 === 0 ? 'rgba(134,239,172,0.12)' : 'rgba(6,34,16,0.16)';
        ax.fillRect(gx, gy, 2, 4);
    }

    // Crisp regulation outer & inner boundary lines + rounded corner accents
    ax.strokeStyle = '#b4ff5a'; ax.lineWidth = 10; ax.strokeRect(26, 26, 972, 780);
    ax.strokeStyle = 'rgba(255,255,255,0.62)'; ax.lineWidth = 3.5; ax.strokeRect(46, 46, 932, 740);
    // Clean dashed center lane line
    ax.strokeStyle = 'rgba(220,252,231,0.75)'; ax.lineWidth = 5; ax.setLineDash([24, 18]);
    ax.beginPath(); ax.moveTo(512, 54); ax.lineTo(512, 778); ax.stroke(); ax.setLineDash([]);

    // Crisp checkered START & FINISH end zones with clean header banners
    for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 6; c++) {
            ax.fillStyle = (r + c) % 2 ? '#f8fafc' : '#0f172a';
            ax.fillRect(62 + c * 26, 68 + r * 26, 26, 26);
            ax.fillRect(806 + c * 26, 712 + r * 26, 26, 26);
        }
    }
    ax.fillStyle = 'rgba(10,24,18,0.78)';
    ax.fillRect(62, 126, 156, 34); ax.fillRect(806, 672, 156, 34);
    ax.fillStyle = '#fde047'; ax.font = 'bold 26px monospace'; ax.textAlign = 'center';
    ax.fillText('START', 140, 152); ax.fillText('FINISH', 884, 698);

    // Clean numbered station discs (1..4) along the course flow
    [[260, 200, '1'], [760, 210, '2'], [760, 560, '3'], [300, 620, '4']].forEach(([nx, ny, lbl]) => {
        ax.fillStyle = 'rgba(7,20,34,0.82)';
        ax.beginPath(); ax.arc(nx, ny, 22, 0, Math.PI * 2); ax.fill();
        ax.strokeStyle = '#00f3ff'; ax.lineWidth = 3.5; ax.stroke();
        ax.fillStyle = '#e2f8ff'; ax.font = 'bold 24px monospace';
        ax.fillText(lbl, nx, ny + 8);
    });

    // Center court CyberCritters Agility Arena circular medallion with crisp Cyber-Paw!
    ax.fillStyle = 'rgba(8,22,18,0.72)';
    ax.beginPath(); ax.arc(512, 416, 118, 0, Math.PI * 2); ax.fill();
    ax.strokeStyle = '#00f3ff'; ax.lineWidth = 5; ax.stroke();
    ax.strokeStyle = '#b4ff5a'; ax.lineWidth = 2.5;
    ax.beginPath(); ax.arc(512, 416, 106, 0, Math.PI * 2); ax.stroke();
    // Paw icon inside medallion
    ax.fillStyle = '#00f3ff';
    ax.beginPath(); ax.ellipse(512, 404, 24, 19, 0, 0, Math.PI * 2); ax.fill();
    [[-26, -18], [-9, -30], [9, -30], [26, -18]].forEach(([ox, oy]) => {
        ax.beginPath(); ax.arc(512 + ox, 396 + oy, 9, 0, Math.PI * 2); ax.fill();
    });
    ax.fillStyle = '#ffffff'; ax.font = 'bold 22px monospace';
    ax.fillText('CYBERCRITTERS', 512, 452);
    ax.fillStyle = '#b4ff5a'; ax.font = 'bold 18px monospace';
    ax.fillText('AGILITY ARENA', 512, 476);

    const agTex = new THREE.CanvasTexture(agCv); agTex.colorSpace = THREE.SRGBColorSpace; agTex.anisotropy = 4;
    // Beveled rubberized base slab + crisp zero-z-fighting turf top surface
    const pad = box(1.66, 0.024, 1.32, turfBase, 0, 0.012, 0, mat0);
    pad.castShadow = false; pad.receiveShadow = true;
    const padTop = new THREE.Mesh(
        new THREE.PlaneGeometry(1.64, 1.30),
        new THREE.MeshStandardMaterial({
            map: agTex, roughness: 0.92, metalness: 0.0,
            polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        })
    );
    padTop.rotation.x = -Math.PI / 2; padTop.position.set(0, 0.025, 0); padTop.receiveShadow = true;
    mat0.add(padTop);

    // Flush mitred EVA puzzle-foam border rails + 4 clean corner caps + neon lime perimeter trim
    for (let i = 0; i < 8; i++) {
        const tx = -0.735 + i * 0.21;
        box(0.205, 0.022, 0.058, i % 2 ? trimMatA : trimMatB, tx, 0.011, -0.688, mat0).castShadow = false;
        box(0.205, 0.022, 0.058, i % 2 ? trimMatB : trimMatA, tx, 0.011,  0.688, mat0).castShadow = false;
    }
    for (let j = 0; j < 6; j++) {
        const tz = -0.55 + j * 0.22;
        box(0.058, 0.022, 0.215, j % 2 ? trimMatA : trimMatB, -0.858, 0.011, tz, mat0).castShadow = false;
        box(0.058, 0.022, 0.215, j % 2 ? trimMatB : trimMatA,  0.858, 0.011, tz, mat0).castShadow = false;
    }
    [[-0.858, -0.688], [0.858, -0.688], [-0.858, 0.688], [0.858, 0.688]].forEach(([cx, cz]) => {
        box(0.062, 0.024, 0.062, darkFrame, cx, 0.012, cz, mat0).castShadow = false;
    });

    // Sleek Winged Competition Jump Hurdle (weighted T-bases, height-cup rails, side wing panels, detachable striped bar!)
    const hurdle = new THREE.Group();
    hurdle.position.set(0.32, 0.025, 0.32);
    hurdle.rotation.y = 0.20;
    mat0.add(hurdle);
    const wingMat = mat.plastic(0x13386b, 0.42);
    const whitePvc = mat.plastic(0xf8fafc, 0.35);
    for (const s of [-1, 1]) {
        // Weighted floor T-base + rubber end caps
        box(0.040, 0.018, 0.175, whitePvc, s * 0.22, 0.009, 0, hurdle).castShadow = false;
        box(0.044, 0.020, 0.022, darkFrame, s * 0.22, 0.010,  0.088, hurdle).castShadow = false;
        box(0.044, 0.020, 0.022, darkFrame, s * 0.22, 0.010, -0.088, hurdle).castShadow = false;
        // Main upright pole + outer wing upright + sculpted wing panel
        cyl(0.014, 0.014, 0.34, 12, whitePvc, s * 0.22, 0.17, 0, hurdle).castShadow = true;
        sph(0.016, 10, mat.emissive(NEON.cyan, 1.4), s * 0.22, 0.345, 0, hurdle).castShadow = false;
        box(0.085, 0.22, 0.014, wingMat, s * 0.268, 0.145, 0, hurdle).castShadow = false;
        box(0.072, 0.018, 0.018, mat.emissive(NEON.lime, 1.4), s * 0.268, 0.20, 0, hurdle).castShadow = false;
        // Graduated height cups
        [0.12, 0.19, 0.26].forEach((hy) => {
            box(0.028, 0.012, 0.030, mat.plastic(0x2563eb, 0.38), s * 0.208, hy, 0.016, hurdle).castShadow = false;
        });
    }
    // Crisp 7-band competition jump bar resting neatly in the middle cups
    for (let b = 0; b < 7; b++) {
        const seg = cyl(0.0125, 0.0125, 0.064, 12, mat.plastic(b % 2 ? 0xfacc15 : 0x0284c7, 0.32), -0.192 + b * 0.064, 0.198, 0.018, hurdle);
        seg.rotation.z = Math.PI / 2; seg.castShadow = true;
    }

    // 4 Sleek Optical Laser Timing-Gate Pylons at START & FINISH with subtle translucent trip beams!
    const laserMat = new THREE.MeshBasicMaterial({ color: 0xb4ff5a, transparent: true, opacity: 0.26, depthWrite: false });
    [[-0.78, -0.58], [0.78, -0.58], [-0.78, 0.58], [0.78, 0.58]].forEach(function (cp) {
        cyl(0.034, 0.042, 0.018, 16, darkFrame, cp[0], 0.034, cp[1], mat0).castShadow = false;
        cyl(0.010, 0.012, 0.16, 12, aluMat, cp[0], 0.12, cp[1], mat0).castShadow = false;
        box(0.030, 0.036, 0.030, darkFrame, cp[0], 0.205, cp[1], mat0).castShadow = false;
        sph(0.012, 10, mat.emissive(NEON.lime, 2.2), cp[0], 0.205, cp[1], mat0).castShadow = false;
    });
    // Subtle front & rear laser gate trip beams
    [-0.58, 0.58].forEach((lz) => {
        const beam = cyl(0.0022, 0.0022, 1.52, 6, laserMat, 0, 0.205, lz, mat0);
        beam.rotation.z = Math.PI / 2; beam.castShadow = false;
    });

    // Sculpted Plush Bolster Rest Bed in near-left chill corner with quilted cushion + cyan piping
    const bedC = mat.fabric(0x361d4f);
    const bedInner = mat.fabric(0x1f1530);
    cyl(0.23, 0.25, 0.052, 24, bedC, -0.56, 0.051, 0.41, mat0);
    const bolster = ring(0.215, 0.056, 26, bedC, -0.56, 0.084, 0.41, mat0);
    bolster.rotation.x = Math.PI / 2; bolster.castShadow = true;
    cyl(0.180, 0.180, 0.026, 22, bedInner, -0.56, 0.088, 0.41, mat0).castShadow = false;
    const bedPipe = ring(0.184, 0.0065, 24, mat.emissive(NEON.cyan, 1.4), -0.56, 0.104, 0.41, mat0);
    bedPipe.rotation.x = Math.PI / 2; bedPipe.castShadow = false;
    // Cute mini pillow tucked inside the bed
    const miniPil = box(0.11, 0.036, 0.085, mat.fabric(0x283a5e), -0.63, 0.112, 0.36, mat0);
    miniPil.rotation.y = 0.45; miniPil.rotation.z = -0.18; miniPil.castShadow = false;

    // Clean, realistic dog agility toys in the open lane (stitched optic-yellow tennis ball, cyber ring, chew bone)
    const tb = sph(0.044, 16, mat.rubber(0xc8ff1a), 0.62, 0.069, -0.08, mat0);
    const tbSeam = ring(0.0445, 0.0032, 18, mat.plastic(0xf8fafc, 0.6), 0.62, 0.069, -0.08, mat0);
    tbSeam.rotation.x = 0.65; tbSeam.castShadow = false;
    const pullRing = ring(0.058, 0.015, 18, mat.rubber(0xff00a0), 0.34, 0.040, -0.07, mat0);
    pullRing.rotation.x = Math.PI / 2; pullRing.castShadow = false;
    const boneG = new THREE.Group();
    boneG.position.set(0.10, 0.046, -0.05); boneG.rotation.y = 0.45; mat0.add(boneG);
    cyl(0.019, 0.019, 0.135, 12, mat.rubber(0xf0ead6), 0, 0, 0, boneG).rotation.z = Math.PI / 2;
    for (const sx of [-0.070, 0.070]) for (const sz of [-0.016, 0.016]) sph(0.023, 10, mat.rubber(0xf0ead6), sx, 0, sz, boneG);
    cyl(0.022, 0.022, 0.036, 12, mat.emissive(NEON.cyan, 1.4), 0, 0, 0, boneG).rotation.z = Math.PI / 2;

    made.push(interactive(mat0, '\u{1F43E} AGILITY MAT // OPEN THE AGILITY CENTRE', agilityAction, NEON.lime));

    // --- 2. PRECISION-JOINED COMPETITION A-FRAME RAMP (agilityAFrame) ---
    const af = group('agilityAFrame', 0.90, 0, 4.82);
    const boardM = mat.plastic(0x1b589c, 0.52);
    const contactM = mat.emissive(NEON.lime, 1.15);
    const slatM = mat.rubber(0xfacc15);
    for (const s of [-1, 1]) {
        const rampPiv = new THREE.Group();
        rampPiv.position.set(0, 0.46, 0);
        rampPiv.rotation.x = s * 0.72;
        af.add(rampPiv);
        // Main textured deck plank extending smoothly from apex to floor
        box(0.62, 0.032, 0.56, boardM, 0, -0.016, s * 0.28, rampPiv);
        // Clean aluminum side rails flanking the ramp board
        for (const rx of [-0.315, 0.315]) {
            box(0.016, 0.042, 0.565, aluMat, rx, -0.014, s * 0.28, rampPiv).castShadow = false;
        }
        // High-contrast lime contact zone flush on the bottom third of the ramp!
        box(0.60, 0.008, 0.16, contactM, 0, 0.004, s * 0.47, rampPiv).castShadow = false;
        // 4 Precision rubberized grip cleats evenly spaced up the board
        for (let i = 0; i < 4; i++) {
            box(0.58, 0.011, 0.020, slatM, 0, 0.006, s * (0.10 + i * 0.115), rampPiv).castShadow = false;
        }
        // Stabilizer rubber floor foot bar
        box(0.65, 0.024, 0.045, darkFrame, 0, 0.012, s * 0.375, af).castShadow = false;
    }
    // Rounded brushed aluminum hinge crest + side cross-brace tension bars
    const apexCyl = cyl(0.028, 0.028, 0.66, 16, mat.plastic(0xd81e5b, 0.38), 0, 0.462, 0, af);
    apexCyl.rotation.z = Math.PI / 2;
    for (const sx of [-0.30, 0.30]) {
        box(0.018, 0.022, 0.52, darkFrame, sx, 0.16, 0, af).castShadow = false;
    }
    made.push(interactive(af, '\u{1F415} A-FRAME RAMP // OPEN THE AGILITY CENTRE', agilityAction, NEON.lime));

    // --- 3. SLEEK COMPETITION WEAVE POLES (agilityWeave) ---
    const wv = group('agilityWeave', 1.78, 0, 4.86);
    // Low-profile powder-coated steel base rail + offset stabilizer feet
    box(0.76, 0.026, 0.085, darkFrame, 0, 0.013, 0, wv);
    for (const fx of [-0.32, 0, 0.32]) {
        box(0.042, 0.018, 0.22, darkFrame, fx, 0.009, 0, wv).castShadow = false;
    }
    for (let i = 0; i < 5; i++) {
        const px = -0.30 + i * 0.15;
        // Rubberized spring-mount base boot
        cyl(0.024, 0.032, 0.045, 14, mat.rubber(0x1f2432), px, 0.044, 0, wv).castShadow = false;
        // Glossy white competition pole + rounded top cap
        cyl(0.017, 0.017, 0.65, 14, whitePvc, px, 0.385, 0, wv);
        sph(0.017, 10, whitePvc, px, 0.71, 0, wv).castShadow = false;
        // Crisp neon cyan/pink vinyl bands
        for (let b = 0; b < 3; b++) {
            const band = cyl(0.019, 0.019, 0.075, 14, mat.emissive((i + b) % 2 ? NEON.cyan : NEON.pink, 1.35),
                             px, 0.17 + b * 0.20, 0, wv);
            band.castShadow = false;
        }
    }
    made.push(interactive(wv, '\u{1FA9D} WEAVE POLES // OPEN THE AGILITY CENTRE', agilityAction, NEON.cyan));

    // --- 4. SMOOTH CONTOURED COMPETITION CRAWL TUNNEL (agilityTunnel) ---
    const tn = group('agilityTunnel', 1.36, 0, 5.56);
    const tnCv = document.createElement('canvas'); tnCv.width = 512; tnCv.height = 256;
    const tnx = tnCv.getContext('2d');
    for (let s = 0; s < 16; s++) {
        tnx.fillStyle = s % 2 ? '#145896' : '#1d74bf';
        tnx.fillRect(0, s * 16, 512, 16);
        tnx.fillStyle = 'rgba(0,0,0,0.18)';
        tnx.fillRect(0, s * 16 + 14, 512, 2);
    }
    tnx.fillStyle = '#facc15'; tnx.fillRect(0, 58, 512, 9); tnx.fillRect(0, 189, 512, 9);
    const tnTex = new THREE.CanvasTexture(tnCv); tnTex.colorSpace = THREE.SRGBColorSpace;
    const tubeM = new THREE.MeshStandardMaterial({ map: tnTex, roughness: 0.52, metalness: 0.05, side: THREE.DoubleSide });
    tube(0.236, 0.82, 28, tubeM, 0, 0.238, 0, tn);
    // 7 Clean external padded spiral wire ribs
    for (let i = 0; i < 7; i++) {
        const rib = ring(0.242, 0.0095, 24, mat.emissive(i % 2 ? NEON.yellow : NEON.lime, 1.05),
                         -0.345 + i * 0.115, 0.238, 0, tn);
        rib.rotation.y = Math.PI / 2; rib.castShadow = false;
    }
    // Reinforced dark stitched entrance cuffs + crisp cyan inner rim glow
    for (const s of [-1, 1]) {
        const mouth = ring(0.238, 0.022, 26, darkFrame, s * 0.412, 0.238, 0, tn);
        mouth.rotation.y = Math.PI / 2; mouth.castShadow = true;
        const innerRim = ring(0.218, 0.006, 26, mat.emissive(NEON.cyan, 1.35), s * 0.415, 0.238, 0, tn);
        innerRim.rotation.y = Math.PI / 2; innerRim.castShadow = false;
    }
    // Contoured weighted vinyl saddlebags hugging the tunnel cleanly with woven over-straps
    [-0.24, 0.24].forEach(function (sx) {
        const strap = ring(0.246, 0.009, 26, mat.plastic(0x111827, 0.78), sx, 0.238, 0, tn);
        strap.rotation.y = Math.PI / 2; strap.castShadow = false;
        for (const sz of [-1, 1]) {
            const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.085, 8, 14), mat.plastic(0x1e293b, 0.78));
            bag.position.set(sx, 0.056, sz * 0.248);
            bag.rotation.z = Math.PI / 2; bag.scale.set(1.0, 1.0, 0.85);
            bag.castShadow = true; tn.add(bag);
            box(0.11, 0.012, 0.016, mat.emissive(NEON.yellow, 0.95), sx, 0.095, sz * 0.268, tn).castShadow = false;
        }
    });
    made.push(interactive(tn, '\u{1F573}\u{FE0F} CRAWL TUNNEL // OPEN THE AGILITY CENTRE', agilityAction, NEON.yellow));

    // --- 5. SLEEK SMART CYBER BALL LAUNCHER (agilityLauncher) ---
    const bl = group('agilityLauncher', 2.06, 0, 5.44);
    cyl(0.155, 0.175, 0.034, 20, darkFrame, 0, 0.017, 0, bl);
    ring(0.162, 0.0055, 22, mat.emissive(NEON.lime, 1.6), 0, 0.036, 0, bl).rotation.x = Math.PI / 2;
    cyl(0.038, 0.044, 0.52, 16, aluMat, 0, 0.29, 0, bl);
    // Sleek sculpted rounded launcher head with OLED status display
    const head = box(0.26, 0.175, 0.22, mat.plastic(0x1b1e2c, 0.38), 0, 0.635, 0, bl);
    const blCv = document.createElement('canvas'); blCv.width = 160; blCv.height = 80;
    const blx = blCv.getContext('2d');
    blx.fillStyle = '#06101e'; blx.fillRect(0, 0, 160, 80);
    blx.strokeStyle = '#00f3ff'; blx.lineWidth = 4; blx.strokeRect(3, 3, 154, 74);
    blx.fillStyle = '#39ff14'; blx.font = 'bold 20px monospace'; blx.textAlign = 'center';
    blx.fillText('AUTO-FETCH', 80, 34);
    blx.fillStyle = '#00f3ff'; blx.font = 'bold 16px monospace';
    blx.fillText('READY · 30FT', 80, 62);
    const blTex = new THREE.CanvasTexture(blCv); blTex.colorSpace = THREE.SRGBColorSpace;
    const blScr = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.095), new THREE.MeshBasicMaterial({ map: blTex }));
    blScr.position.set(0, 0.648, 0.112); bl.add(blScr);
    // Translucent funnel hopper filled with crisp optic-yellow tennis balls
    const hopper = cyl(0.120, 0.072, 0.135, 18, mat.tintGlass(0x162638), 0, 0.785, 0, bl);
    hopper.castShadow = false;
    ring(0.120, 0.008, 18, aluMat, 0, 0.852, 0, bl).rotation.x = Math.PI / 2;
    for (const [hx, hy, hz] of [[-0.042, 0.76, -0.025], [0.042, 0.76, 0.020], [0.0, 0.77, 0.048], [0.0, 0.815, -0.01]]) {
        sph(0.034, 12, mat.rubber(0xc8ff1a), hx, hy, hz, bl);
    }
    // Angled launch barrel + animated glowing charging muzzle ring
    const chute = cyl(0.052, 0.056, 0.17, 16, darkFrame, -0.105, 0.59, 0.02, bl);
    chute.rotation.z = 1.05;
    const muzzle = ring(0.056, 0.010, 18, mat.emissive(NEON.lime, 2.0), -0.175, 0.552, 0.02, bl);
    muzzle.rotation.y = Math.PI / 2; muzzle.rotation.x = 1.05;
    crib3d.ticks.push(function (t) {
        muzzle.material.emissiveIntensity = 1.3 + Math.max(0, Math.sin(t * 2.0)) * 2.0;
    });
    made.push(interactive(bl, '\u{1F3BE} BALL LAUNCHER // OPEN THE AGILITY CENTRE', agilityAction, NEON.lime));

    return made;
}

/* ---- 9B. CYBERCRITTERS MERCH CLOTHES RACK  (3.85, 5.55) ----------------
   Themed streetwear boutique garment rack stationed in the front-right corner
   right beside the pet obstacle course. Clicking opens the official Fourthwall
   merch shop showcase window (https://cybercritters-shop.fourthwall.com/). */
function makeMerchSignTex() {
    const W = 512, H = 128;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const drawMerchSign = (pawImg) => {
        const bg = c.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#0a0618');
        bg.addColorStop(0.5, '#190b30');
        bg.addColorStop(1, '#091626');
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);

        // neon double border
        c.strokeStyle = '#00f3ff'; c.lineWidth = 4; c.strokeRect(5, 5, W - 10, H - 10);
        c.strokeStyle = '#ff00a0'; c.lineWidth = 2; c.strokeRect(11, 11, W - 22, H - 22);

        // Official CyberCritters paw logo on left (glowing backing ring + crisp PNG)
        if (pawImg) {
            const pg = c.createRadialGradient(56, 64, 6, 56, 64, 42);
            pg.addColorStop(0, 'rgba(0,243,255,0.34)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = pg; c.beginPath(); c.arc(56, 64, 42, 0, Math.PI * 2); c.fill();
            c.drawImage(pawImg, 20, 28, 72, 72);
        } else {
            c.fillStyle = '#00f3ff';
            c.beginPath(); c.ellipse(54, 74, 16, 13, 0, 0, Math.PI * 2); c.fill();
            [[35, 50], [48, 41], [62, 41], [74, 50]].forEach(function (p) {
                c.beginPath(); c.arc(p[0], p[1], 6.5, 0, Math.PI * 2); c.fill();
            });
        }

        // title & tagline
        c.textAlign = 'center';
        c.fillStyle = '#fff01f';
        c.font = 'bold 16px monospace';
        c.fillText('★ NEW OFFICIAL STORE LIVE ★', W / 2 + 26, 34);
        c.fillStyle = '#00f3ff';
        c.font = 'bold 28px monospace';
        c.fillText('CYBERCRITTERS MERCH', W / 2 + 26, 72);
        c.fillStyle = '#39ff14';
        c.font = 'bold 15px monospace';
        c.fillText('HOODIES • TEES • GEAR  //  CLICK TO SHOP ↗', W / 2 + 26, 104);
    };
    drawMerchSign(null);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const merchPawImg = new Image();
    merchPawImg.onload = function () { drawMerchSign(merchPawImg); tex.needsUpdate = true; };
    merchPawImg.src = 'images/cyber-paw-logo.png';
    return tex;
}

function makeGarmentPrintTex(bgHex, accentHex, label) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = bgHex; c.fillRect(0, 0, 256, 256);
    // Double hexagonal streetwear emblem + glowing cyber paw + barcode trim
    c.strokeStyle = accentHex; c.lineWidth = 8;
    c.beginPath();
    c.moveTo(128, 28); c.lineTo(208, 62); c.lineTo(192, 168); c.lineTo(128, 208); c.lineTo(64, 168); c.lineTo(48, 62);
    c.closePath(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(128, 42); c.lineTo(194, 70); c.lineTo(180, 158); c.lineTo(128, 192); c.lineTo(76, 158); c.lineTo(62, 70);
    c.closePath(); c.stroke();
    c.fillStyle = accentHex;
    c.beginPath(); c.ellipse(128, 136, 28, 22, 0, 0, Math.PI * 2); c.fill();
    [[94, 96], [116, 82], [140, 82], [162, 96]].forEach(function (p) {
        c.beginPath(); c.arc(p[0], p[1], 10, 0, Math.PI * 2); c.fill();
    });
    c.fillStyle = bgHex === '#e9edf5' ? '#0f172a' : '#ffffff';
    c.font = 'bold 24px monospace';
    c.textAlign = 'center';
    c.fillText(label, 128, 238);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

function buildMerchRack() {
    const g = group('merchRack', 3.45, 0, 4.95);
    g.rotation.y = 0;

    const frameM  = mat.metal(0x1b1e28, 0.34);
    const chromeM = mat.metal(0xd4dce8, 0.16);
    const shelfM  = pbr('dark_wood', { repeat: [1.5, 0.6], rough: 0.65 });

    // --- Cyber-boutique display plinth with glowing perimeter LED ---
    box(1.58, 0.055, 0.78, mat.plastic(0x131020, 0.52), 0, 0.028, 0, g);
    box(1.48, 0.012, 0.68, shelfM, 0, 0.058, 0, g).castShadow = false;
    const baseGlow = box(1.61, 0.018, 0.81, rgbMat(1.8), 0, 0.014, 0, g);
    baseGlow.castShadow = false; baseGlow.receiveShadow = false;

    // --- Industrial A-frame uprights & hanging bar ---
    const SPAN = 1.38;
    for (const s of [-1, 1]) {
        const ux = s * (SPAN / 2);
        // twin slightly angled vertical legs per side
        const legF = cyl(0.018, 0.018, 1.70, 10, frameM, ux, 0.88,  0.14, g);
        legF.rotation.x = -0.10;
        const legB = cyl(0.018, 0.018, 1.70, 10, frameM, ux, 0.88, -0.14, g);
        legB.rotation.x =  0.10;
        // top collar & bottom foot shoe
        box(0.06, 0.05, 0.14, frameM, ux, 1.72, 0, g);
        box(0.07, 0.04, 0.48, frameM, ux, 0.075, 0, g);
        // side cross-bars
        box(0.03, 0.03, 0.38, frameM, ux, 0.28, 0, g);
        // vertical neon accent strips tucked inside the frame
        const led = box(0.014, 1.32, 0.014, mat.emissive(s < 0 ? NEON.cyan : NEON.pink, 2.0),
                        ux - s * 0.024, 0.96, 0.0, g);
        led.castShadow = false;
    }
    // brushed chrome top hanging rail + end caps
    const rail = cyl(0.018, 0.018, SPAN + 0.12, 14, chromeM, 0, 1.56, 0, g);
    rail.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
        sph(0.026, 10, mat.emissive(NEON.cyan, 1.7), s * (SPAN / 2 + 0.07), 1.56, 0, g).castShadow = false;
    }

    // --- Illuminated Neon Header Signboard ("CYBERCRITTERS MERCH") ---
    const header = new THREE.Group();
    header.position.set(0, 1.84, 0);
    g.add(header);
    box(1.44, 0.30, 0.065, mat.plastic(0x110c1e, 0.45), 0, 0, 0, header);
    const signTex = makeMerchSignTex();
    const signMat = new THREE.MeshStandardMaterial({
        map: signTex, emissiveMap: signTex, emissive: 0xffffff,
        emissiveIntensity: 1.15, roughness: 0.25, metalness: 0.05
    });
    const signF = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.25), signMat);
    signF.position.set(0, 0, 0.035); header.add(signF);
    const signB = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.25), signMat);
    signB.position.set(0, 0, -0.035); signB.rotation.y = Math.PI; header.add(signB);
    const signTopLed = box(1.46, 0.018, 0.018, mat.emissive(NEON.cyan, 2.2), 0, 0.16, 0.03, header);
    signTopLed.castShadow = false;
    const signBotLed = box(1.46, 0.018, 0.018, mat.emissive(NEON.pink, 2.0), 0, -0.16, 0.03, header);
    signBotLed.castShadow = false;

    // --- Authentic Fourthwall Store Lineup (matches https://cybercritters-shop.fourthwall.com/) ---
    const drawStoreBostonHead = (c, cx, cy, r) => {
        c.strokeStyle = '#38e8ff'; c.lineWidth = r * 0.08;
        c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#0f172a';
        // Bat ears
        for (const s of [-1, 1]) {
            c.beginPath(); c.moveTo(cx + s * r * 0.18, cy - r * 0.25); c.lineTo(cx + s * r * 0.56, cy - r * 0.88); c.lineTo(cx + s * r * 0.62, cy - r * 0.10); c.closePath(); c.fill();
            c.fillStyle = '#f472b6';
            c.beginPath(); c.moveTo(cx + s * r * 0.28, cy - r * 0.28); c.lineTo(cx + s * r * 0.52, cy - r * 0.72); c.lineTo(cx + s * r * 0.54, cy - r * 0.18); c.closePath(); c.fill();
            c.fillStyle = '#0f172a';
        }
        // Head & white blaze/muzzle
        c.beginPath(); c.arc(cx, cy + r * 0.06, r * 0.56, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f8fafc';
        c.fillRect(cx - r * 0.10, cy - r * 0.42, r * 0.20, r * 0.58);
        c.beginPath(); c.ellipse(cx, cy + r * 0.26, r * 0.36, r * 0.24, 0, 0, Math.PI * 2); c.fill();
        // Eyes + nose + cyber circuit collar
        c.fillStyle = '#0f172a';
        c.beginPath(); c.arc(cx - r * 0.24, cy - r * 0.04, r * 0.11, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(cx + r * 0.24, cy - r * 0.04, r * 0.11, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(cx - r * 0.21, cy - r * 0.08, r * 0.04, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(cx + r * 0.27, cy - r * 0.08, r * 0.04, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#111827';
        c.beginPath(); c.ellipse(cx, cy + r * 0.16, r * 0.11, r * 0.07, 0, 0, Math.PI * 2); c.fill();
        // Cyber neck circuit band
        c.fillStyle = '#082f49'; c.fillRect(cx - r * 0.32, cy + r * 0.52, r * 0.64, r * 0.36);
        c.strokeStyle = '#00f3ff'; c.lineWidth = r * 0.04;
        c.strokeRect(cx - r * 0.32, cy + r * 0.52, r * 0.64, r * 0.36);
    };

    const makeStoreApparelTex = (bgHex) => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
        const c = cv.getContext('2d');
        c.fillStyle = bgHex; c.fillRect(0, 0, 256, 256);
        drawStoreBostonHead(c, 128, 126, 98);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        return t;
    };
    const makeStoreBackTex = (bgHex) => {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
        const c = cv.getContext('2d');
        c.fillStyle = bgHex; c.fillRect(0, 0, 256, 256);
        c.strokeStyle = '#00f3ff'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(128, 36); c.lineTo(192, 86); c.lineTo(192, 168); c.lineTo(64, 168); c.lineTo(64, 86); c.closePath(); c.stroke();
        const tg = c.createLinearGradient(36, 0, 220, 0); tg.addColorStop(0, '#00f3ff'); tg.addColorStop(1, '#a855f7');
        c.fillStyle = tg; c.font = 'bold 26px Arial, sans-serif'; c.textAlign = 'center';
        c.fillText('SECURE', 128, 206); c.fillText('YOUR PAW!', 128, 236);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    };

    // Real store garments: Black CyberCritters Hoodie + Deep Navy CyberCritter Shirt
    const GARMENTS = [
        { x: -0.46, kind: 'hoodie', body: 0x111217, bgHex: '#111217', trim: NEON.cyan },
        { x: -0.15, kind: 'tee',    body: 0x152238, bgHex: '#152238', trim: NEON.cyan },
        { x:  0.16, kind: 'hoodie', body: 0x111217, bgHex: '#111217', trim: NEON.cyan },
        { x:  0.47, kind: 'tee',    body: 0x152238, bgHex: '#152238', trim: NEON.cyan }
    ];
    const hanging = [];
    GARMENTS.forEach(function (item, idx) {
        const hg = new THREE.Group();
        hg.position.set(item.x, 1.56, 0);
        hg.rotation.y = 0.22;
        g.add(hg);

        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 6, 12, Math.PI * 1.3), chromeM);
        hook.position.set(0, -0.01, 0); hook.rotation.z = -0.3; hg.add(hook);
        for (const s of [-1, 1]) {
            const arm = cyl(0.004, 0.004, 0.14, 6, chromeM, s * 0.06, -0.055, 0, hg);
            arm.rotation.z = s * 1.15;
        }

        const fabM = mat.fabric(item.body);
        const hLen = item.kind === 'tee' ? 0.54 : 0.62;
        const wBody = item.kind === 'tee' ? 0.19 : 0.21;
        const dBody = item.kind === 'tee' ? 0.088 : 0.118;

        box(wBody, hLen, dBody, fabM, 0, -0.09 - hLen / 2, 0, hg);
        const yoke = cyl(dBody * 0.52, dBody * 0.52, wBody + 0.04, 12, fabM, 0, -0.10, 0, hg);
        yoke.rotation.z = Math.PI / 2;

        // Sleeves with REAL Fourthwall sleeve accents: blue/purple paw on right (-X), red cyber hydrant on left (+X)!
        const slvLen = item.kind === 'tee' ? 0.20 : 0.48;
        for (const s of [-1, 1]) {
            const slv = cyl(0.033, 0.029, slvLen, 10, fabM,
                            s * (wBody / 2 + 0.036), -0.12 - slvLen / 2, 0, hg);
            slv.rotation.z = s * 0.12;
            const badgeCol = s < 0 ? 0x38bdf8 : 0xef4444; // paw cyan/purple vs red fire hydrant
            box(0.010, 0.034, 0.028, mat.emissive(badgeCol, 1.3),
                s * (wBody / 2 + 0.062), -0.19, 0.006, hg).castShadow = false;
        }

        if (item.kind === 'hoodie') {
            blob(fabM, 0.078, 1.05, 0.9, 0.85, 0, -0.07, -0.055, hg, 12);
            for (const s of [-1, 1]) {
                box(0.008, 0.14, 0.008, mat.plastic(0x1f2937, 0.7), s * 0.028, -0.18, dBody / 2 + 0.006, hg).castShadow = false;
            }
            box(wBody * 0.72, 0.13, 0.018, fabM, 0, -0.52, dBody / 2 + 0.008, hg);
        }

        // Front chest print: exact Boston Terrier head in cyan circle!
        const printTex = makeStoreApparelTex(item.bgHex);
        const printMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(wBody * 0.82, wBody * 0.82),
            new THREE.MeshStandardMaterial({ map: printTex, roughness: 0.72, metalness: 0.02 })
        );
        printMesh.position.set(0, -0.28, dBody / 2 + 0.003); hg.add(printMesh);
        // Back print: doghouse shield + "SECURE YOUR PAW!"
        const backMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(wBody * 0.78, wBody * 0.78),
            new THREE.MeshStandardMaterial({ map: makeStoreBackTex(item.bgHex), roughness: 0.72 })
        );
        backMesh.rotation.y = Math.PI; backMesh.position.set(0, -0.30, -dBody / 2 - 0.003); hg.add(backMesh);

        hanging.push({ g: hg, phase: idx * 1.15 });
    });

    // --- Lower Merch Display Shelf featuring the EXACT 4 accessory products from Fourthwall! ---
    box(SPAN - 0.06, 0.034, 0.44, shelfM, 0, 0.28, 0, g);
    const shelfLed = box(SPAN - 0.10, 0.010, 0.010, mat.emissive(NEON.cyan, 1.6), 0, 0.258, 0.215, g);
    shelfLed.castShadow = false;

    // 1. CyberCritters Puzzle Box ($27.45) — white right strip + starry navy grid left side!
    const pzCv = document.createElement('canvas'); pzCv.width = 256; pzCv.height = 176;
    const pzx = pzCv.getContext('2d');
    pzx.fillStyle = '#070b18'; pzx.fillRect(0, 0, 146, 176);
    pzx.strokeStyle = '#00f3ff'; pzx.lineWidth = 2;
    for (let gi = 0; gi < 6; gi++) { pzx.beginPath(); pzx.moveTo(0, 110 + gi * 12); pzx.lineTo(146, 110 + gi * 12); pzx.stroke(); }
    pzx.fillStyle = '#38bdf8'; pzx.beginPath(); pzx.arc(46, 118, 12, 0, Math.PI * 2); pzx.fill(); // energy orb
    pzx.fillStyle = '#ef4444'; pzx.fillRect(104, 48, 22, 34); // red cyber hydrant
    pzx.fillStyle = '#f8fafc'; pzx.fillRect(146, 0, 110, 176);
    pzx.fillStyle = '#0f172a'; pzx.font = 'bold 26px sans-serif'; pzx.textAlign = 'center'; pzx.fillText('fw', 200, 44);
    pzx.font = 'bold 16px sans-serif'; pzx.fillText('100 PIECE', 200, 92); pzx.fillText('PUZZLE', 200, 112);
    const pzTex = new THREE.CanvasTexture(pzCv); pzTex.colorSpace = THREE.SRGBColorSpace;
    const pzBox = new THREE.Group(); pzBox.position.set(-0.46, 0.42, 0.01); pzBox.rotation.set(-0.20, 0.25, 0); g.add(pzBox);
    box(0.24, 0.165, 0.044, mat.plastic(0xf8fafc, 0.35), 0, 0, 0, pzBox);
    const pzFace = new THREE.Mesh(new THREE.PlaneGeometry(0.236, 0.160), new THREE.MeshStandardMaterial({ map: pzTex, roughness: 0.32 }));
    pzFace.position.set(0, 0, 0.023); pzBox.add(pzFace);

    // 2. CyberCritters Bowl ($25.95) — white exterior wrap + stainless steel interior!
    const bwCv = document.createElement('canvas'); bwCv.width = 512; bwCv.height = 128;
    const bwx = bwCv.getContext('2d');
    bwx.fillStyle = '#f8fafc'; bwx.fillRect(0, 0, 512, 128);
    const bwg = bwx.createLinearGradient(180, 0, 330, 0); bwg.addColorStop(0, '#00b4d8'); bwg.addColorStop(1, '#7c3aed');
    bwx.fillStyle = bwg; bwx.font = 'bold 28px Arial, sans-serif'; bwx.textAlign = 'center';
    bwx.fillText('SECURE', 256, 56); bwx.fillText('YOUR PAW!', 256, 92);
    drawStoreBostonHead(bwx, 116, 62, 40);
    bwx.fillStyle = '#dc2626'; bwx.fillRect(386, 36, 36, 64); // red cyber hydrant
    const bwTex = new THREE.CanvasTexture(bwCv); bwTex.colorSpace = THREE.SRGBColorSpace;
    const bowlG = new THREE.Group(); bowlG.position.set(-0.14, 0.30, 0.04); g.add(bowlG);
    cyl(0.088, 0.094, 0.072, 24, new THREE.MeshStandardMaterial({ map: bwTex, roughness: 0.25 }), 0, 0.036, 0, bowlG);
    cyl(0.076, 0.072, 0.068, 22, mat.metal(0xcbd5e1, 0.16), 0, 0.040, 0, bowlG);

    // 3. CyberCritters Mug ($11.95) — white ceramic + bright CYAN interior, rim & handle!
    const mgCv = document.createElement('canvas'); mgCv.width = 256; mgCv.height = 128;
    const mgx = mgCv.getContext('2d');
    mgx.fillStyle = '#f8fafc'; mgx.fillRect(0, 0, 256, 128);
    drawStoreBostonHead(mgx, 96, 64, 42);
    mgx.fillStyle = '#38bdf8'; mgx.beginPath(); mgx.ellipse(174, 72, 16, 14, 0, 0, Math.PI * 2); mgx.fill();
    mgx.fillStyle = '#7c3aed'; [[158, 52], [170, 44], [184, 44], [194, 54]].forEach(p => { mgx.beginPath(); mgx.arc(p[0], p[1], 6, 0, Math.PI * 2); mgx.fill(); });
    const mgTex = new THREE.CanvasTexture(mgCv); mgTex.colorSpace = THREE.SRGBColorSpace;
    const mugG = new THREE.Group(); mugG.position.set(0.10, 0.30, 0.06); mugG.rotation.y = -0.35; g.add(mugG);
    cyl(0.042, 0.042, 0.098, 20, new THREE.MeshStandardMaterial({ map: mgTex, roughness: 0.22 }), 0, 0.049, 0, mugG);
    cyl(0.037, 0.037, 0.092, 18, mat.plastic(0x0ea5e9, 0.22), 0, 0.054, 0, mugG); // cyan interior
    const mugH = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 16), mat.plastic(0x0ea5e9, 0.22));
    mugH.position.set(0.042, 0.050, 0); mugG.add(mugH);

    // 4. CyberCritters Trucker Hat ($20.50) — charcoal front + black mesh back + "SECURE YOUR PAW!"
    const htCv = document.createElement('canvas'); htCv.width = 160; htCv.height = 80;
    const htx = htCv.getContext('2d');
    htx.fillStyle = '#333842'; htx.fillRect(0, 0, 160, 80);
    const htg = htx.createLinearGradient(20, 0, 140, 0); htg.addColorStop(0, '#00e5ff'); htg.addColorStop(1, '#a855f7');
    htx.fillStyle = htg; htx.font = 'bold 20px Arial, sans-serif'; htx.textAlign = 'center';
    htx.fillText('SECURE', 80, 34); htx.fillText('YOUR PAW!', 80, 60);
    const htTex = new THREE.CanvasTexture(htCv); htTex.colorSpace = THREE.SRGBColorSpace;
    const cap = new THREE.Group(); cap.position.set(0.32, 0.30, 0.02); cap.rotation.y = 0.22; g.add(cap);
    const crownF = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14, -Math.PI * 0.5, Math.PI, 0, Math.PI / 2), mat.fabric(0x333842));
    crownF.rotation.y = Math.PI / 2; crownF.scale.set(1.0, 0.94, 1.06); cap.add(crownF);
    const crownB = new THREE.Mesh(new THREE.SphereGeometry(0.086, 18, 14, Math.PI * 0.5, Math.PI, 0, Math.PI / 2), mat.plastic(0x111217, 0.85));
    crownB.rotation.y = Math.PI / 2; crownB.scale.set(1.0, 0.94, 1.06); cap.add(crownB);
    const brim = box(0.148, 0.009, 0.100, mat.fabric(0x333842), 0, 0.010, 0.092, cap); brim.rotation.x = 0.08;
    const hatLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.052), new THREE.MeshStandardMaterial({ map: htTex, roughness: 0.72 }));
    hatLbl.position.set(0, 0.048, 0.090); hatLbl.rotation.x = -0.35; cap.add(hatLbl);

    // Crisp printed "SHOP MERCH" tabletop acrylic sign pointing to Fourthwall store
    const mcCv = document.createElement('canvas'); mcCv.width = 256; mcCv.height = 176;
    const mcx = mcCv.getContext('2d');
    mcx.fillStyle = '#090d1a'; mcx.fillRect(0, 0, 256, 176);
    mcx.strokeStyle = '#00f3ff'; mcx.lineWidth = 8; mcx.strokeRect(4, 4, 248, 168);
    mcx.fillStyle = '#00f3ff'; mcx.fillRect(10, 10, 236, 44);
    mcx.fillStyle = '#090d1a'; mcx.font = 'bold 20px monospace'; mcx.textAlign = 'center'; mcx.fillText('OFFICIAL STORE', 128, 39);
    mcx.fillStyle = '#ffffff'; mcx.font = 'bold 14px monospace'; mcx.fillText('HOODIE · SHIRT · HAT', 128, 86);
    mcx.fillStyle = '#a855f7'; mcx.font = 'bold 14px monospace'; mcx.fillText('MUG · BOWL · PUZZLE', 128, 114);
    mcx.fillStyle = '#39ff14'; mcx.fillRect(36, 130, 184, 28);
    mcx.fillStyle = '#090d1a'; mcx.font = 'bold 14px monospace'; mcx.fillText('CLICK TO SHOP ↗', 128, 149);
    const mcTex = new THREE.CanvasTexture(mcCv); mcTex.colorSpace = THREE.SRGBColorSpace;
    const cardPivot = new THREE.Group(); cardPivot.position.set(0.56, 0.30, 0.14); cardPivot.rotation.set(-0.35, -0.30, 0); g.add(cardPivot);
    box(0.165, 0.115, 0.006, mat.plastic(0x111827, 0.4), 0, 0.056, 0, cardPivot);
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.160, 0.110), new THREE.MeshStandardMaterial({ map: mcTex, emissiveMap: mcTex, emissive: 0xffffff, emissiveIntensity: 0.62, roughness: 0.3 }));
    card.position.set(0, 0.056, 0.004); cardPivot.add(card);

    // Subtle boutique warm-cyan accent light + gentle garment breeze sway
    const rackSpot = new THREE.PointLight(0x7beeff, 1.35, 3.6, 2.0);
    rackSpot.position.set(0, 1.65, 0.55);
    g.add(rackSpot);

    crib3d.ticks.push(function (t) {
        signTopLed.material.emissiveIntensity = 1.8 + Math.sin(t * 2.0) * 0.5;
        signBotLed.material.emissiveIntensity = 1.6 + Math.sin(t * 2.0 + Math.PI) * 0.5;
        for (let i = 0; i < hanging.length; i++) {
            hanging[i].g.rotation.z = Math.sin(t * 1.15 + hanging[i].phase) * 0.018;
        }
    });

    interactive(g, '\u{1F6CD}\u{FE0F} CYBERCRITTERS MERCH RACK // NEW OFFICIAL STORE \u2197',
                function () {
                    if (window.openMerchShop) { window.openMerchShop(); }
                    else if (window.openWindow) { window.openWindow('win-merch'); }
                    window.playSfx && window.playSfx('click');
                }, NEON.pink);
    return g;
}

/* ---- 9C. HOLOGRAPHIC SECURITY SHIELD PEDESTAL (4.55, -0.60) -------------
   Replaces the removed monstera plant in the mid-right floor pocket with a
   themed CyberCritters security hologram console. */
function buildHoloPedestal() {
    const g = group('holoPedestal', 4.55, 0, -0.60);
    const bodyM = mat.metal(0x1a1d2a, 0.36);
    const aluM  = mat.alu(0x8e99ad);

    // stepped octagonal cyber plinth
    cyl(0.38, 0.44, 0.10, 8, bodyM, 0, 0.05, 0, g);
    cyl(0.32, 0.35, 0.72, 8, bodyM, 0, 0.46, 0, g);
    cyl(0.39, 0.34, 0.08, 8, aluM,  0, 0.86, 0, g);

    // vertical glowing circuit ribs on plinth sides
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const rib = box(0.024, 0.56, 0.024, mat.emissive(i % 2 ? NEON.cyan : NEON.lime, 1.8),
                        Math.cos(a) * 0.34, 0.46, Math.sin(a) * 0.34, g);
        rib.rotation.y = -a; rib.castShadow = false;
    }

    // emitter lens + glowing projector ring
    const lens = cyl(0.24, 0.24, 0.02, 24, mat.emissive(NEON.cyan, 1.4), 0, 0.905, 0, g);
    lens.castShadow = false;
    const baseRing = ring(0.45, 0.014, 24, rgbMat(1.6), 0, 0.016, 0, g);
    baseRing.rotation.x = Math.PI / 2; baseRing.castShadow = false;

    // floating wireframe security globe + orbiting neon packet rings
    const holo = new THREE.Group();
    holo.position.set(0, 1.32, 0);
    g.add(holo);
    const wire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.24, 1),
        new THREE.MeshBasicMaterial({ color: NEON.cyan, wireframe: true, transparent: true, opacity: 0.78 })
    );
    holo.add(wire);
    const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        mat.emissive(NEON.lime, 2.0)
    );
    core.castShadow = false; holo.add(core);
    const orb1 = ring(0.31, 0.008, 28, mat.emissive(NEON.pink, 1.8), 0, 0, 0, holo);
    orb1.rotation.x = 1.1;
    const orb2 = ring(0.35, 0.006, 28, mat.emissive(NEON.cyan, 1.6), 0, 0, 0, holo);
    orb2.rotation.y = 0.8; orb2.rotation.x = 0.5;

    crib3d.ticks.push(function (t) {
        holo.position.y = 1.32 + Math.sin(t * 1.6) * 0.045;
        wire.rotation.y = t * 0.55;
        core.rotation.y = -t * 1.1;
        core.rotation.x = t * 0.6;
        orb1.rotation.z = t * 0.9;
        orb2.rotation.z = -t * 0.7;
    });

    interactive(g, '\u{1F6E1}\u{FE0F} HOLO-SHIELD CONSOLE // CYBER-DECK CHALLENGE',
                function () {
                    window.openWindow && window.openWindow('win-deck');
                    window.playSfx && window.playSfx('click');
                }, NEON.cyan);
    return g;
}

/* ---- 9D. CYBER-CRITTER CLAW MACHINE (5.38, 4.95) ------------------------
   Fills the front-right corner pocket between the Merch Clothes Rack and Pool
   Table with a bright, animated retro-cyber plush claw machine. */
function buildClawMachine() {
    const g = group('clawMachine', 5.38, 0, 4.95);
    g.rotation.y = 0;

    const cabM = mat.plastic(0x1b1033, 0.45);
    const trimM = mat.metal(0x2a2d3a, 0.30);
    const chromeM = mat.metal(0xd4dce8, 0.18);

    // lower base cabinet + neon underglow + prize drop chute
    box(0.84, 0.76, 0.78, cabM, 0, 0.38, 0, g);
    box(0.88, 0.05, 0.82, trimM, 0, 0.025, 0, g);
    box(0.89, 0.018, 0.83, rgbMat(1.7), 0, 0.012, 0, g).castShadow = false;
    // prize chute recess on front-left
    box(0.24, 0.24, 0.04, mat.plastic(0x090710, 0.7), -0.20, 0.30, 0.39, g);
    box(0.26, 0.018, 0.05, mat.emissive(NEON.cyan, 1.8), -0.20, 0.43, 0.40, g).castShadow = false;
    // Dual coin-insert faceplate + control deck (ball-top joystick + lit grab button + credit LED!)
    box(0.18, 0.20, 0.022, trimM, 0.18, 0.44, 0.39, g);
    box(0.042, 0.048, 0.012, mat.emissive(0xff5500, 1.5), 0.14, 0.48, 0.405, g).castShadow = false;
    box(0.042, 0.048, 0.012, mat.emissive(0xff5500, 1.5), 0.22, 0.48, 0.405, g).castShadow = false;
    box(0.42, 0.09, 0.16, trimM, 0.14, 0.72, 0.43, g);
    cyl(0.030, 0.034, 0.012, 16, mat.plastic(0x111218, 0.4), 0.05, 0.768, 0.44, g).castShadow = false; // dust washer
    cyl(0.012, 0.012, 0.08, 10, chromeM, 0.05, 0.80, 0.44, g);
    sph(0.028, 14, mat.emissive(NEON.pink, 1.8), 0.05, 0.85, 0.44, g).castShadow = false;
    cyl(0.034, 0.036, 0.016, 16, chromeM, 0.22, 0.766, 0.44, g).castShadow = false; // button collar
    cyl(0.028, 0.030, 0.024, 16, mat.emissive(NEON.lime, 2.0), 0.22, 0.774, 0.44, g).castShadow = false;

    // 4 vertical corner posts framing the prize glass showcase
    for (const sx of [-0.39, 0.39]) {
        for (const sz of [-0.36, 0.36]) {
            box(0.055, 0.88, 0.055, cabM, sx, 1.20, sz, g);
            box(0.014, 0.84, 0.014, mat.emissive(sx < 0 ? NEON.cyan : NEON.pink, 1.9),
                sx + (sx < 0 ? 0.025 : -0.025), 1.20, sz + (sz < 0 ? 0.025 : -0.025), g).castShadow = false;
        }
    }
    // crystal-clear showcase glass panes
    const paneM = mat.glass(0xd8f4ff, 0.14);
    box(0.74, 0.82, 0.012, paneM, 0, 1.20,  0.37, g).castShadow = false;
    box(0.74, 0.82, 0.012, paneM, 0, 1.20, -0.37, g).castShadow = false;
    box(0.012, 0.82, 0.70, paneM, -0.40, 1.20, 0, g).castShadow = false;
    box(0.012, 0.82, 0.70, paneM,  0.40, 1.20, 0, g).castShadow = false;

    // pile of colorful glowing mini CyberCritter plush capsules inside!
    const PRIZE_COLS = [0x00f3ff, 0xff00a0, 0x39ff14, 0xfff01f, 0x9b5cff, 0xff8200];
    for (let i = 0; i < 14; i++) {
        const px = -0.24 + (i % 4) * 0.16 + ((i * 19) % 5 - 2) * 0.018;
        const pz = -0.22 + Math.floor(i / 4) * 0.15 + ((i * 13) % 5 - 2) * 0.015;
        const py = 0.84 + (i > 9 ? 0.11 : 0);
        const col = PRIZE_COLS[i % PRIZE_COLS.length];
        sph(0.072, 12, mat.plastic(col, 0.42), px, py, pz, g);
        sph(0.024, 8, mat.emissive(col, 1.5), px, py + 0.055, pz + 0.03, g).castShadow = false;
    }

    // animated chrome 3-prong claw gantry
    const gantry = new THREE.Group();
    gantry.position.set(0, 1.56, 0);
    g.add(gantry);
    box(0.72, 0.025, 0.03, chromeM, 0, 0, 0, gantry);
    const clawHead = new THREE.Group();
    gantry.add(clawHead);
    cyl(0.008, 0.008, 0.24, 6, chromeM, 0, -0.12, 0, clawHead);
    cyl(0.034, 0.028, 0.05, 10, mat.emissive(NEON.yellow, 1.6), 0, -0.24, 0, clawHead).castShadow = false;
    for (let p = 0; p < 3; p++) {
        const a = (p / 3) * Math.PI * 2;
        const prong = cyl(0.006, 0.004, 0.11, 6, chromeM, Math.cos(a) * 0.038, -0.31, Math.sin(a) * 0.038, clawHead);
        prong.rotation.z = -Math.cos(a) * 0.42;
        prong.rotation.x = Math.sin(a) * 0.42;
    }

    // illuminated neon header canopy
    box(0.88, 0.26, 0.82, cabM, 0, 1.76, 0, g);
    const marqTex = labelTexture('CRITTER CLAW', '#120624', '#00f3ff', '#ff00a0', 256, 96);
    const marq = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.19),
        new THREE.MeshBasicMaterial({ map: marqTex })
    );
    marq.position.set(0, 1.76, 0.415); g.add(marq);
    box(0.88, 0.018, 0.018, mat.emissive(NEON.pink, 2.2), 0, 1.89, 0.41, g).castShadow = false;

    crib3d.ticks.push(function (t) {
        gantry.position.z = Math.sin(t * 0.65) * 0.22;
        clawHead.position.x = Math.cos(t * 0.92) * 0.22;
        const dip = Math.max(0, Math.sin(t * 0.55 - 1.2));
        clawHead.position.y = -dip * 0.24;
    });

    interactive(g, '\u{1F9F8} CRITTER CLAW MACHINE // PLAY CLAW GAME',
                function () {
                    if (window.openClawGame) window.openClawGame();
                    else if (window.openCyberArcade) window.openCyberArcade();
                    else if (window.openWindow) window.openWindow('win-arcade');
                    window.playSfx && window.playSfx('click');
                }, NEON.pink);
    return g;
}

/* ---- 9E. NINTENDO GAMECUBE (DOL-001 INDIGO) + REAL GAMECUBE GAMES --------
   Museum-accurate Indigo Nintendo GameCube beside the CRT TV & King of Red
   Lions, complete with recessed controller faceplate, 4 ports (Port 1 plugged
   into a detailed Indigo controller!), Memory Card 251 in Slot A, side vents,
   Power/Reset/Open buttons, glowing amber LED, rear black carrying handle,
   and 5 REAL GameCube games starring The Legend of Zelda: The Wind Waker! */
function buildGameCubeStation() {
    const g = group('gameCubeStation', 3.48, 0.68, 1.92);
    g.rotation.y = -Math.PI / 2;

    const indigo   = mat.plastic(0x4b3f91, 0.30); // Authentic DOL-001 Indigo Purple
    const indigoDk = mat.plastic(0x352b70, 0.42); // Recessed lid seam & button bezels
    const indigoLt = mat.plastic(0x6456ba, 0.28); // Highlight trim & Z bumper
    const faceGrey = mat.plastic(0xd7dae2, 0.40); // Cool light-grey recessed front bezel
    const midGrey  = mat.plastic(0x969cab, 0.42); // Port rings & slot flap trim
    const darkSlot = mat.plastic(0x13141c, 0.56); // Deep recesses, vents & port sockets
    const blackMat = mat.plastic(0x111217, 0.30); // Feet, memory card & rear handle
    const whiteMat = mat.plastic(0xf2f4f8, 0.36); // Octagonal stick rim & Open button

    // === 1. ACCURATE INDIGO NINTENDO GAMECUBE (DOL-001 squat 150x161x110mm proportions) ===
    const gc = new THREE.Group();
    gc.position.set(-0.15, 0, -0.02);
    g.add(gc);

    // 4 low rubber feet + stepped dark lower skirt with serial-port bay cutout lines
    [[-0.095, -0.098], [0.095, -0.098], [-0.095, 0.098], [0.095, 0.098]].forEach(function (ft) {
        box(0.022, 0.006, 0.022, blackMat, ft[0], 0.003, ft[1], gc).castShadow = false;
    });
    box(0.230, 0.015, 0.246, indigoDk, 0, 0.013, 0, gc);
    // Main squat cube body (ratio ~1.0 W : 1.07 D : 0.72 H)
    box(0.240, 0.128, 0.258, indigo, 0, 0.084, 0, gc);
    // Top bezel seam groove + upper shoulder frame
    box(0.244, 0.004, 0.262, indigoDk, 0, 0.148, 0, gc).castShadow = false;
    box(0.236, 0.016, 0.254, indigo, 0, 0.158, 0, gc);
    // Lower side serial port cover seams (authentic DOL-001 base molding)
    [-1, 1].forEach(function (s) {
        box(0.0025, 0.024, 0.064, indigoDk, s * 0.1205, 0.026, 0.036, gc).castShadow = false;
        box(0.0025, 0.024, 0.052, indigoDk, s * 0.1205, 0.026, -0.048, gc).castShadow = false;
    });

    // Inset dark cooling fan vents on both flanks with thin flush indigo grid bars
    [-1, 1].forEach(function (s) {
        const sx = s * 0.1195;
        box(0.004, 0.088, 0.116, darkSlot, sx, 0.090, -0.010, gc).castShadow = false;
        for (let h = 0; h < 8; h++) {
            box(0.0052, 0.0028, 0.114, indigoDk, sx, 0.051 + h * 0.0110, -0.010, gc).castShadow = false;
        }
        for (let v = 0; v < 8; v++) {
            box(0.0052, 0.086, 0.0028, indigoDk, sx, 0.090, -0.060 + v * 0.0143, gc).castShadow = false;
        }
    });

    // Recessed circular disc lid seam groove + stepped lid + front crescent finger notch
    cyl(0.098, 0.100, 0.005, 40, indigoDk, 0, 0.168, -0.008, gc).castShadow = false;
    cyl(0.093, 0.095, 0.004, 40, indigo,   0, 0.1705, -0.008, gc).castShadow = false;
    const lidNotch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.0045, 20, 1, false, 0, Math.PI),
        darkSlot
    );
    lidNotch.rotation.y = Math.PI / 2;
    lidNotch.position.set(0, 0.170, 0.087);
    lidNotch.castShadow = false;
    gc.add(lidNotch);

    // Glossy black stepped circular jewel disc with crisp "NINTENDO GAMECUBE" + subtle clearcoat sheen
    const jewelCv = document.createElement('canvas');
    jewelCv.width = 512; jewelCv.height = 512;
    const jx = jewelCv.getContext('2d');
    jx.fillStyle = '#07070c';
    jx.fillRect(0, 0, 512, 512);
    // Subtle diagonal glossy reflection band
    const jSheen = jx.createLinearGradient(80, 60, 420, 440);
    jSheen.addColorStop(0.0, 'rgba(255,255,255,0.12)');
    jSheen.addColorStop(0.32, 'rgba(255,255,255,0.02)');
    jSheen.addColorStop(0.50, 'rgba(255,255,255,0.09)');
    jSheen.addColorStop(1.0, 'rgba(0,0,0,0)');
    jx.fillStyle = jSheen;
    jx.fillRect(0, 0, 512, 512);
    jx.strokeStyle = 'rgba(255,255,255,0.08)';
    jx.lineWidth = 6;
    jx.beginPath(); jx.arc(256, 256, 248, 0, Math.PI * 2); jx.stroke();
    jx.fillStyle = '#f8fafc';
    jx.textAlign = 'center';
    jx.font = 'bold 42px Arial, sans-serif';
    jx.fillText('NINTENDO', 256, 240);
    jx.font = 'bold 58px Arial, sans-serif';
    jx.fillText('GAMECUBE', 256, 298);
    const jewelTex = new THREE.CanvasTexture(jewelCv);
    jewelTex.colorSpace = THREE.SRGBColorSpace;
    const jewel = new THREE.Mesh(
        new THREE.CircleGeometry(0.052, 40),
        new THREE.MeshStandardMaterial({ map: jewelTex, roughness: 0.08, metalness: 0.22 })
    );
    jewel.rotation.x = -Math.PI / 2;
    jewel.position.set(0, 0.1735, -0.008);
    gc.add(jewel);

    // Subtle raised top "Nintendo" oval badge (rear-right near handle)
    const nbCv = document.createElement('canvas');
    nbCv.width = 192; nbCv.height = 64;
    const nx = nbCv.getContext('2d');
    nx.fillStyle = '#4b3f91';
    nx.fillRect(0, 0, 192, 64);
    nx.strokeStyle = '#6c5fc2';
    nx.lineWidth = 6;
    nx.beginPath(); nx.roundRect(10, 10, 172, 44, 22); nx.stroke();
    nx.fillStyle = '#8579d6';
    nx.font = 'bold 26px Arial, sans-serif';
    nx.textAlign = 'center';
    nx.fillText('Nintendo', 96, 41);
    const nbTex = new THREE.CanvasTexture(nbCv);
    nbTex.colorSpace = THREE.SRGBColorSpace;
    const nBadge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.054, 0.018),
        new THREE.MeshStandardMaterial({ map: nbTex, roughness: 0.34, metalness: 0.08 })
    );
    nBadge.rotation.x = -Math.PI / 2;
    nBadge.position.set(0.072, 0.167, -0.098);
    gc.add(nBadge);

    // Authentic DOL-001 top buttons:
    // - Larger flat circular light-gray Open button (right rear near lid hinge)
    // - Flat circular purple Power button (left front)
    // - Smaller recessed purple Reset button (left rear)
    // - Front-center amber Power LED prism (defined & guarded!)
    cyl(0.0180, 0.0190, 0.006, 22, indigoDk,  0.082, 0.1675, -0.078, gc).castShadow = false; // OPEN bezel (right rear)
    cyl(0.0158, 0.0162, 0.005, 22, whiteMat,  0.082, 0.1705, -0.078, gc).castShadow = false; // OPEN button
    cyl(0.0170, 0.0180, 0.006, 22, indigoDk, -0.082, 0.1675,  0.078, gc).castShadow = false; // POWER bezel (left front)
    cyl(0.0148, 0.0152, 0.005, 22, indigo,   -0.082, 0.1705,  0.078, gc).castShadow = false; // POWER button
    cyl(0.0125, 0.0135, 0.005, 20, indigoDk, -0.082, 0.1670, -0.072, gc).castShadow = false; // RESET bezel (left rear)
    cyl(0.0098, 0.0102, 0.004, 20, indigo,   -0.082, 0.1695, -0.072, gc).castShadow = false; // RESET button (recessed)
    box(0.022, 0.005, 0.013, darkSlot, 0, 0.167, 0.108, gc).castShadow = false;
    const pwrLed = box(0.016, 0.004, 0.009, mat.emissive(0xff8400, 2.4), 0, 0.170, 0.108, gc);
    pwrLed.castShadow = false;

    // Rear black rounded carrying handle tucked cleanly behind the lid (-Z)
    const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.070, 0.136, -0.122),
        new THREE.Vector3(-0.070, 0.136, -0.162),
        new THREE.Vector3( 0.0,   0.136, -0.170),
        new THREE.Vector3( 0.070, 0.136, -0.162),
        new THREE.Vector3( 0.070, 0.136, -0.122)
    ]);
    const rearHandle = new THREE.Mesh(
        new THREE.TubeGeometry(handleCurve, 26, 0.0085, 10, false),
        blackMat
    );
    rearHandle.castShadow = true;
    gc.add(rearHandle);
    box(0.172, 0.048, 0.008, darkSlot, 0, 0.050, -0.128, gc).castShadow = false;

    // === RECESSED LIGHT-GRAY FRONT PANEL (#d7dae2) INSIDE PURPLE FRAME (+Z) ===
    box(0.214, 0.126, 0.006, indigoDk, 0, 0.082, 0.128, gc).castShadow = false;
    box(0.208, 0.120, 0.008, faceGrey, 0, 0.082, 0.130, gc);
    const fpCv = document.createElement('canvas');
    fpCv.width = 512; fpCv.height = 296;
    const fx = fpCv.getContext('2d');
    fx.fillStyle = '#d7dae2';
    fx.fillRect(0, 0, 512, 296);
    fx.strokeStyle = '#aeb5c4';
    fx.lineWidth = 6;
    fx.strokeRect(4, 4, 504, 288);
    // 1, 2, 3, 4 raised dot labels directly above controller ports 1-4
    [82, 198, 314, 430].forEach(function (px, idx) {
        for (let d = 0; d <= idx; d++) {
            const dx = px + (d - idx / 2) * 14;
            fx.fillStyle = '#475569';
            fx.beginPath(); fx.arc(dx, 46, 4.4, 0, Math.PI * 2); fx.fill();
        }
    });
    // Slot A & Slot B micro labels
    fx.fillStyle = '#64748b';
    fx.font = 'bold 15px Arial, sans-serif';
    fx.textAlign = 'center';
    fx.fillText('SLOT A', 140, 200);
    fx.fillText('SLOT B', 372, 200);
    const fpTex = new THREE.CanvasTexture(fpCv);
    fpTex.colorSpace = THREE.SRGBColorSpace;
    const fpDecal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.204, 0.116),
        new THREE.MeshStandardMaterial({ map: fpTex, roughness: 0.44, metalness: 0.03 })
    );
    fpDecal.position.set(0, 0.082, 0.1345);
    gc.add(fpDecal);

    // 4 dark recessed controller ports with raised silver/gray rings
    for (let i = 0; i < 4; i++) {
        const px = -0.072 + i * 0.048;
        const rim = cyl(0.0170, 0.0170, 0.006, 22, midGrey, px, 0.100, 0.1335, gc);
        rim.rotation.x = Math.PI / 2; rim.castShadow = false;
        const hole = cyl(0.0135, 0.0135, 0.008, 20, darkSlot, px, 0.100, 0.1345, gc);
        hole.rotation.x = Math.PI / 2; hole.castShadow = false;
    }

    // 2 recessed memory card slots (Slot B closed flap, Slot A black memory card sticking out neatly!)
    [-0.048, 0.048].forEach(function (mx) {
        box(0.072, 0.019, 0.006, darkSlot, mx, 0.044, 0.1335, gc).castShadow = false;
        box(0.066, 0.014, 0.003, faceGrey, mx, 0.044, 0.1355, gc).castShadow = false;
    });
    box(0.056, 0.014, 0.036, blackMat, -0.048, 0.044, 0.150, gc);
    box(0.048, 0.004, 0.008, mat.plastic(0x282c38, 0.4), -0.048, 0.051, 0.158, gc).castShadow = false;

    // Port 1 indigo plug + smooth black cord resting flush along the surface (no floating!)
    const plug = cyl(0.0130, 0.0140, 0.034, 16, indigo, -0.072, 0.100, 0.152, gc);
    plug.rotation.x = Math.PI / 2;
    const plugGrip = cyl(0.0085, 0.0105, 0.012, 12, indigoDk, -0.072, 0.100, 0.172, gc);
    plugGrip.rotation.x = Math.PI / 2;
    // === 2. ACCURATE ERGONOMIC INDIGO GAMECUBE CONTROLLER (fully inside wooden top slab!) ===
    const tableGc = createDetailedGameCubeController();
    const pad = tableGc.group;
    pad.position.set(0.055, 0.016, 0.133);
    pad.rotation.y = -0.24;
    pad.scale.setScalar(0.84);
    g.add(pad);
    // Compute exact cordBoot socket & outward back normal in gc local coords after matrix update
    pad.updateMatrixWorld(true);
    gc.updateMatrixWorld(true);
    const bootLocal = new THREE.Vector3(0, 0.002, -0.046);
    const bootApproachLocal = new THREE.Vector3(0, -0.002, -0.088);
    const bootSweepLocal = new THREE.Vector3(-0.040, -0.004, -0.108);
    const bootInG = bootLocal.clone().applyMatrix4(pad.matrix);
    const approachInG = bootApproachLocal.clone().applyMatrix4(pad.matrix);
    const sweepInG = bootSweepLocal.clone().applyMatrix4(pad.matrix);
    const toGcLocal = (v) => v.clone().sub(gc.position);
    const sockPt = toGcLocal(bootInG);
    const appPt = toGcLocal(approachInG);
    const swpPt = toGcLocal(sweepInG);
    // Continuous black cord curving FROM Port 1 plug cleanly BEHIND the controller INTO cordBoot!
    const gcCord = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.072, 0.100, 0.176),
            new THREE.Vector3(-0.068, 0.036, 0.205),
            new THREE.Vector3( 0.005, 0.005, 0.214),
            swpPt,
            appPt,
            sockPt
        ]), 40, 0.0030, 8, false),
        mat.rubber(0x16171d)
    );
    gcCord.castShadow = false;
    gc.add(gcCord);

    // === 3. REAL ICONIC NINTENDO GAMECUBE GAME CASES (high-res 512x720 homage box art!) ===
    function makeGameCubeCoverTexture(game) {
        const cv = document.createElement('canvas');
        cv.width = 512; cv.height = 720;
        const c = cv.getContext('2d');
        // Official glossy indigo/purple GameCube top banner strip
        const hg = c.createLinearGradient(0, 0, 0, 96);
        hg.addColorStop(0, '#09071a'); hg.addColorStop(0.55, '#1e1645'); hg.addColorStop(1, '#31236e');
        c.fillStyle = hg; c.fillRect(0, 0, 512, 96);
        c.fillStyle = '#9080ff'; c.fillRect(0, 90, 512, 6);
        // Crisp 3D isometric purple cube emblem in top-left of header
        c.fillStyle = '#6c5ce7'; c.beginPath(); c.moveTo(50, 22); c.lineTo(74, 35); c.lineTo(74, 61); c.lineTo(50, 74); c.lineTo(26, 61); c.lineTo(26, 35); c.closePath(); c.fill();
        c.fillStyle = '#b4a5ff'; c.beginPath(); c.moveTo(50, 22); c.lineTo(74, 35); c.lineTo(50, 48); c.lineTo(26, 35); c.closePath(); c.fill();
        c.fillStyle = '#4338ca'; c.beginPath(); c.moveTo(50, 48); c.lineTo(74, 35); c.lineTo(74, 61); c.lineTo(50, 74); c.closePath(); c.fill();
        c.fillStyle = '#f5f3ff'; c.beginPath(); c.arc(50, 48, 6.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ede9fe'; c.font = 'bold 31px Arial, sans-serif'; c.textAlign = 'center';
        c.fillText('NINTENDO GAMECUBE', 288, 60);

        // Cover art body (y = 96..720)
        if (game.id === 'windwaker') {
            // Iconic GOLD-FOIL "The Legend of Zelda: The Wind Waker" box art!
            const gg = c.createLinearGradient(0, 96, 512, 720);
            gg.addColorStop(0, '#fae078'); gg.addColorStop(0.28, '#e0a92d'); gg.addColorStop(0.65, '#b87d14'); gg.addColorStop(1, '#7a4d09');
            c.fillStyle = gg; c.fillRect(0, 96, 512, 624);
            // Radial metallic foil burst behind the Triforce & title
            const burst = c.createRadialGradient(256, 260, 24, 256, 260, 320);
            burst.addColorStop(0, 'rgba(255,250,205,0.65)'); burst.addColorStop(0.5, 'rgba(250,204,21,0.12)'); burst.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = burst; c.fillRect(0, 96, 512, 624);
            // Dramatic Wind Waker cel-shaded sky & Great Sea horizon filling lower half
            const sky = c.createLinearGradient(0, 390, 0, 520);
            sky.addColorStop(0, '#fef08a'); sky.addColorStop(0.5, '#7dd3fc'); sky.addColorStop(1, '#0284c7');
            c.fillStyle = sky; c.fillRect(26, 404, 460, 290);
            // Puffy Wind Waker stylized cumulus clouds
            c.fillStyle = '#fffbeb';
            [[92, 430, 36], [130, 424, 44], [172, 436, 30], [344, 428, 34], [386, 420, 46], [428, 434, 32]].forEach(cl => {
                c.beginPath(); c.arc(cl[0], cl[1], cl[2], 0, Math.PI * 2); c.fill();
            });
            // Distant cel-shaded island silhouette (Outset Island cliff & lookout)
            c.fillStyle = '#15803d'; c.beginPath(); c.moveTo(46, 492); c.lineTo(86, 456); c.lineTo(136, 458); c.lineTo(164, 492); c.closePath(); c.fill();
            c.fillStyle = '#0369a1'; c.fillRect(26, 492, 460, 202);
            const sea = c.createLinearGradient(0, 492, 0, 694);
            sea.addColorStop(0, '#0ea5e9'); sea.addColorStop(0.5, '#0284c7'); sea.addColorStop(1, '#0c4a6e');
            c.fillStyle = sea; c.fillRect(26, 492, 460, 202);
            // Stylized Wind Waker swirling white sea foam curls
            c.strokeStyle = 'rgba(224,242,254,0.85)'; c.lineWidth = 4;
            for (let row = 0; row < 4; row++) {
                const wy = 516 + row * 44;
                c.beginPath();
                for (let wx = 34; wx < 474; wx += 44) {
                    c.moveTo(wx, wy); c.quadraticCurveTo(wx + 16, wy - 12, wx + 32, wy + 2);
                }
                c.stroke();
            }
            // Iconic King of Red Lions boat + billowing sail with red Wind Waker swirl + Link silhouette!
            c.fillStyle = '#fef3c7'; c.strokeStyle = '#92400e'; c.lineWidth = 3;
            c.beginPath(); c.moveTo(222, 412); c.quadraticCurveTo(306, 418, 294, 526); c.quadraticCurveTo(234, 534, 210, 520); c.closePath(); c.fill(); c.stroke();
            // Crimson crest spiral on sail
            c.strokeStyle = '#dc2626'; c.lineWidth = 8; c.beginPath(); c.arc(256, 468, 26, 0.2, Math.PI * 1.75); c.stroke();
            c.fillStyle = '#78350f'; c.fillRect(216, 404, 10, 134); // mast
            // Crimson hull + dragon prow + white wake
            c.fillStyle = '#dc2626'; c.beginPath(); c.moveTo(166, 534); c.lineTo(352, 534); c.quadraticCurveTo(334, 582, 260, 586); c.quadraticCurveTo(186, 582, 166, 534); c.closePath(); c.fill();
            c.fillStyle = '#fef3c7'; c.fillRect(166, 534, 186, 10);
            c.fillStyle = '#dc2626'; c.beginPath(); c.moveTo(344, 538); c.lineTo(368, 492); c.lineTo(386, 498); c.lineTo(362, 548); c.closePath(); c.fill(); // dragon neck
            // Stylized Hero Link standing in boat holding Wind Waker baton (green tunic + golden hair!)
            c.fillStyle = '#16a34a'; c.beginPath(); c.moveTo(240, 534); c.lineTo(256, 488); c.lineTo(274, 534); c.closePath(); c.fill();
            c.fillStyle = '#15803d'; c.beginPath(); c.moveTo(242, 484); c.lineTo(212, 476); c.lineTo(258, 472); c.closePath(); c.fill(); // hero cap
            c.fillStyle = '#fde68a'; c.beginPath(); c.arc(256, 482, 12, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.moveTo(268, 496); c.lineTo(298, 474); c.stroke(); // baton
            // Ornate gold double border framing the entire cover
            c.strokeStyle = '#fff3b0'; c.lineWidth = 8; c.strokeRect(20, 114, 472, 586);
            c.strokeStyle = '#78350f'; c.lineWidth = 3; c.strokeRect(28, 122, 456, 570);
            // Glowing Triforce crest above ZELDA title
            const tri = (tx, ty, s) => {
                c.fillStyle = '#fff7a3'; c.strokeStyle = '#7c4a03'; c.lineWidth = 4;
                c.beginPath(); c.moveTo(tx, ty - s); c.lineTo(tx - s, ty + s * 0.72); c.lineTo(tx + s, ty + s * 0.72); c.closePath();
                c.fill(); c.stroke();
            };
            tri(256, 168, 30); tri(226, 220, 30); tri(286, 220, 30);
            // Bold ZELDA crimson & gold embossed wordmark
            c.textAlign = 'center';
            c.fillStyle = '#450a0a'; c.font = 'bold 26px Georgia, serif';
            c.fillText('THE LEGEND OF', 256, 276);
            c.fillStyle = '#7f1d1d'; c.font = 'bold 92px Georgia, serif';
            c.fillText('ZELDA', 260, 356);
            c.fillStyle = '#dc2626'; c.fillText('ZELDA', 256, 352);
            c.strokeStyle = '#fef08a'; c.lineWidth = 3; c.strokeText('ZELDA', 256, 352);
            // Dark banner strip behind "THE WIND WAKER"
            c.fillStyle = 'rgba(12,74,110,0.88)'; c.fillRect(76, 364, 360, 42);
            c.strokeStyle = '#fde047'; c.lineWidth = 2; c.strokeRect(76, 364, 360, 42);
            c.fillStyle = '#fef9c3'; c.font = 'bold 31px Georgia, serif';
            c.fillText('THE WIND WAKER', 256, 396);
        } else if (game.id === 'melee') {
            // Iconic "Super Smash Bros. Melee" fiery orange/indigo arena energy slash!
            const mg = c.createLinearGradient(0, 96, 512, 720);
            mg.addColorStop(0, '#0f0c29'); mg.addColorStop(0.45, '#6b21a8'); mg.addColorStop(0.75, '#c2410c'); mg.addColorStop(1, '#09090b');
            c.fillStyle = mg; c.fillRect(0, 96, 512, 624);
            // Diagonal energy flare beams
            c.strokeStyle = 'rgba(251,146,60,0.35)'; c.lineWidth = 26;
            c.beginPath(); c.moveTo(-40, 580); c.lineTo(540, 180); c.stroke();
            c.strokeStyle = 'rgba(250,204,21,0.55)'; c.lineWidth = 6;
            c.beginPath(); c.moveTo(-40, 560); c.lineTo(540, 160); c.stroke();
            // Iconic Smash Ball cross-ring behind title
            c.strokeStyle = '#fb923c'; c.lineWidth = 18;
            c.beginPath(); c.arc(256, 390, 138, 0, Math.PI * 2); c.stroke();
            c.fillStyle = '#fb923c'; c.fillRect(198, 224, 34, 332); c.fillRect(102, 412, 308, 24);
            c.textAlign = 'center';
            c.fillStyle = '#f8fafc'; c.font = 'bold 42px Arial, sans-serif';
            c.fillText('SUPER', 256, 220);
            c.fillStyle = '#facc15'; c.font = 'bold 68px Arial, sans-serif';
            c.fillText('SMASH BROS.', 256, 294);
            c.strokeStyle = '#0f172a'; c.lineWidth = 4; c.strokeText('SMASH BROS.', 256, 294);
            c.fillStyle = '#ff2d20'; c.font = 'italic bold 92px Arial, sans-serif';
            c.fillText('MELEE', 256, 408);
            c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeText('MELEE', 256, 408);
            // Silhouetted arena platform at bottom
            c.fillStyle = '#1e1b4b'; c.fillRect(72, 548, 368, 24);
            c.fillStyle = '#38bdf8'; c.fillRect(88, 572, 336, 8);
        } else if (game.id === 'sunshine') {
            // Iconic "Super Mario Sunshine" bright Isle Delfino sky, ocean & Shine Sprite!
            const sg = c.createLinearGradient(0, 96, 0, 720);
            sg.addColorStop(0, '#0284c7'); sg.addColorStop(0.50, '#38bdf8'); sg.addColorStop(0.68, '#bae6fd'); sg.addColorStop(0.70, '#0ea5e9'); sg.addColorStop(1, '#0369a1');
            c.fillStyle = sg; c.fillRect(0, 96, 512, 624);
            // Radiant Shine Sprite sunburst rays
            c.save(); c.translate(256, 420);
            for (let ri = 0; ri < 12; ri++) {
                const a = (ri / 12) * Math.PI * 2;
                c.fillStyle = ri % 2 ? '#fde047' : '#fb923c';
                c.beginPath(); c.moveTo(0, 0);
                c.lineTo(Math.cos(a - 0.14) * 146, Math.sin(a - 0.14) * 146);
                c.lineTo(Math.cos(a + 0.14) * 146, Math.sin(a + 0.14) * 146);
                c.closePath(); c.fill();
            }
            c.fillStyle = '#fde047'; c.beginPath(); c.arc(0, 0, 92, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#f97316'; c.beginPath(); c.arc(0, 0, 68, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fde047'; c.beginPath(); c.arc(0, 0, 54, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#7c2d12'; c.fillRect(-16, -18, 10, 26); c.fillRect(6, -18, 10, 26); // Shine Sprite eyes
            c.restore();
            // White splashing wave crests across bottom
            c.fillStyle = '#f0f9ff';
            for (let wx = 0; wx < 512; wx += 48) { c.beginPath(); c.arc(wx + 24, 586, 30, Math.PI, 0); c.fill(); }
            c.textAlign = 'center';
            c.fillStyle = '#ef4444'; c.font = 'bold 58px Arial, sans-serif';
            c.fillText('SUPER MARIO', 256, 206);
            c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.strokeText('SUPER MARIO', 256, 206);
            c.fillStyle = '#fef08a'; c.font = 'bold 74px Arial, sans-serif';
            c.fillText('SUNSHINE', 256, 286);
            c.strokeStyle = '#ea580c'; c.lineWidth = 5; c.strokeText('SUNSHINE', 256, 286);
        } else if (game.id === 'prime') {
            // Iconic "Metroid Prime" Samus crimson Varia helmet + glowing emerald visor!
            const pg = c.createRadialGradient(256, 380, 40, 256, 380, 360);
            pg.addColorStop(0, '#991b1b'); pg.addColorStop(0.5, '#3b0a0a'); pg.addColorStop(1, '#09090b');
            c.fillStyle = pg; c.fillRect(0, 96, 512, 624);
            // Sculpted Samus helmet dome + cheek plates + brow ridge
            c.fillStyle = '#b91c1c'; c.beginPath(); c.arc(256, 386, 138, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#fca5a5'; c.lineWidth = 4; c.stroke();
            c.fillStyle = '#d97706'; c.fillRect(142, 332, 228, 18); // gold brow ridge
            // Glowing emerald visor with crisp white specular glint
            const vg = c.createLinearGradient(152, 354, 360, 424);
            vg.addColorStop(0, '#4ade80'); vg.addColorStop(0.5, '#22c55e'); vg.addColorStop(1, '#14532d');
            c.fillStyle = vg;
            c.beginPath(); c.moveTo(146, 354); c.lineTo(366, 354); c.lineTo(324, 424); c.lineTo(278, 424); c.lineTo(270, 476); c.lineTo(242, 476); c.lineTo(234, 424); c.lineTo(188, 424); c.closePath(); c.fill();
            c.strokeStyle = '#bbf7d0'; c.lineWidth = 4; c.stroke();
            c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(172, 364, 72, 10);
            // Chin grille & ear armor
            c.fillStyle = '#475569'; c.fillRect(222, 488, 68, 20);
            c.fillStyle = '#d97706'; c.fillRect(102, 360, 26, 72); c.fillRect(384, 360, 26, 72);
            c.textAlign = 'center';
            c.fillStyle = '#fb923c'; c.font = 'bold 64px Arial, sans-serif';
            c.fillText('METROID', 256, 198);
            c.fillStyle = '#f8fafc'; c.font = 'bold 58px Arial, sans-serif';
            c.fillText('PRIME', 256, 588);
            c.strokeStyle = '#22c55e'; c.lineWidth = 2; c.strokeText('PRIME', 256, 588);
        } else {
            // Iconic "Mario Kart: Double Dash!!" vibrant red/blue racing speed art!
            const kg = c.createLinearGradient(0, 96, 512, 720);
            kg.addColorStop(0, '#ef4444'); kg.addColorStop(0.55, '#b91c1c'); kg.addColorStop(0.75, '#1d4ed8'); kg.addColorStop(1, '#0f172a');
            c.fillStyle = kg; c.fillRect(0, 96, 512, 624);
            // Dynamic racing speed lines
            c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 6;
            for (let sl = 0; sl < 8; sl++) { c.beginPath(); c.moveTo(-20, 140 + sl * 64); c.lineTo(540, 220 + sl * 58); c.stroke(); }
            // Checkered racing flag strip
            for (let rx = 0; rx < 512; rx += 32) {
                for (let ry = 0; ry < 3; ry++) {
                    c.fillStyle = ((rx / 32 + ry) % 2 === 0) ? '#ffffff' : '#0f172a';
                    c.fillRect(rx, 474 + ry * 28, 32, 28);
                }
            }
            c.textAlign = 'center';
            c.fillStyle = '#ffffff'; c.font = 'bold 64px Arial, sans-serif';
            c.fillText('MARIO KART', 256, 236);
            c.strokeStyle = '#0f172a'; c.lineWidth = 5; c.strokeText('MARIO KART', 256, 236);
            c.fillStyle = '#facc15'; c.font = 'italic bold 56px Arial, sans-serif';
            c.fillText('DOUBLE DASH!!', 256, 314);
            c.strokeStyle = '#7f1d1d'; c.lineWidth = 4; c.strokeText('DOUBLE DASH!!', 256, 314);
            c.fillStyle = '#38bdf8'; c.font = 'bold 28px Arial, sans-serif';
            c.fillText('★  2-PLAYER CO-OP RACING  ★', 256, 404);
        }

        // Authentic yellow "ONLY FOR" top-left corner triangle + bordered ESRB box + red Nintendo oval seal!
        c.fillStyle = '#facc15';
        c.beginPath(); c.moveTo(0, 96); c.lineTo(132, 96); c.lineTo(0, 228); c.closePath(); c.fill();
        c.strokeStyle = '#ca8a04'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(132, 96); c.lineTo(0, 228); c.stroke();
        c.fillStyle = '#111827'; c.font = 'bold 21px Arial, sans-serif'; c.textAlign = 'left';
        c.fillText('ONLY', 12, 134); c.fillText('FOR', 14, 160);
        // ESRB rating badge (bottom-left)
        c.fillStyle = '#ffffff'; c.fillRect(24, 608, 68, 92);
        c.strokeStyle = '#09090f'; c.lineWidth = 4; c.strokeRect(24, 608, 68, 92);
        c.fillStyle = '#09090f'; c.fillRect(24, 608, 68, 18);
        c.fillStyle = '#ffffff'; c.font = 'bold 10px Arial, sans-serif'; c.textAlign = 'center';
        c.fillText('ESRB', 58, 621);
        c.fillStyle = '#09090f'; c.font = 'bold 48px Arial, sans-serif';
        c.fillText(game.esrb, 58, 672);
        c.font = 'bold 10px Arial, sans-serif';
        c.fillText('CONTENT', 58, 689);
        // Official white-bordered Nintendo oval seal (bottom-right)
        c.fillStyle = '#dc2626'; c.beginPath(); c.roundRect(328, 644, 156, 44, 22); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke();
        c.fillStyle = '#ffffff'; c.font = 'bold 22px Arial, sans-serif';
        c.fillText('Nintendo', 406, 674);
        // Player badge pill above Nintendo oval
        c.fillStyle = 'rgba(9,9,16,0.82)'; c.fillRect(328, 608, 156, 26);
        c.fillStyle = '#e2e8f0'; c.font = 'bold 16px Arial, sans-serif';
        c.fillText(game.players || '1 PLAYER', 406, 626);

        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
    }

    function makeGameCubeBackTexture(game) {
        const cv = document.createElement('canvas');
        cv.width = 256; cv.height = 360;
        const c = cv.getContext('2d');
        c.fillStyle = game.id === 'windwaker' ? '#7c510a' : '#111827';
        c.fillRect(0, 0, 256, 360);
        // Top gold/indigo banner
        c.fillStyle = '#120e28'; c.fillRect(0, 0, 256, 38);
        c.fillStyle = '#facc15'; c.font = 'bold 14px serif'; c.textAlign = 'center';
        c.fillText('THE LEGEND OF ZELDA', 128, 24);
        // 3 mini screenshot panels
        const shots = [['#0ea5e9', '#fde047'], ['#16a34a', '#bef264'], ['#0369a1', '#f97316']];
        shots.forEach((sc, idx) => {
            const sx = 18 + idx * 76;
            const sg = c.createLinearGradient(sx, 56, sx, 114);
            sg.addColorStop(0, sc[0]); sg.addColorStop(1, sc[1]);
            c.fillStyle = sg; c.fillRect(sx, 56, 68, 56);
            c.strokeStyle = '#fff1b5'; c.lineWidth = 2; c.strokeRect(sx, 56, 68, 56);
        });
        // Description lines
        c.fillStyle = '#fef3c7'; c.fillRect(18, 134, 220, 4);
        c.fillStyle = 'rgba(255,248,214,0.6)';
        for (let ln = 0; ln < 6; ln++) c.fillRect(18, 150 + ln * 12, 185 + (ln % 3) * 14, 5);
        // Specs & barcode block
        c.fillStyle = '#090910'; c.fillRect(18, 260, 128, 76);
        c.fillStyle = '#94a3b8'; c.font = 'bold 9px monospace'; c.textAlign = 'left';
        c.fillText('1 PLAYER · 12 BLOCKS', 26, 282);
        c.fillText('PRO SCAN · DOLBY PLII', 26, 298);
        c.fillText('GBA LINK CABLE READY', 26, 314);
        // Authentic white barcode
        c.fillStyle = '#ffffff'; c.fillRect(160, 274, 78, 60);
        c.fillStyle = '#09090f';
        for (let bx = 166; bx < 232; bx += 4) c.fillRect(bx, 280, (bx % 8 === 0) ? 2 : 1, 44);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    function makeGameCubeSpineTexture(game) {
        const cv = document.createElement('canvas');
        cv.width = 48; cv.height = 360;
        const c = cv.getContext('2d');
        c.fillStyle = game.spineBg; c.fillRect(0, 0, 48, 360);
        // Authentic GameCube BLACK BOTTOM spine block with isometric purple/white cube logo (NA GC standard!)
        c.fillStyle = '#090910'; c.fillRect(0, 282, 48, 78);
        c.fillStyle = '#7c6cf0';
        c.beginPath(); c.moveTo(24, 294); c.lineTo(36, 301); c.lineTo(36, 315); c.lineTo(24, 322); c.lineTo(12, 315); c.lineTo(12, 301); c.closePath(); c.fill();
        c.fillStyle = '#c4b5fd';
        c.beginPath(); c.moveTo(24, 294); c.lineTo(36, 301); c.lineTo(24, 308); c.lineTo(12, 301); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center';
        c.fillText('NINTENDO', 24, 336);
        c.fillStyle = '#c4b5fd'; c.font = 'bold 7px sans-serif';
        c.fillText('GAMECUBE', 24, 346);
        // Vertical game title along spine
        c.save();
        c.translate(24, 146);
        c.rotate(Math.PI / 2);
        c.fillStyle = game.spineCol;
        c.font = 'bold 16px sans-serif';
        c.textAlign = 'center';
        c.fillText(game.spineTitle, 0, 6);
        c.restore();
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    const GC_GAMES = [
        { id: 'melee',     spineTitle: 'SMASH BROS MELEE', spineBg: '#181336', spineCol: '#fb923c', esrb: 'T', players: '1-4 PLAYERS' },
        { id: 'sunshine',  spineTitle: 'MARIO SUNSHINE',   spineBg: '#0284c7', spineCol: '#fef08a', esrb: 'E', players: '1 PLAYER' },
        { id: 'prime',     spineTitle: 'METROID PRIME',    spineBg: '#3b0a0a', spineCol: '#fb923c', esrb: 'T', players: '1 PLAYER' },
        { id: 'doubledash',spineTitle: 'MARIO KART DD!!',  spineBg: '#b91c1c', spineCol: '#ffffff', esrb: 'E', players: '1-4 PLAYERS' },
        { id: 'windwaker', spineTitle: 'THE WIND WAKER',   spineBg: '#b88219', spineCol: '#fff8d6', esrb: 'E', players: '1 PLAYER' }
    ];

    const gcShellMat = mat.plastic(0x1b1d26, 0.36);
    const gcClearEdgeMat = new THREE.MeshStandardMaterial({
        color: 0xdbeafe, transparent: true, opacity: 0.22, roughness: 0.14, metalness: 0.15
    });

    GC_GAMES.forEach(function (gm, i) {
        const cTex = makeGameCubeCoverTexture(gm);
        const sTex = makeGameCubeSpineTexture(gm);
        const cMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.22, metalness: 0.10 });
        const sMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.28, metalness: 0.08 });

        if (i < 4) {
            // 4 Standing upright GameCube keep-cases with authentic spine hinge & thumb notch
            const gx = 0.09 + i * 0.032;
            box(0.021, 0.212, 0.150, gcShellMat, gx, 0.106, -0.02, g);
            // Clear plastic sleeve rim glint on top & spine edges
            box(0.0225, 0.004, 0.148, gcClearEdgeMat, gx, 0.210, -0.02, g).castShadow = false;
            // Dual spine hinge ribs
            box(0.002, 0.198, 0.002, mat.plastic(0x2d3140, 0.4), gx - 0.011, 0.106, 0.052, g).castShadow = false;
            box(0.002, 0.198, 0.002, mat.plastic(0x2d3140, 0.4), gx + 0.011, 0.106, 0.052, g).castShadow = false;
            // Authentic printed spine strip facing +Z
            const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.020, 0.208), sMat);
            sp.position.set(gx, 0.106, 0.056);
            g.add(sp);
            if (i === 3) {
                // Outermost standing case displays full Mario Kart: Double Dash!! cover art on its right flank
                const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.206), cMat);
                cover.rotation.y = Math.PI / 2;
                cover.position.set(gx + 0.0115, 0.106, -0.02);
                g.add(cover);
            }
        } else {
            // 5th HERO DISPLAY CASE: The Legend of Zelda: The Wind Waker (full keep-case with front, spine, back & thumb clasp!)
            const ww = new THREE.Group();
            ww.position.set(0.20, 0.104, 0.21);
            ww.rotation.set(-0.22, -0.28, 0);
            g.add(ww);
            box(0.150, 0.212, 0.020, gcShellMat, 0, 0, 0, ww);
            // Molded recessed thumb-clasp cutout on right edge
            box(0.006, 0.036, 0.014, mat.plastic(0x0b0c12, 0.5), 0.074, 0, 0, ww).castShadow = false;
            // Clear sleeve top/bottom lip sheen
            box(0.148, 0.003, 0.0215, gcClearEdgeMat, 0, 0.103, 0, ww).castShadow = false;
            box(0.148, 0.003, 0.0215, gcClearEdgeMat, 0, -0.103, 0, ww).castShadow = false;
            // Front gold-foil cover
            const wwCover = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.206), cMat);
            wwCover.position.set(0, 0, 0.0108);
            ww.add(wwCover);
            // Spine on left edge (-X)
            const wwSpine = new THREE.Mesh(new THREE.PlaneGeometry(0.019, 0.206), sMat);
            wwSpine.rotation.y = -Math.PI / 2;
            wwSpine.position.set(-0.0758, 0, 0);
            ww.add(wwSpine);
            // Authentic Back Cover on rear (-Z)
            const bTex = makeGameCubeBackTexture(gm);
            const wwBack = new THREE.Mesh(
                new THREE.PlaneGeometry(0.145, 0.206),
                new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.30, metalness: 0.06 })
            );
            wwBack.rotation.y = Math.PI;
            wwBack.position.set(0, 0, -0.0108);
            ww.add(wwBack);
            // Mini clear acrylic display easel holding the Wind Waker case upright
            box(0.115, 0.008, 0.056, mat.plastic(0x1e2432, 0.35), 0, -0.104, 0.006, ww).castShadow = false;
            box(0.115, 0.016, 0.006, gcClearEdgeMat, 0, -0.094, 0.032, ww).castShadow = false;
        }
    });

    // === 4. COOL LEDGE PROPS: OPEN COBALT GAME BOY ADVANCE SP (TINGLE TUNER) ===
    // Authentic rounded Cobalt Blue GBA SP clamshell flush on the 0.6802m cabinet top
    const gba = new THREE.Group();
    gba.position.set(-0.35, 0, 0.145);
    gba.rotation.y = 0.32;
    g.add(gba);

    const makeRoundRect = (w, h, r) => {
        const s = new THREE.Shape();
        const hw = w / 2, hh = h / 2;
        s.moveTo(-hw + r, -hh);
        s.lineTo(hw - r, -hh);
        s.quadraticCurveTo(hw, -hh, hw, -hh + r);
        s.lineTo(hw, hh - r);
        s.quadraticCurveTo(hw, hh, hw - r, hh);
        s.lineTo(-hw + r, hh);
        s.quadraticCurveTo(-hw, hh, -hw, hh - r);
        s.lineTo(-hw, -hh + r);
        s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
        return s;
    };

    const cobalt = new THREE.MeshStandardMaterial({
        color: 0x1b3f9f, roughness: 0.24, metalness: 0.32, envMapIntensity: 1.05
    });
    const cobaltDk = mat.plastic(0x132663, 0.44);
    const cobaltWell = mat.plastic(0x0f1e4f, 0.56);
    const gbaBtnMat = mat.plastic(0x475569, 0.34);
    const gbaSilver = mat.metal(0x9aa4b2, 0.28);
    const gbaRubber = mat.plastic(0x0f131b, 0.85);
    const gbaBezelMat = mat.plastic(0x090d14, 0.30);

    // Lower deck: smooth beveled rounded clamshell shell (flush at y = 0..0.0125)
    const lowerGeo = new THREE.ExtrudeGeometry(makeRoundRect(0.080, 0.078, 0.0085), {
        depth: 0.0095, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0014, bevelSegments: 2
    });
    lowerGeo.rotateX(Math.PI / 2);
    const lowerShell = new THREE.Mesh(lowerGeo, cobalt);
    lowerShell.position.set(0, 0.0109, 0);
    lowerShell.castShadow = true;
    lowerShell.receiveShadow = true;
    gba.add(lowerShell);

    const DECK_Y = 0.0123;

    // Subtle upper deck panel seam groove
    const deckInsetGeo = new THREE.ExtrudeGeometry(makeRoundRect(0.073, 0.068, 0.006), {
        depth: 0.0005, bevelEnabled: false
    });
    deckInsetGeo.rotateX(Math.PI / 2);
    const deckInset = new THREE.Mesh(deckInsetGeo, new THREE.MeshStandardMaterial({
        color: 0x1e44ab, roughness: 0.28, metalness: 0.28
    }));
    deckInset.position.set(0, DECK_Y + 0.0001, 0.002);
    gba.add(deckInset);

    // Left: circular recessed dish + curved-cross D-pad
    cyl(0.0138, 0.0138, 0.0012, 20, cobaltWell, -0.0225, DECK_Y + 0.0001, 0.012, gba).castShadow = false;
    box(0.021, 0.0028, 0.0068, gbaBtnMat, -0.0225, DECK_Y + 0.0015, 0.012, gba).castShadow = false;
    box(0.0068, 0.0028, 0.021, gbaBtnMat, -0.0225, DECK_Y + 0.0015, 0.012, gba).castShadow = false;
    cyl(0.0026, 0.0028, 0.0012, 12, cobaltDk, -0.0225, DECK_Y + 0.0025, 0.012, gba).castShadow = false;

    // Right: circular recessed dishes + staggered A (upper-right) & B (lower-left) buttons
    const addDishBtn = (bx, bz, r) => {
        cyl(r + 0.0026, r + 0.0026, 0.0010, 16, cobaltWell, bx, DECK_Y + 0.0001, bz, gba).castShadow = false;
        cyl(r, r * 0.94, 0.0028, 16, gbaBtnMat, bx, DECK_Y + 0.0016, bz, gba).castShadow = false;
    };
    addDishBtn(0.0165, 0.0155, 0.0052); // B
    addDishBtn(0.0290, 0.0075, 0.0052); // A

    // Upper center: tiny round recessed brightness button above staggered speaker hole cluster
    cyl(0.0036, 0.0036, 0.0009, 12, cobaltWell, 0, DECK_Y + 0.0001, -0.0185, gba).castShadow = false;
    cyl(0.0024, 0.0024, 0.0019, 12, gbaSilver, 0, DECK_Y + 0.0012, -0.0185, gba).castShadow = false;

    // Authentic GBA SP staggered oval speaker dot cluster (rows: 3-4-5-4-3)
    const spkRows = [
        { z: -0.0065, n: 3 },
        { z: -0.0032, n: 4 },
        { z:  0.0001, n: 5 },
        { z:  0.0034, n: 4 },
        { z:  0.0067, n: 3 }
    ];
    for (const row of spkRows) {
        for (let i = 0; i < row.n; i++) {
            const ox = (i - (row.n - 1) / 2) * 0.0034;
            cyl(0.0010, 0.0010, 0.0008, 6, cobaltWell, ox, DECK_Y + 0.0003, row.z + 0.002, gba).castShadow = false;
        }
    }

    // Lower center: Start & Select small round grey buttons in slight recesses
    for (const sx of [-0.0072, 0.0072]) {
        cyl(0.0044, 0.0044, 0.0009, 12, cobaltWell, sx, DECK_Y + 0.0001, 0.0295, gba).castShadow = false;
        cyl(0.0030, 0.0030, 0.0020, 12, gbaSilver, sx, DECK_Y + 0.0012, 0.0295, gba).castShadow = false;
    }

    // Right edge: twin green (power) & amber (charge) LED indicator slits + power switch bump
    box(0.0018, 0.0022, 0.0052, mat.emissive(0x38ff5a, 2.0), 0.0414, 0.0078, 0.011, gba).castShadow = false;
    box(0.0018, 0.0022, 0.0042, mat.emissive(0xff9922, 1.7), 0.0414, 0.0078, 0.0185, gba).castShadow = false;
    box(0.0026, 0.0032, 0.0095, gbaSilver, 0.0415, 0.0062, -0.008, gba).castShadow = false;

    // Left edge: tiny silver-grey volume slider
    box(0.0026, 0.0030, 0.0115, gbaSilver, -0.0415, 0.0062, -0.006, gba).castShadow = false;

    // Rear edge flanking hinge: silver-grey L and R shoulder triggers
    for (const sx of [-1, 1]) {
        const trig = box(0.018, 0.0075, 0.0095, gbaSilver, sx * 0.032, 0.0068, -0.0395, gba);
        trig.castShadow = false;
    }

    // Dual-knuckle cylindrical hinge barrel across middle with darker recessed end caps & seam
    const hLeft = cyl(0.0068, 0.0068, 0.034, 16, cobalt, -0.020, 0.0132, -0.0375, gba);
    hLeft.rotation.z = Math.PI / 2;
    const hRight = cyl(0.0068, 0.0068, 0.034, 16, cobalt, 0.020, 0.0132, -0.0375, gba);
    hRight.rotation.z = Math.PI / 2;
    const hMid = cyl(0.0065, 0.0065, 0.007, 14, cobaltDk, 0, 0.0132, -0.0375, gba);
    hMid.rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) {
        const hCap = cyl(0.0062, 0.0062, 0.003, 14, cobaltDk, sx * 0.0385, 0.0132, -0.0375, gba);
        hCap.rotation.z = Math.PI / 2;
    }

    // Upper flip-lid opened ~160° facing viewer (rounded beveled shell)
    const gbaLid = new THREE.Group();
    gbaLid.position.set(0, 0.0135, -0.0375);
    gbaLid.rotation.x = -0.34;
    gba.add(gbaLid);

    const lidGeo = new THREE.ExtrudeGeometry(makeRoundRect(0.080, 0.075, 0.0085), {
        depth: 0.0056, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.0014, bevelSegments: 2
    });
    const lidShell = new THREE.Mesh(lidGeo, cobalt);
    lidShell.position.set(0, 0.0395, -0.0028);
    lidShell.castShadow = true;
    gbaLid.add(lidShell);

    // Black inner screen bezel (rounded) + 4 dark rubber corner bumper pads
    const bezGeo = new THREE.ExtrudeGeometry(makeRoundRect(0.070, 0.056, 0.003), {
        depth: 0.0012, bevelEnabled: false
    });
    const bezMesh = new THREE.Mesh(bezGeo, gbaBezelMat);
    bezMesh.position.set(0, 0.0415, 0.0038);
    gbaLid.add(bezMesh);

    for (const bx of [-0.033, 0.033]) {
        for (const by of [0.010, 0.070]) {
            const padM = cyl(0.0022, 0.0022, 0.0018, 10, gbaRubber, bx, by, 0.0046, gbaLid);
            padM.rotation.x = Math.PI / 2;
            padM.castShadow = false;
        }
    }

    // Real verbatim Narnia: LWW (GBA) title screen image loaded cleanly under img-src 'self'
    const gbaTex = new THREE.TextureLoader().load('images/narnia-gba-title.jpg?v=359c77dc6e13');
    gbaTex.colorSpace = THREE.SRGBColorSpace;
    gbaTex.anisotropy = 4;
    gbaTex.magFilter = THREE.LinearFilter;
    gbaTex.minFilter = THREE.LinearMipmapLinearFilter;
    const gbaScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.062, 0.044),
        new THREE.MeshStandardMaterial({ map: gbaTex, emissiveMap: gbaTex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.22 })
    );
    gbaScreen.position.set(0, 0.0445, 0.0052);
    gbaLid.add(gbaScreen);

    // Silver silkscreen "GAME BOY ADVANCE SP" logo strip along lower black bezel
    const logoCv = document.createElement('canvas'); logoCv.width = 512; logoCv.height = 48;
    const lcx = logoCv.getContext('2d');
    lcx.clearRect(0, 0, 512, 48);
    lcx.fillStyle = '#cbd5e1';
    lcx.font = 'italic bold 26px "Segoe UI", Arial, sans-serif';
    lcx.textAlign = 'center';
    lcx.textBaseline = 'middle';
    lcx.fillText('GAME BOY ADVANCE SP', 256, 25);
    const logoTex = new THREE.CanvasTexture(logoCv);
    logoTex.colorSpace = THREE.SRGBColorSpace;
    logoTex.anisotropy = 4;
    const gbaLogo = new THREE.Mesh(
        new THREE.PlaneGeometry(0.056, 0.0054),
        new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })
    );
    gbaLogo.position.set(0, 0.0178, 0.00525);
    gbaLid.add(gbaLogo);

    // === 4. RIGHT-LEDGE HERO PROP: SCULPTED MASTER SWORD & HYLIAN SHIELD IN PEDESTAL ===
    const msPed = new THREE.Group();
    msPed.position.set(0.39, 0, 0.14);
    msPed.rotation.y = -0.35;
    g.add(msPed);
    const stoneM  = mat.plastic(0x6b7688, 0.78);
    const stoneDk = mat.plastic(0x2f3745, 0.84);
    const steelBr = mat.metal(0xe6ecf5, 0.14);
    const guardM  = mat.metal(0x3a2e9e, 0.24);
    const goldBevel = mat.metal(0xf5c542, 0.22);

    // Beveled Temple of Time stone pedestal with crisp recessed inlay & 3-triangle Triforce!
    box(0.118, 0.016, 0.096, stoneDk, 0, 0.008, 0, msPed);
    box(0.096, 0.014, 0.078, stoneM,  0, 0.022, 0, msPed);
    box(0.078, 0.022, 0.062, stoneM,  0, 0.036, 0, msPed);
    const pedTriCv = document.createElement('canvas'); pedTriCv.width = 128; pedTriCv.height = 64;
    const ptx = pedTriCv.getContext('2d');
    ptx.fillStyle = '#3d4759'; ptx.fillRect(0, 0, 128, 64);
    const drawMiniTri = (cx, cy, s) => {
        ptx.fillStyle = '#fde047'; ptx.strokeStyle = '#92400e'; ptx.lineWidth = 2;
        ptx.beginPath(); ptx.moveTo(cx, cy - s); ptx.lineTo(cx - s, cy + s * 0.75); ptx.lineTo(cx + s, cy + s * 0.75); ptx.closePath();
        ptx.fill(); ptx.stroke();
    };
    drawMiniTri(64, 18, 12); drawMiniTri(52, 38, 12); drawMiniTri(76, 38, 12);
    const pedTriTex = new THREE.CanvasTexture(pedTriCv); pedTriTex.colorSpace = THREE.SRGBColorSpace;
    const pedFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.056, 0.024),
        new THREE.MeshStandardMaterial({ map: pedTriTex, emissiveMap: pedTriTex, emissive: 0xfacc15, emissiveIntensity: 0.35, roughness: 0.65 })
    );
    pedFace.position.set(0, 0.034, 0.032); msPed.add(pedFace);

    // Sculpted Master Sword (ExtrudeGeometry tapered blade + curved winged crossguard + cross-wrapped hilt!)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.0085, 0);
    bladeShape.lineTo( 0.0085, 0);
    bladeShape.lineTo( 0.0110, 0.132);  // widens near ricasso
    bladeShape.lineTo( 0.0145, 0.148);  // ricasso flare
    bladeShape.lineTo(-0.0145, 0.148);
    bladeShape.lineTo(-0.0110, 0.132);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.0036, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0018, bevelSegments: 2 });
    bladeGeo.translate(0, 0.042, -0.0018);
    const swBlade = new THREE.Mesh(bladeGeo, steelBr);
    swBlade.castShadow = true; msPed.add(swBlade);
    // Center fuller spine ridge on both sides
    box(0.0038, 0.116, 0.0088, mat.metal(0x94a3b8, 0.24), 0, 0.114, 0, msPed).castShadow = false;
    // Etched gold Triforce dot right below crossguard
    const swRic = new THREE.Mesh(new THREE.OctahedronGeometry(0.0042, 0), goldBevel);
    swRic.scale.set(1.0, 1.0, 0.45); swRic.position.set(0, 0.172, 0.005); msPed.add(swRic);

    // True curved winged royal-indigo Master Sword crossguard!
    const guardShape = new THREE.Shape();
    guardShape.moveTo(-0.014, -0.009);
    guardShape.lineTo( 0.014, -0.009);
    guardShape.lineTo( 0.036,  0.002);
    guardShape.lineTo( 0.052,  0.022); // swept left wingtip
    guardShape.lineTo( 0.040,  0.024);
    guardShape.lineTo( 0.024,  0.011);
    guardShape.lineTo( 0.000,  0.014);
    guardShape.lineTo(-0.024,  0.011);
    guardShape.lineTo(-0.040,  0.024);
    guardShape.lineTo(-0.052,  0.022); // swept right wingtip
    guardShape.lineTo(-0.036,  0.002);
    guardShape.closePath();
    const guardGeo = new THREE.ExtrudeGeometry(guardShape, { depth: 0.010, bevelEnabled: true, bevelThickness: 0.0026, bevelSize: 0.0018, bevelSegments: 2 });
    guardGeo.translate(0, 0.191, -0.005);
    const swGuard = new THREE.Mesh(guardGeo, guardM);
    swGuard.castShadow = true; msPed.add(swGuard);
    // Gold center diamond bezel on crossguard
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0085, 0), goldBevel);
    gem.scale.set(1.1, 0.9, 0.55); gem.position.set(0, 0.196, 0.008); msPed.add(gem);
    const gemBack = gem.clone(); gemBack.position.z = -0.008; msPed.add(gemBack);
    // Flared collar ferrule + ribbed dark-green leather grip + golden diamond wrap rings + faceted pommel!
    cyl(0.009, 0.011, 0.008, 8, guardM, 0, 0.207, 0, msPed);
    cyl(0.0068, 0.0062, 0.048, 12, mat.plastic(0x14532d, 0.58), 0, 0.232, 0, msPed);
    for (let wi = 0; wi < 4; wi++) {
        const wr = ring(0.0072, 0.0012, 12, mat.metal(0x86efac, 0.35), 0, 0.214 + wi * 0.011, 0, msPed);
        wr.rotation.x = Math.PI / 2 + (wi % 2 ? 0.32 : -0.32); wr.castShadow = false;
    }
    cyl(0.0095, 0.007, 0.010, 8, guardM, 0, 0.258, 0, msPed);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.010, 0), goldBevel);
    pommel.scale.set(0.95, 1.15, 0.95); pommel.position.set(0, 0.268, 0); msPed.add(pommel);

    // Authentic Sculpted Heater-Shape Hylian Shield (curved shoulders + pointed tip + Loftwing crest!)
    const shield = new THREE.Group();
    shield.position.set(0.078, 0.056, 0.018);
    shield.rotation.set(-0.26, -0.32, 0.09);
    msPed.add(shield);

    const shShape = new THREE.Shape();
    shShape.moveTo(0, -0.058);                            // bottom tip
    shShape.quadraticCurveTo( 0.036, -0.026,  0.038, 0.026); // curved right flank
    shShape.lineTo( 0.034, 0.048);                        // upper right corner
    shShape.quadraticCurveTo( 0.018,  0.040,  0.000, 0.052); // right arch scallop to peak
    shShape.quadraticCurveTo(-0.018,  0.040, -0.034, 0.048); // left arch scallop
    shShape.lineTo(-0.038, 0.026);                        // upper left corner
    shShape.quadraticCurveTo(-0.036, -0.026,  0.000, -0.058); // curved left flank to tip

    // Beveled brushed-steel shield outer shell
    const shGeo = new THREE.ExtrudeGeometry(shShape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0024, bevelSize: 0.0022, bevelSegments: 2 });
    shGeo.translate(0, 0, -0.003);
    const shBody = new THREE.Mesh(shGeo, mat.metal(0xcbd5e1, 0.22));
    shBody.castShadow = true; shield.add(shBody);

    // High-res 512x640 authentic Hylian Shield painted face mapped accurately to heater silhouette UVs!
    const shCv = document.createElement('canvas'); shCv.width = 512; shCv.height = 640;
    const shx = shCv.getContext('2d');
    const sbg = shx.createLinearGradient(0, 0, 512, 640);
    sbg.addColorStop(0, '#1d4ed8'); sbg.addColorStop(0.45, '#1e3a8a'); sbg.addColorStop(1, '#0f172a');
    shx.fillStyle = sbg; shx.fillRect(0, 0, 512, 640);
    // Silver metallic border curve inside shield
    shx.strokeStyle = '#e2e8f0'; shx.lineWidth = 22; shx.strokeRect(18, 18, 476, 604);
    shx.strokeStyle = '#94a3b8'; shx.lineWidth = 5;  shx.strokeRect(32, 32, 448, 576);
    // Complete 3-triangle golden Triforce in upper field
    const drawGoldTri = (tx, ty, s) => {
        shx.fillStyle = '#fde047'; shx.strokeStyle = '#a16207'; shx.lineWidth = 4;
        shx.beginPath(); shx.moveTo(tx, ty - s); shx.lineTo(tx - s, ty + s * 0.74); shx.lineTo(tx + s, ty + s * 0.74); shx.closePath();
        shx.fill(); shx.stroke();
    };
    drawGoldTri(256, 138, 42); drawGoldTri(214, 212, 42); drawGoldTri(298, 212, 42);
    // Iconic Crimson Hylian Loftwing Crest (arched wings, body, head, tail!)
    shx.fillStyle = '#dc2626'; shx.strokeStyle = '#7f1d1d'; shx.lineWidth = 4;
    // Left & right sweeping wings
    for (const s of [-1, 1]) {
        shx.beginPath();
        shx.moveTo(256 + s * 22, 340);
        shx.quadraticCurveTo(256 + s * 98, 270, 256 + s * 172, 294);
        shx.lineTo(256 + s * 150, 336);
        shx.lineTo(256 + s * 168, 356);
        shx.lineTo(256 + s * 124, 384);
        shx.lineTo(256 + s * 134, 404);
        shx.quadraticCurveTo(256 + s * 76, 424, 256 + s * 22, 386);
        shx.closePath(); shx.fill(); shx.stroke();
    }
    // Central Loftwing torso & head
    shx.beginPath(); shx.moveTo(256, 286); shx.lineTo(286, 334); shx.lineTo(270, 424); shx.lineTo(256, 456); shx.lineTo(242, 424); shx.lineTo(226, 334); shx.closePath();
    shx.fill(); shx.stroke();
    // Silver wing-scroll corner flourishes below Loftwing + bottom gold chevron
    shx.strokeStyle = '#e2e8f0'; shx.lineWidth = 10; shx.lineCap = 'round';
    for (const s of [-1, 1]) {
        shx.beginPath(); shx.arc(256 + s * 92, 492, 28, s > 0 ? Math.PI * 0.2 : Math.PI * 0.8, s > 0 ? Math.PI * 1.4 : Math.PI * 1.8); shx.stroke();
        shx.beginPath(); shx.moveTo(256 + s * 54, 470); shx.lineTo(256, 540); shx.stroke();
    }
    const shTex = new THREE.CanvasTexture(shCv); shTex.colorSpace = THREE.SRGBColorSpace;
    shTex.anisotropy = 4;
    // Slightly inset heater face matching exact shape with normalized UVs
    const shFaceGeo = new THREE.ShapeGeometry(shShape, 24);
    const pos = shFaceGeo.attributes.position;
    const uvs = [];
    for (let i = 0; i < pos.count; i++) {
        uvs.push((pos.getX(i) + 0.038) / 0.076, (pos.getY(i) + 0.058) / 0.110);
    }
    shFaceGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const shFace = new THREE.Mesh(
        shFaceGeo,
        new THREE.MeshStandardMaterial({ map: shTex, roughness: 0.26, metalness: 0.42 })
    );
    shFace.scale.set(0.88, 0.88, 1);
    shFace.position.set(0, 0, 0.0058);
    shield.add(shFace);
    // Corner rivets on the silver border
    [[-0.030, 0.036], [0.030, 0.036], [-0.030, -0.004], [0.030, -0.004], [0, -0.048]].forEach(rv => {
        sph(0.0024, 6, mat.metal(0xf1f5f9, 0.18), rv[0], rv[1], 0.006, shield).castShadow = false;
    });

    crib3d.ticks.push(function (t) {
        if (pwrLed && pwrLed.material) { pwrLed.material.emissiveIntensity = 2.2 + Math.sin(t * 2.4) * 0.6; }
    });

    interactive(g, '🎮 NINTENDO GAMECUBE & WIND WAKER // PLAY CRITTER SMASH MELEE', function () {
        if (window.openSmashGame) { window.openSmashGame(); }
        else if (window.openWindow) { window.openWindow('win-arcade'); }
        window.playSfx && window.playSfx('click');
    }, 0x7c5cff);
    return g;
}

/* ---- 9F. THE WIND WAKER — KING OF RED LIONS COLLECTIBLE FIGURE -----------
   Sits proudly on the wooden media cabinet right between the CRT TV (z=0.58)
   and the Indigo GameCube (z=1.92), perched on a cel-shaded ocean-wave base! */
function buildKingOfRedLions() {
    const g = group('kingOfRedLions', 3.48, 0.68, 1.32);
    g.rotation.y = -Math.PI / 2 + 0.22; // angled cleanly so prow, face & billowing sail all read clearly!

    const oceanM = mat.plastic(0x0284c7, 0.25);
    const foamM  = mat.plastic(0xf0f9ff, 0.40);
    const redM   = mat.plastic(0xc81e1e, 0.30);
    const goldM  = mat.plastic(0xfacc15, 0.28);
    const creamM = mat.plastic(0xf5ead2, 0.42);
    const woodM  = mat.plastic(0x7c3f16, 0.55);
    const eyeDk  = mat.plastic(0x111218, 0.18);

    // Collectible ocean-wave display plinth + crisp white foam wake rim
    cyl(0.145, 0.158, 0.018, 22, oceanM, 0, 0.009, 0, g);
    const wake = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.008, 6, 22), foamM);
    wake.rotation.x = Math.PI / 2; wake.position.y = 0.019; wake.castShadow = false; g.add(wake);

    // Boat group gently rocks on the waves!
    const boat = new THREE.Group();
    boat.position.set(0, 0.022, 0);
    g.add(boat);

    // Sculpted wooden planked crimson Wind Waker hull + white/cream upper gunwale rim
    const hull = new THREE.Mesh(new THREE.SphereGeometry(0.118, 22, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), redM);
    hull.scale.set(0.68, 0.58, 1.54);
    hull.position.set(0, 0.066, 0);
    hull.castShadow = true; boat.add(hull);
    // Subtle dark crimson plank strake lines along both flanks
    [-1, 1].forEach(function (s) {
        [0.036, 0.052].forEach(function (py) {
            const strake = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0024, 6, 22), mat.plastic(0x881313, 0.5));
            strake.rotation.x = Math.PI / 2;
            strake.scale.set(0.84, 1.80, 1.0);
            strake.position.set(s * 0.002, py, 0);
            strake.castShadow = false;
            boat.add(strake);
        });
    });
    // Crisp white/cream upper gunwale rim + gold trim stripe below
    const gunwaleWhite = new THREE.Mesh(new THREE.TorusGeometry(0.090, 0.0095, 8, 26), creamM);
    gunwaleWhite.rotation.x = Math.PI / 2;
    gunwaleWhite.scale.set(0.84, 1.84, 1.0);
    gunwaleWhite.position.set(0, 0.072, 0);
    boat.add(gunwaleWhite);
    const gunwaleGold = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.0042, 6, 26), goldM);
    gunwaleGold.rotation.x = Math.PI / 2;
    gunwaleGold.scale.set(0.84, 1.84, 1.0);
    gunwaleGold.position.set(0, 0.062, 0);
    boat.add(gunwaleGold);

    // Warm cream interior deck, wooden benches & stern rudder
    cyl(0.066, 0.058, 0.010, 18, creamM, 0, 0.056, 0, boat).scale.set(1.0, 1.0, 2.05);
    box(0.112, 0.012, 0.034, woodM, 0, 0.067, -0.02, boat);
    box(0.096, 0.012, 0.030, woodM, 0, 0.067, -0.10, boat);
    box(0.014, 0.062, 0.044, redM,  0, 0.044, -0.180, boat);

    // Spiffed-up King of Red Lions Dragon Figurehead rising at the prow (+Z)
    const prow = new THREE.Group();
    prow.position.set(0, 0.076, 0.152);
    boat.add(prow);
    // Curved crimson dragon neck with iconic white stripe bands
    const neck = cyl(0.022, 0.031, 0.094, 14, redM, 0, 0.038, 0.010, prow);
    neck.rotation.x = 0.28;
    [0.024, 0.046].forEach(function (ny) {
        const stripe = cyl(0.0265, 0.0275, 0.0085, 14, creamM, 0, ny, 0.004 + ny * 0.28, prow);
        stripe.rotation.x = 0.28;
        stripe.castShadow = false;
    });
    // Layered sculpted white lion mane curls encircling the neck
    const mane = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.013, 8, 16), creamM);
    mane.rotation.x = Math.PI / 2 - 0.35;
    mane.position.set(0, 0.068, 0.026);
    prow.add(mane);
    [-1, 1].forEach(function (s) {
        sph(0.014, 10, creamM, s * 0.028, 0.066, 0.020, prow).castShadow = false;
    });
    // Sharper sculpted dragon head, elongated snout, open-jaw depth & white fangs
    const head = box(0.046, 0.042, 0.068, redM, 0, 0.088, 0.046, prow);
    head.rotation.x = 0.08;
    box(0.034, 0.014, 0.042, redM, 0, 0.082, 0.082, prow);  // upper snout
    box(0.028, 0.008, 0.034, mat.plastic(0x1f0a0a, 0.8), 0, 0.072, 0.078, prow); // dark inner mouth depth
    box(0.030, 0.010, 0.038, redM, 0, 0.064, 0.080, prow);  // lower jaw
    box(0.028, 0.012, 0.016, goldM, 0, 0.108, 0.056, prow); // golden brow crest
    [-1, 1].forEach(function (s) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.012, 5), creamM);
        fang.position.set(s * 0.011, 0.074, 0.094); fang.rotation.x = Math.PI; prow.add(fang);
    });
    // Sculpted white goatee beard + swept-back curved golden horns + fierce yellow eyes
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.038, 7), creamM);
    beard.position.set(0, 0.048, 0.068); beard.rotation.x = Math.PI + 0.25; prow.add(beard);
    [-1, 1].forEach(function (s) {
        const hornCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(s * 0.018, 0.106, 0.032),
            new THREE.Vector3(s * 0.028, 0.132, 0.018),
            new THREE.Vector3(s * 0.024, 0.156, 0.008)
        ]);
        const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 12, 0.0065, 7, false), goldM);
        prow.add(horn);
        sph(0.0095, 10, goldM, s * 0.024, 0.092, 0.052, prow).castShadow = false;
        sph(0.0046, 8, eyeDk, s * 0.029, 0.092, 0.056, prow).castShadow = false;
    });
    // Taut dark-brown sail rigging line connecting boom rear tip down to stern deck
    const rigCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.118, -0.158),
        new THREE.Vector3(0, 0.072, -0.146)
    ]);
    const rigLine = new THREE.Mesh(new THREE.TubeGeometry(rigCurve, 6, 0.0018, 5, false), mat.plastic(0x3e2a1e, 0.8));
    rigLine.castShadow = false;
    boat.add(rigLine);

    // --- Accurate Wind Waker Mast, Yellow Boom, Pinched Two-Tier Sail & Toon Link ---
    const tealMastTop = mat.plastic(0x28c7b0, 0.34);
    const tealMastBot = mat.plastic(0x138c7c, 0.38);
    const collarMat   = mat.plastic(0x524541, 0.56);
    const whiteRingM  = mat.plastic(0xf4f1ea, 0.48);
    const boomGoldM   = mat.plastic(0xf2c531, 0.32);
    const boomTipM    = mat.plastic(0x4b3830, 0.55);

    // Dark-slate/brown lower mast collar bracket + tapered teal/aqua mast
    box(0.036, 0.026, 0.036, collarMat, 0, 0.072, 0.044, boat);
    cyl(0.011, 0.014, 0.022, 12, collarMat, 0, 0.092, 0.044, boat);
    const mastBot = cyl(0.0085, 0.0115, 0.140, 12, tealMastBot, 0, 0.158, 0.046, boat);
    mastBot.rotation.x = 0.04;
    const mastTop = cyl(0.006, 0.0085, 0.165, 12, tealMastTop, 0, 0.305, 0.052, boat);
    mastTop.rotation.x = 0.04;
    // White upper lashing ring where the two sail tiers pinch at the mast
    const lashRing = new THREE.Mesh(new THREE.TorusGeometry(0.0115, 0.0036, 8, 16), whiteRingM);
    lashRing.rotation.x = Math.PI / 2 - 0.04;
    lashRing.position.set(0, 0.278, 0.050);
    boat.add(lashRing);

    // Lower boom collar + golden-yellow horizontal boom extending backward (-Z) with dark tip cap
    const boomBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.022, 10), collarMat);
    boomBracket.position.set(0, 0.118, 0.045);
    boat.add(boomBracket);
    const boom = cyl(0.0042, 0.0062, 0.205, 10, boomGoldM, 0, 0.118, -0.056, boat);
    boom.rotation.x = Math.PI / 2;
    const boomTip = new THREE.Mesh(new THREE.ConeGeometry(0.0085, 0.022, 8), boomTipM);
    boomTip.rotation.x = -Math.PI / 2;
    boomTip.position.set(0, 0.118, -0.164);
    boat.add(boomTip);

    // High-res Wind Waker Sail CanvasTexture:
    // Cream/parchment cloth, warm edge shading, terracotta corner patches & teal wind swirl emblem!
    const sCv = document.createElement('canvas');
    sCv.width = 512; sCv.height = 640;
    const sc = sCv.getContext('2d');
    sc.clearRect(0, 0, 512, 640);

    // Clip to authentic two-tier pinched Wind Waker sail silhouette
    // u=0 is mast edge (right side of artwork when prow faces left, or left side here)
    // We map X=0..512 from mast (+Z) to rear (-Z), Y=0..640 from top peak to boom.
    sc.save();
    sc.beginPath();
    sc.moveTo(22, 16);                                     // top mast peak
    sc.quadraticCurveTo(240, 62, 320, 148);                // upper sail trailing edge
    sc.quadraticCurveTo(188, 178, 56, 212);                // pinch back to white mast ring
    sc.quadraticCurveTo(298, 224, 345, 290);               // lower main sail top curve
    sc.quadraticCurveTo(395, 458, 496, 616);               // wide billowed trailing leech to boom tip
    sc.quadraticCurveTo(256, 624, 18, 608);                // bottom foot along yellow boom
    sc.quadraticCurveTo(10, 420, 48, 218);                 // lower luff along mast
    sc.quadraticCurveTo(4, 118, 22, 16);                   // upper luff along mast
    sc.closePath();

    // Base warm cream/parchment gradient
    const sailGrad = sc.createLinearGradient(0, 0, 512, 640);
    sailGrad.addColorStop(0.0, '#efe2c6');
    sailGrad.addColorStop(0.35, '#f6eedc');
    sailGrad.addColorStop(0.75, '#e8d7b6');
    sailGrad.addColorStop(1.0, '#cbb48e');
    sc.fillStyle = sailGrad;
    sc.fill();
    sc.clip();

    // Subtle fabric fold shadow at the pinch crease
    const pinchGrad = sc.createLinearGradient(0, 188, 0, 260);
    pinchGrad.addColorStop(0, 'rgba(130, 102, 72, 0.24)');
    pinchGrad.addColorStop(0.5, 'rgba(130, 102, 72, 0.06)');
    pinchGrad.addColorStop(1, 'rgba(130, 102, 72, 0)');
    sc.fillStyle = pinchGrad;
    sc.fillRect(0, 180, 512, 90);

    // Subtle warm edge shading
    sc.strokeStyle = 'rgba(128, 96, 64, 0.25)';
    sc.lineWidth = 18;
    sc.stroke();

    // Terracotta/brown corner reinforcement patches
    sc.fillStyle = '#b45f36';
    // Top peak patch
    sc.beginPath(); sc.moveTo(0, 0); sc.lineTo(74, 0); sc.quadraticCurveTo(42, 42, 0, 72); sc.closePath(); sc.fill();
    // Lower front tack patch
    sc.beginPath(); sc.moveTo(0, 640); sc.lineTo(0, 540); sc.quadraticCurveTo(46, 566, 78, 640); sc.closePath(); sc.fill();
    // Lower rear clew patch
    sc.beginPath(); sc.moveTo(512, 640); sc.lineTo(418, 640); sc.quadraticCurveTo(448, 588, 496, 558); sc.lineTo(512, 558); sc.closePath(); sc.fill();

    // Iconic teal Wind Waker wind swirl emblem (top crescent moon/wave + lower sweeping S-swirl)
    sc.fillStyle = '#2d7b74';
    // Upper crescent moon / wave curl
    sc.beginPath();
    sc.moveTo(205, 255);
    sc.bezierCurveTo(135, 265, 112, 338, 178, 368);
    sc.bezierCurveTo(222, 386, 268, 362, 274, 318);
    sc.bezierCurveTo(250, 344, 210, 342, 198, 314);
    sc.bezierCurveTo(188, 288, 210, 268, 240, 266);
    sc.bezierCurveTo(230, 258, 218, 254, 205, 255);
    sc.closePath();
    sc.fill();

    // Lower sweeping S-swirl
    sc.beginPath();
    sc.moveTo(286, 284);
    sc.bezierCurveTo(352, 332, 344, 418, 260, 444);
    sc.bezierCurveTo(176, 470, 128, 442, 102, 488);
    sc.bezierCurveTo(80, 526, 116, 578, 186, 580);
    sc.bezierCurveTo(246, 582, 294, 548, 290, 502);
    sc.bezierCurveTo(286, 472, 256, 458, 232, 474);
    sc.bezierCurveTo(248, 478, 252, 500, 236, 514);
    sc.bezierCurveTo(212, 534, 166, 524, 166, 492);
    sc.bezierCurveTo(166, 454, 224, 434, 276, 404);
    sc.bezierCurveTo(324, 376, 334, 314, 286, 284);
    sc.closePath();
    sc.fill();
    sc.restore();

    const sTex = new THREE.CanvasTexture(sCv);
    sTex.colorSpace = THREE.SRGBColorSpace;
    const sailMat = new THREE.MeshStandardMaterial({
        map: sTex,
        alphaTest: 0.45,
        roughness: 0.72,
        metalness: 0.0,
        side: THREE.DoubleSide
    });

    // Two-sided billowed sail mesh aligned along boat length (Y-Z plane, mast at +Z, trailing to -Z)
    const sailGeo = new THREE.PlaneGeometry(0.24, 0.275, 16, 20);
    const posAttr = sailGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
        const u = (posAttr.getX(i) + 0.12) / 0.24; // 0 = mast, 1 = trailing edge
        const v = (posAttr.getY(i) + 0.1375) / 0.275; // 0 = boom, 1 = top peak
        // Pinched wind billow sideways out in +X (toward camera side of room)
        const pinch = 1.0 - Math.exp(-Math.pow((v - 0.67) * 9.0, 2)) * 0.65;
        const billow = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.1) * Math.PI) * 0.048 * pinch;
        posAttr.setZ(i, billow);
    }
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, sailMat);
    // Rotate +90° around Y so sail plane spans -Z (rear) from mast (+Z)
    sail.rotation.y = Math.PI / 2;
    sail.position.set(0.0, 0.256, -0.042);
    sail.castShadow = true;
    boat.add(sail);

    // Standalone wooden stern tiller handle (clean cockpit — no figure)
    const tillerPost = cyl(0.006, 0.007, 0.036, 8, woodM, 0, 0.072, -0.148, boat);
    tillerPost.castShadow = false;
    const tillerArm = cyl(0.004, 0.0045, 0.068, 8, woodM, 0, 0.088, -0.118, boat);
    tillerArm.rotation.x = Math.PI / 2 - 0.12;
    tillerArm.castShadow = false;

    // Dummy flag object reference not needed — animate boat + sail billow gently!
    const flag = { rotation: { y: 0 } };

    crib3d.ticks.push(function (t) {
        boat.rotation.z = Math.sin(t * 1.6) * 0.045;
        boat.rotation.x = Math.cos(t * 1.2) * 0.025;
        flag.rotation.y = Math.sin(t * 4.5) * 0.18;
    });

    interactive(g, '⛵ KING OF RED LIONS // THE WIND WAKER COLLECTIBLE', function () {
        window.playSfx && window.playSfx('click');
        window.cribFeedback && window.cribFeedback('⛵ King of Red Lions: "The wind is blowing in our favor — Secure Your Paw!"');
    }, 0xc81e1e);
    return g;
}

/* ---- 10. FLUSH INTEGRATED SMART LOUNGE TABLE SCREEN + CYBER-BOOMBOX -----
   Both align seamlessly to CoffeeTable_01's exact pose (-1.05, 0.525, 5.35,
   rotation.y = 2.40): the Cyber-Boombox sits cleanly at the left end of the
   table while the flush glass cyber touchscreen is recessed into the right
   half of the tabletop — zero blocking, zero overhang! */
function createCyberWoodTexture(baseHex, grainHex, plankCount) {
    const W = 512, H = 512;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = baseHex || '#241812';
    ctx.fillRect(0, 0, W, H);
    const planks = plankCount || 6;
    const ph = H / planks;
    let seed = (baseHex || '').length * 1337 + planks * 97;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let p = 0; p < planks; p++) {
        const y0 = p * ph;
        // Subtle tonal shift per plank
        const shade = (rnd() - 0.5) * 18;
        ctx.fillStyle = `rgba(${shade > 0 ? 180 : 0}, ${shade > 0 ? 130 : 0}, ${shade > 0 ? 90 : 0}, ${Math.abs(shade) / 140})`;
        ctx.fillRect(0, y0, W, ph);
        // Organic horizontal wood grain streaks
        for (let g = 0; g < 34; g++) {
            const gy = y0 + rnd() * ph;
            const amp = 1.2 + rnd() * 2.8;
            const freq = 0.012 + rnd() * 0.02;
            const phase = rnd() * Math.PI * 2;
            ctx.strokeStyle = g % 3 === 0 ? (grainHex || 'rgba(12,6,3,0.42)') : 'rgba(92,58,36,0.22)';
            ctx.lineWidth = 0.7 + rnd() * 1.4;
            ctx.beginPath();
            for (let x = 0; x <= W; x += 16) {
                const yy = gy + Math.sin(x * freq + phase) * amp;
                if (x === 0) ctx.moveTo(x, yy);
                else ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
        // Subtle plank seam
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.fillRect(0, y0, W, 1.5);
        ctx.fillStyle = 'rgba(255,220,185,0.06)';
        ctx.fillRect(0, y0 + 1.5, W, 1);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
}

function createBoomboxGrillTexture() {
    const W = 256, H = 256;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0c0f18';
    ctx.fillRect(0, 0, W, H);
    const step = 10;
    for (let y = 0; y < H; y += step) {
        const off = (Math.floor(y / step) % 2) * (step / 2);
        for (let x = -step; x < W + step; x += step) {
            ctx.fillStyle = '#04060b';
            ctx.beginPath();
            ctx.arc(x + off, y, 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(180,210,245,0.16)';
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = 4;
    return tex;
}

function createBoomboxDisplayTexture() {
    const W = 256, H = 96;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#030812';
    ctx.fillRect(0, 0, W, H);
    // Subtle scanlines
    ctx.fillStyle = 'rgba(0,243,255,0.06)';
    for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    ctx.strokeStyle = 'rgba(0,243,255,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.fillStyle = '#00f3ff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('CYBER-FM  104.7', 14, 24);
    ctx.fillStyle = '#39ff14';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('STEREO · DOLBY', 152, 23);
    // Scale ticks
    ctx.strokeStyle = 'rgba(255,225,77,0.75)';
    for (let i = 0; i <= 18; i++) {
        const tx = 14 + i * 12.6;
        ctx.beginPath();
        ctx.moveTo(tx, 34);
        ctx.lineTo(tx, i % 3 === 0 ? 46 : 41);
        ctx.stroke();
    }
    // Tuning needle
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(118, 31, 3, 18);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('88   92   96  100  104  108 MHz', 14, 62);
    ctx.fillStyle = '#ff4fd8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('DECK A: LOADED   B: READY', 14, 82);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

/* Custom futuristic dark cyber-wood Boombox Table matching CoffeeTable_01 EXACT bounds
   (W = 1.54m, topY = 0.525m, D = 0.9728m) so boombox & embedded screen sit flush. */
function buildCyberCoffeeTable() {
    const root = new THREE.Group();
    root.name = 'CoffeeTable_01';

    const woodTex = createCyberWoodTexture('#241712', 'rgba(10,5,2,0.48)', 6);
    const woodMat = new THREE.MeshStandardMaterial({
        map: woodTex, roughness: 0.34, metalness: 0.08, envMapIntensity: 0.85
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
        map: woodTex, color: 0xbda89a, roughness: 0.42, metalness: 0.06, envMapIntensity: 0.7
    });
    const titanium = mat.metal(0x1f2636, 0.24);
    const brushedChrome = mat.metal(0xaeb8c8, 0.18);
    const rubberFoot = mat.plastic(0x0c0e14, 0.85);
    const smokedGlass = new THREE.MeshStandardMaterial({
        color: 0x07101c, roughness: 0.08, metalness: 0.28,
        transparent: true, opacity: 0.86, envMapIntensity: 1.2
    });

    const W = 1.54, D = 0.97, TOP_Y = 0.525;
    const SLAB_H = 0.044;

    // Main dark cyber-wood tabletop slab (top face exactly at y = 0.525)
    box(W, SLAB_H, D, woodMat, 0, TOP_Y - SLAB_H / 2, 0, root);
    // Lower beveled apron collar under the tabletop
    box(W - 0.06, 0.022, D - 0.06, titanium, 0, TOP_Y - SLAB_H - 0.011, 0, root);

    // Metallic brushed-titanium edge trim rails around all 4 sides
    const railH = 0.016, railT = 0.010;
    box(W + 0.008, railH, railT, brushedChrome, 0, TOP_Y - SLAB_H / 2,  D / 2 + 0.002, root);
    box(W + 0.008, railH, railT, brushedChrome, 0, TOP_Y - SLAB_H / 2, -D / 2 - 0.002, root);
    box(railT, railH, D + 0.008, brushedChrome,  W / 2 + 0.002, TOP_Y - SLAB_H / 2, 0, root);
    box(railT, railH, D + 0.008, brushedChrome, -W / 2 - 0.002, TOP_Y - SLAB_H / 2, 0, root);

    // Corner armored bracket caps + tiny hex bolt rivets
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            box(0.056, SLAB_H + 0.004, 0.056, titanium, sx * (W / 2 - 0.026), TOP_Y - SLAB_H / 2, sz * (D / 2 - 0.026), root);
            const bolt = cyl(0.007, 0.007, 0.005, 6, brushedChrome, sx * (W / 2 - 0.024), TOP_Y + 0.001, sz * (D / 2 - 0.024), root);
            bolt.castShadow = false;
        }
    }

    // Subtle recessed cyan/pink cyber-neon under-lip halo strips
    const ledF = box(W - 0.14, 0.006, 0.008, mat.emissive(NEON.cyan, 1.45), 0, TOP_Y - SLAB_H - 0.023,  D / 2 - 0.036, root);
    const ledB = box(W - 0.14, 0.006, 0.008, mat.emissive(NEON.cyan, 1.45), 0, TOP_Y - SLAB_H - 0.023, -D / 2 + 0.036, root);
    const ledL = box(0.008, 0.006, D - 0.14, mat.emissive(NEON.pink, 1.35), -W / 2 + 0.036, TOP_Y - SLAB_H - 0.023, 0, root);
    const ledR = box(0.008, 0.006, D - 0.14, mat.emissive(NEON.pink, 1.35),  W / 2 - 0.036, TOP_Y - SLAB_H - 0.023, 0, root);
    [ledF, ledB, ledL, ledR].forEach(l => { l.castShadow = false; });

    // Sculpted architectural sled legs (dark cyber-wood outer pillars + matte-steel inner frames)
    const legH = TOP_Y - SLAB_H - 0.022;
    for (const sx of [-1, 1]) {
        const lx = sx * 0.61;
        // Front & rear tapered dark wood columns
        for (const sz of [-1, 1]) {
            const lz = sz * 0.34;
            box(0.068, legH, 0.072, darkWoodMat, lx, legH / 2 + 0.012, lz, root);
            // Outer metallic spine accent bar
            box(0.012, legH - 0.04, 0.028, brushedChrome, lx + sx * 0.035, legH / 2 + 0.012, lz, root);
            // Floor isolation glide seated at y = 0
            const foot = cyl(0.028, 0.032, 0.014, 12, rubberFoot, lx, 0.007, lz, root);
            foot.castShadow = false;
        }
        // Horizontal lower sled runner tying front & rear legs together
        box(0.056, 0.032, 0.72, titanium, lx, 0.046, 0, root);
        // Upper cross-brace under tabletop
        box(0.046, 0.028, 0.68, titanium, lx, legH - 0.01, 0, root);
    }

    // Floating lower slatted cyber-wood storage shelf with smoked-glass center inlay
    const shelfY = 0.165;
    box(1.18, 0.022, 0.64, darkWoodMat, 0, shelfY, 0, root);
    box(0.92, 0.008, 0.42, smokedGlass, 0, shelfY + 0.013, 0, root).castShadow = false;
    // Brushed metal trim bars flanking the glass inlay
    box(1.18, 0.012, 0.012, brushedChrome, 0, shelfY,  0.322, root);
    box(1.18, 0.012, 0.012, brushedChrome, 0, shelfY, -0.322, root);
    // Subtle soft cyan strip under the shelf
    const shelfLed = box(0.98, 0.005, 0.008, mat.emissive(NEON.cyan, 1.05), 0, shelfY - 0.013, 0.27, root);
    shelfLed.castShadow = false;

    crib3d.ticks.push(function (t) {
        const pulse = 1.25 + Math.sin(t * 1.15) * 0.28;
        ledF.material.emissiveIntensity = pulse;
        ledB.material.emissiveIntensity = pulse;
    });

    return root;
}

/* Custom futuristic wooden TV & GameCube cabinet matching modern_wooden_cabinet EXACT bounds
   (W = 2.44m, topY = 0.6802m, D = 0.6844m). TV & GameCube sit untouched at exact height! */
function buildCyberTvCabinet() {
    const root = new THREE.Group();
    root.name = 'modern_wooden_cabinet';

    // Rotate ONLY the cabinet geometry 180° inside the preserved root footprint
    // so the fluted doors, pulls, and stocked open media bays face outward to the room.
    const inner = new THREE.Group();
    inner.rotation.y = Math.PI;
    root.add(inner);

    const woodTex = createCyberWoodTexture('#2b1c14', 'rgba(12,6,3,0.44)', 8);
    const woodMat = new THREE.MeshStandardMaterial({
        map: woodTex, roughness: 0.36, metalness: 0.06, envMapIntensity: 0.85
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
        map: woodTex, color: 0xb29886, roughness: 0.44, metalness: 0.05, envMapIntensity: 0.65
    });
    const gunmetal = mat.metal(0x1a202c, 0.26);
    const matteBlk = mat.plastic(0x14171e, 0.62);
    const satinSlate = mat.metal(0x283244, 0.34);
    const champagne = mat.metal(0xc2b296, 0.24);
    const backVent = mat.plastic(0x0b0e14, 0.78);
    const cyanLedMat = mat.emissive(NEON.cyan, 1.15);
    const amberLedMat = mat.emissive(0xffaa33, 1.1);
    const greenLedMat = mat.emissive(0x38e58c, 1.05);

    // Helper: crisp procedural game case spine texture (title band, logo dot, stripe)
    const makeSpineTex = (bgHex, accentHex, title) => {
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 384;
        const cx = cv.getContext('2d');
        cx.fillStyle = bgHex; cx.fillRect(0, 0, 64, 384);
        cx.fillStyle = 'rgba(0,0,0,0.22)'; cx.fillRect(0, 0, 10, 384); cx.fillRect(54, 0, 10, 384);
        cx.fillStyle = '#0f172a'; cx.fillRect(0, 0, 64, 52);
        cx.fillStyle = '#f8fafc'; cx.font = 'bold 16px sans-serif'; cx.textAlign = 'center';
        cx.fillText('GC', 32, 32);
        cx.fillStyle = accentHex; cx.fillRect(0, 52, 64, 8);
        cx.save(); cx.translate(32, 200); cx.rotate(-Math.PI / 2);
        cx.fillStyle = '#f8fafc'; cx.font = 'bold 20px monospace'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillText(title, 0, 0);
        cx.restore();
        cx.fillStyle = accentHex; cx.beginPath(); cx.arc(32, 344, 11, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,0.65)'; cx.fillRect(14, 362, 36, 6);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        return t;
    };

    // Helper: network switch labeled front faceplate CanvasTexture
    const makeSwitchFaceTex = () => {
        const cv = document.createElement('canvas'); cv.width = 512; cv.height = 84;
        const cx = cv.getContext('2d');
        cx.fillStyle = '#0c111a'; cx.fillRect(0, 0, 512, 84);
        cx.fillStyle = '#1e293b'; cx.fillRect(4, 4, 504, 76);
        cx.fillStyle = '#090d14'; cx.fillRect(10, 10, 492, 64);
        cx.fillStyle = '#94a3b8'; cx.font = 'bold 11px monospace'; cx.textAlign = 'center';
        for (let i = 0; i < 6; i++) {
            const x = 36 + i * 62;
            cx.fillStyle = '#cbd5e1'; cx.fillText(String(i + 1), x + 18, 22);
            // Metallic RJ45 shield frame
            cx.fillStyle = '#475569'; cx.fillRect(x, 30, 36, 28);
            cx.fillStyle = '#05080d'; cx.fillRect(x + 4, 34, 28, 20);
            cx.fillStyle = '#eab308';
            for (let p = 0; p < 4; p++) cx.fillRect(x + 8 + p * 6, 35, 2, 7);
        }
        cx.fillStyle = '#38bdf8'; cx.font = 'bold 13px monospace'; cx.textAlign = 'right';
        cx.fillText('SW-6G PRO', 490, 26);
        cx.fillStyle = '#64748b'; cx.font = '10px monospace'; cx.fillText('PWR  LINK', 490, 62);
        const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        return t;
    };

    const W = 2.44, D = 0.684, TOP_Y = 0.6802;
    const PLINTH_H = 0.095;
    const TOP_H = 0.042;
    const BODY_H = TOP_Y - PLINTH_H - TOP_H; // 0.5432
    const BODY_Y = PLINTH_H + BODY_H / 2;
    const LOWER_Y = PLINTH_H + 0.026; // 0.1210 (top face of carcass floor)
    const SHELF_Y = BODY_Y - 0.02;    // 0.3466 (center of mid shelf, thickness 0.020)
    const UPPER_Y = SHELF_Y + 0.010;  // 0.3566 (top face of mid shelf)

    // Thick chamfered wooden top slab (exact top face y = 0.6802)
    box(W, TOP_H, D, woodMat, 0, TOP_Y - TOP_H / 2, 0, inner);
    box(W - 0.02, 0.008, 0.008, champagne, 0, TOP_Y - TOP_H / 2, D / 2 + 0.002, inner);
    box(W - 0.08, 0.016, 0.012, gunmetal, 0, TOP_Y - TOP_H - 0.006, -D / 2 + 0.008, inner);

    // Main carcass shell (top, bottom, back, outer sides, vertical dividers)
    const carD = D - 0.036;
    box(W - 0.04, 0.026, carD, darkWoodMat, 0, PLINTH_H + 0.013, -0.006, inner);
    box(W - 0.04, 0.022, carD, darkWoodMat, 0, TOP_Y - TOP_H - 0.011, -0.006, inner);
    box(W - 0.04, BODY_H, 0.024, backVent, 0, BODY_Y, -carD / 2 + 0.006, inner);
    for (const bx of [-1.18, -0.56, 0.0, 0.56, 1.18]) {
        const thick = Math.abs(bx) > 1.0 ? 0.036 : 0.022;
        box(thick, BODY_H, carD - 0.02, darkWoodMat, bx, BODY_Y, -0.004, inner);
    }

    // Center 2 open media bays: horizontal shelves + rear vent grilles + subtle cyan LED accent
    for (const cx of [-0.28, 0.28]) {
        box(0.54, 0.020, carD - 0.07, gunmetal, cx, SHELF_Y, -0.01, inner);
        for (let v = 0; v < 4; v++) {
            box(0.32, 0.008, 0.006, satinSlate, cx, BODY_Y + 0.12 - v * 0.024, -carD / 2 + 0.022, inner).castShadow = false;
        }
        box(0.46, 0.005, 0.006, cyanLedMat, cx, TOP_Y - TOP_H - 0.025, carD / 2 - 0.045, inner).castShadow = false;
    }

    // Helper: viewer-facing pro controller pitched FORWARD ~62° on an angled charging cradle
    const addDockedController = (px, py, pz, yaw, bodyColor, accentMat) => {
        const cg = new THREE.Group();
        cg.position.set(px, py, pz);
        cg.rotation.y = yaw;
        inner.add(cg);
        const bodyMat = mat.plastic(bodyColor, 0.34);
        // Low weighted charging base + rear spine support + subtle glowing charge LED
        box(0.106, 0.012, 0.082, gunmetal, 0, 0.006, 0, cg).castShadow = false;
        box(0.042, 0.004, 0.004, accentMat, 0, 0.009, 0.041, cg).castShadow = false;
        box(0.024, 0.046, 0.010, satinSlate, 0, 0.032, -0.022, cg).castShadow = false;
        // Controller pitched FORWARD (+1.08 rad around X) so face, sticks, D-pad & buttons face outward (+Z)
        const pad = new THREE.Group();
        pad.position.set(0, 0.056, 0.004);
        pad.rotation.x = 1.08;
        cg.add(pad);
        box(0.114, 0.022, 0.056, bodyMat, 0, 0, 0, pad).castShadow = false;
        // Contoured angled side grips
        const gl = box(0.026, 0.019, 0.048, bodyMat, -0.048, -0.008, 0.020, pad);
        gl.rotation.y = 0.28; gl.castShadow = false;
        const gr = box(0.026, 0.019, 0.048, bodyMat, 0.048, -0.008, 0.020, pad);
        gr.rotation.y = -0.28; gr.castShadow = false;
        // Raised thumbsticks + caps + D-pad + colored ABXY buttons + subtle center guide LED
        cyl(0.0085, 0.0095, 0.012, 10, satinSlate, -0.028, 0.014, -0.008, pad).castShadow = false;
        cyl(0.010, 0.010, 0.003, 10, matteBlk, -0.028, 0.020, -0.008, pad).castShadow = false;
        cyl(0.0085, 0.0095, 0.012, 10, satinSlate, 0.018, 0.014, 0.010, pad).castShadow = false;
        cyl(0.010, 0.010, 0.003, 10, matteBlk, 0.018, 0.020, 0.010, pad).castShadow = false;
        box(0.018, 0.005, 0.005, champagne, -0.018, 0.012, 0.012, pad).castShadow = false;
        box(0.005, 0.005, 0.018, champagne, -0.018, 0.012, 0.012, pad).castShadow = false;
        cyl(0.0042, 0.0042, 0.005, 8, accentMat, 0.032, 0.012, -0.010, pad).castShadow = false;
        cyl(0.0042, 0.0042, 0.005, 8, amberLedMat, 0.040, 0.012, -0.002, pad).castShadow = false;
        cyl(0.0042, 0.0042, 0.005, 8, greenLedMat, 0.024, 0.012, -0.002, pad).castShadow = false;
        cyl(0.0042, 0.0042, 0.005, 8, mat.emissive(0xff4da6, 1.0), 0.032, 0.012, 0.006, pad).castShadow = false;
        box(0.012, 0.004, 0.006, accentMat, 0, 0.012, -0.014, pad).castShadow = false;
    };

    // 1. LEFT UPPER BAY (inner X: -0.549..-0.011, Y: UPPER_Y) — generous gaps, zero touching!
    // Left: viewer-facing docked pro controller (-0.455)
    addDockedController(-0.455, UPPER_Y, 0.115, 0.16, 0x1b2029, cyanLedMat);

    // Center: refined retro handheld on compact cradle (-0.295) — 61mm clear of controller, 58mm clear of mini console!
    const hh = new THREE.Group();
    hh.position.set(-0.295, UPPER_Y, 0.115);
    hh.rotation.y = 0.08;
    inner.add(hh);
    box(0.066, 0.011, 0.048, gunmetal, 0, 0.0055, 0, hh).castShadow = false;
    const hhBody = new THREE.Group();
    hhBody.position.set(0, 0.052, -0.004);
    hhBody.rotation.x = -0.18;
    hh.add(hhBody);
    box(0.056, 0.090, 0.016, mat.plastic(0xcbd5e1, 0.36), 0, 0, 0, hhBody).castShadow = false;
    box(0.048, 0.040, 0.003, mat.plastic(0x1f2937, 0.38), 0, 0.018, 0.008, hhBody).castShadow = false;
    const hhCv = document.createElement('canvas'); hhCv.width = 96; hhCv.height = 80;
    const hhx = hhCv.getContext('2d');
    hhx.fillStyle = '#0d9488'; hhx.fillRect(0, 0, 96, 80);
    hhx.fillStyle = '#5eead4'; hhx.fillRect(10, 14, 76, 8);
    hhx.fillStyle = '#ccfbf1'; hhx.fillRect(22, 34, 52, 24);
    hhx.fillStyle = '#115e59'; hhx.fillRect(30, 42, 14, 14);
    const hhTex = new THREE.CanvasTexture(hhCv); hhTex.colorSpace = THREE.SRGBColorSpace;
    const hhScr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.040, 0.032),
        new THREE.MeshStandardMaterial({ map: hhTex, emissiveMap: hhTex, emissive: 0xffffff, emissiveIntensity: 0.65, roughness: 0.25 })
    );
    hhScr.position.set(0, 0.018, 0.010); hhBody.add(hhScr);
    box(0.012, 0.004, 0.004, matteBlk, -0.014, -0.020, 0.009, hhBody).castShadow = false;
    box(0.004, 0.012, 0.004, matteBlk, -0.014, -0.020, 0.009, hhBody).castShadow = false;
    cyl(0.0042, 0.0042, 0.004, 8, mat.plastic(0x9f1239, 0.4), 0.015, -0.016, 0.009, hhBody).rotation.x = Math.PI / 2;
    cyl(0.0042, 0.0042, 0.004, 8, mat.plastic(0x9f1239, 0.4), 0.008, -0.024, 0.009, hhBody).rotation.x = Math.PI / 2;

    // Right: compact 4-bay Cyber NAS / Home-Lab Mini Server (-0.125) with OLED status readout
    const nas = new THREE.Group();
    nas.position.set(-0.125, UPPER_Y, 0.080);
    nas.rotation.y = -0.06;
    inner.add(nas);
    // Rubber leveling feet
    for (const fx of [-0.058, 0.058]) {
        for (const fz of [-0.050, 0.050]) {
            cyl(0.008, 0.009, 0.006, 8, matteBlk, fx, 0.003, fz, nas).castShadow = false;
        }
    }
    // Brushed gunmetal aluminum enclosure + chamfered top lid
    box(0.148, 0.124, 0.132, gunmetal, 0, 0.068, 0, nas).castShadow = false;
    box(0.152, 0.008, 0.136, satinSlate, 0, 0.132, 0, nas).castShadow = false;
    // Recessed dark front bezel face
    box(0.134, 0.110, 0.006, backVent, 0, 0.068, 0.065, nas).castShadow = false;
    // Tiny backlit OLED status readout ("NAS 24TB · 32°C")
    const nasCv = document.createElement('canvas'); nasCv.width = 256; nasCv.height = 48;
    const nax = nasCv.getContext('2d');
    nax.fillStyle = '#04101c'; nax.fillRect(0, 0, 256, 48);
    nax.strokeStyle = 'rgba(0,229,255,0.6)'; nax.lineWidth = 3; nax.strokeRect(2, 2, 252, 44);
    nax.fillStyle = '#67f3ff'; nax.font = 'bold 22px monospace'; nax.textAlign = 'center'; nax.textBaseline = 'middle';
    nax.fillText('NAS 24TB · 32°C', 128, 25);
    const nasTex = new THREE.CanvasTexture(nasCv); nasTex.colorSpace = THREE.SRGBColorSpace;
    const nasOled = new THREE.Mesh(
        new THREE.PlaneGeometry(0.118, 0.021),
        new THREE.MeshBasicMaterial({ map: nasTex })
    );
    nasOled.position.set(0, 0.110, 0.069); nas.add(nasOled);
    // 4 vertical hot-swap drive bays + dark latch handles + subtle cyan/green LEDs
    for (let b = 0; b < 4; b++) {
        const bx = -0.0465 + b * 0.031;
        box(0.026, 0.072, 0.006, satinSlate, bx, 0.056, 0.067, nas).castShadow = false;
        box(0.018, 0.008, 0.006, matteBlk, bx, 0.030, 0.071, nas).castShadow = false;
        box(0.005, 0.004, 0.004, (b % 2 === 0) ? cyanLedMat : greenLedMat, bx - 0.007, 0.084, 0.071, nas).castShadow = false;
    }

    // 2. RIGHT UPPER BAY (inner X: +0.011..+0.549, Y: UPPER_Y)
    // Detailed LED-lit 6-port network switch / router (+0.195) with labeled faceplate & hinged antennas
    const sw = new THREE.Group();
    sw.position.set(0.195, UPPER_Y, 0.060);
    inner.add(sw);
    box(0.285, 0.046, 0.145, gunmetal, 0, 0.023, 0, sw).castShadow = false;
    // Chamfered top plate & side ventilation slots
    box(0.289, 0.005, 0.149, satinSlate, 0, 0.046, 0, sw).castShadow = false;
    const swFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.275, 0.040),
        new THREE.MeshBasicMaterial({ map: makeSwitchFaceTex() })
    );
    swFace.position.set(0, 0.023, 0.0732); sw.add(swFace);
    // Tiny glowing status LEDs aligned above ports
    for (let p = 0; p < 6; p++) {
        const ledM = (p % 3 === 0) ? greenLedMat : (p % 3 === 1 ? cyanLedMat : amberLedMat);
        box(0.006, 0.0035, 0.004, ledM, -0.104 + p * 0.032, 0.034, 0.074, sw).castShadow = false;
    }
    box(0.009, 0.004, 0.004, cyanLedMat, 0.108, 0.016, 0.074, sw).castShadow = false;
    box(0.009, 0.004, 0.004, greenLedMat, 0.122, 0.016, 0.074, sw).castShadow = false;
    // Dual hinged rear antennas with collar knuckles
    for (const ax of [-0.105, 0.105]) {
        cyl(0.008, 0.009, 0.014, 8, satinSlate, ax, 0.046, -0.052, sw).castShadow = false;
        const ant = cyl(0.004, 0.0055, 0.118, 8, matteBlk, ax, 0.102, -0.052, sw);
        ant.rotation.z = ax < 0 ? 0.14 : -0.14; ant.castShadow = false;
    }

    // 4 Upright GameCube Cases (+0.415..+0.487) — 4 distinct classics NOT on the table counter!
    // (Counter already has: Melee, Sunshine, Metroid Prime, Mario Kart DD!!, Wind Waker)
    const spineSpecs = [
        { bg: '#0f766e', acc: '#5eead4', title: 'LUIGI MANS.' },
        { bg: '#b45309', acc: '#fde047', title: 'PAPER MARIO' },
        { bg: '#1e3a8a', acc: '#38bdf8', title: 'F-ZERO GX'   },
        { bg: '#166534', acc: '#f472b6', title: 'PIKMIN 2'    }
    ];
    for (let i = 0; i < 4; i++) {
        const cx = 0.415 + i * 0.024;
        const sp = spineSpecs[i];
        box(0.018, 0.165, 0.125, mat.plastic(new THREE.Color(sp.bg).getHex(), 0.36), cx, UPPER_Y + 0.0825, 0.085, inner).castShadow = false;
        const spMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(0.0175, 0.162),
            new THREE.MeshBasicMaterial({ map: makeSpineTex(sp.bg, sp.acc, sp.title) })
        );
        spMesh.position.set(cx, UPPER_Y + 0.0825, 0.1482);
        inner.add(spMesh);
    }

    // 3. LEFT LOWER BAY (inner X: -0.549..-0.011, Y: LOWER_Y)
    // Cyber-pro over-ear gaming headset on weighted stand (-0.430) — total height ~0.188m < 0.215m
    const hs = new THREE.Group();
    hs.position.set(-0.430, LOWER_Y, 0.105);
    hs.rotation.y = 0.24;
    inner.add(hs);
    cyl(0.052, 0.058, 0.014, 14, gunmetal, 0, 0.007, 0, hs).castShadow = false;
    cyl(0.044, 0.044, 0.004, 14, cyanLedMat, 0, 0.015, 0, hs).castShadow = false;
    cyl(0.008, 0.010, 0.160, 10, satinSlate, 0, 0.092, -0.010, hs).castShadow = false;
    box(0.054, 0.012, 0.028, champagne, 0, 0.172, -0.006, hs).castShadow = false;
    box(0.098, 0.016, 0.024, matteBlk, 0, 0.180, -0.002, hs).castShadow = false;
    for (const sx of [-1, 1]) {
        box(0.012, 0.072, 0.018, satinSlate, sx * 0.050, 0.142, -0.002, hs).castShadow = false;
        const cup = cyl(0.032, 0.032, 0.026, 14, matteBlk, sx * 0.046, 0.100, -0.002, hs);
        cup.rotation.z = Math.PI / 2; cup.castShadow = false;
        const cush = cyl(0.033, 0.033, 0.010, 14, mat.plastic(0x272c36, 0.72), sx * 0.032, 0.100, -0.002, hs);
        cush.rotation.z = Math.PI / 2; cush.castShadow = false;
        const trim = cyl(0.022, 0.022, 0.005, 14, cyanLedMat, sx * 0.060, 0.100, -0.002, hs);
        trim.rotation.z = Math.PI / 2; trim.castShadow = false;
    }

    // Cyber MIDI Beat-Pad / Stream Macro Deck (-0.165) — 4x4 glowing silicone pads, 4 knobs & OLED strip
    const mpc = new THREE.Group();
    mpc.position.set(-0.165, LOWER_Y, 0.105);
    inner.add(mpc);
    // Low rubber feet
    for (const fx of [-0.078, 0.078]) {
        for (const fz of [-0.056, 0.056]) {
            cyl(0.009, 0.010, 0.007, 8, matteBlk, fx, 0.0035, fz, mpc).castShadow = false;
        }
    }
    // Slight ergonomic wedge tilted toward the viewer
    const mBody = new THREE.Group();
    mBody.position.set(0, 0.032, 0);
    mBody.rotation.x = 0.24;
    mpc.add(mBody);
    box(0.188, 0.024, 0.146, gunmetal, 0, 0, 0, mBody).castShadow = false;
    box(0.178, 0.004, 0.136, backVent, 0, 0.013, 0, mBody).castShadow = false;
    // Tiny top OLED strip ("BPM 128 · LIVE")
    const mpCv = document.createElement('canvas'); mpCv.width = 256; mpCv.height = 48;
    const mpx = mpCv.getContext('2d');
    mpx.fillStyle = '#030812'; mpx.fillRect(0, 0, 256, 48);
    mpx.fillStyle = '#38bdf8'; mpx.font = 'bold 24px monospace'; mpx.textAlign = 'center'; mpx.textBaseline = 'middle';
    mpx.fillText('BPM 128 · LIVE', 128, 25);
    const mpTex = new THREE.CanvasTexture(mpCv); mpTex.colorSpace = THREE.SRGBColorSpace;
    const mpOled = new THREE.Mesh(
        new THREE.PlaneGeometry(0.074, 0.018),
        new THREE.MeshBasicMaterial({ map: mpTex })
    );
    mpOled.rotation.x = -Math.PI / 2;
    mpOled.position.set(-0.044, 0.016, -0.048); mBody.add(mpOled);
    // 4 machined silver rotary knobs along top right
    for (let k = 0; k < 4; k++) {
        const kx = 0.014 + k * 0.022;
        cyl(0.0075, 0.0085, 0.014, 12, champagne, kx, 0.021, -0.048, mBody).castShadow = false;
        box(0.002, 0.004, 0.006, matteBlk, kx, 0.027, -0.052, mBody).castShadow = false;
    }
    // 4x4 glowing silicone trigger pads (cyan / magenta / amber / emerald)
    const padMats = [
        mat.emissive(NEON.cyan, 1.05),
        mat.emissive(0xff2da6, 1.0),
        mat.emissive(0xffaa33, 0.95),
        mat.emissive(0x38e58c, 0.95)
    ];
    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            const px = -0.062 + c * 0.041;
            const pz = -0.014 + r * 0.024;
            box(0.032, 0.008, 0.018, padMats[(r + c) % 4], px, 0.018, pz, mBody).castShadow = false;
        }
    }

    // 4. RIGHT LOWER BAY (inner X: +0.011..+0.549, Y: LOWER_Y)
    // Mini media PC / set-top box (+0.180) with rubber feet, chamfered vents, recessed power button & LED strip
    const stb = new THREE.Group();
    stb.position.set(0.180, LOWER_Y, 0.085);
    inner.add(stb);
    for (const fx of [-0.105, 0.105]) {
        for (const fz of [-0.078, 0.078]) {
            cyl(0.012, 0.014, 0.008, 8, matteBlk, fx, 0.004, fz, stb).castShadow = false;
        }
    }
    box(0.260, 0.058, 0.198, gunmetal, 0, 0.037, 0, stb).castShadow = false;
    box(0.246, 0.042, 0.008, backVent, 0, 0.037, 0.098, stb).castShadow = false;
    box(0.140, 0.0045, 0.004, cyanLedMat, -0.042, 0.026, 0.102, stb).castShadow = false;
    cyl(0.007, 0.007, 0.004, 12, satinSlate, 0.098, 0.028, 0.101, stb).rotation.x = Math.PI / 2;
    cyl(0.0035, 0.0035, 0.005, 10, greenLedMat, 0.098, 0.028, 0.102, stb).rotation.x = Math.PI / 2;
    for (let s = 0; s < 5; s++) {
        box(0.030, 0.004, 0.004, satinSlate, 0.058 + (s % 2) * 0.038, 0.048 - Math.floor(s / 2) * 0.0075, 0.102, stb).castShadow = false;
    }
    // Second viewer-facing docked retro controller seated cleanly on top of the media PC (y = 0.066)
    addDockedController(0.180, LOWER_Y + 0.066, 0.092, -0.10, 0x2d3345, amberLedMat);

    // Matte charcoal accessory / cable organizer box (+0.435) — overhanging lid, trim seam & champagne pull
    const acc = new THREE.Group();
    acc.position.set(0.435, LOWER_Y, 0.105);
    inner.add(acc);
    box(0.142, 0.088, 0.152, matteBlk, 0, 0.044, 0, acc).castShadow = false;
    box(0.150, 0.018, 0.160, satinSlate, 0, 0.086, 0, acc).castShadow = false;
    box(0.146, 0.003, 0.003, champagne, 0, 0.078, 0.080, acc).castShadow = false;
    box(0.044, 0.009, 0.009, champagne, 0, 0.048, 0.079, acc).castShadow = false;

    // Outer 2 closed fluted-slat cyber-wood cabinet doors + brushed titanium handles
    for (const sx of [-1, 1]) {
        const dx = sx * 0.87;
        const doorZ = carD / 2 - 0.018;
        box(0.59, BODY_H - 0.044, 0.022, woodMat, dx, BODY_Y, doorZ, inner);
        for (let s = -5; s <= 5; s++) {
            box(0.016, BODY_H - 0.068, 0.009, darkWoodMat, dx + s * 0.048, BODY_Y, doorZ + 0.013, inner).castShadow = false;
        }
        const hx = dx - sx * 0.22;
        box(0.012, 0.145, 0.012, champagne, hx, BODY_Y + 0.02, doorZ + 0.032, inner);
        box(0.010, 0.012, 0.022, gunmetal, hx, BODY_Y + 0.075, doorZ + 0.020, inner);
        box(0.010, 0.012, 0.022, gunmetal, hx, BODY_Y - 0.035, doorZ + 0.020, inner);
    }

    // Recessed architectural steel plinth + angled corner feet seated cleanly at y = 0
    box(W - 0.18, 0.036, carD - 0.12, gunmetal, 0, PLINTH_H - 0.018, -0.01, inner);
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            const fx = sx * (W / 2 - 0.16);
            const fz = sz * (carD / 2 - 0.09);
            cyl(0.022, 0.016, 0.062, 10, gunmetal, fx, 0.031, fz, inner).castShadow = false;
            cyl(0.024, 0.024, 0.010, 10, champagne, fx, 0.056, fz, inner).castShadow = false;
        }
    }
    cyl(0.020, 0.016, 0.062, 10, gunmetal, 0, 0.031, 0, inner).castShadow = false;
    box(W - 0.42, 0.006, 0.010, mat.emissive(NEON.cyan, 1.05), 0, PLINTH_H - 0.038, carD / 2 - 0.08, inner).castShadow = false;

    return root;
}

function buildLoungeDisplay() {
    // Shared table-aligned root matching CoffeeTable_01 (-0.70, 0.525, 5.75, rotY 0)
    const tbl = group('loungeTableTop', -0.70, 0.525, 5.75);
    tbl.rotation.y = 0;

    // --- A. Upgraded Flush Cyber Smart Lounge Screen (right half of tabletop, local x = +0.34) ---
    const scr = new THREE.Group();
    scr.name = 'loungeDisplay';
    scr.position.set(0.34, 0.001, 0.0);
    tbl.add(scr);

    const bezelMat = mat.metal(0x101624, 0.22);
    const chromeTrim = mat.metal(0xb8c5d8, 0.16);

    // Multi-tier flush obsidian & titanium bezel recessed cleanly onto tabletop
    box(0.62, 0.010, 0.46, bezelMat, 0, 0.005, 0, scr).castShadow = false;
    box(0.585, 0.012, 0.425, mat.plastic(0x060a14, 0.25), 0, 0.006, 0, scr).castShadow = false;

    // Corner metallic L-brackets accenting the embedded display
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            box(0.055, 0.014, 0.012, chromeTrim, sx * 0.285, 0.007, sz * 0.228, scr).castShadow = false;
            box(0.012, 0.014, 0.055, chromeTrim, sx * 0.308, 0.007, sz * 0.206, scr).castShadow = false;
        }
    }

    // Glowing fiber-optic perimeter border (cyan top/bottom, magenta left/right)
    const rimF = box(0.59, 0.006, 0.008, mat.emissive(NEON.cyan, 1.9),  0, 0.012,  0.214, scr);
    const rimB = box(0.59, 0.006, 0.008, mat.emissive(NEON.cyan, 1.9),  0, 0.012, -0.214, scr);
    const rimL = box(0.008, 0.006, 0.43, mat.emissive(NEON.pink, 1.85), -0.294, 0.012, 0, scr);
    const rimR = box(0.008, 0.006, 0.43, mat.emissive(NEON.pink, 1.85),  0.294, 0.012, 0, scr);
    [rimF, rimB, rimL, rimR].forEach(r => { r.castShadow = false; });

    // High-DPI glass display plane (1024x768 live HUD CanvasTexture)
    const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.565, 0.405),
        mat.screen(0x040d1a, 0.95)
    );
    face.rotation.x = -Math.PI / 2;
    face.position.set(0, 0.0135, 0);
    face.castShadow = false;
    scr.add(face);
    buildLoungeTableFeed(face);

    // Subtle integrated Qi wireless charging pad beside the front lip of the screen
    const qiBase = cyl(0.056, 0.060, 0.007, 28, mat.metal(0x141b2b, 0.25), -0.02, 0.004, 0.305, scr);
    qiBase.castShadow = false;
    const padGlow = ring(0.048, 0.0045, 28, mat.emissive(NEON.lime, 1.8), -0.02, 0.0085, 0.305, scr);
    padGlow.rotation.x = Math.PI / 2; padGlow.castShadow = false;
    const padInner = ring(0.028, 0.003, 24, mat.emissive(NEON.cyan, 1.6), -0.02, 0.0088, 0.305, scr);
    padInner.rotation.x = Math.PI / 2; padInner.castShadow = false;

    crib3d.ticks.push(function (t) {
        padGlow.material.emissiveIntensity = 1.15 + Math.sin(t * 2.4) * 0.65;
        padInner.material.emissiveIntensity = 0.9 + Math.sin(t * 2.4 + 1.2) * 0.55;
        const p = 1.5 + Math.sin(t * 1.4) * 0.45;
        rimF.material.emissiveIntensity = p;
        rimB.material.emissiveIntensity = p;
    });
    interactive(scr, '\u{1F4A1} CYBER SMART LOUNGE TABLE // EQ · CLIMATE · RADAR',
                MODEL_ACTIONS.loungetable, NEON.cyan);

    // --- B. Hyper-Detailed Retro-Futuristic Cyber Boombox (left half of tabletop, local x = -0.40) ---
    const bb = new THREE.Group();
    bb.name = 'boombox';
    bb.position.set(-0.40, 0.001, -0.04);
    bb.rotation.y = 0;
    tbl.add(bb);

    const chassis = mat.metal(0x161a2b, 0.24);
    const sideArmor = mat.metal(0x23293e, 0.30);
    const chrome = mat.metal(0xdce6f5, 0.14);
    const darkTrim = mat.plastic(0x090c14, 0.58);
    const rubberCone = mat.plastic(0x0e121c, 0.72);
    const grillTex = createBoomboxGrillTexture();
    const grillMat = new THREE.MeshStandardMaterial({
        map: grillTex, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.9
    });
    const deckDisplayTex = createBoomboxDisplayTexture();

    // Rubber isolation feet seated cleanly at y = 0
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            const ft = cyl(0.016, 0.018, 0.010, 12, mat.plastic(0x090a0f, 0.9), sx * 0.20, 0.005, sz * 0.064, bb);
            ft.castShadow = false;
        }
    }

    // Main faceted gunmetal body + armored side cheeks
    box(0.50, 0.228, 0.175, chassis, 0, 0.124, 0, bb);
    for (const sx of [-1, 1]) {
        box(0.020, 0.236, 0.184, sideArmor, sx * 0.252, 0.124, 0, bb);
        // Side vent ribs
        for (let r = 0; r < 4; r++) {
            box(0.008, 0.012, 0.11, darkTrim, sx * 0.264, 0.08 + r * 0.028, 0, bb).castShadow = false;
        }
    }
    // Recessed front fascia plate
    box(0.478, 0.204, 0.012, darkTrim, 0, 0.124, 0.086, bb).castShadow = false;
    // Angled upper brushed control deck
    const deckTop = box(0.48, 0.022, 0.145, sideArmor, 0, 0.238, -0.006, bb);
    deckTop.rotation.x = 0.08;
    // Thin neon chassis trim lines (cyan bottom, magenta top)
    box(0.505, 0.009, 0.180, mat.emissive(NEON.cyan, 1.75), 0, 0.014, 0, bb).castShadow = false;
    box(0.505, 0.008, 0.180, mat.emissive(NEON.pink, 1.70), 0, 0.236, 0, bb).castShadow = false;

    // Perforated micro-mesh speaker grill bays left & right
    for (const sx of [-1, 1]) {
        box(0.160, 0.182, 0.008, grillMat, sx * 0.156, 0.122, 0.091, bb).castShadow = false;
    }

    // Twin multi-ring glowing Cyber Woofers + upper tweeters
    const wooferRings = [];
    for (const sx of [-1, 1]) {
        const wx = sx * 0.156;
        const accent = sx < 0 ? NEON.cyan : NEON.pink;
        // Machined aluminum outer bezel flange
        const flange = ring(0.072, 0.009, 32, chrome, wx, 0.112, 0.096, bb);
        flange.castShadow = false;
        // Rubber surround torus
        const surround = ring(0.062, 0.008, 28, rubberCone, wx, 0.112, 0.098, bb);
        surround.castShadow = false;
        // Recessed concave woofer cone
        const cone = cyl(0.056, 0.026, 0.018, 28, rubberCone, wx, 0.112, 0.090, bb);
        cone.rotation.x = Math.PI / 2; cone.castShadow = false;
        // Center glowing dome dust cap
        const cap = sph(0.021, 16, mat.emissive(accent, 1.85), wx, 0.112, 0.098, bb);
        cap.castShadow = false;
        // Concentric pulsing neon accent rings
        const rOuter = ring(0.068, 0.005, 32, mat.emissive(accent, 2.2), wx, 0.112, 0.100, bb);
        const rInner = ring(0.039, 0.0038, 24, mat.emissive(NEON.lime, 1.7), wx, 0.112, 0.100, bb);
        rOuter.castShadow = false; rInner.castShadow = false;
        wooferRings.push(rOuter, rInner);
        // 4 tiny chrome mounting screws around woofer bezel
        for (let i = 0; i < 4; i++) {
            const a = i * (Math.PI / 2) + Math.PI / 4;
            const sc = cyl(0.0035, 0.0035, 0.005, 6, chrome, wx + Math.cos(a) * 0.072, 0.112 + Math.sin(a) * 0.072, 0.098, bb);
            sc.rotation.x = Math.PI / 2; sc.castShadow = false;
        }
        // Upper mini tweeter horn
        const tx = wx - sx * 0.044;
        const twRing = ring(0.019, 0.004, 20, chrome, tx, 0.194, 0.097, bb);
        twRing.castShadow = false;
        const twDome = sph(0.010, 12, mat.emissive(NEON.cyan, 1.6), tx, 0.194, 0.098, bb);
        twDome.castShadow = false;
    }

    // Center backlit OLED Tuner / Stereo Display (high-res CanvasTexture)
    box(0.136, 0.056, 0.010, mat.metal(0x0c101a, 0.25), 0, 0.184, 0.093, bb).castShadow = false;
    const oledFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.124, 0.046),
        new THREE.MeshStandardMaterial({
            map: deckDisplayTex, emissiveMap: deckDisplayTex, emissive: 0xffffff,
            emissiveIntensity: 1.25, roughness: 0.14, metalness: 0.1
        })
    );
    oledFace.position.set(0, 0.184, 0.099);
    bb.add(oledFace);

    // Center Cassette Deck / 8-band 3D Neon EQ Visualizer window with dual spinning reels
    box(0.136, 0.096, 0.012, mat.plastic(0x050812, 0.22), 0, 0.098, 0.092, bb).castShadow = false;
    const reels = [];
    for (const rx of [-0.032, 0.032]) {
        const reel = cyl(0.018, 0.018, 0.006, 12, chrome, rx, 0.106, 0.098, bb);
        reel.rotation.x = Math.PI / 2; reel.castShadow = false;
        const hub = cyl(0.007, 0.007, 0.008, 6, darkTrim, rx, 0.106, 0.099, bb);
        hub.rotation.x = Math.PI / 2; hub.castShadow = false;
        reels.push(reel);
    }
    const eqBars3D = [];
    for (let i = 0; i < 8; i++) {
        const bCol = i % 3 === 0 ? NEON.cyan : (i % 3 === 1 ? NEON.pink : NEON.lime);
        const eb = box(0.010, 0.036, 0.005, mat.emissive(bCol, 2.0), -0.049 + i * 0.014, 0.068, 0.100, bb);
        eb.castShadow = false;
        eqBars3D.push(eb);
    }

    // 6 Machined Chrome Rotary Knobs + Indicator Dots along angled top control deck
    for (let i = 0; i < 6; i++) {
        const kx = -0.10 + i * 0.040;
        const collar = cyl(0.013, 0.014, 0.006, 16, darkTrim, kx, 0.246, 0.032, bb);
        const kn = cyl(0.011, 0.012, 0.018, 16, chrome, kx, 0.256, 0.032, bb);
        const dot = box(0.003, 0.003, 0.007, mat.emissive(NEON.cyan, 1.8), kx, 0.266, 0.037, bb);
        collar.castShadow = false; kn.castShadow = false; dot.castShadow = false;
    }
    // 6 Tactile Chrome Transport Buttons (PLAY / PAUSE / STOP / RW / FF / REC)
    for (let i = 0; i < 6; i++) {
        const btnMat = i === 5 ? mat.emissive(0xff2a55, 1.3) : chrome;
        const tb = box(0.016, 0.012, 0.018, btnMat, -0.055 + i * 0.022, 0.248, -0.016, bb);
        tb.castShadow = false;
    }

    // Sculpted chrome cyber carrying handle with ribbed dark grip + cyan underglow bar
    box(0.34, 0.018, 0.024, chrome, 0, 0.305, 0, bb);
    box(0.18, 0.023, 0.030, mat.plastic(0x10141f, 0.72), 0, 0.305, 0, bb);
    for (const s of [-1, 1]) {
        box(0.022, 0.068, 0.028, chrome, s * 0.16, 0.272, 0, bb);
        cyl(0.016, 0.018, 0.014, 12, sideArmor, s * 0.16, 0.242, 0, bb).castShadow = false;
    }
    box(0.30, 0.007, 0.009, mat.emissive(NEON.cyan, 2.2), 0, 0.293, 0, bb).castShadow = false;

    // Rear heatsink fins for 360-degree realism
    for (let h = 0; h < 9; h++) {
        box(0.010, 0.12, 0.014, sideArmor, -0.08 + h * 0.020, 0.11, -0.092, bb).castShadow = false;
    }

    // Twin angled telescoping chrome whip antennas with brass pivot mounts & glowing pink tips
    for (const s of [-1, 1]) {
        const pivot = cyl(0.010, 0.012, 0.016, 10, mat.metal(0xc8a468, 0.3), s * 0.20, 0.244, -0.066, bb);
        pivot.castShadow = false;
        const ant = cyl(0.0038, 0.006, 0.34, 10, chrome, s * 0.21, 0.365, -0.066, bb);
        ant.rotation.z = -s * 0.26; ant.castShadow = false;
        sph(0.010, 10, mat.emissive(NEON.pink, 2.2), s * 0.253, 0.525, -0.066, bb).castShadow = false;
    }

    crib3d.ticks.push(function (t) {
        for (let i = 0; i < wooferRings.length; i++) {
            wooferRings[i].material.emissiveIntensity = 1.55 + Math.sin(t * 5.2 + i * 1.4) * 0.72;
        }
        for (let i = 0; i < eqBars3D.length; i++) {
            const sc = 0.35 + Math.abs(Math.sin(t * 6.8 + i * 0.85)) * 1.05;
            eqBars3D[i].scale.y = sc;
        }
        for (let i = 0; i < reels.length; i++) {
            reels[i].rotation.y = t * 1.6;
        }
    });

    crib3d.objects.set('boombox', bb);
    interactive(bb, '\u{1F4FB} CYBER BOOMBOX // 2000s TECHNO, SYNTH & MP3 PLAYER',
                MODEL_ACTIONS.boombox, NEON.pink);
    return tbl;
}

/* High-res 1024x768 embedded Cyber Smart Lounge Table HUD surface (cached static layer, ~5Hz). */
function buildLoungeTableFeed(screenMesh) {
    const W = 1024, H = 768;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    screenMesh.material = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff,
        emissiveIntensity: 1.42, roughness: 0.08, metalness: 0.14, toneMapped: true
    });
    // Pre-render static backdrop, grid, header, panel borders & footer once
    const bgCv = document.createElement('canvas');
    bgCv.width = W; bgCv.height = H;
    const bctx = bgCv.getContext('2d');
    const bg = bctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#040a18'); bg.addColorStop(0.5, '#071026'); bg.addColorStop(1, '#040814');
    bctx.fillStyle = bg; bctx.fillRect(0, 0, W, H);
    bctx.strokeStyle = 'rgba(0,243,255,0.09)'; bctx.lineWidth = 1.5;
    for (let gx = 0; gx <= W; gx += 64) { bctx.beginPath(); bctx.moveTo(gx, 0); bctx.lineTo(gx, H); bctx.stroke(); }
    for (let gy = 0; gy <= H; gy += 48) { bctx.beginPath(); bctx.moveTo(0, gy); bctx.lineTo(W, gy); bctx.stroke(); }
    bctx.fillStyle = 'rgba(9, 26, 52, 0.92)'; bctx.fillRect(0, 0, W, 68);
    bctx.fillStyle = '#00f3ff'; bctx.fillRect(0, 68, W, 3);
    bctx.fillStyle = '#00f3ff'; bctx.font = 'bold 30px monospace'; bctx.fillText('CYBER LOUNGE OS v4.0', 28, 45);
    bctx.fillStyle = '#ffe14d'; bctx.font = 'bold 20px monospace'; bctx.fillText('SURFACE DECK', 435, 43);
    bctx.fillStyle = 'rgba(57,255,20,0.16)'; bctx.fillRect(808, 18, 188, 34);
    bctx.strokeStyle = '#39ff14'; bctx.lineWidth = 2; bctx.strokeRect(808, 18, 188, 34);
    bctx.fillStyle = '#39ff14'; bctx.font = 'bold 21px monospace'; bctx.fillText('● ONLINE', 834, 43);
    bctx.fillStyle = 'rgba(4, 14, 30, 0.72)'; bctx.fillRect(28, 96, 560, 444);
    bctx.strokeStyle = 'rgba(0,243,255,0.45)'; bctx.lineWidth = 2; bctx.strokeRect(28, 96, 560, 444);
    bctx.fillStyle = '#9fd8ff'; bctx.font = 'bold 20px monospace'; bctx.fillText('SPECTRUM ANALYZER // 24-BAND STEREO', 48, 130);
    bctx.fillStyle = '#6b94b8'; bctx.font = 'bold 16px monospace'; bctx.fillText('60Hz    250Hz    1kHz     4kHz     16kHz', 52, 438);
    bctx.fillStyle = 'rgba(4, 14, 30, 0.72)'; bctx.fillRect(614, 96, 382, 444);
    bctx.strokeStyle = 'rgba(255,42,133,0.45)'; bctx.lineWidth = 2; bctx.strokeRect(614, 96, 382, 444);
    bctx.fillStyle = '#ff9ad0'; bctx.font = 'bold 20px monospace'; bctx.fillText('HOLO ROOM RADAR', 636, 130);
    const rx = 805, ry = 328, rr = 148;
    bctx.strokeStyle = 'rgba(0,243,255,0.55)'; bctx.lineWidth = 2;
    for (let r = 1; r <= 3; r++) { bctx.beginPath(); bctx.arc(rx, ry, rr * r / 3, 0, Math.PI * 2); bctx.stroke(); }
    bctx.beginPath(); bctx.moveTo(rx - rr, ry); bctx.lineTo(rx + rr, ry); bctx.moveTo(rx, ry - rr); bctx.lineTo(rx, ry + rr); bctx.stroke();
    bctx.fillStyle = 'rgba(38, 12, 52, 0.82)'; bctx.fillRect(682, 566, 314, 118);
    bctx.strokeStyle = '#ff4fd8'; bctx.lineWidth = 2.5; bctx.strokeRect(682, 566, 314, 118);
    bctx.fillStyle = '#ffe14d'; bctx.font = 'bold 21px monospace'; bctx.fillText('TAP TABLE SCREEN', 706, 616);
    bctx.fillStyle = '#ff8fe7'; bctx.font = 'bold 18px monospace'; bctx.fillText('EQ · CLIMATE · RADAR', 706, 654);
    bctx.fillStyle = '#00f3ff'; bctx.font = 'bold 17px monospace';
    bctx.fillText('QI PAD ACTIVE  ·  RGB SYNC LOCKED  ·  BOOMBOX LINKED', 28, 732);

    const eqGrad = ctx.createLinearGradient(0, 412 - 250, 0, 412);
    eqGrad.addColorStop(0, '#ff2a85'); eqGrad.addColorStop(0.52, '#ffe14d'); eqGrad.addColorStop(1, '#00f3ff');
    const rg = ctx.createRadialGradient(rx, ry, 0, rx, ry, rr);
    rg.addColorStop(0, 'rgba(57,255,20,0.42)'); rg.addColorStop(1, 'rgba(57,255,20,0.03)');

    const eq = new Array(24).fill(0.32);
    const peaks = new Array(24).fill(0.40);
    let last = 0;
    crib3d.ticks.push(function (t) {
        if (camMoving || t - last < 0.20) { return; } // ~5Hz & pauses during active 360° spin
        last = t;
        ctx.drawImage(bgCv, 0, 0);

        for (let i = 0; i < eq.length; i++) {
            const target = (Math.sin(t * 3.4 + i * 0.58) * 0.5 + 0.5) * 0.78 + Math.sin(t * 1.4 + i * 0.25) * 0.14 + 0.10;
            eq[i] += (Math.max(0.06, Math.min(0.98, target)) - eq[i]) * 0.30;
            if (eq[i] > peaks[i]) peaks[i] = eq[i];
            else peaks[i] = Math.max(eq[i], peaks[i] - 0.018);
            const bx = 48 + i * 22;
            const bh = eq[i] * 250;
            ctx.fillStyle = eqGrad;
            ctx.fillRect(bx, 412 - bh, 15, bh);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(bx, 412 - peaks[i] * 250 - 5, 15, 4);
        }

        ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 3;
        ctx.beginPath();
        for (let wx = 0; wx <= 516; wx += 10) {
            const wy = 492 + Math.sin(wx * 0.036 + t * 5.2) * 18 + Math.sin(wx * 0.09 - t * 3.1) * 8;
            if (wx === 0) ctx.moveTo(48 + wx, wy);
            else ctx.lineTo(48 + wx, wy);
        }
        ctx.stroke();

        const sw = t * 1.65;
        ctx.save(); ctx.beginPath(); ctx.moveTo(rx, ry);
        ctx.arc(rx, ry, rr, sw - 0.55, sw); ctx.closePath();
        ctx.fillStyle = rg; ctx.fill(); ctx.restore();
        ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(sw) * rr, ry + Math.sin(sw) * rr); ctx.stroke();
        const blips = [[-60, -40], [52, -74], [84, 38], [-38, 88], [16, -22]];
        blips.forEach(([bx, by], i) => {
            const p = 0.65 + 0.35 * Math.sin(t * 3.8 + i * 1.7);
            ctx.fillStyle = `rgba(57,255,20,${p})`;
            ctx.beginPath(); ctx.arc(rx + bx, ry + by, 6.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = `rgba(180,255,90,${p * 0.6})`; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(rx + bx, ry + by, 13, 0, Math.PI * 2); ctx.stroke();
        });

        const cards = [
            { lbl: 'CLIMATE',  val: (21.3 + Math.sin(t * 0.14) * 0.6).toFixed(1) + '°C', col: '#ff9f4d' },
            { lbl: 'HUMIDITY', val: Math.round(44 + Math.sin(t * 0.09) * 3) + '%',       col: '#00f3ff' },
            { lbl: 'AIR QLT',  val: Math.round(94 + Math.sin(t * 0.07) * 2) + '/100',    col: '#39ff14' }
        ];
        cards.forEach((c, i) => {
            const cx = 28 + i * 218;
            ctx.fillStyle = 'rgba(7, 20, 42, 0.88)'; ctx.fillRect(cx, 566, 202, 118);
            ctx.strokeStyle = c.col; ctx.lineWidth = 2.2; ctx.strokeRect(cx, 566, 202, 118);
            ctx.fillStyle = '#9fc4dd'; ctx.font = 'bold 18px monospace'; ctx.fillText(c.lbl, cx + 18, 602);
            ctx.fillStyle = c.col; ctx.font = 'bold 38px monospace'; ctx.fillText(c.val, cx + 18, 656);
        });

        tex.needsUpdate = true;
    });
}

/* ---- 11. TROPHY + COLLECTIBLE DISPLAYS --------------------------------- */
function collectiblesAction() {
    if (window.openCollectibles) { window.openCollectibles(); }
    else if (window.openWindow) { window.openWindow('win-arcade'); }
    window.playSfx && window.playSfx('click');
}

function buildTrophyDisplays() {
    const made = [];
    const glassM = mat.glass(0xcfe6f2, 0.10);
    const alu    = mat.alu(0x9aa4b2);
    const goldM  = mat.metal(0xe2b83a, 0.20);
    const goldDk = mat.metal(0xb58624, 0.30);
    const darkBase = mat.plastic(0x141020, 0.45);
    const whiteM = mat.plastic(0xeef2f7, 0.36);
    const crimsonM = mat.metal(0xc81e3a, 0.26);
    const royalBlue = mat.plastic(0x1d4ed8, 0.32);
    const spinningRelics = [];

    // Helper: mini 3-pyramid Golden Triforce relic
    function addTriforce(parent, cx, baseY, cz, scale) {
        const triG = new THREE.Group();
        triG.position.set(cx, baseY + 0.022 * scale, cz);
        parent.add(triG);
        const coneGeo = new THREE.ConeGeometry(0.032 * scale, 0.052 * scale, 4);
        const triMat = new THREE.MeshStandardMaterial({
            color: 0xffd700, emissive: 0xffae00, emissiveIntensity: 0.55,
            metalness: 0.85, roughness: 0.18
        });
        [[-0.025 * scale, 0.026 * scale], [0.025 * scale, 0.026 * scale], [0, 0.074 * scale]].forEach(function (pt) {
            const p = new THREE.Mesh(coneGeo, triMat);
            p.position.set(pt[0], pt[1], 0);
            p.rotation.y = Math.PI / 4;
            p.castShadow = false;
            triG.add(p);
        });
        spinningRelics.push(triG);
        return triG;
    }

    // --- 1. LIT GLASS TROPHY CABINET IN THE GAMING ZONE (6.35, 0, -0.55) ---
    // 3 shelves stocked with 9 handcrafted retro gaming & cybersecurity 3D models!
    const g = group('trophyTower', 6.35, 0, -0.55);
    box(0.50, 0.42, 0.44, mat.plastic(0x1a1226, 0.55), 0, 0.21, 0, g);
    box(0.54, 0.05, 0.48, mat.plastic(0x0f0b16, 0.6), 0, 0.025, 0, g);
    for (const s of [-1, 1]) {
        cyl(0.016, 0.016, 1.16, 8, alu, s * 0.22, 1.00, -0.18, g);
        cyl(0.012, 0.012, 1.06, 8, alu, s * 0.22, 0.96,  0.19, g);
        // Interior vertical cyan showcase LED strip along each front corner
        const vLed = box(0.008, 0.96, 0.008, mat.emissive(NEON.cyan, 1.7), s * 0.212, 0.96, 0.175, g);
        vLed.castShadow = false;
    }
    // Dark velvet backing panel so glowing collectibles pop crisply
    box(0.46, 1.04, 0.016, mat.plastic(0x100b1c, 0.8), 0, 0.96, -0.19, g);

    const SHELVES = [0.60, 0.94, 1.28];
    for (let i = 0; i < SHELVES.length; i++) {
        const y = SHELVES[i];
        box(0.50, 0.022, 0.40, mat.plastic(0x241a33, 0.5), 0, y, 0, g);
        const edge = box(0.50, 0.010, 0.010, mat.emissive([NEON.lime, NEON.cyan, NEON.yellow][i], 2.0), 0, y + 0.016, 0.195, g);
        edge.castShadow = false;
    }

    // === TOP SHELF (y = 1.28 -> surface 1.291): SUPER-DETAILED RETRO GAMING LEGENDS ===
    const yTop = 1.291;
    // Left (-0.15): Sculpted Mini Master Sword & Heater-Shape Hylian Shield on stone pedestal!
    box(0.108, 0.018, 0.092, darkBase, -0.15, yTop + 0.009, 0.01, g);
    const tcShShape = new THREE.Shape();
    tcShShape.moveTo(0, -0.048);
    tcShShape.quadraticCurveTo(0.032, -0.022, 0.034, 0.022);
    tcShShape.lineTo(0.030, 0.040);
    tcShShape.quadraticCurveTo(0.014, 0.034, 0, 0.044);
    tcShShape.quadraticCurveTo(-0.014, 0.034, -0.030, 0.040);
    tcShShape.lineTo(-0.034, 0.022);
    tcShShape.quadraticCurveTo(-0.032, -0.022, 0, -0.048);
    const tcShGeo = new THREE.ExtrudeGeometry(tcShShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 });
    const shld = new THREE.Group();
    shld.position.set(-0.15, yTop + 0.068, 0.034);
    shld.rotation.x = -0.18;
    g.add(shld);
    shld.add(new THREE.Mesh(tcShGeo, alu));
    const tcFaceGeo = new THREE.ShapeGeometry(tcShShape, 18);
    const tcInner = new THREE.Mesh(tcFaceGeo, royalBlue);
    tcInner.scale.set(0.86, 0.86, 1); tcInner.position.z = 0.010; shld.add(tcInner);
    box(0.020, 0.016, 0.004, goldM, 0, 0.016, 0.012, shld).castShadow = false;
    box(0.028, 0.018, 0.004, crimsonM, 0, -0.012, 0.012, shld).castShadow = false;
    // Sculpted Master Sword behind shield with winged indigo crossguard & gold pommel
    const tcBladeShape = new THREE.Shape();
    tcBladeShape.moveTo(-0.006, 0); tcBladeShape.lineTo(0.006, 0); tcBladeShape.lineTo(0.009, 0.115); tcBladeShape.lineTo(0, 0.135); tcBladeShape.lineTo(-0.009, 0.115); tcBladeShape.closePath();
    const tcBlade = new THREE.Mesh(new THREE.ExtrudeGeometry(tcBladeShape, { depth: 0.004, bevelEnabled: false }), mat.emissive(0x7beeff, 1.3));
    tcBlade.position.set(-0.15, yTop + 0.018, -0.006); g.add(tcBlade);
    const tcGuard = box(0.068, 0.014, 0.014, mat.metal(0x4338ca, 0.25), -0.15, yTop + 0.138, -0.004, g);
    tcGuard.castShadow = false;
    cyl(0.006, 0.006, 0.036, 10, mat.plastic(0x166534, 0.5), -0.15, yTop + 0.162, -0.004, g);
    sph(0.009, 10, goldM, -0.15, yTop + 0.184, -0.004, g);

    // Center (0.00): Rotating Golden Triforce Relic on glowing runic plinth
    cyl(0.048, 0.056, 0.022, 18, darkBase, 0, yTop + 0.011, 0, g);
    const triRing = ring(0.044, 0.005, 20, mat.emissive(NEON.yellow, 2.0), 0, yTop + 0.023, 0, g);
    triRing.rotation.x = Math.PI / 2;
    addTriforce(g, 0, yTop + 0.010, 0, 1.08);

    // Right (+0.15): Detailed Classic Game Boy DMG-01 with canvas screen!
    const gb = new THREE.Group();
    gb.position.set(0.15, yTop + 0.070, 0.01);
    gb.rotation.set(-0.22, -0.18, 0);
    g.add(gb);
    box(0.078, 0.126, 0.024, mat.plastic(0xd5d7d0, 0.40), 0, 0, 0, gb);
    box(0.064, 0.054, 0.006, mat.plastic(0x484d58, 0.45), 0, 0.028, 0.011, gb);
    const gbCv = document.createElement('canvas'); gbCv.width = 64; gbCv.height = 56;
    const gbx2 = gbCv.getContext('2d');
    gbx2.fillStyle = '#8bac0f'; gbx2.fillRect(0, 0, 64, 56);
    gbx2.fillStyle = '#0f380f'; gbx2.fillRect(8, 36, 48, 12); gbx2.fillRect(24, 16, 16, 16);
    gbx2.font = 'bold 8px monospace'; gbx2.textAlign = 'center'; gbx2.fillText('TETRIS', 32, 12);
    const gbTex = new THREE.CanvasTexture(gbCv); gbTex.colorSpace = THREE.SRGBColorSpace;
    const gbScr = new THREE.Mesh(new THREE.PlaneGeometry(0.050, 0.040), new THREE.MeshStandardMaterial({ map: gbTex, emissiveMap: gbTex, emissive: 0x8bac0f, emissiveIntensity: 0.45 }));
    gbScr.position.set(0, 0.028, 0.015); gb.add(gbScr);
    box(0.022, 0.007, 0.006, darkBase, -0.020, -0.022, 0.012, gb);
    box(0.007, 0.022, 0.006, darkBase, -0.020, -0.022, 0.012, gb);
    sph(0.0065, 10, mat.plastic(0x9b1854, 0.3), 0.014, -0.026, 0.013, gb);
    sph(0.0065, 10, mat.plastic(0x9b1854, 0.3), 0.027, -0.016, 0.013, gb);
    for (let si = 0; si < 2; si++) {
        const sb = box(0.012, 0.004, 0.005, mat.plastic(0x475569, 0.4), -0.008 + si * 0.016, -0.044, 0.013, gb);
        sb.rotation.z = 0.45; sb.castShadow = false;
    }
    sph(0.0035, 6, mat.emissive(0xff2040, 2.2), -0.026, 0.032, 0.014, gb);

    // === MIDDLE SHELF (y = 0.94 -> surface 0.951): CYBERCRITTERS & CONSOLE ICONS ===
    const yMid = 0.951;
    // Left (-0.15): Cyber Poké-Orb on illuminated pedestal
    cyl(0.036, 0.044, 0.016, 14, darkBase, -0.15, yMid + 0.008, 0.01, g);
    const orbG = new THREE.Group();
    orbG.position.set(-0.15, yMid + 0.068, 0.01);
    g.add(orbG);
    const topHemi = new THREE.Mesh(new THREE.SphereGeometry(0.050, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), crimsonM);
    const botHemi = new THREE.Mesh(new THREE.SphereGeometry(0.050, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), whiteM);
    orbG.add(topHemi, botHemi);
    const eqBand = ring(0.049, 0.007, 18, darkBase, 0, 0, 0, orbG);
    eqBand.rotation.x = Math.PI / 2;
    cyl(0.014, 0.014, 0.008, 14, darkBase, 0, 0, 0.048, orbG).rotation.x = Math.PI / 2;
    const orbBtn = cyl(0.009, 0.009, 0.010, 12, mat.emissive(NEON.cyan, 2.2), 0, 0, 0.050, orbG);
    orbBtn.rotation.x = Math.PI / 2;

    // Center (0.00): Grand Cyber Championship Trophy + Floating Hologram Core
    box(0.072, 0.024, 0.072, darkBase, 0, yMid + 0.012, 0, g);
    box(0.048, 0.012, 0.004, goldM, 0, yMid + 0.012, 0.037, g);           // gold plaque
    cyl(0.024, 0.032, 0.036, 14, goldM, 0, yMid + 0.042, 0, g);
    cyl(0.050, 0.024, 0.082, 16, goldM, 0, yMid + 0.098, 0, g);
    for (const s of [-1, 1]) {
        const hnd = ring(0.028, 0.0055, 12, goldM, s * 0.048, yMid + 0.106, 0, g);
        hnd.rotation.y = Math.PI / 2;
    }
    const cupGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), mat.emissive(NEON.cyan, 2.1));
    cupGem.position.set(0, yMid + 0.165, 0); cupGem.castShadow = false;
    g.add(cupGem); spinningRelics.push(cupGem);

    // Right (+0.15): Detailed Gold Zelda 8-Bit Cartridge (printed label!) + Mini Neon Arcade Fightstick
    const cart = new THREE.Group();
    cart.position.set(0.15, yMid + 0.068, -0.02);
    cart.rotation.x = -0.14;
    g.add(cart);
    const tcCartCv = document.createElement('canvas'); tcCartCv.width = 128; tcCartCv.height = 160;
    const tcx = tcCartCv.getContext('2d');
    const tcg = tcx.createLinearGradient(0, 0, 128, 160); tcg.addColorStop(0, '#fae078'); tcg.addColorStop(1, '#9a6712');
    tcx.fillStyle = tcg; tcx.fillRect(0, 0, 128, 160);
    tcx.fillStyle = '#7f1d1d'; tcx.fillRect(22, 24, 84, 98);
    tcx.strokeStyle = '#fef08a'; tcx.lineWidth = 4; tcx.strokeRect(22, 24, 84, 98);
    tcx.fillStyle = '#fde047'; tcx.beginPath(); tcx.moveTo(64, 38); tcx.lineTo(48, 66); tcx.lineTo(80, 66); tcx.closePath(); tcx.fill();
    tcx.font = 'bold 18px serif'; tcx.textAlign = 'center'; tcx.fillText('ZELDA', 64, 96);
    const tcCartTex = new THREE.CanvasTexture(tcCartCv); tcCartTex.colorSpace = THREE.SRGBColorSpace;
    box(0.092, 0.122, 0.018, goldM, 0, 0, 0, cart);
    box(0.020, 0.122, 0.020, goldDk, -0.026, 0, 0.001, cart);
    const tcCFace = new THREE.Mesh(new THREE.PlaneGeometry(0.084, 0.112), new THREE.MeshStandardMaterial({ map: tcCartTex, roughness: 0.24, metalness: 0.52 }));
    tcCFace.position.set(0, 0, 0.010); cart.add(tcCFace);
    // Mini fightstick resting right in front
    box(0.095, 0.022, 0.056, darkBase, 0.15, yMid + 0.011, 0.065, g);
    cyl(0.004, 0.004, 0.032, 8, alu, 0.125, yMid + 0.036, 0.065, g);
    sph(0.012, 10, mat.emissive(NEON.pink, 1.8), 0.125, yMid + 0.054, 0.065, g);
    [0, 1, 2, 3].forEach(function (bi) {
        cyl(0.006, 0.006, 0.006, 8, mat.emissive([NEON.cyan, NEON.lime, NEON.yellow, NEON.pink][bi], 1.8),
            0.152 + (bi % 2) * 0.018, yMid + 0.025, 0.056 + Math.floor(bi / 2) * 0.018, g);
    });

    // === BOTTOM SHELF (y = 0.60 -> surface 0.611): CYBERSECURITY & HACKER GEAR ===
    const yBot = 0.611;
    // Left (-0.15): Zero-Trust Glowing Padlock Vault Core
    cyl(0.044, 0.050, 0.018, 14, darkBase, -0.15, yBot + 0.009, 0.01, g);
    box(0.072, 0.072, 0.036, mat.plastic(0x10281c, 0.35), -0.15, yBot + 0.056, 0.01, g);
    box(0.076, 0.012, 0.040, mat.emissive(NEON.lime, 2.0), -0.15, yBot + 0.088, 0.01, g);
    box(0.014, 0.026, 0.006, mat.emissive(NEON.cyan, 2.2), -0.15, yBot + 0.052, 0.030, g); // glowing keyhole
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0065, 8, 16, Math.PI), alu);
    shackle.position.set(-0.15, yBot + 0.094, 0.01); g.add(shackle);

    // Center (0.00): Armored Cyber-Visor Helmet Bust on chrome pedestal
    cyl(0.036, 0.048, 0.018, 14, darkBase, 0, yBot + 0.009, 0, g);
    cyl(0.016, 0.022, 0.042, 12, alu, 0, yBot + 0.038, 0, g);
    const helmG = new THREE.Group();
    helmG.position.set(0, yBot + 0.096, 0);
    g.add(helmG);
    sph(0.056, 16, mat.metal(0x2d6a4f, 0.28), 0, 0.008, 0, helmG);        // Spartan/cyber emerald armor dome
    box(0.088, 0.036, 0.068, mat.metal(0x265942, 0.32), 0, -0.026, 0.012, helmG); // armored jaw guard
    box(0.076, 0.032, 0.020, mat.emissive(0xffbe2e, 1.5), 0, 0.004, 0.048, helmG);// golden reflective visor
    box(0.096, 0.016, 0.022, mat.metal(0x1f4736, 0.35), 0, 0.026, 0.042, helmG);  // brow brim

    // Right (+0.15): Miniature Pocket Cyber Multi-Tool (Flipper-Style Deck) on angled stand
    const deck = new THREE.Group();
    deck.position.set(0.15, yBot + 0.056, 0.02);
    deck.rotation.set(-0.34, -0.22, 0);
    g.add(deck);
    box(0.118, 0.052, 0.026, whiteM, 0, 0, 0, deck);                      // sleek white shell
    box(0.054, 0.034, 0.005, mat.emissive(0xff8400, 1.8), -0.022, 0.002, 0.013, deck); // orange OLED screen
    cyl(0.017, 0.017, 0.006, 14, mat.plastic(0xff7700, 0.35), 0.032, 0.002, 0.014, deck).rotation.x = Math.PI / 2;
    box(0.012, 0.038, 0.022, mat.plastic(0x1c0808, 0.25), -0.058, 0, 0, deck); // dark IR window nose
    sph(0.004, 6, mat.emissive(NEON.lime, 2.2), 0.048, 0.016, 0.014, deck);

    box(0.52, 0.09, 0.42, mat.plastic(0x1a1226, 0.55), 0, 1.50, 0, g);
    const crown = box(0.44, 0.03, 0.34, mat.emissive(NEON.yellow, 1.6), 0, 1.455, 0, g);
    crown.castShadow = false;
    // glass front
    const pane = box(0.48, 0.90, 0.012, glassM, 0, 1.00, 0.205, g);
    pane.castShadow = false;
    made.push(interactive(g, '\u{1F3C6} TROPHY CABINET // GAMING & CYBER COLLECTIBLES',
                          collectiblesAction, NEON.yellow));

    // --- 2. BACKLIT COLLECTIBLE SHELF HIGH ON THE BACK WALL (5.75, 0, -3.84) ---
    // Stocked with 7 highly detailed 3D gaming & cyber collectibles + spotlights!
    const sh = group('trophyShelf', 5.75, 0, -3.84);
    // Dark recessed tech-grid backing with subtle cyan glow trim
    const backCv = document.createElement('canvas'); backCv.width = 512; backCv.height = 96;
    const bcx = backCv.getContext('2d');
    bcx.fillStyle = '#061326'; bcx.fillRect(0, 0, 512, 96);
    bcx.strokeStyle = 'rgba(0,243,255,0.22)'; bcx.lineWidth = 1;
    for (let gx2 = 0; gx2 < 512; gx2 += 16) { bcx.beginPath(); bcx.moveTo(gx2, 0); bcx.lineTo(gx2, 96); bcx.stroke(); }
    for (let gy2 = 0; gy2 < 96; gy2 += 16) { bcx.beginPath(); bcx.moveTo(0, gy2); bcx.lineTo(512, gy2); bcx.stroke(); }
    bcx.fillStyle = 'rgba(0,243,255,0.12)'; bcx.fillRect(0, 68, 512, 28);
    const backTex = new THREE.CanvasTexture(backCv); backTex.colorSpace = THREE.SRGBColorSpace;
    const back = box(1.76, 0.30, 0.015, new THREE.MeshStandardMaterial({
        map: backTex, emissiveMap: backTex, emissive: 0x00f3ff, emissiveIntensity: 0.9, roughness: 0.45
    }), 0, 3.45, 0.012, sh);
    back.castShadow = false;
    // Top & bottom beveled shelves with brushed metal side endcaps & divider ribs
    box(1.78, 0.030, 0.24, mat.plastic(0x1b1528, 0.45), 0, 3.30, 0.12, sh);
    box(1.78, 0.030, 0.24, mat.plastic(0x1b1528, 0.45), 0, 3.60, 0.12, sh);
    for (const s of [-1, 1]) box(0.022, 0.33, 0.24, mat.metal(0x283040, 0.35), s * 0.88, 3.45, 0.12, sh);
    const lip2 = box(1.74, 0.012, 0.012, mat.emissive(NEON.pink, 2.0), 0, 3.320, 0.236, sh);
    lip2.castShadow = false;
    const topLip = box(1.74, 0.008, 0.008, mat.emissive(NEON.cyan, 1.8), 0, 3.584, 0.234, sh);
    topLip.castShadow = false;
    // Recessed warm/cyan ceiling puck spotlights above each collectible slot
    [-0.70, -0.46, -0.22, 0.02, 0.26, 0.50, 0.74].forEach(function (lx, li) {
        cyl(0.018, 0.018, 0.006, 12, mat.metal(0x3a4150, 0.3), lx, 3.585, 0.12, sh).castShadow = false;
        cyl(0.012, 0.012, 0.004, 12, mat.emissive(li % 2 ? NEON.cyan : 0xfff3c4, 2.0), lx, 3.582, 0.12, sh).castShadow = false;
    });
    const sy = 3.315;

    // 1. (-0.70): Windowed Collector Box with detailed miniature IGGY-BYTE Boston Terrier inside!
    const igBox = new THREE.Group();
    igBox.position.set(-0.70, sy, 0.12);
    sh.add(igBox);
    box(0.185, 0.018, 0.145, mat.plastic(0x0b162c, 0.42), 0, 0.009, 0, igBox);
    box(0.185, 0.042, 0.145, mat.plastic(0x0b162c, 0.42), 0, 0.214, 0, igBox);
    // Printed collector box header label ("CYBER POP #01")
    const popCv = document.createElement('canvas'); popCv.width = 160; popCv.height = 40;
    const pcx = popCv.getContext('2d');
    pcx.fillStyle = '#0b162c'; pcx.fillRect(0, 0, 160, 40);
    pcx.fillStyle = '#00f3ff'; pcx.fillRect(0, 34, 160, 6);
    pcx.fillStyle = '#facc15'; pcx.font = 'bold 14px monospace'; pcx.textAlign = 'center';
    pcx.fillText('#01 IGGY-BYTE', 80, 24);
    const popTex = new THREE.CanvasTexture(popCv); popTex.colorSpace = THREE.SRGBColorSpace;
    const popHdr = new THREE.Mesh(new THREE.PlaneGeometry(0.175, 0.036), new THREE.MeshBasicMaterial({ map: popTex }));
    popHdr.position.set(0, 0.214, 0.074); igBox.add(popHdr);
    box(0.185, 0.225, 0.014, mat.plastic(0x132240, 0.5), 0, 0.115, -0.066, igBox);
    // Bright subtle cyber backdrop inside the collector box
    box(0.152, 0.176, 0.004, mat.emissive(0x0e2a4d, 0.65), 0, 0.106, -0.056, igBox).castShadow = false;
    for (const s of [-1, 1]) box(0.016, 0.225, 0.145, mat.plastic(0x0f1c38, 0.45), s * 0.084, 0.115, 0, igBox);
    // Mini Boston Terrier figure with eyes, nose, paws & glowing cyan collar
    const miniDog = new THREE.Group(); miniDog.position.set(0, 0.018, 0); igBox.add(miniDog);
    sph(0.036, 14, mat.plastic(0x181820, 0.45), 0, 0.044, 0, miniDog);     // dark body
    sph(0.025, 12, whiteM, 0, 0.042, 0.019, miniDog);                      // white chest
    for (const s of [-1, 1]) sph(0.011, 8, whiteM, s * 0.018, 0.012, 0.022, miniDog); // front paws
    sph(0.038, 14, mat.plastic(0x181820, 0.45), 0, 0.106, 0.006, miniDog); // head
    box(0.016, 0.042, 0.014, whiteM, 0, 0.110, 0.036, miniDog);            // white blaze
    box(0.034, 0.024, 0.024, whiteM, 0, 0.090, 0.030, miniDog);            // white muzzle
    sph(0.006, 8, darkBase, 0, 0.096, 0.044, miniDog);                     // button nose
    for (const s of [-1, 1]) {
        sph(0.0065, 8, darkBase, s * 0.016, 0.112, 0.038, miniDog);        // glossy eyes
        sph(0.0022, 6, whiteM, s * 0.014, 0.114, 0.044, miniDog);          // eye glint
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.040, 4), mat.plastic(0x181820, 0.45));
        ear.position.set(s * 0.026, 0.148, 0.004); ear.rotation.z = -s * 0.22; miniDog.add(ear);
    }
    const dogCol = ring(0.030, 0.006, 16, mat.emissive(NEON.cyan, 2.2), 0, 0.072, 0.004, miniDog);
    dogCol.rotation.x = Math.PI / 2;
    const igWin = box(0.152, 0.178, 0.005, glassM, 0, 0.105, 0.070, igBox); igWin.castShadow = false;

    // 2. (-0.46): Large Rotating Golden Triforce Relic on Stepped Runic Pedestal
    cyl(0.068, 0.074, 0.014, 16, darkBase, -0.46, sy + 0.007, 0.12, sh);
    cyl(0.054, 0.062, 0.018, 16, mat.metal(0x2d3748, 0.4), -0.46, sy + 0.022, 0.12, sh);
    const triRune = ring(0.058, 0.003, 20, mat.emissive(NEON.cyan, 1.9), -0.46, sy + 0.015, 0.12, sh);
    triRune.rotation.x = Math.PI / 2; triRune.castShadow = false;
    addTriforce(sh, -0.46, sy + 0.024, 0.12, 1.48);

    // 3. (-0.22): Detailed Mini Retro Console + Standing Gold Zelda Cartridge
    box(0.172, 0.030, 0.128, mat.plastic(0x6b7280, 0.48), -0.22, sy + 0.015, 0.122, sh);// dark bottom half
    box(0.175, 0.038, 0.132, mat.plastic(0xd1d5db, 0.40), -0.22, sy + 0.049, 0.12, sh); // light grey top
    box(0.036, 0.068, 0.134, darkBase, -0.18, sy + 0.034, 0.12, sh);                    // iconic black vent stripe
    // Controller ports (2 recessed dark rectangles) + Power/Reset buttons + cart door seam
    for (let pi = 0; pi < 2; pi++) box(0.014, 0.022, 0.005, darkBase, -0.18 + (pi === 0 ? -0.009 : 0.009), sy + 0.016, 0.188, sh).castShadow = false;
    box(0.016, 0.008, 0.005, mat.plastic(0x374151, 0.4), -0.275, sy + 0.020, 0.188, sh).castShadow = false;
    box(0.016, 0.008, 0.005, mat.plastic(0x374151, 0.4), -0.252, sy + 0.020, 0.188, sh).castShadow = false;
    sph(0.005, 8, mat.emissive(0xff2040, 2.4), -0.292, sy + 0.020, 0.188, sh); // red power LED
    // Standing detailed gold Zelda cartridge right on top of the mini console (real canvas label!)
    const zCartCv = document.createElement('canvas'); zCartCv.width = 128; zCartCv.height = 160;
    const zcx = zCartCv.getContext('2d');
    const zcg = zcx.createLinearGradient(0, 0, 128, 160);
    zcg.addColorStop(0, '#fae078'); zcg.addColorStop(0.5, '#d49b27'); zcg.addColorStop(1, '#9a6712');
    zcx.fillStyle = zcg; zcx.fillRect(0, 0, 128, 160);
    zcx.fillStyle = '#7f1d1d'; zcx.fillRect(20, 22, 88, 102);
    zcx.strokeStyle = '#fef08a'; zcx.lineWidth = 4; zcx.strokeRect(20, 22, 88, 102);
    zcx.fillStyle = '#fef08a'; zcx.beginPath(); zcx.moveTo(64, 38); zcx.lineTo(48, 66); zcx.lineTo(80, 66); zcx.closePath(); zcx.fill();
    zcx.fillStyle = '#fde047'; zcx.font = 'bold 18px serif'; zcx.textAlign = 'center'; zcx.fillText('ZELDA', 64, 96);
    zcx.fillStyle = '#fef9c3'; zcx.font = 'bold 8px sans-serif'; zcx.fillText('NINTENDO', 64, 114);
    const zCartTex = new THREE.CanvasTexture(zCartCv); zCartTex.colorSpace = THREE.SRGBColorSpace;
    box(0.094, 0.118, 0.020, goldM, -0.22, sy + 0.126, 0.09, sh);
    box(0.072, 0.010, 0.016, darkBase, -0.22, sy + 0.070, 0.09, sh).castShadow = false; // connector edge
    const zCartFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.088, 0.110),
        new THREE.MeshStandardMaterial({ map: zCartTex, roughness: 0.22, metalness: 0.55 })
    );
    zCartFace.position.set(-0.22, sy + 0.128, 0.101); sh.add(zCartFace);

    // 4. (+0.02): Detailed Crimson Cyber Bounty-Hunter Helmet (Metroid-Inspired) with Glowing Green T-Visor
    cyl(0.058, 0.068, 0.016, 20, darkBase, 0.02, sy + 0.008, 0.12, sh);
    cyl(0.042, 0.048, 0.014, 20, goldM, 0.02, sy + 0.022, 0.12, sh);
    cyl(0.016, 0.022, 0.046, 14, alu, 0.02, sy + 0.048, 0.12, sh);
    sph(0.074, 24, crimsonM, 0.02, sy + 0.132, 0.12, sh);
    // Recessed dark visor housing + sculpted glowing emerald T-visor with specular bar
    box(0.104, 0.030, 0.022, darkBase, 0.02, sy + 0.134, 0.178, sh);
    box(0.094, 0.020, 0.024, mat.emissive(NEON.lime, 2.2), 0.02, sy + 0.134, 0.184, sh);
    box(0.022, 0.058, 0.024, mat.emissive(NEON.lime, 2.2), 0.02, sy + 0.114, 0.184, sh);
    // Angled brow ridge, metallic respirator chin vents, and dual-tier gold ear comms
    box(0.092, 0.012, 0.022, goldM, 0.02, sy + 0.156, 0.175, sh);
    box(0.034, 0.016, 0.016, darkBase, 0.02, sy + 0.074, 0.180, sh);
    for (let cv2 = -1; cv2 <= 1; cv2++) {
        box(0.004, 0.012, 0.018, alu, 0.02 + cv2 * 0.010, sy + 0.074, 0.182, sh).castShadow = false;
    }
    for (const s of [-1, 1]) {
        box(0.018, 0.046, 0.032, goldM, 0.02 + s * 0.056, sy + 0.100, 0.154, sh);
        const earC = cyl(0.022, 0.022, 0.014, 16, goldM, 0.02 + s * 0.072, sy + 0.132, 0.118, sh);
        earC.rotation.z = Math.PI / 2;
        const earI = cyl(0.012, 0.012, 0.016, 12, darkBase, 0.02 + s * 0.073, sy + 0.132, 0.118, sh);
        earI.rotation.z = Math.PI / 2;
    }

    // 5. (+0.26): Floating Holographic Cyber-Core Relic inside Twin Counter-Rotating Energy Halos
    cyl(0.064, 0.072, 0.016, 20, darkBase, 0.26, sy + 0.008, 0.12, sh);
    cyl(0.044, 0.052, 0.012, 20, mat.metal(0x334155, 0.35), 0.26, sy + 0.020, 0.12, sh);
    for (let fi = 0; fi < 4; fi++) {
        const fa = (fi / 4) * Math.PI * 2 + Math.PI / 4;
        box(0.008, 0.024, 0.016, goldM, 0.26 + Math.cos(fa) * 0.046, sy + 0.026, 0.12 + Math.sin(fa) * 0.046, sh).rotation.y = -fa;
    }
    const emitterRing = ring(0.044, 0.0045, 22, mat.emissive(NEON.cyan, 2.0), 0.26, sy + 0.028, 0.12, sh);
    emitterRing.rotation.x = Math.PI / 2; emitterRing.castShadow = false;
    const coreRelic = new THREE.Group();
    coreRelic.position.set(0.26, sy + 0.132, 0.12);
    sh.add(coreRelic);
    const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mat.emissive(NEON.cyan, 2.0));
    octa.castShadow = false; coreRelic.add(octa);
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), mat.emissive(0xffffff, 2.5));
    innerCore.castShadow = false; coreRelic.add(innerCore);
    const halo = ring(0.086, 0.0065, 24, mat.emissive(NEON.pink, 2.1), 0, 0, 0, coreRelic);
    halo.rotation.set(0.7, 0.4, 0);
    const halo2 = ring(0.068, 0.0045, 24, mat.emissive(NEON.cyan, 2.0), 0, 0, 0, coreRelic);
    halo2.rotation.set(-0.6, 0.9, 0.4);
    spinningRelics.push(coreRelic);

    // 6. (+0.50): TRUE Wedge-Cut Pac-Man & Neon Ghosts Arcade Diorama (NO black box sticking out!)
    box(0.22, 0.020, 0.145, darkBase, 0.50, sy + 0.010, 0.12, sh);
    box(0.22, 0.008, 0.008, mat.emissive(0x2563eb, 2.2), 0.50, sy + 0.020, 0.190, sh);
    box(0.22, 0.008, 0.008, mat.emissive(0x2563eb, 2.2), 0.50, sy + 0.020, 0.050, sh);
    // 3 glowing power pellets lined up ahead of Pac-Man
    [0.402, 0.420, 0.438].forEach(function (px, idx) {
        sph(idx === 0 ? 0.0095 : 0.0055, 10, mat.emissive(0xffe066, 1.9), px, sy + 0.038, 0.155, sh).castShadow = false;
    });
    // True 3D wedge-cut Pac-Man built from upper/lower yellow hemispheres tilted open ~32°!
    const pacG = new THREE.Group();
    pacG.position.set(0.456, sy + 0.068, 0.118);
    pacG.rotation.y = 0.0;
    sh.add(pacG);
    const pacMat = new THREE.MeshStandardMaterial({ color: 0xffea00, emissive: 0xffc800, emissiveIntensity: 0.72, roughness: 0.25, side: THREE.DoubleSide });
    const pacTop = new THREE.Mesh(new THREE.SphereGeometry(0.046, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), pacMat);
    pacTop.rotation.z = 0.42; pacG.add(pacTop);
    const pacBot = new THREE.Mesh(new THREE.SphereGeometry(0.046, 22, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), pacMat);
    pacBot.rotation.z = -0.42; pacG.add(pacBot);
    // Inner mouth dark disc caps
    const mouthM = mat.plastic(0x111218, 0.8);
    const mTop = new THREE.Mesh(new THREE.CircleGeometry(0.045, 18), mouthM);
    mTop.rotation.set(Math.PI / 2, 0.42, 0); pacTop.add(mTop);
    const mBot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 18), mouthM);
    mBot.rotation.set(-Math.PI / 2, -0.42, 0); pacBot.add(mBot);
    // Two glowing retro ghosts (Cyan Inky & Pink Pinky) with scalloped skirts & crisp eyes
    [[0.538, 0.098, NEON.cyan], [0.582, 0.140, NEON.pink]].forEach(function (gh) {
        cyl(0.022, 0.024, 0.044, 16, mat.emissive(gh[2], 1.7), gh[0], sy + 0.042, gh[1], sh);
        sph(0.022, 16, mat.emissive(gh[2], 1.7), gh[0], sy + 0.064, gh[1], sh);
        for (let si = -1; si <= 1; si++) {
            sph(0.009, 8, mat.emissive(gh[2], 1.7), gh[0] + si * 0.014, sy + 0.022, gh[1], sh).castShadow = false;
        }
        sph(0.0068, 8, whiteM, gh[0] - 0.008, sy + 0.066, gh[1] + 0.019, sh);
        sph(0.0068, 8, whiteM, gh[0] + 0.008, sy + 0.066, gh[1] + 0.019, sh);
        sph(0.0034, 6, mat.plastic(0x1d4ed8, 0.2), gh[0] - 0.010, sy + 0.066, gh[1] + 0.024, sh);
        sph(0.0034, 6, mat.plastic(0x1d4ed8, 0.2), gh[0] + 0.006, sy + 0.066, gh[1] + 0.024, sh);
    });

    // 7. (+0.74): Grand Cyber Championship Gold Cup on Marble Plinth with Engraved Plaque
    box(0.106, 0.018, 0.106, darkBase, 0.74, sy + 0.009, 0.12, sh);
    box(0.088, 0.018, 0.088, mat.plastic(0x1f2937, 0.3), 0.74, sy + 0.026, 0.12, sh);
    box(0.058, 0.012, 0.004, goldM, 0.74, sy + 0.014, 0.174, sh).castShadow = false; // engraved brass nameplate
    cyl(0.022, 0.036, 0.038, 16, goldM, 0.74, sy + 0.052, 0.12, sh);
    const cupCollar = ring(0.024, 0.005, 16, goldM, 0.74, sy + 0.072, 0.12, sh);
    cupCollar.rotation.x = Math.PI / 2;
    cyl(0.058, 0.026, 0.092, 20, goldM, 0.74, sy + 0.118, 0.12, sh);
    const cupRim = ring(0.058, 0.005, 20, goldM, 0.74, sy + 0.163, 0.12, sh);
    cupRim.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
        const ch = ring(0.033, 0.0065, 14, goldM, 0.74 + s * 0.056, sy + 0.124, 0.12, sh);
        ch.rotation.y = Math.PI / 2;
    }
    const shelfCupGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.020, 0), mat.emissive(NEON.lime, 2.2));
    shelfCupGem.position.set(0.74, sy + 0.184, 0.12); shelfCupGem.castShadow = false; sh.add(shelfCupGem);

    crib3d.ticks.push(function (t) {
        back.material.emissiveIntensity = 0.7 + Math.sin(t * 0.7) * 0.3;
        lip2.material.emissiveIntensity = 1.6 + Math.sin(t * 1.3) * 0.5;
        for (let i = 0; i < spinningRelics.length; i++) {
            spinningRelics[i].rotation.y = t * (0.9 + i * 0.15);
        }
    });
    made.push(interactive(sh, '\u{1F9F8} COLLECTIBLE SHELF // RETRO GAMING & CYBER GEAR',
                          collectiblesAction, NEON.cyan));

    // --- one bar stool, so the counter reads as somewhere you sit
    /* Placed from the counter's own frame, not world axes: bar-local
       (-0.10, 0.76), which is 0.76m out from the counter's centre line - far
       enough to clear the 0.34m foot rail plus the 0.185m base - and turned
       BAR_FACING + PI so the low backrest is to the room and the seat looks
       at the taps. It used to stand at world (-2.05, 5.62) facing +z, which
       was alongside the old counter's end and pointing away from it. */
    const st = group('barStool', -2.12, 0, 5.82);
    st.rotation.y = BAR_FACING + Math.PI;
    cyl(0.165, 0.185, 0.030, 16, mat.metal(0x55606e, 0.3), 0, 0.015, 0, st);
    cyl(0.038, 0.038, 0.58, 12, mat.metal(0x8e97a6, 0.25), 0, 0.31, 0, st);
    const footring = ring(0.135, 0.014, 14, mat.metal(0xb98a3c, 0.3), 0, 0.20, 0, st);
    footring.rotation.x = Math.PI / 2; footring.castShadow = true;
    cyl(0.175, 0.175, 0.070, 18, mat.fabric(0x3a1f52), 0, 0.635, 0, st);
    const seatLed = ring(0.172, 0.008, 18, mat.emissive(NEON.pink, 1.5), 0, 0.600, 0, st);
    seatLed.rotation.x = Math.PI / 2; seatLed.castShadow = false;
    // low backrest
    const brest = box(0.26, 0.17, 0.035, mat.fabric(0x3a1f52), 0, 0.745, -0.145, st);
    brest.rotation.x = 0.18;
    made.push(interactive(st, '\u{1FA91} BAR STOOL // PULL UP TO THE MINI-BAR',
                          function () {
                              if (window.openMiniBar) { window.openMiniBar(); }
                              else if (window.openWindow) { window.openWindow('win-deck'); }
                              window.playSfx && window.playSfx('click');
                          }, NEON.warm));

    return made;
}

/* ---- 9E. ADOPTABLE PET SPOTLIGHT DIGITAL EASEL (2.05, -1.55) -------------
   Freestanding glowing kiosk right beside the Adoption Teleporter Pod so real-
   life adoptable dogs have a front-and-center spotlight in the Digital Crib. */
function buildAdoptSpotlightStand() {
    const g = group('adoptSpotlightStand', 2.05, 0, -1.55);
    g.rotation.y = -0.28;

    const frameM = mat.metal(0x1a162b, 0.35);
    const chromeM = mat.metal(0xcbd5e1, 0.20);
    // Weighted pedestal base with warm heart-pink underglow
    box(0.76, 0.06, 0.44, frameM, 0, 0.03, 0, g);
    box(0.80, 0.016, 0.48, mat.emissive(NEON.pink, 1.9), 0, 0.010, 0, g).castShadow = false;
    // Twin angled aluminum easel uprights
    [-0.26, 0.26].forEach(function (sx) {
        const leg = cyl(0.018, 0.022, 1.48, 12, chromeM, sx, 0.76, -0.04, g);
        leg.rotation.x = -0.10;
        const brace = cyl(0.014, 0.016, 1.15, 10, frameM, sx, 0.54, -0.17, g);
        brace.rotation.x = 0.26;
    });
    // Display housing bezel + glowing neon border rails
    const panelG = new THREE.Group();
    panelG.position.set(0, 1.10, 0.03);
    panelG.rotation.x = -0.10;
    g.add(panelG);

    box(0.82, 1.04, 0.05, frameM, 0, 0, 0, panelG);
    box(0.84, 0.020, 0.058, mat.emissive(NEON.pink, 2.0), 0,  0.525, 0, panelG).castShadow = false;
    box(0.84, 0.020, 0.058, mat.emissive(NEON.cyan, 1.9), 0, -0.525, 0, panelG).castShadow = false;
    // Glowing heart/paw badge topper
    const topper = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.068, 0),
        mat.emissive(NEON.pink, 2.1)
    );
    topper.scale.set(1.2, 1.0, 0.5);
    topper.position.set(0, 0.61, 0);
    topper.castShadow = false;
    panelG.add(topper);

    // Live-updating Canvas screen showing This Month's Adoptable Pet!
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 640;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const screenMat = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.92, roughness: 0.22, metalness: 0.05
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.94), screenMat);
    screenMesh.position.set(0, 0, 0.028);
    panelG.add(screenMesh);

    function drawSpotlightBoard(data) {
        const d = (data && typeof data === 'object' && !Array.isArray(data)) ? data : {};
        const strField = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
        const headline = (strField(d.headline, 120) || "THIS MONTH'S SPOTLIGHT FOR ADOPTABLE PET!").toUpperCase();
        const petName  = strField(d.name, 80) || 'LUCKY — FEATURED RESCUE PUP';
        const meta     = [strField(d.breed, 60), strField(d.age, 40), strField(d.location, 60)].filter(Boolean).join(' • ') || 'ADOPTABLE DOG • PASTE REAL LISTING LINK';
        const desc     = strField(d.description, 400) || 'Click to view the adoption link preview, meet this month\'s rescue dog, or edit with Crew Admin!';

        const grad = ctx.createLinearGradient(0, 0, 0, 640);
        grad.addColorStop(0, '#190b2e');
        grad.addColorStop(0.55, '#0b1328');
        grad.addColorStop(1, '#150822');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 640);

        // Subtle cyber grid
        ctx.strokeStyle = 'rgba(0,243,255,0.10)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 512; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 640); ctx.stroke(); }
        for (let j = 0; j < 640; j += 32) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(512, j); ctx.stroke(); }

        // Top banner ribbon
        ctx.fillStyle = '#ff00a0';
        ctx.fillRect(20, 20, 472, 66);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('❤ ADOPTABLE PET SPOTLIGHT ❤', 256, 48);
        ctx.font = 'bold 14px monospace';
        ctx.fillStyle = '#fff01f';
        ctx.fillText(headline.slice(0, 38), 256, 72);

        // Central glowing paw-heart emblem box
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 4;
        ctx.fillStyle = 'rgba(10, 24, 44, 0.85)';
        ctx.fillRect(46, 108, 420, 250);
        ctx.strokeRect(46, 108, 420, 250);

        ctx.fillStyle = '#ff5fa2';
        ctx.font = 'bold 96px sans-serif';
        ctx.fillText('🐾', 256, 232);
        ctx.fillStyle = '#39ff14';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(petName.slice(0, 24).toUpperCase(), 256, 304);
        ctx.fillStyle = '#9be7ff';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(meta.slice(0, 42), 256, 338);

        // Description lines
        ctx.fillStyle = '#e2f1ff';
        ctx.font = '18px sans-serif';
        const words = desc.split(/\s+/);
        let line = '', y = 406, lines = 0;
        for (let i = 0; i < words.length && lines < 4; i++) {
            const test = line ? line + ' ' + words[i] : words[i];
            if (ctx.measureText(test).width > 430) {
                ctx.fillText(line, 256, y);
                line = words[i]; y += 28; lines++;
            } else { line = test; }
        }
        if (line && lines < 4) ctx.fillText(line, 256, y);

        // Bottom CTA pill
        ctx.fillStyle = '#39ff14';
        ctx.fillRect(66, 548, 380, 56);
        ctx.fillStyle = '#081018';
        ctx.font = 'bold 22px monospace';
        ctx.fillText('CLICK TO VIEW & ADOPT ↗', 256, 584);
        tex.needsUpdate = true;
    }

    // Load persisted spotlight if present
    let initialData = null;
    try {
        const raw = localStorage.getItem('cybercritters_adopt_spotlight_v1');
        if (raw) {
            const p = JSON.parse(raw);
            if (p && typeof p === 'object' && !Array.isArray(p)) initialData = p;
        }
    } catch (_) {}
    drawSpotlightBoard(initialData);
    window.updateSpotlightBoard3D = drawSpotlightBoard;

    crib3d.ticks.push(function (t) {
        topper.rotation.y = t * 1.4;
        topper.position.y = 0.61 + Math.sin(t * 2.4) * 0.015;
    });

    interactive(g, '❤️ THIS MONTH\'S ADOPTABLE PET SPOTLIGHT // VIEW & EDIT',
                function () {
                    window.playSfx && window.playSfx('click');
                    if (window.openAdoptSpotlight) window.openAdoptSpotlight();
                    else if (window.openWindow) window.openWindow('win-adopt');
                }, NEON.pink);
    return g;
}

/* ---- the one entry point, called from boot ----------------------------- */
function buildLoungeAttractions() {
    buildPoolTable();
    buildRacingCockpit();
    buildFoosball();
    buildHoopsCabinet();
    buildDartboard();
    buildCinemaWall();
    buildBarCounter();
    buildBarGantry();
    buildAgilityArea();
    buildMerchRack();
    buildHoloPedestal();
    buildClawMachine();
    buildGameCubeStation();
    try { buildCyberCrtTv(); } catch (err) { console.error('[crib3d] buildCyberCrtTv failed:', err); }
    buildKingOfRedLions();
    buildLoungeDisplay();
    buildTrophyDisplays();
    buildAdoptSpotlightStand();
}

// ---------------------------------------------------------------
// APPLIANCES: mini-fridge, 3D printer, server rack
// ---------------------------------------------------------------
function buildAppliances() {
    // --- Detailed RGB gamer mini-fridge (IGGY BEER & chilled cans!)
    const fr = group('fridge', -3.25, 0, 1.95);
    fr.rotation.y = 0.5;
    const frBodyM = mat.metal(0x161322, 0.36);
    const frChrome = mat.alu(0xc0c8d8);
    // Leveling feet + insulated cabinet body + lower ventilated kick grille
    [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.24], [0.25, 0.24]].forEach(function (ft) {
        cyl(0.024, 0.028, 0.024, 10, mat.rubber(0x111218), ft[0], 0.012, ft[1], fr);
    });
    box(0.62, 0.84, 0.60, frBodyM, 0, 0.44, 0, fr);
    // Top rubberized coaster mat edge + chrome trim lip
    box(0.64, 0.024, 0.62, mat.plastic(0x231d36, 0.40), 0, 0.87, 0, fr);
    box(0.016, 0.016, 0.56, mat.emissive(0xfbbf24, 1.8), 0.315, 0.865, 0, fr).castShadow = false;
    // Lower front compressor vent grille bars
    box(0.016, 0.11, 0.52, mat.plastic(0x0b0c12, 0.6), 0.312, 0.08, 0, fr);
    for (let gv = 0; gv < 4; gv++) {
        box(0.020, 0.008, 0.48, frChrome, 0.316, 0.048 + gv * 0.020, 0, fr).castShadow = false;
    }
    // Framed glass door + aluminum bezel + digital thermostat header ("36°F · IGGY CHILL")
    const door = box(0.026, 0.72, 0.56, mat.plastic(0x1c162c, 0.36), 0.315, 0.49, 0, fr);
    const frHdrCv = document.createElement('canvas'); frHdrCv.width = 256; frHdrCv.height = 48;
    const fhx = frHdrCv.getContext('2d');
    fhx.fillStyle = '#090d18'; fhx.fillRect(0, 0, 256, 48);
    fhx.strokeStyle = '#fbbf24'; fhx.lineWidth = 4; fhx.strokeRect(2, 2, 252, 44);
    fhx.fillStyle = '#fbbf24'; fhx.font = 'bold 20px monospace'; fhx.textAlign = 'left'; fhx.fillText('IGGY BEER', 14, 31);
    fhx.fillStyle = '#38bdf8'; fhx.font = 'bold 18px monospace'; fhx.textAlign = 'right'; fhx.fillText('36°F', 242, 31);
    const frHdrTex = new THREE.CanvasTexture(frHdrCv); frHdrTex.colorSpace = THREE.SRGBColorSpace;
    const frHdr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.072),
        new THREE.MeshStandardMaterial({ map: frHdrTex, emissiveMap: frHdrTex, emissive: 0xffffff, emissiveIntensity: 0.9 })
    );
    frHdr.rotation.y = Math.PI / 2; frHdr.position.set(0.333, 0.79, 0); fr.add(frHdr);

    // Tempered glass window + perimeter aluminum trim
    box(0.014, 0.54, 0.40, mat.tintGlass(0x0b1622), 0.331, 0.46, 0, fr).castShadow = false;
    box(0.020, 0.018, 0.43, frChrome, 0.331, 0.73, 0, fr).castShadow = false;
    box(0.020, 0.018, 0.43, frChrome, 0.331, 0.19, 0, fr).castShadow = false;
    box(0.020, 0.56, 0.018, frChrome, 0.331, 0.46, -0.205, fr).castShadow = false;
    box(0.020, 0.56, 0.018, frChrome, 0.331, 0.46,  0.205, fr).castShadow = false;
    // Vertical RGB edge light + interior warm amber LED strips
    box(0.018, 0.70, 0.018, rgbMat(2.0), 0.332, 0.49, 0.272, fr).castShadow = false;
    box(0.014, 0.52, 0.014, mat.emissive(0xfbbf24, 1.5), 0.22, 0.46, -0.18, fr).castShadow = false;
    box(0.014, 0.52, 0.014, mat.emissive(NEON.cyan, 1.4), 0.22, 0.46,  0.18, fr).castShadow = false;
    // Brushed vertical pull handle with standoffs
    cyl(0.012, 0.012, 0.24, 10, frChrome, 0.352, 0.46, -0.24, fr);
    box(0.028, 0.014, 0.016, frChrome, 0.338, 0.56, -0.24, fr).castShadow = false;
    box(0.028, 0.014, 0.016, frChrome, 0.338, 0.36, -0.24, fr).castShadow = false;
    // Interior steel wire shelves
    [0.24, 0.48].forEach(function (sy2) {
        box(0.28, 0.008, 0.42, frChrome, 0.10, sy2, 0, fr).castShadow = false;
    });
    // Top shelf: 3 detailed amber-gold IGGY BEER craft bottles w/ crown caps; bottom shelf: chilled energy cans
    for (let i = 0; i < 3; i++) {
        const iz = -0.13 + i * 0.13;
        cyl(0.030, 0.032, 0.118, 16, mat.glass(0xd97706, 0.24), 0.10, 0.545, iz, fr);
        cyl(0.0325, 0.0325, 0.046, 16, mat.emissive(0xfbbf24, 1.25), 0.10, 0.542, iz, fr).castShadow = false;
        cyl(0.013, 0.025, 0.046, 12, mat.glass(0xb45309, 0.28), 0.10, 0.625, iz, fr);
        cyl(0.014, 0.014, 0.012, 12, frChrome, 0.10, 0.652, iz, fr).castShadow = false;
        // Bottom shelf: chilled neon cans with silver lids
        const cCol = [NEON.cyan, NEON.lime, NEON.pink][i];
        cyl(0.030, 0.030, 0.108, 14, mat.metal(0x091320, 0.28), 0.10, 0.30, iz, fr);
        cyl(0.031, 0.031, 0.036, 14, mat.emissive(cCol, 1.4), 0.10, 0.30, iz, fr).castShadow = false;
        cyl(0.030, 0.030, 0.010, 14, frChrome, 0.10, 0.356, iz, fr).castShadow = false;
    }
    fr.name = 'fridge';
    pinFraming(fr, 0, 0.40);
    interactive(fr, '🍺 GAMER MINI-FRIDGE // IGGY BEER & CHILLED CANS',
                function () {
                    if (window.openMiniFridge) { window.openMiniFridge(); }
                    else if (window.openMiniBar) { window.openMiniBar(); }
                }, 0xfbbf24);

    // --- Detailed Enclosed CoreXY Cyber 3D Printer Workstation ---
    const pr = group('printer', -3.35, 0, -0.75);
    pr.rotation.y = 0.65;
    const prSteel = mat.metal(0x232730, 0.38);
    const prAlu   = mat.alu(0xa8b2c2);
    const prDark  = mat.plastic(0x141720, 0.48);

    // Workbench top, sturdy frame legs, cross-bracing & lower storage shelf
    box(0.84, 0.055, 0.64, pbr('dark_wood', { repeat: [1, 1], rough: 0.68 }), 0, 0.70, 0, pr);
    box(0.76, 0.025, 0.56, prSteel, 0, 0.22, 0, pr); // lower steel shelf
    [-0.35, 0.35].forEach(function (x) {
        box(0.05, 0.69, 0.05, prSteel, x, 0.345, -0.24, pr);
        box(0.05, 0.69, 0.05, prSteel, x, 0.345,  0.24, pr);
        box(0.06, 0.016, 0.06, prDark, x, 0.008, -0.24, pr); // rubber leveling feet
        box(0.06, 0.016, 0.06, prDark, x, 0.008,  0.24, pr);
    });
    // Spare filament spool storage boxes on lower shelf
    [[-0.18, NEON.pink], [0.02, NEON.lime], [0.22, NEON.yellow]].forEach(function (sp) {
        box(0.16, 0.16, 0.075, mat.plastic(0x1e2432, 0.45), sp[0], 0.312, -0.02, pr);
        box(0.12, 0.022, 0.006, mat.emissive(sp[1], 1.1), sp[0], 0.33, 0.019, pr).castShadow = false;
    });

    // Printer main electronics chassis base
    box(0.48, 0.12, 0.46, prSteel, 0, 0.79, 0, pr);
    box(0.44, 0.018, 0.42, prDark, 0, 0.858, 0, pr);
    // Front angled LCD controller screen + click-wheel knob + SD card slot
    const lcdGroup = new THREE.Group();
    lcdGroup.position.set(0.02, 0.79, 0.242);
    lcdGroup.rotation.x = -0.35;
    pr.add(lcdGroup);
    box(0.24, 0.088, 0.024, prDark, 0, 0, 0, lcdGroup);
    const prLcdCv = document.createElement('canvas'); prLcdCv.width = 256; prLcdCv.height = 96;
    const prLx = prLcdCv.getContext('2d');
    prLx.fillStyle = '#041224'; prLx.fillRect(0, 0, 256, 96);
    prLx.strokeStyle = '#00f3ff'; prLx.lineWidth = 4; prLx.strokeRect(3, 3, 250, 90);
    prLx.fillStyle = '#facc15'; prLx.font = 'bold 16px monospace'; prLx.fillText('IGGY_BUST.GCODE', 14, 24);
    prLx.fillStyle = '#39ff14'; prLx.font = 'bold 15px monospace'; prLx.fillText('NOZ 208°C  BED 60°C', 14, 48);
    prLx.fillStyle = '#1e293b'; prLx.fillRect(14, 62, 178, 16);
    prLx.fillStyle = '#00f3ff'; prLx.fillRect(14, 62, 118, 16);
    prLx.fillStyle = '#ffffff'; prLx.font = 'bold 14px monospace'; prLx.fillText('66%', 202, 76);
    const prLcdTex = new THREE.CanvasTexture(prLcdCv); prLcdTex.colorSpace = THREE.SRGBColorSpace;
    const prLcdFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.165, 0.062),
        new THREE.MeshStandardMaterial({ map: prLcdTex, emissiveMap: prLcdTex, emissive: 0xffffff, emissiveIntensity: 0.85 })
    );
    prLcdFace.position.set(-0.024, 0, 0.013); lcdGroup.add(prLcdFace);
    const prLcdKnob = cyl(0.014, 0.015, 0.018, 16, prAlu, 0.084, 0, 0.018, lcdGroup);
    prLcdKnob.rotation.x = Math.PI / 2;
    box(0.036, 0.006, 0.006, mat.emissive(NEON.cyan, 1.8), 0.084, -0.028, 0.013, lcdGroup).castShadow = false;

    // 4 Corner aluminum extrusions forming the CoreXY enclosure cube
    [[-0.22, -0.20], [0.22, -0.20], [-0.22, 0.20], [0.22, 0.20]].forEach(function (c) {
        box(0.028, 0.56, 0.028, prAlu, c[0], 1.13, c[1], pr);
    });
    // Upper frame perimeter + interior overhead LED light bar
    box(0.468, 0.026, 0.028, prAlu, 0, 1.40, -0.20, pr);
    box(0.468, 0.026, 0.028, prAlu, 0, 1.40,  0.20, pr);
    box(0.028, 0.026, 0.40, prAlu, -0.22, 1.40, 0, pr);
    box(0.028, 0.026, 0.40, prAlu,  0.22, 1.40, 0, pr);
    const ledBar = box(0.38, 0.010, 0.016, mat.emissive(0xe0f2fe, 1.8), 0, 1.384, 0.16, pr);
    ledBar.castShadow = false;
    // Translucent acrylic side enclosure panels
    const acrMat = mat.glass(0xdaf0ff, 0.10);
    box(0.006, 0.50, 0.36, acrMat, -0.22, 1.13, 0, pr).castShadow = false;
    box(0.006, 0.50, 0.36, acrMat,  0.22, 1.13, 0, pr).castShadow = false;
    box(0.40, 0.50, 0.006, mat.plastic(0x161a24, 0.5), 0, 1.13, -0.20, pr); // rear panel
    // Twin vertical Z lead screws
    [-0.18, 0.18].forEach(function (x) { cyl(0.007, 0.007, 0.52, 8, mat.metal(0xc0c6d0, 0.25), x, 1.12, -0.16, pr); });

    // Textured PEI magnetic build plate with grid texture + corner leveling thumb wheels
    const bedCv = document.createElement('canvas'); bedCv.width = 256; bedCv.height = 256;
    const bx = bedCv.getContext('2d');
    bx.fillStyle = '#181c26'; bx.fillRect(0, 0, 256, 256);
    bx.strokeStyle = 'rgba(250,204,21,0.38)'; bx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
        bx.beginPath(); bx.moveTo(i, 0); bx.lineTo(i, 256); bx.stroke();
        bx.beginPath(); bx.moveTo(0, i); bx.lineTo(256, i); bx.stroke();
    }
    bx.strokeStyle = '#facc15'; bx.lineWidth = 4; bx.strokeRect(6, 6, 244, 244);
    const bedTex = new THREE.CanvasTexture(bedCv); bedTex.colorSpace = THREE.SRGBColorSpace;
    box(0.36, 0.012, 0.34, prSteel, 0, 0.905, 0, pr);
    const bedTop = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.32),
        new THREE.MeshStandardMaterial({ map: bedTex, roughness: 0.42, metalness: 0.35 })
    );
    bedTop.rotation.x = -Math.PI / 2; bedTop.position.set(0, 0.912, 0); pr.add(bedTop);
    [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]].forEach(function (w) {
        cyl(0.016, 0.016, 0.010, 12, prDark, w[0], 0.882, w[1], pr);
    });

    // Multi-layered glowing 3D print in progress (cyber figurine layers)
    const printObj = new THREE.Group();
    printObj.position.set(0, 0.912, 0);
    pr.add(printObj);
    const printMat = mat.emissive(NEON.cyan, 0.95);
    const pLayers = [
        cyl(0.056, 0.062, 0.020, 16, printMat, 0, 0.010, 0, printObj),
        cyl(0.044, 0.050, 0.038, 16, printMat, 0, 0.039, 0, printObj),
        sph(0.040, 14, printMat, 0, 0.082, 0.004, printObj)
    ];
    pLayers.forEach(m => m.castShadow = false);

    // Side-mounted filament spool holder + wound neon cyan filament spool + Bowden tube
    const spHolder = new THREE.Group();
    spHolder.position.set(-0.30, 1.24, -0.02);
    pr.add(spHolder);
    box(0.11, 0.018, 0.026, prSteel, 0.04, 0, 0, spHolder);
    const spOuter1 = cyl(0.085, 0.085, 0.008, 22, prDark, -0.02, 0, 0, spHolder); spOuter1.rotation.z = Math.PI / 2;
    const spOuter2 = cyl(0.085, 0.085, 0.008, 22, prDark,  0.035, 0, 0, spHolder); spOuter2.rotation.z = Math.PI / 2;
    const spFil = cyl(0.072, 0.072, 0.048, 22, mat.emissive(NEON.cyan, 0.8), 0.008, 0, 0, spHolder); spFil.rotation.z = Math.PI / 2;
    const bowdenTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.29, 1.30, -0.02),
            new THREE.Vector3(-0.24, 1.48, -0.04),
            new THREE.Vector3(-0.08, 1.45, -0.02),
            new THREE.Vector3( 0.0,  1.22,  0.0)
        ]), 24, 0.0045, 8, false),
        mat.plastic(0xe2e8f0, 0.35)
    );
    pr.add(bowdenTube);

    // Animated X/Y Gantry & detailed Extruder / Hotend carriage
    const gantry = new THREE.Group();
    gantry.position.set(0, 1.06, -0.02);
    pr.add(gantry);
    box(0.42, 0.024, 0.028, prAlu, 0, 0, 0, gantry); // X rail
    const stepper = box(0.042, 0.042, 0.042, prDark, -0.20, 0, -0.01, gantry);
    const nozzle = new THREE.Group();
    nozzle.position.set(0, -0.02, 0.024);
    gantry.add(nozzle);
    box(0.068, 0.072, 0.056, prDark, 0, 0.020, 0, nozzle);            // extruder shroud
    box(0.036, 0.036, 0.014, mat.metal(0x3a4150, 0.35), 0, 0.022, 0.030, nozzle); // cooling fan
    box(0.026, 0.018, 0.026, mat.metal(0xb45309, 0.3), 0, -0.022, 0, nozzle);     // copper heat block
    const nozTip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.020, 10), mat.metal(0xd97706, 0.25));
    nozTip.rotation.x = Math.PI; nozTip.position.set(0, -0.040, 0); nozzle.add(nozTip);
    const hotGlow = sph(0.007, 8, mat.emissive(0xff6b00, 2.5), 0, -0.046, 0, nozzle);
    hotGlow.castShadow = false;

    // Workbench side tool clutter: scraper spatula & flush cutters
    const spat = new THREE.Group();
    spat.position.set(0.32, 0.730, 0.14);
    spat.rotation.y = 0.42;
    pr.add(spat);
    box(0.022, 0.014, 0.085, mat.plastic(0xfacc15, 0.45), 0, 0.007, -0.04, spat); // yellow handle
    box(0.036, 0.003, 0.058, mat.metal(0xcbd5e1, 0.2), 0, 0.003, 0.03, spat);     // steel blade
    const cutters = new THREE.Group();
    cutters.position.set(0.33, 0.730, -0.06);
    cutters.rotation.y = -0.35;
    pr.add(cutters);
    box(0.012, 0.010, 0.075, mat.plastic(0x00a8e8, 0.45), -0.010, 0.005, 0, cutters).rotation.y = 0.12;
    box(0.012, 0.010, 0.075, mat.plastic(0x00a8e8, 0.45),  0.010, 0.005, 0, cutters).rotation.y = -0.12;

    crib3d.ticks.push(function (t) {
        gantry.position.z = Math.sin(t * 1.1) * 0.085;
        nozzle.position.x = Math.cos(t * 3.2) * 0.052;
        gantry.position.y = 1.035 + ((t * 0.012) % 0.065);
        hotGlow.material.emissiveIntensity = 1.9 + Math.sin(t * 6.0) * 0.7;
        ledBar.material.emissiveIntensity = 1.65 + Math.sin(t * 1.5) * 0.25;
        spFil.rotation.x = t * 0.35;
    });
    pr.name = 'printer';
    pinFraming(pr, -0.20, 0);
    interactive(pr, '🖨️ 3D PRINTER // PLAY CYBER 3D PRINT LAB',
                function () {
                    if (window.openPrinterGame) { window.openPrinterGame(); }
                    else if (window.inspectGamerGear) { window.inspectGamerGear('printer'); }
                }, NEON.yellow);

    // --- ULTRA-DETAILED, OPTIMIZED CYBERCRITTERS SERVER RACK (CRITTER-NET // RACK 01) ---
    const sv = group('server', 1.45, 0, -3.30);
    sv.rotation.y = -0.85;

    const rackBlk   = mat.metal(0x13161e, 0.44);
    const rackTrim  = mat.metal(0x272d3c, 0.36);
    const rackSteel = mat.metal(0x6b7485, 0.28);
    const rackDark  = mat.plastic(0x0d1016, 0.50);

    // Outer open-frame structural cabinet (corner posts, top/bottom plates, recessed side mesh panels)
    box(0.64, 0.05, 0.62, rackBlk, 0, 0.025, 0, sv);   // heavy base plinth
    box(0.64, 0.05, 0.62, rackBlk, 0, 1.655, 0, sv);   // top roof frame
    // 4 heavy steel leveling feet
    [[-0.27, -0.25], [0.27, -0.25], [-0.27, 0.25], [0.27, 0.25]].forEach(function (rf) {
        cyl(0.028, 0.032, 0.022, 10, rackSteel, rf[0], 0.011, rf[1], sv).castShadow = false;
    });
    // Back solid perforated chassis panel + side perforated mesh CanvasTexture
    const meshCv = document.createElement('canvas');
    meshCv.width = 256; meshCv.height = 512;
    const mx = meshCv.getContext('2d');
    mx.fillStyle = '#141822'; mx.fillRect(0, 0, 256, 512);
    mx.fillStyle = '#07090e';
    for (let py = 12; py < 500; py += 12) {
        for (let px = 12; px < 244; px += 12) {
            mx.fillRect(px, py, 6, 6);
        }
    }
    const rackMeshTex = new THREE.CanvasTexture(meshCv);
    rackMeshTex.colorSpace = THREE.SRGBColorSpace;
    const rackMeshMat = new THREE.MeshStandardMaterial({ map: rackMeshTex, roughness: 0.56, metalness: 0.42 });
    box(0.62, 1.60, 0.03, rackBlk, 0, 0.84, -0.295, sv); // rear wall
    const leftSide = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.54), rackMeshMat);
    leftSide.rotation.y = -Math.PI / 2; leftSide.position.set(-0.318, 0.84, 0); sv.add(leftSide);
    const rightSide = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.54), rackMeshMat);
    rightSide.rotation.y = Math.PI / 2; rightSide.position.set(0.318, 0.84, 0); sv.add(rightSide);

    // 4 vertical steel mounting rails with rack-unit screw holes + vertical cyan LED accent strips
    [[-0.285, 0.285], [0.285, 0.285], [-0.285, -0.265], [0.285, -0.265]].forEach(function (rp) {
        box(0.038, 1.60, 0.038, rackBlk, rp[0], 0.84, rp[1], sv).castShadow = false;
    });
    // Vertical steel inner mounting rails with crisp screw dots
    [-0.258, 0.258].forEach(function (rx) {
        box(0.022, 1.50, 0.014, rackSteel, rx, 0.84, 0.268, sv).castShadow = false;
        box(0.012, 1.48, 0.012, mat.emissive(NEON.cyan, 1.5), rx * 1.16, 0.84, 0.295, sv).castShadow = false;
    });
    // Slim vertical cable-management duct fingers on left & right interior
    [-0.242, 0.242].forEach(function (dx) {
        box(0.024, 1.44, 0.036, rackDark, dx, 0.82, 0.22, sv).castShadow = false;
    });

    // Vertical 0U PDU power strip mounted along inner-left rear rail with outlet blocks
    box(0.036, 1.24, 0.032, rackTrim, -0.268, 0.80, -0.18, sv).castShadow = false;
    for (let oi = 0; oi < 8; oi++) {
        box(0.022, 0.034, 0.012, rackDark, -0.248, 0.30 + oi * 0.14, -0.18, sv).castShadow = false;
    }

    // Slim tinted glass front door frame with hinge blocks & vertical lock handle
    const doorGlass = box(0.50, 1.46, 0.008, mat.tintGlass(0x0b1522), 0, 0.84, 0.312, sv);
    doorGlass.castShadow = false;
    [-0.58, 0.0, 0.58].forEach(function (hy) {
        box(0.022, 0.055, 0.020, rackSteel, -0.262, 0.84 + hy, 0.312, sv).castShadow = false; // hinges
    });
    box(0.020, 0.14, 0.024, rackSteel, 0.232, 0.84, 0.324, sv).castShadow = false; // lock handle

    // Top dual exhaust fan tray + cable-entry conduit (clean top profile — no antennas)
    box(0.50, 0.030, 0.44, rackTrim, 0, 1.682, -0.02, sv).castShadow = false;
    [-0.12, 0.12].forEach(function (fx) {
        cyl(0.095, 0.095, 0.016, 18, rackDark, fx, 1.698, -0.02, sv).castShadow = false;
        const tBlade = box(0.15, 0.008, 0.026, rackSteel, fx, 1.706, -0.02, sv);
        tBlade.castShadow = false;
        spinners.push({ mesh: tBlade, speed: 6.5, axis: 'y' });
    });
    cyl(0.045, 0.045, 0.14, 12, rackTrim, -0.18, 1.74, -0.22, sv).castShadow = false; // top conduit

    // Shared batched emissive LED materials (3 materials instead of 28+ separate updates per frame!)
    const ledGrnMat = mat.emissive(NEON.lime, 1.7);
    const ledCynMat = mat.emissive(NEON.cyan, 1.7);
    const ledAmbMat = mat.emissive(0xffaa00, 1.6);

    // Top LCD KVM / Telemetry Console Unit (crisp high-res CanvasTexture)
    const lcdCv = document.createElement('canvas');
    lcdCv.width = 512; lcdCv.height = 128;
    const lx = lcdCv.getContext('2d');
    lx.fillStyle = '#05111a'; lx.fillRect(0, 0, 512, 128);
    lx.strokeStyle = '#00e5ff'; lx.lineWidth = 5; lx.strokeRect(4, 4, 504, 120);
    lx.fillStyle = '#39ff14'; lx.font = 'bold 30px monospace'; lx.textAlign = 'center';
    lx.fillText('CRITTER-NET // RACK 01', 256, 44);
    lx.fillStyle = '#38bdf8'; lx.font = 'bold 20px monospace';
    lx.fillText('CPU 28%  TEMP 34C  NET 9.8G  UPS 100%', 256, 86);
    lx.fillStyle = '#facc15'; lx.fillRect(44, 102, 424, 8);
    lx.fillStyle = '#39ff14'; lx.fillRect(44, 102, 310, 8);
    const lcdTex = new THREE.CanvasTexture(lcdCv);
    lcdTex.colorSpace = THREE.SRGBColorSpace;
    const lcdScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.49, 0.122),
        new THREE.MeshBasicMaterial({ map: lcdTex })
    );
    lcdScreen.position.set(0, 1.545, 0.286);
    sv.add(lcdScreen);

    // Shared CanvasTexture for managed switch faceplates (RJ45 ports + SFP+ fiber cages)
    const swCv = document.createElement('canvas');
    swCv.width = 512; swCv.height = 96;
    const sx = swCv.getContext('2d');
    sx.fillStyle = '#1b212d'; sx.fillRect(0, 0, 512, 96);
    sx.strokeStyle = '#334155'; sx.lineWidth = 3; sx.strokeRect(2, 2, 508, 92);
    for (let pi = 0; pi < 16; pi++) {
        const px = 22 + pi * 24;
        sx.fillStyle = '#090c12';
        sx.fillRect(px, 20, 18, 22);
        sx.fillRect(px, 52, 18, 22);
        sx.fillStyle = (pi % 3 === 0) ? '#39ff14' : '#00e5ff';
        sx.fillRect(px + 2, 14, 6, 4);
        sx.fillStyle = '#ffaa00';
        sx.fillRect(px + 10, 14, 6, 4);
    }
    // 4 SFP+ 10GbE cages on right side
    for (let si = 0; si < 4; si++) {
        sx.fillStyle = '#64748b';
        sx.fillRect(418 + si * 21, 24, 16, 46);
        sx.fillStyle = '#05080d';
        sx.fillRect(421 + si * 21, 28, 10, 38);
    }
    const swTex = new THREE.CanvasTexture(swCv);
    swTex.colorSpace = THREE.SRGBColorSpace;
    const swFaceMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.48, metalness: 0.35 });

    // 2x Top-of-rack 1U/2U Managed Core/Fiber Switches (y = 1.38 & 1.22)
    [1.38, 1.22].forEach(function (sy, idx) {
        box(0.50, 0.11, 0.48, rackTrim, 0, sy, 0.02, sv);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.49, 0.095), swFaceMat);
        face.position.set(0, sy, 0.264); sv.add(face);
        // Tiny batched status LEDs
        for (let j = 0; j < 6; j++) {
            const lm = (j + idx) % 3 === 0 ? ledGrnMat : ((j + idx) % 3 === 1 ? ledCynMat : ledAmbMat);
            box(0.012, 0.010, 0.008, lm, -0.20 + j * 0.06, sy + 0.036, 0.270, sv).castShadow = false;
        }
    });

    // 1U Patch Panel + color-coded curved Cat6/fiber patch cables routed into side ducts (y = 1.08)
    box(0.50, 0.085, 0.46, rackDark, 0, 1.08, 0.02, sv);
    [0x00ffff, 0x39ff14, 0xfacc15, 0xff2a85, 0x38bdf8, 0x39ff14].forEach(function (pcCol, ci) {
        const px = -0.18 + ci * 0.072;
        const ductX = ci < 3 ? -0.225 : 0.225;
        const cable = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
                new THREE.Vector3(px, 1.08, 0.258),
                new THREE.Vector3(px + (ci < 3 ? -0.02 : 0.02), 1.12, 0.302),
                new THREE.Vector3(ductX, 1.24, 0.282),
                new THREE.Vector3(px, 1.35, 0.264)
            ]), 10, 0.0045, 6, false),
            mat.plastic(pcCol, 0.42)
        );
        cable.castShadow = false; sv.add(cable);
    });

    // 2x 2U Compute Blades + 2x 4U Hot-Swap Storage Arrays (caddies, metallic latches, honeycomb vents, batched LEDs)
    [0.92, 0.74, 0.54].forEach(function (ry, row) {
        const uH = row === 2 ? 0.19 : 0.14;
        box(0.50, uH, 0.48, rackTrim, 0, ry, 0.02, sv);
        const bays = row === 2 ? 8 : 6;
        const step = 0.44 / bays;
        for (let b = 0; b < bays; b++) {
            const bx = -0.22 + step * 0.5 + b * step;
            box(step * 0.86, uH * 0.78, 0.018, rackDark, bx, ry, 0.266, sv).castShadow = false;
            // Metallic release latch handle
            box(step * 0.56, 0.010, 0.010, rackSteel, bx, ry - uH * 0.24, 0.278, sv).castShadow = false;
            // Batched activity LED
            const lm = (b + row) % 4 === 0 ? ledAmbMat : ((b + row) % 2 === 0 ? ledGrnMat : ledCynMat);
            box(0.010, 0.010, 0.008, lm, bx - step * 0.22, ry + uH * 0.26, 0.278, sv).castShadow = false;
        }
    });

    // Heavy bottom 4U UPS Battery Backup with crisp status LCD readout (y = 0.24)
    box(0.50, 0.28, 0.49, rackBlk, 0, 0.24, 0.02, sv);
    box(0.46, 0.22, 0.014, rackDark, 0, 0.24, 0.270, sv).castShadow = false;
    const upsCv = document.createElement('canvas');
    upsCv.width = 256; upsCv.height = 96;
    const ux = upsCv.getContext('2d');
    ux.fillStyle = '#07140d'; ux.fillRect(0, 0, 256, 96);
    ux.strokeStyle = '#39ff14'; ux.lineWidth = 4; ux.strokeRect(3, 3, 250, 90);
    ux.fillStyle = '#39ff14'; ux.font = 'bold 26px monospace'; ux.fillText('UPS: 100%', 18, 42);
    ux.fillStyle = '#facc15'; ux.font = 'bold 18px monospace'; ux.fillText('LOAD 32% | 240V', 18, 74);
    const upsTex = new THREE.CanvasTexture(upsCv);
    upsTex.colorSpace = THREE.SRGBColorSpace;
    const upsLcd = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.060),
        new THREE.MeshBasicMaterial({ map: upsTex })
    );
    upsLcd.position.set(-0.12, 0.26, 0.280);
    sv.add(upsLcd);
    // UPS status bar LEDs (batched materials)
    box(0.06, 0.014, 0.010, ledGrnMat, 0.14, 0.29, 0.280, sv).castShadow = false;
    box(0.06, 0.014, 0.010, ledAmbMat, 0.14, 0.25, 0.280, sv).castShadow = false;

    // Lightweight batched LED animation tick (updates only 3 shared materials per frame!)
    crib3d.ticks.push(function (t) {
        ledGrnMat.emissiveIntensity = 1.0 + Math.abs(Math.sin(t * 3.1)) * 1.4;
        ledCynMat.emissiveIntensity = 0.9 + Math.abs(Math.sin(t * 4.4 + 1.2)) * 1.5;
        ledAmbMat.emissiveIntensity = 0.7 + Math.abs(Math.sin(t * 2.2 + 2.4)) * 1.6;
    });

    sv.name = 'server';
    pinFraming(sv, 0.30, 0);
    interactive(sv, '🛡️ SERVER RACK & FIREWALL // OPEN RACK TELEMETRY SOC',
                function () {
                    if (window.openServerRackSOC) { window.openServerRackSOC(); }
                    else if (window.openNetworkRackGame) { window.openNetworkRackGame(); }
                    else if (window.inspectGamerGear) { window.inspectGamerGear('server'); }
                }, NEON.lime);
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
    const pod = group('pod', 3.15, 0, -1.55);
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
    // deck the critter actually stands on — dark cyber-tech pad with subtle
    // glowing rings so the pet's fur, markings, and eyes read cleanly instead
    // of washing out against a bright floor.
    const habDeckCv = document.createElement('canvas');
    habDeckCv.width = 512; habDeckCv.height = 512;
    const hctx = habDeckCv.getContext('2d');
    const hgrad = hctx.createRadialGradient(256, 256, 24, 256, 256, 256);
    hgrad.addColorStop(0, '#182438');
    hgrad.addColorStop(0.55, '#111829');
    hgrad.addColorStop(1, '#090d18');
    hctx.fillStyle = hgrad;
    hctx.fillRect(0, 0, 512, 512);
    hctx.strokeStyle = 'rgba(0, 243, 255, 0.24)';
    hctx.lineWidth = 3;
    [76, 146, 210, 242].forEach(function (rad) {
        hctx.beginPath(); hctx.arc(256, 256, rad, 0, Math.PI * 2); hctx.stroke();
    });
    hctx.strokeStyle = 'rgba(255, 0, 160, 0.14)';
    hctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        hctx.beginPath();
        hctx.moveTo(256 + Math.cos(a) * 76, 256 + Math.sin(a) * 76);
        hctx.lineTo(256 + Math.cos(a) * 242, 256 + Math.sin(a) * 242);
        hctx.stroke();
    }
    const habDeckTex = new THREE.CanvasTexture(habDeckCv);
    habDeckTex.colorSpace = THREE.SRGBColorSpace;
    // deck the critter actually stands on — dark cyber-tech pad with subtle
    // glowing rings so the pet's fur, markings, and eyes read cleanly.
    const habDeckMat = new THREE.MeshStandardMaterial({
        map: habDeckTex, roughness: 0.78, metalness: 0.08
    });
    cyl(1.02, 1.06, 0.06, 48, habDeckMat, 0, 0.23, 0, orb);
    // Hollow torus rim around the deck edge (a solid cylinder previously covered the deck!)
    const habRim = new THREE.Mesh(new THREE.TorusGeometry(1.025, 0.018, 10, 56), rgbMat(1.4));
    habRim.rotation.x = Math.PI / 2;
    habRim.position.y = 0.262;
    habRim.castShadow = false;
    orb.add(habRim);

    // Crystal-clear glass hemisphere + sleek 4-arch titanium frame (replacing
    // the heavy 8-bar cage so the pet has an unobstructed hero showcase view)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(HAB.R, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2),
                                new THREE.MeshPhysicalMaterial({
                                    color: 0xdaf6ff, roughness: 0.05, metalness: 0.0,
                                    transparent: true, opacity: 0.10,
                                    clearcoat: 1, clearcoatRoughness: 0.04,
                                    envMapIntensity: 0.75, side: THREE.DoubleSide,
                                    depthWrite: false }));
    dome.renderOrder = 2;
    dome.position.y = HAB.FLOOR; dome.castShadow = false; dome.name = 'habitatDome'; orb.add(dome);
    for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(HAB.R, 0.011, 6, 44, Math.PI),
                                   mat.alu(0x7c86a3));
        rib.position.y = HAB.FLOOR;
        rib.rotation.set(0, (i / 4) * Math.PI + Math.PI / 8, 0);
        rib.castShadow = false; orb.add(rib);
    }
    // base ring + crown of the frame
    const crown = new THREE.Mesh(new THREE.TorusGeometry(HAB.R * 0.24, 0.016, 8, 28), mat.alu(0x7c86a3));
    crown.position.y = HAB.FLOOR + HAB.R * 0.968; crown.rotation.x = Math.PI / 2;
    crown.castShadow = false; orb.add(crown);
    const springRing = new THREE.Mesh(new THREE.TorusGeometry(HAB.R, 0.020, 8, 48), mat.alu(0x7c86a3));
    springRing.position.y = HAB.FLOOR; springRing.rotation.x = Math.PI / 2;
    springRing.castShadow = false; orb.add(springRing);

    // Balanced studio lighting inside the dome (permanent lights so switching
    // pets never triggers a Three.js scene-wide shader recompile freeze!)
    habitatLight = new THREE.PointLight(0xd8f4ff, 1.05, 3.2, 2.0);
    habitatLight.position.set(-0.20, HAB.FLOOR + 0.78, -0.15);
    orb.add(habitatLight);
    const habFill = new THREE.PointLight(0xffe8cf, 1.15, 2.8, 2.0);
    habFill.position.set(0.32, HAB.FLOOR + 0.56, 0.78);
    orb.add(habFill);

    // --- Dog & critter toys arranged neatly around the dome perimeter ---
    buildDomeToys(orb);

    // Live-updating yellow nameplate bar on the plinth displaying the active critter's name
    box(0.70, 0.135, 0.032, mat.plastic(0x120c1f), 0, 0.17, 1.10, orb);
    const npCv = document.createElement('canvas');
    npCv.width = 512; npCv.height = 96;
    const npCtx = npCv.getContext('2d');
    const npTex = new THREE.CanvasTexture(npCv);
    npTex.colorSpace = THREE.SRGBColorSpace;
    const npMat = new THREE.MeshStandardMaterial({
        map: npTex, emissiveMap: npTex, emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.92, roughness: 0.28, metalness: 0.05
    });
    const npPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.105), npMat);
    npPlate.position.set(0, 0.17, 1.122);
    npPlate.castShadow = false;
    orb.add(npPlate);

    const CRITTER_LABELS = {
        iggybyte:  'IGGY-BYTE',
        kodavolt:  'BLIZZARD-BOLT',
        gettyspaghetti: 'GEDDY-SPAGHETTI',
        hamster: 'HAMSTER-PLUMBER',
        bramcore:  'BRAM-CORE',
        spikenode: 'SPIKE-NODE'
    };
    window.updateHabitatNameplate = function (idOrName) {
        const key = String(idOrName || 'iggybyte').toLowerCase();
        const label = CRITTER_LABELS[key] || String(idOrName || 'IGGY-BYTE').toUpperCase();
        // Bright glowing yellow bar with crisp dark border & high-contrast bold name
        npCtx.fillStyle = '#fff01f';
        npCtx.fillRect(0, 0, 512, 96);
        npCtx.strokeStyle = '#120c1f';
        npCtx.lineWidth = 6;
        npCtx.strokeRect(4, 4, 504, 88);
        // Cyber corner ticks
        npCtx.fillStyle = '#120c1f';
        npCtx.fillRect(14, 14, 14, 14);
        npCtx.fillRect(484, 14, 14, 14);
        npCtx.fillRect(14, 68, 14, 14);
        npCtx.fillRect(484, 68, 14, 14);
        npCtx.font = 'bold 54px monospace';
        npCtx.textAlign = 'center';
        npCtx.textBaseline = 'middle';
        npCtx.fillText('★ ' + label + ' ★', 256, 51);
        npTex.needsUpdate = true;
    };
    window.updateHabitatNameplate('iggybyte');
    orb.name = 'habitat';

    /* Pin the camera: the fit uses this fixed box, which is the dome's
       footprint BEFORE it was enlarged, so the composition the user approved
       is preserved exactly. The glass rim may now reach slightly further. */
    orb.userData.fitBox = new THREE.Box3(new THREE.Vector3(-0.37, 0.00, -0.17),
                                         new THREE.Vector3( 1.47, 1.08,  1.67));
    interactive(orb, '🐾 MASCOT HABITAT // CARE FOR YOUR CRITTER',
                function () { window.openWindow && window.openWindow('win-habitat'); }, NEON.cyan);
    habitatOrbGroup = orb;

    // --- Global Cyber News Holographic Globe Stand (between the pod and fireplace at -1.60, 0, 0.60)
    // Uses the exact pedestal spot & framing pin so the globe sits solidly right between
    // the habitat pod and fireplace with 100% visibility!
    const feeder = group('feeder', -1.60, 0, 0.60);
    // Tapered cyber display stand + glowing cyan base & collar rings
    cyl(0.18, 0.24, 0.54, 24, mat.plastic(0x1a152c, 0.45), 0, 0.27, 0, feeder);
    const standBaseRing = ring(0.245, 0.012, 28, mat.emissive(NEON.cyan, 1.8), 0, 0.02, 0, feeder);
    standBaseRing.rotation.x = Math.PI / 2; standBaseRing.castShadow = false;
    const standTopRing = ring(0.185, 0.010, 28, mat.emissive(NEON.cyan, 1.7), 0, 0.545, 0, feeder);
    standTopRing.rotation.x = Math.PI / 2; standTopRing.castShadow = false;
    box(0.14, 0.045, 0.02, mat.emissive(NEON.cyan, 1.5), 0, 0.28, 0.20, feeder).castShadow = false;
    // Chrome stem + brass meridian cradle seated solidly on top of the stand
    cyl(0.020, 0.026, 0.12, 12, mat.alu(0xc8d2e0), 0, 0.60, 0, feeder);
    const cradle = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.012, 8, 28, Math.PI),
        mat.metal(0xd4a44a, 0.25)
    );
    cradle.position.set(0, 0.88, 0);
    cradle.rotation.z = -Math.PI / 2;
    feeder.add(cradle);
    // Spinning Holographic Global Cyber News Globe + inner translucent ocean + glowing hotspot pins
    const gl = new THREE.Group();
    gl.position.set(0, 0.88, 0);
    const glWire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 2),
        new THREE.MeshStandardMaterial({ color: 0x0b2740, emissive: NEON.cyan, emissiveIntensity: 1.4,
                                         wireframe: true, roughness: 0.35 }));
    gl.add(glWire);
    const glCore = new THREE.Mesh(new THREE.SphereGeometry(0.195, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0x05182e, emissive: 0x005577, emissiveIntensity: 0.6,
                                         transparent: true, opacity: 0.68, roughness: 0.3 }));
    gl.add(glCore);
    [[0.17, 0.10, 0.08, NEON.pink], [-0.16, 0.11, 0.09, NEON.lime],
     [0.05, -0.09, 0.19, NEON.yellow], [-0.11, 0.06, -0.18, NEON.cyan],
     [0.15, 0.08, -0.12, NEON.pink]].forEach(function (pt) {
        const dot = sph(0.017, 8, mat.emissive(pt[3], 2.3), pt[0], pt[1], pt[2], gl);
        dot.castShadow = false;
    });
    feeder.add(gl);
    globeMesh = gl;
    feeder.name = 'feeder';
    /* Framing pin preserved so fixed camera never shifts */
    feeder.updateWorldMatrix(true, true);
    feeder.userData.fitBox = new THREE.Box3(new THREE.Vector3(-0.82, 0, 1.03), new THREE.Vector3(-0.38, 0.56, 1.47));
    interactive(feeder, '🌍 GLOBAL CYBER NEWS GLOBE // LIVE WORLD SECURITY FEED',
                function () {
                    if (window.openCyberNewsGlobe) { window.openCyberNewsGlobe(); }
                    else if (window.inspectGamerGear) { window.inspectGamerGear('globe'); }
                }, NEON.cyan);

    /* The loose tennis ball that used to sit on the floorboards is gone: the
       play toy now lives inside the dome and changes with the active dog
       (see setToy), so only the right toy for the right temperament exists. */
}

// ---------------------------------------------------------------
// WALL FIXTURES: skyline window, neon sign, plaque, LED ticker,
// pegboard + gear, holo globe, banner portrait
// ---------------------------------------------------------------
let ledTickerMats = [], globeMesh = null, droneGroup = null, lavaBlobs = [];
let droneLaserBeam = null, droneLaserSpot = null, droneLaserAt = -10;
let droneMissiles = [], droneStunBolts = [], droneStunReticle = null, droneStunAt = -10;


/* ---------------------------------------------------------------
   SECURITY DRONE PATROL ROUTE

   The drone flies a continuous oval above the open floor instead of
   hovering on the spot. The ellipse below was derived from the room's
   measured bounding boxes, not guessed:

     cruise altitude 2.52m, drone half-height 0.05m  ->  lowest point 2.47m
     tallest thing under the route .. bookshelf 2.06m   (0.41m clearance)
     next tallest ............... server rack 1.93m, desk 1.89m, arcade 1.81m

   and the route's extents keep the whole airframe (0.62m across, so a
   0.31m half-width) away from everything mounted on the walls:

     x in [-2.40, 2.60]   left wall fixtures reach x -3.05 (globe)
     z in [-2.40, 2.00]   back wall fixtures reach z -3.55 (holo shelf)

   Nothing here is in PROTECTED / PROTECTED_PROPS, so a moving drone can
   never drag the fixed camera around with it.
   --------------------------------------------------------------- */
const DRONE_PATH = {
    cx: 0.10, cz: -0.20,    // centre of the oval
    rx: 2.50, rz: 2.20,     // semi-axes
    y: 2.52,                // cruise altitude
    bob: 0.085,             // gentle rise and fall
    omega: 0.27             // rad/s at full speed: a lap takes about 23s
};

/* Where the drone eases off to take a closer look. The angles are the
   points on the oval nearest the two pieces of equipment worth
   inspecting, worked out from their measured centres. */
const DRONE_POI = [
    { a: 4.014, hold: 0.55, label: 'gaming desk' },   // battlestation, centre x -1.5
    { a: 5.358, hold: 0.55, label: 'server rack' }    // server, centre x 1.6
];

let droneAngle = 0;        // position along the oval
let droneThrottle = 0;     // 0..1 rotor spin-up
let droneYaw = 0;          // smoothed heading
let droneYawRate = 0;
let droneRoll = 0;
let droneScanUntil = -1;   // set by a click
let droneEye = null;       // the scanner lens, reused rather than recreated

/* 1 while cruising, easing down to ~0.35 as it passes a point of interest.
   A cosine dip, so the drone slows and speeds up smoothly rather than
   stepping between two speeds. */
function dronePace(angle) {
    let pace = 1;
    for (let i = 0; i < DRONE_POI.length; i++) {
        const p = DRONE_POI[i];
        let d = (angle - p.a) % (Math.PI * 2);
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        d = Math.abs(d);
        if (d < p.hold) {
            const k = 0.5 * (1 + Math.cos(Math.PI * d / p.hold));   // 1 at centre
            pace = Math.min(pace, 1 - 0.65 * k);
        }
    }
    return pace;
}

/* Called by the click handler. Slows the drone right down, lights the
   scanner and runs the existing simulated inspection. */
function runDroneScan() {
    droneScanUntil = clock.getElapsedTime() + 4.2;
    if (window.inspectGamerGear) { window.inspectGamerGear('drone'); }
}

function updateDrone(t, dt) {
    if (!droneGroup) return;

    // Rotors spin up smoothly from rest rather than snapping to full speed.
    droneThrottle = Math.min(1, droneThrottle + dt * 0.55);

    const scanning = t < droneScanUntil;
    const pace = droneMode === 'hover'
        ? 0
        : (intruderAlertActive ? 1.65 : (scanning ? 0.16 : dronePace(droneAngle) * (droneMode === 'turbo' ? 1.9 : 1.0)));

    droneAngle += DRONE_PATH.omega * pace * dt;
    if (droneAngle > Math.PI * 2) { droneAngle -= Math.PI * 2; }

    const c = Math.cos(droneAngle), sn = Math.sin(droneAngle);
    const x = DRONE_PATH.cx + c * DRONE_PATH.rx;
    const z = DRONE_PATH.cz + sn * DRONE_PATH.rz;

    // Hover: a slow bob plus a much smaller second harmonic, so it reads as
    // a machine holding station rather than a bouncing ball.
    const hover = Math.sin(t * 1.25) * DRONE_PATH.bob + Math.sin(t * 2.1) * 0.012;
    droneGroup.position.set(x, DRONE_PATH.y + hover, z);

    // Face along the direction of travel: the tangent to the oval.
    const tx = -DRONE_PATH.rx * sn, tz = DRONE_PATH.rz * c;
    const targetYaw = Math.atan2(tx, tz);
    let dy = targetYaw - droneYaw;
    while (dy > Math.PI) { dy -= Math.PI * 2; }
    while (dy < -Math.PI) { dy += Math.PI * 2; }
    const yawLerp = Math.min(1, dt * 5);
    droneYaw += dy * yawLerp;

    // Bank into the turn, from the smoothed yaw rate.
    const rate = dy / Math.max(dt, 1 / 120);
    droneYawRate += (rate - droneYawRate) * Math.min(1, dt * 4);
    const targetRoll = Math.max(-0.30, Math.min(0.30, -droneYawRate * 0.10));
    droneRoll += (targetRoll - droneRoll) * Math.min(1, dt * 3);

    droneGroup.rotation.set(-0.05 * pace, droneYaw, droneRoll);

    // Scanner lens: a steady pulse on patrol, bright and quick during a scan.
    if (droneEye) {
        if (intruderAlertActive) {
            const dFlash = Math.sin(t * 20) > 0;
            if (droneEye.material && droneEye.material.emissive && droneEye.material.emissive.setHex) {
                droneEye.material.emissive.setHex(dFlash ? 0xff1a35 : 0xffaa00);
            }
            droneEye.material.emissiveIntensity = 3.8;
        } else {
            if (droneEye.material && droneEye.material.emissive && droneEye.material.emissive.setHex) {
                droneEye.material.emissive.setHex(NEON.pink);
            }
            droneEye.material.emissiveIntensity = scanning
                ? 2.6 + Math.sin(t * 14) * 1.5
                : 1.5 + Math.sin(t * 2.4) * 0.5;
        }
    }
}

function buildWallFixtures() {
    const WX = -ROOM.w / 2 + 0.09;     // inner face of the left wall

    // --- Cyber skyline window (real frame + recessed dynamic sky — 22cm clear of pegboard)
    const win = group('skylineWindow', WX + 0.02, 2.15, -1.30);
    win.rotation.y = Math.PI / 2;
    box(1.9, 1.3, 0.06, mat.plastic(0x120c1f), 0, 0, -0.04, win);          // reveal
    const skyMat = mat.screen(0x0a1030, 0.85);
    const sky = box(1.76, 1.16, 0.01, skyMat, 0, 0, -0.02, win);
    sky.castShadow = false;
    const skyTowers = [];
    for (let i = 0; i < 16; i++) {                                          // city silhouette
        const h = 0.18 + Math.random() * 0.62;
        const tm = mat.emissive([NEON.cyan, NEON.pink, 0x3a2f66][i % 3], 0.5 + Math.random() * 0.6);
        const b = box(0.07 + Math.random() * 0.05, h, 0.012,
                      tm,
                      -0.80 + i * 0.107, -0.45 + h / 2, -0.01, win);
        b.castShadow = false;
        skyTowers.push({ mat: tm, idx: i, base: tm.emissiveIntensity });
    }
    const moonMat = mat.emissive(NEON.yellow, 1.6);
    const moon = cyl(0.14, 0.14, 0.008, 28, moonMat, 0.52, 0.34, -0.012, win);
    moon.rotation.x = Math.PI / 2; moon.castShadow = false;
    const skyStars = [];
    for (let i = 0; i < 12; i++) {
        const sm = mat.emissive(0xffffff, 1.2);
        const star = box(0.018, 0.018, 0.006, sm, -0.78 + (i * 0.14), 0.16 + ((i * 7) % 5) * 0.085, -0.015, win);
        star.castShadow = false;
        skyStars.push({ mat: sm, phase: i * 1.37 });
    }
    const auroraMat = new THREE.MeshBasicMaterial({ color: 0x39ff9a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const auroraBand = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.44), auroraMat);
    auroraBand.position.set(0, 0.28, -0.014);
    win.add(auroraBand);
    box(1.9, 0.05, 0.08, mat.plastic(0x241a33), 0, 0.64, 0, win);           // frame
    box(1.9, 0.05, 0.08, mat.plastic(0x241a33), 0, -0.64, 0, win);
    box(0.05, 1.3, 0.08, mat.plastic(0x241a33), -0.92, 0, 0, win);
    box(0.05, 1.3, 0.08, mat.plastic(0x241a33), 0.92, 0, 0, win);
    box(0.04, 1.3, 0.06, mat.plastic(0x241a33), 0, 0, 0, win);              // mullions
    box(1.9, 0.04, 0.06, mat.plastic(0x241a33), 0, 0, 0, win);
    skylineFX = { skyMat, moon, moonMat, towers: skyTowers, stars: skyStars, auroraMat };
    win.name = 'skylineWindow';
    interactive(win, '🌃 CYBER SKYLINE // CUSTOMISE THE CRIB',
                function () { window.openWindow && window.openWindow('win-decor'); }, NEON.cyan);

    // --- Socials neon wall sign (detailed canvas marquee + neon frame + paw emblem!)
    const sign = group('socialSign', WX + 0.03, 2.95, 0.55);
    sign.rotation.y = Math.PI / 2;
    // Matte obsidian aluminum backing chassis with brushed mounting standoffs
    box(1.30, 0.50, 0.048, mat.metal(0x141022, 0.42), 0, 0, -0.03, sign);
    box(1.26, 0.46, 0.012, mat.plastic(0x0b0816, 0.35), 0, 0, -0.002, sign);
    [[-0.59, -0.19], [0.59, -0.19], [-0.59, 0.19], [0.59, 0.19]].forEach(function (st) {
        const bolt = cyl(0.016, 0.016, 0.022, 10, mat.metal(0xb0b8c8, 0.25), st[0], st[1], 0.002, sign);
        bolt.rotation.x = Math.PI / 2; bolt.castShadow = false;
    });
    // High-res glowing Socials & Community neon marquee graphic
    const socCv = document.createElement('canvas'); socCv.width = 640; socCv.height = 240;
    const scx = socCv.getContext('2d');
    const socTex = new THREE.CanvasTexture(socCv); socTex.colorSpace = THREE.SRGBColorSpace;
    function paintSocialSign(pawImg) {
        scx.fillStyle = '#070512'; scx.fillRect(0, 0, 640, 240);
        // Subtle cyber grid background
        scx.strokeStyle = 'rgba(0,243,255,0.09)'; scx.lineWidth = 1;
        for (let gx2 = 0; gx2 < 640; gx2 += 24) { scx.beginPath(); scx.moveTo(gx2, 0); scx.lineTo(gx2, 240); scx.stroke(); }
        for (let gy2 = 0; gy2 < 240; gy2 += 24) { scx.beginPath(); scx.moveTo(0, gy2); scx.lineTo(640, gy2); scx.stroke(); }
        // Outer glowing neon border frame
        scx.strokeStyle = '#ff00a0'; scx.lineWidth = 8; scx.strokeRect(10, 10, 620, 220);
        scx.strokeStyle = '#00f3ff'; scx.lineWidth = 2; scx.strokeRect(20, 20, 600, 200);
        // Left neon circular emblem ring + paw icon
        scx.beginPath(); scx.arc(118, 120, 74, 0, Math.PI * 2);
        scx.fillStyle = 'rgba(255,0,160,0.12)'; scx.fill();
        scx.strokeStyle = '#ff00a0'; scx.lineWidth = 8; scx.stroke();
        scx.beginPath(); scx.arc(118, 120, 62, 0, Math.PI * 2);
        scx.strokeStyle = '#00f3ff'; scx.lineWidth = 3; scx.stroke();
        if (pawImg) {
            scx.drawImage(pawImg, 64, 66, 108, 108);
        } else {
            scx.fillStyle = '#ff00a0'; scx.font = 'bold 54px sans-serif'; scx.textAlign = 'center';
            scx.fillText('CC', 118, 138);
        }
        // Right neon typography & community badge pills
        scx.textAlign = 'left';
        scx.fillStyle = '#00f3ff'; scx.font = 'bold 40px monospace';
        scx.fillText('SOCIALS', 224, 84);
        scx.fillStyle = '#ff00a0'; scx.font = 'bold 18px monospace';
        scx.fillText('// JOIN THE CYBERCRITTERS PACK', 226, 114);
        // 3 vibrant social pill buttons
        [['DISCORD', '#5865f2', 224], ['REDDIT', '#ff4500', 356], ['FORMS', '#39ff14', 480]].forEach(function (pl) {
            const pw = 116;
            scx.fillStyle = pl[1] + '26'; scx.fillRect(pl[2], 136, pw, 44);
            scx.strokeStyle = pl[1]; scx.lineWidth = 3; scx.strokeRect(pl[2], 136, pw, 44);
            scx.fillStyle = '#ffffff'; scx.font = 'bold 17px monospace'; scx.textAlign = 'center';
            scx.fillText(pl[0], pl[2] + pw / 2, 164);
        });
        scx.fillStyle = '#facc15'; scx.font = 'bold 15px monospace'; scx.textAlign = 'left';
        scx.fillText('CLICK TO OPEN LINKS  ▸  CYBERCRITTERS.NET', 226, 206);
        socTex.needsUpdate = true;
    }
    paintSocialSign(null);
    const socPaw = new Image();
    socPaw.onload = function () { paintSocialSign(socPaw); };
    socPaw.src = 'images/cyber-paw-logo.png';
    const socFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.22, 0.44),
        new THREE.MeshStandardMaterial({ map: socTex, emissiveMap: socTex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.28 })
    );
    socFace.position.set(0, 0, 0.006); sign.add(socFace);
    // Subtle real 3D neon pink accent halo around the left emblem
    const neonTube = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.010, 10, 36),
                                    mat.emissive(NEON.pink, 2.4));
    neonTube.position.set(-0.382, 0, 0.012); neonTube.castShadow = false; sign.add(neonTube);
    crib3d.ticks.push(function (t) {
        neonTube.material.emissiveIntensity = 2.0 + Math.sin(t * 2.2) * 0.45;
    });
    sign.name = 'socialSign';
    interactive(sign, '🌐 SOCIALS & COMMUNITY // DISCORD, REDDIT, FORMS',
                function () { window.openWindow && window.openWindow('win-socials'); }, NEON.pink);

    // --- Locally-owned official certificate plaque (accurate Badge.png aspect + ornate stepped frame!)
    const plaque = group('plaque', WX + 0.03, 2.25, 1.95);
    plaque.rotation.y = Math.PI / 2;
    // Deep walnut/mahogany outer molding + stepped brushed brass inner mat + corner rosettes
    box(1.04, 0.80, 0.056, mat.plastic(0x3e1f0e, 0.44), 0, 0, -0.030, plaque);
    box(0.95, 0.71, 0.026, mat.metal(0xd4a44a, 0.26), 0, 0, -0.012, plaque);
    box(0.90, 0.66, 0.012, mat.plastic(0x2b160a, 0.55), 0, 0, -0.002, plaque);
    [[-0.47, -0.35], [0.47, -0.35], [-0.47, 0.35], [0.47, 0.35]].forEach(function (rv) {
        const rosette = cyl(0.016, 0.018, 0.018, 12, mat.metal(0xe5b95c, 0.24), rv[0], rv[1], 0.004, plaque);
        rosette.rotation.x = Math.PI / 2; rosette.castShadow = false;
    });
    // High-res fitted parchment certificate preserving Badge.png exact 1128:1068 aspect ratio!
    const certCv = document.createElement('canvas');
    certCv.width = 640; certCv.height = 468;
    const ccx = certCv.getContext('2d');
    const certTex = new THREE.CanvasTexture(certCv);
    certTex.colorSpace = THREE.SRGBColorSpace;
    certTex.anisotropy = 4;
    function paintCertPlaque(badgeImg) {
        const bg = ccx.createLinearGradient(0, 0, 640, 468);
        bg.addColorStop(0, '#fdf9ef'); bg.addColorStop(1, '#f3e8cf');
        ccx.fillStyle = bg; ccx.fillRect(0, 0, 640, 468);
        // Double ornate border
        ccx.strokeStyle = '#9a3412'; ccx.lineWidth = 10; ccx.strokeRect(14, 14, 612, 440);
        ccx.strokeStyle = '#c89a38'; ccx.lineWidth = 3; ccx.strokeRect(28, 28, 584, 412);
        // Header band
        ccx.fillStyle = '#7c2d12'; ccx.fillRect(42, 40, 556, 48);
        ccx.fillStyle = '#fef3c7'; ccx.font = 'bold 21px Georgia, serif'; ccx.textAlign = 'center';
        ccx.fillText('OFFICIAL CERTIFICATE OF LOCAL OWNERSHIP', 320, 71);
        // Preserve Badge.png true 1128x1068 aspect ratio (1.056 : 1 -> 212 x 201) centered vertically!
        if (badgeImg) {
            const natRatio = (badgeImg.naturalWidth && badgeImg.naturalHeight)
                ? (badgeImg.naturalWidth / badgeImg.naturalHeight) : (1128 / 1068);
            const bw = 216, bh = Math.round(bw / natRatio);
            const by = Math.round(112 + (248 - bh) / 2);
            ccx.drawImage(badgeImg, 48, by, bw, bh);
        }
        // Subtle vertical divider between seal and certification text
        ccx.strokeStyle = '#d4a44a'; ccx.lineWidth = 2;
        ccx.beginPath(); ccx.moveTo(286, 114); ccx.lineTo(286, 398); ccx.stroke();
        // Right certification details column
        ccx.textAlign = 'left';
        ccx.fillStyle = '#0f172a'; ccx.font = 'bold 28px Arial, sans-serif';
        ccx.fillText('CYBERCRITTERS', 310, 168);
        ccx.fillStyle = '#334155'; ccx.font = '15px Georgia, serif';
        ccx.fillText('•  Independent American Operator', 310, 212);
        ccx.fillText('•  Community-Rooted Cyber Education', 310, 240);
        ccx.fillText('•  Neighbor-First Tech & Retro Hub', 310, 268);
        ccx.fillText('•  Verified Founding Edition Seal', 310, 296);
        // Signature line & date seal
        ccx.strokeStyle = '#475569'; ccx.lineWidth = 1.5;
        ccx.beginPath(); ccx.moveTo(310, 356); ccx.lineTo(582, 356); ccx.stroke();
        ccx.fillStyle = '#475569'; ccx.font = 'italic 14px Georgia, serif';
        ccx.fillText('Authorized Founding Team  ·  Est. 2025', 310, 380);
        ccx.fillStyle = '#9a3412'; ccx.font = 'bold 14px Arial, sans-serif'; ccx.textAlign = 'center';
        ccx.fillText('★  ★  ★  ★  ★', 156, 398);
        certTex.needsUpdate = true;
    }
    paintCertPlaque(null);
    const badgeLoader = new Image();
    badgeLoader.onload = function () { paintCertPlaque(badgeLoader); };
    badgeLoader.src = 'images/Badge.png';
    const certMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.64),
        new THREE.MeshStandardMaterial({ map: certTex, roughness: 0.42, metalness: 0.04 })
    );
    certMesh.position.set(0, 0, 0.008);
    plaque.add(certMesh);
    // Subtle clear glass front sheen
    const pGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.64),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.08, clearcoat: 1 })
    );
    pGlass.position.set(0, 0, 0.012); plaque.add(pGlass);
    plaque.name = 'plaque';
    interactive(plaque, '🏅 LOCALLY OWNED & OPERATED // VIEW OFFICIAL CERTIFICATE',
                function () { window.openWindow && window.openWindow('win-cert'); }, NEON.yellow);

    // --- Pixel LED matrix ticker (upper back wall — cleanly above wallArt, left of vinylTrio)
    const led = group('ledTicker', 1.45, 2.92, -ROOM.d / 2 + 0.12);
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
    interactive(led, '📟 LED MATRIX // CYBERCRITTERS SECURE YOUR PAW!',
                function () { window.inspectGamerGear && window.inspectGamerGear('led'); }, NEON.lime);

    // --- Wall-Mounted 6U Network Rack: Firewalls, Core Switch & Patch Cables
    // Replaces the old pegboard with a sleek, low-draw-call enterprise security rack!
    const rack = group('netRack', WX + 0.03, 1.50, -3.05);
    rack.rotation.y = Math.PI / 2;
    const rackSteel = mat.metal(0x171923, 0.38);
    const rackDark  = mat.plastic(0x0d1018, 0.55);
    // Outer wall-mount 6U cabinet frame (open front, ventilated top/sides)
    box(1.04, 0.88, 0.28, rackSteel, 0, 0, 0.11, rack);
    box(0.96, 0.80, 0.24, rackDark,  0, 0, 0.135, rack);
    // Side vertical neon status accent rails
    box(0.014, 0.82, 0.014, mat.emissive(NEON.cyan, 1.8), -0.505, 0, 0.25, rack).castShadow = false;
    box(0.014, 0.82, 0.014, mat.emissive(NEON.pink, 1.8),  0.505, 0, 0.25, rack).castShadow = false;

    // Single crisp high-res CanvasTexture faceplate for all 4 racked units (NGFW, IDS/VPN, 24p Switch, Patch Panel)
    const rfCv = document.createElement('canvas');
    rfCv.width = 512; rfCv.height = 420;
    const rctx = rfCv.getContext('2d');
    rctx.fillStyle = '#090c14';
    rctx.fillRect(0, 0, 512, 420);

    function drawRackUnit(y, h, accent, tag, sub, drawDetail) {
        rctx.fillStyle = '#141926';
        rctx.fillRect(10, y, 492, h);
        rctx.strokeStyle = '#2d3748';
        rctx.lineWidth = 2;
        rctx.strokeRect(10, y, 492, h);
        // Rack mounting ears + silver screws
        rctx.fillStyle = '#1f2937';
        rctx.fillRect(10, y, 18, h);
        rctx.fillRect(484, y, 18, h);
        rctx.fillStyle = '#cbd5e1';
        [19, 493].forEach(sx => {
            rctx.beginPath(); rctx.arc(sx, y + 16, 3.5, 0, Math.PI * 2); rctx.fill();
            rctx.beginPath(); rctx.arc(sx, y + h - 16, 3.5, 0, Math.PI * 2); rctx.fill();
        });
        // Left color stripe & title
        rctx.fillStyle = accent;
        rctx.fillRect(32, y + 8, 6, h - 16);
        rctx.fillStyle = '#f8fafc';
        rctx.font = 'bold 16px monospace';
        rctx.fillText(tag, 46, y + 28);
        rctx.fillStyle = accent;
        rctx.font = 'bold 11px monospace';
        rctx.fillText(sub, 46, y + 46);
        drawDetail(y, h);
    }

    // 1U: NGFW-01 Perimeter Firewall (red accent + OLED screen + WAN ports)
    drawRackUnit(12, 88, '#ff2e63', 'NGFW-01 // FIREWALL', 'ZERO-TRUST PERIMETER', (y) => {
        rctx.fillStyle = '#061a24'; rctx.fillRect(210, y + 14, 126, 58);
        rctx.strokeStyle = '#00f3ff'; rctx.lineWidth = 1.5; rctx.strokeRect(210, y + 14, 126, 58);
        rctx.fillStyle = '#39ff14'; rctx.font = 'bold 11px monospace';
        rctx.fillText('ACL: ACTIVE', 218, y + 34);
        rctx.fillStyle = '#00f3ff'; rctx.fillText('WAN1: 10GbE', 218, y + 50);
        rctx.fillStyle = '#fff01f'; rctx.fillText('DROP: 1.4k/s', 218, y + 64);
        // 4 WAN/DMZ SFP ports
        for (let i = 0; i < 4; i++) {
            rctx.fillStyle = '#070a10'; rctx.fillRect(352 + i * 30, y + 26, 22, 20);
            rctx.strokeStyle = '#ff2e63'; rctx.strokeRect(352 + i * 30, y + 26, 22, 20);
            rctx.fillStyle = i < 3 ? '#39ff14' : '#ff2e63';
            rctx.fillRect(356 + i * 30, y + 52, 14, 5);
        }
    });

    // 2U: IDS/VPN Gateway (cyan accent + status bars)
    drawRackUnit(112, 84, '#00f3ff', 'IDS-02 // VPN & IPS', 'DEEP PACKET INSPECTOR', (y) => {
        // Vent slats + console/mgmt ports
        for (let i = 0; i < 6; i++) {
            rctx.fillStyle = '#0b0e17'; rctx.fillRect(214 + i * 16, y + 16, 10, 50);
        }
        rctx.fillStyle = '#071422'; rctx.fillRect(322, y + 16, 152, 50);
        rctx.strokeStyle = '#00f3ff'; rctx.strokeRect(322, y + 16, 152, 50);
        rctx.fillStyle = '#00f3ff'; rctx.font = 'bold 11px monospace';
        rctx.fillText('TUNNEL: WG-UP', 330, y + 36);
        rctx.fillStyle = '#39ff14'; rctx.fillText('IPS SIGS: OK', 330, y + 54);
    });

    // 3U: CORE-SW-24 Managed 24-Port PoE+ Switch (lime accent + 24 RJ45 ports + 4 SFP+ uplinks)
    drawRackUnit(208, 96, '#39ff14', 'CORE-SW-24', 'L3 VLAN / POE+ SWITCH', (y) => {
        for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 12; col++) {
                const px = 178 + col * 18, py = y + 20 + row * 30;
                rctx.fillStyle = '#05080f'; rctx.fillRect(px, py, 14, 18);
                rctx.strokeStyle = '#334155'; rctx.lineWidth = 1; rctx.strokeRect(px, py, 14, 18);
                rctx.fillStyle = ((col + row) % 3 === 0) ? '#39ff14' : ((col % 4 === 1) ? '#00f3ff' : '#fbbf24');
                rctx.fillRect(px + 3, py - 5, 8, 3);
            }
        }
        // 4 SFP+ fiber uplink cages on right
        for (let u = 0; u < 4; u++) {
            const ux = 404 + (u % 2) * 34, uy = y + 20 + Math.floor(u / 2) * 30;
            rctx.fillStyle = '#090d16'; rctx.fillRect(ux, uy, 26, 18);
            rctx.strokeStyle = '#39ff14'; rctx.strokeRect(ux, uy, 26, 18);
        }
    });

    // 4U: Modular Patch Panel (yellow/pink accent + labeled keystone jacks)
    drawRackUnit(316, 88, '#fff01f', 'PATCH-24', 'CAT6A TRUNK & VLAN BAY', (y) => {
        const colors = ['#00f3ff', '#39ff14', '#fff01f', '#ff00a0'];
        for (let i = 0; i < 8; i++) {
            const px = 196 + i * 34;
            rctx.fillStyle = '#070a12'; rctx.fillRect(px, y + 24, 24, 24);
            rctx.strokeStyle = colors[i % 4]; rctx.lineWidth = 2; rctx.strokeRect(px, y + 24, 24, 24);
            rctx.fillStyle = '#94a3b8'; rctx.font = 'bold 9px monospace';
            rctx.fillText('P' + (i + 1), px + 6, y + 66);
        }
    });

    const rfTex = new THREE.CanvasTexture(rfCv);
    rfTex.colorSpace = THREE.SRGBColorSpace;
    const rfMat = new THREE.MeshStandardMaterial({
        map: rfTex, emissiveMap: rfTex, emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.62, roughness: 0.35, metalness: 0.40
    });
    const rfFace = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.78), rfMat);
    rfFace.position.set(0, 0, 0.258);
    rack.add(rfFace);

    // 8 lightweight live-blinking rack activity LEDs
    const rackLeds = [];
    const ledSpecs = [
        [-0.36,  0.30, 0x39ff14], [-0.31,  0.30, 0xff2e63],
        [-0.36,  0.10, 0x00f3ff], [-0.31,  0.10, 0x39ff14],
        [-0.12, -0.06, 0x39ff14], [ 0.04, -0.06, 0x00f3ff],
        [ 0.20, -0.06, 0xfff01f], [ 0.34, -0.06, 0xff00a0]
    ];
    ledSpecs.forEach(function (sp, idx) {
        const m = mat.emissive(sp[2], 2.0);
        const ledDot = box(0.018, 0.010, 0.008, m, sp[0], sp[1], 0.262, rack);
        ledDot.castShadow = false;
        rackLeds.push({ m: m, phase: idx * 1.15 });
    });

    // 4 sculpted neon Cat6A/Fiber patch cables looping cleanly between Firewall, Switch & Patch Bay
    const cableDefs = [
        { x:  0.22, yMid:  0.10, r: 0.17, col: 0x00f3ff },
        { x:  0.29, yMid:  0.04, r: 0.14, col: 0x39ff14 },
        { x:  0.35, yMid: -0.14, r: 0.13, col: 0xfff01f },
        { x:  0.41, yMid: -0.17, r: 0.11, col: 0xff00a0 }
    ];
    cableDefs.forEach(function (cd) {
        const arc = new THREE.Mesh(
            new THREE.TorusGeometry(cd.r, 0.0065, 6, 16, Math.PI),
            mat.emissive(cd.col, 1.35)
        );
        arc.position.set(cd.x, cd.yMid, 0.258);
        arc.rotation.y = Math.PI / 2;
        arc.rotation.x = -Math.PI / 2;
        arc.castShadow = false;
        rack.add(arc);
    });

    let rackLedTick = -1;
    crib3d.ticks.push(function (t) {
        const k = Math.floor(t * 7);
        if (k === rackLedTick) return;
        rackLedTick = k;
        for (let i = 0; i < rackLeds.length; i++) {
            rackLeds[i].m.emissiveIntensity = Math.sin(t * 9 + rackLeds[i].phase) > -0.15 ? 2.2 : 0.25;
        }
    });

    rack.name = 'netRack';
    interactive(rack, '🔌 RACKED FIREWALLS & SWITCHES // PLAY NETWORK CONFIG GAME',
                function () {
                    window.playSfx && window.playSfx('click');
                    if (window.openNetworkRackGame) window.openNetworkRackGame();
                    else if (window.openWindow) window.openWindow('win-terminal');
                }, NEON.cyan);

    // (Global Cyber News Holographic Globe now sits on the dedicated stand between the pod & fireplace!)

    // --- DETAILED HOVERING SECURITY DRONE ---
    droneGroup = group('drone',
                       DRONE_PATH.cx + DRONE_PATH.rx, DRONE_PATH.y, DRONE_PATH.cz);
    const dArmor = mat.plastic(0x1f2430, 0.38);
    const dMetal = mat.metal(0x525b6e, 0.34);
    // Sculpted angled armored chassis + top aero vent fin
    cyl(0.115, 0.135, 0.064, 6, dArmor, 0, 0, 0, droneGroup);
    box(0.08, 0.026, 0.18, dMetal, 0, 0.042, -0.01, droneGroup).castShadow = false;
    // Blinking rear red & green nav LEDs
    const navRed = sph(0.012, 8, mat.emissive(0xff2a44, 2.2), -0.072, 0.018, -0.105, droneGroup);
    const navGrn = sph(0.012, 8, mat.emissive(0x39ff14, 2.2),  0.072, 0.018, -0.105, droneGroup);
    navRed.castShadow = false; navGrn.castShadow = false;
    crib3d.ticks.push(function (t) {
        const blink = Math.sin(t * 6.0) > 0.2 ? 2.8 : 0.3;
        if (navRed && navRed.material) navRed.material.emissiveIntensity = blink;
        if (navGrn && navGrn.material) navGrn.material.emissiveIntensity = blink;
    });
    // Underslung 2-axis gimbal camera turret with glowing iris lens (droneEye preserved!)
    cyl(0.042, 0.046, 0.024, 12, dMetal, 0, -0.042, 0.02, droneGroup).castShadow = false;
    const eye = sph(0.036, 16, mat.emissive(NEON.pink, 2.0), 0, -0.062, 0.032, droneGroup);
    eye.castShadow = false;
    droneEye = eye;
    // Subtle translucent volumetric scan cone below camera
    const scanCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.82, 18, 1, true),
        new THREE.MeshBasicMaterial({
            color: NEON.pink, transparent: true, opacity: 0.07,
            depthWrite: false, side: THREE.DoubleSide
        })
    );
    scanCone.position.set(0, -0.46, 0.032);
    scanCone.castShadow = false;
    droneGroup.add(scanCone);
    // 4 sleek tapered rotor arms with neon protective guard rings + spinning blades
    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(function (p) {
        const arm = box(0.026, 0.018, 0.22, dMetal, p[0] * 0.52, 0.008, p[1] * 0.52, droneGroup);
        arm.rotation.y = Math.atan2(p[0], p[1]);
        arm.castShadow = false;
        cyl(0.018, 0.022, 0.048, 10, dArmor, p[0], 0.008, p[1], droneGroup).castShadow = false;
        const guard = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.007, 6, 20), mat.emissive(NEON.cyan, 1.3));
        guard.rotation.x = Math.PI / 2;
        guard.position.set(p[0], 0.032, p[1]);
        guard.castShadow = false;
        droneGroup.add(guard);
        const rotor = new THREE.Mesh(
            new THREE.BoxGeometry(0.20, 0.004, 0.024),
            new THREE.MeshStandardMaterial({ color: 0x2e3646, transparent: true, opacity: 0.65, roughness: 0.5 })
        );
        rotor.position.set(p[0], 0.036, p[1]);
        rotor.castShadow = false;
        droneGroup.add(rotor);
        spinners.push({ mesh: rotor, speed: 28, axis: 'y', drone: true });
    });
    droneGroup.name = 'drone';
    // Aerial attack FX pools (lightweight, hidden when idle)
    try {
        droneLaserBeam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.028, 2.5, 10, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xff1e78, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
        );
        droneLaserBeam.position.set(0, -1.30, 0.04);
        droneLaserBeam.visible = false; droneLaserBeam.castShadow = false;
        droneGroup.add(droneLaserBeam);

        droneLaserSpot = new THREE.Mesh(
            new THREE.CircleGeometry(0.18, 18),
            new THREE.MeshBasicMaterial({ color: 0xff4499, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
        );
        droneLaserSpot.rotation.x = -Math.PI / 2;
        droneLaserSpot.position.set(0, -2.15, 0.04);
        droneLaserSpot.visible = false; droneLaserSpot.castShadow = false;
        droneGroup.add(droneLaserSpot);

        droneMissiles = [];
        [-0.14, 0.14].forEach(function (mx) {
            const m = new THREE.Mesh(
                new THREE.ConeGeometry(0.020, 0.11, 8),
                mat.emissive(0xff8800, 2.8)
            );
            m.rotation.x = Math.PI;
            m.visible = false; m.castShadow = false;
            droneGroup.add(m);
            droneMissiles.push({ mesh: m, side: mx, active: false, born: -10 });
        });

        droneStunBolts = [];
        for (let bi = 0; bi < 3; bi++) {
            const bolt = new THREE.Mesh(
                new THREE.BoxGeometry(0.016, 0.90, 0.016),
                mat.emissive(bi % 2 === 0 ? 0x00ffff : 0xa855f7, 3.0)
            );
            bolt.visible = false; bolt.castShadow = false;
            droneGroup.add(bolt);
            droneStunBolts.push(bolt);
        }
        droneStunReticle = new THREE.Mesh(
            new THREE.RingGeometry(0.18, 0.25, 24),
            new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
        );
        droneStunReticle.rotation.x = -Math.PI / 2;
        droneStunReticle.position.set(0, -2.10, 0.04);
        droneStunReticle.visible = false; droneStunReticle.castShadow = false;
        droneGroup.add(droneStunReticle);
    } catch (_) {}

    // Animate aerial attack FX smoothly
    crib3d.ticks.push(function (t) {
        try {
            // 1. Orbital Laser Sweep
            if (droneLaserBeam && droneLaserSpot) {
                const lAge = t - droneLaserAt;
                if (lAge >= 0 && lAge < 1.8) {
                    const sweep = Math.sin(lAge * 4.2) * 0.34;
                    droneLaserBeam.visible = true;
                    droneLaserSpot.visible = true;
                    droneLaserBeam.rotation.z = sweep;
                    droneLaserSpot.position.set(Math.sin(sweep) * 1.15, -2.15, 0.04);
                    const fade = 1 - Math.max(0, (lAge - 1.3) / 0.5);
                    if (droneLaserBeam.material) droneLaserBeam.material.opacity = 0.72 * fade;
                    if (droneLaserSpot.material) droneLaserSpot.material.opacity = 0.85 * fade;
                } else {
                    droneLaserBeam.visible = false;
                    droneLaserSpot.visible = false;
                }
            }
            // 2. Micro-Missile Salvo
            if (droneMissiles && droneMissiles.length) {
                for (let mi = 0; mi < droneMissiles.length; mi++) {
                    const mm = droneMissiles[mi];
                    const mAge = t - mm.born;
                    if (mm.active && mAge >= 0 && mAge < 1.2) {
                        mm.mesh.visible = true;
                        const mx = mm.side * (1 + mAge * 1.8);
                        const my = -mAge * 1.9;
                        const mz = 0.08 + Math.sin(mAge * 3.0) * 0.35;
                        mm.mesh.position.set(mx, my, mz);
                    } else if (mAge >= 1.2) {
                        mm.active = false;
                        mm.mesh.visible = false;
                    }
                }
            }
            // 3. Air-Strike Stun Arcs
            if (droneStunReticle) {
                const sAge = t - droneStunAt;
                if (sAge >= 0 && sAge < 1.35) {
                    droneStunReticle.visible = true;
                    const rs = 0.8 + Math.sin(sAge * 14) * 0.18;
                    droneStunReticle.scale.set(rs, rs, 1);
                    if (droneStunReticle.material) droneStunReticle.material.opacity = 0.85 * (1 - sAge / 1.35);
                    droneStunBolts.forEach(function (b, idx) {
                        b.visible = true;
                        b.position.set((Math.sin(t * 28 + idx * 2.1)) * 0.09, -0.52 - idx * 0.56, 0.04);
                        b.rotation.z = Math.sin(t * 34 + idx) * 0.28;
                    });
                } else {
                    droneStunReticle.visible = false;
                    droneStunBolts.forEach(function (b) { b.visible = false; });
                }
            }
        } catch (_) {}
    });

    interactive(droneGroup, '🛸 SECURITY DRONE // OPEN AIR-SUPPORT PANEL', function () {
        if (window.openDroneCommand) window.openDroneCommand();
        else if (typeof runDroneScan === 'function') runDroneScan();
    }, NEON.pink);

    // --- Cyber Lava Lamp resting cleanly flush on Shelf 5 of wooden_bookshelf_worn (y = 1.66, clear headroom under roof at 2.02!)
    const lava = group('lavalamp', 3.79, 1.66, -3.22);
    // Flared chrome retro-cyber base sitting flush at local y = 0.00
    cyl(0.044, 0.070, 0.052, 20, mat.metal(0xb8c2d0, 0.24), 0, 0.026, 0, lava);
    const lavaRing = ring(0.050, 0.005, 18, mat.emissive(NEON.pink, 2.0), 0, 0.053, 0, lava);
    lavaRing.rotation.x = Math.PI / 2;
    // Tapered translucent magenta-tinted glass cone (spans y = 0.052..0.262)
    const glassBody = cyl(0.036, 0.058, 0.210, 24, mat.glass(0xff8ee0, 0.18), 0, 0.157, 0, lava);
    glassBody.castShadow = false;
    // Matching brushed chrome top cap (spans y = 0.262..0.306 — leaves 5cm clean air below bookshelf ceiling!)
    cyl(0.022, 0.038, 0.044, 20, mat.metal(0xb8c2d0, 0.24), 0, 0.284, 0, lava);
    // Glowing neon wax blobs strictly contained inside the glass cone (y = 0.082..0.228)
    for (let i = 0; i < 4; i++) {
        const rBlob = 0.017 + (i % 2) * 0.006;
        const blob = new THREE.Mesh(getSphGeo(rBlob, 14),
                                    mat.emissive(i % 2 === 0 ? NEON.pink : 0xff4fd8, 1.8));
        blob.scale.set(1.0, 1.25, 1.0);
        blob.position.set((i % 2 ? 1 : -1) * 0.008, 0.10 + i * 0.035, 0);
        blob.castShadow = false;
        lava.add(blob);
        lavaBlobs.push({ m: blob, off: i * 1.55, baseY: 0.088, amp: 0.135 });
    }
}

// ---------------------------------------------------------------
// CC0 GLTF MODELS
// ---------------------------------------------------------------
const MODEL_PLAN = [
    // id,                        pos,                   rotY,  scale, tooltip, action, glow
    // (ArmChair_01 is now a custom Cyber Ergonomic Office Chair built inside buildBattlestation!)
    /* Shelf_01 (a wall-mounted shelf) and the encyclopedia set that stood on
       it were removed: the floor-standing wooden_bookshelf_worn below is the
       single book display now, and two shelving units on the same wall read as
       a duplicate. Shelf_01's trophy-case interaction was not lost -- it moved
       to the trophy on the bookshelf's top shelf (see dressBookshelf). */
    // -0.33x: centred in the gap between the arcade and the coffee table,
    // which its fronds used to bridge
    // rides on the coffee table, so it moves with it
    // (Custom Cyber-Boombox now sits on CoffeeTable_01 inside buildLoungeDisplay, clear of the flush screen!)
    /* The table and the bench changed places. The table used to stand in the
       middle of the front floor, which put it on screen directly between the
       bench and the plushie -- so however close the bench came, the table was
       always the thing next to the plushie. Pulling the table back was not an
       option: the dome is 0.32m behind it and the ottoman and plushie pin it
       left and right, so it had only 12.5cm of travel in any direction. It is
       moved to where the bench used to stand instead, which is clear floor,
       and the bench takes the middle. Nothing now sits between the bench and
       the plushie.

       fitOffset keeps the CAMERA FRAMING box where the table originally sat,
       at (0.70, 2.70): the offset is always (original - real), so whatever the
       table does, fitCameraToRoom() sees an unchanged box and the fixed camera
       cannot shift. CoffeeTable_01 stays in PROTECTED_PROPS and the boombox in
       PROTECTED; both keep their protected status.

       The catch, and the reason the new spot was measured rather than guessed:
       a pinned framing box also means the fit's second pass no longer protects
       these two where they ACTUALLY are, so they are only safe from cropping
       because the position was checked against real vertices at 4:3, 16:10,
       16:9 and 21:9. Move either of them again and that check has to be
       redone, or they can be cut by the frame edge with nothing to catch it. */
    /* The table now carries the Smart Lounge Table surface. Only the tooltip,
       action and glow are added -- position, scale, fitOffset and its place in
       PROTECTED_PROPS are all exactly as they were, and the boombox still
       rides on it. */
    ['CoffeeTable_01',            [-0.70, 0,     5.75],  0.00,  1.00,
     '\ud83d\udca1 SMART LOUNGE TABLE // EQ \u00b7 CLIMATE \u00b7 RADAR', 'loungetable', NEON.yellow,
     [1.40, 0, -3.05]],
    // CRT TV front screen (local +Z) aimed directly at the floor seat cushion & Habitat Pod!
    // (External Television_01 GLTF replaced by custom procedural buildCyberCrtTv() inside buildScene!)
    // (Old SNES 'gamepad' GLB replaced by custom procedural Nintendo 64 3-prong controller on the desk!)
    // (desk_lamp_arm_01 replaced by custom John Deere Tractor Lamp on the PC desk!)
    ['modern_wooden_cabinet',     [ 3.50, 0,     1.25],  1.571, 1.00, null, null, null,
     [-0.25, 0, -0.10]],
    // (Ottoman_01 foot rest cleanly removed!)
    ['wooden_bookshelf_worn',     [ 3.35, 0,    -3.25],  0.000, 1.00,
     '📚 CYBERSECURITY LIBRARY // OPEN-SOURCE PDF BOOKS & BLOG', 'library', NEON.yellow],
    // YETI-style insulated tumbler, sitting on the desktop beside the keyboard.
    ['modified_thermos',          [-0.62, 0.80, -2.56],  0.60,  1.00, null, null, null]
];

const MODEL_ACTIONS = {
    chair:   function () { window.inspectGamerGear && window.inspectGamerGear('chair'); },
    // Opens the open-source Cybersecurity & Ethical Hacking PDF Library (with quick switch to Blog).
    library: function () {
        if (window.openCyberLibrary) { window.openCyberLibrary(); }
        else if (window.openWindow) { window.openWindow('win-blog'); }
    },
    boombox: function () { window.openWindow && window.openWindow('win-boombox'); },
    /* The CRT is the room's entertainment display, so it opens the Cinema
       Gaming Wall. The blog it used to open is a channel on that wall and is
       still on the bookshelf, so nothing became unreachable. */
    tv:      function () {
        if (window.openSmashGame) { window.openSmashGame(); }
        else if (window.openCinemaWall) { window.openCinemaWall(); }
    },
    /* The coffee table's own surface. Falls back to the boombox window if the
       lounge script is not loaded, so the table is never a dead click. */
    loungetable: function () {
        if (window.openLoungeTable) { window.openLoungeTable(); }
        else if (window.openWindow) { window.openWindow('win-boombox'); }
    },
    /* Launches the driver station, which in turn starts CYBER RACER. If the
       lounge script is missing we start the racer directly by id rather than
       opening the arcade menu, which does not carry a racer. */
    cybergp: function () {
        if (window.openCyberGP) { window.openCyberGP(); }
        else if (window.openCyberArcadeGame) { window.openCyberArcadeGame('racer'); }
    },
    deck:    function () { window.openWindow && window.openWindow('win-deck'); },
    ottoman: function () { window.openWindow && window.openWindow('win-deck'); }
};

/* The CC0 shelf ships empty. Board heights were measured off the mesh itself
   (largest up-facing surfaces): 0.11, 0.39, 0.67, 0.96, 1.28, 1.66 in local
   space, inside a 1.38 x 0.58 x 2.06 carcass. Everything below is placed on
   those boards, so nothing floats or passes through a shelf. */
const SHELF_Y = [0.11, 0.39, 0.67, 0.96, 1.28, 1.66];


/* High-res animated retro-cyber display mounted flush over Television_01 front glass.
   Model bounds (measured from glTF): x=[-0.30..+0.30], y=[0..0.457], front z=+0.212. */
function buildCyberCrtTv() {
    const tvG = new THREE.Group();
    tvG.name = 'cyberCrtTv';
    tvG.position.set(3.50, 0.68, 0.58);
    tvG.rotation.y = -1.51;
    scene.add(tvG);

    const cabMat   = mat.plastic(0x1f2230, 0.42);   // matte charcoal/deep-indigo front cabinet
    const rearMat  = mat.plastic(0x151824, 0.50);   // deeper tapered rear CRT housing
    const bezelMat = mat.plastic(0x090b12, 0.34);   // recessed inner bezel frame
    const knobMat  = mat.metal(0x94a3b8, 0.30);     // tactile rotary knobs
    const grilleMat= mat.plastic(0x0b0e16, 0.65);

    // Rubberized plinth feet sitting flush at y=0
    [[-0.22, -0.14], [0.22, -0.14], [-0.22, 0.14], [0.22, 0.14]].forEach(function (fp) {
        box(0.06, 0.018, 0.06, grilleMat, fp[0], 0.009, fp[1], tvG);
    });

    // Main beveled front cabinet body (0.60W x 0.44H x 0.22D)
    box(0.60, 0.44, 0.22, cabMat, 0, 0.238, 0.05, tvG);
    // Subtle neon cyan accent trim strip along front top lip
    box(0.56, 0.008, 0.010, mat.emissive(NEON.cyan, 1.45), 0, 0.446, 0.162, tvG).castShadow = false;

    // Deep tapered rear CRT housing + horizontal louver vents
    const rear = box(0.46, 0.34, 0.22, rearMat, 0, 0.245, -0.15, tvG);
    for (let vi = 0; vi < 5; vi++) {
        box(0.34, 0.010, 0.014, grilleMat, 0, 0.16 + vi * 0.042, -0.262, tvG).castShadow = false;
    }

    // Recessed inner dark bezel frame strictly on the left/main face (screen centered at x=-0.06)
    const sx = -0.06, sy = 0.242, sw = 0.376, sh = 0.284;
    // Top, bottom, left, right bezel bars framing the exact screen opening (zero overlap or z-fighting!)
    box(sw + 0.044, 0.022, 0.022, bezelMat, sx, sy + sh / 2 + 0.011, 0.162, tvG);
    box(sw + 0.044, 0.022, 0.022, bezelMat, sx, sy - sh / 2 - 0.011, 0.162, tvG);
    box(0.022, sh, 0.022, bezelMat, sx - sw / 2 - 0.011, sy, 0.162, tvG);
    box(0.022, sh, 0.022, bezelMat, sx + sw / 2 + 0.011, sy, 0.162, tvG);

    // Right control column: speaker grille slots, tactile rotary CH/VOL knobs, tiny glowing power LED
    const rx = 0.215;
    for (let si = 0; si < 7; si++) {
        box(0.098, 0.008, 0.012, grilleMat, rx, 0.11 + si * 0.018, 0.162, tvG).castShadow = false;
    }
    [0.345, 0.278].forEach(function (ky) {
        const knob = cyl(0.022, 0.025, 0.022, 18, knobMat, rx, ky, 0.168, tvG);
        knob.rotation.x = Math.PI / 2;
        knob.castShadow = false;
        const cap = cyl(0.014, 0.014, 0.024, 14, bezelMat, rx, ky, 0.172, tvG);
        cap.rotation.x = Math.PI / 2;
        cap.castShadow = false;
    });
    const pwrLed = box(0.018, 0.010, 0.010, mat.emissive(NEON.lime, 2.2), rx - 0.028, 0.398, 0.165, tvG);
    pwrLed.castShadow = false;

    // Animated CyberCritters intro CanvasTexture seated precisely inside the recessed bezel aperture
    const tvCv = document.createElement('canvas');
    tvCv.width = 640; tvCv.height = 480;
    const tx = tvCv.getContext('2d');
    const tvTex = new THREE.CanvasTexture(tvCv);
    tvTex.colorSpace = THREE.SRGBColorSpace;

    // Custom CyberCritters animated boot-up intro (zero per-frame allocations, ~13 Hz)
    let ccPawImg = null;
    try {
        const pi = new Image();
        pi.crossOrigin = 'anonymous';
        pi.onload = function () { ccPawImg = pi; };
        pi.src = 'images/cyber-paw-logo.png';
    } catch (_) {}

    const CC_CYCLE = 8.0;
    const CC_TRACES = [
        [[-1, -0.35], [-0.48, -0.35], [-0.22, -0.10]],
        [[ 1, -0.35], [ 0.48, -0.35], [ 0.22, -0.10]],
        [[-1,  0.22], [-0.54,  0.22], [-0.26,  0.04]],
        [[ 1,  0.22], [ 0.54,  0.22], [ 0.26,  0.04]],
        [[-0.65, -0.9], [-0.30, -0.52], [-0.14, -0.22]],
        [[ 0.65, -0.9], [ 0.30, -0.52], [ 0.14, -0.22]],
        [[-0.60,  0.9], [-0.28,  0.50], [-0.12,  0.20]],
        [[ 0.60,  0.9], [ 0.28,  0.50], [ 0.12,  0.20]]
    ];
    const CC_TRACE_COLS = ['#00f3ff', '#ff00a0', '#8b5cf6', '#39ff14'];
    const CC_SPARKS = [];
    for (let si = 0; si < 22; si++) {
        CC_SPARKS.push({
            x: (si * 73) % 640,
            y: (si * 137) % 480,
            vx: ((si % 5) - 2) * 14,
            vy: -18 - (si % 4) * 9,
            r: 1.4 + (si % 3) * 0.9,
            c: CC_TRACE_COLS[si % CC_TRACE_COLS.length]
        });
    }

    function drawCcVectorPaw(cx, cy, s) {
        tx.save();
        tx.translate(cx, cy);
        tx.fillStyle = '#00f3ff';
        tx.strokeStyle = '#ff00a0';
        tx.lineWidth = 3;
        tx.beginPath(); tx.ellipse(0, s * 0.15, s * 0.30, s * 0.24, 0, 0, Math.PI * 2); tx.fill(); tx.stroke();
        [[-0.31, -0.14, -0.35], [-0.11, -0.33, -0.12], [0.11, -0.33, 0.12], [0.31, -0.14, 0.35]].forEach(function (tp) {
            tx.beginPath(); tx.ellipse(tp[0] * s, tp[1] * s, s * 0.115, s * 0.155, tp[2], 0, Math.PI * 2); tx.fill(); tx.stroke();
        });
        tx.restore();
    }

    const tvBgGrad = tx.createLinearGradient(0, 0, 0, 480);
    tvBgGrad.addColorStop(0, '#040714');
    tvBgGrad.addColorStop(0.55, '#0b102c');
    tvBgGrad.addColorStop(1, '#120624');
    const tvHaloGrad = tx.createRadialGradient(320, 205, 12, 320, 205, 240);
    tvHaloGrad.addColorStop(0, 'rgba(0, 243, 255, 0.26)');
    tvHaloGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.14)');
    tvHaloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    function drawCyberCrittersIntroFrame(t) {
        const phase = t % CC_CYCLE;
        const cx = 320, cy = 205;

        tx.fillStyle = tvBgGrad;
        tx.fillRect(0, 0, 640, 480);

        tx.fillStyle = tvHaloGrad;
        tx.fillRect(0, 0, 640, 480);

        // Subtle perspective grid floor
        tx.save();
        tx.strokeStyle = 'rgba(0, 243, 255, 0.16)';
        tx.lineWidth = 1.2;
        const horizon = 326;
        for (let hi = 0; hi < 7; hi++) {
            const gy = horizon + hi * hi * 4.4;
            tx.beginPath(); tx.moveTo(0, gy); tx.lineTo(640, gy); tx.stroke();
        }
        for (let vi = -6; vi <= 6; vi++) {
            tx.beginPath(); tx.moveTo(cx + vi * 26, horizon); tx.lineTo(cx + vi * 105, 480); tx.stroke();
        }
        tx.restore();

        // Fade out gently at end of loop for seamless reset
        let masterAlpha = 1;
        if (phase > 7.2) masterAlpha = Math.max(0, 1 - (phase - 7.2) / 0.8);
        tx.save();
        tx.globalAlpha = masterAlpha;

        // Shooting neon circuit traces radiating outward from center
        const traceProg = Math.min(1, phase / 1.8);
        tx.lineWidth = 2.6;
        for (let i = 0; i < CC_TRACES.length; i++) {
            const tr = CC_TRACES[i];
            tx.strokeStyle = CC_TRACE_COLS[i % CC_TRACE_COLS.length];
            const x0 = cx + tr[2][0] * 260, y0 = cy + tr[2][1] * 200;
            const x1 = cx + tr[1][0] * 260, y1 = cy + tr[1][1] * 200;
            const x2 = cx + tr[0][0] * 260, y2 = cy + tr[0][1] * 200;
            tx.beginPath();
            tx.moveTo(x0, y0);
            if (traceProg < 0.5) {
                const u = traceProg * 2;
                tx.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u);
            } else {
                const u = (traceProg - 0.5) * 2;
                tx.lineTo(x1, y1);
                tx.lineTo(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u);
            }
            tx.stroke();
            // Glowing node tip
            if (traceProg > 0.1) {
                const nx = traceProg < 0.5 ? (x0 + (x1 - x0) * traceProg * 2) : (x1 + (x2 - x1) * (traceProg - 0.5) * 2);
                const ny = traceProg < 0.5 ? (y0 + (y1 - y0) * traceProg * 2) : (y1 + (y2 - y1) * (traceProg - 0.5) * 2);
                tx.fillStyle = '#ffffff';
                tx.beginPath(); tx.arc(nx, ny, 3.2, 0, Math.PI * 2); tx.fill();
            }
        }

        // Expanding pulse rings
        for (let ri = 0; ri < 2; ri++) {
            const rp = ((phase * 0.65) + ri * 0.5) % 1;
            tx.strokeStyle = ri === 0 ? 'rgba(0,243,255,' + ((1 - rp) * 0.55).toFixed(2) + ')' : 'rgba(255,0,160,' + ((1 - rp) * 0.48).toFixed(2) + ')';
            tx.lineWidth = 2.5;
            tx.beginPath(); tx.arc(cx, cy, 42 + rp * 165, 0, Math.PI * 2); tx.stroke();
        }

        // Drifting cyber spark particles
        for (let si = 0; si < CC_SPARKS.length; si++) {
            const sp = CC_SPARKS[si];
            const px = ((sp.x + sp.vx * t) % 640 + 640) % 640;
            const py = ((sp.y + sp.vy * t) % 480 + 480) % 480;
            tx.fillStyle = sp.c;
            tx.beginPath(); tx.arc(px, py, sp.r, 0, Math.PI * 2); tx.fill();
        }

        // Smooth Cyber Paw logo reveal with glow pulse
        if (phase > 0.55) {
            const pA = Math.min(1, (phase - 0.55) / 0.7);
            const pulse = 1 + Math.sin(phase * 4.2) * 0.04;
            tx.save();
            tx.globalAlpha = masterAlpha * pA;
            tx.translate(cx, cy);
            tx.scale(pulse, pulse);
            if (ccPawImg) {
                tx.drawImage(ccPawImg, -84, -84, 168, 168);
            } else {
                drawCcVectorPaw(0, 6, 134);
            }
            // Holographic diagonal sheen sweep across logo
            const sweep = ((phase - 1.2) % 3.2) / 1.1;
            if (sweep >= 0 && sweep <= 1) {
                const sx = -110 + sweep * 220;
                tx.fillStyle = 'rgba(255, 255, 255, 0.28)';
                tx.beginPath();
                tx.moveTo(sx - 18, -86); tx.lineTo(sx + 10, -86);
                tx.lineTo(sx - 34, 86);  tx.lineTo(sx - 62, 86);
                tx.closePath(); tx.fill();
            }
            tx.restore();
        }

        // Crisp CYBERCRITTERS wordmark + SECURE YOUR VICTORY subtitle
        if (phase > 1.45) {
            const tA = Math.min(1, (phase - 1.45) / 0.65);
            tx.save();
            tx.globalAlpha = masterAlpha * tA;
            tx.textAlign = 'center';
            tx.fillStyle = '#e0f2fe';
            tx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
            tx.fillText('CYBERCRITTERS', cx, 358);
            tx.fillStyle = '#39ff14';
            tx.font = 'bold 15px monospace';
            tx.fillText('Secure Your Victory / Press to Play', cx, 392);
            tx.restore();
        }

        tx.restore();

        // Subtle CRT phosphor scanline sheen
        tx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        for (let sy = 0; sy < 480; sy += 4) tx.fillRect(0, sy, 640, 1);

        tvTex.needsUpdate = true;
    }

    drawCyberCrittersIntroFrame(0);
    const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(sw, sh),
        new THREE.MeshBasicMaterial({ map: tvTex })
    );
    screen.position.set(sx, sy, 0.164);
    screen.castShadow = false;
    tvG.add(screen);

    let lastTvDraw = -1;
    crib3d.ticks.push(function (t) {
        if (!camMoving && t - lastTvDraw >= 0.16) {
            lastTvDraw = t;
            drawCyberCrittersIntroFrame(t);
        }
    });

    interactive(tvG, '📺 CRT TV // PLAY CRITTER SMASH MELEE', function () {
        if (window.openSmashGame) window.openSmashGame();
        else if (window.openCinemaWall) window.openCinemaWall();
    }, NEON.cyan);
    return tvG;
}
function dressTelevision(root) { /* replaced by custom procedural buildCyberCrtTv() */ }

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

        if (s === 5) {                      // top shelf: collectibles (spaced cleanly beside fixed Lava Lamp at +0.44!)
            const tw = new THREE.Vector3(-0.42, 0, 0.02).add(root.position);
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
            // a small holo cube and a pot plant cleanly left of the Lava Lamp
            const cube = box(0.085, 0.085, 0.085, mat.emissive(NEON.cyan, 0.9), -0.10, y + 0.045, 0.02, root);
            cube.castShadow = false;
            cyl(0.055, 0.045, 0.07, 14, mat.plastic(0x7a4a2a, 0.8), 0.16, y + 0.035, 0.02, root);
            const leaf = new THREE.Mesh(getSphGeo(0.072, 12), mat.plastic(0x2f6b33, 0.9));
            leaf.position.set(0.16, y + 0.122, 0.02); leaf.scale.y = 1.2; root.add(leaf);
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
        /* GLTFLoader rejects the WHOLE model when any single texture of it
           fails, and the room asks for forty-odd of them at once, so one
           stalled image used to cost the entire prop. Two of these props carry
           a way in -- CoffeeTable_01 is the Smart Lounge Table and gamepad is
           the Cyber GP cockpit -- so losing one silently removes a feature,
           not just a decoration. The failures this guards against are
           transient, so try again before giving up on the prop. */
        const TRIES = 3;
        return new Promise(function (resolve) {
          if (id === 'CoffeeTable_01' || id === 'modern_wooden_cabinet') {
              const root = (id === 'CoffeeTable_01') ? buildCyberCoffeeTable() : buildCyberTvCabinet();
              root.position.set(pos[0], pos[1], pos[2]);
              root.rotation.y = rotY;
              root.scale.setScalar(scale);
              scene.add(root);
              if (fitOffset) {
                  root.updateWorldMatrix(true, true);
                  const fb = new THREE.Box3().setFromObject(root);
                  fb.translate(new THREE.Vector3(fitOffset[0], fitOffset[1], fitOffset[2]));
                  root.userData.fitBox = fb;
              }
              if (tooltip && actionKey && MODEL_ACTIONS[actionKey]) {
                  interactive(root, tooltip, MODEL_ACTIONS[actionKey], glow || NEON.cyan);
              }
              done++; onStep && onStep(done, MODEL_PLAN.length, id);
              resolve(root);
              return;
          }
          const attempt = function (n) {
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
                if (id === 'Television_01') { /* handled by buildCyberCrtTv */ }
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
                if (n < TRIES) {
                    // back off a little: the point is to miss the burst
                    setTimeout(function () { attempt(n + 1); }, 350 * n);
                    return;
                }
                // A missing model must never stop the room from rendering.
                console.warn('[crib3d] prop "' + id + '" did not load in ' + TRIES +
                             ' tries; the room is going up without it');
                done++; onStep && onStep(done, MODEL_PLAN.length, id);
                resolve(null);
            });
          };
          attempt(1);
        });
    }));
}

// ---------------------------------------------------------------
// 3D CYBERCRITTERS
//
// The six mascots are bespoke brand characters with no free model
// anywhere, so they are built from geometry using each critter's own
// palette from CRITTER_DB. Procedural skeletal-style animation gives
// idle breathing, blinking, head turns, walking, eating and sleeping.
// ---------------------------------------------------------------
/* ---------------------------------------------------------------
   THE SIX CYBERCRITTERS

   Same roster as CRITTER_DB in crib.js -- same ids, names and species.
   The roster spans dogs, a tabby cat, a bear cub, a hedgehog and a hamster.

   The mascots are sculpted here. The approach is organic rather than mechanical:
   bodies are built from overlapping, non-uniformly scaled ellipsoids so no
   seam reads as a joint, coats use real CC0 fur normal/roughness maps, and
   fluffy species carry a soft translucent fur shell. Each species gets its
   own cyber details, including circuits and the hamster's cyber glasses.
   --------------------------------------------------------------- */

/* Fur material from the CC0 coat textures — cached so swapping critters never
   allocates duplicate PBR materials or triggers shader recompilation stalls. */
const _furMatCache = new Map();
function fur(color, { kind = 'short', repeat = [3, 3], nScale = 0.6, rough = 0.95 } = {}) {
    const key = `${color}|${kind}|${repeat[0]}x${repeat[1]}|${nScale}|${rough}`;
    if (_furMatCache.has(key)) return _furMatCache.get(key);
    const dir = kind === 'curly' ? 'curly_teddy_natural' : 'polar_fleece';
    const m = new THREE.MeshStandardMaterial({
        color: color,
        normalMap: loadTex(`textures/${dir}/nor_gl.jpg`, { repeat }),
        roughnessMap: loadTex(`textures/${dir}/Rough.jpg`, { repeat }),
        roughness: rough,
        metalness: 0.0
    });
    m.normalScale = new THREE.Vector2(nScale, nScale);
    _furMatCache.set(key, m);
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
                 coat: 0xf5f8ff, mark: 0xffffff, muzzle: 0xf6f8fc, nose: 0x000000,
                 eye: 0x2e86c7, kind: 'curly', fluff: 0.34,
                 personality: 'adventurous', toy: 'bone',
                 pace: 1.15, wag: 1.1, curious: 1.2, bounce: 1.0 },
    gettyspaghetti: { species: 'cat', accent: 0xff9d24,
                 coat: 0xe87516, mark: 0xf59e0b, muzzle: 0xffedd5, nose: 0x9a3412,
                 eye: 0x93c923, kind: 'short', fluff: 0.04,
                 personality: 'curious', toy: 'ball',
                 pace: 1.00, wag: 0.75, curious: 1.45, bounce: 0.85 },
    hamster: { species: 'hamster', accent: 0x39ff14,
                 coat: 0xc89262, mark: 0xf1dfc4, muzzle: 0xffeee0, nose: 0x854d3d,
                 eye: 0x3a241b, kind: 'short', fluff: 0.08,
                 personality: 'curious', toy: 'puzzle',
                 pace: 1.25, wag: 0.18, curious: 1.2, bounce: 0.38 },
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
    cat:      { torso: 0.090, len: 0.150, legR: 0.023, legL: 0.155, headR: 0.092,
                snout: 0.043, earH: 0.090, tail: 0.125, scale: 1.22, eyeR: 0.0185 },
    hamster:  { torso: 0.080, len: 0.088, legR: 0.018, legL: 0.095, headR: 0.072,
                snout: 0.031, earH: 0.045, tail: 0.012, scale: 1.48, eyeR: 0.0145 },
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
    // shoulder / haunch taper blends smoothly into the barrel
    blob(coatMat, r * 1.32, 0.95, 1.05, 1.05, 0, -L * 0.04, front ? 0.008 : -0.008, hip, 14);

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
   to its own approximate or documented real-world size, so the small pets
   remain distinct beside the larger companions.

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
        species: 'White Shepsky (German Shepherd × Siberian Husky)', age: 'puppy, ~4 months',
        witherCm: 36.0, lengthCm: 52, postureK: 1.24,
        source: 'Approximate puppy proportions for a white German Shepherd–Siberian Husky mix; ' +
                'individual size varies by parent breeds.'
    },
    gettyspaghetti: {
        species: 'Domestic shorthair cat', age: 'adult',
        witherCm: 25, lengthCm: 45, postureK: 1.35,
        source: 'Approximate adult domestic-cat proportions; individual size varies.'
    },
    hamster: {
        species: 'Syrian hamster', age: 'adult',
        witherCm: 7, lengthCm: 16, postureK: 1.15,
        source: 'Approximate adult Syrian-hamster proportions; individual size varies.'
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
            const materials = Array.isArray(c.material) ? c.material : [c.material];
            /* The cyber accents ride a separate "*Glow" decal shell, and that
               material alone opts OUT of tone mapping.

               The room tone-maps with ACES, which desaturates a bright
               emissive towards white: measured on screen, a pure green glow
               produced exactly ZERO green pixels. Switching tone mapping off
               for the whole coat fixed the colour but bleached the fur with
               it, because one material cannot have a tone-mapped diffuse and
               an untone-mapped emission. Hence the separate shell. */
            materials.forEach(function (material) {
                if (!material) return;
                material.envMapIntensity = 0.75;
                if (/Glow$/.test(material.name || '')) {
                    material.toneMapped = false;
                    material.envMapIntensity = 0.0;
                    material.needsUpdate = true;
                    return;
                }
                // scanned or photogrammetry assets often ship fully rough or fully
                // smooth; nudge toward a believable coat without hiding the texture
                if (material.isMeshStandardMaterial) {
                    if (material.roughness !== undefined && material.roughness < 0.35) {
                        material.roughness = 0.75;
                    }
                    material.metalness = Math.min(material.metalness || 0, 0.1);
                }
                if (id === 'kodavolt' && material.name === 'Koda_noseMat') {
                    material.color.setHex(0x000000);
                    material.roughness = 0.32;
                    material.metalness = 0;
                    if (material.emissive) material.emissive.setHex(0x000000);
                    material.needsUpdate = true;
                }
            });
            if (materials.some(function (material) {
                return material && /Glow$/.test(material.name || '');
            })) {
                c.castShadow = false;
                c.receiveShadow = false;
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

/* High-craft sculpted 3D mascots with layered glossy eyes, breed-accurate fur
   markings, sculpted paws, and signature CyberCritters tech gear. Set true so
   the room renders these richer articulated pets by default over the thin
   skin-modifier placeholder GLBs. */
const PREFER_HIGHCRAFT_CRITTERS = true;

/* Custom high-res procedural textures for Iggy-Byte (Boston Terrier) matching
   the official CyberCritters brand art:
   - Sleek jet-black coat with crisp white chest/belly AND glowing neon
     pink/magenta + cyan circuit-board traces along both flanks.
   - Expressive white sclera + warm brown iris + glossy pupil eyes.
   - Cybernetic motherboard chest/neck plate with glowing cyan/green/pink PCB
     traces and microchips. */
let _cachedBostonTorsoTex = null;
function makeBostonTorsoTex() {
    if (_cachedBostonTorsoTex) return _cachedBostonTorsoTex;
    const W = 1024, H = 1024;
    const diff = document.createElement('canvas'); diff.width = W; diff.height = H;
    const d = diff.getContext('2d');
    const em = document.createElement('canvas'); em.width = W; em.height = H;
    const e = em.getContext('2d');

    // Sleek glossy jet-black short-hair Boston Terrier coat (matches cybercritters.net banner photo!)
    d.fillStyle = '#11141c';
    d.fillRect(0, 0, W, H);
    for (let i = 0; i < 4200; i++) {
        const fx = (i * 197) % W, fy = (i * 353) % H;
        d.strokeStyle = i % 3 === 0 ? 'rgba(62,72,96,0.20)' : 'rgba(5,7,12,0.32)';
        d.lineWidth = 1.3;
        d.beginPath(); d.moveTo(fx, fy); d.lineTo(fx + ((i % 5) - 2), fy + 10); d.stroke();
    }
    e.fillStyle = '#000000';
    e.fillRect(0, 0, W, H);

    // Pure crisp bright-white Boston Terrier chest bib & belly tuxedo (clean white fur, NO bulky metal chest plate!)
    const bGrad = d.createRadialGradient(W * 0.75, H * 0.50, W * 0.08, W * 0.75, H * 0.50, W * 0.19);
    bGrad.addColorStop(0, '#ffffff'); bGrad.addColorStop(0.84, '#f4f7fb'); bGrad.addColorStop(1, 'rgba(244,247,251,0)');
    d.fillStyle = bGrad;
    d.beginPath(); d.ellipse(W * 0.75, H * 0.50, W * 0.19, H * 0.46, 0, 0, Math.PI * 2); d.fill();
    const bibGrad = d.createLinearGradient(0, 0, 0, H * 0.36);
    bibGrad.addColorStop(0, '#ffffff'); bibGrad.addColorStop(0.80, '#f4f7fb'); bibGrad.addColorStop(1, 'rgba(244,247,251,0)');
    d.fillStyle = bibGrad;
    d.fillRect(W * 0.50, 0, W * 0.50, H * 0.36);

    // Exact Banner Photo Cyber Circuit Traces on both black flanks & haunches:
    // Sleek hot-magenta (#ff2bb5) & electric-cyan (#00f3ff) angular PCB lines with glowing circular nodes!
    const drawFlankPCB = (cx, mirror) => {
        const s = mirror ? -1 : 1;
        const lines = [
            // Sweeping upper-flank cyan trace branching from collar down the back/flank
            { col: '#00f3ff', w: 9, pts: [[18, 0.14], [18, 0.34], [64, 0.40], [64, 0.64], [30, 0.72]], node: [30, 0.72] },
            { col: '#00f3ff', w: 7, pts: [[48, 0.22], [86, 0.28], [86, 0.52], [116, 0.58]], node: [116, 0.58] },
            // Signature hot-magenta shoulder-to-ribcage & hip circuit bus matching the photo!
            { col: '#ff2bb5', w: 10, pts: [[-10, 0.18], [-10, 0.42], [40, 0.48], [40, 0.72], [6, 0.80]], node: [6, 0.80] },
            { col: '#ff2bb5', w: 8,  pts: [[-40, 0.24], [-40, 0.50], [4, 0.56], [4, 0.70]], node: [-40, 0.24] },
            { col: '#ff42c6', w: 7,  pts: [[72, 0.58], [108, 0.66], [108, 0.82], [78, 0.87]], node: [78, 0.87] },
            { col: '#00f3ff', w: 6,  pts: [[-24, 0.64], [-58, 0.70], [-58, 0.84]], node: [-58, 0.84] }
        ];
        lines.forEach(function (tr) {
            [d, e].forEach(function (ctx, isEm) {
                ctx.strokeStyle = tr.col;
                ctx.lineWidth = isEm ? tr.w + 4 : tr.w;
                ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                ctx.beginPath();
                tr.pts.forEach(function (pt, idx) {
                    const px = ((cx + s * pt[0]) % W + W) % W;
                    const py = pt[1] * H;
                    if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                });
                ctx.stroke();
                // Circular glowing PCB solder-ring node
                const npt = tr.node || tr.pts[tr.pts.length - 1];
                const lx = ((cx + s * npt[0]) % W + W) % W, ly = npt[1] * H;
                ctx.fillStyle = tr.col;
                ctx.beginPath(); ctx.arc(lx, ly, tr.w * 1.45, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#0c101b';
                ctx.beginPath(); ctx.arc(lx, ly, tr.w * 0.65, 0, Math.PI * 2); ctx.fill();
            });
        });
    };
    drawFlankPCB(W * 0.04, false);
    drawFlankPCB(W * 0.46, true);

    const map = new THREE.CanvasTexture(diff); map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const emMap = new THREE.CanvasTexture(em); emMap.colorSpace = THREE.SRGBColorSpace;
    _cachedBostonTorsoTex = { map: map, emissiveMap: emMap };
    return _cachedBostonTorsoTex;
}

let _cachedBostonChestTex = null;
function makeBostonChestCircuitTex() {
    if (_cachedBostonChestTex) return _cachedBostonChestTex;
    const N = 1024;
    const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
    const c = cv.getContext('2d');
    const emCv = document.createElement('canvas'); emCv.width = N; emCv.height = N;
    const e = emCv.getContext('2d');

    // Deep obsidian cyber-chassis matching the exact CyberCritters logo chest!
    c.fillStyle = '#11161e'; c.fillRect(0, 0, N, N);
    e.fillStyle = '#000000'; e.fillRect(0, 0, N, N);

    const AQUA = '#66f5e6';
    const PINK = '#f2578d';
    const GOLD = '#f2d06b';
    const SILVER = '#cbd5e1';

    // Outer glowing mint-aqua chest silhouette contour line (frames the PCB cleanly on the black coat)
    [c, e].forEach((ctx, isEm) => {
        ctx.strokeStyle = AQUA;
        ctx.lineWidth = isEm ? 14 : 10;
        ctx.beginPath();
        ctx.ellipse(512, 512, 472, 476, 0, 0, Math.PI * 2);
        ctx.stroke();
    });

    const drawTrace = (pts, col, w, viaStart, viaEnd, viaCol) => {
        [c, e].forEach((ctx, isEm) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = isEm ? w + 3 : w;
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
            ctx.stroke();
            const drawVia = (pt) => {
                ctx.fillStyle = '#11161e';
                ctx.beginPath(); ctx.arc(pt[0], pt[1], w * 1.45, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = viaCol || col; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.arc(pt[0], pt[1], w * 1.45, 0, Math.PI * 2); ctx.stroke();
            };
            if (viaStart) drawVia(pts[0]);
            if (viaEnd) drawVia(pts[pts.length - 1]);
        });
    };

    // Exact dense symmetrical mint-aqua PCB bus traces radiating from collar & around the 3 chest ICs!
    const traces = [
        // Left shoulder & flank traces
        [[112, 130], [112, 310], [68, 354], [68, 760]],
        [[164, 108], [164, 270], [122, 312], [122, 490]],
        [[214, 96],  [214, 356]],
        [[264, 92],  [264, 344]],
        [[314, 96],  [314, 362]],
        [[154, 628], [154, 840]],
        [[208, 636], [208, 774], [162, 820]],
        [[262, 640], [262, 742], [292, 772], [292, 888]],
        [[354, 636], [354, 912]],
        // Center bus traces framing the center Silver IC
        [[414, 96],  [414, 396]],
        [[462, 88],  [462, 392]],
        [[512, 86],  [512, 390]],
        [[562, 88],  [562, 392]],
        [[610, 96],  [610, 396]],
        [[442, 646], [442, 926]],
        [[488, 650], [488, 944]],
        [[536, 650], [536, 944]],
        [[582, 646], [582, 926]],
        // Right shoulder & flank traces (mirrored)
        [[912, 130], [912, 310], [956, 354], [956, 760]],
        [[860, 108], [860, 270], [902, 312], [902, 490]],
        [[810, 96],  [810, 356]],
        [[760, 92],  [760, 344]],
        [[710, 96],  [710, 362]],
        [[870, 628], [870, 840]],
        [[816, 636], [816, 774], [862, 820]],
        [[762, 640], [762, 742], [732, 772], [732, 888]],
        [[670, 636], [670, 912]]
    ];
    traces.forEach((pts, idx) => drawTrace(pts, AQUA, 9, idx % 3 === 0, true, idx % 7 === 0 ? GOLD : AQUA));

    // Helper for crisp 4-sided pinned QFP IC microchips (exact match to logo!)
    const drawIC = (cx, cy, sz, fillCol, borderCol, pinCol) => {
        const half = sz / 2;
        [c, e].forEach((ctx, isEm) => {
            ctx.fillStyle = isEm ? AQUA : (pinCol || '#eefdfa');
            for (let p = -2; p <= 2; p++) {
                const off = p * (sz * 0.165);
                ctx.fillRect(cx - half - 26, cy + off - 5, 26, 10);
                ctx.fillRect(cx + half,      cy + off - 5, 26, 10);
                ctx.fillRect(cx + off - 5,   cy - half - 22, 10, 22);
                ctx.fillRect(cx + off - 5,   cy + half,      10, 22);
            }
            ctx.fillStyle = isEm ? (fillCol === '#151c26' ? '#0d1a20' : fillCol) : fillCol;
            ctx.fillRect(cx - half, cy - half, sz, sz);
            ctx.strokeStyle = borderCol; ctx.lineWidth = 8;
            ctx.strokeRect(cx - half, cy - half, sz, sz);
        });
    };

    // Exact 3-Chip Chest Array from Cybercritter logo Transparent.jpg:
    //   Left  = Bright Mint-Aqua IC
    //   Center = Brushed Silver IC
    //   Right = Dark Obsidian IC with crisp white/aqua pins
    drawIC(268, 500, 134, AQUA, '#ffffff', '#e6fffc');
    drawIC(512, 514, 114, SILVER, AQUA, '#e2f8f6');
    drawIC(756, 500, 134, '#151c26', AQUA, '#eefdfa');

    // Exact Logo Lower-Chest Colored SMD Rectangles & Dot Vias!
    // Left: Bright Pink horizontal cap + Gold/Aqua dots | Right: Bright Mint-Aqua horizontal cap + Pink/Gold dots
    [
        [204, 756, 86, 36, PINK],
        [734, 756, 86, 36, AQUA],
        [326, 790, 28, 28, GOLD],
        [670, 790, 28, 28, PINK],
        [156, 688, 22, 22, GOLD],
        [846, 688, 22, 22, PINK]
    ].forEach(([rx, ry, rw, rh, col]) => {
        [c, e].forEach((ctx) => {
            ctx.fillStyle = col;
            ctx.fillRect(rx, ry, rw, rh);
        });
    });

    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const emMap = new THREE.CanvasTexture(emCv); emMap.colorSpace = THREE.SRGBColorSpace;
    _cachedBostonChestTex = { map: map, emissiveMap: emMap };
    return _cachedBostonChestTex;
}

let _cachedBostonLogoNeckTex = null;
function makeBostonLogoNeckTex() {
    if (_cachedBostonLogoNeckTex) return _cachedBostonLogoNeckTex;
    const W = 512, H = 512;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const emCv = document.createElement('canvas'); emCv.width = W; emCv.height = H;
    const e = emCv.getContext('2d');

    // Dark obsidian cyber-circuit neck skin wrapping cleanly from chin down into collar (matching logo!)
    c.fillStyle = '#12171e'; c.fillRect(0, 0, W, H);
    e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);

    const AQUA = '#62f2e4';
    const PINK = '#f2578d';
    const GOLD = '#f2d06b';

    // Dense upward-branching mint-aqua circuit traces & circular solder rings all around the neck
    for (let k = 0; k < 16; k++) {
        const bx = (k + 0.5) * (W / 16);
        const jog = (k % 2 === 0 ? 1 : -1) * 14;
        const yMid = 180 + (k % 3) * 55;
        const yTop = 52 + (k % 4) * 32;
        [c, e].forEach((ctx, isEm) => {
            ctx.strokeStyle = AQUA;
            ctx.lineWidth = isEm ? 5.5 : 4.2;
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(bx, H - 10);
            ctx.lineTo(bx, yMid);
            ctx.lineTo(bx + jog, yMid - 28);
            ctx.lineTo(bx + jog, yTop);
            ctx.stroke();

            // Glowing circular solder-ring via node at top & mid-neck
            [[bx + jog, yTop], [bx, yMid + 58]].forEach(([nx, ny], ni) => {
                ctx.fillStyle = '#12171e';
                ctx.beginPath(); ctx.arc(nx, ny, ni === 0 ? 8 : 6, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = (k % 5 === 0 && ni === 1) ? PINK : (k % 7 === 0 && ni === 1 ? GOLD : AQUA);
                ctx.lineWidth = 3.2;
                ctx.beginPath(); ctx.arc(nx, ny, ni === 0 ? 8 : 6, 0, Math.PI * 2); ctx.stroke();
            });
        });
    }

    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const emMap = new THREE.CanvasTexture(emCv); emMap.colorSpace = THREE.SRGBColorSpace;
    _cachedBostonLogoNeckTex = { map: map, emissiveMap: emMap };
    return _cachedBostonLogoNeckTex;
}

let _cachedCollarXTex = null;
function makeCollarXTagTex() {
    if (_cachedCollarXTex) return _cachedCollarXTex;
    const N = 128;
    const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
    const c = cv.getContext('2d');
    c.fillStyle = '#141a22'; c.fillRect(0, 0, N, N);
    // Outer glowing mint-aqua ring
    c.strokeStyle = '#62f2e4'; c.lineWidth = 10;
    c.beginPath(); c.arc(64, 64, 52, 0, Math.PI * 2); c.stroke();
    // Crisp mint-aqua 'X' inside circle (exact CyberCritters logo collar emblem!)
    c.lineWidth = 11; c.lineCap = 'round';
    c.beginPath(); c.moveTo(40, 40); c.lineTo(88, 88); c.stroke();
    c.beginPath(); c.moveTo(88, 40); c.lineTo(40, 88); c.stroke();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    _cachedCollarXTex = tex;
    return tex;
}

function makeSpeciesTorsoTex(sp) {
    const W = 512, H = 512;
    const diff = document.createElement('canvas'); diff.width = W; diff.height = H;
    const d = diff.getContext('2d');
    const em = document.createElement('canvas'); em.width = W; em.height = H;
    const e = em.getContext('2d');

    if (sp === 'husky') {
        // Blizzard-Bolt: bright white Shepsky coat with Iggy-style glowing cyber traces
        d.fillStyle = '#f5f8fc'; d.fillRect(0, 0, W, H);
        e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
        // Soft silver-white belly and chest keep the all-white coat dimensional
        d.fillStyle = '#e8eef5';
        d.beginPath(); d.ellipse(W * 0.75, H * 0.50, W * 0.22, H * 0.46, 0, 0, Math.PI * 2); d.fill();
        d.fillRect(W * 0.48, 0, W * 0.50, H * 0.24);
        const drawBolt = (cx, s) => {
            const bolts = [
                ['#00f3ff', 5, [[0, 0.22], [28, 0.34], [12, 0.46], [36, 0.60], [18, 0.76]]],
                ['#38bdf8', 3.5, [[-12, 0.30], [10, 0.42], [-4, 0.54], [20, 0.70]]],
                ['#39ff14', 2.5, [[16, 0.26], [32, 0.38], [22, 0.52]]]
            ];
            bolts.forEach(function ([col, w, pts]) {
                [d, e].forEach(function (ctx, isEm) {
                    ctx.strokeStyle = col; ctx.lineWidth = isEm ? w + 1.5 : w;
                    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                    ctx.beginPath();
                    pts.forEach(function (pt, idx) {
                        const px = ((cx + s * pt[0]) % W + W) % W;
                        const py = pt[1] * H;
                        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    });
                    ctx.stroke();
                });
            });
        };
        drawBolt(W * 0.05, 1);
        drawBolt(W * 0.45, -1);
        // A small motherboard badge at the front of the chest
        d.fillStyle = '#d7e2ee';
        d.fillRect(W * 0.60, H * 0.08, W * 0.23, H * 0.12);
        d.strokeStyle = '#00f3ff'; d.lineWidth = 3;
        d.strokeRect(W * 0.61, H * 0.09, W * 0.21, H * 0.10);
        e.strokeStyle = '#00f3ff'; e.lineWidth = 4;
        e.beginPath(); e.moveTo(W * 0.64, H * 0.14); e.lineTo(W * 0.77, H * 0.14); e.stroke();
    } else if (sp === 'cat') {
        d.fillStyle = '#e87516'; d.fillRect(0, 0, W, H);
        e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
        d.fillStyle = '#ffedd5';
        d.beginPath(); d.ellipse(W * 0.75, H * 0.52, W * 0.20, H * 0.44, 0, 0, Math.PI * 2); d.fill();
        const drawTabby = function (cx, direction) {
            [-22, 0, 22].forEach(function (offset, index) {
                d.strokeStyle = index === 1 ? '#9a3412' : '#b45309';
                d.lineWidth = index === 1 ? 7 : 5;
                d.lineCap = 'round';
                d.beginPath();
                d.moveTo(cx + direction * offset, H * 0.28);
                d.lineTo(cx + direction * (offset + 7), H * 0.38);
                d.lineTo(cx + direction * (offset - 1), H * 0.48);
                d.stroke();
            });
            [[0, 0.58], [18, 0.66]].forEach(function (trace) {
                [d, e].forEach(function (ctx, index) {
                    ctx.strokeStyle = index ? '#00f3ff' : '#00c7d4';
                    ctx.lineWidth = index ? 5 : 3.5;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(cx + direction * (trace[0] - 9), H * trace[1]);
                    ctx.lineTo(cx + direction * trace[0], H * (trace[1] + 0.04));
                    ctx.lineTo(cx + direction * (trace[0] + 12), H * (trace[1] + 0.04));
                    ctx.stroke();
                });
            });
        };
        drawTabby(W * 0.05, 1);
        drawTabby(W * 0.45, -1);
    } else if (sp === 'hamster') {
        d.fillStyle = '#c89262'; d.fillRect(0, 0, W, H);
        e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
        d.fillStyle = '#f1dfc4';
        d.beginPath(); d.ellipse(W * 0.75, H * 0.52, W * 0.23, H * 0.44, 0, 0, Math.PI * 2); d.fill();
        d.beginPath(); d.ellipse(W * 0.17, H * 0.32, W * 0.15, H * 0.27, 0, 0, Math.PI * 2); d.fill();
        [[W * 0.06, 1], [W * 0.44, -1]].forEach(function (side) {
            [d, e].forEach(function (ctx, index) {
                ctx.strokeStyle = index ? '#ff00a0' : '#e83e9b';
                ctx.lineWidth = index ? 4 : 2.5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(side[0] - side[1] * 12, H * 0.48);
                ctx.lineTo(side[0], H * 0.54);
                ctx.lineTo(side[0] + side[1] * 14, H * 0.54);
                ctx.stroke();
            });
        });
    } else if (sp === 'bear') {
        // Bram-Core: rich chestnut-brown fur, warm caramel chest/belly, golden-amber & emerald hex-circuit traces
        d.fillStyle = '#5a3920'; d.fillRect(0, 0, W, H);
        e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
        d.fillStyle = '#8b603b';
        d.beginPath(); d.ellipse(W * 0.75, H * 0.50, W * 0.18, H * 0.42, 0, 0, Math.PI * 2); d.fill();
        const drawHex = (cx, s) => {
            const traces = [
                ['#ffc24d', 4.5, [[0, 0.26], [20, 0.32], [20, 0.54], [4, 0.66], [24, 0.74]]],
                ['#39ff14', 3.5, [[-10, 0.34], [10, 0.44], [10, 0.62], [-8, 0.72]]]
            ];
            traces.forEach(function ([col, w, pts]) {
                [d, e].forEach(function (ctx, isEm) {
                    ctx.strokeStyle = col; ctx.lineWidth = isEm ? w + 1.5 : w;
                    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                    ctx.beginPath();
                    pts.forEach(function (pt, idx) {
                        const px = ((cx + s * pt[0]) % W + W) % W;
                        const py = pt[1] * H;
                        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    });
                    ctx.stroke();
                    const last = pts[pts.length - 1];
                    ctx.fillStyle = col;
                    ctx.beginPath(); ctx.arc(((cx + s * last[0]) % W + W) % W, last[1] * H, w, 0, Math.PI * 2); ctx.fill();
                });
            });
        };
        drawHex(W * 0.06, 1);
        drawHex(W * 0.44, -1);
    } else {
        // Spike-Node: soft warm cream belly + toasted brown back with subtle magenta/cyan tech line
        d.fillStyle = '#7e6143'; d.fillRect(0, 0, W, H);
        e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
        d.fillStyle = '#e2cfa8';
        d.beginPath(); d.ellipse(W * 0.75, H * 0.50, W * 0.25, H * 0.46, 0, 0, Math.PI * 2); d.fill();
        [W * 0.08, W * 0.42].forEach(function (cx) {
            [d, e].forEach(function (ctx) {
                ctx.strokeStyle = '#ff00a0'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(cx, H * 0.30); ctx.lineTo(cx, H * 0.72); ctx.stroke();
            });
        });
    }

    const map = new THREE.CanvasTexture(diff); map.colorSpace = THREE.SRGBColorSpace;
    const emMap = new THREE.CanvasTexture(em); emMap.colorSpace = THREE.SRGBColorSpace;
    return { map: map, emissiveMap: emMap };
}

function makeIrisTex(irisHex, pupilFrac = 0.44, whiteScleraRing = false) {
    const N = 128;
    const cv = document.createElement('canvas');
    cv.width = N; cv.height = N;
    const ctx = cv.getContext('2d');
    const cx = N / 2, cy = N / 2, R = N / 2;
    ctx.fillStyle = whiteScleraRing ? '#0b0c12' : '#0a0810';
    ctx.fillRect(0, 0, N, N);
    if (whiteScleraRing) {
        // Crisp white eye outline ring like the official CyberCritters Boston Terrier art
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.96, 0, Math.PI * 2); ctx.fill();
    }
    const outerR = whiteScleraRing ? R * 0.80 : R * 0.96;
    const c = new THREE.Color(irisHex);
    const bright = c.clone().lerp(new THREE.Color(0xffffff), 0.28);
    const dark = c.clone().multiplyScalar(0.32);
    const grad = ctx.createRadialGradient(cx, cy, outerR * pupilFrac * 0.85, cx, cy, outerR);
    grad.addColorStop(0.00, '#' + bright.getHexString());
    grad.addColorStop(0.62, '#' + c.getHexString());
    grad.addColorStop(0.90, '#' + dark.getHexString());
    grad.addColorStop(1.00, '#07060c');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, outerR, 0, Math.PI * 2); ctx.fill();
    // deep black pupil
    ctx.fillStyle = '#050408';
    ctx.beginPath(); ctx.arc(cx, cy, outerR * pupilFrac, 0, Math.PI * 2); ctx.fill();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

let _cachedMeatHatLogoTex = null;
function makeMeatHatLogoTex() {
    if (_cachedMeatHatLogoTex) return _cachedMeatHatLogoTex;
    const W = 512, H = 256;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    // Embroidered italic script "Meat" + lightning-bolt underline (matching the black Meat trucker hat)
    ctx.save();
    ctx.translate(W * 0.50, H * 0.56);
    ctx.transform(1, -0.05, -0.30, 1, 0, 0);
    ctx.fillStyle = '#f2f4f7';
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.font = 'italic 900 118px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeText('Meat', 0, 0);
    ctx.fillText('Meat', 0, 0);
    ctx.restore();

    // Signature jagged lightning-bolt underline tapering left-to-right
    ctx.save();
    ctx.fillStyle = '#f2f4f7';
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.16, H * 0.85);
    ctx.lineTo(W * 0.42, H * 0.66);
    ctx.lineTo(W * 0.37, H * 0.75);
    ctx.lineTo(W * 0.56, H * 0.66);
    ctx.lineTo(W * 0.50, H * 0.74);
    ctx.lineTo(W * 0.84, H * 0.68);
    ctx.lineTo(W * 0.48, H * 0.81);
    ctx.lineTo(W * 0.52, H * 0.73);
    ctx.lineTo(W * 0.34, H * 0.82);
    ctx.lineTo(W * 0.38, H * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    _cachedMeatHatLogoTex = tex;
    return tex;
}

function buildCritter(id) {
    const look = CRITTER_LOOK[id] || CRITTER_LOOK.iggybyte;
    const P = PLAN[look.species] || PLAN.terrier;
    const sp = look.species;
    const g = new THREE.Group();

    const coatMat   = fur(look.coat,  { kind: look.kind, repeat: [4, 4], nScale: look.kind === 'curly' ? 0.95 : 0.55, rough: 0.88 });
    const markMat   = fur(look.mark,  { kind: look.kind, repeat: [4, 4], nScale: look.kind === 'curly' ? 0.85 : 0.45, rough: 0.86 });
    const muzMat    = fur(look.muzzle,{ kind: 'short',   repeat: [6, 6], nScale: 0.35, rough: 0.84 });
    const pawMat    = fur(sp === 'bear' ? 0x3b2414 : look.mark, { kind: 'short', repeat: [6, 6], nScale: 0.4, rough: 0.86 });
    const earPinkM  = fur(sp === 'terrier' ? 0xe89eb0 : sp === 'bear' ? 0xb58352 : 0xd8ccd6,
                          { kind: 'short', repeat: [5, 5], nScale: 0.25, rough: 0.88 });
    const cheekMat  = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.85, transparent: true, opacity: 0.42 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xf46c8e, roughness: 0.35, metalness: 0.0 });
    const noseMat   = sp === 'husky'
        ? new THREE.MeshBasicMaterial({ color: look.nose })
        : new THREE.MeshPhysicalMaterial({ color: look.nose, roughness: 0.18, metalness: 0.02, clearcoat: 0.85, clearcoatRoughness: 0.15 });
    const irisTex   = makeIrisTex(sp === 'husky' ? 0x22d3ee : sp === 'cat' ? 0xc8891a : sp === 'hamster' ? 0x5b3827 : sp === 'terrier' ? 0x6b3a1c : sp === 'bear' ? 0x5c3416 : 0x261a14,
                                  sp === 'hedgehog' ? 0.62 : sp === 'cat' ? 0.70 : sp === 'terrier' ? 0.60 : 0.44,
                                  sp === 'terrier');
    const eyeIrisM  = new THREE.MeshPhysicalMaterial({
        map: irisTex,
        emissive: sp === 'husky' ? 0x169bd5 : 0x000000,
        emissiveIntensity: sp === 'husky' ? 0.35 : 0.0,
        roughness: 0.05, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.04
    });
    const eyeRimM   = new THREE.MeshStandardMaterial({ color: 0x0b0a10, roughness: 0.22, metalness: 0.0 });
    const wetMat    = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const techDarkM = mat.metal(0x161a26, 0.28);
    const accMat    = new THREE.MeshStandardMaterial({ color: 0x07060d, emissive: look.accent,
                                                       emissiveIntensity: 1.9, roughness: 0.35 });

    // ---------------- body ----------------
    const body = new THREE.Group(); g.add(body);
    const HIP_Y = P.legL + P.torso * (sp === 'terrier' ? 0.52 : 0.56);

    let torso, chest, rump;
    if (sp === 'terrier') {
        // Sleek, athletic Boston Terrier sculpted Lathe body (deep chest ->
        // tapered waist/tuck-up -> muscular haunches) with glowing pink/cyan
        // flank circuit-board traces matching Reference Image 1!
        const bTex = makeBostonTorsoTex();
        const bostonBodyMat = new THREE.MeshStandardMaterial({
            map: bTex.map,
            emissiveMap: bTex.emissiveMap,
            emissive: 0xffffff,
            emissiveIntensity: 1.55,
            normalMap: loadTex('textures/polar_fleece/nor_gl.jpg', { repeat: [4, 4] }),
            normalScale: new THREE.Vector2(0.35, 0.35),
            roughness: 0.72, metalness: 0.04
        });
        const prof = [
            new THREE.Vector2(0.001, -P.len * 1.12),
            new THREE.Vector2(P.torso * 0.52, -P.len * 1.04),
            new THREE.Vector2(P.torso * 0.86, -P.len * 0.76),  // haunch
            new THREE.Vector2(P.torso * 0.78, -P.len * 0.32),  // athletic tucked waist
            new THREE.Vector2(P.torso * 0.86,  P.len * 0.14),  // ribcage
            new THREE.Vector2(P.torso * 1.02,  P.len * 0.58),  // deep muscular chest
            new THREE.Vector2(P.torso * 0.80,  P.len * 0.94),
            new THREE.Vector2(0.001,           P.len * 1.08)
        ];
        const latheGeo = new THREE.LatheGeometry(prof, 32);
        latheGeo.rotateX(Math.PI / 2);
        latheGeo.rotateZ(Math.PI / 2);  // aligns u=0.75 to belly (-Y), u=0.0/0.5 to flanks (±X), u=0.25 to back (+Y)
        torso = new THREE.Mesh(latheGeo, bostonBodyMat);
        torso.position.set(0, HIP_Y, 0);
        torso.scale.set(0.92, 1.04, 1.0);
        torso.castShadow = true; torso.receiveShadow = true;
        body.add(torso);

        // Exact CyberCritters Logo cybernetic circuit-board chest pattern facing +Z cleanly on the front chest!
        // Note: In Three.js SphereGeometry, phi = PI/2 faces +Z (front), so phiStart=0.08*PI, phiLength=0.84*PI
        // centers the 3-chip PCB texture squarely across Iggy-Byte's front chest right below the collar!
        const pcbTex = makeBostonChestCircuitTex();
        const pcbMat = new THREE.MeshStandardMaterial({
            map: pcbTex.map, emissiveMap: pcbTex.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.55,
            roughness: 0.32, metalness: 0.22,
            polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        });
        chest = new THREE.Mesh(
            new THREE.SphereGeometry(P.torso * 1.01, 28, 22, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.20, Math.PI * 0.62),
            pcbMat
        );
        chest.position.set(0, HIP_Y - P.torso * 0.04, P.len * 0.56);
        chest.scale.set(0.93, 1.05, 0.82);
        chest.castShadow = false;
        body.add(chest);

        // Exact CyberCritters Logo Collar: sleek dark band bordered in glowing mint-aqua + circular 'X' emblem buckle!
        const colCenter = new THREE.Vector3(0, HIP_Y + P.torso * 0.36, P.len * 0.72);
        const colGrp = new THREE.Group();
        colGrp.position.copy(colCenter);
        colGrp.rotation.x = Math.PI / 2 - 0.50;
        body.add(colGrp);
        const colR = P.torso * 0.56;
        const aquaTrimMat = mat.emissive(0x62f2e4, 1.8);
        const colBand = new THREE.Mesh(
            new THREE.CylinderGeometry(colR * 1.02, colR * 1.06, P.torso * 0.22, 28, 1, true),
            mat.metal(0x141a24, 0.36)
        );
        colBand.rotation.x = Math.PI / 2;
        colBand.castShadow = false;
        colGrp.add(colBand);
        // Upper & lower glowing mint-aqua collar border rims
        [-1, 1].forEach(function (rimSide) {
            const rim = new THREE.Mesh(new THREE.TorusGeometry(colR * 1.04, P.torso * 0.026, 8, 32), aquaTrimMat);
            rim.position.z = rimSide * P.torso * 0.105;
            rim.castShadow = false;
            colGrp.add(rim);
        });
        // Circular dark medallion with glowing mint-aqua 'X' symbol right in the front center of the collar!
        const xTagHousing = cyl(P.torso * 0.19, P.torso * 0.19, P.torso * 0.08, 22, mat.metal(0x141a24, 0.3),
                                0, HIP_Y + P.torso * 0.15, P.len * 1.01, body);
        xTagHousing.rotation.x = Math.PI / 2; xTagHousing.castShadow = false;
        const xTagFace = new THREE.Mesh(
            new THREE.CircleGeometry(P.torso * 0.185, 24),
            new THREE.MeshBasicMaterial({ map: makeCollarXTagTex() })
        );
        xTagFace.position.set(0, HIP_Y + P.torso * 0.15, P.len * 1.055);
        xTagFace.castShadow = false;
        body.add(xTagFace);
        rump = torso;
    } else {
        // Sculpted species-specific Lathe torso + glowing flank cyber-traces
        // for Blizzard-Bolt (Shepsky), Bram-Core (Bear Cub), and Spike-Node (Hedgehog)
        const sTex = makeSpeciesTorsoTex(sp);
        const dir = look.kind === 'curly' ? 'curly_teddy_natural' : 'polar_fleece';
        const spBodyMat = new THREE.MeshStandardMaterial({
            map: sTex.map,
            emissiveMap: sTex.emissiveMap,
            emissive: 0xffffff,
            emissiveIntensity: sp === 'hedgehog' ? 0.9 : 1.35,
            normalMap: loadTex(`textures/${dir}/nor_gl.jpg`, { repeat: [4, 4] }),
            normalScale: new THREE.Vector2(look.kind === 'curly' ? 0.85 : 0.45, look.kind === 'curly' ? 0.85 : 0.45),
            roughnessMap: loadTex(`textures/${dir}/Rough.jpg`, { repeat: [4, 4] }),
            roughness: 0.88, metalness: 0.02
        });
        let prof;
        if (sp === 'husky') {
            // Sleek agile Arctic pup: deep chest, tucked waist, strong haunches
            prof = [
                new THREE.Vector2(0.001, -P.len * 1.15),
                new THREE.Vector2(P.torso * 0.54, -P.len * 1.05),
                new THREE.Vector2(P.torso * 0.90, -P.len * 0.72),
                new THREE.Vector2(P.torso * 0.78, -P.len * 0.24),
                new THREE.Vector2(P.torso * 0.92,  P.len * 0.24),
                new THREE.Vector2(P.torso * 1.04,  P.len * 0.64),
                new THREE.Vector2(P.torso * 0.76,  P.len * 0.98),
                new THREE.Vector2(0.001,           P.len * 1.10)
            ];
        } else if (sp === 'cat') {
            // Nimble feline frame with a tucked waist and rounded shoulders
            prof = [
                new THREE.Vector2(0.001, -P.len * 1.12),
                new THREE.Vector2(P.torso * 0.55, -P.len * 1.02),
                new THREE.Vector2(P.torso * 0.82, -P.len * 0.64),
                new THREE.Vector2(P.torso * 0.72, -P.len * 0.12),
                new THREE.Vector2(P.torso * 0.88,  P.len * 0.34),
                new THREE.Vector2(P.torso * 0.98,  P.len * 0.70),
                new THREE.Vector2(P.torso * 0.72,  P.len * 0.98),
                new THREE.Vector2(0.001,           P.len * 1.08)
            ];
        } else if (sp === 'hamster') {
            // Compact, round-backed body beneath a large cheeky head
            prof = [
                new THREE.Vector2(0.001, -P.len * 1.10),
                new THREE.Vector2(P.torso * 0.72, -P.len * 0.95),
                new THREE.Vector2(P.torso * 1.04, -P.len * 0.60),
                new THREE.Vector2(P.torso * 1.08, -P.len * 0.10),
                new THREE.Vector2(P.torso * 1.04,  P.len * 0.46),
                new THREE.Vector2(P.torso * 0.78,  P.len * 0.88),
                new THREE.Vector2(0.001,           P.len * 1.04)
            ];
        } else if (sp === 'bear') {
            // Sturdy, plush spring bear cub: broad shoulders, full cozy midsection
            prof = [
                new THREE.Vector2(0.001, -P.len * 1.12),
                new THREE.Vector2(P.torso * 0.68, -P.len * 0.98),
                new THREE.Vector2(P.torso * 1.04, -P.len * 0.64),
                new THREE.Vector2(P.torso * 1.02, -P.len * 0.08),
                new THREE.Vector2(P.torso * 1.08,  P.len * 0.48),
                new THREE.Vector2(P.torso * 0.86,  P.len * 0.90),
                new THREE.Vector2(0.001,           P.len * 1.06)
            ];
        } else {
            // Plump rounded teardrop European hedgehog body
            prof = [
                new THREE.Vector2(0.001, -P.len * 1.10),
                new THREE.Vector2(P.torso * 0.74, -P.len * 0.92),
                new THREE.Vector2(P.torso * 1.06, -P.len * 0.42),
                new THREE.Vector2(P.torso * 1.02,  P.len * 0.14),
                new THREE.Vector2(P.torso * 0.84,  P.len * 0.64),
                new THREE.Vector2(P.torso * 0.56,  P.len * 0.95),
                new THREE.Vector2(0.001,           P.len * 1.08)
            ];
        }
        const latheGeo = new THREE.LatheGeometry(prof, 32);
        latheGeo.rotateX(Math.PI / 2);
        latheGeo.rotateZ(Math.PI / 2);  // aligns u=0.75 to belly (-Y), u=0.0/0.5 to flanks (±X), u=0.25 to back (+Y)
        torso = new THREE.Mesh(latheGeo, spBodyMat);
        torso.position.set(0, HIP_Y, 0);
        torso.scale.set(sp === 'husky' ? 0.94 : sp === 'hamster' ? 1.08 : 1.02, sp === 'hedgehog' ? 0.92 : 1.00, 1.0);
        torso.castShadow = true; torso.receiveShadow = true;
        body.add(torso);
        chest = torso;
        rump = torso;
    }
    torso.userData.baseSX = torso.scale.x;
    torso.userData.baseSY = torso.scale.y;

    // Blizzard-Bolt's plush white double-coat neck ruff / chest mane
    if (sp === 'husky') {
        for (let i = 0; i < 6; i++) {
            const a = -0.9 + (i / 5) * 1.8;
            blob(markMat, P.torso * 0.44, 0.9, 1.15, 0.85,
                 Math.sin(a) * P.torso * 0.62, HIP_Y + P.torso * 0.14, P.len * 0.64 + Math.cos(a) * P.torso * 0.34,
                 body, 14);
        }
    }
    // Bear cub plush caramel chest tuft
    if (sp === 'bear') {
        blob(muzMat, P.torso * 0.62, 0.95, 0.88, 0.55, 0, HIP_Y - P.torso * 0.06, P.len * 0.78, body, 16);
    }

    // Soft outer fur halo on the fluffy species
    const fluff = [];
    if (look.fluff > 0) {
        const s = fluffShell(torso, look.coat, 1 + look.fluff * 0.10, 0.11);
        body.add(s); fluff.push(s);
    }

    // ---------------- legs + sculpted paws ----------------
    const legs = [];
    const spreadX = P.torso * (sp === 'hedgehog' ? 0.64 : sp === 'bear' ? 0.78 : 0.72);
    const frontZ = P.len * 0.56, backZ = -P.len * 0.52;
    const hipY = P.legL * 0.90 + P.legR * 0.85;
    [[-spreadX, frontZ, 1], [spreadX, frontZ, 1], [-spreadX, backZ, 0], [spreadX, backZ, 0]]
        .forEach(function (q) {
            const legCoat = ((sp === 'husky' || sp === 'terrier') && q[2]) ? markMat : coatMat;
            const L = buildLimb(legCoat, pawMat, P, q[2], P.legL);
            L.hip.position.set(q[0], hipY, q[1]);
            // Little dark claws for bear cub & hedgehog
            if (sp === 'bear' || sp === 'hedgehog') {
                for (let c = -1; c <= 1; c++) {
                    const claw = new THREE.Mesh(new THREE.ConeGeometry(P.legR * 0.14, P.legR * 0.42, 6), techDarkM);
                    claw.rotation.x = Math.PI / 2.2;
                    claw.position.set(c * P.legR * 0.52, -P.legL * 0.47, P.legR * 1.65);
                    L.knee.add(claw);
                }
            }
            body.add(L.hip); legs.push(L);
        });


    // ---------------- neck + head ----------------
    const neck = new THREE.Group();
    neck.position.set(0, HIP_Y + P.torso * 0.28, P.len * 0.72);
    body.add(neck);
    const neckGeo = new THREE.CapsuleGeometry(P.torso * 0.46, P.torso * 0.66, 8, 18);
    let neckMat = (sp === 'husky') ? markMat : coatMat;
    if (sp === 'terrier') {
        const nTex = makeBostonLogoNeckTex();
        neckMat = new THREE.MeshStandardMaterial({
            map: nTex.map, emissiveMap: nTex.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.4,
            roughness: 0.36, metalness: 0.24
        });
    }
    const neckM = new THREE.Mesh(neckGeo, neckMat);
    neckM.rotation.x = 0.50; neckM.position.set(0, P.torso * 0.22, P.torso * 0.14);
    neckM.castShadow = true; neck.add(neckM);

    const head = new THREE.Group();
    head.position.set(0, P.torso * 0.62, P.torso * 0.40);
    neck.add(head);
    const R = P.headR * (sp === 'terrier' ? 1.02 : 1.08);

    const skull = blob(coatMat, R, sp === 'terrier' ? 0.98 : 1.04, 0.96, 1.00, 0, 0, 0, head, 28);
    skull.receiveShadow = true;

    // muzzle: species-specific sculpted form
    const muz = new THREE.Group();
    muz.position.set(0, -R * 0.20, R * 0.68);
    head.add(muz);
    if (sp === 'terrier') {
        // Restored classic cute closed Boston Terrier muzzle + fine whiskers + clean logo cheeks!
        blob(muzMat, R * 0.56, 1.18, 0.80, 0.72, 0, -R * 0.02, 0, muz, 22);
        [-1, 1].forEach(function (s) {
            blob(muzMat, R * 0.30, 1.16, 0.78, 0.80, s * R * 0.24, -R * 0.12, R * 0.15, muz, 14);
        });
        // Subtle vertical philtrum line under nose + fine whiskers
        box(0.005, R * 0.18, 0.006, eyeRimM, 0, -R * 0.08, R * 0.42, muz).castShadow = false;
        [-1, 1].forEach(function (s) {
            for (let wi = 0; wi < 3; wi++) {
                const wh = box(R * 0.38, 0.002, 0.002, eyeRimM,
                               s * R * 0.56, -R * (0.04 + wi * 0.06), R * 0.26, muz);
                wh.rotation.z = s * (wi - 1) * 0.12; wh.castShadow = false;
            }
        });
    } else if (sp === 'husky') {
        blob(muzMat, R * 0.44, 1.04, 0.84, 1.55, 0, 0, P.snout * 0.36, muz, 20);
        blob(muzMat, R * 0.30, 1.04, 0.78, 1.08, 0, -R * 0.08, P.snout * 0.74, muz, 16);
    } else if (sp === 'cat') {
        blob(muzMat, R * 0.37, 1.16, 0.76, 0.82, 0, -R * 0.02, P.snout * 0.26, muz, 18);
        [-1, 1].forEach(function (side) {
            blob(muzMat, R * 0.26, 1.18, 0.72, 0.76, side * R * 0.24, -R * 0.09, P.snout * 0.56, muz, 14);
        });
    } else if (sp === 'hamster') {
        blob(muzMat, R * 0.34, 1.08, 0.86, 0.88, 0, -R * 0.03, P.snout * 0.25, muz, 18);
    } else if (sp === 'bear') {
        blob(muzMat, R * 0.52, 1.16, 0.86, 1.24, 0, -R * 0.02, P.snout * 0.36, muz, 20);
    } else {
        blob(muzMat, R * 0.42, 0.94, 0.82, 1.48, 0, 0, P.snout * 0.40, muz, 18);
        blob(muzMat, R * 0.22, 0.90, 0.78, 1.15, 0, -R * 0.05, P.snout * 0.78, muz, 14);
    }

    // Glossy sculpted nose leather + nostrils
    const noseZ = sp === 'terrier' ? R * 0.42 : sp === 'husky' ? R * 0.94 : P.snout * (sp === 'hedgehog' ? 1.14 : 1.00);
    const noseY = sp === 'terrier' ? R * 0.06 : sp === 'husky' ? -R * 0.01 : -R * 0.02;
    let nose;
    if (sp === 'husky') {
        // Clean sculpted pure jet-black Shepsky nose sitting flush at the snout tip
        const jetBlackNoseMat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
        const noseShineMat = new THREE.MeshStandardMaterial({
            color: 0x050507, roughness: 0.20, metalness: 0.06, transparent: true, opacity: 0.35
        });
        const jetBlackNoseGroup = new THREE.Group();
        jetBlackNoseGroup.name = 'blizzardJetBlackNose';

        const mainNose = new THREE.Mesh(new THREE.SphereGeometry(R * 0.165, 22, 18), jetBlackNoseMat);
        mainNose.scale.set(1.30, 0.86, 0.68);
        mainNose.position.set(0, noseY, noseZ);

        const noseTopGloss = new THREE.Mesh(new THREE.SphereGeometry(R * 0.12, 14, 10), noseShineMat);
        noseTopGloss.scale.set(0.92, 0.42, 0.65);
        noseTopGloss.position.set(0, R * 0.055, R * 0.03);
        mainNose.add(noseTopGloss);

        jetBlackNoseGroup.add(mainNose);
        nose = mainNose;
        muz.add(jetBlackNoseGroup);
    } else {
        nose = blob(noseMat, R * (sp === 'hedgehog' ? 0.11 : 0.135), 1.32, 0.86, 0.68,
                    0, noseY, noseZ, muz, 16);
        [-1, 1].forEach(function (s) {
            blob(eyeRimM, R * 0.028, 1.1, 0.85, 0.5, s * R * 0.058, noseY - R * 0.015, noseZ + R * 0.065, muz, 8);
        });
    }

    // Lower jaw + cute pink tongue
    const jaw = new THREE.Group();
    jaw.position.set(0, -R * 0.34, R * 0.36); head.add(jaw);
    blob(muzMat, R * 0.38, 1.02, 0.42, sp === 'husky' || sp === 'hedgehog' ? 1.42 : 0.96,
         0, 0, R * 0.22, jaw, 16);
    const tongue = blob(tongueMat, R * 0.16, 1.0, 0.36, 1.35, 0, R * 0.07, R * 0.38, jaw, 12);
    tongue.castShadow = false;

    // Species facial markings & rosy cheeks
    if (sp === 'terrier') {
        // Classic white forehead blaze + white chin + white brow spots + cute round rosy cheek spots (matches original & logo!)
        blob(markMat, R * 0.28, 0.52, 1.45, 0.55, 0, R * 0.26, R * 0.72, head, 16);
        blob(markMat, R * 0.44, 0.95, 0.52, 0.56, 0, -R * 0.56, R * 0.48, head, 14);
        [-1, 1].forEach(function (s) {
            blob(markMat, R * 0.085, 1.25, 0.85, 0.5, s * R * 0.36, R * 0.38, R * 0.82, head, 10);
            blob(cheekMat, R * 0.16, 1.1, 0.75, 0.5, s * R * 0.72, -R * 0.18, R * 0.56, head, 10).castShadow = false;
        });
    } else if (sp === 'husky') {
        // Classic white heart-mask + cheek fur tufts
        [-1, 1].forEach(function (s) {
            blob(markMat, R * 0.48, 0.96, 1.06, 0.66, s * R * 0.42, -R * 0.06, R * 0.60, head, 16);
            blob(markMat, R * 0.26, 1.15, 0.78, 0.65, s * R * 0.84, -R * 0.16, R * 0.24, head, 12);
        });
        blob(markMat, R * 0.22, 0.58, 1.45, 0.52, 0, R * 0.30, R * 0.74, head, 14);
    } else if (sp === 'cat') {
        const tabbyMat = fur(0x9a3412, { kind: 'short', repeat: [4, 4], nScale: 0.25, rough: 0.86 });
        [-1, 0, 1].forEach(function (stripe) {
            const browStripe = box(R * 0.12, R * 0.34, 0.004, tabbyMat,
                stripe * R * 0.20, R * 0.60, R * 0.78, head);
            browStripe.rotation.z = stripe * -0.12;
        });
        [-1, 1].forEach(function (side) {
            for (let whisker = 0; whisker < 3; whisker += 1) {
                const line = box(R * 0.60, 0.002, 0.002, eyeRimM,
                    side * R * 0.74, -R * (0.25 + whisker * 0.07), R * 0.78, head);
                line.rotation.z = side * (whisker - 1) * 0.12;
                line.castShadow = false;
            }
        });
    } else if (sp === 'hamster') {
        [-1, 1].forEach(function (side) {
            blob(muzMat, R * 0.38, 1.12, 0.92, 0.72,
                side * R * 0.56, -R * 0.20, R * 0.62, head, 16);
        });
    } else if (sp === 'bear') {
        [-1, 1].forEach(function (s) {
            blob(cheekMat, R * 0.15, 1.1, 0.78, 0.5, s * R * 0.70, -R * 0.16, R * 0.56, head, 10).castShadow = false;
        });
    } else if (sp === 'hedgehog') {
        blob(markMat, R * 0.78, 1.02, 0.76, 0.84, 0, -R * 0.22, R * 0.32, head, 18);
        [-1, 1].forEach(function (s) {
            blob(cheekMat, R * 0.14, 1.0, 0.75, 0.5, s * R * 0.64, -R * 0.18, R * 0.52, head, 10).castShadow = false;
        });
    }

    // ---------------- expressive layered eyes ----------------
    const eyes = [], brows = [];
    const eyeR = P.eyeR * (sp === 'hedgehog' ? 1.45 : 1.08);
    const eyeX = R * (sp === 'terrier' ? 0.44 : sp === 'hedgehog' ? 0.42 : 0.42);
    const eyeY = R * (sp === 'bear' ? 0.06 : 0.05);
    const eyeZ = R * (sp === 'terrier' ? 0.76 : 0.75);
    [-1, 1].forEach(function (s) {
        const e = new THREE.Group(); e.position.set(eyeX * s, eyeY, eyeZ); head.add(e);
        // subtle dark eye socket rim
        const rim = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.08, 16, 12), eyeRimM);
        rim.position.z = -eyeR * 0.16; rim.castShadow = false; e.add(rim);
        // textured iris eyeball rotated so the iris disc faces +Z
        const ball = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 20, 16), eyeIrisM);
        ball.rotation.y = -Math.PI / 2;
        ball.castShadow = false; e.add(ball);
        // crisp dual specular catchlights
        const hi = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.27, 10, 8), wetMat);
        hi.position.set(eyeR * 0.32 * s, eyeR * 0.36, eyeR * 0.84); e.add(hi);
        const hi2 = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.13, 8, 6), wetMat);
        hi2.position.set(-eyeR * 0.28 * s, -eyeR * 0.28, eyeR * 0.86); e.add(hi2);
        // animated fur upper lid
        const lid = blob(coatMat, eyeR * 1.24, 1.22, 0.96, 0.72, 0, eyeR * 1.22, -eyeR * 0.08, e, 14);
        lid.castShadow = false;
        eyes.push(e); brows.push(lid);
    });

    if (sp === 'hamster') {
        const frames = new THREE.Group();
        frames.name = 'hamsterCyberGlasses';
        const frameMat = new THREE.MeshStandardMaterial({
            color: 0x07080d, roughness: 0.20, metalness: 0.65
        });
        const rimGlowMat = new THREE.MeshStandardMaterial({
            color: 0x00e5ff, emissive: 0x00c8ff, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.5
        });
        const lensMat = new THREE.MeshPhysicalMaterial({
            color: 0xbef5ff, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.12,
            side: THREE.DoubleSide, depthWrite: false
        });
        const glassZ = R * 1.08;
        [-1, 1].forEach(function (side) {
            const x = eyeX * side;
            const lens = new THREE.Mesh(new THREE.CircleGeometry(eyeR * 1.48, 28), lensMat);
            lens.position.set(x, eyeY, glassZ);
            lens.castShadow = false;
            frames.add(lens);
            // Bold jet-black frame rim
            const rim = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.56, eyeR * 0.25, 10, 32), frameMat);
            rim.position.copy(lens.position);
            rim.castShadow = true;
            frames.add(rim);
            // Crisp cyan outer accent ring so the glasses pop from every angle
            const accentRim = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.76, eyeR * 0.055, 6, 28), rimGlowMat);
            accentRim.position.set(x, eyeY, glassZ + eyeR * 0.04);
            accentRim.castShadow = false;
            frames.add(accentRim);
            // Hinge stud + curved temple arm routed cleanly outside the skull to the ear
            const hingeX = side * (eyeX + eyeR * 1.64);
            const hinge = box(eyeR * 0.26, eyeR * 0.28, eyeR * 0.26, rimGlowMat,
                hingeX, eyeY + eyeR * 0.08, glassZ - eyeR * 0.04, frames);
            hinge.castShadow = false;
            const armCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(hingeX, eyeY + eyeR * 0.08, glassZ - eyeR * 0.04),
                new THREE.Vector3(side * R * 1.09, eyeY + eyeR * 0.10, R * 0.50),
                new THREE.Vector3(side * R * 1.08, eyeY + eyeR * 0.14, -R * 0.04)
            ]);
            const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, eyeR * 0.13, 8, false), frameMat);
            arm.castShadow = false;
            frames.add(arm);
        });
        // Bold arched nose bridge sitting cleanly in front of the face
        const bridge = new THREE.Mesh(
            new THREE.TorusGeometry(eyeX * 0.34, eyeR * 0.20, 8, 16, Math.PI),
            frameMat
        );
        bridge.position.set(0, eyeY + eyeR * 0.08, glassZ + eyeR * 0.06);
        frames.add(bridge);
        head.add(frames);

        // Black "Meat" Trucker Hat sitting neatly above the cyber glasses
        const hatGroup = new THREE.Group();
        hatGroup.name = 'hamsterMeatHat';
        hatGroup.position.set(0, R * 0.52, R * 0.04);
        hatGroup.rotation.x = -0.14;
        head.add(hatGroup);

        const capBlackMat = new THREE.MeshStandardMaterial({
            color: 0x131418,
            normalMap: loadTex('textures/fabric_pattern_07/nor_gl.jpg', { repeat: [4, 4] }),
            normalScale: new THREE.Vector2(0.45, 0.45),
            roughnessMap: loadTex('textures/fabric_pattern_07/Rough.jpg', { repeat: [4, 4] }),
            roughness: 0.90,
            metalness: 0.04,
            side: THREE.DoubleSide
        });
        const capMeshMat = new THREE.MeshStandardMaterial({
            color: 0x1b1d24,
            roughness: 0.94,
            metalness: 0.03
        });

        const crownR = R * 0.82;
        const crownH = R * 0.68;

        // Structured 5-panel trucker crown dome
        const crownGeo = new THREE.SphereGeometry(crownR, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
        crownGeo.scale(1.02, crownH / crownR, 1.06);
        const crown = new THREE.Mesh(crownGeo, capBlackMat);
        crown.castShadow = true;
        crown.receiveShadow = true;
        hatGroup.add(crown);

        // Top squatchee button
        const topBtn = new THREE.Mesh(new THREE.SphereGeometry(R * 0.095, 14, 10), capBlackMat);
        topBtn.scale.set(1, 0.52, 1);
        topBtn.position.set(0, crownH * 1.01, 0);
        hatGroup.add(topBtn);

        // Lower rim band around cap base
        const bandRim = new THREE.Mesh(
            new THREE.TorusGeometry(crownR * 1.01, R * 0.028, 8, 32),
            capMeshMat
        );
        bandRim.rotation.x = Math.PI / 2;
        bandRim.scale.set(1.02, 1.06, 1);
        bandRim.position.y = R * 0.02;
        hatGroup.add(bandRim);

        // Snapback closure strap at the rear (-Z)
        const snapStrap = box(crownR * 0.62, R * 0.11, R * 0.045, capMeshMat,
            0, R * 0.07, -crownR * 1.04, hatGroup);
        snapStrap.castShadow = false;

        // Curved front trucker visor / brim (smooth D-shape + authentic downward side arch)
        const brimW = crownR * 1.98;
        const brimD = R * 0.86;
        const brimT = R * 0.048;
        const brimGeo = new THREE.BoxGeometry(brimW, brimT, brimD, 18, 1, 8);
        brimGeo.translate(0, 0, brimD * 0.5);
        const bPos = brimGeo.attributes.position;
        for (let vi = 0; vi < bPos.count; vi++) {
            const vx = bPos.getX(vi);
            const vy = bPos.getY(vi);
            const vz = bPos.getZ(vi);
            const nx = vx / (brimW * 0.5);
            const nz = vz / brimD;
            const zShaped = vz * (1.0 - 0.38 * nx * nx);
            const yArch = vy - 0.17 * brimW * (nx * nx) * (0.28 + 0.72 * nz) - 0.12 * brimD * nz;
            bPos.setXYZ(vi, vx, yArch, zShaped);
        }
        brimGeo.computeVertexNormals();
        const brim = new THREE.Mesh(brimGeo, capBlackMat);
        brim.position.set(0, R * 0.04, crownR * 0.76);
        brim.castShadow = true;
        brim.receiveShadow = true;
        hatGroup.add(brim);

        // Embroidered white "Meat" + lightning-bolt logo hugging the curved front panel (+Z)
        const logoTex = makeMeatHatLogoTex();
        const logoMat = new THREE.MeshStandardMaterial({
            map: logoTex,
            transparent: true,
            alphaTest: 0.05,
            roughness: 0.58,
            metalness: 0.04,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
        });
        const logoGeo = new THREE.CylinderGeometry(
            crownR * 0.74, crownR * 1.01, crownH * 0.74,
            24, 1, true, -0.68, 1.36
        );
        logoGeo.scale(1.04, 1.0, 1.09);
        const logoPatch = new THREE.Mesh(logoGeo, logoMat);
        logoPatch.position.set(0, crownH * 0.42, R * 0.02);
        logoPatch.castShadow = false;
        hatGroup.add(logoPatch);
    }

    // Bram-Core's signature neon-lime holographic cyber-monocle on the right eye
    if (sp === 'bear') {
        const mono = new THREE.Group();
        mono.position.set(eyeX, eyeY, eyeZ + eyeR * 1.32);
        head.add(mono);
        const lens = box(eyeR * 3.1, eyeR * 2.4, 0.004,
            new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.26, side: THREE.DoubleSide }),
            0, 0, 0, mono);
        lens.castShadow = false;
        const frame = new THREE.Mesh(new THREE.TorusGeometry(eyeR * 1.48, 0.0036, 8, 24),
                                     mat.emissive(NEON.lime, 2.2));
        frame.scale.set(1.12, 0.88, 1); frame.castShadow = false; mono.add(frame);
        const arm = box(eyeR * 2.2, 0.004, 0.004, techDarkM, eyeR * 1.9, 0, -eyeR * 0.9, mono);
        arm.rotation.y = -0.65; arm.castShadow = false;
    }

    // ---------------- sculpted ears ----------------
    const ears = [];
    [-1, 1].forEach(function (s) {
        const pivot = new THREE.Group();
        ears.push(pivot); head.add(pivot);
        if (sp === 'terrier') {
            // Tall, sleek, pointed bat ears with soft dusty-rose inner ear & crisp
            // white inner-base tuft (matching Reference Images 1 & 2!)
            pivot.position.set(R * 0.52 * s, R * 0.72, -R * 0.02);
            pivot.rotation.z = -0.22 * s; pivot.rotation.x = -0.06;
            const e = new THREE.Mesh(new THREE.ConeGeometry(R * 0.36, P.earH * 1.18, 16), coatMat);
            e.position.y = P.earH * 0.52; e.scale.z = 0.42; e.castShadow = true; pivot.add(e);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(R * 0.24, P.earH * 0.88, 14), earPinkM);
            inner.position.set(0, P.earH * 0.46, R * 0.075); inner.scale.z = 0.32; pivot.add(inner);
            // white base fur tuft inside ear (Reference Image 2)
            blob(markMat, R * 0.12, 1.1, 1.4, 0.4, -s * R * 0.06, P.earH * 0.18, R * 0.10, pivot, 10);
        } else if (sp === 'husky') {
            pivot.position.set(R * 0.48 * s, R * 0.78, -R * 0.02);
            pivot.rotation.z = -0.20 * s; pivot.rotation.x = -0.06;
            const e = new THREE.Mesh(new THREE.ConeGeometry(R * 0.36, P.earH * 1.06, 16), coatMat);
            e.position.y = P.earH * 0.44; e.scale.z = 0.54; e.castShadow = true; pivot.add(e);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(R * 0.22, P.earH * 0.74, 14), markMat);
            inner.position.set(0, P.earH * 0.40, R * 0.08); inner.scale.z = 0.40; pivot.add(inner);
        } else if (sp === 'cat') {
            pivot.position.set(R * 0.56 * s, R * 0.70, -R * 0.02);
            pivot.rotation.z = -0.14 * s;
            const ear = new THREE.Mesh(new THREE.ConeGeometry(R * 0.32, P.earH * 1.28, 16), coatMat);
            ear.position.y = P.earH * 0.48;
            ear.scale.z = 0.48;
            ear.castShadow = true;
            pivot.add(ear);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(R * 0.20, P.earH * 0.84, 14), earPinkM);
            inner.position.set(0, P.earH * 0.42, R * 0.07);
            inner.scale.z = 0.36;
            pivot.add(inner);
        } else if (sp === 'hamster') {
            pivot.position.set(R * 0.76 * s, R * 0.46, -R * 0.08);
            blob(coatMat, R * 0.30, 1, 1, 0.48, 0, R * 0.08, 0, pivot, 16);
            blob(earPinkM, R * 0.18, 1, 1, 0.36, 0, R * 0.08, R * 0.10, pivot, 12);
        } else if (sp === 'bear') {
            pivot.position.set(R * 0.70 * s, R * 0.72, -R * 0.06);
            const e = blob(coatMat, R * 0.44, 1, 1, 0.42, 0, R * 0.16, 0, pivot, 18);
            e.castShadow = true;
            blob(earPinkM, R * 0.26, 1, 1, 0.30, 0, R * 0.16, R * 0.12, pivot, 14);
        } else {
            pivot.position.set(R * 0.58 * s, R * 0.28, R * 0.06);
            const e = blob(coatMat, R * 0.24, 1, 1, 0.42, 0, R * 0.06, 0, pivot, 14);
            e.castShadow = false;
            blob(earPinkM, R * 0.14, 1, 1, 0.32, 0, R * 0.06, R * 0.06, pivot, 10);
        }
    });

    // ---------------- hedgehog spines + fiber-optic neon quills ----------------
    let spines = null;
    if (sp === 'hedgehog') {
        const COUNT = 660;
        const spineGeo = new THREE.ConeGeometry(0.0054, 0.058, 5, 1);
        spineGeo.translate(0, 0.029, 0);
        const spineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.0 });
        spines = new THREE.InstancedMesh(spineGeo, spineMat, COUNT);
        spines.castShadow = true; spines.receiveShadow = false;

        const GLOW_COUNT = 80;
        const glowSpines = new THREE.InstancedMesh(spineGeo,
            new THREE.MeshBasicMaterial({ color: 0xffffff }), GLOW_COUNT);
        glowSpines.castShadow = false;

        const dummy = new THREE.Object3D();
        const col = new THREE.Color();
        const neonCols = [0x00f3ff, 0xff00a0, 0x39ff14];
        let n = 0, gn = 0;
        const h = P.len * 0.62;
        for (let i = 0; i < COUNT + GLOW_COUNT; i++) {
            const zFrom = -h - P.torso * 0.75;
            const zTo   =  h + P.torso * 0.32;
            const zz = zFrom + Math.random() * (zTo - zFrom);
            if (zz > P.len * 0.90) continue;
            const over = Math.abs(zz) - h;
            const surf = over <= 0 ? P.torso
                       : Math.sqrt(Math.max(0, P.torso * P.torso - over * over));
            if (surf < P.torso * 0.25) continue;
            const th = (Math.random() - 0.5) * 2 * (Math.PI * 0.72);
            const nx = Math.sin(th), ny = Math.cos(th);
            const px = nx * surf;
            const py = HIP_Y + ny * surf * 0.94;
            dummy.position.set(px, py, zz);
            dummy.lookAt(px + nx * 3.0, py + ny * 2.8, zz - 0.85);
            dummy.rotateX(Math.PI / 2);
            dummy.rotation.z += (Math.random() - 0.5) * 0.35;
            const isGlow = (gn < GLOW_COUNT && Math.abs(th) < 0.72 && (i % 9 === 0));
            const len = (isGlow ? 1.12 : 0.74) + Math.random() * 0.38;
            dummy.scale.set(isGlow ? 1.15 : 1, len, isGlow ? 1.15 : 1);
            dummy.updateMatrix();
            if (isGlow) {
                glowSpines.setMatrixAt(gn, dummy.matrix);
                col.setHex(neonCols[gn % neonCols.length]);
                glowSpines.setColorAt(gn, col);
                gn++;
            } else if (n < COUNT) {
                spines.setMatrixAt(n, dummy.matrix);
                const t = Math.random();
                col.setHex(t < 0.42 ? 0xe0cca6 : t < 0.78 ? 0x6b5236 : 0x3b2c1e);
                spines.setColorAt(n, col);
                n++;
            }
        }
        spines.count = n;
        spines.instanceMatrix.needsUpdate = true;
        if (spines.instanceColor) spines.instanceColor.needsUpdate = true;
        body.add(spines);

        glowSpines.count = gn;
        glowSpines.instanceMatrix.needsUpdate = true;
        if (glowSpines.instanceColor) glowSpines.instanceColor.needsUpdate = true;
        body.add(glowSpines);
    }

    // ---------------- tail ----------------
    const tailBase = new THREE.Group();
    tailBase.position.set(0, HIP_Y + P.torso * 0.32, -P.len * 0.76);
    body.add(tailBase);
    const tailMid = new THREE.Group();
    if (sp === 'husky') {
        // 3-segment lush curved plume tail (slate base -> snowy plume tip)
        const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.34, P.tail * 0.52, 8, 14), coatMat);
        t1.position.y = P.tail * 0.30; t1.castShadow = true; tailBase.add(t1);
        tailMid.position.y = P.tail * 0.58; tailBase.add(tailMid);
        const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.36, P.tail * 0.50, 8, 14), markMat);
        t2.position.y = P.tail * 0.28; t2.castShadow = true; tailMid.add(t2);
        const t3 = blob(markMat, P.tail * 0.34, 0.9, 1.35, 0.9, 0, P.tail * 0.62, P.tail * 0.16, tailMid, 12);
        t3.rotation.x = 0.55;
        tailMid.rotation.x = -1.02; tailBase.rotation.x = -0.68;
    } else if (sp === 'cat') {
        const stripeMat = fur(0x9a3412, { kind: 'short', repeat: [3, 3], nScale: 0.22, rough: 0.86 });
        const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.25, P.tail * 0.54, 7, 12), coatMat);
        t1.position.y = P.tail * 0.28; t1.castShadow = true; tailBase.add(t1);
        tailMid.position.y = P.tail * 0.52; tailBase.add(tailMid);
        const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.24, P.tail * 0.42, 7, 12), stripeMat);
        t2.position.y = P.tail * 0.24; tailMid.add(t2);
        tailBase.rotation.x = -1.02; tailMid.rotation.x = -0.42;
    } else if (sp === 'terrier') {
        // Authentic short perky black Boston Terrier bobtail matching the banner photo!
        const stub = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.42, P.tail * 0.58, 6, 12), coatMat);
        stub.position.y = P.tail * 0.32; stub.castShadow = true; tailBase.add(stub);
        tailMid.position.y = P.tail * 0.52; tailBase.add(tailMid);
        tailBase.rotation.x = -0.72;
    } else if (sp === 'bear') {
        blob(coatMat, P.tail * 1.65, 1, 1, 0.85, 0, P.tail * 0.3, 0, tailBase, 12);
        tailMid.position.y = P.tail * 0.4; tailBase.add(tailMid);
        tailBase.rotation.x = -0.4;
    } else {
        const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.44, P.tail * 0.78, 6, 12), coatMat);
        t1.position.y = P.tail * 0.40; t1.castShadow = true; tailBase.add(t1);
        tailMid.position.y = P.tail * 0.76; tailBase.add(tailMid);
        const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(P.tail * 0.32, P.tail * 0.48, 6, 12), coatMat);
        t2.position.y = P.tail * 0.24; tailMid.add(t2);
        tailBase.rotation.x = -0.58;
    }

    // ---------------- signature CyberCritters cyber-tech collar & chest badge ----------------
    // Iggy-Byte (terrier) already wears his banner-accurate segmented teal collar + glowing pink square reactor tag above.
    if (sp !== 'terrier') {
        const collarBase = new THREE.Mesh(
            new THREE.TorusGeometry(P.torso * 0.64, 0.0155, 10, 32),
            techDarkM);
        collarBase.position.set(0, HIP_Y + P.torso * 0.22, P.len * 0.60);
        collarBase.rotation.x = Math.PI / 2.15; collarBase.castShadow = false; body.add(collarBase);

        const collarGlow = new THREE.Mesh(
            new THREE.TorusGeometry(P.torso * 0.66, 0.0068, 8, 32),
            accMat);
        collarGlow.position.copy(collarBase.position);
        collarGlow.rotation.copy(collarBase.rotation);
        collarGlow.castShadow = false; body.add(collarGlow);

        const tagHousing = cyl(0.027, 0.027, 0.012, 16, techDarkM,
                               0, HIP_Y - P.torso * 0.14, P.len * 0.72 + 0.040, body);
        tagHousing.rotation.x = Math.PI / 2; tagHousing.castShadow = false;
        const tagCore = cyl(0.017, 0.017, 0.015, 16, accMat,
                            0, HIP_Y - P.torso * 0.14, P.len * 0.72 + 0.042, body);
        tagCore.rotation.x = Math.PI / 2; tagCore.castShadow = false;
    }

    // Subtle mascot-specific chest accent
    if (sp === 'bear') {
        // Golden hexagonal honey-core medallion
        const hex = cyl(0.034, 0.034, 0.012, 6, mat.emissive(0xffc24d, 1.9),
                        0, HIP_Y - P.torso * 0.16, P.len * 0.84 + 0.02, body);
        hex.rotation.x = Math.PI / 2; hex.castShadow = false;
    }

    // Uniform breed scale so proportions stay authentic and hero-readable
    const heroScale = sp === 'hedgehog' ? P.scale * 1.18 : P.scale * 1.10;
    g.scale.setScalar(heroScale);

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

    return { id: id, group: g, body: body, head: head, neck: neck, jaw: jaw, muz: muz,
             eyes: eyes, brows: brows, ears: ears, legs: legs, nose: nose,
             tailBase: tailBase, tailMid: tailMid, torso: torso, fluff: fluff,
             spines: spines, look: look, plan: P, species: sp,
             hipY: HIP_Y * heroScale, scale: heroScale, rad: rad, top: top };
}

/* ---------------- dome dog & critter toy collection ----------------
   A cozy assortment of interactive dog toys arranged neatly around the dome's
   outer perimeter so the centre stays wide open for fluid walking and play. */
function buildDomeToys(orb) {
    const toysG = new THREE.Group();
    toysG.name = 'domeDogToys';
    orb.add(toysG);

    const playAt = (lx, lz) => function () {
        critterState.target = { x: lx, z: lz };
        if (window.interactCritter) { window.interactCritter('play'); }
        else { playCritterAction('play'); }
    };

    // 1. Cyber Chew-Bone (front-left)
    const boneG = new THREE.Group();
    boneG.name = 'domeToyBone';
    boneG.position.set(-0.56, HAB.FLOOR + 0.032, 0.34);
    boneG.rotation.y = 0.65;
    const boneMat = mat.rubber(0xf0e9d8);
    const shaft = cyl(0.022, 0.022, 0.16, 10, boneMat, 0, 0, 0, boneG);
    shaft.rotation.z = Math.PI / 2;
    for (const sx of [-0.082, 0.082]) {
        for (const sz of [-0.020, 0.020]) {
            sph(0.027, 10, boneMat, sx, 0, sz, boneG);
        }
    }
    const wrap = cyl(0.025, 0.025, 0.044, 12, mat.emissive(NEON.cyan, 1.5), 0, 0, 0, boneG);
    wrap.rotation.z = Math.PI / 2; wrap.castShadow = false;
    toysG.add(boneG);
    interactive(boneG, '🦴 CYBER CHEW-BONE // PLAY FETCH', playAt(-0.56, 0.34), NEON.cyan);

    // 2. Braided Neon Tug Rope (back-left)
    const ropeG = new THREE.Group();
    ropeG.name = 'domeToyRope';
    ropeG.position.set(-0.34, HAB.FLOOR + 0.024, -0.56);
    ropeG.rotation.y = -0.45;
    const ropeCols = [0x00f3ff, 0xff00a0, 0x39ff14];
    for (let i = 0; i < 7; i++) {
        const seg = sph(0.024, 10, mat.fabric(ropeCols[i % 3]), -0.09 + i * 0.030, Math.sin(i * 1.1) * 0.008, Math.cos(i * 1.1) * 0.012, ropeG);
        seg.scale.set(1.15, 0.88, 0.95);
    }
    // knotted ends
    for (const sx of [-0.115, 0.115]) {
        sph(0.033, 10, mat.fabric(0xf4f1e8), sx, 0, 0, ropeG);
    }
    toysG.add(ropeG);
    interactive(ropeG, '🪢 NEON TUG ROPE // PLAY TUG-OF-WAR', playAt(-0.34, -0.56), NEON.pink);

    // (Interactive Cyber Tennis Ball is always present inside the pod via chaseOrbFX!)

    // 4. Glowing Rubber Fetch Ring (mid-left)
    const ringG = new THREE.Group();
    ringG.name = 'domeToyRing';
    ringG.position.set(-0.64, HAB.FLOOR + 0.022, -0.16);
    const fRing = ring(0.095, 0.020, 22, mat.rubber(0xff2a8a), 0, 0, 0, ringG);
    fRing.rotation.x = Math.PI / 2; fRing.castShadow = true;
    const fGlow = ring(0.095, 0.007, 22, mat.emissive(NEON.cyan, 1.6), 0, 0.016, 0, ringG);
    fGlow.rotation.x = Math.PI / 2; fGlow.castShadow = false;
    toysG.add(ringG);
    interactive(ringG, '🥏 NEON FETCH RING // TOSS & PLAY', playAt(-0.64, -0.16), NEON.pink);

    // 5. Cozy Mini Cyber-Paw Cushion (back-centre)
    const cushG = new THREE.Group();
    cushG.name = 'domeToyCushion';
    cushG.position.set(0.08, HAB.FLOOR + 0.028, -0.66);
    cyl(0.22, 0.24, 0.055, 22, mat.fabric(0x2a1842), 0, 0, 0, cushG);
    const cPipe = ring(0.225, 0.009, 24, mat.emissive(NEON.lime, 1.4), 0, 0.026, 0, cushG);
    cPipe.rotation.x = Math.PI / 2; cPipe.castShadow = false;
    toysG.add(cushG);
    interactive(cushG, '🛏️ COZY PAW CUSHION // REST TIME', function () {
        critterState.target = { x: 0.08, z: -0.66 };
        if (window.interactCritter) { window.interactCritter('rest'); }
        else { playCritterAction('rest'); }
    }, NEON.lime);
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
    if (kind === 'ball') {                    // energetic: sleek neon cyber-disc (hero Cyber Tennis Ball lives in chaseOrbFX)
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.020, 22),
                      new THREE.MeshStandardMaterial({ color: 0x162038, roughness: 0.35, metalness: 0.25 }));
        disc.castShadow = true; g.add(disc);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 8, 28), acc);
        rim.rotation.x = Math.PI / 2; rim.castShadow = false; g.add(rim);
        g.position.y = 0.018;
        return { group: g, kind: kind, rest: 0.018, bob: false };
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

const critterSculptCache = new Map();
const _toyCache = new Map();

function setToy(kind, accent) {
    if (!habitatOrbGroup) return;
    if (toyParts && toyParts.kind === kind && toyGroup && toyGroup.parent === habitatOrbGroup) return;
    if (toyGroup) {
        uninteractive(toyGroup);
        habitatOrbGroup.remove(toyGroup);
        toyGroup = null; toyParts = null;
    }
    const key = kind + '|' + accent;
    if (!_toyCache.has(key)) _toyCache.set(key, buildToy(kind, accent));
    const built = _toyCache.get(key);
    toyParts = built;
    toyGroup = built.group;
    // parked off to one side of the dome floor, well inside the glass
    toyGroup.position.set(0.62, HAB.FLOOR + built.rest, 0.44);
    toyGroup.userData.homeX = 0.62; toyGroup.userData.homeZ = 0.44;
    habitatOrbGroup.add(toyGroup);
    const TIP = { ball:   '🥏 CYBER FETCH DISC // PLAY',
                  bone:   '🦴 CYBER CHEW-BONE // PLAY',
                  bed:    '🛏️ PLUSH REST PAD // SETTLE DOWN',
                  puzzle: '🧩 HOLO PUZZLE CUBE // SOLVE IT' };
    toyGroup.name = 'petToy';
    interactive(toyGroup, TIP[kind] || '🔵 TOY // PLAY',
                function () {
                    window.interactCritter && window.interactCritter(kind === 'bed' ? 'rest' : 'play');
                }, accent);
}

export function setCritter3D(id) {
    if (!scene) return;
    if (critterParts && critterParts.id === id && critterGroup && critterGroup.parent === scene) {
        return; // already active — skip rebuild & prevent UI click freezes
    }
    if (critterGroup) {
        uninteractive(critterGroup);
        scene.remove(critterGroup);
    }
    const supplied = PREFER_HIGHCRAFT_CRITTERS ? null : critterModelCache.get(id);
    let built;
    if (supplied) {
        if (!critterPrepared.has(id)) critterPrepared.set(id, buildCritterFromModel(id, supplied));
        built = critterPrepared.get(id);
        built.state = undefined; built.target = null; built.lastCmd = null;
        built.arrived = false; built.current = null;
        if (built.mixer) built.mixer.stopAllAction();
    } else {
        if (!critterSculptCache.has(id)) critterSculptCache.set(id, buildCritter(id));
        built = critterSculptCache.get(id);
    }
    critterParts = built;
    critterGroup = built.group;
    critterGroup.position.set(HAB.CX, HAB.FLOOR, HAB.CZ);
    critterGroup.name = 'critter';
    scene.add(critterGroup);
    critterState.heading = visitorHeading(); critterState.walkT = 0; critterState.target = null;
    critterGroup.rotation.y = critterState.heading;
    interactive(critterGroup, '🐾 YOUR CRITTER // SAY HELLO',
                function () { window.interactCritter && window.interactCritter('pet'); }, NEON.cyan);
    // the toy that matches this critter's temperament + always-ready glowing Chase Data Orb
    setToy(built.look.toy, built.look.accent);
    ensureCritterFX();
    if (window.updateHabitatNameplate) window.updateHabitatNameplate(id);
}

/* ---- Dynamic 3D Treat Biscuit + Crumb Particles + Recharge / Patrol / Chase Data Orb FX ---- */
let treatFX = null;
let rechargeFX = null;
let patrolRingFX = null;
let chaseOrbFX = null;
const _floorClampBox = new THREE.Box3();
const orbMotion = { x: 0.48, z: 0.38, vx: 0, vz: 0, yOff: 0, vy: 0, nextDart: 0 };

function ensureCritterFX() {
    if (!habitatOrbGroup) return;
    if (!chaseOrbFX) {
        // Persistent Cyber Tennis Ball that ALWAYS stays in the pod for the critter to play with!
        const og = new THREE.Group();
        og.name = 'cyberTennisBall';
        const tbCv = document.createElement('canvas');
        tbCv.width = 256; tbCv.height = 128;
        const tbx = tbCv.getContext('2d');
        // Vibrant optic-yellow/lime tennis ball felt base with subtle fuzzy grain
        tbx.fillStyle = '#c8ff1a'; tbx.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 900; i++) {
            tbx.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(95,140,0,0.18)';
            tbx.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
        }
        // Iconic curved white tennis ball saddle-seam with glowing cyan cyber-trace center line!
        tbx.lineCap = 'round';
        const drawSeam = (strokeCol, lw) => {
            tbx.strokeStyle = strokeCol; tbx.lineWidth = lw;
            tbx.beginPath();
            for (let px = 0; px <= 256; px += 4) {
                const a = (px / 256) * Math.PI * 2;
                const py = 64 + Math.sin(a * 2) * 34;
                px === 0 ? tbx.moveTo(px, py) : tbx.lineTo(px, py);
            }
            tbx.stroke();
        };
        drawSeam('#ffffff', 12);
        drawSeam('#00f3ff', 4);
        const tbTex = new THREE.CanvasTexture(tbCv);
        tbTex.colorSpace = THREE.SRGBColorSpace;

        const R_BALL = 0.088;
        const ballMesh = new THREE.Mesh(
            new THREE.SphereGeometry(R_BALL, 24, 18),
            new THREE.MeshStandardMaterial({
                map: tbTex, emissive: 0x5ea300, emissiveIntensity: 0.32,
                roughness: 0.86, metalness: 0.02
            })
        );
        ballMesh.castShadow = true;
        ballMesh.receiveShadow = true;
        og.add(ballMesh);
        // Subtle glowing cyan cyber-seam equator accent ring flush on the ball
        const glowSeam = new THREE.Mesh(
            new THREE.TorusGeometry(R_BALL + 0.002, 0.0045, 8, 28),
            new THREE.MeshBasicMaterial({ color: 0x00f3ff })
        );
        glowSeam.rotation.set(0.55, 0.4, 0);
        glowSeam.castShadow = false;
        og.add(glowSeam);

        og.position.set(0.48, HAB.FLOOR + R_BALL, 0.38);
        habitatOrbGroup.add(og);
        // Subtle neon lime/cyan bounce ring on the dome deck directly beneath the tennis ball
        const halo = new THREE.Mesh(
            new THREE.RingGeometry(0.068, 0.115, 24),
            new THREE.MeshBasicMaterial({ color: 0xbfff00, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(0.48, HAB.FLOOR + 0.012, 0.38);
        habitatOrbGroup.add(halo);
        interactive(og, '🎾 CYBER TENNIS BALL // FETCH & PLAY', function () {
            if (window.interactCritter) { window.interactCritter('play'); }
            else { playCritterAction('play'); }
        }, NEON.lime);
        chaseOrbFX = { group: og, core: ballMesh, shell: glowSeam, rings: [glowSeam], halo: halo, radius: R_BALL };
    }
    if (!treatFX) {
        const g = new THREE.Group();
        g.name = 'activeTreatFX';
        g.visible = false;
        const biscuitM = new THREE.MeshStandardMaterial({ color: 0xe5a44c, roughness: 0.72, metalness: 0.04 });
        const chipM = mat.emissive(NEON.cyan, 1.8);
        const body = new THREE.Group();
        const mid = cyl(0.024, 0.024, 0.11, 10, biscuitM, 0, 0.022, 0, body);
        mid.rotation.z = Math.PI / 2;
        for (const sx of [-0.058, 0.058]) {
            for (const sz of [-0.018, 0.018]) {
                sph(0.025, 10, biscuitM, sx, 0.022, sz, body);
            }
        }
        // glowing cyber-nutrient chips on the biscuit
        [[-0.02, 0.043, 0.008], [0.022, 0.043, -0.007], [0, 0.044, 0]].forEach(function (p) {
            sph(0.008, 6, chipM, p[0], p[1], p[2], body).castShadow = false;
        });
        g.add(body);
        const crumbs = [];
        for (let i = 0; i < 8; i++) {
            const c = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.010, 0),
                i % 3 === 0 ? chipM : biscuitM
            );
            c.visible = false; c.castShadow = false;
            g.add(c);
            crumbs.push({ m: c, vx: 0, vy: 0, vz: 0, life: 0 });
        }
        habitatOrbGroup.add(g);
        treatFX = { group: g, body: body, crumbs: crumbs };
    }
    if (!rechargeFX) {
        const rg = new THREE.Group();
        rg.visible = false;
        const rings = [];
        for (let i = 0; i < 3; i++) {
            const r = new THREE.Mesh(
                new THREE.TorusGeometry(0.28 + i * 0.05, 0.008, 8, 32),
                mat.emissive(i % 2 ? NEON.lime : NEON.cyan, 1.9)
            );
            r.rotation.x = Math.PI / 2;
            r.castShadow = false;
            rg.add(r);
            rings.push(r);
        }
        habitatOrbGroup.add(rg);
        rechargeFX = { group: rg, rings: rings };
    }
    if (!patrolRingFX) {
        const pr = new THREE.Mesh(
            new THREE.RingGeometry(0.20, 0.27, 28),
            new THREE.MeshBasicMaterial({ color: NEON.lime, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
        );
        pr.rotation.x = -Math.PI / 2;
        pr.visible = false;
        habitatOrbGroup.add(pr);
        patrolRingFX = pr;
    }
}

function burstTreatCrumbs() {
    if (!treatFX) return;
    for (let i = 0; i < treatFX.crumbs.length; i++) {
        const cr = treatFX.crumbs[i];
        const a = (i / treatFX.crumbs.length) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 0.20 + Math.random() * 0.25;
        cr.m.position.set(0, 0.05, 0);
        cr.vx = Math.cos(a) * sp;
        cr.vy = 0.45 + Math.random() * 0.35;
        cr.vz = Math.sin(a) * sp;
        cr.life = 0.65;
        cr.m.visible = true;
    }
}

const ACTION_SECONDS = { feed: 5.2, play: 8.5, train: 9.0, sleep: 10.0, rest: 10.0, pet: 3.4 };

export function playCritterAction(action) {
    ensureCritterFX();
    const now = clock.getElapsedTime();
    critterState.action = action;
    critterState.react = 1;
    critterState.until = now + (ACTION_SECONDS[action] || 2.5);
    if (action === 'play') {
        // Launch the Cyber Tennis Ball strictly INSIDE the pod (r <= 0.48) for ANY critter to chase!
        const cx = critterGroup ? (critterGroup.position.x - HAB.CX) : 0;
        const cz = critterGroup ? (critterGroup.position.z - HAB.CZ) : 0;
        const ang = Math.atan2(-cx, -cz) + (Math.random() - 0.5) * 1.2;
        let sx = cx + Math.cos(ang) * 0.36;
        let sz = cz + Math.sin(ang) * 0.36;
        const sr = Math.hypot(sx, sz);
        if (sr > 0.46) { sx = (sx / sr) * 0.46; sz = (sz / sr) * 0.46; }
        orbMotion.x = sx; orbMotion.z = sz;
        orbMotion.vx = Math.cos(ang + 0.7) * 0.55;
        orbMotion.vz = Math.sin(ang + 0.7) * 0.55;
        orbMotion.yOff = 0.04;
        orbMotion.vy = 0.92;
        orbMotion.nextDart = now + 1.2;
        if (chaseOrbFX) {
            const rBall = chaseOrbFX.radius || 0.088;
            chaseOrbFX.group.visible = true;
            chaseOrbFX.group.position.set(orbMotion.x, HAB.FLOOR + rBall + orbMotion.yOff, orbMotion.z);
            chaseOrbFX.halo.visible = true;
            chaseOrbFX.halo.position.set(orbMotion.x, HAB.FLOOR + 0.012, orbMotion.z);
        }
        critterState.target = { x: orbMotion.x, z: orbMotion.z };
    } else if (action === 'feed' && critterGroup) {
        // Drop a visible 3D cyber-treat right in front of the critter on the dome floor!
        const cx = critterGroup.position.x - HAB.CX;
        const cz = critterGroup.position.z - HAB.CZ;
        const h = critterState.heading || 0;
        let tx = cx + Math.sin(h) * 0.34;
        let tz = cz + Math.cos(h) * 0.34;
        const dist = Math.hypot(tx, tz);
        if (dist > 0.56) { tx = (tx / dist) * 0.56; tz = (tz / dist) * 0.56; }
        critterState.treat = { x: tx, z: tz, bites: 0, nextBite: now + 0.75, eaten: false };
        critterState.target = { x: tx, z: tz };
        if (treatFX) {
            treatFX.group.position.set(tx, HAB.FLOOR, tz);
            treatFX.body.scale.setScalar(1.0);
            treatFX.body.visible = true;
            treatFX.group.visible = true;
        }
    } else if (action === 'train' && critterGroup) {
        // Start circular perimeter patrol smoothly from current angle
        const cx = critterGroup.position.x - HAB.CX;
        const cz = critterGroup.position.z - HAB.CZ;
        critterState.patrolAngle = Math.atan2(cx, cz);
        critterState.target = null;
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
    hamster:  { freq: 15.5, hip: 0.44, knee: 0.62, speed: 1.15, rock: 0.026, bob: 0.011, sway: 0.06 },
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
    kodavolt: {           // Blizzard-Bolt - curious white Shepsky, ranges and sniffs
        speed: 0.54, turn: 2.8, clipRate: 1.10, stride: 0.70,
        dwell: [1.6, 3.4], roam: 0.86,
        idleMix: [['idle', 0.20], ['look', 0.22], ['walk', 0.34], ['sniff', 0.20], ['sit', 0.04]],
        playClip: 'walk', playRate: 1.55, eatClip: 'eat', restClip: 'sit', sleepClip: 'sleep',
        patrolRate: 1.3, startle: null
    },
    gettyspaghetti: {    // Orange tabby - agile, observant and keen to chase
        speed: 0.42, turn: 3.2, clipRate: 1.12, stride: 0.52,
        dwell: [1.4, 3.1], roam: 0.74,
        idleMix: [['idle', 0.20], ['look', 0.28], ['walk', 0.30], ['sniff', 0.12], ['sit', 0.10]],
        playClip: 'walk', playRate: 1.45, eatClip: 'eat', restClip: 'sit', sleepClip: 'sleep',
        patrolRate: 1.15, startle: null
    },
    hamster: {            // Hamster - high-energy scurries with brief pauses
        speed: 1.0, turn: 5.2, clipRate: 2.25, stride: 0.45,
        dwell: [0.12, 0.42], roam: 0.7,
        idleMix: [['sniff', 0.11], ['idle', 0.07], ['walk', 0.72], ['look', 0.07], ['sleep', 0.03]],
        playClip: 'walk', playRate: 2.0, eatClip: 'eat', restClip: 'sleep', sleepClip: 'sleep',
        patrolRate: 1.6, startle: 'sleep'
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

function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
}

function pickDomeRoamPoint(rad) {
    const lim = Math.max(0.14, HAB.R - 0.22 - (rad || 0.28));
    const r = lim * (0.30 + Math.random() * 0.65);
    const a = Math.random() * Math.PI * 2;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r };
}

let tourGuide;
function animateCritter(t, dt) {
    animateRig(t, dt, critterParts, critterGroup, critterState, HAB);
}

function animateRig(t, dt, critterParts, critterGroup, critterState, HAB, guiding = false) {
    if (!critterParts || !critterGroup) return;
    if (critterParts.isModel) return animateCritterModel(t, dt, critterParts);
    const p = critterParts, L = p.look, sp = p.species;
    const G = GAIT[sp] || GAIT.terrier;
    const dts = Math.min(dt, 0.06);
    // Critically-damped exponential smoothing so motion stays silky at any FPS
    const damp = (rate) => 1 - Math.exp(-rate * dts);
    const kBody = damp(7.5);
    const kHead = damp(9.5);
    const kLeg  = damp(13.0);
    const kTail = damp(14.0);

    if (t > critterState.until && critterState.action !== 'idle') {
        critterState.action = 'idle';
        critterState.target = null;
        critterState.idleMode = 'stand';
        critterState.idleUntil = t + 1.8;
    }
    const a = critterState.action;
    critterState.react *= Math.exp(-1.8 * dts);

    // ---- always on: organic breathing (relative to sculpted base scale), blinking, nose ----
    const breath = Math.sin(t * 2.1 * L.pace);
    const bsx = p.torso.userData.baseSX || 1.0;
    const bsy = p.torso.userData.baseSY || 0.95;
    p.torso.scale.y = bsy * (1 + breath * 0.022);
    p.torso.scale.x = bsx * (1 + breath * 0.015);

    if (t > critterState.blinkNext) {
        critterState.blink = 1;
        critterState.blinkNext = t + 2.0 + Math.random() * 3.2;
    }
    critterState.blink = Math.max(0, critterState.blink - dts * 7.5);
    const shut = (a === 'rest' || a === 'sleep') ? 1 : critterState.blink;
    p.brows.forEach(function (lid) {
        const open = p.plan.eyeR * 1.15, closed = -p.plan.eyeR * 0.16;
        const want = open + (closed - open) * shut;
        lid.position.y += (want - lid.position.y) * damp(20);
    });
    if (p.nose) {
        const sniff = sp === 'hedgehog' ? (0.5 + 0.5 * Math.sin(t * 11)) * 0.55
                                        : (Math.sin(t * 0.9) > 0.90 ? 1 : 0) * 0.35;
        p.nose.scale.set(1.30, 0.86 + sniff * 0.12, 0.68 + sniff * 0.10);
    }

    // ---- pose targets ----
    let bodyY = 0, bodyPitch = 0, bodyRoll = 0, bodyYaw = 0;
    let headPitch = 0, headYaw = 0, headRoll = 0, jawOpen = 0;
    let earFlick = 0, tailWag = 0, tailLift = 0;
    let wantGait = 0, gaitMul = 1, browLift = 0;

    // Smooth steering helper: turns gently toward (tx, tz) with head leading the turn!
    const steerToward = (tx, tz, speedMul, arriveDist) => {
        const d = Math.hypot(tx, tz);
        if (d <= arriveDist) return { arrived: true, dist: d };
        const wantHeading = Math.atan2(tx, tz);
        const turnErr = wrapAngle(wantHeading - critterState.heading);
        const turnStep = Math.max(-3.6 * dts, Math.min(3.6 * dts, turnErr * 4.2 * dts));
        critterState.heading = wrapAngle(critterState.heading + turnStep);
        // Head anticipates the turn!
        headYaw += Math.max(-0.48, Math.min(0.48, turnErr * 0.72));
        // Ease forward speed when sharply turning so paws never skate sideways
        const align = Math.max(0.20, Math.cos(Math.min(Math.abs(turnErr), Math.PI * 0.85)));
        const step = Math.min(d, dts * G.speed * speedMul * L.pace * align);
        critterGroup.position.x += Math.sin(critterState.heading) * step;
        critterGroup.position.z += Math.cos(critterState.heading) * step;
        return { arrived: false, dist: d, align: align };
    };

    if (guiding) {
        const { pitch, turn, quiet, age, excitement, signal, sit, talking } = critterState;
        wantGait = 0;
        if (!quiet) {
            const nod = Math.sin(age * 8) * Math.exp(-age * 2);
            headYaw = Math.max(-.52, Math.min(.52, turn * .75));
            headPitch = pitch + .18 * nod + .035 * Math.sin(t * 3);
            headRoll = signal ? .16 * Math.cos(age * 3) : .08 * Math.sin(t * 2);
            tailWag = .55 + .45 * wantGait + excitement * .7;
            tailLift = .22 + excitement * .12;
            jawOpen = talking ? .16 + .13 * Math.sin(t * 19) + .07 * Math.cos(t * 30) : .04;
            earFlick = excitement * .35;
            if (sit) { bodyPitch = -.23; bodyY = -.03; }
            else if (excitement > 0) bodyPitch = .24 * Math.sin(excitement * 5);
        }
    } else if (a === 'play') {
        // Live-moving glowing Cyber Data Orb inside the pod for EVERY critter — rolls,
        // bounces with gravity, spins its holo-rings, and playfully darts away when booped!
        if (!chaseOrbFX) ensureCritterFX();
        if (chaseOrbFX) {
            const dtBall = Math.min(dts, 0.04);
            const rBall = chaseOrbFX.radius || 0.088;
            const MAX_R = 0.52;   // strict inner dome floor radius (50cm margin inside 1.02m glass!)
            const MAX_Y = 0.22;   // strict vertical bounce ceiling so ball never nears curved dome top
            const cxLocal = critterGroup.position.x - HAB.CX;
            const czLocal = critterGroup.position.z - HAB.CZ;
            const toOrbX = orbMotion.x - cxLocal;
            const toOrbZ = orbMotion.z - czLocal;
            const dOrb = Math.hypot(toOrbX, toOrbZ);

            // Smooth continuous curved glide around the pod — NEVER stalls or gets stuck!
            const targetOrbitR = 0.38;
            const curR = Math.hypot(orbMotion.x, orbMotion.z) || 0.001;
            // Gentle tangential swirl + spring pull toward the open circular play ring
            const tanX = -orbMotion.z / curR, tanZ = orbMotion.x / curR;
            const radErr = targetOrbitR - curR;
            orbMotion.vx += (tanX * 1.15 + (orbMotion.x / curR) * radErr * 2.2) * dtBall;
            orbMotion.vz += (tanZ * 1.15 + (orbMotion.z / curR) * radErr * 2.2) * dtBall;

            // Playful dodge impulse when the critter gets close to boop it
            if (dOrb < 0.26 && t > orbMotion.nextDart) {
                const dodge = Math.atan2(toOrbX, toOrbZ) + (Math.random() > 0.5 ? 0.65 : -0.65);
                orbMotion.vx = Math.sin(dodge) * 0.82;
                orbMotion.vz = Math.cos(dodge) * 0.82;
                orbMotion.vy = Math.max(orbMotion.vy, 0.92);
                orbMotion.nextDart = t + 0.55;
            }
            // Keep rolling speed smoothly inside [0.58, 0.88] m/s so motion stays fluid and never freezes
            const hSpd = Math.hypot(orbMotion.vx, orbMotion.vz);
            if (hSpd < 0.58) {
                const ang = hSpd > 0.05 ? Math.atan2(orbMotion.vx, orbMotion.vz) : (t * 1.3);
                orbMotion.vx = Math.sin(ang) * 0.62;
                orbMotion.vz = Math.cos(ang) * 0.62;
            } else if (hSpd > 0.88) {
                orbMotion.vx *= 0.88 / hSpd;
                orbMotion.vz *= 0.88 / hSpd;
            }

            let ox = orbMotion.x + orbMotion.vx * dtBall;
            let oz = orbMotion.z + orbMotion.vz * dtBall;
            // Smooth elastic rim bounce strictly inside MAX_R
            const orr = Math.hypot(ox, oz);
            if (orr > MAX_R) {
                const nx = ox / orr, nz = oz / orr;
                ox = nx * MAX_R; oz = nz * MAX_R;
                const dot = orbMotion.vx * nx + orbMotion.vz * nz;
                if (dot > 0) {
                    orbMotion.vx -= 1.85 * dot * nx;
                    orbMotion.vz -= 1.85 * dot * nz;
                }
            }
            // Crisp rhythmic tennis ball bounces on the dome floor
            orbMotion.vy = Math.max(-2.2, Math.min(1.05, orbMotion.vy - 4.4 * dtBall));
            orbMotion.yOff += orbMotion.vy * dtBall;
            if (orbMotion.yOff <= 0) {
                orbMotion.yOff = 0;
                // Keep lively playful bounces going smoothly throughout play!
                orbMotion.vy = Math.max(0.72, Math.min(0.95, Math.abs(orbMotion.vy) * 0.82));
            } else if (orbMotion.yOff > MAX_Y) {
                orbMotion.yOff = MAX_Y;
                orbMotion.vy = -Math.abs(orbMotion.vy) * 0.45;
            }
            // Final 3D dome-sphere safety clamp so the ball can NEVER touch or escape the glass
            const r3d = Math.hypot(ox, orbMotion.yOff + rBall, oz);
            const max3d = HAB.R - rBall - 0.30;
            if (r3d > max3d) {
                const sc = max3d / r3d;
                ox *= sc; oz *= sc;
            }
            orbMotion.x = ox; orbMotion.z = oz;
            chaseOrbFX.group.visible = true;
            chaseOrbFX.group.position.set(ox, HAB.FLOOR + rBall + orbMotion.yOff, oz);
            chaseOrbFX.group.rotation.x += orbMotion.vz * dtBall * 10.5;
            chaseOrbFX.group.rotation.z -= orbMotion.vx * dtBall * 10.5;
            chaseOrbFX.halo.visible = true;
            chaseOrbFX.halo.position.set(ox, HAB.FLOOR + 0.012, oz);
            chaseOrbFX.halo.scale.setScalar(Math.max(0.55, 1.15 - orbMotion.yOff * 0.8));
            critterState.target = { x: ox, z: oz };
        }
        const tx = critterState.target ? critterState.target.x - (critterGroup.position.x - HAB.CX) : 0;
        const tz = critterState.target ? critterState.target.z - (critterGroup.position.z - HAB.CZ) : 0;
        const nav = steerToward(tx, tz, 1.18, 0.24);
        if (!nav.arrived) {
            wantGait = 1; gaitMul = 1.28;
            tailWag = 1.35 * L.wag; tailLift = 0.36;
            headPitch = -0.06;
            jawOpen = 0.18;
        } else {
            const ph = (t * 1.8) % 2;
            if (ph < 0.75 && sp !== 'hedgehog') {
                bodyPitch = 0.24; headPitch = -0.22; tailWag = 1.55 * L.wag; tailLift = 0.52;
            } else {
                const hop = Math.sin(t * 6.2 * L.bounce);
                bodyY = Math.max(0, hop) * 0.065 * L.bounce;
                bodyPitch = -0.10 + hop * 0.08;
                wantGait = 0.5; gaitMul = 1.25;
                tailWag = 1.65 * L.wag; tailLift = 0.56;
            }
            jawOpen = 0.24 + Math.sin(t * 7.5) * 0.08;
            earFlick = 0.34; browLift = 0.45;
        }
    } else if (a === 'train') {
        // Clean circular perimeter patrol around the habitat dome!
        const patrolR = Math.min(0.50, Math.max(0.24, HAB.R - 0.16 - (p.rad || 0.34) * 1.15));
        const omega = (G.speed * L.pace * 0.78) / Math.max(0.22, patrolR);
        critterState.patrolAngle = (critterState.patrolAngle || 0) + dts * omega;
        const px = Math.sin(critterState.patrolAngle) * patrolR;
        const pz = Math.cos(critterState.patrolAngle) * patrolR;
        const tx = px - (critterGroup.position.x - HAB.CX);
        const tz = pz - (critterGroup.position.z - HAB.CZ);
        // Blend smoothly onto the circle path while facing tangent to the circle
        critterGroup.position.x += tx * damp(5.0);
        critterGroup.position.z += tz * damp(5.0);
        const tanHeading = wrapAngle(critterState.patrolAngle + Math.PI / 2);
        const hErr = wrapAngle(tanHeading - critterState.heading);
        critterState.heading = wrapAngle(critterState.heading + hErr * damp(6.5));
        headYaw = Math.sin(t * 1.8) * 0.22; // scanning the perimeter left & right
        wantGait = 1.0; gaitMul = 1.15;
        tailWag = 1.05 * L.wag; tailLift = 0.34;
        headPitch = -0.05; earFlick = 0.26;
        jawOpen = 0.12 + Math.sin(t * 6.5) * 0.05;
    } else if (a === 'feed') {
        // Walk cleanly up to the 3D cyber-treat on the floor, lower head & eat it bite-by-bite!
        const tr = critterState.treat;
        if (tr && !tr.eaten) {
            const tx = tr.x - (critterGroup.position.x - HAB.CX);
            const tz = tr.z - (critterGroup.position.z - HAB.CZ);
            const nav = steerToward(tx, tz, 0.85, 0.24);
            if (!nav.arrived) {
                wantGait = 0.85; gaitMul = 1.0;
                tailWag = 1.15 * L.wag; tailLift = 0.28;
                headPitch = 0.15;
            } else {
                // Face the treat directly and crunch!
                const faceTreat = Math.atan2(tx, tz);
                critterState.heading = wrapAngle(critterState.heading + wrapAngle(faceTreat - critterState.heading) * damp(6.0));
                headPitch = 0.44 + Math.sin(t * 7.5) * 0.09;
                bodyPitch = 0.06;
                jawOpen = Math.max(0, Math.sin(t * (sp === 'bear' ? 7.5 : 10.5))) * 0.36;
                tailWag = 1.10 * L.wag; tailLift = 0.25; earFlick = 0.18;
                headYaw = Math.sin(t * 2.4) * 0.08;
                if (t >= tr.nextBite) {
                    tr.bites++;
                    tr.nextBite = t + 0.82;
                    burstTreatCrumbs();
                    if (treatFX) {
                        const rem = Math.max(0, 1 - tr.bites * 0.26);
                        if (rem <= 0.05) {
                            tr.eaten = true;
                            treatFX.body.visible = false;
                        } else {
                            treatFX.body.scale.setScalar(rem);
                        }
                    }
                }
            }
        } else {
            // Finished eating: happy post-treat tail wag & smile!
            headPitch = -0.14;
            headRoll = Math.sin(t * 2.2) * 0.14;
            tailWag = 1.55 * L.wag; tailLift = 0.45;
            jawOpen = 0.16 + Math.sin(t * 6.0) * 0.06;
            bodyY = Math.abs(Math.sin(t * 4.5)) * 0.022;
        }
    } else if (a === 'rest' || a === 'sleep') {
        // Cozy tucked recharge pose in UNSCALED local coordinates so paws & belly
        // rest cleanly ON the habitat deck and NEVER sink through the floor!
        const restDrop = p.plan.legL * (sp === 'hedgehog' ? 0.30 : 0.42);
        bodyY = -restDrop;
        bodyPitch = sp === 'hedgehog' ? 0.16 : 0.02;
        bodyRoll = 0.0; // keep level on the deck so neither side clips through floor
        headPitch = sp === 'hedgehog' ? 0.38 : 0.24;
        headYaw = 0.22; headRoll = 0.08;
        tailWag = 0.06; tailLift = -0.22;
    } else if (a === 'pet' || critterState.react > 0.05) {
        // Face visitor warmly with adorable head tilt & fast wag
        const faceErr = wrapAngle(visitorHeading() - critterState.heading);
        critterState.heading = wrapAngle(critterState.heading + faceErr * damp(3.5));
        headPitch = -0.20;
        headYaw = Math.sin(t * 2.1) * 0.22;
        headRoll = Math.sin(t * 1.4) * 0.18;
        tailWag = 1.75 * L.wag; tailLift = 0.56;
        earFlick = 0.48; browLift = 0.80;
        jawOpen = 0.18 + Math.sin(t * 5.5) * 0.07;
        bodyY = Math.abs(Math.sin(t * 3.8)) * 0.024 * L.bounce;
    } else {
        // ---- Fluid autonomous idle choreography (stand -> wander -> sniff -> sit) ----
        if (!critterState.idleUntil || t > critterState.idleUntil) {
            const roll = Math.random();
            const quick = sp === 'hamster';
            const wanderCutoff = quick ? 0.82 : 0.36;
            const standCutoff = quick ? 0.90 : 0.62;
            const sniffCutoff = quick ? 0.98 : 0.82;
            if (roll < wanderCutoff) {
                critterState.idleMode = 'wander';
                critterState.target = pickDomeRoamPoint(p.rad);
                critterState.idleUntil = t + (quick ? 2.0 + Math.random() * 1.5 : 3.4 + Math.random() * 2.4);
            } else if (roll < standCutoff) {
                critterState.idleMode = 'stand';
                critterState.target = null;
                critterState.idleUntil = t + (quick ? 0.9 + Math.random() * 0.8 : 2.4 + Math.random() * 2.2);
            } else if (roll < sniffCutoff) {
                critterState.idleMode = 'sniff';
                critterState.target = null;
                critterState.idleUntil = t + (quick ? 0.8 + Math.random() * 0.7 : 2.0 + Math.random() * 1.8);
            } else {
                critterState.idleMode = 'sit';
                critterState.target = null;
                critterState.idleUntil = t + (quick ? 1.2 + Math.random() * 1.0 : 3.0 + Math.random() * 2.5);
            }
        }
        const m = critterState.idleMode || 'stand';
        if (m === 'wander' && critterState.target) {
            const tx = critterState.target.x - (critterGroup.position.x - HAB.CX);
            const tz = critterState.target.z - (critterGroup.position.z - HAB.CZ);
            const nav = steerToward(tx, tz, sp === 'hamster' ? 0.85 : 0.58, 0.14);
            if (nav.arrived) {
                critterState.idleMode = 'sniff';
                critterState.idleUntil = t + (sp === 'hamster' ? 0.8 + Math.random() * 0.6 : 1.8);
            } else {
                wantGait = sp === 'hamster' ? 1.0 : 0.85;
                gaitMul = sp === 'hamster' ? 1.0 : 0.88;
                tailWag = 0.65 * L.wag; tailLift = 0.14;
                headPitch = Math.sin(t * 1.4) * 0.06;
            }
        } else if (m === 'sit') {
            // Unscaled local sit drop so hind paws stay cleanly on the floor
            bodyY = -p.plan.legL * 0.18; bodyPitch = -0.22;
            tailWag = 0.32 * L.wag;
            const faceErr = wrapAngle(visitorHeading() - critterState.heading);
            critterState.heading = wrapAngle(critterState.heading + faceErr * damp(1.4));
            headYaw = Math.sin(t * 0.55 * L.curious) * 0.36;
            headPitch = -0.06 + Math.sin(t * 0.72) * 0.06;
            headRoll = Math.sin(t * 0.44) * 0.12;
        } else if (m === 'sniff') {
            bodyY = Math.sin(t * 2.0) * 0.005;
            headPitch = 0.32 + Math.sin(t * 4.5) * 0.05;
            headYaw = Math.sin(t * 2.2) * 0.24;
            tailWag = 0.55 * L.wag; tailLift = 0.12;
        } else {
            bodyY = Math.sin(t * 1.7) * 0.005;
            headYaw = Math.sin(t * 0.58 * L.curious) * 0.38;
            headPitch = Math.sin(t * 0.86) * 0.08;
            headRoll = Math.sin(t * 0.42) * 0.11;
            tailWag = 0.52 * L.wag; tailLift = 0.10;
        }
        if (Math.sin(t * 0.37) > 0.95) earFlick = 0.42;
    }

    // Smooth gait ramp & continuous stride phase accumulation (no sudden stride pops!)
    critterState.gaitSmooth = (critterState.gaitSmooth || 0) + (wantGait - (critterState.gaitSmooth || 0)) * damp(8.5);
    const gait = critterState.gaitSmooth;
    if (!guiding) critterState.walkT = (critterState.walkT || 0) + dts * G.freq * gaitMul * L.pace * Math.max(0.15, gait);
    const phase = critterState.walkT;

    /* ---- containment, from the animal's own measured size ---- */
    const reach = (p.rad || 0.36) * 1.22, tall = (p.top || 0.72) * 1.05;
    const limit = Math.max(0.08, HAB.R - 0.12 - reach);
    const dx = critterGroup.position.x - HAB.CX, dz = critterGroup.position.z - HAB.CZ;
    let rr = Math.hypot(dx, dz);
    if (rr > limit) {
        critterGroup.position.x = HAB.CX + dx / rr * limit;
        critterGroup.position.z = HAB.CZ + dz / rr * limit;
        rr = limit;
    }
    const headroom = Math.sqrt(Math.max(0, HAB.R * HAB.R - (rr + reach) * (rr + reach)));
    const lift = Math.max(0, Math.min(bodyY, headroom - 0.04 - tall));
    critterGroup.position.y += (Math.max(HAB.FLOOR - 0.015, HAB.FLOOR + lift) - critterGroup.position.y) * kBody;

    /* ---- fluid diagonal gait: body rocks, bobs, and flexes naturally ---- */
    if (gait > 0.02) {
        const strideBob = Math.abs(Math.sin(phase));
        bodyY += strideBob * G.bob * gait;
        bodyRoll += Math.sin(phase) * G.rock * gait;
        bodyYaw += Math.sin(phase * 0.5) * G.sway * gait * 0.55;
        bodyPitch += Math.cos(phase * 2) * 0.028 * gait;
        headPitch -= strideBob * 0.045 * gait;
        earFlick = Math.max(earFlick, strideBob * 0.22 * gait);
    }
    p.legs.forEach(function (Lg, i) {
        const off = (i === 0 || i === 3) ? 0 : Math.PI;   // diagonal pairs
        let hipA = 0, kneeA = 0;
        if (gait > 0.02) {
            const s = Math.sin(phase + off);
            hipA = s * G.hip * gait;
            kneeA = Math.max(0, Math.sin(phase + off + 0.95)) * G.knee * gait;
        } else if (a === 'rest' || a === 'sleep') {
            // Cozy sphinx/tucked-paw rest pose so paws lie flat on top of the deck
            hipA = Lg.front ? -1.05 : -0.82; kneeA = Lg.front ? 0.35 : 1.18;
        } else if (bodyPitch < -0.18) {
            hipA = Lg.front ? 0.18 : -0.68; kneeA = Lg.front ? 0.0 : 1.12;
        } else if (bodyPitch > 0.20) {
            hipA = Lg.front ? -0.30 : 0.08; kneeA = Lg.front ? 0.58 : 0.0;
        }
        if (guiding && !critterState.quiet && i===0 && gait<.05 && !critterState.sit) {
            const lift = critterState.excitement > 0 ? .8 : critterState.signal ? .46 : 0;
            hipA -= lift;
            kneeA += lift * .75;
        }
        Lg.hip.rotation.x += (hipA - Lg.hip.rotation.x) * kLeg;
        Lg.knee.rotation.x += (kneeA - Lg.knee.rotation.x) * kLeg;
        if (Lg.paw) Lg.paw.rotation.x += ((-hipA - kneeA) * 0.55 - Lg.paw.rotation.x) * kLeg;
    });

    // ---- drive the rig with shortest-angle yaw & smooth exponential damping ----
    critterGroup.rotation.y = guiding ? critterState.heading : wrapAngle(
        critterGroup.rotation.y + wrapAngle(critterState.heading - critterGroup.rotation.y) * damp(6.2)
    );
    p.body.position.y += (Math.min(0, bodyY) - p.body.position.y) * kBody;
    p.body.rotation.x += (bodyPitch - p.body.rotation.x) * kBody;
    p.body.rotation.z += (bodyRoll - p.body.rotation.z) * kBody;
    p.body.rotation.y += (bodyYaw - p.body.rotation.y) * kBody;
    p.neck.rotation.x += (headPitch * 0.40 - p.neck.rotation.x) * kHead;
    p.neck.rotation.y += (headYaw * 0.35 - p.neck.rotation.y) * kHead;
    p.head.rotation.x += (headPitch * 0.60 - p.head.rotation.x) * kHead;
    p.head.rotation.y += (headYaw * 0.65 - p.head.rotation.y) * kHead;
    p.head.rotation.z += (headRoll - p.head.rotation.z) * kHead;
    p.jaw.rotation.x += (jawOpen - p.jaw.rotation.x) * damp(15);
    // Only the independent presenter rig articulates the jaw while speaking.
    if (guiding) {
        p.jaw.position.y = -p.plan.headR * (.34 + p.jaw.rotation.x * .76);
        p.jaw.position.z = p.plan.headR * (.36 + p.jaw.rotation.x * .76);
    }

    p.ears.forEach(function (e, i) {
        const side = i ? -1 : 1;
        const base = sp === 'bear' || sp === 'hedgehog' ? 0 : -0.22 * side;
        const flick = earFlick * (0.20 + Math.sin(t * 7.8 + i * 2.1) * 0.18);
        e.rotation.z += (base - flick * side - e.rotation.z) * kHead;
        e.rotation.x += (-browLift * 0.10 - e.rotation.x) * kHead;
    });

    const wagHz = sp === 'bear' ? 4.8 : sp === 'hedgehog' ? 5.5 : 8.5;
    p.tailBase.rotation.y += (Math.sin(t * wagHz * L.wag) * tailWag - p.tailBase.rotation.y) * kTail;
    const tBase = sp === 'husky' ? -0.68 : sp === 'bear' ? -0.40 : -0.55;
    p.tailBase.rotation.x += (tBase - tailLift - p.tailBase.rotation.x) * kBody;
    p.tailMid.rotation.y += (Math.sin(t * wagHz * L.wag - 0.65) * tailWag * 0.85 - p.tailMid.rotation.y) * kTail;

    if (p.fluff && p.fluff.length) {
        const lag = 1 + Math.sin(t * 2.2) * 0.007;
        for (let i = 0; i < p.fluff.length; i++) p.fluff[i].scale.setScalar(
            p.fluff[i].userData.base || (p.fluff[i].userData.base = p.fluff[i].scale.x)
        );
        for (let i = 0; i < p.fluff.length; i++) p.fluff[i].scale.multiplyScalar(lag);
    }

    // ---- BULLETPROOF FLOOR CLAMP: ensure NO paw or belly ever sinks below HAB.FLOOR! ----
    critterGroup.updateMatrixWorld(true);
    _floorClampBox.setFromObject(critterGroup);
    if (isFinite(_floorClampBox.min.y) && (guiding || _floorClampBox.min.y < HAB.FLOOR + 0.004)) {
        critterGroup.position.y += (HAB.FLOOR + 0.004 - _floorClampBox.min.y);
    }

    if (guiding) return;

    // ---- Treat crumbs, Recharge energy rings & Patrol floor radar FX ----
    if (treatFX) {
        let anyCrumb = false;
        for (let i = 0; i < treatFX.crumbs.length; i++) {
            const cr = treatFX.crumbs[i];
            if (cr.life > 0) {
                anyCrumb = true;
                cr.life -= dts;
                cr.vy -= 2.4 * dts;
                cr.m.position.x += cr.vx * dts;
                cr.m.position.y = Math.max(0.01, cr.m.position.y + cr.vy * dts);
                cr.m.position.z += cr.vz * dts;
                cr.m.rotation.x += dts * 6;
                cr.m.visible = cr.life > 0;
            }
        }
        if (a !== 'feed' && !anyCrumb) {
            treatFX.group.visible = false;
        }
    }
    if (rechargeFX) {
        const showR = (a === 'rest' || a === 'sleep');
        rechargeFX.group.visible = showR;
        if (showR) {
            rechargeFX.group.position.set(critterGroup.position.x - HAB.CX, HAB.FLOOR + 0.03, critterGroup.position.z - HAB.CZ);
            for (let i = 0; i < rechargeFX.rings.length; i++) {
                const ph = (t * 0.65 + i * 0.33) % 1;
                rechargeFX.rings[i].position.y = ph * 0.44;
                rechargeFX.rings[i].scale.setScalar(0.85 + ph * 0.38);
                rechargeFX.rings[i].material.emissiveIntensity = (1 - ph) * 2.1;
            }
        }
    }
    if (patrolRingFX) {
        const showP = (a === 'train');
        patrolRingFX.visible = showP;
        if (showP) {
            patrolRingFX.position.set(critterGroup.position.x - HAB.CX, HAB.FLOOR + 0.015, critterGroup.position.z - HAB.CZ);
            patrolRingFX.scale.setScalar(0.92 + Math.sin(t * 6.0) * 0.14);
        }
    }

    // ---- Cyber Tennis Ball stays strictly inside the pod floor when idle ----
    if (chaseOrbFX && a !== 'play') {
        const rBall = chaseOrbFX.radius || 0.088;
        const orr = Math.hypot(orbMotion.x, orbMotion.z);
        if (orr > 0.50) { orbMotion.x *= 0.50 / orr; orbMotion.z *= 0.50 / orr; }
        orbMotion.yOff = Math.max(0, orbMotion.yOff * Math.exp(-8 * Math.min(dts, 0.05)));
        chaseOrbFX.group.visible = true;
        chaseOrbFX.group.position.set(orbMotion.x, HAB.FLOOR + rBall + orbMotion.yOff, orbMotion.z);
        chaseOrbFX.halo.visible = true;
        chaseOrbFX.halo.position.set(orbMotion.x, HAB.FLOOR + 0.012, orbMotion.z);
        chaseOrbFX.halo.scale.setScalar(0.88 + Math.sin(t * 2.4) * 0.07);
    }

    // ---- hero toy idle behaviour (smooth return to home spot when not chasing) ----
    if (toyParts && toyGroup && a !== 'play') {
        const hx = toyGroup.userData.homeX !== undefined ? toyGroup.userData.homeX : 0.62;
        const hz = toyGroup.userData.homeZ !== undefined ? toyGroup.userData.homeZ : 0.44;
        toyGroup.position.x += (hx - toyGroup.position.x) * damp(2.5);
        toyGroup.position.z += (hz - toyGroup.position.z) * damp(2.5);
        toyGroup.position.y += (HAB.FLOOR + toyParts.rest +
            (toyParts.bob ? Math.sin(t * 1.6) * 0.028 : 0) - toyGroup.position.y) * kBody;
        if (toyParts.kind === 'puzzle' && toyParts.shells) {
            toyParts.shells[0].rotation.y = t * 0.9;
            toyParts.shells[1].rotation.z = t * 0.7;
        }
        if (toyParts.kind === 'ball') toyGroup.rotation.y = t * 0.8;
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
const POD_AT = { x: 3.15, y: 0.42, z: -1.55 };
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
let _spawningLock = false;
export function spawnCritter3D(id) {
    if (_spawningLock && critterParts && critterParts.id === id) return;
    _spawningLock = true;
    try {
        setCritter3D(id);
    } finally {
        setTimeout(function () { _spawningLock = false; }, 180);
    }
    if (!podFX || !critterGroup) return;
    teleport.active = true;
    teleport.t0 = clock.getElapsedTime();
    /* Keep the newly mounted critter visible at microscopic scale INSIDE the
       charging pod during TP.CHARGE so Three.js compiles its shaders on the
       first frame instead of stalling mid-animation when TP.FORM pops it in! */
    teleport.warm = 1;
    critterGroup.visible = true;
    critterGroup.position.set(POD_AT.x, POD_AT.y, POD_AT.z);
    critterGroup.scale.setScalar(0.0001);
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
        if (critterGroup) {
            critterGroup.visible = true;
            critterGroup.position.set(POD_AT.x, POD_AT.y, POD_AT.z);
            critterGroup.scale.setScalar(0.0001);
        }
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
    const g = group('fireplace', -3.45, 0, 0.65);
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

    // --- Smokey's Treat Tin (Creative Co-op DE0791 / B007ZTHV6U vintage red Boston Terrier tin)
    // Real container dimensions: 15.9cm W x 18.4cm D x 22.9cm H (~6.26" W x 7.24" D x 9.02" H)
    const tin = new THREE.Group();
    tin.name = 'dogBiscuitsTin';
    tin.position.set(0.06, H + 0.19, 0.06); // flush on mantel top (y = 1.24)
    tin.rotation.y = -0.20;
    g.add(tin);

    const tinW = 0.159, tinH = 0.229, tinD = 0.184;
    const tinCornerR = 0.0085;
    const tinLoader = new THREE.TextureLoader();
    const tinFrontTex = tinLoader.load('images/dog-biscuits-front.jpg');
    tinFrontTex.colorSpace = THREE.SRGBColorSpace;
    const tinSideTex = tinLoader.load('images/dog-biscuits-side.jpg');
    tinSideTex.colorSpace = THREE.SRGBColorSpace;

    const tinFrontMat = new THREE.MeshStandardMaterial({ map: tinFrontTex, roughness: 0.54, metalness: 0.34 });
    const tinSideMat  = new THREE.MeshStandardMaterial({ map: tinSideTex,  roughness: 0.60, metalness: 0.36 });
    const tinRedMat   = new THREE.MeshStandardMaterial({ color: 0x9c2f27, roughness: 0.64, metalness: 0.38 });
    const tinLidTopMat = new THREE.MeshStandardMaterial({ color: 0xa6392e, roughness: 0.58, metalness: 0.38 });
    const tinRimMat   = new THREE.MeshStandardMaterial({ color: 0x3b261c, roughness: 0.72, metalness: 0.60 });
    const tinRustMat  = new THREE.MeshStandardMaterial({ color: 0x523123, roughness: 0.76, metalness: 0.54 });
    const tinRivetMat = new THREE.MeshStandardMaterial({ color: 0x2f1d15, roughness: 0.68, metalness: 0.68 });

    // Rounded stamped-metal core body (slightly inset so flat UV graphic planes sit cleanly without z-fighting)
    const tinCoreW = tinW - tinCornerR * 2;
    const tinCoreD = tinD - tinCornerR * 2;
    const tinBodyCore = new THREE.Mesh(new THREE.BoxGeometry(tinCoreW, tinH, tinD), tinRedMat);
    tinBodyCore.position.y = tinH / 2;
    tinBodyCore.castShadow = true;
    tinBodyCore.receiveShadow = true;
    tin.add(tinBodyCore);

    const tinBodyCross = new THREE.Mesh(new THREE.BoxGeometry(tinW, tinH, tinCoreD), tinRedMat);
    tinBodyCross.position.y = tinH / 2;
    tinBodyCross.castShadow = true;
    tinBodyCross.receiveShadow = true;
    tin.add(tinBodyCross);

    // 4 rounded vertical corner seams
    const cornerGeo = new THREE.CylinderGeometry(tinCornerR, tinCornerR, tinH, 10);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (cp) {
        const corner = new THREE.Mesh(cornerGeo, tinRedMat);
        corner.position.set(cp[0] * (tinW / 2 - tinCornerR), tinH / 2, cp[1] * (tinD / 2 - tinCornerR));
        corner.castShadow = true;
        corner.receiveShadow = true;
        tin.add(corner);
    });

    // Crisp UV-mapped flat vintage artwork panels
    const frontPanel = new THREE.Mesh(new THREE.PlaneGeometry(tinCoreW + 0.008, tinH - 0.014), tinFrontMat);
    frontPanel.position.set(0, tinH / 2 - 0.003, tinD / 2 + 0.0006);
    frontPanel.receiveShadow = true;
    tin.add(frontPanel);

    const backPanel = new THREE.Mesh(new THREE.PlaneGeometry(tinCoreW + 0.008, tinH - 0.014), tinSideMat);
    backPanel.rotation.y = Math.PI;
    backPanel.position.set(0, tinH / 2 - 0.003, -(tinD / 2 + 0.0006));
    backPanel.receiveShadow = true;
    tin.add(backPanel);

    const rightPanel = new THREE.Mesh(new THREE.PlaneGeometry(tinCoreD + 0.008, tinH - 0.014), tinSideMat);
    rightPanel.rotation.y = Math.PI / 2;
    rightPanel.position.set(tinW / 2 + 0.0006, tinH / 2 - 0.003, 0);
    rightPanel.receiveShadow = true;
    tin.add(rightPanel);

    const leftPanel = new THREE.Mesh(new THREE.PlaneGeometry(tinCoreD + 0.008, tinH - 0.014), tinSideMat);
    leftPanel.rotation.y = -Math.PI / 2;
    leftPanel.position.set(-(tinW / 2 + 0.0006), tinH / 2 - 0.003, 0);
    leftPanel.receiveShadow = true;
    tin.add(leftPanel);

    // Subtle dark-bronze base rolled bead
    const baseBeadY = 0.003;
    const baseBeadR = 0.0028;
    const baseBeadX = new THREE.CylinderGeometry(baseBeadR, baseBeadR, tinW + 0.004, 8);
    const baseBeadZ = new THREE.CylinderGeometry(baseBeadR, baseBeadR, tinD + 0.004, 8);
    [-1, 1].forEach(function (s) {
        const bx = new THREE.Mesh(baseBeadX, tinRimMat);
        bx.rotation.z = Math.PI / 2;
        bx.position.set(0, baseBeadY, s * (tinD / 2 + 0.001));
        tin.add(bx);
        const bz = new THREE.Mesh(baseBeadZ, tinRimMat);
        bz.rotation.x = Math.PI / 2;
        bz.position.set(s * (tinW / 2 + 0.001), baseBeadY, 0);
        tin.add(bz);
    });

    // Overhanging flanged pull-on lid with rounded corners
    const lidW = tinW + 0.014, lidD = tinD + 0.014, lidH = 0.030;
    const lidR = 0.0095;
    const lidY = tinH + 0.006;
    const lidCoreA = box(lidW - lidR * 2, lidH, lidD, tinLidTopMat, 0, lidY, 0, tin);
    lidCoreA.castShadow = true;
    const lidCoreB = box(lidW, lidH, lidD - lidR * 2, tinLidTopMat, 0, lidY, 0, tin);
    lidCoreB.castShadow = true;
    const lidCornerGeo = new THREE.CylinderGeometry(lidR, lidR, lidH, 10);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (cp) {
        const lc = new THREE.Mesh(lidCornerGeo, tinLidTopMat);
        lc.position.set(cp[0] * (lidW / 2 - lidR), lidY, cp[1] * (lidD / 2 - lidR));
        lc.castShadow = true;
        tin.add(lc);
    });

    // Rolled dark-bronze bottom rim seam around lid overhang
    const lidRimY = lidY - lidH / 2;
    const lidRimR = 0.0036;
    const lidRimXGeo = new THREE.CylinderGeometry(lidRimR, lidRimR, lidW + 0.002, 8);
    const lidRimZGeo = new THREE.CylinderGeometry(lidRimR, lidRimR, lidD + 0.002, 8);
    [-1, 1].forEach(function (s) {
        const rx = new THREE.Mesh(lidRimXGeo, tinRimMat);
        rx.rotation.z = Math.PI / 2;
        rx.position.set(0, lidRimY, s * (lidD / 2 + 0.001));
        tin.add(rx);
        const rz = new THREE.Mesh(lidRimZGeo, tinRimMat);
        rz.rotation.x = Math.PI / 2;
        rz.position.set(s * (lidW / 2 + 0.001), lidRimY, 0);
        tin.add(rz);
    });

    // Helper: arched flat rusted metal strap handle (matches DE0791 photos, not cylindrical torus)
    function makeFlatStrapHandle(span, archH, strapW, thick, matStrap, matRivets) {
        const grp = new THREE.Group();
        const half = span / 2;
        const tabLen = 0.011;
        const shape = new THREE.Shape();
        // Outer contour (left tab -> arch up -> right tab)
        shape.moveTo(-half - tabLen, 0);
        shape.lineTo(-half, 0);
        shape.quadraticCurveTo(-half * 0.65, archH, 0, archH);
        shape.quadraticCurveTo(half * 0.65, archH, half, 0);
        shape.lineTo(half + tabLen, 0);
        // Inner contour (right tab top -> under arch -> left tab top)
        shape.lineTo(half + tabLen, thick);
        shape.lineTo(half - thick * 0.4, thick);
        shape.quadraticCurveTo(half * 0.56, archH - thick, 0, archH - thick);
        shape.quadraticCurveTo(-half * 0.56, archH - thick, -half + thick * 0.4, thick);
        shape.lineTo(-half - tabLen, thick);
        shape.closePath();

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: strapW,
            bevelEnabled: true,
            bevelThickness: 0.0005,
            bevelSize: 0.0004,
            bevelSegments: 2,
            curveSegments: 16
        });
        geo.translate(0, 0, -strapW / 2);
        const strap = new THREE.Mesh(geo, matStrap);
        strap.castShadow = true;
        strap.receiveShadow = true;
        grp.add(strap);

        // Rivets on each flat mounting tab
        const rivetGeo = new THREE.CylinderGeometry(0.0022, 0.0024, thick + 0.0026, 8);
        [-1, 1].forEach(function (sx) {
            [-1, 1].forEach(function (sz) {
                const rv = new THREE.Mesh(rivetGeo, matRivets);
                rv.position.set(sx * (half + tabLen * 0.52), thick / 2 + 0.0006, sz * (strapW * 0.30));
                grp.add(rv);
            });
        });
        return grp;
    }

    // Top arched flat rusted strap handle (mounted along Z/X across lid center)
    const topStrap = makeFlatStrapHandle(0.068, 0.028, 0.017, 0.0026, tinRustMat, tinRivetMat);
    topStrap.position.set(0, lidY + lidH / 2 - 0.0004, 0);
    topStrap.rotation.y = Math.PI / 2;
    tin.add(topStrap);

    interactive(tin, "🦴 SMOKEY'S TREAT TIN",
                function () {
                    window.playSfx && window.playSfx('click');
                    if (typeof window.openSmokeyTinModal === 'function') {
                        window.openSmokeyTinModal();
                    }
                }, 0xff5a36);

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
    const mul = hearthIntensity;
    for (let i = 0; i < F.flames.length; i++) {
        const f = F.flames[i], ph = i * 1.7;
        f.scale.y = (0.82 + Math.sin(t * 7.3 + ph) * 0.20 + Math.sin(t * 17 + ph) * 0.07) * (0.65 + mul * 0.38);
        f.scale.x = (0.92 + Math.sin(t * 9.1 + ph) * 0.12) * (0.78 + mul * 0.22);
        f.position.x = (i - 2) * 0.072 + Math.sin(t * 3.1 + ph) * 0.014;
        f.material.opacity = Math.min(0.95, (0.42 + Math.abs(Math.sin(t * 6.1 + ph)) * 0.26) * (0.65 + mul * 0.35));
    }
    for (let i = 0; i < F.embers.length; i++) {
        F.embers[i].material.emissiveIntensity = (1.1 + Math.sin(t * 2.4 + i * 1.3) * 0.75) * mul;
    }
    // light flickers with the flames, cheaply
    F.light.intensity = (2.0 + Math.sin(t * 8.2) * 0.28 + Math.sin(t * 19.3) * 0.12) * mul;
}

// ---------------------------------------------------------------
// RAYCAST PICKING - hover highlight, tooltip, click
// ---------------------------------------------------------------
function setEmissiveBoost(root, on) {
    root.traverse(function (c) {
        if (!c.isMesh || !c.material) return;
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        for (let i = 0; i < mats.length; i++) {
            const m = mats[i];
            if (!m || !m.userData) continue;
            if (on) {
                if (m.userData._base === undefined) m.userData._base = m.emissiveIntensity || 0;
                if (m.emissive) { m.emissiveIntensity = (m.userData._base || 0) + 0.55; }
                if ((!m.emissive || m.userData._base === 0) && m.color) {
                    if (m.userData._col === undefined) m.userData._col = m.color.getHex();
                    m.color.offsetHSL(0, 0, 0.055);
                }
            } else {
                if (m.userData._base !== undefined) m.emissiveIntensity = m.userData._base;
                if (m.userData._col !== undefined && m.color) { m.color.setHex(m.userData._col); m.userData._col = undefined; }
            }
        }
    });
}
function isVisibleInScene(obj) {
    let cur = obj;
    while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
    }
    return true;
}

let cachedCanvasRect = null;
function refreshCanvasRect() {
    if (renderer && renderer.domElement) cachedCanvasRect = renderer.domElement.getBoundingClientRect();
}

function pick(ev) {
    const rect = cachedCanvasRect || (renderer && renderer.domElement.getBoundingClientRect());
    if (!rect || !rect.width || !rect.height) return null;
    const src = ev.touches ? ev.touches[0] : ev;
    pointer.x = ((src.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((src.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(PICKABLE, false);
    for (let i = 0; i < hits.length; i++) {
        if (isVisibleInScene(hits[i].object)) {
            return hits[i].object.userData.pickRoot;
        }
    }
    return null;
}

const pointerState = { down: false, dragged: false, pid: null, x: 0, y: 0, lastX: 0, lastY: 0 };

function onPointerDown(ev) {
    if (!crib3d.ready) return;
    if (ev.target !== renderer.domElement) return;
    if (pointerState.down && pointerState.pid !== null && ev.pointerId !== pointerState.pid) return;
    pointerState.down = true;
    pointerState.pid = ev.pointerId;
    pointerState.dragged = false;
    pointerState.x = ev.clientX;
    pointerState.y = ev.clientY;
    pointerState.lastX = ev.clientX;
    pointerState.lastY = ev.clientY;
    // Dragging while in Drone/Cinematic mode returns to free orbit smoothly
    if (cameraMode === 'drone' || cameraMode === 'cinematic') {
        setCameraMode('orbit');
    }
    renderer.domElement.style.cursor = 'grabbing';
}

function onPointerUp(ev) {
    if (ev && pointerState.pid !== null && ev.pointerId !== pointerState.pid) return;
    pointerState.down = false;
    pointerState.pid = null;
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
}

let lastHoverPickTs = 0;

function onPointerMove(ev) {
    if (!crib3d.ready) return;
    if (pointerState.down) {
        if (pointerState.pid !== null && ev.pointerId !== pointerState.pid) return;
        const dx = ev.clientX - pointerState.x;
        const dy = ev.clientY - pointerState.y;
        // Touch fingers naturally wiggle 8-12px on tap; generous 14px threshold makes tapping 3D props effortless!
        const dragThreshSq = (ev.pointerType === 'touch') ? 196 : 36;
        if (dx * dx + dy * dy > dragThreshSq) {
            pointerState.dragged = true;
            if (hovered) {
                setEmissiveBoost(hovered, false);
                hovered = null;
                window.hideTooltip && window.hideTooltip();
            }
        }
        // In Free Roam mode, click/touch-drag smoothly pans yaw & pitch like a first-person look!
        if (cameraMode === 'freeroam') {
            const stepX = ev.clientX - (pointerState.lastX != null ? pointerState.lastX : ev.clientX);
            const stepY = ev.clientY - (pointerState.lastY != null ? pointerState.lastY : ev.clientY);
            freeRoam.yaw   -= stepX * 0.0052;
            freeRoam.pitch = Math.max(-1.18, Math.min(1.12, freeRoam.pitch - stepY * 0.0046));
            applyFreeRoamCamera();
        } else if (cameraMode === 'train') {
            // Inside the Train Cab, gentle drag lets the conductor glance left/right/down at the room!
            const stepX = ev.clientX - (pointerState.lastX != null ? pointerState.lastX : ev.clientX);
            const stepY = ev.clientY - (pointerState.lastY != null ? pointerState.lastY : ev.clientY);
            trainLookYaw   = Math.max(-1.25, Math.min(1.25, trainLookYaw - stepX * 0.0045));
            trainLookPitch = Math.max(-0.85, Math.min(0.45, trainLookPitch - stepY * 0.0040));
        }
        pointerState.lastX = ev.clientX;
        pointerState.lastY = ev.clientY;
        return;
    }
    // Never stick hover tooltips on touchscreens
    if (ev.pointerType === 'touch') return;
    // Skip 3D raycasting when pointer is over an open UI window/HUD
    if (ev.target !== renderer.domElement) {
        if (hovered) {
            setEmissiveBoost(hovered, false);
            hovered = null;
            window.hideTooltip && window.hideTooltip();
        }
        return;
    }
    if (hovered && window.moveTooltip) window.moveTooltip(ev);
    // Never stall smooth 360° spin / auto-tour / drag with hover raycasting
    if (camMoving || (controls && controls.autoRotate)) return;
    // Throttle raycasts to ~30Hz so high-polling mice never stall frames
    const now = performance.now();
    if (now - lastHoverPickTs < 34) return;
    lastHoverPickTs = now;

    const root = pick(ev);
    if (root === hovered) return;
    if (hovered) { setEmissiveBoost(hovered, false); window.hideTooltip && window.hideTooltip(); }
    hovered = root;
    if (hovered) {
        setEmissiveBoost(hovered, true);
        renderer.domElement.style.cursor = 'pointer';
        window.showTooltip && window.showTooltip(ev, hovered.userData.tooltip || '[ CLICK TO OPEN ]');
    } else {
        renderer.domElement.style.cursor = 'grab';
    }
}

function onClick(ev) {
    if (!crib3d.ready) return;
    if (pointerState.dragged) {
        pointerState.dragged = false;
        return;
    }
    const root = pick(ev);
    if (!root || !root.userData.action) return;
    root.userData.action();
}

// Objects that must never be cropped by the cover framing.
const PROTECTED = ['arcade', 'monitorMain', 'monitorSide', 'pcTower', 'keyboard',
                   'habitat', 'pod', 'server', 'ArmChair_01', 'printer', 'fridge',
                   // front row - these sit nearest the camera and were being
                   // clipped by the bottom edge of the frame
                   'boombox', 'Television_01', 'feeder'];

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
        ROOM_FOCUS.set(c.x + 0.55, Math.max(0.9, c.y), c.z + 0.55);
    } else {
        ROOM_FOCUS.set(centre.x + 0.55, centre.y * 0.92, centre.z + 0.55);
    }

    const coreCorners = boxCorners(core);
    const place = function (d) {
        camera.position.copy(ROOM_FOCUS).addScaledVector(VIEW_DIR, d);
        camera.near = 0.15;
        camera.far = Math.max(120, d + radius * 6 + 40);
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

    dist *= 1.15;
    place(dist);
    fittedDistance = dist;
    if (controls) {
        controls.minDistance = 2.2;
        controls.maxDistance = Math.max(24, dist * 1.85);
        controls.target.copy(ROOM_FOCUS);
        controls.update();
    }
    heroAzimuth = Math.atan2(VIEW_DIR.x, VIEW_DIR.z);
    syncCameraHud(true);
}

// ---------------------------------------------------------------
// 360° ORBIT, ZOOM, CUTAWAY WALLS & CAMERA PRESETS
// ---------------------------------------------------------------
let heroAzimuth = Math.atan2(VIEW_DIR.x, VIEW_DIR.z);
let activePreset = 'room';
let camAnim = null;
const _offset = new THREE.Vector3();
const _sph = new THREE.Spherical();
const _tmpTarget = new THREE.Vector3();
let lastHudSync = 0;

function cancelCameraAnim() {
    camAnim = null;
}

function currentSpherical() {
    _offset.copy(camera.position).sub(controls.target);
    return new THREE.Spherical().setFromVector3(_offset);
}

function clampDistance(d) {
    const lo = controls ? controls.minDistance : 2.2;
    const hi = controls ? controls.maxDistance : 28;
    return Math.max(lo, Math.min(hi, d));
}

function startCameraAnim({ target, radius, phi, theta, duration = 0.55, preset = null }) {
    if (!camera || !controls) return;
    const cur = currentSpherical();
    const toTarget = (target ? target.clone() : controls.target.clone());
    const toRadius = clampDistance(radius != null ? radius : cur.radius);
    const toPhi = Math.max(controls.minPolarAngle, Math.min(controls.maxPolarAngle, phi != null ? phi : cur.phi));
    let toTheta = theta != null ? theta : cur.theta;
    // Take the shortest angular path unless an explicit multi-step delta was requested.
    if (theta != null && Math.abs(toTheta - cur.theta) > Math.PI) {
        let diff = ((toTheta - cur.theta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        toTheta = cur.theta + diff;
    }
    camAnim = {
        t: 0,
        duration: Math.max(0.08, duration),
        fromTarget: controls.target.clone(),
        toTarget: toTarget,
        fromR: cur.radius, toR: toRadius,
        fromPhi: cur.phi,  toPhi: toPhi,
        fromTheta: cur.theta, toTheta: toTheta
    };
    if (preset !== null) {
        activePreset = preset;
        updatePresetButtons();
    }
}

function stepCameraAnim(dt) {
    if (!camAnim || !camera || !controls) return;
    camAnim.t += dt;
    const raw = Math.min(1, camAnim.t / camAnim.duration);
    const s = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    _tmpTarget.lerpVectors(camAnim.fromTarget, camAnim.toTarget, s);
    controls.target.copy(_tmpTarget);
    _sph.set(
        camAnim.fromR + (camAnim.toR - camAnim.fromR) * s,
        camAnim.fromPhi + (camAnim.toPhi - camAnim.fromPhi) * s,
        camAnim.fromTheta + (camAnim.toTheta - camAnim.fromTheta) * s
    );
    _offset.setFromSpherical(_sph);
    camera.position.copy(controls.target).add(_offset);
    camera.lookAt(controls.target);
    if (raw >= 1) camAnim = null;
}

function clampPanBounds() {
    if (!controls) return;
    const t = controls.target;
    const ox = t.x, oy = t.y, oz = t.z;
    t.x = Math.max(-3.5, Math.min(5.2, t.x));
    t.y = Math.max(0.35, Math.min(3.0, t.y));
    t.z = Math.max(-3.5, Math.min(5.0, t.z));
    if (t.x !== ox || t.y !== oy || t.z !== oz) {
        camera.position.x += (t.x - ox);
        camera.position.y += (t.y - oy);
        camera.position.z += (t.z - oz);
    }
}

function updateWallCutaway() {
    if (!camera || !scene) return;
    const hideBack = camera.position.z < (-ROOM.d / 2 + 0.05);
    const hideLeft = camera.position.x < (-ROOM.w / 2 + 0.05);

    if (hideBack !== cutaway.backHidden) {
        cutaway.backHidden = hideBack;
        for (let i = 0; i < cutaway.backShell.length; i++) {
            cutaway.backShell[i].visible = !hideBack;
        }
        for (let i = 0; i < BACK_WALL_MOUNTS.length; i++) {
            const obj = scene.getObjectByName(BACK_WALL_MOUNTS[i]);
            if (obj) obj.visible = !hideBack;
        }
    }
    if (hideLeft !== cutaway.leftHidden) {
        cutaway.leftHidden = hideLeft;
        for (let i = 0; i < cutaway.leftShell.length; i++) {
            cutaway.leftShell[i].visible = !hideLeft;
        }
        for (let i = 0; i < LEFT_WALL_MOUNTS.length; i++) {
            const obj = scene.getObjectByName(LEFT_WALL_MOUNTS[i]);
            if (obj) obj.visible = !hideLeft;
        }
    }
}

function getZoomPercent() {
    if (!camera || !controls || !fittedDistance) return 100;
    const dist = camera.position.distanceTo(controls.target);
    return Math.round((fittedDistance / Math.max(0.5, dist)) * 100);
}

function getOrbitDegrees() {
    if (!camera || !controls) return 0;
    const cur = currentSpherical();
    let deg = Math.round(((cur.theta - heroAzimuth) * 180) / Math.PI);
    deg = ((deg % 360) + 360) % 360;
    return deg;
}

function updatePresetButtons() {
    document.querySelectorAll('[data-cam-preset]').forEach(function (btn) {
        const on = btn.dataset.camPreset === activePreset;
        btn.classList.toggle('cam-preset-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
}

function syncAuto360Buttons() {
    const on = !!(controls && controls.autoRotate);
    document.querySelectorAll('[data-cam-auto360]').forEach(function (btn) {
        btn.classList.toggle('cam-auto-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        const label = btn.querySelector('.cam-auto-label');
        if (label) label.textContent = on ? '360° ON' : '360° TOUR';
    });
}

const hudDomCache = { init: false, zoomLabel: null, slider: null, angleLabel: null, needle: null, lastPct: -1, lastDeg: -1 };

function syncCameraHud(force) {
    const now = performance.now();
    if (!force && now - lastHudSync < 75) return;
    lastHudSync = now;
    const pct = getZoomPercent();
    const deg = getOrbitDegrees();
    if (!force && pct === hudDomCache.lastPct && deg === hudDomCache.lastDeg) return;
    hudDomCache.lastPct = pct;
    hudDomCache.lastDeg = deg;

    if (!hudDomCache.init) {
        hudDomCache.zoomLabel  = document.getElementById('camZoomLabel');
        hudDomCache.slider     = document.getElementById('camZoomSlider');
        hudDomCache.angleLabel = document.getElementById('camAngleLabel');
        hudDomCache.needle     = document.getElementById('camCompassNeedle');
        hudDomCache.init = true;
    }
    if (hudDomCache.zoomLabel) hudDomCache.zoomLabel.textContent = pct + '%';
    if (hudDomCache.slider && document.activeElement !== hudDomCache.slider) {
        hudDomCache.slider.value = String(Math.max(Number(hudDomCache.slider.min || 55), Math.min(Number(hudDomCache.slider.max || 350), pct)));
    }
    if (hudDomCache.angleLabel) hudDomCache.angleLabel.textContent = deg + '°';
    if (hudDomCache.needle) hudDomCache.needle.style.transform = 'rotate(' + deg + 'deg)';
}

export function zoomCamera(direction) {
    if (!camera || !controls) return;
    const cur = camAnim ? camAnim.toR : currentSpherical().radius;
    const factor = direction > 0 ? 0.78 : 1.28;
    const nextR = clampDistance(cur * factor);
    startCameraAnim({ radius: nextR, duration: 0.32 });
    window.playSfx && window.playSfx('click');
}

export function setZoomPercent(pct) {
    if (!camera || !controls || !fittedDistance) return;
    cancelCameraAnim();
    const p = Math.max(50, Math.min(450, Number(pct) || 100));
    const cur = currentSpherical();
    cur.radius = clampDistance((fittedDistance * 100) / p);
    _offset.setFromSpherical(cur);
    camera.position.copy(controls.target).add(_offset);
    controls.update();
    syncCameraHud(true);
}

export function orbitCameraBy(deg) {
    if (!camera || !controls) return;
    const baseTheta = camAnim ? camAnim.toTheta : currentSpherical().theta;
    const rad = (Number(deg) || 0) * (Math.PI / 180);
    // Keep exact delta without shortest-path wrap clamping
    const cur = currentSpherical();
    camAnim = {
        t: 0,
        duration: 0.45,
        fromTarget: controls.target.clone(),
        toTarget: controls.target.clone(),
        fromR: cur.radius,
        toR: camAnim ? camAnim.toR : cur.radius,
        fromPhi: cur.phi,
        toPhi: camAnim ? camAnim.toPhi : cur.phi,
        fromTheta: cur.theta,
        toTheta: baseTheta + rad
    };
    activePreset = '';
    updatePresetButtons();
    window.playSfx && window.playSfx('click');
}

export function toggleAuto360(force) {
    if (!controls) return false;
    cancelCameraAnim();
    const next = (typeof force === 'boolean') ? force : !controls.autoRotate;
    if (next && cameraMode !== 'orbit') {
        // Exit Free Roam / Train / Drone / Cinematic first so OrbitControls actually spins!
        setCameraMode('orbit');
    }
    controls.enabled = true;
    controls.autoRotate = next;
    if (next && hovered) {
        setEmissiveBoost(hovered, false);
        hovered = null;
        window.hideTooltip && window.hideTooltip();
        renderer && (renderer.domElement.style.cursor = 'grab');
    }
    syncAuto360Buttons();
    syncCameraHud(true);
    window.playSfx && window.playSfx('click');
    if (window.cribFeedback) {
        window.cribFeedback(controls.autoRotate
            ? '360° Auto-Tour ON — drag or scroll anytime, click again to pause!'
            : '360° Auto-Tour paused — drag to orbit freely.');
    }
    return controls.autoRotate;
}

// ---------------------------------------------------------------
// ENHANCED VIEWING MODES: FREE ROAM, FIRST-PERSON TRAIN CAB, DRONE CAM, CINEMATIC
// ---------------------------------------------------------------
let cameraMode = 'orbit'; // 'orbit' | 'freeroam' | 'train' | 'drone' | 'cinematic'
let trainLookYaw = 0, trainLookPitch = -0.06;
const freeRoam = {
    pos: new THREE.Vector3(0.45, 1.56, 4.55),
    yaw: 0.14,
    pitch: -0.10,
    keys: { w: false, a: false, s: false, d: false, up: false, down: false, shift: false },
    pad:  { fwd: 0, strafe: 0, vert: 0, turn: 0 },
    lookDir: new THREE.Vector3(),
    fwdVec: new THREE.Vector3(),
    rightVec: new THREE.Vector3()
};
const _dynPos = new THREE.Vector3();
const _dynDir = new THREE.Vector3();
const _dynTarget = new THREE.Vector3();
let cinePhase = 0;

function applyFreeRoamCamera() {
    if (!camera || !controls) return;
    const cp = Math.cos(freeRoam.pitch);
    freeRoam.lookDir.set(
        -Math.sin(freeRoam.yaw) * cp,
        Math.sin(freeRoam.pitch),
        -Math.cos(freeRoam.yaw) * cp
    ).normalize();
    camera.position.copy(freeRoam.pos);
    controls.target.copy(freeRoam.pos).addScaledVector(freeRoam.lookDir, 2.0);
    camera.lookAt(controls.target);
}

function stepFreeRoam(dt) {
    const k = freeRoam.keys, p = freeRoam.pad;
    const fwdInput    = (k.w ? 1 : 0) - (k.s ? 1 : 0) + p.fwd;
    const strafeInput = (k.d ? 1 : 0) - (k.a ? 1 : 0) + p.strafe;
    const vertInput   = (k.up ? 1 : 0) - (k.down ? 1 : 0) + p.vert;
    if (p.turn) freeRoam.yaw -= p.turn * dt * 1.75;

    const speed = (k.shift ? 4.4 : 2.55) * dt;
    if (fwdInput || strafeInput || vertInput) {
        freeRoam.fwdVec.set(-Math.sin(freeRoam.yaw), 0, -Math.cos(freeRoam.yaw)).normalize();
        freeRoam.rightVec.set(Math.cos(freeRoam.yaw), 0, -Math.sin(freeRoam.yaw)).normalize();
        freeRoam.pos.addScaledVector(freeRoam.fwdVec, fwdInput * speed);
        freeRoam.pos.addScaledVector(freeRoam.rightVec, strafeInput * speed);
        freeRoam.pos.y += vertInput * speed * 0.72;
        // Keep the player comfortably inside the Digital Crib room boundaries
        freeRoam.pos.x = Math.max(-3.45, Math.min(7.55, freeRoam.pos.x));
        freeRoam.pos.z = Math.max(-3.45, Math.min(7.55, freeRoam.pos.z));
        freeRoam.pos.y = Math.max(0.52,  Math.min(2.95, freeRoam.pos.y));
    }
    applyFreeRoamCamera();
}

function stepDynamicCamera(t, dt) {
    if (cameraMode === 'train' && trainLoco && trackPath) {
        // True First-Person Train Conductor Cab View right at the nose of the locomotive!
        const uNow = (trainU + 1) % 1;
        const uAhead = (trainU + 0.045) % 1;
        const pNow = trackPath.getPointAt(uNow, _dynPos);
        const tan = trackPath.getTangentAt(uNow, _dynDir).normalize();
        const pAhead = trackPath.getPointAt(uAhead, _dynTarget);

        // Eye sits right in front of the locomotive cab window, completely clear of outside hanger bars!
        const cabEye = new THREE.Vector3(
            pNow.x + tan.x * 0.34,
            TRACK.y + 0.30,
            pNow.z + tan.z * 0.34
        );
        const baseYaw = Math.atan2(pAhead.x - pNow.x, pAhead.z - pNow.z);
        const yaw = baseYaw + trainLookYaw;
        const cp = Math.cos(trainLookPitch);
        const lookAtPt = new THREE.Vector3(
            cabEye.x + Math.sin(yaw) * cp * 3.0,
            cabEye.y + Math.sin(trainLookPitch) * 3.0,
            cabEye.z + Math.cos(yaw) * cp * 3.0
        );
        camera.position.lerp(cabEye, Math.min(1, dt * 14));
        controls.target.lerp(lookAtPt, Math.min(1, dt * 10));
        camera.lookAt(controls.target);
    } else if (cameraMode === 'drone' && droneGroup) {
        droneGroup.getWorldPosition(_dynPos);
        // Ride cleanly behind the hovering security drone looking into the heart of the room!
        const toCenter = new THREE.Vector3(0.55 - _dynPos.x, -0.35, 0.75 - _dynPos.z).normalize();
        const desired = _dynPos.clone().addScaledVector(toCenter, -1.45).add(new THREE.Vector3(0, 0.35, 0));
        _dynTarget.set(0.55, 0.85, 0.75);
        camera.position.lerp(desired, Math.min(1, dt * 5.0));
        controls.target.lerp(_dynTarget, Math.min(1, dt * 5.0));
        camera.lookAt(controls.target);
    } else if (cameraMode === 'cinematic') {
        // Silky slow cinematic sweep around the whole loft's highlights!
        cinePhase += dt * 0.22;
        const r = 6.2 + Math.sin(cinePhase * 0.7) * 2.1;
        const h = 2.15 + Math.sin(cinePhase * 1.1) * 1.15;
        const desired = new THREE.Vector3(
            0.55 + Math.cos(cinePhase) * r,
            h,
            0.75 + Math.sin(cinePhase) * r
        );
        _dynTarget.set(
            0.35 + Math.sin(cinePhase * 0.6) * 1.35,
            0.95 + Math.cos(cinePhase * 0.9) * 0.22,
            0.40 + Math.cos(cinePhase * 0.5) * 1.45
        );
        camera.position.lerp(desired, Math.min(1, dt * 2.6));
        controls.target.lerp(_dynTarget, Math.min(1, dt * 2.6));
        camera.lookAt(controls.target);
    }
}

function syncCameraModeHud() {
    const isRoam = cameraMode === 'freeroam';
    const isTrain = cameraMode === 'train';
    document.querySelectorAll('[data-cam-freeroam]').forEach(function (btn) {
        btn.classList.toggle('cam-roam-active', isRoam);
        btn.setAttribute('aria-pressed', isRoam ? 'true' : 'false');
    });
    const hud = document.getElementById('freeRoamHud');
    if (hud) hud.classList.toggle('hidden', !isRoam);
    const trainHud = document.getElementById('trainCamHud');
    if (trainHud) trainHud.classList.toggle('hidden', !isTrain);
    const camHud = document.getElementById('cameraHud');
    if (camHud) camHud.classList.toggle('hidden', isRoam || isTrain);
    if (isTrain) syncTrainCabHud();
    const modeTag = document.getElementById('camModeBadge');
    if (modeTag) {
        const LABELS = {
            freeroam:  '🚶 FREE ROAM',
            train:     '🚂 TRAIN CAB',
            drone:     '🚁 DRONE CAM',
            cinematic: '🎬 CINEMATIC'
        };
        if (LABELS[cameraMode]) {
            modeTag.textContent = LABELS[cameraMode];
            modeTag.classList.remove('hidden');
        } else {
            modeTag.classList.add('hidden');
        }
    }
}

export function setCameraMode(mode) {
    if (!camera || !controls) return;
    cancelCameraAnim();
    if (controls.autoRotate && mode !== 'orbit') {
        controls.autoRotate = false;
        syncAuto360Buttons();
    }
    cameraMode = mode || 'orbit';
    if (cameraMode === 'freeroam') {
        controls.enabled = false;
        freeRoam.pos.set(0.45, 1.56, 4.55);
        freeRoam.yaw = 0.14;
        freeRoam.pitch = -0.10;
        activePreset = 'freeroam';
        applyFreeRoamCamera();
        window.cribFeedback && window.cribFeedback('🚶 Free Roam active! WASD/Arrows to walk • Drag to look • Q/E height • ESC to exit');
    } else if (cameraMode === 'train') {
        controls.enabled = false;
        activePreset = 'train';
        trainLookYaw = 0;
        trainLookPitch = -0.06;
        if (!trainRunning || trainSpeedMode === 'stop') {
            trainRunning = true;
            trainSpeedMode = 'cruise';
        }
        window.cribFeedback && window.cribFeedback('🚂 First-Person Train Cab! Use Whistle, Speed Up & Brake — Drag to glance around!');
    } else if (cameraMode === 'drone' || cameraMode === 'cinematic') {
        controls.enabled = false;
        activePreset = cameraMode;
        const msg = cameraMode === 'drone'
            ? '🚁 Drone Cam active — patrolling with the Cyber Security Drone! Drag or click RESET to exit.'
            : '🎬 Cinematic Flythrough active — sit back & enjoy the tour! Drag or click RESET to exit.';
        window.cribFeedback && window.cribFeedback(msg);
    } else {
        controls.enabled = true;
        freeRoam.pad.fwd = freeRoam.pad.strafe = freeRoam.pad.vert = freeRoam.pad.turn = 0;
        controls.update();
    }
    updatePresetButtons();
    syncCameraModeHud();
    // Close views popover if open
    const menu = document.getElementById('camViewsPopover');
    if (menu) menu.classList.add('hidden');
}

export function toggleFreeRoam(force) {
    const next = (typeof force === 'boolean') ? force : (cameraMode !== 'freeroam');
    window.playSfx && window.playSfx('click');
    if (next) {
        setCameraMode('freeroam');
    } else {
        setCameraMode('orbit');
        resetCamera();
    }
    return cameraMode === 'freeroam';
}

// Keyboard listener for Free Roam WASD / Arrows / Q / E / ESC (ignored while typing in inputs!)
(function bindFreeRoamKeys() {
    function isTypingTarget(el) {
        if (!el) return false;
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    }
    function setKey(code, down) {
        if (code === 'KeyW' || code === 'ArrowUp')    freeRoam.keys.w = down;
        if (code === 'KeyS' || code === 'ArrowDown')  freeRoam.keys.s = down;
        if (code === 'KeyA' || code === 'ArrowLeft')  freeRoam.keys.a = down;
        if (code === 'KeyD' || code === 'ArrowRight') freeRoam.keys.d = down;
        if (code === 'KeyE' || code === 'Space')      freeRoam.keys.up = down;
        if (code === 'KeyQ' || code === 'KeyC')       freeRoam.keys.down = down;
        if (code === 'ShiftLeft' || code === 'ShiftRight') freeRoam.keys.shift = down;
    }
    window.addEventListener('keydown', function (ev) {
        if (ev.code === 'Escape' && cameraMode === 'train') {
            setCameraMode('orbit');
            resetCamera();
            return;
        }
        if (cameraMode !== 'freeroam') return;
        if (isTypingTarget(ev.target)) return;
        if (ev.code === 'Escape') {
            toggleFreeRoam(false);
            return;
        }
        if (/^(Key[WASDQC E]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/.test(ev.code) || ev.code === 'KeyE') {
            setKey(ev.code, true);
            if (ev.code.startsWith('Arrow') || ev.code === 'Space') ev.preventDefault();
        }
    });
    window.addEventListener('keyup', function (ev) {
        setKey(ev.code, false);
    });
    window.addEventListener('blur', function () {
        Object.keys(freeRoam.keys).forEach(k => { freeRoam.keys[k] = false; });
        freeRoam.pad.fwd = freeRoam.pad.strafe = freeRoam.pad.vert = freeRoam.pad.turn = 0;
    });

    // Wire smooth multi-touch Virtual Thumbstick inside #freeRoamHud (left thumb walks while right thumb looks!)
    function wireFreeRoamJoy() {
        const joy = document.getElementById('freeRoamJoy');
        const nub = document.getElementById('freeRoamJoyNub');
        if (!joy || !nub || joy._wired) return;
        joy._wired = true;
        let active = false, pid = null;
        const reset = () => {
            active = false; pid = null;
            freeRoam.pad.fwd = 0; freeRoam.pad.strafe = 0;
            nub.style.transform = 'translate(-50%,-50%)';
        };
        const move = (cx, cy) => {
            const rc = joy.getBoundingClientRect();
            const mx = rc.left + rc.width / 2, my = rc.top + rc.height / 2;
            const maxR = rc.width * 0.36;
            let dx = cx - mx, dy = cy - my;
            const d = Math.hypot(dx, dy);
            if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
            nub.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px),calc(-50% + ' + dy.toFixed(1) + 'px))';
            freeRoam.pad.strafe = Math.abs(dx) > 5 ? (dx / maxR) : 0;
            freeRoam.pad.fwd    = Math.abs(dy) > 5 ? (-dy / maxR) : 0;
        };
        joy.addEventListener('pointerdown', (e) => {
            e.preventDefault(); e.stopPropagation();
            active = true; pid = e.pointerId;
            joy.setPointerCapture && joy.setPointerCapture(e.pointerId);
            move(e.clientX, e.clientY);
        });
        joy.addEventListener('pointermove', (e) => {
            if (!active || (pid !== null && e.pointerId !== pid)) return;
            e.preventDefault(); e.stopPropagation();
            move(e.clientX, e.clientY);
        });
        joy.addEventListener('pointerup', reset);
        joy.addEventListener('pointercancel', reset);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireFreeRoamJoy);
    else wireFreeRoamJoy();
})();

export function focusCameraView(preset) {
    if (!camera || !controls) return;
    const menu = document.getElementById('camViewsPopover');
    if (menu) menu.classList.add('hidden');
    if (preset === 'freeroam' || preset === 'train' || preset === 'drone' || preset === 'cinematic') {
        window.playSfx && window.playSfx('click');
        setCameraMode(preset);
        return;
    }
    if (cameraMode !== 'orbit') setCameraMode('orbit');
    if (preset === 'room') {
        resetCamera();
        return;
    }
    const PRESETS = {
        critter:    { target: new THREE.Vector3(0.55, 0.68, 0.75),  radius: 3.1,  phi: 1.15, theta: heroAzimuth + 0.08 },
        crittereye: { target: new THREE.Vector3(0.55, 0.60, 0.75),  radius: 2.05, phi: 1.46, theta: heroAzimuth + 0.28 },
        pc:         { target: new THREE.Vector3(-1.65, 1.15, -2.70), radius: 4.2, phi: 1.16, theta: heroAzimuth - 0.25 },
        netrack:    { target: new THREE.Vector3(-2.60, 1.35, -2.85), radius: 3.2, phi: 1.24, theta: heroAzimuth + 0.42 },
        tv:         { target: new THREE.Vector3(3.15, 0.75, 1.25),  radius: 3.1,  phi: 1.22, theta: heroAzimuth - 0.85 },
        solder:     { target: new THREE.Vector3(-0.65, 0.90, 3.35), radius: 3.4,  phi: 1.18, theta: heroAzimuth + 0.14 },
        merch:      { target: new THREE.Vector3(3.45, 0.92, 4.95),  radius: 3.4,  phi: 1.18, theta: heroAzimuth + 0.02 },
        lounge:     { target: new THREE.Vector3(5.60, 1.05, 0.55),  radius: 6.4,  phi: 1.10, theta: heroAzimuth + 0.16 },
        isometric:  { target: ROOM_FOCUS.clone(),                   radius: Math.max(15.0, fittedDistance * 1.12), phi: 0.92, theta: Math.PI / 4 },
        top:        { target: ROOM_FOCUS.clone(),                   radius: Math.max(12.2, fittedDistance * 0.96), phi: 0.22, theta: heroAzimuth }
    };
    const p = PRESETS[preset];
    if (!p) return;
    startCameraAnim({
        target: p.target,
        radius: p.radius,
        phi: p.phi,
        theta: p.theta,
        duration: 0.65,
        preset: preset
    });
    window.playSfx && window.playSfx('click');
}

export function resetCamera() {
    if (!camera || !controls) {
        fitCameraToRoom();
        return;
    }
    if (cameraMode !== 'orbit') setCameraMode('orbit');
    if (controls.autoRotate) {
        controls.autoRotate = false;
        syncAuto360Buttons();
    }
    const heroSph = new THREE.Spherical().setFromVector3(
        VIEW_DIR.clone().multiplyScalar(fittedDistance)
    );
    startCameraAnim({
        target: ROOM_FOCUS.clone(),
        radius: heroSph.radius,
        phi: heroSph.phi,
        theta: heroSph.theta,
        duration: 0.6,
        preset: 'room'
    });
    window.playSfx && window.playSfx('click');
}


// ---------------------------------------------------------------
// ANIMATION LOOP
// ---------------------------------------------------------------
// Compact 5x3 pixel bitmap font for the live 3D LED wall ticker (28x5 matrix)
const LED_FONT_5X3 = {
    ' ': ['000','000','000','000','000'],
    'A': ['010','101','111','101','101'],
    'B': ['110','101','110','101','110'],
    'C': ['011','100','100','100','011'],
    'D': ['110','101','101','101','110'],
    'E': ['111','100','110','100','111'],
    'F': ['111','100','110','100','100'],
    'G': ['011','100','101','101','011'],
    'H': ['101','101','111','101','101'],
    'I': ['111','010','010','010','111'],
    'J': ['001','001','001','101','010'],
    'K': ['101','101','110','101','101'],
    'L': ['100','100','100','100','111'],
    'M': ['101','111','111','101','101'],
    'N': ['111','101','101','101','101'],
    'O': ['010','101','101','101','010'],
    'P': ['110','101','110','100','100'],
    'Q': ['010','101','101','011','001'],
    'R': ['110','101','110','101','101'],
    'S': ['011','100','010','001','110'],
    'T': ['111','010','010','010','010'],
    'U': ['101','101','101','101','111'],
    'V': ['101','101','101','101','010'],
    'W': ['101','101','111','111','101'],
    'X': ['101','101','010','101','101'],
    'Y': ['101','101','010','010','010'],
    'Z': ['111','001','010','100','111'],
    '0': ['111','101','101','101','111'],
    '1': ['010','110','010','010','111'],
    '2': ['110','001','010','100','111'],
    '3': ['110','001','010','001','110'],
    '4': ['101','101','111','001','001'],
    '5': ['111','100','110','001','110'],
    '6': ['011','100','111','101','111'],
    '7': ['111','001','010','010','010'],
    '8': ['111','101','111','101','111'],
    '9': ['111','101','111','001','110'],
    '!': ['010','010','010','000','010'],
    ':': ['000','010','000','010','000'],
    '.': ['000','000','000','000','010'],
    '-': ['000','000','111','000','000'],
    '+': ['000','010','111','010','000'],
    '?': ['110','001','010','000','010'],
    '/': ['001','001','010','100','100'],
    '#': ['101','111','101','111','101'],
    '*': ['101','010','111','010','101'],
    '_': ['000','000','000','000','111']
};
let ledTickerCols = [];
let tickerPhase = 0;

function rebuildLedTickerColumns(msg) {
    const clean = String(msg || 'CYBERCRITTERS SECURE YOUR PAW!').toUpperCase().replace(/[^A-Z0-9 !:.\-+?/#*_]/g, ' ').trim() || 'CYBERCRITTERS';
    const padded = clean + '   ';
    const cols = [];
    for (let i = 0; i < padded.length; i++) {
        const glyph = LED_FONT_5X3[padded[i]] || LED_FONT_5X3[' '];
        for (let cx = 0; cx < 3; cx++) {
            let mask = 0;
            for (let r = 0; r < 5; r++) {
                if (glyph[r][cx] === '1') mask |= (1 << r);
            }
            cols.push(mask);
        }
        cols.push(0);
    }
    ledTickerCols = cols;
    const ledObj = crib3d.objects.get('ledTicker');
    if (ledObj && ledObj.userData) {
        ledObj.userData.tooltip = '📟 LED MATRIX // ' + clean;
    }
}
rebuildLedTickerColumns(ledTickerText);

function animate() {
    let lastShadowTs = 0;
    let lastRgbTs = 0;
    let lastBgFrameTs = 0;
    let lastTickerStep = -1;
    let pcOverlay = null;
    let arcadeOverlay = null;
    let clawOverlay = null;
    let floatGameEls = null;

    let lastCamPx = 0, lastCamPy = 0, lastCamPz = 0, lastCamQx = 0, lastCamQy = 0, lastCamQz = 0;
    let lastAnimErrAt = 0;
    renderer.setAnimationLoop(function () {
        try {
        // Pause completely when the browser tab is hidden (0% background GPU/CPU!)
        if (document.hidden || webglContextLost) {
            clock.getDelta();
            return;
        }
        const now = performance.now();
        if (!pcOverlay || !pcOverlay.isConnected) pcOverlay = document.getElementById('cyber-pc');
        if (!arcadeOverlay || !arcadeOverlay.isConnected) arcadeOverlay = document.getElementById('cyber-arcade');
        if (!clawOverlay || !clawOverlay.isConnected) clawOverlay = document.getElementById('win-claw');
        // Fullscreen / opaque games & apps: pause 3D room rendering completely (0% background GPU!)
        const fullOccluded = document.body.classList.contains('a3d-open') ||
                             (!!pcOverlay && !pcOverlay.classList.contains('hidden')) ||
                             (!!arcadeOverlay && arcadeOverlay.classList.contains('on')) ||
                             (!!clawOverlay && !clawOverlay.classList.contains('hidden'));
        if (fullOccluded) {
            clock.getDelta();
            return;
        }
        // Floating game windows: keep room visibly alive at ~10 FPS so CPU/GPU goes to the game!
        if (!floatGameEls) {
            floatGameEls = {
                ids: ['win-cybergp', 'win-solder', 'win-cinema-td', 'win-smash', 'win-agility', 'win-printer'],
                els: []
            };
        }
        let floatGameOpen = false;
        for (let fi = 0; fi < floatGameEls.ids.length; fi++) {
            let fe = floatGameEls.els[fi];
            if (!fe || !fe.isConnected) {
                fe = document.getElementById(floatGameEls.ids[fi]);
                floatGameEls.els[fi] = fe;
            }
            if (fe && !fe.classList.contains('hidden')) { floatGameOpen = true; break; }
        }
        if (floatGameOpen && (now - lastBgFrameTs < 100)) return;
        lastBgFrameTs = now;

        const dt = Math.min(clock.getDelta(), 0.1);
        const t = clock.getElapsedTime();
        if (spaceDomeMesh) {
            spaceDomeMesh.position.copy(camera.position);
            spaceDomeMesh.rotation.y += dt * 0.0042;
        }
        if (spaceAuroraVeil) {
            spaceAuroraVeil.position.copy(camera.position);
            spaceAuroraVeil.rotation.y -= dt * 0.0085;
            spaceAuroraVeil.rotation.x = 0.28 + Math.sin(t * 0.16) * 0.06;
            spaceAuroraVeil.material.opacity = 0.34 + Math.sin(t * 0.28) * 0.09;
        }
        if (spaceStarfield) {
            spaceStarfield.position.copy(camera.position);
            spaceStarfield.rotation.y += dt * 0.012;
            spaceStarfield.rotation.x = Math.sin(t * 0.09) * 0.03;
            spaceStarfield.material.opacity = 0.86 + Math.sin(t * 1.1) * 0.10;
        }
        if (spaceTwinkleStars) {
            spaceTwinkleStars.position.copy(camera.position);
            spaceTwinkleStars.rotation.y -= dt * 0.006;
            spaceTwinkleStars.rotation.z = Math.sin(t * 0.12) * 0.02;
            spaceTwinkleStars.material.opacity = 0.72 + Math.sin(t * 2.6) * 0.24;
        }
        if (spaceDiamondStars) {
            spaceDiamondStars.position.copy(camera.position);
            spaceDiamondStars.rotation.y += dt * 0.004;
            spaceDiamondStars.material.opacity = 0.70 + Math.sin(t * 3.4 + 1.1) * 0.26;
        }
        if (spaceNebulaClouds.length) {
            for (let ci = 0; ci < spaceNebulaClouds.length; ci++) {
                const nc = spaceNebulaClouds[ci];
                nc.mat.opacity = nc.baseOp * (0.78 + Math.sin(t * 1.4 + nc.phase) * 0.26);
            }
        }

        if (cameraMode === 'freeroam') {
            stepFreeRoam(dt);
        } else if (cameraMode === 'train' || cameraMode === 'drone' || cameraMode === 'cinematic') {
            stepDynamicCamera(t, dt);
        } else if (camAnim) {
            stepCameraAnim(dt);
        } else {
            if (controls.autoRotate && !pointerState.down) {
                // Smoothly center orbit focus on ROOM_FOCUS during 360° Auto-Tour
                controls.target.lerp(ROOM_FOCUS, Math.min(1, dt * 1.6));
            }
            controls.update();
            clampPanBounds();
        }
        updateWallCutaway();
        syncCameraHud(false);

        // Fans, rotors and anything else that spins
        for (let i = 0; i < spinners.length; i++) {
            const s = spinners[i];
            const rate = s.drone ? s.speed * droneThrottle : s.speed;
            s.mesh.rotation[s.axis] += rate * dt;
        }

        // Pause non-essential RGB/keycap uniform churn during active 360° spin for pure silky FPS
        if (!camMoving && (now - lastRgbTs >= 66)) {
            lastRgbTs = now;
            const RB = rgbConfig.brightness, RM = rgbConfig.mode;
            const hue = (RM === 'static' || RM === 'breathe') ? rgbConfig.hue : (t * rgbConfig.speed) % 1;
            const breathe = RM === 'breathe' ? (0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * (1.6 + rgbConfig.speed * 10)))) : 1.0;
            for (let i = 0; i < rgbMaterials.length; i++) {
                const m = rgbMaterials[i], base = m.userData.rgbBase || 1;
                if (RM === 'off') { m.emissiveIntensity = 0; continue; }
                const h = RM === 'wave'
                    ? (rgbConfig.hue + Math.sin(t * (0.8 + rgbConfig.speed * 8) + i * 0.45) * 0.14 + 1) % 1
                    : (RM === 'breathe' ? hue : (hue + i * 0.012) % 1);
                m.emissive.setHSL(h, 1.0, 0.55);
                m.emissiveIntensity = base * RB * breathe;
            }
            for (let i = 0; i < rgbKeys.length; i++) {
                const m = rgbKeys[i], k = m.userData.key, base = m.userData.rgbBase || 1;
                if (RM === 'off') { m.emissiveIntensity = 0; continue; }
                const sweep = (RM === 'static' || RM === 'breathe') ? 0 : (k.col * 0.035 + k.row * 0.012);
                const kh = RM === 'wave'
                    ? (rgbConfig.hue + Math.sin(t * (0.9 + rgbConfig.speed * 7) - k.col * 0.35) * 0.13 + 1) % 1
                    : (hue + sweep) % 1;
                m.emissive.setHSL(kh, 1.0, 0.56);
                const pulse = RM === 'wave'
                    ? 0.55 + 0.75 * Math.max(0, Math.sin(t * (2.2 + rgbConfig.speed * 8) - k.col * 0.42))
                    : breathe;
                m.emissiveIntensity = base * RB * pulse;
            }
            // Ceiling string lights (warm | trio | rgb | off)
            for (let i = 0; i < stringLightBulbs.length; i++) {
                const sb = stringLightBulbs[i];
                if (stringLightMode === 'off') {
                    sb.mat.emissiveIntensity = 0.04;
                } else if (stringLightMode === 'warm') {
                    sb.mat.emissive.setHex(0xffb45c);
                    sb.mat.emissiveIntensity = (1.9 + Math.sin(t * 1.8 + sb.idx * 0.7) * 0.18) * Math.max(0.35, RB);
                } else if (stringLightMode === 'rgb') {
                    if (RM === 'off') {
                        sb.mat.emissiveIntensity = 0.04;
                    } else {
                        const sh = RM === 'wave'
                            ? (rgbConfig.hue + Math.sin(t * 2 + sb.idx * 0.35) * 0.15 + 1) % 1
                            : (hue + sb.idx * 0.03) % 1;
                        sb.mat.emissive.setHSL(sh, 1.0, 0.58);
                        sb.mat.emissiveIntensity = 2.1 * RB * breathe;
                    }
                } else {
                    sb.mat.emissive.setHex(sb.trioColor);
                    sb.mat.emissiveIntensity = 2.2 + Math.sin(t * 1.5 + sb.idx) * 0.15;
                }
            }
            if (skylineFX) {
                for (let i = 0; i < skylineFX.stars.length; i++) {
                    const st = skylineFX.stars[i];
                    st.mat.emissiveIntensity = (skylineMode === 'day')
                        ? 0
                        : 0.7 + Math.max(0, Math.sin(t * 1.8 + st.phase)) * 1.1;
                }
                if (skylineMode === 'aurora') {
                    skylineFX.auroraMat.color.setHSL((0.36 + Math.sin(t * 0.45) * 0.12 + 1) % 1, 0.9, 0.58);
                    skylineFX.auroraMat.opacity = 0.38 + Math.sin(t * 0.9) * 0.14;
                }
            }
        }

        // Teleporter rings rise and fade
        for (let i = 0; i < podRings.length; i++) {
            const r = podRings[i];
            const phase = (t * 0.5 + i * 0.33) % 1;
            r.position.y = 0.35 + phase * 1.3;
            r.material.emissiveIntensity = 2.4 * (1 - phase);
        }

        // Real 5x3 bitmap scrolling LED matrix (28x5) — skip uniform churn during active 360° spin
        if (!camMoving && ledTickerMats.length && ledTickerCols.length) {
            tickerPhase += dt * 5.2;
            const step = Math.floor(tickerPhase);
            if (step !== lastTickerStep) {
                lastTickerStep = step;
                const totalCols = ledTickerCols.length;
                if (ledTickerMode !== 'rgb' && ledTickerBaseHex !== ledTickerColor) {
                    ledTickerBaseHex = ledTickerColor;
                    ledTickerBaseCol.set(ledTickerColor);
                }
                const baseCol = ledTickerMode === 'rgb' ? null : ledTickerBaseCol;
                for (let i = 0; i < ledTickerMats.length; i++) {
                    const p = ledTickerMats[i];
                    const mask = ledTickerCols[(p.c + step) % totalCols];
                    const lit = (mask & (1 << p.r)) !== 0;
                    if (ledTickerMode === 'rgb') {
                        p.m.emissive.setHSL((t * 0.25 + p.c * 0.03) % 1, 1.0, 0.56);
                    } else if (baseCol) {
                        p.m.emissive.copy(baseCol);
                    }
                    p.m.emissiveIntensity = lit ? 1.85 : 0.08;
                }
            }
        }

        if (globeMesh) { globeMesh.rotation.y += dt * 0.45; }
        updateDrone(t, dt);
        updateTrain(t, dt);
        if (Math.floor(t * 2) !== pinballTick) { pinballTick = Math.floor(t * 2); drawPinballBackglass(); }
        updateWorkshop(t);
        updatePlushie(t, dt);
        updateRover(t, dt);
        for (let i = 0; i < lavaBlobs.length; i++) {
            const b = lavaBlobs[i];
            const base = b.baseY != null ? b.baseY : 0.09;
            const amp  = b.amp  != null ? b.amp  : 0.14;
            b.m.position.y = base + ((Math.sin(t * 0.65 + b.off) + 1) / 2) * amp;
        }

        for (let i = 0; i < crib3d.ticks.length; i++) crib3d.ticks[i](t, dt);
        for (let i = 0; i < crib3d.mixers.length; i++) crib3d.mixers[i].update(dt);
        let guiding = false;
        if (tourGuide) {
            try { guiding = tourGuide.frame(t,dt); }
            catch (error) {
                console.warn('Tour animation disabled',error);
                tourGuide.hide();
                tourGuide = null;
            }
        }
        if (!guiding) animateCritter(t, dt);
        animateTeleport(t);
        animateFireplace(t);

        // Detect active camera spin/pan/damping/walk so we skip shadow & canvas-upload hitches mid-motion
        const cpx = camera.position.x, cpy = camera.position.y, cpz = camera.position.z;
        const cqx = camera.quaternion.x, cqy = camera.quaternion.y, cqz = camera.quaternion.z;
        const movedSq = (cpx - lastCamPx) * (cpx - lastCamPx) + (cpy - lastCamPy) * (cpy - lastCamPy) + (cpz - lastCamPz) * (cpz - lastCamPz);
        const rotSq   = (cqx - lastCamQx) * (cqx - lastCamQx) + (cqy - lastCamQy) * (cqy - lastCamQy) + (cqz - lastCamQz) * (cqz - lastCamQz);
        camMoving = pointerState.down || !!(controls && controls.autoRotate) || !!camAnim || (movedSq > 1e-5) || (rotSq > 1e-6);
        lastCamPx = cpx; lastCamPy = cpy; lastCamPz = cpz;
        lastCamQx = cqx; lastCamQy = cqy; lastCamQz = cqz;

        // Throttled shadow refresh (~1Hz) strictly paused during ANY camera spin, damping glide, drag or walk!
        if (renderer.shadowMap.enabled && !camMoving && (now - lastShadowTs >= 1000)) {
            lastShadowTs = now;
            renderer.shadowMap.needsUpdate = true;
        }

        renderer.render(scene, camera);
        tourGuide?.render(renderer);
        } catch (err) {
            const nowErr = Date.now();
            if (nowErr - lastAnimErrAt > 2000) {
                lastAnimErrAt = nowErr;
                console.error('[crib3d] animate frame error:', err);
            }
        }
    });
}

// Keep the user's current 360° angle and zoom when the viewport resizes;
// coalesced with rAF so dragging the window edge never thrashes WebGL framebuffers.
let resizeRaf = 0;
function onResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
        resizeRaf = 0;
        if (!renderer || !host.clientWidth || !host.clientHeight || host.clientWidth < 16 || host.clientHeight < 16) return;
        camera.aspect = host.clientWidth / host.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(host.clientWidth, host.clientHeight);
        refreshCanvasRect();
        if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    });
}


// Balanced quality is applied once at boot; no manual tier picker.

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
        setProgress(6, 'STARTING RENDERER…');
        initRenderer();
        initLights();

        // Start downloading the 1.44MB HDR environment AND all GLTF 3D props IN PARALLEL
        // while the CPU constructs the procedural room — cuts startup waterfall dramatically!
        setProgress(16, 'LOADING ENVIRONMENT & 3D MODELS…');
        const envPromise = loadEnvironment();
        const modelsPromise = loadModels(function (done, total, id) {
            setProgress(52 + (done / total) * 42, 'MODEL ' + done + '/' + total + ' — ' + id);
        });

        setProgress(24, 'BUILDING THE CRIB…');
        buildRoom();

        setProgress(34, 'ASSEMBLING BATTLESTATION…');
        buildBattlestation();
        buildArcade();

        setProgress(46, 'WIRING HARDWARE…');
        buildAppliances();
        buildWallFittings();
        buildLoungeAttractions();
        buildPodAndOrb();
        buildTeleportFX();
        buildFireplace();
        buildWallFixtures();
        buildExtraDecor();

        await Promise.all([envPromise, modelsPromise]);

        setProgress(96, 'WAKING YOUR CRITTER…');
        reportHabitatFit();
        if (!PREFER_HIGHCRAFT_CRITTERS) {
            await preloadCritterModels();
        }
        const active = (window.state && window.state.activeCritterId) || 'iggybyte';
        setCritter3D(active);
        // Restore the saved hearth setting; defaults to lit.
        if (window.state && typeof window.state.fireplaceOn === 'boolean') {
            setFireplace(window.state.fireplaceOn);
        }

        // Input
        renderer.domElement.addEventListener('pointerdown', onPointerDown);
        renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
        renderer.domElement.addEventListener('click', onClick);
        renderer.domElement.addEventListener('dblclick', function (ev) {
            if (!crib3d.ready) return;
            const root = pick(ev);
            if (!root) resetCamera();
        });
        renderer.domElement.addEventListener('pointerleave', function () {
            if (hovered) { setEmissiveBoost(hovered, false); hovered = null; }
            window.hideTooltip && window.hideTooltip();
        });
        window.addEventListener('keydown', function (ev) {
            if (!crib3d.ready) return;
            const tag = (document.activeElement && document.activeElement.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            const arcadeEl = document.getElementById('cyber-arcade');
            const attractEl = document.getElementById('attract3d');
            if ((arcadeEl && arcadeEl.classList.contains('on')) || (attractEl && attractEl.classList.contains('on'))) return;
            if (ev.key === '+' || ev.key === '=') { zoomCamera(1); }
            else if (ev.key === '-' || ev.key === '_') { zoomCamera(-1); }
            else if (ev.key === '0') { resetCamera(); }
        });
        window.addEventListener('resize', onResize);
        window.addEventListener('scroll', refreshCanvasRect, { passive: true });
        onResize();
        refreshCanvasRect();

        fitCameraToRoom();
        updatePresetButtons();
        syncAuto360Buttons();
        animate();
        crib3d.ready = true;
        setProgress(100, 'READY');
        setTimeout(hideLoader, 60);
        import('./train-sound.js?v=a9bebd7df179')
            .then(({ startTrainSound }) => startTrainSound(() => trainCurSpeed / TRAIN_SPEEDS.cruise))
            .catch(err => console.warn('[crib3d] train sound unavailable', err));
        // Optional chunk. A failed download must never prevent room startup.
        import('./tour.js?v=0cec71b4fa09').then(({ mountTour }) => mountTour({
            objects: crib3d.objects, scene, camera, rect: () => cachedCanvasRect,
            hab: HAB, engine: trainLoco, pet: () => critterParts,
            transit: () => teleport.active,
            // One independent set of joints so a pet command cannot move the guide.
            iggy: () => buildCritter('iggybyte'),
            pose: (t,dt,p,state,zone) => animateRig(t,dt,p,p.group,state,zone,true)
        })).then(guide => { tourGuide = guide; }).catch(err => console.warn('Tour unavailable',err));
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

/* Safe, isolated Cyber-Rover Command API */
window.getRoverTelemetry = function () {
    try {
        const now = (typeof clock !== 'undefined' && clock) ? clock.getElapsedTime() : 0;
        let mode = 'HOLDING';
        if (roverCharging) mode = 'CHARGING';
        else if (roverUndocking) mode = 'UNDOCKING';
        else if (roverReturning) mode = 'RETURNING';
        else if (roverDocked) mode = 'DOCKED';
        else if (now < roverScanUntil) mode = 'SCANNING';
        else if (roverUserPaused || !roverPatrolEnabled) mode = 'PAUSED';
        else if (roverPatrolEnabled) mode = 'EXPLORING';
        const deg = Math.round((((roverYaw * 180 / Math.PI) % 360) + 360) % 360);
        const pct = Math.max(0, Math.min(100, roverBattery));
        return {
            battery: Math.round(pct),
            voltageV: Number((10.8 + (pct / 100) * 1.8).toFixed(2)),
            chargeCycles: roverChargeCycles,
            estMinutes: roverCharging ? Math.round((100 - pct) * 0.45) : Math.round(pct * 1.15),
            mode: mode,
            heading: deg,
            x: roverGroup ? Number(roverGroup.position.x.toFixed(2)) : 0,
            z: roverGroup ? Number(roverGroup.position.z.toFixed(2)) : 0,
            distanceM: Number(roverTotalDist.toFixed(1)),
            obstaclesAvoided: roverObstaclesAvoided,
            zone: roverZoneName,
            patrolling: !!(roverPatrolEnabled && !roverUserPaused),
            paused: !!(roverUserPaused || (!roverPatrolEnabled && !roverReturning && !roverUndocking && !roverDocked && !roverCharging)),
            headlights: !!roverHeadlightsOn,
            docked: !!(roverDocked || roverCharging),
            progressPct: Math.min(100, Math.round((roverTotalDist % 20) / 20 * 100))
        };
    } catch (_) {
        return { battery: 90, mode: 'READY', heading: 0, x: 0, z: 0, distanceM: 0, obstaclesAvoided: 0, zone: 'Desk Front', patrolling: true, headlights: true, docked: false, progressPct: 0 };
    }
};
window.roverCommand = function (cmd) {
    try {
        const now = (typeof clock !== 'undefined' && clock) ? clock.getElapsedTime() : 0;
        if (cmd === 'rechargeStation' || cmd === 'returnDock') {
            roverPatrolEnabled = false;
            roverUndocking = false;
            roverDocked = false;
            roverCharging = false;
            roverReturning = true;
        } else if (cmd === 'togglePatrol') {
            if (roverDocked || roverCharging || roverReturning) {
                roverDocked = false;
                roverCharging = false;
                roverReturning = false;
                roverUserPaused = false;
                roverUndocking = true;
            } else if (roverUserPaused || !roverPatrolEnabled) {
                roverUserPaused = false;
                roverPatrolEnabled = true;
                roverNavPhase = 'turn';
            } else {
                roverUserPaused = true;
                roverPatrolEnabled = false;
            }
        } else if (cmd === 'pingRadar' || cmd === 'logFloorSweep') {
            roverScanUntil = now + 2.2;
            roverRadarPulseAt = now;
        } else if (cmd === 'flashHeadlights') {
            roverHeadlightsOn = true;
            roverHeadlightsFlashUntil = now + 2.2;
        } else if (cmd === 'intruderAlert') {
            window.setIntruderAlert(true, 'Manual Rover Security Alert');
        } else if (cmd === 'standDown') {
            window.setIntruderAlert(false, '');
        }
    } catch (_) {}
    return window.getRoverTelemetry();
};
window.getDroneTelemetry = function () {
    const now = (typeof clock !== 'undefined' && clock) ? clock.getElapsedTime() : 0;
    return {
        altitudeM: Number((2.35 + Math.sin(now * 1.4) * 0.08).toFixed(2)),
        rotorRpm: Math.round(4800 + Math.sin(now * 3.1) * 90),
        stabilityPct: 99,
        headingDeg: Math.round((((now * 28) % 360) + 360) % 360),
        tempC: Number((23.4 + Math.sin(now * 0.3) * 0.4).toFixed(1)),
        airflowMps: Number((0.40 + Math.abs(Math.sin(now * 0.7)) * 0.14).toFixed(2))
    };
};
/* Safe, isolated Flying Security Drone Diagnostic Command API */
window.droneCommand = function (cmd) {
    try {
        if (cmd === 'logPerimeterScan' || cmd === 'snapshotInventory' || cmd === 'pingAerialTelemetry') {
            if (typeof runDroneScan === 'function') runDroneScan();
        } else if (cmd === 'intruderAlert') {
            window.setIntruderAlert(true, 'Manual Drone Security Alert');
        } else if (cmd === 'standDown') {
            window.setIntruderAlert(false, '');
        }
    } catch (_) {}
};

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
window.crib3dZoom = zoomCamera;
window.crib3dSetZoom = setZoomPercent;
window.crib3dOrbit = orbitCameraBy;
window.crib3dToggle360 = toggleAuto360;
window.crib3dFocusView = focusCameraView;
window.crib3dToggleFreeRoam = toggleFreeRoam;
window.crib3dSetCameraMode = setCameraMode;
window.crib3dFreeRoamPad = function (axis, val) {
    if (axis in freeRoam.pad) freeRoam.pad[axis] = Number(val) || 0;
};
window.toggleCamViewsMenu = function (force) {
    const m = document.getElementById('camViewsPopover');
    if (!m) return;
    const show = (typeof force === 'boolean') ? force : m.classList.contains('hidden');
    m.classList.toggle('hidden', !show);
};
window.crib3dTrainControl = function (action) {
    if (action === 'whistle') {
        blowTrainWhistle();
        window.cribFeedback && window.cribFeedback('📯 CHOO-CHOO!! Packet Express whistle blown!');
    } else if (action === 'speedup') {
        trainRunning = true;
        const curIdx = Math.max(0, TRAIN_SPEED_ORDER.indexOf(trainSpeedMode));
        const nextIdx = Math.min(TRAIN_SPEED_ORDER.length - 1, curIdx + 1);
        trainSpeedMode = TRAIN_SPEED_ORDER[nextIdx];
        window.playSfx && window.playSfx('click');
        window.cribFeedback && window.cribFeedback('⚡ Train throttle: ' + trainSpeedMode.toUpperCase() + ' (' + TRAIN_SPEED_MPH[trainSpeedMode] + ' MPH)');
    } else if (action === 'brake') {
        const curIdx = Math.max(0, TRAIN_SPEED_ORDER.indexOf(trainSpeedMode));
        if (curIdx > 0) {
            trainSpeedMode = TRAIN_SPEED_ORDER[curIdx - 1];
            if (trainSpeedMode === 'stop') trainRunning = false;
        } else {
            trainRunning = false;
        }
        window.playSfx && window.playSfx('click');
        window.cribFeedback && window.cribFeedback(trainRunning ? '🛑 Braking to ' + trainSpeedMode.toUpperCase() + ' (' + TRAIN_SPEED_MPH[trainSpeedMode] + ' MPH)' : '🛑 Train braked to full STOP!');
    } else if (action === 'center') {
        trainLookYaw = 0; trainLookPitch = -0.06;
        window.playSfx && window.playSfx('click');
    } else if (action === 'exit') {
        setCameraMode('orbit');
        resetCamera();
    }
    syncTrainCabHud();
    if (typeof window.syncTrainFrom3D === 'function') {
        window.syncTrainFrom3D(trainRunning, trainSpeedMode);
    }
};
window.getCrib3DCameraState = function () {
    return {
        mode: cameraMode,
        zoomPct: getZoomPercent(),
        angleDeg: getOrbitDegrees(),
        autoRotate: !!(controls && controls.autoRotate),
        distance: (camera && controls) ? Number(camera.position.distanceTo(controls.target).toFixed(2)) : 0,
        preset: activePreset,
        backCutaway: cutaway.backHidden,
        leftCutaway: cutaway.leftHidden
    };
};

/* Ceiling train: the Decor Studio drives it through here. Returns the live
   settings so the panel can render the current state. */
window.setCrib3DTrain = function (opts) {
    if (opts) {
        if (typeof opts.running === 'boolean') { trainRunning = opts.running; }
        if (TRAIN_SPEEDS[opts.speed]) { trainSpeedMode = opts.speed; }
        if (opts.whistle) { blowTrainWhistle(); }
        syncTrainCabHud();
    }
    return { running: trainRunning, speed: trainSpeedMode };
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ---------------------------------------------------------------
// Decor hooks - the existing "Crib Decor & Lighting" window drives
// the real 3D room instead of recolouring SVG polygons.
// ---------------------------------------------------------------
/* The five room looks. These TINT the existing wood/fabric materials and
   change the exposure -- the textures themselves are never replaced, so the
   grain stays visible under every theme.

   Both naming schemes are accepted: the Decor Studio sends wood/cyber/matrix/
   sunset/ice, while cozy/neon/noir are the original internal names and are
   still honoured so older saves keep working. */
const THEME_TINT = {
    cozy:   { wall: 0xffffff, floor: 0xffffff, bg: 0x07040e, fog: 0x07040e, ambient: 0x2a2140, ambInt: 0.42, accent: NEON.warm, exposure: 1.05 },
    neon:   { wall: 0x7e96ff, floor: 0x9aa4e8, bg: 0x090418, fog: 0x090418, ambient: 0x2a1858, ambInt: 0.50, accent: NEON.cyan, exposure: 1.16 },
    matrix: { wall: 0x8effa8, floor: 0x7ed498, bg: 0x030c06, fog: 0x030c06, ambient: 0x103318, ambInt: 0.44, accent: NEON.lime, exposure: 1.00 },
    sunset: { wall: 0xffa880, floor: 0xe6b496, bg: 0x160712, fog: 0x160712, ambient: 0x451f2f, ambInt: 0.52, accent: NEON.pink, exposure: 1.12 },
    noir:   { wall: 0x92a4c8, floor: 0x9ba6ba, bg: 0x060b14, fog: 0x060b14, ambient: 0x1a263a, ambInt: 0.46, accent: 0xc8e2ff, exposure: 0.94 }
};

/* Decor Studio ids -> THEME_TINT keys. */
const THEME_ALIAS = { wood: 'cozy', cyber: 'neon', ice: 'noir' };

function applyExposure() {
    if (!renderer) return;
    const t = THEME_TINT[activeTheme] || THEME_TINT.cozy;
    renderer.toneMappingExposure = t.exposure * roomExposureScale;
}

window.setCrib3DTheme = function (theme) {
    const key = THEME_ALIAS[theme] || theme;
    const t = THEME_TINT[key];
    if (!t || !scene) return false;
    scene.traverse(function (o) {
        if (o.isMesh && (o.name === 'wallBack' || o.name === 'wallLeft')) {
            o.material.color.setHex(t.wall);
        } else if (o.isMesh && o.name === 'floor') {
            o.material.color.setHex(t.floor);
        } else if (o.isPointLight && o.userData && o.userData.themeAccent) {
            o.color.setHex(t.accent);
        }
    });
    if (scene.background) scene.background.setHex(t.bg);
    if (scene.fog) scene.fog.color.setHex(t.fog);
    if (roomAmbientLight) {
        roomAmbientLight.color.setHex(t.ambient);
        roomAmbientLight.intensity = t.ambInt;
    }
    activeTheme = key;
    applyExposure();
    return true;
};

window.getCrib3DTheme = function () { return activeTheme; };

window.setCrib3DFloorGlow = function (hex) {
    floorGlowHex = String(hex || 'off').toLowerCase();
    if (!floorGlowRingMesh || !floorGlowRingMesh.material) return;
    if (floorGlowHex === 'off' || floorGlowHex === 'none' || floorGlowHex === '') {
        floorGlowRingMesh.material.emissiveIntensity = 0;
        floorGlowRingMesh.visible = false;
        return;
    }
    floorGlowRingMesh.visible = true;
    floorGlowRingMesh.material.emissive.set(floorGlowHex);
    floorGlowRingMesh.material.emissiveIntensity = 1.5;
};

window.getCrib3DFloorGlow = function () { return floorGlowHex; };

window.setCrib3DRugColor = function (hex) {
    if (!hex) return floorRugHex;
    floorRugHex = String(hex);
    if (floorRugMesh && floorRugMesh.material) {
        floorRugMesh.material.color.set(floorRugHex);
    }
    return floorRugHex;
};

window.setCrib3DStringLights = function (mode) {
    if (['warm', 'trio', 'rgb', 'off'].indexOf(mode) !== -1) {
        stringLightMode = mode;
    }
    return stringLightMode;
};

window.setCrib3DDustMotes = function (mode) {
    if (['off', 'soft', 'magic'].indexOf(mode) === -1) return dustMotesMode;
    dustMotesMode = mode;
    if (dustMotesPoints) {
        dustMotesPoints.visible = mode !== 'off';
        if (mode === 'soft') {
            dustMotesPoints.material.color.setHex(0xffd9a8);
            dustMotesPoints.material.opacity = 0.5;
            dustMotesPoints.material.size = 0.022;
        } else if (mode === 'magic') {
            dustMotesPoints.material.opacity = 0.85;
            dustMotesPoints.material.size = 0.032;
        }
    }
    return dustMotesMode;
};

window.setCrib3DExposure = function (scale) {
    const n = Number(scale);
    if (Number.isFinite(n)) {
        roomExposureScale = Math.max(0.55, Math.min(1.45, n));
        applyExposure();
    }
    return roomExposureScale;
};

window.setCrib3DSkyline = function (mode) {
    if (!skylineFX || !mode) return skylineMode;
    skylineMode = mode;
    const S = {
        night:  { sky: 0x0a1030, moon: 0xfff01f, moonInt: 1.6, moonY: 0.34, aurora: 0,    towers: [NEON.cyan, NEON.pink, 0x3a2f66], tInt: 0.75 },
        sunset: { sky: 0x5c234a, moon: 0xff9f43, moonInt: 2.1, moonY: 0.14, aurora: 0,    towers: [0x2a142d, 0x3b1834, 0xff7043], tInt: 0.55 },
        day:    { sky: 0x5db2f2, moon: 0xfff7b8, moonInt: 2.2, moonY: 0.38, aurora: 0,    towers: [0x607d8b, 0x455a64, 0x78909c], tInt: 0.25 },
        aurora: { sky: 0x071a2c, moon: 0xdff6ff, moonInt: 1.3, moonY: 0.36, aurora: 0.42, towers: [0x00e5ff, 0x39ff14, 0x263259], tInt: 0.65 }
    }[mode];
    if (!S) return skylineMode;
    skylineFX.skyMat.color.setHex(S.sky);
    if (skylineFX.skyMat.emissive) skylineFX.skyMat.emissive.setHex(S.sky);
    skylineFX.moonMat.color.setHex(S.moon);
    skylineFX.moonMat.emissive.setHex(S.moon);
    skylineFX.moonMat.emissiveIntensity = S.moonInt;
    skylineFX.moon.position.y = S.moonY;
    skylineFX.auroraMat.opacity = S.aurora;
    skylineFX.towers.forEach(function (tw) {
        tw.mat.color.setHex(S.towers[tw.idx % S.towers.length]);
        tw.mat.emissive.setHex(S.towers[tw.idx % S.towers.length]);
        tw.mat.emissiveIntensity = S.tInt * (0.7 + (tw.idx % 3) * 0.2);
    });
    return skylineMode;
};

window.setCrib3DHearthIntensity = function (level) {
    const n = Number(level);
    if (Number.isFinite(n)) hearthIntensity = Math.max(0.4, Math.min(1.6, n));
    return hearthIntensity;
};

window.setCrib3DTicker = function (opts) {
    if (!opts) return { text: ledTickerText, color: ledTickerColor, mode: ledTickerMode };
    if (typeof opts.text === 'string') {
        ledTickerText = opts.text.trim().slice(0, 32) || 'CYBERCRITTERS SECURE YOUR PAW!';
        rebuildLedTickerColumns(ledTickerText);
        tickerPhase = 0;
    }
    if (typeof opts.color === 'string') {
        if (opts.color === 'rgb') {
            ledTickerMode = 'rgb';
        } else {
            ledTickerMode = 'color';
            ledTickerColor = opts.color;
        }
    }
    return { text: ledTickerText, color: ledTickerColor, mode: ledTickerMode };
};

window.setCrib3DRoverMode = function (mode) {
    if (mode === 'scan') {
        roverScanUntil = clock.getElapsedTime() + 3.4;
        return roverMode;
    }
    if (['patrol', 'pause', 'turbo'].indexOf(mode) !== -1) {
        roverMode = mode;
        roverUserPaused = (mode === 'pause');
        if (mode !== 'pause' && !roverDocked && !roverCharging && !roverReturning) {
            roverPatrolEnabled = true;
        }
    }
    return roverMode;
};

window.setCrib3DDroneMode = function (mode) {
    if (mode === 'scan') {
        droneScanUntil = clock.getElapsedTime() + 4.2;
        return droneMode;
    }
    if (['patrol', 'hover', 'turbo'].indexOf(mode) !== -1) droneMode = mode;
    return droneMode;
};

/* Safe, isolated 3D Intruder Alert API (coordinates room strobes, rover, and flying drone) */
window.setIntruderAlert = function (active, reason) {
    intruderAlertActive = !!active;
    intruderAlertReason = intruderAlertActive ? String(reason || 'Security Alert Active') : '';
    try {
        const now = (typeof clock !== 'undefined' && clock) ? clock.getElapsedTime() : 0;
        if (intruderAlertActive) {
            roverScanUntil = now + 6.0;
            roverRadarPulseAt = now;
            if (typeof runDroneScan === 'function') runDroneScan();
        } else {
            if (alertStrobeRed) alertStrobeRed.visible = false;
            if (alertStrobeAmber) alertStrobeAmber.visible = false;
            if (roverHeadlight && roverHeadlight.material && roverHeadlight.material.emissive && roverHeadlight.material.emissive.setHex) {
                roverHeadlight.material.emissive.setHex(NEON.cyan);
                roverHeadlight.material.emissiveIntensity = 2.0;
            }
            if (roverAntennaTip && roverAntennaTip.material && roverAntennaTip.material.emissive && roverAntennaTip.material.emissive.setHex) {
                roverAntennaTip.material.emissive.setHex(NEON.pink);
            }
            if (droneEye && droneEye.material && droneEye.material.emissive && droneEye.material.emissive.setHex) {
                droneEye.material.emissive.setHex(NEON.pink);
            }
        }
    } catch (_) {}
    return { active: intruderAlertActive, reason: intruderAlertReason };
};
window.getIntruderAlert = function () {
    return { active: !!intruderAlertActive, reason: intruderAlertReason || '' };
};
