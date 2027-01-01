/* ============================================================
   CYBERCRITTERS ARCADE
   Six playable retro games, original synthesised audio, shared
   shell with menu, high scores, achievements and BITZ rewards.

   Self-contained: attaches window.CyberArcade and touches nothing
   else on the page. One game runs at a time; every game is torn
   down completely before the next starts.
   ============================================================ */
(function () {
'use strict';

const W = 480, H = 320;                     // logical canvas, scaled by CSS
const SAVE_KEY = 'cybercritters_arcade_v1';

/* ------------------------------------------------------------------
   AUDIO - everything is synthesised, so there are no asset licences
   to worry about and nothing to download.
   ------------------------------------------------------------------ */
const Audio = {
    ctx: null, master: null, musicBus: null, sfxBus: null,
    cfg: { master: 0.7, music: 0.5, sfx: 0.8, muted: false },
    seq: null, _tracks: {},

    init() {
        if (this.ctx) return true;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.musicBus = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain();
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        this.master.connect(this.ctx.destination);
        this.applyVolumes();
        return true;
    },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    applyVolumes() {
        if (!this.ctx) return;
        const m = this.cfg.muted ? 0 : this.cfg.master;
        this.master.gain.setTargetAtTime(m, this.ctx.currentTime, 0.02);
        this.musicBus.gain.setTargetAtTime(this.cfg.music, this.ctx.currentTime, 0.02);
        this.sfxBus.gain.setTargetAtTime(this.cfg.sfx, this.ctx.currentTime, 0.02);
    },

    /* ---- one-shot effects ---- */
    tone(freq, dur, type, vol, slideTo, delay) {
        if (!this.ctx || this.cfg.muted) return;
        const t = this.ctx.currentTime + (delay || 0);
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type || 'square';
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol || 0.25), t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.sfxBus);
        o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol, hp, delay) {
        if (!this.ctx || this.cfg.muted) return;
        const t = this.ctx.currentTime + (delay || 0);
        const n = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
        const src = this.ctx.createBufferSource(); src.buffer = buf;
        const f = this.ctx.createBiquadFilter();
        f.type = hp ? 'highpass' : 'lowpass';
        f.frequency.value = hp || 1200;
        const g = this.ctx.createGain(); g.gain.value = vol || 0.2;
        src.connect(f); f.connect(g); g.connect(this.sfxBus);
        src.start(t);
    },

    sfx(name) {
        if (!this.ctx) return;
        switch (name) {
            case 'laser':     this.tone(880, 0.12, 'sawtooth', 0.18, 180); break;
            case 'explode':   this.noise(0.28, 0.28, 0); this.tone(180, 0.26, 'square', 0.16, 48); break;
            case 'hurt':      this.tone(220, 0.26, 'sawtooth', 0.24, 70); this.noise(0.18, 0.16, 0); break;
            case 'shield':    this.tone(420, 0.22, 'sine', 0.2, 900); break;
            case 'power':     [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.1, 'square', 0.17, null, i * 0.055)); break;
            case 'boss':      [110, 98, 87, 110].forEach((f, i) => this.tone(f, 0.34, 'sawtooth', 0.22, null, i * 0.17)); break;
            case 'gameover':  [440, 349, 294, 220].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.22, null, i * 0.16)); break;
            case 'victory':   [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.26, 'square', 0.2, null, i * 0.1)); break;
            case 'blip':      this.tone(1200, 0.05, 'square', 0.12); break;
            case 'select':    this.tone(700, 0.07, 'square', 0.15, 1100); break;
            case 'coin':      this.tone(988, 0.07, 'square', 0.16); this.tone(1319, 0.14, 'square', 0.16, null, 0.07); break;
            case 'paddle':    this.tone(520, 0.07, 'square', 0.2, 660); break;
            case 'wall':      this.tone(330, 0.06, 'square', 0.14); break;
            case 'brick':     this.tone(760, 0.07, 'square', 0.17, 520); this.noise(0.07, 0.1, 2000); break;
            case 'engine':    this.tone(90, 0.18, 'sawtooth', 0.1, 130); break;
            case 'brake':     this.noise(0.3, 0.18, 900); break;
            case 'boost':     this.tone(300, 0.3, 'sawtooth', 0.2, 1200); break;
            case 'check':     this.tone(880, 0.1, 'square', 0.18); this.tone(1175, 0.16, 'square', 0.18, null, 0.09); break;
            case 'count':     this.tone(440, 0.14, 'square', 0.2); break;
            case 'eat':       this.tone(660, 0.06, 'square', 0.16, 880); break;
            case 'special':   [784, 988, 1319].forEach((f, i) => this.tone(f, 0.1, 'triangle', 0.18, null, i * 0.06)); break;
            case 'alert':     this.tone(300, 0.18, 'sawtooth', 0.2, 520); break;
            case 'level':     [659, 784, 988, 1319].forEach((f, i) => this.tone(f, 0.18, 'square', 0.18, null, i * 0.09)); break;
            case 'highscore': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.18, 'square', 0.2, null, i * 0.11)); break;
            case 'bark':      this.tone(420, 0.08, 'sawtooth', 0.2, 220); this.noise(0.06, 0.12, 1600, 0.01); this.tone(540, 0.09, 'sawtooth', 0.16, 260, 0.11); break;
            case 'snort':     this.noise(0.11, 0.16, 480); this.tone(150, 0.09, 'sawtooth', 0.12, 95, 0.02); break;
            case 'squeak':    this.tone(1550, 0.09, 'sine', 0.18, 2200); this.tone(1900, 0.08, 'sine', 0.14, 1350, 0.08); break;
            case 'boing':     this.tone(180, 0.24, 'triangle', 0.22, 520); this.tone(480, 0.18, 'sine', 0.16, 240, 0.1); break;
            case 'couch':     this.noise(0.16, 0.2, 0); this.tone(140, 0.16, 'triangle', 0.22, 340); this.tone(360, 0.14, 'sine', 0.14, 260, 0.08); break;
            case 'slip':      this.tone(980, 0.34, 'sine', 0.18, 240); this.tone(240, 0.18, 'triangle', 0.14, 620, 0.3); break;
            case 'giggle':    [880, 1175, 988, 1319, 1046].forEach((f, i) => this.tone(f, 0.055, 'triangle', 0.15, f * 1.12, i * 0.065)); break;
            case 'sorry':     [660, 587, 523, 622, 740, 660].forEach((f, i) => this.tone(f, 0.085, 'triangle', 0.17, f * 1.04, i * 0.08)); break;
            case 'chime':     [1046, 1319, 1568].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.16, null, i * 0.05)); break;
            case 'bumper':    this.tone(280, 0.08, 'square', 0.18, 90); this.tone(920, 0.05, 'triangle', 0.1, null, 0.01); break;
            case 'flipper':   this.tone(260, 0.04, 'triangle', 0.14, 110); this.noise(0.03, 0.07, 1900); break;
            case 'trapdoor':  this.noise(0.24, 0.18, 700); this.tone(320, 0.25, 'sawtooth', 0.14, 90); break;
            case 'quack':     this.tone(520, 0.11, 'sawtooth', 0.18, 340); this.tone(480, 0.09, 'sawtooth', 0.14, 300, 0.11); break;
            case 'ufo':       for (let i = 0; i < 6; i++) this.tone(i % 2 ? 780 : 1120, 0.08, 'sine', 0.14, i % 2 ? 1120 : 780, i * 0.08); break;
            case 'disco':     [523, 659, 784, 988, 1175, 1319].forEach((f, i) => this.tone(f, 0.09, 'square', 0.12, null, i * 0.06)); break;
            case 'secret':    [523, 659, 784, 1046, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.2, null, i * 0.075)); break;
        }
    },

    /* ---- music: a tiny step sequencer, one track at a time ---- */
    tracks: {
        invaders: { bpm: 132, wave: 'square', bass: [0,0,3,3,5,5,3,3,7,7,5,5,3,3,0,0],
                    lead: [12,null,15,null,19,null,15,null,17,null,15,null,12,null,null,null], root: 110 },
        racer:    { bpm: 150, wave: 'sawtooth', bass: [0,0,0,7,0,0,5,5,0,0,0,7,3,3,2,2],
                    lead: [12,14,15,14,12,null,10,null,12,14,15,17,19,null,null,null], root: 98 },
        breaker:  { bpm: 124, wave: 'square', bass: [0,null,0,null,5,null,5,null,3,null,3,null,7,null,7,null],
                    lead: [7,null,12,null,10,null,7,null,5,null,7,null,3,null,null,null], root: 131 },
        snake:    { bpm: 112, wave: 'triangle', bass: [0,null,4,null,7,null,4,null,2,null,5,null,9,null,7,null],
                    lead: [16,14,12,14,16,19,16,14,12,null,9,null,12,null,null,null], root: 147 },
        pong:     { bpm: 108, wave: 'square', bass: [0,null,null,0,null,null,5,null,3,null,null,3,null,null,7,null],
                    lead: [null,12,null,null,15,null,null,12,null,10,null,null,12,null,null,null], root: 123 },
        maze:     { bpm: 128, wave: 'square', bass: [0,3,5,3,0,3,5,7,0,3,5,3,8,7,5,3],
                    lead: [12,null,null,15,null,17,null,15,12,null,null,10,null,12,null,null], root: 110 },
        pinball:  { bpm: 138, wave: 'square', bass: [0,0,5,5,7,7,5,5,3,3,7,7,10,10,7,5],
                    lead: [12,null,16,null,19,16,null,12,14,null,17,null,19,null,null,null], root: 116 },
        classic:  { bpm: 136, wave: 'sawtooth', bass: [0,0,7,7,3,3,5,5,0,0,7,7,8,8,5,5],
                    lead: [12,15,19,15,17,15,12,null,12,15,19,22,19,17,15,null], root: 131 },
        sorrycody:{ bpm: 146, wave: 'sine', leadWave: 'triangle', leadVol: 0.11, bass: [0,null,7,null,5,null,7,null,4,null,7,null,2,null,7,null],
                    lead: [12,16,19,24,21,19,16,null,14,17,21,23,24,21,19,null], root: 262 },
        sorrydisco:{ bpm: 164, wave: 'triangle', leadWave: 'triangle', leadVol: 0.10, bass: [0,0,12,0,5,5,17,5,7,7,19,7,4,4,16,4],
                    lead: [12,16,19,24,23,21,19,16,17,21,24,26,24,21,19,null], root: 262 },
        menu:     { bpm: 100, wave: 'triangle', bass: [0,null,5,null,7,null,5,null,3,null,7,null,10,null,7,null],
                    lead: [null,19,null,17,null,15,null,17,null,19,null,22,null,19,null,null], root: 110 }
    },

    playMusic(name) {
        if (!this.ctx) return;
        if (this.seq && this.seq.name === name) return;
        this.stopMusic();
        const tr = this.tracks[name];
        if (!tr) return;
        const step = 60 / tr.bpm / 2;                 // eighth notes
        this.seq = { name, step, i: 0, next: this.ctx.currentTime + 0.06, timer: null, tr };
        const semi = (n) => tr.root * Math.pow(2, n / 12);
        const schedule = () => {
            if (!this.seq) return;
            const s = this.seq;
            while (s.next < this.ctx.currentTime + 0.25) {
                const k = s.i % 16;
                const bn = tr.bass[k], ln = tr.lead[k];
                if (bn !== null && bn !== undefined) this.mnote(semi(bn) / 2, s.step * 0.92, tr.wave, 0.16, s.next);
                if (ln !== null && ln !== undefined) this.mnote(semi(ln), s.step * 0.7, tr.leadWave || 'square', tr.leadVol || 0.085, s.next);
                if (k % 4 === 0) this.mnoise(s.next, 0.05);      // soft kick
                s.i++; s.next += s.step;
            }
            s.timer = setTimeout(schedule, 60);
        };
        schedule();
    },
    mnote(freq, dur, type, vol, when) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(freq, when);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(vol, when + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        o.connect(g); g.connect(this.musicBus);
        o.start(when); o.stop(when + dur + 0.02);
    },
    mnoise(when, vol) {
        const n = Math.floor(this.ctx.sampleRate * 0.06);
        const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
        const src = this.ctx.createBufferSource(); src.buffer = buf;
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
        const g = this.ctx.createGain(); g.gain.value = vol;
        src.connect(f); f.connect(g); g.connect(this.musicBus);
        src.start(when);
    },
    stopMusic() {
        if (this.seq) { clearTimeout(this.seq.timer); this.seq = null; }
    }
};

/* ------------------------------------------------------------------
   INPUT - listeners live only while a game is open, and are removed
   on teardown so they can never leak or steal keys from the site.
   ------------------------------------------------------------------ */
const Input = {
    down: {}, pressed: {}, active: false, enabled: false,
    _kd: null, _ku: null, _blur: null,
    start() {
        if (this.active) return;
        this.active = true; this.down = {}; this.pressed = {};
        this._kd = (e) => {
            // `enabled` is owned by the shell: keys are swallowed ONLY while the
            // arcade is open, so the rest of the site keeps its shortcuts.
            if (!this.enabled) return;
            const k = this.norm(e);
            if (!k) return;
            if (!this.down[k]) this.pressed[k] = true;
            this.down[k] = true;
            if (['up','down','left','right','fire','pause','back','start'].indexOf(k) !== -1) e.preventDefault();
        };
        this._ku = (e) => { const k = this.norm(e); if (k) this.down[k] = false; };
        this._blur = () => { this.down = {}; this.pressed = {}; };
        window.addEventListener('keydown', this._kd, { passive: false });
        window.addEventListener('keyup', this._ku);
        window.addEventListener('blur', this._blur);
    },
    stop() {
        if (!this.active) return;
        window.removeEventListener('keydown', this._kd);
        window.removeEventListener('keyup', this._ku);
        window.removeEventListener('blur', this._blur);
        this.active = false; this.down = {}; this.pressed = {};
    },
    norm(e) {
        const k = e.key;
        if (k === 'ArrowUp' || k === 'w' || k === 'W') return 'up';
        if (k === 'ArrowDown' || k === 's' || k === 'S') return 'down';
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') return 'left';
        if (k === 'ArrowRight' || k === 'd' || k === 'D') return 'right';
        if (k === ' ' || k === 'Spacebar') return 'fire';
        if (k === 'Enter') return 'start';
        if (k === 'Escape') return 'back';
        if (k === 'p' || k === 'P') return 'pause';
        return null;
    },
    isDown(k) { return !!this.down[k]; },
    hit(k) { if (this.pressed[k]) { this.pressed[k] = false; return true; } return false; },
    clearPresses() { this.pressed = {}; },
    // on-screen buttons feed the same state
    setVirtual(k, v) { if (v) { if (!this.down[k]) this.pressed[k] = true; this.down[k] = true; } else this.down[k] = false; }
};

/* ------------------------------------------------------------------
   SAVE - scores, achievements, audio prefs
   ------------------------------------------------------------------ */
const Store = {
    data: { scores: {}, plays: {}, wins: {}, best: {}, ach: {}, audio: null, paid: {} },
    load() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    ['scores', 'plays', 'wins', 'best', 'ach', 'audio', 'paid'].forEach(k => {
                        if (parsed[k] && typeof parsed[k] === 'object' && !Array.isArray(parsed[k])) {
                            this.data[k] = parsed[k];
                        }
                    });
                }
            }
        } catch (e) { /* private mode: run without persistence */ }
        if (this.data.audio && typeof this.data.audio === 'object') {
            ['muted', 'vol', 'sfx', 'music'].forEach(k => {
                if (k in this.data.audio) Audio.cfg[k] = this.data.audio[k];
            });
        }
    },
    save() {
        this.data.audio = Audio.cfg;
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) {}
    },
    high(id) { return this.data.scores[id] || 0; },
    submit(id, score, level) {
        this.data.plays[id] = (this.data.plays[id] || 0) + 1;
        let record = false;
        if (score > (this.data.scores[id] || 0)) { this.data.scores[id] = score; record = true; }
        if (level && level > (this.data.best[id] || 0)) this.data.best[id] = level;
        this.save();
        return record;
    },
    win(id) { this.data.wins[id] = (this.data.wins[id] || 0) + 1; this.save(); },
    totalPlays() { return Object.values(this.data.plays).reduce((a, b) => a + b, 0); },
    unlock(key) {
        if (this.data.ach[key]) return false;
        this.data.ach[key] = Date.now(); this.save(); return true;
    }
};

const ACHIEVEMENTS = {
    first_win:   { name: 'FIRST VICTORY',  hint: 'Win any game' },
    ten_plays:   { name: '10 GAMES PLAYED', hint: 'Play ten rounds' },
    perfect_pong:{ name: 'PERFECT MATCH',  hint: 'Win Pong without conceding' },
    snake_master:{ name: 'SNAKE MASTER',   hint: 'Reach length 30 in Byte Snake' },
    boss_down:   { name: 'BOSS DESTROYER', hint: 'Defeat an Invaders boss' },
    maze_explorer:{name: 'MAZE EXPLORER',  hint: 'Clear 3 Circuit Maze levels' }
};

/* ------------------------------------------------------------------
   BITZ - small, capped, one-off-per-milestone rewards.
   ------------------------------------------------------------------ */
const Reward = {
    give(reason, amount) {
        // never pay twice for the same milestone
        if (Store.data.paid[reason]) return 0;
        Store.data.paid[reason] = true; Store.save();
        if (window.state && typeof window.state.bitz === 'number') {
            window.state.bitz += amount;
            if (window.arcadeSyncBitz) window.arcadeSyncBitz();
        }
        Audio.sfx('coin');
        return amount;
    },
    // repeatable but rate-limited: a win is worth something every time,
    // but only once per completed game, never for opening a menu
    forWin(gameId) {
        if (window.state && typeof window.state.bitz === 'number') {
            window.state.bitz += 5;
            if (window.arcadeSyncBitz) window.arcadeSyncBitz();
        }
        Audio.sfx('coin');
        return 5;
    }
};

/* ------------------------------------------------------------------
   DRAW HELPERS - shared retro look
   ------------------------------------------------------------------ */
function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w, h); }
function text(ctx, s, x, y, size, c, align) {
    ctx.fillStyle = c || '#e8f6ff';
    ctx.font = (size || 10) + "px 'Press Start 2P', 'Courier New', monospace";
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(s, x, y);
    ctx.textAlign = 'left';
}
function glowText(ctx, s, x, y, size, c, align) {
    ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 10;
    text(ctx, s, x, y, size, c, align);
    ctx.restore();
}
function starfield(ctx, stars, dt, speed) {
    for (const s of stars) {
        s.y += (s.z * speed) * dt;
        if (s.y > H) { s.y = -2; s.x = Math.random() * W; }
        px(ctx, s.x, s.y, s.z > 1.6 ? 2 : 1, s.z > 1.6 ? 2 : 1,
           s.z > 1.6 ? 'rgba(180,230,255,0.9)' : 'rgba(120,170,210,0.55)');
    }
}
function mkStars(n) {
    const a = [];
    for (let i = 0; i < n; i++) a.push({ x: Math.random() * W, y: Math.random() * H, z: 0.6 + Math.random() * 1.8 });
    return a;
}

/* particles - pooled and capped so they can never grow without bound */
class Particles {
    constructor(max) {
        this.max = max || 180;
        this.list = [];
        this.rings = [];
        this.popups = [];
    }
    burst(x, y, n, color, speed, life) {
        for (let i = 0; i < n && this.list.length < this.max; i++) {
            const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (speed || 90);
            this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                             t: 0, life: life || 0.5, c: color || '#7df9ff',
                             sz: Math.random() < 0.35 ? 3 : 2 });
        }
    }
    ring(x, y, maxR, color, life) {
        if (this.rings.length >= 16) this.rings.shift();
        this.rings.push({ x, y, maxR: maxR || 26, c: color || '#7df9ff', t: 0, life: life || 0.35 });
    }
    popup(x, y, label, color, life) {
        if (this.popups.length >= 14) this.popups.shift();
        this.popups.push({ x, y, label: String(label), c: color || '#ffe14d', t: 0, life: life || 0.65 });
    }
    update(dt) {
        for (let i = this.list.length - 1; i >= 0; i--) {
            const p = this.list[i];
            p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt;
            if (p.t >= p.life) this.list.splice(i, 1);
        }
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const r = this.rings[i];
            r.t += dt;
            if (r.t >= r.life) this.rings.splice(i, 1);
        }
        for (let i = this.popups.length - 1; i >= 0; i--) {
            const o = this.popups[i];
            o.t += dt; o.y -= 28 * dt;
            if (o.t >= o.life) this.popups.splice(i, 1);
        }
    }
    draw(ctx) {
        for (const r of this.rings) {
            const p = Math.min(1, r.t / r.life);
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - p) * 0.75;
            ctx.strokeStyle = r.c;
            ctx.lineWidth = Math.max(1, (1 - p) * 2.5);
            ctx.beginPath();
            ctx.arc(r.x, r.y, 4 + r.maxR * p, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        for (const p of this.list) {
            const a = 1 - p.t / p.life;
            ctx.globalAlpha = a < 0 ? 0 : a;
            px(ctx, p.x, p.y, p.sz || 2, p.sz || 2, p.c);
            if (a > 0.55) px(ctx, p.x, p.y, 1, 1, '#ffffff');
        }
        ctx.globalAlpha = 1;
        for (const o of this.popups) {
            const a = Math.max(0, 1 - Math.pow(o.t / o.life, 1.5));
            ctx.save();
            ctx.globalAlpha = a;
            ctx.shadowColor = o.c;
            ctx.shadowBlur = 6;
            text(ctx, o.label, o.x, o.y, 7, o.c, 'center');
            ctx.restore();
        }
    }
    clear() { this.list.length = 0; this.rings.length = 0; this.popups.length = 0; }
}

function drawHorizonGrid(ctx, t, horizonY, col) {
    const lineCol = col || 'rgba(0,243,255,0.16)';
    ctx.save();
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 1;
    // Radiating perspective lanes
    for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * 16, horizonY);
        ctx.lineTo(W / 2 + i * 68, H);
        ctx.stroke();
    }
    // Scrolling horizontal depth bands
    const scroll = (t * 0.7) % 1;
    for (let k = 0; k < 8; k++) {
        const f = Math.pow((k + scroll) / 8, 2.0);
        const y = horizonY + f * (H - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }
    ctx.restore();
}

function drawVignette(ctx) {
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,4,14,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
}

window.CyberArcade = { Audio, Input, Store, Reward, ACHIEVEMENTS,
                       _helpers: { px, text, glowText, starfield, mkStars, Particles, drawHorizonGrid, drawVignette }, W, H };
})();

/* ============================================================
   GAMES 1-3
   ============================================================ */
(function () {
'use strict';
const A = window.CyberArcade;
const { px, text, glowText, starfield, mkStars, Particles, drawHorizonGrid, drawVignette } = A._helpers;
const W = A.W, H = A.H, Audio = A.Audio, Input = A.Input, Store = A.Store;

/* ---------------- shared base ---------------- */
class Game {
    constructor() {
        this.score = 0; this.lives = 3; this.level = 1;
        this.over = false; this.won = false; this.t = 0;
        this.fx = new Particles(220);
        this.flash = 0;
    }
    shake(n) { this.flash = n; }
    hudTop(ctx, extra) {
        const g = ctx.createLinearGradient(0, 0, 0, 17);
        g.addColorStop(0, 'rgba(10,16,34,0.95)');
        g.addColorStop(1, 'rgba(4,8,20,0.88)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, 17);
        px(ctx, 0, 16, W, 1, 'rgba(0,243,255,0.42)');
        px(ctx, 0, 15, W, 1, 'rgba(255,0,160,0.16)');
        text(ctx, 'SCORE ' + this.score, 7, 5, 7, '#7df9ff');
        if (extra) {
            ctx.save();
            ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 5;
            text(ctx, extra, W / 2, 5, 7, '#ffe14d', 'center');
            ctx.restore();
        }
        text(ctx, 'LV' + this.level + '  ' + '♥'.repeat(Math.max(0, this.lives)), W - 7, 5, 7, '#ff5fa2', 'right');
    }
    destroy() { this.fx.clear(); }
}

/* ============================================================
   1. NEON INVADERS
   ============================================================ */
class NeonInvaders extends Game {
    constructor() {
        super();
        this.id = 'invaders'; this.music = 'invaders';
        this.stars = mkStars(60);
        this.ship = { x: W / 2, y: H - 26, w: 18, h: 12, cool: 0, rapid: 0, shield: 0, inv: 0 };
        this.shots = []; this.ebul = []; this.enemies = []; this.powers = [];
        this.boss = null; this.wave = 1; this.dir = 1; this.stepT = 0;
        this.spawnWave();
    }
    spawnWave() {
        this.enemies.length = 0; this.ebul.length = 0;
        const isBoss = this.wave % 3 === 0;
        if (isBoss) {
            this.boss = { x: W / 2, y: 54, w: 64, h: 30, hp: 18 + this.wave * 5, max: 18 + this.wave * 5,
                          vx: 52 + this.wave * 5, fire: 0, phase: 0 };
            Audio.sfx('boss');
            return;
        }
        this.boss = null;
        const rows = Math.min(4, 2 + Math.floor(this.wave / 2)), cols = 8;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            // three enemy types: drifter, diver, shooter
            const type = r === 0 ? 2 : (r === 1 ? 1 : 0);
            this.enemies.push({ x: 46 + c * 46, y: 34 + r * 26, w: 20, h: 14,
                                type, hp: type === 2 ? 2 : 1, dive: 0, fire: Math.random() * 4 });
        }
    }
    update(dt) {
        this.t += dt;
        const s = this.ship;
        if (Input.isDown('left'))  s.x -= 190 * dt;
        if (Input.isDown('right')) s.x += 190 * dt;
        s.x = Math.max(12, Math.min(W - 12, s.x));
        s.cool -= dt; s.rapid -= dt; s.shield -= dt; s.inv -= dt;
        if (Input.isDown('fire') && s.cool <= 0) {
            this.shots.push({ x: s.x, y: s.y - 10, vy: -340 });
            s.cool = s.rapid > 0 ? 0.11 : 0.26;
            Audio.sfx('laser');
        }
        for (let i = this.shots.length - 1; i >= 0; i--) {
            const b = this.shots[i]; b.y += b.vy * dt;
            if (b.y < -8) this.shots.splice(i, 1);
        }
        /* --- enemy grid --- */
        if (!this.boss) {
            this.stepT += dt;
            const speed = 16 + this.wave * 5 + (24 - this.enemies.length) * 1.4;
            let edge = false;
            for (const e of this.enemies) {
                e.x += this.dir * speed * dt;
                if (e.x < 16 || e.x > W - 16) edge = true;
                if (e.type === 1) { e.dive += dt; e.y += Math.sin(e.dive * 2.2) * 14 * dt; }
                e.fire -= dt;
                if (e.fire <= 0 && e.y < H - 70) {
                    e.fire = 2.2 + Math.random() * 4 - this.wave * 0.1;
                    if (e.type === 2) {
                        for (let k = -1; k <= 1; k++) this.ebul.push({ x: e.x, y: e.y + 8, vx: k * 46, vy: 118 });
                    } else this.ebul.push({ x: e.x, y: e.y + 8, vx: 0, vy: 136 });
                }
            }
            if (edge) { this.dir *= -1; for (const e of this.enemies) e.y += 12; }
            if (!this.enemies.length) { this.wave++; this.level = this.wave; this.spawnWave(); Audio.sfx('level'); }
        } else {
            const b = this.boss;
            b.x += b.vx * dt;
            if (b.x < 40 || b.x > W - 40) b.vx *= -1;
            b.fire -= dt; b.phase += dt;
            if (b.fire <= 0) {
                b.fire = 0.75;
                const n = 5;
                for (let k = 0; k < n; k++) {
                    const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.33 + Math.sin(b.phase) * 0.25;
                    this.ebul.push({ x: b.x, y: b.y + 16, vx: Math.cos(a) * 130, vy: -Math.sin(a) * 130 });
                }
            }
        }
        for (let i = this.ebul.length - 1; i >= 0; i--) {
            const b = this.ebul[i]; b.x += b.vx * dt; b.y += b.vy * dt;
            if (b.y > H + 8 || b.x < -8 || b.x > W + 8) this.ebul.splice(i, 1);
        }
        /* --- collisions --- */
        for (let i = this.shots.length - 1; i >= 0; i--) {
            const b = this.shots[i];
            if (this.boss) {
                const bo = this.boss;
                if (Math.abs(b.x - bo.x) < bo.w / 2 && Math.abs(b.y - bo.y) < bo.h / 2) {
                    this.shots.splice(i, 1); bo.hp--; bo.hitFlash = 0.08;
                    this.fx.burst(b.x, b.y, 7, '#ffe14d', 120, 0.3);
                    Audio.sfx('blip');
                    if (bo.hp <= 0) {
                        const pts = 500 * this.wave;
                        this.fx.burst(bo.x, bo.y, 48, '#ff5fa2', 210, 0.9);
                        this.fx.ring(bo.x, bo.y, 58, '#ffe14d', 0.6);
                        this.fx.ring(bo.x, bo.y, 40, '#ff5fa2', 0.45);
                        this.fx.popup(bo.x, bo.y - 10, '+' + pts, '#ffe14d', 0.95);
                        this.score += pts; this.boss = null; this.shake(0.5);
                        Audio.sfx('explode');
                        if (Store.unlock('boss_down')) this.achName = 'BOSS DESTROYER';
                        this.wave++; this.level = this.wave; this.spawnWave();
                    }
                    continue;
                }
            }
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const e = this.enemies[j];
                if (Math.abs(b.x - e.x) < e.w / 2 && Math.abs(b.y - e.y) < e.h / 2) {
                    this.shots.splice(i, 1); e.hp--; e.hitFlash = 0.1;
                    if (e.hp <= 0) {
                        const ec = ['#7df9ff','#b4ff5a','#ff9f4d'][e.type];
                        const pts = (e.type + 1) * 25;
                        this.fx.burst(e.x, e.y, 16, ec, 160, 0.5);
                        this.fx.ring(e.x, e.y, 20, ec, 0.32);
                        this.fx.popup(e.x, e.y - 6, '+' + pts, ec, 0.55);
                        this.score += pts; this.enemies.splice(j, 1);
                        Audio.sfx('explode');
                        if (Math.random() < 0.12) this.powers.push({ x: e.x, y: e.y, k: Math.random() < 0.5 ? 'R' : 'S' });
                    } else Audio.sfx('blip');
                    break;
                }
            }
        }
        for (let i = this.powers.length - 1; i >= 0; i--) {
            const p = this.powers[i]; p.y += 66 * dt;
            if (p.y > H) { this.powers.splice(i, 1); continue; }
            if (Math.abs(p.x - s.x) < 16 && Math.abs(p.y - s.y) < 14) {
                if (p.k === 'R') { s.rapid = 7; this.fx.popup(s.x, s.y - 14, 'RAPID!', '#ffe14d', 0.8); }
                else { s.shield = 7; Audio.sfx('shield'); this.fx.popup(s.x, s.y - 14, 'SHIELD!', '#7df9ff', 0.8); }
                this.fx.ring(s.x, s.y, 24, p.k === 'R' ? '#ffe14d' : '#7df9ff', 0.4);
                if (p.k === 'R') Audio.sfx('power');
                this.powers.splice(i, 1); this.score += 40;
            }
        }
        if (s.inv <= 0) {
            for (let i = this.ebul.length - 1; i >= 0; i--) {
                const b = this.ebul[i];
                if (Math.abs(b.x - s.x) < 11 && Math.abs(b.y - s.y) < 10) {
                    this.ebul.splice(i, 1);
                    if (s.shield > 0) { s.shield = 0; Audio.sfx('shield'); this.fx.burst(s.x, s.y, 20, '#7df9ff', 150, 0.5); this.fx.ring(s.x, s.y, 30, '#7df9ff', 0.4); }
                    else { this.lives--; s.inv = 1.8; this.shake(0.4); Audio.sfx('hurt');
                           this.fx.burst(s.x, s.y, 28, '#ff5fa2', 170, 0.7); this.fx.ring(s.x, s.y, 34, '#ff5fa2', 0.5);
                           if (this.lives <= 0) { this.over = true; Audio.sfx('gameover'); } }
                    break;
                }
            }
            for (const e of this.enemies) if (e.y > H - 44) { this.over = true; Audio.sfx('gameover'); }
        }
        for (const e of this.enemies) if (e.hitFlash > 0) e.hitFlash -= dt;
        if (this.boss && this.boss.hitFlash > 0) this.boss.hitFlash -= dt;
        this.fx.update(dt);
        if (this.flash > 0) this.flash -= dt;
    }
    draw(ctx) {
        ctx.save();
        if (this.flash > 0) {
            ctx.translate((Math.random() - 0.5) * 6 * this.flash, (Math.random() - 0.5) * 4 * this.flash);
        }
        // Deep cosmic nebula sky
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#020412'); bg.addColorStop(0.55, '#070a24'); bg.addColorStop(0.84, '#130728'); bg.addColorStop(1, '#1e062c');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Dual pulsing nebula glows
        const np = 0.85 + 0.15 * Math.sin(this.t * 1.4);
        const neb1 = ctx.createRadialGradient(W * 0.28, H * 0.30, 10, W * 0.28, H * 0.30, 165);
        neb1.addColorStop(0, 'rgba(0,243,255,' + (0.14 * np) + ')'); neb1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb1; ctx.fillRect(0, 0, W, H);
        const neb2 = ctx.createRadialGradient(W * 0.74, H * 0.42, 12, W * 0.74, H * 0.42, 175);
        neb2.addColorStop(0, 'rgba(255,0,160,' + (0.12 * np) + ')'); neb2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb2; ctx.fillRect(0, 0, W, H);
        // Crisp distant stars + scrolling synthwave horizon grid
        starfield(ctx, this.stars, 1 / 60, 32);
        px(ctx, 0, H - 64, W, 1, 'rgba(255,95,162,0.34)');
        drawHorizonGrid(ctx, this.t * 1.1, H - 64, 'rgba(125,249,255,0.13)');

        // Sculpted starfighter with twin plasma thrusters, wing pods & specular cockpit
        const s = this.ship;
        if (!(s.inv > 0 && Math.floor(this.t * 14) % 2)) {
            const fl = 6 + Math.sin(this.t * 42) * 3;
            // Twin thruster exhaust plumes
            [-7, 5].forEach(ox => {
                px(ctx, s.x + ox, s.y + 6, 3, fl + 3, 'rgba(0,243,255,0.38)');
                px(ctx, s.x + ox + 1, s.y + 6, 2, fl, '#7df9ff');
                px(ctx, s.x + ox + 1, s.y + 6, 1, fl * 0.55, '#fef08a');
            });
            // Swept delta wings + outer cannon pods
            const wingCol = s.rapid > 0 ? '#facc15' : '#0ea5e9';
            const wingTip = s.rapid > 0 ? '#fef08a' : '#7df9ff';
            px(ctx, s.x - 15, s.y + 1, 8, 6, '#155e75'); px(ctx, s.x + 7, s.y + 1, 8, 6, '#155e75');
            px(ctx, s.x - 15, s.y - 3, 2, 7, wingTip); px(ctx, s.x + 13, s.y - 3, 2, 7, wingTip);
            px(ctx, s.x - 13, s.y + 1, 6, 2, wingTip); px(ctx, s.x + 7, s.y + 1, 6, 2, wingTip);
            // Fuselage chassis + nose spike
            px(ctx, s.x - 9, s.y - 2, 18, 8, '#0c4a6e');
            px(ctx, s.x - 8, s.y - 3, 16, 7, wingCol);
            px(ctx, s.x - 6, s.y - 3, 12, 2, '#e0f2fe');
            px(ctx, s.x - 4, s.y - 10, 8, 9, '#b4ff5a');
            px(ctx, s.x - 2, s.y - 13, 4, 5, '#fef08a');
            // Glass canopy reflection
            px(ctx, s.x - 2, s.y - 6, 4, 5, '#082f49');
            px(ctx, s.x - 1, s.y - 5, 1, 3, '#7df9ff');
        }
        // Rotating hex-energy shield bubble
        if (s.shield > 0) {
            const pulse = 0.52 + 0.28 * Math.sin(this.t * 10);
            ctx.save();
            ctx.translate(s.x, s.y - 1);
            ctx.rotate(this.t * 1.4);
            ctx.strokeStyle = 'rgba(125,249,255,' + pulse + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
                const a = k * Math.PI / 3;
                const hx = Math.cos(a) * 20, hy = Math.sin(a) * 18;
                if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
            }
            ctx.closePath(); ctx.stroke();
            ctx.fillStyle = 'rgba(0,243,255,0.10)'; ctx.fill();
            ctx.restore();
        }
        // Player laser bolts with glowing trails
        for (const b of this.shots) {
            const g = ctx.createLinearGradient(0, b.y - 2, 0, b.y + 15);
            g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, s.rapid > 0 ? '#ff5fa2' : '#ffe14d'); g.addColorStop(1, 'rgba(0,243,255,0)');
            ctx.fillStyle = g;
            ctx.fillRect(b.x - 1.5, b.y - 2, 3, 16);
            px(ctx, b.x - 3, b.y, 7, 5, 'rgba(255,225,77,0.22)');
            px(ctx, b.x, b.y, 1, 6, '#ffffff');
        }
        // Enemy plasma bolts with pulsing bloom
        for (const b of this.ebul) {
            ctx.fillStyle = 'rgba(255,95,162,0.26)';
            ctx.beginPath(); ctx.arc(b.x, b.y + 2, 6, 0, Math.PI * 2); ctx.fill();
            px(ctx, b.x - 2, b.y, 4, 6, '#ff5fa2');
            px(ctx, b.x - 1, b.y + 1, 2, 4, '#ffe4f0');
        }
        // Multi-frame articulated aliens (drifter / diver / shooter)
        const COL = ['#7df9ff', '#b4ff5a', '#ff9f4d'];
        const SHD = ['#0b6f94', '#3b8210', '#9a4308'];
        const fr = Math.sin(this.t * 6.5) > 0 ? 1 : 0;
        for (const e of this.enemies) {
            const flashW = e.hitFlash > 0;
            const c = flashW ? '#ffffff' : COL[e.type];
            const d = flashW ? '#fde047' : SHD[e.type];
            // Soft silhouette halo
            ctx.fillStyle = e.type === 2 ? 'rgba(255,159,77,0.14)' : (e.type === 1 ? 'rgba(180,255,90,0.12)' : 'rgba(125,249,255,0.12)');
            ctx.beginPath(); ctx.arc(e.x, e.y, 13, 0, Math.PI * 2); ctx.fill();
            if (e.type === 0) {
                // Cyber Jelly-Drifter with oscillating tentacles
                px(ctx, e.x - 8, e.y - 6, 16, 8, d);
                px(ctx, e.x - 7, e.y - 7, 14, 7, c);
                px(ctx, e.x - 5, e.y - 7, 10, 2, 'rgba(255,255,255,0.55)');
                px(ctx, e.x - 7, e.y + 1, 2, 4 + fr * 2, c);
                px(ctx, e.x - 1, e.y + 1, 2, 5 - fr, c);
                px(ctx, e.x + 5, e.y + 1, 2, 4 + fr * 2, c);
            } else if (e.type === 1) {
                // Striker Diver with flapping angled wings
                px(ctx, e.x - 12, e.y - 3 + (fr ? -2 : 2), 6, 4, c);
                px(ctx, e.x + 6, e.y - 3 + (fr ? -2 : 2), 6, 4, c);
                px(ctx, e.x - 7, e.y - 5, 14, 10, d);
                px(ctx, e.x - 6, e.y - 6, 12, 8, c);
                px(ctx, e.x - 2, e.y + 2, 4, 4, '#ffe14d');
            } else {
                // Armored Shooter Saucer with beacons & dual cannons
                px(ctx, e.x - 11, e.y - 2, 22, 6, d);
                px(ctx, e.x - 9, e.y - 6, 18, 8, c);
                px(ctx, e.x - 5, e.y - 8, 10, 3, '#fff7ed');
                px(ctx, e.x - 10, e.y + 4, 3, 4, '#ff5fa2');
                px(ctx, e.x + 7, e.y + 4, 3, 4, '#ff5fa2');
                px(ctx, e.x - 2, e.y - 4 + (fr ? 0 : 1), 4, 2, '#05071a');
            }
            px(ctx, e.x - 4, e.y - 2, 2, 3, '#05071a'); px(ctx, e.x + 2, e.y - 2, 2, 3, '#05071a');
            px(ctx, e.x - 4, e.y - 2, 1, 1, '#fff'); px(ctx, e.x + 2, e.y - 2, 1, 1, '#fff');
        }
        // Dreadnought Boss with pulsing reactor core & segmented HP gauge
        if (this.boss) {
            const b = this.boss;
            const bp = 0.7 + 0.3 * Math.sin(this.t * 8);
            const wf = b.hitFlash > 0;
            ctx.fillStyle = 'rgba(255,0,160,' + (0.18 * bp) + ')';
            ctx.beginPath(); ctx.ellipse(b.x, b.y, 46, 26, 0, 0, Math.PI * 2); ctx.fill();
            // Outer cannon nacelles
            px(ctx, b.x - 40, b.y - 6, 10, 18, wf ? '#fff' : '#831843');
            px(ctx, b.x + 30, b.y - 6, 10, 18, wf ? '#fff' : '#831843');
            px(ctx, b.x - 37, b.y + 10, 4, 5, '#ffe14d');
            px(ctx, b.x + 33, b.y + 10, 4, 5, '#ffe14d');
            // Layered armored chassis
            px(ctx, b.x - 32, b.y - 14, 64, 26, wf ? '#fde047' : '#9e1955');
            px(ctx, b.x - 30, b.y - 16, 60, 22, wf ? '#ffffff' : '#ff5fa2');
            px(ctx, b.x - 28, b.y - 16, 56, 3, '#ffe4f2');
            // Pulsing central reactor core & visor eyes
            px(ctx, b.x - 22, b.y - 7, 10, 7, '#05071a'); px(ctx, b.x + 12, b.y - 7, 10, 7, '#05071a');
            px(ctx, b.x - 19, b.y - 5, 4, 3, '#ffe14d'); px(ctx, b.x + 15, b.y - 5, 4, 3, '#ffe14d');
            ctx.fillStyle = 'rgba(125,249,255,' + bp + ')';
            ctx.beginPath(); ctx.arc(b.x, b.y - 1, 6, 0, Math.PI * 2); ctx.fill();
            px(ctx, b.x - 2, b.y - 3, 4, 4, '#ffffff');
            // Framed segmented HP bar
            const pct = Math.max(0, b.hp / b.max);
            px(ctx, b.x - 38, b.y + 13, 76, 7, '#0f172a');
            px(ctx, b.x - 37, b.y + 14, 74, 5, '#2a0d1c');
            const hpCol = pct > 0.5 ? '#7df9ff' : (pct > 0.25 ? '#ffe14d' : '#ff2e63');
            px(ctx, b.x - 37, b.y + 14, 74 * pct, 5, hpCol);
        }
        // Glowing power-up pods
        for (const p of this.powers) {
            const pc = p.k === 'R' ? '#ffe14d' : '#7df9ff';
            const pp = 0.7 + 0.3 * Math.sin(this.t * 10);
            ctx.fillStyle = p.k === 'R' ? 'rgba(255,225,77,' + (0.28 * pp) + ')' : 'rgba(125,249,255,' + (0.28 * pp) + ')';
            ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
            px(ctx, p.x - 6, p.y - 6, 12, 12, pc);
            px(ctx, p.x - 5, p.y - 5, 10, 2, 'rgba(255,255,255,0.65)');
            text(ctx, p.k, p.x, p.y - 3, 7, '#05071a', 'center');
        }
        this.fx.draw(ctx);
        ctx.restore();
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,90,140,' + (this.flash * 0.45) + ')'; ctx.fillRect(0, 0, W, H); }
        drawVignette(ctx);
        this.hudTop(ctx, this.boss ? 'BOSS · W' + this.wave : 'WAVE ' + this.wave);
    }
}

/* ------------------------------------------------------------
   RESTORED FROM GIT (commit 2352b04). This is the original
   pseudo-3D arcade racer, put back verbatim after the standalone
   Three.js circuit replaced it. The circuit is gone; this is the
   racing game again. It is NOT in the arcade menu - it is
   registered hidden and the cockpit's IGNITION is its one way in,
   the same arrangement pinball has with the Cyberball cabinet.
   ------------------------------------------------------------ */
/* ============================================================
   2. CYBER RACER  -  pseudo-3D projected road
   ------------------------------------------------------------
   The previous version stored traffic as an ABSOLUTE screen x while
   the road slid sideways underneath it, so cars drifted off the
   tarmac. Everything now lives in TRACK SPACE - a position z along
   the course and an offset across it in the range -1..1 - and is
   projected to the screen each frame. A car physically cannot leave
   the road because its offset is clamped, not its pixels.

   The projection is the classic scaled-segment road: draw far
   segments first, each as a trapezoid, with scale = camDepth / dz.
   That is what produces the horizon, the widening foreground and
   the depth scaling on cars.
   ============================================================ */
const SEG_LEN = 200;          // world units per road segment
const ROAD_W  = 2000;         // half width of the tarmac
const DRAW_N  = 96;           // segments drawn into the distance (crisp horizon, ~31% fewer fills)
const CAM_H   = 1300;
const CAM_DEPTH = 1 / Math.tan((98 / 2) * Math.PI / 180);
const LANES = 3;
/* Car dimensions in WORLD units, shared by the player and the traffic so both
   go through the same projection. The player used to be hardcoded at 108x76
   screen pixels while opponents were projected, which made it render 2.78x
   smaller than an opponent at the same depth - 31% of a lane against 86%. */
const CAR_W = 1150, CAR_H = 820;
/* How far ahead of the camera the player's car sits. Everything about its
   size follows from this one number via the normal projection. */
const PLAYER_Z = 1480;      /* 1200 made the car 42% of the canvas and clipped
                               it on the bottom edge; 1480 lands around 34%,
                               which keeps hero presence without dominating. */

class CyberRacer extends Game {
    constructor(diff) {
        super();
        this.id = 'racer'; this.music = 'racer';
        this.diff = diff || 1;
        this.lives = 3;
        this.buildTrack();
        this.pos = 0;                    // distance along the track
        this.playerX = 0;                // -1..1 across the road
        this.speed = 0;
        this.maxSpeed = SEG_LEN * 52 + this.diff * SEG_LEN * 7;
        this.accel = this.maxSpeed / 4.6;
        this.braking = -this.maxSpeed / 1.6;
        this.decel = -this.maxSpeed / 5.5;
        this.offRoadDecel = -this.maxSpeed / 2.2;
        this.offRoadLimit = this.maxSpeed / 3.4;
        this.cars = []; this.boosts = [];
        this.spawnTraffic();
        this.count = 3.4; this.time = 0; this.best = null;
        this.lap = 1; this.laps = 3; this.overtakes = 0; this.rank = 8;
        this.boost = 0; this.damage = 0; this.engineT = 0; this.skid = 0;
        this.hitCool = 0;
    }

    /* ---------- track ---------- */
    addSeg(curve, y) {
        const n = this.track.length;
        this.track.push({
            index: n,
            // world.x MUST exist: without it screen.x came out NaN and every
            // road polygon silently failed to draw, leaving only the grass.
            p1: { world: { x: 0, y: this.lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
            p2: { world: { x: 0, y: y,            z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
            curve: curve,
            colour: Math.floor(n / 3) % 2 ? 'dark' : 'light',
            cars: [], sprites: []
        });
    }
    lastY() { return this.track.length === 0 ? 0 : this.track[this.track.length - 1].p2.world.y; }
    addRoad(enter, hold, leave, curve, hill) {
        const startY = this.lastY(), endY = startY + hill * SEG_LEN;
        const total = enter + hold + leave;
        const ease = (a, b, p) => a + (b - a) * (1 - Math.cos(p * Math.PI)) / 2;
        for (let i = 0; i < enter; i++) this.addSeg(ease(0, curve, i / enter), ease(startY, endY, i / total));
        for (let i = 0; i < hold;  i++) this.addSeg(curve, ease(startY, endY, (enter + i) / total));
        for (let i = 0; i < leave; i++) this.addSeg(ease(curve, 0, i / leave), ease(startY, endY, (enter + hold + i) / total));
    }
    buildTrack() {
        this.track = [];
        const S = 28, M = 44, L = 64;
        this.addRoad(20, 40, 20, 0, 0);               // start straight
        this.addRoad(S, M, S,  2.4, 24);
        this.addRoad(S, S, S, -3.6, 0);
        this.addRoad(M, M, M,  0, -28);
        this.addRoad(S, M, S, -2.2, 0);
        this.addRoad(L, L, L,  4.4, 36);
        this.addRoad(S, S, S,  0, 0);
        this.addRoad(M, M, M, -4.8, -20);
        this.addRoad(S, M, S,  3.0, 0);
        this.addRoad(L, M, L, -2.0, 30);
        this.addRoad(M, L, M,  0, 0);
        this.trackLen = this.track.length * SEG_LEN;
        // roadside scenery, placed in track space so it also respects the road
        for (let n = 0; n < this.track.length; n++) {
            const s = this.track[n];
            if (n % 6 === 0) {
                s.sprites.push({ off: -1.42, kind: 'light' });
                s.sprites.push({ off:  1.42, kind: 'light' });
            }
            if (n % 17 === 3) s.sprites.push({ off: (n % 2 ? 1 : -1) * 1.75, kind: 'sign' });
            if (n % 9 === 5)  s.sprites.push({ off: (n % 3 ? -1 : 1) * 2.2, kind: 'block' });
        }
    }
    segAt(z) { return this.track[Math.floor(z / SEG_LEN) % this.track.length]; }

    spawnTraffic() {
        this.cars.length = 0;
        const n = 16 + this.diff * 6;
        for (let i = 0; i < n; i++) {
            const lane = Math.floor(Math.random() * LANES);
            this.cars.push({
                z: Math.random() * this.trackLen,
                off: (lane - (LANES - 1) / 2) * (1.5 / LANES),   // always inside -1..1
                lane,
                speed: this.maxSpeed * (0.42 + Math.random() * 0.26),
                hue: [0, 28, 54, 190, 288, 330][i % 6],
                passed: false,
                laneT: 0
            });
        }
        this.boosts.length = 0;
        for (let i = 0; i < 14; i++)
            this.boosts.push({ z: Math.random() * this.trackLen,
                               off: (Math.random() * 1.3 - 0.65), taken: 0 });
    }

    /* ---------- update ---------- */
    update(dt) {
        this.t += dt;
        if (this.count > 0) {
            const before = Math.ceil(this.count);
            this.count -= dt;
            if (Math.ceil(this.count) !== before && this.count > 0) Audio.sfx('count');
            if (this.count <= 0) Audio.sfx('check');
            return;
        }
        this.time += dt;
        this.hitCool -= dt; this.boost -= dt;

        const seg = this.segAt(this.pos);
        const speedPct = this.speed / this.maxSpeed;

        /* steering: faster you go, the more the curve pulls you out */
        const steerRate = 2.1 * dt * (0.55 + speedPct * 0.75);
        if (Input.isDown('left'))  this.playerX -= steerRate;
        if (Input.isDown('right')) this.playerX += steerRate;
        this.playerX -= seg.curve * dt * speedPct * 0.55;        // centrifugal drift

        if (Input.isDown('up'))        this.speed += this.accel * dt;
        else if (Input.isDown('down')) this.speed += this.braking * dt;
        else                           this.speed += this.decel * dt;
        if (Input.hit('fire') && this.boost <= -2.5) { /* boost is a pickup only */ }

        const off = Math.abs(this.playerX) > 1;
        if (off) {
            if (this.speed > this.offRoadLimit) this.speed += this.offRoadDecel * dt;
            this.skid = 0.25;
            if (Math.random() < dt * 22) this.fx.burst(W / 2 + this.playerX * 40, H - 48, 2, '#8a7550', 70, 0.35);
        }
        this.playerX = Math.max(-1.18, Math.min(1.18, this.playerX));  // barriers just past the rumble strip
        if (Math.abs(this.playerX) > 1.14 && this.speed > 0) {
            this.speed *= 0.965;
            if (Math.random() < dt * 30) this.fx.burst(W / 2 + this.playerX * 40, H - 52, 2, '#ffd36b', 110, 0.3);
        }
        const cap = this.maxSpeed * (this.boost > 0 ? 1.45 : 1);
        this.speed = Math.max(0, Math.min(cap, this.speed));
        this.skid = Math.max(0, this.skid - dt);

        /* engine note follows the revs */
        this.engineT -= dt;
        if (this.engineT <= 0 && this.speed > 60) {
            Audio.tone(70 + speedPct * 150, 0.2, 'sawtooth', 0.07 + speedPct * 0.06, 90 + speedPct * 170);
            this.engineT = 0.19;
        }

        const prevPos = this.pos;
        this.pos += this.speed * dt;
        while (this.pos >= this.trackLen) { this.pos -= this.trackLen; this.lap++;
            Audio.sfx('check');
            if (this.lap > this.laps) { this.won = true; this.over = true; Audio.sfx('victory'); return; } }

        /* traffic drives too, and changes lane occasionally */
        for (const c of this.cars) {
            c.z = (c.z + c.speed * dt) % this.trackLen;
            c.laneT -= dt;
            if (c.laneT <= 0) {
                c.laneT = 3 + Math.random() * 5;
                if (Math.random() < 0.4) {
                    c.lane = Math.max(0, Math.min(LANES - 1, c.lane + (Math.random() < 0.5 ? -1 : 1)));
                }
            }
            const want = (c.lane - (LANES - 1) / 2) * (1.5 / LANES);
            c.off += (want - c.off) * Math.min(1, dt * 1.4);
            c.off = Math.max(-0.95, Math.min(0.95, c.off));       // never leaves the tarmac

            /* Overtaking: a genuine pass is the moment the car crosses from
               AHEAD of the player to BEHIND, close by. Testing "is it in the
               back half of the track" flagged every car behind us on frame
               one and then never fired again. */
            const half = this.trackLen / 2;
            const signed = ((c.z - this.pos + half) % this.trackLen) - half;   // + ahead, - behind
            if (c.lastSigned !== undefined && c.lastSigned > 0 && signed <= 0 &&
                Math.abs(signed) < SEG_LEN * 30) {
                this.overtakes++; this.score += 25;
                if (this.overtakes % 3 === 0) Audio.sfx('blip');
            }
            c.lastSigned = signed;
            const rel = (signed + this.trackLen) % this.trackLen;

            /* Collision in track space, triggered when the opponent reaches
               the player's OWN depth. Testing rel < 320 meant contact was
               registered well behind the visible hero car, so hits looked
               like they happened to nothing. */
            if (this.hitCool <= 0 && Math.abs(rel - PLAYER_Z) < SEG_LEN * 2.2 &&
                Math.abs(c.off - this.playerX) < 0.26) {
                this.speed *= 0.42; this.hitCool = 1.1; this.damage = Math.min(100, this.damage + 22);
                this.lives = 3 - Math.floor(this.damage / 34);
                this.shake(0.45); Audio.sfx('explode');
                this.fx.burst(W / 2 + this.playerX * 50, H - 56, 24, '#ff9f4d', 180, 0.6);
                if (this.damage >= 100) { this.over = true; Audio.sfx('gameover'); }
            }
        }
        for (const bo of this.boosts) {
            if (bo.taken > 0) { bo.taken -= dt; continue; }
            const rel = ((bo.z - this.pos) + this.trackLen) % this.trackLen;
            if (Math.abs(rel - PLAYER_Z) < SEG_LEN * 2.0 && Math.abs(bo.off - this.playerX) < 0.28) {
                bo.taken = 9; this.boost = 2.6; this.score += 60;
                Audio.sfx('boost'); this.fx.burst(W / 2 + this.playerX * 50, H - 60, 16, '#b4ff5a', 160, 0.5);
            }
        }
        this.score += Math.floor(this.speed * dt / 40);
        this.level = this.lap;
        this.rank = Math.max(1, 8 - Math.floor(this.overtakes / 3));
        this.fx.update(dt);
        if (this.flash > 0) this.flash -= dt;
    }

    /* ---------- projection ---------- */
    project(p, camX, camY, camZ) {
        const dz = Math.max(1, p.world.z - camZ);
        p.camera.z = dz;
        const scale = CAM_DEPTH / dz;
        p.screen.scale = scale;
        p.screen.x = Math.round(W / 2 + scale * (p.world.x - camX) * W / 2);
        p.screen.y = Math.round(this.horizon - scale * (p.world.y - camY) * H / 2);
        p.screen.w = Math.round(scale * ROAD_W * W / 2);
    }
    poly(ctx, x1, y1, w1, x2, y2, w2, col) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2);
        ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1);
        ctx.closePath(); ctx.fill();
    }

    ensureGrads(ctx) {
        if (this._grads) return this._grads;
        const sky = ctx.createLinearGradient(0, 0, 0, this.horizon + 12);
        sky.addColorStop(0, '#07041c'); sky.addColorStop(0.42, '#2d0f4c'); sky.addColorStop(0.78, '#9b2466'); sky.addColorStop(1, '#ff7f4a');
        const flare = ctx.createLinearGradient(0, this.horizon - 2, W, this.horizon - 2);
        flare.addColorStop(0, 'rgba(0,243,255,0)'); flare.addColorStop(0.5, 'rgba(255,215,150,0.42)'); flare.addColorStop(1, 'rgba(255,0,160,0)');
        const grd = ctx.createLinearGradient(0, this.horizon, 0, H);
        grd.addColorStop(0, '#100c24'); grd.addColorStop(0.35, '#0b1d1c'); grd.addColorStop(1, '#081715');
        const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.62);
        vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(125,249,255,0.18)');
        this._grads = { sky, flare, grd, vig };
        return this._grads;
    }

    draw(ctx) {
        this.horizon = H * 0.42;
        const gr = this.ensureGrads(ctx);
        const base = this.segAt(this.pos);
        const camY = CAM_H + base.p1.world.y;
        const camZ = this.pos;

        /* sky + synthwave sunset corona, cached horizon lens flare, dusk stars & dual parallax ridges */
        ctx.fillStyle = gr.sky; ctx.fillRect(0, 0, W, this.horizon + 12);
        // Subtle twilight starfield with soft twinkle
        for (let si = 0; si < 24; si++) {
            const sx = ((si * 83 + 17) % W), sy = (si * 29) % Math.max(10, Math.floor(this.horizon * 0.68));
            ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(this.t * 1.6 + si));
            ctx.fillStyle = si % 3 === 0 ? '#7df9ff' : (si % 5 === 0 ? '#ff7ad9' : '#ffffff');
            ctx.fillRect(sx, sy, si % 6 === 0 ? 2 : 1, si % 6 === 0 ? 2 : 1);
        }
        ctx.globalAlpha = 1;
        const sunX = W / 2 - this.skyShift(), sunY = this.horizon - 42;
        ctx.fillStyle = 'rgba(255,95,162,0.22)'; ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,220,120,0.34)'; ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = gr.flare; ctx.fillRect(0, this.horizon - 5, W, 10);
        const sg = ctx.createLinearGradient(0, sunY - 31, 0, sunY + 31);
        sg.addColorStop(0, '#fff7b2'); sg.addColorStop(0.55, '#ffb347'); sg.addColorStop(1, '#ff2b78');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sunX, sunY, 31, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 6; i++) px(ctx, sunX - 33, sunY - 12 + i * 7.5, 66, 1.5 + (i >> 1), '#441a52');
        this.skyline(ctx);
        ctx.fillStyle = gr.grd; ctx.fillRect(0, this.horizon, W, H - this.horizon);

        /* road: far to near so nearer segments overdraw */
        let x = 0, dx = 0, maxY = H;
        const baseIndex = Math.floor(this.pos / SEG_LEN);
        for (let n = 0; n < DRAW_N; n++) {
            const idx = (baseIndex + n) % this.track.length;
            const seg = this.track[idx];
            const loop = (baseIndex + n) >= this.track.length ? this.trackLen : 0;
            this.project(seg.p1, (this.playerX * ROAD_W) - x,      camY, camZ - loop);
            this.project(seg.p2, (this.playerX * ROAD_W) - x - dx, camY, camZ - loop);
            x += dx; dx += seg.curve;
            seg._vis = false;
            if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= maxY) continue;
            seg._vis = true;
            const p1 = seg.p1.screen, p2 = seg.p2.screen;
            const segH = p1.y - p2.y;
            const dark = seg.colour === 'dark';
            // Neon-tinted dusk turf shoulder + crisp detail only when segment is visibly tall
            this.poly(ctx, W / 2, p1.y, W, W / 2, p2.y, W, dark ? '#101f2b' : '#132a2c');
            if (segH >= 1.5) {
                if (!dark) this.poly(ctx, W / 2, p1.y, W, W / 2, p1.y + 1, W, 'rgba(0,243,255,0.12)');
                this.poly(ctx, p1.x, p1.y, p1.w * 1.24, p2.x, p2.y, p2.w * 1.24, dark ? 'rgba(0,243,255,0.38)' : 'rgba(255,0,160,0.42)');
            }
            this.poly(ctx, p1.x, p1.y, p1.w * 1.18, p2.x, p2.y, p2.w * 1.18, dark ? '#e11d64' : '#f1f5ff');
            this.poly(ctx, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, dark ? '#181c28' : '#222838');
            if (segH >= 1.5) {
                this.poly(ctx, p1.x, p1.y, p1.w * 0.42, p2.x, p2.y, p2.w * 0.42, dark ? 'rgba(255,255,255,0.025)' : 'rgba(125,249,255,0.04)');
            }
            // Checkered start / finish line on segments 0-1
            if (idx === 0 || idx === 1) {
                for (let ch = 0; ch < 8; ch++) {
                    const f0 = (ch / 8) * 2 - 1, f1 = ((ch + 1) / 8) * 2 - 1;
                    const fm = (f0 + f1) * 0.5;
                    const col = ((ch + idx) % 2 === 0) ? '#f8fafc' : '#0f172a';
                    this.poly(ctx, p1.x + p1.w * fm, p1.y, p1.w * 0.125, p2.x + p2.w * fm, p2.y, p2.w * 0.125, col);
                }
            } else if (!dark && segH >= 1) {
                for (let L = 1; L < LANES; L++) {
                    const o = (L / LANES) * 2 - 1;
                    this.poly(ctx, p1.x + p1.w * o, p1.y, p1.w * 0.020,
                                   p2.x + p2.w * o, p2.y, p2.w * 0.020, 'rgba(190,245,255,0.88)');
                }
            }
            maxY = p2.y;
        }

        /* sprites + overhead start/finish gantry + cars, drawn near-last so far things sit behind */
        for (let n = DRAW_N - 1; n >= 0; n--) {
            const idx = (baseIndex + n) % this.track.length;
            const seg = this.track[idx];
            if (!seg._vis) continue;
            const p = seg.p1.screen;
            for (const sp of seg.sprites) this.drawScenery(ctx, sp, p);
            if (idx === 0) this.drawGantry(ctx, p);
        }
        const drawn = [];
        for (const c of this.cars) {
            const rel = ((c.z - this.pos) + this.trackLen) % this.trackLen;
            if (rel > DRAW_N * SEG_LEN || rel < PLAYER_Z * 0.86) continue;
            drawn.push({ c, rel });
        }
        for (const bo of this.boosts) {
            if (bo.taken > 0) continue;
            const rel = ((bo.z - this.pos) + this.trackLen) % this.trackLen;
            if (rel > DRAW_N * SEG_LEN) continue;
            drawn.push({ b: bo, rel });
        }
        drawn.sort((a, b) => b.rel - a.rel);
        for (const d of drawn) {
            const seg = this.segAt((d.c ? d.c.z : d.b.z));
            const p = seg.p1.screen;
            if (!p || !isFinite(p.x) || !isFinite(p.y) || !(p.scale > 0)) continue;
            if (p.y < this.horizon - 4) continue;
            if (d.c) this.drawCar(ctx, d.c, p);
            else this.drawBoost(ctx, d.b, p);
        }

        this.drawPlayer(ctx);
        // Dynamic synthwave warp speed lines & cached turbo edge vignette
        const speedPct = this.speed / this.maxSpeed;
        if (speedPct > 0.70 || this.boost > 0) {
            ctx.strokeStyle = this.boost > 0 ? 'rgba(180,255,90,0.52)' : 'rgba(125,249,255,0.32)';
            ctx.lineWidth = this.boost > 0 ? 2 : 1;
            for (let i = 0; i < 12; i++) {
                const side = i % 2 ? 1 : -1;
                const phase = ((this.t * (this.boost > 0 ? 6.2 : 4.5) + i * 0.29) % 1);
                const x1 = W / 2 + side * (58 + phase * 155);
                const y1 = this.horizon + 12 + phase * (H - this.horizon - 16);
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + side * (22 + phase * 16), y1 + 16); ctx.stroke();
            }
        }
        this.fx.draw(ctx);
        if (this.boost > 0) { ctx.fillStyle = gr.vig; ctx.fillRect(0, 0, W, H); }
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,160,80,' + (this.flash * 0.45) + ')'; ctx.fillRect(0, 0, W, H); }
        this.hud(ctx);
        if (this.count > 0) {
            px(ctx, 0, 0, W, H, 'rgba(3,8,16,0.55)');
            const n = Math.ceil(this.count);
            text(ctx, n > 3 ? 'GET READY' : String(n), W / 2 + 2, H / 2 - 16, n > 3 ? 16 : 30, '#09090b', 'center');
            text(ctx, n > 3 ? 'GET READY' : String(n), W / 2, H / 2 - 18, n > 3 ? 16 : 30, '#ffe14d', 'center');
        }
    }
    skyShift() { const s = this.segAt(this.pos); return (s.curve || 0) * 26 + this.playerX * 18; }
    skyline(ctx) {
        const sh = this.skyShift();
        // Far parallax mountain ridge with soft magenta rim highlight
        ctx.fillStyle = '#250e3d';
        ctx.beginPath(); ctx.moveTo(0, this.horizon);
        for (let x = 0; x <= W + 24; x += 24) {
            const mh = 26 + Math.sin((x + sh * 0.16) * 0.020) * 18 + Math.cos((x + sh * 0.16) * 0.052) * 10;
            ctx.lineTo(x, this.horizon - mh);
        }
        ctx.lineTo(W, this.horizon); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,0,160,0.55)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = 0; x <= W + 24; x += 24) {
            const mh = 26 + Math.sin((x + sh * 0.16) * 0.020) * 18 + Math.cos((x + sh * 0.16) * 0.052) * 10;
            if (x === 0) ctx.moveTo(x, this.horizon - mh); else ctx.lineTo(x, this.horizon - mh);
        }
        ctx.stroke();
        // Closer sharp ridge with glowing cyan crest
        ctx.fillStyle = '#180c2c';
        ctx.beginPath(); ctx.moveTo(0, this.horizon);
        for (let x = 0; x <= W + 18; x += 18) {
            const mh = 14 + Math.sin((x + sh * 0.34) * 0.036 + 1.4) * 10 + Math.abs(Math.cos((x + sh * 0.34) * 0.075)) * 9;
            ctx.lineTo(x, this.horizon - mh);
        }
        ctx.lineTo(W, this.horizon); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,243,255,0.45)'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= W + 18; x += 18) {
            const mh = 14 + Math.sin((x + sh * 0.34) * 0.036 + 1.4) * 10 + Math.abs(Math.cos((x + sh * 0.34) * 0.075)) * 9;
            if (x === 0) ctx.moveTo(x, this.horizon - mh); else ctx.lineTo(x, this.horizon - mh);
        }
        ctx.stroke();
        // Nearer cyber skyline with glowing rooftops & lit window grids
        for (let i = 0; i < 24; i++) {
            const bx = ((i * 51 + 11) % (W + 84)) - 42 - sh * 0.56;
            const bh = 16 + ((i * 37) % 34);
            px(ctx, bx, this.horizon - bh, 22, bh, '#140b26');
            if (i % 3 === 0) px(ctx, bx, this.horizon - bh, 22, 2, i % 6 ? '#00f3ff' : '#ff2bb5');
            for (let wdy = 5; wdy < bh - 4; wdy += 6) {
                if (((i + wdy) % 3) !== 0) px(ctx, bx + 4, this.horizon - bh + wdy, 4, 2, i % 3 ? '#ffd36b' : '#7df9ff');
                if (((i * 2 + wdy) % 4) !== 0) px(ctx, bx + 13, this.horizon - bh + wdy, 4, 2, i % 2 ? '#7df9ff' : '#ff5fa2');
            }
        }
    }
    drawGantry(ctx, p) {
        const sc = p.scale * W * 0.5;
        if (sc <= 0.0002) return;
        const leftX = p.x - p.w * 1.24, rightX = p.x + p.w * 1.24;
        const h = Math.max(12, 920 * sc), pw = Math.max(2, 34 * sc);
        px(ctx, leftX - pw / 2, p.y - h, pw, h, '#1e293b');
        px(ctx, rightX - pw / 2, p.y - h, pw, h, '#1e293b');
        px(ctx, leftX - pw / 2, p.y - h, pw, Math.max(2, h * 0.14), '#00f3ff');
        px(ctx, rightX - pw / 2, p.y - h, pw, Math.max(2, h * 0.14), '#ff00a0');
        const bh = Math.max(6, 220 * sc);
        px(ctx, leftX - pw / 2, p.y - h, (rightX - leftX) + pw, bh, '#0b1021');
        px(ctx, leftX - pw / 2, p.y - h, (rightX - leftX) + pw, Math.max(1, 22 * sc), '#00f3ff');
        px(ctx, leftX - pw / 2, p.y - h + bh, (rightX - leftX) + pw, Math.max(1, 22 * sc), '#ff00a0');
        if (bh >= 10) {
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold ' + Math.max(6, Math.round(bh * 0.55)) + 'px monospace';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('CYBER GP', p.x, p.y - h + bh * 0.54);
        }
    }
    drawScenery(ctx, sp, p) {
        const sx = p.x + p.w * sp.off, sc = p.scale * W * 0.5;
        if (sc <= 0.0001) return;
        if (sp.kind === 'light') {
            const h = 920 * sc, w = Math.max(1, 26 * sc);
            // Soft amber/cyan ground light pool on the shoulder
            ctx.globalAlpha = 0.20;
            ctx.fillStyle = sp.off < 0 ? '#7df9ff' : '#ffd36b';
            ctx.beginPath(); ctx.ellipse(sx, p.y, Math.max(3, 180 * sc), Math.max(1.5, 42 * sc), 0, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
            px(ctx, sx - w / 2, p.y - h, w, h, '#2c3545');
            px(ctx, sx - w * 1.9, p.y - h - 22 * sc, w * 3.8, Math.max(2, 96 * sc), sp.off < 0 ? 'rgba(0,243,255,0.34)' : 'rgba(255,211,107,0.34)');
            px(ctx, sx - w * 1.4, p.y - h, w * 2.8, Math.max(1, 66 * sc), sp.off < 0 ? '#7df9ff' : '#ffe18a');
        } else if (sp.kind === 'sign') {
            const h = 720 * sc, w = Math.max(2, 260 * sc);
            px(ctx, sx - 4 * sc, p.y - h, Math.max(1, 8 * sc), h, '#334155');
            px(ctx, sx - w / 2, p.y - h - 160 * sc, w, Math.max(2, 160 * sc), '#0b1628');
            px(ctx, sx - w / 2, p.y - h - 160 * sc, w, Math.max(1, 18 * sc), '#00f3ff');
            px(ctx, sx - w / 2, p.y - h - 18 * sc, w, Math.max(1, 18 * sc), '#ff00a0');
            px(ctx, sx - w / 2 + 8 * sc, p.y - h - 125 * sc, w - 16 * sc, Math.max(1, 22 * sc), '#bff7f7');
            px(ctx, sx - w / 2 + 18 * sc, p.y - h - 75 * sc, w - 36 * sc, Math.max(1, 18 * sc), '#facc15');
        } else {
            const s2 = Math.max(1, 190 * sc);
            px(ctx, sx - s2 / 2, p.y - s2, s2, s2, '#3b2b3d');
            px(ctx, sx - s2 / 2, p.y - s2, s2, Math.max(1, s2 * 0.22), '#ff5fa2');
            px(ctx, sx - s2 / 2, p.y - s2 * 0.52, s2, Math.max(1, s2 * 0.14), '#00f3ff');
        }
    }
    drawBoost(ctx, b, p) {
        const sx = p.x + p.w * b.off, sc = p.scale * W * 0.5;
        const s = Math.max(3, 270 * sc);
        const bob = Math.sin(this.t * 7 + b.z) * s * 0.10;
        const pulse = 0.55 + 0.45 * Math.sin(this.t * 10 + b.z);
        // Hovering neon boost halo
        ctx.globalAlpha = 0.28 * pulse;
        ctx.fillStyle = '#b4ff5a';
        ctx.beginPath(); ctx.ellipse(sx, p.y - s * 0.12, s * 0.72, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        // Pad chassis + triple animated chevrons
        px(ctx, sx - s * 0.52, p.y - s * 0.74 - bob, s * 1.04, s * 0.56, '#0b2416');
        ctx.strokeStyle = '#b4ff5a'; ctx.lineWidth = Math.max(1, s * 0.07);
        for (let ci = 0; ci < 3; ci++) {
            const cy = p.y - s * (0.28 + ci * 0.14) - bob;
            ctx.globalAlpha = ((Math.floor(this.t * 10) + ci) % 3 === 0) ? 1 : 0.45;
            ctx.beginPath();
            ctx.moveTo(sx - s * 0.30, cy + s * 0.06);
            ctx.lineTo(sx, cy - s * 0.07);
            ctx.lineTo(sx + s * 0.30, cy + s * 0.06);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
    /* sculpted arcade racer car: fenders, underglow, aero spoiler, glossy windshield & twin exhaust */
    carShape(ctx, sx, sy, w, h, hue, rear, bright) {
        const body = 'hsl(' + hue + ',80%,' + (bright ? 58 : 46) + '%)';
        const dark = 'hsl(' + hue + ',74%,' + (bright ? 32 : 23) + '%)';
        const light = 'hsl(' + hue + ',76%,' + (bright ? 78 : 65) + '%)';
        // Ground shadow + glowing neon underbody reflection
        ctx.globalAlpha = 0.45;
        px(ctx, sx - w * 0.58, sy - h * 0.10, w * 1.16, h * 0.22, '#000');
        ctx.globalAlpha = bright ? 0.58 : 0.24;
        px(ctx, sx - w * 0.48, sy - h * 0.05, w * 0.96, h * 0.11, bright ? '#00f3ff' : 'hsl(' + hue + ',92%,60%)');
        ctx.globalAlpha = 1;
        // Wide rear tyres + flared fenders
        px(ctx, sx - w * 0.60, sy - h * 0.54, w * 0.13, h * 0.36, '#0f172a');
        px(ctx, sx + w * 0.47, sy - h * 0.54, w * 0.13, h * 0.36, '#0f172a');
        px(ctx, sx - w * 0.56, sy - h * 0.62, w * 0.10, h * 0.22, dark);
        px(ctx, sx + w * 0.46, sy - h * 0.62, w * 0.10, h * 0.22, dark);
        // Sculpted lower chassis + top bevel + rear diffuser skirt
        px(ctx, sx - w * 0.50, sy - h * 0.70, w, h * 0.52, body);
        px(ctx, sx - w * 0.48, sy - h * 0.70, w * 0.96, h * 0.11, light);
        px(ctx, sx - w * 0.52, sy - h * 0.25, w * 1.04, h * 0.13, dark);
        if (bright) px(ctx, sx - w * 0.46, sy - h * 0.22, w * 0.92, h * 0.04, this.boost > 0 ? '#b4ff5a' : '#00f3ff');
        // Cabin & tinted windshield with diagonal gloss streak
        px(ctx, sx - w * 0.34, sy - h * 1.03, w * 0.68, h * 0.35, dark);
        px(ctx, sx - w * 0.27, sy - h * 0.97, w * 0.54, h * 0.23, rear ? '#071022' : '#9fe3ff');
        px(ctx, sx - w * 0.20, sy - h * 0.95, w * 0.12, h * 0.18, 'rgba(255,255,255,0.28)');
        // Twin-strut aero spoiler wing
        if (rear) {
            px(ctx, sx - w * 0.30, sy - h * 0.78, w * 0.06, h * 0.10, dark);
            px(ctx, sx + w * 0.24, sy - h * 0.78, w * 0.06, h * 0.10, dark);
            px(ctx, sx - w * 0.51, sy - h * 0.84, w * 1.02, h * 0.08, dark);
            px(ctx, sx - w * 0.51, sy - h * 0.86, w * 1.02, h * 0.03, bright ? '#00f3ff' : light);
        }
        // Taillights / headlights with bright halo bloom
        if (rear) {
            px(ctx, sx - w * 0.47, sy - h * 0.59, w * 0.24, h * 0.18, 'rgba(255,35,85,0.45)');
            px(ctx, sx + w * 0.23, sy - h * 0.59, w * 0.24, h * 0.18, 'rgba(255,35,85,0.45)');
            px(ctx, sx - w * 0.44, sy - h * 0.56, w * 0.19, h * 0.11, '#ff2b55');
            px(ctx, sx + w * 0.25, sy - h * 0.56, w * 0.19, h * 0.11, '#ff2b55');
            px(ctx, sx - w * 0.41, sy - h * 0.54, w * 0.13, h * 0.05, '#ffc9d4');
            px(ctx, sx + w * 0.28, sy - h * 0.54, w * 0.13, h * 0.05, '#ffc9d4');
            // Twin chrome exhausts
            px(ctx, sx - w * 0.22, sy - h * 0.21, w * 0.11, h * 0.08, '#cbd5e1');
            px(ctx, sx + w * 0.11, sy - h * 0.21, w * 0.11, h * 0.08, '#cbd5e1');
        } else {
            px(ctx, sx - w * 0.44, sy - h * 0.60, w * 0.18, h * 0.12, '#fff6c9');
            px(ctx, sx + w * 0.26, sy - h * 0.60, w * 0.18, h * 0.12, '#fff6c9');
        }
    }
    drawCar(ctx, c, p) {
        const sx = p.x + p.w * c.off, sc = p.scale * W * 0.5;
        const w = Math.max(3, CAR_W * sc), h = Math.max(2, CAR_H * sc);
        if (w > W * 2.2) return;
        this.carShape(ctx, sx, p.y, w, h, c.hue, true, false);
    }
    drawPlayer(ctx) {
        const sc = (CAM_DEPTH / PLAYER_Z) * W * 0.5;
        const w = CAR_W * sc, h = CAR_H * sc;
        const sy = H - 20;
        const lean = (Input.isDown('left') ? -4 : 0) + (Input.isDown('right') ? 4 : 0);
        const bump = this.skid > 0 ? Math.sin(this.t * 40) * 2 : 0;
        const sx = W / 2 + lean + bump;
        if (this.hitCool > 0 && Math.floor(this.t * 16) % 2) return;
        this.carShape(ctx, sx, sy, w, h, 192, true, true);
        // Twin afterburner jet plumes with bright white inner core
        if (this.boost > 0 || this.speed > this.maxSpeed * 0.72) {
            const flick = 1 + 0.35 * Math.sin(this.t * 55);
            const len = (this.boost > 0 ? 15 : 8) * flick;
            const outer = this.boost > 0 ? '#b4ff5a' : '#00f3ff';
            for (const ox of [-w * 0.165, w * 0.165]) {
                ctx.fillStyle = outer;
                ctx.beginPath(); ctx.moveTo(sx + ox - 6, sy - 6); ctx.lineTo(sx + ox + 6, sy - 6); ctx.lineTo(sx + ox, sy + len); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.moveTo(sx + ox - 3, sy - 5); ctx.lineTo(sx + ox + 3, sy - 5); ctx.lineTo(sx + ox, sy + len * 0.62); ctx.closePath(); ctx.fill();
            }
        }
    }
    hud(ctx) {
        // Top cockpit telemetry bar
        px(ctx, 0, 0, W, 20, 'rgba(4,8,20,0.88)');
        px(ctx, 0, 19, W, 1, 'rgba(0,243,255,0.45)');
        text(ctx, 'LAP ' + Math.min(this.lap, this.laps) + '/' + this.laps, 7, 6, 8, '#7df9ff');
        text(ctx, 'POS ' + this.rank + '/8', 86, 6, 8, '#b4ff5a');
        const mm = String(Math.floor(this.time / 60)).padStart(2, '0');
        const ss = String(Math.floor(this.time % 60)).padStart(2, '0');
        text(ctx, mm + ':' + ss, W / 2, 6, 8, '#ffe14d', 'center');
        text(ctx, 'SCORE ' + this.score, W - 7, 6, 8, '#ff5fa2', 'right');
        // Bottom-right bordered speedometer card with segmented LED RPM tachometer
        const kph = Math.round(this.speed / SEG_LEN * 12);
        px(ctx, W - 102, H - 38, 96, 33, 'rgba(5,10,24,0.86)');
        ctx.strokeStyle = this.boost > 0 ? '#b4ff5a' : '#00f3ff'; ctx.lineWidth = 1;
        ctx.strokeRect(W - 102.5, H - 38.5, 97, 34);
        text(ctx, String(kph), W - 44, H - 33, 14, this.boost > 0 ? '#b4ff5a' : '#ffe14d', 'right');
        text(ctx, 'KPH', W - 38, H - 27, 7, '#7fa8c4');
        const pct = Math.min(1, this.speed / this.maxSpeed);
        const litSegs = Math.round(pct * 10);
        for (let s = 0; s < 10; s++) {
            const scCol = s < 5 ? '#00f3ff' : (s < 8 ? '#ffe14d' : (this.boost > 0 ? '#b4ff5a' : '#ff2b78'));
            px(ctx, W - 96 + s * 8.6, H - 14, 7, 5, s < litSegs ? scCol : '#15202e');
        }
        // Bottom-left bordered shield/damage card with segmented LED bar
        px(ctx, 6, H - 24, 86, 19, 'rgba(5,10,24,0.86)');
        ctx.strokeStyle = this.damage > 66 ? '#ff3b30' : '#ff00a0'; ctx.lineWidth = 1;
        ctx.strokeRect(5.5, H - 24.5, 87, 20);
        text(ctx, 'DMG', 10, H - 18, 7, '#94a3b8');
        const dmgSegs = Math.ceil((this.damage / 100) * 8);
        for (let s = 0; s < 8; s++) {
            px(ctx, 36 + s * 6.5, H - 18, 5, 7, s < dmgSegs ? (s > 4 ? '#ff3b30' : '#ffd36b') : '#15202e');
        }
        // Center overtakes pill
        px(ctx, W / 2 - 48, H - 20, 96, 13, 'rgba(5,10,24,0.78)');
        text(ctx, 'OVERTAKES ' + this.overtakes, W / 2, H - 16, 7, '#9fe8ff', 'center');
        if (this.boost > 0) {
            px(ctx, W / 2 - 36, 23, 72, 14, 'rgba(11,36,22,0.85)');
            ctx.strokeStyle = '#b4ff5a'; ctx.lineWidth = 1;
            ctx.strokeRect(W / 2 - 36.5, 22.5, 73, 15);
            text(ctx, '⚡ TURBO', W / 2 + 1, 27, 9, '#091f10', 'center');
            text(ctx, '⚡ TURBO', W / 2, 26, 9, '#b4ff5a', 'center');
        }
    }
}

/* ============================================================
   3. FIREWALL BREAKER
   ============================================================ */
class FirewallBreaker extends Game {
    constructor() {
        super();
        this.id = 'breaker'; this.music = 'breaker';
        this.pad = { x: W / 2, w: 62, h: 8, y: H - 22 };
        this.balls = []; this.bricks = []; this.powers = [];
        this.stage = 1; this.level = 1; this.lives = 3;
        this.launch = true;
        this.buildStage();
    }
    buildStage() {
        this.bricks.length = 0;
        const cols = 10, rows = Math.min(6, 3 + this.stage);
        const bw = 42, bh = 14, ox = (W - cols * bw) / 2, oy = 30;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            if (this.stage > 1 && (r + c) % 7 === 0) continue;         // gaps give each stage a shape
            const hp = r < 1 ? 3 : (r < 3 ? 2 : 1);
            this.bricks.push({ x: ox + c * bw, y: oy + r * bh * 1.5, w: bw - 3, h: bh, hp, max: hp });
        }
        this.resetBall();
    }
    resetBall() {
        this.balls.length = 0;
        this.balls.push({ x: this.pad.x, y: this.pad.y - 8, vx: 0, vy: 0, r: 4 });
        this.launch = true;
    }
    speedUp() { return 196 + this.stage * 22; }
    update(dt) {
        this.t += dt;
        const p = this.pad;
        if (Input.isDown('left'))  p.x -= 330 * dt;
        if (Input.isDown('right')) p.x += 330 * dt;
        p.x = Math.max(p.w / 2, Math.min(W - p.w / 2, p.x));
        if (this.launch) {
            this.balls[0].x = p.x; this.balls[0].y = p.y - 8;
            if (Input.hit('fire') || Input.hit('start')) {
                const sp = this.speedUp();
                this.balls[0].vx = sp * 0.42; this.balls[0].vy = -sp;
                this.launch = false; Audio.sfx('paddle');
            }
        }
        for (let i = this.balls.length - 1; i >= 0; i--) {
            const b = this.balls[i];
            if (this.launch) break;
            b.x += b.vx * dt; b.y += b.vy * dt;
            if (!b.trail) b.trail = [];
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 8) b.trail.shift();
            if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); Audio.sfx('wall'); this.fx.ring(b.x, b.y, 12, '#7df9ff', 0.22); }
            if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); Audio.sfx('wall'); this.fx.ring(b.x, b.y, 12, '#7df9ff', 0.22); }
            if (b.y < 18 + b.r) { b.y = 18 + b.r; b.vy = Math.abs(b.vy); Audio.sfx('wall'); this.fx.ring(b.x, b.y, 12, '#7df9ff', 0.22); }
            if (b.y > H + 10) {
                this.balls.splice(i, 1);
                if (!this.balls.length) {
                    this.lives--; Audio.sfx('hurt');
                    if (this.lives <= 0) { this.over = true; Audio.sfx('gameover'); }
                    else this.resetBall();
                }
                continue;
            }
            // paddle: angle depends on where it hits, so the player can aim
            if (b.vy > 0 && b.y + b.r >= p.y && b.y - b.r <= p.y + p.h &&
                b.x > p.x - p.w / 2 - 3 && b.x < p.x + p.w / 2 + 3) {
                const rel = (b.x - p.x) / (p.w / 2);
                const sp = Math.min(this.speedUp() * 1.35, Math.hypot(b.vx, b.vy) * 1.015);
                const ang = rel * 1.05;
                b.vx = Math.sin(ang) * sp; b.vy = -Math.cos(ang) * sp;
                b.y = p.y - b.r - 1;
                p.glow = 0.25;
                this.fx.burst(b.x, p.y, 6, '#b4ff5a', 85, 0.25);
                Audio.sfx('paddle');
            }
            for (let j = this.bricks.length - 1; j >= 0; j--) {
                const k = this.bricks[j];
                if (b.x + b.r > k.x && b.x - b.r < k.x + k.w && b.y + b.r > k.y && b.y - b.r < k.y + k.h) {
                    const ox = Math.min(b.x + b.r - k.x, k.x + k.w - (b.x - b.r));
                    const oy = Math.min(b.y + b.r - k.y, k.y + k.h - (b.y - b.r));
                    if (ox < oy) b.vx *= -1; else b.vy *= -1;
                    k.hp--;
                    const kc = ['#7df9ff','#ffe14d','#ff5fa2'][k.max - 1];
                    this.fx.burst(b.x, b.y, k.hp <= 0 ? 14 : 6, kc, 140, 0.45);
                    Audio.sfx('brick');
                    if (k.hp <= 0) {
                        const pts = k.max * 15;
                        this.score += pts; this.bricks.splice(j, 1);
                        this.fx.ring(k.x + k.w / 2, k.y + k.h / 2, 22, kc, 0.34);
                        this.fx.popup(k.x + k.w / 2, k.y + 2, '+' + pts, kc, 0.5);
                        if (Math.random() < 0.13) this.powers.push({ x: k.x + k.w / 2, y: k.y, k: Math.random() < 0.5 ? 'M' : 'W' });
                    } else this.score += 5;
                    break;
                }
            }
        }
        if (p.glow > 0) p.glow = Math.max(0, p.glow - dt);
        for (let i = this.powers.length - 1; i >= 0; i--) {
            const o = this.powers[i]; o.y += 92 * dt;
            if (o.y > H) { this.powers.splice(i, 1); continue; }
            if (Math.abs(o.x - p.x) < p.w / 2 + 8 && Math.abs(o.y - p.y) < 14) {
                if (o.k === 'W') { p.w = Math.min(110, p.w + 22); this.fx.popup(p.x, p.y - 12, 'WIDE!', '#7df9ff', 0.75); }
                else {
                    const src = this.balls[0];
                    if (src) for (let k = 0; k < 2; k++) {
                        const a = Math.atan2(src.vy, src.vx) + (k ? 0.5 : -0.5);
                        const sp = Math.hypot(src.vx, src.vy) || this.speedUp();
                        this.balls.push({ x: src.x, y: src.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 4, trail: [] });
                    }
                    this.fx.popup(p.x, p.y - 12, 'MULTI!', '#ff5fa2', 0.75);
                }
                this.fx.ring(p.x, p.y, 26, o.k === 'M' ? '#ff5fa2' : '#7df9ff', 0.38);
                this.powers.splice(i, 1); this.score += 30; Audio.sfx('power');
            }
        }
        if (!this.bricks.length) {
            this.stage++; this.level = this.stage; this.pad.w = 62;
            if (this.stage > 5) { this.won = true; this.over = true; Audio.sfx('victory'); }
            else { this.buildStage(); Audio.sfx('level'); }
        }
        this.fx.update(dt);
    }
    draw(ctx) {
        // Recessed server-vault backdrop with ambient cyan/violet glow
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#03081a'); bg.addColorStop(0.55, '#070b22'); bg.addColorStop(1, '#120624');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const aura = ctx.createRadialGradient(W / 2, H * 0.36, 20, W / 2, H * 0.36, 230);
        aura.addColorStop(0, 'rgba(0,243,255,0.10)'); aura.addColorStop(0.6, 'rgba(139,92,246,0.06)'); aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.fillRect(0, 0, W, H);
        // Subtle rack grid + animated vertical data pulses
        ctx.strokeStyle = 'rgba(0,243,255,0.06)'; ctx.lineWidth = 1;
        for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, 18 + i * 40); ctx.lineTo(W, 18 + i * 40); ctx.stroke(); }
        for (let x = 32; x < W; x += 48) {
            ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, H); ctx.stroke();
            const py = 18 + ((this.t * 50 + x * 3) % (H - 18));
            px(ctx, x - 1, py, 3, 10, 'rgba(0,243,255,0.16)');
        }
        // Glowing side energy containment rails
        px(ctx, 0, 18, 2, H - 18, 'rgba(0,243,255,0.5)');
        px(ctx, W - 2, 18, 2, H - 18, 'rgba(255,0,160,0.5)');

        // Beveled glowing LED firewall bricks with inner core & damage cracks
        const BRK = ['#7df9ff', '#ffe14d', '#ff5fa2'];
        const BRD = ['#0b6f94', '#a16207', '#9d174d'];
        const BRG = ['rgba(125,249,255,0.18)', 'rgba(255,225,77,0.18)', 'rgba(255,95,162,0.18)'];
        for (const k of this.bricks) {
            const c = BRK[k.max - 1], d = BRD[k.max - 1], gl = BRG[k.max - 1];
            px(ctx, k.x - 1, k.y - 1, k.w + 2, k.h + 2, gl);
            px(ctx, k.x + 1, k.y + 2, k.w, k.h, 'rgba(0,0,0,0.48)');
            px(ctx, k.x, k.y, k.w, k.h, d);
            px(ctx, k.x + 1, k.y + 1, k.w - 2, k.h - 2, c);
            px(ctx, k.x + 1, k.y + 1, k.w - 2, 2, 'rgba(255,255,255,0.62)');
            px(ctx, k.x + 2, k.y + k.h - 3, k.w - 4, 2, 'rgba(0,0,0,0.22)');
            px(ctx, k.x + 4, k.y + Math.floor(k.h / 2) - 1, k.w - 8, 2, 'rgba(255,255,255,0.25)');
            if (k.hp < k.max) {
                px(ctx, k.x, k.y, k.w, k.h, 'rgba(0,0,0,' + (0.28 * (k.max - k.hp)) + ')');
                ctx.strokeStyle = '#050914'; ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(k.x + k.w * 0.25, k.y);
                ctx.lineTo(k.x + k.w * 0.45, k.y + k.h * 0.55);
                ctx.lineTo(k.x + k.w * 0.35, k.y + k.h);
                if (k.max - k.hp >= 2) {
                    ctx.moveTo(k.x + k.w * 0.72, k.y);
                    ctx.lineTo(k.x + k.w * 0.58, k.y + k.h * 0.5);
                    ctx.lineTo(k.x + k.w * 0.80, k.y + k.h);
                }
                ctx.stroke();
            }
        }
        // Sculpted energy bumper paddle with plasma caps & impact glow
        const p = this.pad;
        const pg = p.glow || 0;
        px(ctx, p.x - p.w / 2 - 2, p.y + 4, p.w + 4, p.h, 'rgba(0,243,255,' + (0.22 + pg * 1.4) + ')');
        px(ctx, p.x - p.w / 2, p.y, p.w, p.h, '#0f3d28');
        px(ctx, p.x - p.w / 2 + 2, p.y + 1, p.w - 4, p.h - 2, pg > 0 ? '#ecfccb' : '#b4ff5a');
        px(ctx, p.x - p.w / 2 + 2, p.y + 1, p.w - 4, 2, '#f0fdf4');
        px(ctx, p.x - p.w / 2, p.y, 6, p.h, '#00f3ff');
        px(ctx, p.x + p.w / 2 - 6, p.y, 6, p.h, '#ff00a0');
        px(ctx, p.x - 6, p.y + 3, 12, 2, '#052e16');
        // Comet trail + glossy energy balls
        for (const b of this.balls) {
            if (b.trail && b.trail.length) {
                for (let ti = 0; ti < b.trail.length; ti++) {
                    const tp = b.trail[ti];
                    const f = (ti + 1) / b.trail.length;
                    ctx.fillStyle = 'rgba(125,249,255,' + (f * 0.28) + ')';
                    ctx.beginPath(); ctx.arc(tp.x, tp.y, b.r * (0.45 + f * 0.5), 0, Math.PI * 2); ctx.fill();
                }
            }
            ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(125,249,255,0.28)'; ctx.fill();
            ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff'; ctx.fill();
            px(ctx, b.x - 1, b.y - 2, 2, 2, '#cffafe');
        }
        // Glowing rounded power capsules
        for (const o of this.powers) {
            const pc = o.k === 'M' ? '#ff5fa2' : '#7df9ff';
            ctx.fillStyle = o.k === 'M' ? 'rgba(255,95,162,0.28)' : 'rgba(125,249,255,0.28)';
            ctx.beginPath(); ctx.arc(o.x, o.y, 11, 0, Math.PI * 2); ctx.fill();
            px(ctx, o.x - 8, o.y - 5, 16, 10, pc);
            px(ctx, o.x - 7, o.y - 5, 14, 2, 'rgba(255,255,255,0.65)');
            text(ctx, o.k, o.x, o.y - 3, 7, '#060a18', 'center');
        }
        this.fx.draw(ctx);
        drawVignette(ctx);
        this.hudTop(ctx, 'STAGE ' + this.stage + '/5');
        if (this.launch) glowText(ctx, 'SPACE TO LAUNCH', W / 2, H - 40, 8, '#ffe14d', 'center');
    }
}

A.games = A.games || {};
A.games.invaders = { cls: NeonInvaders, title: 'NEON INVADERS', icon: '▲',
    desc: 'Shoot the waves. Survive the boss.',
    diff: 'MEDIUM', keys: '← → move  ·  SPACE fire  ·  P pause' };
/* The racer is the same arrangement: the original arcade game, registered so
   the cockpit can launch it by id, hidden so no menu lists it. Same 'racer'
   score id it has always had, so every lap record still reads back. */
A.games.racer = { cls: CyberRacer, title: 'CYBER RACER', icon: '▶', hidden: true,
    desc: 'Dodge traffic. Grab boosts. Keep speed.',
    diff: 'EASY/NORM/HARD', keys: '← → steer  ·  ↑ accelerate  ·  ↓ brake', levels: true };
A.games.breaker = { cls: FirewallBreaker, title: 'FIREWALL BREAKER', icon: '■',
    desc: 'Five stages. Tough blocks. Multi-ball.',
    diff: 'MEDIUM', keys: '← → paddle  ·  SPACE launch  ·  P pause' };
})();

/* ============================================================
   GAMES 4-6
   ============================================================ */
(function () {
'use strict';
const A = window.CyberArcade;
const { px, text, glowText, Particles, drawVignette, drawHorizonGrid, mkStars, starfield } = A._helpers;
const W = A.W, H = A.H, Audio = A.Audio, Input = A.Input, Store = A.Store;

class Game {
    constructor() {
        this.score = 0; this.lives = 3; this.level = 1;
        this.over = false; this.won = false; this.t = 0;
        this.fx = new Particles(200); this.flash = 0;
    }
    shake(n) { this.flash = n; }
    hudTop(ctx, extra) {
        px(ctx, 0, 0, W, 16, 'rgba(4,8,20,0.85)');
        text(ctx, 'SCORE ' + this.score, 6, 4, 8, '#7df9ff');
        if (extra) text(ctx, extra, W / 2, 4, 8, '#ffe14d', 'center');
        text(ctx, 'LV' + this.level + '  ' + '♥'.repeat(Math.max(0, this.lives)), W - 6, 4, 8, '#ff5fa2', 'right');
    }
    destroy() { this.fx.clear(); }
}

/* ============================================================
   4. BYTE SNAKE
   ============================================================ */
class ByteSnake extends Game {
    constructor() {
        super();
        this.id = 'snake'; this.music = 'snake';
        this.cell = 16; this.cols = Math.floor(W / this.cell); this.rows = Math.floor((H - 18) / this.cell);
        this.layout = 0; this.lives = 1;
        this.reset();
    }
    reset() {
        this.snake = [{ x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }];
        this.dir = { x: 1, y: 0 }; this.queued = null;
        this.step = 0.16; this.acc = 0; this.grow = 0;
        this.walls = this.buildLayout(this.layout);
        this.food = this.place(); this.special = null; this.specialT = 7;
    }
    buildLayout(n) {
        const w = [];
        if (n === 1) { for (let i = 4; i < this.cols - 4; i++) { w.push({ x: i, y: 4 }); w.push({ x: i, y: this.rows - 5 }); } }
        if (n === 2) { for (let i = 3; i < this.rows - 3; i++) { w.push({ x: 6, y: i }); w.push({ x: this.cols - 7, y: i }); } }
        if (n === 3) { const cx = this.cols >> 1, cy = this.rows >> 1;
            for (let i = -4; i <= 4; i++) { w.push({ x: cx + i, y: cy }); w.push({ x: cx, y: cy + i }); } }
        return w;
    }
    place() {
        let p, tries = 0;
        do {
            p = { x: 1 + Math.floor(Math.random() * (this.cols - 2)), y: 1 + Math.floor(Math.random() * (this.rows - 2)) };
            tries++;
        } while (tries < 200 && (this.snake.some(s => s.x === p.x && s.y === p.y) ||
                                this.walls.some(s => s.x === p.x && s.y === p.y)));
        return p;
    }
    update(dt) {
        this.t += dt;
        // queue one turn; a 180 would be instant death, so it is rejected
        const want = Input.isDown('up') ? { x: 0, y: -1 } : Input.isDown('down') ? { x: 0, y: 1 } :
                     Input.isDown('left') ? { x: -1, y: 0 } : Input.isDown('right') ? { x: 1, y: 0 } : null;
        if (want && !(want.x === -this.dir.x && want.y === -this.dir.y)) this.queued = want;

        this.specialT -= dt;
        if (this.specialT <= 0 && !this.special) { this.special = this.place(); this.specialLife = 6; }
        if (this.special) { this.specialLife -= dt; if (this.specialLife <= 0) { this.special = null; this.specialT = 9; } }

        this.acc += dt;
        if (this.acc < this.step) { this.fx.update(dt); return; }
        this.acc -= this.step;
        if (this.queued) { this.dir = this.queued; this.queued = null; }

        const head = { x: this.snake[0].x + this.dir.x, y: this.snake[0].y + this.dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= this.cols || head.y >= this.rows ||
            this.snake.some(s => s.x === head.x && s.y === head.y) ||
            this.walls.some(s => s.x === head.x && s.y === head.y)) {
            this.over = true; Audio.sfx('explode'); Audio.sfx('gameover');
            this.fx.burst(head.x * this.cell + 8, 18 + head.y * this.cell + 8, 28, '#ff5fa2', 170, 0.7);
            this.fx.ring(head.x * this.cell + 8, 18 + head.y * this.cell + 8, 32, '#ff5fa2', 0.45);
            return;
        }
        this.snake.unshift(head);
        if (this.food.x === head.x && this.food.y === head.y) {
            this.score += 10; this.grow += 1; this.food = this.place();
            this.step = Math.max(0.055, this.step * 0.985);
            Audio.sfx('eat');
            const fx0 = head.x * this.cell + this.cell / 2, fy0 = 18 + head.y * this.cell + this.cell / 2;
            this.fx.burst(fx0, fy0, 10, '#b4ff5a', 120, 0.38);
            this.fx.ring(fx0, fy0, 18, '#b4ff5a', 0.3);
            this.fx.popup(fx0, fy0 - 8, '+10', '#b4ff5a', 0.5);
            if (this.snake.length >= 30 && Store.unlock('snake_master')) this.achName = 'SNAKE MASTER';
            if (this.snake.length % 12 === 0) { this.layout = (this.layout + 1) % 4; this.level++;
                this.walls = this.buildLayout(this.layout); Audio.sfx('level'); }
        } else if (this.special && this.special.x === head.x && this.special.y === head.y) {
            this.score += 50; this.grow += 2; this.special = null; this.specialT = 10;
            Audio.sfx('special');
            const fx0 = head.x * this.cell + this.cell / 2, fy0 = 18 + head.y * this.cell + this.cell / 2;
            this.fx.burst(fx0, fy0, 18, '#ffe14d', 150, 0.55);
            this.fx.ring(fx0, fy0, 26, '#ffe14d', 0.4);
            this.fx.popup(fx0, fy0 - 10, '+50', '#ffe14d', 0.7);
        } else if (this.grow > 0) this.grow--;
        else this.snake.pop();
        this.fx.update(dt);
    }
    draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#030812'); bg.addColorStop(1, '#060c1b');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Cyber PCB matrix floor with checkerboard cells & micro solder vias
        for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++) {
            const cx = x * this.cell, cy = 18 + y * this.cell;
            if ((x + y) % 2 === 0) px(ctx, cx, cy, this.cell, this.cell, 'rgba(0,243,255,0.045)');
            px(ctx, cx + this.cell - 1, cy + this.cell - 1, 1, 1, 'rgba(56,189,248,0.18)');
        }
        // Subtle animated horizontal data bus scanline
        const busY = 18 + ((this.t * 36) % (H - 18));
        px(ctx, 0, busY, W, 1, 'rgba(0,243,255,0.08)');
        // Beveled metallic heatsink barrier walls with corner pins
        for (const w of this.walls) {
            const wx = w.x * this.cell, wy = 18 + w.y * this.cell, sz = this.cell - 1;
            px(ctx, wx + 1, wy + 1, sz, sz, 'rgba(0,0,0,0.45)');
            px(ctx, wx, wy, sz, sz, '#0f2840');
            px(ctx, wx + 1, wy + 1, sz - 2, sz - 2, '#1e4a6e');
            px(ctx, wx + 1, wy + 1, sz - 2, 2, 'rgba(125,249,255,0.60)');
            px(ctx, wx + 3, wy + sz - 4, sz - 6, 1, '#0b1e30');
            px(ctx, wx + 2, wy + 2, 1, 1, '#7df9ff'); px(ctx, wx + sz - 3, wy + 2, 1, 1, '#7df9ff');
        }
        // Pulsing glowing data food node with orbiting diamond halo
        const fp = 0.72 + 0.28 * Math.sin(this.t * 8);
        const fx = this.food.x * this.cell + this.cell / 2, fy = 18 + this.food.y * this.cell + this.cell / 2;
        ctx.fillStyle = 'rgba(180,255,90,' + (0.28 * fp) + ')';
        ctx.beginPath(); ctx.arc(fx, fy, this.cell * 0.65, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(this.t * 2.5);
        ctx.strokeStyle = 'rgba(180,255,90,0.65)'; ctx.lineWidth = 1.2;
        ctx.strokeRect(-5.5, -5.5, 11, 11);
        ctx.restore();
        px(ctx, fx - 3, fy - 3, 6, 6, '#b4ff5a');
        px(ctx, fx - 2, fy - 2, 3, 3, '#f0fdf4');
        // Golden special overclock node with rotating corona rays
        if (this.special) {
            const b = 0.5 + 0.5 * Math.sin(this.t * 10);
            const sx0 = this.special.x * this.cell + this.cell / 2, sy0 = 18 + this.special.y * this.cell + this.cell / 2;
            ctx.fillStyle = 'rgba(255,225,77,' + (0.28 + b * 0.34) + ')';
            ctx.beginPath(); ctx.arc(sx0, sy0, this.cell * 0.75, 0, Math.PI * 2); ctx.fill();
            ctx.save(); ctx.translate(sx0, sy0); ctx.rotate(-this.t * 3.5);
            ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.moveTo(0, -8); ctx.lineTo(0, 8);
            ctx.stroke();
            ctx.restore();
            px(ctx, sx0 - 4, sy0 - 4, 8, 8, '#ffe14d');
            px(ctx, sx0 - 2, sy0 - 2, 3, 3, '#ffffff');
        }
        // Sleek gradient-segmented cyber snake with directional head & flickering tongue
        const len = Math.max(1, this.snake.length);
        for (let i = len - 1; i >= 0; i--) {
            const s = this.snake[i];
            const ratio = i / len;
            const pad = i === 0 ? 0.5 : (1 + ratio * 2.2);
            const sx = s.x * this.cell + pad, sy = 18 + s.y * this.cell + pad;
            const sz = this.cell - pad * 2;
            const cx0 = s.x * this.cell + this.cell / 2, cy0 = 18 + s.y * this.cell + this.cell / 2;
            if (i === 0) {
                // Glow halo behind head
                ctx.fillStyle = 'rgba(0,243,255,0.28)';
                ctx.beginPath(); ctx.arc(cx0, cy0, this.cell * 0.65, 0, Math.PI * 2); ctx.fill();
                // Flickering neon tongue in movement direction
                if (Math.sin(this.t * 14) > 0.15) {
                    const tx = cx0 + this.dir.x * (this.cell * 0.62);
                    const ty = cy0 + this.dir.y * (this.cell * 0.62);
                    ctx.strokeStyle = '#ff00a0'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(tx, ty); ctx.stroke();
                }
                px(ctx, sx, sy, sz, sz, '#7df9ff');
                px(ctx, sx + 1, sy + 1, sz - 2, 2, '#ecfeff');
                // Directional visor eyes
                const ex1 = cx0 + (this.dir.x * 3) + (this.dir.y !== 0 ? -3.5 : 0);
                const ey1 = cy0 + (this.dir.y * 3) + (this.dir.x !== 0 ? -3.5 : 0);
                const ex2 = cx0 + (this.dir.x * 3) + (this.dir.y !== 0 ? 3.5 : 0);
                const ey2 = cy0 + (this.dir.y * 3) + (this.dir.x !== 0 ? 3.5 : 0);
                px(ctx, ex1 - 1.5, ey1 - 1.5, 3, 3, '#040a14');
                px(ctx, ex2 - 1.5, ey2 - 1.5, 3, 3, '#040a14');
                px(ctx, ex1 - 0.5, ey1 - 0.5, 1, 1, '#ffe14d');
                px(ctx, ex2 - 0.5, ey2 - 0.5, 1, 1, '#ffe14d');
            } else {
                const hue = 188 + Math.round(ratio * 42);
                const lit = Math.round(58 - ratio * 22);
                ctx.fillStyle = 'hsl(' + hue + ', 92%, ' + lit + '%)';
                ctx.fillRect(sx, sy, sz, sz);
                px(ctx, sx + 1, sy + 1, sz - 2, 1.5, 'rgba(255,255,255,0.34)');
                if (i % 2 === 0) px(ctx, cx0 - 1, cy0 - 1, 2, 2, 'rgba(125,249,255,0.55)');
            }
        }
        this.fx.draw(ctx);
        drawVignette(ctx);
        this.hudTop(ctx, 'LEN ' + this.snake.length + (this.special ? ' · ★' : ''));
    }
}

/* ============================================================
   5. CYBER PONG
   ============================================================ */
class CyberPong extends Game {
    constructor(diff) {
        super();
        this.id = 'pong'; this.music = 'pong';
        this.diff = diff || 1;
        this.target = 7; this.lives = 0;
        this.p = { y: H / 2, h: 54, x: 22 };
        this.c = { y: H / 2, h: 54, x: W - 22, vy: 0 };
        this.you = 0; this.cpu = 0; this.conceded = 0;
        this.serve(1); this.celebrate = 0;
    }
    serve(dir) {
        this.ball = { x: W / 2, y: H / 2, vx: dir * (178 + this.diff * 16), vy: (Math.random() * 2 - 1) * 110, r: 5 };
        this.rally = 0; this.wait = 0.9;
    }
    update(dt) {
        this.t += dt;
        if (this.celebrate > 0) { this.celebrate -= dt; this.fx.update(dt); if (this.celebrate <= 0 && this.over) return; }
        const p = this.p;
        if (Input.isDown('up'))   p.y -= 300 * dt;
        if (Input.isDown('down')) p.y += 300 * dt;
        p.y = Math.max(18 + p.h / 2, Math.min(H - p.h / 2, p.y));

        /* AI: reaction delay, capped speed and deliberate aim error - beatable */
        const cfg = [{ spd: 150, err: 34, lag: 0.26 }, { spd: 205, err: 20, lag: 0.17 }, { spd: 268, err: 10, lag: 0.09 }][this.diff];
        this.aiT = (this.aiT || 0) - dt;
        if (this.aiT <= 0) {
            this.aiT = cfg.lag;
            const pred = this.ball.y + this.ball.vy * cfg.lag + (Math.random() * 2 - 1) * cfg.err;
            this.aiTarget = pred;
        }
        const c = this.c;
        const d = (this.aiTarget === undefined ? H / 2 : this.aiTarget) - c.y;
        c.y += Math.max(-cfg.spd, Math.min(cfg.spd, d * 6)) * dt;
        c.y = Math.max(18 + c.h / 2, Math.min(H - c.h / 2, c.y));

        if (this.wait > 0) { this.wait -= dt; this.fx.update(dt); return; }
        const b = this.ball;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (!this.trail) this.trail = [];
        this.trail.push({ x: b.x, y: b.y });
        if (this.trail.length > 9) this.trail.shift();
        if (this.p.glow > 0) this.p.glow = Math.max(0, this.p.glow - dt);
        if (this.c.glow > 0) this.c.glow = Math.max(0, this.c.glow - dt);
        if (b.y < 18 + b.r) { b.y = 18 + b.r; b.vy = Math.abs(b.vy); Audio.sfx('wall'); this.fx.ring(b.x, b.y, 12, '#7df9ff', 0.22); }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy); Audio.sfx('wall'); this.fx.ring(b.x, b.y, 12, '#ff5fa2', 0.22); }

        const hit = (pad, dir) => {
            if (Math.abs(b.x - pad.x) < 6 + b.r && Math.abs(b.y - pad.y) < pad.h / 2 + b.r) {
                const rel = (b.y - pad.y) / (pad.h / 2);
                this.rally++;
                const sp = Math.min(430, Math.hypot(b.vx, b.vy) * 1.045 + 6);
                const ang = rel * 0.95;
                b.vx = dir * Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp;
                b.x = pad.x + dir * (6 + b.r + 1);
                pad.glow = 0.28;
                Audio.sfx('paddle');
                const hc = dir > 0 ? '#7df9ff' : '#ff5fa2';
                this.fx.burst(b.x, b.y, 10, hc, 130, 0.35);
                this.fx.ring(b.x, b.y, 20, hc, 0.28);
                return true;
            }
            return false;
        };
        if (b.vx < 0) hit(this.p, 1); else hit(this.c, -1);

        if (b.x < -10) {
            this.cpu++; this.conceded++; this.trail = []; Audio.sfx('hurt'); this.serve(1); this.shake(0.35);
            this.fx.ring(18, H / 2, 42, '#ff5fa2', 0.45);
            this.fx.popup(86, H / 2 - 12, 'CPU +1', '#ff5fa2', 0.8);
            if (this.cpu >= this.target) { this.over = true; this.won = false; Audio.sfx('gameover'); }
            else if (this.cpu === this.target - 1) Audio.sfx('alert');
        } else if (b.x > W + 10) {
            this.you++; const pts = 100 + this.rally * 10; this.score += pts; this.trail = []; Audio.sfx('coin'); this.serve(-1);
            this.fx.burst(W - 20, H / 2, 22, '#b4ff5a', 170, 0.6);
            this.fx.ring(W - 18, H / 2, 48, '#b4ff5a', 0.48);
            this.fx.popup(W - 90, H / 2 - 12, '+' + pts, '#b4ff5a', 0.85);
            this.celebrate = 0.5;
            if (this.you >= this.target) {
                this.over = true; this.won = true; Audio.sfx('victory');
                if (this.conceded === 0 && Store.unlock('perfect_pong')) this.achName = 'PERFECT MATCH';
            } else if (this.you === this.target - 1) Audio.sfx('alert');
        }
        this.fx.update(dt);
        if (this.flash > 0) this.flash -= dt;
    }
    draw(ctx) {
        // Neon air-hockey glass stadium court
        const bg = ctx.createLinearGradient(0, 0, W, 0);
        bg.addColorStop(0, '#03192b'); bg.addColorStop(0.5, '#060c1a'); bg.addColorStop(1, '#24061d');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Subtle ambient goal zone glows
        const glL = ctx.createRadialGradient(0, H / 2, 10, 0, H / 2, 140);
        glL.addColorStop(0, 'rgba(0,243,255,0.20)'); glL.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glL; ctx.fillRect(0, 0, W / 2, H);
        const glR = ctx.createRadialGradient(W, H / 2, 10, W, H / 2, 140);
        glR.addColorStop(0, 'rgba(255,0,160,0.20)'); glR.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glR; ctx.fillRect(W / 2, 0, W / 2, H);
        // Top and bottom glowing energy boundary rails
        px(ctx, 0, 17, W, 2, 'rgba(125,249,255,0.55)');
        px(ctx, 0, H - 2, W, 2, 'rgba(255,95,162,0.55)');
        // Pulsing center court ring & dashed divider
        const cp = 0.72 + 0.28 * Math.sin(this.t * 4);
        ctx.strokeStyle = 'rgba(125,249,255,' + (0.20 * cp) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,95,162,' + (0.14 * cp) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(W / 2, H / 2, 26, 0, Math.PI * 2); ctx.stroke();
        for (let y = 24; y < H - 4; y += 18) px(ctx, W / 2 - 1, y, 2, 10, 'rgba(125,249,255,0.38)');
        // Glowing contoured cyber paddles with impact flares
        const pg = this.p.glow || 0, cg = this.c.glow || 0;
        px(ctx, this.p.x - 7 - pg * 8, this.p.y - this.p.h / 2 - 3, 14 + pg * 16, this.p.h + 6, 'rgba(0,243,255,' + (0.20 + pg * 1.1) + ')');
        px(ctx, this.p.x - 4, this.p.y - this.p.h / 2, 8, this.p.h, pg > 0 ? '#ecfeff' : '#7df9ff');
        px(ctx, this.p.x - 2, this.p.y - this.p.h / 2 + 2, 3, this.p.h - 4, '#ecfeff');
        px(ctx, this.p.x - 4, this.p.y - this.p.h / 2, 8, 3, '#b4ff5a');
        px(ctx, this.p.x - 4, this.p.y + this.p.h / 2 - 3, 8, 3, '#b4ff5a');
        px(ctx, this.c.x - 7 - cg * 8, this.c.y - this.c.h / 2 - 3, 14 + cg * 16, this.c.h + 6, 'rgba(255,0,160,' + (0.20 + cg * 1.1) + ')');
        px(ctx, this.c.x - 4, this.c.y - this.c.h / 2, 8, this.c.h, cg > 0 ? '#fff1f7' : '#ff5fa2');
        px(ctx, this.c.x - 1, this.c.y - this.c.h / 2 + 2, 3, this.c.h - 4, '#fff1f7');
        px(ctx, this.c.x - 4, this.c.y - this.c.h / 2, 8, 3, '#ffe14d');
        px(ctx, this.c.x - 4, this.c.y + this.c.h / 2 - 3, 8, 3, '#ffe14d');
        // Speed-tinted comet trail + glowing plasma energy puck
        const b = this.ball;
        const spd = Math.hypot(b.vx, b.vy);
        const tc = spd > 330 ? '255,95,162' : (spd > 255 ? '255,225,77' : '125,249,255');
        if (this.trail && this.trail.length) {
            for (let i = 0; i < this.trail.length; i++) {
                const tp = this.trail[i], f = (i + 1) / this.trail.length;
                ctx.fillStyle = 'rgba(' + tc + ',' + (f * 0.34) + ')';
                ctx.beginPath(); ctx.arc(tp.x, tp.y, b.r * (0.4 + f * 0.55), 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + tc + ',0.30)'; ctx.fill();
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        this.fx.draw(ctx);
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,90,140,' + (this.flash * 0.36) + ')'; ctx.fillRect(0, 0, W, H); }
        drawVignette(ctx);
        const hg = ctx.createLinearGradient(0, 0, 0, 17);
        hg.addColorStop(0, 'rgba(10,16,34,0.95)'); hg.addColorStop(1, 'rgba(4,8,20,0.88)');
        ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 17);
        px(ctx, 0, 16, W, 1, 'rgba(0,243,255,0.45)');
        text(ctx, 'YOU ' + this.you, 8, 5, 7, '#7df9ff');
        text(ctx, ['EASY','NORMAL','HARD'][this.diff] + '  FIRST TO ' + this.target, W / 2, 5, 7, '#ffe14d', 'center');
        text(ctx, 'CPU ' + this.cpu, W - 8, 5, 7, '#ff5fa2', 'right');
        if (this.wait > 0 && !this.over) glowText(ctx, 'RALLY ' + this.rally, W / 2, H - 18, 8, '#7df9ff', 'center');
    }
}

/* ============================================================
   6. CIRCUIT MAZE
   ============================================================ */
class CircuitMaze extends Game {
    constructor() {
        super();
        this.id = 'maze'; this.music = 'maze';
        this.cell = 20; this.cols = 23; this.rows = 14;
        this.lives = 3; this.stage = 1; this.cleared = 0;
        this.build();
    }
    build() {
        const C = this.cols, R = this.rows;
        this.grid = [];
        for (let y = 0; y < R; y++) {
            const row = [];
            for (let x = 0; x < C; x++) {
                let wall = (x === 0 || y === 0 || x === C - 1 || y === R - 1);
                if (!wall && x % 2 === 0 && y % 2 === 0) wall = true;
                if (!wall && this.stage > 1 && (x * 3 + y * 5 + this.stage * 7) % 11 === 0) wall = true;
                row.push(wall ? 1 : 0);
            }
            this.grid.push(row);
        }
        this.grid[1][1] = 0; this.grid[1][2] = 0; this.grid[2][1] = 0;
        this.tokens = [];
        for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++)
            if (!this.grid[y][x] && (x + y) % 2 === 0 && !(x < 3 && y < 3)) this.tokens.push({ x, y });
        this.exit = { x: C - 2, y: R - 2 }; this.grid[R - 2][C - 2] = 0;
        this.player = { x: 1, y: 1, px: 1, py: 1, move: 0, inv: 0, power: 0 };
        this.foes = [];
        const n = Math.min(5, 1 + this.stage);
        const pats = ['chase', 'patrol', 'random', 'warden', 'chase'];
        for (let i = 0; i < n; i++) {
            const sx = C - 3 - (i % 3) * 4, sy = R - 3 - Math.floor(i / 3) * 4;
            this.foes.push({ x: Math.max(1, sx), y: Math.max(1, sy), px: sx, py: sy,
                             move: 0, pat: pats[i % pats.length], dir: { x: -1, y: 0 }, t: Math.random() * 2 });
        }
        this.pellet = null; this.pelletT = 8;
    }
    free(x, y) { return this.grid[y] && this.grid[y][x] === 0; }
    update(dt) {
        this.t += dt;
        const p = this.player;
        p.inv -= dt; p.power -= dt;
        p.move -= dt;
        if (p.move <= 0) {
            let dx = 0, dy = 0;
            if (Input.isDown('up')) dy = -1; else if (Input.isDown('down')) dy = 1;
            else if (Input.isDown('left')) dx = -1; else if (Input.isDown('right')) dx = 1;
            if ((dx || dy) && this.free(p.x + dx, p.y + dy)) {
                p.px = p.x; p.py = p.y; p.x += dx; p.y += dy; p.move = 0.11;
            }
        }
        for (let i = this.tokens.length - 1; i >= 0; i--) {
            if (this.tokens[i].x === p.x && this.tokens[i].y === p.y) {
                this.tokens.splice(i, 1); this.score += 15; Audio.sfx('blip');
                const tx0 = this.ox() + p.x * this.cell + 10, ty0 = this.oy() + p.y * this.cell + 10;
                this.fx.burst(tx0, ty0, 7, '#b4ff5a', 95, 0.32);
                this.fx.ring(tx0, ty0, 14, '#b4ff5a', 0.25);
            }
        }
        this.pelletT -= dt;
        if (this.pelletT <= 0 && !this.pellet && this.tokens.length) {
            this.pellet = this.tokens[Math.floor(Math.random() * this.tokens.length)];
        }
        if (this.pellet && this.pellet.x === p.x && this.pellet.y === p.y) {
            this.pellet = null; this.pelletT = 14; p.power = 6; this.score += 40; Audio.sfx('power');
            const tx0 = this.ox() + p.x * this.cell + 10, ty0 = this.oy() + p.y * this.cell + 10;
            this.fx.ring(tx0, ty0, 32, '#ffe14d', 0.45);
            this.fx.popup(tx0, ty0 - 8, 'SURGE!', '#ffe14d', 0.8);
        }
        for (const f of this.foes) {
            f.move -= dt; f.t -= dt;
            if (f.move > 0) continue;
            f.moveMax = p.power > 0 ? 0.26 : Math.max(0.1, 0.20 - this.stage * 0.012);
            f.move = f.moveMax;
            let best = null;
            const opts = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]
                .filter(d => this.free(f.x + d.x, f.y + d.y));
            if (!opts.length) continue;
            if (f.pat === 'chase' || (f.pat === 'warden' && Math.hypot(f.x - p.x, f.y - p.y) < 7)) {
                const sgn = p.power > 0 ? -1 : 1;
                opts.sort((a, b) => sgn * (Math.hypot(f.x + a.x - p.x, f.y + a.y - p.y) - Math.hypot(f.x + b.x - p.x, f.y + b.y - p.y)));
                best = opts[0];
            } else if (f.pat === 'patrol') {
                best = this.free(f.x + f.dir.x, f.y + f.dir.y) ? f.dir : opts[Math.floor(Math.random() * opts.length)];
            } else {
                if (f.t <= 0) { f.t = 0.6 + Math.random(); f.dir = opts[Math.floor(Math.random() * opts.length)]; }
                best = this.free(f.x + f.dir.x, f.y + f.dir.y) ? f.dir : opts[Math.floor(Math.random() * opts.length)];
            }
            f.dir = best; f.px = f.x; f.py = f.y; f.x += best.x; f.y += best.y;
            if (f.x === p.x && f.y === p.y) {
                if (p.power > 0) {
                    this.score += 80; Audio.sfx('special');
                    const fx0 = this.ox() + f.x * this.cell + 10, fy0 = this.oy() + f.y * this.cell + 10;
                    this.fx.burst(fx0, fy0, 16, '#7df9ff', 140, 0.45);
                    this.fx.ring(fx0, fy0, 26, '#7df9ff', 0.4);
                    this.fx.popup(fx0, fy0 - 8, '+80', '#ffe14d', 0.7);
                    f.x = this.cols - 2; f.y = this.rows - 2; f.px = f.x; f.py = f.y;
                }
                else if (p.inv <= 0) {
                    this.lives--; p.inv = 2; p.x = 1; p.y = 1; p.px = 1; p.py = 1; this.shake(0.4);
                    Audio.sfx('hurt'); Audio.sfx('alert');
                    if (this.lives <= 0) { this.over = true; Audio.sfx('gameover'); }
                }
            }
        }
        if (!this.tokens.length && p.x === this.exit.x && p.y === this.exit.y) {
            this.cleared++; this.stage++; this.level = this.stage;
            this.score += 250; Audio.sfx('level');
            if (this.cleared >= 3 && Store.unlock('maze_explorer')) this.achName = 'MAZE EXPLORER';
            if (this.stage > 4) { this.over = true; this.won = true; Audio.sfx('victory'); }
            else this.build();
        }
        this.fx.update(dt);
        if (this.flash > 0) this.flash -= dt;
    }
    ox() { return (W - this.cols * this.cell) / 2; }
    oy() { return 18; }
    draw(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#030814'); bg.addColorStop(1, '#060c1f');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const ox = this.ox(), oy = this.oy(), c = this.cell;
        // PCB substrate dots along navigable corridors
        for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
            if (!this.grid[y][x]) {
                px(ctx, ox + x * c + c / 2 - 1, oy + y * c + c / 2 - 1, 2, 2, 'rgba(56,189,248,0.12)');
            }
        }
        // Raised 3D circuit-board trace walls with neon rim bevels & solder pads
        for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
            if (this.grid[y][x]) {
                const wx = ox + x * c, wy = oy + y * c;
                px(ctx, wx + 1, wy + 2, c - 1, c - 1, 'rgba(0,0,0,0.45)');
                px(ctx, wx, wy, c - 1, c - 1, '#0a2238');
                px(ctx, wx + 1, wy + 1, c - 3, c - 3, '#153e5e');
                px(ctx, wx, wy, c - 1, 2, '#38bdf8');
                px(ctx, wx + 2, wy + c - 3, c - 5, 1, 'rgba(0,243,255,0.22)');
                if ((x + y) % 2 === 0) px(ctx, wx + c / 2 - 2, wy + c / 2 - 2, 3, 3, 'rgba(125,249,255,0.18)');
            }
        }
        // Rotating glowing lime diamond tokens
        const tp = 0.72 + 0.28 * Math.sin(this.t * 7);
        for (const t of this.tokens) {
            const tx = ox + t.x * c + c / 2, ty = oy + t.y * c + c / 2;
            ctx.fillStyle = 'rgba(180,255,90,' + (0.24 * tp) + ')';
            ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI * 2); ctx.fill();
            ctx.save(); ctx.translate(tx, ty); ctx.rotate(this.t * 2 + t.x + t.y);
            ctx.fillStyle = '#b4ff5a'; ctx.fillRect(-2.5, -2.5, 5, 5);
            ctx.fillStyle = '#f0fdf4'; ctx.fillRect(-1.5, -1.5, 2, 2);
            ctx.restore();
        }
        // Spinning solar power pellet
        if (this.pellet) {
            const b = 0.5 + 0.5 * Math.sin(this.t * 8);
            const px0 = ox + this.pellet.x * c + c / 2, py0 = oy + this.pellet.y * c + c / 2;
            ctx.fillStyle = 'rgba(255,225,77,' + (0.30 + b * 0.35) + ')';
            ctx.beginPath(); ctx.arc(px0, py0, 10, 0, Math.PI * 2); ctx.fill();
            ctx.save(); ctx.translate(px0, py0); ctx.rotate(this.t * 3.5);
            ctx.fillStyle = '#ffe14d'; ctx.fillRect(-4.5, -4.5, 9, 9);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, -2, 4, 4);
            ctx.restore();
        }
        // Concentric rotating holographic exit portal
        const ex = this.exit, exOpen = !this.tokens.length;
        const exX = ox + ex.x * c + c / 2, exY = oy + ex.y * c + c / 2;
        ctx.save(); ctx.translate(exX, exY);
        if (exOpen) {
            ctx.fillStyle = 'rgba(255,225,77,0.28)';
            ctx.beginPath(); ctx.arc(0, 0, c * 0.65, 0, Math.PI * 2); ctx.fill();
            ctx.rotate(this.t * 3.2);
            ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2;
            ctx.strokeRect(-7, -7, 14, 14);
            ctx.rotate(-this.t * 6.4);
            ctx.strokeStyle = '#b4ff5a'; ctx.lineWidth = 1.5;
            ctx.strokeRect(-4, -4, 8, 8);
        } else {
            ctx.strokeStyle = '#4b3b14'; ctx.lineWidth = 1.5;
            ctx.strokeRect(-6, -6, 12, 12);
            ctx.fillStyle = '#2d230c'; ctx.fillRect(-4, -4, 8, 8);
        }
        ctx.restore();

        // Smooth interpolated player cyber-runner
        const p = this.player;
        const pt = Math.max(0, Math.min(1, 1 - Math.max(0, p.move) / 0.11));
        const pDrawX = ox + (p.px + (p.x - p.px) * pt) * c + c / 2;
        const pDrawY = oy + (p.py + (p.y - p.py) * pt) * c + c / 2;
        if (!(p.inv > 0 && Math.floor(this.t * 12) % 2)) {
            const pxC = p.power > 0 ? '#ffe14d' : '#7df9ff';
            ctx.fillStyle = p.power > 0 ? 'rgba(255,225,77,0.34)' : 'rgba(0,243,255,0.28)';
            ctx.beginPath(); ctx.arc(pDrawX, pDrawY, c * 0.54, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = pxC;
            ctx.beginPath(); ctx.arc(pDrawX, pDrawY, c * 0.34, 0, Math.PI * 2); ctx.fill();
            px(ctx, pDrawX - 3, pDrawY - 2, 2.5, 2.5, '#04080f');
            px(ctx, pDrawX + 1, pDrawY - 2, 2.5, 2.5, '#04080f');
            px(ctx, pDrawX - 2.5, pDrawY - 2, 1, 1, '#fff');
            px(ctx, pDrawX + 1.5, pDrawY - 2, 1, 1, '#fff');
        }
        // Smooth interpolated hooded cyber-drone foes
        const FC = { chase: '#ff5fa2', patrol: '#ff9f4d', random: '#b07dff', warden: '#ff6b6b' };
        for (const f of this.foes) {
            const ft = Math.max(0, Math.min(1, 1 - Math.max(0, f.move) / Math.max(0.05, f.moveMax || 0.2)));
            const fx0 = ox + (f.px + (f.x - f.px) * ft) * c + c / 2;
            const fy0 = oy + (f.py + (f.y - f.py) * ft) * c + c / 2 + Math.sin(this.t * 8 + f.x) * 1.1;
            const col = p.power > 0 ? (Math.floor(this.t * 10) % 2 && p.power < 2 ? '#e0f2fe' : '#3b82f6') : (FC[f.pat] || '#ff5fa2');
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath(); ctx.ellipse(fx0, fy0 + 6, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(fx0, fy0 - 1, 6.5, Math.PI, 0); ctx.lineTo(fx0 + 6.5, fy0 + 5); ctx.lineTo(fx0 + 3, fy0 + 3); ctx.lineTo(fx0, fy0 + 5.5); ctx.lineTo(fx0 - 3, fy0 + 3); ctx.lineTo(fx0 - 6.5, fy0 + 5); ctx.closePath(); ctx.fill();
            px(ctx, fx0 - 4, fy0 - 3, 3, 3, '#04080f'); px(ctx, fx0 + 1, fy0 - 3, 3, 3, '#04080f');
            px(ctx, fx0 - 3, fy0 - 2, 1.5, 1.5, p.power > 0 ? '#ffe14d' : '#fff');
            px(ctx, fx0 + 2, fy0 - 2, 1.5, 1.5, p.power > 0 ? '#ffe14d' : '#fff');
        }
        this.fx.draw(ctx);
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,90,140,' + (this.flash * 0.45) + ')'; ctx.fillRect(0, 0, W, H); }
        drawVignette(ctx);
        this.hudTop(ctx, this.tokens.length ? 'TOKENS ' + this.tokens.length : 'EXIT OPEN!');
    }
}

A.games.snake = { cls: ByteSnake, title: 'BYTE SNAKE', icon: '●',
    desc: 'Eat data. Four boards. Rising speed.',
    diff: 'EASY', keys: '← ↑ ↓ → turn  ·  P pause' };
A.games.pong = { cls: CyberPong, title: 'CYBER PONG', icon: '▌',
    desc: 'First to seven. The AI can be beaten.',
    diff: 'EASY/NORM/HARD', keys: '↑ ↓ move paddle  ·  P pause', levels: true };
A.games.maze = { cls: CircuitMaze, title: 'CIRCUIT MAZE', icon: '⌗',
    desc: 'Collect tokens, reach the exit.',
    diff: 'HARD', keys: '← ↑ ↓ → move  ·  P pause' };

/* ============================================================
   8. CYBERBALL 2099  -  pinball

   A real table, not a decorative animation: the ball is simulated
   under gravity, the flippers are swept line segments the player
   controls, and bumpers, slingshots, ramps and the drain are all
   solved as circle-vs-segment / circle-vs-circle collisions.

   It registers like every other cabinet game, so the arcade's own
   score table, high-score persistence, restart, game-over screen and
   one-off BITZ reward all apply unchanged.
   ============================================================ */
class Cyberball extends Game {
    constructor() {
        super();
        this.id = 'pinball'; this.music = 'pinball';
        this.lives = 3;
        this.level = 1;
        this.LX = 150;
        this.RX = 322;
        this.laneX = 336;
        this.laneR = 350;
        this.TY = 26; this.BY = 308;
        this.LANE_TOP = 86;
        const cx = (this.LX + this.RX) / 2;
        this.cx = cx;

        this.plunger = 0;
        this.launched = false;
        this.tilt = 0;
        this.tiltCount = 0;
        this.combo = 0;
        this.mult = 1;
        this.locks = 0;                 // 0..2 -> 3 triggers MULTIBALL!
        this.multiball = false;
        this.ballSave = 0;              // seconds remaining of auto ball save
        this.spin = 0; this.spinVel = 0;
        this.abc = [false, false, false];
        this.prevFlip = [false, false];
        this.nudgeCooldown = 0;
        this.popups = [];
        this.dmd = { mode: 'idle', text: 'PRESS SPACE', sub: 'TO LAUNCH', t: 0, dur: 99, col: '#ff9f1c' };
        this.msg = 'HOLD SPACE TO PULL, RELEASE TO LAUNCH';
        this.msgT = 3;
        this.flashAlpha = 0;

        const FLEN = 44, REST = 0.50, TIP_GAP = 21;
        const reach = Math.cos(REST) * FLEN;
        const fy = 272;
        this.flip = [
            { x: cx - TIP_GAP / 2 - reach, y: fy, len: FLEN, rest: REST,
              up: -0.45, a: REST, dir: 1, k: 'left' },
            { x: cx + TIP_GAP / 2 + reach, y: fy, len: FLEN, rest: Math.PI - REST,
              up: Math.PI + 0.45, a: Math.PI - REST, dir: -1, k: 'right' }
        ];

        this.bumpers = [
            { x: cx - 26, y: 118, r: 14, lit: 0, pts: 150, col: '#00f3ff' },
            { x: cx + 26, y: 118, r: 14, lit: 0, pts: 150, col: '#ff00a0' },
            { x: cx,      y: 84,  r: 14, lit: 0, pts: 150, col: '#b4ff5a' }
        ];
        this.slings = [
            { x1: this.LX, y1: 214, x2: this.flip[0].x - 3, y2: 266, lit: 0 },
            { x1: this.RX, y1: 214, x2: this.flip[1].x + 3, y2: 266, lit: 0 }
        ];
        this.rails = [
            { x1: this.LX, y1: 120, x2: this.LX + 18, y2: 184 },
            { x1: this.RX, y1: 120, x2: this.RX - 18, y2: 184 }
        ];
        this.laneRail = { x1: this.laneR, y1: 92, x2: this.RX - 22, y2: this.TY + 6 };
        this.divider = { x1: this.RX, y1: this.LANE_TOP, x2: this.RX, y2: this.BY };

        this.targets = [
            { x: cx - 28, y: 170, w: 16, h: 8, hit: false },
            { x: cx,      y: 160, w: 16, h: 8, hit: false },
            { x: cx + 28, y: 170, w: 16, h: 8, hit: false }
        ];
        this.spinner = { x: this.LX + 14, y: 146, cd: 0 };
        this.jackpotZone = { x: cx, y: 198, r: 15, cd: 0 };
        this.resetBall();
    }

    makeBall(x, y, vx, vy) {
        return { x: x, y: y, vx: vx, vy: vy, r: 5.2, trail: [] };
    }

    resetBall() {
        this.balls = [this.makeBall(this.laneX, this.BY - 18, 0, 0)];
        this.ball = this.balls[0];
        this.launched = false;
        this.multiball = false;
        this.plunger = 0;
        this.combo = 0;
        this.ballSave = 0;
        this.triggerDmd('idle', 'HOLD SPACE', 'LAUNCH BALL', 4, '#ff9f1c');
    }

    triggerDmd(mode, txt, sub, dur, col) {
        this.dmd = { mode: mode, text: txt, sub: sub || '', t: 0, dur: dur || 1.6, col: col || '#ff9f1c' };
    }

    popup(x, y, txt, col) {
        this.popups.push({ x: x, y: y, txt: txt, col: col || '#ffe14d', life: 0.85, max: 0.85 });
    }

    say(m, secs) { this.msg = m; this.msgT = secs || 2; }

    awardLock(reason) {
        this.locks++;
        if (this.locks >= 3 && !this.multiball) {
            this.startMultiball();
        } else {
            this.triggerDmd('lock', 'LOCK ' + this.locks + '/3', reason, 2.0, '#00f3ff');
            this.say('BALL LOCK ' + this.locks + '/3 — ' + reason, 2.2);
        }
    }

    startMultiball() {
        this.multiball = true;
        this.locks = 0;
        this.ballSave = Math.max(this.ballSave, 9);
        this.flashAlpha = 0.65;
        this.score += 1500;
        this.popup(this.cx, 128, 'MULTIBALL!', '#ff00a0');
        this.triggerDmd('multiball', 'MULTIBALL!!', '3 BALLS LIVE', 3.4, '#ff00a0');
        this.say('★ 3-BALL MULTIBALL ACTIVATED! JACKPOT LIT +5000! ★', 3.5);
        Audio.sfx('power');
        this.shake(0.30);
        // Spawn 2 bonus balls launching fast out of upper shooter deflector!
        while (this.balls.length < 3) {
            const sp = 210 + Math.random() * 80;
            this.balls.push(this.makeBall(this.cx + (Math.random() - 0.5) * 28, 62, (Math.random() > 0.5 ? 1 : -1) * 145, sp * 0.45));
        }
    }

    update(dt) {
        this.t += dt;
        if (dt > 0.05) dt = 0.05;
        this.msgT = Math.max(0, this.msgT - dt);
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
        this.bumpers.forEach(b => { b.lit = Math.max(0, b.lit - dt * 3); });
        this.slings.forEach(s => { s.lit = Math.max(0, s.lit - dt * 4); });
        this.tilt = Math.max(0, this.tilt - dt);
        this.nudgeCooldown = Math.max(0, this.nudgeCooldown - dt);
        this.spinner.cd = Math.max(0, this.spinner.cd - dt);
        this.jackpotZone.cd = Math.max(0, this.jackpotZone.cd - dt);
        if (this.spinVel > 0) {
            this.spin += this.spinVel * dt;
            this.spinVel = Math.max(0, this.spinVel - dt * 14);
        }
        if (this.ballSave > 0) this.ballSave = Math.max(0, this.ballSave - dt);
        if (this.dmd.t < this.dmd.dur) {
            this.dmd.t += dt;
            if (this.dmd.t >= this.dmd.dur && this.launched) {
                this.dmd = { mode: this.multiball ? 'multiball' : 'live', text: this.multiball ? 'MULTIBALL!' : ('MULT x' + this.mult), sub: 'COMBO ' + this.combo, t: 0, dur: 99, col: this.multiball ? '#ff00a0' : '#ff9f1c' };
            }
        }
        for (let i = this.popups.length - 1; i >= 0; i--) {
            this.popups[i].y -= 28 * dt;
            this.popups[i].life -= dt;
            if (this.popups[i].life <= 0) this.popups.splice(i, 1);
        }

        // Flippers + Stern-style A-B-C Lane Change on rising edge!
        const lDown = Input.isDown('left'), rDown = Input.isDown('right');
        if (lDown && !this.prevFlip[0]) { const tmp = this.abc.shift(); this.abc.push(tmp); }
        if (rDown && !this.prevFlip[1]) { const tmp = this.abc.pop(); this.abc.unshift(tmp); }
        this.prevFlip = [lDown, rDown];
        this.flip.forEach(f => {
            const want = Input.isDown(f.k) ? f.up : f.rest;
            f.a += (want - f.a) * Math.min(1, dt * 22);
        });

        // Subtle Table Nudge with UP arrow!
        if (this.launched && Input.isDown('up') && this.nudgeCooldown <= 0 && this.tilt <= 0) {
            this.nudgeCooldown = 0.55;
            this.tiltCount++;
            this.shake(0.14);
            this.balls.forEach(b => { b.vx += (Math.random() - 0.5) * 90; b.vy -= 45; });
            if (this.tiltCount >= 4) {
                this.tilt = 2.0; this.tiltCount = 0;
                this.triggerDmd('tilt', 'TILT WARNING!', 'EASY THERE!', 1.8, '#ff3355');
            } else {
                this.triggerDmd('zap', 'NUDGE!', 'KEEP ROLLING', 0.9, '#facc15');
            }
        }

        // Plunger
        if (!this.launched) {
            const b0 = this.balls[0];
            if (Input.isDown('fire')) {
                this.plunger = Math.min(1, this.plunger + dt * 1.5);
            } else if (this.plunger > 0.04) {
                b0.vy = -(220 + this.plunger * 340);
                b0.vx = -6;
                this.launched = true;
                this.ballSave = 6.5;
                this.plunger = 0;
                Audio.sfx('boost');
                this.triggerDmd('launch', 'BALL LAUNCHED', 'SAVE ACTIVE 6s', 1.5, '#39ff14');
                this.say('BALL IN PLAY — BALL SAVE ACTIVE!', 1.5);
            }
            b0.x = this.laneX;
            b0.y = this.BY - 18 + this.plunger * 10;
            this.ball = b0;
            return;
        }

        // Integrate ALL active balls (supports Multiball!)
        const drainedIdx = [];
        for (let bi = 0; bi < this.balls.length; bi++) {
            const b = this.balls[bi];
            b.vy += 425 * dt;
            b.vx *= (1 - 0.16 * dt);
            b.vy *= (1 - 0.04 * dt);
            const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 4));
            for (let s = 0; s < steps; s++) this.stepBall(b, dt / steps);
            // Update glowing trail
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 7) b.trail.shift();

            // Rolled back down shooter lane
            if (b.x > this.RX && b.y > this.BY - 34 && Math.abs(b.vy) < 55 && this.balls.length === 1) {
                this.launched = false; this.plunger = 0;
                b.vx = 0; b.vy = 0;
                this.say('SHOOT AGAIN', 1.4);
                this.triggerDmd('idle', 'SHOOT AGAIN', 'HOLD SPACE', 1.8, '#00f3ff');
            }
            if (b.y - b.r > this.BY && b.x < this.RX) drainedIdx.push(bi);
        }

        // Ball-to-ball elastic collisions during Multiball!
        for (let i = 0; i < this.balls.length; i++) {
            for (let j = i + 1; j < this.balls.length; j++) {
                const a = this.balls[i], c = this.balls[j];
                const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
                if (d < a.r + c.r && d > 0.001) {
                    const nx = dx / d, ny = dy / d, ov = (a.r + c.r - d) * 0.5;
                    a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
                    const tvx = a.vx, tvy = a.vy;
                    a.vx = c.vx * 0.96; a.vy = c.vy * 0.96;
                    c.vx = tvx * 0.96; c.vy = tvy * 0.96;
                    Audio.sfx('blip');
                }
            }
        }

        // Handle drains (Ball Save / Multiball safe drain!)
        for (let di = drainedIdx.length - 1; di >= 0; di--) {
            const idx = drainedIdx[di];
            const lost = this.balls[idx];
            this.fx.burst(lost.x, this.BY, 16, '#ff5fa2', 120, 0.55);
            if (this.ballSave > 0) {
                lost.x = this.laneX; lost.y = this.BY - 22; lost.vx = -6; lost.vy = -440; lost.trail = [];
                this.triggerDmd('save', 'BALL SAVED!', 'SHOOT AGAIN', 1.8, '#39ff14');
                this.popup(this.cx, 250, 'SAVED!', '#39ff14');
                Audio.sfx('power');
                continue;
            }
            this.balls.splice(idx, 1);
            if (this.balls.length <= 1 && this.multiball) {
                this.multiball = false;
                this.triggerDmd('live', 'SINGLE BALL', 'KEEP GOING', 1.4, '#00f3ff');
            }
            if (this.balls.length === 0) {
                this.lives--;
                Audio.sfx('hurt');
                if (this.lives <= 0) {
                    this.over = true;
                    this.won = this.score >= 10000;
                    this.triggerDmd('over', 'GAME OVER', String(this.score), 5, '#ff3355');
                } else {
                    this.resetBall();
                    this.say('BALL ' + (4 - this.lives) + ' — HOLD SPACE', 2.2);
                }
            }
        }
        this.ball = this.balls[0] || this.ball;
    }

    stepBall(b, dt) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Outer walls & shooter lane
        if (b.x - b.r < this.LX) { b.x = this.LX + b.r; b.vx = Math.abs(b.vx) * 0.82; this.ping(); }
        if (b.x + b.r > this.laneR) { b.x = this.laneR - b.r; b.vx = -Math.abs(b.vx) * 0.82; this.ping(); }
        if (b.y - b.r < this.TY) { b.y = this.TY + b.r; b.vy = Math.abs(b.vy) * 0.82; this.ping(); }
        this.segBounceBall(b, this.divider, 0.55);
        this.segBounceBall(b, this.laneRail, 0.80);
        if (b.x > this.RX && b.y + b.r > this.BY) { b.y = this.BY - b.r; b.vy = -Math.abs(b.vy) * 0.25; }

        // Upper A-B-C rollover lanes!
        for (let ai = 0; ai < 3; ai++) {
            const lx = this.cx - 34 + ai * 34;
            if (Math.abs(b.x - lx) < 10 && Math.abs(b.y - 48) < 9 && !this.abc[ai]) {
                this.abc[ai] = true;
                const pts = 250 * this.mult;
                this.score += pts;
                this.popup(lx, 44, '+' + pts, '#00f3ff');
                Audio.sfx('blip');
                if (this.abc.every(Boolean)) {
                    this.mult = Math.min(5, this.mult + 1);
                    this.score += 1000 * this.mult;
                    this.abc = [false, false, false];
                    this.popup(this.cx, 54, this.mult + 'X MULT!', '#ffe14d');
                    this.triggerDmd('abc', 'A-B-C BONUS', 'MULT NOW x' + this.mult, 2.2, '#39ff14');
                    this.awardLock('A-B-C CLEAR');
                }
            }
        }

        // Left Spinner Gate
        if (this.spinner.cd <= 0 && Math.abs(b.x - this.spinner.x) < 12 && Math.abs(b.y - this.spinner.y) < 10) {
            this.spinner.cd = 0.14;
            this.spinVel = 22;
            const pts = 75 * this.mult;
            this.score += pts;
            this.popup(this.spinner.x + 12, this.spinner.y, '+' + pts, '#00f3ff');
            this.triggerDmd('spin', 'SPINNER!', '+' + pts + ' PTS', 0.9, '#00f3ff');
            Audio.sfx('blip');
        }

        // Center JACKPOT Target during Multiball!
        if (this.multiball && this.jackpotZone.cd <= 0) {
            const jdx = b.x - this.jackpotZone.x, jdy = b.y - this.jackpotZone.y;
            if (Math.hypot(jdx, jdy) < this.jackpotZone.r + b.r) {
                this.jackpotZone.cd = 1.6;
                this.score += 5000;
                this.flashAlpha = 0.6;
                this.popup(this.jackpotZone.x, this.jackpotZone.y - 8, 'JACKPOT +5000!', '#fde047');
                this.triggerDmd('jackpot', 'JACKPOT!!', '+5000 POINTS', 2.6, '#fde047');
                this.fx.burst(this.jackpotZone.x, this.jackpotZone.y, 24, '#fde047', 165, 0.7);
                Audio.sfx('power');
                this.shake(0.28);
            }
        }

        // Pop Bumpers
        this.bumpers.forEach(p => {
            const dx = b.x - p.x, dy = b.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d < p.r + b.r && d > 0.001) {
                const nx = dx / d, ny = dy / d;
                b.x = p.x + nx * (p.r + b.r); b.y = p.y + ny * (p.r + b.r);
                const sp = Math.max(155, Math.hypot(b.vx, b.vy));
                b.vx = nx * sp * 1.05; b.vy = ny * sp * 1.05;
                p.lit = 1; this.combo++;
                const pts = p.pts * Math.min(5, this.combo) * this.mult;
                this.score += pts;
                this.popup(p.x, p.y - 12, '+' + pts, p.col);
                if (!this.multiball) this.triggerDmd('bumper', 'BUMPER x' + this.combo, '+' + pts + ' PTS', 1.1, p.col);
                this.fx.burst(p.x, p.y, 12, p.col, 140, 0.42);
                Audio.sfx('blip');
                this.shake(0.12);
            }
        });

        // Slingshots & side deflector rails
        this.slings.forEach(sg => {
            const sp = Math.hypot(b.vx, b.vy);
            const hot = sp > 95;
            if (this.segBounceBall(b, sg, hot ? 1.15 : 0.30) && hot) {
                sg.lit = 1;
                const pts = 60 * this.mult;
                this.score += pts;
                this.popup((sg.x1 + sg.x2) / 2, (sg.y1 + sg.y2) / 2 - 8, '+' + pts, '#ff9f4d');
                if (!this.multiball) this.triggerDmd('zap', 'ZAP SLING!', '+' + pts + ' PTS', 0.85, '#ff9f4d');
                Audio.sfx('blip');
                const k = Math.hypot(b.vx, b.vy) || 1;
                b.vx += (b.vx / k) * 45; b.vy += (b.vy / k) * 45;
            }
        });
        this.rails.forEach(rl => { this.segBounceBall(b, rl, 0.85); });

        // Drop targets
        this.targets.forEach(tg => {
            if (tg.hit) return;
            if (b.x > tg.x - tg.w / 2 - b.r && b.x < tg.x + tg.w / 2 + b.r &&
                b.y > tg.y - tg.h / 2 - b.r && b.y < tg.y + tg.h / 2 + b.r) {
                tg.hit = true;
                b.vy = Math.abs(b.vy) * 0.9;
                const pts = 500 * this.mult;
                this.score += pts;
                this.popup(tg.x, tg.y - 8, '+' + pts, '#b4ff5a');
                this.triggerDmd('target', 'TARGET HIT!', '+' + pts + ' PTS', 1.1, '#b4ff5a');
                Audio.sfx('brick');
                this.fx.burst(tg.x, tg.y, 12, '#b4ff5a', 110, 0.4);
                if (this.targets.every(x => x.hit)) {
                    this.level++;
                    const bonus = 2500 * this.mult;
                    this.score += bonus;
                    this.targets.forEach(x => { x.hit = false; });
                    this.popup(this.cx, 152, 'BANK +' + bonus, '#fde047');
                    this.say('TARGET BANK CLEARED — +' + bonus, 2.4);
                    Audio.sfx('power');
                    this.awardLock('BANK CLEAR');
                }
            }
        });

        // Flippers
        this.flip.forEach(f => {
            const seg = { x1: f.x, y1: f.y, x2: f.x + Math.cos(f.a) * f.len, y2: f.y + Math.sin(f.a) * f.len };
            if (this.segBounceBall(b, seg, 1.0)) {
                const moving = Math.abs(f.a - f.rest) > 0.12 && Input.isDown(f.k);
                if (moving) {
                    const sp = Math.hypot(b.vx, b.vy);
                    b.vy = -Math.abs(b.vy) - 155;
                    b.vx += f.dir * 65;
                    b.vy -= Math.min(165, sp * 0.3);
                    Audio.sfx('paddle');
                } else {
                    Audio.sfx('blip');
                }
                this.combo = 0;
            }
        });
    }

    ping() { Audio.sfx('wall'); }

    segBounce(sg, restitution) { return this.segBounceBall(this.ball, sg, restitution); }

    segBounceBall(b, sg, restitution) {
        const ax = sg.x1, ay = sg.y1, bx = sg.x2, by = sg.y2;
        const dx = bx - ax, dy = by - ay;
        const L2 = dx * dx + dy * dy;
        if (L2 < 0.0001) return false;
        let t = ((b.x - ax) * dx + (b.y - ay) * dy) / L2;
        t = Math.max(0, Math.min(1, t));
        const px2 = ax + dx * t, py2 = ay + dy * t;
        let nx = b.x - px2, ny = b.y - py2;
        let d = Math.hypot(nx, ny);
        if (d > b.r) return false;
        if (d < 0.001) { nx = -dy; ny = dx; d = Math.hypot(nx, ny); }
        nx /= d; ny /= d;
        b.x = px2 + nx * b.r;
        b.y = py2 + ny * b.r;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
            b.vx -= (1 + restitution) * vn * nx;
            b.vy -= (1 + restitution) * vn * ny;
        }
        return true;
    }

    drawDmdScreen(ctx, now) {
        // Dedicated live animated DMD dot-matrix display screen inside the left cabinet panel!
        const dx = 14, dy = 60, dw = 118, dh = 54;
        px(ctx, dx, dy, dw, dh, '#110602');
        // Subtle LED dot-matrix pixel grid
        ctx.fillStyle = 'rgba(255,159,28,0.06)';
        for (let gy = dy + 3; gy < dy + dh - 2; gy += 4) {
            for (let gx = dx + 3; gx < dx + dw - 2; gx += 4) ctx.fillRect(gx, gy, 2, 2);
        }
        ctx.save();
        ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
        const m = this.dmd;
        const cx = dx + dw / 2, cy = dy + dh / 2;
        // Per-event animated DMD graphics!
        if (m.mode === 'bumper') {
            const r = ((now * 85) % 44) + 6;
            ctx.strokeStyle = m.col; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2); ctx.stroke();
        } else if (m.mode === 'multiball') {
            for (let i = 0; i < 3; i++) {
                const bx = cx + Math.cos(now * 6 + i * 2.1) * 34;
                const by = cy + Math.sin(now * 8 + i * 2.1) * 16;
                ctx.fillStyle = ['#00f3ff', '#ff00a0', '#ffe14d'][i];
                ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
            }
        } else if (m.mode === 'zap') {
            ctx.strokeStyle = '#ff9f4d'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(dx + 6, cy); ctx.lineTo(dx + 34, cy - 12); ctx.lineTo(dx + 62, cy + 12); ctx.lineTo(dx + 92, cy - 10); ctx.lineTo(dx + dw - 6, cy); ctx.stroke();
        } else if (m.mode === 'jackpot' || m.mode === 'target') {
            for (let a = 0; a < 8; a++) {
                const ang = (a / 8) * Math.PI * 2 + now * 4;
                ctx.strokeStyle = m.col; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * 8, cy + Math.sin(ang) * 8); ctx.lineTo(cx + Math.cos(ang) * 36, cy + Math.sin(ang) * 24); ctx.stroke();
            }
        }
        // Crisp glowing DMD headline & sub-line
        text(ctx, m.text, cx, dy + 22, 8, (Math.floor(now * 10) % 2 && m.mode === 'multiball') ? '#ffffff' : m.col, 'center');
        text(ctx, m.sub, cx, dy + 38, 6, '#fef3c7', 'center');
        ctx.restore();
        ctx.strokeStyle = this.multiball ? '#ff00a0' : '#fb923c';
        ctx.lineWidth = 2; ctx.strokeRect(dx, dy, dw, dh);
    }

    draw(ctx) {
        const LX = this.LX, RX = this.RX, TY = this.TY, BY = this.BY, laneR = this.laneR;
        const cx = this.cx;
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
        px(ctx, 0, 0, W, H, '#080416');

        // Framed cyber cabinet side panels with neon trim
        px(ctx, 8, 22, LX - 20, H - 34, '#110827');
        ctx.strokeStyle = this.multiball ? '#ffe14d' : '#ff00a0'; ctx.lineWidth = 2; ctx.strokeRect(8, 22, LX - 20, H - 34);
        ctx.strokeStyle = 'rgba(0,243,255,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(12, 26, LX - 28, H - 42);

        px(ctx, laneR + 14, 22, W - laneR - 22, H - 34, '#110827');
        ctx.strokeStyle = this.multiball ? '#ff00a0' : '#00f3ff'; ctx.lineWidth = 2; ctx.strokeRect(laneR + 14, 22, W - laneR - 22, H - 34);
        ctx.strokeStyle = 'rgba(255,0,160,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(laneR + 18, 26, W - laneR - 30, H - 42);

        // Playfield bed with radial spotlight & cyber grid
        const pfg = ctx.createLinearGradient(LX, TY, LX, BY);
        pfg.addColorStop(0, this.multiball ? '#2b063b' : '#1a0a3a');
        pfg.addColorStop(0.55, '#0f0828');
        pfg.addColorStop(1, '#090418');
        ctx.fillStyle = pfg; ctx.fillRect(LX, TY, laneR - LX, BY - TY + 6);
        ctx.strokeStyle = this.multiball ? 'rgba(255,0,160,0.16)' : 'rgba(0,243,255,0.10)'; ctx.lineWidth = 1;
        for (let gx2 = LX + 16; gx2 < RX; gx2 += 20) { ctx.beginPath(); ctx.moveTo(gx2, TY); ctx.lineTo(gx2, BY); ctx.stroke(); }
        for (let gy2 = TY + 16; gy2 < BY; gy2 += 20) { ctx.beginPath(); ctx.moveTo(LX, gy2); ctx.lineTo(RX, gy2); ctx.stroke(); }

        // Upper A-B-C rollover lanes
        ['A', 'B', 'C'].forEach((ltr, idx) => {
            const lx = cx - 34 + idx * 34;
            const lit = this.abc[idx];
            ctx.beginPath(); ctx.arc(lx, 48, 9, 0, Math.PI * 2);
            ctx.fillStyle = lit ? '#00f3ff' : 'rgba(0,243,255,0.14)'; ctx.fill();
            ctx.strokeStyle = lit ? '#ffffff' : '#7df9ff'; ctx.lineWidth = 1.5; ctx.stroke();
            text(ctx, ltr, lx, 51, 7, lit ? '#040814' : '#7df9ff', 'center');
            if (idx < 2) {
                ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(lx + 17, 38); ctx.lineTo(lx + 17, 58); ctx.stroke();
            }
        });

        // Left spinning spinner gate visual
        const spScale = Math.max(0.18, Math.abs(Math.cos(this.spin)));
        px(ctx, this.spinner.x - 9, this.spinner.y - 6 * spScale, 18, 12 * spScale, '#00f3ff');
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
        ctx.strokeRect(this.spinner.x - 9, this.spinner.y - 6 * spScale, 18, 12 * spScale);

        // Center Jackpot ring & multiplier diamonds (2X, 3X, 4X, 5X)
        const jpLit = this.multiball && (Math.floor(now * 8) % 2 === 0);
        ctx.beginPath(); ctx.arc(cx, 198, 18, 0, Math.PI * 2);
        ctx.fillStyle = jpLit ? 'rgba(253,224,71,0.38)' : 'rgba(125,249,255,0.08)'; ctx.fill();
        ctx.strokeStyle = this.multiball ? '#fde047' : 'rgba(255,0,160,0.40)'; ctx.lineWidth = 2; ctx.stroke();
        text(ctx, this.multiball ? 'JACKPOT' : ('x' + this.mult), cx, 201, this.multiball ? 6 : 8, this.multiball ? '#fde047' : '#7df9ff', 'center');

        ['2X', '3X', '4X', '5X'].forEach((lbl, idx) => {
            const dx = cx - 36 + idx * 24, dy = 232;
            const active = this.mult >= (idx + 2);
            ctx.beginPath(); ctx.moveTo(dx, dy - 8); ctx.lineTo(dx + 8, dy); ctx.lineTo(dx, dy + 8); ctx.lineTo(dx - 8, dy); ctx.closePath();
            ctx.fillStyle = active ? '#ffe14d' : 'rgba(255,225,77,0.10)'; ctx.fill();
            ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,225,77,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
            text(ctx, lbl, dx, dy + 2.5, 5, active ? '#080416' : '#ffe14d', 'center');
        });

        // Ball Save glowing shield insert between flippers!
        const saveBlink = this.ballSave > 0 && (this.ballSave > 2 || Math.floor(now * 10) % 2 === 0);
        ctx.beginPath(); ctx.arc(cx, 256, 8, 0, Math.PI * 2);
        ctx.fillStyle = saveBlink ? '#39ff14' : 'rgba(57,255,20,0.10)'; ctx.fill();
        ctx.strokeStyle = saveBlink ? '#ffffff' : 'rgba(57,255,20,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
        if (saveBlink) text(ctx, 'SAVE', cx, 258, 4.5, '#040814', 'center');

        // Animated shooter lane chevrons
        for (let ci = 0; ci < 5; ci++) {
            const cy = 264 - ci * 34;
            const lit = Math.floor(now * 6) % 5 === ci;
            ctx.strokeStyle = lit ? '#b4ff5a' : 'rgba(125,249,255,0.25)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(this.laneX - 6, cy + 5); ctx.lineTo(this.laneX, cy - 3); ctx.lineTo(this.laneX + 6, cy + 5); ctx.stroke();
        }

        // Outer neon cabinet walls & shooter lane divider
        px(ctx, LX - 6, TY - 6, 6, BY - TY + 12, '#3a2060');
        px(ctx, laneR, TY - 6, 6, BY - TY + 12, '#3a2060');
        px(ctx, LX - 6, TY - 6, laneR - LX + 12, 6, '#3a2060');
        px(ctx, LX - 6, TY - 2, laneR - LX + 12, 2, '#ff5fa2');
        px(ctx, LX - 1, TY, 2, BY - TY, '#00f3ff');
        px(ctx, laneR - 1, TY, 2, BY - TY, '#ff00a0');
        px(ctx, RX - 2, this.LANE_TOP, 4, BY - this.LANE_TOP + 6, '#4b2c7a');
        px(ctx, RX - 1, this.LANE_TOP, 2, BY - this.LANE_TOP + 4, '#7df9ff');

        // Chrome wireform rails & shooter roof
        ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 3.5;
        this.rails.forEach(r => { ctx.beginPath(); ctx.moveTo(r.x1, r.y1); ctx.lineTo(r.x2, r.y2); ctx.stroke(); });
        ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(this.laneRail.x1, this.laneRail.y1); ctx.lineTo(this.laneRail.x2, this.laneRail.y2); ctx.stroke();

        // Drop targets
        this.targets.forEach(t => {
            px(ctx, t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, t.hit ? '#222738' : '#b4ff5a');
            ctx.strokeStyle = t.hit ? '#3a4158' : '#ffffff'; ctx.lineWidth = 1;
            ctx.strokeRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h);
        });

        // Multi-tier pop bumpers
        this.bumpers.forEach(p => {
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 3 + p.lit * 5, 0, Math.PI * 2);
            ctx.fillStyle = p.lit > 0.25 ? '#ffffff' : p.col;
            ctx.globalAlpha = 0.24 + p.lit * 0.65; ctx.fill(); ctx.globalAlpha = 1;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = '#180c32'; ctx.fill();
            ctx.strokeStyle = p.lit > 0.35 ? '#ffffff' : p.col; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 5, 0, Math.PI * 2);
            ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.stroke();
            text(ctx, '150', p.x, p.y + 3, 6, p.lit > 0.3 ? '#ffe14d' : '#ffffff', 'center');
        });

        // Slingshots
        this.slings.forEach(s => {
            ctx.strokeStyle = s.lit > 0.2 ? '#ffffff' : '#ff9f4d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
            ctx.lineCap = 'butt';
        });

        // Flippers
        this.flip.forEach(f => {
            const ex = f.x + Math.cos(f.a) * f.len, ey = f.y + Math.sin(f.a) * f.len;
            ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(ex, ey); ctx.stroke();
            ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 7;
            ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(ex, ey); ctx.stroke();
            ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, Math.PI * 2); ctx.fillStyle = '#ff3b30'; ctx.fill();
            ctx.lineCap = 'butt';
        });

        // Spring plunger + tension gauge
        if (!this.launched) {
            const py = this.BY - 8 + this.plunger * 10;
            px(ctx, this.laneX - 5, py, 10, 14 - this.plunger * 8, '#b4ff5a');
            px(ctx, this.laneX - 2, py + 4, 4, 10, '#cbd5e1');
            const gh = Math.round(this.plunger * 46);
            px(ctx, laneR + 7, BY - 50, 4, 46, '#1e293b');
            px(ctx, laneR + 7, BY - 4 - gh, 4, gh, this.plunger > 0.7 ? '#ff00a0' : '#39ff14');
        }

        // ALL active pinballs with glowing motion trails!
        this.balls.forEach(b => {
            b.trail.forEach((tr, ti) => {
                ctx.beginPath(); ctx.arc(tr.x, tr.y, b.r * (0.3 + (ti / b.trail.length) * 0.55), 0, Math.PI * 2);
                ctx.fillStyle = this.multiball ? ('rgba(255,0,160,' + (ti * 0.05) + ')') : ('rgba(0,243,255,' + (ti * 0.045) + ')');
                ctx.fill();
            });
            const bg = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, b.r);
            bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#cbd5e1'); bg.addColorStop(1, '#475569');
            ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = bg; ctx.fill();
            ctx.strokeStyle = this.multiball ? '#ff00a0' : '#7df9ff'; ctx.lineWidth = 1; ctx.stroke();
        });

        // Floating score popups!
        this.popups.forEach(pp => {
            ctx.globalAlpha = Math.max(0, pp.life / pp.max);
            text(ctx, pp.txt, pp.x, pp.y, 7, pp.col, 'center');
        });
        ctx.globalAlpha = 1;

        this.fx.draw(ctx);
        if (this.flashAlpha > 0) {
            ctx.fillStyle = 'rgba(255,255,255,' + (this.flashAlpha * 0.25) + ')';
            ctx.fillRect(LX, TY, laneR - LX, BY - TY);
        }

        // Left cabinet scoreboard + LIVE ANIMATED DMD SCREEN!
        text(ctx, 'CYBERBALL', 18, 39, 8, '#ff5fa2');
        text(ctx, '2099', 100, 39, 8, '#7df9ff');
        this.drawDmdScreen(ctx, now);
        text(ctx, 'SCORE', 18, 128, 7, '#9fb4d4');
        px(ctx, 14, 136, LX - 32, 20, '#05020d');
        text(ctx, String(this.score).padStart(7, '0'), 18, 150, 8, '#ffe14d');
        text(ctx, 'BALLS', 18, 170, 7, '#9fb4d4');
        for (let bi = 0; bi < 3; bi++) {
            ctx.beginPath(); ctx.arc(26 + bi * 18, 185, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = bi < this.lives ? '#e2e8f0' : '#1e293b'; ctx.fill();
            ctx.strokeStyle = bi < this.lives ? '#00f3ff' : '#334155'; ctx.lineWidth = 1.5; ctx.stroke();
        }
        text(ctx, 'LOCK', 18, 206, 7, '#9fb4d4');
        for (let li = 0; li < 3; li++) {
            ctx.beginPath(); ctx.arc(26 + li * 18, 220, 5, 0, Math.PI * 2);
            ctx.fillStyle = (this.multiball || li < this.locks) ? '#ff00a0' : '#1e293b'; ctx.fill();
            ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 1.2; ctx.stroke();
        }
        text(ctx, 'MULT x' + this.mult, 18, 242, 7, '#39ff14');
        text(ctx, 'LVL ' + this.level, 82, 242, 7, '#7df9ff');

        // Right cabinet high score & control guide panel
        const rx = laneR + 22;
        text(ctx, 'HIGH SCORE', rx, 40, 7, '#9fb4d4');
        px(ctx, rx - 2, 48, W - laneR - 36, 20, '#05020d');
        text(ctx, String(Store.high('pinball') || 0).padStart(7, '0'), rx + 2, 62, 8, '#7df9ff');
        px(ctx, rx, 78, W - laneR - 42, 1, 'rgba(255,0,160,0.35)');
        text(ctx, 'CONTROLS', rx, 94, 7, '#ff5fa2');
        text(ctx, '←  L-FLIP', rx, 112, 7, '#ffe14d');
        text(ctx, '→  R-FLIP', rx, 126, 7, '#ffe14d');
        text(ctx, '↑  NUDGE', rx, 140, 7, '#00f3ff');
        text(ctx, 'SPACE PULL', rx, 156, 7, '#b4ff5a');
        px(ctx, rx, 174, W - laneR - 42, 1, 'rgba(0,243,255,0.28)');
        text(ctx, 'LOCK x3 =', rx, 192, 6, '#ff5fa2');
        text(ctx, 'MULTIBALL', rx, 206, 6, '#ffe14d');
        text(ctx, 'A-B-C +1X', rx, 222, 6, '#39ff14');
        text(ctx, 'FLIP SHIFT', rx, 236, 6, '#7df9ff');

        this.hudTop(ctx, 'CYBERBALL 2099');
        px(ctx, 0, H - 17, W, 17, '#120600');
        ctx.strokeStyle = this.multiball ? '#ff00a0' : '#fb923c'; ctx.lineWidth = 1.5; ctx.strokeRect(1, H - 16, W - 2, 15);
        const dmdMsg = this.msgT > 0 ? this.msg : (this.multiball ? '★ 3-BALL MULTIBALL! HIT CENTER FOR +5000 JACKPOT! ★' : '★ CYBERBALL 2099  ·  LOCK 3 FOR MULTIBALL  ·  ↑ NUDGE ★');
        text(ctx, dmdMsg, W / 2, H - 5, 8, this.multiball ? '#fde047' : '#ff9f1c', 'center');
    }
}

/* Pinball stays a cabinet game and stays registered, because the Cyberball
   machine in the room launches it by id - but it is deliberately NOT in the
   menu order below, so the only way to reach a pinball table on this site is
   to click the machine itself. `hidden` is the flag anything building a list
   of games must respect. */
A.games.pinball = { cls: Cyberball, title: 'CYBERBALL 2099', icon: '◉', hidden: true,
    desc: 'Neon pinball. Flip, bank the bumpers, clear the target bank.',
    diff: 'ARCADE', keys: '← → flippers · SPACE launch' };



/* ============================================================
   9. TABLE FOOSBALL  -  top-down, eleven a side

   A 2D foosball table drawn from above: green baize, centre circle,
   eight rods, twenty-two figures, two goal mouths, a scoreboard.

   The formation is the real one and it is the whole point:

       GK 1   DEF 2   MID 5   ATT 3   =  ELEVEN a side, 22 figures

   The rods interleave the way they do on a real table, so between
   you and the other goal there is always an opponent rod:

       P-GK  P-DEF  C-ATT  P-MID  C-MID  P-ATT  C-DEF  C-GK

   WHAT CAME ACROSS FROM THE 3D VERSION. The 3D table was thrown
   away but four of its fixes were real and are kept here, because
   every one of them was a bug that made the game unplayable:

     1. THE RODS ARE SUB-STEPPED WITH THE BALL. A kick swings at
        about 16 rad/s. While the rods advanced once per frame and
        the ball five times, the foot jumped most of a ball width
        between frames and a swing aimed at a stationary ball went
        straight through it. driveRods() is inside the sub-step loop.

     2. ONE REACH FOR DETECTION AND SEPARATION. They used to differ,
        which left the ball permanently inside the detection band:
        it re-collided every frame and was dribbled up the table
        instead of being struck and released.

     3. A FOOT CAN ONLY PUSH THE BALL AWAY FROM ITSELF. The moving
        paddle formula on its own let a foot swinging BACKWARDS fling
        the ball forwards, so the wind-up threw the ball off the man
        before the strike ever landed.

     4. NO ROD HOLDS A FRACTION OF THE BALL'S LINE. This is the one
        that broke the opponent. Rods used to sit at ball.y * 0.75 -
        permanently just INSIDE the ball - so every contact was
        off-centre outward and added lateral speed away from the
        middle. Four rods of it ratcheted the ball into the side
        walls and kept it there: in a measured 4.5 minutes the ball
        reached the goal line 29 times and not once arrived inside
        the mouth. The opponent could not score at all.
   ============================================================ */
/* local maths helpers - this IIFE has none of its own */
function clampN(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerpN(a, b, t) { return a + (b - a) * t; }

const FB = {
    X0: 34, X1: 446,            // playing field, in canvas pixels
    Y0: 32, Y1: 304,
    R: 5.2,                     // ball radius
    MAN_W: 4.6,                 // half width of a figure, along the table
    MAN_H: 5.7,                 /* half height of a figure, across the table.
                                   Scaled from the real table: wider figures
                                   block more, and with 22 of them a 20%
                                   error compounds into a ball that cannot
                                   cross the table at all. */
    GOAL_H: 42,                 // half height of the goal mouth
    FRICTION: 169,              // px/s^2
    WALL: 0.74,                 // restitution off a side wall
    MAN_E: 0.62,                // restitution off a figure
    MAXV: 1216,                 // px/s
    ROD_LEN: 27.7,              // how far a foot reaches when the rod turns
    FOOT_HH: 2.7,
    WIN: 5
};
FB.CX = (FB.X0 + FB.X1) / 2;
FB.CY = (FB.Y0 + FB.Y1) / 2;
FB.HW = (FB.X1 - FB.X0) / 2;
FB.HH = (FB.Y1 - FB.Y0) / 2;

/* Figure spacing along a rod, as a fraction of half the field height.
   These are the real spacings: the five-bar is evenly spread, the
   three-bar is wider than the two-bar. */
const ROD_MEN = {
    1: [0],
    2: [-0.360, 0.360],
    3: [-0.541, 0, 0.541],
    5: [-0.663, -0.332, 0, 0.332, 0.663]
};
/* u is the position along the table, -1 at the player's end wall to
   +1 at the opponent's. side P defends -x and attacks +x. */
const ROD_PLAN = [
    { u: -0.893, side: 'P', men: 1, role: 'GK'  },
    { u: -0.697, side: 'P', men: 2, role: 'DEF' },
    { u: -0.402, side: 'C', men: 3, role: 'ATT' },
    { u: -0.139, side: 'P', men: 5, role: 'MID' },
    { u:  0.139, side: 'C', men: 5, role: 'MID' },
    { u:  0.402, side: 'P', men: 3, role: 'ATT' },
    { u:  0.697, side: 'C', men: 2, role: 'DEF' },
    { u:  0.893, side: 'C', men: 1, role: 'GK'  }
];

class TableFoosball extends Game {
    constructor() {
        super();
        this.id = 'foos';
        this.music = 'pong';
        this.lives = 0;
        this.goalsFor = 0;
        this.goalsAgainst = 0;
        this.touches = 0;
        this.nudges = 0;
        this.bumps = 0;
        this.reserves = 0;
        this.restT = 0;
        this.rung = 0;
        this.selected = 0;
        this.manualT = 0;
        this.msg = '';
        this.msgT = 0;
        this.celebrate = 0;

        this.rods = ROD_PLAN.map((p, i) => {
            const offs = ROD_MEN[p.men].map(f => f * FB.HH);
            const span = Math.max.apply(null, offs.map(Math.abs)) + FB.MAN_H;
            /* a rod can only slide until its outermost figure meets the wall;
               the keeper is held near its own goal on top of that */
            let limit = FB.HH - span;
            if (p.role === 'GK') limit = Math.min(limit, FB.GOAL_H + 16);
            return {
                index: i, side: p.side, role: p.role,
                x: FB.CX + p.u * FB.HW,
                /* Where this rod rests when nobody is driving it. NOT the
                   centre: every idle rod parked on the centre line puts its
                   figures straight across the goal mouth, so the one lane
                   that matters was the one lane always blocked. Staggering
                   them opens shooting lanes and is also how a real table
                   looks between points - rods sit where they were left. */
                home: ((i % 3) - 1) * Math.max(6, limit) * 0.55,
                men: offs, slide: 0, limit: Math.max(6, limit),
                theta: 0, omega: 0, kickT: -1,
                dir: p.side === 'P' ? 1 : -1,     // the way this side attacks
                aiLag: 0, aiErr: 0
            };
        });
        this.playerRods = this.rods.filter(r => r.side === 'P');
        this.cpuRods = this.rods.filter(r => r.side === 'C');
        this.selected = this.playerRods[2].index;        // the five-bar

        this.ball = { x: FB.CX, y: FB.CY, vx: 0, vy: 0 };
        this.serve(Math.random() < 0.5 ? 1 : -1);
        this.bindPointer();
    }

    /* ---------------- pointer: mouse and touch on the table ----------------
       The shell's virtual pad already drives every game from a touchscreen.
       This is the direct version: drag anywhere on the table to slide the
       rod you are holding, tap to kick. It reads the canvas the shell owns
       and detaches again in destroy(), so nothing is left behind. */
    bindPointer() {
        const A = window.CyberArcade;
        const cv = A && A.Shell && A.Shell.canvas;
        if (!cv) return;
        this.canvas = cv;
        this.ptr = { active: false, y: 0, moved: 0 };
        const toY = (e) => {
            const r = cv.getBoundingClientRect();
            return ((e.clientY - r.top) / Math.max(1, r.height)) * H;
        };
        this._dn = (e) => {
            this.ptr.active = true; this.ptr.y = toY(e); this.ptr.moved = 0;
            if (cv.setPointerCapture && e.pointerId != null) {
                try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not captured */ }
            }
        };
        this._mv = (e) => {
            if (!this.ptr.active) return;
            const y = toY(e), dy = y - this.ptr.y;
            this.ptr.y = y; this.ptr.moved += Math.abs(dy);
            const rod = this.rods[this.selected];
            if (rod && rod.side === 'P') {
                rod.slide = clampN(rod.slide + dy, -rod.limit, rod.limit);
                this.manualT = 2.2;
            }
        };
        this._up = () => {
            if (!this.ptr.active) return;
            // a tap, not a drag, is a kick
            if (this.ptr.moved < 5) this.kick(this.rods[this.selected]);
            this.ptr.active = false;
        };
        cv.addEventListener('pointerdown', this._dn);
        cv.addEventListener('pointermove', this._mv);
        cv.addEventListener('pointerup', this._up);
        cv.addEventListener('pointercancel', this._up);
    }

    destroy() {
        const cv = this.canvas;
        if (cv) {
            cv.removeEventListener('pointerdown', this._dn);
            cv.removeEventListener('pointermove', this._mv);
            cv.removeEventListener('pointerup', this._up);
            cv.removeEventListener('pointercancel', this._up);
        }
        this.fx.clear();
    }

    /* ---------------- serve ---------------- */
    serve(dir) {
        const b = this.ball;
        b.x = FB.CX; b.y = FB.CY + (Math.random() - 0.5) * 40;
        const sp = 150 + Math.random() * 90;
        const ang = (Math.random() - 0.5) * 0.9;
        b.vx = Math.cos(ang) * sp * dir;
        b.vy = Math.sin(ang) * sp;
        this.restT = 0;
        this.rung = 0;
        this.lastRecovery = '';
    }

    flash2(s, t) { this.msg = s; this.msgT = t; }
}

/* ---------------- the rest of TableFoosball ---------------- */
Object.assign(TableFoosball.prototype, {

    /* ---------------- frame ---------------- */
    update(dt) {
        if (this.over) return;
        this.t += dt;
        if (this.msgT > 0) this.msgT -= dt;
        if (this.celebrate > 0) this.celebrate -= dt;
        if (this.manualT > 0) this.manualT -= dt;
        this.fx.update(dt);
        if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);

        this.playerControl(dt);
        this.cpuControl(dt);

        /* How fast each rod is sliding across the table this frame. A figure
           that is moving sideways when it strikes drags the ball sideways
           with it - that is how a real player angles a shot past a keeper,
           and without it every shot left the foot straight down its own lane
           where the keeper was already standing. */
        for (const r of this.rods) {
            r.slideV = dt > 0 ? (r.slide - (r.prevSlide == null ? r.slide : r.prevSlide)) / dt : 0;
            r.prevSlide = r.slide;
        }

        /* Five sub-steps, and the RODS ADVANCE WITH THE BALL. This is the
           fix that made a kick connect at all: a foot moving at 16 rad/s
           crosses most of a ball width in one 60Hz frame, so a rod held
           still for the whole frame while the ball moved five times could
           swing clean through a stationary ball. */
        const N = 5, h = dt / N;
        for (let i = 0; i < N; i++) {
            this.driveRods(h);
            this.moveBall(h);
            if (this.over) return;
        }
        this.settle(dt);
    },

    /* ---------------- the player ---------------- */
    playerControl(dt) {
        if (Input.hit('left')) this.cycle(-1);
        if (Input.hit('right')) this.cycle(1);

        /* Control follows play: you are holding the rod nearest the ball,
           unless you picked one yourself a moment ago. */
        if (this.manualT <= 0) {
            let best = this.selected, bd = Infinity;
            for (const r of this.playerRods) {
                const d = Math.abs(r.x - this.ball.x);
                if (d < bd) { bd = d; best = r.index; }
            }
            this.selected = best;
        }

        const rod = this.rods[this.selected];
        if (!rod || rod.side !== 'P') return;

        let ay = 0;
        if (Input.isDown('up')) ay -= 1;
        if (Input.isDown('down')) ay += 1;
        if (ay) rod.slide = clampN(rod.slide + ay * dt * 230, -rod.limit, rod.limit);
        if (Input.hit('fire')) this.kick(rod);

        /* You have two hands, not eight. The rods you are NOT holding are
           not being driven: they ease back to a neutral, centred line and
           hold it. They used to shadow the ball at ball.y * 0.75, which is
           bug 4 in the header - it parks every figure just inside the ball
           so every touch pushes it further out, and four rods of that pin
           the ball in the side netting where no goal can ever be scored. */
        for (const r of this.playerRods) {
            if (r.index === this.selected) continue;
            r.slide += clampN(r.home - r.slide, -dt * 120, dt * 120);
        }
    },

    cycle(d) {
        const list = this.playerRods;
        let at = list.findIndex(r => r.index === this.selected);
        if (at < 0) at = 0;
        at = (at + d + list.length) % list.length;
        this.selected = list[at].index;
        this.manualT = 2.6;
        Audio.sfx('blip');
    },

    /* ---------------- the opponent ----------------
       Four live rods, each responsible for a zone. Inside its zone it goes
       for the ball; outside it holds the ball's LINE - not a fraction of
       it, see bug 4. The lag and the aim error are what make it beatable,
       and they average out instead of biasing the ball one way. */
    cpuControl(dt) {
        const b = this.ball;
        /* TWO HANDS, like you. The opponent drives the rod nearest the ball
           and its keeper; the rest hold a neutral line and cannot swing.
           Driving all four at once is what made it unbeatable - it put 373
           kicks into three minutes and won 5-0, while a player working one
           rod managed a goal every seven minutes. */
        let active = this.cpuRods[0], bd = Infinity;
        for (const r of this.cpuRods) {
            const d = Math.abs(r.x - b.x);
            if (d < bd) { bd = d; active = r; }
        }
        for (const r of this.cpuRods) {
            const hands = (r === active || r.role === 'GK');
            if (!hands) {
                r.slide += clampN(r.home - r.slide, -dt * 120, dt * 120);
                continue;
            }
            r.aiLag -= dt;
            if (r.aiLag <= 0) {
                r.aiLag = 0.055 + Math.random() * 0.085;
                r.aiErr = (Math.random() - 0.5) * 12;
            }
            const dx = b.x - r.x;                     // >0: the ball is behind this rod
            const inZone = Math.abs(dx) < FB.HW * 0.27;
            const attacking = (r.role === 'ATT' || r.role === 'MID' || r.role === 'DEF');
            let want;
            if (inZone && attacking && Math.abs(b.y - FB.CY) > FB.GOAL_H * 0.72) {
                /* Wide. Squaring up and swinging just fires it down the
                   table at the side netting, which is what the old opponent
                   did every single time. Put the figure on the OUTSIDE of
                   the ball instead, so the off-centre contact carries it
                   back toward the middle: work it into the slot, then
                   shoot. It is the same mechanism the player gets. */
                const outward = (b.y > FB.CY) ? 1 : -1;
                want = (b.y - FB.CY) + outward * (FB.MAN_H + FB.R) * 0.95 + r.aiErr * 0.4;
            } else if (inZone) {
                want = (b.y - FB.CY) + b.vy * 0.085 + r.aiErr;   // lead it a little
            } else if (r.role === 'GK') {
                /* The keeper REACTS; it does not shadow. Tracking the ball's
                   line exactly makes the mouth unscorable: a competent player
                   needed thirteen minutes to reach five, and most matches
                   never finished at all. The lag is a real reaction time
                   (about an eighth of a second) rather than a handicap, so a
                   firm angled shot beats it and a slow one does not. */
                r.lagY = (r.lagY == null) ? b.y : r.lagY + (b.y - r.lagY) * Math.min(1, dt * 7.5);
                want = clampN(r.lagY - FB.CY, -FB.GOAL_H, FB.GOAL_H) + r.aiErr * 1.6;
            } else {
                want = (b.y - FB.CY) + r.aiErr;
            }
            want = clampN(want, -r.limit, r.limit);
            const speed = (r.role === 'GK' ? 300 : 298);
            r.slide += clampN(want - r.slide, -dt * speed, dt * speed);

            /* Swing when a figure is actually lined up on the ball and the
               ball is on the side the foot can reach. The old opponent slid
               about and never swung at all. */
            if (r.kickT < 0 && Math.abs(dx) < FB.HW * 0.14) {
                let lined = false;
                for (const m of r.men) {
                    if (Math.abs(b.y - (FB.CY + r.slide + m)) < FB.MAN_H + FB.R + 4) { lined = true; break; }
                }
                if (lined && dx * r.dir < FB.HW * 0.09) this.kick(r);
            }
        }
    },

    kick(rod) {
        if (!rod || rod.kickT >= 0) return;
        rod.kickT = 0;
        Audio.sfx('paddle');
    },

    /* ---------------- rod motion ---------------- */
    driveRods(dt) {
        for (const r of this.rods) {
            const prev = r.theta;
            if (r.kickT >= 0) {
                r.kickT += dt;
                /* lift back, swing through, settle - a real kick, so the
                   angular speed at contact is what sends the ball */
                const T1 = 0.075, T2 = 0.175, T3 = 0.33, d = r.dir;
                if (r.kickT < T1) r.theta = lerpN(0, -0.85 * d, r.kickT / T1);
                else if (r.kickT < T2) r.theta = lerpN(-0.85 * d, 0.72 * d, (r.kickT - T1) / (T2 - T1));
                else if (r.kickT < T3) r.theta = lerpN(0.72 * d, 0, (r.kickT - T2) / (T3 - T2));
                else { r.theta = 0; r.kickT = -1; }
            }
            r.omega = dt > 0 ? (r.theta - prev) / dt : 0;
        }
    },

    /* ---------------- ball ---------------- */
    moveBall(h) {
        const b = this.ball;
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 0) {
            const ns = Math.max(0, sp - FB.FRICTION * h);
            b.vx *= ns / sp; b.vy *= ns / sp;
        }
        b.x += b.vx * h;
        b.y += b.vy * h;

        // side walls
        const ly0 = FB.Y0 + FB.R, ly1 = FB.Y1 - FB.R;
        if (b.y < ly0) { b.y = ly0; b.vy = Math.abs(b.vy) * FB.WALL; }
        else if (b.y > ly1) { b.y = ly1; b.vy = -Math.abs(b.vy) * FB.WALL; }

        // ends: the goal mouth, or the end wall
        const lx0 = FB.X0 + FB.R, lx1 = FB.X1 - FB.R;
        const inMouth = Math.abs(b.y - FB.CY) < FB.GOAL_H - FB.R * 0.4;
        if (b.x > lx1) {
            if (inMouth) { this.goal(true); return; }
            b.x = lx1; b.vx = -Math.abs(b.vx) * FB.WALL;
        } else if (b.x < lx0) {
            if (inMouth) { this.goal(false); return; }
            b.x = lx0; b.vx = Math.abs(b.vx) * FB.WALL;
        }

        this.hitMen();
    },

    hitMen() {
        const b = this.ball;
        for (const r of this.rods) {
            /* How high this figure's foot has swung. The leg is ROD_LEN
               long, so the foot rises by ROD_LEN*(1-cos theta); once its
               underside clears the top of the ball the figure is genuinely
               out of the way and the ball runs underneath. Real geometry
               rather than a tuned angle. */
            const lift = FB.ROD_LEN * (1 - Math.cos(r.theta));
            if (lift - FB.FOOT_HH > FB.R * 2) continue;

            const footX = r.x + Math.sin(r.theta) * FB.ROD_LEN;
            /* ONE reach for both detection and separation. When they
               differed the ball sat permanently inside the detection band,
               re-collided every frame, and was carried up the table by the
               figure instead of being struck and let go. */
            const REACH = FB.MAN_W + FB.R;
            if (Math.abs(b.x - footX) >= REACH) continue;

            for (const m of r.men) {
                const manY = FB.CY + r.slide + m;
                if (Math.abs(b.y - manY) > FB.MAN_H + FB.R) continue;

                const sign = (b.x - footX) >= 0 ? 1 : -1;
                b.x = footX + sign * (REACH + 0.4);        // clear of the band, not merely to its edge

                /* One collision rule for every case. The foot is
                   effectively immovable, so in the foot's own frame the
                   ball reverses with restitution MAN_E:
                       v' = footV * (1 + e) - e * v
                   A still foot gives a plain rebound; a swinging foot
                   gives a strike that leaves FASTER than the foot, so the
                   ball separates under its own speed instead of being
                   dribbled along. */
                const footVx = r.omega * FB.ROD_LEN * Math.cos(r.theta);
                const closing = (b.vx - footVx) * sign < 0;
                const vNew = clampN(footVx * (1 + FB.MAN_E) - FB.MAN_E * b.vx, -FB.MAXV, FB.MAXV);
                /* A foot can only ever push the ball AWAY from itself.
                   Without this the paddle formula let a foot swinging
                   backwards fling the ball forwards, so the wind-up threw
                   the ball off the figure before the strike landed. */
                const pushesAway = (vNew - b.vx) * sign > 0;
                if (pushesAway && (closing || Math.abs(footVx) > 70)) {
                    b.vx = vNew;
                    /* Where the angles come from: off-centre contact, plus
                       the sideways speed of the figure itself. */
                    b.vy += (b.y - manY) * 3.2 + (r.slideV || 0) * 0.55
                            + (Math.random() - 0.5) * 48;
                    b.vy = clampN(b.vy, -FB.MAXV, FB.MAXV);
                    if (Math.abs(footVx) > 140) { this.touches++; Audio.sfx('wall'); }
                }
                this.restT = 0; this.rung = 0;
                return;
            }
        }
    },

    /* ---------------- never let the ball die ----------------
       A last-resort ladder, not a teleport: a nudge first, then a shove
       off the wall, and only if the table is still dead does it re-serve.
       The ball is never moved while it is actually in play. */
    settle(dt) {
        const b = this.ball;
        const sp = Math.hypot(b.vx, b.vy);
        /* The clock is cleared by a REAL touch - hitMen() and serve() do it -
           and by nothing else. It must not be cleared just because the ball
           is moving, because the rungs below are what moved it: a nudge lifts
           the ball over the threshold for a quarter of a second, that reset
           the clock, and the ladder could then never reach its higher rungs.
           A ball parked in a corner behind the last rod, where no figure can
           reach it, jittered there for the rest of the match - 199 nudges in
           three minutes, a median ball speed of zero, and not one bump or
           re-serve fired. */
        if (sp >= 17) return;                  // moving: hold the clock, don't clear it
        this.restT += dt;

        /* Each rung fires ONCE per dead episode. Without the latch the test
           above is true on every frame once the clock passes 0.9s, so the
           nudge fired 592 times in three minutes and random-walked the ball
           around the table instead of freeing it - and the higher rungs,
           which are the ones that actually work, never got a turn. */
        if (this.restT > 3.2 && this.rung < 3) {
            this.rung = 3;
            this.reserves++;
            this.lastRecovery = 're-serve';
            this.serve(Math.random() < 0.5 ? 1 : -1);
            this.flash2('BALL RE-SERVED', 1.4);
            Audio.sfx('alert');
            return;
        }
        if (this.restT > 1.8 && this.rung < 2) {
            this.rung = 2;
            // pinned against a wall or stranded behind a rod: shove it back
            // toward open table, away from whichever corner it died in
            this.bumps++;
            b.vy += ((b.y > FB.CY) ? -1 : 1) * 210;
            b.vx += ((b.x > FB.CX) ? -1 : 1) * 150;
            this.lastRecovery = 'table bump';
            return;
        }
        if (this.restT > 0.9 && this.rung < 1) {
            this.rung = 1;
            this.nudges++;
            b.vx += (Math.random() - 0.5) * 150;
            b.vy += (Math.random() - 0.5) * 150;
            this.lastRecovery = 'nudge';
        }
    },

    /* ---------------- goals ---------------- */
    goal(forPlayer) {
        if (forPlayer) {
            this.goalsFor++;
            this.score += 100;
            this.celebrate = 1.3;
            Audio.sfx('coin');
            this.flash2('GOAL!  ' + this.goalsFor + ' - ' + this.goalsAgainst, 1.8);
        } else {
            this.goalsAgainst++;
            Audio.sfx('hurt');
            this.shake(0.8);
            this.flash2('CONCEDED  ' + this.goalsFor + ' - ' + this.goalsAgainst, 1.8);
        }
        this.level = this.goalsFor + 1;
        this.fx.burst(this.ball.x, this.ball.y, 18,
                      forPlayer ? '#b4ff5a' : '#ff5fa2', 130, 0.6);
        if (this.goalsFor >= FB.WIN) {
            this.score += 150;
            this.won = true; this.over = true;
            return;
        }
        if (this.goalsAgainst >= FB.WIN) {
            this.won = false; this.over = true;
            return;
        }
        // the side that conceded gets the ball
        this.serve(forPlayer ? -1 : 1);
        for (const r of this.rods) { r.slide = 0; r.theta = 0; r.kickT = -1; }
    }
});

/* ---------------- drawing: a foosball table seen from above ---------------- */
Object.assign(TableFoosball.prototype, {

    draw(ctx) {
        px(ctx, 0, 0, W, H, '#070d16');
        this.drawField(ctx);
        this.drawGoals(ctx);
        this.drawRods(ctx);
        this.drawBall(ctx);
        this.fx.draw(ctx);
        if (this.flash > 0) {
            ctx.fillStyle = 'rgba(255,90,140,' + (this.flash * 0.45) + ')';
            ctx.fillRect(0, 0, W, H);
        }
        this.hud(ctx);
    },

    drawField(ctx) {
        // Beveled walnut cabinet frame + brushed steel corner plates around the baize pitch
        const fw = FB.X1 - FB.X0, fh = FB.Y1 - FB.Y0;
        px(ctx, FB.X0 - 10, FB.Y0 - 10, fw + 20, fh + 20, '#3a1e10');
        px(ctx, FB.X0 - 7, FB.Y0 - 7, fw + 14, fh + 14, '#542c17');
        // Rich mown tournament turf stripes with soft overhead spotlight vignette
        const pg = ctx.createRadialGradient(FB.CX, FB.CY, 18, FB.CX, FB.CY, fw * 0.62);
        pg.addColorStop(0, '#229648'); pg.addColorStop(0.68, '#177537'); pg.addColorStop(1, '#0e4c23');
        ctx.fillStyle = pg; ctx.fillRect(FB.X0, FB.Y0, fw, fh);
        for (let i = 0; i < 8; i++) {
            if (i % 2) continue;
            px(ctx, FB.X0 + i * fw / 8, FB.Y0, fw / 8, fh, 'rgba(255,255,255,0.055)');
        }
        // Crisp painted pitch markings + corner arcs
        ctx.strokeStyle = 'rgba(244,248,252,0.88)'; ctx.lineWidth = 2;
        ctx.strokeRect(FB.X0 + 1, FB.Y0 + 1, fw - 2, fh - 2);
        ctx.beginPath(); ctx.moveTo(FB.CX, FB.Y0 + 2); ctx.lineTo(FB.CX, FB.Y1 - 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(FB.CX, FB.CY, 42, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(FB.CX, FB.CY, 18, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(0,243,255,0.28)'; ctx.stroke();
        ctx.strokeStyle = 'rgba(244,248,252,0.88)';
        ctx.beginPath(); ctx.arc(FB.CX, FB.CY, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc'; ctx.fill();
        for (const s of [-1, 1]) {
            const d = 54, x = s < 0 ? FB.X0 + 1 : FB.X1 - 1 - d;
            ctx.strokeRect(x, FB.CY - FB.GOAL_H - 22, d, (FB.GOAL_H + 22) * 2);
            const gD = 22, gx = s < 0 ? FB.X0 + 1 : FB.X1 - 1 - gD;
            ctx.strokeRect(gx, FB.CY - FB.GOAL_H - 4, gD, (FB.GOAL_H + 4) * 2);
        }
    },

    drawGoals(ctx) {
        for (const s of [-1, 1]) {
            const x = s < 0 ? FB.X0 - 11 : FB.X1 + 1;
            px(ctx, x, FB.CY - FB.GOAL_H, 10, FB.GOAL_H * 2, '#07111d');
            ctx.strokeStyle = s < 0 ? '#7df9ff' : '#ff5fa2';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 0.5, FB.CY - FB.GOAL_H + 0.5, 9, FB.GOAL_H * 2 - 1);
            ctx.strokeStyle = 'rgba(215,231,242,0.34)'; ctx.lineWidth = 1;
            for (let i = 1; i < 7; i++) {
                const yy = FB.CY - FB.GOAL_H + i * (FB.GOAL_H * 2) / 7;
                ctx.beginPath(); ctx.moveTo(x + 1, yy); ctx.lineTo(x + 9, yy); ctx.stroke();
            }
            ctx.beginPath(); ctx.moveTo(x + 5, FB.CY - FB.GOAL_H + 1); ctx.lineTo(x + 5, FB.CY + FB.GOAL_H - 1); ctx.stroke();
        }
    },

    drawRods(ctx) {
        for (const r of this.rods) {
            const held = (r.index === this.selected && r.side === 'P');
            const footX = r.x + Math.sin(r.theta) * FB.ROD_LEN;
            // Subtle rod drop shadow + brushed cylindrical steel rod highlight + chrome wall bearings
            px(ctx, r.x + 1, FB.Y0 - 14, 2, (FB.Y1 - FB.Y0) + 28, 'rgba(0,0,0,0.32)');
            px(ctx, r.x - 1.5, FB.Y0 - 14, 3, (FB.Y1 - FB.Y0) + 28, held ? '#e2f4ff' : '#7b8fa3');
            px(ctx, r.x - 0.5, FB.Y0 - 14, 1, (FB.Y1 - FB.Y0) + 28, 'rgba(255,255,255,0.65)');
            px(ctx, r.x - 3, FB.Y0 - 4, 6, 4, '#cbd5e1'); px(ctx, r.x - 3, FB.Y1, 6, 4, '#cbd5e1');
            // Contoured ribbed pro handle
            const hy = r.side === 'P' ? FB.Y1 + 2 : FB.Y0 - 14;
            px(ctx, r.x - 4.5, hy, 9, 12, '#0f172a');
            px(ctx, r.x - 3.5, hy + 1, 7, 10, r.side === 'P' ? '#2bd6ff' : '#ff5fa2');
            px(ctx, r.x - 3.5, hy + 4, 7, 1.5, 'rgba(0,0,0,0.35)');
            px(ctx, r.x - 3.5, hy + 7.5, 7, 1.5, 'rgba(0,0,0,0.35)');

            if (held) {
                px(ctx, r.x - 7, FB.Y0 - 14, 14, (FB.Y1 - FB.Y0) + 28, 'rgba(45,214,255,0.12)');
            }
            for (const m of r.men) {
                const y = FB.CY + r.slide + m;
                this.drawMan(ctx, footX, y, r, held);
            }
        }
    },

    drawMan(ctx, x, y, r, held) {
        const body = r.side === 'P' ? '#2bd6ff' : '#ff5fa2';
        const dark = r.side === 'P' ? '#0b6f94' : '#9c2a5c';
        const w = FB.MAN_W * (0.55 + 0.45 * Math.cos(r.theta));
        // Soft drop shadow on turf
        px(ctx, x - w + 2, y - FB.MAN_H + 2, w * 2, FB.MAN_H * 2, 'rgba(0,0,0,0.28)');
        px(ctx, x - w, y - FB.MAN_H, w * 2, FB.MAN_H * 2, body);
        px(ctx, x - w, y - FB.MAN_H, w * 2, 3, dark);
        px(ctx, x - w, y + FB.MAN_H - 3, w * 2, 3, dark);
        px(ctx, x - w + 1, y - FB.MAN_H + 3, w * 2 - 2, 2, 'rgba(255,255,255,0.34)');
        // Sculpted kicking boot + collared head highlight
        px(ctx, x + r.dir * w, y - 2.5, Math.max(1.8, w * 0.85) * r.dir, 5, '#f8fafc');
        px(ctx, x - w * 0.40, y - 2.5, w * 0.80, 5, held ? '#ffe14d' : dark);
        px(ctx, x - w * 0.25, y - 1.5, w * 0.45, 2, held ? '#fef9c3' : 'rgba(255,255,255,0.35)');
    },

    drawBall(ctx) {
        const b = this.ball;
        ctx.beginPath(); ctx.arc(b.x + 1.2, b.y + 2.0, FB.R + 0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fill();
        const bg = ctx.createRadialGradient(b.x - 1.5, b.y - 1.5, 0.5, b.x, b.y, FB.R);
        bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.55, '#f1f5f9'); bg.addColorStop(1, '#94a3b8');
        ctx.beginPath(); ctx.arc(b.x, b.y, FB.R, 0, Math.PI * 2);
        ctx.fillStyle = bg; ctx.fill();
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1; ctx.stroke();
        px(ctx, b.x - 1, b.y - 1, 2, 2, '#0f172a');
    },

    hud(ctx) {
        px(ctx, 0, 0, W, 16, 'rgba(4,8,20,0.88)');
        text(ctx, 'YOU ' + this.goalsFor, 6, 4, 8, '#2bd6ff');
        text(ctx, '11 v 11  FIRST TO ' + FB.WIN, W / 2, 4, 8, '#ffe14d', 'center');
        text(ctx, this.goalsAgainst + ' CPU', W - 6, 4, 8, '#ff5fa2', 'right');

        // which rod you are holding, and the squad count that is the point of this table
        const rod = this.rods[this.selected];
        const label = rod ? (rod.role + ' x' + rod.men.length) : '-';
        px(ctx, 0, H - 14, W, 14, 'rgba(4,8,20,0.80)');
        text(ctx, 'HOLDING ' + label, 6, H - 11, 7, '#cfe9ff');
        text(ctx, '↑↓ slide  ←→ rod  SPACE kick  ·  drag / tap', W - 6, H - 11, 7, '#8fb6cf', 'right');

        if (this.msgT > 0) {
            const a = Math.min(1, this.msgT * 2);
            ctx.save(); ctx.globalAlpha = a;
            px(ctx, W / 2 - 92, FB.CY - 16, 184, 26, 'rgba(4,8,20,0.86)');
            glowText(ctx, this.msg, W / 2, FB.CY - 11, 12,
                     this.celebrate > 0 ? '#b4ff5a' : '#ffe14d', 'center');
            ctx.restore();
        }
    }
});

/* Foosball belongs to the table in the room, the way pinball belongs to the
   Cyberball cabinet: registered so the table can launch it by id, hidden so
   no menu lists it. Same 'foos' score id as before, so old results read back
   and the scoring is unchanged - 100 a goal, 150 for the win. */
A.games.foos = { cls: TableFoosball, title: 'TABLE FOOSBALL', icon: '⚽', hidden: true,
    desc: 'Eleven a side on a real table. First to five.',
    diff: 'ARCADE', keys: '↑ ↓ slide · ← → change rod · SPACE kick · drag or tap the table' };

})();

/* ============================================================
   ARCADE SHELL - menu, lifecycle, scores, audio, mobile pad
   ============================================================ */
(function () {
'use strict';
const A = window.CyberArcade;
const { px, text, glowText, mkStars, starfield, Particles, drawHorizonGrid, drawVignette } = A._helpers;
const W = A.W, H = A.H, Audio = A.Audio, Input = A.Input, Store = A.Store, Reward = A.Reward;



/* ------------------------------------------------------------------
   THE ARCADE MENU

   Only games that actually belong in an arcade cabinet are listed here.

   Six activities used to be in this list and are not any more, because
   each one now belongs to a single piece of physical equipment in the
   3D room and is launched only by clicking that equipment:

     pinball  ->  the Cyberball machine      (still a cabinet game,
                                              registered but hidden)
     racer    ->  the Cyber GP cockpit       (the original arcade racer,
                                              registered but hidden)
     pool     ->  the pool table             }  3D experiences in
     hoops    ->  the twin-hoop cabinet      }  attract3d.js, not
     darts    ->  the dartboard              }  cabinet games at all

   Nothing was deleted from the player's record: the score store keys are
   unchanged, so a high score set on any of them still reads back.
   ------------------------------------------------------------------ */
const ORDER = ['invaders', 'breaker', 'snake', 'pong', 'maze', 'classic', 'sorrycody'];

/* ============================================================
   ORB RUNNER  (integrated directly inside #cyber-arcade!)
   4-way Arrow/WASD, thumbstick, D-pad, or pointer-drag steering.
   ============================================================ */
class OrbRunner {
    constructor() {
        this.id = 'classic';
        this.music = 'classic';
        this.usesPointer = true;
        this.score = 0;
        this.lives = 3;
        this.maxLives = 3;
        this.level = 1;
        this.prevLevel = 1;
        this.over = false;
        this.won = false;
        this.t = 0;
        this._stepDt = 0;
        this.achName = null;
        this.fx = new Particles(240);
        this.stars = mkStars(72);
        this.flash = 0;
        this.combo = 0;
        this.comboT = 0;
        this.comboMaxT = 3.2;
        this.shield = 0;
        this.magnet = 0;
        this.inv = 0;
        this.dashT = 0;
        this.dashCd = 0;
        this.dashMaxCd = 1.5;
        this.dashDirX = 0;
        this.dashDirY = -1;
        this.spawnT = 0.22;
        this.waveIdx = 0;
        this.safeX = W / 2;
        this.grazes = 0;
        this.items = [];
        this.trail = [];
        this.badgeDone = false;
        this.px = W / 2;
        this.py = H - 62;
        this.vx = 0;
        this.vy = 0;
        this.dragActive = false;
        this.dragX = this.px;
        this.dragY = this.py;
        this._lastTapT = 0;
        this._lastTapX = 0;
        this._lastTapY = 0;
        this._bindPointer();
    }
    _bindPointer() {
        const sh = (typeof Shell !== 'undefined' && Shell) || A.Shell;
        const cv = sh && sh.canvas;
        if (!cv) return;
        this._cv = cv;
        const map = (e) => {
            const rc = cv.getBoundingClientRect();
            this.dragX = Math.max(20, Math.min(W - 20, ((e.clientX - rc.left) / Math.max(1, rc.width)) * W));
            this.dragY = Math.max(34, Math.min(H - 20, ((e.clientY - rc.top) / Math.max(1, rc.height)) * H));
        };
        this._pd = (e) => {
            const curSh = (typeof Shell !== 'undefined' && Shell) || A.Shell;
            if (!curSh || curSh.state !== 'PLAYING' || curSh.gameId !== 'classic') return;
            this.dragActive = true;
            map(e);
            const now = performance.now();
            if (now - this._lastTapT < 280 && Math.hypot(this.dragX - this._lastTapX, this.dragY - this._lastTapY) < 28) {
                this.triggerDash();
                this._lastTapT = 0;
            } else {
                this._lastTapT = now;
                this._lastTapX = this.dragX;
                this._lastTapY = this.dragY;
            }
            try { cv.setPointerCapture && cv.setPointerCapture(e.pointerId); } catch (_) {}
        };
        this._pm = (e) => {
            if (!this.dragActive) return;
            map(e);
        };
        this._pu = (e) => {
            this.dragActive = false;
            try { e && cv.releasePointerCapture && cv.releasePointerCapture(e.pointerId); } catch (_) {}
        };
        cv.addEventListener('pointerdown', this._pd);
        cv.addEventListener('pointermove', this._pm);
        cv.addEventListener('pointerup', this._pu);
        cv.addEventListener('pointercancel', this._pu);
    }
    destroy() {
        this.fx.clear();
        if (this._cv) {
            this._cv.removeEventListener('pointerdown', this._pd);
            this._cv.removeEventListener('pointermove', this._pm);
            this._cv.removeEventListener('pointerup', this._pu);
            this._cv.removeEventListener('pointercancel', this._pu);
            this._cv = null;
        }
    }
    critterIcon() {
        const id = (window.state && window.state.activeCritterId) || 'iggybyte';
        if (Array.isArray(window.CRITTER_DB)) {
            const found = window.CRITTER_DB.find((c) => c.id === id);
            if (found && found.icon) return found.icon;
        }
        const fallback = {
            iggybyte: '🐶', kodavolt: '🐺', gingerbyte: '🐱',
            grizzbit: '🐻', spikecipher: '🦔', marionbyte: '🐹'
        };
        return fallback[id] || '🐶';
    }
    multiplier() {
        if (this.combo >= 12) return 4;
        if (this.combo >= 7) return 3;
        if (this.combo >= 3) return 2;
        return 1;
    }
    triggerDash(mx, my) {
        if (this.dashCd > 0 || this.dashT > 0) return false;
        let dx = mx || 0, dy = my || 0;
        if (!dx && !dy) {
            if (this.dragActive) {
                const pdx = this.dragX - this.px, pdy = this.dragY - this.py;
                const pd = Math.hypot(pdx, pdy);
                if (pd > 4) { dx = pdx / pd; dy = pdy / pd; }
            }
            if (!dx && !dy) {
                const vd = Math.hypot(this.vx, this.vy);
                if (vd > 18) { dx = this.vx / vd; dy = this.vy / vd; }
                else { dx = 0; dy = -1; }
            }
        }
        this.dashDirX = dx;
        this.dashDirY = dy;
        this.dashT = 0.22;
        this.dashCd = this.dashMaxCd;
        this.inv = Math.max(this.inv, 0.26);
        this.fx.burst(this.px, this.py, 16, '#00f3ff', 190, 0.36);
        this.fx.ring(this.px, this.py, 30, '#ff5fa2', 0.30);
        Audio.sfx('boost');
        return true;
    }
    _pushItem(x, y, type, opts = {}) {
        const spdBase = 92 + (this.level - 1) * 14;
        const speed = opts.speed || (spdBase + Math.random() * 44);
        this.items.push({
            x: Math.max(22, Math.min(W - 22, x)),
            y,
            vx: opts.vx !== undefined ? opts.vx : (type === 'glitch' ? (Math.random() - 0.5) * 28 : 0),
            speed,
            type,
            phase: opts.phase !== undefined ? opts.phase : Math.random() * Math.PI * 2,
            sway: opts.sway !== undefined ? opts.sway : (type === 'glitch' ? 5 : (type === 'seeker' ? 3 : 2)),
            sz: type === 'glitch' ? 11 : (type === 'seeker' ? 10 : (type === 'bone' ? 11 : 10)),
            grazed: false
        });
    }
    _pickPowerType() {
        const r = Math.random();
        if (this.lives < this.maxLives && r < 0.28) return 'heart';
        if (this.shield <= 0 && r < 0.65) return 'shield';
        if (this.magnet <= 0) return 'magnet';
        return 'bone';
    }
    spawnWave() {
        this.waveIdx++;
        // Drift safe corridor cleanly across arena so no two waves lock edges
        const step = (Math.random() - 0.5) * 165;
        this.safeX = Math.max(66, Math.min(W - 66, this.safeX + step));
        const sx = this.safeX;
        const spd = 92 + (this.level - 1) * 14;
        const roll = this.waveIdx % 5;

        if (roll === 1) {
            // Curved ribbon of 3 Data Orbs + flanking Glitch opposite side
            const dir = sx > W / 2 ? -1 : 1;
            for (let k = 0; k < 3; k++) {
                this._pushItem(sx + dir * k * 24, -18 - k * 28, 'orb', { speed: spd + 12, vx: 0, sway: 1.5 });
            }
            const gx = sx > W / 2 ? Math.max(36, sx - 135 - Math.random() * 60) : Math.min(W - 36, sx + 135 + Math.random() * 60);
            this._pushItem(gx, -22, 'glitch', { speed: spd + 20 });
            if (Math.random() < 0.34) {
                this._pushItem(sx + dir * 56, -108, 'bone', { speed: spd + 14, vx: 0 });
            }
        } else if (roll === 2) {
            // Clean pass gate: two Glitches leaving a wide safe lane with prize inside
            const gapHalf = Math.max(48, 68 - (this.level - 1) * 3);
            const leftG = sx - gapHalf - 16;
            const rightG = sx + gapHalf + 16;
            if (leftG >= 24) this._pushItem(leftG, -20, 'glitch', { speed: spd + 16, vx: 0, sway: 2 });
            if (rightG <= W - 24) this._pushItem(rightG, -20, 'glitch', { speed: spd + 16, vx: 0, sway: 2 });
            this._pushItem(sx, -24, Math.random() < 0.38 ? 'bone' : 'orb', { speed: spd + 10, vx: 0 });
        } else if (roll === 3) {
            // Seeker Bug on Level 2+ OR Drifting Glitch + Golden Treat reward
            if (this.level >= 2) {
                const startX = sx > W / 2 ? 64 : W - 64;
                this._pushItem(startX, -20, 'seeker', { speed: spd + 24, vx: 0 });
            } else {
                this._pushItem(sx > W / 2 ? sx - 120 : sx + 120, -20, 'glitch', { speed: spd + 14 });
            }
            this._pushItem(sx, -26, 'orb', { speed: spd + 8, vx: 0 });
            this._pushItem(Math.max(36, Math.min(W - 36, sx + (Math.random() - 0.5) * 90)), -76, 'bone', { speed: spd + 18, vx: 0 });
        } else if (roll === 4) {
            // Alternating staggered obstacles + occasional utility pickup (Shield/Magnet/Heart)
            const utilX = Math.max(42, Math.min(W - 42, sx + (Math.random() - 0.5) * 55));
            const utilType = (this.waveIdx % 10 === 4 || this.lives < this.maxLives) ? this._pickPowerType() : 'bone';
            this._pushItem(utilX, -22, utilType, { speed: spd + 8, vx: 0 });
            const g1x = utilX > W / 2 ? 48 + Math.random() * 80 : W - 48 - Math.random() * 80;
            this._pushItem(g1x, -16, 'glitch', { speed: spd + 22 });
            if (this.level >= 3) {
                this._pushItem(sx, -64, 'glitch', { speed: spd + 28, vx: (Math.random() < 0.5 ? -1 : 1) * 44 });
            }
        } else {
            // Crisp diagonal sprint collectibles
            const dir = Math.random() < 0.5 ? 1 : -1;
            const start = dir > 0 ? 96 : W - 96;
            for (let k = 0; k < 4; k++) {
                this._pushItem(start + dir * k * 42, -16 - k * 24, k === 3 ? 'bone' : 'orb', { speed: spd + 18, vx: 0 });
            }
            if (this.level >= 2) {
                const hx = start + dir * -56;
                this._pushItem(Math.max(30, Math.min(W - 30, hx)), -30, 'glitch', { speed: spd + 14 });
            }
        }
    }
    update(dt) {
        if (this.over) return;
        this._stepDt = dt;
        this.t += dt;
        if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
        if (this.inv > 0) this.inv = Math.max(0, this.inv - dt);
        if (this.shield > 0) this.shield = Math.max(0, this.shield - dt);
        if (this.magnet > 0) this.magnet = Math.max(0, this.magnet - dt);
        if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt);
        if (this.dashT > 0) this.dashT = Math.max(0, this.dashT - dt);
        if (this.comboT > 0) {
            this.comboT -= dt;
            if (this.comboT <= 0) { this.combo = 0; this.comboT = 0; }
        }

        // 4-way Arrow / WASD / virtual thumbstick / D-pad movement
        let mx = (Input.isDown('right') ? 1 : 0) - (Input.isDown('left') ? 1 : 0);
        let my = (Input.isDown('down') ? 1 : 0) - (Input.isDown('up') ? 1 : 0);
        if (mx && my) { const inv = 0.7071; mx *= inv; my *= inv; }

        if (Input.hit('fire')) this.triggerDash(mx, my);

        let tvx = 0, tvy = 0;
        if (this.dashT > 0) {
            const dashSpd = 560;
            this.vx = this.dashDirX * dashSpd;
            this.vy = this.dashDirY * dashSpd;
            this.px += this.vx * dt;
            this.py += this.vy * dt;
        } else {
            if (mx || my) {
                this.dragActive = false;
                tvx = mx * 265;
                tvy = my * 240;
            } else if (this.dragActive) {
                const dx = this.dragX - this.px;
                const dy = this.dragY - this.py;
                const d = Math.hypot(dx, dy);
                if (d > 1.2) {
                    const spd = Math.min(340, d * 14);
                    tvx = (dx / d) * spd;
                    tvy = (dy / d) * spd;
                }
            }
            const blend = 1 - Math.exp(-18 * dt);
            this.vx += (tvx - this.vx) * blend;
            this.vy += (tvy - this.vy) * blend;
            this.px += this.vx * dt;
            this.py += this.vy * dt;
        }
        this.px = Math.max(20, Math.min(W - 20, this.px));
        this.py = Math.max(34, Math.min(H - 20, this.py));

        // Time-decayed trail particles (identical across 30/60/120Hz)
        this.trail.push({ x: this.px, y: this.py, life: 0.19, max: 0.19, dash: this.dashT > 0 });
        for (let i = this.trail.length - 1; i >= 0; i--) {
            this.trail[i].life -= dt;
            if (this.trail[i].life <= 0) this.trail.splice(i, 1);
        }

        // Smooth balanced level progression
        this.level = 1 + Math.floor(Math.sqrt(Math.max(0, this.score) / 140));
        if (this.level > this.prevLevel) {
            this.prevLevel = this.level;
            this.fx.popup(W / 2, 58, 'LEVEL ' + this.level + (this.level === 2 ? ' // SEEKERS!' : '!'), '#ffe14d', 1.15);
            this.fx.ring(this.px, this.py, 48, '#ffe14d', 0.45);
            Audio.sfx('level');
        }

        this.spawnT -= dt;
        if (this.spawnT <= 0) {
            this.spawnWave();
            this.spawnT = Math.max(0.46, 0.92 - (this.level - 1) * 0.065);
        }

        const isHazard = (t) => t === 'glitch' || t === 'seeker';
        for (let i = this.items.length - 1; i >= 0; i--) {
            const it = this.items[i];
            it.y += it.speed * dt;
            if (it.type === 'seeker' && it.y < 155) {
                // Softly home during upper drop, then commit trajectory for fair dodge
                const diff = this.px - it.x;
                const steer = Math.max(-72, Math.min(72, diff * 1.1));
                it.vx += (steer - it.vx) * Math.min(1, 3.2 * dt);
            }
            it.x += it.vx * dt;
            if (it.x < 18) { it.x = 18; it.vx = Math.abs(it.vx); }
            else if (it.x > W - 18) { it.x = W - 18; it.vx = -Math.abs(it.vx); }

            // Magnet vacuum attraction & subtle pickup assist on collectibles
            if (!isHazard(it.type)) {
                const dxp = this.px - it.x, dyp = this.py - it.y;
                const dp = Math.hypot(dxp, dyp);
                const pullR = this.magnet > 0 ? 130 : (this.dashT > 0 ? 78 : 34);
                const pullSpd = this.magnet > 0 ? 290 : (this.dashT > 0 ? 260 : 95);
                if (dp > 1 && dp < pullR) {
                    it.x += (dxp / dp) * pullSpd * dt;
                    it.y += (dyp / dp) * pullSpd * dt;
                }
            }

            const hitX = it.x + Math.sin(this.t * 4 + it.phase) * it.sway;
            const dist = Math.hypot(hitX - this.px, it.y - this.py);

            // Near-miss Graze bonus on Hazards
            if (isHazard(it.type) && !it.grazed && dist < 34 && dist >= 20 && this.inv <= 0 && it.y > this.py - 12) {
                it.grazed = true;
                this.grazes++;
                this.score += 8;
                this.comboT = Math.max(this.comboT, 2.4);
                this.fx.burst(hitX, it.y, 7, '#00f3ff', 95, 0.25);
                this.fx.popup(this.px, this.py - 22, '+8 GRAZE', '#7df9ff', 0.55);
                Audio.sfx('blip');
            }

            const hitRadius = isHazard(it.type) ? (this.shield > 0 ? 22 : 19) : (26 + (this.shield > 0 ? 3 : 0));
            if (dist < hitRadius) {
                if (isHazard(it.type)) {
                    if (this.inv > 0 || this.dashT > 0) {
                        // Safely phase through while dashing or blinking!
                        continue;
                    }
                    if (this.shield > 0) {
                        this.shield = 0;
                        this.inv = 0.90;
                        this.score += 25;
                        this.fx.burst(hitX, it.y, 24, '#7df9ff', 175, 0.50);
                        this.fx.ring(this.px, this.py, 38, '#7df9ff', 0.42);
                        this.fx.popup(this.px, this.py - 18, 'SHATTER +25!', '#7df9ff', 0.78);
                        Audio.sfx('shield');
                    } else {
                        this.lives--;
                        this.combo = 0;
                        this.comboT = 0;
                        this.inv = 1.4;
                        this.flash = 0.45;
                        this.fx.burst(this.px, this.py, 26, '#ff5fa2', 175, 0.6);
                        this.fx.ring(this.px, this.py, 38, '#ff5fa2', 0.42);
                        this.fx.popup(this.px, this.py - 16, it.type === 'seeker' ? 'SEEKER HIT!' : 'GLITCH!', '#ff5fa2', 0.75);
                        Audio.sfx('hurt');
                        if (this.lives <= 0) {
                            this.over = true;
                            Audio.sfx('gameover');
                        }
                    }
                    this.items.splice(i, 1);
                    continue;
                } else if (it.type === 'shield') {
                    this.shield = 10;
                    this.score += 30;
                    this.fx.burst(hitX, it.y, 16, '#7df9ff', 145, 0.45);
                    this.fx.ring(this.px, this.py, 34, '#7df9ff', 0.45);
                    this.fx.popup(hitX, it.y - 10, 'AEGIS +30', '#7df9ff', 0.85);
                    Audio.sfx('shield');
                } else if (it.type === 'magnet') {
                    this.magnet = 8.5;
                    this.score += 20;
                    this.fx.burst(hitX, it.y, 16, '#ff5fa2', 140, 0.45);
                    this.fx.ring(this.px, this.py, 36, '#ff5fa2', 0.45);
                    this.fx.popup(hitX, it.y - 10, 'MAGNET +20', '#ff5fa2', 0.85);
                    Audio.sfx('power');
                } else if (it.type === 'heart') {
                    this.lives = Math.min(this.maxLives, this.lives + 1);
                    this.score += 25;
                    this.fx.burst(hitX, it.y, 18, '#39ff14', 145, 0.45);
                    this.fx.ring(this.px, this.py, 32, '#39ff14', 0.45);
                    this.fx.popup(hitX, it.y - 10, '+1 LIFE!', '#39ff14', 0.90);
                    Audio.sfx('power');
                } else {
                    this.combo = Math.min(20, this.combo + 1);
                    this.comboT = this.comboMaxT;
                    const base = it.type === 'orb' ? 15 : 30;
                    const mult = this.multiplier();
                    const pts = base * mult;
                    this.score += pts;
                    const col = it.type === 'orb' ? '#00f3ff' : '#ffe14d';
                    this.fx.burst(hitX, it.y, it.type === 'bone' ? 14 : 10, col, 130, 0.4);
                    this.fx.ring(hitX, it.y, 22, col, 0.32);
                    this.fx.popup(hitX, it.y - 10, '+' + pts + (mult > 1 ? ' x' + mult : ''), col, 0.62);
                    Audio.sfx(it.type === 'bone' ? 'special' : 'coin');
                }
                this.items.splice(i, 1);
                continue;
            }
            if (it.y > H + 26) this.items.splice(i, 1);
        }

        if (!this.badgeDone && this.score >= 100) {
            this.badgeDone = true;
            const badgeArcade = document.getElementById('badgeArcade');
            if (badgeArcade) {
                badgeArcade.classList.remove('opacity-60');
                badgeArcade.classList.add('border-yellow-400');
            }
            if (Reward && Reward.give) Reward.give('orb_runner_100', 10);
            this.fx.popup(W / 2, 54, 'BADGE UNLOCKED!', '#ffe14d', 1.2);
        }
        this.fx.update(dt);
    }
    draw(ctx) {
        ctx.save();
        if (this.flash > 0) {
            ctx.translate((Math.random() - 0.5) * 6 * this.flash, (Math.random() - 0.5) * 4 * this.flash);
        }
        // Synthwave twilight sky & distant cyber horizon
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#040616');
        bg.addColorStop(0.45, '#0b0a28');
        bg.addColorStop(0.68, '#1e0b36');
        bg.addColorStop(1, '#080414');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const dtStar = this._stepDt;
        this._stepDt = 0;
        starfield(ctx, this.stars, dtStar, 26 + this.level * 5);

        // Glowing horizon synth sun orb
        const sunY = 122;
        const sunG = ctx.createRadialGradient(W / 2, sunY, 8, W / 2, sunY, 86);
        sunG.addColorStop(0, 'rgba(255,225,77,0.34)');
        sunG.addColorStop(0.45, 'rgba(255,0,160,0.22)');
        sunG.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sunG; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.beginPath(); ctx.arc(W / 2, sunY, 42, Math.PI, 0); ctx.fillStyle = 'rgba(255,95,162,0.25)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,225,77,0.40)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
        px(ctx, 0, sunY, W, 2, 'rgba(0,243,255,0.40)');
        drawHorizonGrid(ctx, this.t * (1.2 + this.level * 0.14), sunY, 'rgba(0,243,255,0.20)');

        // Active Magnet Field aura & tether lines
        if (this.magnet > 0) {
            const mr = 28 + Math.sin(this.t * 8) * 4;
            ctx.strokeStyle = 'rgba(255,95,162,0.38)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(this.px, this.py, mr, 0, Math.PI * 2); ctx.stroke();
        }

        // Time-smoothed motion & dash afterimage trail
        for (let i = 0; i < this.trail.length; i++) {
            const tp = this.trail[i], f = Math.max(0, tp.life / tp.max);
            ctx.fillStyle = tp.dash ? 'rgba(0,243,255,' + (f * 0.42) + ')'
                : (this.shield > 0 ? 'rgba(125,249,255,' + (f * 0.25) + ')' : 'rgba(255,0,160,' + (f * 0.18) + ')');
            ctx.beginPath(); ctx.arc(tp.x, tp.y, (tp.dash ? 13 : 9) * f + 3, 0, Math.PI * 2); ctx.fill();
        }

        // Falling Collectibles & Cyber Hazards
        for (const it of this.items) {
            const ix = it.x + Math.sin(this.t * 4 + it.phase) * it.sway;
            const iy = it.y;
            if (this.magnet > 0 && (it.type === 'orb' || it.type === 'bone') && Math.hypot(ix - this.px, iy - this.py) < 130) {
                ctx.strokeStyle = 'rgba(255,95,162,0.25)';
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.lineTo(ix, iy); ctx.stroke();
            }
            if (it.type === 'orb') {
                const og = ctx.createRadialGradient(ix, iy, 1, ix, iy, 14);
                og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, '#00f3ff'); og.addColorStop(1, 'rgba(0,243,255,0)');
                ctx.fillStyle = og; ctx.beginPath(); ctx.arc(ix, iy, 14, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(224,242,254,0.85)'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(ix, iy, 6.5, 0, Math.PI * 2); ctx.stroke();
                px(ctx, ix - 2, iy - 3, 3, 2, '#ffffff');
            } else if (it.type === 'bone') {
                ctx.save(); ctx.translate(ix, iy); ctx.rotate(Math.sin(this.t * 5 + it.phase) * 0.35);
                ctx.fillStyle = 'rgba(255,225,77,0.32)';
                ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffe14d';
                ctx.fillRect(-7, -3, 14, 6);
                [[-7, -3], [-7, 3], [7, -3], [7, 3]].forEach(([bx, by]) => {
                    ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
                });
                ctx.fillStyle = '#fffbeb'; ctx.fillRect(-5, -2, 10, 2);
                ctx.restore();
            } else if (it.type === 'shield') {
                ctx.save(); ctx.translate(ix, iy); ctx.rotate(this.t * 3);
                ctx.fillStyle = 'rgba(125,249,255,0.34)';
                ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#7df9ff'; ctx.lineWidth = 2;
                ctx.strokeRect(-7, -7, 14, 14);
                ctx.fillStyle = '#ecfeff'; ctx.fillRect(-3, -3, 6, 6);
                ctx.restore();
            } else if (it.type === 'magnet') {
                ctx.save(); ctx.translate(ix, iy); ctx.rotate(Math.sin(this.t * 4) * 0.25);
                ctx.fillStyle = 'rgba(255,95,162,0.32)';
                ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(0, -1, 6, Math.PI, 0, false); ctx.stroke();
                px(ctx, -7, -1, 3, 7, '#00f3ff'); px(ctx, 4, -1, 3, 7, '#00f3ff');
                ctx.restore();
            } else if (it.type === 'heart') {
                const p = 1 + Math.sin(this.t * 7) * 0.1;
                ctx.save(); ctx.translate(ix, iy); ctx.scale(p, p);
                ctx.fillStyle = 'rgba(57,255,20,0.28)';
                ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#39ff14';
                ctx.beginPath(); ctx.arc(-3.5, -2, 4, 0, Math.PI * 2); ctx.arc(3.5, -2, 4, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-7.2, -1); ctx.lineTo(0, 7); ctx.lineTo(7.2, -1); ctx.closePath(); ctx.fill();
                ctx.restore();
            } else if (it.type === 'seeker') {
                // Telegraphing neon magenta Seeker drone
                ctx.save(); ctx.translate(ix, iy);
                ctx.fillStyle = 'rgba(255,0,160,0.30)';
                ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
                ctx.rotate(this.t * 5);
                ctx.fillStyle = '#ff00a0';
                ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(9, 0); ctx.lineTo(0, 10); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ffe14d'; ctx.fillRect(-3, -3, 6, 6);
                ctx.restore();
            } else {
                // Spiky animated Malware Glitch drone
                const jx = (Math.sin(this.t * 32 + it.phase) > 0.65) ? 2 : 0;
                ctx.fillStyle = 'rgba(255,0,85,0.26)';
                ctx.beginPath(); ctx.arc(ix, iy, 15, 0, Math.PI * 2); ctx.fill();
                px(ctx, ix - 9 + jx, iy - 7, 18, 12, '#be123c');
                px(ctx, ix - 8, iy - 8, 16, 11, '#ff2e63');
                px(ctx, ix - 11, iy - 3, 3, 5, '#ff00a0'); px(ctx, ix + 8, iy - 3, 3, 5, '#ff00a0');
                px(ctx, ix - 7, iy + 3, 3, 4, '#ff2e63'); px(ctx, ix - 1, iy + 3, 2, 5, '#ff2e63'); px(ctx, ix + 4, iy + 3, 3, 4, '#ff2e63');
                px(ctx, ix - 5, iy - 4, 3, 3, '#090214'); px(ctx, ix + 2, iy - 4, 3, 3, '#090214');
                px(ctx, ix - 4, iy - 3, 1.5, 1.5, '#ffe14d'); px(ctx, ix + 3, iy - 3, 1.5, 1.5, '#ffe14d');
            }
        }

        // Player Cyber-Critter inside glowing orb shield + Dash ready ring
        if (!(this.inv > 0 && this.dashT <= 0 && Math.floor(this.t * 14) % 2)) {
            const rCore = this.shield > 0 ? 20 : 16;
            const auraC = this.dashT > 0 ? 'rgba(0,243,255,0.48)' : (this.shield > 0 ? 'rgba(125,249,255,0.36)' : 'rgba(0,243,255,0.20)');
            ctx.fillStyle = auraC;
            ctx.beginPath(); ctx.arc(this.px, this.py, rCore + 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(6,12,28,0.92)';
            ctx.beginPath(); ctx.arc(this.px, this.py, rCore, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = this.dashT > 0 ? '#ffe14d' : (this.shield > 0 ? '#7df9ff' : '#00f3ff');
            ctx.lineWidth = this.shield > 0 || this.dashT > 0 ? 2.5 : 1.8;
            ctx.beginPath(); ctx.arc(this.px, this.py, rCore + 1, 0, Math.PI * 2); ctx.stroke();
            if (this.dashCd > 0) {
                const pct = 1 - Math.min(1, this.dashCd / this.dashMaxCd);
                ctx.strokeStyle = 'rgba(255,225,77,0.65)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(this.px, this.py, rCore + 4, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
                ctx.stroke();
            }
            ctx.save();
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#ffffff';
            ctx.font = '20px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.critterIcon(), this.px, this.py + 1);
            ctx.restore();
        }
        this.fx.draw(ctx);
        ctx.restore();
        if (this.flash > 0) {
            ctx.fillStyle = 'rgba(255,0,85,' + (this.flash * 0.42) + ')';
            ctx.fillRect(0, 0, W, H);
        }
        drawVignette(ctx);

        // Crisp unclipped neon top HUD bar
        const g = ctx.createLinearGradient(0, 0, 0, 19);
        g.addColorStop(0, 'rgba(8,14,32,0.96)'); g.addColorStop(1, 'rgba(4,8,20,0.88)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, 19);
        px(ctx, 0, 18, W, 1, 'rgba(0,243,255,0.45)');
        const mult = this.multiplier();
        text(ctx, 'SCORE ' + this.score + (mult > 1 ? ' x' + mult : ''), 7, 5, 7, mult >= 3 ? '#ffe14d' : '#7df9ff');
        if (this.comboT > 0) {
            const cw = Math.round(42 * Math.max(0, Math.min(1, this.comboT / this.comboMaxT)));
            px(ctx, 118, 7, 42, 4, 'rgba(255,255,255,0.12)');
            px(ctx, 118, 7, cw, 4, '#ffe14d');
        }
        let midTxt = 'DASH READY';
        let midCol = '#39ff14';
        if (this.shield > 0) { midTxt = 'AEGIS ' + Math.ceil(this.shield) + 'S'; midCol = '#7df9ff'; }
        else if (this.magnet > 0) { midTxt = 'MAGNET ' + Math.ceil(this.magnet) + 'S'; midCol = '#ff5fa2'; }
        else if (this.dashCd > 0) { midTxt = 'DASH ' + Math.round((1 - this.dashCd / this.dashMaxCd) * 100) + '%'; midCol = '#93c5fd'; }
        text(ctx, midTxt, W / 2, 5, 7, midCol, 'center');
        text(ctx, 'LV' + this.level + '  ' + '♥'.repeat(Math.max(0, this.lives)), W - 7, 5, 7, '#ff5fa2', 'right');
    }
}

A.games.classic = { cls: OrbRunner, title: 'ORB RUNNER', icon: '\u25CE',
    desc: 'Catch Data Orbs & Treats, Dash (SPACE) past Glitches!',
    diff: 'CLASSIC', keys: '← ↑ ↓ → / WASD / drag  ·  SPACE dash  ·  P pause' };

const Shell = {
    open: false, root: null, canvas: null, ctx: null,
    raf: null, last: 0, state: 'MENU', sel: 0, game: null, gameId: null,
    diff: 1, stars: mkStars(70), t: 0, toast: null, toastT: 0, scan: true,
    menuScroll: 0,

    /* ---------- DOM ---------- */
    build() {
        if (this.root) return;
        const r = document.createElement('div');
        r.id = 'cyber-arcade';
        r.innerHTML =
          '<div class="ca-frame">' +
            '<div class="ca-bar">' +
              '<span class="ca-logo"><img class="ca-paw" src="/images/cyber-paw-logo.png" alt="CyberCritters Paw"><span class="ca-logo-txt">CYBERCRITTERS ARCADE</span></span>' +
              '<div class="ca-aud">' +
                '<button class="ca-ab" data-a="mute" title="Mute">♪</button>' +
                '<label>MUS<input type="range" min="0" max="100" data-a="music"></label>' +
                '<label>SFX<input type="range" min="0" max="100" data-a="sfx"></label>' +
                '<button class="ca-ab" data-a="scan" title="Scanlines">▤</button>' +
                '<button class="ca-ab ca-x" data-a="close">✕</button>' +
              '</div>' +
            '</div>' +
            '<div class="ca-foos-bar">' +
              '<div class="ca-fb-side ca-fb-you"><span>YOU</span><b class="caf-you">0</b></div>' +
              '<div class="ca-fb-mid">' +
                '<div class="ca-fb-title">⚽ 11-A-SIDE FOOSBALL · FIRST TO 5</div>' +
                '<div class="ca-fb-rods">' +
                  '<button type="button" class="caf-rod" data-rod="0">GK×1</button>' +
                  '<button type="button" class="caf-rod" data-rod="1">DEF×2</button>' +
                  '<button type="button" class="caf-rod" data-rod="2">MID×5</button>' +
                  '<button type="button" class="caf-rod" data-rod="3">ATT×3</button>' +
                '</div>' +
              '</div>' +
              '<div class="ca-fb-side ca-fb-cpu"><b class="caf-cpu">0</b><span>CPU</span></div>' +
            '</div>' +
            '<div class="ca-racer-bar">' +
              '<div class="ca-rc-cell"><small>SPEED</small><b class="car-spd">000</b><em>MPH</em></div>' +
              '<div class="ca-rc-cell ca-rc-lap"><small>LAP</small><b class="car-lap">1/3</b></div>' +
              '<div class="ca-rc-cell ca-rc-pos"><small>POS</small><b class="car-pos">P8</b></div>' +
              '<div class="ca-rc-cell ca-rc-pass"><small>PASSES</small><b class="car-pass">0</b></div>' +
              '<div class="ca-rc-cell ca-rc-shld"><small>SHIELD</small><span class="car-bar"><i class="car-dmg"></i></span></div>' +
              '<div class="ca-rc-cell ca-rc-bst"><small>NITRO</small><span class="car-bar"><i class="car-nitro"></i></span></div>' +
            '</div>' +
            '<div class="ca-screen"><canvas width="' + W + '" height="' + H + '"></canvas>' +
              '<div class="ca-scan"></div></div>' +
            '<div class="ca-pad">' +
              '<div class="ca-joy" aria-label="Touch Thumbstick"><div class="ca-joy-ring"></div><div class="ca-joy-nub"></div></div>' +
              '<div class="ca-dpad">' +
                '<button data-k="up">▲</button>' +
                '<div><button data-k="left">◀</button><button data-k="down">▼</button><button data-k="right">▶</button></div>' +
              '</div>' +
              '<div class="ca-acts">' +
                '<button data-k="fire">FIRE</button>' +
                '<button data-k="start">START</button>' +
                '<button data-k="pause">⏸</button>' +
                '<button data-k="back">BACK</button>' +
              '</div>' +
            '</div>' +
            '<div class="ca-foos-deck" role="group" aria-label="Foosball controls">' +
              '<div class="ca-fd-slide">' +
                '<button type="button" class="ca-fbtn ca-fbtn-cy" data-k="up">▲ SLIDE UP <kbd>↑/W</kbd></button>' +
                '<button type="button" class="ca-fbtn ca-fbtn-cy" data-k="down">▼ SLIDE DN <kbd>↓/S</kbd></button>' +
              '</div>' +
              '<div class="ca-fd-rods">' +
                '<button type="button" class="ca-fbtn" data-k="left">◀ PREV ROD <kbd>←</kbd></button>' +
                '<button type="button" class="ca-fbtn" data-k="right">NEXT ROD ▶ <kbd>→</kbd></button>' +
              '</div>' +
              '<button type="button" class="ca-fbtn ca-fbtn-kick" data-k="fire">⚡ KICK / SHOOT <kbd>SPACE</kbd></button>' +
              '<div class="ca-fd-sys">' +
                '<button type="button" class="ca-fbtn ca-fbtn-sm" data-k="pause">⏸</button>' +
                '<button type="button" class="ca-fbtn ca-fbtn-sm" data-k="start">↻</button>' +
              '</div>' +
            '</div>' +
            '<div class="ca-racer-deck" role="group" aria-label="Cyber Racer Cockpit controls">' +
              '<div class="ca-rd-steer">' +
                '<button type="button" class="ca-rbtn ca-rbtn-st" data-k="left">◀ STEER L <kbd>←/A</kbd></button>' +
                '<button type="button" class="ca-rbtn ca-rbtn-st" data-k="right">STEER R ▶ <kbd>→/D</kbd></button>' +
              '</div>' +
              '<div class="ca-rd-pedals">' +
                '<button type="button" class="ca-rbtn ca-rbtn-brk" data-k="down">🛑 BRAKE <kbd>↓/S</kbd></button>' +
                '<button type="button" class="ca-rbtn ca-rbtn-gas" data-k="up">🔥 THROTTLE <kbd>↑/W</kbd></button>' +
              '</div>' +
              '<div class="ca-rd-sys">' +
                '<button type="button" class="ca-rbtn ca-rbtn-sm" data-k="pause">⏸</button>' +
                '<button type="button" class="ca-rbtn ca-rbtn-sm" data-k="start">START</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        document.body.appendChild(r);
        this.root = r;
        this.canvas = r.querySelector('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;

        r.querySelector('[data-a="close"]').addEventListener('click', () => this.close());
        r.querySelector('[data-a="mute"]').addEventListener('click', (e) => {
            Audio.cfg.muted = !Audio.cfg.muted; Audio.applyVolumes(); Store.save();
            e.target.classList.toggle('off', Audio.cfg.muted);
        });
        r.querySelector('[data-a="scan"]').addEventListener('click', (e) => {
            this.scan = !this.scan; r.querySelector('.ca-scan').style.display = this.scan ? '' : 'none';
            e.target.classList.toggle('off', !this.scan);
        });
        ['music', 'sfx'].forEach(k => {
            const el = r.querySelector('[data-a="' + k + '"]');
            el.value = Math.round(Audio.cfg[k] * 100);
            el.addEventListener('input', () => { Audio.cfg[k] = el.value / 100; Audio.applyVolumes(); Store.save(); });
        });
        // virtual pad & custom Foosball/Racer control decks - multi-touch safe pointer events
        r.querySelectorAll('[data-k]').forEach(btn => {
            const k = btn.getAttribute('data-k');
            const dn = (e) => {
                e.preventDefault(); Audio.resume();
                btn.classList.add('active');
                Input.setVirtual(k, true);
                try { btn.setPointerCapture(e.pointerId); } catch (_) {}
            };
            const up = (e) => {
                e.preventDefault();
                btn.classList.remove('active');
                Input.setVirtual(k, false);
                try { btn.releasePointerCapture(e.pointerId); } catch (_) {}
            };
            btn.addEventListener('pointerdown', dn);
            btn.addEventListener('pointerup', up);
            btn.addEventListener('pointercancel', up);
        });
        // Direct rod-select pills in Foosball scoreboard (tap GK / DEF / MID / ATT immediately!)
        r.querySelectorAll('[data-rod]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault(); Audio.resume();
                const idx = Number(btn.getAttribute('data-rod'));
                if (this.gameId === 'foos' && this.game && this.game.playerRods && this.game.playerRods[idx]) {
                    this.game.selected = this.game.playerRods[idx].index;
                    this.game.manualT = 3.2;
                    Audio.sfx('blip');
                }
            });
        });
        // Touchscreen virtual thumb-joystick (drag thumb anywhere inside the circular arena)
        const joy = r.querySelector('.ca-joy');
        const nub = r.querySelector('.ca-joy-nub');
        if (joy && nub) {
            let joyActive = false, joyPid = null;
            const clearJoy = () => {
                joyActive = false; joyPid = null;
                nub.style.transform = 'translate(-50%,-50%)';
                ['left', 'right', 'up', 'down'].forEach(k => Input.setVirtual(k, false));
            };
            const updateJoy = (clientX, clientY) => {
                const rc = joy.getBoundingClientRect();
                const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
                const maxR = rc.width * 0.36;
                let dx = clientX - cx, dy = clientY - cy;
                const dist = Math.hypot(dx, dy);
                if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
                nub.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px),calc(-50% + ' + dy.toFixed(1) + 'px))';
                const dead = maxR * 0.28;
                Input.setVirtual('left',  dx < -dead);
                Input.setVirtual('right', dx >  dead);
                Input.setVirtual('up',    dy < -dead);
                Input.setVirtual('down',  dy >  dead);
            };
            joy.addEventListener('pointerdown', (e) => {
                e.preventDefault(); Audio.resume();
                joyActive = true; joyPid = e.pointerId;
                joy.setPointerCapture && joy.setPointerCapture(e.pointerId);
                updateJoy(e.clientX, e.clientY);
            });
            joy.addEventListener('pointermove', (e) => {
                if (!joyActive || (joyPid !== null && e.pointerId !== joyPid)) return;
                e.preventDefault(); updateJoy(e.clientX, e.clientY);
            });
            joy.addEventListener('pointerup', clearJoy);
            joy.addEventListener('pointercancel', clearJoy);
        }
        // Direct canvas touch swipe / tap-to-fire support for touchscreen play
        let cvSwX = 0, cvSwY = 0, cvMoved = false;
        this.canvas.addEventListener('click', (e) => {
            if (this.state !== 'MENU' && this.state !== 'INFO') return;
            const rc = this.canvas.getBoundingClientRect();
            const my = ((e.clientY - rc.top) / Math.max(1, rc.height)) * H;
            if (this.state === 'MENU') {
                const top = 54, rowH = 34, VIS = 7;
                const k = Math.floor((my - top) / rowH);
                if (k >= 0 && k < VIS && (this.menuScroll + k) < ORDER.length) {
                    const idx = this.menuScroll + k;
                    Audio.resume();
                    Audio.sfx('select');
                    if (this.sel === idx) {
                        const id = ORDER[idx];
                        if (A.games[id] && A.games[id].external) this.startGame(id);
                        else this.state = 'INFO';
                    } else {
                        this.sel = idx;
                    }
                }
            } else if (this.state === 'INFO') {
                Audio.resume(); Audio.sfx('select');
                this.startGame(ORDER[this.sel]);
            }
        });
        this.canvas.style.touchAction = 'none';
        this.canvas.addEventListener('pointerdown', (e) => {
            if (e.pointerType !== 'touch') return;
            Audio.resume();
            if (this.state === 'PLAYING' && this.game && this.game.usesPointer) { cvSwX = 0; cvSwY = 0; return; }
            cvSwX = e.clientX; cvSwY = e.clientY; cvMoved = false;
        });
        this.canvas.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'touch' || !cvSwX) return;
            if (this.state === 'PLAYING' && this.game && this.game.usesPointer) return;
            const dx = e.clientX - cvSwX, dy = e.clientY - cvSwY;
            if (Math.hypot(dx, dy) < 22) return;
            cvMoved = true;
            ['left', 'right', 'up', 'down'].forEach(k => Input.setVirtual(k, false));
            if (Math.abs(dx) > Math.abs(dy)) Input.setVirtual(dx > 0 ? 'right' : 'left', true);
            else Input.setVirtual(dy > 0 ? 'down' : 'up', true);
            cvSwX = e.clientX; cvSwY = e.clientY;
        });
        const endCvTouch = (e) => {
            if (e.pointerType !== 'touch') return;
            if (this.state === 'PLAYING' && this.game && this.game.usesPointer) { cvSwX = 0; cvSwY = 0; return; }
            if (!cvMoved) {
                Input.setVirtual('fire', true);
                setTimeout(() => Input.setVirtual('fire', false), 90);
            }
            ['left', 'right', 'up', 'down'].forEach(k => Input.setVirtual(k, false));
            cvSwX = 0; cvSwY = 0;
        };
        this.canvas.addEventListener('pointerup', endCvTouch);
        this.canvas.addEventListener('pointercancel', endCvTouch);
        this._vis = () => {
            if (document.hidden && this.state === 'PLAYING') this.pause(true);
        };
        document.addEventListener('visibilitychange', this._vis);
    },

    isOpen() { return this.open; },

    show(directId) {
        Store.load();
        this.build();
        this.root.classList.add('on');
        this.open = true;
        Input.start(); Input.enabled = true;
        Audio.init(); Audio.resume(); Audio.applyVolumes();
        this.state = 'MENU'; this.sel = 0; this.menuScroll = 0;
        if (directId && A.games[directId] && !A.games[directId].external) {
            // Straight onto the table: no menu frame is ever drawn and the
            // menu theme never starts.
            this.startGame(directId);
        } else {
            Audio.playMusic('menu');
        }
        this.last = performance.now();
        if (!this._tickFn) this._tickFn = this.tick.bind(this);
        if (!this.raf) this.raf = requestAnimationFrame(this._tickFn);
    },
    close() {
        this.stopGame();
        Audio.stopMusic();
        Input.enabled = false; Input.stop();
        this.open = false;
        if (this.root) this.root.classList.remove('on');
        if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    },

    /* ---------- lifecycle ---------- */
    startGame(id) {
        this.stopGame();
        const def = A.games[id];
        if (!def) return;
        if (def.external) {
            this.close();
            if (id === 'sorrycody' && typeof window.openSorryMrCody === 'function') window.openSorryMrCody();
            return;
        }
        this.gameId = id;
        this.game = new def.cls(def.levels ? this.diff : undefined);
        this.state = 'PLAYING';
        if (this.root) {
            this.root.classList.toggle('ca-mode-foos', id === 'foos');
            this.root.classList.toggle('ca-mode-racer', id === 'racer');
            const logo = this.root.querySelector('.ca-logo-txt');
            if (logo) logo.textContent = id === 'foos' ? 'TABLE FOOSBALL'
                : (id === 'racer' ? 'CYBER GP // COCKPIT CIRCUIT'
                : (id === 'classic' ? 'ARCADE // ORB RUNNER' : 'CYBERCRITTERS ARCADE'));
        }
        Input.clearPresses();
        Audio.playMusic(this.game.music || id);
    },
    stopGame() {
        if (this.game) { this.game.destroy && this.game.destroy(); this.game = null; }
        this.gameId = null;
        if (this.root) {
            this.root.classList.remove('ca-mode-foos', 'ca-mode-racer');
            const logo = this.root.querySelector('.ca-logo-txt');
            if (logo) logo.textContent = 'CYBERCRITTERS ARCADE';
        }
    },
    pause(on) {
        if (this.state === 'PLAYING' && on !== false) { this.state = 'PAUSED'; Audio.stopMusic(); }
        else if (this.state === 'PAUSED') { this.state = 'PLAYING'; Audio.playMusic(this.game.music || this.gameId); }
    },
    finish() {
        const g = this.game, id = this.gameId;
        const record = Store.submit(id, g.score, g.level);
        this.result = { score: g.score, level: g.level, won: !!g.won, record, bitz: 0, ach: g.achName || null };
        if (g.won) { Store.win(id); this.result.bitz = Reward.forWin(id); }
        if (record && g.score > 0) Audio.sfx('highscore');
        if (Store.totalPlays() >= 10 && Store.unlock('ten_plays') && !this.result.ach) this.result.ach = '10 GAMES PLAYED';
        if (g.won && Store.unlock('first_win') && !this.result.ach) this.result.ach = 'FIRST VICTORY';
        this.state = 'OVER';
        Audio.stopMusic();
    },

    /* ---------- loop ---------- */
    tick(now) {
        if (!this._tickFn) this._tickFn = this.tick.bind(this);
        this.raf = requestAnimationFrame(this._tickFn);
        let dt = (now - this.last) / 1000;
        this.last = now;
        if (dt > 0.05) dt = 0.05;            // clamp so a stall never teleports anything
        this.t += dt;
        const ctx = this.ctx;

        if (this.state === 'MENU') this.menu(ctx, dt);
        else if (this.state === 'INFO') this.info(ctx, dt);
        else if (this.state === 'PROFILE') this.profile(ctx, dt);
        else if (this.state === 'PLAYING') {
            if (Input.hit('pause') || Input.hit('back')) { this.pause(true); }
            else {
                this.game.update(dt);
                this.game.draw(ctx);
                this.syncModeHud();
                if (this.game.over) this.finish();
            }
        } else if (this.state === 'PAUSED') {
            this.game.draw(ctx);
            px(ctx, 0, 0, W, H, 'rgba(3,8,16,0.76)');
            glowText(ctx, 'PAUSED', W / 2, H / 2 - 30, 20, '#7df9ff', 'center');
            text(ctx, 'P or ENTER resume', W / 2, H / 2 + 6, 8, '#cfe9ff', 'center');
            text(ctx, 'BACK twice to quit', W / 2, H / 2 + 22, 8, '#8fb6cf', 'center');
            if (Input.hit('pause') || Input.hit('start')) this.pause(false);
            if (Input.hit('back')) { this.stopGame(); this.state = 'MENU'; Audio.playMusic('menu'); }
        } else if (this.state === 'OVER') this.gameOver(ctx, dt);
        Input.clearPresses();
    },

    syncModeHud() {
        if (!this.root || !this.game) return;
        if (!this._hudCache || this._hudCache.root !== this.root) {
            this._hudCache = {
                root: this.root,
                fbYou: this.root.querySelector('.caf-you'),
                fbCpu: this.root.querySelector('.caf-cpu'),
                fbRods: Array.from(this.root.querySelectorAll('.caf-rod')),
                rcSpd: this.root.querySelector('.car-spd'),
                rcLap: this.root.querySelector('.car-lap'),
                rcPos: this.root.querySelector('.car-pos'),
                rcPass: this.root.querySelector('.car-pass'),
                rcDmg: this.root.querySelector('.car-dmg'),
                rcNitro: this.root.querySelector('.car-nitro'),
                last: {}
            };
        }
        const h = this._hudCache, last = h.last;
        if (this.gameId === 'foos') {
            const g = this.game;
            const y = String(g.goalsFor || 0), c = String(g.goalsAgainst || 0);
            if (h.fbYou && last.y !== y) { h.fbYou.textContent = y; last.y = y; }
            if (h.fbCpu && last.c !== c) { h.fbCpu.textContent = c; last.c = c; }
            const sel = g.selected;
            if (last.sel !== sel) {
                last.sel = sel;
                const pr = g.playerRods || [];
                h.fbRods.forEach((btn, i) => btn.classList.toggle('active', !!(pr[i] && pr[i].index === sel)));
            }
        } else if (this.gameId === 'racer') {
            const g = this.game;
            const spd = String(Math.round(((g.speed || 0) / Math.max(1, g.maxSpeed || 1)) * 240)).padStart(3, '0');
            const lap = Math.min(g.laps || 3, g.lap || 1) + '/' + (g.laps || 3);
            const pos = 'P' + (g.rank || 8);
            const pass = String(g.overtakes || 0);
            if (h.rcSpd && last.spd !== spd) { h.rcSpd.textContent = spd; last.spd = spd; }
            if (h.rcLap && last.lap !== lap) { h.rcLap.textContent = lap; last.lap = lap; }
            if (h.rcPos && last.pos !== pos) { h.rcPos.textContent = pos; last.pos = pos; }
            if (h.rcPass && last.pass !== pass) { h.rcPass.textContent = pass; last.pass = pass; }
            if (h.rcDmg) {
                const hp = Math.max(0, Math.min(100, Math.round(100 - (g.damage || 0))));
                if (last.hp !== hp) {
                    last.hp = hp;
                    h.rcDmg.style.width = hp + '%';
                    h.rcDmg.style.background = hp < 35 ? '#ff2e63' : (hp < 65 ? '#facc15' : '#39ff14');
                }
            }
            if (h.rcNitro) {
                const np = Math.max(0, Math.min(100, Math.round((g.boost || 0) * 50)));
                if (last.np !== np) { last.np = np; h.rcNitro.style.width = np + '%'; }
            }
        }
    },

    frame(ctx) {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#030612'); bg.addColorStop(0.58, '#090b24'); bg.addColorStop(1, '#180828');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const neb = ctx.createRadialGradient(W * 0.5, H * 0.25, 16, W * 0.5, H * 0.25, 220);
        neb.addColorStop(0, 'rgba(0,243,255,0.12)'); neb.addColorStop(0.55, 'rgba(255,0,160,0.08)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
        starfield(ctx, this.stars, 1 / 60, 16);
        px(ctx, 0, H - 72, W, 1, 'rgba(255,95,162,0.30)');
        drawHorizonGrid(ctx, this.t * 0.85, H - 72, 'rgba(0,243,255,0.15)');
        drawVignette(ctx);
    },

    menu(ctx, dt) {
        this.frame(ctx);
        const pulse = 0.65 + 0.35 * Math.sin(this.t * 3);
        ctx.save(); ctx.shadowColor = '#ff5fa2'; ctx.shadowBlur = 14 * pulse;
        text(ctx, 'CYBERCRITTERS', W / 2, 14, 15, '#ff5fa2', 'center');
        ctx.restore();
        glowText(ctx, 'A R C A D E', W / 2, 34, 11, '#7df9ff', 'center');
        px(ctx, 64, 48, W - 128, 1, 'rgba(0,243,255,0.32)');

        if (Input.hit('up')) { this.sel = (this.sel + ORDER.length - 1) % ORDER.length; Audio.sfx('blip'); }
        if (Input.hit('down')) { this.sel = (this.sel + 1) % ORDER.length; Audio.sfx('blip'); }
        if (Input.hit('left') || Input.hit('right')) {
            const d = A.games[ORDER[this.sel]];
            if (d.levels) { this.diff = (this.diff + (Input.isDown('left') ? 2 : 1)) % 3; Audio.sfx('blip'); }
        }
        if (Input.hit('start') || Input.hit('fire')) {
            Audio.sfx('select');
            this.state = 'INFO';
        }
        if (Input.hit('pause')) { Audio.sfx('select'); this.state = 'PROFILE'; }

        /* The list scrolls: the cabinet count has outgrown one screen, so only
           a window of rows is drawn and the selection is always kept inside
           it. Nothing is dropped from ORDER to make room. */
        const top = 54, rowH = 34, VIS = 7;
        const maxScroll = Math.max(0, ORDER.length - VIS);
        if (this.sel < this.menuScroll) this.menuScroll = this.sel;
        if (this.sel > this.menuScroll + VIS - 1) this.menuScroll = this.sel - VIS + 1;
        this.menuScroll = Math.max(0, Math.min(maxScroll, this.menuScroll));
        for (let k = 0; k < VIS && k < ORDER.length; k++) {
            const i = this.menuScroll + k;
            const id = ORDER[i], d = A.games[id], on = i === this.sel;
            const y = top + k * rowH;
            const isCody = id === 'sorrycody';
            px(ctx, 20, y, W - 40, rowH - 5, on ? (isCody ? 'rgba(250,204,21,0.22)' : 'rgba(0,243,255,0.16)') : 'rgba(8,16,32,0.78)');
            ctx.strokeStyle = on ? (isCody ? 'rgba(250,204,21,0.92)' : 'rgba(0,243,255,0.72)') : (isCody ? 'rgba(250,204,21,0.34)' : 'rgba(56,189,248,0.18)');
            ctx.lineWidth = on ? 1.5 : 1;
            ctx.strokeRect(20.5, y + 0.5, W - 41, rowH - 6);
            px(ctx, 20, y, 4, rowH - 5, on ? '#ffe14d' : (isCody ? '#f59e0b' : '#1e3a5f'));
            text(ctx, d.icon, 36, y + 9, 11, on || isCody ? '#ffe14d' : '#5f87a6');
            text(ctx, d.title, 60, y + 6, 8.2, on ? '#ffffff' : (isCody ? '#fde047' : '#9fc4dd'));
            ctx.save(); ctx.beginPath(); ctx.rect(58, y, 290, rowH - 6); ctx.clip();
            text(ctx, d.desc, 60, y + 18, 5.8, on ? '#aef7ff' : '#648aa6');
            ctx.restore();
            const hs = Store.high(id);
            text(ctx, hs ? 'BEST ' + hs : 'BEST --', W - 30, y + 6, 6.2, '#ffe14d', 'right');
            text(ctx, d.levels ? ['EASY','NORMAL','HARD'][this.diff] : d.diff, W - 30, y + 18, 6.2, on ? '#ff5fa2' : '#fb923c', 'right');
        }
        if (maxScroll > 0) {
            const tH = VIS * rowH - 6;
            px(ctx, W - 16, top, 4, tH, 'rgba(42,74,102,0.7)');
            const thumb = Math.max(14, tH * VIS / ORDER.length);
            px(ctx, W - 16, top + (tH - thumb) * (this.menuScroll / maxScroll), 4, thumb, '#7df9ff');
        }
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(this.t * 4);
        text(ctx, '↑↓ select   ENTER play   P profile   ·   ' + (this.sel + 1) + '/' + ORDER.length,
             W / 2, H - 15, 6.5, '#9fe8ff', 'center');
        ctx.globalAlpha = 1;
    },

    info(ctx, dt) {
        this.frame(ctx);
        const id = ORDER[this.sel], d = A.games[id];
        px(ctx, 28, 22, W - 56, H - 44, 'rgba(6,12,26,0.82)');
        ctx.strokeStyle = 'rgba(0,243,255,0.48)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(28.5, 22.5, W - 57, H - 45);
        glowText(ctx, d.title, W / 2, 42, 13, '#ffe14d', 'center');
        text(ctx, d.desc, W / 2, 74, 7.5, '#9fe8ff', 'center');
        px(ctx, 56, 98, W - 112, 1, 'rgba(0,243,255,0.32)');
        text(ctx, 'CONTROLS', W / 2, 114, 8.5, '#ff5fa2', 'center');
        text(ctx, d.keys, W / 2, 136, 7, '#e2f1ff', 'center');
        text(ctx, 'ESC / BACK returns to the arcade', W / 2, 156, 6.5, '#7fa8c4', 'center');
        if (d.levels) text(ctx, 'DIFFICULTY  ' + ['EASY','NORMAL','HARD'][this.diff] + '   (← → to change)',
                           W / 2, 178, 7, '#ff9f4d', 'center');
        const hs = Store.high(id), pl = Store.data.plays[id] || 0;
        text(ctx, 'BEST ' + hs + '    PLAYED ' + pl, W / 2, 206, 8, '#ffe14d', 'center');
        const b = 0.5 + 0.5 * Math.sin(this.t * 5);
        ctx.globalAlpha = 0.6 + b * 0.4;
        glowText(ctx, 'PRESS ENTER / FIRE TO START', W / 2, 244, 8.5, '#b4ff5a', 'center');
        ctx.globalAlpha = 1;
        if (d.levels && (Input.hit('left') || Input.hit('right'))) {
            this.diff = (this.diff + (Input.isDown('left') ? 2 : 1)) % 3; Audio.sfx('blip');
        }
        if (Input.hit('start') || Input.hit('fire')) {
            Audio.sfx('select');
            this.startGame(id);
        }
        if (Input.hit('back')) { Audio.sfx('blip'); this.state = 'MENU'; }
    },

    profile(ctx, dt) {
        this.frame(ctx);
        glowText(ctx, 'PLAYER RECORDS', W / 2, 20, 12, '#7df9ff', 'center');
        let y = 48;
        for (const id of ORDER) {
            const d = A.games[id];
            text(ctx, d.title, 26, y, 7, '#9fc4dd');
            text(ctx, String(Store.high(id)), 250, y, 7, '#ffe14d', 'right');
            text(ctx, 'LV' + (Store.data.best[id] || 0), 300, y, 7, '#b4ff5a', 'right');
            text(ctx, (Store.data.plays[id] || 0) + 'x', 348, y, 7, '#7fa8c4', 'right');
            y += 13;
        }
        text(ctx, 'SCORE   LV   PLAYS', 348, 36, 6, '#5f87a6', 'right');
        px(ctx, 360, 44, 1, 96, '#2a4a66');
        text(ctx, 'ACHIEVEMENTS', 374, 36, 7, '#ff5fa2');
        let ay = 50;
        for (const k in A.ACHIEVEMENTS) {
            const got = !!Store.data.ach[k];
            text(ctx, (got ? '★ ' : '☆ ') + A.ACHIEVEMENTS[k].name, 374, ay, 6, got ? '#ffe14d' : '#4e6f88');
            ay += 12;
        }
        text(ctx, 'TOTAL GAMES PLAYED  ' + Store.totalPlays(), W / 2, H - 34, 8, '#9fe8ff', 'center');
        text(ctx, 'BACK returns', W / 2, H - 16, 7, '#7fa8c4', 'center');
        if (Input.hit('back') || Input.hit('start') || Input.hit('pause')) { Audio.sfx('blip'); this.state = 'MENU'; }
    },

    gameOver(ctx, dt) {
        this.frame(ctx);
        const r = this.result;
        const title = r.won ? 'VICTORY!' : 'GAME OVER';
        const col = r.won ? '#b4ff5a' : '#ff5fa2';
        const bob = Math.sin(this.t * 3) * 3;
        ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 16;
        text(ctx, title, W / 2, 44 + bob, 20, col, 'center');
        ctx.restore();
        // animated score counter
        this.shown = this.shown === undefined ? 0 : this.shown;
        this.shown = Math.min(r.score, this.shown + Math.max(1, r.score * dt * 1.4));
        text(ctx, 'SCORE', W / 2, 100, 9, '#9fc4dd', 'center');
        glowText(ctx, String(Math.floor(this.shown)), W / 2, 118, 18, '#ffe14d', 'center');
        text(ctx, 'LEVEL REACHED ' + r.level, W / 2, 150, 8, '#9fe8ff', 'center');
        if (r.record) text(ctx, '★ NEW HIGH SCORE ★', W / 2, 170, 9, '#ff5fa2', 'center');
        if (r.bitz) text(ctx, '+' + r.bitz + ' BITZ', W / 2, 190, 9, '#b4ff5a', 'center');
        if (r.ach) text(ctx, 'ACHIEVEMENT: ' + r.ach, W / 2, 208, 7, '#ffe14d', 'center');
        text(ctx, 'ENTER replay    BACK arcade', W / 2, H - 24, 8, '#cfe9ff', 'center');
        if (Input.hit('start') || Input.hit('fire')) { this.shown = undefined; Audio.sfx('select'); this.startGame(this.gameId || ORDER[this.sel]); }
        if (Input.hit('back')) { this.shown = undefined; Audio.sfx('blip'); this.stopGame(); this.state = 'MENU'; Audio.playMusic('menu'); }
    }
};

A.Shell = Shell;
A.open = function () { Shell.show(); };
A.close = function () { Shell.close(); };
window.openCyberArcade = function () { Shell.show(); };

/* The authoritative menu list. Anything that wants to offer "the games in the
   arcade" - the cinema wall, a test, anything else - must read this and not
   Object.keys(A.games), because A.games also holds the hidden pinball table
   that belongs to the Cyberball machine. */
A.menuOrder = function () { return ORDER.slice(); };

/* The five lounge activities that moved out to their own equipment. Kept here
   so a stale call by old id lands on the right experience instead of silently
   doing nothing - there is no 2D version left to fall back to. */
const MOVED_TO_ROOM = { pool: true, hoops: true, darts: true };
A.movedToRoom = function (id) { return !!MOVED_TO_ROOM[id]; };

A.games.sorrycody = {
    cls: null, title: 'SORRY MR. CODY!', icon: '★', external: true,
    desc: 'Jump the couch & yell "Sorry Mr. Cody!"',
    diff: '3D ARCADE', keys: 'WASD/Arrows move · SPACE jump · SHIFT dash · T decoy · E interact'
};

/* Opens the arcade straight into one cabinet. The Cyberball machine in the
   room uses this so clicking it drops you onto the table, not the menu. */
window.openCyberArcadeGame = function (id) {
    if (id === 'sorrycody') {
        if (typeof window.openSorryMrCody === 'function') return !!window.openSorryMrCody();
        return false;
    }
    if (MOVED_TO_ROOM[id]) {
        /* Not an arcade cabinet any more. Hand it to the equipment's own 3D
           experience; never open the arcade menu as a consolation prize. */
        if (typeof window.openAttraction3D === 'function') return window.openAttraction3D(id);
        return false;
    }
    if (!A.games[id] || A.games[id].external) { return false; }
    Shell.show(id);
    return Shell.state === 'PLAYING' && Shell.gameId === id;
};
/* So a test (and the 3D cabinet) can tell the two entry points apart. */
window.cyberArcadeState = function () {
    return { open: Shell.open, state: Shell.state, gameId: Shell.gameId };
};
})();

/* ============================================================
   SHARED SECRETS, COLLECTIBLES & UNLOCKABLE 3D TROPHY VAULT
   Persisted under localStorage key 'cybercritters_secrets_v1'
   and shared seamlessly by Sorry Mr. Cody AND 3D Pinball!
   ============================================================ */
(function () {
'use strict';
const UNLOCK_STORE_KEY = 'cybercritters_secrets_v1';

const COLLECTIBLES = [
    // Sorry Mr. Cody house relics (7)
    { id: 'cody_golden_biscuit', game: 'sorrycody', icon: '🦴', name: 'Golden Biscuit',    rarity: 'RARE',      hint: 'Stomp the couch 3× or catch the bonus drop!' },
    { id: 'cody_squeaky_duck',   game: 'sorrycody', icon: '🦆', name: 'Squeaky Duck',      rarity: 'UNCOMMON',  hint: 'Bash open the living-room toy chest.' },
    { id: 'cody_tennis_ball',    game: 'sorrycody', icon: '🎾', name: 'Fuzzy Tennis Ball', rarity: 'COMMON',    hint: 'Hidden beneath the coffee table.' },
    { id: 'cody_lost_remote',    game: 'sorrycody', icon: '📺', name: 'Lost TV Remote',    rarity: 'UNCOMMON',  hint: 'Bounce the secret loose couch cushion!' },
    { id: 'cody_slipper',        game: 'sorrycody', icon: '🥿', name: "Grandpa's Slipper", rarity: 'RARE',      hint: 'Tucked beside the potted ficus & coat rack.' },
    { id: 'cody_secret_cart',    game: 'sorrycody', icon: '💾', name: 'Secret Cartridge',  rarity: 'EPIC',      hint: 'Sneak inside the cardboard fort box!' },
    { id: 'cody_couch_crown',    game: 'sorrycody', icon: '👑', name: 'Couch King Crown',  rarity: 'LEGENDARY', hint: 'Bank a 5× Dare Streak + switch TV channel!' },
    // Pinball 3D board relics (7)
    { id: 'pb_mini_couch',       game: 'pinball',   icon: '🛋️', name: 'Mini Couch Toy',    rarity: 'RARE',      hint: 'Unlock the flipper code L-L-R-R-L-R in Pinball!' },
    { id: 'pb_collar_tag',       game: 'pinball',   icon: '🏷️', name: "Cody's Collar Tag", rarity: 'COMMON',    hint: 'Hidden in the left orbit spinner lane.' },
    { id: 'pb_pixel_bone',       game: 'pinball',   icon: '🦴', name: 'Pixel Bone',        rarity: 'UNCOMMON',  hint: 'Behind the secret C-O-D-Y wall targets.' },
    { id: 'pb_secret_quarter',   game: 'pinball',   icon: '🪙', name: 'Secret Quarter',    rarity: 'UNCOMMON',  hint: 'Hit a Skill Shot right after nudging!' },
    { id: 'pb_mystery_key',      game: 'pinball',   icon: '🗝️', name: 'Mystery Attic Key', rarity: 'RARE',      hint: 'Drop into the Bonus Trapdoor hatch.' },
    { id: 'pb_neon_star',        game: 'pinball',   icon: '⭐', name: 'Neon UFO Star',     rarity: 'EPIC',      hint: 'Witness the rare UFO saucer cameo!' },
    { id: 'pb_golden_cup',       game: 'pinball',   icon: '🏆', name: 'Golden Paw Cup',    rarity: 'LEGENDARY', hint: 'Complete the Hyper Trifecta ramp combo!' }
];

const MODELS = [
    { id: 'mr_cody',      icon: '🐶', name: 'Mr. Cody',             rarity: 'STARTER',   color: '#ff2bb5', desc: 'Tuxedo Boston Terrier zoomies champion!', hint: 'Play Sorry Mr. Cody or trip Pinball C-O-D-Y!' },
    { id: 'brother_max',  icon: '👦', name: 'Jacob (Big Bro)',      rarity: 'COMMON',    color: '#38bdf8', desc: 'Short brown crew cut, fast vaulting big brother.', hint: 'Bank 3 couch escapes as Jacob!' },
    { id: 'brother_leo',  icon: '👦', name: 'Michael (Little Bro)', rarity: 'COMMON',    color: '#4ade80', desc: 'Short brown crew cut, giggling speedster bro.', hint: 'Team up with Michael on 3 couch escapes!' },
    { id: 'geddy_cat',    icon: '🐱', name: 'Geddy-Spaghetti',      rarity: 'UNCOMMON',  color: '#fb923c', desc: 'Sneaky orange tabby lurking near the vault.', hint: 'Open the Pinball Cyber-Vault or TV secret!' },
    { id: 'sir_quacks',   icon: '🦆', name: 'Sir Quacks-a-Lot',     rarity: 'RARE',      color: '#facc15', desc: 'Pirate rubber ducky squeaking at full volume.', hint: 'Trigger Pinball Disco code (R-L-R-L-R-R) or Toy Chest!' },
    { id: 'iggy_hero',    icon: '🛡️', name: 'Iggy-Byte Hero',       rarity: 'RARE',      color: '#2dd4bf', desc: 'Cloaked CyberCritters guardian Boston Terrier.', hint: 'Score 5,000+ in Pinball or 1,500+ in Sorry Mr. Cody!' },
    { id: 'couch_goblin', icon: '👾', name: 'Couch Goblin',         rarity: 'EPIC',      color: '#a855f7', desc: 'Lives under the cushions guarding lost remotes!', hint: 'Stomp the couch 3× or visit the Bonus Trapdoor 3×!' },
    { id: 'ufo_saucer',   icon: '🛸', name: 'Biscuit UFO',          rarity: 'EPIC',      color: '#22d3ee', desc: 'Mini saucer that abducts floating dog biscuits.', hint: 'Type B-O-N-E or C-O-D-Y in Sorry Mr. Cody, or rare scoop!' },
    { id: 'golden_cody',  icon: '✨', name: 'Golden Mr. Cody',      rarity: 'LEGENDARY', color: '#fde047', desc: 'Shimmering solid-gold Boston Terrier with halo!', hint: 'Hyper Trifecta + C-O-D-Y in Pinball OR Round 6!' },
    { id: 'grandpa_cody', icon: '🎩', name: 'Tuxedo Grandpa Cody',  rarity: 'MYTHIC',    color: '#f472b6', desc: 'Top hat, monocle & bow-tie elder pup legend!', hint: 'Unlock 6+ collectibles OR ring Midnight Zoomies!' }
];

const SECRETS = [
    { id: 'sec_couch_stomp',    icon: '🛋️', name: 'Cushion Stomp!',        hint: 'Jump 3× on the couch in Sorry Mr. Cody' },
    { id: 'sec_disco_lamp',     icon: '🪩', name: 'Disco Zoomies!',        hint: 'Toggle the living-room lamp 3×' },
    { id: 'sec_midnight_clock', icon: '🕛', name: 'Midnight Zoomies!',     hint: 'Ring the fireplace mantel clock' },
    { id: 'sec_tv_channel',     icon: '📡', name: 'Secret Cartoon Ch.9!',  hint: 'Switch channels on the retro CRT TV' },
    { id: 'sec_mailman',        icon: '📬', name: 'Mailman Panic!',        hint: 'Spot the Mailman shadow at the window' },
    { id: 'sec_code_cody',      icon: '⌨️', name: 'Mega Biscuit Rain!',    hint: 'Type B-O-N-E or C-O-D-Y in Sorry Mr. Cody' },
    { id: 'sec_pb_sorry',       icon: '🐶', name: 'Sorry Mr. Cody Mode!',  hint: 'Pinball flipper code: L-L-R-R-L-R' },
    { id: 'sec_pb_disco',       icon: '🌈', name: 'Pinball Disco Mode!',   hint: 'Pinball flipper code: R-L-R-L-R-R' },
    { id: 'sec_pb_cody_bank',   icon: '🎯', name: 'C-O-D-Y Secret Bank!',  hint: 'Reveal & clear hidden Pinball targets' },
    { id: 'sec_pb_trifecta',    icon: '⚡', name: 'Hyper Trifecta!',       hint: 'Left Ramp → Blade → Cyber-Ring in 12s' },
    { id: 'sec_pb_trapdoor',    icon: '🕳️', name: 'Bonus Attic Chamber!',  hint: 'Drop ball into the secret Trapdoor Hatch' },
    { id: 'sec_pb_ufo',         icon: '🛸', name: 'Pinball UFO Flyover!',  hint: 'Rare cameo from the Mystery Scoop or code' }
];

const listeners = new Set();
let state = { collectibles: {}, models: { mr_cody: 1 }, easterEggs: {}, stats: { sorryEscapes: 0, sorryBest: 0, pbVaults: 0, pbCodes: 0 } };

const VALID_COLLECTIBLE_IDS = COLLECTIBLES.map((c) => c.id);
const VALID_MODEL_IDS = MODELS.map((m) => m.id);
const VALID_EGG_IDS = SECRETS.map((s) => s.id);
const VALID_STAT_KEYS = ['sorryEscapes', 'sorryBest', 'pbVaults', 'pbCodes'];

function sanitizeUnlockMap(src, allowedIds, seed) {
    const out = seed ? Object.assign({}, seed) : {};
    if (!src || typeof src !== 'object') return out;
    for (let i = 0; i < allowedIds.length; i++) {
        const id = allowedIds[i];
        const v = Number(src[id]);
        if (Number.isFinite(v) && v > 0) out[id] = v;
    }
    return out;
}

function load() {
    try {
        const raw = localStorage.getItem(UNLOCK_STORE_KEY);
        if (raw) {
            const p = JSON.parse(raw);
            if (p && typeof p === 'object') {
                state.collectibles = sanitizeUnlockMap(p.collectibles, VALID_COLLECTIBLE_IDS);
                state.models = sanitizeUnlockMap(p.models, VALID_MODEL_IDS, { mr_cody: 1 });
                const rawEggs = (p.easterEggs && typeof p.easterEggs === 'object') ? p.easterEggs
                    : (p.secrets && typeof p.secrets === 'object') ? p.secrets : null;
                state.easterEggs = sanitizeUnlockMap(rawEggs, VALID_EGG_IDS);
                if (p.stats && typeof p.stats === 'object') {
                    for (let i = 0; i < VALID_STAT_KEYS.length; i++) {
                        const k = VALID_STAT_KEYS[i];
                        const n = Number(p.stats[k]);
                        if (Number.isFinite(n) && n >= 0) state.stats[k] = n;
                    }
                }
            }
        }
    } catch (e) {}
}
function save() {
    try {
        // Persist strictly allow-listed numeric game progress (zero user credentials/PII)
        const payload = {
            collectibles: sanitizeUnlockMap(state.collectibles, VALID_COLLECTIBLE_IDS),
            models: sanitizeUnlockMap(state.models, VALID_MODEL_IDS, { mr_cody: 1 }),
            easterEggs: sanitizeUnlockMap(state.easterEggs, VALID_EGG_IDS),
            stats: {
                sorryEscapes: Math.max(0, Number(state.stats.sorryEscapes) || 0),
                sorryBest: Math.max(0, Number(state.stats.sorryBest) || 0),
                pbVaults: Math.max(0, Number(state.stats.pbVaults) || 0),
                pbCodes: Math.max(0, Number(state.stats.pbCodes) || 0)
            }
        };
        localStorage.setItem(UNLOCK_STORE_KEY, JSON.stringify(payload));
    } catch (e) {}
}
function emit(evt) {
    listeners.forEach((fn) => { try { fn(evt); } catch (e) {} });
}

load();

window.CyberSecrets = {
    COLLECTIBLES, MODELS, SECRETS,
    getState() { return state; },
    hasCollectible(id) { return !!state.collectibles[id]; },
    hasModel(id) { return !!state.models[id]; },
    hasSecret(id) { return !!state.easterEggs[id]; },
    counts() {
        return {
            colDone: Object.keys(state.collectibles).length, colTotal: COLLECTIBLES.length,
            modDone: Object.keys(state.models).length, modTotal: MODELS.length,
            secDone: Object.keys(state.easterEggs).length, secTotal: SECRETS.length
        };
    },
    unlockCollectible(id) {
        const meta = COLLECTIBLES.find((c) => c.id === id);
        if (!meta) return false;
        const fresh = !state.collectibles[id];
        if (fresh) {
            state.collectibles[id] = Date.now();
            // Auto-check Grandpa Cody milestone (6+ collectibles)
            if (Object.keys(state.collectibles).length >= 6 && !state.models.grandpa_cody) {
                this.unlockModel('grandpa_cody');
            }
            save();
            emit({ type: 'collectible', item: meta });
        }
        return fresh;
    },
    unlockModel(id) {
        const meta = MODELS.find((m) => m.id === id);
        if (!meta) return false;
        const fresh = !state.models[id];
        if (fresh) {
            state.models[id] = Date.now();
            save();
            emit({ type: 'model', item: meta });
        }
        return fresh;
    },
    unlockSecret(id) {
        const meta = SECRETS.find((s) => s.id === id);
        if (!meta) return false;
        const fresh = !state.easterEggs[id];
        if (fresh) {
            state.easterEggs[id] = Date.now();
            save();
            emit({ type: 'secret', item: meta });
        }
        return fresh;
    },
    bumpStat(k, by) {
        state.stats[k] = (state.stats[k] || 0) + (by === undefined ? 1 : by);
        save();
        return state.stats[k];
    },
    onUnlock(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    resetAll() {
        state = { collectibles: {}, models: { mr_cody: 1 }, easterEggs: {}, stats: { sorryEscapes: 0, sorryBest: 0, pbVaults: 0, pbCodes: 0 } };
        save();
        emit({ type: 'reset' });
    }
};
})();
