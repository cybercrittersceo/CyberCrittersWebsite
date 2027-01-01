/* ============================================================================
   LEGEND OF IGGY | A Dog's Bravery
   62-second real-time 2D cartoon short film & built-in cinematic media player
   Triggered as a hidden Easter egg from the King of Red Lions collectible.
   Zero external video files, strict CSP safe, 60 FPS deterministic timeline.
   ============================================================================ */
(function () {
    'use strict';

    const DURATION = 62.0; // 01:02 full animated adventure
    const VW = 1280;
    const VH = 720;

    // Scene chapters for timeline markers & smooth choreography
    const CHAPTERS = [
        { t: 0.0,  label: 'I. Adventure Begins' },
        { t: 12.0, label: 'II. The Encounter' },
        { t: 23.0, label: 'III. The Battle' },
        { t: 42.0, label: 'IV. The Victory' },
        { t: 53.0, label: 'V. Title Reveal' }
    ];

    // Synchronized story captions (toggled with CC button)
    const CAPTIONS = [
        { a: 0.5,  b: 4.2,  text: 'Long ago, in a sunlit cyber-meadow of Hyrule...' },
        { a: 4.3,  b: 8.4,  text: 'A brave Boston Terrier answered the call of the wild wind.' },
        { a: 8.5,  b: 11.7, text: 'Iggy-Byte! Hero of the Paw: "BARK! Ready for adventure!"' },
        { a: 12.2, b: 16.0, text: 'Suddenly, storm clouds rolled over the Ancient Temple Ruins...' },
        { a: 16.1, b: 19.6, text: 'GANON-BYTE, the Glitch-King: "MWAHAHA! My Wi-Fi realm now!"' },
        { a: 19.7, b: 22.8, text: 'Iggy gulped... adjusted his little green cap... and stood tall!' },
        { a: 23.2, b: 27.6, text: 'CLANG! Iggy deflected Ganon-Byte\'s glitch fireballs with his Paw Shield!' },
        { a: 27.7, b: 32.8, text: 'SWISH! A leaping cyan blade slash sent the Glitch-King tumbling!' },
        { a: 32.9, b: 37.3, text: 'BOOM! Shockwaves shook the ruins, but Iggy soared right over them!' },
        { a: 37.4, b: 41.8, text: 'His sword pulsed with Golden Paw Power — pure courage awakened!' },
        { a: 42.2, b: 47.2, text: 'GOLDEN SPIN ATTACK!! *ZING — BONK!!*' },
        { a: 47.3, b: 52.6, text: 'Victory! Ganon-Byte burst into harmless confetti and floating hearts!' },
        { a: 53.2, b: 58.8, text: 'Peace returned to the sunlit kingdom, carried on a warm ocean breeze.' },
        { a: 58.9, b: 62.0, text: 'LEGEND OF IGGY — A Dog\'s Bravery.' }
    ];

    // One-shot Foley SFX cues fired strictly on forward playback crossing
    const SFX_CUES = [
        { t: 4.5,  id: 'swordDraw' },
        { t: 7.4,  id: 'equip' },
        { t: 9.8,  id: 'bark' },
        { t: 12.3, id: 'rumble' },
        { t: 14.8, id: 'portal' },
        { t: 16.6, id: 'bossLaugh' },
        { t: 20.8, id: 'resolve' },
        { t: 23.5, id: 'orbCast' },
        { t: 25.4, id: 'clang' },
        { t: 26.8, id: 'clang' },
        { t: 28.4, id: 'slash' },
        { t: 30.2, id: 'bonk' },
        { t: 33.4, id: 'slam' },
        { t: 35.1, id: 'jump' },
        { t: 38.0, id: 'clash' },
        { t: 39.2, id: 'clash' },
        { t: 40.3, id: 'charge' },
        { t: 43.2, id: 'spin' },
        { t: 45.4, id: 'finisher' },
        { t: 47.8, id: 'confetti' },
        { t: 49.4, id: 'fanfare' },
        { t: 54.0, id: 'breeze' },
        { t: 56.2, id: 'titleChime' }
    ];

    // Deterministic math & easing helpers
    const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => {
        const t = clamp((x - a) / (b - a), 0, 1);
        return t * t * (3 - 2 * t);
    };
    const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOut = (t) => {
        t = clamp(t, 0, 1);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };
    const easeBack = (t) => {
        t = clamp(t, 0, 1);
        const c1 = 1.70158, c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };
    const hash = (n) => {
        const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
        return x - Math.floor(x);
    };

    function fmtTime(sec) {
        const s = Math.max(0, Math.floor(sec));
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    function lerpColor(c1, c2, t) {
        t = clamp(t, 0, 1);
        const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
        const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
        const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
        const bl = Math.round(lerp(a & 255, b & 255, t));
        return 'rgb(' + r + ',' + g + ',' + bl + ')';
    }

    /* ========================================================================
       PROCEDURAL ORCHESTRAL SOUNDTRACK + SYNCHRONIZED FOLEY (Web Audio API)
       ======================================================================== */
    const Sound = {
        ctx: null,
        master: null,
        musicBus: null,
        sfxBus: null,
        volume: 0.78,
        muted: false,
        lastStep: -1,
        barkBuf: null,
        barkLoading: false,
        noiseBuf: null,

        ensure() {
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();
                this.master = this.ctx.createGain();
                this.master.gain.value = this.muted ? 0 : this.volume * 0.55;
                this.master.connect(this.ctx.destination);

                this.musicBus = this.ctx.createGain();
                this.musicBus.gain.value = 0.68;
                this.musicBus.connect(this.master);

                this.sfxBus = this.ctx.createGain();
                this.sfxBus.gain.value = 0.92;
                this.sfxBus.connect(this.master);

                // Shared white noise buffer for sword swishes, wind & explosions
                const len = Math.floor(this.ctx.sampleRate * 1.2);
                const nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
                const data = nb.getChannelData(0);
                for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
                this.noiseBuf = nb;
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            if (!this.barkBuf && !this.barkLoading && typeof fetch === 'function') {
                this.barkLoading = true;
                fetch('audio/iggy-bark.mp3')
                    .then((r) => (r.ok ? r.arrayBuffer() : null))
                    .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
                    .then((buf) => { if (buf) this.barkBuf = buf; })
                    .catch(() => {});
            }
            return this.ctx;
        },

        setVolume(v, muted) {
            this.volume = clamp(v, 0, 1);
            if (typeof muted === 'boolean') this.muted = muted;
            if (this.master && this.ctx) {
                this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.55, this.ctx.currentTime, 0.02);
            }
        },

        note(freq, dur, vol, type, bus, slideTo) {
            const ctx = this.ctx;
            if (!ctx || !freq) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = type || 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + Math.min(0.025, dur * 0.25));
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            osc.connect(g);
            g.connect(bus || this.musicBus);
            osc.start(now);
            osc.stop(now + dur + 0.03);
        },

        noise(dur, vol, filterFreq, type, endFreq) {
            const ctx = this.ctx;
            if (!ctx || !this.noiseBuf) return;
            const now = ctx.currentTime;
            const src = ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            const f = ctx.createBiquadFilter();
            f.type = type || 'bandpass';
            f.frequency.setValueAtTime(filterFreq || 1200, now);
            if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + dur);
            f.Q.value = 2.0;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            src.connect(f);
            f.connect(g);
            g.connect(this.sfxBus);
            src.start(now);
            src.stop(now + dur + 0.02);
        },

        // Timeline-synced musical score (plays exact scene music even after seeking!)
        tickMusic(t) {
            const ctx = this.ensure();
            if (!ctx) return;

            // Beat grid varies per scene for authentic cinematic pacing
            const stepLen = t < 12 ? 0.26 : (t < 23 ? 0.34 : (t < 42 ? 0.16 : (t < 53 ? 0.22 : 0.42)));
            const step = Math.floor(t / stepLen);
            if (step === this.lastStep) return;
            this.lastStep = step;

            if (t < 12) {
                // Scene 1: Bright Wind-Waker / Hyrule Meadow adventure theme (D major)
                const mel = [587.33, 0, 659.25, 739.99, 880, 0, 739.99, 659.25, 587.33, 0, 440, 587.33, 659.25, 739.99, 880, 1174.66];
                const bass = [146.83, 146.83, 185, 185, 196, 196, 220, 220];
                const m = mel[step % mel.length];
                const b = bass[Math.floor(step / 2) % bass.length];
                if (m) this.note(m, 0.28, 0.18, 'triangle', this.musicBus);
                if (step % 2 === 0) this.note(b, 0.42, 0.16, 'sine', this.musicBus);
                if (step % 4 === 0) this.note(m ? m * 0.5 : 293.66, 0.38, 0.09, 'sine', this.musicBus);
            } else if (t < 23) {
                // Scene 2: Dramatic playful villain motif (D minor)
                const bass = [73.42, 73.42, 77.78, 73.42, 87.31, 82.41, 69.3, 73.42];
                const stab = [293.66, 311.13, 349.23, 329.63];
                this.note(bass[step % bass.length], 0.36, 0.22, 'sawtooth', this.musicBus);
                if (step % 4 === 0) {
                    const s = stab[Math.floor(step / 4) % stab.length];
                    this.note(s, 0.52, 0.11, 'square', this.musicBus);
                    this.note(s * 1.498, 0.52, 0.09, 'triangle', this.musicBus);
                }
            } else if (t < 42) {
                // Scene 3: Energetic boss battle theme (16th-note pulse, A minor / D minor)
                const arp = [293.66, 349.23, 440, 587.33, 523.25, 440, 349.23, 329.63, 293.66, 440, 523.25, 659.26, 698.46, 587.33, 440, 392];
                const lead = [0, 0, 587.33, 0, 698.46, 659.25, 587.33, 0, 523.25, 0, 587.33, 659.26, 880, 0, 783.99, 698.46];
                this.note(arp[step % arp.length] * 0.5, 0.17, 0.14, 'sawtooth', this.musicBus);
                const l = lead[step % lead.length];
                if (l) this.note(l, 0.22, 0.17, 'square', this.musicBus);
                if (step % 2 === 0) this.note(125, 0.11, 0.24, 'sine', this.musicBus, 42);
                else this.noise(0.06, 0.06, 4200, 'highpass');
            } else if (t < 53) {
                // Scene 4: Golden Spin victory & celebration (D major triumphant!)
                const fan = [587.33, 739.99, 880, 1174.66, 880, 1174.66, 1479.98, 1174.66];
                const chd = [293.66, 369.99, 440, 587.33];
                const f = fan[step % fan.length];
                this.note(f, 0.26, 0.18, 'triangle', this.musicBus);
                if (step % 4 === 0) {
                    const c = chd[Math.floor(step / 4) % chd.length];
                    this.note(c, 0.55, 0.12, 'sawtooth', this.musicBus);
                }
            } else {
                // Scene 5: Warm sunset Kingdom reprise & ending chord
                if (t < 58.6) {
                    const notes = [587.33, 739.99, 880, 1108.73, 1174.66, 880, 739.99, 659.25];
                    const n = notes[step % notes.length];
                    this.note(n, 0.65, 0.14, 'sine', this.musicBus);
                    this.note(n * 0.5, 0.72, 0.10, 'triangle', this.musicBus);
                } else if (step === Math.floor(58.6 / 0.42)) {
                    [293.66, 369.99, 440, 587.33, 659.25].forEach((hz) => {
                        this.note(hz, 2.8, 0.12, 'triangle', this.musicBus);
                    });
                }
            }
        },

        playCue(id) {
            const ctx = this.ensure();
            if (!ctx) return;
            switch (id) {
                case 'swordDraw':
                    this.noise(0.45, 0.18, 2200, 'highpass', 6200);
                    this.note(587.33, 0.35, 0.16, 'triangle', this.sfxBus, 1174.66);
                    break;
                case 'equip':
                    this.note(440, 0.12, 0.16, 'square', this.sfxBus);
                    setTimeout(() => this.note(659.25, 0.14, 0.16, 'square', this.sfxBus), 70);
                    setTimeout(() => this.note(880, 0.25, 0.18, 'triangle', this.sfxBus), 145);
                    break;
                case 'bark':
                    if (this.barkBuf) {
                        const s = ctx.createBufferSource();
                        s.buffer = this.barkBuf;
                        const g = ctx.createGain();
                        g.gain.value = 0.75;
                        s.connect(g); g.connect(this.sfxBus);
                        s.start();
                    } else {
                        this.note(420, 0.12, 0.24, 'sawtooth', this.sfxBus, 240);
                        setTimeout(() => this.note(460, 0.10, 0.2, 'sawtooth', this.sfxBus, 280), 150);
                    }
                    break;
                case 'rumble':
                    this.noise(1.1, 0.24, 180, 'lowpass', 90);
                    break;
                case 'portal':
                    this.note(120, 0.9, 0.22, 'sawtooth', this.sfxBus, 420);
                    this.noise(0.7, 0.16, 800, 'bandpass', 2400);
                    break;
                case 'bossLaugh':
                    [260, 220, 195, 165].forEach((f, i) => {
                        setTimeout(() => this.note(f, 0.18, 0.22, 'sawtooth', this.sfxBus, f * 0.78), i * 165);
                    });
                    break;
                case 'resolve':
                    this.note(523.25, 0.18, 0.16, 'triangle', this.sfxBus);
                    setTimeout(() => this.note(783.99, 0.28, 0.18, 'triangle', this.sfxBus), 110);
                    break;
                case 'orbCast':
                    this.note(780, 0.3, 0.16, 'sine', this.sfxBus, 220);
                    break;
                case 'clang':
                    this.note(1520, 0.28, 0.22, 'triangle', this.sfxBus, 1280);
                    this.note(2280, 0.22, 0.15, 'square', this.sfxBus);
                    this.noise(0.08, 0.15, 5000, 'highpass');
                    break;
                case 'slash':
                    this.noise(0.22, 0.25, 3200, 'bandpass', 750);
                    this.note(680, 0.16, 0.12, 'sawtooth', this.sfxBus, 240);
                    break;
                case 'bonk':
                    this.note(340, 0.16, 0.26, 'square', this.sfxBus, 110);
                    setTimeout(() => this.note(880, 0.12, 0.12, 'sine', this.sfxBus, 1320), 60);
                    break;
                case 'slam':
                    this.note(130, 0.55, 0.34, 'sine', this.sfxBus, 32);
                    this.noise(0.45, 0.24, 320, 'lowpass', 70);
                    break;
                case 'jump':
                    this.note(280, 0.24, 0.18, 'sine', this.sfxBus, 740);
                    break;
                case 'clash':
                    this.note(1960, 0.18, 0.18, 'triangle', this.sfxBus, 1380);
                    this.noise(0.09, 0.18, 4400, 'highpass');
                    break;
                case 'charge':
                    this.note(220, 1.4, 0.20, 'sawtooth', this.sfxBus, 1080);
                    break;
                case 'spin':
                    this.noise(0.85, 0.24, 900, 'bandpass', 4800);
                    this.note(440, 0.85, 0.20, 'triangle', this.sfxBus, 1320);
                    break;
                case 'finisher':
                    this.note(140, 0.65, 0.36, 'sine', this.sfxBus, 38);
                    this.noise(0.6, 0.28, 1200, 'bandpass', 240);
                    setTimeout(() => this.note(1174.66, 0.55, 0.22, 'triangle', this.sfxBus), 110);
                    break;
                case 'confetti':
                    [784, 988, 1175, 1568, 1976].forEach((f, i) => {
                        setTimeout(() => this.note(f, 0.24, 0.15, 'sine', this.sfxBus), i * 65);
                    });
                    break;
                case 'fanfare':
                    [587.33, 587.33, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
                        const dt = [0, 140, 280, 420, 580, 820][i];
                        setTimeout(() => this.note(f, i === 5 ? 0.9 : 0.18, 0.22, 'triangle', this.sfxBus), dt);
                    });
                    break;
                case 'breeze':
                    this.noise(1.1, 0.08, 950, 'bandpass', 1800);
                    break;
                case 'titleChime':
                    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
                        setTimeout(() => this.note(f, 1.4, 0.15, 'sine', this.sfxBus), i * 110);
                    });
                    break;
            }
        }
    };

    /* ========================================================================
       CARTOON ART & CHARACTER RENDERERS
       ======================================================================== */

    function drawCloud(ctx, x, y, s, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.arc(34, -14, 42, 0, Math.PI * 2);
        ctx.arc(76, -4, 34, 0, Math.PI * 2);
        ctx.arc(-30, 8, 26, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawSparkle(ctx, x, y, r, color, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.quadraticCurveTo(0, 0, 0, r);
        ctx.quadraticCurveTo(0, 0, -r, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawHeart(ctx, x, y, s, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.bezierCurveTo(-18, -8, -22, -24, -10, -24);
        ctx.bezierCurveTo(-3, -24, 0, -18, 0, -15);
        ctx.bezierCurveTo(0, -18, 3, -24, 10, -24);
        ctx.bezierCurveTo(22, -24, 18, -8, 0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawComicText(ctx, text, x, y, size, fill, stroke, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot || 0);
        ctx.font = '900 ' + Math.round(size) + 'px "Trebuchet MS", "Arial Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(5, size * 0.16);
        ctx.strokeStyle = stroke || '#0f172a';
        ctx.strokeText(text, 0, 0);
        ctx.fillStyle = fill || '#fde047';
        ctx.fillText(text, 0, 0);
        ctx.restore();
    }

    // Adorable Boston Terrier Iggy-Byte dressed as Link!
    function drawIggyLink(ctx, x, y, o) {
        o = o || {};
        const sc = o.scale || 1;
        const flip = o.flip ? -1 : 1;
        const t = o.t || 0;
        const walk = o.walk || 0;
        const expr = o.expr || 'happy'; // happy, brave, shock, bark, win, hurt
        const hasGear = o.hasGear !== false;
        const hasSword = o.hasSword !== false;
        const swordAng = o.swordAng !== undefined ? o.swordAng : -0.55;
        const shieldUp = !!o.shieldUp;
        const spin = o.spin || 0;
        const squashX = o.squashX || 1;
        const squashY = o.squashY || 1;
        const glow = o.glow || 0;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(flip * sc * squashX, sc * squashY);

        // Optional golden courage aura
        if (glow > 0.01) {
            const ag = ctx.createRadialGradient(0, -56, 8, 0, -56, 110 + glow * 35);
            ag.addColorStop(0, 'rgba(254,240,138,' + (0.65 * glow) + ')');
            ag.addColorStop(0.55, 'rgba(56,189,248,' + (0.35 * glow) + ')');
            ag.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.arc(0, -56, 110 + glow * 35, 0, Math.PI * 2);
            ctx.fill();
        }

        // Ground shadow (skipped when high in air via o.noShadow)
        if (!o.noShadow) {
            ctx.fillStyle = 'rgba(15,23,42,0.28)';
            ctx.beginPath();
            ctx.ellipse(0, 4, 42, 11, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Golden Spin Attack vortex ring
        if (spin > 0.01) {
            ctx.save();
            ctx.translate(0, -48);
            ctx.strokeStyle = 'rgba(253,224,71,' + spin + ')';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.ellipse(0, 0, 128, 36, Math.sin(t * 24) * 0.14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(56,189,248,' + spin + ')';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.ellipse(0, 0, 148, 42, -Math.sin(t * 18) * 0.18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Fluttering rear green cape/scarf when gear equipped
        if (hasGear) {
            ctx.fillStyle = '#15803d';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-22, -52);
            const fl = Math.sin(t * 12) * 10;
            ctx.quadraticCurveTo(-56, -42 + fl, -74, -18 + fl * 0.7);
            ctx.quadraticCurveTo(-52, -16, -24, -24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        }

        // Back legs (sleek cuffed brown Link boots when geared, crisp white Boston paws otherwise!)
        const l1 = Math.sin(walk) * 9;
        const l2 = -Math.sin(walk) * 9;
        const drawLeg = (lx, ly, colTop) => {
            ctx.save();
            ctx.lineWidth = 2.8;
            ctx.strokeStyle = '#0f172a';
            if (hasGear) {
                // Upper dark leg + fitted brown Link boot + rolled leather cuff
                ctx.fillStyle = colTop;
                ctx.beginPath();
                ctx.roundRect(lx - 7.5, ly - 24, 15, 13, 6);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#92400e';
                ctx.beginPath();
                ctx.roundRect(lx - 8, ly - 15, 16, 13, 5);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#b45309';
                ctx.beginPath();
                ctx.roundRect(lx - 9.5, ly - 16.5, 19, 5, 2.5);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#78350f';
                ctx.beginPath();
                ctx.ellipse(lx + 4, ly - 2.5, 10.5, 5.5, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            } else {
                ctx.fillStyle = colTop;
                ctx.beginPath();
                ctx.roundRect(lx - 8, ly - 23, 16, 20, 7);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.ellipse(lx + 3.5, ly - 2.5, 10.5, 6.2, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };
        drawLeg(-16 + l2, 2, '#1e293b');
        drawLeg(14 + l1, 2, '#1e293b');

        // Body — tailored tapered Link tunic hugging Iggy's exact torso (or sleek Boston tuxedo!)
        ctx.save();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.2;
        if (hasGear) {
            // Cream undershirt collar peeks gently behind neck
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.ellipse(0, -54, 18, 9, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            // Tailored green tunic curving smoothly down into a subtle flared hem
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.moveTo(-25, -52);
            ctx.quadraticCurveTo(-31, -35, -31, -24);
            ctx.lineTo(-34, -14);
            ctx.quadraticCurveTo(0, -9, 34, -14);
            ctx.lineTo(31, -24);
            ctx.quadraticCurveTo(31, -35, 25, -52);
            ctx.quadraticCurveTo(0, -58, -25, -52);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Subtle sunlit left-shoulder highlight on tunic
            ctx.fillStyle = 'rgba(134,239,172,0.22)';
            ctx.beginPath();
            ctx.ellipse(-10, -40, 11, 14, -0.2, 0, Math.PI * 2);
            ctx.fill();
            // Rounded green tunic sleeves wrapping the shoulders
            ctx.fillStyle = '#15803d';
            ctx.beginPath(); ctx.ellipse(-25, -45, 9.5, 11, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(25, -45, 9.5, 11, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Clean V-neck collar showing Iggy's crisp white Boston chest blaze inside!
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(-10, -54);
            ctx.quadraticCurveTo(0, -42, 10, -54);
            ctx.lineTo(6, -34);
            ctx.quadraticCurveTo(0, -29, -6, -34);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-11, -54); ctx.lineTo(0, -35); ctx.lineTo(11, -54);
            ctx.stroke();
            // Diagonal leather sword strap anchored tightly inside tunic silhouette
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-19, -52);
            ctx.lineTo(18, -26);
            ctx.stroke();
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-19, -52);
            ctx.lineTo(18, -26);
            ctx.stroke();
            // Fitted curved leather adventurer belt following torso belly arc!
            ctx.fillStyle = '#78350f';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(-31, -28);
            ctx.quadraticCurveTo(0, -22, 31, -28);
            ctx.lineTo(31, -20);
            ctx.quadraticCurveTo(0, -14, -31, -20);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Embossed golden buckle right at belly center
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.roundRect(-8, -26.5, 16, 11.5, 2.5);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#a16207';
            ctx.fillRect(-3.5, -23.5, 7, 5.5);
        } else {
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.ellipse(0, -34, 30, 26, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            // Crisp white Boston chest blaze
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(-10, -56);
            ctx.quadraticCurveTo(0, -40, 10, -56);
            ctx.quadraticCurveTo(15, -34, 0, -22);
            ctx.quadraticCurveTo(-15, -34, -10, -56);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        // Front paws (now cleanly styled without the leaked 6px brown strap stroke!)
        drawLeg(-11 + l1, 4, '#111827');
        drawLeg(18 + l2, 4, '#111827');

        // ---- HEAD: Unmistakable adorable Boston Terrier with properly fitted Link cap! ----
        ctx.save();
        ctx.translate(2, -78);
        const headBob = expr === 'shock' ? -4 : (o.headTilt || 0);
        ctx.rotate(headBob * 0.04);

        // Rear floppy drooping tail of Link's green cap (sits gracefully behind head & ears!)
        if (hasGear) {
            const hWave = Math.sin(t * 6.5) * 6;
            ctx.fillStyle = '#15803d';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-8, -26);
            ctx.quadraticCurveTo(-36, -54 + hWave * 0.5, -70, -22 + hWave);
            ctx.quadraticCurveTo(-48, -10 + hWave * 0.4, -20, -14);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        }

        // Pointed Boston Terrier bat-ears (peeking adorably past either side of the cap!)
        const earDroop = expr === 'shock' ? 0.35 : (expr === 'hurt' ? 0.5 : 0);
        const drawEar = (ex, ang) => {
            ctx.save();
            ctx.translate(ex, -14);
            ctx.rotate(ang);
            ctx.fillStyle = '#111827';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-11, 8);
            ctx.quadraticCurveTo(-10, -28, 0, -32);
            ctx.quadraticCurveTo(12, -25, 11, 8);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f48fb1';
            ctx.beginPath();
            ctx.moveTo(-5.5, 4);
            ctx.quadraticCurveTo(-4.5, -18, 0, -22);
            ctx.quadraticCurveTo(5.5, -16, 5.5, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        };
        drawEar(-23, -0.46 - earDroop);
        drawEar(23, 0.46 + earDroop);

        // Rounded Boston head
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 29, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Crisp classic white Boston Terrier blaze & muzzle mask
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(-8, -28);
        ctx.quadraticCurveTo(0, -30, 8, -28);
        ctx.lineTo(10, -2);
        ctx.quadraticCurveTo(22, 4, 20, 18);
        ctx.quadraticCurveTo(0, 30, -20, 18);
        ctx.quadraticCurveTo(-22, 4, -10, -2);
        ctx.closePath();
        ctx.fill();

        // Cute expressive eyes
        const blink = (Math.sin(t * 0.9) > 0.985 && expr === 'happy');
        const drawEye = (ex, ey) => {
            if (blink || expr === 'win') {
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3.5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(ex, ey + 2, 7.5, Math.PI * 1.1, Math.PI * 1.9);
                ctx.stroke();
                return;
            }
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.6;
            const er = expr === 'shock' ? 11 : 9.5;
            ctx.beginPath();
            ctx.arc(ex, ey, er, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            const pr = expr === 'shock' ? 4.2 : 5.8;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(ex + (expr === 'brave' ? 1.8 : 0.8), ey + 0.5, pr, 0, Math.PI * 2);
            ctx.fill();
            // Twin glossy highlights
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex - 2.2, ey - 2.8, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(ex + 2.5, ey + 2.6, 1.4, 0, Math.PI * 2);
            ctx.fill();
        };
        drawEye(-14, -4);
        drawEye(14, -4);

        // Eyebrows for expressive cartoon acting!
        if (expr === 'brave' || expr === 'bark') {
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 3.6;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-24, -18); ctx.lineTo(-7, -12); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(24, -18); ctx.lineTo(7, -12); ctx.stroke();
        } else if (expr === 'shock') {
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(-14, -19, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
            ctx.beginPath(); ctx.arc(14, -19, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        }

        // Adorable shiny black button nose
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(0, 8, 8.5, 5.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(-2.5, 6.2, 3, 1.8, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Expressive mouth
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        if (expr === 'bark') {
            ctx.fillStyle = '#fb7185';
            ctx.beginPath();
            ctx.ellipse(0, 19, 8, 7, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        } else if (expr === 'shock') {
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.ellipse(0, 19, 5.5, 6.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(-9, 15);
            ctx.quadraticCurveTo(-4, 21, 0, 16);
            ctx.quadraticCurveTo(4, 21, 9, 15);
            ctx.stroke();
            if (expr === 'happy' || expr === 'win') {
                // Happy rosy cheeks + little pink tongue!
                ctx.fillStyle = 'rgba(251,113,133,0.45)';
                ctx.beginPath(); ctx.ellipse(-18, 12, 6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.ellipse(18, 12, 6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fb7185';
                ctx.beginPath(); ctx.ellipse(0, 21, 4.5, 5, 0, 0, Math.PI); ctx.fill();
            }
        }

        // Front fitted green Link adventurer cap sitting snugly ON TOP of Iggy's forehead between ears!
        if (hasGear) {
            ctx.save();
            // Soft bright cap crown peaking cleanly between ears
            ctx.fillStyle = '#16a34a';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(-25, -18);
            ctx.quadraticCurveTo(-20, -40, 2, -41);
            ctx.quadraticCurveTo(22, -39, 25, -18);
            ctx.quadraticCurveTo(0, -24, -25, -18);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Sunlit top crease highlight
            ctx.fillStyle = 'rgba(134,239,172,0.34)';
            ctx.beginPath();
            ctx.ellipse(-6, -30, 10, 5.5, -0.35, 0, Math.PI * 2);
            ctx.fill();
            // Folded rolled brim hugging Iggy's forehead!
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.moveTo(-28, -16);
            ctx.quadraticCurveTo(0, -26, 28, -16);
            ctx.lineTo(26, -10);
            ctx.quadraticCurveTo(0, -19, -26, -10);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }
        ctx.restore();

        // Hylian / Cyber-Paw Shield (front arm when raised or carried on side!)
        if (hasGear) {
            ctx.save();
            ctx.translate(shieldUp ? 36 : -26, shieldUp ? -46 : -34);
            ctx.rotate(shieldUp ? 0.08 : -0.18);
            const sScale = shieldUp ? 1.15 : 0.85;
            ctx.scale(sScale, sScale);
            ctx.fillStyle = '#1d4ed8';
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-20, -24);
            ctx.lineTo(20, -24);
            ctx.lineTo(22, 4);
            ctx.quadraticCurveTo(0, 32, 0, 32);
            ctx.quadraticCurveTo(-22, 4, -20, -24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Golden Triforce-inspired trio of glowing triangles!
            ctx.fillStyle = '#facc15';
            const tri = (tx, ty) => {
                ctx.beginPath(); ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + 6.5, ty + 4); ctx.lineTo(tx - 6.5, ty + 4); ctx.closePath(); ctx.fill();
            };
            tri(0, -10); tri(-6.8, 2); tri(6.8, 2);
            // Tiny crimson cyber-wing accent
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(0, 15, 5.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // Cyber-Master Sword drawn clearly in front to the right of Iggy!
        if (hasSword) {
            ctx.save();
            const sx = expr === 'win' ? 46 : 42;
            const sy = expr === 'win' ? -72 : -40;
            const sAng = expr === 'win' ? 0.14 : (swordAng < 0 ? Math.max(0.28, -swordAng * 0.55) : swordAng);
            ctx.translate(sx, sy);
            ctx.rotate(sAng);
            ctx.shadowColor = glow > 0.3 ? '#fde047' : '#38bdf8';
            ctx.shadowBlur = glow > 0.3 ? 18 : 10;
            ctx.fillStyle = glow > 0.3 ? '#fef08a' : '#bae6fd';
            ctx.strokeStyle = '#0c4a6e';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-5.5, 0);
            ctx.lineTo(-7.5, -78);
            ctx.lineTo(0, -96);
            ctx.lineTo(7.5, -78);
            ctx.lineTo(5.5, 0);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = glow > 0.3 ? '#f59e0b' : '#0284c7';
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -78); ctx.stroke();
            // Winged Hylian crossguard
            ctx.fillStyle = '#4f46e5';
            ctx.strokeStyle = '#1e1b4b';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-22, -4); ctx.lineTo(-10, 4); ctx.lineTo(10, 4); ctx.lineTo(22, -4);
            ctx.lineTo(14, -10); ctx.lineTo(-14, -10);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Grip & pommel
            ctx.fillStyle = '#166534';
            ctx.fillRect(-4, 4, 8, 16);
            ctx.strokeRect(-4, 4, 8, 16);
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(0, 22, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // Sweat drop when startled
        if (expr === 'shock') {
            ctx.fillStyle = '#7dd3fc';
            ctx.strokeStyle = '#0369a1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-36, -110);
            ctx.quadraticCurveTo(-45, -94, -36, -90);
            ctx.quadraticCurveTo(-27, -94, -36, -110);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    // Playful, colorful Zelda-inspired Demon Boss: GANON-BYTE, the Glitch-King!
    function drawGanonByte(ctx, x, y, o) {
        o = o || {};
        const sc = o.scale || 1;
        const t = o.t || 0;
        const expr = o.expr || 'grin'; // grin, laugh, hurt, dizzy, roar
        const hit = o.hit || 0;
        const alpha = o.alpha !== undefined ? o.alpha : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.scale(sc, sc);

        // Ground shadow
        ctx.fillStyle = 'rgba(15,23,42,0.36)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 92, 20, 0, 0, Math.PI * 2);
        ctx.fill();

        // Swirling starry dark cape behind boss
        const cw = Math.sin(t * 5.2) * 18;
        ctx.fillStyle = '#3b0764';
        ctx.strokeStyle = '#0f0518';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-72, -138);
        ctx.quadraticCurveTo(-132 + cw, -68, -118 + cw * 1.2, 4);
        ctx.lineTo(118 - cw * 1.2, 4);
        ctx.quadraticCurveTo(132 - cw, -68, 72, -138);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Orbiting colorful glitch cubes
        for (let i = 0; i < 4; i++) {
            const a = t * 2.2 + i * Math.PI * 0.5;
            const ox = Math.cos(a) * 118;
            const oy = -104 + Math.sin(a * 1.4) * 32;
            ctx.fillStyle = i % 2 === 0 ? '#00f3ff' : '#ff2ec4';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(t * 2.5 + i);
            ctx.fillRect(-10, -10, 20, 20);
            ctx.strokeRect(-10, -10, 20, 20);
            ctx.restore();
        }

        // Chunky chubby cartoon demon torso (flashes bright cream on hit!)
        const bodyCol = hit > 0.25 ? '#fef08a' : '#7e22ce';
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = '#1e0a36';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, -86, 86, 82, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Crimson armored belly plate with glowing cyan glitch rune
        ctx.fillStyle = '#be123c';
        ctx.beginPath();
        ctx.ellipse(0, -70, 56, 48, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(0, -96); ctx.lineTo(18, -72); ctx.lineTo(0, -48); ctx.lineTo(-18, -72);
        ctx.closePath(); ctx.fill();

        // Expressive chunky arms
        const armRaise = expr === 'roar' || expr === 'laugh' ? -32 : (Math.sin(t * 4) * 10);
        const drawArm = (side) => {
            ctx.save();
            ctx.translate(side * 86, -108);
            ctx.rotate(side * (0.35 + armRaise * 0.015));
            ctx.fillStyle = bodyCol;
            ctx.beginPath();
            ctx.roundRect(-22, -16, 44, 72, 22);
            ctx.fill(); ctx.stroke();
            // Golden cuff
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-24, 34, 48, 12);
            ctx.strokeRect(-24, 34, 48, 12);
            // Big silly fist
            ctx.fillStyle = '#a855f7';
            ctx.beginPath(); ctx.arc(0, 56, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        };
        drawArm(-1);
        drawArm(1);

        // Head + curved cartoon boar/demon horns + floating gold crown!
        ctx.save();
        ctx.translate(0, -168 + (expr === 'laugh' ? Math.sin(t * 22) * 7 : 0));
        // Horns
        const drawHorn = (side) => {
            ctx.fillStyle = '#fde68a';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(side * 34, -18);
            ctx.quadraticCurveTo(side * 76, -34, side * 66, -78);
            ctx.quadraticCurveTo(side * 46, -54, side * 20, -28);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        };
        drawHorn(-1); drawHorn(1);

        // Face oval
        ctx.fillStyle = hit > 0.25 ? '#fef08a' : '#9333ea';
        ctx.strokeStyle = '#1e0a36';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56, 46, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Jagged golden crown
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-34, -36); ctx.lineTo(-26, -66); ctx.lineTo(-10, -48); ctx.lineTo(0, -74);
        ctx.lineTo(10, -48); ctx.lineTo(26, -66); ctx.lineTo(34, -36);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(0, -50, 6, 0, Math.PI * 2); ctx.fill();

        // Eyes (glowing amber OR comical X / swirl dizzy eyes!)
        const drawBossEye = (ex) => {
            if (expr === 'dizzy' || expr === 'hurt') {
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.moveTo(ex - 9, -15); ctx.lineTo(ex + 9, 1); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(ex + 9, -15); ctx.lineTo(ex - 9, 1); ctx.stroke();
            } else {
                ctx.fillStyle = '#fef08a';
                ctx.strokeStyle = '#450a0a';
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.ellipse(ex, -8, 13, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#dc2626';
                ctx.beginPath(); ctx.arc(ex - 2, -7, 5, 0, Math.PI * 2); ctx.fill();
            }
        };
        drawBossEye(-20); drawBossEye(20);

        // Fierce-yet-funny eyebrows
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-36, -24); ctx.lineTo(-8, -15); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(36, -24); ctx.lineTo(8, -15); ctx.stroke();

        // Playful snout & goofy little upward tusks!
        ctx.fillStyle = '#f472b6';
        ctx.strokeStyle = '#1e0a36';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(0, 14, 22, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4a044e';
        ctx.beginPath(); ctx.arc(-8, 13, 3.8, 0, Math.PI * 2); ctx.arc(8, 13, 3.8, 0, Math.PI * 2); ctx.fill();

        // Big open grin / roar + tusks
        ctx.fillStyle = '#1e0a36';
        ctx.beginPath();
        ctx.ellipse(0, 31, expr === 'laugh' || expr === 'roar' ? 24 : 18, expr === 'laugh' || expr === 'roar' ? 12 : 6, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath(); ctx.moveTo(-16, 26); ctx.lineTo(-10, 12); ctx.lineTo(-4, 26); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(16, 26); ctx.lineTo(10, 12); ctx.lineTo(4, 26); ctx.closePath(); ctx.fill();

        // Circling dizzy stars when bonked!
        if (expr === 'dizzy') {
            for (let i = 0; i < 4; i++) {
                const a = t * 5 + i * Math.PI * 0.5;
                drawSparkle(ctx, Math.cos(a) * 58, -76 + Math.sin(a) * 14, 13, '#fde047', t * 4);
            }
        }
        ctx.restore();
        ctx.restore();
    }

    // Parallax sunlit meadow & distant castle (Scenes 1, 4 ending, 5)
    function drawMeadowBackdrop(ctx, t, sunsetMix) {
        const sky = ctx.createLinearGradient(0, 0, 0, VH);
        sky.addColorStop(0, lerpColor('#0284c7', '#312e81', sunsetMix));
        sky.addColorStop(0.45, lerpColor('#38bdf8', '#f97316', sunsetMix));
        sky.addColorStop(0.78, lerpColor('#bae6fd', '#fde047', sunsetMix));
        sky.addColorStop(1, lerpColor('#dcfce7', '#fef3c7', sunsetMix));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, VW, VH);

        // Glowing sun & rays
        const sx = lerp(1040, 640, sunsetMix);
        const sy = lerp(138, 340, sunsetMix);
        const sg = ctx.createRadialGradient(sx, sy, 20, sx, sy, 240);
        sg.addColorStop(0, 'rgba(255,251,235,0.95)');
        sg.addColorStop(0.28, 'rgba(253,224,71,0.55)');
        sg.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 240, 0, Math.PI * 2); ctx.fill();

        // Soft drifting clouds
        const cloudCol = lerpColor('#ffffff', '#fed7aa', sunsetMix);
        for (let i = 0; i < 6; i++) {
            const cx = ((i * 260 + t * (12 + i * 2.5)) % (VW + 340)) - 170;
            const cy = 90 + (i % 3) * 58;
            ctx.globalAlpha = 0.78;
            drawCloud(ctx, cx, cy, 0.75 + (i % 3) * 0.25, cloudCol);
        }
        ctx.globalAlpha = 1;

        // Distant fantasy castle silhouette on hill
        ctx.save();
        ctx.translate(930, 392);
        ctx.fillStyle = lerpColor('#64748b', '#4c1d95', sunsetMix);
        ctx.beginPath();
        ctx.moveTo(-90, 90); ctx.lineTo(-90, -10); ctx.lineTo(-60, -10); ctx.lineTo(-60, -78); ctx.lineTo(-42, -112); ctx.lineTo(-24, -78);
        ctx.lineTo(-24, -30); ctx.lineTo(0, -138); ctx.lineTo(24, -30);
        ctx.lineTo(24, -68); ctx.lineTo(44, -98); ctx.lineTo(64, -68); ctx.lineTo(64, -10); ctx.lineTo(92, -10); ctx.lineTo(92, 90);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-6, -98, 12, 18); ctx.fillRect(-48, -56, 8, 12); ctx.fillRect(40, -48, 8, 12);
        ctx.restore();

        // Layered parallax hills
        ctx.fillStyle = lerpColor('#4ade80', '#166534', sunsetMix * 0.65);
        ctx.beginPath(); ctx.moveTo(0, 440);
        ctx.quadraticCurveTo(320, 330, 640, 430);
        ctx.quadraticCurveTo(960, 320, VW, 420);
        ctx.lineTo(VW, VH); ctx.lineTo(0, VH); ctx.closePath(); ctx.fill();

        ctx.fillStyle = lerpColor('#22c55e', '#15803d', sunsetMix * 0.55);
        ctx.beginPath(); ctx.moveTo(0, 495);
        ctx.quadraticCurveTo(420, 425, 860, 505);
        ctx.quadraticCurveTo(1090, 455, VW, 488);
        ctx.lineTo(VW, VH); ctx.lineTo(0, VH); ctx.closePath(); ctx.fill();

        // Foreground vibrant meadow grass
        const fg = ctx.createLinearGradient(0, 520, 0, VH);
        fg.addColorStop(0, lerpColor('#16a34a', '#14532d', sunsetMix * 0.4));
        fg.addColorStop(1, '#064e3b');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 535, VW, VH - 535);

        // Swaying flowers & grass tufts
        for (let i = 0; i < 28; i++) {
            const gx = hash(i * 3.1) * VW;
            const gy = 548 + hash(i * 7.7) * 140;
            const sway = Math.sin(t * 2.8 + i) * 5;
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + sway, gy - 18); ctx.stroke();
            if (i % 3 === 0) {
                ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f472b6';
                ctx.beginPath(); ctx.arc(gx + sway, gy - 19, 4.5, 0, Math.PI * 2); ctx.fill();
            }
        }

        // Drifting golden petals / fireflies
        for (let i = 0; i < 22; i++) {
            const fx = ((hash(i * 11.3) * VW + t * (28 + (i % 4) * 9)) % (VW + 40)) - 20;
            const fy = (hash(i * 5.9) * 520 + Math.sin(t * 2 + i) * 24 + 560) % 580;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.85)' : 'rgba(255,255,255,0.65)';
            ctx.beginPath(); ctx.arc(fx, fy, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
        }
    }

    // Ancient Temple Ruins backdrop (Scenes 2 & 3 battle)
    function drawRuinsBackdrop(ctx, t, clearSkyMix) {
        const sky = ctx.createLinearGradient(0, 0, 0, VH);
        sky.addColorStop(0, lerpColor('#0f0524', '#1d4ed8', clearSkyMix));
        sky.addColorStop(0.52, lerpColor('#4c1d95', '#f97316', clearSkyMix));
        sky.addColorStop(1, lerpColor('#0f172a', '#fde68a', clearSkyMix));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, VW, VH);

        // Dramatic lightning flash occasionally in storm
        if (clearSkyMix < 0.3 && Math.sin(t * 5.7) > 0.96) {
            ctx.fillStyle = 'rgba(224,242,254,0.22)';
            ctx.fillRect(0, 0, VW, VH);
        }

        // Swirling storm clouds
        for (let i = 0; i < 7; i++) {
            const cx = ((i * 220 + t * (22 + i * 3)) % (VW + 360)) - 180;
            drawCloud(ctx, cx, 78 + (i % 3) * 46, 0.95 + (i % 2) * 0.35, lerpColor('#312e81', '#fed7aa', clearSkyMix));
        }

        // Broken mossy columns & glowing rune arches
        const drawPillar = (px, h, broken) => {
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 4;
            ctx.fillRect(px - 28, 540 - h, 56, h);
            ctx.strokeRect(px - 28, 540 - h, 56, h);
            // Glowing cyan runes
            ctx.fillStyle = 'rgba(34,211,238,' + (0.45 + 0.35 * Math.sin(t * 4 + px)) + ')';
            ctx.fillRect(px - 6, 540 - h + 30, 12, Math.max(20, h - 80));
            if (!broken) {
                ctx.fillStyle = '#475569';
                ctx.fillRect(px - 38, 540 - h - 16, 76, 18);
                ctx.strokeRect(px - 38, 540 - h - 16, 76, 18);
            }
        };
        drawPillar(145, 290, false);
        drawPillar(310, 185, true);
        drawPillar(970, 210, true);
        drawPillar(1135, 310, false);

        // Arena stone floor with glowing Triforce-paw circle!
        const fl = ctx.createLinearGradient(0, 520, 0, VH);
        fl.addColorStop(0, '#334155');
        fl.addColorStop(1, '#0f172a');
        ctx.fillStyle = fl;
        ctx.fillRect(0, 526, VW, VH - 526);
        ctx.strokeStyle = 'rgba(56,189,248,0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(640, 598, 430, 44, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(250,204,21,0.32)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(640, 598, 250, 26, 0, 0, Math.PI * 2); ctx.stroke();

        // Floating embers / energy motes
        for (let i = 0; i < 24; i++) {
            const ex = hash(i * 4.3) * VW;
            const ey = VH - ((t * 48 + hash(i * 9.1) * VH) % VH);
            ctx.fillStyle = i % 2 === 0 ? 'rgba(244,114,182,0.75)' : 'rgba(56,189,248,0.75)';
            ctx.beginPath(); ctx.arc(ex + Math.sin(t * 3 + i) * 14, ey, 3 + (i % 3), 0, Math.PI * 2); ctx.fill();
        }
    }

    // Master frame renderer — deterministic function of t ∈ [0, 62.0]
    function renderFrame(ctx, t) {
        ctx.save();
        ctx.clearRect(0, 0, VW, VH);

        // Slight cinematic camera shake helper
        let shakeX = 0, shakeY = 0;
        const addShake = (amp) => {
            shakeX += Math.sin(t * 71) * amp;
            shakeY += Math.cos(t * 89) * amp;
        };

        if (t < 12.0) {
            // ================= SCENE 1: THE ADVENTURE BEGINS =================
            const p = t / 12.0;
            const camZoom = lerp(1.0, 1.08, easeInOut(p));
            ctx.translate(VW / 2, VH / 2);
            ctx.scale(camZoom, camZoom);
            ctx.translate(-VW / 2, -VH / 2);

            drawMeadowBackdrop(ctx, t, 0.0);

            // Pedestal with glowing Cyber-Master Sword (positioned cleanly right of Iggy!)
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
            ctx.fillRect(720, 520, 110, 68); ctx.strokeRect(720, 520, 110, 68);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(706, 510, 138, 18); ctx.strokeRect(706, 510, 138, 18);
            if (t < 4.7) {
                const pg = ctx.createRadialGradient(775, 470, 6, 775, 470, 88);
                pg.addColorStop(0, 'rgba(56,189,248,0.75)');
                pg.addColorStop(1, 'rgba(56,189,248,0)');
                ctx.fillStyle = pg;
                ctx.beginPath(); ctx.arc(775, 470, 88, 0, Math.PI * 2); ctx.fill();
                // Sword planted in pedestal
                ctx.save(); ctx.translate(775, 514);
                ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 3;
                ctx.fillRect(-6, -86, 12, 86); ctx.strokeRect(-6, -86, 12, 86);
                ctx.fillStyle = '#4f46e5'; ctx.fillRect(-24, -92, 48, 12); ctx.strokeRect(-24, -92, 48, 12);
                ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, -110, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
                drawSparkle(ctx, 775 + Math.sin(t * 5) * 32, 440, 14, '#ffffff', t * 3);
            }

            // Iggy trots in, pulls sword, equips Link tunic/hat/shield, strikes pose & barks!
            const ix = t < 4.2 ? lerp(110, 560, easeOut(t / 4.2))
                : (t < 7.2 ? 560 : lerp(560, 540, smooth(7.2, 8.8, t)));
            const hop = t < 4.2 ? Math.abs(Math.sin(t * 9)) * 18
                : (t > 4.2 && t < 5.2 ? Math.sin((t - 4.2) * Math.PI) * 55 : (t > 9.6 && t < 10.4 ? Math.sin((t - 9.6) * Math.PI * 1.25) * 28 : 0));
            const hasSword = t >= 4.7;
            const hasGear = t >= 7.2;
            const swordAng = t < 7.2 ? -0.15 : (t < 9.5 ? lerp(-0.15, -1.0, easeOut((t - 7.2) / 0.6)) : -0.45 + Math.sin(t * 5) * 0.08);
            const expr = t > 9.5 && t < 10.8 ? 'bark' : (t > 4.7 ? 'brave' : 'happy');

            // Sparkly magic transformation puff at 7.1–7.8s!
            if (t > 6.9 && t < 8.0) {
                const gt = (t - 6.9) / 1.1;
                for (let i = 0; i < 12; i++) {
                    const a = (i / 12) * Math.PI * 2 + t * 5;
                    drawSparkle(ctx, ix + Math.cos(a) * (30 + gt * 110), 535 - 55 + Math.sin(a) * (20 + gt * 85), 18 * (1 - gt * 0.5), i % 2 === 0 ? '#fde047' : '#4ade80', t * 6);
                }
            }

            drawIggyLink(ctx, ix, 592 - hop, {
                t, scale: 1.48, walk: t < 4.2 ? t * 14 : 0,
                hasSword, hasGear, swordAng, expr, glow: t > 6.9 && t < 8.4 ? 0.9 : 0.15
            });

            if (t > 9.6 && t < 11.2) {
                drawComicText(ctx, 'BARK!!', ix + 135, 398, 44, '#fef08a', '#0f172a', -0.14);
            }

            // Smooth dark-purple fade at end of Scene 1
            if (t > 11.2) {
                ctx.fillStyle = 'rgba(15,5,36,' + smooth(11.2, 12.0, t) + ')';
                ctx.fillRect(0, 0, VW, VH);
            }

        } else if (t < 23.0) {
            // ================= SCENE 2: THE ENCOUNTER =================
            const lt = t - 12.0;
            if (lt < 1.2) addShake(8 * (1 - lt / 1.2));
            if (lt > 2.4 && lt < 4.0) addShake(10);
            ctx.translate(shakeX, shakeY);
            drawRuinsBackdrop(ctx, t, 0.0);

            // Swirling portal opens & spawns Ganon-Byte!
            const pOpen = smooth(2.0, 3.6, lt);
            if (pOpen > 0.01 && lt < 5.5) {
                const pa = lt > 4.2 ? 1 - smooth(4.2, 5.5, lt) : 1;
                ctx.save();
                ctx.translate(900, 400);
                ctx.scale(pOpen * (1 + Math.sin(t * 14) * 0.06), pOpen);
                ctx.globalAlpha = pa;
                const pg = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
                pg.addColorStop(0, '#00f3ff');
                pg.addColorStop(0.55, '#a855f7');
                pg.addColorStop(1, 'rgba(15,23,42,0)');
                ctx.fillStyle = pg;
                ctx.beginPath(); ctx.ellipse(0, 0, 145, 210, 0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            // Boss emerges with booming laugh!
            if (lt > 2.6) {
                const emerge = easeBack((lt - 2.6) / 1.1);
                drawGanonByte(ctx, 900, lerp(640, 560, emerge), {
                    t, scale: 1.05 * emerge,
                    expr: lt > 4.2 && lt < 6.8 ? 'laugh' : 'grin'
                });
                if (lt > 4.2 && lt < 6.8) {
                    drawComicText(ctx, 'MWAHAHA!!', 880, 215, 52, '#f472b6', '#1e0a36', 0.08);
                }
            }

            // Iggy reacts with cute shock, then turns fierce & determined!
            const expr = lt < 4.0 ? 'happy' : (lt < 8.4 ? 'shock' : 'brave');
            const iHop = lt > 3.6 && lt < 4.1 ? Math.sin((lt - 3.6) / 0.5 * Math.PI) * 58 : 0;
            drawIggyLink(ctx, 290, 578 - iHop, {
                t, scale: 1.38, expr, hasSword: true, hasGear: true,
                swordAng: lt > 8.4 ? -0.95 : -0.45,
                shieldUp: lt > 8.4
            });
            if (lt > 4.2 && lt < 7.6) {
                drawComicText(ctx, 'WHOA!!', 290, 345, 48, '#7dd3fc', '#0f172a', -0.1);
            }

            if (lt < 0.7) {
                ctx.fillStyle = 'rgba(15,5,36,' + (1 - lt / 0.7) + ')';
                ctx.fillRect(0, 0, VW, VH);
            }

        } else if (t < 42.0) {
            // ================= SCENE 3: THE BATTLE (4 CHOREOGRAPHED BEATS!) =================
            const bt = t - 23.0;
            let iggyX = 290, iggyY = 578, bossX = 905, bossY = 560;
            let iggyExpr = 'brave', bossExpr = 'grin', bossHit = 0;
            let swordAng = -0.65, shieldUp = false, iggyGlow = 0.25;
            let iggyFlip = false, squashX = 1, squashY = 1;

            if (bt < 5.0) {
                // BEAT A: Boss shoots fireballs -> Iggy blocks & deflects with Paw Shield!
                if (bt > 2.2 && bt < 2.6) addShake(8);
                if (bt > 3.5 && bt < 3.9) addShake(10);
                shieldUp = bt > 1.8 && bt < 4.3;
                iggyX = bt > 2.2 && bt < 2.6 ? 274 : (bt > 3.6 && bt < 4.0 ? 272 : 292);
                bossExpr = bt < 2.0 ? 'roar' : (bt > 4.0 ? 'hurt' : 'grin');
                if (bt > 4.0) bossHit = 1;
            } else if (bt < 10.0) {
                // BEAT B: Leaping cyan sword slash!
                const ct = bt - 5.0;
                iggyX = ct < 1.3 ? lerp(292, 745, easeOut(ct / 1.3)) : lerp(745, 360, easeInOut(clamp((ct - 2.3) / 1.8, 0, 1)));
                iggyY = ct < 1.5 ? 578 - Math.sin((ct / 1.5) * Math.PI) * 145 : 578;
                swordAng = ct > 0.7 && ct < 1.6 ? lerp(-2.1, 1.3, (ct - 0.7) / 0.9) : -0.65;
                if (ct > 1.1 && ct < 1.65) {
                    addShake(14);
                    bossHit = 1; bossExpr = 'hurt';
                    bossX = lerp(905, 995, (ct - 1.1) / 0.55);
                } else if (ct >= 1.65 && ct < 3.6) {
                    bossX = lerp(995, 915, (ct - 1.65) / 1.95);
                    bossExpr = 'dizzy';
                }
            } else if (bt < 14.5) {
                // BEAT C: Shockwave slam -> high soaring dodge jump!
                const ct = bt - 10.0;
                bossExpr = ct < 1.0 ? 'roar' : 'grin';
                if (ct > 0.4 && ct < 1.1) addShake(15);
                if (ct > 1.1 && ct < 3.0) {
                    const jp = (ct - 1.1) / 1.9;
                    iggyX = lerp(360, 560, jp);
                    iggyY = 578 - Math.sin(jp * Math.PI) * 235;
                    squashX = 0.92; squashY = 1.08;
                    swordAng = -0.35;
                } else {
                    iggyX = ct <= 1.1 ? 360 : 560;
                }
            } else {
                // BEAT D: Rapid sword clashes -> skid back -> Golden Paw Courage Charge!
                const ct = bt - 14.5;
                if (ct < 2.2) {
                    iggyX = 560 + Math.sin(ct * 26) * 26;
                    bossX = 870 + Math.cos(ct * 26) * 18;
                    swordAng = Math.sin(ct * 28) * 1.15;
                    addShake(6);
                } else {
                    const kt = clamp((ct - 2.2) / 0.9, 0, 1);
                    iggyX = lerp(560, 290, easeOut(kt));
                    iggyExpr = ct < 3.1 ? 'hurt' : 'brave';
                    iggyGlow = smooth(2.8, 4.5, ct) * 1.35;
                    swordAng = -0.85;
                    bossExpr = 'grin';
                }
            }

            ctx.translate(shakeX, shakeY);
            drawRuinsBackdrop(ctx, t, 0.0);

            // Beat A: Animated fireballs & deflection sparks
            if (bt < 5.0) {
                const orbDraw = (ox, oy, col) => {
                    const og = ctx.createRadialGradient(ox, oy, 4, ox, oy, 36);
                    og.addColorStop(0, '#fff'); og.addColorStop(0.4, col); og.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(ox, oy, 36, 0, Math.PI * 2); ctx.fill();
                };
                if (bt > 0.6 && bt < 2.3) orbDraw(lerp(820, 345, (bt - 0.6) / 1.7), 495, '#ff2ec4');
                if (bt >= 2.3 && bt < 4.1) orbDraw(lerp(345, 860, (bt - 2.3) / 1.8), 490, '#38bdf8');
                if (bt > 2.2 && bt < 2.75) {
                    drawComicText(ctx, 'CLANG!', 390, 415, 48, '#fde047', '#0f172a', -0.14);
                    drawSparkle(ctx, 355, 495, 34, '#ffffff', t * 8);
                }
                if (bt > 3.9 && bt < 4.7) drawComicText(ctx, 'OOF!', 900, 300, 46, '#fb7185', '#1e0a36', 0.14);
            }

            // Beat B: Glowing cyan sword crescent slash arc!
            if (bt > 5.9 && bt < 6.8) {
                ctx.save();
                ctx.translate(770, 455);
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 22 * (1 - (bt - 5.9) / 0.9);
                ctx.beginPath(); ctx.arc(0, 0, 128, -1.7, 0.85); ctx.stroke();
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 9 * (1 - (bt - 5.9) / 0.9);
                ctx.beginPath(); ctx.arc(0, 0, 128, -1.7, 0.85); ctx.stroke();
                ctx.restore();
                drawComicText(ctx, 'SLASH!!', 780, 300, 52, '#38bdf8', '#0f172a', -0.1);
            }

            // Beat C: Expanding shockwave ring!
            if (bt > 10.4 && bt < 13.0) {
                const sw = (bt - 10.4) / 2.6;
                ctx.strokeStyle = 'rgba(244,114,182,' + (1 - sw) + ')';
                ctx.lineWidth = 14;
                ctx.beginPath(); ctx.ellipse(905, 580, 80 + sw * 820, 26 + sw * 52, 0, 0, Math.PI * 2); ctx.stroke();
                if (bt > 10.4 && bt < 11.4) drawComicText(ctx, 'BOOM!!', 905, 310, 54, '#f472b6', '#1e0a36', 0.08);
            }

            // Beat D: Rapid clash sparks & dust puffs
            if (bt > 14.5 && bt < 16.7) {
                drawSparkle(ctx, 710, 480, 36 + Math.sin(t * 40) * 14, '#fde047', t * 9);
                drawComicText(ctx, 'CLASH!', 710, 340, 44, '#fef08a', '#0f172a', Math.sin(t * 18) * 0.15);
            }

            drawGanonByte(ctx, bossX, bossY, { t, scale: 1.05, expr: bossExpr, hit: bossHit });
            drawIggyLink(ctx, iggyX, iggyY, {
                t, scale: 1.38, expr: iggyExpr, hasSword: true, hasGear: true,
                swordAng, shieldUp, glow: iggyGlow, flip: iggyFlip, squashX, squashY, noShadow: iggyY < 540
            });

            // Golden courage swirling charge runes at 39.5–42.0s!
            if (bt > 16.5) {
                const cp = (bt - 16.5) / 2.5;
                for (let i = 0; i < 10; i++) {
                    const a = t * 6 + i * Math.PI * 0.2;
                    drawSparkle(ctx, iggyX + Math.cos(a) * (110 - cp * 45), iggyY - 65 + Math.sin(a) * 48, 16, i % 2 === 0 ? '#fde047' : '#38bdf8', t * 5);
                }
            }

        } else if (t < 53.0) {
            // ================= SCENE 4: THE VICTORY! =================
            const vt = t - 42.0;
            const clearMix = smooth(5.2, 9.0, vt);
            if (vt > 3.2 && vt < 4.2) addShake(18 * (1 - (vt - 3.2)));
            ctx.translate(shakeX, shakeY);
            drawRuinsBackdrop(ctx, t, clearMix);

            // Radiant starburst impact flash at 45.4s!
            if (vt > 3.2 && vt < 4.6) {
                const fp = (vt - 3.2) / 1.4;
                ctx.fillStyle = 'rgba(255,251,235,' + (0.78 * (1 - fp)) + ')';
                ctx.fillRect(0, 0, VW, VH);
            }

            // Iggy Golden Spin Attack rockets straight through Ganon-Byte!
            const ix = vt < 3.5 ? lerp(290, 910, easeInOut(vt / 3.5)) : (vt < 5.0 ? lerp(910, 640, easeOut((vt - 3.5) / 1.5)) : 640);
            const iy = vt < 3.5 ? 578 - Math.sin((vt / 3.5) * Math.PI) * 190 : (vt > 6.5 ? 578 - Math.abs(Math.sin((vt - 6.5) * 7)) * 34 : 578);
            const spinAmt = vt < 3.7 ? 1 : Math.max(0, 1 - (vt - 3.7) / 0.8);

            // Ganon-Byte gets BONKED into harmless colorful confetti!
            if (vt < 5.6) {
                drawGanonByte(ctx, 905, vt < 3.4 ? 560 : lerp(560, 420, (vt - 3.4) / 2.2), {
                    t, scale: vt < 3.4 ? 1.05 : Math.max(0.05, 1.05 * (1 - (vt - 3.4) / 2.2)),
                    expr: vt < 3.3 ? 'grin' : 'dizzy',
                    hit: vt > 3.2 && vt < 3.9 ? 1 : 0,
                    alpha: vt < 4.6 ? 1 : Math.max(0, 1 - (vt - 4.6))
                });
            }
            if (vt > 3.2 && vt < 4.4) drawComicText(ctx, 'BONK!!', 905, 285, 68, '#fde047', '#0f172a', 0.12);

            // Confetti, rupees & floating hearts explosion!
            if (vt > 5.0) {
                for (let i = 0; i < 48; i++) {
                    const ang = hash(i * 2.1) * Math.PI * 2;
                    const spd = 90 + hash(i * 5.3) * 280;
                    const ct = vt - 5.0;
                    const cx = 905 + Math.cos(ang) * spd * Math.min(ct, 1.8) * 0.85;
                    const cy = 410 + Math.sin(ang) * spd * ct * 0.4 + ct * ct * 38;
                    const cols = ['#fde047', '#f472b6', '#38bdf8', '#4ade80', '#a855f7'];
                    if (i % 5 === 0) drawHeart(ctx, cx, cy, 0.55, '#fb7185');
                    else {
                        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ct * 6 + i);
                        ctx.fillStyle = cols[i % cols.length];
                        ctx.fillRect(-7, -4, 14, 8);
                        ctx.restore();
                    }
                }
            }

            // Iggy holds Cyber-Master Sword triumphantly overhead!
            drawIggyLink(ctx, ix, iy, {
                t, scale: 1.48,
                expr: vt > 5.6 ? 'win' : 'brave',
                hasSword: true, hasGear: true,
                swordAng: vt > 5.6 ? -0.15 : -0.65,
                spin: spinAmt, glow: vt > 5.5 ? 0.95 : 1.1,
                noShadow: iy < 540
            });
            if (vt > 6.2 && vt < 10.6) {
                drawHeart(ctx, ix - 95, 365 + Math.sin(t * 5) * 12, 0.95, '#fb7185');
                drawHeart(ctx, ix + 98, 345 + Math.cos(t * 5) * 12, 0.85, '#f472b6');
                drawComicText(ctx, 'VICTORY!', 640, 175, 68, '#fef08a', '#0f172a', -0.04);
            }

            // Warm golden crossfade to Ending Title Scene
            if (vt > 10.0) {
                ctx.fillStyle = 'rgba(254,243,199,' + smooth(10.0, 11.0, vt) + ')';
                ctx.fillRect(0, 0, VW, VH);
            }

        } else {
            // ================= SCENE 5: THE ENDING TITLE SCREEN =================
            const et = t - 53.0;
            drawMeadowBackdrop(ctx, t, 0.82);

            // Wind Waker King of Red Lions pennant waving proudly on the cliff!
            ctx.save(); ctx.translate(290, 560);
            ctx.fillStyle = '#78350f'; ctx.fillRect(-4, -150, 8, 150);
            ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 3;
            const fw = Math.sin(t * 5.2) * 10;
            ctx.beginPath(); ctx.moveTo(4, -148);
            ctx.quadraticCurveTo(54, -140 + fw, 102, -124 - fw * 0.5);
            ctx.lineTo(4, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(34, -122 + fw * 0.25, 11, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();

            // Iggy sitting proudly at golden sunset
            drawIggyLink(ctx, 215, 588, {
                t, scale: 1.42, expr: 'win', hasSword: true, hasGear: true,
                swordAng: -0.45, glow: 0.45
            });

            // Soft vignette backdrop so gold title pops like a real movie finale!
            const vg = ctx.createRadialGradient(VW / 2 + 60, 260, 120, VW / 2, VH / 2, 760);
            vg.addColorStop(0, 'rgba(15,23,42,0.18)');
            vg.addColorStop(1, 'rgba(15,23,42,0.72)');
            ctx.fillStyle = vg;
            ctx.fillRect(0, 0, VW, VH);

            // Animated embossed title reveal: LEGEND OF IGGY / A Dog's Bravery
            const tIn = easeBack(clamp((et - 1.2) / 1.1, 0, 1));
            const sIn = smooth(2.6, 4.0, et);
            if (et > 1.0) {
                ctx.save();
                ctx.translate(680, 248);
                ctx.scale(0.88 + tIn * 0.12, 0.88 + tIn * 0.12);
                ctx.globalAlpha = clamp((et - 1.0) / 0.8, 0, 1);

                // Glowing golden Triforce-paw emblem above title!
                ctx.save(); ctx.translate(0, -112);
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4;
                const gTri = (tx, ty) => {
                    ctx.beginPath(); ctx.moveTo(tx, ty - 24); ctx.lineTo(tx + 24, ty + 16); ctx.lineTo(tx - 24, ty + 16); ctx.closePath(); ctx.fill(); ctx.stroke();
                };
                gTri(0, -34); gTri(-25, 10); gTri(25, 10);
                drawSparkle(ctx, Math.sin(t * 2.5) * 44, -22, 16, '#ffffff', t * 3);
                ctx.restore();

                // Main embossed fantasy serif title
                ctx.font = '900 84px Georgia, "Times New Roman", serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.lineJoin = 'round';
                ctx.lineWidth = 14;
                ctx.strokeStyle = '#1e1b4b';
                ctx.strokeText('LEGEND OF IGGY', 0, 0);
                const tg = ctx.createLinearGradient(0, -45, 0, 45);
                tg.addColorStop(0, '#fef9c3');
                tg.addColorStop(0.45, '#facc15');
                tg.addColorStop(1, '#d97706');
                ctx.fillStyle = tg;
                ctx.fillText('LEGEND OF IGGY', 0, 0);

                // Subtle shimmering diagonal glint across title
                if (et > 3.2) {
                    const gx = lerp(-340, 340, ((et - 3.2) % 3.6) / 3.6);
                    drawSparkle(ctx, gx, -12, 22, 'rgba(255,255,255,0.9)', t * 4);
                }

                // Ornate gold divider rule
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.moveTo(-240 * sIn, 56);
                ctx.lineTo(240 * sIn, 56);
                ctx.stroke();

                // Subtitle: A Dog's Bravery
                ctx.globalAlpha = sIn;
                ctx.font = 'italic 700 42px Georgia, "Times New Roman", serif';
                ctx.lineWidth = 8;
                ctx.strokeStyle = '#0f172a';
                ctx.strokeText("A Dog's Bravery", 0, 98);
                ctx.fillStyle = '#fef3c7';
                ctx.fillText("A Dog's Bravery", 0, 98);

                if (et > 5.8) {
                    ctx.globalAlpha = smooth(5.8, 7.0, et) * 0.9;
                    ctx.font = '700 18px ui-monospace, Menlo, monospace';
                    ctx.fillStyle = '#7dd3fc';
                    ctx.fillText('— FIN · SECRET RELIC EASTER EGG UNLOCKED —', 0, 160);
                }
                ctx.restore();
            }

            if (et < 0.8) {
                ctx.fillStyle = 'rgba(254,243,199,' + (1 - et / 0.8) + ')';
                ctx.fillRect(0, 0, VW, VH);
            }
        }

        ctx.restore();
    }

    /* ========================================================================
       BUILT-IN CINEMATIC MEDIA PLAYER SHELL
       ======================================================================== */
    const Player = {
        root: null,
        stage: null,
        canvas: null,
        ctx: null,
        playing: false,
        ended: false,
        time: 0,
        lastTs: 0,
        raf: 0,
        captionsOn: true,
        dragging: false,
        firedCues: new Set(),

        build() {
            if (this.root) return;
            const root = document.createElement('div');
            root.id = 'legend-of-iggy-modal';
            root.className = 'loi-backdrop';
            root.setAttribute('role', 'dialog');
            root.setAttribute('aria-modal', 'true');
            root.setAttribute('aria-label', "Legend of Iggy: A Dog's Bravery");

            root.innerHTML = [
                '<div class="loi-shell" id="loiShell">',
                '  <div class="loi-header">',
                '    <div class="loi-brand">',
                '      <span class="loi-badge">⛵ SECRET RELIC</span>',
                '      <span class="loi-title">LEGEND OF IGGY <span class="loi-pipe">|</span> A Dog\'s Bravery</span>',
                '    </div>',
                '    <button type="button" class="loi-close" id="loiCloseBtn" aria-label="Close movie">✕</button>',
                '  </div>',
                '  <div class="loi-stage" id="loiStage">',
                '    <canvas id="loiCanvas" width="1280" height="720" aria-label="Legend of Iggy animated short film"></canvas>',
                '    <div id="loiCaption" class="loi-caption" aria-live="polite"></div>',
                '    <button type="button" id="loiBigPlay" class="loi-big-play" aria-label="Replay movie">↻ REPLAY</button>',
                '  </div>',
                '  <div class="loi-controls">',
                '    <div class="loi-timeline-wrap" id="loiTimelineWrap">',
                '      <div class="loi-hover-time" id="loiHoverTime">00:00</div>',
                '      <div class="loi-track" id="loiTrack" role="slider" aria-label="Timeline seek" aria-valuemin="0" aria-valuemax="62" aria-valuenow="0" tabindex="0">',
                '        <div class="loi-track-fill" id="loiTrackFill"></div>',
                '        <div class="loi-chapters" id="loiChapters"></div>',
                '        <div class="loi-thumb" id="loiThumb"></div>',
                '      </div>',
                '    </div>',
                '    <div class="loi-btn-row">',
                '      <button type="button" id="loiPlayBtn" class="loi-cbtn loi-cbtn-primary" aria-label="Play or pause">❚❚ PAUSE</button>',
                '      <button type="button" id="loiReplayBtn" class="loi-cbtn" aria-label="Replay from beginning" title="Replay">↻</button>',
                '      <span class="loi-time" id="loiTimeText">00:00 / 01:02</span>',
                '      <div class="loi-spacer"></div>',
                '      <button type="button" id="loiCcBtn" class="loi-cbtn is-on" aria-label="Toggle captions" aria-pressed="true" title="Captions">CC</button>',
                '      <button type="button" id="loiMuteBtn" class="loi-cbtn" aria-label="Mute or unmute" title="Mute">🔊</button>',
                '      <input id="loiVolSlider" type="range" min="0" max="1" step="0.01" value="0.78" class="loi-vol" aria-label="Volume"/>',
                '      <button type="button" id="loiFsBtn" class="loi-cbtn" aria-label="Fullscreen" title="Fullscreen">⛶</button>',
                '    </div>',
                '  </div>',
                '</div>'
            ].join('');

            document.body.appendChild(root);
            this.root = root;
            this.shell = root.querySelector('#loiShell');
            this.stage = root.querySelector('#loiStage');
            this.canvas = root.querySelector('#loiCanvas');
            this.ctx = this.canvas.getContext('2d');
            this.captionEl = root.querySelector('#loiCaption');
            this.bigPlayEl = root.querySelector('#loiBigPlay');
            this.playBtn = root.querySelector('#loiPlayBtn');
            this.replayBtn = root.querySelector('#loiReplayBtn');
            this.timeEl = root.querySelector('#loiTimeText');
            this.ccBtn = root.querySelector('#loiCcBtn');
            this.muteBtn = root.querySelector('#loiMuteBtn');
            this.volEl = root.querySelector('#loiVolSlider');
            this.fsBtn = root.querySelector('#loiFsBtn');
            this.trackEl = root.querySelector('#loiTrack');
            this.fillEl = root.querySelector('#loiTrackFill');
            this.thumbEl = root.querySelector('#loiThumb');
            this.hoverEl = root.querySelector('#loiHoverTime');

            // Chapter tick markers along timeline
            const chHost = root.querySelector('#loiChapters');
            CHAPTERS.forEach((ch) => {
                if (ch.t <= 0) return;
                const mk = document.createElement('span');
                mk.className = 'loi-ch-tick';
                mk.style.left = ((ch.t / DURATION) * 100).toFixed(2) + '%';
                mk.title = ch.label;
                chHost.appendChild(mk);
            });

            // Bind controls
            root.querySelector('#loiCloseBtn').addEventListener('click', () => this.close());
            root.addEventListener('click', (e) => { if (e.target === root) this.close(); });
            this.canvas.addEventListener('click', () => this.togglePlay());
            this.playBtn.addEventListener('click', () => this.togglePlay());
            this.replayBtn.addEventListener('click', () => this.replay());
            this.bigPlayEl.addEventListener('click', () => this.replay());

            this.ccBtn.addEventListener('click', () => {
                this.captionsOn = !this.captionsOn;
                this.ccBtn.classList.toggle('is-on', this.captionsOn);
                this.ccBtn.setAttribute('aria-pressed', this.captionsOn ? 'true' : 'false');
                this.updateUI();
            });

            this.muteBtn.addEventListener('click', () => {
                Sound.ensure();
                Sound.setVolume(Sound.volume, !Sound.muted);
                this.muteBtn.textContent = Sound.muted || Sound.volume === 0 ? '🔇' : (Sound.volume < 0.45 ? '🔉' : '🔊');
            });

            this.volEl.addEventListener('input', () => {
                const v = Number(this.volEl.value);
                Sound.ensure();
                Sound.setVolume(v, v === 0);
                this.muteBtn.textContent = v === 0 ? '🔇' : (v < 0.45 ? '🔉' : '🔊');
            });

            this.fsBtn.addEventListener('click', () => this.toggleFullscreen());

            // Draggable / clickable timeline seeking
            const scrubFromEvent = (ev) => {
                const r = this.trackEl.getBoundingClientRect();
                const pct = clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1);
                this.seek(pct * DURATION);
            };
            this.trackEl.addEventListener('pointerdown', (ev) => {
                this.dragging = true;
                this.trackEl.setPointerCapture && this.trackEl.setPointerCapture(ev.pointerId);
                scrubFromEvent(ev);
            });
            this.trackEl.addEventListener('pointermove', (ev) => {
                const r = this.trackEl.getBoundingClientRect();
                const pct = clamp((ev.clientX - r.left) / Math.max(1, r.width), 0, 1);
                this.hoverEl.style.left = (pct * 100).toFixed(2) + '%';
                this.hoverEl.textContent = fmtTime(pct * DURATION);
                if (this.dragging) scrubFromEvent(ev);
            });
            const endDrag = () => { this.dragging = false; };
            this.trackEl.addEventListener('pointerup', endDrag);
            this.trackEl.addEventListener('pointercancel', endDrag);
            this.trackEl.addEventListener('keydown', (ev) => {
                if (ev.key === 'ArrowRight') { ev.preventDefault(); this.seek(this.time + 3); }
                else if (ev.key === 'ArrowLeft') { ev.preventDefault(); this.seek(this.time - 3); }
            });

            // Keyboard shortcuts while open
            this._onKey = (ev) => {
                if (!this.root.classList.contains('is-open')) return;
                if (ev.key === 'Escape') {
                    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                    else this.close();
                } else if (ev.code === 'Space' && ev.target.tagName !== 'BUTTON') {
                    ev.preventDefault();
                    this.togglePlay();
                }
            };
            document.addEventListener('keydown', this._onKey);

            document.addEventListener('fullscreenchange', () => {
                const isFs = !!document.fullscreenElement;
                this.fsBtn.textContent = isFs ? '⤡' : '⛶';
            });
        },

        toggleFullscreen() {
            const target = this.shell || this.root;
            if (!document.fullscreenElement) {
                if (target.requestFullscreen) target.requestFullscreen().catch(() => {
                    this.shell.classList.toggle('is-css-fs');
                });
                else this.shell.classList.toggle('is-css-fs');
            } else {
                document.exitFullscreen().catch(() => {});
            }
        },

        open() {
            this.build();
            Sound.ensure();
            this.root.classList.add('is-open');
            document.body.classList.add('loi-open');
            this.time = 0;
            this.ended = false;
            this.firedCues.clear();
            Sound.lastStep = -1;
            this.playing = true;
            this.lastTs = performance.now();
            this.bigPlayEl.classList.remove('is-visible');
            renderFrame(this.ctx, 0);
            this.updateUI();
            if (!this.raf) this.raf = requestAnimationFrame((ts) => this.loop(ts));
        },

        close() {
            if (!this.root) return;
            this.playing = false;
            if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            this.shell.classList.remove('is-css-fs');
            this.root.classList.remove('is-open');
            document.body.classList.remove('loi-open');
        },

        togglePlay() {
            if (this.ended) { this.replay(); return; }
            Sound.ensure();
            this.playing = !this.playing;
            this.lastTs = performance.now();
            this.updateUI();
        },

        replay() {
            Sound.ensure();
            this.time = 0;
            this.ended = false;
            this.firedCues.clear();
            Sound.lastStep = -1;
            this.playing = true;
            this.lastTs = performance.now();
            this.bigPlayEl.classList.remove('is-visible');
            renderFrame(this.ctx, 0);
            this.updateUI();
            if (!this.raf) this.raf = requestAnimationFrame((ts) => this.loop(ts));
        },

        seek(sec) {
            const target = clamp(sec, 0, DURATION);
            this.time = target;
            this.ended = target >= DURATION;
            this.bigPlayEl.classList.toggle('is-visible', this.ended);
            // Reset cues strictly ahead of seek point so scrubbing never double-fires!
            this.firedCues.clear();
            for (const c of SFX_CUES) { if (c.t < target) this.firedCues.add(c.t); }
            Sound.lastStep = -1;
            renderFrame(this.ctx, this.time);
            this.updateUI();
        },

        updateUI() {
            const pct = clamp((this.time / DURATION) * 100, 0, 100);
            this.fillEl.style.width = pct.toFixed(2) + '%';
            this.thumbEl.style.left = pct.toFixed(2) + '%';
            this.trackEl.setAttribute('aria-valuenow', String(Math.round(this.time)));
            this.timeEl.textContent = fmtTime(this.time) + ' / ' + fmtTime(DURATION);
            this.playBtn.textContent = this.playing ? '❚❚ PAUSE' : (this.ended ? '↻ REPLAY' : '▶ PLAY');

            if (this.captionsOn) {
                const cap = CAPTIONS.find((c) => this.time >= c.a && this.time <= c.b);
                this.captionEl.textContent = cap ? cap.text : '';
                this.captionEl.classList.toggle('has-text', !!cap);
            } else {
                this.captionEl.textContent = '';
                this.captionEl.classList.remove('has-text');
            }
        },

        loop(ts) {
            if (!this.root || !this.root.classList.contains('is-open')) { this.raf = 0; return; }
            this.raf = requestAnimationFrame((next) => this.loop(next));
            const dt = clamp((ts - this.lastTs) / 1000, 0, 0.1);
            this.lastTs = ts;

            if (this.playing && !this.dragging) {
                const prev = this.time;
                this.time = Math.min(DURATION, this.time + dt);
                // Fire SFX cues crossed during forward playback
                for (const c of SFX_CUES) {
                    if (c.t >= prev && c.t <= this.time && !this.firedCues.has(c.t)) {
                        this.firedCues.add(c.t);
                        Sound.playCue(c.id);
                    }
                }
                Sound.tickMusic(this.time);
                if (this.time >= DURATION) {
                    this.playing = false;
                    this.ended = true;
                    this.bigPlayEl.classList.add('is-visible');
                }
                renderFrame(this.ctx, this.time);
                this.updateUI();
            }
        }
    };

    window.LegendOfIggy = Player;
    window.openLegendOfIggy = function () {
        Player.open();
        return true;
    };
})();
