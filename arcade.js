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
                if (ln !== null && ln !== undefined) this.mnote(semi(ln), s.step * 0.7, 'square', 0.085, s.next);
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
            if (raw) Object.assign(this.data, JSON.parse(raw));
        } catch (e) { /* private mode: run without persistence */ }
        if (this.data.audio) Object.assign(Audio.cfg, this.data.audio);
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
    constructor(max) { this.max = max || 180; this.list = []; }
    burst(x, y, n, color, speed, life) {
        for (let i = 0; i < n && this.list.length < this.max; i++) {
            const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (speed || 90);
            this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                             t: 0, life: life || 0.5, c: color || '#7df9ff' });
        }
    }
    update(dt) {
        for (let i = this.list.length - 1; i >= 0; i--) {
            const p = this.list[i];
            p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt;
            if (p.t >= p.life) this.list.splice(i, 1);
        }
    }
    draw(ctx) {
        for (const p of this.list) {
            const a = 1 - p.t / p.life;
            ctx.globalAlpha = a < 0 ? 0 : a;
            px(ctx, p.x, p.y, 2, 2, p.c);
        }
        ctx.globalAlpha = 1;
    }
    clear() { this.list.length = 0; }
}

window.CyberArcade = { Audio, Input, Store, Reward, ACHIEVEMENTS,
                       _helpers: { px, text, glowText, starfield, mkStars, Particles }, W, H };
})();

/* ============================================================
   GAMES 1-3
   ============================================================ */
(function () {
'use strict';
const A = window.CyberArcade;
const { px, text, glowText, starfield, mkStars, Particles } = A._helpers;
const W = A.W, H = A.H, Audio = A.Audio, Input = A.Input, Store = A.Store;

/* ---------------- shared base ---------------- */
class Game {
    constructor() {
        this.score = 0; this.lives = 3; this.level = 1;
        this.over = false; this.won = false; this.t = 0;
        this.fx = new Particles(200);
        this.flash = 0;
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
                    this.shots.splice(i, 1); bo.hp--; this.fx.burst(b.x, b.y, 6, '#ffe14d', 110, 0.3);
                    Audio.sfx('blip');
                    if (bo.hp <= 0) {
                        this.fx.burst(bo.x, bo.y, 46, '#ff5fa2', 200, 0.9);
                        this.score += 500 * this.wave; this.boss = null; this.shake(0.5);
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
                    this.shots.splice(i, 1); e.hp--;
                    if (e.hp <= 0) {
                        this.fx.burst(e.x, e.y, 14, ['#7df9ff','#b4ff5a','#ff5fa2'][e.type], 150, 0.5);
                        this.score += (e.type + 1) * 25; this.enemies.splice(j, 1);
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
                if (p.k === 'R') s.rapid = 7; else { s.shield = 7; Audio.sfx('shield'); }
                if (p.k === 'R') Audio.sfx('power');
                this.powers.splice(i, 1); this.score += 40;
            }
        }
        if (s.inv <= 0) {
            for (let i = this.ebul.length - 1; i >= 0; i--) {
                const b = this.ebul[i];
                if (Math.abs(b.x - s.x) < 11 && Math.abs(b.y - s.y) < 10) {
                    this.ebul.splice(i, 1);
                    if (s.shield > 0) { s.shield = 0; Audio.sfx('shield'); this.fx.burst(s.x, s.y, 18, '#7df9ff', 140, 0.5); }
                    else { this.lives--; s.inv = 1.8; this.shake(0.4); Audio.sfx('hurt');
                           this.fx.burst(s.x, s.y, 26, '#ff5fa2', 160, 0.7);
                           if (this.lives <= 0) { this.over = true; Audio.sfx('gameover'); } }
                    break;
                }
            }
            for (const e of this.enemies) if (e.y > H - 44) { this.over = true; Audio.sfx('gameover'); }
        }
        this.fx.update(dt);
        if (this.flash > 0) this.flash -= dt;
    }
    draw(ctx) {
        px(ctx, 0, 0, W, H, '#05071a');
        starfield(ctx, this.stars, 1 / 60, 26);
        const s = this.ship;
        // ship
        if (!(s.inv > 0 && Math.floor(this.t * 14) % 2)) {
            px(ctx, s.x - 2, s.y - 10, 4, 8, '#b4ff5a');
            px(ctx, s.x - 9, s.y - 2, 18, 6, '#7df9ff');
            px(ctx, s.x - 12, s.y + 2, 5, 5, '#3bb9d6'); px(ctx, s.x + 7, s.y + 2, 5, 5, '#3bb9d6');
        }
        if (s.shield > 0) {
            ctx.strokeStyle = 'rgba(125,249,255,' + (0.45 + 0.3 * Math.sin(this.t * 10)) + ')';
            ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 18, 0, Math.PI * 2); ctx.stroke();
        }
        for (const b of this.shots) px(ctx, b.x - 1, b.y, 3, 8, '#ffe14d');
        for (const b of this.ebul) px(ctx, b.x - 2, b.y, 4, 6, '#ff5fa2');
        const COL = ['#7df9ff', '#b4ff5a', '#ff9f4d'];
        for (const e of this.enemies) {
            const c = COL[e.type];
            px(ctx, e.x - 9, e.y - 5, 18, 9, c);
            px(ctx, e.x - 11, e.y - 1, 3, 5, c); px(ctx, e.x + 8, e.y - 1, 3, 5, c);
            px(ctx, e.x - 5, e.y - 2, 3, 3, '#05071a'); px(ctx, e.x + 2, e.y - 2, 3, 3, '#05071a');
        }
        if (this.boss) {
            const b = this.boss;
            px(ctx, b.x - 32, b.y - 14, 64, 26, '#ff5fa2');
            px(ctx, b.x - 22, b.y - 6, 10, 8, '#05071a'); px(ctx, b.x + 12, b.y - 6, 10, 8, '#05071a');
            px(ctx, b.x - 36, b.y + 8, 72, 4, '#2a0d1c');
            px(ctx, b.x - 36, b.y + 8, 72 * (b.hp / b.max), 4, '#ffe14d');
        }
        for (const p of this.powers) {
            px(ctx, p.x - 6, p.y - 6, 12, 12, p.k === 'R' ? '#ffe14d' : '#7df9ff');
            text(ctx, p.k, p.x, p.y - 4, 8, '#05071a', 'center');
        }
        this.fx.draw(ctx);
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,90,140,' + (this.flash * 0.5) + ')'; ctx.fillRect(0, 0, W, H); }
        this.hudTop(ctx, 'WAVE ' + this.wave);
    }
}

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
const DRAW_N  = 140;          // segments drawn into the distance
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

    draw(ctx) {
        this.horizon = H * 0.42;
        const base = this.segAt(this.pos);
        const camY = CAM_H + base.p1.world.y;
        const camZ = this.pos;

        /* sky + distant skyline, parallaxed by the current curve */
        const g = ctx.createLinearGradient(0, 0, 0, this.horizon + 10);
        g.addColorStop(0, '#1a1040'); g.addColorStop(0.55, '#53275e'); g.addColorStop(1, '#ff7a5c');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, this.horizon + 10);
        const sunY = this.horizon - 44;
        ctx.fillStyle = '#ffd36b';
        ctx.beginPath(); ctx.arc(W / 2 - this.skyShift(), sunY, 30, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 6; i++) px(ctx, W / 2 - this.skyShift() - 32, sunY - 18 + i * 9, 64, 3, '#53275e');
        this.skyline(ctx);
        px(ctx, 0, this.horizon, W, H - this.horizon, '#14301f');   // ground

        /* road: far to near so nearer segments overdraw */
        let x = 0, dx = 0, maxY = H;
        const baseIndex = Math.floor(this.pos / SEG_LEN);
        const prevSegs = [];
        for (let n = 0; n < DRAW_N; n++) {
            const seg = this.track[(baseIndex + n) % this.track.length];
            const loop = (baseIndex + n) >= this.track.length ? this.trackLen : 0;
            this.project(seg.p1, (this.playerX * ROAD_W) - x,      camY, camZ - loop);
            this.project(seg.p2, (this.playerX * ROAD_W) - x - dx, camY, camZ - loop);
            x += dx; dx += seg.curve;
            seg._vis = false;
            if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= maxY) continue;
            seg._vis = true;
            const p1 = seg.p1.screen, p2 = seg.p2.screen;
            const dark = seg.colour === 'dark';
            // grass
            this.poly(ctx, W / 2, p1.y, W, W / 2, p2.y, W, dark ? '#143a22' : '#17422a');
            // rumble strips
            this.poly(ctx, p1.x, p1.y, p1.w * 1.18, p2.x, p2.y, p2.w * 1.18, dark ? '#d8325f' : '#f4f6ff');
            // tarmac
            this.poly(ctx, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, dark ? '#20242e' : '#262b36');
            // lane markers
            if (!dark) {
                for (let L = 1; L < LANES; L++) {
                    const o = (L / LANES) * 2 - 1;
                    this.poly(ctx, p1.x + p1.w * o, p1.y, p1.w * 0.018,
                                   p2.x + p2.w * o, p2.y, p2.w * 0.018, 'rgba(240,245,255,0.85)');
                }
            }
            maxY = p2.screen ? p2.y : maxY;
            maxY = p2.y;
            prevSegs.push(seg);
        }

        /* sprites + cars, drawn near-last so far things sit behind */
        for (let n = DRAW_N - 1; n >= 0; n--) {
            const seg = this.track[(baseIndex + n) % this.track.length];
            if (!seg._vis) continue;
            const p = seg.p1.screen;
            for (const sp of seg.sprites) this.drawScenery(ctx, sp, p);
        }
        const drawn = [];
        for (const c of this.cars) {
            const rel = ((c.z - this.pos) + this.trackLen) % this.trackLen;
            // Anything nearer than roughly half the player's depth is level
            // with or behind the hero car; drawing it would dwarf the player.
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
            /* NOTE: deliberately NOT gated on seg._vis. Near segments fail the
               horizon-clipping test used for the road surface, but they are
               still projected - gating cars on it made an opponent vanish the
               moment it got close, which is exactly when it matters most. */
            const p = seg.p1.screen;
            if (!p || !isFinite(p.x) || !isFinite(p.y) || !(p.scale > 0)) continue;
            if (p.y < this.horizon - 4) continue;          // genuinely past the horizon
            if (d.c) this.drawCar(ctx, d.c, p);
            else this.drawBoost(ctx, d.b, p);
        }

        this.drawPlayer(ctx);
        this.fx.draw(ctx);
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,160,80,' + (this.flash * 0.45) + ')'; ctx.fillRect(0, 0, W, H); }
        this.hud(ctx);
        if (this.count > 0) {
            px(ctx, 0, 0, W, H, 'rgba(3,8,16,0.55)');
            const n = Math.ceil(this.count);
            glowText(ctx, n > 3 ? 'GET READY' : String(n), W / 2, H / 2 - 18, n > 3 ? 16 : 30, '#ffe14d', 'center');
        }
    }
    skyShift() { const s = this.segAt(this.pos); return (s.curve || 0) * 26 + this.playerX * 18; }
    skyline(ctx) {
        const sh = this.skyShift();
        for (let i = 0; i < 22; i++) {
            const bx = ((i * 53 + 11) % (W + 80)) - 40 - sh * 0.5;
            const bh = 14 + ((i * 37) % 30);
            px(ctx, bx, this.horizon - bh, 22, bh, '#2a1838');
            for (let wdy = 4; wdy < bh - 3; wdy += 7)
                px(ctx, bx + 4, this.horizon - bh + wdy, 4, 3, i % 3 ? '#ffd36b' : '#7df9ff');
        }
    }
    drawScenery(ctx, sp, p) {
        const sx = p.x + p.w * sp.off, sc = p.scale * W * 0.5;
        if (sc <= 0.0001) return;
        if (sp.kind === 'light') {
            const h = 900 * sc, w = Math.max(1, 26 * sc);
            px(ctx, sx - w / 2, p.y - h, w, h, '#3a4454');
            px(ctx, sx - w * 1.6, p.y - h, w * 3.2, Math.max(1, 90 * sc), '#ffd36b');
        } else if (sp.kind === 'sign') {
            const h = 700 * sc, w = Math.max(2, 240 * sc);
            px(ctx, sx - 4 * sc, p.y - h, Math.max(1, 8 * sc), h, '#39414f');
            px(ctx, sx - w / 2, p.y - h - 150 * sc, w, Math.max(2, 150 * sc), '#0f8f8f');
            px(ctx, sx - w / 2 + 6 * sc, p.y - h - 140 * sc, w - 12 * sc, Math.max(1, 20 * sc), '#bff7f7');
        } else {
            const s2 = Math.max(1, 180 * sc);
            px(ctx, sx - s2 / 2, p.y - s2, s2, s2, '#5a3f2a');
            px(ctx, sx - s2 / 2, p.y - s2, s2, Math.max(1, s2 * 0.2), '#7a5a3f');
        }
    }
    drawBoost(ctx, b, p) {
        const sx = p.x + p.w * b.off, sc = p.scale * W * 0.5;
        const s = Math.max(2, 260 * sc);
        const bob = Math.sin(this.t * 6 + b.z) * s * 0.12;
        px(ctx, sx - s / 2, p.y - s - bob, s, s * 0.55, '#b4ff5a');
        px(ctx, sx - s / 6, p.y - s * 0.92 - bob, s / 3, s * 0.35, '#0d2a10');
    }
    /* original low-poly-style car: shaded body, cabin, lights, shadow */
    carShape(ctx, sx, sy, w, h, hue, rear, bright) {
        const body = 'hsl(' + hue + ',72%,' + (bright ? 58 : 46) + '%)';
        const dark = 'hsl(' + hue + ',70%,' + (bright ? 38 : 28) + '%)';
        const light = 'hsl(' + hue + ',66%,' + (bright ? 72 : 60) + '%)';
        ctx.globalAlpha = 0.33;
        px(ctx, sx - w * 0.52, sy - h * 0.10, w * 1.04, h * 0.20, '#000');
        ctx.globalAlpha = 1;
        px(ctx, sx - w * 0.50, sy - h * 0.70, w, h * 0.52, body);          // lower body
        px(ctx, sx - w * 0.50, sy - h * 0.70, w, h * 0.10, light);         // top highlight
        px(ctx, sx - w * 0.50, sy - h * 0.24, w, h * 0.10, dark);          // sill shadow
        px(ctx, sx - w * 0.33, sy - h * 1.02, w * 0.66, h * 0.34, dark);   // cabin
        px(ctx, sx - w * 0.27, sy - h * 0.96, w * 0.54, h * 0.22,
           rear ? '#101826' : '#9fe3ff');                                   // glass
        px(ctx, sx - w * 0.56, sy - h * 0.56, w * 0.08, h * 0.26, dark);   // wheels
        px(ctx, sx + w * 0.48, sy - h * 0.56, w * 0.08, h * 0.26, dark);
        if (rear) {
            px(ctx, sx - w * 0.44, sy - h * 0.56, w * 0.18, h * 0.12, '#ff3b30');
            px(ctx, sx + w * 0.26, sy - h * 0.56, w * 0.18, h * 0.12, '#ff3b30');
        } else {
            px(ctx, sx - w * 0.44, sy - h * 0.60, w * 0.18, h * 0.12, '#fff6c9');
            px(ctx, sx + w * 0.26, sy - h * 0.60, w * 0.18, h * 0.12, '#fff6c9');
        }
    }
    drawCar(ctx, c, p) {
        const sx = p.x + p.w * c.off, sc = p.scale * W * 0.5;
        const w = Math.max(3, CAR_W * sc), h = Math.max(2, CAR_H * sc);
        if (w > W * 2.2) return;                // effectively on the lens
        this.carShape(ctx, sx, p.y, w, h, c.hue, true, false);
    }
    drawPlayer(ctx) {
        /* Same projection as every other car, evaluated at PLAYER_Z. The car
           therefore occupies the same share of its lane as the traffic does
           (~86%), and reads as the hero vehicle rather than a distant dot. */
        const sc = (CAM_DEPTH / PLAYER_Z) * W * 0.5;
        const w = CAR_W * sc, h = CAR_H * sc;
        const sy = H - 20;
        const lean = (Input.isDown('left') ? -4 : 0) + (Input.isDown('right') ? 4 : 0);
        const bump = this.skid > 0 ? Math.sin(this.t * 40) * 2 : 0;
        const sx = W / 2 + lean + bump;
        if (this.hitCool > 0 && Math.floor(this.t * 16) % 2) return;
        this.carShape(ctx, sx, sy, w, h, 192, true, true);
        if (this.boost > 0 || this.speed > this.maxSpeed * 0.85) {
            for (let i = 0; i < 4; i++)
                px(ctx, sx - 22 + i * 12, sy + 2 + (this.t * 90 % 7), 7, 9,
                   this.boost > 0 ? '#b4ff5a' : '#ffd36b');
        }
    }
    hud(ctx) {
        px(ctx, 0, 0, W, 18, 'rgba(4,8,20,0.82)');
        text(ctx, 'LAP ' + Math.min(this.lap, this.laps) + '/' + this.laps, 6, 5, 8, '#7df9ff');
        text(ctx, 'POS ' + this.rank + '/8', 86, 5, 8, '#b4ff5a');
        const mm = String(Math.floor(this.time / 60)).padStart(2, '0');
        const ss = String(Math.floor(this.time % 60)).padStart(2, '0');
        text(ctx, mm + ':' + ss, W / 2, 5, 8, '#ffe14d', 'center');
        text(ctx, 'SCORE ' + this.score, W - 6, 5, 8, '#ff5fa2', 'right');
        /* speedo */
        const kph = Math.round(this.speed / SEG_LEN * 12);
        px(ctx, W - 92, H - 34, 86, 28, 'rgba(4,8,20,0.78)');
        text(ctx, String(kph), W - 44, H - 30, 14, this.boost > 0 ? '#b4ff5a' : '#ffe14d', 'right');
        text(ctx, 'KPH', W - 38, H - 24, 7, '#7fa8c4');
        const pct = Math.min(1, this.speed / this.maxSpeed);
        px(ctx, W - 88, H - 11, 78, 4, '#15202e');
        px(ctx, W - 88, H - 11, 78 * pct, 4, pct > 0.85 ? '#ff5fa2' : '#7df9ff');
        /* damage */
        px(ctx, 8, H - 18, 72, 10, 'rgba(4,8,20,0.78)');
        text(ctx, 'DMG', 11, H - 16, 7, '#7fa8c4');
        px(ctx, 36, H - 16, 40, 6, '#15202e');
        px(ctx, 36, H - 16, 40 * (this.damage / 100), 6, this.damage > 66 ? '#ff3b30' : '#ffd36b');
        text(ctx, 'OVERTAKES ' + this.overtakes, W / 2, H - 15, 7, '#9fe8ff', 'center');
        if (this.boost > 0) glowText(ctx, 'TURBO', W / 2, 24, 10, '#b4ff5a', 'center');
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
            if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); Audio.sfx('wall'); }
            if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); Audio.sfx('wall'); }
            if (b.y < 18 + b.r) { b.y = 18 + b.r; b.vy = Math.abs(b.vy); Audio.sfx('wall'); }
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
                Audio.sfx('paddle');
            }
            for (let j = this.bricks.length - 1; j >= 0; j--) {
                const k = this.bricks[j];
                if (b.x + b.r > k.x && b.x - b.r < k.x + k.w && b.y + b.r > k.y && b.y - b.r < k.y + k.h) {
                    const ox = Math.min(b.x + b.r - k.x, k.x + k.w - (b.x - b.r));
                    const oy = Math.min(b.y + b.r - k.y, k.y + k.h - (b.y - b.r));
                    if (ox < oy) b.vx *= -1; else b.vy *= -1;
                    k.hp--;
                    this.fx.burst(b.x, b.y, k.hp <= 0 ? 12 : 5, ['#7df9ff','#ffe14d','#ff5fa2'][k.max - 1], 130, 0.45);
                    Audio.sfx('brick');
                    if (k.hp <= 0) {
                        this.score += k.max * 15; this.bricks.splice(j, 1);
                        if (Math.random() < 0.13) this.powers.push({ x: k.x + k.w / 2, y: k.y, k: Math.random() < 0.5 ? 'M' : 'W' });
                    } else this.score += 5;
                    break;
                }
            }
        }
        for (let i = this.powers.length - 1; i >= 0; i--) {
            const o = this.powers[i]; o.y += 92 * dt;
            if (o.y > H) { this.powers.splice(i, 1); continue; }
            if (Math.abs(o.x - p.x) < p.w / 2 + 8 && Math.abs(o.y - p.y) < 14) {
                if (o.k === 'W') { p.w = Math.min(110, p.w + 22); }
                else {
                    const src = this.balls[0];
                    if (src) for (let k = 0; k < 2; k++) {
                        const a = Math.atan2(src.vy, src.vx) + (k ? 0.5 : -0.5);
                        const sp = Math.hypot(src.vx, src.vy) || this.speedUp();
                        this.balls.push({ x: src.x, y: src.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 4 });
                    }
                }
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
        px(ctx, 0, 0, W, H, '#060a18');
        for (let i = 0; i < 6; i++) px(ctx, 0, 18 + i * 52, W, 1, 'rgba(125,249,255,0.05)');
        for (const k of this.bricks) {
            const c = ['#7df9ff', '#ffe14d', '#ff5fa2'][k.max - 1];
            px(ctx, k.x, k.y, k.w, k.h, c);
            px(ctx, k.x, k.y, k.w, 2, 'rgba(255,255,255,0.35)');
            if (k.hp < k.max) px(ctx, k.x, k.y, k.w, k.h, 'rgba(0,0,0,' + (0.3 * (k.max - k.hp)) + ')');
        }
        const p = this.pad;
        px(ctx, p.x - p.w / 2, p.y, p.w, p.h, '#b4ff5a');
        px(ctx, p.x - p.w / 2, p.y, p.w, 2, '#e9ffd0');
        for (const b of this.balls) px(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, '#ffffff');
        for (const o of this.powers) {
            px(ctx, o.x - 7, o.y - 5, 14, 10, o.k === 'M' ? '#ff5fa2' : '#7df9ff');
            text(ctx, o.k, o.x, o.y - 4, 8, '#060a18', 'center');
        }
        this.fx.draw(ctx);
        this.hudTop(ctx, 'STAGE ' + this.stage + '/5');
        if (this.launch) text(ctx, 'SPACE TO LAUNCH', W / 2, H - 40, 8, '#ffe14d', 'center');
    }
}

A.games = A.games || {};
A.games.invaders = { cls: NeonInvaders, title: 'NEON INVADERS', icon: '▲',
    desc: 'Shoot the waves. Survive the boss.',
    diff: 'MEDIUM', keys: '← → move  ·  SPACE fire  ·  P pause' };
A.games.racer = { cls: CyberRacer, title: 'CYBER RACER', icon: '▶',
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
const { px, text, glowText, Particles } = A._helpers;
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
            this.fx.burst(head.x * this.cell + 8, 18 + head.y * this.cell + 8, 26, '#ff5fa2', 160, 0.7);
            return;
        }
        this.snake.unshift(head);
        if (this.food.x === head.x && this.food.y === head.y) {
            this.score += 10; this.grow += 1; this.food = this.place();
            this.step = Math.max(0.055, this.step * 0.985);
            Audio.sfx('eat');
            this.fx.burst(head.x * this.cell + 8, 18 + head.y * this.cell + 8, 8, '#b4ff5a', 110, 0.35);
            if (this.snake.length >= 30 && Store.unlock('snake_master')) this.achName = 'SNAKE MASTER';
            if (this.snake.length % 12 === 0) { this.layout = (this.layout + 1) % 4; this.level++;
                this.walls = this.buildLayout(this.layout); Audio.sfx('level'); }
        } else if (this.special && this.special.x === head.x && this.special.y === head.y) {
            this.score += 50; this.grow += 2; this.special = null; this.specialT = 10;
            Audio.sfx('special');
            this.fx.burst(head.x * this.cell + 8, 18 + head.y * this.cell + 8, 16, '#ffe14d', 140, 0.5);
        } else if (this.grow > 0) this.grow--;
        else this.snake.pop();
        this.fx.update(dt);
    }
    draw(ctx) {
        px(ctx, 0, 0, W, H, '#040a10');
        for (let x = 0; x < this.cols; x++) for (let y = 0; y < this.rows; y++)
            if ((x + y) % 2 === 0) px(ctx, x * this.cell, 18 + y * this.cell, this.cell, this.cell, 'rgba(125,249,255,0.03)');
        for (const w of this.walls) px(ctx, w.x * this.cell, 18 + w.y * this.cell, this.cell - 1, this.cell - 1, '#2f4a63');
        px(ctx, this.food.x * this.cell + 3, 18 + this.food.y * this.cell + 3, this.cell - 7, this.cell - 7, '#b4ff5a');
        if (this.special) {
            const b = 0.5 + 0.5 * Math.sin(this.t * 9);
            ctx.globalAlpha = 0.55 + b * 0.45;
            px(ctx, this.special.x * this.cell + 2, 18 + this.special.y * this.cell + 2, this.cell - 5, this.cell - 5, '#ffe14d');
            ctx.globalAlpha = 1;
        }
        this.snake.forEach((s, i) => {
            const c = i === 0 ? '#7df9ff' : (i % 2 ? '#2f9fd0' : '#3bb9d6');
            px(ctx, s.x * this.cell + 1, 18 + s.y * this.cell + 1, this.cell - 2, this.cell - 2, c);
        });
        this.fx.draw(ctx);
        this.hudTop(ctx, 'LEN ' + this.snake.length);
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
        if (b.y < 18 + b.r) { b.y = 18 + b.r; b.vy = Math.abs(b.vy); Audio.sfx('wall'); }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy); Audio.sfx('wall'); }

        const hit = (pad, dir) => {
            if (Math.abs(b.x - pad.x) < 6 + b.r && Math.abs(b.y - pad.y) < pad.h / 2 + b.r) {
                const rel = (b.y - pad.y) / (pad.h / 2);
                this.rally++;
                const sp = Math.min(430, Math.hypot(b.vx, b.vy) * 1.045 + 6);
                const ang = rel * 0.95;
                b.vx = dir * Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp;
                b.x = pad.x + dir * (6 + b.r + 1);
                Audio.sfx('paddle');
                this.fx.burst(b.x, b.y, 6, '#7df9ff', 110, 0.3);
                return true;
            }
            return false;
        };
        if (b.vx < 0) hit(this.p, 1); else hit(this.c, -1);

        if (b.x < -10) {
            this.cpu++; this.conceded++; Audio.sfx('hurt'); this.serve(1); this.shake(0.3);
            if (this.cpu >= this.target) { this.over = true; this.won = false; Audio.sfx('gameover'); }
            else if (this.cpu === this.target - 1) Audio.sfx('alert');
        } else if (b.x > W + 10) {
            this.you++; this.score += 100 + this.rally * 10; Audio.sfx('coin'); this.serve(-1);
            this.fx.burst(W - 20, H / 2, 20, '#b4ff5a', 160, 0.6); this.celebrate = 0.5;
            if (this.you >= this.target) {
                this.over = true; this.won = true; Audio.sfx('victory');
                if (this.conceded === 0 && Store.unlock('perfect_pong')) this.achName = 'PERFECT MATCH';
            } else if (this.you === this.target - 1) Audio.sfx('alert');
        }
        this.fx.update(dt);
        if (this.flash > 0) this.flash -= dt;
    }
    draw(ctx) {
        px(ctx, 0, 0, W, H, '#05101a');
        for (let y = 20; y < H; y += 18) px(ctx, W / 2 - 1, y, 2, 10, 'rgba(125,249,255,0.25)');
        px(ctx, this.p.x - 4, this.p.y - this.p.h / 2, 8, this.p.h, '#7df9ff');
        px(ctx, this.c.x - 4, this.c.y - this.c.h / 2, 8, this.c.h, '#ff5fa2');
        const b = this.ball;
        px(ctx, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, '#ffffff');
        this.fx.draw(ctx);
        px(ctx, 0, 0, W, 16, 'rgba(4,8,20,0.85)');
        text(ctx, 'YOU ' + this.you, 6, 4, 8, '#7df9ff');
        text(ctx, ['EASY','NORMAL','HARD'][this.diff] + '  FIRST TO ' + this.target, W / 2, 4, 8, '#ffe14d', 'center');
        text(ctx, 'CPU ' + this.cpu, W - 6, 4, 8, '#ff5fa2', 'right');
        if (this.wait > 0 && !this.over) text(ctx, 'RALLY ' + this.rally, W / 2, H - 16, 8, 'rgba(255,255,255,0.5)', 'center');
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
                this.fx.burst(this.ox() + p.x * this.cell + 10, this.oy() + p.y * this.cell + 10, 6, '#b4ff5a', 90, 0.3);
            }
        }
        this.pelletT -= dt;
        if (this.pelletT <= 0 && !this.pellet && this.tokens.length) {
            this.pellet = this.tokens[Math.floor(Math.random() * this.tokens.length)];
        }
        if (this.pellet && this.pellet.x === p.x && this.pellet.y === p.y) {
            this.pellet = null; this.pelletT = 14; p.power = 6; this.score += 40; Audio.sfx('power');
        }
        for (const f of this.foes) {
            f.move -= dt; f.t -= dt;
            if (f.move > 0) continue;
            f.move = p.power > 0 ? 0.26 : Math.max(0.1, 0.20 - this.stage * 0.012);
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
                if (p.power > 0) { this.score += 80; Audio.sfx('special');
                    f.x = this.cols - 2; f.y = this.rows - 2; }
                else if (p.inv <= 0) {
                    this.lives--; p.inv = 2; p.x = 1; p.y = 1; this.shake(0.4);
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
        px(ctx, 0, 0, W, H, '#04080f');
        const ox = this.ox(), oy = this.oy(), c = this.cell;
        for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
            if (this.grid[y][x]) {
                px(ctx, ox + x * c, oy + y * c, c - 1, c - 1, '#13324a');
                px(ctx, ox + x * c, oy + y * c, c - 1, 2, '#1d5578');
            }
        }
        for (const t of this.tokens) px(ctx, ox + t.x * c + 7, oy + t.y * c + 7, 5, 5, '#b4ff5a');
        if (this.pellet) {
            const b = 0.5 + 0.5 * Math.sin(this.t * 8);
            ctx.globalAlpha = 0.5 + b * 0.5;
            px(ctx, ox + this.pellet.x * c + 4, oy + this.pellet.y * c + 4, 11, 11, '#ffe14d');
            ctx.globalAlpha = 1;
        }
        const ex = this.exit;
        px(ctx, ox + ex.x * c + 2, oy + ex.y * c + 2, c - 5, c - 5,
           this.tokens.length ? '#3a2f12' : '#ffe14d');
        const p = this.player;
        if (!(p.inv > 0 && Math.floor(this.t * 12) % 2)) {
            px(ctx, ox + p.x * c + 3, oy + p.y * c + 3, c - 7, c - 7, p.power > 0 ? '#ffe14d' : '#7df9ff');
            px(ctx, ox + p.x * c + 6, oy + p.y * c + 6, 3, 3, '#04080f');
            px(ctx, ox + p.x * c + 11, oy + p.y * c + 6, 3, 3, '#04080f');
        }
        const FC = { chase: '#ff5fa2', patrol: '#ff9f4d', random: '#b07dff', warden: '#ff6b6b' };
        for (const f of this.foes) {
            const col = p.power > 0 ? '#3f6fa0' : (FC[f.pat] || '#ff5fa2');
            px(ctx, ox + f.x * c + 3, oy + f.y * c + 4, c - 7, c - 8, col);
            px(ctx, ox + f.x * c + 5, oy + f.y * c + 7, 3, 3, '#04080f');
            px(ctx, ox + f.x * c + 10, oy + f.y * c + 7, 3, 3, '#04080f');
        }
        this.fx.draw(ctx);
        if (this.flash > 0) { ctx.fillStyle = 'rgba(255,90,140,' + (this.flash * 0.5) + ')'; ctx.fillRect(0, 0, W, H); }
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
})();

/* ============================================================
   ARCADE SHELL - menu, lifecycle, scores, audio, mobile pad
   ============================================================ */
(function () {
'use strict';
const A = window.CyberArcade;
const { px, text, glowText, mkStars, starfield } = A._helpers;
const W = A.W, H = A.H, Audio = A.Audio, Input = A.Input, Store = A.Store, Reward = A.Reward;

const ORDER = ['invaders', 'racer', 'breaker', 'snake', 'pong', 'maze', 'classic'];

/* The original cabinet game is kept exactly as it was - selecting it closes
   the arcade and opens the existing win-arcade window, so nothing about it
   changed. */
A.games.classic = { title: 'ORB RUNNER (CLASSIC)', icon: '\u25CE', external: true,
    desc: 'The original cabinet game.',
    diff: 'CLASSIC', keys: '\u2190 \u2191 \u2193 \u2192 move' };

const Shell = {
    open: false, root: null, canvas: null, ctx: null,
    raf: null, last: 0, state: 'MENU', sel: 0, game: null, gameId: null,
    diff: 1, stars: mkStars(70), t: 0, toast: null, toastT: 0, scan: true,

    /* ---------- DOM ---------- */
    build() {
        if (this.root) return;
        const r = document.createElement('div');
        r.id = 'cyber-arcade';
        r.innerHTML =
          '<div class="ca-frame">' +
            '<div class="ca-bar">' +
              '<span class="ca-logo">CYBERCRITTERS ARCADE</span>' +
              '<div class="ca-aud">' +
                '<button class="ca-ab" data-a="mute" title="Mute">♪</button>' +
                '<label>MUS<input type="range" min="0" max="100" data-a="music"></label>' +
                '<label>SFX<input type="range" min="0" max="100" data-a="sfx"></label>' +
                '<button class="ca-ab" data-a="scan" title="Scanlines">▤</button>' +
                '<button class="ca-ab ca-x" data-a="close">✕</button>' +
              '</div>' +
            '</div>' +
            '<div class="ca-screen"><canvas width="' + W + '" height="' + H + '"></canvas>' +
              '<div class="ca-scan"></div></div>' +
            '<div class="ca-pad">' +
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
        // virtual pad - pointer events so it works for mouse and touch
        r.querySelectorAll('[data-k]').forEach(btn => {
            const k = btn.getAttribute('data-k');
            const dn = (e) => { e.preventDefault(); Audio.resume(); Input.setVirtual(k, true); };
            const up = (e) => { e.preventDefault(); Input.setVirtual(k, false); };
            btn.addEventListener('pointerdown', dn);
            btn.addEventListener('pointerup', up);
            btn.addEventListener('pointerleave', up);
            btn.addEventListener('pointercancel', up);
        });
        this._vis = () => {
            if (document.hidden && this.state === 'PLAYING') this.pause(true);
        };
        document.addEventListener('visibilitychange', this._vis);
    },

    isOpen() { return this.open; },

    show() {
        Store.load();
        this.build();
        this.root.classList.add('on');
        this.open = true;
        Input.start(); Input.enabled = true;
        Audio.init(); Audio.resume(); Audio.applyVolumes();
        this.state = 'MENU'; this.sel = 0;
        Audio.playMusic('menu');
        this.last = performance.now();
        if (!this.raf) this.raf = requestAnimationFrame(this.tick.bind(this));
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
        this.gameId = id;
        this.game = new def.cls(def.levels ? this.diff : undefined);
        this.state = 'PLAYING';
        Input.clearPresses();
        Audio.playMusic(this.game.music || id);
    },
    stopGame() {
        if (this.game) { this.game.destroy && this.game.destroy(); this.game = null; }
        this.gameId = null;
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
        this.raf = requestAnimationFrame(this.tick.bind(this));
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

    frame(ctx) {
        px(ctx, 0, 0, W, H, '#050912');
        starfield(ctx, this.stars, 1 / 60, 14);
    },

    menu(ctx, dt) {
        this.frame(ctx);
        const pulse = 0.6 + 0.4 * Math.sin(this.t * 3);
        ctx.save(); ctx.shadowColor = '#ff5fa2'; ctx.shadowBlur = 14 * pulse;
        text(ctx, 'CYBERCRITTERS', W / 2, 16, 16, '#ff5fa2', 'center');
        ctx.restore();
        glowText(ctx, 'A R C A D E', W / 2, 38, 12, '#7df9ff', 'center');

        if (Input.hit('up')) { this.sel = (this.sel + ORDER.length - 1) % ORDER.length; Audio.sfx('blip'); }
        if (Input.hit('down')) { this.sel = (this.sel + 1) % ORDER.length; Audio.sfx('blip'); }
        if (Input.hit('left') || Input.hit('right')) {
            const d = A.games[ORDER[this.sel]];
            if (d.levels) { this.diff = (this.diff + (Input.isDown('left') ? 2 : 1)) % 3; Audio.sfx('blip'); }
        }
        if (Input.hit('start') || Input.hit('fire')) {
            Audio.sfx('select');
            if (A.games[ORDER[this.sel]].external) { this.close(); if (window.openWindow) window.openWindow('win-arcade'); }
            else this.state = 'INFO';
        }
        if (Input.hit('pause')) { Audio.sfx('select'); this.state = 'PROFILE'; }

        const top = 56, rowH = 30;
        for (let i = 0; i < ORDER.length; i++) {
            const id = ORDER[i], d = A.games[id], on = i === this.sel;
            const y = top + i * rowH;
            px(ctx, 22, y, W - 44, rowH - 5, on ? 'rgba(125,249,255,0.16)' : 'rgba(12,22,38,0.75)');
            px(ctx, 22, y, 3, rowH - 5, on ? '#ffe14d' : '#2a4a66');
            text(ctx, d.icon, 34, y + 8, 12, on ? '#ffe14d' : '#5f87a6');
            text(ctx, d.title, 56, y + 5, 9, on ? '#ffffff' : '#9fc4dd');
            ctx.save(); ctx.beginPath(); ctx.rect(52, y, 300, rowH - 6); ctx.clip();
            text(ctx, d.desc, 56, y + 17, 6, on ? '#9fe8ff' : '#5f87a6');
            ctx.restore();
            const hs = Store.high(id);
            text(ctx, hs ? 'BEST ' + hs : 'BEST --', W - 34, y + 5, 7, '#ffe14d', 'right');
            text(ctx, d.levels ? ['EASY','NORMAL','HARD'][this.diff] : d.diff, W - 34, y + 18, 7, '#ff9f4d', 'right');
        }
        text(ctx, '↑↓ select   ENTER play   P profile', W / 2, H - 14, 7, '#7fa8c4', 'center');
    },

    info(ctx, dt) {
        this.frame(ctx);
        const id = ORDER[this.sel], d = A.games[id];
        glowText(ctx, d.title, W / 2, 30, 14, '#ffe14d', 'center');
        text(ctx, d.desc, W / 2, 62, 8, '#9fe8ff', 'center');
        px(ctx, 40, 88, W - 80, 1, '#2a4a66');
        text(ctx, 'CONTROLS', W / 2, 100, 9, '#ff5fa2', 'center');
        text(ctx, d.keys, W / 2, 120, 7, '#cfe9ff', 'center');
        text(ctx, 'ESC / BACK returns to the arcade', W / 2, 140, 7, '#7fa8c4', 'center');
        if (d.levels) text(ctx, 'DIFFICULTY  ' + ['EASY','NORMAL','HARD'][this.diff] + '   (← → to change)',
                           W / 2, 162, 7, '#ff9f4d', 'center');
        const hs = Store.high(id), pl = Store.data.plays[id] || 0;
        text(ctx, 'BEST ' + hs + '    PLAYED ' + pl, W / 2, 190, 8, '#ffe14d', 'center');
        const b = 0.5 + 0.5 * Math.sin(this.t * 5);
        ctx.globalAlpha = 0.55 + b * 0.45;
        text(ctx, 'PRESS ENTER / FIRE TO START', W / 2, 230, 9, '#b4ff5a', 'center');
        ctx.globalAlpha = 1;
        if (d.levels && (Input.hit('left') || Input.hit('right'))) {
            this.diff = (this.diff + (Input.isDown('left') ? 2 : 1)) % 3; Audio.sfx('blip');
        }
        if (Input.hit('start') || Input.hit('fire')) {
            Audio.sfx('select');
            if (d.external) { this.close(); if (window.openWindow) window.openWindow('win-arcade'); }
            else this.startGame(id);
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
            y += 14;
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
})();
