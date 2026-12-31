/* =====================================================================
   SORRY MR. CODY! — 3D Retro Family Arcade Chase Game
   ---------------------------------------------------------------------
   Mr. Cody the Boston Terrier chases young brothers Max & Leo around
   the family living room. Sprint, juke, toss squeaky decoys, kick
   slippery socks, discover hidden secrets & unlock 3D pop-up trophies,
   jump onto the couch and shout "SORRY MR. CODY!" — then leap off to
   start the chase all over again!

   Also exports window.CyberTrophyModels so Pinball3D can pop up the
   exact same sculpted 3D character models and relics on the playfield.
   ===================================================================== */

import * as THREE from 'three';

/* ---------------------------------------------------------------------
   SHARED HELPERS
   --------------------------------------------------------------------- */
const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const wrapAngle = (a) => {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
};

function arc() { return window.CyberArcade || null; }
function sec() { return window.CyberSecrets || null; }
function sfx(name) {
    const a = arc();
    if (a && a.Audio && a.Audio.ctx) {
        try { a.Audio.sfx(name); } catch (e) {}
    }
}
function resumeAudio() {
    const a = arc();
    if (!a || !a.Audio) return;
    try {
        if (a.Audio.init) a.Audio.init();
        if (a.Audio.resume) a.Audio.resume();
        if (a.Audio.applyVolumes) a.Audio.applyVolumes();
    } catch (e) {}
}
function playMusic(track) {
    const a = arc();
    if (a && a.Audio && a.Audio.playMusic) {
        try { a.Audio.playMusic(track); } catch (e) {}
    }
}
function stopMusic() {
    const a = arc();
    if (a && a.Audio && a.Audio.stopMusic) {
        try { a.Audio.stopMusic(); } catch (e) {}
    }
}

function mkMat(color, rough = 0.55, metal = 0.05, extra = null) {
    const opts = { color, roughness: rough, metalness: metal };
    if (extra) Object.assign(opts, extra);
    return new THREE.MeshStandardMaterial(opts);
}
function mkEm(color, intensity = 1.6) {
    return new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: intensity, roughness: 0.25, metalness: 0.1
    });
}
function addM(geo, mat, x, y, z, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
}
function boxM(w, h, d, mat, x, y, z, parent) {
    return addM(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
}
function sphM(r, mat, x, y, z, parent, seg = 14) {
    return addM(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.75))), mat, x, y, z, parent);
}
function cylM(rt, rb, h, seg, mat, x, y, z, parent) {
    return addM(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent);
}
function canvasTex(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    if (drawFn) drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { cv, ctx, tex };
}

function disposeTree(obj) {
    if (!obj) return;
    obj.traverse((n) => {
        if (n.geometry && n.geometry.dispose) { try { n.geometry.dispose(); } catch (e) {} }
        if (n.material) {
            const list = Array.isArray(n.material) ? n.material : [n.material];
            list.forEach((m) => {
                if (!m) return;
                if (m.map && m.map.dispose) { try { m.map.dispose(); } catch (e) {} }
                if (m.emissiveMap && m.emissiveMap.dispose) { try { m.emissiveMap.dispose(); } catch (e) {} }
                if (m.dispose) { try { m.dispose(); } catch (e) {} }
            });
        }
    });
}

/* ---------------------------------------------------------------------
   VOICE & SOUND ENGINE (Real MP3 bark + Formant Kid Voice + Speech API)
   --------------------------------------------------------------------- */
const Voice = {
    enabled: true,
    barkBuf: null,
    barkLoading: false,

    loadBark() {
        if (this.barkBuf || this.barkLoading) return;
        const a = arc();
        if (!a || !a.Audio || !a.Audio.ctx || typeof fetch !== 'function') return;
        this.barkLoading = true;
        fetch('audio/iggy-bark.mp3')
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((ab) => (ab && a.Audio.ctx ? a.Audio.ctx.decodeAudioData(ab) : null))
            .then((buf) => { if (buf) this.barkBuf = buf; })
            .catch(() => {})
            .finally(() => { this.barkLoading = false; });
    },

    bark(pitch = 1.12, vol = 0.42) {
        const a = arc();
        if (!a || !a.Audio || !a.Audio.ctx || a.Audio.cfg.muted) return;
        if (this.barkBuf) {
            try {
                const src = a.Audio.ctx.createBufferSource();
                src.buffer = this.barkBuf;
                src.playbackRate.value = pitch;
                const g = a.Audio.ctx.createGain();
                g.gain.value = vol * (a.Audio.cfg.sfx || 0.8);
                src.connect(g); g.connect(a.Audio.sfxBus);
                src.start();
                return;
            } catch (e) {}
        }
        sfx('bark');
    },

    // Funny formant-filtered synthesized "Sor-ry Mis-ter Co-dy!" cadence (always works offline & zero network!)
    sorrySynth(isLeo = false) {
        const a = arc();
        if (!a || !a.Audio || !a.Audio.ctx || a.Audio.cfg.muted) return;
        const ctx = a.Audio.ctx;
        const base = isLeo ? 410 : 300;
        const sylls = [
            { t: 0.00, d: 0.12, f: base * 1.25, f2: base * 1.00, form: 780 },  // Sor-
            { t: 0.13, d: 0.10, f: base * 1.48, f2: base * 1.32, form: 2100 }, // -ry
            { t: 0.27, d: 0.09, f: base * 1.10, f2: base * 1.05, form: 1850 }, // Mis-
            { t: 0.37, d: 0.09, f: base * 1.00, f2: base * 0.92, form: 1400 }, // -ter
            { t: 0.49, d: 0.14, f: base * 1.56, f2: base * 1.28, form: 650 },  // Co-
            { t: 0.64, d: 0.20, f: base * 1.15, f2: base * 1.42, form: 2300 }  // -dy!
        ];
        sylls.forEach((s) => {
            const t0 = ctx.currentTime + s.t;
            const osc = ctx.createOscillator();
            const flt = ctx.createBiquadFilter();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(s.f, t0);
            osc.frequency.exponentialRampToValueAtTime(Math.max(80, s.f2), t0 + s.d);
            flt.type = 'bandpass';
            flt.frequency.setValueAtTime(s.form, t0);
            flt.Q.value = 3.2;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + s.d);
            osc.connect(flt); flt.connect(g); g.connect(a.Audio.sfxBus);
            osc.start(t0); osc.stop(t0 + s.d + 0.03);
        });
    },

    say(line, who = 'max') {
        const isLeo = who === 'leo';
        const a = arc();
        if (a && a.Audio && a.Audio.cfg.muted) return;
        this.sorrySynth(isLeo);
        if (!this.enabled) return;
        try {
            if (typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function') {
                window.speechSynthesis.cancel();
                const u = new window.SpeechSynthesisUtterance(line);
                u.rate = isLeo ? 1.18 : 1.06;
                u.pitch = isLeo ? 1.48 : 1.18;
                u.volume = 0.85;
                window.speechSynthesis.speak(u);
            }
        } catch (e) {}
    }
};

/* ---------------------------------------------------------------------
   SCULPTED 3D CHARACTER & COLLECTIBLE MODEL FACTORY
   Shared between Sorry Mr. Cody AND Pinball3D pop-ups AND Trophy Viewer!
   --------------------------------------------------------------------- */
function buildMrCody(opts = {}) {
    const variant = opts.variant || 'normal'; // 'normal' | 'golden' | 'grandpa'
    const isGold = variant === 'golden';
    const isGrandpa = variant === 'grandpa';

    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const blackM = isGold
        ? mkMat(0xfde047, 0.24, 0.52, { emissive: 0xf59e0b, emissiveIntensity: 0.48 })
        : mkMat(isGrandpa ? 0x262936 : 0x161922, 0.36, 0.12);
    const whiteM = isGold
        ? mkMat(0xfffbeb, 0.22, 0.38, { emissive: 0xfef08a, emissiveIntensity: 0.42 })
        : mkMat(0xf8fafc, 0.48, 0.04);
    const pinkM = mkMat(isGold ? 0xfde68a : 0xf28db2, 0.50, 0.05);
    const eyeDark = mkMat(0x110c0a, 0.12, 0.25);
    const noseM = mkMat(0x0b0d12, 0.18, 0.30);
    const collarM = isGold ? mkEm(0x00f3ff, 1.3) : mkMat(isGrandpa ? 0x991b1b : 0xef4444, 0.38, 0.22);
    const tagM = mkMat(0xfbbf24, 0.20, 0.88, { emissive: 0xb45309, emissiveIntensity: 0.28 });

    // Torso (barrel-chested Boston Terrier silhouette) + crisp white tuxedo chest!
    const torso = sphM(0.22, blackM, 0, 0.36, 0, body, 18);
    torso.scale.set(0.95, 0.90, 1.32);
    const chest = sphM(0.175, whiteM, 0, 0.34, 0.13, body, 16);
    chest.scale.set(0.84, 0.92, 0.72);
    const belly = sphM(0.13, whiteM, 0, 0.24, 0.02, body, 12);
    belly.scale.set(0.85, 0.55, 1.25);

    // Collar + dangling bone tag
    const collar = addM(new THREE.TorusGeometry(0.155, 0.024, 10, 24), collarM, 0, 0.45, 0.19, body);
    collar.rotation.x = Math.PI / 2 - 0.38;
    const tag = sphM(0.032, tagM, 0, 0.37, 0.33, body, 10);
    tag.scale.set(1.3, 0.72, 0.35);

    // Grandpa bow tie!
    if (isGrandpa) {
        const bowM = mkMat(0xdc2626, 0.36, 0.15);
        boxM(0.05, 0.04, 0.03, bowM, 0, 0.41, 0.33, body);
        const bwL = addM(new THREE.ConeGeometry(0.038, 0.08, 6), bowM, -0.05, 0.41, 0.33, body);
        bwL.rotation.z = -Math.PI / 2;
        const bwR = addM(new THREE.ConeGeometry(0.038, 0.08, 6), bowM, 0.05, 0.41, 0.33, body);
        bwR.rotation.z = Math.PI / 2;
    }

    // Golden halo for Golden Mr. Cody!
    let halo = null;
    if (isGold) {
        halo = addM(new THREE.TorusGeometry(0.17, 0.018, 10, 28), mkEm(0xfef08a, 2.2), 0, 0.98, 0.22, body);
        halo.rotation.x = Math.PI / 2;
    }

    // Stubby wiggly Boston Terrier tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.41, -0.27);
    body.add(tail);
    const tailTip = sphM(0.052, blackM, 0, 0.04, -0.04, tail, 10);
    tailTip.scale.set(0.85, 1.15, 0.85);

    // Articulated Head Group
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0.25);
    body.add(head);

    const skull = sphM(0.20, blackM, 0, 0.06, 0.02, head, 20);
    skull.scale.set(1.04, 0.96, 0.96);
    // Classic white Boston Terrier blaze up forehead
    boxM(0.055, 0.21, 0.05, whiteM, 0, 0.13, 0.175, head);
    // White neck ruff
    const ruff = sphM(0.11, whiteM, 0, -0.07, -0.03, head, 12);
    ruff.scale.set(1.25, 0.72, 1.0);
    // Wide boxy Boston Terrier muzzle & rosy cheeks
    const muzzle = sphM(0.115, whiteM, 0, -0.01, 0.175, head, 16);
    muzzle.scale.set(1.16, 0.78, 0.82);
    const nose = sphM(0.042, noseM, 0, 0.035, 0.26, head, 12);
    nose.scale.set(1.25, 0.80, 0.82);
    // Whisker pads
    for (const s of [-1, 1]) {
        const jowl = sphM(0.062, whiteM, s * 0.068, -0.035, 0.195, head, 10);
        jowl.scale.set(1.0, 0.82, 0.78);
    }

    // Hinged lower jaw + flopping pink tongue!
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.055, 0.14);
    head.add(jaw);
    boxM(0.11, 0.032, 0.11, whiteM, 0, -0.01, 0.03, jaw);
    const tongue = sphM(0.042, pinkM, 0, 0.004, 0.085, jaw, 10);
    tongue.scale.set(0.95, 0.38, 1.65);

    // Expressive oversized glossy dark eyes + catchlights + eyebrows!
    const brows = [];
    for (const s of [-1, 1]) {
        sphM(0.056, whiteM, s * 0.098, 0.082, 0.158, head, 14);
        sphM(0.044, eyeDark, s * 0.102, 0.084, 0.184, head, 14);
        sphM(0.016, mkEm(0xffffff, 1.5), s * 0.116, 0.100, 0.222, head, 8);
        const brow = boxM(0.082, 0.018, 0.022, isGold ? tagM : mkMat(0x0b0d12, 0.5), s * 0.10, 0.152, 0.186, head);
        brow.rotation.z = s * 0.22;
        brows.push(brow);
        if (isGrandpa) {
            // Bushy white grandpa eyebrows!
            const wb = boxM(0.088, 0.026, 0.028, mkMat(0xf1f5f9, 0.7), s * 0.10, 0.160, 0.194, head);
            wb.rotation.z = s * 0.16;
        }
    }
    if (isGrandpa) {
        // Brass monocle on right eye + sleek black top hat!
        const mono = addM(new THREE.TorusGeometry(0.064, 0.008, 8, 20), tagM, 0.102, 0.084, 0.214, head);
        mono.rotation.x = 0.08;
        cylM(0.165, 0.165, 0.024, 22, mkMat(0x11131a, 0.35), 0, 0.235, 0.01, head);
        cylM(0.115, 0.105, 0.21, 20, mkMat(0x151822, 0.42), 0, 0.34, 0.01, head);
        cylM(0.116, 0.114, 0.036, 20, mkMat(0xdc2626, 0.4), 0, 0.265, 0.01, head);
    }

    // Tall pointed pink-lined Boston Terrier bat ears (swivel pivots!)
    const ears = [];
    for (const s of [-1, 1]) {
        const ep = new THREE.Group();
        ep.position.set(s * 0.13, 0.19, -0.01);
        head.add(ep);
        const outer = addM(new THREE.ConeGeometry(0.072, 0.24, 10), blackM, 0, 0.10, 0, ep);
        outer.scale.set(0.95, 1.0, 0.46);
        const inner = addM(new THREE.ConeGeometry(0.048, 0.18, 8), pinkM, 0, 0.09, 0.022, ep);
        inner.scale.set(0.88, 1.0, 0.32);
        ep.rotation.z = -s * 0.24;
        ep.rotation.x = 0.14;
        ears.push(ep);
    }

    // 4 Articulated Legs with crisp white socks & paw pads
    const legs = [];
    const legSpecs = [
        [-0.125, 0.24,  0.17, 'fl'],
        [ 0.125, 0.24,  0.17, 'fr'],
        [-0.135, 0.25, -0.18, 'bl'],
        [ 0.135, 0.25, -0.18, 'br']
    ];
    legSpecs.forEach(([lx, ly, lz]) => {
        const lp = new THREE.Group();
        lp.position.set(lx, ly, lz);
        body.add(lp);
        cylM(0.056, 0.044, 0.18, 12, blackM, 0, -0.09, 0, lp);
        cylM(0.044, 0.046, 0.07, 12, whiteM, 0, -0.18, 0, lp);
        const paw = sphM(0.052, whiteM, 0, -0.22, 0.032, lp, 12);
        paw.scale.set(0.96, 0.62, 1.28);
        legs.push(lp);
    });

    root.userData.rig = { body, head, jaw, tongue, ears, brows, tail, legs, halo };
    return root;
}

function buildBrother(which = 'max') {
    const isLeo = which === 'leo';
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const sc = isLeo ? 0.84 : 1.0;
    const skinM = mkMat(isLeo ? 0xfbd3b3 : 0xf4c39f, 0.65, 0.02);
    const shirtM = mkMat(isLeo ? 0x22c55e : 0x2563eb, 0.62, 0.04);
    const accentM = mkMat(isLeo ? 0xfacc15 : 0xf8fafc, 0.58, 0.04);
    const shortM = mkMat(isLeo ? 0xd97706 : 0x1e3a8a, 0.72, 0.03);
    const shoeM = mkMat(isLeo ? 0xfacc15 : 0xef4444, 0.42, 0.08);
    const soleM = mkMat(0xf8fafc, 0.58, 0.02);
    const hairM = mkMat(isLeo ? 0x7c2d12 : 0x451a03, 0.78, 0.02);
    const eyeM = mkMat(0x0f172a, 0.14, 0.2);

    // Torso
    const torso = boxM(0.32 * sc, 0.38 * sc, 0.22 * sc, shirtM, 0, 0.50 * sc, 0, body);
    if (!isLeo) {
        // Max's crisp white ringer stripes!
        boxM(0.33 * sc, 0.055 * sc, 0.23 * sc, accentM, 0, 0.54 * sc, 0, body);
        boxM(0.33 * sc, 0.04 * sc, 0.23 * sc, accentM, 0, 0.44 * sc, 0, body);
    } else {
        // Leo's yellow dino belly + back felt spikes!
        sphM(0.12 * sc, accentM, 0, 0.48 * sc, 0.095 * sc, body, 12).scale.set(0.95, 1.15, 0.45);
        for (let i = 0; i < 3; i++) {
            const sp = addM(new THREE.ConeGeometry(0.04 * sc, 0.09 * sc, 5), accentM, 0, (0.58 - i * 0.1) * sc, -0.135 * sc, body);
            sp.rotation.x = -Math.PI * 0.62;
        }
    }
    // Shorts hips
    boxM(0.30 * sc, 0.15 * sc, 0.21 * sc, shortM, 0, 0.29 * sc, 0, body);

    // Legs & Chunky Arcade Sneakers
    const legs = [];
    for (const s of [-1, 1]) {
        const lp = new THREE.Group();
        lp.position.set(s * 0.09 * sc, 0.26 * sc, 0);
        body.add(lp);
        cylM(0.055 * sc, 0.048 * sc, 0.19 * sc, 10, skinM, 0, -0.10 * sc, 0, lp);
        boxM(0.10 * sc, 0.075 * sc, 0.16 * sc, shoeM, 0, -0.21 * sc, 0.03 * sc, lp);
        boxM(0.106 * sc, 0.025 * sc, 0.17 * sc, soleM, 0, -0.245 * sc, 0.032 * sc, lp);
        legs.push(lp);
    }

    // Swinging Arms
    const arms = [];
    for (const s of [-1, 1]) {
        const ap = new THREE.Group();
        ap.position.set(s * 0.20 * sc, 0.63 * sc, 0);
        body.add(ap);
        cylM(0.055 * sc, 0.048 * sc, 0.14 * sc, 10, shirtM, 0, -0.06 * sc, 0, ap);
        cylM(0.040 * sc, 0.036 * sc, 0.16 * sc, 10, skinM, 0, -0.18 * sc, 0, ap);
        sphM(0.048 * sc, skinM, 0, -0.27 * sc, 0, ap, 10);
        arms.push(ap);
    }

    // Head + Expressive Cartoon Face!
    const head = new THREE.Group();
    head.position.set(0, 0.80 * sc, 0);
    body.add(head);
    sphM(0.195 * sc, skinM, 0, 0.05 * sc, 0, head, 18);
    // Cute nose & wide open laughing grin
    sphM(0.032 * sc, mkMat(0xe5a27d, 0.6), 0, 0.03 * sc, 0.185 * sc, head, 10);
    const mouth = sphM(0.056 * sc, mkMat(0x7f1d1d, 0.6), 0, -0.035 * sc, 0.168 * sc, head, 10);
    mouth.scale.set(1.25, 0.55, 0.5);
    const teeth = boxM(0.08 * sc, 0.018 * sc, 0.02 * sc, soleM, 0, -0.018 * sc, 0.186 * sc, head);
    for (const s of [-1, 1]) {
        sphM(0.042 * sc, soleM, s * 0.068 * sc, 0.078 * sc, 0.160 * sc, head, 12);
        sphM(0.026 * sc, eyeM, s * 0.070 * sc, 0.078 * sc, 0.188 * sc, head, 12);
        sphM(0.010 * sc, mkEm(0xffffff, 1.4), s * 0.078 * sc, 0.090 * sc, 0.210 * sc, head, 8);
        sphM(0.032 * sc, mkMat(0xf472b6, 0.7), s * 0.122 * sc, 0.018 * sc, 0.145 * sc, head, 8).scale.set(1, 0.6, 0.35);
    }

    // Distinct Hair & Hat!
    if (!isLeo) {
        // Max: spiky hair + bright RED BACKWARDS baseball cap!
        const capM = mkMat(0xdc2626, 0.42, 0.06);
        sphM(0.205 * sc, capM, 0, 0.105 * sc, -0.005 * sc, head, 18).scale.set(1.02, 0.85, 1.04);
        boxM(0.20 * sc, 0.028 * sc, 0.18 * sc, capM, 0, 0.085 * sc, -0.20 * sc, head);
        for (let i = -1; i <= 1; i++) {
            const tuft = addM(new THREE.ConeGeometry(0.042 * sc, 0.09 * sc, 5), hairM, i * 0.06 * sc, 0.11 * sc, 0.175 * sc, head);
            tuft.rotation.x = 0.75;
        }
    } else {
        // Leo: green dino hood rim + cute yellow spikes + curly bangs!
        const hood = addM(new THREE.TorusGeometry(0.18 * sc, 0.042 * sc, 10, 20), shirtM, 0, 0.06 * sc, -0.04 * sc, head);
        hood.rotation.x = 0.35;
        sphM(0.195 * sc, shirtM, 0, 0.09 * sc, -0.06 * sc, head, 16);
        for (let i = 0; i < 3; i++) {
            const hs = addM(new THREE.ConeGeometry(0.045 * sc, 0.11 * sc, 5), accentM, 0, (0.29 - i * 0.07) * sc, (-0.01 - i * 0.12) * sc, head);
            hs.rotation.x = -0.35 - i * 0.35;
        }
        sphM(0.062 * sc, hairM, -0.04 * sc, 0.18 * sc, 0.13 * sc, head, 10);
        sphM(0.052 * sc, hairM,  0.04 * sc, 0.17 * sc, 0.14 * sc, head, 10);
    }

    root.userData.rig = { body, head, arms, legs, mouth, teeth, which };
    return root;
}

function buildGeddyCat() {
    const g = new THREE.Group();
    const fur = mkMat(0xf97316, 0.56, 0.04);
    const cream = mkMat(0xffedd5, 0.60, 0.03);
    const stripe = mkMat(0xc2410c, 0.65, 0.04);
    const eyeM = mkEm(0x34d399, 1.1);
    sphM(0.18, fur, 0, 0.24, 0, g, 16).scale.set(0.95, 1.05, 1.2);
    sphM(0.12, cream, 0, 0.22, 0.12, g, 12);
    sphM(0.16, fur, 0, 0.44, 0.06, g, 16);
    for (const s of [-1, 1]) {
        addM(new THREE.ConeGeometry(0.055, 0.14, 6), fur, s * 0.10, 0.58, 0.04, g).rotation.z = -s * 0.24;
        sphM(0.032, eyeM, s * 0.065, 0.46, 0.20, g, 10);
        sphM(0.014, mkMat(0x090a10, 0.2), s * 0.065, 0.46, 0.225, g, 8);
        boxM(0.09, 0.006, 0.006, cream, s * 0.14, 0.41, 0.20, g);
    }
    sphM(0.024, mkMat(0xf472b6, 0.4), 0, 0.42, 0.22, g, 8);
    // Curled striped tail
    for (let i = 0; i < 4; i++) {
        sphM(0.038 - i * 0.004, i % 2 ? stripe : fur, 0, 0.28 + i * 0.075, -0.22 - Math.sin(i) * 0.05, g, 10);
    }
    return g;
}

function buildSirQuacks() {
    const g = new THREE.Group();
    const yel = mkMat(0xfacc15, 0.24, 0.08, { emissive: 0xca8a04, emissiveIntensity: 0.16 });
    const org = mkMat(0xf97316, 0.32, 0.05);
    const blk = mkMat(0x0f172a, 0.45, 0.12);
    sphM(0.20, yel, 0, 0.20, 0, g, 18).scale.set(0.95, 0.85, 1.25);
    sphM(0.14, yel, 0, 0.40, 0.12, g, 16);
    const bill = sphM(0.075, org, 0, 0.37, 0.26, g, 12);
    bill.scale.set(1.2, 0.46, 1.0);
    // Wings
    for (const s of [-1, 1]) {
        const w = sphM(0.095, yel, s * 0.19, 0.22, 0, g, 10);
        w.scale.set(0.45, 0.72, 1.15);
    }
    // Pirate eyepatch + eye + tricorn hat!
    sphM(0.025, blk, -0.06, 0.44, 0.23, g, 10);
    sphM(0.024, mkEm(0x38bdf8, 1.2), 0.06, 0.44, 0.23, g, 10);
    cylM(0.18, 0.19, 0.025, 3, blk, 0, 0.54, 0.11, g);
    sphM(0.10, blk, 0, 0.58, 0.11, g, 12).scale.set(1.0, 0.65, 1.0);
    sphM(0.026, mkMat(0xef4444, 0.4), 0, 0.56, 0.21, g, 8);
    return g;
}

function buildIggyHero() {
    const g = buildMrCody({ variant: 'normal' });
    const capeM = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.65, side: THREE.DoubleSide });
    const cape = addM(new THREE.CylinderGeometry(0.15, 0.30, 0.42, 14, 1, true, Math.PI * 0.58, Math.PI * 0.84), capeM, 0, 0.38, -0.14, g);
    cape.rotation.x = 0.42;
    addM(new THREE.TorusGeometry(0.22, 0.016, 8, 24), mkEm(0x5eead4, 2.0), 0, 0.90, 0.20, g).rotation.x = Math.PI / 2;
    return g;
}

function buildCouchGoblin() {
    const g = new THREE.Group();
    const purp = mkMat(0x9333ea, 0.62, 0.08, { emissive: 0x581c87, emissiveIntensity: 0.25 });
    const lime = mkEm(0xa3e635, 1.6);
    sphM(0.22, purp, 0, 0.25, 0, g, 16).scale.set(1.12, 1.02, 0.95);
    for (const s of [-1, 1]) {
        addM(new THREE.ConeGeometry(0.05, 0.16, 6), lime, s * 0.13, 0.48, 0, g).rotation.z = -s * 0.38;
        sphM(0.068, mkMat(0xffffff, 0.2), s * 0.09, 0.31, 0.17, g, 12);
        sphM(0.032, mkMat(0x090a10, 0.15), s * (s < 0 ? 0.07 : 0.11), 0.32, 0.22, g, 10);
    }
    // Goofy grin + stolen TV remote!
    boxM(0.18, 0.04, 0.04, mkMat(0x1f0a36, 0.5), 0, 0.19, 0.19, g);
    boxM(0.04, 0.045, 0.03, mkMat(0xfefce8, 0.3), -0.04, 0.195, 0.21, g);
    boxM(0.07, 0.22, 0.04, mkMat(0x1e293b, 0.3), 0.26, 0.28, 0.12, g).rotation.z = -0.35;
    boxM(0.025, 0.025, 0.02, mkEm(0xef4444, 2.0), 0.25, 0.35, 0.145, g);
    return g;
}

function buildUfoSaucer() {
    const g = new THREE.Group();
    const hull = mkMat(0xcbd5e1, 0.18, 0.92);
    const dome = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7, transparent: true, opacity: 0.65, roughness: 0.12 });
    const disc = sphM(0.32, hull, 0, 0.36, 0, g, 24);
    disc.scale.set(1.0, 0.24, 1.0);
    sphM(0.16, dome, 0, 0.44, 0, g, 18).scale.set(1, 0.75, 1);
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        sphM(0.028, mkEm(i % 2 ? 0xff00a0 : 0x39ff14, 2.2), Math.cos(a) * 0.27, 0.35, Math.sin(a) * 0.27, g, 8);
    }
    const beam = addM(new THREE.ConeGeometry(0.24, 0.38, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }),
        0, 0.15, 0, g);
    // Floating golden biscuit inside beam!
    const bisc = boxM(0.12, 0.045, 0.055, mkEm(0xfde047, 1.6), 0, 0.10, 0, g);
    g.userData.biscuit = bisc;
    g.userData.beam = beam;
    return g;
}

function buildCollectibleMesh(id) {
    const g = new THREE.Group();
    const gold = mkMat(0xfde047, 0.2, 0.85, { emissive: 0xd97706, emissiveIntensity: 0.55 });
    const glow = (c) => mkEm(c, 2.0);
    if (id === 'cody_golden_biscuit' || id === 'pb_pixel_bone') {
        const m = id === 'cody_golden_biscuit' ? gold : glow(0x38bdf8);
        boxM(0.26, 0.08, 0.08, m, 0, 0.16, 0, g);
        [[-0.14, 0.05], [-0.14, -0.05], [0.14, 0.05], [0.14, -0.05]].forEach(([x, y]) => sphM(0.055, m, x, 0.16 + y, 0, g, 10));
    } else if (id === 'cody_squeaky_duck') {
        const d = buildSirQuacks(); d.scale.setScalar(0.55); d.position.y = 0.04; g.add(d);
    } else if (id === 'cody_tennis_ball') {
        sphM(0.12, mkMat(0xa3e635, 0.72, 0.05, { emissive: 0x4d7c0f, emissiveIntensity: 0.3 }), 0, 0.16, 0, g, 16);
        addM(new THREE.TorusGeometry(0.121, 0.012, 8, 22), mkMat(0xffffff, 0.6), 0, 0.16, 0, g).rotation.x = 0.6;
    } else if (id === 'cody_lost_remote') {
        boxM(0.10, 0.24, 0.04, mkMat(0x1e293b, 0.35), 0, 0.18, 0, g);
        boxM(0.03, 0.03, 0.02, glow(0xef4444), 0, 0.26, 0.025, g);
        boxM(0.06, 0.08, 0.02, glow(0x00f3ff), 0, 0.16, 0.025, g);
    } else if (id === 'cody_slipper') {
        const sm = mkMat(0xf472b6, 0.72, 0.05, { emissive: 0x9d174d, emissiveIntensity: 0.25 });
        sphM(0.13, sm, 0, 0.11, 0, g, 12).scale.set(0.85, 0.58, 1.55);
        boxM(0.14, 0.04, 0.24, mkMat(0xf8fafc, 0.6), 0, 0.07, 0.01, g);
    } else if (id === 'cody_secret_cart') {
        boxM(0.24, 0.20, 0.055, gold, 0, 0.18, 0, g);
        boxM(0.16, 0.09, 0.06, glow(0xff00a0), 0, 0.20, 0.005, g);
    } else if (id === 'cody_couch_crown' || id === 'pb_golden_cup') {
        cylM(0.13, 0.09, 0.16, 8, gold, 0, 0.16, 0, g);
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            addM(new THREE.ConeGeometry(0.035, 0.09, 5), glow(i % 2 ? 0xff00a0 : 0x00f3ff), Math.cos(a) * 0.10, 0.27, Math.sin(a) * 0.10, g);
        }
    } else if (id === 'pb_mini_couch') {
        const cm = mkMat(0xe11d48, 0.6, 0.05, { emissive: 0x881337, emissiveIntensity: 0.3 });
        boxM(0.30, 0.09, 0.16, cm, 0, 0.10, 0, g);
        boxM(0.30, 0.12, 0.05, cm, 0, 0.18, -0.06, g);
        for (const s of [-1, 1]) boxM(0.05, 0.12, 0.17, cm, s * 0.15, 0.13, 0, g);
    } else if (id === 'pb_collar_tag') {
        cylM(0.13, 0.13, 0.035, 16, gold, 0, 0.18, 0, g).rotation.x = Math.PI / 2;
        addM(new THREE.TorusGeometry(0.045, 0.01, 8, 14), glow(0x00f3ff), 0, 0.30, 0, g);
    } else if (id === 'pb_secret_quarter') {
        cylM(0.13, 0.13, 0.03, 20, mkMat(0xe2e8f0, 0.16, 0.92, { emissive: 0x38bdf8, emissiveIntensity: 0.35 }), 0, 0.18, 0, g).rotation.x = Math.PI / 2;
    } else if (id === 'pb_mystery_key') {
        addM(new THREE.TorusGeometry(0.075, 0.022, 10, 18), gold, -0.09, 0.18, 0, g);
        boxM(0.20, 0.032, 0.032, gold, 0.06, 0.18, 0, g);
        boxM(0.028, 0.07, 0.032, glow(0x39ff14), 0.13, 0.14, 0, g);
    } else {
        // Neon Star
        for (let i = 0; i < 3; i++) {
            const p = boxM(0.22, 0.055, 0.055, glow(i === 0 ? 0xfacc15 : (i === 1 ? 0x00f3ff : 0xff00a0)), 0, 0.19, 0, g);
            p.rotation.z = (i * Math.PI) / 3;
        }
    }
    return g;
}

function buildCharacterById(id) {
    switch (id) {
        case 'mr_cody':      return buildMrCody({ variant: 'normal' });
        case 'golden_cody':  return buildMrCody({ variant: 'golden' });
        case 'grandpa_cody': return buildMrCody({ variant: 'grandpa' });
        case 'brother_max':  return buildBrother('max');
        case 'brother_leo':  return buildBrother('leo');
        case 'geddy_cat':    return buildGeddyCat();
        case 'sir_quacks':   return buildSirQuacks();
        case 'iggy_hero':    return buildIggyHero();
        case 'couch_goblin': return buildCouchGoblin();
        case 'ufo_saucer':   return buildUfoSaucer();
        default:             return buildMrCody({ variant: 'normal' });
    }
}

window.CyberTrophyModels = { buildMrCody, buildBrother, buildGeddyCat, buildSirQuacks, buildIggyHero, buildCouchGoblin, buildUfoSaucer, buildCollectibleMesh, buildCharacterById };

/* ---------------------------------------------------------------------
   WORLD CONSTANTS & OBSTACLES
   --------------------------------------------------------------------- */
const ROOM = { x0: -4.9, x1: 4.9, z0: -3.2, z1: 3.3 };
const COUCH = { x0: -1.85, x1: 1.85, z0: -2.95, z1: -1.78, seatY: 0.56 };
const OBSTACLES = [
    { name: 'coffeeTable', x0: -0.95, x1: 0.95, z0: -0.45, z1: 0.42 },
    { name: 'armchair',    x0: -4.20, x1: -2.95, z0: -0.30, z1: 0.95 },
    { name: 'ottoman',     x0:  2.70, x1:  3.75, z0:  0.15, z1: 1.15 },
    { name: 'tvStand',     x0:  4.10, x1:  4.95, z0: -1.25, z1: 0.90 },
    { name: 'toyChest',    x0:  2.85, x1:  4.10, z0: -3.15, z1: -2.15 },
    { name: 'fortBox',     x0: -4.45, x1: -3.10, z0: -3.12, z1: -1.95 }
];

const SORRY_LINES = [
    'SORRY MR. CODY!',
    'NO DOGS ON THE COUCH!',
    'MY BAD, MR. CODY!',
    'PEACE TRUCE?!',
    'WAIT—DON\'T LOOK UP!',
    'OKAY OKAY WE\'RE SAFE!'
];
const TAUNT_LINES = [
    'NYAH-NYAH MR. CODY!',
    'TOO SLOW, TUXEDO PUP!',
    'TRY JUMPING! HAHA!',
    'WHO\'S A GOOFY BOY?'
];
const JUMP_OFF_LINES = [
    'OKAY... RUN!!',
    'CHASE ROUND {R}!',
    '3... 2... 1... GO!',
    'CATCH US IF YOU CAN!'
];

const HOUSE_RELICS = [
    { id: 'cody_tennis_ball',    x:  0.00, y: 0.08, z:  0.02, secret: false }, // tucked under coffee table
    { id: 'cody_slipper',        x:  2.42, y: 0.08, z: -2.72, secret: false }, // beside potted ficus
    { id: 'cody_squeaky_duck',   x:  3.48, y: 0.56, z: -2.65, secret: true },  // toy chest bash
    { id: 'cody_lost_remote',    x:  0.00, y: 0.72, z: -2.35, secret: true },  // couch stomp 3x
    { id: 'cody_secret_cart',    x: -3.75, y: 0.14, z: -2.52, secret: true },  // fort box sneak
    { id: 'cody_golden_biscuit', x: -1.85, y: 0.56, z:  1.85, secret: true },  // bonus spawn / biscuit rain
    { id: 'cody_couch_crown',    x:  0.00, y: 1.35, z: -2.35, secret: true }   // 5x dare + TV secret
];

/* ---------------------------------------------------------------------
   MAIN GAME ENGINE (Headless-steppable for automated testing!)
   --------------------------------------------------------------------- */
class SorryMrCodyGame {
    constructor(opts = {}) {
        this.twoPlayer = !!opts.twoPlayer;
        this.headless = !!opts.headless;
        this.mode = opts.attract ? 'ATTRACT' : 'PLAY';
        this.paused = false;
        this.over = false;
        this.won = false;

        this.score = 0;
        this.bankedScore = 0;
        this.darePts = 0;
        this.lives = 3;
        this.round = 1;
        this.mult = 1;
        this.bestMult = 1;
        this.escapes = 0;
        this.activeIdx = 0; // 0 = Max, 1 = Leo
        this.t = 0;
        this.camMode = 0; // 0 Living Room, 1 Action Follow, 2 Couch Hero, 3 Top-Down
        this.discoT = 0;
        this.lampClicks = 0;
        this.clockClicks = 0;
        this.midnightT = 0;
        this.tvChannel = 0;
        this.couchStomps = 0;
        this.tauntCount = 0;
        this.mailmanT = 0;
        this.mailmanActive = false;
        this.mailmanX = -6;
        this.keyBuf = '';
        this.ufoT = 0;
        this.biscuitRain = [];
        this.decoy = null;
        this.sockTrap = { x: -1.65, z: 1.15, kicked: false, vx: 0, vz: 0, spin: 0, mesh: null };
        this.decoyAmmo = 2;
        this.fortHideT = 0;
        this.popupQueue = [];
        this.activePopup = null;
        this.bubbles = []; // { target, text, t, dur, col }
        this.particles = [];
        this.toast = null; // { title, sub, icon, t }
        this.collectedLocal = new Set();
        this.cushions = [];
        this.cushionDip = [0, 0, 0];
        this.cushionVel = [0, 0, 0];
        this.shakeT = 0;
        this.flashMsg = '';
        this.flashT = 0;

        // Player Brothers
        this.brothers = [
            {
                id: 'max', name: 'MAX', x: -1.45, y: 0, z: 1.55, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
                onCouch: false, jumping: false, vaultT: 0, dashT: 0, dashCd: 0, invT: 0,
                speed: 3.95, jumpV: 6.4, couchTime: 0, anim: 0, tauntT: 0, stompArmed: false,
                wasOnCouch: false, escapes: 0, mesh: null
            },
            {
                id: 'leo', name: 'LEO', x: 1.45, y: 0, z: 1.75, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
                onCouch: false, jumping: false, vaultT: 0, dashT: 0, dashCd: 0, invT: 0,
                speed: 3.60, jumpV: 6.75, couchTime: 0, anim: 0, tauntT: 0, stompArmed: false,
                wasOnCouch: false, escapes: 0, mesh: null
            }
        ];

        // Mr. Cody the Boston Terrier
        this.cody = {
            x: 0.0, y: 0, z: 2.35, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
            state: 'LOCKED_ON', // LOCKED_ON | ZOOMIES | COUCH_WAIT | DISTRACTED | SLIPPED | SPLOOT | BEG
            stateT: 0, targetIdx: 0, speed: 2.55, barkCd: 1.2, anim: 0,
            lastWaypoint: null, slipT: 0, zoomCd: 9.0, alertIcon: '', alertT: 0,
            mesh: null
        };

        if (!this.headless) {
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x9bd6ff);
            this.scene.fog = new THREE.Fog(0xffe9cf, 14, 32);
            this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 60);
            this.camera.position.set(0, 4.9, 7.6);
            this.camera.lookAt(0, 0.65, -0.8);
            this.buildScene();
        }
    }

    buildScene() {
        const s = this.scene;
        // Warm sunny nostalgic house lighting rig!
        const hemi = new THREE.HemisphereLight(0xfff5e4, 0x7c5c43, 1.05);
        s.add(hemi);
        this.hemiLight = hemi;

        const sun = new THREE.DirectionalLight(0xfff1d6, 1.35);
        sun.position.set(5.5, 9.0, 5.2);
        s.add(sun);
        this.sunLight = sun;

        const warmLamp = new THREE.PointLight(0xffd089, 1.5, 9.5);
        warmLamp.position.set(-2.35, 1.9, -2.55);
        s.add(warmLamp);
        this.lampLight = warmLamp;

        const discoL = new THREE.PointLight(0xff00a0, 0.0, 14);
        discoL.position.set(0, 3.3, 0);
        s.add(discoL);
        this.discoLight = discoL;

        // Honey-oak hardwood floor texture
        const floorTex = canvasTex(512, 512, (c, w, h) => {
            c.fillStyle = '#b47c4a'; c.fillRect(0, 0, w, h);
            for (let row = 0; row < 8; row++) {
                const y = row * 64;
                c.fillStyle = row % 2 ? '#a9703e' : '#bc8452';
                c.fillRect(0, y, w, 62);
                c.fillStyle = '#7c4c24';
                c.fillRect(0, y + 62, w, 2);
                const off = (row % 2) * 128;
                c.fillRect((off + 256) % w, y, 2, 64);
                c.fillStyle = 'rgba(255,230,190,0.08)';
                c.fillRect(0, y + 10, w, 6);
            }
        }).tex;
        floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
        floorTex.repeat.set(4, 3);
        const floor = addM(new THREE.PlaneGeometry(11.4, 8.2), mkMat(0xffffff, 0.65, 0.05, { map: floorTex }), 0, 0, 0.2, s);
        floor.rotation.x = -Math.PI / 2;

        // Cozy geometric living-room area rug
        const rugTex = canvasTex(512, 320, (c, w, h) => {
            c.fillStyle = '#1d4f6e'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#fbbf24'; c.lineWidth = 18; c.strokeRect(18, 18, w - 36, h - 36);
            c.strokeStyle = '#f87171'; c.lineWidth = 6; c.strokeRect(42, 42, w - 84, h - 84);
            c.fillStyle = '#fef3c7';
            for (let i = 0; i < 4; i++) {
                c.beginPath();
                const cx = 100 + i * 105, cy = h / 2;
                c.moveTo(cx, cy - 52); c.lineTo(cx + 38, cy); c.lineTo(cx, cy + 52); c.lineTo(cx - 38, cy);
                c.closePath(); c.fill();
            }
        }).tex;
        const rug = addM(new THREE.PlaneGeometry(5.6, 3.6), mkMat(0xffffff, 0.92, 0, { map: rugTex }), 0, 0.008, 0.15, s);
        rug.rotation.x = -Math.PI / 2;

        // Back wall + left/right walls with wainscoting & baseboard
        const wallM = mkMat(0xfef3dc, 0.85, 0.02);
        const wainM = mkMat(0xe7d3b4, 0.78, 0.04);
        const trimM = mkMat(0xf8fafc, 0.55, 0.04);
        boxM(11.4, 3.8, 0.2, wallM, 0, 1.9, -3.45, s);
        boxM(11.4, 0.92, 0.23, wainM, 0, 0.46, -3.44, s);
        boxM(11.4, 0.10, 0.26, trimM, 0, 0.94, -3.43, s);
        boxM(0.2, 3.8, 8.2, wallM, -5.2, 1.9, 0.2, s);
        boxM(0.24, 0.92, 8.2, wainM, -5.19, 0.46, 0.2, s);
        boxM(0.2, 3.8, 8.2, wallM, 5.2, 1.9, 0.2, s);
        boxM(0.24, 0.92, 8.2, wainM, 5.19, 0.46, 0.2, s);

        // Big Sunny Picture Window with backyard sky + drifting clouds + MAILMAN silhouette Easter egg!
        const winCv = canvasTex(512, 256, () => {});
        this.winCv = winCv;
        this.paintWindow();
        const winFrame = boxM(3.15, 1.55, 0.12, trimM, 0, 2.15, -3.32, s);
        this.winPane = addM(new THREE.PlaneGeometry(2.85, 1.28), new THREE.MeshBasicMaterial({ map: winCv.tex }), 0, 2.15, -3.24, s);
        boxM(0.08, 1.32, 0.16, trimM, 0, 2.15, -3.26, s);
        boxM(2.90, 0.08, 0.16, trimM, 0, 2.15, -3.26, s);
        winFrame.castShadow = false;

        // Flanking Framed Family Posters + Real "NO DOGS ON COUCH" Sign!
        const signTex = canvasTex(256, 160, (c, w, h) => {
            c.fillStyle = '#fffbeb'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#dc2626'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
            c.fillStyle = '#1e293b'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center';
            c.fillText('HOUSE RULE #1', w / 2, 46);
            c.fillStyle = '#dc2626'; c.font = 'bold 28px sans-serif';
            c.fillText('NO DOGS ON', w / 2, 92);
            c.fillText('THE COUCH!', w / 2, 128);
        }).tex;
        addM(new THREE.PlaneGeometry(1.15, 0.72), mkMat(0xffffff, 0.5, 0, { map: signTex }), -2.95, 2.15, -3.30, s);

        const codyArtTex = canvasTex(256, 256, (c, w, h) => {
            c.fillStyle = '#fde68a'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#0f172a';
            c.beginPath(); c.moveTo(74, 108); c.lineTo(62, 34); c.lineTo(108, 82); c.closePath(); c.fill();
            c.beginPath(); c.moveTo(182, 108); c.lineTo(194, 34); c.lineTo(148, 82); c.closePath(); c.fill();
            c.fillStyle = '#f472b6';
            c.beginPath(); c.moveTo(78, 102); c.lineTo(70, 50); c.lineTo(102, 84); c.closePath(); c.fill();
            c.beginPath(); c.moveTo(178, 102); c.lineTo(186, 50); c.lineTo(154, 84); c.closePath(); c.fill();
            c.fillStyle = '#0f172a'; c.beginPath(); c.arc(128, 134, 62, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ffffff'; c.fillRect(114, 72, 28, 66);
            c.beginPath(); c.ellipse(128, 160, 42, 28, 0, 0, Math.PI * 2); c.fill();
            [102, 154].forEach((ex) => { c.fillStyle = '#0f172a'; c.beginPath(); c.arc(ex, 122, 11, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 3, 118, 4, 0, Math.PI * 2); c.fill(); });
            c.fillStyle = '#0f172a'; c.beginPath(); c.ellipse(128, 150, 14, 9, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#dc2626'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center';
            c.fillText('MR. CODY', w / 2, 234);
        }).tex;
        addM(new THREE.PlaneGeometry(0.95, 0.95), mkMat(0xffffff, 0.45, 0, { map: codyArtTex }), 2.95, 2.18, -3.30, s);

        // ---- HERO PLUSH SECTIONAL COUCH (with 3 individually bouncing cushions!) ----
        const couchG = new THREE.Group();
        couchG.name = 'heroCouch';
        s.add(couchG);
        const fabricM = mkMat(0x2d6b66, 0.88, 0.02);
        const cushionM = mkMat(0x3a847e, 0.86, 0.02);
        const goldCushM = mkMat(0x40948c, 0.78, 0.06, { emissive: 0x0f766e, emissiveIntensity: 0.14 });
        const woodLeg = mkMat(0x5c3a21, 0.55, 0.05);
        // Legs + base frame
        [[-1.65, -2.8], [1.65, -2.8], [-1.65, -1.92], [1.65, -1.92]].forEach(([lx, lz]) => cylM(0.055, 0.04, 0.14, 10, woodLeg, lx, 0.07, lz, couchG));
        boxM(3.72, 0.26, 1.18, fabricM, 0, 0.26, -2.37, couchG);
        // Backrest + rolled armrests
        boxM(3.72, 0.88, 0.28, fabricM, 0, 0.78, -2.84, couchG);
        for (const side of [-1, 1]) {
            boxM(0.28, 0.54, 1.16, fabricM, side * 1.72, 0.56, -2.37, couchG);
            const roll = cylM(0.145, 0.145, 1.16, 14, fabricM, side * 1.72, 0.82, -2.37, couchG);
            roll.rotation.x = Math.PI / 2;
        }
        // Knitted cozy plaid throw blanket over right arm
        boxM(0.32, 0.34, 0.62, mkMat(0xd97706, 0.92, 0.01), 1.72, 0.72, -2.26, couchG);
        // 3 Individual bouncy seat cushions (center is secret loose cushion!)
        this.cushions = [];
        for (let ci = 0; ci < 3; ci++) {
            const cx = (ci - 1) * 1.05;
            const cm = boxM(1.01, 0.22, 0.88, ci === 1 ? goldCushM : cushionM, cx, 0.49, -2.28, couchG);
            cm.userData.interact = 'couch';
            this.cushions.push(cm);
            // Tufted back cushion
            const bc = boxM(0.98, 0.50, 0.22, cushionM, cx, 0.83, -2.66, couchG);
            bc.rotation.x = -0.14;
        }
        // Colorful throw pillows!
        const pCols = [0xf59e0b, 0xef4444, 0x38bdf8];
        [[-1.32, 0.76, -2.52, 0.3], [1.32, 0.76, -2.52, -0.3], [-0.45, 0.74, -2.56, 0.12]].forEach(([px, py, pz, rz], pi) => {
            const pil = boxM(0.36, 0.34, 0.14, mkMat(pCols[pi], 0.85), px, py, pz, couchG);
            pil.rotation.z = rz;
        });

        // ---- COFFEE TABLE + BISCUIT BOWL ----
        const oakM = mkMat(0x7c4c27, 0.48, 0.06);
        boxM(1.88, 0.08, 0.88, oakM, 0, 0.42, -0.02, s);
        [[-0.82, -0.36], [0.82, -0.36], [-0.82, 0.32], [0.82, 0.32]].forEach(([lx, lz]) => boxM(0.08, 0.42, 0.08, oakM, lx, 0.21, lz, s));
        // Biscuit bowl
        cylM(0.18, 0.13, 0.12, 16, mkMat(0xef4444, 0.3), -0.35, 0.52, -0.04, s).userData.interact = 'biscuits';
        for (let bi = 0; bi < 4; bi++) {
            boxM(0.09, 0.03, 0.045, mkMat(0xf59e0b, 0.6), -0.35 + Math.cos(bi * 1.6) * 0.06, 0.59, -0.04 + Math.sin(bi * 1.6) * 0.05, s).rotation.y = bi;
        }
        // Mug + magazine stack
        cylM(0.065, 0.06, 0.11, 12, mkMat(0x38bdf8, 0.25), 0.42, 0.515, 0.08, s);
        boxM(0.34, 0.04, 0.24, mkMat(0xfacc15, 0.5), 0.44, 0.48, -0.18, s).rotation.y = 0.22;

        // ---- ARMCHAIR & OTTOMAN ----
        const armM = mkMat(0xb45309, 0.85, 0.02);
        boxM(1.16, 0.44, 1.05, armM, -3.56, 0.28, 0.32, s);
        boxM(1.16, 0.62, 0.24, armM, -3.56, 0.72, -0.12, s);
        for (const sd of [-1, 1]) boxM(0.18, 0.46, 1.0, armM, -3.56 + sd * 0.52, 0.54, 0.32, s);
        // Ottoman
        cylM(0.46, 0.48, 0.38, 18, mkMat(0x4f46e5, 0.82), 3.22, 0.21, 0.65, s);
        cylM(0.42, 0.44, 0.08, 18, mkMat(0x6366f1, 0.8), 3.22, 0.42, 0.65, s);

        // ---- BRICK FIREPLACE & INTERACTIVE MANTEL CLOCK (left wall) ----
        const brickM = mkMat(0x9a3412, 0.90, 0.02);
        boxM(0.55, 1.55, 1.85, brickM, -4.92, 0.78, -0.92, s);
        boxM(0.68, 0.14, 2.08, oakM, -4.86, 1.62, -0.92, s);
        boxM(0.32, 0.78, 0.95, mkMat(0x11131a, 0.9), -4.76, 0.42, -0.92, s);
        this.fireMesh = addM(new THREE.ConeGeometry(0.26, 0.52, 8), mkEm(0xf97316, 2.2), -4.64, 0.36, -0.92, s);
        const clock = boxM(0.24, 0.34, 0.32, mkMat(0x78350f, 0.4), -4.78, 1.86, -0.92, s);
        clock.userData.interact = 'clock';
        this.clockFace = addM(new THREE.CircleGeometry(0.11, 16), mkEm(0xfef3c7, 0.8), -4.65, 1.88, -0.92, s);
        this.clockFace.rotation.y = Math.PI / 2;
        this.clockFace.userData.interact = 'clock';
        // Stockings!
        [-1.32, -0.92, -0.52].forEach((sz, idx) => boxM(0.08, 0.28, 0.16, mkMat([0xef4444, 0x22c55e, 0x38bdf8][idx], 0.85), -4.62, 1.38, sz, s));

        // ---- RETRO CRT TV STAND (right wall — switch channels for Secret Ch. 9!) ----
        boxM(0.75, 0.62, 1.95, oakM, 4.62, 0.31, -0.18, s);
        boxM(0.64, 0.88, 1.18, mkMat(0x1f2937, 0.45), 4.60, 1.05, -0.18, s).userData.interact = 'tv';
        this.tvCv = canvasTex(256, 192, () => {});
        this.paintTv();
        const tvScr = addM(new THREE.PlaneGeometry(0.96, 0.68), new THREE.MeshBasicMaterial({ map: this.tvCv.tex }), 4.26, 1.06, -0.18, s);
        tvScr.rotation.y = -Math.PI / 2;
        tvScr.userData.interact = 'tv';
        // Rabbit-ear antennas!
        for (const sd of [-1, 1]) {
            const ant = cylM(0.01, 0.01, 0.62, 6, mkMat(0xcbd5e1, 0.2, 0.9), 4.58, 1.72, -0.18 + sd * 0.18, s);
            ant.rotation.x = sd * 0.45;
        }

        // ---- INTERACTIVE TOY CHEST (back-right corner) ----
        const chestG = new THREE.Group();
        chestG.position.set(3.45, 0, -2.62);
        s.add(chestG);
        const cb = boxM(1.18, 0.56, 0.72, mkMat(0xea580c, 0.52), 0, 0.28, 0, chestG);
        cb.userData.interact = 'chest';
        this.chestLid = new THREE.Group();
        this.chestLid.position.set(0, 0.56, -0.36);
        chestG.add(this.chestLid);
        const lidMesh = boxM(1.22, 0.12, 0.76, mkMat(0xfacc15, 0.45), 0, 0.06, 0.36, this.chestLid);
        lidMesh.userData.interact = 'chest';

        // ---- CARDBOARD FORT BOX ("NO DOGS!") (back-left corner) ----
        const boxM2 = mkMat(0xc29362, 0.92, 0.01);
        boxM(1.18, 0.92, 0.95, boxM2, -3.75, 0.46, -2.52, s).userData.interact = 'fort';
        boxM(0.56, 0.56, 0.05, mkMat(0x27190e, 0.95), -3.75, 0.29, -2.04, s).userData.interact = 'fort';
        const fortSign = canvasTex(256, 96, (c, w, h) => {
            c.fillStyle = '#d4a373'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#1e293b'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center';
            c.fillText('FORT MAX', w / 2, 42);
            c.fillStyle = '#dc2626'; c.font = 'bold 26px sans-serif';
            c.fillText('NO DOGS!', w / 2, 78);
        }).tex;
        addM(new THREE.PlaneGeometry(0.92, 0.34), mkMat(0xffffff, 0.85, 0, { map: fortSign }), -3.75, 0.76, -2.03, s);

        // ---- INTERACTIVE FLOOR LAMP (3 toggles = DISCO ZOOMIES!) ----
        cylM(0.24, 0.28, 0.06, 14, mkMat(0x334155, 0.4, 0.6), -2.35, 0.03, -2.65, s);
        cylM(0.04, 0.04, 1.72, 10, mkMat(0xcbd5e1, 0.25, 0.8), -2.35, 0.88, -2.65, s).userData.interact = 'lamp';
        this.lampShade = addM(new THREE.CylinderGeometry(0.22, 0.38, 0.42, 16), mkEm(0xfef08a, 0.9), -2.35, 1.72, -2.65, s);
        this.lampShade.userData.interact = 'lamp';

        // ---- POTTED FICUS PLANT (wobbles when bumped!) ----
        this.plantG = new THREE.Group();
        this.plantG.position.set(2.42, 0, -2.72);
        s.add(this.plantG);
        cylM(0.24, 0.18, 0.38, 12, mkMat(0xb45309, 0.7), 0, 0.19, 0, this.plantG);
        cylM(0.045, 0.06, 0.95, 8, woodLeg, 0, 0.78, 0, this.plantG);
        [[0, 1.25, 0, 0.36], [-0.22, 1.12, 0.12, 0.25], [0.22, 1.16, -0.08, 0.26]].forEach(([x, y, z, r]) => {
            sphM(r, mkMat(0x16a34a, 0.75), x, y, z, this.plantG, 12);
        });

        // ---- CEILING FAN (spins faster during Zoomies!) ----
        this.fanG = new THREE.Group();
        this.fanG.position.set(0, 3.62, -0.2);
        s.add(this.fanG);
        cylM(0.16, 0.16, 0.14, 14, mkMat(0x78350f, 0.5), 0, 0, 0, this.fanG);
        for (let fi = 0; fi < 4; fi++) {
            const b = boxM(1.35, 0.03, 0.22, oakM, 0, -0.03, 0, this.fanG);
            b.rotation.y = (fi * Math.PI) / 2;
        }

        // ---- SLIPPERY SOCK TRAP ----
        const sockG = new THREE.Group();
        const sockM = mkMat(0xf472b6, 0.85, 0.05, { emissive: 0xbe185d, emissiveIntensity: 0.2 });
        boxM(0.26, 0.07, 0.13, sockM, -0.05, 0.04, 0, sockG);
        boxM(0.13, 0.07, 0.22, sockM, 0.10, 0.04, 0.07, sockG);
        boxM(0.06, 0.075, 0.14, mkMat(0xffffff, 0.8), -0.18, 0.04, 0, sockG);
        sockG.position.set(this.sockTrap.x, 0.01, this.sockTrap.z);
        s.add(sockG);
        this.sockTrap.mesh = sockG;

        // ---- HIDDEN COLLECTIBLE RELICS (glowing gently!) ----
        this.relicMeshes = {};
        HOUSE_RELICS.forEach((rl) => {
            const m = buildCollectibleMesh(rl.id);
            m.position.set(rl.x, rl.y, rl.z);
            m.visible = !rl.secret && !(sec() && sec().hasCollectible(rl.id));
            s.add(m);
            this.relicMeshes[rl.id] = { meta: rl, mesh: m, spawned: !rl.secret };
        });

        // ---- UFO SAUCER FLYOVER (Easter Egg!) ----
        this.ufoMesh = buildUfoSaucer();
        this.ufoMesh.visible = false;
        s.add(this.ufoMesh);

        // ---- CHARACTERS ----
        this.brothers[0].mesh = buildBrother('max');
        this.brothers[1].mesh = buildBrother('leo');
        this.brothers.forEach((b) => { b.mesh.position.set(b.x, b.y, b.z); s.add(b.mesh); });
        this.cody.mesh = buildMrCody({ variant: 'normal' });
        this.cody.mesh.position.set(this.cody.x, this.cody.y, this.cody.z);
        s.add(this.cody.mesh);
    }

    paintWindow() {
        if (!this.winCv) return;
        const { ctx: c, cv, tex } = this.winCv;
        const w = cv.width, h = cv.height;
        const phase = (this.round - 1) % 3; // 0 Sunny Day -> 1 Golden Sunset -> 2 Starry Night
        const sky = c.createLinearGradient(0, 0, 0, h);
        if (phase === 0) { sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#bae6fd'); }
        else if (phase === 1) { sky.addColorStop(0, '#7c3aed'); sky.addColorStop(0.55, '#fb7185'); sky.addColorStop(1, '#fde047'); }
        else { sky.addColorStop(0, '#090f24'); sky.addColorStop(1, '#1e2959'); }
        c.fillStyle = sky; c.fillRect(0, 0, w, h);

        if (phase === 2 || this.midnightT > 0) {
            c.fillStyle = '#fef08a';
            c.beginPath(); c.arc(390, 56, 26, 0, Math.PI * 2); c.fill();
            for (let i = 0; i < 18; i++) {
                c.fillRect((i * 53 + 17) % w, (i * 29 + 11) % 130, 3, 3);
            }
        } else {
            c.fillStyle = '#fde047';
            c.beginPath(); c.arc(phase === 1 ? 180 : 410, phase === 1 ? 132 : 54, 30, 0, Math.PI * 2); c.fill();
            c.fillStyle = 'rgba(255,255,255,0.85)';
            const cx = ((this.t * 16) % (w + 160)) - 80;
            c.beginPath(); c.arc(cx, 66, 26, 0, Math.PI * 2); c.arc(cx + 28, 60, 32, 0, Math.PI * 2); c.arc(cx + 60, 68, 22, 0, Math.PI * 2); c.fill();
        }
        // Green lawn & picket fence!
        c.fillStyle = phase === 2 ? '#14532d' : '#22c55e';
        c.fillRect(0, h - 54, w, 54);
        c.fillStyle = phase === 2 ? '#94a3b8' : '#f8fafc';
        for (let px = 0; px < w; px += 28) c.fillRect(px, h - 82, 16, 46);
        c.fillRect(0, h - 68, w, 8);

        // RARE MAILMAN SILHOUETTE!
        if (this.mailmanActive) {
            const mx = ((this.mailmanX + 6) / 12) * w;
            c.fillStyle = '#1e3a8a';
            c.fillRect(mx - 18, h - 126, 36, 56);
            c.beginPath(); c.arc(mx, h - 140, 16, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#60a5fa';
            c.fillRect(mx - 14, h - 154, 34, 9);
            c.fillStyle = '#fef3c7';
            c.fillRect(mx + 14, h - 110, 26, 18); // envelope stack!
        }
        tex.needsUpdate = true;
    }

    paintTv() {
        if (!this.tvCv) return;
        const { ctx: c, cv, tex } = this.tvCv;
        const w = cv.width, h = cv.height;
        const ch = this.tvChannel % 3;
        if (ch === 0) {
            c.fillStyle = '#1d4ed8'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#fde047'; c.font = 'bold 24px monospace'; c.textAlign = 'center';
            c.fillText('CH 1 · PUP TV', w / 2, 40);
            const px = ((this.t * 95) % (w + 60)) - 30;
            c.fillStyle = '#f8fafc'; c.fillRect(px, 95, 36, 26);
            c.fillStyle = '#0f172a'; c.fillRect(px + 22, 84, 18, 18);
            c.fillStyle = '#22c55e'; c.fillRect(0, h - 38, w, 38);
        } else if (ch === 1) {
            c.fillStyle = '#7e22ce'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#00f3ff'; c.font = 'bold 22px monospace'; c.textAlign = 'center';
            c.fillText('CH 4 · CYBERPAW', w / 2, 54);
            c.strokeStyle = '#ff00a0'; c.lineWidth = 4;
            c.strokeRect(48 + Math.sin(this.t * 4) * 18, 86, 160, 62);
            c.fillStyle = '#fde047'; c.fillText('SECURE UR PAW', w / 2, 126);
        } else {
            // SECRET CHANNEL 9!!
            c.fillStyle = '#050914'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#39ff14'; c.font = 'bold 26px monospace'; c.textAlign = 'center';
            c.fillText('★ CH 9 SECRET ★', w / 2, 52);
            c.fillStyle = '#ff2bb5'; c.font = 'bold 20px monospace';
            c.fillText('TRY: L-L-R-R-L-R', w / 2, 102);
            c.fillStyle = '#fde047'; c.font = 'bold 16px monospace';
            c.fillText('IN 3D PINBALL!!', w / 2, 134);
            c.fillStyle = '#00f3ff'; c.font = 'bold 14px monospace';
            c.fillText('OR TYPE B-O-N-E HERE!', w / 2, 166);
        }
        tex.needsUpdate = true;
    }

    pushBubble(who, text, col = '#fde047', dur = 2.4) {
        this.bubbles = this.bubbles.filter((b) => b.who !== who);
        this.bubbles.push({ who, text, col, t: 0, dur });
    }
    notifyToast(icon, title, sub) {
        this.toast = { icon, title, sub, t: 3.4 };
        sfx('secret');
    }
    flash(msg, dur = 1.6) { this.flashMsg = msg; this.flashT = dur; }

    spawnBurst(x, y, z, col = 0xfde047, n = 10) {
        if (this.headless || !this.scene) return;
        const geo = new THREE.SphereGeometry(0.055, 6, 6);
        const mat = mkEm(col, 2.0);
        for (let i = 0; i < n && this.particles.length < 70; i++) {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            this.scene.add(m);
            const a = Math.random() * Math.PI * 2;
            const sp = rand(1.2, 3.6);
            this.particles.push({ mesh: m, vx: Math.cos(a) * sp, vy: rand(2.2, 5.0), vz: Math.sin(a) * sp, life: rand(0.45, 0.85) });
        }
    }

    spawnSecretRelic(id, x, y, z) {
        const entry = this.relicMeshes && this.relicMeshes[id];
        if (entry) {
            entry.spawned = true;
            entry.mesh.visible = true;
            if (x !== undefined) entry.mesh.position.set(x, y, z);
            this.spawnBurst(entry.mesh.position.x, entry.mesh.position.y + 0.2, entry.mesh.position.z, 0xfde047, 14);
        }
    }

    collectRelic(id) {
        if (this.collectedLocal.has(id)) return false;
        this.collectedLocal.add(id);
        const entry = this.relicMeshes && this.relicMeshes[id];
        if (entry) entry.mesh.visible = false;
        this.score += 500 * this.mult;
        const sv = sec();
        const fresh = sv ? sv.unlockCollectible(id) : true;
        const meta = sv ? sv.COLLECTIBLES.find((c) => c.id === id) : null;
        this.notifyToast(meta ? meta.icon : '⭐', fresh ? 'SECRET RELIC FOUND!' : 'BONUS RELIC!', (meta ? meta.name : id) + ' +' + (500 * this.mult));
        sfx('chime');
        if (sv && id === 'cody_squeaky_duck' && sv.unlockModel('sir_quacks')) this.queuePopup('sir_quacks');
        if (sv && id === 'cody_lost_remote' && sv.unlockModel('couch_goblin')) this.queuePopup('couch_goblin');
        return true;
    }

    queuePopup(modelId) {
        this.popupQueue.push(modelId);
        if (!this.activePopup) this.activePopup = { id: this.popupQueue.shift(), t: 0, dur: 4.2 };
    }

    onSecretKey(ch) {
        if (!ch || ch.length !== 1) return;
        this.keyBuf = (this.keyBuf + ch.toUpperCase()).slice(-8);
        if (this.keyBuf.endsWith('BONE') || this.keyBuf.endsWith('CODY')) {
            this.keyBuf = '';
            this.triggerBiscuitRain();
        }
    }

    triggerBiscuitRain() {
        this.ufoT = 7.0;
        if (this.ufoMesh) this.ufoMesh.visible = true;
        sfx('ufo');
        this.flash('🛸 MEGA BISCUIT RAIN!! 🦴', 3.0);
        const sv = sec();
        if (sv) {
            sv.unlockSecret('sec_code_cody');
            if (sv.unlockModel('ufo_saucer')) this.queuePopup('ufo_saucer');
        }
        this.spawnSecretRelic('cody_golden_biscuit', -1.85, 0.55, 1.85);
        for (let i = 0; i < 10; i++) {
            const x = rand(-3.5, 3.5), z = rand(-1.0, 2.5);
            const m = (!this.headless && this.scene) ? boxM(0.24, 0.08, 0.09, mkEm(0xfde047, 1.5), x, rand(3.5, 6.2), z, this.scene) : null;
            this.biscuitRain.push({ x, y: rand(3.5, 6.2), z, mesh: m, taken: false });
        }
        this.cody.state = 'DISTRACTED';
        this.cody.stateT = 5.0;
        this.cody.alertIcon = '🦴!';
        this.cody.alertT = 2.0;
    }

    interactProp(kind) {
        const sv = sec();
        if (kind === 'lamp') {
            this.lampClicks++;
            sfx('blip');
            if (this.lampClicks % 3 === 0) {
                this.discoT = 16.0;
                playMusic('sorrydisco');
                this.flash('🪩 DISCO ZOOMIES!! 🪩', 2.8);
                if (this.lampShade) this.lampShade.material.emissive.setHex(0xff00a0);
                if (sv) sv.unlockSecret('sec_disco_lamp');
                sfx('disco');
                this.cody.state = 'ZOOMIES'; this.cody.stateT = 6.0;
            } else {
                this.flash('LAMP CLICK (' + (this.lampClicks % 3) + '/3)', 0.9);
            }
        } else if (kind === 'clock') {
            this.clockClicks++;
            this.midnightT = 12.0;
            sfx('chime');
            this.flash('🕛 DONG! MIDNIGHT ZOOMIES!', 2.6);
            this.spawnBurst(-4.6, 1.9, -0.92, 0xfde047, 16);
            if (sv) {
                sv.unlockSecret('sec_midnight_clock');
                if (sv.unlockModel('grandpa_cody')) this.queuePopup('grandpa_cody');
            }
            this.paintWindow();
            this.cody.state = 'ZOOMIES'; this.cody.stateT = 5.0;
        } else if (kind === 'tv') {
            this.tvChannel = (this.tvChannel + 1) % 3;
            sfx('select');
            this.paintTv();
            if (this.tvChannel === 2) {
                this.flash('📡 SECRET CH.9 UNLOCKED!', 2.6);
                if (sv) {
                    sv.unlockSecret('sec_tv_channel');
                    if (sv.unlockModel('geddy_cat')) this.queuePopup('geddy_cat');
                }
                if (this.mult >= 5) this.spawnSecretRelic('cody_couch_crown', 0, 1.25, -2.35);
            } else {
                this.flash('TV CHANNEL ' + (this.tvChannel === 0 ? '1' : '4'), 1.0);
            }
        } else if (kind === 'chest') {
            sfx('squeak');
            if (this.chestLid) this.chestLid.rotation.x = -1.15;
            this.decoyAmmo = Math.min(4, this.decoyAmmo + 1);
            this.flash('🦆 +1 SQUEAKY DECOY! (Press T)', 1.8);
            this.spawnSecretRelic('cody_squeaky_duck', 3.45, 0.85, -2.10);
            this.spawnBurst(3.45, 0.8, -2.5, 0xfacc15, 12);
        } else if (kind === 'biscuits') {
            this.decoyAmmo = Math.min(5, this.decoyAmmo + 2);
            this.score += 100 * this.mult;
            sfx('eat');
            this.flash('🦴 GRABBED BISCUITS! +2 DECOYS', 1.4);
        } else if (kind === 'fort') {
            this.fortHideT = 3.2;
            sfx('blip');
            this.flash('📦 HIDING IN FORT MAX!', 2.0);
            this.spawnSecretRelic('cody_secret_cart', -3.75, 0.35, -1.75);
        } else if (kind === 'couch') {
            this.couchStomps++;
            this.cushionVel[1] -= 3.2;
            sfx('boing');
            if (this.couchStomps >= 3) {
                this.couchStomps = 0;
                this.spawnBurst(0, 0.8, -2.3, 0xfde047, 16);
                this.spawnSecretRelic('cody_lost_remote', 0, 0.92, -2.15);
                this.spawnSecretRelic('cody_golden_biscuit', -0.75, 0.82, -2.10);
                if (sv) {
                    sv.unlockSecret('sec_couch_stomp');
                    if (sv.unlockModel('couch_goblin')) this.queuePopup('couch_goblin');
                }
                this.flash('🛋️ COUCH STOMP SECRET!!', 2.4);
            }
        }
    }

    tossDecoy(b) {
        if (this.decoyAmmo <= 0) { this.flash('NO DECOYS — CHECK TOY CHEST!', 1.2); return false; }
        this.decoyAmmo--;
        const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
        const mesh = (!this.headless && this.scene) ? buildSirQuacks() : null;
        if (mesh) { mesh.scale.setScalar(0.55); this.scene.add(mesh); }
        this.decoy = {
            x: b.x + fx * 0.4, y: 0.45, z: b.z + fz * 0.4,
            vx: fx * 5.2, vy: 3.6, vz: fz * 5.2, life: 5.5, mesh
        };
        sfx('squeak');
        this.cody.state = 'DISTRACTED';
        this.cody.stateT = 4.6;
        this.cody.alertIcon = '🦆?!';
        this.cody.alertT = 1.6;
        this.pushBubble(b.id, 'FETCH, MR. CODY!', '#38bdf8', 1.6);
        return true;
    }

    resolveObstacles(ent, rad = 0.28) {
        ent.x = clamp(ent.x, ROOM.x0 + rad, ROOM.x1 - rad);
        ent.z = clamp(ent.z, ROOM.z0 + rad, ROOM.z1 - rad);
        for (const ob of OBSTACLES) {
            const cx = clamp(ent.x, ob.x0, ob.x1);
            const cz = clamp(ent.z, ob.z0, ob.z1);
            const dx = ent.x - cx, dz = ent.z - cz;
            const d = Math.hypot(dx, dz);
            if (d < rad) {
                if (d > 0.0001) {
                    ent.x = cx + (dx / d) * rad;
                    ent.z = cz + (dz / d) * rad;
                } else {
                    const dl = Math.abs(ent.x - ob.x0), dr = Math.abs(ob.x1 - ent.x);
                    const dt = Math.abs(ent.z - ob.z0), db = Math.abs(ob.z1 - ent.z);
                    const m = Math.min(dl, dr, dt, db);
                    if (m === dl) ent.x = ob.x0 - rad;
                    else if (m === dr) ent.x = ob.x1 + rad;
                    else if (m === dt) ent.z = ob.z0 - rad;
                    else ent.z = ob.z1 + rad;
                }
            }
        }
    }

    inCouchXZ(x, z, pad = 0) {
        return x >= COUCH.x0 - pad && x <= COUCH.x1 + pad && z >= COUCH.z0 - pad && z <= COUCH.z1 + pad;
    }

    brotherJump(b) {
        if (b.jumping) return false;
        b.jumping = true;
        b.vy = b.jumpV;
        if (b.onCouch) {
            // Leap OFF the couch — restarts the chase with escalated round!
            b.onCouch = false;
            b.wasOnCouch = false;
            b.vz = 3.2;
            b.z = Math.max(b.z, COUCH.z1 + 0.14);
            b.couchTime = 0;
            sfx('boing');
            this.pushBubble(b.id, pick(JUMP_OFF_LINES).replace('{R}', String(this.round)), '#4ade80', 1.8);
            this.cody.state = 'LOCKED_ON';
            this.cody.alertIcon = '!';
            this.cody.alertT = 1.0;
            Voice.bark(1.18, 0.36);
            return true;
        }
        // Near couch? Auto-vault boost toward the plush cushions!
        if (dist2(b.x, b.z, clamp(b.x, COUCH.x0 + 0.2, COUCH.x1 - 0.2), COUCH.z1) < 1.18) {
            b.vaultT = 0.38;
            b.vy = 6.9;
            b.vz = -3.8;
        }
        sfx('boing');
        return true;
    }

    onLandOnCouch(b) {
        b.jumping = false;
        b.onCouch = true;
        b.y = COUCH.seatY;
        b.yaw = 0; // Turn toward Mr. Cody & camera with big grin while shouting!
        b.vy = 0;
        const cIdx = clamp(Math.floor((b.x + 1.55) / 1.05), 0, 2);
        this.cushionVel[cIdx] -= 4.2;
        sfx('couch');
        this.spawnBurst(b.x, COUCH.seatY + 0.1, b.z, 0xfef08a, 8);

        if (!b.wasOnCouch) {
            // Brand-new escape onto couch -> SORRY MR. CODY!!
            b.wasOnCouch = true;
            b.escapes++;
            this.escapes++;
            const bank = Math.round(Math.max(150, this.darePts) * this.mult);
            this.darePts = 0;
            this.score += bank;
            this.bankedScore += bank;
            this.round++;
            this.mult = Math.min(10, this.mult + 1);
            if (this.mult > this.bestMult) this.bestMult = this.mult;
            this.cody.speed = Math.min(4.05, 2.45 + (this.round - 1) * 0.20);
            const line = this.escapes === 1 ? 'SORRY MR. CODY!' : pick(SORRY_LINES);
            this.pushBubble(b.id, line, '#fde047', 2.8);
            Voice.say('Sorry Mr. Cody!', b.id);
            this.flash('"' + line + '"  +' + bank, 2.4);
            this.cody.state = 'COUCH_WAIT';
            this.cody.stateT = 2.6;
            this.cody.alertIcon = '?';
            this.cody.alertT = 2.2;
            const sv = sec();
            if (sv) {
                sv.bumpStat('sorryEscapes', 1);
                if (b.escapes >= 3 && sv.unlockModel(b.id === 'max' ? 'brother_max' : 'brother_leo')) {
                    this.queuePopup(b.id === 'max' ? 'brother_max' : 'brother_leo');
                }
                if (this.round >= 6 && sv.unlockModel('golden_cody')) this.queuePopup('golden_cody');
                if (this.score >= 1500 && sv.unlockModel('iggy_hero')) this.queuePopup('iggy_hero');
            }
            if (this.mult >= 5 && this.tvChannel === 2) {
                this.spawnSecretRelic('cody_couch_crown', 0, 1.25, -2.35);
            }
            if (!this.headless) this.paintWindow();
            // Other AI brother joins in cheering on the couch occasionally
            if (!this.twoPlayer && !this.brothers[1 - this.activeIdx].onCouch) {
                const ally = this.brothers[1 - this.activeIdx];
                if (dist2(ally.x, ally.z, 0, COUCH.z1) < 2.2) {
                    ally.z = Math.max(ally.z, COUCH.z1 - 0.15);
                }
            }
        } else {
            // Re-jumping / stomping ON the couch!
            this.couchStomps++;
            this.tauntCount++;
            this.score += 50 * this.mult;
            if (this.couchStomps >= 3) {
                this.interactProp('couch');
            } else {
                this.pushBubble(b.id, pick(TAUNT_LINES), '#38bdf8', 1.6);
                sfx('giggle');
            }
        }
    }

    tryInteractNear(b) {
        if (b.onCouch && Math.abs(b.x) < 0.7) { this.interactProp('couch'); return true; }
        const pts = [
            ['lamp', -2.35, -2.65, 1.25],
            ['clock', -4.60, -0.92, 1.45],
            ['tv', 4.30, -0.18, 1.55],
            ['chest', 3.45, -2.55, 1.55],
            ['biscuits', -0.35, -0.04, 1.35],
            ['fort', -3.75, -2.25, 1.45]
        ];
        for (const [k, px, pz, r] of pts) {
            if (dist2(b.x, b.z, px, pz) <= r) { this.interactProp(k); return true; }
        }
        return false;
    }

    stepBrotherAI(b, dt, isAttract) {
        // AI companion (or attract demo): runs playfully away from Mr. Cody and jumps onto couch!
        const dCody = dist2(b.x, b.z, this.cody.x, this.cody.z);
        if (b.onCouch) {
            b.couchTime += dt;
            if (b.couchTime > (isAttract ? 2.6 : 4.2)) {
                this.brotherJump(b);
            }
            b.vx = 0; b.vz = 0;
            return;
        }
        let tx, tz;
        if (dCody < 1.85 || (isAttract && Math.sin(this.t * 0.6 + (b.id === 'max' ? 0 : 2)) > 0.25)) {
            tx = b.id === 'max' ? -0.9 : 0.9;
            tz = COUCH.z1 + 0.1;
            if (dist2(b.x, b.z, tx, COUCH.z1) < 0.95 && !b.jumping) this.brotherJump(b);
        } else {
            const awayX = b.x - this.cody.x, awayZ = b.z - this.cody.z;
            const len = Math.hypot(awayX, awayZ) || 1;
            tx = clamp(b.x + (awayX / len) * 2.4 + Math.cos(this.t * 1.4 + (b.id === 'max' ? 0 : 3)) * 1.3, ROOM.x0 + 0.8, ROOM.x1 - 0.8);
            tz = clamp(b.z + (awayZ / len) * 2.0 + Math.sin(this.t * 1.2) * 1.1, COUCH.z1 + 0.6, ROOM.z1 - 0.6);
        }
        const dx = tx - b.x, dz = tz - b.z;
        const d = Math.hypot(dx, dz) || 1;
        const sp = b.speed * 0.84;
        b.vx = (dx / d) * sp; b.vz = (dz / d) * sp;
    }

    step(dt, input) {
        if (this.paused || this.over) return;
        this.t += dt;
        if (this.flashT > 0) this.flashT = Math.max(0, this.flashT - dt);
        if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
        if (this.discoT > 0) {
            this.discoT = Math.max(0, this.discoT - dt);
            if (this.discoT <= 0 && this.lampShade) {
                this.lampShade.material.emissive.setHex(0xfef08a);
                playMusic('sorrycody');
            }
        }
        if (this.midnightT > 0) {
            this.midnightT = Math.max(0, this.midnightT - dt);
            if (this.midnightT <= 0 && !this.headless) this.paintWindow();
        }
        if (this.fortHideT > 0) this.fortHideT = Math.max(0, this.fortHideT - dt);
        if (this.ufoT > 0) {
            this.ufoT = Math.max(0, this.ufoT - dt);
            if (this.ufoMesh) {
                this.ufoMesh.visible = this.ufoT > 0;
                this.ufoMesh.position.set(Math.sin(this.t * 1.4) * 3.1, 2.55 + Math.sin(this.t * 4) * 0.14, -0.3 + Math.cos(this.t * 1.1) * 1.5);
                this.ufoMesh.rotation.y += dt * 2.5;
            }
        }
        if (this.toast) { this.toast.t -= dt; if (this.toast.t <= 0) this.toast = null; }
        if (this.activePopup) {
            this.activePopup.t += dt;
            if (this.activePopup.t >= this.activePopup.dur) {
                this.activePopup = this.popupQueue.length ? { id: this.popupQueue.shift(), t: 0, dur: 4.2 } : null;
            }
        }
        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            this.bubbles[i].t += dt;
            if (this.bubbles[i].t >= this.bubbles[i].dur) this.bubbles.splice(i, 1);
        }

        // Mailman rare silhouette event!
        if (!this.mailmanActive && this.mode === 'PLAY' && Math.random() < dt * 0.015) {
            this.mailmanActive = true;
            this.mailmanX = -6.0;
            this.cody.state = 'ZOOMIES';
            this.cody.stateT = 5.5;
            this.cody.alertIcon = '📬!!';
            this.cody.alertT = 2.6;
            Voice.bark(1.28, 0.45);
            this.flash('📬 MAILMAN AT THE WINDOW! ZOOMIES!', 2.6);
            const sv = sec(); if (sv) sv.unlockSecret('sec_mailman');
        }
        if (this.mailmanActive) {
            this.mailmanX += dt * 1.85;
            if (!this.headless) this.paintWindow();
            if (this.mailmanX > 6.2) { this.mailmanActive = false; if (!this.headless) this.paintWindow(); }
        }

        // Player switching
        if (input && this.mode === 'PLAY' && !this.twoPlayer && input.hit('switch')) {
            this.activeIdx = 1 - this.activeIdx;
            sfx('select');
            this.flash('CONTROLLING ' + this.brothers[this.activeIdx].name + '!', 1.1);
        }
        if (input && input.hit('cam')) {
            this.camMode = (this.camMode + 1) % 4;
            sfx('blip');
        }

        // Step brothers
        this.brothers.forEach((b, idx) => {
            if (b.dashCd > 0) b.dashCd -= dt;
            if (b.dashT > 0) b.dashT -= dt;
            if (b.invT > 0) b.invT -= dt;
            if (b.vaultT > 0) b.vaultT -= dt;
            const isP1 = this.mode === 'PLAY' && ((!this.twoPlayer && idx === this.activeIdx) || (this.twoPlayer && idx === 0));
            const isP2 = this.mode === 'PLAY' && this.twoPlayer && idx === 1;

            if ((isP1 || isP2) && input) {
                const mx = isP2 ? ((input.down('p2r') ? 1 : 0) - (input.down('p2l') ? 1 : 0)) : ((input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0));
                const mz = isP2 ? ((input.down('p2d') ? 1 : 0) - (input.down('p2u') ? 1 : 0)) : ((input.down('down') ? 1 : 0) - (input.down('up') ? 1 : 0));
                const len = Math.hypot(mx, mz);
                const multSp = b.dashT > 0 ? 1.85 : 1.0;
                if (len > 0) {
                    const tx = (mx / len) * b.speed * multSp;
                    const tz = (mz / len) * b.speed * multSp;
                    b.vx = lerp(b.vx, tx, clamp(dt * 14, 0, 1));
                    b.vz = lerp(b.vz, tz, clamp(dt * 14, 0, 1));
                } else {
                    b.vx *= Math.pow(0.02, dt);
                    b.vz *= Math.pow(0.02, dt);
                }
                if (input.hit(isP2 ? 'p2jump' : 'jump')) this.brotherJump(b);
                if (input.hit(isP2 ? 'p2dash' : 'dash') && b.dashCd <= 0) {
                    b.dashT = 0.28; b.dashCd = 1.0; b.invT = Math.max(b.invT, 0.24);
                    sfx('boost');
                }
                if (input.hit('interact')) this.tryInteractNear(b);
                if (input.hit('decoy')) this.tossDecoy(b);
            } else {
                this.stepBrotherAI(b, dt, this.mode === 'ATTRACT');
            }

            // Apply horizontal motion + couch bounds
            const prevY = b.y;
            b.x += b.vx * dt;
            b.z += b.vz * dt;
            if (b.onCouch) {
                b.x = clamp(b.x, COUCH.x0 + 0.28, COUCH.x1 - 0.28);
                b.z = clamp(b.z, COUCH.z0 + 0.35, COUCH.z1 - 0.14);
                b.couchTime += dt;
                // Antsy couch timer encourages restarting chase!
                if (this.mode === 'PLAY' && b.couchTime > 9.5 && !b.jumping) {
                    this.brotherJump(b);
                }
            } else {
                if (!b.jumping && this.inCouchXZ(b.x, b.z, 0.14)) {
                    b.z = COUCH.z1 + 0.16;
                }
                this.resolveObstacles(b, 0.28);
            }

            // Vertical jump arc & landing on couch or floor
            if (b.jumping) {
                b.vy -= 16.5 * dt;
                b.y += b.vy * dt;
                if (b.vaultT > 0) b.z -= 1.2 * dt;
                if (b.vy < 0 && this.inCouchXZ(b.x, b.z, 0.18) && prevY >= COUCH.seatY - 0.14 && b.y <= COUCH.seatY) {
                    b.jumping = false;
                    this.onLandOnCouch(b);
                } else if (b.y <= 0) {
                    b.y = 0; b.vy = 0; b.jumping = false;
                    if (b.onCouch) { b.onCouch = false; b.wasOnCouch = false; }
                    b.z = Math.max(b.z, this.inCouchXZ(b.x, b.z, 0.05) ? COUCH.z1 + 0.22 : b.z);
                }
            }

            // Facing & Run Animation
            const sp = Math.hypot(b.vx, b.vz);
            if (b.onCouch) {
                const lookCody = Math.atan2(this.cody.x - b.x, this.cody.z - b.z);
                b.yaw = lerp(b.yaw, b.yaw + wrapAngle(lookCody - b.yaw), clamp(dt * 10, 0, 1));
            } else if (sp > 0.2) {
                b.yaw = lerp(b.yaw, b.yaw + wrapAngle(Math.atan2(b.vx, b.vz) - b.yaw), clamp(dt * 14, 0, 1));
            }
            b.anim += dt * (b.onCouch ? 5.5 : 4.0 + sp * 3.1);

            // Sock kick interaction!
            if (!this.sockTrap.kicked && dist2(b.x, b.z, this.sockTrap.x, this.sockTrap.z) < 0.45 && sp > 1.2) {
                this.sockTrap.kicked = true;
                this.sockTrap.vx = (b.vx / sp) * 5.8;
                this.sockTrap.vz = (b.vz / sp) * 5.8;
                sfx('blip');
                this.flash('🧦 KICKED SLIPPERY SOCK!', 1.2);
            }

            // Relic pickup!
            if (this.mode === 'PLAY' && this.relicMeshes) {
                for (const id of Object.keys(this.relicMeshes)) {
                    const e = this.relicMeshes[id];
                    if (e.spawned && !this.collectedLocal.has(id) && dist2(b.x, b.z, e.mesh.position.x, e.mesh.position.z) < 0.65 && Math.abs(b.y - e.mesh.position.y) < 0.85) {
                        this.collectRelic(id);
                    }
                }
            }
            // Biscuit rain pickup!
            for (const br of this.biscuitRain) {
                if (!br.taken && br.y < 0.5 && dist2(b.x, b.z, br.x, br.z) < 0.65) {
                    br.taken = true;
                    if (br.mesh && this.scene) this.scene.remove(br.mesh);
                    this.score += 120 * this.mult;
                    sfx('eat');
                }
            }
            // Fort auto-hide secret!
            if (dist2(b.x, b.z, -3.75, -1.9) < 0.72) {
                this.spawnSecretRelic('cody_secret_cart', -3.75, 0.35, -1.65);
            }
        });

        // Dare meter climbs while active brother stays off couch near Mr. Cody!
        if (this.mode === 'PLAY') {
            const p = this.brothers[this.activeIdx];
            if (!p.onCouch) {
                const d = dist2(p.x, p.z, this.cody.x, this.cody.z);
                const rate = d < 2.2 ? 95 : 35;
                this.darePts = Math.min(2500, this.darePts + rate * dt);
            }
        }

        // Update sock trap physics
        if (this.sockTrap.kicked) {
            this.sockTrap.x += this.sockTrap.vx * dt;
            this.sockTrap.z += this.sockTrap.vz * dt;
            this.sockTrap.vx *= Math.pow(0.18, dt);
            this.sockTrap.vz *= Math.pow(0.18, dt);
            this.sockTrap.spin += dt * 10;
            if (Math.hypot(this.sockTrap.vx, this.sockTrap.vz) < 0.2) this.sockTrap.kicked = false;
            this.sockTrap.x = clamp(this.sockTrap.x, ROOM.x0 + 0.35, ROOM.x1 - 0.35);
            this.sockTrap.z = clamp(this.sockTrap.z, ROOM.z0 + 0.35, ROOM.z1 - 0.35);
        }

        // Update decoy physics
        if (this.decoy) {
            this.decoy.life -= dt;
            this.decoy.x += this.decoy.vx * dt;
            this.decoy.z += this.decoy.vz * dt;
            this.decoy.vy -= 14 * dt;
            this.decoy.y = Math.max(0.05, this.decoy.y + this.decoy.vy * dt);
            if (this.decoy.y <= 0.06 && Math.abs(this.decoy.vy) > 0.6) { this.decoy.vy = -this.decoy.vy * 0.48; sfx('squeak'); }
            this.decoy.vx *= Math.pow(0.25, dt);
            this.decoy.vz *= Math.pow(0.25, dt);
            this.decoy.x = clamp(this.decoy.x, ROOM.x0 + 0.4, ROOM.x1 - 0.4);
            this.decoy.z = clamp(this.decoy.z, COUCH.z1 + 0.25, ROOM.z1 - 0.3);
            if (this.decoy.mesh) { this.decoy.mesh.position.set(this.decoy.x, this.decoy.y, this.decoy.z); this.decoy.mesh.rotation.y += dt * 6; }
            if (this.decoy.life <= 0) { if (this.decoy.mesh && this.scene) this.scene.remove(this.decoy.mesh); this.decoy = null; }
        }

        // Update falling golden biscuits
        for (const br of this.biscuitRain) {
            if (br.taken) continue;
            if (br.y > 0.14) br.y = Math.max(0.14, br.y - dt * 2.8);
            if (br.mesh) { br.mesh.position.set(br.x, br.y, br.z); br.mesh.rotation.y += dt * 2.5; }
        }

        // ---- MR. CODY INTELLIGENT CHASE AI ----
        this.stepCody(dt);

        // Couch cushion spring physics!
        for (let ci = 0; ci < 3; ci++) {
            const acc = -65 * this.cushionDip[ci] - 9.5 * this.cushionVel[ci];
            this.cushionVel[ci] += acc * dt;
            this.cushionDip[ci] += this.cushionVel[ci] * dt;
        }

        // Sync 3D visuals & animations
        if (!this.headless) this.syncVisuals(dt);
    }

    stepCody(dt) {
        const c = this.cody;
        c.stateT = Math.max(0, c.stateT - dt);
        if (c.barkCd > 0) c.barkCd -= dt;
        if (c.alertT > 0) c.alertT -= dt;
        if (c.zoomCd > 0) c.zoomCd -= dt;

        // Check slip on sock trap!
        if (c.state !== 'SLIPPED' && dist2(c.x, c.z, this.sockTrap.x, this.sockTrap.z) < 0.48 && (this.sockTrap.kicked || Math.hypot(c.vx, c.vz) > 2.2)) {
            c.state = 'SLIPPED';
            c.stateT = 1.65;
            c.alertIcon = 'WHOA!!';
            c.alertT = 1.6;
            sfx('slip');
            this.score += 180 * this.mult;
            this.flash('🧦 MR. CODY SLIPPED! +'+ (180 * this.mult), 1.6);
            this.sockTrap.kicked = false;
            this.sockTrap.x = rand(-2.8, 2.8);
            this.sockTrap.z = rand(0.9, 2.2);
        }

        if (c.state === 'SLIPPED') {
            c.x += c.vx * dt * 0.45;
            c.z += c.vz * dt * 0.45;
            c.yaw += dt * 11;
            this.resolveObstacles(c, 0.30);
            if (c.stateT <= 0) c.state = 'LOCKED_ON';
            c.anim += dt * 16;
            return;
        }

        // Choose target (decoy > floor brothers > couch wait!)
        let tx = 0, tz = 0, wantSpeed = c.speed;
        const floorBros = this.brothers.filter((b) => !b.onCouch && b.invT <= 0 && !(this.fortHideT > 0 && b === this.brothers[this.activeIdx]));

        if (c.state === 'DISTRACTED' && (this.decoy || this.biscuitRain.some((br) => !br.taken))) {
            const tgt = this.decoy || this.biscuitRain.find((br) => !br.taken);
            tx = tgt.x; tz = tgt.z; wantSpeed = c.speed * 1.15;
            if (dist2(c.x, c.z, tx, tz) < 0.48) {
                if (tgt.taken === false) { tgt.taken = true; if (tgt.mesh && this.scene) this.scene.remove(tgt.mesh); }
                sfx('squeak');
                c.anim += dt * 18;
            }
            if (c.stateT <= 0) c.state = 'LOCKED_ON';
        } else if (floorBros.length === 0) {
            // Everyone safe on the couch! Circle, tilt head, bark & hop impatiently!
            if (c.state !== 'COUCH_WAIT') {
                c.state = 'COUCH_WAIT';
                c.stateT = 3.0;
                c.alertIcon = '?';
                c.alertT = 2.0;
            }
            tx = Math.sin(this.t * 1.8) * 1.5;
            tz = COUCH.z1 + 0.52;
            wantSpeed = c.speed * 0.72;
            if (c.barkCd <= 0) { Voice.bark(1.06 + Math.random() * 0.14, 0.25); c.barkCd = 2.2; }
            c.y = Math.max(0, Math.sin(this.t * 9) * 0.14);
        } else {
            // Smart intercept target: lead moving brother slightly!
            let best = floorBros[0], bd = Infinity;
            for (const b of floorBros) {
                const d = dist2(c.x, c.z, b.x, b.z);
                if (d < bd) { bd = d; best = b; }
            }
            const lead = clamp(0.18 + this.round * 0.04, 0.18, 0.46);
            tx = best.x + best.vx * lead;
            tz = best.z + best.vz * lead;
            if (c.zoomCd <= 0 && this.round >= 2) {
                c.state = 'ZOOMIES'; c.stateT = 3.8; c.zoomCd = rand(9, 13);
                c.alertIcon = 'ZOOMIES!'; c.alertT = 1.6;
                Voice.bark(1.25, 0.36);
            }
            if (c.state === 'ZOOMIES') {
                wantSpeed = c.speed * 1.30;
                if (c.stateT <= 0) c.state = 'LOCKED_ON';
            } else {
                c.state = 'LOCKED_ON';
            }
            if (c.barkCd <= 0 && bd < 2.1) { Voice.bark(1.12, 0.28); c.barkCd = 2.6; }
            c.y = 0;

            // TAG CHECK!
            if (this.mode === 'PLAY' && bd < 0.62 && best.y < 0.36 && !best.onCouch && best.invT <= 0) {
                this.tagBrother(best);
            }
        }

        // Steering + obstacle repulsion so Mr. Cody intelligently flanks around the coffee table!
        let dx = tx - c.x, dz = tz - c.z;
        const d = Math.hypot(dx, dz) || 1;
        dx /= d; dz /= d;
        for (const ob of OBSTACLES) {
            const cx = clamp(c.x, ob.x0, ob.x1), cz = clamp(c.z, ob.z0, ob.z1);
            const ox = c.x - cx, oz = c.z - cz;
            const od = Math.hypot(ox, oz);
            if (od < 0.85 && od > 0.001) {
                const w = (0.85 - od) * 2.1;
                dx += (ox / od) * w;
                dz += (oz / od) * w;
            }
        }
        const nlen = Math.hypot(dx, dz) || 1;
        dx /= nlen; dz /= nlen;
        c.vx = lerp(c.vx, dx * wantSpeed, clamp(dt * 8.5, 0, 1));
        c.vz = lerp(c.vz, dz * wantSpeed, clamp(dt * 8.5, 0, 1));
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        if (this.inCouchXZ(c.x, c.z, 0.22)) c.z = COUCH.z1 + 0.26;
        this.resolveObstacles(c, 0.30);

        const sp = Math.hypot(c.vx, c.vz);
        if (sp > 0.15) c.yaw = lerp(c.yaw, c.yaw + wrapAngle(Math.atan2(c.vx, c.vz) - c.yaw), clamp(dt * 11, 0, 1));
        c.anim += dt * (4.5 + sp * 4.4);
    }

    tagBrother(b) {
        this.lives--;
        this.darePts = 0;
        this.mult = 1;
        this.shakeT = 0.36;
        b.invT = 2.6;
        b.vx = (b.x - this.cody.x) * 4.2;
        b.vz = (b.z - this.cody.z) * 4.2;
        Voice.bark(1.22, 0.5);
        sfx('hurt');
        this.pushBubble(b.id, 'ACK! SLOBBER ATTACK!', '#ff5fa2', 2.0);
        this.spawnBurst(b.x, 0.5, b.z, 0xff5fa2, 14);
        this.flash('GOTCHA! ' + Math.max(0, this.lives) + ' LEFT!', 1.8);
        if (this.lives <= 0) {
            this.over = true;
            this.won = this.escapes >= 3 || this.score >= 800;
            stopMusic();
            sfx(this.won ? 'victory' : 'gameover');
            const a = arc();
            if (a && a.Store) {
                try { a.Store.submit('sorrycody', Math.round(this.score), this.round); } catch (e) {}
                if (this.won && a.Reward) { try { a.Reward.forWin('sorrycody'); } catch (e) {} }
            }
            const sv = sec();
            if (sv) {
                if (this.score > (sv.getState().stats.sorryBest || 0)) { sv.getState().stats.sorryBest = Math.round(this.score); }
                if (this.score >= 1500 && sv.unlockModel('iggy_hero')) this.queuePopup('iggy_hero');
            }
        }
    }

    syncVisuals(dt) {
        // Animate brothers
        this.brothers.forEach((b) => {
            const m = b.mesh; if (!m) return;
            const rig = m.userData.rig;
            const sp = Math.hypot(b.vx, b.vz);
            m.position.set(b.x, b.y, b.z);
            m.rotation.y = b.yaw;
            m.visible = !(b.invT > 0 && Math.floor(this.t * 16) % 2 === 0);

            if (b.onCouch) {
                // Happy bouncy couch dance + waving arms!
                const bounce = Math.abs(Math.sin(b.anim)) * 0.08;
                rig.body.position.y = bounce;
                rig.body.rotation.x = 0;
                rig.arms[0].rotation.x = -2.4 + Math.sin(b.anim * 1.4) * 0.5;
                rig.arms[1].rotation.x = -2.4 - Math.sin(b.anim * 1.4) * 0.5;
                rig.legs[0].rotation.x = Math.sin(b.anim) * 0.35;
                rig.legs[1].rotation.x = -Math.sin(b.anim) * 0.35;
            } else if (b.jumping) {
                rig.body.position.y = 0;
                rig.body.rotation.x = b.id === 'leo' ? -this.t * 5 : 0.25;
                rig.arms[0].rotation.x = -2.1;
                rig.arms[1].rotation.x = -2.1;
                rig.legs[0].rotation.x = -0.6;
                rig.legs[1].rotation.x = 0.5;
            } else {
                const sw = Math.min(1, sp / 2.8);
                rig.body.position.y = Math.abs(Math.sin(b.anim)) * 0.06 * sw;
                rig.body.rotation.x = sw * (b.dashT > 0 ? 0.55 : 0.22);
                rig.legs[0].rotation.x = Math.sin(b.anim) * 0.85 * sw;
                rig.legs[1].rotation.x = -Math.sin(b.anim) * 0.85 * sw;
                // Leo windmill arms vs Max runner pump!
                if (b.id === 'leo') {
                    rig.arms[0].rotation.x = -1.6 + Math.sin(b.anim * 1.5) * 0.9 * sw;
                    rig.arms[1].rotation.x = -1.6 - Math.sin(b.anim * 1.5) * 0.9 * sw;
                } else {
                    rig.arms[0].rotation.x = -Math.sin(b.anim) * 0.9 * sw;
                    rig.arms[1].rotation.x = Math.sin(b.anim) * 0.9 * sw;
                }
            }
        });

        // Animate Mr. Cody (galloping Boston Terrier + twitching ears + wagging tail + tongue!)
        const c = this.cody, cm = c.mesh;
        if (cm) {
            const rig = cm.userData.rig;
            const sp = Math.hypot(c.vx, c.vz);
            const run = Math.min(1, sp / 2.4);
            cm.position.set(c.x, c.y, c.z);
            cm.rotation.y = c.yaw;
            rig.body.position.y = Math.abs(Math.sin(c.anim)) * 0.065 * run;
            rig.body.rotation.x = c.state === 'COUCH_WAIT' ? -0.32 : Math.sin(c.anim) * 0.10 * run;
            rig.head.rotation.z = c.state === 'COUCH_WAIT' ? Math.sin(this.t * 4) * 0.34 : 0;
            rig.head.rotation.x = c.state === 'ZOOMIES' ? -0.18 : 0;
            rig.jaw.rotation.x = 0.22 + Math.abs(Math.sin(this.t * 14)) * 0.26;
            rig.tail.rotation.y = Math.sin(this.t * 22) * 0.72;
            rig.ears[0].rotation.x = 0.14 + Math.sin(this.t * 7) * 0.14;
            rig.ears[1].rotation.x = 0.14 - Math.sin(this.t * 7) * 0.14;
            const fl = Math.sin(c.anim) * 0.95 * run;
            const bl = Math.sin(c.anim + Math.PI * 0.85) * 0.95 * run;
            rig.legs[0].rotation.x = fl; rig.legs[1].rotation.x = -fl;
            rig.legs[2].rotation.x = -bl; rig.legs[3].rotation.x = bl;
        }

        // Bouncy couch cushions
        this.cushions.forEach((cm, i) => { cm.position.y = 0.49 + this.cushionDip[i]; });
        if (this.sockTrap.mesh) {
            this.sockTrap.mesh.position.set(this.sockTrap.x, 0.01, this.sockTrap.z);
            this.sockTrap.mesh.rotation.y = this.sockTrap.spin;
        }
        // Bob relics
        Object.values(this.relicMeshes).forEach((e, i) => {
            if (e.mesh.visible) {
                e.mesh.rotation.y += dt * 2.2;
                e.mesh.position.y = e.meta.y + Math.sin(this.t * 3 + i) * 0.08;
            }
        });
        // Ceiling fan, fire flicker, TV cartoon animation, disco lights!
        if (this.fanG) this.fanG.rotation.y += dt * (this.discoT > 0 || this.cody.state === 'ZOOMIES' ? 9.0 : 2.6);
        if (this.fireMesh) this.fireMesh.scale.set(1 + Math.sin(this.t * 14) * 0.14, 1 + Math.cos(this.t * 17) * 0.2, 1);
        if (Math.floor(this.t * 6) !== Math.floor((this.t - dt) * 6)) this.paintTv();
        if (this.discoLight) {
            if (this.discoT > 0) {
                this.discoLight.intensity = 3.2;
                this.discoLight.color.setHSL((this.t * 1.1) % 1, 1, 0.55);
                this.hemiLight.intensity = 0.45;
                this.sunLight.intensity = 0.35;
            } else {
                this.discoLight.intensity = 0;
                const night = this.midnightT > 0 || ((this.round - 1) % 3 === 2);
                this.hemiLight.intensity = night ? 0.55 : 1.05;
                this.sunLight.intensity = night ? 0.42 : 1.35;
            }
        }
        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); continue; }
            p.vy -= 11 * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y = Math.max(0.03, p.mesh.position.y + p.vy * dt);
            p.mesh.position.z += p.vz * dt;
            p.mesh.scale.setScalar(clamp(p.life * 1.6, 0.1, 1));
        }

        // Camera Modes
        const tgt = this.brothers[this.activeIdx];
        const wantPos = new THREE.Vector3();
        const wantLook = new THREE.Vector3();
        if (this.camMode === 0) {
            wantPos.set(tgt.x * 0.18, 4.9, 7.6);
            wantLook.set(tgt.x * 0.12, 0.55, -0.75);
        } else if (this.camMode === 1) {
            wantPos.set(tgt.x * 0.65, 2.75, tgt.z + 4.35);
            wantLook.set((tgt.x + this.cody.x) * 0.5, 0.52, (tgt.z + this.cody.z) * 0.5);
        } else if (this.camMode === 2) {
            wantPos.set(-2.9, 2.05, 1.35);
            wantLook.set(0, 0.72, -2.05);
        } else {
            wantPos.set(0, 9.2, 1.8);
            wantLook.set(0, 0, -0.35);
        }
        if (this.shakeT > 0) {
            wantPos.x += Math.sin(this.t * 80) * 0.18;
            wantPos.y += Math.cos(this.t * 68) * 0.14;
        }
        this.camera.position.lerp(wantPos, clamp(dt * 5.2, 0, 1));
        this.camera.lookAt(wantLook);
    }

    projectPoint(x, y, z, w, h) {
        if (!this.camera) return null;
        const v = new THREE.Vector3(x, y, z).project(this.camera);
        if (v.z > 1) return null;
        return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
    }

    dispose() {
        disposeTree(this.scene);
    }
}

/* ---------------------------------------------------------------------
   SHARED INTERACTIVE 3D TROPHY & SECRETS SHOWCASE DRAWER
   (Used by BOTH Sorry Mr. Cody AND Pinball3D!)
   --------------------------------------------------------------------- */
const TrophyViewer = {
    root: null, renderer: null, scene: null, cam: null, model: null, raf: null, activeId: 'mr_cody', rotY: 0,
    open(defaultId) {
        this.build();
        this.root.classList.add('on');
        if (defaultId) this.activeId = defaultId;
        this.refreshList();
        this.showModel(this.activeId);
        this.loop();
    },
    close() {
        if (this.root) this.root.classList.remove('on');
        if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    },
    build() {
        if (this.root) return;
        const r = document.createElement('div');
        r.id = 'cc-secrets-modal';
        r.setAttribute('role', 'dialog');
        r.setAttribute('aria-label', 'Secrets and Unlockable 3D Trophies');
        r.innerHTML =
            '<div class="cs-card">' +
              '<div class="cs-hdr">' +
                '<div><div class="cs-eyebrow">ARCADE VAULT // SHARED UNLOCKS</div>' +
                '<div class="cs-title">🏆 SECRETS &amp; 3D TROPHY SHELF</div></div>' +
                '<div class="cs-hdr-acts">' +
                  '<button type="button" class="cs-btn cs-btn-cody" data-cs="playcody">🐶 PLAY MR. CODY</button>' +
                  '<button type="button" class="cs-btn cs-btn-x" data-cs="close">✕</button>' +
                '</div>' +
              '</div>' +
              '<div class="cs-body">' +
                '<div class="cs-stage-wrap">' +
                  '<div class="cs-stage" data-cs="stage"></div>' +
                  '<div class="cs-model-meta">' +
                    '<div class="cs-m-name">—</div>' +
                    '<div class="cs-m-rarity">COMMON</div>' +
                    '<div class="cs-m-desc">—</div>' +
                  '</div>' +
                '</div>' +
                '<div class="cs-tabs">' +
                  '<button type="button" class="cs-tab active" data-tab="models">3D MODELS</button>' +
                  '<button type="button" class="cs-tab" data-tab="relics">COLLECTIBLES</button>' +
                  '<button type="button" class="cs-tab" data-tab="secrets">SECRETS</button>' +
                '</div>' +
                '<div class="cs-list" data-cs="list"></div>' +
              '</div>' +
            '</div>';
        document.body.appendChild(r);
        this.root = r;
        this.tab = 'models';
        this.stageEl = r.querySelector('[data-cs="stage"]');
        this.listEl = r.querySelector('[data-cs="list"]');
        r.querySelector('[data-cs="close"]').addEventListener('click', () => this.close());
        r.querySelector('[data-cs="playcody"]').addEventListener('click', () => {
            this.close();
            if (window.closeAttraction3D) window.closeAttraction3D();
            if (window.openSorryMrCody) window.openSorryMrCody();
        });
        r.querySelectorAll('.cs-tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                r.querySelectorAll('.cs-tab').forEach((b) => b.classList.remove('active'));
                btn.classList.add('active');
                this.tab = btn.getAttribute('data-tab');
                this.refreshList();
            });
        });
        try {
            this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            this.renderer.setSize(280, 220);
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            this.stageEl.appendChild(this.renderer.domElement);
            this.scene = new THREE.Scene();
            this.cam = new THREE.PerspectiveCamera(40, 280 / 220, 0.1, 20);
            this.cam.position.set(0, 0.85, 2.05);
            this.cam.lookAt(0, 0.42, 0);
            this.scene.add(new THREE.HemisphereLight(0xfffbeb, 0x334155, 1.85));
            const dl = new THREE.DirectionalLight(0xfff7d6, 1.65); dl.position.set(2, 4, 3); this.scene.add(dl);
            const fl = new THREE.DirectionalLight(0x7dd3fc, 0.9); fl.position.set(-2, 1.8, 3); this.scene.add(fl);
            cylM(0.56, 0.62, 0.10, 24, mkMat(0x1e293b, 0.3, 0.7), 0, -0.05, 0, this.scene);
            addM(new THREE.TorusGeometry(0.57, 0.018, 10, 28), mkEm(0x00f3ff, 2.0), 0, 0.01, 0, this.scene).rotation.x = Math.PI / 2;
        } catch (e) {}
    },
    showModel(id) {
        if (!this.scene) return;
        const sv = sec();
        const meta = sv && sv.MODELS.find((m) => m.id === id);
        const unlocked = sv && sv.hasModel(id);
        this.activeId = id;
        if (this.model) { this.scene.remove(this.model); disposeTree(this.model); this.model = null; }
        this.model = buildCharacterById(id);
        if (!unlocked) {
            this.model.traverse((n) => {
                if (n.isMesh) n.material = mkMat(0x0f172a, 0.6, 0.3, { emissive: 0x1e293b, emissiveIntensity: 0.4 });
            });
        }
        this.scene.add(this.model);
        const nameEl = this.root.querySelector('.cs-m-name');
        const rarEl = this.root.querySelector('.cs-m-rarity');
        const descEl = this.root.querySelector('.cs-m-desc');
        if (nameEl) nameEl.textContent = unlocked ? ((meta ? meta.icon + ' ' : '') + (meta ? meta.name : id)) : '🔒 LOCKED TROPHY';
        if (rarEl) rarEl.textContent = meta ? meta.rarity : 'SECRET';
        if (descEl) descEl.textContent = unlocked ? (meta ? meta.desc : '') : ('HINT: ' + (meta ? meta.hint : 'Keep exploring!'));
    },
    refreshList() {
        const sv = sec(); if (!sv || !this.listEl) return;
        this.listEl.textContent = '';
        if (this.tab === 'models') {
            sv.MODELS.forEach((m) => {
                const ok = sv.hasModel(m.id);
                const el = document.createElement('button');
                el.type = 'button';
                el.className = 'cs-item' + (ok ? ' got' : '');
                el.textContent = (ok ? m.icon : '🔒') + ' ' + (ok ? m.name : '???') + ' · ' + m.rarity;
                el.addEventListener('click', () => { this.showModel(m.id); sfx('blip'); });
                this.listEl.appendChild(el);
            });
        } else if (this.tab === 'relics') {
            sv.COLLECTIBLES.forEach((c) => {
                const ok = sv.hasCollectible(c.id);
                const row = document.createElement('div');
                row.className = 'cs-item' + (ok ? ' got' : '');
                row.textContent = (ok ? c.icon : '❓') + ' ' + (ok ? c.name : 'HIDDEN RELIC') + ' — ' + (ok ? c.rarity : c.hint);
                this.listEl.appendChild(row);
            });
        } else {
            sv.SECRETS.forEach((x) => {
                const ok = sv.hasSecret(x.id);
                const row = document.createElement('div');
                row.className = 'cs-item' + (ok ? ' got' : '');
                row.textContent = (ok ? x.icon : '🕵️') + ' ' + (ok ? x.name : 'DISCOVER SECRET') + ' — ' + x.hint;
                this.listEl.appendChild(row);
            });
        }
    },
    loop() {
        if (this.raf) return;
        const step = () => {
            if (!this.root || !this.root.classList.contains('on')) { this.raf = null; return; }
            this.rotY += 0.024;
            if (this.model) this.model.rotation.y = this.rotY;
            if (this.renderer && this.scene && this.cam) this.renderer.render(this.scene, this.cam);
            this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    }
};
window.openCyberSecretsVault = function (modelId) { TrophyViewer.open(modelId); };

/* ---------------------------------------------------------------------
   GAME SHELL / UI OVERLAY (#sorry-cody)
   --------------------------------------------------------------------- */
const KEY_MAP = {
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    ArrowUp: 'p2u', ArrowDown: 'p2d', ArrowLeft: 'p2l', ArrowRight: 'p2r',
    Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash',
    KeyE: 'interact', KeyT: 'decoy', KeyQ: 'switch', Tab: 'switch',
    KeyC: 'cam', KeyP: 'pause', Escape: 'back',
    Enter: 'p2jump', Slash: 'p2dash', KeyV: 'vault'
};

const Shell = {
    root: null, game: null, renderer: null, raf: null, last: 0, open: false,
    down: Object.create(null), hitQ: Object.create(null),
    inputObj: null,

    initInput() {
        if (this.inputObj) return this.inputObj;
        const self = this;
        this.inputObj = {
            down(k) {
                if (self.game && !self.game.twoPlayer) {
                    if (k === 'up') return !!(self.down.up || self.down.p2u);
                    if (k === 'down') return !!(self.down.down || self.down.p2d);
                    if (k === 'left') return !!(self.down.left || self.down.p2l);
                    if (k === 'right') return !!(self.down.right || self.down.p2r);
                }
                return !!self.down[k];
            },
            hit(k) {
                if (self.hitQ[k]) { self.hitQ[k] = false; return true; }
                return false;
            },
            clear() { for (const k in self.hitQ) self.hitQ[k] = false; }
        };
        return this.inputObj;
    },

    build() {
        if (this.root) return;
        const r = document.createElement('div');
        r.id = 'sorry-cody';
        r.setAttribute('role', 'dialog');
        r.setAttribute('aria-label', 'Sorry Mr. Cody 3D Arcade Game');
        r.innerHTML =
            '<div class="smc-frame">' +
              '<div class="smc-bar">' +
                '<span class="smc-logo">🐶 SORRY MR. CODY! <small>3D ARCADE</small></span>' +
                '<div class="smc-stats">' +
                  '<span class="smc-pill">SCORE <b data-s="score">0</b></span>' +
                  '<span class="smc-pill smc-pill-lime">ROUND <b data-s="round">1</b></span>' +
                  '<span class="smc-pill smc-pill-gold">MULT <b data-s="mult">x1</b></span>' +
                  '<span class="smc-pill smc-pill-pink">LIVES <b data-s="lives">♥♥♥</b></span>' +
                '</div>' +
                '<div class="smc-btns">' +
                  '<button type="button" class="smc-b" data-a="voice" title="Toggle Spoken Voice">🗣️</button>' +
                  '<button type="button" class="smc-b" data-a="secrets" title="Secrets & 3D Trophies (V)">🏆 <b data-s="vault">0/10</b></button>' +
                  '<button type="button" class="smc-b" data-a="cam" title="Switch Camera (C)">🎥</button>' +
                  '<button type="button" class="smc-b" data-a="pause" title="Pause (P)">⏸</button>' +
                  '<button type="button" class="smc-b smc-x" data-a="close" title="Close (ESC)">✕</button>' +
                '</div>' +
              '</div>' +
              '<div class="smc-stage" data-el="stage">' +
                '<div class="smc-bubbles" data-el="bubbles"></div>' +
                '<div class="smc-flash" data-el="flash"></div>' +
                '<div class="smc-toast" data-el="toast"></div>' +
                '<div class="smc-hud-sub">' +
                  '<span>WHO: <b data-s="who">MAX</b></span>' +
                  '<span>DARE: <b data-s="dare">0</b></span>' +
                  '<span>DECOYS: <b data-s="decoy">2</b></span>' +
                  '<span>DOG: <b data-s="dog">CHASE</b></span>' +
                '</div>' +
                '<div class="smc-popup" data-el="popup"></div>' +
                '<div class="smc-title-card" data-el="title">' +
                  '<div class="smc-tc-kicker">RETRO LIVING ROOM CHASE</div>' +
                  '<div class="smc-tc-h1">SORRY MR. CODY!</div>' +
                  '<p class="smc-tc-p">Outrun Mr. Cody the Boston Terrier, juke around the furniture, discover hidden house secrets &amp; jump onto the couch to shout <b>"Sorry Mr. Cody!"</b></p>' +
                  '<div class="smc-tc-btns">' +
                    '<button type="button" class="smc-go" data-a="play1">▶ 1-PLAYER</button>' +
                    '<button type="button" class="smc-go smc-go-alt" data-a="play2">👥 2-PLAYER</button>' +
                    '<button type="button" class="smc-go smc-go-gold" data-a="secrets">🏆 TROPHIES</button>' +
                  '</div>' +
                  '<div class="smc-tc-keys">WASD/Arrows Move · SPACE Jump/Couch · SHIFT Dash · T Toss Decoy · E Interact · Q Switch Bro · Type B-O-N-E?</div>' +
                '</div>' +
                '<div class="smc-over" data-el="over"></div>' +
              '</div>' +
              '<div class="smc-deck">' +
                '<div class="smc-dpad">' +
                  '<button type="button" class="smc-pb" data-k="up">▲</button>' +
                  '<button type="button" class="smc-pb" data-k="left">◀</button>' +
                  '<button type="button" class="smc-pb" data-k="down">▼</button>' +
                  '<button type="button" class="smc-pb" data-k="right">▶</button>' +
                '</div>' +
                '<div class="smc-acts">' +
                  '<button type="button" class="smc-pb smc-act-jump" data-k="jump">🦘 JUMP / COUCH</button>' +
                  '<button type="button" class="smc-pb smc-act-dash" data-k="dash">💨 DASH</button>' +
                  '<button type="button" class="smc-pb" data-k="decoy">🦆 TOSS</button>' +
                  '<button type="button" class="smc-pb" data-k="interact">✨ USE</button>' +
                  '<button type="button" class="smc-pb" data-k="switch">🔁 BRO</button>' +
                '</div>' +
              '</div>' +
            '</div>';
        document.body.appendChild(r);
        this.root = r;
        this.stage = r.querySelector('[data-el="stage"]');
        this.bubblesEl = r.querySelector('[data-el="bubbles"]');
        this.flashEl = r.querySelector('[data-el="flash"]');
        this.toastEl = r.querySelector('[data-el="toast"]');
        this.titleEl = r.querySelector('[data-el="title"]');
        this.overEl = r.querySelector('[data-el="over"]');
        this.popupEl = r.querySelector('[data-el="popup"]');

        // Wire buttons
        r.querySelector('[data-a="close"]').addEventListener('click', () => this.close());
        r.querySelector('[data-a="pause"]').addEventListener('click', () => this.togglePause());
        r.querySelector('[data-a="cam"]').addEventListener('click', () => { if (this.game) this.game.camMode = (this.game.camMode + 1) % 4; sfx('blip'); });
        r.querySelector('[data-a="voice"]').addEventListener('click', (e) => {
            Voice.enabled = !Voice.enabled;
            e.currentTarget.style.opacity = Voice.enabled ? '1' : '0.45';
        });
        r.querySelectorAll('[data-a="secrets"]').forEach((b) => b.addEventListener('click', () => TrophyViewer.open()));
        r.querySelector('[data-a="play1"]').addEventListener('click', () => this.startPlay(false));
        r.querySelector('[data-a="play2"]').addEventListener('click', () => this.startPlay(true));

        // Direct click raycast onto interactive room props (Lamp, Clock, TV, Toy Chest, Couch!)
        this.stage.addEventListener('pointerdown', (e) => {
            if (!this.game || this.game.mode !== 'PLAY' || !this.renderer) return;
            const rect = this.stage.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
            const ny = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
            const ray = new THREE.Raycaster();
            ray.setFromCamera({ x: nx, y: ny }, this.game.camera);
            const hits = ray.intersectObjects(this.game.scene.children, true);
            for (const h of hits) {
                if (h.object && h.object.userData && h.object.userData.interact) {
                    this.game.interactProp(h.object.userData.interact);
                    break;
                }
            }
        });

        // Touch/click game buttons
        r.querySelectorAll('[data-k]').forEach((btn) => {
            const k = btn.getAttribute('data-k');
            const dn = (e) => {
                e.preventDefault(); resumeAudio();
                if (!this.down[k]) this.hitQ[k] = true;
                this.down[k] = true;
            };
            const up = (e) => { e.preventDefault(); this.down[k] = false; };
            btn.addEventListener('pointerdown', dn);
            btn.addEventListener('pointerup', up);
            btn.addEventListener('pointercancel', up);
        });
    },

    bindKeys() {
        if (this._kd) return;
        this._kd = (e) => {
            if (!this.open) return;
            if (this.game && this.game.onSecretKey && e.key && e.key.length === 1) this.game.onSecretKey(e.key);
            const k = KEY_MAP[e.code];
            if (!k) return;
            if (k === 'back') {
                if (TrophyViewer.root && TrophyViewer.root.classList.contains('on')) TrophyViewer.close();
                else this.close();
                return;
            }
            if (k === 'vault') { TrophyViewer.open(); return; }
            if (k === 'pause') { this.togglePause(); return; }
            e.preventDefault();
            if (!this.down[k]) this.hitQ[k] = true;
            this.down[k] = true;
        };
        this._ku = (e) => { const k = KEY_MAP[e.code]; if (k) this.down[k] = false; };
        this._rs = () => this.layout();
        window.addEventListener('keydown', this._kd, { passive: false });
        window.addEventListener('keyup', this._ku);
        window.addEventListener('resize', this._rs);
    },
    unbindKeys() {
        if (this._kd) window.removeEventListener('keydown', this._kd);
        if (this._ku) window.removeEventListener('keyup', this._ku);
        if (this._rs) window.removeEventListener('resize', this._rs);
        this._kd = this._ku = this._rs = null;
        this.down = Object.create(null);
        this.hitQ = Object.create(null);
    },

    ensureRenderer() {
        if (this.renderer) return this.renderer;
        try {
            const rd = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
            rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            if ('outputColorSpace' in rd) rd.outputColorSpace = THREE.SRGBColorSpace;
            rd.domElement.className = 'smc-canvas';
            this.stage.insertBefore(rd.domElement, this.stage.firstChild);
            this.renderer = rd;
        } catch (e) {}
        return this.renderer;
    },

    layout() {
        if (!this.stage || !this.game) return;
        const b = this.stage.getBoundingClientRect();
        const w = Math.max(240, Math.round(b.width));
        const h = Math.max(180, Math.round(b.height));
        if (this.renderer) this.renderer.setSize(w, h, false);
        if (this.game.camera) { this.game.camera.aspect = w / h; this.game.camera.updateProjectionMatrix(); }
    },

    show() {
        this.build();
        resumeAudio();
        Voice.loadBark();
        if (this.game) { this.game.dispose(); this.game = null; }
        this.game = new SorryMrCodyGame({ attract: true });
        this.root.classList.add('on');
        this.titleEl.style.display = 'flex';
        this.overEl.classList.remove('on');
        this.open = true;
        this.ensureRenderer();
        this.layout();
        this.bindKeys();
        playMusic('sorrycody');
        if (typeof window.claimSorryCodyVisit === 'function') { try { window.claimSorryCodyVisit(); } catch (e) {} }
        this.last = 0;
        this.loop();
        return true;
    },

    startPlay(twoPlayer) {
        resumeAudio();
        Voice.loadBark();
        if (this.game) this.game.dispose();
        this.game = new SorryMrCodyGame({ twoPlayer: !!twoPlayer, attract: false });
        this.titleEl.style.display = 'none';
        this.overEl.classList.remove('on');
        this.layout();
        playMusic('sorrycody');
        Voice.bark(1.15, 0.35);
        this.game.flash('RUN FROM MR. CODY! JUMP THE COUCH!', 2.2);
    },

    togglePause() {
        if (!this.game || this.game.mode !== 'PLAY' || this.game.over) return;
        this.game.paused = !this.game.paused;
        this.overEl.textContent = this.game.paused ? 'PAUSED — PRESS P TO RESUME' : '';
        this.overEl.classList.toggle('on', this.game.paused);
    },

    close() {
        if (!this.open) return;
        this.open = false;
        if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
        this.unbindKeys();
        stopMusic();
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
        if (this.game) { this.game.dispose(); this.game = null; }
        if (this.root) this.root.classList.remove('on');
        sfx('blip');
    },

    syncHud() {
        const g = this.game; if (!g || !this.root) return;
        const set = (k, v) => { const el = this.root.querySelector('[data-s="' + k + '"]'); if (el) el.textContent = v; };
        set('score', String(Math.round(g.score)));
        set('round', String(g.round));
        set('mult', 'x' + g.mult);
        set('lives', '♥'.repeat(Math.max(0, g.lives)) || '0');
        set('who', g.brothers[g.activeIdx].name);
        set('dare', String(Math.round(g.darePts)));
        set('decoy', String(g.decoyAmmo));
        set('dog', g.cody.state);
        const sv = sec();
        if (sv) { const cnt = sv.counts(); set('vault', cnt.modDone + '/' + cnt.modTotal); }

        if (this.flashEl) {
            this.flashEl.textContent = g.flashT > 0 ? g.flashMsg : '';
            this.flashEl.classList.toggle('on', g.flashT > 0);
        }
        if (this.toastEl) {
            this.toastEl.classList.toggle('on', !!g.toast);
            if (g.toast) {
                this.toastEl.textContent = g.toast.icon + ' ' + g.toast.title + ' — ' + g.toast.sub;
            }
        }
        if (this.popupEl) {
            const p = g.activePopup;
            this.popupEl.classList.toggle('on', !!p);
            if (p && sv) {
                const m = sv.MODELS.find((x) => x.id === p.id);
                this.popupEl.textContent = m ? ('🎉 UNLOCKED 3D TROPHY: ' + m.icon + ' ' + m.name + '! (Press V)') : '';
            }
        }

        // Projected 3D comic speech bubbles ("SORRY MR. CODY!")
        if (this.bubblesEl && this.stage) {
            const rect = this.stage.getBoundingClientRect();
            this.bubblesEl.textContent = '';
            g.bubbles.forEach((bb) => {
                const bro = g.brothers.find((x) => x.id === bb.who);
                if (!bro) return;
                const pt = g.projectPoint(bro.x, bro.y + 1.48, bro.z, rect.width, rect.height);
                if (!pt) return;
                const el = document.createElement('div');
                el.className = 'smc-bubble';
                el.style.left = Math.round(clamp(pt.x, 80, rect.width - 80)) + 'px';
                el.style.top = Math.round(clamp(pt.y, 44, rect.height - 60)) + 'px';
                el.style.borderColor = bb.col;
                el.textContent = bb.text;
                this.bubblesEl.appendChild(el);
            });
            if (g.cody.alertT > 0 && g.cody.alertIcon) {
                const pt = g.projectPoint(g.cody.x, g.cody.y + 1.25, g.cody.z, rect.width, rect.height);
                if (pt) {
                    const el = document.createElement('div');
                    el.className = 'smc-alert';
                    el.style.left = Math.round(pt.x) + 'px';
                    el.style.top = Math.round(pt.y) + 'px';
                    el.textContent = g.cody.alertIcon;
                    this.bubblesEl.appendChild(el);
                }
            }
        }

        if (g.over && !this.overEl.classList.contains('on')) {
            this.overEl.textContent = '';
            const h = document.createElement('div'); h.className = 'smc-over-h'; h.textContent = g.won ? 'YOU SURVIVED MR. CODY!' : 'SLOBBERED!';
            const p = document.createElement('div'); p.className = 'smc-over-p'; p.textContent = 'Score ' + Math.round(g.score) + ' · Round ' + g.round + ' · Escapes ' + g.escapes + ' · Best x' + g.bestMult;
            const b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'smc-go'; b1.textContent = '↻ PLAY AGAIN';
            b1.addEventListener('click', () => this.startPlay(g.twoPlayer));
            const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'smc-go smc-go-gold'; b2.textContent = '🏆 TROPHIES';
            b2.addEventListener('click', () => TrophyViewer.open());
            this.overEl.appendChild(h); this.overEl.appendChild(p); this.overEl.appendChild(b1); this.overEl.appendChild(b2);
            this.overEl.classList.add('on');
        }
    },

    loop() {
        if (this.raf) return;
        const tick = (ms) => {
            if (!this.open) { this.raf = null; return; }
            const t = ms / 1000;
            const dt = clamp(this.last ? t - this.last : 1 / 60, 0, 1 / 20);
            this.last = t;
            const inp = this.initInput();
            if (this.game) {
                this.game.step(dt, inp);
                inp.clear();
                this.syncHud();
                if (this.renderer && this.game.scene && this.game.camera) {
                    try { this.renderer.render(this.game.scene, this.game.camera); } catch (e) {}
                }
            }
            this.raf = requestAnimationFrame(tick);
        };
        this.raf = requestAnimationFrame(tick);
    }
};

window.openSorryMrCody = function () { return Shell.show(); };
window.closeSorryMrCody = function () { Shell.close(); };
window.sorryMrCodyState = function () {
    const g = Shell.game;
    return {
        open: Shell.open,
        mode: g ? g.mode : null,
        score: g ? Math.round(g.score) : 0,
        round: g ? g.round : 0,
        lives: g ? g.lives : 0,
        escapes: g ? g.escapes : 0,
        mult: g ? g.mult : 1
    };
};
window.SorryMrCodyAPI = { Game: SorryMrCodyGame, Shell, Voice, TrophyViewer, HOUSE_RELICS, OBSTACLES, COUCH };
