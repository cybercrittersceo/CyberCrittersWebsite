(function () {
'use strict';

const W = 960, H = 540, GROUND_Y = 432, SAVE_KEY = 'critteros_iggy_adventure_v1';

const CHAPTERS = [
    {
        name: 'Moonpetal Forest',
        subtitle: 'RISE, GOOD BOY!',
        boss: 'Bramblebyte Guardian',
        bossType: 'bramblebyte',
        bossHp: 6,
        scale: [0, 2, 3, 5, 7, 8, 10, 12],
        motif: [0, 0, 2, 3, 4, 3, 2, 0, 0, 3, 5, 4, 3, 2, 1, 2],
        bpm: 138,
        sky: ['#09192b', '#123e54', '#2b7a78'],
        bossSky: ['#090d1f', '#1c183d', '#401b4e'],
        ground: '#122b23',
        groundEdge: '#4be3a6',
        hill: '#19413d',
        far: '#142942',
        kind: 'forest'
    },
    {
        name: 'Sunken Ruins',
        subtitle: 'AWAKEN THE BEAST!',
        boss: 'Echo Sentinel',
        bossType: 'echo-sentinel',
        bossHp: 7,
        scale: [0, 1, 4, 5, 7, 8, 10, 12],
        motif: [0, 2, 4, 2, 5, 4, 2, 1, 0, 4, 5, 7, 5, 4, 2, 1],
        bpm: 146,
        sky: ['#26142e', '#6f2e43', '#d98a4e'],
        bossSky: ['#1a0c1f', '#521a2d', '#9e3e28'],
        ground: '#3c2b1e',
        groundEdge: '#f2c179',
        hill: '#5e3c34',
        far: '#402c49',
        kind: 'ruins'
    },
    {
        name: 'Stormglass Keep',
        subtitle: 'FINAL METAMORPHOSIS!',
        boss: 'Static Warden',
        bossType: 'static-warden',
        bossHp: 9,
        scale: [0, 2, 3, 5, 7, 8, 11, 12],
        motif: [0, 4, 3, 2, 5, 4, 6, 4, 0, 2, 5, 7, 6, 4, 3, 2],
        bpm: 158,
        sky: ['#09071a', '#231345', '#682166'],
        bossSky: ['#120414', '#380928', '#8a143c'],
        ground: '#19182c',
        groundEdge: '#80e5ff',
        hill: '#272047',
        far: '#181433',
        kind: 'castle'
    }
];

const ATTACKS = {
    bark: { duration: 0.34, cooldown: 0.28, range: 136, vertical: 76, damage: 1, color: '#38f6ff' },
    claw: { duration: 0.30, cooldown: 0.22, range: 88, vertical: 74, damage: 1, color: '#ff5fe0' },
    pounce: { duration: 0.40, cooldown: 0.58, range: 136, vertical: 118, damage: 2, color: '#ffe073' },
    howl: { duration: 0.68, cooldown: 0.78, range: 268, vertical: 165, damage: 3, color: '#c48bff' }
};

const FORMS = [
    { name: 'CYBER PUP', badge: 'PUP', scale: 1.0, glow: '#38f6ff', accent: '#ff4dd2' },
    { name: 'ALPHA STRIDER', badge: 'ALPHA', scale: 1.12, glow: '#4bffd6', accent: '#ff6ae8' },
    { name: 'WERE-TERRIER', badge: 'BEAST', scale: 1.32, glow: '#ffea70', accent: '#ff2ec4' }
];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const lerp = (a, b, t) => a + (b - a) * t;
const midiHz = (note) => 440 * Math.pow(2, (note - 69) / 12);
let currentWindow = null;

class AdventureMusic {
    constructor(engine) {
        this.engine = engine;
        this.context = null;
        this.noiseBuffer = null;
        this.timer = null;
        this.nextTime = 0;
        this.step = 0;
        this.enabled = true;
        this.style = 'original-fantasy-choir-synth';
    }
    start() {
        if (!this.enabled) return;
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        if (typeof AudioContextConstructor !== 'function') {
            this.enabled = false;
            if (this.engine.musicButton) {
                this.engine.musicButton.disabled = true;
                this.engine.musicButton.textContent = 'Music unavailable';
                this.engine.musicButton.setAttribute('aria-pressed', 'false');
            }
            return;
        }
        if (!this.context) {
            this.context = new AudioContextConstructor();
            this.noiseBuffer = this.buildNoiseBuffer();
        }
        if (this.context.state === 'suspended') this.context.resume().catch(() => {});
        if (this.timer) return;
        this.nextTime = this.context.currentTime + 0.04;
        this.timer = window.setInterval(() => this.schedule(), 48);
        this.schedule();
    }
    buildNoiseBuffer() {
        if (!this.context || !this.context.createBuffer) return null;
        const len = Math.floor(this.context.sampleRate * 0.22);
        const buf = this.context.createBuffer(1, len, this.context.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        return buf;
    }
    fmTone(freq, start, duration, volume, modRatio, modDepth, type) {
        if (!this.context || !this.context.createOscillator) return;
        const c = this.context;
        const carrier = c.createOscillator();
        const mod = c.createOscillator();
        const modGain = c.createGain();
        const filter = c.createBiquadFilter ? c.createBiquadFilter() : null;
        const gain = c.createGain();
        carrier.type = type || 'sawtooth';
        carrier.frequency.setValueAtTime(freq, start);
        mod.type = 'sine';
        mod.frequency.setValueAtTime(freq * modRatio, start);
        modGain.gain.setValueAtTime(freq * modDepth, start);
        modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * modDepth * 0.14), start + duration);
        mod.connect(modGain);
        modGain.connect(carrier.frequency);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(volume, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        if (filter) {
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(4800, freq * 5.2), start);
            filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), start + duration);
            carrier.connect(filter);
            filter.connect(gain);
        } else {
            carrier.connect(gain);
        }
        gain.connect(c.destination);
        carrier.start(start); mod.start(start);
        carrier.stop(start + duration + 0.02); mod.stop(start + duration + 0.02);
    }
    tone(frequency, start, duration, volume, type) {
        if (!this.context || !this.context.createOscillator) return;
        const oscillator = this.context.createOscillator();
        const gain = this.context.createGain();
        oscillator.type = type || 'triangle';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(volume, start + 0.014);
        gain.gain.setValueAtTime(volume * 0.65, start + duration * 0.56);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(this.context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);
    }
    drum(kind, start, volume) {
        if (!this.context || !this.context.createOscillator) return;
        const c = this.context;
        if (kind === 'kick') {
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(145, start);
            osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
            gain.gain.setValueAtTime(volume, start);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
            osc.connect(gain); gain.connect(c.destination);
            osc.start(start); osc.stop(start + 0.15);
            return;
        }
        if (!this.noiseBuffer) return;
        const src = c.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        filter.type = kind === 'snare' ? 'bandpass' : 'highpass';
        filter.frequency.setValueAtTime(kind === 'snare' ? 1450 : 6200, start);
        gain.gain.setValueAtTime(volume, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (kind === 'snare' ? 0.11 : 0.04));
        src.connect(filter); filter.connect(gain); gain.connect(c.destination);
        src.start(start); src.stop(start + (kind === 'snare' ? 0.12 : 0.05));
    }
    choirPad(frequencies, start, duration) {
        if (!this.context || !this.context.createOscillator) return;
        frequencies.forEach((frequency, index) => {
            [-7, 7].forEach((detune) => {
                const oscillator = this.context.createOscillator();
                const gain = this.context.createGain();
                oscillator.type = 'triangle';
                oscillator.frequency.setValueAtTime(frequency, start);
                oscillator.detune.setValueAtTime(detune, start);
                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.linearRampToValueAtTime(index === 0 ? 0.0068 : 0.0046, start + 0.42);
                gain.gain.setValueAtTime(index === 0 ? 0.0068 : 0.0046, start + duration * 0.78);
                gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
                oscillator.connect(gain);
                gain.connect(this.context.destination);
                oscillator.start(start);
                oscillator.stop(start + duration + 0.03);
            });
        });
    }
    sfx(kind, step) {
        if (!this.enabled || !this.context || this.context.state !== 'running') return;
        const now = this.context.currentTime;
        if (kind === 'bark') {
            this.fmTone(midiHz(54 + (this.engine.form || 0) * 3), now, 0.11, 0.075, 1.5, 2.2, 'sawtooth');
            this.tone(midiHz(66 + (this.engine.form || 0) * 4), now + 0.025, 0.13, 0.048, 'square');
        } else if (kind === 'claw') {
            const pitch = step === 3 ? 1.45 : step === 2 ? 1.2 : 1.0;
            this.drum('snare', now, 0.06);
            this.fmTone(340 * pitch, now, 0.08, 0.055, 2.7, 1.8, 'sawtooth');
        } else if (kind === 'pounce') {
            this.drum('kick', now, 0.14);
            this.fmTone(190, now, 0.2, 0.065, 1.8, 2.4, 'square');
        } else if (kind === 'dash') {
            this.drum('hat', now, 0.065);
            this.tone(520, now, 0.09, 0.032, 'triangle');
        } else if (kind === 'jump') {
            this.fmTone(320, now, 0.09, 0.036, 1.5, 1.1, 'triangle');
            this.tone(480, now + 0.025, 0.09, 0.024, 'sine');
        } else if (kind === 'doubleJump') {
            this.fmTone(460, now, 0.11, 0.044, 2.0, 1.6, 'sawtooth');
            this.tone(740, now + 0.03, 0.14, 0.036, 'triangle');
            this.drum('hat', now, 0.04);
        } else if (kind === 'hit') {
            this.drum('kick', now, 0.11);
            this.fmTone(135, now, 0.075, 0.07, 3.1, 3.2, 'square');
        } else if (kind === 'guard') {
            this.fmTone(580, now, 0.08, 0.045, 2.4, 2.8, 'square');
        } else if (kind === 'ko') {
            this.drum('snare', now, 0.11);
            this.drum('kick', now, 0.15);
            this.fmTone(180, now, 0.19, 0.065, 1.6, 3.5, 'sawtooth');
        } else if (kind === 'crystal') {
            this.tone(midiHz(79), now, 0.11, 0.045, 'triangle');
            this.tone(midiHz(86), now + 0.055, 0.18, 0.045, 'sine');
        } else if (kind === 'heart') {
            [64, 67, 72, 76].forEach((n, i) => this.tone(midiHz(n), now + i * 0.04, 0.16, 0.048, 'triangle'));
        } else if (kind === 'gameOver') {
            [60, 56, 53, 48].forEach((n, i) => this.fmTone(midiHz(n), now + i * 0.16, 0.34, 0.06, 1.5, 2.2, 'sawtooth'));
            this.drum('kick', now + 0.48, 0.18);
        } else if (kind === 'orb') {
            [60, 64, 67, 72].forEach((n, i) => this.fmTone(midiHz(n), now + i * 0.045, 0.14, 0.042, 2, 1.2, 'square'));
        } else if (kind === 'transform') {
            // Iconic Altered Beast ascending brass power-up fanfare!
            [48, 52, 55, 60, 64, 67, 72].forEach((n, i) => {
                this.fmTone(midiHz(n), now + i * 0.055, 0.34, 0.052, 2.0, 1.9, 'sawtooth');
            });
            this.drum('kick', now, 0.18);
            this.drum('snare', now + 0.18, 0.12);
        } else if (kind === 'howl') {
            [48, 55, 60, 67].forEach((n, i) => this.fmTone(midiHz(n), now + i * 0.03, 0.52, 0.055, 1.5, 2.6, 'sawtooth'));
            this.drum('kick', now, 0.2);
            this.drum('snare', now + 0.08, 0.14);
        } else if (kind === 'hurt') {
            this.fmTone(118, now, 0.22, 0.085, 2.3, 4.0, 'sawtooth');
        } else if (kind === 'bossExplode') {
            for (let i = 0; i < 4; i++) {
                this.drum('snare', now + i * 0.12, 0.12 - i * 0.015);
                this.drum('kick', now + i * 0.12, 0.17);
            }
        } else if (kind === 'victory') {
            [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => {
                this.fmTone(midiHz(n), now + i * 0.09, 0.42, 0.048, 2.0, 1.5, 'sawtooth');
            });
        }
    }
    schedule() {
        if (!this.enabled || !this.context || this.context.state !== 'running') return;
        if (document.hidden || this.engine.paused || this.engine.won) return;
        const chapter = CHAPTERS[this.engine.chapter];
        const bossActive = this.engine.bossEngaged;
        const beat = (60 / (chapter.bpm + (bossActive ? 16 : 0))) * 0.5; // crisp 8th-note Genesis grid!
        const motif = chapter.motif;
        const scale = chapter.scale;
        while (this.nextTime < this.context.currentTime + 0.14) {
            const s = this.step;
            const deg = motif[s % motif.length];
            const note = scale[deg % scale.length];
            const octave = (s % 16 === 6 || s % 16 === 14) ? 12 : 0;
            // Lead FM brass / heroic melody + call to tone() for compatibility
            if (s % 2 === 0 || bossActive) {
                this.tone(midiHz(60 + note + octave), this.nextTime, beat * 1.35, bossActive ? 0.024 : 0.020, bossActive ? 'sawtooth' : 'triangle');
                if (this.context.createBiquadFilter) {
                    this.fmTone(midiHz(72 + note + octave), this.nextTime, beat * 0.9, 0.014, 2.0, 1.2, 'sawtooth');
                }
            }
            // Driving Sega Genesis YM2612 FM bassline!
            const bassProg = [0, 0, 5, 3, 0, 0, 4, 2];
            const root = scale[bassProg[Math.floor(s / 8) % bassProg.length] % scale.length];
            const bassOct = (s % 2 === 1 && bossActive) ? 12 : 0;
            if (this.context.createBiquadFilter) {
                this.fmTone(midiHz(36 + root + bassOct), this.nextTime, beat * 0.78, bossActive ? 0.044 : 0.036, 1.0, 2.3, 'square');
            } else if (s % 4 === 0) {
                this.tone(midiHz(36 + root), this.nextTime, beat * 1.8, 0.036, 'sine');
            }
            // Punchy Genesis Kick/Snare/Hat kit
            if (this.context.createBiquadFilter) {
                const m = s % 8;
                if (m === 0 || m === 3 || (bossActive && m === 6)) this.drum('kick', this.nextTime, bossActive ? 0.13 : 0.105);
                if (m === 2 || m === 6) this.drum('snare', this.nextTime, bossActive ? 0.068 : 0.05);
                this.drum('hat', this.nextTime, m % 2 === 0 ? 0.026 : 0.016);
            }
            // 3-note fantasy choir pad every bar (16 steps) — sustains sweeping epic harmony!
            if (s % 16 === 0) {
                const prog = [0, 3, 4, 2];
                const chRoot = prog[Math.floor(s / 16) % prog.length];
                const chordNote = (d) => scale[d % scale.length] + Math.floor(d / scale.length) * 12;
                this.choirPad(
                    [0, 2, 4].map((d) => midiHz(48 + chordNote(chRoot + d))),
                    this.nextTime,
                    beat * 15.2
                );
            }
            this.step++;
            this.nextTime += beat;
        }
    }
    toggle() {
        this.enabled = !this.enabled;
        if (this.enabled) this.start();
        else this.pause();
        return this.enabled;
    }
    pause() {
        if (this.timer) window.clearInterval(this.timer);
        this.timer = null;
        if (this.context && this.context.state === 'running') this.context.suspend().catch(() => {});
    }
    destroy() {
        this.pause();
        if (this.context) this.context.close().catch(() => {});
        this.context = null;
    }
}

const safeLoad = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
        return {
            chapter: Number.isInteger(saved.chapter) ? clamp(saved.chapter, 0, 2) : 0,
            crystals: Number.isInteger(saved.crystals) ? Math.max(0, saved.crystals) : 0,
            best: Number.isInteger(saved.best) ? Math.max(0, saved.best) : 0
        };
    } catch (e) { return { chapter: 0, crystals: 0, best: 0 }; }
};

class Adventure {
    constructor(canvas, status, controls) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.status = status;
        this.controls = controls;
        this.saved = safeLoad();
        this.chapter = this.saved.chapter;
        this.crystals = this.saved.crystals;
        this.reducedMotion = !!(window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        this.keys = Object.create(null);
        this.time = 0;
        this.camera = 0;
        this.transition = 0;
        this.won = false;
        this.gameOver = false;
        this.paused = false;
        this.frame = 0;
        this.hiddenTimer = null;
        this.particles = [];
        this.projectiles = [];
        this.playerShots = [];
        this.popups = [];
        this.afterimages = [];
        this.jumpRings = [];
        this.spiritOrbs = [];
        this.heartDrops = [];
        this.lightningFlash = 0;
        this.lightningBolt = null;
        this.hitstop = 0;
        this.shake = 0;
        this.bannerText = '';
        this.bannerSub = '';
        this.bannerTimer = 0;
        this.comboCount = 0;
        this.comboDecay = 0;
        this.maxCombo = 0;
        this.form = 0; // 0 Pup | 1 Alpha Strider | 2 Were-Terrier Beast
        this.orbCount = 0;
        this.maxFormReached = 0;
        this.bossEngaged = false;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.squash = { x: 1, y: 1 };
        this.music = new AdventureMusic(this);
        this.player = {
            x: 110, y: 430, vy: 0, facing: 1, hp: 5, maxHp: 5, invuln: 0, attack: 0,
            attackReady: true, attackCooldown: 0, attackKind: 'bark', attackDuration: 0.34,
            hitThisAttack: false, comboStep: 0, comboTimer: 0, pounce: 0, dash: 0,
            dashCooldown: 0, dashFacing: 1, overdrive: 0, overdriveTime: 0, grounded: true,
            jumpsUsed: 0, maxJumps: 2, doubleJumpSpin: 0, crouch: false
        };
        this.resetChapter();
        this.bind();
        this.music.start();
        this.draw();
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick.bind(this));
    }
    showBanner(text, sub, duration) {
        this.bannerText = text;
        this.bannerSub = sub || '';
        this.bannerTimer = duration || 2.1;
    }
    addPopup(x, y, text, color, scale) {
        this.popups.push({ x, y, text, color: color || '#fff', life: 0.85, max: 0.85, vy: -54, scale: scale || 1 });
        if (this.popups.length > 22) this.popups.shift();
    }
    triggerLightning(intensity) {
        if (this.reducedMotion) return;
        this.lightningFlash = Math.max(this.lightningFlash, intensity || 0.72);
        const startX = 120 + Math.random() * (W - 240);
        const pts = [[startX, 0]];
        let cx = startX, cy = 0;
        while (cy < GROUND_Y) {
            cx += (Math.random() - 0.5) * 64;
            cy += 38 + Math.random() * 44;
            pts.push([cx, Math.min(cy, GROUND_Y)]);
        }
        this.lightningBolt = { pts, life: 0.24 };
    }
    resetChapter() {
        const places = this.chapter === 0 ? [400, 780, 1190, 1530]
            : this.chapter === 1 ? [350, 720, 1120, 1590] : [390, 790, 1220, 1640];
        const stage = CHAPTERS[this.chapter];
        this.enemies = places.map((x, i) => ({
            x, home: x,
            hp: i === 3 ? stage.bossHp : 2,
            max: i === 3 ? stage.bossHp : 2,
            type: i === 3 ? stage.bossType : (i % 2 ? 'bat' : 'imp'),
            name: i === 3 ? stage.boss : '',
            boss: i === 3,
            phase: 'guard',
            phaseTimer: 1.05 + this.chapter * 0.22,
            vulnerable: false,
            attackDone: false,
            t: i * 0.9,
            hit: 0,
            flashRed: 0,
            knockback: 0,
            chargeDir: -1,
            alive: true,
            dying: 0,
            roared: false
        }));
        // Extra Altered Beast patrols placed cleanly beyond index 3 so enemy[0] & boss contracts hold
        const extras = this.chapter === 0
            ? [{ x: 600, type: 'wolf', hp: 2 }, { x: 990, type: 'boar', hp: 3 }]
            : this.chapter === 1
                ? [{ x: 540, type: 'wolf', hp: 2 }, { x: 940, type: 'boar', hp: 3 }, { x: 1320, type: 'bat', hp: 2 }]
                : [{ x: 580, type: 'wolf', hp: 3 }, { x: 1010, type: 'boar', hp: 3 }, { x: 1390, type: 'wolf', hp: 3 }];
        extras.forEach((ex, idx) => {
            this.enemies.push({
                x: ex.x, home: ex.x, hp: ex.hp, max: ex.hp, type: ex.type, name: '',
                boss: false, phase: 'patrol', phaseTimer: 0.8, vulnerable: true, attackDone: false,
                t: 1.3 + idx * 0.7, hit: 0, flashRed: 0, knockback: 0, dir: -1, alive: true, dying: 0
            });
        });
        this.pickups = [260, 610, 1000, 1370, 1760].map((x, i) => ({
            x, y: i % 2 ? 364 : 386, got: false, bob: i * 1.7
        }));
        this.spiritOrbs = [];
        this.heartDrops = [];
        this.playerShots = [];
        this.popups = [];
        this.afterimages = [];
        this.jumpRings = [];
        this.gameOver = false;
        this.player.x = 110; this.player.y = 430; this.player.vy = 0;
        this.player.hp = 5; this.player.maxHp = 5; this.player.invuln = 0; this.player.grounded = true;
        this.player.jumpsUsed = 0; this.player.doubleJumpSpin = 0; this.player.crouch = false;
        this.player.dash = 0; this.player.dashCooldown = 0; this.player.pounce = 0;
        this.player.attack = 0; this.player.attackReady = true; this.player.attackCooldown = 0;
        this.player.comboStep = 0; this.player.comboTimer = 0; this.player.overdriveTime = 0;
        this.player.facing = 1;
        this.camera = 0;
        this.worldWidth = this.chapter === 2 ? 2140 : 1920;
        this.gateOpen = false;
        this.bossEngaged = false;
        this.projectiles = [];
        this.comboCount = 0; this.comboDecay = 0;
        this.hitstop = 0; this.shake = 0;
        this.showBanner('STAGE ' + (this.chapter + 1) + ' · ' + stage.name.toUpperCase(), stage.subtitle, 2.2);
        this.music && this.music.start();
    }
    bind() {
        const mapCode = (code) => {
            if (code === 'ArrowLeft' || code === 'KeyA') return 'arrowleft';
            if (code === 'ArrowRight' || code === 'KeyD') return 'arrowright';
            if (code === 'ArrowUp' || code === 'KeyW') return 'arrowup';
            if (code === 'ArrowDown' || code === 'KeyS') return 'arrowdown';
            if (code === 'Space') return ' ';
            if (code === 'KeyX' || code === 'KeyJ') return 'x';
            if (code === 'KeyZ') return 'z';
            if (code === 'KeyV') return 'v';
            if (code === 'KeyB') return 'b';
            if (code === 'KeyC') return 'c';
            if (code === 'ShiftLeft' || code === 'ShiftRight') return 'shift';
            if (code === 'KeyP') return 'p';
            return '';
        };
        const resolveKey = (e) => (e.key ? e.key.toLowerCase() : '') || mapCode(e.code) || '';
        this.keydown = (e) => {
            if (e && e === this._lastKeyEvent) return;
            this._lastKeyEvent = e;
            const win = this.canvas.closest('.pc-win');
            if (!win || !win.classList.contains('on')) return;
            const key = resolveKey(e);
            const codeKey = mapCode(e.code);
            if (['arrowleft','arrowright','arrowup','arrowdown',' ','a','d','w','s','x','j','z','v','b','p','escape','shift','c'].includes(key) || codeKey) {
                e.preventDefault();
            }
            if (this.gameOver) {
                if (key === 'enter' || key === 'r' || key === ' ') {
                    e.preventDefault();
                    this.retryStage();
                }
                return;
            }
            if (key === 'escape' || key === 'p') {
                this.paused = !this.paused;
                if (this.paused) this.music.pause();
                else this.music.start();
                this.draw();
                return;
            }
            if (key) this.keys[key] = true;
            if (codeKey) this.keys[codeKey] = true;
            const isJump = key === ' ' || key === 'arrowup' || key === 'w' || codeKey === ' ' || codeKey === 'arrowup';
            if (isJump && !e.repeat && !this.paused) {
                this.jumpBuffer = 0.12;
                this.tryJump();
            }
            if ((key === 'x' || key === 'j' || codeKey === 'x') && !this.paused) this.startAttack('bark');
            if ((key === 'z' || codeKey === 'z') && !this.paused) this.startAttack('claw');
            if ((key === 'v' || codeKey === 'v') && !this.paused) this.startAttack('pounce');
            if ((key === 'b' || codeKey === 'b') && !this.paused) this.startAttack('howl');
            if ((key === 'shift' || key === 'c' || codeKey === 'c' || codeKey === 'shift') && !this.paused) this.startDash();
        };
        this.keyup = (e) => {
            const key = resolveKey(e);
            const codeKey = mapCode(e.code);
            if (key) this.keys[key] = false;
            if (codeKey) this.keys[codeKey] = false;
            if ((key === ' ' || key === 'arrowup' || key === 'w' || codeKey === ' ' || codeKey === 'arrowup') && this.player.vy < -210) {
                this.player.vy *= 0.62;
            }
        };
        this.canvas.addEventListener('pointerdown', () => {
            if (this.gameOver) { this.retryStage(); return; }
            try { this.canvas.focus({ preventScroll: true }); } catch (err) {}
        });
        this.blur = () => { this.keys = Object.create(null); };
        this.visChange = () => { if (document.hidden) this.keys = Object.create(null); };
        this.winPointerUp = () => {
            if (this._moveBtnDown) {
                this._moveBtnDown = false;
                this.keys.arrowleft = false;
                this.keys.arrowright = false;
            }
        };
        window.addEventListener('keydown', this.keydown);
        window.addEventListener('keyup', this.keyup);
        window.addEventListener('blur', this.blur);
        window.addEventListener('pointerup', this.winPointerUp);
        window.addEventListener('pointercancel', this.winPointerUp);
        document.addEventListener('visibilitychange', this.visChange);
        this.controls.querySelectorAll('[data-move]').forEach((button) => {
            const dir = Number(button.dataset.move);
            const release = () => {
                this._moveBtnDown = false;
                this.keys[dir < 0 ? 'arrowleft' : 'arrowright'] = false;
            };
            button.addEventListener('pointerdown', (e) => {
                e.preventDefault(); button.setPointerCapture && button.setPointerCapture(e.pointerId);
                this._moveBtnDown = true;
                this.keys[dir < 0 ? 'arrowleft' : 'arrowright'] = true;
            });
            ['pointerup','pointercancel','lostpointercapture'].forEach((name) => button.addEventListener(name, release));
        });
        this.controls.querySelector('[data-action="jump"]').addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!this.paused) { this.jumpBuffer = 0.12; this.tryJump(); }
        });
        this.controls.querySelectorAll('[data-action="attack"], [data-action="claw"], [data-action="pounce"], [data-action="howl"]')
            .forEach((button) => button.addEventListener('pointerdown', (e) => {
                e.preventDefault(); this.startAttack(button.dataset.action === 'attack' ? 'bark' : button.dataset.action);
            }));
        this.controls.querySelector('[data-action="dash"]').addEventListener('pointerdown', (e) => {
            e.preventDefault(); this.startDash();
        });
        this.musicButton = this.controls.querySelector('[data-action="music"]');
        if (!this.music.enabled) {
            this.musicButton.disabled = true;
            this.musicButton.textContent = 'Music unavailable';
            this.musicButton.setAttribute('aria-pressed', 'false');
        }
        this.musicButton.addEventListener('click', () => {
            const enabled = this.music.toggle();
            this.musicButton.setAttribute('aria-pressed', String(enabled));
            this.musicButton.textContent = enabled ? '♫ Score on' : '♫ Score off';
        });
    }
    tryJump() {
        const p = this.player;
        if (this.won || this.gameOver || this.paused || this.transition !== 0) return false;
        if (p.grounded || this.coyote > 0) {
            p.vy = -515;
            p.grounded = false;
            p.crouch = false;
            p.jumpsUsed = 1;
            p.doubleJumpSpin = 0;
            this.coyote = 0;
            this.jumpBuffer = 0;
            this.squash.x = 0.86; this.squash.y = 1.18;
            this.burst(p.x - this.camera, GROUND_Y - 2, 7, 'rgba(180,255,235,0.85)');
            this.music.sfx('jump');
            return true;
        }
        if (p.jumpsUsed < (p.maxJumps || 2)) {
            p.vy = -485;
            p.grounded = false;
            p.crouch = false;
            p.jumpsUsed = Math.max(p.jumpsUsed + 1, 2);
            p.doubleJumpSpin = this.reducedMotion ? 0 : 0.36;
            this.jumpBuffer = 0;
            this.squash.x = 0.82; this.squash.y = 1.24;
            if (!this.reducedMotion) {
                this.jumpRings.push({ x: p.x, y: p.y - 8, life: 0.32, max: 0.32 });
                this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, life: 0.22, max: 0.22 });
            }
            this.burst(p.x - this.camera, p.y - 6, 14, '#38f6ff');
            this.music.sfx('doubleJump');
            return true;
        }
        return false;
    }
    startDash() {
        const p = this.player;
        if (p.dashCooldown > 0 || this.won || this.paused || this.transition !== 0) return;
        p.dash = 0.18;
        p.dashCooldown = 1.15;
        p.invuln = Math.max(p.invuln, 0.38);
        p.dashFacing = p.facing;
        this.burst(p.x - this.camera, p.y - 26, 14, '#38f6ff');
        this.music.sfx('dash');
        this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, life: 0.24, max: 0.24 });
    }
    startAttack(kind) {
        kind = kind || 'bark';
        const p = this.player, attack = ATTACKS[kind];
        if (!attack || !p.attackReady || p.attackCooldown > 0 || this.won || this.paused || this.transition !== 0) return false;
        if (kind === 'howl' && p.overdrive < 100) return false;
        if (kind === 'claw') {
            p.comboStep = p.comboTimer > 0 ? p.comboStep % 3 + 1 : 1;
            p.comboTimer = 0.9;
        }
        p.attackKind = kind;
        p.attack = attack.duration;
        p.attackDuration = attack.duration;
        p.attackCooldown = attack.cooldown;
        p.attackReady = false;
        p.hitThisAttack = false;
        if (kind === 'bark') {
            // Iconic banner cyan wireframe energy sphere launched forward!
            const shotCount = this.form >= 2 ? 2 : 1;
            for (let si = 0; si < shotCount; si++) {
                this.playerShots.push({
                    x: p.x + p.facing * 52,
                    y: p.y - 42 + (si === 1 ? -22 : 0),
                    vx: p.facing * (this.form >= 1 ? 610 : 540),
                    vy: si === 1 ? -35 : 0,
                    life: 0.85,
                    radius: this.form >= 2 ? 18 : 14,
                    damage: 1,
                    color: si === 1 ? '#ff4dd2' : '#38f6ff',
                    hitIds: new Set()
                });
            }
            this.music.sfx('bark');
        } else if (kind === 'claw') {
            this.music.sfx('claw', p.comboStep);
        } else if (kind === 'pounce') {
            p.pounce = 0.28;
            p.vy = Math.min(p.vy, -320);
            p.grounded = false;
            p.invuln = Math.max(p.invuln, 0.22);
            this.squash.x = 1.24; this.squash.y = 0.82;
            this.music.sfx('pounce');
        } else if (kind === 'howl') {
            p.overdrive = 0;
            p.overdriveTime = 3.6;
            this.shake = Math.max(this.shake, 14);
            this.triggerLightning(0.65);
            this.burst(p.x - this.camera, p.y - 44, 42, attack.color);
            this.addPopup(p.x, p.y - 108, 'CYBER HOWL!', '#f29cff', 1.35);
            this.music.sfx('howl');
        }
        return true;
    }
    retryStage() {
        this.gameOver = false;
        this.paused = false;
        this.keys = Object.create(null);
        this.resetChapter();
        this.draw();
    }
    triggerGameOver() {
        this.player.hp = 0;
        this.gameOver = true;
        this.bossEngaged = false;
        this.keys = Object.create(null);
        this.shake = 16;
        this.music.pause();
        this.music.sfx('gameOver');
    }
    spawnHeartDrop(x, y) {
        if (this.heartDrops.length >= 2) return;
        this.heartDrops.push({ x, y: Math.min(y, 388), vy: -220, life: 11, bob: Math.random() * 6.28 });
    }
    collectSpiritOrb(orb) {
        this.orbCount++;
        this.player.overdrive = clamp(this.player.overdrive + 22, 0, 100);
        const newForm = this.orbCount >= 3 ? 2 : this.orbCount >= 1 ? 1 : 0;
        if (newForm > this.form) {
            this.form = newForm;
            this.maxFormReached = Math.max(this.maxFormReached, newForm);
            this.hitstop = 0.085;
            this.shake = 16;
            this.triggerLightning(0.95);
            const title = newForm === 2 ? 'BEAST MODE!' : 'POWER UP!';
            const sub = newForm === 2 ? 'CYBER WERE-TERRIER UNLEASHED' : 'ALPHA STRIDER ENGAGED';
            this.showBanner(title, sub, 1.9);
            this.addPopup(this.player.x, this.player.y - 115, title, '#ffe873', 1.5);
            this.burst(this.player.x - this.camera, this.player.y - 48, 48, newForm === 2 ? '#ffe873' : '#38f6ff');
            this.music.sfx('transform');
        } else {
            this.addPopup(orb.x, orb.y - 18, '+SPIRIT ORB', '#ff7bf0', 1.0);
            this.burst(orb.x - this.camera, orb.y, 18, '#ff7bf0');
            this.music.sfx('orb');
        }
    }
    spawnSpiritOrb(x, y) {
        if (this.spiritOrbs.length > 4) return;
        this.spiritOrbs.push({ x, y: Math.min(y, 385), vy: -190, life: 9, bob: Math.random() * 6.28 });
    }
    damageEnemy(enemy, rawDmg, srcX, color, knockForce) {
        if (!enemy.alive || enemy.dying > 0) return false;
        if (enemy.boss && !enemy.vulnerable) {
            this.burst(enemy.x - this.camera, 352, 8, '#cbe6ff');
            this.addPopup(enemy.x, 300, 'GUARD', '#b9d8ff', 0.9);
            this.music.sfx('guard');
            return false;
        }
        enemy.hp -= rawDmg;
        enemy.hit = 0.30;
        enemy.flashRed = 0.16;
        enemy.knockback = Math.sign(enemy.x - srcX || this.player.facing) * (knockForce || 88);
        this.comboCount++;
        this.comboDecay = 2.4;
        this.maxCombo = Math.max(this.maxCombo, this.comboCount);
        this.player.overdrive = clamp(this.player.overdrive + (enemy.boss ? 22 : 14), 0, 100);
        this.hitstop = Math.max(this.hitstop, enemy.hp <= 0 ? 0.055 : (rawDmg >= 2 ? 0.042 : 0.024));
        this.shake = Math.max(this.shake, enemy.boss ? 8.5 : (rawDmg >= 2 ? 6.2 : 3.5));
        this.addPopup(enemy.x, (enemy.boss ? 310 : 368), '-' + rawDmg + (rawDmg >= 3 ? '!' : ''), rawDmg >= 2 ? '#ffe573' : '#fff', rawDmg >= 2 ? 1.25 : 1.0);
        this.burst(enemy.x - this.camera, enemy.boss ? 355 : 395, rawDmg >= 3 ? 26 : 14, color || '#38f6ff');
        if (enemy.hp <= 0) {
            if (enemy.boss) {
                enemy.dying = 1.15;
                this.hitstop = 0.11;
                this.shake = 18;
                this.triggerLightning(0.9);
                this.showBanner('BOSS DEFEATED!', 'THE SKY GATE OPENS', 2.2);
                this.music.sfx('bossExplode');
            } else {
                enemy.alive = false;
                this.burst(enemy.x - this.camera, enemy.type === 'bat' ? 355 : 400, 26, '#38f6ff');
                this.music.sfx('ko');
                if (this.form < 2 && (enemy.type === 'boar' || enemy.type === 'wolf' || Math.random() < 0.45)) {
                    this.spawnSpiritOrb(enemy.x, enemy.type === 'bat' ? 355 : 398);
                }
                if (Math.random() < 0.18) {
                    this.spawnHeartDrop(enemy.x + (Math.random() - 0.5) * 28, enemy.type === 'bat' ? 350 : 392);
                }
            }
        } else {
            this.music.sfx('hit');
        }
        return true;
    }
    bossAttack(enemy, player) {
        enemy.attackDone = true;
        const enraged = enemy.hp <= Math.ceil(enemy.max * 0.5);
        if (enemy.type === 'bramblebyte') {
            enemy.chargeDir = Math.sign(player.x - enemy.x) || 1;
            enemy.x = clamp(enemy.x + enemy.chargeDir * (enraged ? 64 : 48), 80, this.worldWidth - 80);
            this.shake = Math.max(this.shake, 7);
            this.burst(enemy.x - this.camera, 412, 18, '#a7f36b');
        } else if (enemy.type === 'echo-sentinel') {
            const dx = player.x - enemy.x, dy = player.y - 30 - 350;
            const base = Math.atan2(dy, dx);
            [-0.22, 0, 0.22].forEach((spread) => {
                const angle = base + spread;
                this.projectiles.push({
                    x: enemy.x, y: 350,
                    vx: Math.cos(angle) * (enraged ? 285 : 245),
                    vy: Math.sin(angle) * (enraged ? 285 : 245),
                    life: 3.2, color: '#ffcb6b', radius: 11, type: 'orb'
                });
            });
            this.shake = Math.max(this.shake, 5);
        } else {
            const direction = Math.sign(player.x - enemy.x) || 1;
            [-1, 1].forEach((side) => {
                this.projectiles.push({
                    x: enemy.x + side * 48, y: 421,
                    vx: direction * (enraged ? 350 : 310), vy: 0,
                    life: 2.1, color: '#78e8ff', radius: 15, type: 'wave'
                });
            });
            this.triggerLightning(0.45);
            this.shake = Math.max(this.shake, 8);
        }
    }
    updateBoss(enemy, dt, player) {
        if (!enemy.boss || Math.abs(enemy.x - player.x) > 480) return;
        if (!enemy.roared) {
            enemy.roared = true;
            this.bossEngaged = true;
            this.showBanner(enemy.name.toUpperCase(), 'WATCH FOR THE EXPOSED CORE!', 1.8);
            this.shake = Math.max(this.shake, 8);
            this.triggerLightning(0.55);
        }
        const enraged = enemy.hp <= Math.ceil(enemy.max * 0.5);
        enemy.phaseTimer -= dt * (enraged ? 1.18 : 1.0);
        if (enemy.phaseTimer > 0) return;
        if (enemy.phase === 'guard') {
            enemy.phase = 'tell';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 0.68 : 0.76;
            enemy.attackDone = false;
        } else if (enemy.phase === 'tell') {
            enemy.phase = 'attack';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 0.40 : 0.25;
            enemy.vulnerable = false;
            this.bossAttack(enemy, player);
        } else if (enemy.phase === 'attack') {
            enemy.phase = 'recover';
            enemy.phaseTimer = enemy.type === 'static-warden' ? 1.35 : 1.15;
            enemy.vulnerable = true;
            this.burst(enemy.x - this.camera, 346, 12, '#fff3a6');
        } else {
            enemy.phase = 'guard';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 1.25 : 1.05;
            enemy.vulnerable = false;
        }
    }
    save() {
        this.saved = { chapter: this.chapter, crystals: this.crystals, best: Math.max(this.saved.best, this.crystals) };
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.saved)); } catch (e) {}
    }
    update(dt) {
        this.time += dt;
        if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);
        if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
        if (this.lightningBolt) {
            this.lightningBolt.life -= dt;
            if (this.lightningBolt.life <= 0) this.lightningBolt = null;
        }
        if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
        if (this.comboDecay > 0) {
            this.comboDecay -= dt;
            if (this.comboDecay <= 0) this.comboCount = 0;
        }
        this.squash.x = lerp(this.squash.x, 1, Math.min(1, dt * 12));
        this.squash.y = lerp(this.squash.y, 1, Math.min(1, dt * 12));
        if (this.paused || this.won || this.gameOver) return;
        if (!this.reducedMotion && this.hitstop > 0) {
            if (dt <= this.hitstop) {
                this.hitstop -= dt;
                return;
            }
            dt -= this.hitstop;
            this.hitstop = 0;
        }
        if (this.transition > 0) {
            this.transition -= dt;
            if (this.transition <= 0) {
                this.chapter++;
                if (this.chapter >= CHAPTERS.length) {
                    this.won = true;
                    this.music.sfx('victory');
                    this.music.pause();
                    this.save();
                    return;
                }
                this.resetChapter(); this.save(); this.transition = -0.75;
            }
            return;
        }
        if (this.transition < 0) { this.transition = Math.min(0, this.transition + dt); return; }

        const p = this.player, left = !!(this.keys.arrowleft || this.keys.a);
        const right = !!(this.keys.arrowright || this.keys.d);
        const down = !!(this.keys.arrowdown || this.keys.s);
        const speed = (p.overdriveTime > 0 ? 320 : 275) + this.form * 16;
        p.crouch = p.grounded && down && p.dash <= 0 && p.pounce <= 0;
        if (p.dash > 0) {
            p.dash = Math.max(0, p.dash - dt);
            p.x += p.dashFacing * 700 * dt;
            if (this.frame % 2 === 0 && !this.reducedMotion) {
                this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, life: 0.22, max: 0.22 });
            }
        } else if (p.pounce > 0) {
            p.pounce = Math.max(0, p.pounce - dt);
            p.x += p.facing * 380 * dt;
            if (this.frame % 3 === 0 && !this.reducedMotion) {
                this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, life: 0.18, max: 0.18 });
            }
        } else if (left !== right) {
            p.x += (right ? 1 : -1) * (p.crouch ? speed * 0.45 : speed) * dt;
            p.facing = right ? 1 : -1;
        }
        if (p.doubleJumpSpin > 0) p.doubleJumpSpin = Math.max(0, p.doubleJumpSpin - dt);
        p.dashCooldown = Math.max(0, p.dashCooldown - dt);
        p.attackCooldown = Math.max(0, p.attackCooldown - dt);
        p.comboTimer = Math.max(0, p.comboTimer - dt);
        p.overdriveTime = Math.max(0, p.overdriveTime - dt);
        p.x = clamp(p.x, 34, this.worldWidth - 36);

        const wasGrounded = p.grounded;
        p.vy += (1180 + (down && !p.grounded ? 980 : 0)) * dt;
        if (down && !p.grounded && p.vy > 860) p.vy = 860;
        p.y += p.vy * dt;
        if (p.y >= 430) {
            p.y = 430; p.vy = 0; p.grounded = true;
            p.jumpsUsed = 0; p.doubleJumpSpin = 0;
            this.coyote = 0.1;
            if (!wasGrounded) {
                this.squash.x = 1.2; this.squash.y = 0.84;
                this.burst(p.x - this.camera, GROUND_Y - 2, down ? 12 : 7, down ? '#38f6ff' : 'rgba(210,255,245,0.75)');
            }
        } else {
            p.grounded = false;
            this.coyote = Math.max(0, this.coyote - dt);
        }
        if (this.jumpBuffer > 0) {
            this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
            if (p.grounded) this.tryJump();
        }

        if (p.attack > 0) {
            p.attack = Math.max(0, p.attack - dt);
            const attack = ATTACKS[p.attackKind] || ATTACKS.bark;
            if (!p.hitThisAttack && p.attack < p.attackDuration * 0.64) {
                p.hitThisAttack = true;
                this.projectiles = this.projectiles.filter((orb) => {
                    if (Math.abs(orb.x - p.x) > attack.range || Math.abs(orb.y - (p.y - 30)) > attack.vertical
                        || (p.attackKind !== 'howl' && (orb.x - p.x) * p.facing < -10)) return true;
                    this.burst(orb.x - this.camera, orb.y, 13, '#d6ffff');
                    this.addPopup(orb.x, orb.y - 12, 'PARRY!', '#8ef7ff', 0.9);
                    return false;
                });
                this.enemies.forEach((enemy) => {
                    if (!enemy.alive || enemy.dying > 0 || Math.abs(enemy.x - p.x) > attack.range
                        || Math.abs((enemy.boss ? 350 : (enemy.type === 'bat' ? 368 : 400)) - p.y) > Math.max(attack.vertical, enemy.boss ? 105 : 22)
                        || (p.attackKind !== 'howl' && (enemy.x - p.x) * p.facing < -8)) return;
                    const comboDamage = p.attackKind === 'claw' && p.comboStep === 3 ? 1 : 0;
                    const overdriveDamage = p.overdriveTime > 0 && p.attackKind !== 'howl' ? 1 : 0;
                    const beastBonus = (this.form >= 2 && p.attackKind !== 'bark') ? 1 : 0;
                    const dmg = attack.damage + comboDamage + overdriveDamage + beastBonus;
                    const kb = p.attackKind === 'pounce' ? 175 : (p.attackKind === 'claw' && p.comboStep === 3 ? 145 : 88);
                    this.damageEnemy(enemy, dmg, p.x, attack.color, kb);
                });
            }
        } else if (!p.attackReady) p.attackReady = true;
        if (p.invuln > 0) p.invuln -= dt;

        // Player cyan wireframe bark spheres flying onward!
        this.playerShots.forEach((s) => {
            s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
            if (Math.random() < 0.35 && !this.reducedMotion) {
                this.particles.push({ x: s.x - this.camera, y: s.y, vx: -s.vx * 0.08, vy: (Math.random() - 0.5) * 28, life: 0.22, max: 0.22, color: s.color, size: 2.5 });
            }
            this.enemies.forEach((e) => {
                if (!e.alive || e.dying > 0 || s.hitIds.has(e)) return;
                const ey = e.boss ? 360 : (e.type === 'bat' ? 360 : 400);
                if (Math.abs(e.x - s.x) < (e.boss ? 56 : 36) && Math.abs(ey - s.y) < (e.boss ? 82 : 44)) {
                    s.hitIds.add(e);
                    // Only apply sphere damage to enemies beyond close melee (prevents double-hitting enemies[0] onBark test!)
                    if (Math.abs(s.x - (p.x + p.facing * 52)) > 96) {
                        this.damageEnemy(e, s.damage + (this.form >= 2 ? 1 : 0), s.x, s.color, 72);
                        s.life = 0;
                    }
                }
            });
        });
        this.playerShots = this.playerShots.filter((s) => s.life > 0 && s.x > -40 && s.x < this.worldWidth + 40);

        // Enemies update & boss death explosions
        this.enemies.forEach((enemy) => {
            enemy.t += dt;
            if (enemy.hit > 0) enemy.hit -= dt;
            if (enemy.flashRed > 0) enemy.flashRed -= dt;
            if (!enemy.alive) return;
            if (enemy.dying > 0) {
                enemy.dying -= dt;
                if (Math.random() < 0.45) {
                    this.burst(enemy.x - this.camera + (Math.random() - 0.5) * 84, 340 + (Math.random() - 0.5) * 90, 8, Math.random() < 0.5 ? '#ffe873' : '#ff4dd2');
                    this.shake = Math.max(this.shake, 9);
                }
                if (enemy.dying <= 0) {
                    enemy.alive = false;
                    this.bossEngaged = false;
                    this.burst(enemy.x - this.camera, 355, 58, '#38f6ff');
                    this.spawnSpiritOrb(enemy.x, 360);
                }
                return;
            }
            if (enemy.knockback) {
                enemy.x += enemy.knockback * dt;
                enemy.knockback *= Math.max(0, 1 - dt * 7.2);
                if (Math.abs(enemy.knockback) < 8) enemy.knockback = 0;
            }
            if (enemy.boss) {
                this.updateBoss(enemy, dt, p);
                if (enemy.type === 'bramblebyte' && enemy.phase === 'attack') enemy.x += (enemy.chargeDir || 1) * 330 * dt;
                enemy.x = clamp(enemy.x, enemy.home - 125, enemy.home + 125);
            } else if (enemy.type === 'wolf') {
                const dist = p.x - enemy.x;
                if (Math.abs(dist) < 260 && Math.abs(enemy.x - enemy.home) < 200) {
                    enemy.x += Math.sign(dist) * 118 * dt;
                    enemy.dir = Math.sign(dist) || -1;
                } else {
                    enemy.x += Math.sin(enemy.t * 1.9) * 32 * dt;
                    enemy.dir = Math.cos(enemy.t * 1.9) >= 0 ? 1 : -1;
                }
            } else if (enemy.type === 'boar') {
                const dist = p.x - enemy.x;
                if (Math.abs(dist) < 230 && Math.abs(enemy.x - enemy.home) < 170) {
                    enemy.x += Math.sign(dist) * 76 * dt;
                    enemy.dir = Math.sign(dist) || -1;
                }
            } else {
                const range = enemy.type === 'bat' ? 110 : 72;
                if (Math.abs(enemy.x - p.x) < range && Math.abs(enemy.x - enemy.home) < 150) {
                    enemy.x += Math.sign(p.x - enemy.x) * 46 * dt;
                } else {
                    enemy.x += Math.sin(enemy.t * 1.3) * 10 * dt;
                }
            }
            if (Math.abs(enemy.x - p.x) < (enemy.boss ? 57 : 44) && Math.abs(p.y - (enemy.type === 'bat' ? 378 : 430)) < 56 && p.invuln <= 0) {
                const knockDir = Math.sign(p.x - enemy.x) || -p.facing;
                p.hp--; p.invuln = 1.1;
                p.x = clamp(p.x + knockDir * 72, 34, this.worldWidth - 36);
                this.shake = 11; this.hitstop = 0.045;
                this.burst(p.x - this.camera, p.y - 36, 18, '#ff4d6d');
                this.addPopup(p.x, p.y - 90, 'OUCH!', '#ff5c8a', 1.1);
                this.music.sfx('hurt');
                if (p.hp <= 0) this.triggerGameOver();
            }
        });

        this.projectiles.forEach((orb) => {
            orb.x += orb.vx * dt; orb.y += orb.vy * dt; orb.life -= dt;
            if (orb.life > 0 && Math.abs(orb.x - p.x) < orb.radius + 22
                && Math.abs(orb.y - (p.y - 27)) < orb.radius + 18 && p.invuln <= 0) {
                const knockDir = Math.sign(p.x - orb.x) || -p.facing;
                orb.life = 0; p.hp--; p.invuln = 1.1;
                p.x = clamp(p.x + knockDir * 48, 34, this.worldWidth - 36);
                this.shake = 10;
                this.burst(p.x - this.camera, p.y - 30, 14, '#ff4d6d');
                this.music.sfx('hurt');
                if (p.hp <= 0) this.triggerGameOver();
            }
        });
        this.projectiles = this.projectiles.filter((orb) => orb.life > 0 && orb.x > -80 && orb.x < this.worldWidth + 80);

        this.pickups.forEach((item) => {
            if (!item.got && Math.abs(item.x - p.x) < 34 && Math.abs(item.y - p.y) < 68) {
                item.got = true; this.crystals++; p.overdrive = clamp(p.overdrive + 20, 0, 100);
                this.burst(item.x - this.camera, item.y, 18, '#ffe88b');
                this.addPopup(item.x, item.y - 18, '+1 ✦', '#ffe88b', 1.0);
                this.music.sfx('crystal');
                this.save();
            }
        });

        this.spiritOrbs.forEach((orb) => {
            orb.life -= dt;
            orb.vy += 680 * dt;
            orb.y += orb.vy * dt;
            if (orb.y > 392) { orb.y = 392; orb.vy = -Math.abs(orb.vy) * 0.45; }
            if (orb.life > 0 && Math.abs(orb.x - p.x) < 42 && Math.abs(orb.y - (p.y - 30)) < 68) {
                orb.life = 0;
                this.collectSpiritOrb(orb);
            }
        });
        this.spiritOrbs = this.spiritOrbs.filter((orb) => orb.life > 0);

        this.heartDrops.forEach((hd) => {
            hd.life -= dt;
            hd.vy += 640 * dt;
            hd.y += hd.vy * dt;
            if (hd.y > 394) { hd.y = 394; hd.vy = -Math.abs(hd.vy) * 0.42; }
            if (hd.life > 0 && Math.abs(hd.x - p.x) < 40 && Math.abs(hd.y - (p.y - 30)) < 68) {
                hd.life = 0;
                if (p.hp < p.maxHp) {
                    p.hp = Math.min(p.maxHp, p.hp + 1);
                    this.addPopup(hd.x, hd.y - 18, '+1 ♥', '#ff5c8a', 1.2);
                } else {
                    p.overdrive = clamp(p.overdrive + 15, 0, 100);
                    this.addPopup(hd.x, hd.y - 18, 'FULL ♥', '#ff9ec2', 1.0);
                }
                this.burst(hd.x - this.camera, hd.y, 20, '#ff5c8a');
                this.music.sfx('heart');
            }
        });
        this.heartDrops = this.heartDrops.filter((hd) => hd.life > 0);

        // Random dramatic lightning in Stormglass Keep!
        if (this.chapter === 2 && !this.reducedMotion && Math.random() < dt * 0.16) {
            this.triggerLightning(0.35);
        }

        this.gateOpen = this.enemies.every((enemy) => !enemy.alive);
        if (p.x > this.worldWidth - 54 && this.gateOpen) {
            this.transition = 0.75;
            this.burst(W / 2, H / 2, 55, '#38f6ff');
            this.save();
        } else if (p.x > this.worldWidth - 54) p.x = this.worldWidth - 54;
        this.camera = clamp(p.x - W * 0.36, 0, this.worldWidth - W);

        this.afterimages.forEach((a) => { a.life -= dt; });
        this.afterimages = this.afterimages.filter((a) => a.life > 0);
        this.jumpRings.forEach((r) => { r.life -= dt; });
        this.jumpRings = this.jumpRings.filter((r) => r.life > 0);
        this.popups.forEach((pop) => { pop.y += pop.vy * dt; pop.vy *= 0.94; pop.life -= dt; });
        this.popups = this.popups.filter((pop) => pop.life > 0);
        this.particles.forEach((particle) => { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.life -= dt; });
        this.particles = this.particles.filter((particle) => particle.life > 0);
    }
    burst(x, y, count, color) {
        const particleCount = this.reducedMotion ? Math.ceil(count * 0.35) : count;
        const motionScale = this.reducedMotion ? 0.42 : 1;
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2, speed = (48 + Math.random() * 210) * motionScale;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 42,
                life: (0.28 + Math.random() * 0.52) * motionScale,
                max: 0.85,
                color,
                size: 2 + Math.random() * 4.5
            });
        }
        if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
    }
    tick(now) {
        if (!this.canvas.isConnected) return;
        const win = this.canvas.closest('.pc-win');
        if (win && !win.classList.contains('on')) {
            this.last = now;
            this.music.pause();
            this.hiddenTimer = setTimeout(() => {
                this.hiddenTimer = null; this.tick(performance.now());
            }, 200);
            return;
        }
        this.music.start();
        const dt = Math.min(0.033, Math.max(0, (now - this.last) / 1000));
        this.last = now; this.frame++;
        this.update(dt); this.draw();
        this.raf = requestAnimationFrame(this.tick.bind(this));
    }
    polygon(points, fill, stroke, lw) {
        const c = this.ctx; c.beginPath(); c.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
        c.closePath(); c.fillStyle = fill; c.fill();
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2.5; c.stroke(); }
    }
    drawSky(chapter) {
        const c = this.ctx;
        const pal = this.bossEngaged ? chapter.bossSky : chapter.sky;
        const g = c.createLinearGradient(0, 0, 0, GROUND_Y);
        g.addColorStop(0, pal[0]);
        g.addColorStop(0.55, pal[1]);
        g.addColorStop(1, pal[2]);
        c.fillStyle = g; c.fillRect(0, 0, W, H);

        // Starfield + crisp glowing giant Moon (Altered Beast atmospheric backdrop!)
        if (chapter.kind !== 'ruins' || this.bossEngaged) {
            for (let i = 0; i < 42; i++) {
                const sx = ((i * 97 + 31) - this.camera * 0.04) % W;
                const sy = 18 + (i * 53) % 175;
                const tw = 0.35 + Math.sin(this.time * 2.4 + i) * 0.35;
                c.globalAlpha = tw;
                c.fillStyle = i % 5 === 0 ? '#8ef7ff' : '#fff';
                c.fillRect((sx + W) % W, sy, i % 4 === 0 ? 2.4 : 1.5, i % 4 === 0 ? 2.4 : 1.5);
            }
            c.globalAlpha = 1;
        }
        const moonX = 760 - this.camera * 0.06, moonY = chapter.kind === 'ruins' ? 120 : 94;
        const moonCol = this.bossEngaged && chapter.kind === 'castle' ? '#ff9db8'
            : chapter.kind === 'ruins' ? '#ffe099' : '#e0f7ff';
        const halo = c.createRadialGradient(moonX, moonY, 16, moonX, moonY, 128);
        halo.addColorStop(0, moonCol);
        halo.addColorStop(0.38, chapter.kind === 'ruins' ? 'rgba(255,190,110,0.34)' : 'rgba(110,225,255,0.28)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = halo; c.beginPath(); c.arc(moonX, moonY, 128, 0, Math.PI * 2); c.fill();
        c.fillStyle = moonCol; c.beginPath(); c.arc(moonX, moonY, 44, 0, Math.PI * 2); c.fill();
        // Moon craters
        c.fillStyle = 'rgba(0,0,0,0.08)';
        c.beginPath(); c.arc(moonX - 14, moonY - 10, 9, 0, Math.PI * 2); c.arc(moonX + 12, moonY + 11, 11, 0, Math.PI * 2); c.arc(moonX + 8, moonY - 16, 5, 0, Math.PI * 2); c.fill();

        // Sweeping Genesis storm cloud bands
        for (let i = 0; i < 6; i++) {
            const cx = ((i * 215 + this.time * (9 + i * 2) - this.camera * 0.07) % (W + 280) + W + 280) % (W + 280) - 140;
            const cy = 58 + (i % 3) * 44;
            c.fillStyle = chapter.kind === 'castle' ? 'rgba(92,50,122,0.40)'
                : chapter.kind === 'ruins' ? 'rgba(255,212,155,0.24)' : 'rgba(115,235,235,0.16)';
            c.beginPath(); c.ellipse(cx, cy, 86, 17, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(cx - 28, cy - 8, 36, 15, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(cx + 26, cy - 6, 44, 14, 0, 0, Math.PI * 2); c.fill();
        }

        // Far jagged mountain range with moonlit ridge highlights
        for (let i = -1; i < 8; i++) {
            const x = i * 185 - (this.camera * 0.14 % 185);
            const peak = 160 + ((i + 8) % 3) * 34;
            this.polygon([[x - 105, 362], [x + 12, peak], [x + 128, 362]], chapter.far);
            this.polygon([[x + 12, peak], [x + 44, peak + 48], [x + 14, peak + 58], [x - 12, peak + 38]],
                chapter.kind === 'ruins' ? 'rgba(255,210,145,0.34)' : 'rgba(165,245,255,0.26)');
        }
        // Atmospheric fog horizon band
        const fog = c.createLinearGradient(0, 260, 0, 385);
        fog.addColorStop(0, 'rgba(0,0,0,0)');
        fog.addColorStop(1, chapter.kind === 'ruins' ? 'rgba(235,160,95,0.28)' : chapter.kind === 'castle' ? 'rgba(120,45,155,0.32)' : 'rgba(65,210,195,0.24)');
        c.fillStyle = fog; c.fillRect(0, 260, W, 125);

        // Mid rolling silhouettes
        c.fillStyle = chapter.hill;
        for (let i = -1; i < 8; i++) {
            const x = i * 240 - (this.camera * 0.28 % 240);
            c.beginPath(); c.ellipse(x + 115, 368, 175, 76 + ((i + 8) % 2) * 20, 0, Math.PI, 0); c.fill();
        }
    }
    drawForest(chapter) {
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            // Ancient gnarled dark oaks + scalloped Bezier foliage crowns + stone rune monoliths
            for (let i = -1; i < 8; i++) {
                const x = i * 168 - (this.camera * 0.56 % 168);
                const sway = Math.sin(this.time * 1.4 + i * 1.3) * 4;
                // Wide gnarled buttress roots & furrowed bark trunk
                this.polygon([
                    [x + 18, GROUND_Y], [x + 36, GROUND_Y - 22], [x + 41, 290], [x + 34, 190],
                    [x + 76, 185], [x + 69, 290], [x + 76, GROUND_Y - 24], [x + 98, GROUND_Y]
                ], '#1d1822', '#0b0a12', 2);
                // Dark bark crevices & cyan moonlight edge highlight
                c.strokeStyle = '#0f0c14'; c.lineWidth = 3;
                c.beginPath(); c.moveTo(x + 48, 210); c.quadraticCurveTo(x + 44, 300, x + 50, GROUND_Y - 12); c.stroke();
                c.beginPath(); c.moveTo(x + 61, 224); c.quadraticCurveTo(x + 65, 310, x + 60, GROUND_Y - 20); c.stroke();
                c.strokeStyle = 'rgba(72,240,218,0.28)'; c.lineWidth = 2.5;
                c.beginPath(); c.moveTo(x + 74, 192); c.quadraticCurveTo(x + 70, 300, x + 90, GROUND_Y - 4); c.stroke();
                // Twisted main boughs
                c.strokeStyle = '#1d1822'; c.lineWidth = 14; c.lineCap = 'round';
                c.beginPath(); c.moveTo(x + 50, 245); c.quadraticCurveTo(x + 18, 216, x + 2 + sway, 178); c.stroke();
                c.beginPath(); c.moveTo(x + 60, 232); c.quadraticCurveTo(x + 96, 198, x + 116 + sway, 166); c.stroke();
                // Sculpted scalloped organic foliage canopy (dark shadow -> mid jade -> bright moonlit crest!)
                const drawCrown = (ox, oy, w, h, col) => {
                    c.fillStyle = col; c.beginPath();
                    c.moveTo(ox - w, oy + h * 0.25);
                    c.quadraticCurveTo(ox - w * 1.05, oy - h * 0.35, ox - w * 0.55, oy - h * 0.55);
                    c.quadraticCurveTo(ox - w * 0.25, oy - h * 0.98, ox + w * 0.12, oy - h * 0.80);
                    c.quadraticCurveTo(ox + w * 0.58, oy - h * 1.02, ox + w * 0.82, oy - h * 0.35);
                    c.quadraticCurveTo(ox + w * 1.12, oy - h * 0.10, ox + w * 0.88, oy + h * 0.32);
                    c.quadraticCurveTo(ox + w * 0.35, oy + h * 0.45, ox, oy + h * 0.30);
                    c.quadraticCurveTo(ox - w * 0.45, oy + h * 0.52, ox - w, oy + h * 0.25);
                    c.closePath(); c.fill();
                };
                drawCrown(x + 56 + sway * 0.4, 172, 78, 56, '#0b2b28');
                drawCrown(x + 26 + sway * 0.5, 164, 54, 42, '#13443c');
                drawCrown(x + 82 + sway * 0.5, 158, 56, 40, '#185449');
                drawCrown(x + 58 + sway * 0.6, 136, 58, 36, '#227560');
                drawCrown(x + 68 + sway * 0.6, 126, 36, 20, '#36a884');
                // Curved draping glowing moss vines
                c.strokeStyle = 'rgba(72,240,205,0.42)'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + 12 + sway, 190); c.quadraticCurveTo(x + 36 + sway * 1.4, 246, x + 64 + sway, 192); c.stroke();
                c.beginPath(); c.moveTo(x + 88 + sway, 186); c.quadraticCurveTo(x + 92 + sway * 1.8, 244, x + 98 + sway * 2.2, 276); c.stroke();
                c.fillStyle = '#a8ffea';
                c.beginPath(); c.arc(x + 98 + sway * 2.2, 278, 2.5, 0, Math.PI * 2); c.fill();
                // Carved mossy rune obelisk
                if (i % 2 === 0) {
                    const ox = x + 124;
                    this.polygon([[ox - 13, GROUND_Y], [ox - 10, 344], [ox, 324], [ox + 10, 344], [ox + 13, GROUND_Y]], '#232e44', '#0d1320', 2);
                    c.strokeStyle = '#38f6ff'; c.lineWidth = 2;
                    c.beginPath(); c.moveTo(ox, 348); c.lineTo(ox, 392); c.moveTo(ox - 5, 362); c.lineTo(ox + 5, 362); c.moveTo(ox - 4, 376); c.lineTo(ox + 4, 376); c.stroke();
                }
            }
        } else if (chapter.kind === 'ruins') {
            for (let i = -1; i < 6; i++) {
                const x = i * 225 - (this.camera * 0.52 % 225) + 30;
                // Tall broken sandstone aqueduct arch & fluted columns
                c.fillStyle = '#5c4132'; c.fillRect(x, 168, 34, 264);
                c.fillStyle = '#b4865b'; c.fillRect(x + 4, 174, 8, 250);
                c.fillStyle = '#3a281d'; c.fillRect(x + 22, 174, 6, 250);
                c.fillStyle = '#8b6344'; c.fillRect(x - 16, 158, 66, 20);
                c.fillStyle = '#c89b6e'; c.fillRect(x - 8, 146, 50, 12);
                // Glowing cyan jackal rune carved on column
                c.strokeStyle = 'rgba(72,240,255,0.6)'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + 17, 232); c.lineTo(x + 25, 246); c.lineTo(x + 17, 260); c.lineTo(x + 9, 246); c.closePath(); c.stroke();
                // Trailing emerald moss drapes
                if (i % 2 === 0) {
                    c.fillStyle = '#2c6e58';
                    c.beginPath(); c.ellipse(x + 17, 156, 48, 14, 0, Math.PI, Math.PI * 2); c.fill();
                }
                // Warm diagonal desert light shafts
                const shaft = c.createLinearGradient(x + 60, 110, x - 30, GROUND_Y);
                shaft.addColorStop(0, 'rgba(255,220,145,0.16)');
                shaft.addColorStop(1, 'rgba(255,220,145,0)');
                c.fillStyle = shaft;
                this.polygon([[x + 58, 110], [x + 108, 110], [x + 28, GROUND_Y], [x - 22, GROUND_Y]], shaft);
            }
        } else {
            // Dramatic Stormglass Keep cathedral spires, glowing stained-glass rose windows & lightning silhouettes!
            const castleX = 360 - this.camera * 0.34;
            c.fillStyle = '#141028';
            c.fillRect(castleX, 138, 420, 294);
            c.fillRect(castleX - 58, 194, 68, 238);
            c.fillRect(castleX + 412, 186, 68, 246);
            for (let i = 0; i < 4; i++) {
                const tx = castleX + i * 124;
                const th = i % 2 === 0 ? 112 : 84;
                c.fillStyle = '#191433'; c.fillRect(tx, th, 56, 128);
                this.polygon([[tx - 10, th + 4], [tx + 28, th - 64], [tx + 66, th + 4]], '#2d1e54', '#0b081a', 2);
                // Glowing cyan-magenta gothic arch window
                const wCol = i % 2 === 0 ? '#ff6ad5' : '#6aefff';
                c.fillStyle = wCol;
                c.beginPath(); c.arc(tx + 28, th + 42, 10, Math.PI, 0); c.lineTo(tx + 38, th + 68); c.lineTo(tx + 18, th + 68); c.closePath(); c.fill();
            }
            // Giant glowing stained-glass Gothic rose window with radial tracery spokes!
            const rx = castleX + 210, ry = 248;
            c.fillStyle = 'rgba(42,20,72,0.82)'; c.beginPath(); c.arc(rx, ry, 36, 0, Math.PI * 2); c.fill();
            const wg = c.createRadialGradient(rx, ry, 4, rx, ry, 33);
            wg.addColorStop(0, '#fff2b8'); wg.addColorStop(0.42, '#ff5fd6'); wg.addColorStop(1, 'rgba(65,165,255,0.45)');
            c.fillStyle = wg; c.beginPath(); c.arc(rx, ry, 32, 0, Math.PI * 2); c.fill();
            c.strokeStyle = '#141028'; c.lineWidth = 3;
            for (let sp = 0; sp < 8; sp++) {
                const a = (sp / 8) * Math.PI * 2;
                c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + Math.cos(a) * 34, ry + Math.sin(a) * 34); c.stroke();
            }
            c.strokeStyle = '#ff6ad5'; c.lineWidth = 3.5;
            c.beginPath(); c.arc(rx, ry, 36, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = '#141028'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(rx, ry, 18, 0, Math.PI * 2); c.stroke();
            // Battlement flame braziers
            for (let i = 0; i < 6; i++) {
                const bx = castleX + 34 + i * 72;
                const fl = 9 + Math.sin(this.time * 12 + i) * 3;
                c.fillStyle = 'rgba(255,120,210,0.22)'; c.beginPath(); c.arc(bx, 198, 22, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#ffe082'; c.beginPath(); c.ellipse(bx, 198, 5, fl, 0, 0, Math.PI * 2); c.fill();
            }
        }
    }
    drawGround(chapter) {
        const c = this.ctx;
        const grd = c.createLinearGradient(0, GROUND_Y, 0, H);
        grd.addColorStop(0, chapter.ground);
        grd.addColorStop(1, '#070a14');
        c.fillStyle = grd; c.fillRect(0, GROUND_Y, W, H - GROUND_Y);

        // Glowing rim ledge strip + carved flagstone tile pattern (classic Genesis ground!)
        c.fillStyle = chapter.groundEdge; c.fillRect(0, GROUND_Y, W, 6);
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, GROUND_Y, W, 2);
        const tileW = 64;
        for (let i = -1; i < Math.ceil(W / tileW) + 2; i++) {
            const x = i * tileW - (this.camera % tileW);
            c.strokeStyle = 'rgba(0,0,0,0.36)'; c.lineWidth = 2;
            c.strokeRect(x, GROUND_Y + 6, tileW, 24);
            c.strokeRect(x - tileW / 2, GROUND_Y + 30, tileW, 26);
            // Subtle beveled top edge inside tile
            c.fillStyle = 'rgba(255,255,255,0.06)';
            c.fillRect(x + 4, GROUND_Y + 10, tileW - 8, 4);
        }

        // Swaying grass blades / rune tufts / mushrooms lining the trail
        for (let i = 0; i < 24; i++) {
            const x = ((i * 87 - this.camera * 0.98) % (W + 70) + W + 70) % (W + 70) - 20;
            const sway = Math.sin(this.time * 3.4 + i) * 3;
            c.strokeStyle = chapter.kind === 'castle' ? '#7a98ff' : chapter.kind === 'ruins' ? '#d9b578' : '#43f0b0';
            c.lineWidth = 2;
            c.beginPath(); c.moveTo(x, GROUND_Y + 2); c.quadraticCurveTo(x + sway, GROUND_Y - 12, x + sway * 1.4, GROUND_Y - 18 - (i % 3) * 4); c.stroke();
            if (i % 4 === 0) {
                c.fillStyle = chapter.kind === 'castle' ? '#ff64d6' : '#ffe88b';
                c.beginPath(); c.arc(x + sway * 1.3, GROUND_Y - 19 - (i % 3) * 4, 3.2, 0, Math.PI * 2); c.fill();
            }
        }
    }
    drawSceneDetails(chapter) {
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            // Glowing moss bushes & forest spirit lanterns
            for (let i = -1; i < 7; i++) {
                const x = i * 195 - (this.camera * 0.85 % 195);
                c.fillStyle = '#0e2b27'; c.beginPath(); c.ellipse(x + 30, GROUND_Y, 54, 24, 0, Math.PI, Math.PI * 2); c.fill();
                c.fillStyle = '#184b42'; c.beginPath(); c.ellipse(x + 62, GROUND_Y, 38, 19, 0, Math.PI, Math.PI * 2); c.fill();
                if (i % 2 === 0) {
                    const lx = x + 130, ly = GROUND_Y - 38;
                    c.fillStyle = '#202b3d'; c.fillRect(lx - 3, ly, 6, 38);
                    const pulse = 1 + Math.sin(this.time * 4 + i) * 0.15;
                    c.fillStyle = 'rgba(72,246,255,0.22)'; c.beginPath(); c.arc(lx, ly - 4, 18 * pulse, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#9cfbff'; c.beginPath(); c.arc(lx, ly - 4, 5.5, 0, Math.PI * 2); c.fill();
                }
            }
        } else if (chapter.kind === 'ruins') {
            for (let i = -1; i < 8; i++) {
                const x = i * 165 - (this.camera * 0.92 % 165);
                c.fillStyle = '#5e4532'; c.beginPath(); c.ellipse(x + 28, GROUND_Y + 2, 32, 9, -0.05, 0, Math.PI * 2); c.fill();
                if (i % 2 === 0) {
                    c.fillStyle = 'rgba(92,235,235,0.24)';
                    c.beginPath(); c.ellipse(x + 95, GROUND_Y + 4, 34, 4 + Math.sin(this.time * 2.5 + i), 0, 0, Math.PI * 2); c.fill();
                }
            }
        } else {
            for (let i = -1; i < 7; i++) {
                const x = i * 165 - (this.camera * 0.9 % 165);
                const pulse = 0.65 + Math.sin(this.time * 3 + i) * 0.25;
                c.globalAlpha = pulse;
                this.polygon([[x + 20, GROUND_Y], [x + 32, GROUND_Y - 38], [x + 44, GROUND_Y]], '#4fa9ff');
                this.polygon([[x + 26, GROUND_Y], [x + 32, GROUND_Y - 31], [x + 38, GROUND_Y]], '#d6fbff');
                c.globalAlpha = 1;
                if (i % 2 === 0) {
                    const fx = x + 102;
                    c.fillStyle = '#241e36'; c.fillRect(fx - 4, GROUND_Y - 34, 8, 34);
                    const fl = 9 + Math.sin(this.time * 11 + i) * 2;
                    c.fillStyle = 'rgba(255,105,210,0.28)'; c.beginPath(); c.arc(fx, GROUND_Y - 40, 20, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#ffd166'; c.beginPath(); c.ellipse(fx, GROUND_Y - 40, 4.5, fl, 0, 0, Math.PI * 2); c.fill();
                }
            }
        }
        // Sculpted Runic Stone Portal Gate at end of stage!
        const gx = this.worldWidth - 78 - this.camera;
        if (gx > -90 && gx < W + 110) {
            c.save(); c.translate(gx, GROUND_Y);
            const gCol = this.gateOpen ? '#38f6ff' : '#4a5c78';
            // Stepped plinth base
            this.polygon([[-50, 0], [-44, -14], [44, -14], [50, 0]], '#1f2838', '#0b0f18', 2);
            // Carved stone pillars & capital cornices
            this.polygon([[-42, -14], [-38, -148], [-18, -148], [-20, -14]], '#2b364a', '#0b0f18', 2);
            this.polygon([[20, -14], [18, -148], [38, -148], [42, -14]], '#2b364a', '#0b0f18', 2);
            // Runic stone lintel arch & keystone crest
            this.polygon([[-52, -144], [-46, -166], [0, -180], [46, -166], [52, -144]], '#36435a', '#0b0f18', 2.5);
            this.polygon([[-12, -168], [0, -190], [12, -168], [0, -152]], '#475569', gCol, 2);
            // Etched glowing pillar runes
            c.strokeStyle = gCol; c.lineWidth = 2;
            [-30, 30].forEach((px) => {
                c.beginPath(); c.moveTo(px, -42); c.lineTo(px, -118); c.moveTo(px - 4, -64); c.lineTo(px + 4, -64); c.moveTo(px - 4, -92); c.lineTo(px + 4, -92); c.stroke();
            });
            if (this.gateOpen) {
                const vortex = c.createRadialGradient(0, -82, 4, 0, -82, 52);
                vortex.addColorStop(0, '#fff'); vortex.addColorStop(0.4, '#38f6ff'); vortex.addColorStop(0.75, 'rgba(180,60,255,0.45)'); vortex.addColorStop(1, 'rgba(180,60,255,0)');
                c.fillStyle = vortex; c.beginPath(); c.ellipse(0, -82, 24, 62, 0, 0, Math.PI * 2); c.fill();
                if (Math.floor(this.time * 4) % 2 === 0) {
                    c.fillStyle = '#ffe873'; c.font = 'bold 20px system-ui'; c.textAlign = 'center';
                    c.fillText('GO →', 0, -202);
                }
            }
            c.restore();
        }
    }
    drawAtmosphere(chapter) {
        if (this.reducedMotion) return;
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            for (let i = 0; i < 16; i++) {
                const x = ((i * 77 + this.time * (14 + i % 5) - this.camera * 0.5) % (W + 30) + W + 30) % (W + 30) - 15;
                const y = 70 + ((i * 49 + this.time * (11 + i % 4)) % 330);
                c.globalAlpha = 0.45 + Math.sin(this.time * 3 + i) * 0.25;
                c.fillStyle = i % 3 === 0 ? '#78fff2' : '#ffe88b';
                c.beginPath(); c.arc(x, y, 2.2 + (i % 2), 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1;
        } else if (chapter.kind === 'ruins') {
            for (let i = 0; i < 20; i++) {
                const x = ((i * 61 + this.time * (10 + i % 4) - this.camera * 0.25) % (W + 20) + W + 20) % (W + 20);
                const y = 90 + ((i * 71 + this.time * 7) % 330);
                c.globalAlpha = 0.22 + (Math.sin(this.time * 2.5 + i) + 1) * 0.14;
                c.fillStyle = '#ffe4a8'; c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1;
        } else {
            // Driving slanted rain + ember sparks
            c.strokeStyle = 'rgba(170,225,255,0.28)'; c.lineWidth = 1.4;
            for (let i = 0; i < 36; i++) {
                const x = ((i * 43 - this.time * 210 - this.camera * 0.18) % (W + 40) + W + 40) % (W + 40);
                const y = (i * 59 + this.time * 520) % GROUND_Y;
                c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 18); c.stroke();
            }
        }
        // Lightning bolt overlay!
        if (this.lightningBolt) {
            c.save();
            c.strokeStyle = '#ffffff';
            c.shadowColor = '#38f6ff'; c.shadowBlur = 22;
            c.lineWidth = 4;
            c.globalAlpha = clamp(this.lightningBolt.life / 0.24, 0, 1);
            c.beginPath();
            this.lightningBolt.pts.forEach(([lx, ly], idx) => idx === 0 ? c.moveTo(lx, ly) : c.lineTo(lx, ly));
            c.stroke();
            c.restore();
        }
        if (this.lightningFlash > 0) {
            c.fillStyle = 'rgba(190,248,255,' + (this.lightningFlash * 0.28).toFixed(3) + ')';
            c.fillRect(0, 0, W, H);
        }
    }
    drawPickup(item) {
        if (item.got) return;
        const c = this.ctx, x = item.x - this.camera, y = item.y + Math.sin(this.time * 3.4 + item.bob) * 8;
        c.save(); c.translate(x, y); c.rotate(this.time * 1.6);
        c.shadowColor = '#ffe873'; c.shadowBlur = 18;
        this.polygon([[0,-16],[12,-4],[9,12],[0,17],[-9,12],[-12,-4]], '#ffe873', '#fffbe0', 2);
        c.shadowBlur = 0;
        this.polygon([[-3,-9],[4,-5],[0,8],[-5,0]], 'rgba(255,255,255,0.72)');
        c.restore();
    }
    drawHeartDrop(hd) {
        const c = this.ctx, x = hd.x - this.camera, y = hd.y + Math.sin(this.time * 5.2 + hd.bob) * 5;
        if (x < -40 || x > W + 40) return;
        c.save(); c.translate(x, y);
        const pulse = 1 + Math.sin(this.time * 9) * 0.14;
        const g = c.createRadialGradient(0, 0, 2, 0, 0, 22 * pulse);
        g.addColorStop(0, 'rgba(255,130,175,0.95)'); g.addColorStop(0.55, 'rgba(255,77,130,0.45)'); g.addColorStop(1, 'rgba(255,77,130,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, 22 * pulse, 0, Math.PI * 2); c.fill();
        c.scale(pulse, pulse);
        c.fillStyle = '#ff4d7d'; c.strokeStyle = '#fff'; c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, 9);
        c.bezierCurveTo(-13, 1, -13, -11, -5, -11);
        c.bezierCurveTo(-1, -11, 0, -7, 0, -6);
        c.bezierCurveTo(0, -7, 1, -11, 5, -11);
        c.bezierCurveTo(13, -11, 13, 1, 0, 9);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.75)';
        c.beginPath(); c.arc(-4.5, -5.5, 2.1, 0, Math.PI * 2); c.fill();
        c.restore();
    }
    drawSpiritOrb(orb) {
        const c = this.ctx, x = orb.x - this.camera, y = orb.y + Math.sin(this.time * 5 + orb.bob) * 5;
        if (x < -40 || x > W + 40) return;
        c.save(); c.translate(x, y);
        const pulse = 1 + Math.sin(this.time * 10) * 0.14;
        const g = c.createRadialGradient(0, 0, 2, 0, 0, 22 * pulse);
        g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff4dd2'); g.addColorStop(0.75, '#38f6ff'); g.addColorStop(1, 'rgba(56,246,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, 22 * pulse, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ffe873'; c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, 12 * pulse, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#fff'; c.font = 'bold 9px system-ui'; c.textAlign = 'center';
        c.fillText('ORB', 0, -18);
        c.restore();
    }
    drawWireframeSphere(x, y, r, color) {
        // Signature cyan wireframe energy ball straight from the banner!
        const c = this.ctx;
        c.save(); c.translate(x, y);
        c.shadowColor = color; c.shadowBlur = 22;
        const g = c.createRadialGradient(-r * 0.25, -r * 0.25, 1, 0, 0, r * 1.4);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, color); g.addColorStop(1, 'rgba(56,246,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e6ffff'; c.lineWidth = 2.2;
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.4;
        const rot = this.time * 9;
        c.beginPath(); c.ellipse(0, 0, r, r * Math.abs(Math.cos(rot)), 0, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.ellipse(0, 0, r * Math.abs(Math.sin(rot * 0.9)), r, 0, 0, Math.PI * 2); c.stroke();
        c.restore();
    }
    drawProjectile(orb) {
        const c = this.ctx, x = orb.x - this.camera, y = orb.y;
        if (x < -40 || x > W + 40) return;
        c.save(); c.translate(x, y);
        c.shadowColor = orb.color; c.shadowBlur = 22;
        if (orb.type === 'wave') {
            c.strokeStyle = orb.color; c.lineWidth = 8;
            c.beginPath(); c.ellipse(0, 0, 26, 17 + Math.sin(this.time * 18) * 4, 0, Math.PI, Math.PI * 2); c.stroke();
            c.fillStyle = 'rgba(130,242,255,0.5)';
            c.beginPath(); c.ellipse(0, 0, 16, 10, 0, Math.PI, Math.PI * 2); c.fill();
        } else {
            this.drawWireframeSphere(0, 0, orb.radius, orb.color);
        }
        c.restore();
    }
    drawEnemy(enemy) {
        if (!enemy.alive) return;
        const c = this.ctx, x = enemy.x - this.camera;
        if (x < -120 || x > W + 120) return;
        const hover = enemy.type === 'bat' ? Math.sin(enemy.t * 6) * 14 : 0;
        const y = enemy.type === 'bat' ? 356 + hover : GROUND_Y - 14;
        c.save(); c.translate(x, y);
        if (enemy.dying > 0) {
            c.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8);
            c.globalAlpha = 0.55 + Math.sin(this.time * 40) * 0.4;
        }
        const hitTint = enemy.flashRed > 0;
        if (enemy.boss) {
            const pulse = 0.85 + Math.sin(enemy.t * 5) * 0.12;
            const enraged = enemy.hp <= Math.ceil(enemy.max * 0.5);
            const colors = enemy.type === 'bramblebyte'
                ? ['#3e8f58', '#a8f078', '#e6ffba']
                : enemy.type === 'echo-sentinel'
                    ? ['#9e6e42', '#ffd68a', '#fff0be']
                    : ['#494ea8', '#8ad6ff', '#d4f7ff'];
            c.fillStyle = 'rgba(0,0,0,0.42)';
            c.beginPath(); c.ellipse(0, 12, 72, 13, 0, 0, Math.PI * 2); c.fill();
            if (enemy.phase === 'tell') {
                c.strokeStyle = enraged ? '#ff4d6d' : '#ffe873';
                c.lineWidth = 5;
                c.globalAlpha = 0.55 + Math.sin(enemy.t * 20) * 0.35;
                c.beginPath(); c.ellipse(0, 10, 86 + Math.sin(enemy.t * 14) * 8, 19, 0, 0, Math.PI * 2); c.stroke();
                c.globalAlpha = 1;
            }
            if (enemy.vulnerable) {
                c.strokeStyle = '#fff394'; c.lineWidth = 5;
                c.shadowColor = '#ffe873'; c.shadowBlur = 18;
                c.beginPath(); c.ellipse(0, -56, 70 * pulse, 90 * pulse, 0, 0, Math.PI * 2); c.stroke();
                c.shadowBlur = 0;
            }
            if (enemy.type === 'bramblebyte') {
                // Towering Gnarled Ancient Forest Treant-Beast Guardian!
                const armSwing = Math.sin(enemy.t * (enemy.phase === 'tell' ? 14 : 3.2)) * 9;
                const bDark = hitTint ? '#a81d3d' : '#1e3024';
                const bMid  = hitTint ? '#ff4d6d' : '#355c3f';
                const bLite = hitTint ? '#ff99aa' : '#63b862';
                // Heavy rooted trunk legs
                this.polygon([[-36, 12], [-42, -18], [-16, -24], [-10, 12]], bDark, '#0c1610', 3);
                this.polygon([[10, 12], [16, -24], [42, -18], [36, 12]], bDark, '#0c1610', 3);
                // Muscular gnarled clawed vine arms
                this.polygon([[-42, -74], [-74, -52 + armSwing], [-84, -10 + armSwing], [-64, 4 + armSwing], [-56, -26 + armSwing], [-34, -46]], bMid, '#0c1610', 3);
                this.polygon([[42, -74], [74, -52 - armSwing], [84, -10 - armSwing], [64, 4 - armSwing], [56, -26 - armSwing], [34, -46]], bMid, '#0c1610', 3);
                // Claws
                [-1, 1].forEach((s) => {
                    const dy = s < 0 ? armSwing : -armSwing;
                    for (let k = -1; k <= 1; k++) {
                        this.polygon([[s * (68 + k * 7), -2 + dy], [s * (74 + k * 8), 14 + dy], [s * (62 + k * 7), 2 + dy]], '#c8ff8c', '#0c1610', 1.5);
                    }
                });
                // Craggy angular broad-shouldered torso & mossy cowl
                this.polygon([[-48, -82], [-34, -108], [0, -116], [34, -108], [48, -82], [38, -22], [0, -8], [-38, -22]], bMid, '#0c1610', 3.5);
                this.polygon([[-52, -78], [-32, -106], [0, -96], [32, -106], [52, -78], [26, -68], [0, -76], [-26, -68]], bLite, '#0c1610', 2);
                // Sweeping curved wooden stag-horns!
                [-1, 1].forEach((s) => {
                    this.polygon([[s * 22, -104], [s * 54, -138], [s * 42, -112], [s * 62, -124], [s * 34, -96]], '#263b29', '#0c1610', 2.5);
                });
                // Glowing fierce slanted eyes under bark brow
                c.fillStyle = '#0d1a13'; c.fillRect(-30, -84, 60, 20);
                c.fillStyle = enraged ? '#ff4d6d' : '#b8ff75';
                this.polygon([[-24, -79], [-6, -72], [-22, -68]], enraged ? '#ff4d6d' : '#b8ff75');
                this.polygon([[24, -79], [6, -72], [22, -68]], enraged ? '#ff4d6d' : '#b8ff75');
                // Split ribcage revealing blazing cyan-gold core!
                if (enemy.vulnerable || enemy.phase === 'tell') {
                    this.polygon([[-22, -52], [0, -58], [22, -52], [18, -22], [0, -16], [-18, -22]], '#0c1f24', '#ffe873', 2.5);
                    c.shadowColor = '#38f6ff'; c.shadowBlur = 24;
                    c.fillStyle = '#38f6ff'; c.beginPath(); c.arc(0, -37, 13 * pulse, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -37, 6, 0, Math.PI * 2); c.fill();
                    c.shadowBlur = 0;
                } else {
                    // Closed armored thorn plates
                    c.strokeStyle = '#92f088'; c.lineWidth = 4;
                    c.beginPath(); c.moveTo(-24, -50); c.lineTo(0, -36); c.lineTo(24, -50); c.moveTo(-22, -28); c.lineTo(0, -36); c.lineTo(22, -28); c.stroke();
                }
            } else if (enemy.type === 'echo-sentinel') {
                // Regal Sandstone & Brass Pharaoh-Golem Titan!
                const bob = Math.sin(enemy.t * 3.2) * 5;
                c.translate(0, bob);
                // Orbiting hieroglyph stone monolith shields
                [-1, 1].forEach((side) => {
                    const mx = side * (78 + Math.sin(enemy.t * 3.2 + side) * 6);
                    this.polygon([[mx - 11, -86], [mx + 11, -86], [mx + 14, -22], [mx - 14, -22]], '#b88b5a', '#2b1c12', 2.5);
                    c.fillStyle = '#38f6ff'; c.fillRect(mx - 3, -72, 6, 36);
                });
                // Floating stone gauntlets
                [-1, 1].forEach((s) => {
                    const gy = -34 + Math.sin(enemy.t * 4.5 + s) * 6;
                    this.polygon([[s * 42, gy - 16], [s * 68, gy - 8], [s * 64, gy + 18], [s * 40, gy + 14]], '#8c6239', '#2b1c12', 2.5);
                    c.fillStyle = '#ffd68a'; c.fillRect(s * 48 - (s < 0 ? 12 : 0), gy - 6, 12, 8);
                });
                // Golden striped Nemes headdress & broad winged brass pauldrons
                this.polygon([[-62, -96], [-44, -124], [0, -138], [44, -124], [62, -96], [44, -54], [-44, -54]], hitTint ? '#ff4d6d' : '#1e3c5c', '#211810', 3);
                [-40, -24, -8, 8, 24, 40].forEach((sx) => {
                    c.strokeStyle = '#ffd68a'; c.lineWidth = 4;
                    c.beginPath(); c.moveTo(sx * 0.7, -128); c.lineTo(sx * 1.15, -72); c.stroke();
                });
                // Sculpted jackal-pharaoh torso & collar
                this.polygon([[-46, -64], [0, -82], [46, -64], [38, -12], [0, 8], [-38, -12]], hitTint ? '#ff6464' : '#c99b63', '#2b1c12', 3);
                this.polygon([[-44, -64], [0, -48], [44, -64], [30, -52], [0, -40], [-30, -52]], '#1e788a', '#ffd68a', 2);
                // Masked face & fierce glowing cyan eyes
                this.polygon([[-22, -104], [22, -104], [16, -68], [0, -60], [-16, -68]], hitTint ? '#ff99aa' : '#e6be82', '#2b1c12', 2.5);
                c.fillStyle = enraged ? '#ff4d6d' : '#38f6ff';
                this.polygon([[-17, -92], [-4, -86], [-15, -83]], enraged ? '#ff4d6d' : '#38f6ff');
                this.polygon([[17, -92], [4, -86], [15, -83]], enraged ? '#ff4d6d' : '#38f6ff');
                // Solar diamond core!
                c.shadowColor = enemy.vulnerable ? '#ffe873' : '#38f6ff'; c.shadowBlur = enemy.vulnerable ? 24 : 12;
                this.polygon([[0, -40], [16, -24], [0, -8], [-16, -24]], enemy.vulnerable ? '#fff8b0' : '#38f6ff', '#2b1c12', 2);
                c.shadowBlur = 0;
            } else {
                // Static Warden — Colossal Armored Storm-Knight Titan!
                const bob = Math.sin(enemy.t * 3.8) * 4;
                c.translate(0, bob);
                // Rotating arcane rune halo
                c.strokeStyle = enraged ? '#ff4dd2' : '#38f6ff'; c.lineWidth = 3.5;
                c.beginPath(); c.ellipse(0, -68, 76 * pulse, 92, enemy.t * 0.35, 0, Math.PI * 2); c.stroke();
                // Billowing tattered royal-violet cape
                const wave = Math.sin(enemy.t * 7) * 12;
                this.polygon([[-42, -96], [-86, -4 + wave], [-52, 8], [-22, -12]], '#1e103d', '#0b081a', 2);
                this.polygon([[42, -96], [86, -4 - wave], [52, 8], [22, -12]], '#1e103d', '#0b081a', 2);
                // Ornate towering Storm Greatsword held at flank
                this.polygon([[66, -142], [76, -128], [62, -26], [54, -26]], '#c8f3ff', '#1b2c68', 2);
                this.polygon([[44, -26], [76, -26], [72, -18], [48, -18]], '#f0b954', '#0b081a', 2);
                c.fillStyle = '#38f6ff'; c.fillRect(58, -18, 5, 24);
                // Broad spiked steel pauldrons & Gothic breastplate
                this.polygon([[-66, -98], [-44, -112], [-22, -92], [-42, -64]], hitTint ? '#ff4d6d' : '#394682', '#0b0e20', 3);
                this.polygon([[66, -98], [44, -112], [22, -92], [42, -64]], hitTint ? '#ff4d6d' : '#394682', '#0b0e20', 3);
                this.polygon([[-40, -96], [40, -96], [30, -24], [0, 8], [-30, -24]], hitTint ? '#ff4d6d' : '#2a3263', '#0b0e20', 3.5);
                // Armored chest plate chevrons
                c.strokeStyle = '#7edfff'; c.lineWidth = 2.5;
                c.beginPath(); c.moveTo(-26, -72); c.lineTo(0, -54); c.lineTo(26, -72); c.moveTo(-20, -48); c.lineTo(0, -32); c.lineTo(20, -48); c.stroke();
                // Horned crowned Great-Helm with glowing T-visor glare!
                this.polygon([[-22, -96], [-20, -132], [0, -142], [20, -132], [22, -96], [0, -86]], hitTint ? '#ff6464' : '#4a5aa3', '#0b0e20', 3);
                this.polygon([[-20, -124], [-42, -152], [-12, -134]], '#b9d0ff', '#0b0e20', 2);
                this.polygon([[20, -124], [42, -152], [12, -134]], '#b9d0ff', '#0b0e20', 2);
                c.fillStyle = '#090c1a'; c.fillRect(-14, -116, 28, 12);
                c.fillStyle = enraged ? '#ff4d6d' : '#38f6ff';
                c.shadowColor = c.fillStyle; c.shadowBlur = 14;
                c.fillRect(-12, -112, 9, 4); c.fillRect(3, -112, 9, 4);
                c.shadowBlur = 0;
                // Exposed storm core crystal
                c.fillStyle = enemy.vulnerable ? '#fff6a6' : '#38f6ff';
                c.shadowColor = enemy.vulnerable ? '#ffe873' : '#38f6ff'; c.shadowBlur = enemy.vulnerable ? 24 : 12;
                c.beginPath(); c.arc(0, -24, 11 * pulse, 0, Math.PI * 2); c.fill();
                c.shadowBlur = 0;
            }
            if (enemy.phase === 'tell') {
                c.textAlign = 'center'; c.font = 'bold 28px system-ui';
                c.fillStyle = '#ffe873'; c.strokeStyle = '#000'; c.lineWidth = 4;
                c.strokeText('!', 0, -148); c.fillText('!', 0, -148);
            }
            c.restore();
            return;
        }

        // Upgraded Genesis Arcade Enemies!
        if (enemy.type === 'bat') {
            const flap = Math.sin(enemy.t * 15) * 14;
            // Scalloped gargoyle-bat leather wings!
            [-1, 1].forEach((s) => {
                c.fillStyle = hitTint ? '#ff4d6d' : '#2b1c4a'; c.strokeStyle = '#0d071c'; c.lineWidth = 2;
                c.beginPath();
                c.moveTo(s * 8, -4);
                c.quadraticCurveTo(s * 28, -28 - flap, s * 50, -14 - flap);
                c.quadraticCurveTo(s * 38, 0 - flap * 0.4, s * 32, 10 - flap * 0.3);
                c.quadraticCurveTo(s * 22, 0, s * 16, 12);
                c.quadraticCurveTo(s * 10, 4, s * 6, 8);
                c.closePath(); c.fill(); c.stroke();
            });
            c.fillStyle = hitTint ? '#ff99aa' : '#583478'; c.strokeStyle = '#0d071c'; c.lineWidth = 2;
            c.beginPath(); c.ellipse(0, 0, 16, 18, 0, 0, Math.PI * 2); c.fill(); c.stroke();
            this.polygon([[-12, -12], [-18, -32], [-3, -16]], '#3f2259', '#0d071c', 1.8);
            this.polygon([[12, -12], [18, -32], [3, -16]], '#3f2259', '#0d071c', 1.8);
            c.fillStyle = '#ff4d6d';
            this.polygon([[-10, -5], [-2, -2], [-9, 1]], '#ff4d6d');
            this.polygon([[10, -5], [2, -2], [9, 1]], '#ff4d6d');
            c.fillStyle = '#fff'; this.polygon([[-4, 6], [-2, 11], [0, 6]], '#fff'); this.polygon([[4, 6], [2, 11], [0, 6]], '#fff');
        } else if (enemy.type === 'wolf') {
            // Classic Altered Beast Spectral Cyber-Wolf Runner!
            c.scale(-(enemy.dir || -1), 1);
            const run = Math.sin(enemy.t * 17) * 9;
            c.fillStyle = 'rgba(0,0,0,0.34)'; c.beginPath(); c.ellipse(0, 12, 34, 6, 0, 0, Math.PI * 2); c.fill();
            // Bushy spiked tail
            this.polygon([[-26, -22], [-48, -32], [-42, -18], [-24, -14]], '#341e58', '#120826', 2);
            // Muscular bent running legs
            this.polygon([[-22, -10], [-30 - run, 12], [-22 - run, 12], [-14, -8]], '#2e1a4f', '#120826', 2);
            this.polygon([[14, -10], [22 + run, 12], [30 + run, 12], [22, -10]], '#2e1a4f', '#120826', 2);
            // Arched wolf body & jagged cyan hackles
            this.polygon([[-28, -14], [-22, -30], [18, -32], [26, -12], [8, -8], [-18, -8]], hitTint ? '#ff4d6d' : '#4a2b78', '#120826', 2.2);
            c.strokeStyle = '#38f6ff'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(-20, -28); c.lineTo(-10, -37); c.lineTo(-2, -30); c.lineTo(8, -39); c.lineTo(16, -30); c.stroke();
            // Snarling jaw & ears
            this.polygon([[16, -30], [44, -20], [36, -12], [26, -14], [38, -8], [18, -10]], hitTint ? '#ff99aa' : '#6540a0', '#120826', 2);
            this.polygon([[18, -28], [13, -44], [27, -30]], '#341e58', '#120826', 2);
            c.fillStyle = '#ffe873'; this.polygon([[24, -24], [32, -21], [25, -18]], '#ffe873');
        } else if (enemy.type === 'boar') {
            // Heavy Armored Cyber-Boar Brute!
            c.scale(-(enemy.dir || -1), 1);
            const stomp = Math.abs(Math.sin(enemy.t * 9)) * 3;
            c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 12, 38, 7, 0, 0, Math.PI * 2); c.fill();
            this.polygon([[-22, -8], [-24, 12], [-14, 12], [-12, -8]], '#262033', '#0e0b18', 2);
            this.polygon([[12, -8], [14, 12], [24, 12], [22, -8]], '#262033', '#0e0b18', 2);
            this.polygon([[-34, -12], [-28, -42 - stomp], [12, -46 - stomp], [34, -24], [30, -8], [-20, -6]], hitTint ? '#ff4d6d' : '#3a324d', '#0e0b18', 2.6);
            this.polygon([[-20, -34], [8, -42 - stomp], [18, -24], [-14, -22]], '#52446e', '#ff4dd2', 1.8);
            this.polygon([[26, -16], [50, -32], [42, -8], [26, -10]], '#ffe8a8', '#14101a', 2);
            c.fillStyle = '#ff4d6d'; this.polygon([[18, -30], [28, -26], [20, -22]], '#ff4d6d');
        } else {
            // Fierce Moss-Barked Thorn Imp!
            const bob = Math.abs(Math.sin(enemy.t * 4.5)) * 4;
            c.fillStyle = 'rgba(0,0,0,0.34)'; c.beginPath(); c.ellipse(0, 12, 26, 6, 0, 0, Math.PI * 2); c.fill();
            this.polygon([[-14, -4 - bob], [-16, 12], [-6, 12], [-6, -4 - bob]], '#1c3b2c', '#0d2218', 2);
            this.polygon([[6, -4 - bob], [6, 12], [16, 12], [14, -4 - bob]], '#1c3b2c', '#0d2218', 2);
            this.polygon([[-22, -16 - bob], [-26, -34 - bob], [-10, -42 - bob], [10, -42 - bob], [26, -34 - bob], [22, -16 - bob], [0, -4 - bob]], hitTint ? '#ff4d6d' : '#2f6e52', '#0d2218', 2.4);
            this.polygon([[-18, -36 - bob], [-28, -56 - bob], [-8, -42 - bob]], '#72e685', '#0d2218', 2);
            this.polygon([[18, -36 - bob], [28, -56 - bob], [8, -42 - bob]], '#72e685', '#0d2218', 2);
            c.fillStyle = '#ffe873';
            this.polygon([[-15, -28 - bob], [-4, -24 - bob], [-13, -20 - bob]], '#ffe873');
            this.polygon([[15, -28 - bob], [4, -24 - bob], [13, -20 - bob]], '#ffe873');
            this.polygon([[-8, -14 - bob], [0, -9 - bob], [8, -14 - bob]], '#d4ffd8', '#0d2218', 1.4);
        }
        // Compact segmented enemy HP pips
        for (let i = 0; i < enemy.max; i++) {
            c.fillStyle = i < enemy.hp ? '#ff5c8a' : 'rgba(15,12,25,0.65)';
            c.fillRect(-enemy.max * 6 + i * 12, -56, 9, 4);
        }
        c.restore();
    }

    drawBannerBostonTerrier(c, form, t, state) {
        // Hand-crafted athletic Cyber Boston Terrier modeled directly after the banner image!
        const moving = state.moving;
        const airborne = state.airborne;
        const attacking = state.attacking;
        const isBeast = form === 2;
        const stride = moving && !airborne ? Math.sin(t * 21) : 0;
        const sc = FORMS[form].scale;
        c.scale(sc, sc);

        const rimGlow = isBeast ? '#ffe873' : '#38f6ff';
        const circuitPink = isBeast ? '#ff2ec4' : '#ff4dd2';
        if (state.powered || form >= 1) {
            c.save();
            c.globalAlpha = 0.22 + Math.sin(t * 14) * 0.08;
            const aura = c.createRadialGradient(4, -44, 6, 4, -44, 64);
            aura.addColorStop(0, rimGlow); aura.addColorStop(1, 'rgba(56,246,255,0)');
            c.fillStyle = aura;
            c.beginPath(); c.ellipse(4, -44, 64, 48, 0, 0, Math.PI * 2); c.fill();
            c.restore();
        }

        if (isBeast) {
            // Form 2: Heroic muscular V-taper Altered Beast CYBER WERE-TERRIER TITAN!
            const punch = attacking ? 14 : 0;
            const breathe = Math.sin(t * 8) * 2;
            const sway = Math.sin(t * 10) * 6;
            // Flowing jagged cyan-magenta energy aura flames behind shoulders
            c.save();
            c.globalAlpha = 0.55;
            c.fillStyle = '#38f6ff';
            c.beginPath();
            c.moveTo(-22, -82 + breathe);
            c.quadraticCurveTo(-50, -86 + sway, -62, -68 + sway * 0.8);
            c.quadraticCurveTo(-42, -64 + sway * 0.4, -22, -60);
            c.closePath(); c.fill();
            c.fillStyle = '#ff2ec4';
            c.beginPath();
            c.moveTo(-20, -68 + breathe);
            c.quadraticCurveTo(-46, -64 - sway * 0.5, -54, -44 - sway * 0.3);
            c.quadraticCurveTo(-34, -46, -18, -48);
            c.closePath(); c.fill();
            c.restore();

            // Muscular tapered black legs with bent knees & crisp white socks
            const drawBeastLeg = (ox, swing, far) => {
                const kx = ox + swing * 6, fx = ox + swing * 12;
                c.fillStyle = far ? '#0d111a' : '#181e2c'; c.strokeStyle = '#070a12'; c.lineWidth = 2.2;
                c.beginPath();
                c.moveTo(ox - 10, -38);
                c.quadraticCurveTo(ox - 14 + swing * 3, -24, kx - 7, -14);
                c.lineTo(fx - 6, -4); c.lineTo(fx + 10, -4);
                c.quadraticCurveTo(kx + 9, -18, ox + 11, -38);
                c.closePath(); c.fill(); c.stroke();
                // White lower sock & muscular paw
                c.fillStyle = far ? '#c7d0dc' : '#f8f6f0';
                c.beginPath(); c.ellipse(fx + 4, -3.5, 11, 5.2, 0, 0, Math.PI * 2); c.fill(); c.stroke();
            };
            drawBeastLeg(-14, -stride, true);
            drawBeastLeg(10, stride, false);

            // Tiny stubby bob tail
            c.fillStyle = '#181e2c'; c.strokeStyle = '#070a12'; c.lineWidth = 1.8;
            c.beginPath(); c.ellipse(-22, -38, 6.5, 5, -0.3, 0, Math.PI * 2); c.fill(); c.stroke();

            // Sculpted Heroic V-Taper Muscular Torso (broad deltoids/pecs, tapered waist!)
            c.fillStyle = '#141a26'; c.strokeStyle = '#070a12'; c.lineWidth = 2.4;
            c.beginPath();
            c.moveTo(-20, -34);
            c.quadraticCurveTo(-24, -56, -34, -76 + breathe);
            c.quadraticCurveTo(-26, -90 + breathe, 0, -90 + breathe);
            c.quadraticCurveTo(28, -90 + breathe, 32, -74 + breathe);
            c.quadraticCurveTo(24, -54, 16, -34);
            c.closePath(); c.fill(); c.stroke();
            // White tuxedo muscular pectoral bib!
            c.fillStyle = '#f8f6f0';
            c.beginPath();
            c.moveTo(0, -82 + breathe);
            c.quadraticCurveTo(22, -82 + breathe, 24, -64 + breathe);
            c.quadraticCurveTo(18, -42, 8, -36);
            c.quadraticCurveTo(-2, -46, 0, -82 + breathe);
            c.closePath(); c.fill();
            // Subtle cyan rim highlight along back shoulder
            c.strokeStyle = 'rgba(255,232,115,0.75)'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(-32, -76 + breathe); c.quadraticCurveTo(-22, -88 + breathe, -4, -88 + breathe); c.stroke();

            // Blazing PCB cyber veins across flank & shoulder
            c.strokeStyle = circuitPink; c.lineWidth = 2.6; c.shadowColor = circuitPink; c.shadowBlur = 12;
            c.beginPath(); c.moveTo(-26, -72 + breathe); c.lineTo(-10, -68 + breathe); c.lineTo(-10, -56 + breathe); c.lineTo(0, -52 + breathe); c.stroke();
            c.strokeStyle = '#38f6ff'; c.lineWidth = 2; c.shadowColor = '#38f6ff';
            c.beginPath(); c.moveTo(-20, -56 + breathe); c.lineTo(-12, -56 + breathe); c.lineTo(-12, -42); c.lineTo(2, -42); c.stroke();
            c.shadowBlur = 0;

            // Muscular armored back & front arms + curved glowing plasma claws!
            c.fillStyle = '#181e2c'; c.strokeStyle = '#070a12'; c.lineWidth = 2;
            c.beginPath();
            c.moveTo(-28, -78 + breathe);
            c.quadraticCurveTo(-40, -64 + breathe, -32, -46 + breathe);
            c.lineTo(-20, -48 + breathe);
            c.quadraticCurveTo(-24, -64 + breathe, -16, -76 + breathe);
            c.closePath(); c.fill(); c.stroke();
            // Front muscular bent-elbow white-forearm power-claw strike!
            c.fillStyle = '#f8f6f0'; c.strokeStyle = '#070a12'; c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(8, -76 + breathe);
            c.quadraticCurveTo(22, -78 + breathe, 30, -64 + breathe);
            c.lineTo(44 + punch, -68 + breathe);
            c.quadraticCurveTo(47 + punch, -58 + breathe, 38 + punch, -54 + breathe);
            c.quadraticCurveTo(26, -50 + breathe, 18, -58 + breathe);
            c.quadraticCurveTo(8, -60 + breathe, 4, -64 + breathe);
            c.closePath(); c.fill(); c.stroke();
            // Black shoulder deltoid cap
            c.fillStyle = '#181e2c'; c.beginPath(); c.ellipse(10, -72 + breathe, 11, 10, 0.2, 0, Math.PI * 2); c.fill(); c.stroke();
            // Curved glowing energy claws
            for (let k = -1; k <= 1; k++) {
                this.polygon([[42 + punch, -64 + breathe + k * 4.5], [58 + punch, -68 + breathe + k * 7.5], [46 + punch, -60 + breathe + k * 4.5]], '#ffe873', '#ff2ec4', 1);
            }

            // Segmented glowing cyber collar & magenta chest core
            c.strokeStyle = '#08687a'; c.lineWidth = 8.5; c.lineCap = 'round';
            c.beginPath(); c.arc(4, -79 + breathe, 18, 0.15, 2.75); c.stroke();
            c.strokeStyle = '#3ef6ff'; c.lineWidth = 4;
            c.beginPath(); c.arc(4, -79 + breathe, 18, 0.15, 2.75); c.stroke();
            c.fillStyle = '#ff4dd2'; c.shadowColor = '#ff4dd2'; c.shadowBlur = 14;
            c.beginPath(); c.arc(17, -69 + breathe, 5.5, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;

            this.drawBostonHead(c, 8, -101 + breathe, 1.06, t, state, true);
            return;
        }

        // Forms 0 & 1: Sleek sculpted muscular Boston Terrier bounding leap matching screenshot #2!
        // Canvas 2D (+Y down): positive angle swings legs BACK (-X), negative angle swings legs FORWARD (+X)!
        const stretch = airborne ? 1.0 : moving ? stride : 0;
        const backSwing = airborne ? 0.88 : stretch * 0.56;
        const frontSwing = airborne ? -0.94 : -stretch * 0.56;

        // Anatomically sculpted muscular tapered legs (no bent pipe sticks!)
        const drawMuscularLeg = (hipX, hipY, swing, isFront, far) => {
            const darkCol = far ? '#0d121c' : '#181f2e';
            const sockCol = far ? '#cbd3df' : '#f8f6f0';
            const clawReach = isFront && state.attackKind === 'claw' && attacking ? 14 : 0;
            c.save();
            c.translate(hipX, hipY);
            c.rotate(swing);
            c.lineJoin = 'round'; c.lineCap = 'round';
            if (isFront) {
                // Muscular tapered shoulder -> graceful white forearm -> curved paw!
                c.fillStyle = darkCol; c.strokeStyle = '#070a12'; c.lineWidth = 2;
                c.beginPath();
                c.moveTo(-7, -4); c.quadraticCurveTo(9, -6, 10, 6);
                c.lineTo(10 + clawReach * 0.4, 14); c.lineTo(-4, 13);
                c.quadraticCurveTo(-8, 5, -7, -4); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = sockCol;
                c.beginPath();
                c.moveTo(-4, 11); c.lineTo(10 + clawReach * 0.4, 12);
                c.quadraticCurveTo(14 + clawReach, 22, 18 + clawReach, 28);
                c.quadraticCurveTo(14 + clawReach, 34, 6 + clawReach * 0.6, 31);
                c.quadraticCurveTo(1, 24, -4, 11); c.closePath(); c.fill(); c.stroke();
            } else {
                // Powerful curved Boston Terrier hind thigh/haunch -> tapered hock -> white sock paw!
                c.fillStyle = darkCol; c.strokeStyle = '#070a12'; c.lineWidth = 2;
                c.beginPath();
                c.moveTo(-11, -6); c.quadraticCurveTo(9, -9, 10, 6);
                c.quadraticCurveTo(6, 15, -6, 18); c.lineTo(-15, 16);
                c.quadraticCurveTo(-16, 4, -11, -6); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = sockCol;
                c.beginPath();
                c.moveTo(-13, 15); c.lineTo(-4, 16);
                c.quadraticCurveTo(-1, 25, 3, 29);
                c.quadraticCurveTo(4, 34, -5, 33);
                c.quadraticCurveTo(-12, 28, -13, 15); c.closePath(); c.fill(); c.stroke();
            }
            c.restore();
        };

        // Far legs behind torso
        drawMuscularLeg(-26, -32, backSwing + 0.14, false, true);
        drawMuscularLeg(14, -30, frontSwing + 0.16, true, true);

        // Adorable tiny stubby Boston Terrier screw/bob tail!
        c.fillStyle = '#181f2e'; c.strokeStyle = '#070a12'; c.lineWidth = 1.8;
        c.beginPath(); c.ellipse(-39, -43, 5.2, 4.2, -0.35, 0, Math.PI * 2); c.fill(); c.stroke();

        // Sleek compact athletic arched torso with dark ink outline & subtle cyan dorsal rim highlight!
        c.fillStyle = '#141a26'; c.strokeStyle = '#070a12'; c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(-38, -36);
        c.quadraticCurveTo(-18, -56, 8, -54);   // arched athletic spine
        c.quadraticCurveTo(30, -52, 34, -32);   // proud deep chest
        c.quadraticCurveTo(28, -14, 10, -16);   // muscular ribcage
        c.quadraticCurveTo(-16, -24, -35, -26); // sleek tucked flank/waist
        c.closePath(); c.fill(); c.stroke();

        // Crisp white Boston tuxedo belly & broad chest bib
        c.fillStyle = '#f8f6f0';
        c.beginPath();
        c.moveTo(10, -45);
        c.quadraticCurveTo(32, -46, 33, -30);
        c.quadraticCurveTo(27, -15, 9, -17);
        c.quadraticCurveTo(0, -24, 4, -38);
        c.closePath(); c.fill();

        // Soft glossy coat highlight + subtle cyan rim light matching banner!
        c.strokeStyle = 'rgba(72,246,255,0.58)'; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(-34, -40); c.quadraticCurveTo(-16, -54, 12, -52); c.stroke();

        // Signature banner PCB cyber circuit-trace matrix on black flank!
        const pulse = 0.68 + Math.sin(t * 10) * 0.32;
        c.strokeStyle = circuitPink; c.lineWidth = 2.3;
        c.shadowColor = circuitPink; c.shadowBlur = (form >= 1 ? 15 : 10) * pulse;
        c.beginPath();
        c.moveTo(-31, -40); c.lineTo(-17, -40); c.lineTo(-13, -46); c.lineTo(-3, -46);
        c.moveTo(-25, -34); c.lineTo(-13, -34); c.lineTo(-9, -40); c.lineTo(1, -40);
        c.moveTo(-20, -29); c.lineTo(-7, -29); c.lineTo(-4, -34);
        c.stroke();
        c.strokeStyle = '#38f6ff'; c.lineWidth = 1.7; c.shadowColor = '#38f6ff';
        c.beginPath();
        c.moveTo(-27, -45); c.lineTo(-19, -45); c.lineTo(-15, -36); c.lineTo(-3, -36);
        c.moveTo(-18, -31); c.lineTo(-10, -31); c.lineTo(-6, -25);
        c.stroke();
        c.fillStyle = '#ffffff';
        [[-3, -46], [1, -40], [-3, -36], [-17, -40]].forEach(([nx, ny]) => {
            c.beginPath(); c.arc(nx, ny, 1.5, 0, Math.PI * 2); c.fill();
        });
        c.shadowBlur = 0;

        // Near muscular legs overlapping flank smoothly
        drawMuscularLeg(-22, -31, backSwing - 0.08, false, false);
        drawMuscularLeg(18, -30, frontSwing - 0.14, true, false);

        // Sleek segmented glowing teal-cyan collar with pink chest core orb!
        c.strokeStyle = '#07596b'; c.lineWidth = 9.5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(14, -52); c.quadraticCurveTo(23, -38, 30, -28); c.stroke();
        c.strokeStyle = '#3ef6ff'; c.lineWidth = 4.6;
        c.shadowColor = '#3ef6ff'; c.shadowBlur = 9;
        c.beginPath(); c.moveTo(14, -52); c.quadraticCurveTo(23, -38, 30, -28); c.stroke();
        c.strokeStyle = '#063344'; c.lineWidth = 1.5; c.shadowBlur = 0;
        c.beginPath(); c.moveTo(15, -45); c.lineTo(24, -47); c.moveTo(20, -37); c.lineTo(29, -39); c.stroke();
        c.fillStyle = '#ff4dd2'; c.shadowColor = '#ff4dd2'; c.shadowBlur = 14;
        c.beginPath(); c.arc(30, -29, 5.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffe6fa'; c.beginPath(); c.arc(29, -30, 1.8, 0, Math.PI * 2); c.fill();
        c.shadowBlur = 0;

        // Iconic Banner Cyber Boston Terrier Head!
        this.drawBostonHead(c, 33, -58, 0.96, t, state, false);
    }

    drawBostonHead(c, hx, hy, s, t, state, angry) {
        c.save();
        c.translate(hx, hy);
        c.scale(s, s);
        const earTwitch = Math.sin(t * 5.2) * 0.035;

        // Sculpted softly curved upright bat ear helper (authentic Boston Terrier — no spiky triangles!)
        const drawEar = (tx, ty, rot, scx, far) => {
            c.save();
            c.translate(tx, ty); c.rotate(rot); c.scale(scx, 1);
            c.fillStyle = far ? '#0f141f' : '#161c28'; c.strokeStyle = '#070a12'; c.lineWidth = 2;
            c.beginPath();
            c.moveTo(-10, 4);
            c.quadraticCurveTo(-13, -18, -4, -34);
            c.quadraticCurveTo(0, -39, 4, -33);
            c.quadraticCurveTo(12, -16, 10, 4);
            c.closePath(); c.fill(); c.stroke();
            // Dusty rose-pink inner ear velvet fold
            c.fillStyle = far ? '#7d3852' : '#b25476';
            c.beginPath();
            c.moveTo(-6, 1);
            c.quadraticCurveTo(-8, -14, -2, -27);
            c.quadraticCurveTo(0, -30, 2, -26);
            c.quadraticCurveTo(6, -14, 5, 1);
            c.closePath(); c.fill();
            // Subtle cyan rim glint on ear edge
            c.strokeStyle = 'rgba(72,246,255,0.45)'; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(-10, -2); c.quadraticCurveTo(-12, -18, -3, -34); c.stroke();
            c.restore();
        };

        // Far bat ear behind cranium
        drawEar(11, -14, 0.24 + earTwitch, 0.88, true);

        // Compact domed muscular Boston Terrier skull
        c.fillStyle = '#141a26'; c.strokeStyle = '#070a12'; c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(0, 0, 21.5, 19.5, -0.05, 0, Math.PI * 2); c.fill(); c.stroke();
        // Subtle cyan sheen on skull crown
        c.strokeStyle = 'rgba(72,246,255,0.5)'; c.lineWidth = 1.8;
        c.beginPath(); c.arc(-2, -1, 19, Math.PI * 1.12, Math.PI * 1.72); c.stroke();

        // Near upright bat ear smoothly anchored into skull
        drawEar(-7, -14, -0.18 - earTwitch, 1.0, false);

        // Crisp white Boston Terrier blaze up forehead into broad muzzle & cheek ruff!
        c.fillStyle = '#f8f6f0';
        c.beginPath();
        c.moveTo(1, -18);
        c.quadraticCurveTo(10, -18, 12, -7);
        c.quadraticCurveTo(16, -2, 23, 2);
        c.quadraticCurveTo(27, 11, 17, 16);
        c.quadraticCurveTo(5, 19, -2, 12);
        c.quadraticCurveTo(1, 0, 1, -18);
        c.closePath(); c.fill();

        // Classic short square brachycephalic white muzzle & plump jowls
        c.fillStyle = '#ffffff'; c.strokeStyle = '#111622'; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(16.5, 6.5, 10.5, 8.8, 0.06, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = 'rgba(245,135,165,0.38)';
        c.beginPath(); c.ellipse(15.5, 8.5, 5, 3.2, 0, 0, Math.PI * 2); c.fill();

        // Glossy wet black Boston button nose
        c.fillStyle = '#070a10';
        c.beginPath(); c.ellipse(24, 2.5, 5.2, 3.8, -0.1, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.88)';
        c.beginPath(); c.arc(22.6, 1.3, 1.3, 0, Math.PI * 2); c.fill();

        // Mouth / fierce howl
        if (state.attacking && (state.attackKind === 'bark' || state.attackKind === 'howl')) {
            c.fillStyle = '#6e1d3b';
            c.beginPath(); c.ellipse(18, 11.5, 5.5, state.attackKind === 'howl' ? 7 : 4.5, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ff85b3'; c.beginPath(); c.ellipse(18, 14.5, 3.5, 2, 0, 0, Math.PI * 2); c.fill();
        } else {
            c.strokeStyle = '#141a26'; c.lineWidth = 1.5;
            c.beginPath(); c.moveTo(24.5, 6.5); c.quadraticCurveTo(21, 11.5, 13.5, 10); c.stroke();
        }

        // Large glossy dark expressive Boston Terrier eye with twin catchlights (blazing cyan in Beast Mode!)
        const blink = !angry && Math.sin(t * 1.7) > 0.992;
        if (angry) {
            c.shadowColor = '#38f6ff'; c.shadowBlur = 12;
            c.fillStyle = '#6af6ff';
            this.polygon([[0, -8], [13, -3], [1, -1]], '#6af6ff');
            c.fillStyle = '#fff'; c.beginPath(); c.arc(6.5, -4.5, 1.8, 0, Math.PI * 2); c.fill();
            c.shadowBlur = 0;
        } else if (blink) {
            c.strokeStyle = '#fff'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(1, -3); c.lineTo(11, -3); c.stroke();
        } else {
            c.fillStyle = '#f8f6f0';
            c.beginPath(); c.arc(6.8, -3.5, 7.0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#0d121c';
            c.beginPath(); c.arc(7.8, -3.5, 5.5, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fff';
            c.beginPath(); c.arc(6.2, -5.6, 2.0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(9.6, -1.8, 1.0, 0, Math.PI * 2); c.fill();
        }
        // Subtle far edge eye peaking past muzzle bridge (banner 3/4 view!)
        c.fillStyle = '#0d121c';
        c.beginPath(); c.ellipse(19.5, -4, 2.3, 4.0, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(19.2, -5.4, 0.95, 0, Math.PI * 2); c.fill();
        c.restore();
    }

    drawIggy() {
        const c = this.ctx, p = this.player, x = p.x - this.camera, y = p.y;
        // Expanding cyber shockwave rings from double-jump!
        this.jumpRings.forEach((r) => {
            const prog = 1 - r.life / r.max;
            c.save();
            c.globalAlpha = clamp((1 - prog) * 0.9, 0, 1);
            c.strokeStyle = prog < 0.45 ? '#38f6ff' : '#ff4dd2';
            c.lineWidth = 4 - prog * 2.5;
            c.shadowColor = c.strokeStyle; c.shadowBlur = 14;
            c.beginPath(); c.ellipse(r.x - this.camera, r.y, 18 + prog * 46, 6 + prog * 14, 0, 0, Math.PI * 2); c.stroke();
            c.restore();
        });
        // Ghost afterimages from Dash / Pounce / Double Jump!
        this.afterimages.forEach((a) => {
            c.save();
            c.globalAlpha = (a.life / a.max) * 0.36;
            c.translate(a.x - this.camera, a.y);
            c.scale(a.facing, 1);
            c.filter = 'hue-rotate(155deg) brightness(1.4)';
            this.drawBannerBostonTerrier(c, a.form, this.time, { moving: true, airborne: true, attacking: false, attackKind: 'bark', powered: true });
            c.restore();
        });
        if (p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0) return;

        const moving = !!(this.keys.arrowleft || this.keys.arrowright || this.keys.a || this.keys.d);
        const motionScale = this.reducedMotion ? 0.35 : 1;
        const bob = p.grounded ? Math.abs(Math.sin(this.time * 21)) * (moving ? 3.5 : 0) * motionScale : -8;
        const lean = p.attackKind === 'pounce' && p.pounce > 0 ? 0.14
            : !p.grounded ? clamp(p.vy / 2600, -0.22, 0.22)
                : moving ? 0.05 : 0;
        const sx = p.crouch ? 1.12 : 1, sy = p.crouch ? 0.78 : 1;

        c.save();
        c.translate(x, y);
        c.fillStyle = 'rgba(0,0,0,0.34)';
        c.beginPath(); c.ellipse(0, 6, 44 * FORMS[this.form].scale * (p.grounded ? 1 : clamp(1 - (430 - y) / 480, 0.45, 1)), 8, 0, 0, Math.PI * 2); c.fill();
        c.translate(0, bob);
        c.scale(p.facing * this.squash.x * sx, this.squash.y * sy);
        if (p.doubleJumpSpin > 0 && !this.reducedMotion) {
            const spinProg = 1 - p.doubleJumpSpin / 0.36;
            c.translate(0, -34);
            c.rotate(spinProg * Math.PI * 2);
            c.translate(0, 34);
        } else {
            c.rotate(lean);
        }

        // Speed lines behind bounding Boston Terrier matching banner energy!
        if ((moving || p.dash > 0 || p.pounce > 0) && !this.reducedMotion) {
            c.save();
            c.globalAlpha = p.dash > 0 ? 0.85 : 0.38;
            c.strokeStyle = '#38f6ff'; c.lineWidth = p.dash > 0 ? 3 : 2;
            for (let i = 0; i < (p.dash > 0 ? 5 : 3); i++) {
                const lx = -48 - ((this.time * 220 + i * 26) % 36);
                c.beginPath(); c.moveTo(lx, -18 - i * 11); c.lineTo(lx - 34, -18 - i * 11); c.stroke();
            }
            c.restore();
        }

        if (p.crouch) {
            // Subtle alert guard posture while crouching
            c.strokeStyle = 'rgba(56,246,255,0.4)'; c.lineWidth = 2;
        }
        this.drawBannerBostonTerrier(c, this.form, this.time, {
            moving,
            airborne: !p.grounded,
            attacking: p.attack > 0,
            attackKind: p.attackKind,
            powered: p.overdriveTime > 0
        });

        // Dramatic Attack VFX arcs!
        if (p.attack > 0) {
            const prog = 1 - p.attack / p.attackDuration;
            c.save();
            c.globalAlpha = clamp(1 - prog * 0.45, 0, 1);
            c.shadowColor = ATTACKS[p.attackKind].color;
            c.shadowBlur = 20;
            c.strokeStyle = ATTACKS[p.attackKind].color;
            if (p.attackKind === 'claw') {
                c.lineWidth = p.comboStep === 3 ? 8 : 5.5;
                for (let i = 0; i < 3; i++) {
                    c.beginPath();
                    c.moveTo(42 + i * 6, -68 + i * 6);
                    c.quadraticCurveTo(68 + prog * 26 + i * 6, -42 + i * 10, 56 + prog * 34 + i * 7, -14 + i * 9);
                    c.stroke();
                }
            } else if (p.attackKind === 'howl') {
                c.lineWidth = 8;
                [0, 1, 2].forEach((r) => {
                    c.beginPath();
                    c.ellipse(18, -46, 36 + prog * 145 + r * 24, 38 + prog * 80 + r * 14, 0, -1.0, 1.0);
                    c.stroke();
                });
            } else if (p.attackKind === 'pounce') {
                c.lineWidth = 9;
                c.beginPath(); c.arc(46, -34, 24 + prog * 40, -0.9, 0.9); c.stroke();
            } else {
                // Close bark sonic ring + wireframe sphere burst right in front of snout!
                c.lineWidth = 5;
                c.beginPath(); c.arc(58, -48, 20 + prog * 36, -0.7, 0.7); c.stroke();
            }
            c.restore();
        }
        c.restore();
    }
    drawParticles() {
        const c = this.ctx;
        this.particles.forEach((p) => {
            c.globalAlpha = clamp(p.life / p.max, 0, 1); c.fillStyle = p.color;
            c.beginPath(); c.arc(p.x, p.y, p.size, 0, Math.PI * 2); c.fill();
        });
        c.globalAlpha = 1;
    }
    drawPopups() {
        const c = this.ctx;
        this.popups.forEach((pop) => {
            const a = clamp(pop.life / pop.max, 0, 1);
            c.save();
            c.globalAlpha = a;
            c.textAlign = 'center';
            c.font = 'bold ' + Math.round(16 * pop.scale) + 'px system-ui';
            c.strokeStyle = '#080b14'; c.lineWidth = 4;
            c.strokeText(pop.text, pop.x - this.camera, pop.y);
            c.fillStyle = pop.color;
            c.fillText(pop.text, pop.x - this.camera, pop.y);
            c.restore();
        });
    }
    drawHUD(chapter) {
        const c = this.ctx;
        // Top-left Cyber-Arcade Genesis status plaque
        c.fillStyle = 'rgba(7,12,26,0.88)';
        c.beginPath(); c.roundRect(16, 14, 348, 86, 8); c.fill();
        c.strokeStyle = FORMS[this.form].glow; c.lineWidth = 1.8;
        c.beginPath(); c.roundRect(16, 14, 348, 86, 8); c.stroke();

        c.fillStyle = '#fff'; c.font = 'bold 16px system-ui'; c.fillText('LEGEND OF IGGY', 28, 36);
        // Form badge!
        c.fillStyle = this.form === 2 ? '#ffe873' : '#38f6ff';
        c.font = 'bold 10px system-ui';
        c.fillText(FORMS[this.form].badge, 168, 35);
        // HP hearts (5 hearts max)
        c.font = 'bold 15px system-ui'; c.fillStyle = '#ff5c8a';
        const curHp = Math.max(0, Math.min(this.player.maxHp, this.player.hp));
        c.fillText('♥'.repeat(curHp) + '♡'.repeat(Math.max(0, this.player.maxHp - curHp)), 248, 36);

        c.fillStyle = '#b9f6e8'; c.font = '13px system-ui';
        c.fillText((this.chapter + 1) + ' / ' + CHAPTERS.length + ' · ' + chapter.name, 28, 56);
        c.fillStyle = '#ffe873'; c.font = 'bold 14px system-ui';
        c.fillText('✦ ' + this.crystals, 276, 56);

        // 3 Spirit Orb slots for Altered Beast transformation!
        for (let i = 0; i < 3; i++) {
            const ox = 282 + i * 18, oy = 74;
            const lit = i < Math.min(3, this.orbCount);
            c.fillStyle = lit ? '#ff4dd2' : 'rgba(255,255,255,0.16)';
            c.beginPath(); c.arc(ox, oy, 6, 0, Math.PI * 2); c.fill();
            c.strokeStyle = lit ? '#ffe873' : 'rgba(180,220,255,0.4)'; c.lineWidth = 1.5; c.stroke();
        }
        c.fillStyle = '#a4e8ff'; c.font = 'bold 9px system-ui'; c.fillText('ORBS', 248, 77);

        // Overdrive meter
        c.fillStyle = 'rgba(5,10,20,0.85)'; c.fillRect(28, 80, 206, 9);
        c.fillStyle = this.player.overdrive >= 100 ? '#ff64e8' : '#38f6ff';
        c.fillRect(28, 80, 206 * this.player.overdrive / 100, 9);
        c.strokeStyle = 'rgba(210,247,255,0.72)'; c.lineWidth = 1; c.strokeRect(28, 80, 206, 9);
        c.fillStyle = this.player.overdrive >= 100 ? '#ffd5ff' : '#c8f3fc';
        c.font = 'bold 9px system-ui';
        c.fillText(this.player.overdrive >= 100 ? 'CYBER HOWL READY · B' : 'OVERDRIVE · ' + Math.floor(this.player.overdrive) + '%', 28, 75);

        // Top-right combat objective / live combo counter
        const alive = this.enemies.filter((e) => e.alive).length;
        const boss = this.enemies.find((e) => e.boss && e.alive);
        c.fillStyle = 'rgba(7,12,26,0.88)';
        c.beginPath(); c.roundRect(W - 282, 14, 266, 68, 8); c.fill();
        c.strokeStyle = boss && boss.vulnerable ? '#ffe873' : 'rgba(111,231,245,0.5)'; c.lineWidth = 1.5;
        c.beginPath(); c.roundRect(W - 282, 14, 266, 68, 8); c.stroke();
        c.textAlign = 'right';
        c.fillStyle = boss && boss.vulnerable ? '#ffe873' : '#e6f4ff'; c.font = 'bold 13px system-ui';
        c.fillText(boss ? (boss.vulnerable ? boss.name + ' · CORE EXPOSED!' : boss.name + ' · ' + boss.phase.toUpperCase())
            : alive ? 'Clear the trail (' + alive + ' foes)' : 'Sky Gate OPEN →', W - 28, 37);
        c.fillStyle = this.comboCount >= 2 ? '#ff6ae8' : '#a4d0df';
        c.font = 'bold 12px system-ui';
        c.fillText(this.comboCount >= 2 ? this.comboCount + ' HIT COMBO!' : 'Bark · Claws · Pounce · Howl', W - 28, 59);
        c.textAlign = 'left';

        // Classic wide Genesis Boss Vitality Bar when engaged (hidden on Victory screen!)
        if (boss && !this.won && !this.gameOver && Math.abs(boss.x - this.player.x) < 520) {
            const bw = 420, bx = (W - bw) / 2, by = H - 54;
            c.fillStyle = 'rgba(7,10,24,0.86)';
            c.beginPath(); c.roundRect(bx - 10, by - 22, bw + 20, 40, 8); c.fill();
            c.strokeStyle = boss.vulnerable ? '#ffe873' : '#ff4d6d'; c.lineWidth = 1.8;
            c.beginPath(); c.roundRect(bx - 10, by - 22, bw + 20, 40, 8); c.stroke();
            c.fillStyle = '#fff'; c.font = 'bold 11px system-ui';
            c.fillText(boss.name.toUpperCase() + (boss.vulnerable ? ' — STRIKE CORE!' : ''), bx, by - 7);
            c.fillStyle = '#201324'; c.fillRect(bx, by, bw, 11);
            c.fillStyle = boss.vulnerable ? '#ffe873' : '#ff4d6d';
            c.fillRect(bx, by, bw * clamp(boss.hp / boss.max, 0, 1), 11);
            for (let s = 1; s < boss.max; s++) {
                c.fillStyle = 'rgba(0,0,0,0.6)';
                c.fillRect(bx + (bw / boss.max) * s, by, 2, 11);
            }
        }

        // Thin stage progress track at bottom
        const progress = clamp(this.player.x / (this.worldWidth - 40), 0, 1);
        c.fillStyle = 'rgba(7,12,26,0.78)'; c.fillRect(16, H - 18, W - 32, 8);
        c.fillStyle = '#38f6ff'; c.fillRect(16, H - 18, (W - 32) * progress, 8);
        c.fillStyle = '#ff4d6d'; c.fillRect(W - 22, H - 20, 8, 12);

        // Altered Beast arcade stage / power-up banner callout!
        if (this.bannerTimer > 0 && !this.won && !this.gameOver && !this.paused) {
            const alpha = clamp(this.bannerTimer < 0.45 ? this.bannerTimer / 0.45 : 1, 0, 1);
            c.save(); c.globalAlpha = alpha;
            c.fillStyle = 'rgba(6,10,24,0.74)'; c.fillRect(0, 134, W, 76);
            c.fillStyle = '#38f6ff'; c.fillRect(0, 134, W, 2); c.fillRect(0, 208, W, 2);
            c.textAlign = 'center';
            c.shadowColor = '#ff4dd2'; c.shadowBlur = 18;
            c.fillStyle = '#ffe873'; c.font = 'bold 30px system-ui';
            c.fillText(this.bannerText, W / 2, 170);
            c.shadowBlur = 0;
            c.fillStyle = '#d4f8ff'; c.font = 'bold 14px system-ui';
            c.fillText(this.bannerSub, W / 2, 195);
            c.restore();
        }
    }
    draw() {
        const c = this.ctx, chapter = CHAPTERS[Math.min(this.chapter, 2)];
        c.save();
        if (this.shake > 0 && !this.reducedMotion) {
            c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake * 0.7);
        }
        this.drawSky(chapter);
        this.drawForest(chapter);
        this.drawGround(chapter);
        this.drawSceneDetails(chapter);
        this.pickups.forEach((item) => this.drawPickup(item));
        this.spiritOrbs.forEach((orb) => this.drawSpiritOrb(orb));
        this.heartDrops.forEach((hd) => this.drawHeartDrop(hd));
        this.projectiles.forEach((orb) => this.drawProjectile(orb));
        this.playerShots.forEach((s) => this.drawWireframeSphere(s.x - this.camera, s.y, s.radius, s.color));
        this.enemies.forEach((enemy) => this.drawEnemy(enemy));
        this.drawIggy();
        this.drawParticles();
        this.drawPopups();
        this.drawAtmosphere(chapter);
        c.restore();

        this.drawHUD(chapter);

        if (this.transition > 0) {
            const nextChapter = CHAPTERS[Math.min(this.chapter + 1, CHAPTERS.length - 1)];
            c.fillStyle = 'rgba(7,12,28,' + clamp(1 - this.transition / 0.75, 0, 1) + ')'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center'; c.fillStyle = '#efffff'; c.font = 'bold 34px system-ui';
            c.fillText(this.chapter >= CHAPTERS.length - 1 ? 'VICTORY!' : nextChapter.name, W / 2, H / 2);
            c.font = '16px system-ui'; c.fillStyle = '#6cf6ff';
            c.fillText(this.chapter >= CHAPTERS.length - 1 ? 'The Keep is restored!' : 'A new signal is calling…', W / 2, H / 2 + 30);
            c.textAlign = 'left';
        } else if (this.transition < 0) {
            c.fillStyle = 'rgba(7,12,28,' + clamp(-this.transition / 0.75, 0, 1) + ')'; c.fillRect(0, 0, W, H);
        }
        if (this.paused) {
            c.fillStyle = 'rgba(8,14,28,0.78)'; c.fillRect(0, 0, W, H);
            c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 40px system-ui'; c.fillText('PAUSED', W / 2, H / 2);
            c.font = '18px system-ui'; c.fillStyle = '#a4e8ff'; c.fillText('Press P to continue', W / 2, H / 2 + 34); c.textAlign = 'left';
        }
        if (this.gameOver) {
            c.fillStyle = 'rgba(22,4,14,0.84)'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center';
            c.shadowColor = '#ff3864'; c.shadowBlur = 32;
            c.fillStyle = '#ff5c8a'; c.font = 'bold 58px system-ui';
            c.fillText('GAME OVER', W / 2, H / 2 - 42);
            c.shadowBlur = 0;
            c.fillStyle = '#fff'; c.font = '19px system-ui';
            c.fillText('Stage ' + (this.chapter + 1) + ' · ' + chapter.name + ' · ✦ ' + this.crystals + ' crystal' + (this.crystals === 1 ? '' : 's') + ' · Max Combo: ' + this.maxCombo, W / 2, H / 2 + 8);
            c.fillStyle = '#ffe873'; c.font = 'bold 17px system-ui';
            c.fillText('Press Enter / R or click to Retry with 5 fresh hearts', W / 2, H / 2 + 46);
            c.textAlign = 'left';
        }
        if (this.won) {
            c.fillStyle = 'rgba(8,12,26,0.78)'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center'; c.shadowColor = '#ffe28b'; c.shadowBlur = 28;
            c.fillStyle = '#fff2b1'; c.font = 'bold 44px system-ui'; c.fillText('THE KEEP IS SAFE!', W / 2, H / 2 - 58);
            c.shadowBlur = 0; c.fillStyle = '#fff'; c.font = '20px system-ui';
            c.fillText('Iggy found ' + this.crystals + ' moon crystals · Max Combo: ' + this.maxCombo + ' · Form: ' + FORMS[this.maxFormReached].name, W / 2, H / 2 - 12);
            c.fillStyle = '#8ef7ff'; c.font = '16px system-ui';
            c.fillText('Your adventure is saved on this device.', W / 2, H / 2 + 24);
            for (let i = 0; i < 12; i++) {
                const angle = i * Math.PI * 2 / 12 + this.time * 0.4;
                const radius = 128 + Math.sin(this.time * 2.6 + i) * 14;
                const sx = W / 2 + Math.cos(angle) * radius, sy = H / 2 - 42 + Math.sin(angle) * radius * 0.52;
                c.globalAlpha = 0.65 + Math.sin(this.time * 4 + i) * 0.3;
                c.fillStyle = i % 2 ? '#38f6ff' : '#ffe873';
                c.beginPath(); c.arc(sx, sy, 3 + (i % 3), 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1; c.textAlign = 'left';
        }
        const alive = this.enemies.filter((e) => e.alive).length;
        const boss = this.enemies.find((e) => e.boss && e.alive);
        this.status.textContent = this.won ? 'Adventure complete'
            : this.gameOver ? 'Game Over · Press Enter or Retry'
            : boss ? chapter.name + ' · ' + boss.name + ' · ' + boss.hp + ' / ' + boss.max + ' core'
                : chapter.name + ' · ' + alive + ' foes remaining';
        if (this.retryWrap) this.retryWrap.hidden = !this.gameOver;
        if (this.retryButton) this.retryButton.hidden = !this.gameOver;
        const dashButton = this.controls.querySelector('[data-action="dash"]');
        dashButton.disabled = this.player.dashCooldown > 0;
        dashButton.textContent = this.player.dashCooldown > 0
            ? 'Dash · ' + this.player.dashCooldown.toFixed(1) + 's'
            : 'Dash';
        const jumpButton = this.controls.querySelector('[data-action="jump"]');
        if (jumpButton) {
            const left = Math.max(0, (this.player.maxJumps || 2) - this.player.jumpsUsed);
            jumpButton.textContent = !this.player.grounded && left === 1 ? '2× Jump!' : 'Jump';
            jumpButton.disabled = !this.player.grounded && left === 0;
        }
        const howlButton = this.controls.querySelector('[data-action="howl"]');
        howlButton.disabled = this.player.overdrive < 100;
        howlButton.textContent = this.player.overdrive >= 100 ? 'Cyber Howl!' : 'Howl · ' + Math.floor(this.player.overdrive) + '%';
    }
    destroy() {
        cancelAnimationFrame(this.raf);
        if (this.hiddenTimer) clearTimeout(this.hiddenTimer);
        this.music.destroy();
        window.removeEventListener('keydown', this.keydown);
        window.removeEventListener('keyup', this.keyup);
        window.removeEventListener('blur', this.blur);
        if (this.winPointerUp) {
            window.removeEventListener('pointerup', this.winPointerUp);
            window.removeEventListener('pointercancel', this.winPointerUp);
        }
        if (this.visChange) document.removeEventListener('visibilitychange', this.visChange);
    }
}

function open(PC) {
    if (currentWindow && currentWindow.el.isConnected) {
        if (PC.WM.focus) PC.WM.focus(currentWindow);
        return currentWindow;
    }
    const panel = document.createElement('section');
    panel.className = 'pc-adventure';
    const header = document.createElement('div'); header.className = 'pc-adventure-head';
    const title = document.createElement('div');
    title.innerHTML = '<strong>Moonpetal Quest</strong><span>Altered-Beast edition · Cyber Boston Terrier action-adventure</span>';
    const status = document.createElement('span'); status.className = 'pc-adventure-status'; status.setAttribute('aria-live', 'polite');
    header.append(title, status);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Side-scrolling cyber-fantasy beat-em-up. Move with A and D or Left and Right arrows, jump and double jump with W, Up arrow, or Space, crouch or fast-fall with S or Down arrow, bark with X, claw with Z, pounce with V, charge a Cyber Howl with B, and dash with C or Shift.');
    const controls = document.createElement('div'); controls.className = 'pc-adventure-controls';
    controls.innerHTML = '<button type="button" data-move="-1" aria-label="Move left">←</button><button type="button" data-action="jump" aria-label="Jump or double jump">Jump</button><button type="button" data-action="attack">Bark · X</button><button type="button" data-action="claw">Claws · Z</button><button type="button" data-action="pounce">Pounce · V</button><button type="button" data-action="howl" disabled>Howl · 0%</button><button type="button" data-action="dash">Dash</button><button type="button" data-move="1" aria-label="Move right">→</button><button type="button" data-action="music" aria-label="Toggle original fantasy choir score" aria-pressed="true">♫ Score on</button>';
    const retryWrap = document.createElement('div'); retryWrap.className = 'pc-adventure-retry'; retryWrap.hidden = true;
    retryWrap.innerHTML = '<button type="button" data-action="retry">↻ Retry Stage (5 Hearts)</button>';
    const help = document.createElement('p'); help.className = 'pc-adventure-help';
    help.textContent = 'Move: A/D or ←/→ · Jump & Double Jump: W/↑/Space · Crouch / Fast-fall: S/↓ · Bark X · Claw Z · Pounce V · Dash C/Shift · Howl B · Pause P.';
    panel.append(header, canvas, controls, retryWrap, help);
    const engine = new Adventure(canvas, status, controls);
    engine.retryWrap = retryWrap;
    engine.retryButton = retryWrap.querySelector('[data-action="retry"]');
    engine.retryButton.addEventListener('click', () => engine.retryStage());
    const rec = PC.WM.open({
        key: 'iggy-adventure', title: 'Legend of Iggy', icon: '🧭', el: panel, w: 940, h: 650,
        onClose: () => { engine.destroy(); currentWindow = null; }
    });
    rec.adventure = engine;
    currentWindow = rec;
    return rec;
}

window.IggyAdventure = {
    open,
    chapters: CHAPTERS.map((chapter) => chapter.name),
    stages: CHAPTERS.map((chapter) => ({ name: chapter.name, boss: chapter.boss, bossType: chapter.bossType })),
    attacks: Object.keys(ATTACKS),
    forms: FORMS.map((f) => f.name),
    musicStyle: 'original-fantasy-choir-synth',
    saveKey: SAVE_KEY
};
})();
