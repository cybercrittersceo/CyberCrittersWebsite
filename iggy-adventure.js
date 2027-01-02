(function () {
'use strict';

const W = 960, H = 540, GROUND_Y = 432, SAVE_KEY = 'critteros_iggy_adventure_v1';
const ACADEMY_SAVE_KEY = 'critteros_academy_v1';

const CHAPTERS = [
    {
        id: 'forest',
        name: 'Moonpetal Forest',
        subtitle: 'AWAKEN THE VERDANT WEREBEAR!',
        storyBeat: 'Bramblebyte has locked the Moonpetal Shrine. Gather Spirit Orbs to unleash the Verdant Werebear!',
        boss: 'Bramblebyte Guardian',
        bossType: 'bramblebyte',
        bossHp: 6,
        bossWeakness: 'Pounce / Howl breaks bark shield',
        scale: [0, 2, 3, 5, 7, 8, 10, 12],
        motif: [0, 0, 2, 3, 4, 3, 2, 0, 0, 3, 5, 4, 3, 2, 1, 2],
        bpm: 138,
        sky: ['#071626', '#10394e', '#266d6c'],
        bossSky: ['#080c1c', '#1a1738', '#3c1b47'],
        ground: '#122b23',
        groundEdge: '#4be3a6',
        hill: '#19413d',
        far: '#142942',
        accent: '#4bffb5',
        accent2: '#ffe873',
        kind: 'forest',
        checkpointX: 930,
        relic: { id: 'mfa_shield', x: 860, y: 246, title: 'MFA Shield', tip: 'Multi-factor checks stop stolen passwords from unlocking accounts!' },
        platforms: [
            { x: 300, y: 332, w: 138, kind: 'bough' },
            { x: 520, y: 282, w: 126, kind: 'bough' },
            { x: 780, y: 294, w: 162, kind: 'stone' },
            { x: 1090, y: 326, w: 144, kind: 'bough' },
            { x: 1270, y: 274, w: 124, kind: 'stone' }
        ],
        shrines: [
            { x: 470, drop: 'orb', label: 'Spirit Shrine' },
            { x: 1060, drop: 'orb', label: 'Spirit Shrine' },
            { x: 1310, drop: 'crystal', label: 'Moon Relic' }
        ],
        hazards: [
            { x: 675, w: 68, kind: 'briar', period: 3.2, active: 1.4 }
        ],
        bonusPickups: [
            { x: 583, y: 242 },
            { x: 1332, y: 234 }
        ]
    },
    {
        id: 'ruins',
        name: 'Sunken Ruins',
        subtitle: 'UNLEASH THE SOLAR DRAGON!',
        storyBeat: 'Your form resets in the desert temple. Gather Solar Orbs to awaken the Solar Thunder-Dragon!',
        boss: 'Echo Sentinel',
        bossType: 'echo-sentinel',
        bossHp: 7,
        bossWeakness: 'Solar Bark / Howl melts monolith guard',
        scale: [0, 1, 4, 5, 7, 8, 10, 12],
        motif: [0, 2, 4, 2, 5, 4, 2, 1, 0, 4, 5, 7, 5, 4, 2, 1],
        bpm: 146,
        sky: ['#24112b', '#6d2d40', '#d68649'],
        bossSky: ['#190b1d', '#50182b', '#9b3a24'],
        ground: '#3c2b1e',
        groundEdge: '#f2c179',
        hill: '#5e3c34',
        far: '#402c49',
        accent: '#ff9640',
        accent2: '#ffe478',
        kind: 'ruins',
        checkpointX: 910,
        relic: { id: 'hash_key', x: 1255, y: 234, title: 'Hash Vault Key', tip: 'Salted Argon2 hashes protect passwords even if a database leaks!' },
        platforms: [
            { x: 265, y: 334, w: 132, kind: 'sandstone' },
            { x: 485, y: 286, w: 124, kind: 'lift', moveY: 36, speed: 1.4, baseY: 286 },
            { x: 760, y: 324, w: 146, kind: 'sandstone' },
            { x: 1015, y: 298, w: 132, kind: 'lift', moveX: 54, speed: 1.1, baseX: 1015 },
            { x: 1190, y: 274, w: 138, kind: 'sandstone' }
        ],
        shrines: [
            { x: 430, drop: 'orb', label: 'Sun Brazier' },
            { x: 840, drop: 'orb', label: 'Sun Brazier' },
            { x: 1215, drop: 'heart', label: 'Oasis Urn' }
        ],
        hazards: [
            { x: 645, w: 72, kind: 'flame', period: 3.0, active: 1.25 },
            { x: 1085, w: 72, kind: 'flame', period: 3.4, active: 1.3 }
        ],
        bonusPickups: [
            { x: 545, y: 232 },
            { x: 1080, y: 248 }
        ]
    },
    {
        id: 'castle',
        name: 'Stormglass Keep',
        subtitle: 'AWAKEN THE STORM WERETIGER!',
        storyBeat: 'A final surge awaits above the clouds. Reset your spirit and awaken the Storm Weretiger-Volt!',
        boss: 'Static Warden',
        bossType: 'static-warden',
        bossHp: 9,
        bossWeakness: 'Volt Dash / Tempest overloads armor',
        scale: [0, 2, 3, 5, 7, 8, 11, 12],
        motif: [0, 4, 3, 2, 5, 4, 6, 4, 0, 2, 5, 7, 6, 4, 3, 2],
        bpm: 158,
        sky: ['#08061a', '#211142', '#641e63'],
        bossSky: ['#110313', '#360825', '#87133a'],
        ground: '#19182c',
        groundEdge: '#80e5ff',
        hill: '#272047',
        far: '#181433',
        accent: '#68f2ff',
        accent2: '#d58cff',
        kind: 'castle',
        checkpointX: 980,
        relic: { id: 'zero_trust', x: 1410, y: 226, title: 'Zero-Trust Core', tip: 'Verify every request, keep least privilege, and monitor continuously!' },
        platforms: [
            { x: 290, y: 332, w: 132, kind: 'glass' },
            { x: 500, y: 276, w: 130, kind: 'tesla', moveX: 46, speed: 1.5, baseX: 500 },
            { x: 760, y: 318, w: 146, kind: 'glass' },
            { x: 1060, y: 290, w: 136, kind: 'tesla', moveY: 38, speed: 1.65, baseY: 290 },
            { x: 1330, y: 268, w: 160, kind: 'glass' }
        ],
        shrines: [
            { x: 455, drop: 'orb', label: 'Storm Pylon' },
            { x: 960, drop: 'orb', label: 'Storm Pylon' },
            { x: 1380, drop: 'heart', label: 'Aegis Chalice' }
        ],
        hazards: [
            { x: 650, w: 76, kind: 'spark', period: 2.8, active: 1.15 },
            { x: 1180, w: 76, kind: 'spark', period: 2.9, active: 1.15 }
        ],
        bonusPickups: [
            { x: 565, y: 224 },
            { x: 1125, y: 232 }
        ]
    }
];

const ATTACKS = {
    bark: { duration: 0.34, cooldown: 0.28, range: 136, vertical: 76, damage: 1, color: '#38f6ff' },
    claw: { duration: 0.30, cooldown: 0.22, range: 88, vertical: 74, damage: 1, color: '#ff5fe0' },
    pounce: { duration: 0.40, cooldown: 0.58, range: 136, vertical: 118, damage: 2, color: '#ffe073' },
    howl: { duration: 0.68, cooldown: 0.78, range: 268, vertical: 165, damage: 3, color: '#c48bff' }
};

// Backward-compatible summary array preserved on window.IggyAdventure.forms
const FORMS = [
    { name: 'CYBER PUP', badge: 'PUP', scale: 1.0, glow: '#38f6ff', accent: '#ff4dd2' },
    { name: 'ALPHA STRIDER', badge: 'ALPHA', scale: 1.12, glow: '#4bffd6', accent: '#ff6ae8' },
    { name: 'WERE-TERRIER', badge: 'BEAST', scale: 1.32, glow: '#ffea70', accent: '#ff2ec4' }
];

// Unique Stage-Specific Transformations — each stage resets to CYBER PUP and evolves into a COMPLETELY distinct Altered Beast-inspired silhouette!
const STAGE_FORMS = [
    [
        { id: 'pup', name: 'CYBER PUP', badge: 'PUP', archetype: 'NORMAL', scale: 1.0, glow: '#38f6ff', accent: '#ff4dd2', fur: '#141a26', trim: '#f8f6f0', speedBonus: 0, perk: 'Agile baseline · Collect Spirit Orbs!', howlName: 'CYBER HOWL!' },
        { id: 'moss', name: 'MOSS STRIDER', badge: 'STRIDER', archetype: 'NATURE', scale: 1.12, glow: '#4bffb5', accent: '#ffe873', fur: '#152a22', trim: '#f4fff6', speedBonus: 22, perk: 'Leaf-rune mantle · Stronger bark shots', howlName: 'GROVE HOWL!' },
        { id: 'werebear', name: 'VERDANT WEREBEAR', badge: 'WEREBEAR', archetype: 'BEAR', scale: 1.24, glow: '#66ff9e', accent: '#ffd859', fur: '#1d3623', trim: '#d4f2c9', speedBonus: 28, perk: 'Colossal moss-bark crusher · Breaks Bramblebyte’s shield!', howlName: 'EARTHSHAKER ROAR!' }
    ],
    [
        { id: 'pup', name: 'CYBER PUP', badge: 'PUP', archetype: 'NORMAL', scale: 1.0, glow: '#38f6ff', accent: '#ff4dd2', fur: '#141a26', trim: '#f8f6f0', speedBonus: 0, perk: 'Reset to normal! Gather Solar Orbs.', howlName: 'CYBER HOWL!' },
        { id: 'sunfire', name: 'SUNFIRE ADEPT', badge: 'SUNFIRE', archetype: 'FIRE', scale: 1.13, glow: '#ffb048', accent: '#ff5263', fur: '#2b1819', trim: '#fff6e6', speedBonus: 28, perk: 'Flaming crest & sun halo · Ember bark', howlName: 'FLAME HOWL!' },
        { id: 'dragon', name: 'SOLAR THUNDER-DRAGON', badge: 'DRAGON', archetype: 'DRAGON', scale: 1.22, glow: '#ff9036', accent: '#ffe966', fur: '#8f1d2c', trim: '#ffd166', speedBonus: 44, perk: 'Winged dragon · Triple Ember Breath · Melts Echo shields!', howlName: 'SUPERNOVA BREATH!' }
    ],
    [
        { id: 'pup', name: 'CYBER PUP', badge: 'PUP', archetype: 'NORMAL', scale: 1.0, glow: '#38f6ff', accent: '#ff4dd2', fur: '#141a26', trim: '#f8f6f0', speedBonus: 0, perk: 'Reset to normal! Gather Storm Orbs.', howlName: 'CYBER HOWL!' },
        { id: 'volt', name: 'VOLT RUNNER', badge: 'VOLT', archetype: 'LIGHTNING', scale: 1.14, glow: '#6cf0ff', accent: '#b77aff', fur: '#151936', trim: '#eef9ff', speedBonus: 42, perk: 'Plasma visor & boosters · Faster dash', howlName: 'SURGE HOWL!' },
        { id: 'weretiger', name: 'STORM WERETIGER-VOLT', badge: 'WERETIGER', archetype: 'TIGER', scale: 1.24, glow: '#78f3ff', accent: '#d878ff', fur: '#151b4d', trim: '#e6f7ff', speedBonus: 68, perk: 'Lightning-striped predator · Blink Dash · Overloads Warden!', howlName: 'ASTRAL TEMPEST!' }
    ]
];

const DIFFICULTIES = {
    easy: { id: 'easy', label: 'Easy', maxHp: 6, speedMul: 0.78, projMul: 0.78, orbsNeeded: 2, heartRate: 0.36, crystalMul: 1, bossMul: 0.85, extraHard: false },
    normal: { id: 'normal', label: 'Normal', maxHp: 5, speedMul: 1.0, projMul: 1.0, orbsNeeded: 3, heartRate: 0.22, crystalMul: 1, bossMul: 1.0, extraHard: false },
    hard: { id: 'hard', label: 'Hard', maxHp: 4, speedMul: 1.24, projMul: 1.22, orbsNeeded: 3, heartRate: 0.14, crystalMul: 2, bossMul: 1.28, extraHard: true }
};
const DIFF_ORDER = ['easy', 'normal', 'hard'];

// Academy-linked Cosmetics (unlocked via CyberCritter Academy progress — purely cosmetic, never gates gameplay!)
const COSMETICS = [
    { id: 'classic', label: 'Classic', desc: 'Original cyber collar', req: () => true },
    { id: 'scarf', label: 'Academy Scarf', desc: 'Complete 1 Academy win', req: (a) => a.totalWins >= 1 },
    { id: 'visor', label: 'Cyber Visor', desc: 'Study 3 Field Guide cards', req: (a) => a.mastered >= 3 },
    { id: 'cape', label: 'Sentinel Cape', desc: 'Clear 2 Cyber Academy tracks', req: (a) => a.cyberDone >= 2 },
    { id: 'crown', label: 'Apex Crown', desc: 'Earn 50+ Academy XP', req: (a) => a.points >= 50 }
];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const lerp = (a, b, t) => a + (b - a) * t;
const midiHz = (note) => 440 * Math.pow(2, (note - 69) / 12);
let currentWindow = null;

function readAcademyStats() {
    try {
        const raw = JSON.parse(localStorage.getItem(ACADEMY_SAVE_KEY) || '{}');
        const tracks = raw.tracks || {};
        const cyberIds = ['cyber_basics', 'phishing', 'passwords', 'network', 'privacy', 'linux'];
        const cyberDone = cyberIds.reduce((n, id) => n + ((tracks[id] || 0) > 0 ? 1 : 0), 0);
        const totalWins = Object.values(tracks).reduce((n, v) => n + (Number(v) || 0), 0);
        const mastered = Array.isArray(raw.mastered) ? raw.mastered.length : 0;
        const points = Number.isFinite(raw.points) ? raw.points : 0;
        return { points, cyberDone, totalWins, mastered };
    } catch (e) {
        return { points: 0, cyberDone: 0, totalWins: 0, mastered: 0 };
    }
}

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
            this.fmTone(midiHz(54 + (this.engine.form || 0) * 3 + this.engine.chapter * 2), now, 0.11, 0.075, 1.5, 2.2, 'sawtooth');
            this.tone(midiHz(66 + (this.engine.form || 0) * 4), now + 0.025, 0.13, 0.048, 'square');
        } else if (kind === 'claw') {
            const pitch = step === 3 ? 1.45 : step === 2 ? 1.2 : 1.0;
            this.drum('snare', now, 0.06);
            this.fmTone(340 * pitch, now, 0.08, 0.055, 2.7, 1.8, 'sawtooth');
        } else if (kind === 'pounce') {
            this.drum('kick', now, 0.15);
            this.fmTone(190, now, 0.22, 0.07, 1.8, 2.4, 'square');
        } else if (kind === 'shieldBreak') {
            this.drum('snare', now, 0.16);
            [72, 76, 81, 88].forEach((n, i) => this.fmTone(midiHz(n), now + i * 0.03, 0.18, 0.055, 2.4, 2.0, 'sawtooth'));
        } else if (kind === 'shrine') {
            [58, 65, 70].forEach((n, i) => this.tone(midiHz(n), now + i * 0.04, 0.16, 0.045, 'triangle'));
        } else if (kind === 'checkpoint') {
            [60, 67, 72, 79].forEach((n, i) => this.tone(midiHz(n), now + i * 0.055, 0.22, 0.048, 'sine'));
        } else if (kind === 'relic') {
            [64, 68, 71, 76, 80].forEach((n, i) => this.tone(midiHz(n), now + i * 0.05, 0.26, 0.05, 'triangle'));
        } else if (kind === 'dash') {
            this.drum('hat', now, 0.065);
            this.tone(this.engine.chapter === 2 && this.engine.form === 2 ? 840 : 520, now, 0.09, 0.036, 'triangle');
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
            // Dramatic ascending metamorphosis fanfare tuned to each stage!
            const base = this.engine.chapter === 1 ? 50 : this.engine.chapter === 2 ? 52 : 48;
            [0, 4, 7, 12, 16, 19, 24].forEach((semi, i) => {
                this.fmTone(midiHz(base + semi), now + i * 0.065, 0.38, 0.056, 2.0, 2.1, 'sawtooth');
            });
            this.drum('kick', now, 0.2);
            this.drum('snare', now + 0.19, 0.14);
            this.drum('kick', now + 0.44, 0.22);
        } else if (kind === 'howl') {
            [48, 55, 60, 67, 72].forEach((n, i) => this.fmTone(midiHz(n), now + i * 0.03, 0.56, 0.055, 1.5, 2.6, 'sawtooth'));
            this.drum('kick', now, 0.2);
            this.drum('snare', now + 0.08, 0.14);
        } else if (kind === 'hurt') {
            this.fmTone(118, now, 0.22, 0.085, 2.3, 4.0, 'sawtooth');
        } else if (kind === 'bossExplode') {
            for (let i = 0; i < 5; i++) {
                this.drum('snare', now + i * 0.11, 0.13 - i * 0.015);
                this.drum('kick', now + i * 0.11, 0.18);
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
        const beat = (60 / (chapter.bpm + (bossActive ? 16 : 0))) * 0.5;
        const motif = chapter.motif;
        const scale = chapter.scale;
        while (this.nextTime < this.context.currentTime + 0.14) {
            const s = this.step;
            const deg = motif[s % motif.length];
            const note = scale[deg % scale.length];
            const octave = (s % 16 === 6 || s % 16 === 14) ? 12 : 0;
            if (s % 2 === 0 || bossActive) {
                this.tone(midiHz(60 + note + octave), this.nextTime, beat * 1.35, bossActive ? 0.024 : 0.020, bossActive ? 'sawtooth' : 'triangle');
                if (this.context.createBiquadFilter) {
                    this.fmTone(midiHz(72 + note + octave), this.nextTime, beat * 0.9, 0.014, 2.0, 1.2, 'sawtooth');
                }
            }
            const bassProg = [0, 0, 5, 3, 0, 0, 4, 2];
            const root = scale[bassProg[Math.floor(s / 8) % bassProg.length] % scale.length];
            const bassOct = (s % 2 === 1 && bossActive) ? 12 : 0;
            if (this.context.createBiquadFilter) {
                this.fmTone(midiHz(36 + root + bassOct), this.nextTime, beat * 0.78, bossActive ? 0.044 : 0.036, 1.0, 2.3, 'square');
            } else if (s % 4 === 0) {
                this.tone(midiHz(36 + root), this.nextTime, beat * 1.8, 0.036, 'sine');
            }
            if (this.context.createBiquadFilter) {
                const m = s % 8;
                if (m === 0 || m === 3 || (bossActive && m === 6)) this.drum('kick', this.nextTime, bossActive ? 0.13 : 0.105);
                if (m === 2 || m === 6) this.drum('snare', this.nextTime, bossActive ? 0.068 : 0.05);
                this.drum('hat', this.nextTime, m % 2 === 0 ? 0.026 : 0.016);
            }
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
            chapter: Number.isInteger(saved.chapter) ? clamp(saved.chapter, 0, CHAPTERS.length - 1) : 0,
            crystals: Number.isInteger(saved.crystals) ? Math.max(0, saved.crystals) : 0,
            best: Number.isInteger(saved.best) ? Math.max(0, saved.best) : 0,
            cosmetic: typeof saved.cosmetic === 'string' ? saved.cosmetic : 'classic',
            difficulty: DIFFICULTIES[saved.difficulty] ? saved.difficulty : 'normal',
            relics: Array.isArray(saved.relics) ? saved.relics.filter((x) => typeof x === 'string') : []
        };
    } catch (e) { return { chapter: 0, crystals: 0, best: 0, cosmetic: 'classic', difficulty: 'normal', relics: [] }; }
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
        this.relicsFound = this.saved.relics.slice();
        this.cosmetic = this.saved.cosmetic || 'classic';
        this.difficulty = DIFFICULTIES[this.saved.difficulty] ? this.saved.difficulty : 'normal';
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
        this.shockwaves = [];
        this.spiritOrbs = [];
        this.heartDrops = [];
        this.groundSpikes = [];
        this.skyBolts = [];
        this.flameTrail = [];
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
        this.form = 0;
        this.orbCount = 0;
        this.maxFormReached = 0;
        this.stagePeakForms = [];
        this.transformSeq = null;
        this.checkpointReached = false;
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
            jumpsUsed: 0, maxJumps: 2, doubleJumpSpin: 0, crouch: false, dropThrough: 0,
            runDustTimer: 0
        };
        this.resetChapter();
        this.bind();
        this.music.start();
        this.draw();
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick.bind(this));
    }
    getFormDef(tier, chapterIdx) {
        const ch = chapterIdx !== undefined ? chapterIdx : this.chapter;
        const list = STAGE_FORMS[ch] || STAGE_FORMS[0];
        return list[clamp(tier !== undefined ? tier : this.form, 0, list.length - 1)];
    }
    showBanner(text, sub, duration) {
        this.bannerText = text;
        this.bannerSub = sub || '';
        this.bannerTimer = duration || 2.1;
    }
    addPopup(x, y, text, color, scale) {
        this.popups = this.popups.filter((p) => Math.abs(p.x - x) > 60 || Math.abs(p.y - y) > 26);
        this.popups.push({ x, y, text, color: color || '#fff', life: 0.9, max: 0.9, vy: -58, scale: scale || 1 });
        if (this.popups.length > 26) this.popups.shift();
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
    selectChapter(index) {
        if (!Number.isInteger(index) || index < 0 || index >= CHAPTERS.length) return;
        this.chapter = index;
        this.won = false;
        this.gameOver = false;
        this.transition = 0;
        this.resetChapter();
        this.save();
        this.draw();
    }
    setCosmetic(id) {
        const stats = readAcademyStats();
        const found = COSMETICS.find((c) => c.id === id);
        if (!found || !found.req(stats)) return false;
        this.cosmetic = id;
        this.save();
        this.draw();
        return true;
    }
    getDifficulty() {
        return DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    }
    setDifficulty(id) {
        if (!DIFFICULTIES[id]) return false;
        this.difficulty = id;
        this.save();
        this.resetChapter(false);
        this.draw();
        return true;
    }
    resetChapter(fromCheckpoint) {
        const stage = CHAPTERS[this.chapter];
        const diff = this.getDifficulty();
        // CRITICAL TRANSFORMATION RULE: Always reset Iggy to normal CYBER PUP form at every new stage!
        if (!fromCheckpoint) {
            this.form = 0;
            this.orbCount = 0;
            this.checkpointReached = false;
        }
        this.transformSeq = null;
        const places = this.chapter === 0 ? [400, 780, 1190, 1530]
            : this.chapter === 1 ? [350, 720, 1120, 1590] : [390, 790, 1220, 1640];
        this.enemies = places.map((x, i) => ({
            x, home: x,
            hp: i === 3 ? stage.bossHp : 2,
            max: i === 3 ? stage.bossHp : 2,
            type: i === 3 ? stage.bossType : (i % 2 ? 'bat' : 'imp'),
            name: i === 3 ? stage.boss : '',
            boss: i === 3,
            phase: 'guard',
            phaseTimer: (1.05 + this.chapter * 0.22) / diff.bossMul,
            vulnerable: false,
            attackDone: false,
            shieldBroken: false,
            t: i * 0.9,
            hit: 0,
            flashRed: 0,
            knockback: 0,
            chargeDir: -1,
            alive: true,
            dying: 0,
            roared: false
        }));
        const extras = this.chapter === 0
            ? [
                { x: 560, type: 'wolf', hp: 2 },
                { x: 700, type: 'skeleton', hp: 2 },
                { x: 890, type: 'slime', hp: 2 },
                { x: 990, type: 'boar', hp: 3 },
                { x: 1120, type: 'wraith', hp: 2 },
                { x: 1320, type: 'golem', hp: 4 }
            ]
            : this.chapter === 1
                ? [
                    { x: 520, type: 'scorpion', hp: 2 },
                    { x: 640, type: 'wolf', hp: 2 },
                    { x: 820, type: 'skeleton', hp: 3 },
                    { x: 940, type: 'boar', hp: 3 },
                    { x: 1050, type: 'wraith', hp: 2 },
                    { x: 1240, type: 'golem', hp: 4 },
                    { x: 1370, type: 'bat', hp: 2 }
                ]
                : [
                    { x: 520, type: 'slime', hp: 2 },
                    { x: 650, type: 'knight', hp: 4 },
                    { x: 820, type: 'wraith', hp: 3 },
                    { x: 980, type: 'boar', hp: 3 },
                    { x: 1110, type: 'skeleton', hp: 3 },
                    { x: 1280, type: 'golem', hp: 4 },
                    { x: 1410, type: 'knight', hp: 4 },
                    { x: 1500, type: 'wolf', hp: 3 }
                ];
        if (diff.extraHard) {
            extras.push({ x: 470, type: 'skeleton', hp: 3 }, { x: 1160, type: 'scorpion', hp: 3 });
        }
        extras.forEach((ex, idx) => {
            this.enemies.push({
                x: ex.x, home: ex.x, hp: ex.hp, max: ex.hp, type: ex.type, name: '',
                boss: false, phase: 'patrol', phaseTimer: 0.8 + idx * 0.25, vulnerable: true, attackDone: false,
                t: 1.3 + idx * 0.7, hit: 0, flashRed: 0, knockback: 0, dir: -1, alive: true, dying: 0
            });
        });
        this.pickups = [260, 610, 1000, 1370, 1760].map((x, i) => ({
            x, y: i % 2 ? 364 : 386, got: false, bob: i * 1.7
        }));
        (stage.bonusPickups || []).forEach((bp, idx) => {
            this.pickups.push({ x: bp.x, y: bp.y, got: false, bob: idx * 2.1 + 0.8, secret: true });
        });
        this.platforms = (stage.platforms || []).map((pl) => Object.assign({ curX: pl.x, curY: pl.y }, pl));
        this.shrines = (stage.shrines || []).map((sh, i) => Object.assign({ id: i, broken: false, hitFlash: 0 }, sh));
        this.hazards = (stage.hazards || []).map((hz, i) => Object.assign({ phase: i * 1.1, isOn: false }, hz));
        this.stageRelic = stage.relic ? Object.assign({ got: this.relicsFound.includes(stage.relic.id), bob: 0 }, stage.relic) : null;

        this.spiritOrbs = [];
        this.heartDrops = [];
        this.playerShots = [];
        this.groundSpikes = [];
        this.skyBolts = [];
        this.flameTrail = [];
        this.shockwaves = [];
        this.popups = [];
        this.afterimages = [];
        this.jumpRings = [];
        this.gameOver = false;
        this.player.x = fromCheckpoint ? stage.checkpointX : 110;
        this.player.y = 430; this.player.vy = 0;
        this.player.hp = diff.maxHp; this.player.maxHp = diff.maxHp; this.player.invuln = fromCheckpoint ? 1.2 : 0;
        this.player.grounded = true;
        this.player.jumpsUsed = 0; this.player.doubleJumpSpin = 0; this.player.crouch = false;
        this.player.dropThrough = 0;
        this.player.dash = 0; this.player.dashCooldown = 0; this.player.pounce = 0;
        this.player.attack = 0; this.player.attackReady = true; this.player.attackCooldown = 0;
        this.player.comboStep = 0; this.player.comboTimer = 0; this.player.overdriveTime = 0;
        this.player.facing = 1;
        this.camera = clamp(this.player.x - W * 0.36, 0, Math.max(0, (this.chapter === 2 ? 2140 : 1920) - W));
        this.worldWidth = this.chapter === 2 ? 2140 : 1920;
        this.gateOpen = false;
        this.bossEngaged = false;
        this.projectiles = [];
        this.comboCount = 0; this.comboDecay = 0;
        this.hitstop = 0; this.shake = 0;
        const apexName = this.getFormDef(2).name;
        this.showBanner(
            'STAGE ' + (this.chapter + 1) + ' · ' + stage.name.toUpperCase(),
            fromCheckpoint ? 'CHECKPOINT RESTORED · PRESS ON!' : 'FORM RESET TO PUP · COLLECT 3 ORBS FOR ' + apexName,
            2.4
        );
        if (this.onMetaChange) this.onMetaChange();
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
                if ((this.keys.arrowdown || this.keys.s) && this.player.grounded && this.player.y < 428) {
                    this.player.dropThrough = 0.25;
                    this.player.grounded = false;
                    this.player.vy = 110;
                } else {
                    this.jumpBuffer = 0.12;
                    this.tryJump();
                }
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
        const formDef = this.getFormDef();
        const boost = this.chapter === 2 && this.form === 2 ? 32 : 0;
        if (p.grounded || this.coyote > 0) {
            p.vy = -515 - boost;
            p.grounded = false;
            p.crouch = false;
            p.jumpsUsed = 1;
            p.doubleJumpSpin = 0;
            this.coyote = 0;
            this.jumpBuffer = 0;
            this.squash.x = 0.85; this.squash.y = 1.2;
            this.burst(p.x - this.camera, p.y - 2, 7, formDef.glow);
            this.music.sfx('jump');
            return true;
        }
        if (p.jumpsUsed < (p.maxJumps || 2)) {
            p.vy = -485 - boost;
            p.grounded = false;
            p.crouch = false;
            p.jumpsUsed = Math.max(p.jumpsUsed + 1, 2);
            p.doubleJumpSpin = this.reducedMotion ? 0 : 0.36;
            this.jumpBuffer = 0;
            this.squash.x = 0.8; this.squash.y = 1.25;
            if (!this.reducedMotion) {
                this.jumpRings.push({ x: p.x, y: p.y - 8, life: 0.34, max: 0.34, color: formDef.glow });
                this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, chapter: this.chapter, life: 0.24, max: 0.24 });
            }
            this.burst(p.x - this.camera, p.y - 6, 14, formDef.glow);
            this.music.sfx('doubleJump');
            return true;
        }
        return false;
    }
    startDash() {
        const p = this.player;
        if (p.dashCooldown > 0 || this.won || this.paused || this.transition !== 0) return;
        const isStormApex = this.chapter === 2 && this.form === 2;
        const isSolarApex = this.chapter === 1 && this.form === 2;
        p.dash = isStormApex ? 0.20 : 0.18;
        p.dashCooldown = isStormApex ? 0.72 : 1.15;
        p.invuln = Math.max(p.invuln, isStormApex ? 0.48 : 0.38);
        p.dashFacing = p.facing;
        const col = this.getFormDef().glow;
        this.burst(p.x - this.camera, p.y - 26, isStormApex ? 22 : 14, col);
        if (isSolarApex) {
            this.flameTrail.push({ x: p.x, y: p.y - 8, life: 1.2, max: 1.2 });
        }
        if (isStormApex && !this.reducedMotion) {
            this.shockwaves.push({ x: p.x, y: p.y - 26, r: 10, maxR: 78, color: '#78f3ff', life: 0.26, max: 0.26 });
        }
        this.music.sfx('dash');
        this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, chapter: this.chapter, life: 0.24, max: 0.24 });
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
        const fDef = this.getFormDef();
        p.attackKind = kind;
        p.attack = attack.duration;
        p.attackDuration = attack.duration;
        p.attackCooldown = attack.cooldown;
        p.attackReady = false;
        p.hitThisAttack = false;
        if (kind === 'bark') {
            const shotCount = this.form >= 2 ? (this.chapter === 1 ? 3 : 2) : 1;
            for (let si = 0; si < shotCount; si++) {
                const spreadY = shotCount === 3 ? (si - 1) * 58 : (si === 1 ? -35 : 0);
                this.playerShots.push({
                    x: p.x + p.facing * 52,
                    y: p.y - 42 + (si === 1 ? -18 : si === 2 ? 6 : 0),
                    vx: p.facing * (this.form >= 1 ? 620 : 540),
                    vy: spreadY,
                    life: 0.88,
                    radius: this.form >= 2 ? 18 : 14,
                    damage: 1,
                    color: si === 0 ? fDef.glow : fDef.accent,
                    element: this.chapter === 1 && this.form >= 1 ? 'fire' : this.chapter === 2 && this.form >= 1 ? 'volt' : 'cyber',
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
            p.invuln = Math.max(p.invuln, 0.24);
            this.squash.x = 1.24; this.squash.y = 0.82;
            this.music.sfx('pounce');
        } else if (kind === 'howl') {
            p.overdrive = 0;
            p.overdriveTime = 3.8;
            this.shake = Math.max(this.shake, 15);
            this.triggerLightning(0.68);
            this.burst(p.x - this.camera, p.y - 44, 48, fDef.glow);
            this.shockwaves.push({ x: p.x, y: p.y - 40, r: 16, maxR: 268, color: fDef.glow, life: 0.56, max: 0.56 });
            this.addPopup(p.x, p.y - 114, fDef.howlName, fDef.accent, 1.4);
            // Stage 3 Storm Apex calls down lightning pillars on nearby enemies!
            if (this.chapter === 2 && this.form === 2) {
                this.enemies.filter((e) => e.alive && Math.abs(e.x - p.x) < 340).forEach((e) => {
                    this.skyBolts.push({ x: e.x, warn: 0, strike: 0.35, color: '#78f3ff', friendly: true });
                });
            }
            this.music.sfx('howl');
        }
        return true;
    }
    retryStage() {
        this.gameOver = false;
        this.paused = false;
        this.keys = Object.create(null);
        this.resetChapter(false);
        this.draw();
    }
    retryCheckpoint() {
        if (!this.checkpointReached) { this.retryStage(); return; }
        this.gameOver = false;
        this.paused = false;
        this.keys = Object.create(null);
        this.resetChapter(true);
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
    spawnSpiritOrb(x, y) {
        if (this.spiritOrbs.length > 5) return;
        this.spiritOrbs.push({ x, y: Math.min(y, 385), vy: -190, life: 10, bob: Math.random() * 6.28 });
    }
    collectSpiritOrb(orb) {
        this.orbCount++;
        const diff = this.getDifficulty();
        this.player.overdrive = clamp(this.player.overdrive + 24, 0, 100);
        const newForm = this.orbCount >= diff.orbsNeeded ? 2 : this.orbCount >= 1 ? 1 : 0;
        if (newForm > this.form) {
            const oldForm = this.form;
            this.form = newForm;
            this.maxFormReached = Math.max(this.maxFormReached, newForm);
            this.stagePeakForms[this.chapter] = Math.max(this.stagePeakForms[this.chapter] || 0, newForm);
            const fDef = this.getFormDef(newForm);
            // Dramatic Altered Beast-inspired multi-phase transformation sequence!
            this.transformSeq = {
                time: 0,
                duration: this.reducedMotion ? 0.35 : (newForm === 2 ? 1.15 : 0.72),
                fromTier: oldForm,
                toTier: newForm,
                color: fDef.glow,
                accent: fDef.accent,
                title: newForm === 2 ? fDef.name + '!' : 'POWER UP!',
                sub: fDef.perk
            };
            this.player.invuln = Math.max(this.player.invuln, newForm === 2 ? 1.65 : 1.0);
            this.hitstop = this.reducedMotion ? 0 : 0.07;
            this.shake = this.reducedMotion ? 0 : 16;
            this.triggerLightning(0.95);
            this.shockwaves.push({ x: this.player.x, y: this.player.y - 42, r: 12, maxR: newForm === 2 ? 220 : 140, color: fDef.glow, life: 0.55, max: 0.55 });
            this.showBanner(
                newForm === 2 ? fDef.name + '!' : 'POWER UP · ' + fDef.name,
                fDef.perk,
                2.2
            );
            this.addPopup(this.player.x, this.player.y - 118, fDef.name + '!', fDef.accent, 1.5);
            this.burst(this.player.x - this.camera, this.player.y - 48, newForm === 2 ? 56 : 36, fDef.glow);
            this.music.sfx('transform');
            if (this.onMetaChange) this.onMetaChange();
        } else {
            this.addPopup(orb.x, orb.y - 18, '+SPIRIT ORB (' + Math.min(diff.orbsNeeded, this.orbCount) + '/' + diff.orbsNeeded + ')', this.getFormDef(2).glow, 1.05);
            this.burst(orb.x - this.camera, orb.y, 18, '#ff7bf0');
            this.music.sfx('orb');
        }
    }
    breakShrine(sh) {
        if (sh.broken) return;
        sh.broken = true;
        sh.hitFlash = 0.25;
        this.burst(sh.x - this.camera, GROUND_Y - 38, 22, CHAPTERS[this.chapter].accent);
        this.shake = Math.max(this.shake, 5);
        this.music.sfx('shrine');
        if (sh.drop === 'orb') {
            this.spawnSpiritOrb(sh.x, GROUND_Y - 46);
            this.addPopup(sh.x, GROUND_Y - 76, 'SPIRIT ORB!', CHAPTERS[this.chapter].accent2, 1.15);
        } else if (sh.drop === 'heart') {
            this.spawnHeartDrop(sh.x, GROUND_Y - 46);
            this.addPopup(sh.x, GROUND_Y - 76, 'HEART DROP!', '#ff6e9c', 1.1);
        } else {
            this.crystals += 2;
            this.save();
            this.addPopup(sh.x, GROUND_Y - 76, '+2 CRYSTALS!', '#ffe873', 1.15);
        }
    }
    damageEnemy(enemy, rawDmg, srcX, color, knockForce, attackKind) {
        if (!enemy.alive || enemy.dying > 0) return false;
        // Stage-specific transformation counterplay can CRACK a boss's guard!
        if (enemy.boss && !enemy.vulnerable) {
            const canBreak =
                (enemy.type === 'bramblebyte' && this.chapter === 0 && this.form === 2 && (attackKind === 'pounce' || attackKind === 'howl')) ||
                (enemy.type === 'echo-sentinel' && this.chapter === 1 && this.form === 2 && (attackKind === 'howl' || attackKind === 'pounce')) ||
                (enemy.type === 'static-warden' && this.chapter === 2 && this.form === 2 && (attackKind === 'howl' || enemy.phase === 'tell'));
            if (canBreak) {
                enemy.vulnerable = true;
                enemy.phase = 'recover';
                enemy.phaseTimer = 2.0;
                enemy.shieldBroken = true;
                this.shake = Math.max(this.shake, 13);
                this.shockwaves.push({ x: enemy.x, y: 350, r: 16, maxR: 138, color: '#ffe873', life: 0.42, max: 0.42 });
                this.addPopup(enemy.x, 286, 'SHIELD BREAK!', '#ffe873', 1.35);
                this.burst(enemy.x - this.camera, 352, 28, '#ffe873');
                this.music.sfx('shieldBreak');
            } else {
                this.burst(enemy.x - this.camera, 352, 8, '#cbe6ff');
                this.addPopup(enemy.x, 300, 'GUARD', '#b9d8ff', 0.9);
                this.music.sfx('guard');
                return false;
            }
        }
        enemy.hp -= rawDmg;
        enemy.hit = 0.30;
        enemy.flashRed = 0.16;
        enemy.knockback = Math.sign(enemy.x - srcX || this.player.facing) * (knockForce || 88);
        this.comboCount++;
        this.comboDecay = 2.5;
        this.maxCombo = Math.max(this.maxCombo, this.comboCount);
        this.player.overdrive = clamp(this.player.overdrive + (enemy.boss ? 22 : 14), 0, 100);
        this.hitstop = Math.max(this.hitstop, enemy.hp <= 0 ? 0.055 : (rawDmg >= 2 ? 0.042 : 0.024));
        this.shake = Math.max(this.shake, enemy.boss ? 8.5 : (rawDmg >= 2 ? 6.2 : 3.5));
        this.addPopup(enemy.x, (enemy.boss ? 310 : 368), '-' + rawDmg + (rawDmg >= 3 ? '!' : ''), rawDmg >= 2 ? '#ffe573' : '#fff', rawDmg >= 2 ? 1.25 : 1.0);
        this.burst(enemy.x - this.camera, enemy.boss ? 355 : 395, rawDmg >= 3 ? 26 : 14, color || '#38f6ff');
        // Stage 3 Storm Apex chain-lightning arcs to another nearby foe on claw finisher!
        if (!enemy.boss && this.chapter === 2 && this.form === 2 && attackKind === 'claw' && this.player.comboStep === 3) {
            const other = this.enemies.find((e) => e !== enemy && e.alive && e.dying <= 0 && !e.boss && Math.abs(e.x - enemy.x) < 180);
            if (other) {
                other.hp -= 1; other.flashRed = 0.18;
                this.burst(other.x - this.camera, 392, 12, '#78f3ff');
                this.addPopup(other.x, 356, 'ARC -1', '#78f3ff', 0.9);
                if (other.hp <= 0) { other.alive = false; this.music.sfx('ko'); }
            }
        }
        if (enemy.hp <= 0) {
            if (enemy.boss) {
                enemy.dying = 1.45;
                this.hitstop = this.reducedMotion ? 0 : 0.11;
                this.shake = 18;
                this.triggerLightning(0.95);
                this.shockwaves.push({ x: enemy.x, y: 350, r: 20, maxR: 260, color: '#ffe873', life: 0.72, max: 0.72 });
                this.showBanner('BOSS DEFEATED!', this.chapter === CHAPTERS.length - 1 ? 'STORMGLASS KEEP IS FREE!' : 'THE SKY GATE OPENS →', 2.4);
                this.music.sfx('bossExplode');
            } else {
                enemy.alive = false;
                this.burst(enemy.x - this.camera, enemy.type === 'bat' ? 355 : 400, 26, '#38f6ff');
                this.music.sfx('ko');
                if (this.form < 2 && (enemy.type === 'boar' || enemy.type === 'wolf' || Math.random() < 0.5)) {
                    this.spawnSpiritOrb(enemy.x, enemy.type === 'bat' ? 355 : 398);
                }
                if (Math.random() < this.getDifficulty().heartRate) {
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
            // Enraged Bramblebyte erupts traveling ground thorn-spikes!
            if (enraged) {
                this.groundSpikes.push({ x: enemy.x + enemy.chargeDir * 56, vx: enemy.chargeDir * 240, life: 1.8, color: '#9eff78' });
            }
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
            if (enraged) {
                this.skyBolts.push({ x: player.x, warn: 0.72, strike: 0.32, color: '#ff6ae8', friendly: false });
            }
            this.triggerLightning(0.45);
            this.shake = Math.max(this.shake, 8);
        }
    }
    updateBoss(enemy, dt, player) {
        if (!enemy.boss || Math.abs(enemy.x - player.x) > 480) return;
        if (!enemy.roared) {
            enemy.roared = true;
            this.bossEngaged = true;
            this.showBanner(enemy.name.toUpperCase(), CHAPTERS[this.chapter].bossWeakness, 2.1);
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
            enemy.shieldBroken = false;
            this.burst(enemy.x - this.camera, 346, 12, '#fff3a6');
        } else {
            enemy.phase = 'guard';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 1.25 : 1.05;
            enemy.vulnerable = false;
        }
    }
    save() {
        this.saved = {
            chapter: this.chapter,
            crystals: this.crystals,
            best: Math.max(this.saved.best, this.crystals),
            cosmetic: this.cosmetic,
            difficulty: this.difficulty,
            relics: this.relicsFound.slice()
        };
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
        if (this.transformSeq) {
            this.transformSeq.time += dt;
            if (this.transformSeq.time >= this.transformSeq.duration) this.transformSeq = null;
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
            if (dt <= this.hitstop) { this.hitstop -= dt; return; }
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
                // Next stage ALWAYS resets Iggy back to normal CYBER PUP form!
                this.resetChapter(false);
                this.save();
                this.transition = -0.8;
            }
            return;
        }
        if (this.transition < 0) { this.transition = Math.min(0, this.transition + dt); return; }

        // Animate moving platforms
        this.platforms.forEach((pl) => {
            const prevX = pl.curX, prevY = pl.curY;
            if (pl.moveX) pl.curX = pl.baseX + Math.sin(this.time * pl.speed) * pl.moveX;
            if (pl.moveY) pl.curY = pl.baseY + Math.sin(this.time * pl.speed) * pl.moveY;
            pl.dx = pl.curX - prevX;
            pl.dy = pl.curY - prevY;
        });
        // Update environmental hazards (clear rhythmic telegraphs!)
        this.hazards.forEach((hz) => {
            hz.phase = (hz.phase + dt) % hz.period;
            hz.isOn = hz.phase > hz.period - hz.active;
            hz.warning = !hz.isOn && hz.phase > hz.period - hz.active - 0.65;
        });

        const p = this.player, left = !!(this.keys.arrowleft || this.keys.a);
        const right = !!(this.keys.arrowright || this.keys.d);
        const down = !!(this.keys.arrowdown || this.keys.s);
        const fDef = this.getFormDef();
        const speed = (p.overdriveTime > 0 ? 326 : 275) + fDef.speedBonus;
        p.crouch = p.grounded && down && p.dash <= 0 && p.pounce <= 0;
        if (p.dropThrough > 0) p.dropThrough -= dt;

        if (p.dash > 0) {
            p.dash = Math.max(0, p.dash - dt);
            p.x += p.dashFacing * (this.chapter === 2 && this.form === 2 ? 780 : 700) * dt;
            if (this.frame % 2 === 0 && !this.reducedMotion) {
                this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, chapter: this.chapter, life: 0.22, max: 0.22 });
                if (this.chapter === 1 && this.form === 2) {
                    this.flameTrail.push({ x: p.x, y: p.y - 8, life: 0.9, max: 0.9 });
                }
            }
        } else if (p.pounce > 0) {
            p.pounce = Math.max(0, p.pounce - dt);
            p.x += p.facing * 380 * dt;
            if (this.frame % 3 === 0 && !this.reducedMotion) {
                this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, form: this.form, chapter: this.chapter, life: 0.18, max: 0.18 });
            }
        } else if (left !== right) {
            p.x += (right ? 1 : -1) * (p.crouch ? speed * 0.45 : speed) * dt;
            p.facing = right ? 1 : -1;
            if (p.grounded && !this.reducedMotion) {
                p.runDustTimer -= dt;
                if (p.runDustTimer <= 0) {
                    p.runDustTimer = 0.09;
                    this.particles.push({ x: p.x - p.facing * 18 - this.camera, y: p.y - 2, vx: -p.facing * 36, vy: -22 - Math.random() * 18, life: 0.28, max: 0.28, color: 'rgba(215,245,255,0.55)', size: 2.5 + Math.random() * 2 });
                }
            }
        }
        if (p.doubleJumpSpin > 0) p.doubleJumpSpin = Math.max(0, p.doubleJumpSpin - dt);
        p.dashCooldown = Math.max(0, p.dashCooldown - dt);
        p.attackCooldown = Math.max(0, p.attackCooldown - dt);
        p.comboTimer = Math.max(0, p.comboTimer - dt);
        p.overdriveTime = Math.max(0, p.overdriveTime - dt);
        p.x = clamp(p.x, 34, this.worldWidth - 36);

        const prevY = p.y;
        const wasGrounded = p.grounded;
        p.vy += (1180 + (down && !p.grounded ? 980 : 0)) * dt;
        if (down && !p.grounded && p.vy > 860) p.vy = 860;
        p.y += p.vy * dt;

        // One-way elevated platform landing check
        let landedOn = null;
        if (p.vy >= 0 && p.dropThrough <= 0) {
            for (let i = 0; i < this.platforms.length; i++) {
                const pl = this.platforms[i];
                if (p.x >= pl.curX - 10 && p.x <= pl.curX + pl.w + 10 && prevY <= pl.curY + 6 && p.y >= pl.curY) {
                    p.y = pl.curY;
                    p.x += pl.dx || 0;
                    landedOn = pl;
                    break;
                }
            }
        }
        if (!landedOn && p.y >= 430) {
            p.y = 430;
            landedOn = 'ground';
        }
        if (landedOn) {
            p.vy = 0; p.grounded = true;
            p.jumpsUsed = 0; p.doubleJumpSpin = 0;
            this.coyote = 0.1;
            if (!wasGrounded) {
                this.squash.x = 1.2; this.squash.y = 0.84;
                this.burst(p.x - this.camera, p.y - 2, down ? 14 : 7, down ? fDef.glow : 'rgba(210,255,245,0.75)');
                if (this.form === 2 && this.chapter === 0 && down) {
                    this.shockwaves.push({ x: p.x, y: p.y - 4, r: 10, maxR: 120, color: '#66ff9e', life: 0.3, max: 0.3 });
                }
            }
        } else {
            p.grounded = false;
            this.coyote = Math.max(0, this.coyote - dt);
        }
        if (this.jumpBuffer > 0) {
            this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
            if (p.grounded) this.tryJump();
        }

        // Mid-stage Checkpoint activation
        const stage = CHAPTERS[this.chapter];
        if (!this.checkpointReached && p.x >= stage.checkpointX) {
            this.checkpointReached = true;
            this.addPopup(stage.checkpointX, 315, 'CHECKPOINT!', '#4bffd6', 1.25);
            this.burst(stage.checkpointX - this.camera, 360, 26, '#4bffd6');
            this.music.sfx('checkpoint');
        }

        // Attack hit window
        if (p.attack > 0) {
            p.attack = Math.max(0, p.attack - dt);
            const attack = ATTACKS[p.attackKind] || ATTACKS.bark;
            if (!p.hitThisAttack && p.attack < p.attackDuration * 0.64) {
                p.hitThisAttack = true;
                // Break Spirit Shrines!
                this.shrines.forEach((sh) => {
                    if (!sh.broken && Math.abs(sh.x - p.x) < attack.range + 16 && (p.attackKind === 'howl' || (sh.x - p.x) * p.facing >= -12)) {
                        this.breakShrine(sh);
                    }
                });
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
                    this.damageEnemy(enemy, dmg, p.x, fDef.glow, kb, p.attackKind);
                });
            }
        } else if (!p.attackReady) p.attackReady = true;
        if (p.invuln > 0) p.invuln -= dt;

        // Player shots
        this.playerShots.forEach((s) => {
            s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
            if (Math.random() < 0.35 && !this.reducedMotion) {
                this.particles.push({ x: s.x - this.camera, y: s.y, vx: -s.vx * 0.08, vy: (Math.random() - 0.5) * 28, life: 0.22, max: 0.22, color: s.color, size: 2.5 });
            }
            this.shrines.forEach((sh) => {
                if (!sh.broken && Math.abs(sh.x - s.x) < 34 && Math.abs(GROUND_Y - 36 - s.y) < 52) {
                    this.breakShrine(sh);
                    s.life = 0;
                }
            });
            this.enemies.forEach((e) => {
                if (!e.alive || e.dying > 0 || s.hitIds.has(e)) return;
                const ey = e.boss ? 360 : (e.type === 'bat' ? 360 : 400);
                if (Math.abs(e.x - s.x) < (e.boss ? 56 : 36) && Math.abs(ey - s.y) < (e.boss ? 82 : 44)) {
                    s.hitIds.add(e);
                    if (Math.abs(s.x - (p.x + p.facing * 52)) > 96) {
                        this.damageEnemy(e, s.damage + (this.form >= 2 ? 1 : 0), s.x, s.color, 72, 'bark');
                        s.life = 0;
                    }
                }
            });
        });
        this.playerShots = this.playerShots.filter((s) => s.life > 0 && s.x > -40 && s.x < this.worldWidth + 40);

        // Solar Thunder-Dragon flame trail damages enemies
        this.flameTrail.forEach((ft) => {
            ft.life -= dt;
            this.enemies.forEach((e) => {
                if (e.alive && e.dying <= 0 && !e.boss && Math.abs(e.x - ft.x) < 28 && e.flashRed <= 0) {
                    this.damageEnemy(e, 1, ft.x, '#ff8a36', 40, 'fire');
                }
            });
        });
        this.flameTrail = this.flameTrail.filter((ft) => ft.life > 0);

        // Ground hazard damage check
        if (p.invuln <= 0 && p.y > 410) {
            this.hazards.forEach((hz) => {
                if (hz.isOn && p.x > hz.x + 8 && p.x < hz.x + hz.w - 8 && p.invuln <= 0) {
                    p.hp--; p.invuln = 1.15; p.vy = -340; p.grounded = false;
                    this.shake = 10; this.burst(p.x - this.camera, p.y - 16, 16, '#ff6b52');
                    this.addPopup(p.x, p.y - 76, 'HAZARD!', '#ff7d66', 1.1);
                    this.music.sfx('hurt');
                    if (p.hp <= 0) this.triggerGameOver();
                }
            });
        }

        // Enemies update & boss death sequence
        this.enemies.forEach((enemy) => {
            enemy.t += dt;
            if (enemy.hit > 0) enemy.hit -= dt;
            if (enemy.flashRed > 0) enemy.flashRed -= dt;
            if (!enemy.alive) return;
            if (enemy.dying > 0) {
                enemy.dying -= dt;
                if (Math.random() < 0.5) {
                    this.burst(enemy.x - this.camera + (Math.random() - 0.5) * 90, 340 + (Math.random() - 0.5) * 96, 9, Math.random() < 0.5 ? '#ffe873' : '#ff4dd2');
                    this.shake = Math.max(this.shake, 9);
                }
                if (enemy.dying <= 0) {
                    enemy.alive = false;
                    this.bossEngaged = false;
                    this.burst(enemy.x - this.camera, 355, 64, '#38f6ff');
                    this.crystals += 3; this.save();
                    this.spawnSpiritOrb(enemy.x, 360);
                    this.addPopup(enemy.x, 300, '+3 VICTORY ✦', '#ffe873', 1.35);
                }
                return;
            }
            if (enemy.knockback) {
                enemy.x += enemy.knockback * dt;
                enemy.knockback *= Math.max(0, 1 - dt * 7.2);
                if (Math.abs(enemy.knockback) < 8) enemy.knockback = 0;
            }
            const sm = this.getDifficulty().speedMul;
            const dist = p.x - enemy.x;
            if (enemy.boss) {
                this.updateBoss(enemy, dt, p);
                if (enemy.type === 'bramblebyte' && enemy.phase === 'attack') enemy.x += (enemy.chargeDir || 1) * 330 * sm * dt;
                enemy.x = clamp(enemy.x, enemy.home - 125, enemy.home + 125);
            } else if (enemy.type === 'wolf') {
                if (Math.abs(dist) < 260 && Math.abs(enemy.x - enemy.home) < 200) {
                    enemy.x += Math.sign(dist) * 118 * sm * dt;
                    enemy.dir = Math.sign(dist) || -1;
                } else {
                    enemy.x += Math.sin(enemy.t * 1.9) * 32 * sm * dt;
                    enemy.dir = Math.cos(enemy.t * 1.9) >= 0 ? 1 : -1;
                }
            } else if (enemy.type === 'boar' || enemy.type === 'golem') {
                if (Math.abs(dist) < 230 && Math.abs(enemy.x - enemy.home) < 170) {
                    enemy.x += Math.sign(dist) * (enemy.type === 'golem' ? 58 : 76) * sm * dt;
                    enemy.dir = Math.sign(dist) || -1;
                }
            } else if (enemy.type === 'skeleton' || enemy.type === 'knight') {
                const spd = enemy.type === 'skeleton' ? 92 : 70;
                if (Math.abs(dist) < 250 && Math.abs(enemy.x - enemy.home) < 190) {
                    enemy.x += Math.sign(dist) * spd * sm * dt;
                    enemy.dir = Math.sign(dist) || -1;
                } else {
                    enemy.x += Math.sin(enemy.t * 1.5) * 28 * sm * dt;
                    enemy.dir = Math.cos(enemy.t * 1.5) >= 0 ? 1 : -1;
                }
            } else if (enemy.type === 'scorpion') {
                if (Math.abs(dist) < 260 && Math.abs(enemy.x - enemy.home) < 200) {
                    enemy.x += Math.sign(dist) * 132 * sm * dt;
                    enemy.dir = Math.sign(dist) || -1;
                } else {
                    enemy.x += Math.sin(enemy.t * 2.6) * 44 * sm * dt;
                    enemy.dir = Math.cos(enemy.t * 2.6) >= 0 ? 1 : -1;
                }
            } else if (enemy.type === 'slime') {
                enemy.x += Math.sin(enemy.t * 2.2) * 58 * sm * dt;
                enemy.dir = Math.cos(enemy.t * 2.2) >= 0 ? 1 : -1;
            } else if (enemy.type === 'wraith') {
                enemy.x += Math.sin(enemy.t * 1.4) * 34 * sm * dt;
                enemy.dir = Math.sign(dist) || -1;
                enemy.phaseTimer -= dt * sm;
                if (enemy.phaseTimer <= 0 && Math.abs(dist) < 380 && Math.abs(dist) > 70) {
                    enemy.phaseTimer = 2.8 / sm;
                    this.projectiles.push({
                        x: enemy.x, y: 356 + Math.sin(enemy.t * 3.5) * 16,
                        vx: (Math.sign(dist) || -1) * 175 * this.getDifficulty().projMul,
                        vy: 0, life: 2.6, color: '#d58cff', radius: 9, type: 'orb'
                    });
                }
            } else {
                const range = enemy.type === 'bat' ? 110 : 72;
                if (Math.abs(enemy.x - p.x) < range && Math.abs(enemy.x - enemy.home) < 150) {
                    enemy.x += Math.sign(p.x - enemy.x) * 46 * sm * dt;
                } else {
                    enemy.x += Math.sin(enemy.t * 1.3) * 10 * sm * dt;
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

        // Boss ground spikes & sky bolts
        this.groundSpikes.forEach((gs) => {
            gs.x += gs.vx * dt; gs.life -= dt;
            if (gs.life > 0 && Math.abs(gs.x - p.x) < 24 && p.y > 395 && p.invuln <= 0) {
                p.hp--; p.invuln = 1.1; p.vy = -280; p.grounded = false;
                this.shake = 9; this.music.sfx('hurt');
                if (p.hp <= 0) this.triggerGameOver();
            }
        });
        this.groundSpikes = this.groundSpikes.filter((gs) => gs.life > 0);
        this.skyBolts.forEach((sb) => {
            if (sb.warn > 0) { sb.warn -= dt; return; }
            sb.strike -= dt;
            if (sb.friendly) {
                this.enemies.forEach((e) => {
                    if (e.alive && e.dying <= 0 && !sb.hit && Math.abs(e.x - sb.x) < 58) {
                        sb.hit = true;
                        this.damageEnemy(e, 2, sb.x, '#78f3ff', 90, 'howl');
                    }
                });
            } else if (!sb.hit && Math.abs(p.x - sb.x) < 36 && p.invuln <= 0) {
                sb.hit = true; p.hp--; p.invuln = 1.1; this.shake = 10; this.music.sfx('hurt');
                if (p.hp <= 0) this.triggerGameOver();
            }
        });
        this.skyBolts = this.skyBolts.filter((sb) => sb.strike > 0);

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
            if (!item.got && Math.abs(item.x - p.x) < 34 && Math.abs(item.y - (p.y - 20)) < 68) {
                const cm = this.getDifficulty().crystalMul || 1;
                item.got = true; this.crystals += cm; p.overdrive = clamp(p.overdrive + 20, 0, 100);
                this.burst(item.x - this.camera, item.y, 18, '#ffe88b');
                this.addPopup(item.x, item.y - 18, item.secret ? 'SECRET ✦ +' + cm + '!' : '+' + cm + ' ✦', '#ffe88b', item.secret ? 1.2 : 1.0);
                this.music.sfx('crystal');
                this.save();
            }
        });

        // Secret CyberCritter Academy Relic pickup!
        if (this.stageRelic && !this.stageRelic.got && Math.abs(this.stageRelic.x - p.x) < 38 && Math.abs(this.stageRelic.y - (p.y - 22)) < 64) {
            this.stageRelic.got = true;
            if (!this.relicsFound.includes(this.stageRelic.id)) this.relicsFound.push(this.stageRelic.id);
            this.crystals += 2;
            p.overdrive = clamp(p.overdrive + 35, 0, 100);
            this.burst(this.stageRelic.x - this.camera, this.stageRelic.y, 32, '#38f6ff');
            this.showBanner('CYBER RELIC: ' + this.stageRelic.title.toUpperCase(), this.stageRelic.tip, 3.2);
            this.addPopup(this.stageRelic.x, this.stageRelic.y - 22, 'RELIC +2✦', '#78f3ff', 1.25);
            this.music.sfx('relic');
            this.save();
        }

        this.spiritOrbs.forEach((orb) => {
            orb.life -= dt; orb.vy += 680 * dt; orb.y += orb.vy * dt;
            if (orb.y > 392) { orb.y = 392; orb.vy = -Math.abs(orb.vy) * 0.45; }
            if (orb.life > 0 && Math.abs(orb.x - p.x) < 42 && Math.abs(orb.y - (p.y - 30)) < 68) {
                orb.life = 0; this.collectSpiritOrb(orb);
            }
        });
        this.spiritOrbs = this.spiritOrbs.filter((orb) => orb.life > 0);

        this.heartDrops.forEach((hd) => {
            hd.life -= dt; hd.vy += 640 * dt; hd.y += hd.vy * dt;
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

        if (this.chapter === 2 && !this.reducedMotion && Math.random() < dt * 0.16) {
            this.triggerLightning(0.35);
        }

        this.gateOpen = this.enemies.every((enemy) => !enemy.alive);
        if (p.x > this.worldWidth - 54 && this.gateOpen) {
            this.transition = 0.75;
            this.burst(W / 2, H / 2, 55, CHAPTERS[this.chapter].accent);
            this.save();
        } else if (p.x > this.worldWidth - 54) p.x = this.worldWidth - 54;
        this.camera = clamp(p.x - W * 0.36, 0, this.worldWidth - W);

        this.afterimages.forEach((a) => { a.life -= dt; });
        this.afterimages = this.afterimages.filter((a) => a.life > 0);
        this.jumpRings.forEach((r) => { r.life -= dt; });
        this.jumpRings = this.jumpRings.filter((r) => r.life > 0);
        this.shockwaves.forEach((sw) => { sw.life -= dt; sw.r = lerp(12, sw.maxR, 1 - sw.life / sw.max); });
        this.shockwaves = this.shockwaves.filter((sw) => sw.life > 0);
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
                x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 42,
                life: (0.28 + Math.random() * 0.52) * motionScale, max: 0.85, color, size: 2 + Math.random() * 4.5
            });
        }
        if (this.particles.length > 280) this.particles.splice(0, this.particles.length - 280);
    }
    tick(now) {
        if (!this.canvas.isConnected) return;
        const win = this.canvas.closest('.pc-win');
        if (win && !win.classList.contains('on')) {
            this.last = now; this.music.pause();
            this.hiddenTimer = setTimeout(() => { this.hiddenTimer = null; this.tick(performance.now()); }, 200);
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
        g.addColorStop(0, pal[0]); g.addColorStop(0.55, pal[1]); g.addColorStop(1, pal[2]);
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        if (chapter.kind !== 'ruins' || this.bossEngaged) {
            for (let i = 0; i < 48; i++) {
                const sx = ((i * 97 + 31) - this.camera * 0.04) % W;
                const sy = 18 + (i * 53) % 175;
                c.globalAlpha = 0.35 + Math.sin(this.time * 2.4 + i) * 0.35;
                c.fillStyle = i % 5 === 0 ? '#8ef7ff' : '#fff';
                c.fillRect((sx + W) % W, sy, i % 4 === 0 ? 2.4 : 1.5, i % 4 === 0 ? 2.4 : 1.5);
            }
            c.globalAlpha = 1;
        }
        const moonX = 760 - this.camera * 0.06, moonY = chapter.kind === 'ruins' ? 120 : 94;
        const moonCol = this.bossEngaged && chapter.kind === 'castle' ? '#ff9db8'
            : chapter.kind === 'ruins' ? '#ffe099' : '#e0f7ff';
        const halo = c.createRadialGradient(moonX, moonY, 16, moonX, moonY, 134);
        halo.addColorStop(0, moonCol);
        halo.addColorStop(0.38, chapter.kind === 'ruins' ? 'rgba(255,190,110,0.36)' : 'rgba(110,225,255,0.30)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = halo; c.beginPath(); c.arc(moonX, moonY, 134, 0, Math.PI * 2); c.fill();
        c.fillStyle = moonCol; c.beginPath(); c.arc(moonX, moonY, 44, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.08)';
        c.beginPath(); c.arc(moonX - 14, moonY - 10, 9, 0, Math.PI * 2); c.arc(moonX + 12, moonY + 11, 11, 0, Math.PI * 2); c.arc(moonX + 8, moonY - 16, 5, 0, Math.PI * 2); c.fill();

        for (let i = 0; i < 6; i++) {
            const cx = ((i * 215 + this.time * (9 + i * 2) - this.camera * 0.07) % (W + 280) + W + 280) % (W + 280) - 140;
            const cy = 58 + (i % 3) * 44;
            c.fillStyle = chapter.kind === 'castle' ? 'rgba(92,50,122,0.40)'
                : chapter.kind === 'ruins' ? 'rgba(255,212,155,0.24)' : 'rgba(115,235,235,0.16)';
            c.beginPath(); c.ellipse(cx, cy, 86, 17, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(cx - 28, cy - 8, 36, 15, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(cx + 26, cy - 6, 44, 14, 0, 0, Math.PI * 2); c.fill();
        }
        for (let i = -1; i < 8; i++) {
            const x = i * 185 - (this.camera * 0.14 % 185);
            const peak = 160 + ((i + 8) % 3) * 34;
            this.polygon([[x - 105, 362], [x + 12, peak], [x + 128, 362]], chapter.far);
            this.polygon([[x + 12, peak], [x + 44, peak + 48], [x + 14, peak + 58], [x - 12, peak + 38]],
                chapter.kind === 'ruins' ? 'rgba(255,210,145,0.34)' : 'rgba(165,245,255,0.26)');
        }
        const fog = c.createLinearGradient(0, 260, 0, 385);
        fog.addColorStop(0, 'rgba(0,0,0,0)');
        fog.addColorStop(1, chapter.kind === 'ruins' ? 'rgba(235,160,95,0.28)' : chapter.kind === 'castle' ? 'rgba(120,45,155,0.32)' : 'rgba(65,210,195,0.24)');
        c.fillStyle = fog; c.fillRect(0, 260, W, 125);
        c.fillStyle = chapter.hill;
        for (let i = -1; i < 8; i++) {
            const x = i * 240 - (this.camera * 0.28 % 240);
            c.beginPath(); c.ellipse(x + 115, 368, 175, 76 + ((i + 8) % 2) * 20, 0, Math.PI, 0); c.fill();
        }
    }
    drawForest(chapter) {
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            for (let i = -1; i < 8; i++) {
                const x = i * 168 - (this.camera * 0.56 % 168);
                const sway = Math.sin(this.time * 1.4 + i * 1.3) * 4;
                this.polygon([
                    [x + 18, GROUND_Y], [x + 36, GROUND_Y - 22], [x + 41, 290], [x + 34, 190],
                    [x + 76, 185], [x + 69, 290], [x + 76, GROUND_Y - 24], [x + 98, GROUND_Y]
                ], '#1d1822', '#0b0a12', 2);
                c.strokeStyle = 'rgba(72,240,218,0.28)'; c.lineWidth = 2.5;
                c.beginPath(); c.moveTo(x + 74, 192); c.quadraticCurveTo(x + 70, 300, x + 90, GROUND_Y - 4); c.stroke();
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
                c.strokeStyle = 'rgba(72,240,205,0.42)'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + 88 + sway, 186); c.quadraticCurveTo(x + 92 + sway * 1.8, 244, x + 98 + sway * 2.2, 276); c.stroke();
                c.fillStyle = '#a8ffea';
                c.beginPath(); c.arc(x + 98 + sway * 2.2, 278, 2.5, 0, Math.PI * 2); c.fill();
            }
        } else if (chapter.kind === 'ruins') {
            for (let i = -1; i < 6; i++) {
                const x = i * 225 - (this.camera * 0.52 % 225) + 30;
                c.fillStyle = '#5c4132'; c.fillRect(x, 168, 34, 264);
                c.fillStyle = '#b4865b'; c.fillRect(x + 4, 174, 8, 250);
                c.fillStyle = '#8b6344'; c.fillRect(x - 16, 158, 66, 20);
                c.fillStyle = '#c89b6e'; c.fillRect(x - 8, 146, 50, 12);
                c.strokeStyle = 'rgba(255,190,90,0.65)'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + 17, 232); c.lineTo(x + 25, 246); c.lineTo(x + 17, 260); c.lineTo(x + 9, 246); c.closePath(); c.stroke();
                const shaft = c.createLinearGradient(x + 60, 110, x - 30, GROUND_Y);
                shaft.addColorStop(0, 'rgba(255,220,145,0.16)'); shaft.addColorStop(1, 'rgba(255,220,145,0)');
                this.polygon([[x + 58, 110], [x + 108, 110], [x + 28, GROUND_Y], [x - 22, GROUND_Y]], shaft);
            }
        } else {
            const castleX = 360 - this.camera * 0.34;
            c.fillStyle = '#141028';
            c.fillRect(castleX, 138, 420, 294);
            c.fillRect(castleX - 58, 194, 68, 238);
            c.fillRect(castleX + 412, 186, 68, 246);
            for (let i = 0; i < 4; i++) {
                const tx = castleX + i * 124, th = i % 2 === 0 ? 112 : 84;
                c.fillStyle = '#191433'; c.fillRect(tx, th, 56, 128);
                this.polygon([[tx - 10, th + 4], [tx + 28, th - 64], [tx + 66, th + 4]], '#2d1e54', '#0b081a', 2);
                c.fillStyle = i % 2 === 0 ? '#ff6ad5' : '#6aefff';
                c.beginPath(); c.arc(tx + 28, th + 42, 10, Math.PI, 0); c.lineTo(tx + 38, th + 68); c.lineTo(tx + 18, th + 68); c.closePath(); c.fill();
            }
            const rx = castleX + 210, ry = 248;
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
        }
    }
    drawGround(chapter) {
        const c = this.ctx;
        const grd = c.createLinearGradient(0, GROUND_Y, 0, H);
        grd.addColorStop(0, chapter.ground); grd.addColorStop(1, '#070a14');
        c.fillStyle = grd; c.fillRect(0, GROUND_Y, W, H - GROUND_Y);
        c.fillStyle = chapter.groundEdge; c.fillRect(0, GROUND_Y, W, 6);
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, GROUND_Y, W, 2);
        const tileW = 64;
        for (let i = -1; i < Math.ceil(W / tileW) + 2; i++) {
            const x = i * tileW - (this.camera % tileW);
            c.strokeStyle = 'rgba(0,0,0,0.36)'; c.lineWidth = 2;
            c.strokeRect(x, GROUND_Y + 6, tileW, 24);
            c.strokeRect(x - tileW / 2, GROUND_Y + 30, tileW, 26);
        }
        for (let i = 0; i < 24; i++) {
            const x = ((i * 87 - this.camera * 0.98) % (W + 70) + W + 70) % (W + 70) - 20;
            const sway = Math.sin(this.time * 3.4 + i) * 3;
            c.strokeStyle = chapter.kind === 'castle' ? '#7a98ff' : chapter.kind === 'ruins' ? '#d9b578' : '#43f0b0';
            c.lineWidth = 2;
            c.beginPath(); c.moveTo(x, GROUND_Y + 2); c.quadraticCurveTo(x + sway, GROUND_Y - 12, x + sway * 1.4, GROUND_Y - 18 - (i % 3) * 4); c.stroke();
        }
    }
    drawPlatforms(chapter) {
        const c = this.ctx;
        this.platforms.forEach((pl) => {
            const x = pl.curX - this.camera, y = pl.curY;
            if (x + pl.w < -30 || x > W + 30) return;
            c.save();
            // Grounded shadow beneath floating platform
            c.fillStyle = 'rgba(0,0,0,0.28)';
            c.beginPath(); c.roundRect(x + 4, y + 8, pl.w - 8, 12, 6); c.fill();
            const topCol = pl.kind === 'bough' ? '#4be3a6' : pl.kind === 'sandstone' ? '#ffd285' : pl.kind === 'glass' ? '#84efff' : '#ff98f2';
            const bodyCol = pl.kind === 'bough' ? '#1e4234' : pl.kind === 'sandstone' ? '#5e402d' : pl.kind === 'glass' ? '#1e2c52' : '#35224e';
            c.fillStyle = bodyCol; c.strokeStyle = '#090e1a'; c.lineWidth = 2;
            c.beginPath(); c.roundRect(x, y, pl.w, 16, 6); c.fill(); c.stroke();
            c.fillStyle = topCol; c.beginPath(); c.roundRect(x + 2, y, pl.w - 4, 5, [5, 5, 0, 0]); c.fill();
            // Moving platform glowing core indicator
            if (pl.moveX || pl.moveY) {
                c.fillStyle = chapter.accent2;
                c.beginPath(); c.arc(x + pl.w / 2, y + 10, 3.2, 0, Math.PI * 2); c.fill();
            }
            c.restore();
        });
    }
    drawShrines(chapter) {
        const c = this.ctx;
        this.shrines.forEach((sh) => {
            const x = sh.x - this.camera;
            if (x < -60 || x > W + 60) return;
            c.save(); c.translate(x, GROUND_Y);
            if (sh.broken) {
                this.polygon([[-18, 0], [-14, -12], [0, -8], [14, -14], [18, 0]], '#2d3748', '#0d111a', 1.8);
                c.restore(); return;
            }
            const pulse = 0.8 + Math.sin(this.time * 6 + sh.id) * 0.2;
            const orbCol = sh.drop === 'orb' ? '#ff64e8' : sh.drop === 'heart' ? '#ff5c8a' : '#ffe873';
            this.polygon([[-20, 0], [-14, -36], [14, -36], [20, 0]], '#334155', '#0a0f1d', 2);
            this.polygon([[-16, -36], [-22, -48], [22, -48], [16, -36]], '#475569', '#0a0f1d', 2);
            c.shadowColor = orbCol; c.shadowBlur = 18 * pulse;
            c.fillStyle = orbCol;
            c.beginPath(); c.arc(0, -64 + Math.sin(this.time * 4 + sh.id) * 3, 10 * pulse, 0, Math.PI * 2); c.fill();
            c.shadowBlur = 0;
            c.fillStyle = '#fff'; c.font = 'bold 9px system-ui'; c.textAlign = 'center';
            c.fillText('HIT', 0, -80);
            c.restore();
        });
    }
    drawHazards() {
        const c = this.ctx;
        this.hazards.forEach((hz) => {
            const x = hz.x - this.camera;
            if (x + hz.w < -20 || x > W + 20) return;
            const col = hz.kind === 'flame' ? '#ff7d3b' : hz.kind === 'spark' ? '#70e8ff' : '#85ff70';
            c.save();
            // Metallic grate vent
            c.fillStyle = '#181c29'; c.fillRect(x, GROUND_Y - 4, hz.w, 10);
            if (hz.warning) {
                c.globalAlpha = 0.45 + Math.sin(this.time * 28) * 0.35;
                c.fillStyle = col; c.fillRect(x + 4, GROUND_Y - 6, hz.w - 8, 5);
                c.globalAlpha = 1;
            }
            if (hz.isOn) {
                c.shadowColor = col; c.shadowBlur = 16;
                for (let k = 0; k < 4; k++) {
                    const bx = x + 12 + k * ((hz.w - 24) / 3);
                    const bh = 28 + Math.sin(this.time * 22 + k * 2) * 10;
                    this.polygon([[bx - 8, GROUND_Y], [bx, GROUND_Y - bh], [bx + 8, GROUND_Y]], col, '#fff', 1.2);
                }
                c.shadowBlur = 0;
            }
            c.restore();
        });
    }
    drawCheckpointAndRelic(chapter) {
        const c = this.ctx;
        // Mid-stage Checkpoint Beacon
        const cx = chapter.checkpointX - this.camera;
        if (cx > -50 && cx < W + 50) {
            c.save(); c.translate(cx, GROUND_Y);
            c.fillStyle = '#253147'; c.fillRect(-5, -72, 10, 72);
            const lit = this.checkpointReached;
            const col = lit ? '#4bffd6' : '#64748b';
            c.shadowColor = lit ? '#4bffd6' : 'transparent'; c.shadowBlur = lit ? 18 : 0;
            this.polygon([[5, -68], [34, -56], [5, -44]], col, '#0b1220', 2);
            c.shadowBlur = 0;
            c.fillStyle = lit ? '#eafffb' : '#94a3b8'; c.font = 'bold 9px system-ui'; c.textAlign = 'center';
            c.fillText(lit ? 'SAVED' : 'CHECK', 0, -78);
            c.restore();
        }
        // Secret CyberCritter Academy Relic!
        if (this.stageRelic && !this.stageRelic.got) {
            const rx = this.stageRelic.x - this.camera, ry = this.stageRelic.y + Math.sin(this.time * 3.8) * 7;
            if (rx > -40 && rx < W + 40) {
                c.save(); c.translate(rx, ry);
                c.shadowColor = '#38f6ff'; c.shadowBlur = 22;
                this.polygon([[0, -18], [15, -6], [11, 14], [0, 20], [-11, 14], [-15, -6]], '#0ea5e9', '#e0faff', 2.2);
                c.shadowBlur = 0;
                c.fillStyle = '#ffe873'; c.font = 'bold 11px system-ui'; c.textAlign = 'center';
                c.fillText('🛡', 0, 5);
                c.fillStyle = '#9cfbff'; c.font = 'bold 9px system-ui';
                c.fillText('RELIC', 0, -24);
                c.restore();
            }
        }
    }
    drawSceneDetails(chapter) {
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            for (let i = -1; i < 7; i++) {
                const x = i * 195 - (this.camera * 0.85 % 195);
                c.fillStyle = '#0e2b27'; c.beginPath(); c.ellipse(x + 30, GROUND_Y, 54, 24, 0, Math.PI, Math.PI * 2); c.fill();
                if (i % 2 === 0) {
                    const lx = x + 130, ly = GROUND_Y - 38;
                    c.fillStyle = '#202b3d'; c.fillRect(lx - 3, ly, 6, 38);
                    c.fillStyle = 'rgba(72,246,255,0.22)'; c.beginPath(); c.arc(lx, ly - 4, 18, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#9cfbff'; c.beginPath(); c.arc(lx, ly - 4, 5.5, 0, Math.PI * 2); c.fill();
                }
            }
        } else if (chapter.kind === 'ruins') {
            for (let i = -1; i < 8; i++) {
                const x = i * 165 - (this.camera * 0.92 % 165);
                c.fillStyle = '#5e4532'; c.beginPath(); c.ellipse(x + 28, GROUND_Y + 2, 32, 9, -0.05, 0, Math.PI * 2); c.fill();
            }
        } else {
            for (let i = -1; i < 7; i++) {
                const x = i * 165 - (this.camera * 0.9 % 165);
                this.polygon([[x + 20, GROUND_Y], [x + 32, GROUND_Y - 38], [x + 44, GROUND_Y]], '#4fa9ff');
                this.polygon([[x + 26, GROUND_Y], [x + 32, GROUND_Y - 31], [x + 38, GROUND_Y]], '#d6fbff');
            }
        }
        const gx = this.worldWidth - 78 - this.camera;
        if (gx > -90 && gx < W + 110) {
            c.save(); c.translate(gx, GROUND_Y);
            const gCol = this.gateOpen ? '#38f6ff' : '#4a5c78';
            this.polygon([[-50, 0], [-44, -14], [44, -14], [50, 0]], '#1f2838', '#0b0f18', 2);
            this.polygon([[-42, -14], [-38, -148], [-18, -148], [-20, -14]], '#2b364a', '#0b0f18', 2);
            this.polygon([[20, -14], [18, -148], [38, -148], [42, -14]], '#2b364a', '#0b0f18', 2);
            this.polygon([[-52, -144], [-46, -166], [0, -180], [46, -166], [52, -144]], '#36435a', '#0b0f18', 2.5);
            this.polygon([[-12, -168], [0, -190], [12, -168], [0, -152]], '#475569', gCol, 2);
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
            c.strokeStyle = 'rgba(170,225,255,0.28)'; c.lineWidth = 1.4;
            for (let i = 0; i < 36; i++) {
                const x = ((i * 43 - this.time * 210 - this.camera * 0.18) % (W + 40) + W + 40) % (W + 40);
                const y = (i * 59 + this.time * 520) % GROUND_Y;
                c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 18); c.stroke();
            }
        }
        if (this.lightningBolt) {
            c.save(); c.strokeStyle = '#ffffff'; c.shadowColor = '#38f6ff'; c.shadowBlur = 22; c.lineWidth = 4;
            c.globalAlpha = clamp(this.lightningBolt.life / 0.24, 0, 1);
            c.beginPath(); this.lightningBolt.pts.forEach(([lx, ly], idx) => idx === 0 ? c.moveTo(lx, ly) : c.lineTo(lx, ly)); c.stroke();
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
        c.shadowColor = item.secret ? '#6cf6ff' : '#ffe873'; c.shadowBlur = 18;
        this.polygon([[0,-16],[12,-4],[9,12],[0,17],[-9,12],[-12,-4]], item.secret ? '#6cf6ff' : '#ffe873', '#fffbe0', 2);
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
        c.scale(pulse, pulse); c.fillStyle = '#ff4d7d'; c.strokeStyle = '#fff'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(0, 9);
        c.bezierCurveTo(-13, 1, -13, -11, -5, -11); c.bezierCurveTo(-1, -11, 0, -7, 0, -6);
        c.bezierCurveTo(0, -7, 1, -11, 5, -11); c.bezierCurveTo(13, -11, 13, 1, 0, 9);
        c.closePath(); c.fill(); c.stroke();
        c.restore();
    }
    drawSpiritOrb(orb) {
        const c = this.ctx, x = orb.x - this.camera, y = orb.y + Math.sin(this.time * 5 + orb.bob) * 5;
        if (x < -40 || x > W + 40) return;
        const fDef = this.getFormDef(2);
        c.save(); c.translate(x, y);
        const pulse = 1 + Math.sin(this.time * 10) * 0.15;
        const g = c.createRadialGradient(0, 0, 2, 0, 0, 24 * pulse);
        g.addColorStop(0, '#fff'); g.addColorStop(0.38, fDef.accent); g.addColorStop(0.75, fDef.glow); g.addColorStop(1, 'rgba(56,246,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, 24 * pulse, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, 12 * pulse, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#fff'; c.font = 'bold 9px system-ui'; c.textAlign = 'center';
        c.fillText('ORB', 0, -18);
        c.restore();
    }
    drawWireframeSphere(x, y, r, color) {
        const c = this.ctx;
        c.save(); c.translate(x, y);
        c.shadowColor = color; c.shadowBlur = 22;
        const g = c.createRadialGradient(-r * 0.25, -r * 0.25, 1, 0, 0, r * 1.4);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, color); g.addColorStop(1, 'rgba(56,246,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e6ffff'; c.lineWidth = 2.2;
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
        const rot = this.time * 9;
        c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.4;
        c.beginPath(); c.ellipse(0, 0, r, r * Math.abs(Math.cos(rot)), 0, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.ellipse(0, 0, r * Math.abs(Math.sin(rot * 0.9)), r, 0, 0, Math.PI * 2); c.stroke();
        c.restore();
    }
    drawProjectile(orb) {
        const c = this.ctx, x = orb.x - this.camera, y = orb.y;
        if (x < -40 || x > W + 40) return;
        c.save(); c.translate(x, y); c.shadowColor = orb.color; c.shadowBlur = 22;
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
            c.fillStyle = 'rgba(0,0,0,0.42)';
            c.beginPath(); c.ellipse(0, 12, 72, 13, 0, 0, Math.PI * 2); c.fill();
            if (enemy.phase === 'tell') {
                c.strokeStyle = enraged ? '#ff4d6d' : '#ffe873'; c.lineWidth = 5;
                c.globalAlpha = 0.55 + Math.sin(enemy.t * 20) * 0.35;
                c.beginPath(); c.ellipse(0, 10, 86 + Math.sin(enemy.t * 14) * 8, 19, 0, 0, Math.PI * 2); c.stroke();
                c.globalAlpha = 1;
            }
            if (enemy.vulnerable) {
                c.strokeStyle = '#fff394'; c.lineWidth = 5; c.shadowColor = '#ffe873'; c.shadowBlur = 18;
                c.beginPath(); c.ellipse(0, -56, 70 * pulse, 90 * pulse, 0, 0, Math.PI * 2); c.stroke();
                c.shadowBlur = 0;
            }
            if (enemy.type === 'bramblebyte') {
                const armSwing = Math.sin(enemy.t * (enemy.phase === 'tell' ? 14 : 3.2)) * 9;
                const bDark = hitTint ? '#a81d3d' : '#1e3024', bMid = hitTint ? '#ff4d6d' : '#355c3f', bLite = hitTint ? '#ff99aa' : '#63b862';
                this.polygon([[-36, 12], [-42, -18], [-16, -24], [-10, 12]], bDark, '#0c1610', 3);
                this.polygon([[10, 12], [16, -24], [42, -18], [36, 12]], bDark, '#0c1610', 3);
                this.polygon([[-42, -74], [-74, -52 + armSwing], [-84, -10 + armSwing], [-64, 4 + armSwing], [-56, -26 + armSwing], [-34, -46]], bMid, '#0c1610', 3);
                this.polygon([[42, -74], [74, -52 - armSwing], [84, -10 - armSwing], [64, 4 - armSwing], [56, -26 - armSwing], [34, -46]], bMid, '#0c1610', 3);
                this.polygon([[-48, -82], [-34, -108], [0, -116], [34, -108], [48, -82], [38, -22], [0, -8], [-38, -22]], bMid, '#0c1610', 3.5);
                this.polygon([[-52, -78], [-32, -106], [0, -96], [32, -106], [52, -78], [26, -68], [0, -76], [-26, -68]], bLite, '#0c1610', 2);
                [-1, 1].forEach((s) => this.polygon([[s * 22, -104], [s * 54, -138], [s * 42, -112], [s * 62, -124], [s * 34, -96]], '#263b29', '#0c1610', 2.5));
                c.fillStyle = '#0d1a13'; c.fillRect(-30, -84, 60, 20);
                c.fillStyle = enraged ? '#ff4d6d' : '#b8ff75';
                this.polygon([[-24, -79], [-6, -72], [-22, -68]], c.fillStyle);
                this.polygon([[24, -79], [6, -72], [22, -68]], c.fillStyle);
                if (enemy.vulnerable || enemy.phase === 'tell') {
                    this.polygon([[-22, -52], [0, -58], [22, -52], [18, -22], [0, -16], [-18, -22]], '#0c1f24', '#ffe873', 2.5);
                    c.shadowColor = '#38f6ff'; c.shadowBlur = 24;
                    c.fillStyle = '#38f6ff'; c.beginPath(); c.arc(0, -37, 13 * pulse, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -37, 6, 0, Math.PI * 2); c.fill();
                    c.shadowBlur = 0;
                } else {
                    c.strokeStyle = '#92f088'; c.lineWidth = 4;
                    c.beginPath(); c.moveTo(-24, -50); c.lineTo(0, -36); c.lineTo(24, -50); c.moveTo(-22, -28); c.lineTo(0, -36); c.lineTo(22, -28); c.stroke();
                }
            } else if (enemy.type === 'echo-sentinel') {
                c.translate(0, Math.sin(enemy.t * 3.2) * 5);
                [-1, 1].forEach((side) => {
                    const mx = side * (78 + Math.sin(enemy.t * (enraged ? 6 : 3.2) + side) * 8);
                    this.polygon([[mx - 11, -86], [mx + 11, -86], [mx + 14, -22], [mx - 14, -22]], '#b88b5a', '#2b1c12', 2.5);
                    c.fillStyle = '#38f6ff'; c.fillRect(mx - 3, -72, 6, 36);
                });
                this.polygon([[-62, -96], [-44, -124], [0, -138], [44, -124], [62, -96], [44, -54], [-44, -54]], hitTint ? '#ff4d6d' : '#1e3c5c', '#211810', 3);
                [-40, -24, -8, 8, 24, 40].forEach((sx) => {
                    c.strokeStyle = '#ffd68a'; c.lineWidth = 4;
                    c.beginPath(); c.moveTo(sx * 0.7, -128); c.lineTo(sx * 1.15, -72); c.stroke();
                });
                this.polygon([[-46, -64], [0, -82], [46, -64], [38, -12], [0, 8], [-38, -12]], hitTint ? '#ff6464' : '#c99b63', '#2b1c12', 3);
                this.polygon([[-22, -104], [22, -104], [16, -68], [0, -60], [-16, -68]], hitTint ? '#ff99aa' : '#e6be82', '#2b1c12', 2.5);
                c.fillStyle = enraged ? '#ff4d6d' : '#38f6ff';
                this.polygon([[-17, -92], [-4, -86], [-15, -83]], c.fillStyle);
                this.polygon([[17, -92], [4, -86], [15, -83]], c.fillStyle);
                c.shadowColor = enemy.vulnerable ? '#ffe873' : '#38f6ff'; c.shadowBlur = enemy.vulnerable ? 24 : 12;
                this.polygon([[0, -40], [16, -24], [0, -8], [-16, -24]], enemy.vulnerable ? '#fff8b0' : '#38f6ff', '#2b1c12', 2);
                c.shadowBlur = 0;
            } else {
                c.translate(0, Math.sin(enemy.t * 3.8) * 4);
                c.strokeStyle = enraged ? '#ff4dd2' : '#38f6ff'; c.lineWidth = 3.5;
                c.beginPath(); c.ellipse(0, -68, 76 * pulse, 92, enemy.t * 0.35, 0, Math.PI * 2); c.stroke();
                const wave = Math.sin(enemy.t * 7) * 12;
                this.polygon([[-42, -96], [-86, -4 + wave], [-52, 8], [-22, -12]], '#1e103d', '#0b081a', 2);
                this.polygon([[42, -96], [86, -4 - wave], [52, 8], [22, -12]], '#1e103d', '#0b081a', 2);
                this.polygon([[66, -142], [76, -128], [62, -26], [54, -26]], '#c8f3ff', '#1b2c68', 2);
                this.polygon([[-66, -98], [-44, -112], [-22, -92], [-42, -64]], hitTint ? '#ff4d6d' : '#394682', '#0b0e20', 3);
                this.polygon([[66, -98], [44, -112], [22, -92], [42, -64]], hitTint ? '#ff4d6d' : '#394682', '#0b0e20', 3);
                this.polygon([[-40, -96], [40, -96], [30, -24], [0, 8], [-30, -24]], hitTint ? '#ff4d6d' : '#2a3263', '#0b0e20', 3.5);
                this.polygon([[-22, -96], [-20, -132], [0, -142], [20, -132], [22, -96], [0, -86]], hitTint ? '#ff6464' : '#4a5aa3', '#0b0e20', 3);
                this.polygon([[-20, -124], [-42, -152], [-12, -134]], '#b9d0ff', '#0b0e20', 2);
                this.polygon([[20, -124], [42, -152], [12, -134]], '#b9d0ff', '#0b0e20', 2);
                c.fillStyle = '#090c1a'; c.fillRect(-14, -116, 28, 12);
                c.fillStyle = enraged ? '#ff4d6d' : '#38f6ff';
                c.fillRect(-12, -112, 9, 4); c.fillRect(3, -112, 9, 4);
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
            c.restore(); return;
        }
        if (enemy.type === 'bat') {
            const flap = Math.sin(enemy.t * 15) * 14;
            [-1, 1].forEach((s) => {
                c.fillStyle = hitTint ? '#ff4d6d' : '#2b1c4a'; c.strokeStyle = '#0d071c'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(s * 8, -4); c.quadraticCurveTo(s * 28, -28 - flap, s * 50, -14 - flap);
                c.quadraticCurveTo(s * 38, 0 - flap * 0.4, s * 32, 10 - flap * 0.3); c.quadraticCurveTo(s * 10, 4, s * 6, 8);
                c.closePath(); c.fill(); c.stroke();
            });
            c.fillStyle = hitTint ? '#ff99aa' : '#583478'; c.beginPath(); c.ellipse(0, 0, 16, 18, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ff4d6d'; this.polygon([[-10, -5], [-2, -2], [-9, 1]], '#ff4d6d'); this.polygon([[10, -5], [2, -2], [9, 1]], '#ff4d6d');
        } else if (enemy.type === 'wolf') {
            c.scale(-(enemy.dir || -1), 1);
            const run = Math.sin(enemy.t * 17) * 9;
            this.polygon([[-26, -22], [-48, -32], [-42, -18], [-24, -14]], '#341e58', '#120826', 2);
            this.polygon([[-22, -10], [-30 - run, 12], [-22 - run, 12], [-14, -8]], '#2e1a4f', '#120826', 2);
            this.polygon([[14, -10], [22 + run, 12], [30 + run, 12], [22, -10]], '#2e1a4f', '#120826', 2);
            this.polygon([[-28, -14], [-22, -30], [18, -32], [26, -12], [8, -8], [-18, -8]], hitTint ? '#ff4d6d' : '#4a2b78', '#120826', 2.2);
            this.polygon([[16, -30], [44, -20], [36, -12], [26, -14], [38, -8], [18, -10]], hitTint ? '#ff99aa' : '#6540a0', '#120826', 2);
            c.fillStyle = '#ffe873'; this.polygon([[24, -24], [32, -21], [25, -18]], '#ffe873');
        } else if (enemy.type === 'boar') {
            c.scale(-(enemy.dir || -1), 1);
            const stomp = Math.abs(Math.sin(enemy.t * 9)) * 3;
            this.polygon([[-22, -8], [-24, 12], [-14, 12], [-12, -8]], '#262033', '#0e0b18', 2);
            this.polygon([[12, -8], [14, 12], [24, 12], [22, -8]], '#262033', '#0e0b18', 2);
            this.polygon([[-34, -12], [-28, -42 - stomp], [12, -46 - stomp], [34, -24], [30, -8], [-20, -6]], hitTint ? '#ff4d6d' : '#3a324d', '#0e0b18', 2.6);
            this.polygon([[26, -16], [50, -32], [42, -8], [26, -10]], '#ffe8a8', '#14101a', 2);
            c.fillStyle = '#ff4d6d'; this.polygon([[18, -30], [28, -26], [20, -22]], '#ff4d6d');
        } else if (enemy.type === 'skeleton') {
            // Classic Altered Beast Bone-Blade Skeleton!
            c.scale(-(enemy.dir || -1), 1);
            const step = Math.sin(enemy.t * 11) * 5;
            const bone = hitTint ? '#ff8fa3' : '#e8e4d8';
            // Legs
            c.strokeStyle = bone; c.lineWidth = 4.5; c.lineCap = 'round';
            c.beginPath(); c.moveTo(-7, -20); c.lineTo(-9 - step, 11); c.moveTo(7, -20); c.lineTo(9 + step, 11); c.stroke();
            // Ribcage
            this.polygon([[-12, -42], [12, -42], [9, -18], [-9, -18]], '#2d2438', bone, 2);
            [-36, -30, -24].forEach((ry) => { c.strokeStyle = bone; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-11, ry); c.lineTo(11, ry); c.stroke(); });
            // Skull with glowing crimson eye sockets
            c.fillStyle = bone; c.strokeStyle = '#18141e'; c.lineWidth = 2;
            c.beginPath(); c.arc(2, -52, 11, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = '#1a0a18'; c.fillRect(0, -56, 4.5, 4); c.fillRect(6.5, -56, 4, 4);
            c.fillStyle = '#ff4d6d'; c.fillRect(1, -55, 2.5, 2.5); c.fillRect(7.5, -55, 2, 2.5);
            // Curved swinging bone-scimitar
            const sw = Math.sin(enemy.t * 8) * 0.35;
            c.save(); c.translate(10, -34); c.rotate(-0.4 + sw);
            this.polygon([[0, -3], [28, -8], [34, -1], [24, 2], [0, 3]], '#cbd5e1', '#1e293b', 1.8);
            c.restore();
        } else if (enemy.type === 'golem') {
            // Hulking Elemental Rune Golem!
            const stomp = Math.abs(Math.sin(enemy.t * 4.5)) * 4;
            const rock = hitTint ? '#ff6b6b' : (this.chapter === 1 ? '#8f623d' : this.chapter === 2 ? '#3b4a7a' : '#3a5746');
            const rune = this.chapter === 1 ? '#ffe07d' : this.chapter === 2 ? '#6cf6ff' : '#72ffa8';
            this.polygon([[-26, -12], [-28, 12], [-10, 12], [-8, -12]], '#262b38', '#0a0e18', 2.4);
            this.polygon([[8, -12], [10, 12], [28, 12], [26, -12]], '#262b38', '#0a0e18', 2.4);
            this.polygon([[-36, -14 - stomp], [-44, -54 - stomp], [-20, -74 - stomp], [20, -74 - stomp], [44, -54 - stomp], [36, -14 - stomp]], rock, '#0a0e18', 3);
            this.polygon([[-50, -56 - stomp], [-42, -16 - stomp], [-30, -14 - stomp], [-32, -52 - stomp]], rock, '#0a0e18', 2.2);
            this.polygon([[30, -52 - stomp], [50, -56 - stomp], [42, -16 - stomp], [30, -14 - stomp]], rock, '#0a0e18', 2.2);
            c.fillStyle = rune; c.shadowColor = rune; c.shadowBlur = 12;
            this.polygon([[0, -52 - stomp], [10, -40 - stomp], [0, -28 - stomp], [-10, -40 - stomp]], rune);
            c.fillRect(-10, -64 - stomp, 7, 4); c.fillRect(3, -64 - stomp, 7, 4);
            c.shadowBlur = 0;
        } else if (enemy.type === 'wraith') {
            // Hovering Hooded Lantern Wraith!
            const floatY = -36 + Math.sin(enemy.t * 3.5) * 14;
            c.translate(0, floatY);
            const cloak = hitTint ? '#ff6b8b' : '#2c1747';
            this.polygon([[0, -34], [-22, -12], [-26, 22], [-10, 12], [0, 24], [10, 12], [26, 22], [22, -12]], cloak, '#0c051a', 2.2);
            c.fillStyle = '#090312'; c.beginPath(); c.ellipse(0, -12, 10, 11, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#d58cff'; c.shadowColor = '#d58cff'; c.shadowBlur = 10;
            c.beginPath(); c.arc(-4, -13, 2.5, 0, Math.PI * 2); c.arc(4, -13, 2.5, 0, Math.PI * 2); c.fill();
            // Floating glowing lantern orb
            c.fillStyle = '#ffe873'; c.beginPath(); c.arc(22, -4 + Math.sin(enemy.t * 7) * 4, 5.5, 0, Math.PI * 2); c.fill();
            c.shadowBlur = 0;
        } else if (enemy.type === 'scorpion') {
            // Desert Solar Stinger Scorpion!
            c.scale(-(enemy.dir || -1), 1);
            const snap = Math.sin(enemy.t * 10) * 4;
            const shell = hitTint ? '#ff6b6b' : '#a64d26';
            this.polygon([[-30, -2], [-22, -18], [16, -20], [28, -4], [14, 4], [-18, 4]], shell, '#261006', 2.4);
            // Segmented curling venom tail
            c.strokeStyle = shell; c.lineWidth = 7; c.lineCap = 'round';
            c.beginPath(); c.moveTo(-26, -12); c.quadraticCurveTo(-48, -32, -30, -52); c.lineTo(-14, -46); c.stroke();
            c.fillStyle = '#ffe873'; c.beginPath(); c.arc(-13, -46, 5, 0, Math.PI * 2); c.fill();
            // Snapping front pincers
            this.polygon([[24, -10], [44, -18 - snap], [48, -6 - snap], [32, -2]], '#d97736', '#261006', 2);
            c.fillStyle = '#38f6ff'; c.beginPath(); c.arc(20, -13, 2.6, 0, Math.PI * 2); c.fill();
        } else if (enemy.type === 'knight') {
            // Armored Storm-Shield Knight!
            c.scale(-(enemy.dir || -1), 1);
            const bob = Math.sin(enemy.t * 5) * 2;
            const steel = hitTint ? '#ff6b8b' : '#3a4569';
            this.polygon([[-14, -10], [-14, 12], [-4, 12], [-4, -10]], '#1f2538', '#0a0d17', 2);
            this.polygon([[4, -10], [4, 12], [14, 12], [14, -10]], '#1f2538', '#0a0d17', 2);
            this.polygon([[-20, -48 - bob], [20, -48 - bob], [16, -8 - bob], [-16, -8 - bob]], steel, '#0a0d17', 2.4);
            this.polygon([[-13, -68 - bob], [13, -68 - bob], [14, -46 - bob], [-14, -46 - bob]], '#4b5a8a', '#0a0d17', 2.2);
            // Glowing visor slit
            c.fillStyle = '#6cf6ff'; c.fillRect(-4, -60 - bob, 14, 4);
            // Kite tower shield on front flank
            this.polygon([[12, -52 - bob], [30, -46 - bob], [26, -12 - bob], [16, -2 - bob], [10, -14 - bob]], '#1e293b', '#78f3ff', 2.2);
        } else if (enemy.type === 'slime') {
            // Bouncing Plasma Gel Slime!
            const bounce = Math.abs(Math.sin(enemy.t * 5.2)) * 22;
            const squish = bounce < 4 ? 1.24 : 0.92;
            const col = hitTint ? '#ff6b8b' : (this.chapter === 2 ? '#6cf6ff' : '#4dff9b');
            c.save(); c.translate(0, -bounce); c.scale(squish, 2 - squish);
            c.fillStyle = col; c.globalAlpha = 0.85; c.strokeStyle = '#0c1f1a'; c.lineWidth = 2.2;
            c.beginPath(); c.moveTo(-22, 10); c.quadraticCurveTo(-24, -22, 0, -24); c.quadraticCurveTo(24, -22, 22, 10); c.closePath(); c.fill(); c.stroke();
            c.globalAlpha = 1; c.fillStyle = '#0f172a';
            c.beginPath(); c.arc(-7, -6, 3, 0, Math.PI * 2); c.arc(7, -6, 3, 0, Math.PI * 2); c.fill();
            c.restore();
        } else {
            const bob = Math.abs(Math.sin(enemy.t * 4.5)) * 4;
            this.polygon([[-14, -4 - bob], [-16, 12], [-6, 12], [-6, -4 - bob]], '#1c3b2c', '#0d2218', 2);
            this.polygon([[6, -4 - bob], [6, 12], [16, 12], [14, -4 - bob]], '#1c3b2c', '#0d2218', 2);
            this.polygon([[-22, -16 - bob], [-26, -34 - bob], [-10, -42 - bob], [10, -42 - bob], [26, -34 - bob], [22, -16 - bob], [0, -4 - bob]], hitTint ? '#ff4d6d' : '#2f6e52', '#0d2218', 2.4);
            this.polygon([[-18, -36 - bob], [-28, -56 - bob], [-8, -42 - bob]], '#72e685', '#0d2218', 2);
            this.polygon([[18, -36 - bob], [28, -56 - bob], [8, -42 - bob]], '#72e685', '#0d2218', 2);
            c.fillStyle = '#ffe873'; this.polygon([[-15, -28 - bob], [-4, -24 - bob], [-13, -20 - bob]], '#ffe873'); this.polygon([[15, -28 - bob], [4, -24 - bob], [13, -20 - bob]], '#ffe873');
        }
        for (let i = 0; i < enemy.max; i++) {
            c.fillStyle = i < enemy.hp ? '#ff5c8a' : 'rgba(15,12,25,0.65)';
            c.fillRect(-enemy.max * 6 + i * 12, -56, 9, 4);
        }
        c.restore();
    }

    drawBannerBostonTerrier(c, form, t, state, chapterIdx) {
        const ch = chapterIdx !== undefined ? chapterIdx : this.chapter;
        const fDef = this.getFormDef(form, ch);
        const moving = state.moving, airborne = state.airborne, attacking = state.attacking;
        const isApex = form === 2;
        const stride = moving && !airborne ? Math.sin(t * 21) : 0;
        const sc = fDef.scale;
        c.scale(sc, sc);

        const rimGlow = fDef.glow;
        const circuitAccent = fDef.accent;
        if (state.powered || form >= 1) {
            c.save();
            c.globalAlpha = 0.24 + Math.sin(t * 14) * 0.08;
            const aura = c.createRadialGradient(4, -44, 6, 4, -44, 68);
            aura.addColorStop(0, rimGlow); aura.addColorStop(1, 'rgba(56,246,255,0)');
            c.fillStyle = aura; c.beginPath(); c.ellipse(4, -44, 68, 52, 0, 0, Math.PI * 2); c.fill();
            c.restore();
        }

        // Optional Academy Cosmetic Cape (behind body!)
        if (this.cosmetic === 'cape') {
            const flutter = Math.sin(t * 12) * 8;
            this.polygon([[-10, -56], [-56, -42 + flutter], [-64, -22 + flutter], [-24, -30]], '#0e7490', '#67e8f9', 1.8);
        }

        if (isApex) {
            if (ch === 1) { this.drawSolarDragon(c, t, state, fDef); return; }
            if (ch === 2) { this.drawStormWeretiger(c, t, state, fDef); return; }
            this.drawVerdantWerebear(c, t, state, fDef);
            return;
        }

        // Forms 0 & 1: Athletic Boston Terrier + UNIQUE Stage Tier-1 Awakening overlays!
        const stretch = airborne ? 1.0 : moving ? stride : 0;
        const backSwing = airborne ? 0.88 : stretch * 0.56;
        const frontSwing = airborne ? -0.94 : -stretch * 0.56;
        const drawMuscularLeg = (hipX, hipY, swing, isFront, far) => {
            const darkCol = far ? '#0d121c' : fDef.fur;
            const sockCol = far ? '#cbd3df' : fDef.trim;
            const clawReach = isFront && state.attackKind === 'claw' && attacking ? 14 : 0;
            c.save(); c.translate(hipX, hipY); c.rotate(swing); c.lineJoin = 'round'; c.lineCap = 'round';
            if (isFront) {
                c.fillStyle = darkCol; c.strokeStyle = '#070a12'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(-7, -4); c.quadraticCurveTo(9, -6, 10, 6); c.lineTo(10 + clawReach * 0.4, 14); c.lineTo(-4, 13); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = sockCol;
                c.beginPath(); c.moveTo(-4, 11); c.lineTo(10 + clawReach * 0.4, 12); c.quadraticCurveTo(14 + clawReach, 22, 18 + clawReach, 28);
                c.quadraticCurveTo(14 + clawReach, 34, 6 + clawReach * 0.6, 31); c.closePath(); c.fill(); c.stroke();
            } else {
                c.fillStyle = darkCol; c.strokeStyle = '#070a12'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(-11, -6); c.quadraticCurveTo(9, -9, 10, 6); c.quadraticCurveTo(6, 15, -6, 18); c.lineTo(-15, 16); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = sockCol;
                c.beginPath(); c.moveTo(-13, 15); c.lineTo(-4, 16); c.quadraticCurveTo(-1, 25, 3, 29); c.quadraticCurveTo(4, 34, -5, 33); c.closePath(); c.fill(); c.stroke();
            }
            c.restore();
        };
        drawMuscularLeg(-26, -32, backSwing + 0.14, false, true);
        drawMuscularLeg(14, -30, frontSwing + 0.16, true, true);
        c.fillStyle = fDef.fur; c.strokeStyle = '#070a12'; c.lineWidth = 1.8;
        c.beginPath(); c.ellipse(-39, -43, 5.2, 4.2, -0.35, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = fDef.fur; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(-38, -36); c.quadraticCurveTo(-18, -56, 8, -54); c.quadraticCurveTo(30, -52, 34, -32);
        c.quadraticCurveTo(28, -14, 10, -16); c.quadraticCurveTo(-16, -24, -35, -26); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = fDef.trim;
        c.beginPath(); c.moveTo(10, -45); c.quadraticCurveTo(32, -46, 33, -30); c.quadraticCurveTo(27, -15, 9, -17); c.quadraticCurveTo(0, -24, 4, -38); c.closePath(); c.fill();
        c.strokeStyle = circuitAccent; c.lineWidth = 2.3; c.shadowColor = circuitAccent; c.shadowBlur = 10;
        c.beginPath(); c.moveTo(-31, -40); c.lineTo(-17, -40); c.lineTo(-13, -46); c.lineTo(-3, -46);
        c.moveTo(-25, -34); c.lineTo(-13, -34); c.lineTo(-9, -40); c.lineTo(1, -40); c.stroke();
        c.shadowBlur = 0;
        drawMuscularLeg(-22, -31, backSwing - 0.08, false, false);
        drawMuscularLeg(18, -30, frontSwing - 0.14, true, false);
        // Optional Academy Scarf!
        if (this.cosmetic === 'scarf') {
            c.strokeStyle = '#ff5c8a'; c.lineWidth = 7; c.lineCap = 'round';
            c.beginPath(); c.moveTo(14, -52); c.quadraticCurveTo(23, -38, 30, -28); c.stroke();
            const tail = Math.sin(t * 14) * 5;
            this.polygon([[14, -46], [-18, -42 + tail], [-24, -34 + tail], [10, -38]], '#ff5c8a', '#9f1239', 1.4);
        } else {
            c.strokeStyle = rimGlow; c.lineWidth = 4.6; c.shadowColor = rimGlow; c.shadowBlur = 9;
            c.beginPath(); c.moveTo(14, -52); c.quadraticCurveTo(23, -38, 30, -28); c.stroke(); c.shadowBlur = 0;
        }
        c.fillStyle = circuitAccent; c.beginPath(); c.arc(30, -29, 5, 0, Math.PI * 2); c.fill();
        // UNIQUE Tier-1 Awakening overlays per stage (no copy-paste!)
        if (form === 1) {
            if (ch === 0) {
                // MOSS STRIDER: sprouting leaf-rune shoulder mantle
                this.polygon([[-10, -56], [4, -68], [16, -54], [6, -42], [-18, -46]], '#22c55e', '#d9f99d', 1.8);
                this.polygon([[-26, -48], [-38, -60], [-20, -54]], '#4ade80', '#14532d', 1.4);
            } else if (ch === 1) {
                // SUNFIRE ADEPT: floating golden sun-disc halo + blazing crest!
                c.strokeStyle = '#ffd166'; c.lineWidth = 2.6; c.shadowColor = '#ff8a36'; c.shadowBlur = 12;
                c.beginPath(); c.arc(28, -58, 29, 0, Math.PI * 2); c.stroke();
                c.shadowBlur = 0;
                this.polygon([[6, -54], [-8, -68], [14, -64]], '#ff6a2b', '#ffe873', 1.5);
            } else {
                // VOLT RUNNER: plasma spine fins + crackling cyan boosters!
                c.strokeStyle = '#6cf6ff'; c.lineWidth = 2.2; c.shadowColor = '#6cf6ff'; c.shadowBlur = 10;
                this.polygon([[-32, -42], [-48, -52], [-34, -36]], '#78f3ff', '#1e1b4b', 1.4);
                this.polygon([[-8, -55], [-2, -72], [8, -54]], '#a855f7', '#78f3ff', 1.4);
                c.shadowBlur = 0;
            }
        }
        this.drawBostonHead(c, 33, -58, 0.96, t, state, false, fDef, ch);
    }

    drawVerdantWerebear(c, t, state, fDef) {
        // Stage 1 Apex: COLOSSAL HUNCHED FOREST WEREBEAR (Altered Beast Werebear inspiration!)
        const breathe = Math.sin(t * 6) * 2.5;
        const swing = state.moving && !state.airborne ? Math.sin(t * 14) * 10 : 0;
        const slam = state.attacking ? 18 : 0;
        const bark = '#2e472d', moss = '#4cc469', dark = '#121f14', rune = '#ffe473';
        // Massive thick pillar hind legs
        c.fillStyle = dark; c.strokeStyle = '#070f09'; c.lineWidth = 2.6;
        c.beginPath(); c.roundRect(-36, -34, 24, 34, 8); c.fill(); c.stroke();
        c.fillStyle = bark;
        c.beginPath(); c.roundRect(6 + swing * 0.4, -34, 26, 34, 8); c.fill(); c.stroke();
        // Thick mossy bear claws on feet
        [-34, -26, -18, 12, 20, 28].forEach((fx) => {
            this.polygon([[fx, -2], [fx + 4, 4], [fx + 7, -2]], '#d9f99d', dark, 1);
        });
        // Far boulder-arm behind body
        this.polygon([[-26, -68 + breathe], [-52, -46 + breathe - swing * 0.5], [-46, -12], [-26, -14], [-18, -46]], '#1e3320', '#070f09', 2.6);
        // HUGE hunched broad-shouldered Grizzly Torso!
        c.fillStyle = bark; c.strokeStyle = '#070f09'; c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-36, -26);
        c.quadraticCurveTo(-50, -68 + breathe, -28, -96 + breathe);
        c.quadraticCurveTo(4, -112 + breathe, 38, -88 + breathe);
        c.quadraticCurveTo(46, -54 + breathe, 24, -24);
        c.closePath(); c.fill(); c.stroke();
        // Mossy boulder hump & sprouting emerald crystal spines on back!
        this.polygon([[-30, -90 + breathe], [-42, -118 + breathe], [-20, -98 + breathe], [-10, -122 + breathe], [2, -100 + breathe], [-8, -84 + breathe]], '#66ff9e', '#0c2916', 2);
        // Armored belly plate with glowing amber Forest Rune sigil
        c.fillStyle = '#c8e6be';
        c.beginPath(); c.ellipse(10, -56 + breathe, 20, 24, 0.1, 0, Math.PI * 2); c.fill();
        c.strokeStyle = rune; c.lineWidth = 2.6; c.shadowColor = '#66ff9e'; c.shadowBlur = 14;
        this.polygon([[10, -69 + breathe], [20, -56 + breathe], [10, -43 + breathe], [0, -56 + breathe]], 'rgba(102,255,158,0.28)', rune, 2.2);
        c.shadowBlur = 0;
        // Massive front crushing stone-bark gauntlet arm & giant jade claws!
        this.polygon([[-6, -72 + breathe], [22, -76 + breathe], [48 + slam, -58 + breathe], [56 + slam, -32 + breathe], [34 + slam, -24 + breathe], [14, -46 + breathe]], moss, '#0a1f10', 2.8);
        for (let k = -1; k <= 1; k++) {
            this.polygon([[50 + slam, -44 + breathe + k * 7], [70 + slam, -48 + breathe + k * 9], [54 + slam, -36 + breathe + k * 7]], '#e8ffd1', '#14532d', 1.4);
        }
        // Heavy Werebear Head with rounded bear ears, broad snarling snout & boar tusks!
        c.save(); c.translate(28, -90 + breathe);
        // Rounded grizzly ears
        c.fillStyle = bark; c.strokeStyle = '#070f09'; c.lineWidth = 2.4;
        c.beginPath(); c.arc(-10, -18, 9, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.arc(8, -19, 8.5, 0, Math.PI * 2); c.fill(); c.stroke();
        // Wide heavy bear skull & snout
        c.beginPath(); c.ellipse(0, 0, 22, 19, 0.05, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#d4f2c9';
        c.beginPath(); c.ellipse(17, 5, 13, 10, 0.08, 0, Math.PI * 2); c.fill(); c.stroke();
        // Snarling dark jaw & gleaming tusks!
        c.fillStyle = '#3b0a18'; c.fillRect(10, 7, 17, 7);
        this.polygon([[14, 14], [17, 5], [20, 14]], '#fff'); this.polygon([[22, 14], [25, 4], [28, 14]], '#fff');
        // Nose & fierce amber-emerald eyes
        c.fillStyle = '#070a09'; c.beginPath(); c.ellipse(26, 1, 5.5, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffe473'; c.shadowColor = '#66ff9e'; c.shadowBlur = 10;
        this.polygon([[2, -8], [14, -4], [3, -2]], '#ffe473'); c.shadowBlur = 0;
        c.restore();
    }

    drawSolarDragon(c, t, state, fDef) {
        // Stage 2 Apex: HOVERING WINGED SOLAR THUNDER-DRAGON (Altered Beast Golden Dragon inspiration!)
        const hover = -18 + Math.sin(t * 7.5) * 8;
        const flap = Math.sin(t * 13) * 26;
        const breath = state.attacking ? 12 : 0;
        c.save(); c.translate(0, hover);
        // Far colossal bat-dragon wing behind torso
        this.polygon([[-10, -54], [-58, -116 + flap * 0.8], [-38, -72 + flap * 0.3], [-76, -86 + flap], [-20, -42]], '#5c0e1c', '#f59e0b', 2);
        // Long undulating spiked flame whip-tail!
        const tw = Math.sin(t * 9) * 14;
        c.strokeStyle = '#991b1b'; c.lineWidth = 10; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-18, -22); c.quadraticCurveTo(-56, -12 + tw, -82, -38 - tw * 0.6); c.stroke();
        c.strokeStyle = '#ffd166'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(-18, -22); c.quadraticCurveTo(-56, -12 + tw, -82, -38 - tw * 0.6); c.stroke();
        this.polygon([[-78, -36 - tw * 0.6], [-98, -52 - tw * 0.6], [-86, -24 - tw * 0.6]], '#ff7b2b', '#fff5b0', 1.4);
        // Compact tucked hovering talons
        this.polygon([[-14, -18], [-22, 6], [-10, 4], [-6, -16]], '#7f1d1d', '#1c0a0a', 2);
        this.polygon([[8, -18], [14, 8], [24, 4], [18, -16]], '#7f1d1d', '#1c0a0a', 2);
        // Serpentine arched dragon torso with overlapping golden belly scales!
        c.fillStyle = '#991b2e'; c.strokeStyle = '#24070c'; c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(-26, -18);
        c.quadraticCurveTo(-30, -56, -4, -68);
        c.quadraticCurveTo(22, -74, 24, -44);
        c.quadraticCurveTo(22, -16, -26, -18);
        c.closePath(); c.fill(); c.stroke();
        // Golden segmented chest plates
        c.fillStyle = '#ffd166';
        for (let i = 0; i < 4; i++) {
            c.beginPath(); c.ellipse(10 - i * 4, -56 + i * 10, 12, 4.5, -0.2, 0, Math.PI * 2); c.fill();
        }
        // Sweeping curved dragon neck leading to horned drake head!
        c.strokeStyle = '#991b2e'; c.lineWidth = 22; c.lineCap = 'round';
        c.beginPath(); c.moveTo(8, -58); c.quadraticCurveTo(28, -76, 26, -98); c.stroke();
        c.strokeStyle = '#ffd166'; c.lineWidth = 6;
        c.beginPath(); c.moveTo(14, -58); c.quadraticCurveTo(32, -76, 30, -96); c.stroke();
        // Near MASSIVE articulated golden-crimson wing actively flapping!
        this.polygon([[-4, -56], [-48, -128 - flap], [-24, -74 - flap * 0.4], [-68, -94 - flap * 0.9], [-50, -54 - flap * 0.5], [-16, -38]], '#dc2626', '#ffe473', 2.4);
        this.polygon([[-4, -56], [-34, -104 - flap * 0.85], [-18, -68 - flap * 0.3]], 'rgba(255,232,115,0.65)');
        // Horned Dragon Skull with blazing fire crest & roaring jaw!
        c.save(); c.translate(30 + breath * 0.4, -102);
        // Swept golden horns!
        this.polygon([[-8, -8], [-32, -28], [-12, -2]], '#ffe873', '#78350f', 1.8);
        this.polygon([[-4, -12], [-22, -34], [-2, -6]], '#ffb048', '#78350f', 1.6);
        // Long angular snout & roaring jaw
        this.polygon([[-14, -10], [24, -8], [34 + breath * 0.3, -1], [24, 6], [-10, 8]], '#b91c1c', '#24070c', 2.2);
        this.polygon([[-6, 6], [26 + breath * 0.3, 14], [18, 19], [-10, 12]], '#991b2e', '#24070c', 2);
        // Fiery teeth & blazing ember breath glow!
        this.polygon([[6, 5], [10, 12], [14, 5]], '#fff'); this.polygon([[16, 4], [20, 11], [24, 4]], '#fff');
        if (state.attacking) {
            c.fillStyle = '#ffe966'; c.shadowColor = '#ff7b2b'; c.shadowBlur = 22;
            this.polygon([[26, 4], [64, -8], [58, 14]], '#ff9036'); c.shadowBlur = 0;
        }
        // Fierce golden dragon eye
        c.fillStyle = '#fff5a0'; c.shadowColor = '#ffe873'; c.shadowBlur = 12;
        this.polygon([[0, -6], [12, -3], [2, -1]], '#fff5a0'); c.shadowBlur = 0;
        c.restore();
        c.restore();
    }

    drawStormWeretiger(c, t, state, fDef) {
        // Stage 3 Apex: SLEEK PREDATOR STORM WERETIGER-VOLT (Altered Beast Weretiger inspiration!)
        const pounceLean = state.attacking ? 0.24 : 0.08;
        const stride = state.moving && !state.airborne ? Math.sin(t * 24) * 14 : 0;
        const breathe = Math.sin(t * 10) * 2;
        c.save(); c.rotate(pounceLean);
        // Long whipping forked plasma lightning tail!
        const tw = Math.sin(t * 14) * 12;
        c.strokeStyle = '#78f3ff'; c.lineWidth = 4; c.shadowColor = '#78f3ff'; c.shadowBlur = 12;
        c.beginPath(); c.moveTo(-26, -34); c.quadraticCurveTo(-56, -48 + tw, -76, -24 - tw * 0.5); c.stroke();
        this.polygon([[-74, -24 - tw * 0.5], [-92, -34 - tw * 0.5], [-84, -18 - tw * 0.5], [-96, -12 - tw * 0.5]], '#d878ff', '#fff', 1.2);
        c.shadowBlur = 0;
        // Elongated agile feline running legs
        const drawCatLeg = (hx, swing, col) => {
            c.fillStyle = col; c.strokeStyle = '#090b24'; c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(hx - 7, -34); c.lineTo(hx + 7, -34);
            c.lineTo(hx + swing * 0.6 + 6, -16); c.lineTo(hx + swing + 8, -2);
            c.lineTo(hx + swing - 6, -2); c.lineTo(hx + swing * 0.4 - 7, -18);
            c.closePath(); c.fill(); c.stroke();
        };
        drawCatLeg(-20, -stride, '#0d1030');
        drawCatLeg(16, stride, '#0d1030');
        // Lean arched muscular panther/tiger body!
        c.fillStyle = '#182061'; c.strokeStyle = '#090b24'; c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(-34, -30);
        c.quadraticCurveTo(-20, -64 + breathe, 14, -64 + breathe);
        c.quadraticCurveTo(36, -62 + breathe, 36, -38 + breathe);
        c.quadraticCurveTo(22, -24, -10, -28);
        c.closePath(); c.fill(); c.stroke();
        // Jagged glowing cyan & magenta TIGER LIGHTNING STRIPES!
        c.strokeStyle = '#78f3ff'; c.lineWidth = 3; c.shadowColor = '#78f3ff'; c.shadowBlur = 10;
        [[-22, -46, -14, -34], [-10, -56, -4, -36], [2, -58, 10, -34], [14, -56, 20, -38]].forEach(([x1, y1, x2, y2]) => {
            c.beginPath(); c.moveTo(x1, y1 + breathe); c.lineTo(x1 + 5, (y1 + y2) / 2 + breathe); c.lineTo(x2, y2 + breathe); c.stroke();
        });
        c.shadowBlur = 0;
        // Twin crackling Tesla coil shoulder fins!
        this.polygon([[2, -62 + breathe], [-8, -90 + breathe], [10, -66 + breathe]], '#d878ff', '#fff', 1.4);
        this.polygon([[14, -62 + breathe], [10, -96 + breathe], [24, -64 + breathe]], '#78f3ff', '#fff', 1.4);
        // Live snapping electric arcs between shoulder fins & claws!
        if (!this.reducedMotion) {
            c.strokeStyle = '#e0faff'; c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(-4, -84 + breathe); c.lineTo(4 + Math.sin(t * 42) * 5, -78 + breathe); c.lineTo(12, -90 + breathe);
            c.stroke();
        }
        // Front agile slashing tiger claws!
        drawCatLeg(-12, stride * 0.8, '#232e85');
        this.polygon([[20, -48 + breathe], [48 + (state.attacking ? 14 : 0), -54 + breathe], [46 + (state.attacking ? 14 : 0), -40 + breathe], [18, -36 + breathe]], '#e6f7ff', '#090b24', 2);
        for (let k = -1; k <= 1; k++) {
            this.polygon([[46 + (state.attacking ? 14 : 0), -46 + breathe + k * 4.5], [64 + (state.attacking ? 14 : 0), -49 + breathe + k * 6.5], [48 + (state.attacking ? 14 : 0), -42 + breathe + k * 4.5]], '#78f3ff', '#d878ff', 1.2);
        }
        // Sharp swept-back Weretiger Head with ear-blades & glowing slit visor eyes!
        c.save(); c.translate(38, -62 + breathe);
        this.polygon([[-10, -10], [-22, -32], [0, -14]], '#151b4d', '#78f3ff', 1.8);
        this.polygon([[0, -12], [-6, -34], [12, -12]], '#232e85', '#d878ff', 1.8);
        this.polygon([[-14, -12], [14, -12], [24, 2], [14, 12], [-10, 10]], '#182061', '#090b24', 2.4);
        // Razor jaw & glowing cyan fangs
        this.polygon([[12, 4], [24, 4], [18, 12]], '#fff');
        c.fillStyle = '#78f3ff'; c.shadowColor = '#78f3ff'; c.shadowBlur = 12;
        this.polygon([[0, -6], [16, -2], [2, 0]], '#78f3ff'); c.shadowBlur = 0;
        c.restore();
        c.restore();
    }

    drawBostonHead(c, hx, hy, s, t, state, angry, fDef, ch) {
        c.save(); c.translate(hx, hy); c.scale(s, s);
        const earTwitch = Math.sin(t * 5.2) * 0.035;
        const drawEar = (tx, ty, rot, scx, far) => {
            c.save(); c.translate(tx, ty); c.rotate(rot); c.scale(scx, 1);
            c.fillStyle = far ? '#0f141f' : fDef.fur; c.strokeStyle = '#070a12'; c.lineWidth = 2;
            c.beginPath(); c.moveTo(-10, 4); c.quadraticCurveTo(-13, -18, -4, -34); c.quadraticCurveTo(0, -39, 4, -33);
            c.quadraticCurveTo(12, -16, 10, 4); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = far ? '#7d3852' : '#b25476';
            c.beginPath(); c.moveTo(-6, 1); c.quadraticCurveTo(-8, -14, -2, -27); c.quadraticCurveTo(0, -30, 2, -26);
            c.quadraticCurveTo(6, -14, 5, 1); c.closePath(); c.fill();
            c.restore();
        };
        drawEar(11, -14, 0.24 + earTwitch, 0.88, true);
        c.fillStyle = fDef.fur; c.strokeStyle = '#070a12'; c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(0, 0, 21.5, 19.5, -0.05, 0, Math.PI * 2); c.fill(); c.stroke();
        drawEar(-7, -14, -0.18 - earTwitch, 1.0, false);

        // Academy Crown cosmetic OR Storm Titan horn crest
        if (this.cosmetic === 'crown') {
            this.polygon([[-10, -17], [-12, -31], [-3, -24], [2, -34], [8, -24], [14, -30], [12, -17]], '#ffe873', '#b45309', 1.6);
        } else if (angry && ch === 2) {
            this.polygon([[2, -18], [6, -34], [12, -18]], '#78f3ff', '#1e1b4b', 1.5);
        }

        c.fillStyle = fDef.trim;
        c.beginPath(); c.moveTo(1, -18); c.quadraticCurveTo(10, -18, 12, -7); c.quadraticCurveTo(16, -2, 23, 2);
        c.quadraticCurveTo(27, 11, 17, 16); c.quadraticCurveTo(5, 19, -2, 12); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.strokeStyle = '#111622'; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(16.5, 6.5, 10.5, 8.8, 0.06, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#070a10'; c.beginPath(); c.ellipse(24, 2.5, 5.2, 3.8, -0.1, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.88)'; c.beginPath(); c.arc(22.6, 1.3, 1.3, 0, Math.PI * 2); c.fill();

        if (angry) {
            c.shadowColor = fDef.glow; c.shadowBlur = 12;
            c.fillStyle = fDef.glow;
            this.polygon([[0, -8], [13, -3], [1, -1]], fDef.glow);
            c.shadowBlur = 0;
        } else {
            c.fillStyle = '#f8f6f0'; c.beginPath(); c.arc(6.8, -3.5, 7.0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#0d121c'; c.beginPath(); c.arc(7.8, -3.5, 5.5, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fff'; c.beginPath(); c.arc(6.2, -5.6, 2.0, 0, Math.PI * 2); c.fill();
        }
        if (this.cosmetic === 'visor') {
            c.fillStyle = 'rgba(56,246,255,0.72)'; c.strokeStyle = '#083344'; c.lineWidth = 1.4;
            c.beginPath(); c.roundRect(-2, -9, 21, 9, 3); c.fill(); c.stroke();
        }
        c.restore();
    }

    drawTransformSequence(c) {
        const seq = this.transformSeq;
        if (!seq || this.reducedMotion) return;
        const p = clamp(seq.time / seq.duration, 0, 1);
        const ix = this.player.x - this.camera;
        const iy = this.player.y - 42;
        c.save();
        // Dramatic dimmed sky vignette focusing on Iggy!
        const dim = p < 0.78 ? Math.sin(clamp(p / 0.78, 0, 1) * Math.PI) * 0.42 : 0;
        if (dim > 0.01) {
            c.fillStyle = 'rgba(4,8,22,' + dim.toFixed(3) + ')';
            c.fillRect(0, 0, W, H);
        }
        // Sky-beam pillar descending from the heavens!
        const beamAlpha = p < 0.25 ? p * 3.2 : p < 0.7 ? 0.8 : (1 - p) * 2.5;
        const beamW = (seq.toTier === 2 ? 120 : 76) * (0.7 + Math.sin(p * Math.PI * 4) * 0.2);
        const beamGrad = c.createLinearGradient(ix - beamW, 0, ix + beamW, 0);
        beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
        beamGrad.addColorStop(0.5, seq.color);
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = clamp(beamAlpha * 0.65, 0, 0.75);
        c.fillStyle = beamGrad;
        c.fillRect(ix - beamW, 0, beamW * 2, GROUND_Y + 8);
        // Swirling ascending runic rings around Iggy
        c.globalAlpha = clamp(beamAlpha, 0, 0.95);
        c.strokeStyle = seq.accent;
        c.lineWidth = 3.5;
        for (let i = 0; i < 3; i++) {
            const ry = GROUND_Y - ((p * 260 + i * 75) % 190);
            const rr = 34 + (1 - p) * 48 + i * 8;
            c.beginPath(); c.ellipse(ix, ry, rr, 11, 0, 0, Math.PI * 2); c.stroke();
        }
        // Metamorphosis core flash right at peak!
        if (p > 0.34 && p < 0.56) {
            const flash = 1 - Math.abs(p - 0.45) / 0.11;
            c.globalAlpha = clamp(flash * 0.92, 0, 0.92);
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(ix, iy, 68 * flash, 0, Math.PI * 2); c.fill();
        }
        c.restore();
    }

    drawIggy() {
        const c = this.ctx, p = this.player, x = p.x - this.camera, y = p.y;
        const fDef = this.getFormDef();
        this.jumpRings.forEach((r) => {
            const prog = 1 - r.life / r.max;
            c.save(); c.globalAlpha = clamp((1 - prog) * 0.9, 0, 1);
            c.strokeStyle = r.color || '#38f6ff'; c.lineWidth = 4 - prog * 2.5;
            c.beginPath(); c.ellipse(r.x - this.camera, r.y, 18 + prog * 46, 6 + prog * 14, 0, 0, Math.PI * 2); c.stroke();
            c.restore();
        });
        this.afterimages.forEach((a) => {
            c.save(); c.globalAlpha = (a.life / a.max) * 0.36;
            c.translate(a.x - this.camera, a.y); c.scale(a.facing, 1);
            this.drawBannerBostonTerrier(c, a.form, this.time, { moving: true, airborne: true, attacking: false, attackKind: 'bark', powered: true }, a.chapter);
            c.restore();
        });
        if (p.invuln > 0 && !this.transformSeq && Math.floor(this.time * 18) % 2 === 0) return;

        const moving = !!(this.keys.arrowleft || this.keys.arrowright || this.keys.a || this.keys.d);
        const bob = p.grounded ? Math.abs(Math.sin(this.time * 21)) * (moving ? 3.5 : 0) * (this.reducedMotion ? 0.35 : 1) : -8;
        const lean = p.attackKind === 'pounce' && p.pounce > 0 ? 0.14 : !p.grounded ? clamp(p.vy / 2600, -0.22, 0.22) : moving ? 0.05 : 0;
        const sx = p.crouch ? 1.12 : 1, sy = p.crouch ? 0.78 : 1;
        // Transformation surge scale pulse!
        const seqPulse = this.transformSeq && !this.reducedMotion
            ? 1 + Math.sin(clamp(this.transformSeq.time / this.transformSeq.duration, 0, 1) * Math.PI * 2.5) * 0.14
            : 1;

        c.save();
        c.translate(x, y);
        c.fillStyle = 'rgba(0,0,0,0.34)';
        c.beginPath(); c.ellipse(0, 6, 44 * fDef.scale * (p.grounded ? 1 : clamp(1 - (430 - y) / 480, 0.45, 1)), 8, 0, 0, Math.PI * 2); c.fill();
        c.translate(0, bob);
        c.scale(p.facing * this.squash.x * sx * seqPulse, this.squash.y * sy * seqPulse);
        if (p.doubleJumpSpin > 0 && !this.reducedMotion) {
            const spinProg = 1 - p.doubleJumpSpin / 0.36;
            c.translate(0, -34); c.rotate(spinProg * Math.PI * 2); c.translate(0, 34);
        } else {
            c.rotate(lean);
        }
        this.drawBannerBostonTerrier(c, this.form, this.time, {
            moving, airborne: !p.grounded, attacking: p.attack > 0, attackKind: p.attackKind, powered: p.overdriveTime > 0
        }, this.chapter);

        if (p.attack > 0) {
            const prog = 1 - p.attack / p.attackDuration;
            c.save();
            c.globalAlpha = clamp(1 - prog * 0.45, 0, 1);
            c.shadowColor = fDef.glow; c.shadowBlur = 20; c.strokeStyle = fDef.glow;
            if (p.attackKind === 'claw') {
                c.lineWidth = p.comboStep === 3 ? 8 : 5.5;
                for (let i = 0; i < 3; i++) {
                    c.beginPath(); c.moveTo(42 + i * 6, -68 + i * 6);
                    c.quadraticCurveTo(68 + prog * 26 + i * 6, -42 + i * 10, 56 + prog * 34 + i * 7, -14 + i * 9); c.stroke();
                }
            } else if (p.attackKind === 'howl') {
                c.lineWidth = 8;
                [0, 1, 2].forEach((r) => {
                    c.beginPath(); c.ellipse(18, -46, 36 + prog * 145 + r * 24, 38 + prog * 80 + r * 14, 0, -1.0, 1.0); c.stroke();
                });
            } else if (p.attackKind === 'pounce') {
                c.lineWidth = 9; c.beginPath(); c.arc(46, -34, 24 + prog * 40, -0.9, 0.9); c.stroke();
            } else {
                c.lineWidth = 5; c.beginPath(); c.arc(58, -48, 20 + prog * 36, -0.7, 0.7); c.stroke();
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
        this.shockwaves.forEach((sw) => {
            c.save(); c.globalAlpha = clamp(sw.life / sw.max, 0, 1);
            c.strokeStyle = sw.color; c.lineWidth = 5 * (sw.life / sw.max);
            c.beginPath(); c.arc(sw.x - this.camera, sw.y, sw.r, 0, Math.PI * 2); c.stroke();
            c.restore();
        });
        this.flameTrail.forEach((ft) => {
            c.globalAlpha = clamp(ft.life / ft.max, 0, 1);
            this.polygon([[ft.x - 10 - this.camera, GROUND_Y], [ft.x - this.camera, GROUND_Y - 26 * (ft.life / ft.max)], [ft.x + 10 - this.camera, GROUND_Y]], '#ff7b2b', '#ffe873', 1);
        });
        this.groundSpikes.forEach((gs) => {
            this.polygon([[gs.x - 12 - this.camera, GROUND_Y], [gs.x - this.camera, GROUND_Y - 46], [gs.x + 12 - this.camera, GROUND_Y]], gs.color, '#0a1a0e', 2);
        });
        this.skyBolts.forEach((sb) => {
            const bx = sb.x - this.camera;
            if (sb.warn > 0) {
                c.save(); c.globalAlpha = 0.55 + Math.sin(this.time * 32) * 0.3;
                c.fillStyle = sb.color; c.fillRect(bx - 18, 0, 36, GROUND_Y); c.restore();
            } else {
                c.save(); c.strokeStyle = '#fff'; c.shadowColor = sb.color; c.shadowBlur = 24; c.lineWidth = 10;
                c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx + (Math.random() - 0.5) * 24, GROUND_Y); c.stroke(); c.restore();
            }
        });
        c.globalAlpha = 1;
    }
    drawPopups() {
        const c = this.ctx;
        this.popups.forEach((pop) => {
            const a = clamp(pop.life / pop.max, 0, 1);
            c.save(); c.globalAlpha = a; c.textAlign = 'center';
            const fontPx = Math.round(16 * pop.scale);
            c.font = 'bold ' + fontPx + 'px system-ui';
            const halfW = (c.measureText(pop.text).width || 80) * 0.5;
            const px = clamp(pop.x - this.camera, halfW + 16, W - halfW - 16);
            c.strokeStyle = '#080b14'; c.lineWidth = 4;
            c.strokeText(pop.text, px, pop.y);
            c.fillStyle = pop.color; c.fillText(pop.text, px, pop.y);
            c.restore();
        });
    }
    drawHUD(chapter) {
        const c = this.ctx;
        const fDef = this.getFormDef();
        c.fillStyle = 'rgba(7,12,26,0.9)';
        c.beginPath(); c.roundRect(16, 14, 398, 88, 9); c.fill();
        c.strokeStyle = fDef.glow; c.lineWidth = 2;
        c.beginPath(); c.roundRect(16, 14, 398, 88, 9); c.stroke();

        c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.fillText('LEGEND OF IGGY', 28, 35);
        // Padded form badge pill with clear spacing
        c.font = 'bold 9.5px system-ui';
        const bwBadge = Math.max(40, Math.ceil(c.measureText(fDef.badge).width) + 14);
        c.fillStyle = 'rgba(255,255,255,0.1)';
        c.beginPath(); c.roundRect(176, 22, bwBadge, 17, 6); c.fill();
        c.strokeStyle = this.form === 2 ? fDef.accent : fDef.glow; c.lineWidth = 1.2;
        c.beginPath(); c.roundRect(176, 22, bwBadge, 17, 6); c.stroke();
        c.fillStyle = this.form === 2 ? fDef.accent : fDef.glow;
        c.fillText(fDef.badge, 183, 34);
        c.font = 'bold 15px system-ui'; c.fillStyle = '#ff5c8a';
        const curHp = Math.max(0, Math.min(this.player.maxHp, this.player.hp));
        c.fillText('♥'.repeat(curHp) + '♡'.repeat(Math.max(0, this.player.maxHp - curHp)), 298, 35);

        c.fillStyle = '#b9f6e8'; c.font = '12.5px system-ui';
        c.fillText((this.chapter + 1) + ' / ' + CHAPTERS.length + ' · ' + chapter.name, 28, 55);
        c.fillStyle = '#ffe873'; c.font = 'bold 13.5px system-ui';
        c.fillText('✦ ' + this.crystals, 306, 55);

        // Spirit Orb slots for this stage's transformation (scaled by difficulty)!
        const orbGoal = this.getDifficulty().orbsNeeded;
        for (let i = 0; i < orbGoal; i++) {
            const ox = 316 + i * 20, oy = 76;
            const lit = i < Math.min(orbGoal, this.orbCount);
            c.fillStyle = lit ? fDef.accent : 'rgba(255,255,255,0.16)';
            c.beginPath(); c.arc(ox, oy, 6.5, 0, Math.PI * 2); c.fill();
            c.strokeStyle = lit ? '#fff' : 'rgba(180,220,255,0.4)'; c.lineWidth = 1.5; c.stroke();
        }
        c.fillStyle = '#a4e8ff'; c.font = 'bold 9px system-ui'; c.fillText('ORBS', 278, 79);

        c.fillStyle = 'rgba(5,10,20,0.85)'; c.fillRect(28, 80, 212, 9);
        c.fillStyle = this.player.overdrive >= 100 ? fDef.accent : fDef.glow;
        c.fillRect(28, 80, 212 * this.player.overdrive / 100, 9);
        c.strokeStyle = 'rgba(210,247,255,0.72)'; c.lineWidth = 1; c.strokeRect(28, 80, 212, 9);
        c.fillStyle = this.player.overdrive >= 100 ? '#ffd5ff' : '#c8f3fc';
        c.font = 'bold 9px system-ui';
        c.fillText(this.player.overdrive >= 100 ? fDef.howlName + ' · B' : 'FORM: ' + fDef.name + ' · ' + Math.floor(this.player.overdrive) + '%', 28, 75);

        const alive = this.enemies.filter((e) => e.alive).length;
        const boss = this.enemies.find((e) => e.boss && e.alive);
        c.fillStyle = 'rgba(7,12,26,0.9)';
        c.beginPath(); c.roundRect(W - 282, 14, 266, 68, 9); c.fill();
        c.strokeStyle = boss && boss.vulnerable ? '#ffe873' : 'rgba(111,231,245,0.5)'; c.lineWidth = 1.5;
        c.beginPath(); c.roundRect(W - 282, 14, 266, 68, 9); c.stroke();
        c.textAlign = 'right';
        c.fillStyle = boss && boss.vulnerable ? '#ffe873' : '#e6f4ff'; c.font = 'bold 13px system-ui';
        c.fillText(boss ? (boss.vulnerable ? boss.name + ' · CORE EXPOSED!' : boss.name + ' · ' + boss.phase.toUpperCase())
            : alive ? 'Clear the trail (' + alive + ' foes)' : 'Sky Gate OPEN →', W - 28, 37);
        c.fillStyle = this.comboCount >= 2 ? '#ff6ae8' : '#a4d0df';
        c.font = 'bold 11.5px system-ui';
        c.fillText(this.comboCount >= 2 ? this.comboCount + ' HIT COMBO!' : (this.checkpointReached ? 'Checkpoint Saved · Relics ' : 'Relics ') + this.relicsFound.length + '/' + CHAPTERS.length, W - 28, 59);
        c.textAlign = 'left';

        if (boss && !this.won && !this.gameOver && Math.abs(boss.x - this.player.x) < 520) {
            const bw = 420, bx = (W - bw) / 2, by = H - 54;
            c.fillStyle = 'rgba(7,10,24,0.88)';
            c.beginPath(); c.roundRect(bx - 10, by - 22, bw + 20, 40, 8); c.fill();
            c.strokeStyle = boss.vulnerable ? '#ffe873' : '#ff4d6d'; c.lineWidth = 1.8;
            c.beginPath(); c.roundRect(bx - 10, by - 22, bw + 20, 40, 8); c.stroke();
            c.fillStyle = '#fff'; c.font = 'bold 11px system-ui';
            c.fillText(boss.name.toUpperCase() + (boss.vulnerable ? ' — STRIKE CORE!' : ' — ' + chapter.bossWeakness.toUpperCase()), bx, by - 7);
            c.fillStyle = '#201324'; c.fillRect(bx, by, bw, 11);
            c.fillStyle = boss.vulnerable ? '#ffe873' : '#ff4d6d';
            c.fillRect(bx, by, bw * clamp(boss.hp / boss.max, 0, 1), 11);
            for (let s = 1; s < boss.max; s++) {
                c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(bx + (bw / boss.max) * s, by, 2, 11);
            }
        }

        const progress = clamp(this.player.x / (this.worldWidth - 40), 0, 1);
        c.fillStyle = 'rgba(7,12,26,0.78)'; c.fillRect(16, H - 18, W - 32, 8);
        c.fillStyle = chapter.accent; c.fillRect(16, H - 18, (W - 32) * progress, 8);
        c.fillStyle = '#4bffd6';
        c.fillRect(16 + (W - 32) * (chapter.checkpointX / (this.worldWidth - 40)) - 2, H - 21, 4, 14);
        c.fillStyle = '#ff4d6d'; c.fillRect(W - 22, H - 20, 8, 12);

        if (this.bannerTimer > 0 && !this.won && !this.gameOver && !this.paused) {
            const alpha = clamp(this.bannerTimer < 0.45 ? this.bannerTimer / 0.45 : 1, 0, 1);
            c.save(); c.globalAlpha = alpha;
            c.fillStyle = 'rgba(6,10,24,0.78)'; c.fillRect(0, 134, W, 78);
            c.fillStyle = chapter.accent; c.fillRect(0, 134, W, 2.5); c.fillRect(0, 210, W, 2.5);
            c.textAlign = 'center';
            c.shadowColor = chapter.accent; c.shadowBlur = 18;
            c.fillStyle = chapter.accent2; c.font = 'bold 28px system-ui';
            c.fillText(this.bannerText, W / 2, 170);
            c.shadowBlur = 0;
            c.fillStyle = '#e0f8ff'; c.font = 'bold 13.5px system-ui';
            c.fillText(this.bannerSub, W / 2, 196);
            c.restore();
        }
    }
    draw() {
        const c = this.ctx, chapter = CHAPTERS[Math.min(this.chapter, CHAPTERS.length - 1)];
        c.save();
        if (this.shake > 0 && !this.reducedMotion) {
            c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake * 0.7);
        }
        this.drawSky(chapter);
        this.drawForest(chapter);
        this.drawGround(chapter);
        this.drawSceneDetails(chapter);
        this.drawPlatforms(chapter);
        this.drawHazards();
        this.drawShrines(chapter);
        this.drawCheckpointAndRelic(chapter);
        this.pickups.forEach((item) => this.drawPickup(item));
        this.spiritOrbs.forEach((orb) => this.drawSpiritOrb(orb));
        this.heartDrops.forEach((hd) => this.drawHeartDrop(hd));
        this.projectiles.forEach((orb) => this.drawProjectile(orb));
        this.playerShots.forEach((s) => this.drawWireframeSphere(s.x - this.camera, s.y, s.radius, s.color));
        this.enemies.forEach((enemy) => this.drawEnemy(enemy));
        this.drawTransformSequence(c);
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
            c.fillText(this.chapter >= CHAPTERS.length - 1 ? 'VICTORY!' : nextChapter.name, W / 2, H / 2 - 12);
            c.font = '16px system-ui'; c.fillStyle = '#6cf6ff';
            c.fillText(this.chapter >= CHAPTERS.length - 1 ? 'Stormglass Keep is restored!' : 'Form resets to Cyber Pup · Earn the ' + this.getFormDef(2, Math.min(this.chapter + 1, CHAPTERS.length - 1)).name + '!', W / 2, H / 2 + 24);
            c.textAlign = 'left';
        } else if (this.transition < 0) {
            c.fillStyle = 'rgba(7,12,28,' + clamp(-this.transition / 0.75, 0, 1) + ')'; c.fillRect(0, 0, W, H);
        }
        if (this.paused) {
            c.fillStyle = 'rgba(8,14,28,0.8)'; c.fillRect(0, 0, W, H);
            c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 40px system-ui'; c.fillText('PAUSED', W / 2, H / 2 - 20);
            c.font = '15px system-ui'; c.fillStyle = '#a4e8ff';
            c.fillText('Current Form: ' + this.getFormDef().name + ' · ' + this.getFormDef().perk, W / 2, H / 2 + 16);
            c.fillStyle = '#ffe873'; c.fillText('Press P to continue', W / 2, H / 2 + 46);
            c.textAlign = 'left';
        }
        if (this.gameOver) {
            c.fillStyle = 'rgba(22,4,14,0.86)'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center';
            c.shadowColor = '#ff3864'; c.shadowBlur = 32;
            c.fillStyle = '#ff5c8a'; c.font = 'bold 56px system-ui'; c.fillText('GAME OVER', W / 2, H / 2 - 42);
            c.shadowBlur = 0; c.fillStyle = '#fff'; c.font = '18px system-ui';
            c.fillText('Stage ' + (this.chapter + 1) + ' · ' + chapter.name + ' · ✦ ' + this.crystals + ' crystals · Max Combo: ' + this.maxCombo, W / 2, H / 2 + 8);
            c.fillStyle = '#ffe873'; c.font = 'bold 16px system-ui';
            c.fillText(this.checkpointReached ? 'Retry Checkpoint or restart Stage with 5 fresh hearts' : 'Press Enter / R or click to Retry with 5 fresh hearts', W / 2, H / 2 + 46);
            c.textAlign = 'left';
        }
        if (this.won) {
            c.fillStyle = 'rgba(8,12,26,0.82)'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center'; c.shadowColor = '#ffe28b'; c.shadowBlur = 28;
            c.fillStyle = '#fff2b1'; c.font = 'bold 44px system-ui'; c.fillText('THE KEEP IS SAFE!', W / 2, H / 2 - 58);
            c.shadowBlur = 0; c.fillStyle = '#fff'; c.font = '19px system-ui';
            c.fillText('Iggy found ' + this.crystals + ' crystals · ' + this.relicsFound.length + '/' + CHAPTERS.length + ' Cyber Relics · Max Combo: ' + this.maxCombo, W / 2, H / 2 - 12);
            c.fillStyle = '#8ef7ff'; c.font = '15px system-ui';
            c.fillText('Apex Forms: Verdant Werebear · Solar Thunder-Dragon · Storm Weretiger-Volt', W / 2, H / 2 + 22);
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
            : boss ? chapter.name + ' · ' + this.getFormDef().badge + ' · ' + boss.name + ' ' + boss.hp + '/' + boss.max
                : chapter.name + ' · ' + this.getFormDef().badge + ' · ' + alive + ' foes';
        if (this.retryWrap) this.retryWrap.hidden = !this.gameOver;
        if (this.retryButton) this.retryButton.hidden = !this.gameOver;
        if (this.ckptButton) this.ckptButton.hidden = !this.gameOver || !this.checkpointReached;
        const dashButton = this.controls.querySelector('[data-action="dash"]');
        dashButton.disabled = this.player.dashCooldown > 0;
        dashButton.textContent = this.player.dashCooldown > 0 ? 'Dash · ' + this.player.dashCooldown.toFixed(1) + 's' : 'Dash';
        const jumpButton = this.controls.querySelector('[data-action="jump"]');
        if (jumpButton) {
            const left = Math.max(0, (this.player.maxJumps || 2) - this.player.jumpsUsed);
            jumpButton.textContent = !this.player.grounded && left === 1 ? '2× Jump!' : 'Jump';
            jumpButton.disabled = !this.player.grounded && left === 0;
        }
        const howlButton = this.controls.querySelector('[data-action="howl"]');
        howlButton.disabled = this.player.overdrive < 100;
        howlButton.textContent = this.player.overdrive >= 100 ? this.getFormDef().howlName : 'Howl · ' + Math.floor(this.player.overdrive) + '%';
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
    title.innerHTML = '<strong>Moonpetal Quest</strong><span>Stage Transformations · Relics · Boss Counters</span>';
    const status = document.createElement('span'); status.className = 'pc-adventure-status'; status.setAttribute('aria-live', 'polite');
    header.append(title, status);

    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Side-scrolling cyber-fantasy action platformer. Move with A and D or Left and Right arrows, jump and double jump with W, Up arrow, or Space, crouch or drop through platforms with S or Down arrow, bark with X, claw with Z, pounce with V, trigger your stage Howl with B, and dash with C or Shift.');

    const metaBar = document.createElement('div'); metaBar.className = 'pc-adventure-meta';
    const controls = document.createElement('div'); controls.className = 'pc-adventure-controls';
    controls.innerHTML = '<button type="button" data-move="-1" aria-label="Move left">←</button><button type="button" data-action="jump" aria-label="Jump or double jump">Jump</button><button type="button" data-action="attack">Bark · X</button><button type="button" data-action="claw">Claws · Z</button><button type="button" data-action="pounce">Pounce · V</button><button type="button" data-action="howl" disabled>Howl · 0%</button><button type="button" data-action="dash">Dash</button><button type="button" data-move="1" aria-label="Move right">→</button><button type="button" data-action="music" aria-label="Toggle original fantasy choir score" aria-pressed="true">♫ Score on</button>';
    const retryWrap = document.createElement('div'); retryWrap.className = 'pc-adventure-retry'; retryWrap.hidden = true;
    retryWrap.innerHTML = '<button type="button" data-action="retry">↻ Retry Stage (5 Hearts)</button> <button type="button" data-action="checkpoint" hidden>⚑ Retry Checkpoint</button>';
    const help = document.createElement('p'); help.className = 'pc-adventure-help';
    help.textContent = 'Every stage resets Iggy to Cyber Pup — hit Shrines & defeat foes for Spirit Orbs (2 Easy · 3 Normal/Hard) to unleash that stage’s Apex Transformation! Move: A/D · Jump/2×: W/↑/Space · Drop/Fast-fall: S/↓ · Bark X · Claw Z · Pounce V · Dash C/Shift · Howl B.';
    panel.append(header, metaBar, canvas, controls, retryWrap, help);

    const engine = new Adventure(canvas, status, controls);
    engine.retryWrap = retryWrap;
    engine.retryButton = retryWrap.querySelector('[data-action="retry"]');
    engine.ckptButton = retryWrap.querySelector('[data-action="checkpoint"]');
    engine.retryButton.addEventListener('click', () => engine.retryStage());
    engine.ckptButton.addEventListener('click', () => engine.retryCheckpoint());

    const renderMetaBar = () => {
        metaBar.replaceChildren();
        const stgWrap = document.createElement('div'); stgWrap.className = 'pc-adventure-stages';
        CHAPTERS.forEach((ch, idx) => {
            const b = document.createElement('button'); b.type = 'button';
            b.className = 'pc-adventure-chip' + (engine.chapter === idx ? ' on' : '');
            b.textContent = 'S' + (idx + 1) + ': ' + ch.name.split(' ')[0];
            b.title = 'Jump to ' + ch.name + ' (resets to Cyber Pup · Apex: ' + STAGE_FORMS[idx][2].name + ')';
            b.addEventListener('click', () => engine.selectChapter(idx));
            stgWrap.appendChild(b);
        });
        const diffWrap = document.createElement('div'); diffWrap.className = 'pc-adventure-diffs';
        diffWrap.setAttribute('role', 'group'); diffWrap.setAttribute('aria-label', 'Difficulty setting');
        DIFF_ORDER.forEach((id) => {
            const d = DIFFICULTIES[id];
            const b = document.createElement('button'); b.type = 'button';
            b.className = 'pc-adventure-chip pc-adventure-diff' + (engine.difficulty === id ? ' on' : '');
            b.dataset.diff = id;
            b.textContent = d.label;
            b.setAttribute('aria-pressed', String(engine.difficulty === id));
            b.title = d.label + ': ' + d.maxHp + ' hearts · ' + d.orbsNeeded + ' orbs to transform';
            b.addEventListener('click', () => engine.setDifficulty(id));
            diffWrap.appendChild(b);
        });
        const aStats = readAcademyStats();
        const cosSel = document.createElement('select');
        cosSel.className = 'pc-adventure-cosmetic';
        cosSel.setAttribute('aria-label', 'Academy cosmetic gear');
        COSMETICS.forEach((cos) => {
            const unlocked = cos.req(aStats);
            const o = document.createElement('option');
            o.value = cos.id;
            o.disabled = !unlocked;
            o.textContent = (unlocked ? '✦ ' : '🔒 ') + cos.label + (unlocked ? '' : ' (' + cos.desc + ')');
            cosSel.appendChild(o);
        });
        cosSel.value = COSMETICS.find((c) => c.id === engine.cosmetic && c.req(aStats)) ? engine.cosmetic : 'classic';
        cosSel.addEventListener('change', () => engine.setCosmetic(cosSel.value));
        const formBadge = document.createElement('span');
        formBadge.className = 'pc-adventure-form-pill';
        formBadge.textContent = 'Apex: ' + engine.getFormDef(2).name;
        metaBar.append(stgWrap, diffWrap, formBadge, cosSel);
    };
    engine.onMetaChange = renderMetaBar;
    renderMetaBar();

    const rec = PC.WM.open({
        key: 'iggy-adventure', title: 'Legend of Iggy', icon: '🧭', el: panel, w: 940, h: 685,
        onClose: () => { engine.destroy(); currentWindow = null; }
    });
    rec.adventure = engine;
    currentWindow = rec;
    return rec;
}

window.IggyAdventure = {
    open,
    chapters: CHAPTERS.map((chapter) => chapter.name),
    stages: CHAPTERS.map((chapter, idx) => ({
        name: chapter.name,
        boss: chapter.boss,
        bossType: chapter.bossType,
        apexForm: STAGE_FORMS[idx][2].name,
        bossWeakness: chapter.bossWeakness
    })),
    attacks: Object.keys(ATTACKS),
    forms: FORMS.map((f) => f.name),
    stageForms: STAGE_FORMS.map((list) => list.map((f) => f.name)),
    difficulties: DIFF_ORDER.map((id) => ({ id, label: DIFFICULTIES[id].label, maxHp: DIFFICULTIES[id].maxHp })),
    cosmetics: COSMETICS.map((c) => ({ id: c.id, label: c.label, desc: c.desc })),
    musicStyle: 'original-fantasy-choir-synth',
    saveKey: SAVE_KEY
};
})();
