/* =====================================================================
   SORRY MR. CODY! — 3D Retro Family Arcade Chase Game
   ---------------------------------------------------------------------
   Mr. Cody the Boston Terrier chases young brothers Jacob & Michael around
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
   VOICE & SOUND ENGINE (Real MP3 bark + Real Child Voice MP3s + Synth fallback)
   --------------------------------------------------------------------- */
const KID_CLIPS = {
    mike_sorry:   ['audio/cody-mike-sorry1.mp3', 'audio/cody-mike-sorry2.mp3', 'audio/cody-mike-sorry3.mp3'],
    mike_jump:    ['audio/cody-mike-jump.mp3'],
    mike_rescue:  ['audio/cody-mike-rescue.mp3'],
    mike_tagged:  ['audio/cody-mike-tagged.mp3'],
    jacob_sorry:  ['audio/cody-jacob-sorry1.mp3', 'audio/cody-jacob-sorry2.mp3', 'audio/cody-jacob-sorry3.mp3'],
    jacob_jump:   ['audio/cody-jacob-jump.mp3'],
    jacob_tagged: ['audio/cody-jacob-tagged.mp3']
};

const Voice = {
    enabled: true,
    barkBuf: null,
    barkLoading: false,
    clips: Object.create(null),
    clipsLoading: false,
    activeClipSrc: null,
    cachedVoices: [],
    _voiceInit: false,
    _speakToken: 0,
    _pendingTimer: null,

    loadKidClips() {
        if (this.clipsLoading) return;
        const a = arc();
        if (!a || !a.Audio || !a.Audio.ctx || typeof fetch !== 'function') return;
        this.clipsLoading = true;
        Object.keys(KID_CLIPS).forEach((key) => {
            if (!this.clips[key]) this.clips[key] = [];
            KID_CLIPS[key].forEach((url, idx) => {
                if (this.clips[key][idx]) return;
                fetch(url)
                    .then((r) => (r.ok ? r.arrayBuffer() : null))
                    .then((ab) => (ab && a.Audio.ctx ? a.Audio.ctx.decodeAudioData(ab) : null))
                    .then((buf) => { if (buf) this.clips[key][idx] = buf; })
                    .catch(() => {});
            });
        });
    },

    stopActiveClip() {
        if (this.activeClipSrc) {
            try { this.activeClipSrc.stop(); } catch (e) {}
            this.activeClipSrc = null;
        }
    },

    playClip(key, vol = 0.92, rate = 1.0) {
        const a = arc();
        if (!this.enabled || !a || !a.Audio || !a.Audio.ctx || a.Audio.cfg.muted) return false;
        const pool = (this.clips[key] || []).filter(Boolean);
        if (!pool.length) {
            this.loadKidClips();
            return false;
        }
        try {
            if (a.Audio.ctx.state === 'suspended' && typeof a.Audio.ctx.resume === 'function') {
                a.Audio.ctx.resume();
            }
            this.stopActiveClip();
            const buf = pick(pool);
            const src = a.Audio.ctx.createBufferSource();
            src.buffer = buf;
            src.playbackRate.value = rate;
            const g = a.Audio.ctx.createGain();
            g.gain.value = vol * Math.max(0.65, a.Audio.cfg.sfx || 0.85);
            src.connect(g); g.connect(a.Audio.sfxBus);
            this.activeClipSrc = src;
            src.onended = () => { if (this.activeClipSrc === src) this.activeClipSrc = null; };
            src.start();
            return true;
        } catch (e) {
            return false;
        }
    },

    initVoices() {
        if (this._voiceInit || typeof window.speechSynthesis === 'undefined') return;
        this._voiceInit = true;
        const refresh = () => {
            try { this.cachedVoices = window.speechSynthesis.getVoices() || []; } catch (e) {}
        };
        refresh();
        try { window.speechSynthesis.addEventListener('voiceschanged', refresh); } catch (e) {}
    },

    pickKidVoice(isLeo) {
        this.initVoices();
        const vs = this.cachedVoices;
        if (!vs || !vs.length) return null;
        const en = vs.filter((v) => /^en/i.test(v.lang || ''));
        const pool = en.length ? en : vs;
        // Distinct youthful preferences: Michael (5-6 yr old) favors Ana/Maisie/bright child voices; Jacob (8-9 yr old) favors lively youth voices!
        const preferred = isLeo
            ? [/ana/i, /maisie|mia|child|kid|toddler/i, /ava|zoe|clover|emma|bella|aria/i, /jenny|samantha|natural|google us english/i]
            : [/justin|kevin|junior|child|kid|boy/i, /ana/i, /jenny|aria|samantha|emma|tessa|natural|google us english/i];
        for (const rx of preferred) {
            const hit = pool.find((v) => rx.test(v.name || ''));
            if (hit) return hit;
        }
        // Skip deep adult male voices so our bubbly child formant synth plays instead!
        return pool.find((v) => !/david|mark|george|richard|james|daniel|fred|guy/i.test(v.name || '')) || null;
    },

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

    bark(pitch = 1.15, vol = 0.42) {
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

    // Multi-formant young-kid vocal-tract synth ("Sor-ry Mis-ter Co-dy!" + distinct Jacob/Michael laugh!)
    sorrySynth(isLeo = false) {
        const a = arc();
        if (!a || !a.Audio || !a.Audio.ctx || a.Audio.cfg.muted) return;
        const ctx = a.Audio.ctx;
        const now = ctx.currentTime;
        // Michael (younger ~5-6): higher, squeakier, bouncier! Jacob (older ~8-9): cheeky bright kid!
        const base = isLeo ? 555 : 435;
        const fScale = isLeo ? 1.50 : 1.32;
        const tempo = isLeo ? 0.92 : 1.0;

        const noiseBurst = (tStart, dur, freq, vol) => {
            const len = Math.max(128, Math.floor(ctx.sampleRate * dur));
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
            const src = ctx.createBufferSource(); src.buffer = buf;
            const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = freq; flt.Q.value = 2.2;
            const g = ctx.createGain(); g.gain.value = vol;
            src.connect(flt); flt.connect(g); g.connect(a.Audio.sfxBus);
            src.start(tStart);
        };

        // Extra-playful sing-song kid melody: "SOR-ry MIS-ter CO-DYYY!"
        const sylls = [
            { t: 0.04, d: 0.130, f0: base * 1.24, f1: base * 1.06, F: [580, 1220, 3050], sibil: 5400 }, // SOR-
            { t: 0.17, d: 0.105, f0: base * 1.46, f1: base * 1.32, F: [370, 2460, 3380] },               // -ry
            { t: 0.29, d: 0.088, f0: base * 1.14, f1: base * 1.06, F: [410, 2100, 3050] },               // MIS-
            { t: 0.39, d: 0.090, f0: base * 1.04, f1: base * 1.00, F: [520, 1560, 2860], sibil: 4400 }, // -ter
            { t: 0.50, d: 0.145, f0: base * 1.56, f1: base * 1.38, F: [470,  980, 2850], sibil: 3300 }, // CO-
            { t: 0.65, d: 0.235, f0: base * 1.28, f1: base * 1.62, F: [340, 2520, 3440] }                // -DYYY!!
        ];
        noiseBurst(now, 0.055, 6000, 0.085);
        sylls.forEach((s) => {
            const t0 = now + s.t * tempo;
            const d = s.d * tempo;
            if (s.sibil) noiseBurst(t0 - 0.015, 0.032, s.sibil, 0.06);
            const osc = ctx.createOscillator();
            const sub = ctx.createOscillator();
            const lfo = ctx.createOscillator();
            const lfoG = ctx.createGain();
            osc.type = 'sawtooth';
            sub.type = 'triangle';
            osc.frequency.setValueAtTime(s.f0, t0);
            osc.frequency.exponentialRampToValueAtTime(Math.max(140, s.f1), t0 + d);
            sub.frequency.setValueAtTime(s.f0, t0);
            sub.frequency.exponentialRampToValueAtTime(Math.max(140, s.f1), t0 + d);
            lfo.frequency.value = isLeo ? 8.2 : 6.8; lfoG.gain.value = isLeo ? 13.0 : 9.5;
            lfo.connect(lfoG); lfoG.connect(osc.frequency);
            const env = ctx.createGain();
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.exponentialRampToValueAtTime(0.115, t0 + 0.016);
            env.gain.exponentialRampToValueAtTime(0.090, t0 + d * 0.66);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.02);
            osc.connect(env);
            const subG = ctx.createGain(); subG.gain.value = 0.28;
            sub.connect(subG); subG.connect(env);

            // Warm vocal-tract low-pass softener so fallback kid speech sounds bubbly, not buzzy!
            const warm = ctx.createBiquadFilter();
            warm.type = 'lowpass';
            warm.frequency.value = 3100;
            warm.Q.value = 0.7;
            warm.connect(a.Audio.sfxBus);

            [0.64, 0.48, 0.26].forEach((wt, fi) => {
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(Math.min(5400, s.F[fi] * fScale), t0);
                bp.Q.value = fi === 0 ? 4.2 : (fi === 1 ? 5.6 : 6.8);
                const fg = ctx.createGain(); fg.gain.value = wt;
                env.connect(bp); bp.connect(fg); fg.connect(warm);
            });
            osc.start(t0); sub.start(t0); lfo.start(t0);
            osc.stop(t0 + d + 0.04); sub.stop(t0 + d + 0.04); lfo.stop(t0 + d + 0.04);
        });

        // Distinct playful kid giggle tail (Michael: bubbly high "hee-hee-hee!" / Jacob: cheeky "ha-ha!")
        const gigBase = isLeo ? 940 : 720;
        const notes = isLeo ? [0.90, 0.99, 1.08, 1.17] : [0.92, 1.04, 1.16];
        notes.forEach((gt, gi) => {
            const t0 = now + gt * tempo;
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(gigBase + gi * (isLeo ? 85 : 65), t0);
            o.frequency.exponentialRampToValueAtTime(gigBase + gi * (isLeo ? 85 : 65) + 190, t0 + 0.070);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.10, t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.082);
            o.connect(g); g.connect(a.Audio.sfxBus);
            o.start(t0); o.stop(t0 + 0.09);
        });
    },

    // Short bouncy kid clip (real neural child voice MP3!) with synth chirp fallback
    kidExclaim(kind, who = 'max') {
        const isLeo = who === 'leo';
        const clipKey = kind === 'rescue' ? 'mike_rescue'
                      : kind === 'tagged' ? (isLeo ? 'mike_tagged' : 'jacob_tagged')
                      : (isLeo ? 'mike_jump' : 'jacob_jump');
        if (this.playClip(clipKey, 0.82)) return;
        const a = arc();
        if (!this.enabled || !a || !a.Audio || !a.Audio.ctx || a.Audio.cfg.muted) return;
        const ctx = a.Audio.ctx;
        const now = ctx.currentTime;
        const base = isLeo ? 620 : 480;
        const seq = kind === 'rescue' ? [1.0, 1.28, 1.56]
                  : kind === 'tagged' ? [1.35, 0.92, 0.72]
                  : kind === 'taunt'  ? [1.22, 1.04, 1.38]
                  : [0.96, 1.32];
        seq.forEach((mult, idx) => {
            const t0 = now + idx * 0.085;
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(base * mult, t0);
            o.frequency.exponentialRampToValueAtTime(base * mult * (kind === 'tagged' ? 0.78 : 1.18), t0 + 0.072);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.082);
            o.connect(g); g.connect(a.Audio.sfxBus);
            o.start(t0); o.stop(t0 + 0.09);
        });
    },

    say(line, who = 'max') {
        const isLeo = who === 'leo';
        const a = arc();
        if (!this.enabled || (a && a.Audio && a.Audio.cfg.muted)) return;
        const tok = ++this._speakToken;
        if (this._pendingTimer) { clearTimeout(this._pendingTimer); this._pendingTimer = null; }
        // Prefer genuine bundled neural children's voice MP3s so Jacob & Michael ALWAYS sound like real kids!
        if (!line || /sorry/i.test(line)) {
            const clipKey = isLeo ? 'mike_sorry' : 'jacob_sorry';
            if (this.playClip(clipKey, 0.96, 1.0 + (Math.random() - 0.5) * 0.04)) return;
        }
        const ss = typeof window.speechSynthesis !== 'undefined' ? window.speechSynthesis : null;
        const canSpeak = !!(ss && typeof window.SpeechSynthesisUtterance === 'function');
        const quip = isLeo
            ? pick(['Oopsie! Sorry Mr. Cody! Tee hee!', 'Sorry Mr. Cody! Come catch me!', 'Haha, sorry Mr. Cody!'])
            : pick(['Whoa, sorry Mr. Cody!', 'Haha, sorry Mr. Cody!', 'Sorry Mr. Cody, our turn on the couch!']);
        const text = line && /sorry/i.test(line) ? quip : String(line || 'Sorry Mr. Cody!');
        const voice = canSpeak ? this.pickKidVoice(isLeo) : null;
        if (!canSpeak || !voice) {
            this.sorrySynth(isLeo);
            return;
        }
        const dispatch = () => {
            if (tok !== this._speakToken) return;
            try {
                if (ss.paused && typeof ss.resume === 'function') ss.resume();
                const u = new window.SpeechSynthesisUtterance(text);
                const isNativeKid = /ana|maisie|child|kid|junior/i.test(voice.name || '');
                u.voice = voice;
                // Natural playful kid tuning: distinct brothers without harsh chipmunk distortion
                u.pitch = isNativeKid ? (isLeo ? 1.22 : 1.06) : (isLeo ? 1.44 : 1.28);
                u.rate = isNativeKid ? (isLeo ? 1.10 : 1.04) : (isLeo ? 1.14 : 1.08);
                u.volume = 0.96;
                u.onerror = () => {
                    if (tok === this._speakToken) this.sorrySynth(isLeo);
                };
                ss.speak(u);
            } catch (e) {
                this.sorrySynth(isLeo);
            }
        };
        try {
            // Only cancel when actually speaking/pending, then wait ~50ms so Chrome/Edge won't swallow the new utterance
            if (ss.speaking || ss.pending) {
                ss.cancel();
                this._pendingTimer = setTimeout(() => {
                    this._pendingTimer = null;
                    dispatch();
                }, 50);
            } else {
                dispatch();
            }
        } catch (e) {
            this.sorrySynth(isLeo);
        }
    }
};

/* Shared soft radial ground contact shadow helper */
let _shadowTexCache = null;
function makeShadowDisc(rx, rz, opacity = 0.34) {
    if (!_shadowTexCache) {
        _shadowTexCache = canvasTex(128, 128, (c, w, h) => {
            const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
            g.addColorStop(0, 'rgba(18,12,8,0.85)');
            g.addColorStop(0.55, 'rgba(18,12,8,0.38)');
            g.addColorStop(1, 'rgba(18,12,8,0)');
            c.fillStyle = g; c.fillRect(0, 0, w, h);
        }).tex;
    }
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(rx * 2, rz * 2),
        new THREE.MeshBasicMaterial({ map: _shadowTexCache, transparent: true, opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    return m;
}

/* Subtle glossy fur-grain canvas texture for Boston Terrier coat */
let _furTexCache = null;
function getFurTex(baseHex, streakHex) {
    const key = baseHex + '|' + streakHex;
    if (!_furTexCache) _furTexCache = {};
    if (_furTexCache[key]) return _furTexCache[key];
    const t = canvasTex(256, 256, (c, w, h) => {
        c.fillStyle = baseHex; c.fillRect(0, 0, w, h);
        c.strokeStyle = streakHex; c.lineWidth = 1.4;
        for (let i = 0; i < 620; i++) {
            const x = (i * 47) % w, y = (i * 83) % h;
            c.beginPath(); c.moveTo(x, y); c.lineTo(x + ((i % 3) - 1) * 1.5, y + 6 + (i % 5)); c.stroke();
        }
    }).tex;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    _furTexCache[key] = t;
    return t;
}

/* ---------------------------------------------------------------------
   SCULPTED ULTRA-DETAILED 3D BOSTON TERRIER & TROPHY MODELS
   Shared between Sorry Mr. Cody, Pinball3D Pop-Ups & Trophy Viewer!
   --------------------------------------------------------------------- */
function buildMrCody(opts = {}) {
    const variant = opts.variant || 'normal'; // 'normal' | 'golden' | 'grandpa'
    const isGold = variant === 'golden';
    const isGrandpa = variant === 'grandpa';

    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const blackFur = isGold ? null : getFurTex(isGrandpa ? '#242733' : '#151822', isGrandpa ? '#363b4c' : '#262b3b');
    const whiteFur = isGold ? null : getFurTex('#f8fafc', '#e2e8f0');

    const blackM = isGold
        ? mkMat(0xfde047, 0.22, 0.54, { emissive: 0xf59e0b, emissiveIntensity: 0.48 })
        : mkMat(0xffffff, 0.42, 0.08, { map: blackFur });
    const sealM = isGold
        ? mkMat(0xf59e0b, 0.26, 0.52, { emissive: 0xd97706, emissiveIntensity: 0.35 })
        : mkMat(0x201a1e, 0.46, 0.08);
    const whiteM = isGold
        ? mkMat(0xfffbeb, 0.20, 0.38, { emissive: 0xfef08a, emissiveIntensity: 0.42 })
        : mkMat(0xffffff, 0.58, 0.02, { map: whiteFur });
    const pinkM = mkMat(isGold ? 0xfde68a : 0xf28db2, 0.48, 0.04);
    const innerEarM = mkMat(isGold ? 0xfef08a : 0xf5a3be, 0.60, 0.02);
    const darkMouthM = mkMat(0x450a18, 0.72, 0.02);
    const irisM = mkMat(0x522a14, 0.16, 0.12);
    const pupilM = mkMat(0x09080a, 0.08, 0.30);
    const noseM = mkMat(0x0a0c12, 0.14, 0.35);
    const pawPadM = mkMat(isGold ? 0xd97706 : 0x3b2c32, 0.78, 0.02);
    const collarM = isGold ? mkEm(0x00f3ff, 1.3) : mkMat(isGrandpa ? 0x991b1b : 0xdc2626, 0.42, 0.12);
    const silverM = mkMat(0xe2e8f0, 0.16, 0.90);
    const tagM = mkMat(0xfbbf24, 0.18, 0.88, { emissive: 0xb45309, emissiveIntensity: 0.30 });

    // Soft grounded shadow under Mr. Cody
    const gShad = makeShadowDisc(0.32, 0.40, 0.34);
    gShad.position.y = 0.012;
    root.add(gShad);

    // Sculpted Muscular Barrel-Chested Torso (broad shoulders, tapered waist, rounded haunches!)
    const chestMain = sphM(0.215, blackM, 0, 0.38, 0.10, body, 22);
    chestMain.scale.set(0.98, 0.96, 1.05);
    const loin = sphM(0.185, blackM, 0, 0.36, -0.07, body, 20);
    loin.scale.set(0.88, 0.82, 1.15);
    const rump = sphM(0.19, blackM, 0, 0.365, -0.20, body, 20);
    rump.scale.set(0.94, 0.92, 0.96);
    // Subtle shoulder muscles
    for (const s of [-1, 1]) {
        const sh = sphM(0.105, sealM, s * 0.145, 0.39, 0.14, body, 12);
        sh.scale.set(0.75, 1.0, 1.1);
    }
    // Classic Boston Terrier White Tuxedo Chest Bib + Neck Collar Ruff + Belly Stripe!
    const chestBib = sphM(0.175, whiteM, 0, 0.36, 0.185, body, 20);
    chestBib.scale.set(0.78, 0.96, 0.56);
    const chestScallop = sphM(0.11, whiteM, 0, 0.255, 0.18, body, 14);
    chestScallop.scale.set(0.95, 0.65, 0.65);
    const belly = sphM(0.125, whiteM, 0, 0.235, 0.01, body, 14);
    belly.scale.set(0.78, 0.45, 1.38);
    // Smooth muscular neck bridge
    const neck = cylM(0.135, 0.165, 0.17, 18, blackM, 0, 0.49, 0.18, body);
    neck.rotation.x = 0.28;
    const throatWhite = sphM(0.118, whiteM, 0, 0.48, 0.265, body, 14);
    throatWhite.scale.set(0.84, 1.05, 0.42);

    // Wide Stitched Leather Collar + Buckle + D-Ring + Engraved "CODY" Bone Tag!
    const collarGrp = new THREE.Group();
    collarGrp.position.set(0, 0.485, 0.185);
    collarGrp.rotation.x = 0.32;
    body.add(collarGrp);
    const colBand = addM(new THREE.TorusGeometry(0.148, 0.024, 12, 28), collarM, 0, 0, 0, collarGrp);
    colBand.rotation.x = Math.PI / 2;
    // White contrast stitching pips around collar
    for (let si = 0; si < 12; si++) {
        const sa = (si / 12) * Math.PI * 2;
        boxM(0.008, 0.006, 0.018, whiteM, Math.cos(sa) * 0.162, 0.009, Math.sin(sa) * 0.162, collarGrp).rotation.y = -sa;
    }
    // Silver buckle & D-ring + bone tag
    boxM(0.044, 0.036, 0.016, silverM, 0, -0.01, 0.168, collarGrp);
    addM(new THREE.TorusGeometry(0.018, 0.004, 8, 14), silverM, 0, -0.038, 0.168, collarGrp);
    const tagGrp = new THREE.Group();
    tagGrp.position.set(0, -0.068, 0.172);
    collarGrp.add(tagGrp);
    boxM(0.072, 0.026, 0.010, tagM, 0, 0, 0, tagGrp);
    [[-0.036, 0.010], [-0.036, -0.010], [0.036, 0.010], [0.036, -0.010]].forEach(([tx, ty]) => sphM(0.014, tagM, tx, ty, 0, tagGrp, 8));

    // Grandpa Bow Tie!
    if (isGrandpa) {
        const bowM = mkMat(0xdc2626, 0.36, 0.12);
        boxM(0.05, 0.04, 0.03, bowM, 0, 0.43, 0.34, body);
        addM(new THREE.ConeGeometry(0.038, 0.08, 6), bowM, -0.05, 0.43, 0.34, body).rotation.z = -Math.PI / 2;
        addM(new THREE.ConeGeometry(0.038, 0.08, 6), bowM, 0.05, 0.43, 0.34, body).rotation.z = Math.PI / 2;
    }

    // Golden Halo for Golden Mr. Cody!
    let halo = null;
    if (isGold) {
        halo = addM(new THREE.TorusGeometry(0.18, 0.018, 12, 32), mkEm(0xfef08a, 2.3), 0, 1.04, 0.25, body);
        halo.rotation.x = Math.PI / 2;
    }

    // Corkscrew Stubby Boston Terrier Tail (3 articulated segments!)
    const tail = new THREE.Group();
    tail.position.set(0, 0.43, -0.34);
    body.add(tail);
    sphM(0.042, blackM, 0, 0.02, -0.02, tail, 10);
    sphM(0.034, blackM, 0.015, 0.06, -0.045, tail, 10);
    sphM(0.024, sealM, -0.008, 0.088, -0.06, tail, 8);

    // ---- ULTRA-SCULPTED BOSTON TERRIER HEAD ----
    const head = new THREE.Group();
    head.position.set(0, 0.60, 0.27);
    body.add(head);

    // Square-domed broad skull + rounded cheek puffs + slight occipital crest
    const skull = sphM(0.205, blackM, 0, 0.065, 0.015, head, 24);
    skull.scale.set(1.06, 0.96, 0.94);
    for (const s of [-1, 1]) {
        const cheek = sphM(0.11, blackM, s * 0.125, 0.005, 0.065, head, 14);
        cheek.scale.set(0.95, 0.88, 0.98);
    }
    // Iconic tapered white Boston Terrier forehead blaze + nose-bridge saddle!
    const blazeTop = sphM(0.038, whiteM, 0, 0.225, 0.115, head, 10);
    blazeTop.scale.set(0.82, 0.65, 0.85);
    const blazeMid = boxM(0.048, 0.175, 0.044, whiteM, 0, 0.145, 0.182, head);
    blazeMid.rotation.x = -0.22;
    // White neck shawl continuation behind cheeks
    const shaw = sphM(0.125, whiteM, 0, -0.075, -0.035, head, 14);
    shaw.scale.set(1.22, 0.66, 0.92);

    // Short square Boston Terrier muzzle + split lip + plump whisker pads!
    const muzzle = sphM(0.112, whiteM, 0, -0.012, 0.175, head, 18);
    muzzle.scale.set(1.22, 0.78, 0.82);
    const upperBridge = boxM(0.092, 0.048, 0.068, whiteM, 0, 0.045, 0.195, head);
    upperBridge.rotation.x = 0.2;
    for (const s of [-1, 1]) {
        const jowl = sphM(0.068, whiteM, s * 0.072, -0.036, 0.198, head, 14);
        jowl.scale.set(1.06, 0.82, 0.76);
        // Dark charming whisker-pad spots + crisp fine whiskers!
        for (let wi = 0; wi < 3; wi++) {
            sphM(0.006, noseM, s * (0.068 + wi * 0.018), -0.030 - wi * 0.010, 0.244 - wi * 0.008, head, 6);
            const wh = boxM(0.058, 0.0028, 0.0028, silverM, s * 0.135, -0.028 - wi * 0.012, 0.225 - wi * 0.010, head);
            wh.rotation.y = -s * 0.28;
            wh.rotation.z = s * (wi - 1) * 0.08;
        }
    }
    // Glossy textured wet black button nose with recessed nostrils & shine!
    const nose = sphM(0.046, noseM, 0, 0.036, 0.258, head, 16);
    nose.scale.set(1.32, 0.82, 0.84);
    for (const s of [-1, 1]) {
        sphM(0.011, mkMat(0x020305, 0.9), s * 0.024, 0.032, 0.292, head, 8);
    }
    sphM(0.011, mkEm(0xffffff, 0.85), -0.020, 0.052, 0.286, head, 6); // wet nose glint
    boxM(0.008, 0.044, 0.012, noseM, 0, -0.002, 0.256, head); // philtrum crease

    // Hinged Lower Jaw + Dark Mouth + Puppy Teeth + Curled Ribbed Pink Tongue!
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.056, 0.138);
    head.add(jaw);
    boxM(0.118, 0.034, 0.115, whiteM, 0, -0.014, 0.032, jaw);
    boxM(0.095, 0.022, 0.09, darkMouthM, 0, 0.002, 0.028, jaw);
    // Cute tiny white puppy teeth hints
    for (const s of [-1, 1]) {
        addM(new THREE.ConeGeometry(0.009, 0.022, 5), whiteM, s * 0.034, 0.014, 0.072, jaw);
    }
    const tongueGrp = new THREE.Group();
    tongueGrp.position.set(0, 0.004, 0.068);
    tongueGrp.rotation.x = 0.28;
    jaw.add(tongueGrp);
    const tongue = sphM(0.044, pinkM, 0, 0, 0.040, tongueGrp, 14);
    tongue.scale.set(0.96, 0.34, 1.55);
    boxM(0.006, 0.008, 0.072, mkMat(0xdb6592, 0.5), 0, 0.012, 0.036, tongueGrp); // central tongue groove

    // Expressive Multi-Layer Eyes (Sclera + Warm Chestnut Iris + Pupil + Dual Catchlights + Blinking Eyelids!)
    const brows = [];
    const eyelids = [];
    for (const s of [-1, 1]) {
        const eyeGrp = new THREE.Group();
        eyeGrp.position.set(s * 0.102, 0.082, 0.160);
        head.add(eyeGrp);
        // Dark eyeliner rim
        sphM(0.061, noseM, 0, 0, -0.006, eyeGrp, 14);
        sphM(0.056, whiteM, 0, 0, 0.002, eyeGrp, 16);
        sphM(0.044, irisM, s * 0.004, 0.002, 0.024, eyeGrp, 16);
        sphM(0.029, pupilM, s * 0.004, 0.002, 0.040, eyeGrp, 14);
        sphM(0.014, mkEm(0xffffff, 1.8), s * 0.016, 0.018, 0.060, eyeGrp, 8);
        sphM(0.007, mkEm(0xffffff, 1.2), -s * 0.012, -0.012, 0.062, eyeGrp, 6);
        // Animated upper eyelid (scales down over eye to blink!)
        const lid = sphM(0.059, blackM, 0, 0.018, 0.010, eyeGrp, 14);
        lid.scale.set(1.04, 0.14, 1.04);
        eyelids.push(lid);

        const brow = boxM(0.082, 0.018, 0.022, isGold ? tagM : sealM, s * 0.102, 0.156, 0.186, head);
        brow.rotation.z = s * 0.20;
        brows.push(brow);
        if (isGrandpa) {
            const wb = boxM(0.090, 0.028, 0.030, mkMat(0xf1f5f9, 0.7), s * 0.102, 0.164, 0.194, head);
            wb.rotation.z = s * 0.16;
        }
    }
    if (isGrandpa) {
        const mono = addM(new THREE.TorusGeometry(0.068, 0.009, 10, 22), tagM, 0.102, 0.082, 0.220, head);
        mono.rotation.x = 0.06;
        const chain = cylM(0.003, 0.003, 0.15, 6, tagM, 0.158, 0.01, 0.215, head);
        chain.rotation.z = 0.2;
        cylM(0.172, 0.172, 0.026, 24, mkMat(0x11131a, 0.35), 0, 0.242, 0.01, head);
        cylM(0.118, 0.108, 0.22, 22, mkMat(0x151822, 0.42), 0, 0.35, 0.01, head);
        cylM(0.119, 0.117, 0.038, 22, mkMat(0xdc2626, 0.4), 0, 0.272, 0.01, head);
    }

    // Authentic Rounded-Tip Boston Terrier Bat Ears (curved sculpted shell + ridged pink inner cartilage!)
    const ears = [];
    for (const s of [-1, 1]) {
        const ep = new THREE.Group();
        ep.position.set(s * 0.132, 0.192, -0.012);
        head.add(ep);
        // Wide sculpted base + smoothly rounded ear leaf
        const outerBase = sphM(0.072, blackM, 0, 0.04, 0, ep, 14);
        outerBase.scale.set(0.95, 1.35, 0.42);
        const outerMid = addM(new THREE.CylinderGeometry(0.038, 0.068, 0.16, 12), blackM, 0, 0.13, 0, ep);
        outerMid.scale.set(1.0, 1.0, 0.36);
        const earTip = sphM(0.038, blackM, 0, 0.21, 0, ep, 12);
        earTip.scale.set(1.0, 1.05, 0.38);
        // Recessed pink inner ear shell + cartilage ridges
        const inner = addM(new THREE.CylinderGeometry(0.025, 0.048, 0.15, 10), innerEarM, 0, 0.125, 0.022, ep);
        inner.scale.set(0.98, 1.0, 0.24);
        sphM(0.026, innerEarM, 0, 0.198, 0.020, ep, 10).scale.set(1.0, 1.0, 0.26);
        boxM(0.008, 0.085, 0.010, pinkM, -s * 0.012, 0.10, 0.028, ep);
        // Tiny fur tuft at inner base
        sphM(0.022, sealM, -s * 0.025, 0.015, 0.025, ep, 8);
        ep.rotation.z = -s * 0.22;
        ep.rotation.x = 0.12;
        ears.push(ep);
    }

    // 4 Double-Jointed Articulated Legs + Sculpted 4-Toe White Sock Paws!
    const legs = [];
    const legSpecs = [
        [-0.132, 0.255,  0.175, true],
        [ 0.132, 0.255,  0.175, true],
        [-0.142, 0.265, -0.185, false],
        [ 0.142, 0.265, -0.185, false]
    ];
    legSpecs.forEach(([lx, ly, lz, isFront]) => {
        const hip = new THREE.Group();
        hip.position.set(lx, ly, lz);
        body.add(hip);
        // Muscular thigh/shoulder
        const upper = sphM(isFront ? 0.062 : 0.078, blackM, 0, -0.045, isFront ? 0 : -0.01, hip, 12);
        upper.scale.set(0.86, 1.35, isFront ? 0.96 : 1.18);
        // Lower knee / hock pivot
        const knee = new THREE.Group();
        knee.position.set(0, -0.115, isFront ? 0.005 : -0.012);
        hip.add(knee);
        cylM(0.042, 0.036, 0.11, 12, whiteM, 0, -0.055, 0, knee);
        // Sculpted 4-toe white paw + underside paw pads!
        const paw = new THREE.Group();
        paw.position.set(0, -0.118, 0.024);
        knee.add(paw);
        sphM(0.046, whiteM, 0, 0, 0, paw, 12).scale.set(1.04, 0.56, 1.24);
        [-0.024, -0.008, 0.008, 0.024].forEach((tx, ti) => {
            sphM(0.015, whiteM, tx, -0.004, 0.044 - Math.abs(ti - 1.5) * 0.006, paw, 8);
        });
        sphM(0.024, pawPadM, 0, -0.020, 0.006, paw, 8).scale.set(1.1, 0.35, 1.0);
        hip.userData.knee = knee;
        legs.push(hip);
    });

    root.userData.rig = { body, head, jaw, tongue, ears, brows, eyelids, tail, legs, halo };
    return root;
}

function buildBrother(which = 'jacob') {
    const isMichael = which === 'leo' || which === 'michael';
    const root = new THREE.Group();
    const shad = makeShadowDisc(0.28, 0.24, 0.28);
    shad.position.y = 0.012;
    root.add(shad);
    const body = new THREE.Group();
    root.add(body);

    const sc = isMichael ? 0.86 : 1.0;
    const skinM = mkMat(isMichael ? 0xf8cfa9 : 0xf2c29b, 0.62, 0.02);
    const shirtM = mkMat(isMichael ? 0x0d9488 : 0x1d4ed8, 0.62, 0.03);
    const accentM = mkMat(isMichael ? 0x5eead4 : 0xe0f2fe, 0.58, 0.03);
    const shortM = mkMat(isMichael ? 0x334155 : 0xa16207, 0.72, 0.03);
    const sockM = mkMat(0xf8fafc, 0.72, 0.02);
    const shoeM = mkMat(isMichael ? 0xf97316 : 0xdc2626, 0.36, 0.12);
    const soleM = mkMat(0xf8fafc, 0.55, 0.02);
    // Warm chestnut/medium-brown short crew-cut hair!
    const hairM = mkMat(isMichael ? 0x5c3a21 : 0x452815, 0.82, 0.02);
    const hairFadeM = mkMat(isMichael ? 0x6f4a2e : 0x57351e, 0.85, 0.02);
    const eyeM = mkMat(0x0f172a, 0.10, 0.24);
    const irisM = mkMat(isMichael ? 0x3b82f6 : 0x6b4423, 0.20, 0.05);

    // Sculpted Torso (collared ringer / raglan jersey tee + belt trim)
    boxM(0.32 * sc, 0.37 * sc, 0.21 * sc, shirtM, 0, 0.50 * sc, 0, body);
    cylM(0.088 * sc, 0.102 * sc, 0.04 * sc, 12, accentM, 0, 0.68 * sc, 0, body); // collar
    if (!isMichael) {
        // Jacob: crisp athletic twin chest stripes + khaki belt
        boxM(0.33 * sc, 0.048 * sc, 0.22 * sc, accentM, 0, 0.55 * sc, 0, body);
        boxM(0.33 * sc, 0.036 * sc, 0.22 * sc, accentM, 0, 0.46 * sc, 0, body);
        boxM(0.31 * sc, 0.032 * sc, 0.22 * sc, mkMat(0x451a03, 0.5), 0, 0.345 * sc, 0, body);
    } else {
        // Michael: sporty chevron tee + small folded-down hood collar on back (hair fully visible!)
        boxM(0.33 * sc, 0.065 * sc, 0.22 * sc, accentM, 0, 0.52 * sc, 0, body);
        boxM(0.24 * sc, 0.085 * sc, 0.08 * sc, shirtM, 0, 0.64 * sc, -0.115 * sc, body);
    }
    // Shorts hips with cuffed hems
    boxM(0.30 * sc, 0.15 * sc, 0.205 * sc, shortM, 0, 0.28 * sc, 0, body);

    // Articulated Legs, Crew Socks & Laced Sneakers
    const legs = [];
    for (const s of [-1, 1]) {
        const lp = new THREE.Group();
        lp.position.set(s * 0.09 * sc, 0.25 * sc, 0);
        body.add(lp);
        cylM(0.062 * sc, 0.056 * sc, 0.085 * sc, 10, shortM, 0, -0.025 * sc, 0, lp);
        cylM(0.050 * sc, 0.044 * sc, 0.115 * sc, 10, skinM, 0, -0.105 * sc, 0, lp);
        cylM(0.046 * sc, 0.044 * sc, 0.065 * sc, 10, sockM, 0, -0.175 * sc, 0, lp);
        boxM(0.104 * sc, 0.072 * sc, 0.175 * sc, shoeM, 0, -0.215 * sc, 0.032 * sc, lp);
        boxM(0.078 * sc, 0.016 * sc, 0.055 * sc, soleM, 0, -0.176 * sc, 0.052 * sc, lp); // laces
        boxM(0.110 * sc, 0.024 * sc, 0.185 * sc, soleM, 0, -0.250 * sc, 0.034 * sc, lp); // rubber sole
        legs.push(lp);
    }

    // Articulated Arms + Hands
    const arms = [];
    for (const s of [-1, 1]) {
        const ap = new THREE.Group();
        ap.position.set(s * 0.205 * sc, 0.63 * sc, 0);
        body.add(ap);
        cylM(0.056 * sc, 0.048 * sc, 0.145 * sc, 10, shirtM, 0, -0.06 * sc, 0, ap);
        cylM(0.040 * sc, 0.035 * sc, 0.165 * sc, 10, skinM, 0, -0.18 * sc, 0, ap);
        sphM(0.046 * sc, skinM, 0, -0.275 * sc, 0, ap, 10);
        arms.push(ap);
    }

    // Head + Short Brown Crew-Cut Hair + Expressive Kid Face!
    const head = new THREE.Group();
    head.position.set(0, 0.80 * sc, 0);
    body.add(head);
    cylM(0.052 * sc, 0.058 * sc, 0.07 * sc, 10, skinM, 0, -0.11 * sc, 0, head); // neck
    sphM(0.192 * sc, skinM, 0, 0.055 * sc, 0, head, 20);
    // Visible cute sculpted ears on both sides of short crew cut!
    for (const s of [-1, 1]) {
        const ear = sphM(0.042 * sc, skinM, s * 0.192 * sc, 0.052 * sc, -0.01 * sc, head, 10);
        ear.scale.set(0.55, 1.0, 0.72);
    }
    // Cute nose, rosy cheeks, wide happy grin + eyebrows!
    sphM(0.030 * sc, mkMat(0xe5a27d, 0.6), 0, 0.032 * sc, 0.184 * sc, head, 10);
    const mouth = sphM(0.054 * sc, mkMat(0x7f1d1d, 0.6), 0, -0.032 * sc, 0.168 * sc, head, 10);
    mouth.scale.set(1.22, 0.52, 0.5);
    const teeth = boxM(0.076 * sc, 0.018 * sc, 0.02 * sc, soleM, 0, -0.016 * sc, 0.185 * sc, head);
    for (const s of [-1, 1]) {
        sphM(0.042 * sc, soleM, s * 0.068 * sc, 0.078 * sc, 0.158 * sc, head, 12);
        sphM(0.028 * sc, irisM, s * 0.068 * sc, 0.078 * sc, 0.184 * sc, head, 12);
        sphM(0.016 * sc, eyeM, s * 0.068 * sc, 0.078 * sc, 0.198 * sc, head, 10);
        sphM(0.009 * sc, mkEm(0xffffff, 1.5), s * 0.076 * sc, 0.090 * sc, 0.212 * sc, head, 8);
        // Cute neat brown eyebrows
        const brow = boxM(0.056 * sc, 0.014 * sc, 0.018 * sc, hairM, s * 0.068 * sc, 0.132 * sc, 0.174 * sc, head);
        brow.rotation.z = s * -0.08;
        sphM(0.030 * sc, mkMat(0xf472b6, 0.7), s * 0.120 * sc, 0.018 * sc, 0.145 * sc, head, 8).scale.set(1, 0.55, 0.35);
    }

    // Crisp Short Brown Crew-Cut Hair (tapered crown, close-cropped fade sides & neat front fringe!)
    const crown = sphM(0.194 * sc, hairM, 0, 0.112 * sc, -0.012 * sc, head, 20);
    crown.scale.set(0.98, 0.72, 1.00);
    // Flat-trimmed crew-cut top cap
    const topCap = cylM(0.125 * sc, 0.168 * sc, 0.056 * sc, 18, hairM, 0, 0.222 * sc, -0.010 * sc, head);
    topCap.scale.set(1.0, 1.0, 0.96);
    // Short tapered back & temple fade
    const backFade = sphM(0.184 * sc, hairFadeM, 0, 0.068 * sc, -0.048 * sc, head, 16);
    backFade.scale.set(0.96, 0.80, 0.86);
    for (const s of [-1, 1]) {
        const sideFade = boxM(0.030 * sc, 0.072 * sc, 0.065 * sc, hairFadeM, s * 0.176 * sc, 0.105 * sc, 0.040 * sc, head);
        sideFade.rotation.y = s * -0.2;
    }
    // Neat short brushed-up crew-cut front fringe!
    for (let i = -2; i <= 2; i++) {
        const tuft = boxM(0.044 * sc, 0.038 * sc, 0.038 * sc, hairM, i * 0.036 * sc, 0.214 * sc, 0.115 * sc - Math.abs(i) * 0.012 * sc, head);
        tuft.rotation.x = -0.32;
        tuft.rotation.z = i * -0.06;
    }

    root.userData.rig = { body, head, arms, legs, mouth, teeth, which: isMichael ? 'leo' : 'max' };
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
const COUCH = { x0: -1.85, x1: 1.85, z0: -2.28, z1: -1.16, seatY: 0.56 };
const OBSTACLES = [
    { name: 'coffeeTable', x0: -0.95, x1: 0.95, z0: -0.45, z1: 0.42 },
    { name: 'armchair',    x0: -5.10, x1: -3.90, z0:  0.26, z1: 1.50 },
    { name: 'ottoman',     x0:  2.70, x1:  3.75, z0:  0.15, z1: 1.15 },
    { name: 'tvStand',     x0:  4.10, x1:  4.95, z0: -1.25, z1: 0.90 },
    { name: 'toyChest',    x0:  2.56, x1:  3.68, z0: -3.15, z1: -2.15 },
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
    { id: 'cody_slipper',        x:  2.18, y: 0.08, z: -2.72, secret: false }, // beside potted ficus
    { id: 'cody_squeaky_duck',   x:  3.48, y: 0.56, z: -2.65, secret: true },  // toy chest bash
    { id: 'cody_lost_remote',    x:  0.00, y: 0.72, z: -2.35, secret: true },  // couch stomp 3x
    { id: 'cody_secret_cart',    x: -3.75, y: 0.14, z: -2.52, secret: true },  // fort box sneak
    { id: 'cody_golden_biscuit', x: -1.85, y: 0.56, z:  1.85, secret: true },  // bonus spawn / biscuit rain
    { id: 'cody_couch_crown',    x:  0.00, y: 1.35, z: -1.72, secret: true }   // 5x dare + TV secret
];

const DAY_CYCLE_SEC = 120; // Full smooth 24h day/night cycle (completely independent of couch jumps!)
const DIFFICULTIES = {
    easy: {
        id: 'easy', label: 'EASY', color: '#4ade80', goalSec: 90, lives: 4,
        codyBase: 2.05, codyCap: 3.10, codyStep: 0.14, reaction: 5.5,
        leadScale: 0.45, zoomCd: [14, 18], zoomMult: 1.18, lungeSpd: 0, lungeCd: 99,
        scoreMult: 0.85, aiCaution: 0.72, desc: 'Relaxed pup · 4 hearts · 1:30'
    },
    normal: {
        id: 'normal', label: 'NORMAL', color: '#38bdf8', goalSec: 120, lives: 3,
        codyBase: 2.55, codyCap: 3.95, codyStep: 0.20, reaction: 8.5,
        leadScale: 1.00, zoomCd: [9, 13], zoomMult: 1.30, lungeSpd: 3.9, lungeCd: 7.5,
        scoreMult: 1.00, aiCaution: 0.88, desc: 'Classic chase · 3 hearts · 2:00'
    },
    hard: {
        id: 'hard', label: 'HARD', color: '#fb923c', goalSec: 150, lives: 3,
        codyBase: 3.00, codyCap: 4.55, codyStep: 0.24, reaction: 12.2,
        leadScale: 1.35, zoomCd: [6, 9], zoomMult: 1.38, lungeSpd: 4.7, lungeCd: 5.2,
        scoreMult: 1.50, aiCaution: 1.00, desc: 'Fast & smart · 3 hearts · 2:30'
    },
    extreme: {
        id: 'extreme', label: 'EXTREME', color: '#ff2bb5', goalSec: 180, lives: 2,
        codyBase: 3.45, codyCap: 5.10, codyStep: 0.28, reaction: 16.0,
        leadScale: 1.65, zoomCd: [4, 7], zoomMult: 1.48, lungeSpd: 5.6, lungeCd: 3.8,
        scoreMult: 2.20, aiCaution: 1.12, desc: 'Turbo zoomies · 2 hearts · 3:00'
    }
};
const DIFF_ORDER = ['easy', 'normal', 'hard', 'extreme'];
function formatClock(secVal) {
    const s = Math.max(0, Math.floor(secVal || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
function lerpColorHex(a, b, t) {
    const k = clamp(t, 0, 1);
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    const rr = Math.round(ar + (br - ar) * k);
    const rg = Math.round(ag + (bg - ag) * k);
    const rb = Math.round(ab + (bb - ab) * k);
    return (rr << 16) | (rg << 8) | rb;
}
function cssHex(c) { return '#' + (c & 0xffffff).toString(16).padStart(6, '0'); }

/* ---------------------------------------------------------------------
   MAIN GAME ENGINE (Headless-steppable for automated testing!)
   --------------------------------------------------------------------- */
class SorryMrCodyGame {
    constructor(opts = {}) {
        this.twoPlayer = false;
        this.headless = !!opts.headless;
        this.difficulty = DIFFICULTIES[opts.difficulty] ? opts.difficulty : 'normal';
        this.diff = DIFFICULTIES[this.difficulty];
        this.mode = opts.attract ? 'ATTRACT' : 'PLAY';
        this.paused = false;
        this.over = false;
        this.won = false;
        this.overtime = false;

        this.score = 0;
        this.bankedScore = 0;
        this.darePts = 0;
        this.lives = this.diff.lives; // Always mirrors Jacob's independent lives!
        this.round = 1;
        this.mult = 1;
        this.bestMult = 1;
        this.escapes = 0;
        this.rescues = 0;
        this.elapsed = 0;
        this.timeLeft = this.diff.goalSec;
        this.dayTime = typeof opts.dayTime === 'number' ? ((opts.dayTime % 1) + 1) % 1 : 0.30; // Continuous natural cycle (start ~7:12 AM? shifted so 0.30 = bright midday!)
        this._winPaintT = 0;
        this.activeIdx = 0; // 0 = Jacob (playable), 1 = Michael (autonomous AI brother)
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
        this.bubbles = []; // { who, text, t, dur, col }
        this.particles = [];
        this.dustMotes = [];
        this.embers = [];
        this.toast = null; // { title, sub, icon, t }
        this.collectedLocal = new Set();
        this.cushions = [];
        this.cushionDip = [0, 0, 0];
        this.cushionVel = [0, 0, 0];
        this.shakeT = 0;
        this.flashMsg = '';
        this.flashT = 0;
        this.powerup = { active: false, kind: 'sneaker', x: 0, z: 1.9, timer: 9.0, mesh: null };
        this.rescueSpot = { x: -3.28, z: 0.72 };

        // Independent survival brothers: Jacob (playable) & Michael (autonomous AI younger brother!)
        this.brothers = [
            {
                id: 'max', name: 'JACOB', x: -1.45, y: 0, z: 1.55, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
                onCouch: false, jumping: false, vaultT: 0, dashT: 0, dashCd: 0, invT: 0,
                speed: 4.18, jumpV: 6.60, couchTime: 0, anim: 0, tauntT: 0, stompArmed: false,
                wasOnCouch: false, escapes: 0, lives: this.diff.lives, caught: false,
                boostT: 0, squash: 1.0, squashVel: 0, jumpBufT: 0, dustT: 0, mesh: null
            },
            {
                id: 'leo', name: 'MICHAEL', x: 1.45, y: 0, z: 1.75, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
                onCouch: false, jumping: false, vaultT: 0, dashT: 0, dashCd: 0, invT: 0,
                speed: 3.78, jumpV: 6.82, couchTime: 0, anim: 0, tauntT: 0, stompArmed: false,
                wasOnCouch: false, escapes: 0, lives: this.diff.lives, caught: false,
                boostT: 0, squash: 1.0, squashVel: 0, jumpBufT: 0, dustT: 0, mesh: null
            }
        ];

        // Mr. Cody the Boston Terrier (AI scales dramatically with difficulty!)
        this.cody = {
            x: 0.0, y: 0, z: 2.35, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
            state: 'LOCKED_ON', // LOCKED_ON | ZOOMIES | LUNGE_WARN | LUNGE | COUCH_WAIT | DISTRACTED | SLIPPED
            stateT: 0, targetIdx: 0, speed: this.diff.codyBase, barkCd: 1.2, anim: 0,
            lastWaypoint: null, slipT: 0, zoomCd: rand(this.diff.zoomCd[0], this.diff.zoomCd[1]),
            lungeCd: this.diff.lungeCd, lungeDirX: 0, lungeDirZ: 0,
            alertIcon: '', alertT: 0, squash: 1.0, squashVel: 0, dustT: 0, mesh: null
        };

        if (!this.headless) {
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x2a2130);
            this.scene.fog = new THREE.Fog(0xffe9cf, 18, 42);
            this.camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 60);
            this.camera.position.set(0, 4.7, 7.5);
            this.camera.lookAt(0, 0.72, -0.8);
            this.buildScene();
            this.applyDayLighting();
        }
    }

    getTimeOfDay() {
        // dayTime 0..1: 0.00 midnight | 0.25 sunrise | 0.50 noon | 0.75 sunset | 1.00 midnight
        const dt = this.midnightT > 0 ? 0.02 : this.dayTime;
        const hrs24 = dt * 24;
        const hr = Math.floor(hrs24) % 24;
        const mn = Math.floor((hrs24 - Math.floor(hrs24)) * 60);
        const ampm = hr >= 12 ? 'PM' : 'AM';
        const hr12 = hr % 12 === 0 ? 12 : hr % 12;
        const clockStr = hr12 + ':' + String(mn).padStart(2, '0') + ' ' + ampm;
        const elev = -Math.cos(dt * Math.PI * 2); // -1 midnight, 0 dawn/dusk, +1 noon
        const daylight = clamp((elev + 0.18) / 1.18, 0, 1);
        const sunsetAmt = clamp(1 - Math.abs(elev) / 0.36, 0, 1) * (dt >= 0.5 ? 1 : 0.82);
        const nightAmt = clamp((-elev + 0.06) / 0.72, 0, 1);
        let phase = 'DAY', icon = '☀️';
        if (this.midnightT > 0) { phase = 'MIDNIGHT'; icon = '🕛'; }
        else if (nightAmt > 0.52) { phase = 'NIGHT'; icon = '🌙'; }
        else if (sunsetAmt > 0.42) { phase = dt < 0.5 ? 'DAWN' : 'SUNSET'; icon = '🌅'; }
        return { dt, elev, daylight, sunsetAmt, nightAmt, phase, icon, clockStr };
    }

    setDifficulty(diffId) {
        const d = DIFFICULTIES[diffId];
        if (!d) return false;
        this.difficulty = d.id;
        this.diff = d;
        if (this.mode !== 'PLAY' || this.elapsed < 0.2) {
            this.timeLeft = d.goalSec;
            this.lives = d.lives;
            this.brothers.forEach((b) => { b.lives = d.lives; b.caught = false; });
            this.cody.speed = d.codyBase;
            this.cody.zoomCd = rand(d.zoomCd[0], d.zoomCd[1]);
            this.cody.lungeCd = d.lungeCd;
        }
        return true;
    }

    buildScene() {
        const s = this.scene;
        // Warm nostalgic golden-hour house lighting rig
        const hemi = new THREE.HemisphereLight(0xfff7e6, 0x7c5c43, 1.12);
        s.add(hemi);
        this.hemiLight = hemi;

        const sun = new THREE.DirectionalLight(0xfff1d2, 1.40);
        sun.position.set(4.8, 9.2, 5.4);
        s.add(sun);
        this.sunLight = sun;

        const fill = new THREE.DirectionalLight(0xc7e8ff, 0.50);
        fill.position.set(-5.0, 4.2, 4.0);
        s.add(fill);
        this.fillLight = fill;

        // Window sky bounce light (shifts smoothly across dawn/day/sunset/night!)
        const winLight = new THREE.PointLight(0x93d5ff, 0.95, 9.5);
        winLight.position.set(0, 2.25, -2.55);
        s.add(winLight);
        this.winLight = winLight;

        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 22;
        sun.shadow.camera.left = -6.5;
        sun.shadow.camera.right = 6.5;
        sun.shadow.camera.top = 5.5;
        sun.shadow.camera.bottom = -4.5;
        sun.shadow.bias = -0.0005;

        const warmLamp = new THREE.PointLight(0xffcf7d, 1.9, 10.5);
        warmLamp.position.set(-2.35, 1.92, -2.55);
        s.add(warmLamp);
        this.lampLight = warmLamp;

        const hearthGlow = new THREE.PointLight(0xff8c33, 1.35, 6.2);
        hearthGlow.position.set(-4.35, 0.55, -0.92);
        s.add(hearthGlow);
        this.hearthLight = hearthGlow;

        const discoL = new THREE.PointLight(0xff00a0, 0.0, 14);
        discoL.position.set(0, 3.3, 0);
        s.add(discoL);
        this.discoLight = discoL;

        // ---- HONEY-OAK HARDWOOD FLOOR (detailed wood grain, board seams, knots!) ----
        const floorTex = canvasTex(512, 512, (c, w, h) => {
            c.fillStyle = '#b47b47'; c.fillRect(0, 0, w, h);
            for (let row = 0; row < 8; row++) {
                const y = row * 64;
                const shades = ['#b87e48', '#a96f3c', '#c1874f', '#ad7442'];
                c.fillStyle = shades[row % 4];
                c.fillRect(0, y, w, 62);
                // Fine wood grain streaks
                c.strokeStyle = 'rgba(92,52,22,0.16)'; c.lineWidth = 1.5;
                for (let g = 0; g < 6; g++) {
                    c.beginPath(); c.moveTo(0, y + 8 + g * 9);
                    c.bezierCurveTo(160, y + 4 + g * 9 + (row % 2 ? 4 : -4), 340, y + 12 + g * 9, w, y + 7 + g * 9);
                    c.stroke();
                }
                c.fillStyle = '#6f421d'; c.fillRect(0, y + 62, w, 2);
                const off = (row % 2) * 160 + (row % 3) * 44;
                c.fillRect((off + 256) % w, y, 2, 64);
                c.fillStyle = 'rgba(255,236,204,0.11)'; c.fillRect(0, y + 2, w, 3);
                // Subtle knot
                if (row % 3 === 1) {
                    c.fillStyle = 'rgba(84,46,18,0.28)';
                    c.beginPath(); c.ellipse((off + 110) % w, y + 32, 12, 5, 0.1, 0, Math.PI * 2); c.fill();
                }
            }
        }).tex;
        floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
        floorTex.repeat.set(4, 3);
        const floor = addM(new THREE.PlaneGeometry(11.6, 8.6), mkMat(0xffffff, 0.40, 0.08, { map: floorTex }), 0, 0, 0.2, s);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;

        // Warm projected sunlight window patch + soft feathered volumetric sunbeam shaft!
        const patchTex = canvasTex(256, 256, (c, w, h) => {
            c.clearRect(0, 0, w, h);
            const g = c.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, 120);
            g.addColorStop(0, 'rgba(255,244,196,0.95)');
            g.addColorStop(0.55, 'rgba(255,235,170,0.45)');
            g.addColorStop(1, 'rgba(255,235,170,0)');
            c.fillStyle = g; c.fillRect(0, 0, w, h);
        }).tex;
        this.floorPatchMat = new THREE.MeshBasicMaterial({
            map: patchTex, color: 0xfff3c4, transparent: true, opacity: 0.24,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        this.floorLightPatch = addM(new THREE.PlaneGeometry(3.2, 2.2), this.floorPatchMat, 0.1, 0.013, -0.25, s);
        this.floorLightPatch.rotation.x = -Math.PI / 2;

        const beamTex = canvasTex(256, 256, (c, w, h) => {
            c.clearRect(0, 0, w, h);
            const vg = c.createLinearGradient(0, 0, 0, h);
            vg.addColorStop(0, 'rgba(255,240,180,0.85)');
            vg.addColorStop(0.55, 'rgba(255,236,165,0.28)');
            vg.addColorStop(1, 'rgba(255,236,165,0)');
            c.fillStyle = vg; c.fillRect(0, 0, w, h);
            c.globalCompositeOperation = 'destination-in';
            const hg = c.createLinearGradient(0, 0, w, 0);
            hg.addColorStop(0, 'rgba(0,0,0,0)');
            hg.addColorStop(0.22, 'rgba(0,0,0,1)');
            hg.addColorStop(0.78, 'rgba(0,0,0,1)');
            hg.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = hg; c.fillRect(0, 0, w, h);
        }).tex;
        this.sunBeamMat = new THREE.MeshBasicMaterial({
            map: beamTex, color: 0xffe8a3, transparent: true, opacity: 0.14,
            blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        });
        this.sunBeam = addM(new THREE.PlaneGeometry(3.2, 3.6), this.sunBeamMat, 0, 1.55, -1.75, s);
        this.sunBeam.rotation.x = 0.62;

        // Soft floating sunlit dust motes drifting across the living room!
        const moteGeo = new THREE.SphereGeometry(0.018, 6, 4);
        const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 0.48, depthWrite: false });
        for (let mi = 0; mi < 22; mi++) {
            const m = addM(moteGeo, moteMat, rand(-3.8, 3.8), rand(0.55, 2.85), rand(-2.4, 2.4), s);
            this.dustMotes.push({ mesh: m, bx: m.position.x, by: m.position.y, bz: m.position.z, ph: mi * 0.7, sp: rand(0.45, 0.95) });
        }
        // Subtle rising fireplace embers inside the hearth grate!
        const embGeo = new THREE.SphereGeometry(0.020, 6, 4);
        for (let ei = 0; ei < 10; ei++) {
            const em = addM(embGeo, mkEm(ei % 2 ? 0xf97316 : 0xfef08a, 2.4), -4.58 + rand(-0.08, 0.08), rand(0.28, 0.72), -0.92 + rand(-0.24, 0.24), s);
            this.embers.push({ mesh: em, ph: ei * 0.62, sp: rand(0.55, 1.05) });
        }
        // Michael's high-five rescue pad (glows when Michael is resting on timeout!)
        this.rescueRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
        this.rescueRing = addM(new THREE.RingGeometry(0.42, 0.56, 28), this.rescueRingMat, this.rescueSpot.x, 0.016, this.rescueSpot.z, s);
        this.rescueRing.rotation.x = -Math.PI / 2;
        // Speed-sneaker pickup powerup mesh (spawns periodically during chase!)
        const pwG = new THREE.Group();
        pwG.visible = false;
        boxM(0.28, 0.14, 0.15, mkEm(0x38bdf8, 1.5), 0, 0.08, 0, pwG);
        boxM(0.30, 0.05, 0.17, mkEm(0xfde047, 1.9), 0, 0.025, 0, pwG);
        const pwRing = addM(new THREE.TorusGeometry(0.24, 0.016, 8, 24), mkEm(0xfde047, 2.2), 0, 0.02, 0, pwG);
        pwRing.rotation.x = Math.PI / 2;
        s.add(pwG);
        this.powerup.mesh = pwG;

        // ---- PLUSH WOVEN GEOMETRIC LIVING-ROOM RUG (with cream fringe borders!) ----
        const rugTex = canvasTex(512, 320, (c, w, h) => {
            c.fillStyle = '#1b4a68'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#fbbf24'; c.lineWidth = 18; c.strokeRect(18, 18, w - 36, h - 36);
            c.strokeStyle = '#ef4444'; c.lineWidth = 6; c.strokeRect(42, 42, w - 84, h - 84);
            c.strokeStyle = '#93c5fd'; c.lineWidth = 3; c.strokeRect(54, 54, w - 108, h - 108);
            // Woven diamonds & center medallion
            for (let i = 0; i < 4; i++) {
                const cx = 100 + i * 104, cy = h / 2;
                c.fillStyle = '#fef3c7';
                c.beginPath(); c.moveTo(cx, cy - 54); c.lineTo(cx + 40, cy); c.lineTo(cx, cy + 54); c.lineTo(cx - 40, cy); c.closePath(); c.fill();
                c.fillStyle = i % 2 ? '#ef4444' : '#f59e0b';
                c.beginPath(); c.moveTo(cx, cy - 28); c.lineTo(cx + 21, cy); c.lineTo(cx, cy + 28); c.lineTo(cx - 21, cy); c.closePath(); c.fill();
            }
            // Subtle weave crosshatch
            c.fillStyle = 'rgba(255,255,255,0.04)';
            for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
        }).tex;
        const rug = addM(new THREE.PlaneGeometry(5.8, 3.7), mkMat(0xffffff, 0.94, 0, { map: rugTex }), 0, 0.009, 0.16, s);
        rug.rotation.x = -Math.PI / 2;
        const fringeM = mkMat(0xfef3c7, 0.95);
        for (let fi = -10; fi <= 10; fi++) {
            boxM(0.18, 0.012, 0.06, fringeM, -2.93, 0.007, 0.16 + fi * 0.17, s);
            boxM(0.18, 0.012, 0.06, fringeM,  2.93, 0.007, 0.16 + fi * 0.17, s);
        }

        // ---- WALLPAPER, RECESSED WAINSCOTING, CHAIR RAIL, BASEBOARDS & CROWN MOLDING ----
        const wpTex = canvasTex(256, 256, (c, w, h) => {
            c.fillStyle = '#fcf2de'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#ede0c6';
            for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 14, h);
            c.fillStyle = 'rgba(120,140,110,0.09)';
            for (let x = 7; x < w; x += 32) c.fillRect(x, 0, 2, h);
        }).tex;
        wpTex.wrapS = wpTex.wrapT = THREE.RepeatWrapping;
        wpTex.repeat.set(6, 2);
        const wallM = mkMat(0xffffff, 0.88, 0.01, { map: wpTex });
        const wainM = mkMat(0xefe4ce, 0.72, 0.03);
        const trimM = mkMat(0xfaf8f2, 0.48, 0.04);
        const oakM = mkMat(0x7c4a24, 0.44, 0.06);
        const oakDkM = mkMat(0x543118, 0.50, 0.06);
        const brassM = mkMat(0xd4a948, 0.24, 0.88);
        const ironM = mkMat(0x1f2430, 0.46, 0.72);

        boxM(11.4, 3.85, 0.2, wallM, 0, 1.92, -3.45, s);
        boxM(11.4, 0.94, 0.23, wainM, 0, 0.47, -3.44, s);
        boxM(11.4, 0.10, 0.28, trimM, 0, 0.96, -3.43, s); // Chair rail
        boxM(11.4, 0.16, 0.27, trimM, 0, 0.08, -3.43, s); // Baseboard
        boxM(11.4, 0.18, 0.30, trimM, 0, 3.74, -3.42, s); // Crown molding
        // Recessed wainscoting panels along back wall!
        for (let pi = -5; pi <= 5; pi++) {
            boxM(0.76, 0.54, 0.03, trimM, pi * 0.96, 0.52, -3.31, s);
            boxM(0.66, 0.44, 0.035, wainM, pi * 0.96, 0.52, -3.30, s);
        }
        // Left & right walls + molding
        [-1, 1].forEach((side) => {
            boxM(0.2, 3.85, 8.2, wallM, side * 5.2, 1.92, 0.2, s);
            boxM(0.24, 0.94, 8.2, wainM, side * 5.19, 0.47, 0.2, s);
            boxM(0.28, 0.10, 8.2, trimM, side * 5.18, 0.96, 0.2, s);
            boxM(0.27, 0.16, 8.2, trimM, side * 5.18, 0.08, 0.2, s);
            boxM(0.30, 0.18, 8.2, trimM, side * 5.17, 3.74, 0.2, s);
        });
        // Baseboard electrical outlet & floor air vent register (authentic house realism!)
        boxM(0.11, 0.16, 0.02, trimM, -2.15, 0.28, -3.30, s);
        boxM(0.03, 0.035, 0.025, ironM, -2.15, 0.31, -3.29, s);
        boxM(0.03, 0.035, 0.025, ironM, -2.15, 0.25, -3.29, s);
        const vent = boxM(0.54, 0.014, 0.24, brassM, 1.95, 0.008, -1.60, s);
        for (let vi = -3; vi <= 3; vi++) boxM(0.016, 0.018, 0.18, ironM, 1.95 + vi * 0.068, 0.01, -1.60, s);
        vent.castShadow = false;

        // ---- TWO-STORY OAK STAIRCASE (back-right recess, clear of toy chest!) ----
        const stairG = new THREE.Group();
        stairG.position.set(4.46, 0, -2.35);
        s.add(stairG);
        for (let st = 0; st < 6; st++) {
            const sy = 0.22 * st + 0.11;
            const sz = 0.65 - st * 0.26;
            boxM(0.86, 0.22, 0.26, trimM, 0, sy - 0.02, sz, stairG); // White riser
            boxM(0.88, 0.045, 0.30, oakM, 0, sy + 0.095, sz + 0.02, stairG); // Oak tread
            cylM(0.020, 0.020, 0.86, 8, trimM, -0.40, sy + 0.54, sz + 0.02, stairG); // Baluster
        }
        // Newel post with brass cap + sloped handrail
        boxM(0.11, 1.04, 0.11, oakDkM, -0.40, 0.52, 0.72, stairG);
        sphM(0.062, brassM, -0.40, 1.08, 0.72, stairG, 12);
        const rail = boxM(0.08, 0.06, 1.95, oakDkM, -0.40, 1.48, -0.05, stairG);
        rail.rotation.x = 0.72;

        // ---- PICTURE WINDOW, WOOD TRIM, PLEATED CURTAINS & BRASS ROD ----
        const winCv = canvasTex(512, 256, () => {});
        this.winCv = winCv;
        this.paintWindow();
        const winFrame = boxM(3.22, 1.62, 0.14, trimM, 0, 2.18, -3.32, s);
        boxM(3.40, 0.09, 0.26, trimM, 0, 1.38, -3.26, s); // Deep window sill
        this.winPane = addM(new THREE.PlaneGeometry(2.86, 1.30), new THREE.MeshBasicMaterial({ map: winCv.tex }), 0, 2.18, -3.23, s);
        // 6-pane colonial mullions
        boxM(0.07, 1.34, 0.12, trimM, -0.48, 2.18, -3.24, s);
        boxM(0.07, 1.34, 0.12, trimM,  0.48, 2.18, -3.24, s);
        boxM(2.90, 0.07, 0.12, trimM, 0, 2.18, -3.24, s);
        // Brass curtain rod + finials + flowing pleated teal drapes!
        cylM(0.024, 0.024, 3.82, 12, brassM, 0, 3.06, -3.14, s).rotation.z = Math.PI / 2;
        [-1.94, 1.94].forEach((fx) => sphM(0.055, brassM, fx, 3.06, -3.14, s, 10));
        const drapeM = mkMat(0x256368, 0.88, 0.02);
        [-1, 1].forEach((side) => {
            for (let pl = 0; pl < 3; pl++) {
                cylM(0.085, 0.105, 1.82, 10, drapeM, side * (1.58 + pl * 0.10), 2.14, -3.12 + (pl % 2) * 0.03, s);
            }
            // Gold tieback ribbon
            addM(new THREE.TorusGeometry(0.16, 0.022, 8, 16), brassM, side * 1.66, 1.85, -3.12, s).rotation.x = Math.PI / 2;
        });
        winFrame.castShadow = false;

        // ---- FRAMED FAMILY GALLERY & FLOATING WALL SHELVES ----
        const addFramed = (tex, x, y, z, w, h, frameMat = oakDkM) => {
            boxM(w + 0.12, h + 0.12, 0.05, frameMat, x, y, z, s);
            boxM(w + 0.06, h + 0.06, 0.052, trimM, x, y, z + 0.004, s); // Mat board
            addM(new THREE.PlaneGeometry(w, h), mkMat(0xffffff, 0.42, 0, { map: tex }), x, y, z + 0.032, s);
        };
        const signTex = canvasTex(256, 160, (c, w, h) => {
            c.fillStyle = '#fffbeb'; c.fillRect(0, 0, w, h);
            c.strokeStyle = '#dc2626'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
            c.fillStyle = '#1e293b'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center';
            c.fillText('HOUSE RULE #1', w / 2, 46);
            c.fillStyle = '#dc2626'; c.font = 'bold 28px sans-serif';
            c.fillText('NO DOGS ON', w / 2, 92);
            c.fillText('THE COUCH!', w / 2, 128);
        }).tex;
        addFramed(signTex, -2.95, 2.24, -3.32, 1.05, 0.66);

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
            c.fillText('CODY', w / 2, 234);
        }).tex;
        addFramed(codyArtTex, 2.95, 2.28, -3.32, 0.88, 0.88, brassM);

        // Kids' doodle art & floating oak shelf with books & succulent!
        const kidArt = canvasTex(192, 160, (c, w, h) => {
            c.fillStyle = '#fefce8'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#38bdf8'; c.fillRect(0, 0, w, 58);
            c.fillStyle = '#22c55e'; c.fillRect(0, 110, w, 50);
            c.fillStyle = '#fde047'; c.beginPath(); c.arc(150, 32, 18, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ef4444'; c.fillRect(58, 72, 62, 42);
            c.fillStyle = '#7c2d12'; c.beginPath(); c.moveTo(48, 72); c.lineTo(89, 36); c.lineTo(130, 72); c.closePath(); c.fill();
            c.fillStyle = '#0f172a'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('JACOB + MICHAEL', 96, 142);
        }).tex;
        addFramed(kidArt, -2.95, 1.38, -3.32, 0.66, 0.50);
        // Floating wall shelf above toy chest side
        boxM(1.05, 0.06, 0.24, oakM, 2.95, 1.48, -3.23, s);
        [[2.62, 0xef4444], [2.72, 0x3b82f6], [2.82, 0x22c55e]].forEach(([bx, bc], bi) => boxM(0.08, 0.26 + bi * 0.02, 0.16, mkMat(bc, 0.65), bx, 1.64, -3.23, s));
        cylM(0.08, 0.06, 0.12, 10, mkMat(0xb45309, 0.7), 3.24, 1.57, -3.22, s);
        sphM(0.08, mkMat(0x16a34a, 0.75), 3.24, 1.66, -3.22, s, 10);

        // ---- HERO PLUSH SECTIONAL COUCH (pulled forward away from back wall for real 3D room depth!) ----
        const couchG = new THREE.Group();
        couchG.name = 'heroCouch';
        couchG.position.z = 0.62;
        s.add(couchG);
        // Subtle pulsing green Couch Jump Ready ring on the center seat!
        this.couchRingMat = mkEm(0x4ade80, 0.0);
        this.couchRing = addM(new THREE.RingGeometry(0.42, 0.50, 28), this.couchRingMat, 0, 0.62, -2.26, couchG);
        this.couchRing.rotation.x = -Math.PI / 2;
        this.couchRing.material.transparent = true;
        this.couchRing.material.opacity = 0;
        const couchShad = makeShadowDisc(2.05, 0.85, 0.36);
        couchShad.position.set(0, 0.011, -2.35);
        couchG.add(couchShad);

        const fabricM = mkMat(0x28635e, 0.86, 0.02);
        const cushionM = mkMat(0x367d77, 0.84, 0.02);
        const pipeM = mkMat(0x88d4cc, 0.72, 0.04);
        const goldCushM = mkMat(0x3e918a, 0.78, 0.05, { emissive: 0x0f766e, emissiveIntensity: 0.14 });
        // Turned oak bun feet
        [[-1.68, -2.82], [1.68, -2.82], [-1.68, -1.90], [1.68, -1.90]].forEach(([lx, lz]) => {
            cylM(0.062, 0.042, 0.14, 14, oakDkM, lx, 0.07, lz, couchG);
            cylM(0.068, 0.068, 0.02, 14, brassM, lx, 0.135, lz, couchG);
        });
        // Base frame + front welt piping
        boxM(3.76, 0.27, 1.22, fabricM, 0, 0.26, -2.37, couchG);
        boxM(3.78, 0.025, 0.03, pipeM, 0, 0.385, -1.76, couchG);
        // Backrest frame + curved rolled armrests with pleated front faces
        boxM(3.76, 0.90, 0.30, fabricM, 0, 0.80, -2.84, couchG);
        for (const side of [-1, 1]) {
            boxM(0.30, 0.56, 1.20, fabricM, side * 1.73, 0.57, -2.37, couchG);
            const roll = cylM(0.155, 0.155, 1.20, 18, fabricM, side * 1.73, 0.84, -2.37, couchG);
            roll.rotation.x = Math.PI / 2;
            const faceCap = cylM(0.148, 0.148, 0.04, 18, pipeM, side * 1.73, 0.84, -1.76, couchG);
            faceCap.rotation.x = Math.PI / 2;
            cylM(0.026, 0.026, 0.05, 10, fabricM, side * 1.73, 0.84, -1.75, couchG).rotation.x = Math.PI / 2;
        }
        // Woven plaid throw blanket draped naturally with dangling fringe tassels!
        const plaidTex = canvasTex(128, 128, (c, w, h) => {
            c.fillStyle = '#c2410c'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#fbbf24'; c.fillRect(0, 28, w, 14); c.fillRect(0, 84, w, 14);
            c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(28, 0, 14, h); c.fillRect(84, 0, 14, h);
            c.fillStyle = '#7c2d12'; c.fillRect(0, 56, w, 8); c.fillRect(56, 0, 8, h);
        }).tex;
        const plaidM = mkMat(0xffffff, 0.92, 0, { map: plaidTex });
        boxM(0.35, 0.18, 0.64, plaidM, 1.73, 0.93, -2.26, couchG);
        boxM(0.06, 0.44, 0.62, plaidM, 1.90, 0.66, -2.26, couchG);
        for (let ti = -3; ti <= 3; ti++) {
            boxM(0.02, 0.10, 0.04, mkMat(0xfef3c7, 0.95), 1.90, 0.40, -2.26 + ti * 0.082, couchG);
        }

        // 3 Individually Bouncing Cushions with bullnose fronts, white welt piping & tufted backrests!
        this.cushions = [];
        for (let ci = 0; ci < 3; ci++) {
            const cx = (ci - 1) * 1.05;
            const cGrp = new THREE.Group();
            cGrp.position.set(cx, 0.49, -2.28);
            couchG.add(cGrp);
            const cm = boxM(1.01, 0.21, 0.86, ci === 1 ? goldCushM : cushionM, 0, 0, 0, cGrp);
            cm.userData.interact = 'couch';
            const bull = cylM(0.105, 0.105, 1.00, 14, ci === 1 ? goldCushM : cushionM, 0, 0, 0.43, cGrp);
            bull.rotation.z = Math.PI / 2; bull.userData.interact = 'couch';
            // Crisp contrast piping seams
            const pip = ci === 1 ? brassM : pipeM;
            boxM(1.015, 0.018, 0.022, pip, 0, 0.105, 0.43, cGrp);
            boxM(1.015, 0.018, 0.022, pip, 0, -0.10, 0.43, cGrp);
            this.cushions.push(cGrp);

            // Tufted back cushion with 2 inset button dimples!
            const bcGrp = new THREE.Group();
            bcGrp.position.set(cx, 0.84, -2.66);
            bcGrp.rotation.x = -0.14;
            couchG.add(bcGrp);
            boxM(0.99, 0.52, 0.22, cushionM, 0, 0, 0, bcGrp);
            boxM(1.00, 0.02, 0.23, pipeM, 0, 0.26, 0, bcGrp);
            [-0.22, 0.22].forEach((bx) => sphM(0.026, fabricM, bx, 0.02, 0.105, bcGrp, 10));
        }
        // Plump throw pillows with center buttons!
        const pCols = [0xf59e0b, 0xef4444, 0x38bdf8];
        [[-1.32, 0.78, -2.50, 0.30], [1.32, 0.78, -2.50, -0.30], [-0.46, 0.76, -2.54, 0.12]].forEach(([px, py, pz, rz], pi) => {
            const pil = new THREE.Group();
            pil.position.set(px, py, pz); pil.rotation.z = rz;
            couchG.add(pil);
            sphM(0.22, mkMat(pCols[pi], 0.86), 0, 0, 0, pil, 14).scale.set(0.95, 0.92, 0.42);
            sphM(0.032, trimM, 0, 0, 0.09, pil, 8);
        });

        // ---- DETAILED COFFEE TABLE (slatted lower shelf, biscuit jar, mugs w/ handles, remote!) ----
        const ctShad = makeShadowDisc(1.12, 0.58, 0.32);
        ctShad.position.set(0, 0.012, -0.02);
        s.add(ctShad);
        boxM(1.94, 0.065, 0.92, oakM, 0, 0.43, -0.02, s);
        boxM(1.98, 0.022, 0.96, oakDkM, 0, 0.395, -0.02, s); // Chamfer apron
        // Slatted lower magazine shelf + colorful books
        for (let si = -2; si <= 2; si++) boxM(1.66, 0.024, 0.10, oakM, 0, 0.17, -0.02 + si * 0.15, s);
        boxM(0.32, 0.06, 0.24, mkMat(0x2563eb, 0.65), -0.45, 0.21, -0.04, s).rotation.y = 0.2;
        boxM(0.28, 0.04, 0.22, mkMat(0xef4444, 0.65), -0.44, 0.26, -0.02, s).rotation.y = -0.15;
        [[-0.84, -0.38], [0.84, -0.38], [-0.84, 0.34], [0.84, 0.34]].forEach(([lx, lz]) => {
            cylM(0.046, 0.032, 0.42, 12, oakDkM, lx, 0.21, lz, s);
        });
        // Ceramic Dog Biscuit Bowl + bones pile
        const bBowl = cylM(0.185, 0.145, 0.13, 18, mkMat(0xdc2626, 0.28), -0.36, 0.525, -0.05, s);
        bBowl.userData.interact = 'biscuits';
        addM(new THREE.TorusGeometry(0.18, 0.014, 8, 22), trimM, -0.36, 0.585, -0.05, s).rotation.x = Math.PI / 2;
        for (let bi = 0; bi < 5; bi++) {
            boxM(0.09, 0.032, 0.042, mkMat(0xf59e0b, 0.62), -0.36 + Math.cos(bi * 1.25) * 0.065, 0.59, -0.05 + Math.sin(bi * 1.25) * 0.055, s).rotation.y = bi;
        }
        // Coaster + Coffee mug with C-handle!
        cylM(0.088, 0.088, 0.012, 16, oakDkM, 0.42, 0.468, 0.08, s);
        cylM(0.064, 0.058, 0.115, 16, mkMat(0x0ea5e9, 0.22), 0.42, 0.53, 0.08, s);
        addM(new THREE.TorusGeometry(0.036, 0.010, 8, 12, Math.PI), mkMat(0x0ea5e9, 0.22), 0.48, 0.53, 0.08, s).rotation.z = -Math.PI / 2;
        boxM(0.32, 0.038, 0.24, mkMat(0xfacc15, 0.5), 0.44, 0.48, -0.20, s).rotation.y = 0.26;
        boxM(0.08, 0.025, 0.22, ironM, 0.08, 0.478, 0.18, s).rotation.y = -0.35; // TV remote!

        // ---- WINGBACK ARMCHAIR (flush against the left wall beside the fireplace!) & OTTOMAN ----
        const armShad = makeShadowDisc(0.72, 0.76, 0.34); armShad.position.set(-4.48, 0.012, 0.88); s.add(armShad);
        const armM = mkMat(0xa84b0a, 0.80, 0.04);
        const armDk = mkMat(0x7c3405, 0.84, 0.02);
        const armG = new THREE.Group();
        armG.position.set(-4.48, 0, 0.88);
        armG.rotation.y = Math.PI / 2; // Back flush against the left wall, facing into the room!
        s.add(armG);
        boxM(1.18, 0.44, 1.04, armM, 0, 0.28, 0, armG);
        boxM(1.18, 0.72, 0.26, armM, 0, 0.74, -0.44, armG);
        [[-0.26, 0.86], [0.26, 0.86], [0, 0.70]].forEach(([bx, by]) => sphM(0.026, armDk, bx, by, -0.30, armG, 8));
        for (const sd of [-1, 1]) {
            boxM(0.18, 0.48, 1.02, armM, sd * 0.52, 0.54, 0, armG);
            cylM(0.09, 0.09, 1.02, 12, armM, sd * 0.52, 0.78, 0, armG).rotation.x = Math.PI / 2;
        }
        [[-0.46, -0.38], [0.46, -0.38], [-0.46, 0.38], [0.46, 0.38]].forEach(([lx, lz]) => cylM(0.04, 0.03, 0.14, 10, oakDkM, lx, 0.07, lz, armG));

        const ottShad = makeShadowDisc(0.60, 0.60, 0.32); ottShad.position.set(3.22, 0.012, 0.65); s.add(ottShad);
        cylM(0.47, 0.49, 0.38, 22, mkMat(0x3730a3, 0.68, 0.08), 3.22, 0.21, 0.65, s);
        cylM(0.43, 0.45, 0.09, 22, mkMat(0x4f46e5, 0.65, 0.08), 3.22, 0.42, 0.65, s);
        sphM(0.032, mkMat(0x1e1b4b, 0.7), 3.22, 0.465, 0.65, s, 10);
        for (let ni = 0; ni < 12; ni++) {
            const na = (ni / 12) * Math.PI * 2;
            sphM(0.014, brassM, 3.22 + Math.cos(na) * 0.475, 0.36, 0.65 + Math.sin(na) * 0.475, s, 6);
        }

        // ---- TEXTURED BRICK FIREPLACE, HEARTH SLAB, LOGS, TOOLS & MANTEL CLOCK ----
        const brickTex = canvasTex(256, 256, (c, w, h) => {
            c.fillStyle = '#d6c8b8'; c.fillRect(0, 0, w, h); // mortar
            const cols = ['#9a3412', '#b45309', '#7c2d12', '#a83b18', '#8c3016'];
            for (let r = 0; r < 10; r++) {
                const off = (r % 2) * 32;
                for (let x = -32; x < w + 32; x += 64) {
                    c.fillStyle = cols[(r * 7 + x) % cols.length];
                    c.fillRect(x + off + 2, r * 26 + 2, 60, 22);
                }
            }
        }).tex;
        const brickM = mkMat(0xffffff, 0.90, 0.02, { map: brickTex });
        boxM(0.62, 1.62, 1.92, brickM, -4.92, 0.81, -0.92, s);
        boxM(0.95, 0.12, 2.24, mkMat(0x78716c, 0.78, 0.06), -4.74, 0.06, -0.92, s); // Raised stone hearth
        boxM(0.76, 0.14, 2.18, oakDkM, -4.84, 1.66, -0.92, s); // Mantel beam
        boxM(0.36, 0.82, 1.00, mkMat(0x0c0e14, 0.92), -4.72, 0.49, -0.92, s);
        // Iron grate + stacked glowing logs + multi-layered flames!
        cylM(0.065, 0.065, 0.64, 10, oakDkM, -4.64, 0.20, -0.92, s).rotation.x = Math.PI / 2;
        cylM(0.055, 0.055, 0.56, 10, oakDkM, -4.58, 0.26, -0.88, s).rotation.x = Math.PI / 2 + 0.35;
        this.fireMesh = addM(new THREE.ConeGeometry(0.24, 0.52, 8), mkEm(0xf97316, 2.3), -4.60, 0.42, -0.92, s);
        this.fireCore = addM(new THREE.ConeGeometry(0.12, 0.34, 8), mkEm(0xfef08a, 2.8), -4.56, 0.38, -0.92, s);
        // Brass fireplace tool stand
        cylM(0.09, 0.10, 0.03, 12, brassM, -4.48, 0.135, -1.78, s);
        cylM(0.014, 0.014, 0.62, 8, brassM, -4.48, 0.45, -1.78, s);
        // Mantel clock with brass bezel & non-flickering offset dial + pivoted rotating hand!
        const clock = boxM(0.26, 0.38, 0.34, oakDkM, -4.76, 1.92, -0.92, s);
        clock.userData.interact = 'clock';
        addM(new THREE.TorusGeometry(0.12, 0.014, 8, 22), brassM, -4.614, 1.93, -0.92, s).rotation.y = Math.PI / 2;
        this.clockFace = addM(new THREE.CircleGeometry(0.11, 20), mkEm(0xfef3c7, 0.85), -4.616, 1.93, -0.92, s);
        this.clockFace.rotation.y = Math.PI / 2;
        this.clockFace.userData.interact = 'clock';
        this.clockHand = new THREE.Group();
        this.clockHand.position.set(-4.600, 1.93, -0.92);
        s.add(this.clockHand);
        boxM(0.008, 0.075, 0.012, ironM, 0, 0.030, 0, this.clockHand);
        boxM(0.008, 0.012, 0.052, ironM, 0, 0, -0.020, this.clockHand);
        sphM(0.012, brassM, 0.002, 0, 0, this.clockHand, 8);

        // ---- DETAILED RETRO CRT ENTERTAINMENT CONSOLE (VCR, VHS, Game Console!) ----
        boxM(0.78, 0.62, 2.02, oakM, 4.60, 0.31, -0.18, s);
        [-0.64, 0.28].forEach((cz) => {
            boxM(0.04, 0.44, 0.72, oakDkM, 4.20, 0.30, cz, s);
            sphM(0.024, brassM, 4.16, 0.34, cz > 0 ? cz - 0.24 : cz + 0.24, s, 8);
        });
        // Glowing VCR deck + stacked VHS tapes + retro game console!
        boxM(0.32, 0.10, 0.56, ironM, 4.46, 0.67, 0.50, s);
        boxM(0.01, 0.03, 0.16, mkEm(0x39ff14, 1.8), 4.29, 0.67, 0.64, s);
        boxM(0.24, 0.06, 0.18, mkMat(0xdc2626, 0.6), 4.44, 0.65, -0.92, s);
        boxM(0.24, 0.06, 0.18, mkMat(0x2563eb, 0.6), 4.44, 0.71, -0.90, s);
        // Sculpted CRT Television
        boxM(0.68, 0.90, 1.20, mkMat(0x1f2430, 0.42), 4.58, 1.07, -0.18, s).userData.interact = 'tv';
        boxM(0.06, 0.76, 1.04, mkMat(0x0f1219, 0.35), 4.24, 1.07, -0.18, s).userData.interact = 'tv';
        this.tvCv = canvasTex(256, 192, () => {});
        this.paintTv();
        const tvScr = addM(new THREE.PlaneGeometry(0.86, 0.64), new THREE.MeshBasicMaterial({ map: this.tvCv.tex }), 4.205, 1.08, -0.22, s);
        tvScr.rotation.y = -Math.PI / 2;
        tvScr.userData.interact = 'tv';
        // Chrome dials & speaker louver beside CRT screen
        cylM(0.03, 0.03, 0.03, 12, brassM, 4.21, 1.24, 0.30, s).rotation.z = Math.PI / 2;
        cylM(0.03, 0.03, 0.03, 12, brassM, 4.21, 1.12, 0.30, s).rotation.z = Math.PI / 2;
        for (const sd of [-1, 1]) {
            const ant = cylM(0.009, 0.009, 0.64, 6, mkMat(0xdbeafe, 0.18, 0.92), 4.56, 1.76, -0.18 + sd * 0.18, s);
            ant.rotation.x = sd * 0.45;
        }

        // ---- HEIRLOOM TOY CHEST WITH TOYS PEEKING OUT ----
        const chShad = makeShadowDisc(0.70, 0.48, 0.30); chShad.position.set(3.12, 0.012, -2.62); s.add(chShad);
        const chestG = new THREE.Group();
        chestG.position.set(3.12, 0, -2.62);
        s.add(chestG);
        const cb = boxM(1.06, 0.56, 0.72, mkMat(0xd97706, 0.48), 0, 0.28, 0, chestG);
        cb.userData.interact = 'chest';
        // Brass corner brackets + keyhole latch
        [-0.52, 0.52].forEach((bx) => boxM(0.05, 0.58, 0.74, brassM, bx, 0.28, 0, chestG));
        boxM(0.12, 0.10, 0.04, brassM, 0, 0.44, 0.37, chestG);
        this.chestLid = new THREE.Group();
        this.chestLid.position.set(0, 0.56, -0.36);
        chestG.add(this.chestLid);
        const lidMesh = boxM(1.10, 0.12, 0.76, mkMat(0xf59e0b, 0.42), 0, 0.06, 0.36, this.chestLid);
        lidMesh.userData.interact = 'chest';
        // Peeking soccer ball & plush bear ears on top/edge!
        sphM(0.13, trimM, -0.24, 0.58, 0.06, chestG, 12);
        sphM(0.10, mkMat(0x92400e, 0.8), 0.28, 0.58, 0.02, chestG, 12);

        // ---- CARDBOARD FORT BOX WITH DUCT TAPE, FAIRY LIGHTS & DOORWAY ----
        const ftShad = makeShadowDisc(0.76, 0.62, 0.32); ftShad.position.set(-3.75, 0.012, -2.52); s.add(ftShad);
        const boxM2 = mkMat(0xc49560, 0.90, 0.01);
        boxM(1.20, 0.94, 0.96, boxM2, -3.75, 0.47, -2.52, s).userData.interact = 'fort';
        // Open top cardboard flaps + grey duct tape strip!
        const flL = boxM(0.42, 0.03, 0.94, boxM2, -4.38, 0.98, -2.52, s); flL.rotation.z = 0.55;
        const flR = boxM(0.36, 0.03, 0.94, boxM2, -3.14, 0.98, -2.52, s); flR.rotation.z = -0.30;
        boxM(1.22, 0.05, 0.08, mkMat(0x94a3b8, 0.52), -3.75, 0.92, -2.04, s); // duct tape
        boxM(0.56, 0.58, 0.05, mkMat(0x1f140c, 0.95), -3.75, 0.30, -2.04, s).userData.interact = 'fort';
        // Warm fairy string lights along fort roof rim!
        for (let li = 0; li < 6; li++) {
            sphM(0.028, mkEm(li % 2 ? 0xfef08a : 0x38bdf8, 2.2), -4.25 + li * 0.20, 0.96, -2.02, s, 8);
        }
        const fortSign = canvasTex(256, 96, (c, w, h) => {
            c.fillStyle = '#d4a373'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#1e293b'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center';
            c.fillText('FORT JACOB', w / 2, 42);
            c.fillStyle = '#dc2626'; c.font = 'bold 26px sans-serif';
            c.fillText('NO DOGS!', w / 2, 78);
        }).tex;
        addM(new THREE.PlaneGeometry(0.92, 0.34), mkMat(0xffffff, 0.85, 0, { map: fortSign }), -3.75, 0.76, -2.025, s);

        // ---- BRASS FLUTED FLOOR LAMP (with pull chain & warm pleated shade!) ----
        cylM(0.24, 0.28, 0.06, 18, brassM, -2.35, 0.03, -2.65, s);
        cylM(0.036, 0.044, 1.72, 12, brassM, -2.35, 0.89, -2.65, s).userData.interact = 'lamp';
        this.lampShade = addM(new THREE.CylinderGeometry(0.20, 0.38, 0.44, 20), mkEm(0xfef08a, 1.0), -2.35, 1.74, -2.65, s);
        this.lampShade.userData.interact = 'lamp';
        cylM(0.005, 0.005, 0.22, 6, brassM, -2.26, 1.44, -2.62, s);
        sphM(0.018, brassM, -2.26, 1.32, -2.62, s, 8);

        // ---- DETAILED POTTED FICUS PLANT (fluted terracotta pot, branches, 16 leaf clusters!) ----
        const plShad = makeShadowDisc(0.38, 0.38, 0.28); plShad.position.set(2.18, 0.012, -2.72); s.add(plShad);
        this.plantG = new THREE.Group();
        this.plantG.position.set(2.18, 0, -2.72);
        s.add(this.plantG);
        cylM(0.25, 0.18, 0.38, 16, mkMat(0xb45309, 0.68), 0, 0.19, 0, this.plantG);
        addM(new THREE.TorusGeometry(0.25, 0.025, 8, 18), mkMat(0x9a3412, 0.7), 0, 0.37, 0, this.plantG).rotation.x = Math.PI / 2;
        cylM(0.22, 0.22, 0.03, 14, mkMat(0x3f2e1f, 0.95), 0, 0.36, 0, this.plantG);
        cylM(0.038, 0.058, 0.96, 10, oakDkM, 0, 0.80, 0, this.plantG);
        const leafCols = [0x15803d, 0x16a34a, 0x22c55e, 0x14532d];
        for (let li = 0; li < 14; li++) {
            const ang = (li / 14) * Math.PI * 2;
            const rr = 0.08 + (li % 3) * 0.11;
            const ly = 1.05 + (li % 4) * 0.11;
            const lf = sphM(0.16 + (li % 2) * 0.04, mkMat(leafCols[li % 4], 0.72), Math.cos(ang) * rr, ly, Math.sin(ang) * rr, this.plantG, 10);
            lf.scale.set(1.15, 0.85, 0.95);
        }

        // ---- CEILING MEDALLION + 4-BLADE WOODEN CEILING FAN WITH LIGHT GLOBE ----
        this.fanG = new THREE.Group();
        this.fanG.position.set(0, 3.62, -0.2);
        s.add(this.fanG);
        cylM(0.32, 0.32, 0.04, 22, trimM, 0, 0.12, 0, this.fanG);
        cylM(0.16, 0.16, 0.14, 16, brassM, 0, 0, 0, this.fanG);
        sphM(0.12, mkEm(0xfff7d6, 1.3), 0, -0.11, 0, this.fanG, 14);
        for (let fi = 0; fi < 4; fi++) {
            const b = boxM(1.42, 0.028, 0.22, oakM, 0, -0.02, 0, this.fanG);
            b.rotation.y = (fi * Math.PI) / 2;
        }

        // ---- COZY PET FEEDING MAT (positioned clearly left of couch, fort & rug!) ----
        boxM(0.95, 0.016, 0.50, mkMat(0x0ea5e9, 0.72), -2.85, 0.01, -1.42, s);
        [-3.08, -2.62].forEach((fx, fi) => {
            cylM(0.14, 0.16, 0.08, 16, mkMat(0xcbd5e1, 0.18, 0.92), fx, 0.05, -1.42, s);
            cylM(0.125, 0.125, 0.02, 16, fi === 0 ? mkMat(0x38bdf8, 0.12, 0.2) : mkMat(0x78350f, 0.85), fx, 0.085, -1.42, s);
        });

        // ---- PLAYFUL SCATTERED KIDS' ALPHABET BLOCKS ----
        [[2.15, 1.85, 0xef4444], [2.36, 1.98, 0x3b82f6], [2.25, 2.18, 0xfacc15]].forEach(([bx, bz, bc], bi) => {
            boxM(0.15, 0.15, 0.15, mkMat(bc, 0.55), bx, 0.075, bz, s).rotation.y = bi * 0.6;
        });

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
        this.brothers.forEach((b) => {
            b.mesh.position.set(b.x, b.y, b.z);
            b.mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            s.add(b.mesh);
        });
        this.cody.mesh = buildMrCody({ variant: 'normal' });
        this.cody.mesh.position.set(this.cody.x, this.cody.y, this.cody.z);
        this.cody.mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        s.add(this.cody.mesh);
        if (this.cushions.length) {
            this.cushions.forEach((cGrp) => cGrp.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }));
        }
    }

    applyDayLighting() {
        if (this.headless || !this.hemiLight || !this.sunLight) return;
        const tod = this.getTimeOfDay();
        const dl = tod.daylight, ss = tod.sunsetAmt, nt = tod.nightAmt;
        if (this.discoT <= 0) {
            const skyBg = lerpColorHex(lerpColorHex(0x0b122b, 0x3f2440, ss), 0x403344, dl * (1 - ss * 0.6));
            const fogCol = lerpColorHex(lerpColorHex(0x162044, 0xfb923c, ss), 0xffe9cf, dl * (1 - ss * 0.5));
            const hemiSky = lerpColorHex(lerpColorHex(0x3a549c, 0xffc090, ss), 0xfff7e6, dl);
            const sunCol = lerpColorHex(lerpColorHex(0x88b4ff, 0xff9452, ss), 0xfff1d2, dl);
            if (this.scene) {
                this.scene.background.setHex(skyBg);
                if (this.scene.fog) this.scene.fog.color.setHex(fogCol);
            }
            this.hemiLight.color.setHex(hemiSky);
            this.hemiLight.intensity = 0.42 + dl * 0.72 + ss * 0.14;
            this.sunLight.color.setHex(sunCol);
            this.sunLight.intensity = 0.34 + dl * 1.18;
            // Smooth solar arc across the room!
            const arcAng = (tod.dt - 0.5) * Math.PI * 1.65;
            this.sunLight.position.set(Math.sin(arcAng) * 6.2, 3.2 + Math.max(0.2, tod.elev) * 6.2, 4.6);
            if (this.fillLight) this.fillLight.intensity = 0.28 + dl * 0.24;
            if (this.winLight) {
                this.winLight.color.setHex(lerpColorHex(lerpColorHex(0x6366f1, 0xfb7185, ss), 0x93d5ff, dl));
                this.winLight.intensity = 0.48 + dl * 0.65 + ss * 0.35;
            }
            if (this.lampLight) this.lampLight.intensity = 1.25 + nt * 1.65 + ss * 0.55;
            if (this.floorPatchMat) {
                this.floorPatchMat.color.setHex(lerpColorHex(lerpColorHex(0x60a5fa, 0xfdba74, ss), 0xfff3c4, dl));
                this.floorPatchMat.opacity = 0.05 + dl * 0.24 + ss * 0.14;
            }
            if (this.sunBeamMat) {
                this.sunBeamMat.color.setHex(lerpColorHex(lerpColorHex(0x60a5fa, 0xfb923c, ss), 0xffe8a3, dl));
                this.sunBeamMat.opacity = dl * 0.15 + ss * 0.09;
            }
            if (this.sunBeam) this.sunBeam.rotation.y = Math.sin(arcAng) * 0.18;
        }
    }

    paintWindow() {
        if (!this.winCv) return;
        const { ctx: c, cv, tex } = this.winCv;
        const w = cv.width, h = cv.height;
        const tod = this.getTimeOfDay();
        const dl = tod.daylight, ss = tod.sunsetAmt, nt = tod.nightAmt;
        const topCol = cssHex(lerpColorHex(lerpColorHex(0x060b1d, 0x5b21b6, ss), 0x2ca8f0, dl));
        const midCol = cssHex(lerpColorHex(lerpColorHex(0x111a3b, 0xfb7185, ss), 0x67d0ff, dl));
        const botCol = cssHex(lerpColorHex(lerpColorHex(0x1e2959, 0xfde047, ss), 0xc7eeff, dl));
        const sky = c.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, topCol); sky.addColorStop(0.58, midCol); sky.addColorStop(1, botCol);
        c.fillStyle = sky; c.fillRect(0, 0, w, h);

        // Twinkling stars smoothly fade in during dusk/night!
        if (nt > 0.08) {
            for (let i = 0; i < 28; i++) {
                const tw = 0.45 + 0.55 * Math.sin(this.t * 2.6 + i * 1.9);
                c.fillStyle = `rgba(255,250,210,${(nt * tw).toFixed(2)})`;
                const sx = (i * 53 + 17) % w, sy = (i * 29 + 11) % 136;
                const sz = i % 5 === 0 ? 3.5 : 2.2;
                c.fillRect(sx, sy, sz, sz);
            }
        }
        // Continuous Sun Arc across the sky!
        const sunFrac = (tod.dt - 0.20) / 0.60;
        if (sunFrac > -0.15 && sunFrac < 1.15 && this.midnightT <= 0) {
            const sx = sunFrac * w;
            const sy = h - 56 - Math.sin(clamp(sunFrac, 0, 1) * Math.PI) * 145;
            const halo = c.createRadialGradient(sx, sy, 8, sx, sy, 68);
            halo.addColorStop(0, ss > 0.35 ? 'rgba(255,190,90,0.92)' : 'rgba(255,248,190,0.85)');
            halo.addColorStop(1, 'rgba(255,200,90,0)');
            c.fillStyle = halo; c.beginPath(); c.arc(sx, sy, 68, 0, Math.PI * 2); c.fill();
            c.fillStyle = ss > 0.45 ? '#fb923c' : '#fef08a';
            c.beginPath(); c.arc(sx, sy, 26, 0, Math.PI * 2); c.fill();
        }
        // Continuous Moon Arc across the night sky!
        const moonDt = (tod.dt + 0.5) % 1;
        const moonFrac = (moonDt - 0.20) / 0.60;
        if ((moonFrac > -0.15 && moonFrac < 1.15 && nt > 0.12) || this.midnightT > 0) {
            const mx = this.midnightT > 0 ? 388 : moonFrac * w;
            const my = this.midnightT > 0 ? 54 : (h - 60 - Math.sin(clamp(moonFrac, 0, 1) * Math.PI) * 138);
            c.globalAlpha = this.midnightT > 0 ? 1 : clamp(nt * 1.35, 0, 1);
            c.fillStyle = '#fef9c3'; c.beginPath(); c.arc(mx, my, 24, 0, Math.PI * 2); c.fill();
            c.fillStyle = topCol; c.beginPath(); c.arc(mx + 9, my - 5, 20, 0, Math.PI * 2); c.fill();
            c.globalAlpha = 1;
        }
        // Layered drifting soft clouds tinted by sun/sunset/night!
        const cloudCol = cssHex(lerpColorHex(lerpColorHex(0x2a3558, 0xffd2b8, ss), 0xffffff, dl));
        c.fillStyle = cloudCol;
        c.globalAlpha = 0.28 + dl * 0.55;
        for (let ci = 0; ci < 3; ci++) {
            const cx = ((this.t * (10 + ci * 4) + ci * 190) % (w + 180)) - 90;
            const cy = 54 + ci * 28;
            c.beginPath(); c.arc(cx, cy, 24, 0, Math.PI * 2); c.arc(cx + 26, cy - 8, 30, 0, Math.PI * 2); c.arc(cx + 56, cy, 20, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;

        // Rolling distant hills + oak tree silhouettes + neighbor house with glowing dusk windows!
        c.fillStyle = cssHex(lerpColorHex(lerpColorHex(0x0c2420, 0x3b4d38, ss), 0x16a34a, dl * 0.72));
        c.beginPath(); c.moveTo(0, h - 52); c.quadraticCurveTo(130, h - 118, 280, h - 68); c.quadraticCurveTo(410, h - 122, w, h - 56); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
        // Neighbor house silhouette
        c.fillStyle = cssHex(lerpColorHex(0x111827, 0x475569, dl));
        c.fillRect(366, h - 112, 74, 48);
        c.beginPath(); c.moveTo(356, h - 112); c.lineTo(403, h - 140); c.lineTo(450, h - 112); c.closePath(); c.fill();
        const winGlow = nt > 0.28 || ss > 0.4;
        c.fillStyle = winGlow ? '#fde047' : '#93c5fd';
        c.fillRect(380, h - 98, 16, 16); c.fillRect(410, h - 98, 16, 16);
        // Oak trees
        [68, 128, 472].forEach((tx, ti) => {
            c.fillStyle = cssHex(lerpColorHex(0x1e130c, 0x5c3818, dl));
            c.fillRect(tx - 5, h - 92, 10, 38);
            c.fillStyle = cssHex(lerpColorHex(0x0d281a, 0x15803d, dl));
            c.beginPath(); c.arc(tx, h - 108 - (ti % 2) * 8, 26, 0, Math.PI * 2); c.fill();
        });
        // Foreground lawn & crisp picket fence!
        c.fillStyle = cssHex(lerpColorHex(0x0f2e1e, 0x22c55e, dl * 0.85));
        c.fillRect(0, h - 52, w, 52);
        c.fillStyle = cssHex(lerpColorHex(0x64748b, 0xf8fafc, dl));
        for (let px = 0; px < w; px += 28) c.fillRect(px, h - 78, 14, 44);
        c.fillRect(0, h - 66, w, 7);

        // RARE MAILMAN SILHOUETTE!
        if (this.mailmanActive) {
            const mx = ((this.mailmanX + 6) / 12) * w;
            c.fillStyle = '#1e3a8a';
            c.fillRect(mx - 18, h - 126, 36, 56);
            c.beginPath(); c.arc(mx, h - 140, 16, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#60a5fa';
            c.fillRect(mx - 14, h - 154, 34, 9);
            c.fillStyle = '#fef3c7';
            c.fillRect(mx + 14, h - 110, 26, 18);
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
                if (this.mult >= 5) this.spawnSecretRelic('cody_couch_crown', 0, 1.25, -1.72);
            } else {
                this.flash('TV CHANNEL ' + (this.tvChannel === 0 ? '1' : '4'), 1.0);
            }
        } else if (kind === 'chest') {
            sfx('squeak');
            if (this.chestLid) this.chestLid.rotation.x = -1.15;
            this.decoyAmmo = Math.min(4, this.decoyAmmo + 1);
            this.flash('🦆 +1 SQUEAKY DECOY! (Press T)', 1.8);
            this.spawnSecretRelic('cody_squeaky_duck', 3.12, 0.85, -2.10);
            this.spawnBurst(3.12, 0.8, -2.5, 0xfacc15, 12);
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
            b.talkT = 0.72;
            Voice.kidExclaim('jump_off', b.id);
            this.pushBubble(b.id, pick(JUMP_OFF_LINES).replace('{R}', String(this.round)), '#4ade80', 1.8);
            this.cody.state = 'LOCKED_ON';
            this.cody.alertIcon = '!';
            this.cody.alertT = 1.0;
            Voice.bark(1.18, 0.36);
            return true;
        }
        // Near couch? Generous auto-vault arc right onto the front seat cushion!
        if (dist2(b.x, b.z, clamp(b.x, COUCH.x0 + 0.25, COUCH.x1 - 0.25), COUCH.z1) < 1.38) {
            b.vaultT = 0.40;
            b.vy = 7.1;
            b.vz = -3.9;
        }
        sfx('boing');
        return true;
    }

    onLandOnCouch(b) {
        b.jumping = false;
        b.onCouch = true;
        b.y = COUCH.seatY;
        b.squash = 0.68; b.squashVel = 4.2;
        // Seat squarely on the front seat cushions — NEVER against or clipping the backrest/wall!
        b.z = clamp(b.z, COUCH.z0 + 0.54, COUCH.z1 - 0.26);
        b.x = clamp(b.x, COUCH.x0 + 0.34, COUCH.x1 - 0.34);
        b.yaw = 0; // Turn toward Mr. Cody & camera with big grin while shouting!
        b.vy = 0;
        b.vx = 0;
        b.vz = 0;
        const cIdx = clamp(Math.floor((b.x + 1.55) / 1.05), 0, 2);
        this.cushionVel[cIdx] -= 4.2;
        sfx('couch');
        this.spawnBurst(b.x, COUCH.seatY + 0.1, b.z, 0xfef08a, 10);

        if (!b.wasOnCouch) {
            // Brand-new escape onto couch -> SORRY MR. CODY!!
            // NOTE: NEVER alters dayTime, exterior window, or room lighting!
            b.wasOnCouch = true;
            b.escapes++;
            this.escapes++;
            const bank = Math.round(Math.max(150, this.darePts) * this.mult * this.diff.scoreMult);
            this.darePts = 0;
            this.score += bank;
            this.bankedScore += bank;
            this.round++;
            this.mult = Math.min(10, this.mult + 1);
            if (this.mult > this.bestMult) this.bestMult = this.mult;
            this.cody.speed = Math.min(this.diff.codyCap, this.diff.codyBase + (this.round - 1) * this.diff.codyStep);
            const line = this.escapes === 1 ? 'SORRY MR. CODY!' : pick(SORRY_LINES);
            b.talkT = 1.15;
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
                this.spawnSecretRelic('cody_couch_crown', 0, 1.25, -1.72);
            }
            // Other AI brother nudges clear if right at front edge of couch
            const ally = this.brothers[1 - this.activeIdx];
            if (ally && !ally.onCouch && !ally.caught && dist2(ally.x, ally.z, 0, COUCH.z1) < 2.2) {
                ally.z = Math.max(ally.z, COUCH.z1 + 0.25);
            }
        } else {
            // Re-jumping / stomping ON the couch!
            this.couchStomps++;
            this.tauntCount++;
            this.score += Math.round(50 * this.mult * this.diff.scoreMult);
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
        if (b.caught) {
            // Caught brother rests safely on rescue spot waving for a high-five!
            b.x = lerp(b.x, this.rescueSpot.x, clamp(dt * 6, 0, 1));
            b.z = lerp(b.z, this.rescueSpot.z, clamp(dt * 6, 0, 1));
            b.y = 0; b.vx = 0; b.vz = 0; b.yaw = Math.atan2(this.brothers[0].x - b.x, this.brothers[0].z - b.z);
            return;
        }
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
        const sp = b.speed * this.diff.aiCaution;
        b.vx = (dx / d) * sp; b.vz = (dz / d) * sp;
    }

    step(dt, input) {
        if (this.paused || this.over) return;
        this.t += dt;
        // Continuous natural day/night cycle (NEVER touched by jumping on/off the couch!)
        this.dayTime = (this.dayTime + dt / DAY_CYCLE_SEC) % 1;
        if (this.mode === 'PLAY') {
            this.elapsed += dt;
            if (!this.overtime) {
                this.timeLeft = Math.max(0, this.timeLeft - dt);
                if (this.timeLeft <= 0) {
                    this.overtime = true;
                    this.won = true;
                    const bonus = Math.round(2000 * this.diff.scoreMult);
                    this.score += bonus;
                    this.flash('⏱ SURVIVED ' + this.diff.label + '! +' + bonus + ' OVERTIME!', 3.2);
                    this.spawnBurst(this.brothers[0].x, 0.9, this.brothers[0].z, 0xfde047, 18);
                    sfx('victory');
                    const sv = sec();
                    if (sv) {
                        const prev = sv.getState().stats.sorryBestSec || 0;
                        if (this.elapsed > prev) sv.getState().stats.sorryBestSec = Math.round(this.elapsed);
                    }
                }
            }
        }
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
            if (this.midnightT <= 0 && !this.headless) { this.paintWindow(); this.applyDayLighting(); }
        }
        // Smooth window sky updates ~12 Hz in browser without taxing FPS
        if (!this.headless) {
            this._winPaintT += dt;
            if (this._winPaintT >= 0.085) {
                this._winPaintT = 0;
                this.paintWindow();
            }
            this.applyDayLighting();
        }
        // Periodic Speed-Sneaker Boost pickup!
        if (this.mode === 'PLAY') {
            if (!this.powerup.active) {
                this.powerup.timer -= dt;
                if (this.powerup.timer <= 0) {
                    this.powerup.active = true;
                    this.powerup.x = pick([-2.6, -1.3, 1.4, 2.3]);
                    this.powerup.z = rand(1.1, 2.4);
                    this.powerup.timer = 14.0;
                    if (this.powerup.mesh) { this.powerup.mesh.visible = true; this.powerup.mesh.position.set(this.powerup.x, 0.14, this.powerup.z); }
                    this.flash('⚡ SPEED SNEAKERS SPAWNED!', 1.8);
                    sfx('blip');
                }
            } else if (this.powerup.mesh) {
                this.powerup.mesh.rotation.y += dt * 2.8;
                this.powerup.mesh.position.y = 0.14 + Math.sin(this.t * 4.5) * 0.05;
            }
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

        // Single-player only: always control Jacob; Michael runs autonomously!
        this.twoPlayer = false;
        this.activeIdx = 0;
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
            if (b.boostT > 0) b.boostT = Math.max(0, b.boostT - dt);
            if (b.talkT > 0) b.talkT = Math.max(0, b.talkT - dt);
            // Squash-and-stretch spring recovery
            const sAcc = -110 * (b.squash - 1.0) - 11.5 * b.squashVel;
            b.squashVel += sAcc * dt;
            b.squash = clamp(b.squash + b.squashVel * dt, 0.58, 1.38);

            const isP1 = this.mode === 'PLAY' && idx === 0 && !b.caught;

            if (isP1 && input) {
                const mx = (input.down('right') ? 1 : 0) - (input.down('left') ? 1 : 0);
                const mz = (input.down('down') ? 1 : 0) - (input.down('up') ? 1 : 0);
                const len = Math.hypot(mx, mz);
                const multSp = (b.dashT > 0 ? 1.88 : 1.0) * (b.boostT > 0 ? 1.28 : 1.0);
                if (len > 0) {
                    const tx = (mx / len) * b.speed * multSp;
                    const tz = (mz / len) * b.speed * multSp;
                    b.vx = lerp(b.vx, tx, clamp(dt * 17, 0, 1));
                    b.vz = lerp(b.vz, tz, clamp(dt * 17, 0, 1));
                } else {
                    b.vx *= Math.pow(0.015, dt);
                    b.vz *= Math.pow(0.015, dt);
                }
                if (input.hit('jump')) b.jumpBufT = 0.16;
                if (b.jumpBufT > 0) {
                    b.jumpBufT = Math.max(0, b.jumpBufT - dt);
                    if (!b.jumping && this.brotherJump(b)) { b.jumpBufT = 0; b.squash = 1.26; b.squashVel = -1.5; }
                }
                if (input.hit('dash') && b.dashCd <= 0) {
                    b.dashT = 0.28; b.dashCd = 0.85; b.invT = Math.max(b.invT, 0.26);
                    b.squash = 1.18; b.squashVel = -2.2;
                    this.spawnBurst(b.x, 0.2, b.z, 0x38bdf8, 8);
                    sfx('boost');
                }
                if (input.hit('interact')) this.tryInteractNear(b);
                if (input.hit('decoy')) this.tossDecoy(b);
            } else {
                this.stepBrotherAI(b, dt, this.mode === 'ATTRACT');
            }

            // High-five rescue! If Jacob reaches Michael while Michael is caught, revive Michael for a huge bonus!
            if (idx === 0 && !b.caught && this.brothers[1].caught && dist2(b.x, b.z, this.brothers[1].x, this.brothers[1].z) < 0.85) {
                const mike = this.brothers[1];
                mike.caught = false;
                mike.lives = Math.min(this.diff.lives, 2);
                mike.invT = 2.8;
                this.rescues++;
                const rb = Math.round(450 * this.mult * this.diff.scoreMult);
                this.score += rb;
                this.spawnBurst(mike.x, 0.7, mike.z, 0x4ade80, 14);
                mike.talkT = 0.85;
                Voice.kidExclaim('rescue', 'leo');
                this.pushBubble('leo', 'THANKS JACOB!!', '#4ade80', 2.4);
                this.flash('🙌 BROTHER RESCUE! +' + rb, 2.2);
                sfx('victory');
            }
            // Speed-sneaker pickup check!
            if (this.mode === 'PLAY' && this.powerup.active && !b.caught && dist2(b.x, b.z, this.powerup.x, this.powerup.z) < 0.65) {
                this.powerup.active = false;
                if (this.powerup.mesh) this.powerup.mesh.visible = false;
                b.boostT = 6.5;
                this.score += Math.round(200 * this.mult * this.diff.scoreMult);
                this.spawnBurst(this.powerup.x, 0.28, this.powerup.z, 0xfde047, 12);
                this.flash('⚡ ' + b.name + ' TURBO SNEAKERS!', 1.8);
                sfx('chime');
            }
            // Subtle footstep dust puff when dashing or running fast!
            const fSp = Math.hypot(b.vx, b.vz);
            if (!this.headless && !b.jumping && !b.onCouch && fSp > 3.2) {
                b.dustT -= dt;
                if (b.dustT <= 0) {
                    b.dustT = b.dashT > 0 ? 0.06 : 0.16;
                    this.spawnBurst(b.x, 0.06, b.z, b.boostT > 0 ? 0xfde047 : 0xe2e8f0, 1);
                }
            }

            // Apply horizontal motion + couch bounds
            const prevY = b.y;
            b.x += b.vx * dt;
            b.z += b.vz * dt;
            if (b.onCouch) {
                b.x = clamp(b.x, COUCH.x0 + 0.34, COUCH.x1 - 0.34);
                b.z = clamp(b.z, COUCH.z0 + 0.56, COUCH.z1 - 0.24);
                b.couchTime += dt;
                // Antsy couch timer encourages restarting chase!
                if (this.mode === 'PLAY' && b.couchTime > 9.5 && !b.jumping) {
                    this.brotherJump(b);
                }
            } else {
                // Hard block: players can NEVER walk or jump behind the couch!
                if (Math.abs(b.x) < COUCH.x1 + 0.34) {
                    if (!b.jumping && b.z < COUCH.z1 + 0.16) {
                        b.z = COUCH.z1 + 0.16;
                        b.vz = Math.max(0, b.vz);
                    } else if (b.jumping && b.z < COUCH.z0 + 0.56) {
                        b.z = COUCH.z0 + 0.56;
                        b.vz = Math.max(0, b.vz);
                    }
                }
                this.resolveObstacles(b, 0.28);
            }

            // Vertical jump arc & landing on couch or floor
            if (b.jumping) {
                b.vy -= 16.5 * dt;
                b.y += b.vy * dt;
                if (b.vaultT > 0) b.z = Math.max(COUCH.z0 + 0.56, b.z - 1.2 * dt);
                if (Math.abs(b.x) < COUCH.x1 + 0.34 && b.z < COUCH.z0 + 0.56) {
                    b.z = COUCH.z0 + 0.56;
                    b.vz = Math.max(0, b.vz);
                }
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
        if (c.lungeCd > 0) c.lungeCd -= dt;
        const cAcc = -110 * (c.squash - 1.0) - 12 * c.squashVel;
        c.squashVel += cAcc * dt;
        c.squash = clamp(c.squash + c.squashVel * dt, 0.65, 1.35);

        // Check slip on sock trap!
        if (c.state !== 'SLIPPED' && dist2(c.x, c.z, this.sockTrap.x, this.sockTrap.z) < 0.48 && (this.sockTrap.kicked || Math.hypot(c.vx, c.vz) > 2.2)) {
            c.state = 'SLIPPED';
            c.stateT = 1.65;
            c.alertIcon = 'WHOA!!';
            c.alertT = 1.6;
            sfx('slip');
            this.score += Math.round(180 * this.mult * this.diff.scoreMult);
            this.flash('🧦 MR. CODY SLIPPED! +' + Math.round(180 * this.mult * this.diff.scoreMult), 1.6);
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

        // Lunge telegraph & burst on Normal / Hard / Extreme!
        if (c.state === 'LUNGE_WARN') {
            c.vx *= Math.pow(0.05, dt); c.vz *= Math.pow(0.05, dt);
            c.squash = 0.78;
            if (c.stateT <= 0) {
                c.state = 'LUNGE'; c.stateT = 0.46;
                c.vx = c.lungeDirX * this.diff.lungeSpd;
                c.vz = c.lungeDirZ * this.diff.lungeSpd;
                c.squash = 1.28; c.squashVel = -1.6;
                Voice.bark(1.30, 0.4);
                this.spawnBurst(c.x, 0.12, c.z, 0xfef08a, 6);
            }
            c.anim += dt * 12;
            return;
        }
        if (c.state === 'LUNGE') {
            c.x += c.vx * dt; c.z += c.vz * dt;
            if (this.inCouchXZ(c.x, c.z, 0.22)) c.z = COUCH.z1 + 0.26;
            this.resolveObstacles(c, 0.30);
            for (const b of this.brothers) {
                if (this.mode === 'PLAY' && !b.caught && !b.onCouch && b.invT <= 0 && b.y < 0.36 && dist2(c.x, c.z, b.x, b.z) < 0.65) {
                    this.tagBrother(b);
                }
            }
            if (c.stateT <= 0) { c.state = 'LOCKED_ON'; c.lungeCd = this.diff.lungeCd; }
            c.anim += dt * 20;
            return;
        }

        // Choose target (decoy > active uncaught floor brothers > couch wait!)
        let tx = 0, tz = 0, wantSpeed = c.speed;
        const floorBros = this.brothers.filter((b) => !b.caught && !b.onCouch && b.invT <= 0 && !(this.fortHideT > 0 && b === this.brothers[this.activeIdx]));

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
            // Everyone safe (on couch or resting)! Circle, tilt head, bark & hop impatiently!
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
            // Difficulty-scaled intercept target prediction!
            let best = floorBros[0], bd = Infinity;
            for (const b of floorBros) {
                const d = dist2(c.x, c.z, b.x, b.z);
                if (d < bd) { bd = d; best = b; }
            }
            const lead = clamp((0.18 + this.round * 0.04) * this.diff.leadScale, 0.06, 0.62);
            tx = best.x + best.vx * lead;
            tz = best.z + best.vz * lead;
            // Start a telegraphed pounce lunge on Normal/Hard/Extreme when mid-range!
            if (this.mode === 'PLAY' && this.diff.lungeSpd > 0 && c.lungeCd <= 0 && bd > 1.3 && bd < 3.1 && c.state !== 'ZOOMIES') {
                const ldx = tx - c.x, ldz = tz - c.z, ll = Math.hypot(ldx, ldz) || 1;
                c.state = 'LUNGE_WARN'; c.stateT = 0.42;
                c.lungeDirX = ldx / ll; c.lungeDirZ = ldz / ll;
                c.yaw = Math.atan2(c.lungeDirX, c.lungeDirZ);
                c.alertIcon = 'POUNCE!'; c.alertT = 0.9;
                return;
            }
            if (c.zoomCd <= 0 && (this.round >= 2 || this.difficulty === 'hard' || this.difficulty === 'extreme')) {
                c.state = 'ZOOMIES'; c.stateT = 3.8; c.zoomCd = rand(this.diff.zoomCd[0], this.diff.zoomCd[1]);
                c.alertIcon = 'ZOOMIES!'; c.alertT = 1.6;
                Voice.bark(1.25, 0.36);
            }
            if (c.state === 'ZOOMIES') {
                wantSpeed = c.speed * this.diff.zoomMult;
                if (c.stateT <= 0) c.state = 'LOCKED_ON';
                if (!this.headless) {
                    c.dustT -= dt;
                    if (c.dustT <= 0) { c.dustT = 0.09; this.spawnBurst(c.x, 0.08, c.z, 0xfbbf24, 1); }
                }
            } else {
                c.state = 'LOCKED_ON';
            }
            if (c.barkCd <= 0 && bd < 2.1) { Voice.bark(1.12, 0.28); c.barkCd = 2.6; }
            c.y = 0;

            // TAG CHECK! (Independent per brother!)
            if (this.mode === 'PLAY' && bd < 0.62 && best.y < 0.36 && !best.onCouch && !best.caught && best.invT <= 0) {
                this.tagBrother(best);
            }
        }

        // Steering + smart tangent flanking scaled by difficulty reaction!
        let dx = tx - c.x, dz = tz - c.z;
        const d = Math.hypot(dx, dz) || 1;
        dx /= d; dz /= d;
        for (const ob of OBSTACLES) {
            const cx = clamp(c.x, ob.x0, ob.x1), cz = clamp(c.z, ob.z0, ob.z1);
            const ox = c.x - cx, oz = c.z - cz;
            const od = Math.hypot(ox, oz);
            if (od < 0.92 && od > 0.001) {
                const nx = ox / od, nz = oz / od;
                const w = (0.92 - od) * 2.4;
                dx += nx * w;
                dz += nz * w;
                const dot = dx * (-nx) + dz * (-nz);
                if (dot > 0.35) {
                    const side = (c.x < (ob.x0 + ob.x1) * 0.5 ? -1 : 1);
                    dx += (-nz) * side * 0.95;
                    dz += (nx) * side * 0.95;
                }
            }
        }
        const nlen = Math.hypot(dx, dz) || 1;
        dx /= nlen; dz /= nlen;
        c.vx = lerp(c.vx, dx * wantSpeed, clamp(dt * this.diff.reaction, 0, 1));
        c.vz = lerp(c.vz, dz * wantSpeed, clamp(dt * this.diff.reaction, 0, 1));
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        if (this.inCouchXZ(c.x, c.z, 0.22)) c.z = COUCH.z1 + 0.26;
        this.resolveObstacles(c, 0.30);

        const sp = Math.hypot(c.vx, c.vz);
        if (sp > 0.15) c.yaw = lerp(c.yaw, c.yaw + wrapAngle(Math.atan2(c.vx, c.vz) - c.yaw), clamp(dt * (this.diff.reaction + 2.5), 0, 1));
        c.anim += dt * (4.5 + sp * 4.4);
    }

    tagBrother(b) {
        if (!b || b.caught || b.invT > 0) return;
        b.lives = Math.max(0, b.lives - 1);
        b.invT = 2.6;
        b.squash = 0.62; b.squashVel = 4.6;
        b.vx = (b.x - this.cody.x) * 4.2;
        b.vz = (b.z - this.cody.z) * 4.2;
        this.shakeT = 0.36;
        Voice.bark(1.22, 0.5);
        sfx('hurt');
        this.spawnBurst(b.x, 0.5, b.z, 0xff5fa2, 14);

        const isJacob = b === this.brothers[0];
        if (!isJacob) {
            // INDEPENDENT SURVIVAL: Michael getting caught NEVER hurts Jacob or ends Jacob's game!
            if (b.lives <= 0) {
                b.caught = true;
                b.onCouch = false;
                b.jumping = false;
                b.talkT = 0.8;
                Voice.kidExclaim('tagged', 'leo');
                this.pushBubble('leo', 'WHOA! HIGH-FIVE TO RESCUE!', '#38bdf8', 3.0);
                this.flash('MICHAEL NEEDS A HIGH-FIVE! JACOB KEEP RUNNING!', 2.5);
            } else {
                b.talkT = 0.55;
                Voice.kidExclaim('tagged', 'leo');
                this.pushBubble('leo', 'ACK! ' + b.lives + ' LEFT!', '#ff5fa2', 1.8);
                this.flash('MICHAEL TAGGED! (' + b.lives + ' LEFT) · JACOB SAFE!', 1.8);
            }
            this.lives = this.brothers[0].lives;
            return;
        }

        // Jacob was tagged -> only affects Jacob!
        this.lives = b.lives;
        this.darePts = 0;
        this.mult = 1;
        this.pushBubble(b.id, 'ACK! SLOBBER ATTACK!', '#ff5fa2', 2.0);
        this.flash('GOTCHA JACOB! ' + Math.max(0, b.lives) + ' LEFT!', 1.8);
        if (b.lives <= 0) {
            this.over = true;
            this.won = this.won || this.escapes >= 3 || this.score >= 800;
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
                const prevSec = sv.getState().stats.sorryBestSec || 0;
                if (this.elapsed > prevSec) sv.getState().stats.sorryBestSec = Math.round(this.elapsed);
                if (this.score >= 1500 && sv.unlockModel('iggy_hero')) this.queuePopup('iggy_hero');
            }
        }
    }

    syncVisuals(dt) {
        // Animate brothers (with squash-and-stretch, caught waving & close-call expressions!)
        this.brothers.forEach((b) => {
            const m = b.mesh; if (!m) return;
            const rig = m.userData.rig;
            const sp = Math.hypot(b.vx, b.vz);
            const dCody = dist2(b.x, b.z, this.cody.x, this.cody.z);
            const sy = b.squash || 1.0, sxz = 1 / Math.sqrt(Math.max(0.45, sy));
            m.position.set(b.x, b.y, b.z);
            m.rotation.y = b.yaw;
            m.visible = b.caught || !(b.invT > 0 && Math.floor(this.t * 16) % 2 === 0);
            rig.body.scale.set(sxz, sy, sxz);
            if (rig.mouth) {
                const talking = b.talkT > 0;
                const chatter = talking ? (0.45 + Math.abs(Math.sin(this.t * 24)) * 0.88) : 0;
                rig.mouth.scale.set(
                    talking ? 1.32 : (b.onCouch ? 1.4 : (dCody < 1.8 && !b.caught ? 0.88 : 1.22)),
                    talking ? chatter : (b.onCouch ? 0.72 : (dCody < 1.8 && !b.caught ? 1.08 : 0.52)),
                    0.5
                );
            }
            if (rig.head) {
                rig.head.rotation.z = b.talkT > 0 ? Math.sin(this.t * 16) * 0.14 : 0;
            }

            if (b.caught) {
                // Safely resting & waving for a high-five rescue!
                rig.body.position.y = Math.abs(Math.sin(this.t * 4.5)) * 0.04;
                rig.body.rotation.x = 0; rig.body.rotation.z = 0;
                rig.arms[0].rotation.x = -2.6 + Math.sin(this.t * 10) * 0.45;
                rig.arms[1].rotation.x = -0.35;
                rig.legs[0].rotation.x = 0.05; rig.legs[1].rotation.x = -0.05;
            } else if (b.onCouch) {
                const bounce = Math.abs(Math.sin(b.anim)) * 0.075;
                rig.body.position.y = bounce;
                rig.body.rotation.x = 0;
                rig.body.rotation.z = 0;
                rig.arms[0].rotation.x = -2.35 + Math.sin(b.anim * 1.4) * 0.45;
                rig.arms[1].rotation.x = -2.35 - Math.sin(b.anim * 1.4) * 0.45;
                rig.legs[0].rotation.x = Math.sin(b.anim) * 0.30;
                rig.legs[1].rotation.x = -Math.sin(b.anim) * 0.30;
            } else if (b.jumping) {
                rig.body.position.y = 0;
                rig.body.rotation.x = 0.20;
                rig.body.rotation.z = 0;
                rig.arms[0].rotation.x = -2.0;
                rig.arms[1].rotation.x = -2.0;
                rig.legs[0].rotation.x = -0.55;
                rig.legs[1].rotation.x = 0.45;
            } else {
                const sw = Math.min(1, sp / 2.8);
                rig.body.position.y = Math.abs(Math.sin(b.anim)) * 0.06 * sw;
                rig.body.rotation.x = sw * (b.dashT > 0 ? 0.48 : 0.18);
                rig.body.rotation.z = 0;
                rig.legs[0].rotation.x = Math.sin(b.anim) * 0.85 * sw;
                rig.legs[1].rotation.x = -Math.sin(b.anim) * 0.85 * sw;
                rig.arms[0].rotation.x = -Math.sin(b.anim) * 0.9 * sw;
                rig.arms[1].rotation.x = Math.sin(b.anim) * 0.9 * sw;
            }
        });
        if (this.rescueRingMat && this.rescueRing) {
            const needRescue = this.brothers[1].caught;
            this.rescueRingMat.opacity = needRescue ? (0.48 + Math.sin(this.t * 8) * 0.3) : 0;
            this.rescueRing.scale.setScalar(1 + Math.sin(this.t * 8) * 0.14);
        }

        // Animate Mr. Cody (galloping Boston Terrier + twitching ears + wagging tail + tongue!)
        const c = this.cody, cm = c.mesh;
        if (cm) {
            const rig = cm.userData.rig;
            const sp = Math.hypot(c.vx, c.vz);
            const run = Math.min(1, sp / 2.4);
            cm.position.set(c.x, c.y, c.z);
            cm.rotation.y = c.yaw;
            const csy = c.squash || 1.0, csxz = 1 / Math.sqrt(Math.max(0.5, csy));
            rig.body.scale.set(csxz, csy, csxz);
            rig.body.position.y = Math.abs(Math.sin(c.anim)) * 0.065 * run;
            rig.body.rotation.x = c.state === 'COUCH_WAIT' ? -0.32 : (c.state === 'LUNGE_WARN' ? 0.24 : Math.sin(c.anim) * 0.10 * run);
            rig.head.rotation.z = c.state === 'COUCH_WAIT' ? Math.sin(this.t * 4) * 0.34 : 0;
            rig.head.rotation.x = c.state === 'ZOOMIES' ? -0.18 : 0;
            rig.jaw.rotation.x = 0.22 + Math.abs(Math.sin(this.t * 14)) * 0.26;
            rig.tail.rotation.y = Math.sin(this.t * 22) * 0.72;
            rig.ears[0].rotation.x = 0.14 + Math.sin(this.t * 7) * 0.14;
            rig.ears[1].rotation.x = 0.14 - Math.sin(this.t * 7) * 0.14;
            const fl = Math.sin(c.anim) * 0.92 * run;
            const bl = Math.sin(c.anim + Math.PI * 0.85) * 0.92 * run;
            rig.legs[0].rotation.x = fl; rig.legs[1].rotation.x = -fl;
            rig.legs[2].rotation.x = -bl; rig.legs[3].rotation.x = bl;
            // Lower-leg knee/hock articulation for lifelike gallop!
            rig.legs.forEach((lg, li) => {
                if (lg.userData && lg.userData.knee) {
                    lg.userData.knee.rotation.x = Math.max(0, Math.sin(c.anim + li * 1.4)) * 0.65 * run;
                }
            });
            // Natural blinking eyelids every few seconds!
            if (rig.eyelids) {
                const blink = (this.t % 3.6) > 3.44 ? 1.05 : 0.14;
                rig.eyelids.forEach((el) => { el.scale.y = blink; });
            }
        }
        // Flickering hearth glow + rising embers + floating dust motes + real dayTime mantel clock hands!
        if (this.fireCore) this.fireCore.scale.set(1 + Math.cos(this.t * 19) * 0.16, 1 + Math.sin(this.t * 21) * 0.22, 1);
        if (this.hearthLight) this.hearthLight.intensity = 1.2 + Math.sin(this.t * 13) * 0.25;
        if (this.clockHand) this.clockHand.rotation.x = -this.dayTime * Math.PI * 2 * 2;
        if (this.dustMotes && this.dustMotes.length) {
            this.dustMotes.forEach((dm) => {
                dm.mesh.position.y = dm.by + Math.sin(this.t * dm.sp + dm.ph) * 0.22;
                dm.mesh.position.x = dm.bx + Math.cos(this.t * dm.sp * 0.6 + dm.ph) * 0.18;
            });
        }
        if (this.embers && this.embers.length) {
            this.embers.forEach((em) => {
                const p = (this.t * em.sp + em.ph) % 1;
                em.mesh.position.y = 0.26 + p * 0.62;
                em.mesh.scale.setScalar((1 - p * 0.7) * 0.9);
            });
        }

        // Bouncy couch cushions + pulsing green Couch Vault Ready ring!
        this.cushions.forEach((cm, i) => { cm.position.y = 0.49 + this.cushionDip[i]; });
        if (this.couchRing && this.couchRingMat) {
            const p0 = this.brothers[0];
            const nearCouch = this.mode === 'PLAY' && !p0.onCouch && dist2(p0.x, p0.z, clamp(p0.x, COUCH.x0 + 0.25, COUCH.x1 - 0.25), COUCH.z1) < 1.38;
            this.couchRing.position.x = clamp(p0.x, -1.05, 1.05);
            this.couchRing.scale.setScalar(1 + Math.sin(this.t * 8) * 0.12);
            this.couchRingMat.emissiveIntensity = nearCouch ? 2.4 : 0;
            this.couchRing.material.opacity = nearCouch ? (0.45 + Math.sin(this.t * 8) * 0.25) : 0;
        }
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
                  '<button type="button" class="cc-wbtn" data-cs="min" title="Minimize" aria-label="Minimize">_</button>' +
                  '<button type="button" class="cc-wbtn" data-cs="max" title="Maximize" aria-label="Maximize">□</button>' +
                  '<button type="button" class="cc-wbtn cc-wbtn-x" data-cs="close" title="Close" aria-label="Close">×</button>' +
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
        const csCard = r.querySelector('.cs-card');
        const csDock = document.createElement('button');
        csDock.type = 'button'; csDock.className = 'cc-dock-pill'; csDock.textContent = '🏆 TROPHIES & SECRETS';
        csDock.addEventListener('click', () => { r.classList.remove('is-min'); csDock.classList.remove('on'); });
        document.body.appendChild(csDock);
        r.querySelector('[data-cs="min"]').addEventListener('click', () => { r.classList.add('is-min'); csDock.classList.add('on'); });
        r.querySelector('[data-cs="max"]').addEventListener('click', () => { r.classList.toggle('is-max'); });
        r.querySelector('[data-cs="close"]').addEventListener('click', () => { r.classList.remove('is-min', 'is-max'); csDock.classList.remove('on'); this.close(); });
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
                  '<span class="smc-pill smc-pill-time">TIME <b data-s="time">02:00</b></span>' +
                  '<span class="smc-pill smc-pill-tod" data-s="tod">☀️ 7:12 AM</span>' +
                  '<span class="smc-pill smc-pill-diff" data-s="diff">NORMAL</span>' +
                  '<span class="smc-pill">SCORE <b data-s="score">0</b></span>' +
                  '<span class="smc-pill smc-pill-lime">RD <b data-s="round">1</b></span>' +
                  '<span class="smc-pill smc-pill-gold">x<b data-s="mult">1</b></span>' +
                  '<span class="smc-pill smc-pill-pink">JACOB <b data-s="lives">♥♥♥</b></span>' +
                  '<span class="smc-pill smc-pill-mike">MIKE <b data-s="mlives">♥♥♥</b></span>' +
                '</div>' +
                '<div class="smc-btns">' +
                  '<button type="button" class="smc-b smc-b-voice" data-a="voice" title="Toggle Spoken Kid Voices" aria-pressed="true">🔊 VOICE</button>' +
                  '<button type="button" class="smc-b" data-a="secrets" title="Secrets & 3D Trophies (V)">🏆 <b data-s="vault">0/10</b></button>' +
                  '<button type="button" class="smc-b" data-a="cam" title="Switch Camera (C)">🎥</button>' +
                  '<button type="button" class="smc-b" data-a="pause" title="Pause (P)">⏸</button>' +
                  '<button type="button" class="cc-wbtn" data-a="min" title="Minimize" aria-label="Minimize">_</button>' +
                  '<button type="button" class="cc-wbtn" data-a="max" title="Maximize" aria-label="Maximize">□</button>' +
                  '<button type="button" class="cc-wbtn cc-wbtn-x" data-a="close" title="Close (ESC)" aria-label="Close">×</button>' +
                '</div>' +
              '</div>' +
              '<div class="smc-stage" data-el="stage">' +
                '<div class="smc-bubbles" data-el="bubbles"></div>' +
                '<div class="smc-flash" data-el="flash"></div>' +
                '<div class="smc-toast" data-el="toast"></div>' +
                '<div class="smc-hud-sub">' +
                  '<span>PLAYING: <b data-s="who">JACOB</b></span>' +
                  '<span>DARE: <b data-s="dare">0</b></span>' +
                  '<span>DECOYS: <b data-s="decoy">2</b></span>' +
                  '<span>DOG: <b data-s="dog">CHASE</b></span>' +
                '</div>' +
                '<div class="smc-popup" data-el="popup"></div>' +
                '<div class="smc-title-card" data-el="title">' +
                  '<div class="smc-tc-kicker">RETRO LIVING ROOM CHASE · V2.0</div>' +
                  '<div class="smc-tc-h1">SORRY MR. CODY!</div>' +
                  '<p class="smc-tc-p">Play as <b>Jacob</b> alongside little brother <b>Michael</b>! Outrun Mr. Cody with independent lives, high-five to rescue Michael, watch the continuous day/night cycle &amp; leap onto the couch to shout <b>"Sorry Mr. Cody!"</b></p>' +
                  '<div class="smc-diff-row" role="group" aria-label="Difficulty">' +
                    DIFF_ORDER.map((id) => {
                        const d = DIFFICULTIES[id];
                        return '<button type="button" class="smc-diff-btn' + (id === 'normal' ? ' active' : '') + '" data-diff="' + id + '">' + d.label + '<small>' + formatClock(d.goalSec) + ' · ' + d.scoreMult.toFixed(1) + 'x</small></button>';
                    }).join('') +
                  '</div>' +
                  '<div class="smc-tc-btns">' +
                    '<button type="button" class="smc-go" data-a="play1">▶ PLAY NOW</button>' +
                    '<button type="button" class="smc-go smc-go-gold" data-a="secrets">🏆 TROPHIES</button>' +
                  '</div>' +
                  '<div class="smc-tc-keys">WASD/Arrows Move · SPACE Jump/Couch · SHIFT Dash · T Toss Decoy · E Interact · Type B-O-N-E?</div>' +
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

        // Wire buttons + matching CyberCritters min / max / fullscreen / close window controls!
        const frameEl = r.querySelector('.smc-frame');
        const dockEl = document.createElement('button');
        dockEl.type = 'button'; dockEl.className = 'cc-dock-pill'; dockEl.textContent = '🐶 SORRY MR. CODY! (Restore)';
        dockEl.addEventListener('click', () => {
            r.classList.remove('is-min'); dockEl.classList.remove('on');
            if (this.game && this.game.paused && !this.game.over) this.togglePause();
            this.layout();
        });
        document.body.appendChild(dockEl);
        this.dockEl = dockEl;
        r.querySelector('[data-a="min"]').addEventListener('click', () => {
            r.classList.add('is-min'); dockEl.classList.add('on');
            if (this.game && this.game.mode === 'PLAY' && !this.game.paused && !this.game.over) this.togglePause();
        });
        r.querySelector('[data-a="max"]').addEventListener('click', () => {
            r.classList.toggle('is-max');
            setTimeout(() => this.layout(), 60);
        });
        r.querySelector('[data-a="close"]').addEventListener('click', () => {
            r.classList.remove('is-min', 'is-max'); dockEl.classList.remove('on');
            this.close();
        });
        r.querySelector('[data-a="pause"]').addEventListener('click', () => this.togglePause());
        r.querySelector('[data-a="cam"]').addEventListener('click', () => { if (this.game) this.game.camMode = (this.game.camMode + 1) % 4; sfx('blip'); });
        Voice.initVoices();
        r.querySelector('[data-a="voice"]').addEventListener('click', (e) => {
            Voice.enabled = !Voice.enabled;
            const btn = e.currentTarget;
            btn.textContent = Voice.enabled ? '🔊 VOICE' : '🔇 MUTE';
            btn.setAttribute('aria-pressed', String(Voice.enabled));
            btn.style.opacity = Voice.enabled ? '1' : '0.6';
            if (Voice.enabled) {
                resumeAudio();
                Voice.initVoices();
                Voice.loadKidClips();
                Voice.kidExclaim('rescue', 'leo');
            } else {
                Voice._speakToken++;
                Voice.stopActiveClip();
                if (Voice._pendingTimer) { clearTimeout(Voice._pendingTimer); Voice._pendingTimer = null; }
                try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (err) {}
            }
        });
        r.querySelectorAll('[data-a="secrets"]').forEach((b) => b.addEventListener('click', () => TrophyViewer.open()));
        r.querySelector('[data-a="play1"]').addEventListener('click', () => this.startPlay(this.selectedDiff || 'normal'));
        this.selectedDiff = 'normal';
        r.querySelectorAll('[data-diff]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-diff');
                this.selectedDiff = id;
                r.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
                if (this.game) this.game.setDifficulty(id);
                sfx('blip');
            });
        });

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
            if (rd.shadowMap) { rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; }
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
        Voice.initVoices();
        Voice.loadBark();
        Voice.loadKidClips();
        if (this.game) { this.game.dispose(); this.game = null; }
        this.game = new SorryMrCodyGame({ attract: true, difficulty: this.selectedDiff || 'normal' });
        this.root.classList.add('on');
        document.body.classList.add('smc-open');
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

    startPlay(diffOrFlag) {
        resumeAudio();
        Voice.loadBark();
        Voice.loadKidClips();
        const chosenDiff = (typeof diffOrFlag === 'string' && DIFFICULTIES[diffOrFlag])
            ? diffOrFlag : (this.selectedDiff || 'normal');
        this.selectedDiff = chosenDiff;
        if (this.game) this.game.dispose();
        this.game = new SorryMrCodyGame({ attract: false, difficulty: chosenDiff });
        this.titleEl.style.display = 'none';
        this.overEl.classList.remove('on');
        this.layout();
        playMusic('sorrycody');
        Voice.bark(1.15, 0.35);
        this.game.flash(this.game.diff.label + ' CHASE! JUMP THE COUCH!', 2.2);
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
        Voice._speakToken++;
        Voice.stopActiveClip();
        if (Voice._pendingTimer) { clearTimeout(Voice._pendingTimer); Voice._pendingTimer = null; }
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
        if (this.game) { this.game.dispose(); this.game = null; }
        if (this.root) this.root.classList.remove('on');
        document.body.classList.remove('smc-open');
        sfx('blip');
    },

    syncHud() {
        const g = this.game; if (!g || !this.root) return;
        const set = (k, v) => { const el = this.root.querySelector('[data-s="' + k + '"]'); if (el) el.textContent = v; };
        set('score', String(Math.round(g.score)));
        set('round', String(g.round));
        set('mult', String(g.mult));
        set('lives', '♥'.repeat(Math.max(0, g.brothers[0].lives)) || '0');
        set('mlives', g.brothers[1].caught ? 'RESCUE!' : ('♥'.repeat(Math.max(0, g.brothers[1].lives)) || '0'));
        set('time', g.overtime ? ('OT+' + formatClock(g.elapsed - g.diff.goalSec)) : formatClock(g.timeLeft));
        const tod = g.getTimeOfDay();
        set('tod', tod.icon + ' ' + tod.clockStr);
        const diffEl = this.root.querySelector('[data-s="diff"]');
        if (diffEl) { diffEl.textContent = g.diff.label; diffEl.style.borderColor = g.diff.color; diffEl.style.color = g.diff.color; }
        set('who', g.brothers[g.activeIdx].name);
        set('dare', String(Math.round(g.darePts)));
        set('decoy', String(g.decoyAmmo));
        set('dog', g.cody.state);
        const sv = sec();
        if (sv) { const cnt = sv.counts(); set('vault', cnt.modDone + '/' + cnt.modTotal); }

        if (this.flashEl) {
            const showFlash = g.mode === 'PLAY' && g.flashT > 0;
            this.flashEl.textContent = showFlash ? g.flashMsg : '';
            this.flashEl.classList.toggle('on', showFlash);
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
            const p = document.createElement('div'); p.className = 'smc-over-p';
            p.textContent = g.diff.label + ' · Score ' + Math.round(g.score) + ' · Time ' + formatClock(g.elapsed) + ' · Rd ' + g.round + ' · Escapes ' + g.escapes + ' · Rescues ' + g.rescues;
            const dRow = document.createElement('div'); dRow.className = 'smc-diff-row';
            DIFF_ORDER.forEach((id) => {
                const d = DIFFICULTIES[id];
                const db = document.createElement('button');
                db.type = 'button'; db.className = 'smc-diff-btn' + (id === g.difficulty ? ' active' : '');
                db.textContent = d.label;
                db.addEventListener('click', () => { this.selectedDiff = id; this.startPlay(id); });
                dRow.appendChild(db);
            });
            const b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'smc-go'; b1.textContent = '↻ PLAY AGAIN';
            b1.addEventListener('click', () => this.startPlay(g.difficulty));
            const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'smc-go smc-go-gold'; b2.textContent = '🏆 TROPHIES';
            b2.addEventListener('click', () => TrophyViewer.open());
            this.overEl.appendChild(h); this.overEl.appendChild(p); this.overEl.appendChild(dRow); this.overEl.appendChild(b1); this.overEl.appendChild(b2);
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
        difficulty: g ? g.difficulty : 'normal',
        score: g ? Math.round(g.score) : 0,
        round: g ? g.round : 0,
        lives: g ? g.lives : 0,
        jacobLives: g ? g.brothers[0].lives : 0,
        michaelLives: g ? g.brothers[1].lives : 0,
        michaelCaught: g ? g.brothers[1].caught : false,
        escapes: g ? g.escapes : 0,
        elapsed: g ? Number(g.elapsed.toFixed(2)) : 0,
        timeLeft: g ? Number(g.timeLeft.toFixed(2)) : 0,
        dayTime: g ? Number(g.dayTime.toFixed(4)) : 0,
        mult: g ? g.mult : 1
    };
};
window.SorryMrCodyAPI = { Game: SorryMrCodyGame, Shell, Voice, TrophyViewer, HOUSE_RELICS, OBSTACLES, COUCH, DIFFICULTIES, DIFF_ORDER };
