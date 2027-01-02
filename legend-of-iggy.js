/* ============================================================================
   LEGEND OF IGGY | A Dog's Bravery
   62-second real-time 2D cartoon short film & built-in cinematic media player
   Hidden short animated film unlocked from the sailing-ship collectible.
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
        { a: 0.5,  b: 4.2,  text: 'Beyond the lantern fields, where the sky meets the sea...' },
        { a: 4.3,  b: 8.4,  text: 'A brave Boston Terrier answered the call of the wild wind.' },
        { a: 8.5,  b: 11.7, text: 'Iggy-Byte! Hero of the Paw: "BARK! Ready for adventure!"' },
        { a: 12.2, b: 16.0, text: 'Storm clouds gathered above the Cloudbreak Observatory...' },
        { a: 16.1, b: 19.6, text: 'The Static Warden: "This sky is mine now!"' },
        { a: 19.7, b: 22.8, text: 'Iggy took a breath, set his paws, and stood tall!' },
        { a: 23.2, b: 27.6, text: 'CLANG! Iggy turned the Static Warden\'s wild sparks aside!' },
        { a: 27.7, b: 32.8, text: 'SWISH! A leaping lightglass arc sent the storm spinning!' },
        { a: 32.9, b: 37.3, text: 'BOOM! The old stones shook, but Iggy soared right over them!' },
        { a: 37.4, b: 41.8, text: 'A warm glow answered Iggy\'s courage.' },
        { a: 42.2, b: 47.2, text: 'UP, OVER, AND THROUGH! *ZING — BONK!!*' },
        { a: 47.3, b: 52.6, text: 'The Static Warden breaks into bright, harmless motes of light!' },
        { a: 53.2, b: 58.8, text: 'Peace returned to Lanternvale on a warm ocean breeze.' },
        { a: 58.9, b: 62.0, text: 'LEGEND OF IGGY — A Dog\'s Bravery.' }
    ];

    // One-shot Foley SFX cues fired strictly on forward playback crossing
    const SFX_CUES = [
        { t: 0.55, id: 'stepGrass' },
        { t: 1.05, id: 'stepGrass' },
        { t: 1.55, id: 'stepGrass' },
        { t: 2.05, id: 'stepGrass' },
        { t: 2.55, id: 'stepGrass' },
        { t: 3.05, id: 'stepStone' },
        { t: 3.55, id: 'stepStone' },
        { t: 4.5,  id: 'swordDraw' },
        { t: 7.4,  id: 'equip' },
        { t: 9.8,  id: 'bark' },
        { t: 12.3, id: 'rumble' },
        { t: 14.8, id: 'portal' },
        { t: 16.6, id: 'bossLaugh' },
        { t: 19.75, id: 'gulp' },
        { t: 20.25, id: 'capTug' },
        { t: 20.8, id: 'resolve' },
        { t: 23.5, id: 'orbCast' },
        { t: 25.0, id: 'orbCast' },
        { t: 25.4, id: 'clang' },
        { t: 26.8, id: 'clang' },
        { t: 28.4, id: 'slash' },
        { t: 30.2, id: 'bonk' },
        { t: 33.4, id: 'slam' },
        { t: 35.1, id: 'jump' },
        { t: 36.85, id: 'landStone' },
        { t: 38.0, id: 'clash' },
        { t: 39.2, id: 'clash' },
        { t: 39.8, id: 'skid' },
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

    function chapterFor(t) {
        let cur = CHAPTERS[0];
        for (let i = 0; i < CHAPTERS.length; i++) {
            if (t >= CHAPTERS[i].t) cur = CHAPTERS[i];
        }
        return cur;
    }

    function fmtTime(sec) {
        const s = Math.max(0, Math.floor(sec));
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    function parseColorRGBA(c) {
        c = String(c).trim();
        if (c.charAt(0) === '#') {
            const hex = c.slice(1);
            const full = hex.length === 3
                ? hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]
                : hex;
            const n = parseInt(full, 16);
            return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
        }
        const m = c.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
        if (m) return [+m[1], +m[2], +m[3], m[4] !== undefined ? +m[4] : 1];
        return [0, 0, 0, 1];
    }

    function lerpColor(c1, c2, t) {
        t = clamp(t, 0, 1);
        const a = parseColorRGBA(c1), b = parseColorRGBA(c2);
        const r = Math.round(lerp(a[0], b[0], t));
        const g = Math.round(lerp(a[1], b[1], t));
        const bl = Math.round(lerp(a[2], b[2], t));
        const al = +(lerp(a[3], b[3], t)).toFixed(3);
        return al >= 0.999 ? 'rgb(' + r + ',' + g + ',' + bl + ')' : 'rgba(' + r + ',' + g + ',' + bl + ',' + al + ')';
    }

    /* ========================================================================
       PROCEDURAL ORCHESTRAL SOUNDTRACK + CONVOLUTION REVERB + FOLEY (Web Audio)
       ======================================================================== */
    const Sound = {
        ctx: null,
        master: null,
        musicBus: null,
        sfxBus: null,
        ambBus: null,
        reverbNode: null,
        reverbSend: null,
        windSrc: null,
        windFilter: null,
        windGain: null,
        volume: 0.78,
        muted: false,
        lastStep: -1,
        lastBirdT: -10,
        barkBuf: null,
        barkLoading: false,
        noiseBuf: null,

        ensure() {
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                const ctx = new AC();
                this.ctx = ctx;

                // Soft-knee bus compressor for warm film-score cohesion
                const comp = ctx.createDynamicsCompressor();
                comp.threshold.value = -16;
                comp.knee.value = 18;
                comp.ratio.value = 3.2;
                comp.attack.value = 0.015;
                comp.release.value = 0.22;

                this.master = ctx.createGain();
                this.master.gain.value = this.muted ? 0 : this.volume * 0.62;
                this.master.connect(comp);
                comp.connect(ctx.destination);

                // Synthesized stereo concert-hall convolution reverb (zero external IR)
                const irLen = Math.floor(ctx.sampleRate * 2.0);
                const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
                for (let ch = 0; ch < 2; ch++) {
                    const d = ir.getChannelData(ch);
                    let lp = 0;
                    for (let i = 0; i < irLen; i++) {
                        const env = Math.pow(1 - i / irLen, 2.7);
                        const w = (Math.random() * 2 - 1) * env;
                        lp = lp * 0.62 + w * 0.38;
                        d[i] = lp * (ch === 0 ? 0.92 : 0.96);
                    }
                }
                this.reverbNode = ctx.createConvolver();
                this.reverbNode.buffer = ir;
                const revGain = ctx.createGain();
                revGain.gain.value = 0.28;
                this.reverbNode.connect(revGain);
                revGain.connect(this.master);

                this.reverbSend = ctx.createGain();
                this.reverbSend.gain.value = 0.7;
                this.reverbSend.connect(this.reverbNode);

                this.musicBus = ctx.createGain();
                this.musicBus.gain.value = 0.72;
                this.musicBus.connect(this.master);
                this.musicBus.connect(this.reverbSend);

                this.sfxBus = ctx.createGain();
                this.sfxBus.gain.value = 0.88;
                const sfxRev = ctx.createGain();
                sfxRev.gain.value = 0.20;
                this.sfxBus.connect(this.master);
                this.sfxBus.connect(sfxRev);
                sfxRev.connect(this.reverbNode);

                this.ambBus = ctx.createGain();
                this.ambBus.gain.value = 0.38;
                this.ambBus.connect(this.master);

                const len = Math.floor(ctx.sampleRate * 2.2);
                const nb = ctx.createBuffer(1, len, ctx.sampleRate);
                const data = nb.getChannelData(0);
                let prev = 0;
                for (let i = 0; i < len; i++) {
                    const white = Math.random() * 2 - 1;
                    prev = (prev + 0.04 * white) / 1.04;
                    data[i] = white * 0.65 + prev * 1.4;
                }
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

        startAmbience() {
            const ctx = this.ensure();
            if (!ctx || !this.noiseBuf || this.windSrc) return;
            const src = ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            src.loop = true;
            const flt = ctx.createBiquadFilter();
            flt.type = 'bandpass';
            flt.frequency.value = 520;
            flt.Q.value = 1.1;
            const g = ctx.createGain();
            g.gain.value = 0.0001;
            src.connect(flt); flt.connect(g); g.connect(this.ambBus);
            src.start();
            this.windSrc = src; this.windFilter = flt; this.windGain = g;
        },

        stopAmbience() {
            if (this.windGain && this.ctx) {
                this.windGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
            }
        },

        setVolume(v, muted) {
            this.volume = clamp(v, 0, 1);
            if (typeof muted === 'boolean') this.muted = muted;
            if (this.master && this.ctx) {
                this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.62, this.ctx.currentTime, 0.025);
            }
        },

        voice(freq, dur, vol, opts) {
            const ctx = this.ctx;
            if (!ctx || !freq) return;
            opts = opts || {};
            const now = ctx.currentTime + (opts.delay || 0);
            const osc = ctx.createOscillator();
            osc.type = opts.type || 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            if (opts.detune) osc.detune.value = opts.detune;
            if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(28, opts.slideTo), now + dur);

            const g = ctx.createGain();
            const att = Math.min(opts.att || 0.025, dur * 0.35);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + att);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            let node = osc;
            if (opts.lp) {
                const flt = ctx.createBiquadFilter();
                flt.type = 'lowpass';
                flt.frequency.setValueAtTime(opts.lpStart || opts.lp, now);
                if (opts.lpPeak) {
                    flt.frequency.linearRampToValueAtTime(opts.lpPeak, now + att * 1.4);
                    flt.frequency.exponentialRampToValueAtTime(opts.lp, now + dur);
                }
                flt.Q.value = opts.q || 0.8;
                osc.connect(flt);
                node = flt;
            }
            node.connect(g);
            g.connect(opts.bus || this.musicBus);
            osc.start(now);
            osc.stop(now + dur + 0.05);
        },

        strings(freq, dur, vol, delay) {
            this.voice(freq, dur, vol * 0.55, { type: 'sawtooth', detune: -7, att: Math.min(0.18, dur * 0.35), lp: 920, lpPeak: 1450, delay });
            this.voice(freq, dur, vol * 0.55, { type: 'sawtooth', detune: 7, att: Math.min(0.18, dur * 0.35), lp: 920, lpPeak: 1450, delay });
        },

        horn(freq, dur, vol, delay) {
            this.voice(freq, dur, vol * 0.72, { type: 'sawtooth', att: 0.045, lp: 680, lpStart: 420, lpPeak: 2200, q: 1.2, delay });
            this.voice(freq * 0.5, dur, vol * 0.36, { type: 'triangle', att: 0.055, lp: 720, delay });
        },

        flute(freq, dur, vol, delay) {
            this.voice(freq, dur, vol * 0.82, { type: 'sine', att: 0.032, delay });
            this.voice(freq * 2, dur * 0.9, vol * 0.14, { type: 'triangle', att: 0.04, delay });
        },

        harp(freq, dur, vol, delay) {
            this.voice(freq, dur, vol * 0.75, { type: 'triangle', att: 0.008, lp: 2800, delay });
            this.voice(freq * 2, dur * 0.55, vol * 0.25, { type: 'sine', att: 0.006, delay });
        },

        timpani(freq, dur, vol, delay) {
            this.voice(freq, dur, vol, { type: 'sine', att: 0.008, slideTo: freq * 0.48, delay });
            this.noise(Math.min(0.16, dur * 0.5), vol * 0.28, freq * 2.2, 'lowpass', freq * 0.7, delay, this.musicBus);
        },

        noise(dur, vol, filterFreq, type, endFreq, delay, bus) {
            const ctx = this.ctx;
            if (!ctx || !this.noiseBuf) return;
            const now = ctx.currentTime + (delay || 0);
            const src = ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            const f = ctx.createBiquadFilter();
            f.type = type || 'bandpass';
            f.frequency.setValueAtTime(filterFreq || 1200, now);
            if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + dur);
            f.Q.value = type === 'highpass' ? 0.9 : 1.7;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + Math.min(0.02, dur * 0.25));
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            src.connect(f); f.connect(g); g.connect(bus || this.sfxBus);
            src.start(now); src.stop(now + dur + 0.04);
        },

        tickAmbience(t) {
            if (!this.windGain || !this.ctx) return;
            const now = this.ctx.currentTime;
            if (t < 12) {
                this.windFilter.frequency.setTargetAtTime(640 + Math.sin(t * 0.8) * 140, now, 0.25);
                this.windGain.gain.setTargetAtTime(0.09, now, 0.25);
                if (t - this.lastBirdT > 3.6 && t < 10.6) {
                    this.lastBirdT = t;
                    const bf = 1780 + Math.random() * 520;
                    this.voice(bf, 0.09, 0.04, { type: 'sine', slideTo: bf * 1.24, bus: this.ambBus });
                    this.voice(bf * 1.15, 0.11, 0.035, { type: 'sine', slideTo: bf * 0.94, delay: 0.11, bus: this.ambBus });
                }
            } else if (t < 47.5) {
                this.windFilter.frequency.setTargetAtTime(290 + Math.sin(t * 1.3) * 110, now, 0.25);
                this.windGain.gain.setTargetAtTime(t < 23 ? 0.18 : 0.22, now, 0.25);
            } else if (t < 53) {
                this.windFilter.frequency.setTargetAtTime(780, now, 0.4);
                this.windGain.gain.setTargetAtTime(0.08, now, 0.4);
            } else {
                const surf = 0.08 + 0.07 * (0.5 + 0.5 * Math.sin(t * 1.05));
                this.windFilter.frequency.setTargetAtTime(380 + 180 * Math.sin(t * 1.05), now, 0.3);
                this.windGain.gain.setTargetAtTime(surf, now, 0.3);
            }
        },

        // Timeline-synced cinematic orchestral score (works identically even after scrubbing!)
        tickMusic(t) {
            const ctx = this.ensure();
            if (!ctx) return;
            this.startAmbience();
            this.tickAmbience(t);

            const stepLen = t < 12 ? 0.25 : (t < 23 ? 0.32 : (t < 42 ? 0.155 : (t < 53 ? 0.21 : 0.40)));
            const step = Math.floor(t / stepLen);
            if (step === this.lastStep) return;
            this.lastStep = step;

            if (t < 12) {
                // Scene 1: Bright pastoral D-major explorer overture
                const arp = [293.66, 369.99, 440, 587.33, 440, 369.99, 329.63, 440, 493.88, 587.33, 739.99, 587.33, 440, 369.99, 392, 440];
                const mel = [587.33, 0, 659.25, 739.99, 880, 0, 0, 739.99, 659.25, 0, 440, 587.33, 739.99, 0, 880, 1174.66];
                const pad = [[146.83, 220], [196, 293.66], [164.81, 246.94], [220, 329.63]];
                this.harp(arp[step % arp.length], 0.55, 0.085);
                const m = mel[step % mel.length];
                if (m && t >= 0.8) {
                    if (t >= 4.7 && t < 11.4) this.horn(m * 0.5, 0.42, 0.12);
                    this.flute(m, 0.36, 0.16);
                }
                if (step % 8 === 0) {
                    const ch = pad[Math.floor(step / 8) % pad.length];
                    this.strings(ch[0], 2.15, 0.14);
                    this.strings(ch[1], 2.15, 0.09);
                }
                if (step % 8 === 0 && t > 4.2) this.timpani(73.42, 0.42, 0.15);
            } else if (t < 23) {
                // Scene 2: Ominous D-minor storm motif -> heroic rising brass pickup!
                const bass = [73.42, 0, 77.78, 73.42, 87.31, 0, 82.41, 69.3];
                const chord = [[146.83, 174.61], [155.56, 185], [130.81, 164.81], [110, 164.81]];
                if (t < 20.6) {
                    const b = bass[step % bass.length];
                    if (b) this.horn(b, 0.38, 0.16);
                    if (step % 4 === 0) {
                        const c = chord[Math.floor(step / 4) % chord.length];
                        this.strings(c[0], 1.35, 0.15);
                        this.strings(c[1], 1.35, 0.11);
                        this.timpani(73.42, 0.5, 0.18);
                    }
                    if (step % 8 === 2) this.voice(311.13, 0.45, 0.08, { type: 'sawtooth', lp: 1200 });
                } else {
                    const pick = [293.66, 369.99, 440, 587.33];
                    const idx = clamp(Math.floor((t - 20.6) / 0.55), 0, 3);
                    this.horn(pick[idx], 0.55, 0.16);
                    this.strings(146.83, 0.6, 0.11);
                    this.timpani(110, 0.3, 0.18);
                }
            } else if (t < 42) {
                // Scene 3: Epic battle ostinato + war drums + soaring brass counter-melody
                const ost = [293.66, 349.23, 440, 587.33, 523.25, 440, 349.23, 329.63, 293.66, 440, 523.25, 659.25, 698.46, 587.33, 440, 392];
                const lead = [0, 0, 587.33, 0, 698.46, 659.25, 587.33, 0, 523.25, 0, 587.33, 659.25, 880, 0, 783.99, 698.46];
                const chargeBoost = clamp((t - 39.8) / 2.2, 0, 1);
                const transpose = chargeBoost > 0 ? Math.pow(2, Math.floor(chargeBoost * 2) / 12) : 1;

                this.voice(ost[step % ost.length] * 0.5 * transpose, 0.18, 0.12, { type: 'sawtooth', att: 0.01, lp: 1180 + chargeBoost * 900 });
                const l = lead[step % lead.length];
                if (l) this.horn(l * 0.5 * transpose, 0.25, 0.15 + chargeBoost * 0.04);
                if (step % 4 === 0) this.timpani(82.41, 0.26, 0.24);
                else if (step % 4 === 2) this.timpani(110, 0.18, 0.16);
                if (step % 2 === 1) this.noise(0.055, 0.055, 4400, 'highpass', 6200, 0, this.musicBus);
                if (chargeBoost > 0.1 && step % 2 === 0) this.harp(ost[step % ost.length] * 2 * transpose, 0.42, 0.08 + chargeBoost * 0.05);
            } else if (t < 53) {
                // Scene 4: Prismatic climax rush -> radiant D-major celebration!
                const fan = [587.33, 739.99, 880, 1174.66, 880, 1174.66, 1479.98, 1174.66];
                const bass = [146.83, 185, 220, 293.66];
                if (t < 45.4) {
                    const r = clamp((t - 42.0) / 3.4, 0, 1);
                    this.harp(fan[step % fan.length] * (0.5 + r * 0.5), 0.35, 0.11);
                    this.strings(293.66 * (1 + r * 0.25), 0.35, 0.13);
                    if (step % 2 === 0) this.timpani(110 + r * 55, 0.2, 0.18);
                } else {
                    const f = fan[step % fan.length];
                    this.flute(f, 0.28, 0.14);
                    this.harp(f * 0.5, 0.45, 0.09);
                    if (step % 4 === 0) {
                        const b = bass[Math.floor(step / 4) % bass.length];
                        this.horn(b * 2, 0.72, 0.12);
                        this.strings(b, 0.9, 0.14);
                    }
                }
            } else {
                // Scene 5: Warm Lanternvale sunset reprise & lush Dmaj9 finale chord
                if (t < 58.6) {
                    const mel = [587.33, 739.99, 880, 1108.73, 1174.66, 880, 739.99, 659.25];
                    const n = mel[step % mel.length];
                    this.harp(n, 0.95, 0.095);
                    if (step % 2 === 0) this.flute(n * 0.5, 0.95, 0.13);
                    if (step % 4 === 0) {
                        this.strings(146.83, 1.85, 0.11);
                        this.strings(220, 1.85, 0.08);
                    }
                } else if (step === Math.floor(58.6 / 0.40)) {
                    [146.83, 220, 293.66, 369.99, 440, 554.37, 659.25].forEach((hz, i) => {
                        this.strings(hz, 3.3, 0.095, i * 0.04);
                        if (i >= 2) this.harp(hz * 2, 2.8, 0.06, i * 0.08);
                    });
                }
            }
        },

        playCue(id) {
            const ctx = this.ensure();
            if (!ctx) return;
            switch (id) {
                case 'stepGrass':
                    this.noise(0.065, 0.08, 1300 + Math.random() * 450, 'bandpass', 620);
                    break;
                case 'stepStone':
                    this.noise(0.055, 0.09, 2100 + Math.random() * 350, 'bandpass', 900);
                    this.voice(190, 0.04, 0.05, { type: 'sine', slideTo: 85, bus: this.sfxBus });
                    break;
                case 'landStone':
                    this.noise(0.14, 0.18, 950, 'lowpass', 240);
                    this.voice(140, 0.12, 0.16, { type: 'sine', slideTo: 48, bus: this.sfxBus });
                    break;
                case 'swordDraw':
                    this.noise(0.55, 0.22, 2400, 'highpass', 6800);
                    this.voice(587.33, 0.42, 0.16, { type: 'triangle', slideTo: 1174.66, bus: this.sfxBus });
                    this.harp(1479.98, 0.8, 0.12, 0.14);
                    this.harp(1760, 0.9, 0.10, 0.24);
                    break;
                case 'equip':
                    [587.33, 739.99, 880, 1174.66].forEach((hz, i) => this.harp(hz, 0.55, 0.15, i * 0.065));
                    this.noise(0.32, 0.12, 3200, 'highpass', 6800);
                    break;
                case 'bark':
                    if (this.barkBuf) {
                        const s = ctx.createBufferSource();
                        s.buffer = this.barkBuf;
                        const g = ctx.createGain();
                        g.gain.value = 0.82;
                        s.connect(g); g.connect(this.sfxBus);
                        s.start();
                    } else {
                        this.voice(420, 0.11, 0.22, { type: 'sawtooth', lp: 1500, slideTo: 240, bus: this.sfxBus });
                        this.voice(470, 0.10, 0.19, { type: 'sawtooth', lp: 1600, slideTo: 280, delay: 0.15, bus: this.sfxBus });
                    }
                    break;
                case 'rumble':
                    this.noise(1.5, 0.28, 360, 'lowpass', 75);
                    this.voice(92, 0.65, 0.18, { type: 'sine', slideTo: 36, bus: this.sfxBus });
                    break;
                case 'portal':
                    this.voice(110, 1.05, 0.22, { type: 'sawtooth', lp: 900, slideTo: 460, bus: this.sfxBus });
                    this.noise(0.95, 0.18, 650, 'bandpass', 2600);
                    break;
                case 'bossLaugh':
                    [262, 224, 196, 165, 146].forEach((f, i) => {
                        this.voice(f, 0.17, 0.22, { type: 'sawtooth', lp: 1100, slideTo: f * 0.78, delay: i * 0.15, bus: this.sfxBus });
                    });
                    break;
                case 'gulp':
                    this.voice(280, 0.08, 0.14, { type: 'sine', slideTo: 120, bus: this.sfxBus });
                    this.voice(180, 0.09, 0.11, { type: 'sine', slideTo: 320, delay: 0.09, bus: this.sfxBus });
                    break;
                case 'capTug':
                    this.noise(0.14, 0.13, 1800, 'bandpass', 900);
                    break;
                case 'resolve':
                    this.horn(293.66, 0.28, 0.18);
                    this.horn(440, 0.45, 0.20, 0.11);
                    this.harp(1174.66, 0.6, 0.11, 0.14);
                    break;
                case 'orbCast':
                    this.voice(760, 0.34, 0.16, { type: 'sine', slideTo: 210, bus: this.sfxBus });
                    this.noise(0.22, 0.11, 1800, 'bandpass', 600);
                    break;
                case 'clang':
                    this.voice(1560, 0.34, 0.22, { type: 'triangle', slideTo: 1310, bus: this.sfxBus });
                    this.voice(2340, 0.25, 0.14, { type: 'square', lp: 3800, bus: this.sfxBus });
                    this.noise(0.09, 0.16, 4800, 'highpass');
                    break;
                case 'slash':
                    this.noise(0.28, 0.26, 3600, 'bandpass', 680);
                    this.voice(720, 0.18, 0.12, { type: 'sawtooth', lp: 1800, slideTo: 220, bus: this.sfxBus });
                    break;
                case 'bonk':
                    this.voice(340, 0.18, 0.28, { type: 'square', lp: 1400, slideTo: 98, bus: this.sfxBus });
                    this.voice(920, 0.16, 0.14, { type: 'sine', slideTo: 1380, delay: 0.06, bus: this.sfxBus });
                    break;
                case 'slam':
                    this.voice(135, 0.62, 0.36, { type: 'sine', slideTo: 30, bus: this.sfxBus });
                    this.noise(0.55, 0.28, 340, 'lowpass', 65);
                    break;
                case 'jump':
                    this.voice(280, 0.26, 0.16, { type: 'sine', slideTo: 780, bus: this.sfxBus });
                    this.noise(0.20, 0.12, 1600, 'bandpass', 3200);
                    break;
                case 'clash':
                    this.voice(2020, 0.22, 0.19, { type: 'triangle', slideTo: 1360, bus: this.sfxBus });
                    this.voice(3040, 0.15, 0.11, { type: 'square', lp: 4200, bus: this.sfxBus });
                    this.noise(0.11, 0.18, 4600, 'highpass');
                    break;
                case 'skid':
                    this.noise(0.45, 0.18, 2200, 'bandpass', 850);
                    break;
                case 'charge':
                    this.voice(220, 1.65, 0.20, { type: 'sawtooth', lp: 1600, slideTo: 1174.66, bus: this.sfxBus });
                    this.voice(329.63, 1.65, 0.14, { type: 'triangle', slideTo: 1760, bus: this.sfxBus });
                    this.noise(1.5, 0.14, 900, 'bandpass', 4200);
                    break;
                case 'spin':
                    this.noise(1.85, 0.22, 900, 'bandpass', 5200);
                    this.voice(440, 1.65, 0.16, { type: 'triangle', slideTo: 1320, bus: this.sfxBus });
                    break;
                case 'finisher':
                    this.voice(150, 0.85, 0.38, { type: 'sine', slideTo: 34, bus: this.sfxBus });
                    this.noise(0.75, 0.30, 1400, 'bandpass', 180);
                    [293.66, 440, 587.33, 880, 1174.66].forEach((hz, i) => this.horn(hz, 0.85, 0.12, 0.08 + i * 0.02));
                    break;
                case 'confetti':
                    this.noise(0.16, 0.20, 2600, 'bandpass', 900);
                    [784, 988, 1175, 1480, 1760, 1976].forEach((f, i) => this.harp(f, 0.45, 0.14, i * 0.055));
                    break;
                case 'fanfare':
                    [
                        [587.33, 0.0, 0.18], [587.33, 0.13, 0.18], [587.33, 0.26, 0.18],
                        [739.99, 0.40, 0.22], [880.0, 0.58, 0.24], [1174.66, 0.82, 1.45]
                    ].forEach(([f, dt, d]) => {
                        this.horn(f * 0.5, d, 0.16, dt);
                        this.flute(f, d, 0.18, dt);
                    });
                    this.harp(1479.98, 1.2, 0.11, 0.84);
                    this.harp(1760.0, 1.3, 0.10, 0.94);
                    this.timpani(146.83, 0.65, 0.22, 0.82);
                    break;
                case 'breeze':
                    this.noise(1.5, 0.10, 820, 'bandpass', 1650);
                    break;
                case 'titleChime':
                    [587.33, 739.99, 880, 1108.73, 1174.66, 1479.98, 1760].forEach((f, i) => this.harp(f, 1.8, 0.12, i * 0.095));
                    break;
            }
        }
    };

    /* ========================================================================
       CARTOON ART & CHARACTER RENDERERS (overscan-safe volumetric clouds!)
       ======================================================================== */

    function drawCloud(ctx, x, y, s, color, botColor) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.save();
        ctx.beginPath();
        ctx.arc(-34, 8, 26, 0, Math.PI * 2);
        ctx.arc(-2, -2, 35, 0, Math.PI * 2);
        ctx.arc(36, -15, 43, 0, Math.PI * 2);
        ctx.arc(76, -4, 34, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.clip();
        if (botColor) {
            const bg = ctx.createLinearGradient(0, -32, 0, 32);
            bg.addColorStop(0, 'rgba(255,255,255,0)');
            bg.addColorStop(0.62, 'rgba(255,255,255,0)');
            bg.addColorStop(1, botColor);
            ctx.fillStyle = bg;
            ctx.fillRect(-70, -68, 200, 110);
        }
        ctx.restore();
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

    // Iconic Lightglass Blade helper (double-edged bevel blade, ricasso shoulders, etched golden Star-Crest,
    // winged royal-blue/indigo crossguard with gold diamond gem, emerald diamond-wrapped grip, blue crystal pommel)
    function drawMasterSword(ctx, sc, glow, t) {
        ctx.save();
        ctx.scale(sc, sc);
        const pulse = 0.5 + 0.5 * Math.sin((t || 0) * 6.5);

        if (glow > 0.15) {
            ctx.shadowColor = glow > 0.55 ? '#fde047' : '#38bdf8';
            ctx.shadowBlur = 10 + glow * 14 + pulse * 4;
        }

        // Blade left facet (bright polished silver-white) & right facet (cool steel-blue)
        ctx.beginPath();
        ctx.moveTo(-6, -15);
        ctx.lineTo(-9.5, -24); // flared ricasso shoulder
        ctx.lineTo(-7.2, -30);
        ctx.lineTo(-7.2, -92);
        ctx.lineTo(0, -112);   // razor tip
        ctx.lineTo(7.2, -92);
        ctx.lineTo(7.2, -30);
        ctx.lineTo(9.5, -24);  // flared ricasso shoulder
        ctx.lineTo(6, -15);
        ctx.closePath();
        ctx.fillStyle = glow > 0.55 ? '#fef9c3' : '#e2e8f0';
        ctx.fill();

        // Right bevel cool steel-blue half
        ctx.beginPath();
        ctx.moveTo(0, -112);
        ctx.lineTo(7.2, -92);
        ctx.lineTo(7.2, -30);
        ctx.lineTo(9.5, -24);
        ctx.lineTo(6, -15);
        ctx.lineTo(0, -15);
        ctx.closePath();
        ctx.fillStyle = glow > 0.55 ? '#fcd34d' : '#94a3b8';
        ctx.fill();

        // Crisp dark outline & central ridge highlight
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-6, -15); ctx.lineTo(-9.5, -24); ctx.lineTo(-7.2, -30); ctx.lineTo(-7.2, -92);
        ctx.lineTo(0, -112); ctx.lineTo(7.2, -92); ctx.lineTo(7.2, -30); ctx.lineTo(9.5, -24); ctx.lineTo(6, -15);
        ctx.closePath(); ctx.stroke();

        ctx.strokeStyle = glow > 0.45 ? 'rgba(255,255,255,0.95)' : 'rgba(224,242,254,0.88)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -108); ctx.stroke();

        // Delicate etched golden Star-Crest emblem near blade base
        ctx.fillStyle = '#facc15';
        const et = (tx, ty) => {
            ctx.beginPath(); ctx.moveTo(tx, ty - 2.6); ctx.lineTo(tx + 2.5, ty + 1.8); ctx.lineTo(tx - 2.5, ty + 1.8); ctx.closePath(); ctx.fill();
        };
        et(0, -34.5); et(-2.6, -29.8); et(2.6, -29.8);

        // Winged royal-blue / indigo crossguard sweeping gracefully upward
        ctx.fillStyle = '#3730a3';
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(-12, -11);
        ctx.lineTo(-27, -25); // left sweeping wing tip
        ctx.lineTo(-18, -22);
        ctx.lineTo(-9, -15);
        ctx.lineTo(0, -17);
        ctx.lineTo(9, -15);
        ctx.lineTo(18, -22);
        ctx.lineTo(27, -25);  // right sweeping wing tip
        ctx.lineTo(12, -11);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Faceted royal-blue upper wing bevel
        ctx.fillStyle = '#4f46e5';
        ctx.beginPath();
        ctx.moveTo(-25, -24); ctx.lineTo(-12, -14); ctx.lineTo(0, -16); ctx.lineTo(12, -14); ctx.lineTo(25, -24);
        ctx.lineTo(11, -17); ctx.lineTo(0, -19); ctx.lineTo(-11, -17); ctx.closePath(); ctx.fill();

        // Centered golden diamond hub gem
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, -18.5); ctx.lineTo(4.2, -12.5); ctx.lineTo(0, -6.5); ctx.lineTo(-4.2, -12.5); ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Dark emerald-green / teal diamond-wrapped grip + gold band rings
        ctx.fillStyle = '#0f766e';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-3.8, -7, 7.6, 17);
        ctx.strokeRect(-3.8, -7, 7.6, 17);
        ctx.strokeStyle = '#2dd4bf';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-3.5, -3); ctx.lineTo(3.5, 1);
        ctx.moveTo(3.5, -3); ctx.lineTo(-3.5, 1);
        ctx.moveTo(-3.5, 3); ctx.lineTo(3.5, 7);
        ctx.moveTo(3.5, 3); ctx.lineTo(-3.5, 7);
        ctx.stroke();
        // Gold band rings
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-4.6, -7.8, 9.2, 2.5);
        ctx.fillRect(-4.6, 8.2, 9.2, 2.5);

        // Flared royal-blue crystal/diamond pommel
        ctx.fillStyle = '#4338ca';
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 19); ctx.lineTo(-6, 12.5); ctx.lineTo(-3.5, 10.5); ctx.lineTo(3.5, 10.5); ctx.lineTo(6, 12.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    // CyberCritter Logo.jpg signature neck collar (X emblem) & PCB circuit-board chest with 3 IC chips!
    function drawCyberChest(ctx, t, compact) {
        const pulse = 0.78 + 0.22 * Math.sin((t || 0) * 3.8);
        const cyan = '#5eead4';
        const teal = '#2dd4bf';

        ctx.save();
        if (!compact) {
            // Full CyberCritter PCB chest on dark charcoal torso base
            ctx.strokeStyle = cyan;
            ctx.lineWidth = 1.35;
            ctx.globalAlpha = pulse;
            ctx.lineCap = 'round';

            // Symmetrical branching circuit traces fanning down across chest
            ctx.beginPath();
            ctx.moveTo(-18, -46); ctx.lineTo(-22, -38); ctx.lineTo(-22, -26);
            ctx.moveTo(-12, -45); ctx.lineTo(-14, -36); ctx.lineTo(-18, -32);
            ctx.moveTo(18, -46); ctx.lineTo(22, -38); ctx.lineTo(22, -26);
            ctx.moveTo(12, -45); ctx.lineTo(14, -36); ctx.lineTo(18, -32);
            ctx.moveTo(0, -45); ctx.lineTo(0, -16);
            ctx.moveTo(-6, -24); ctx.lineTo(-10, -17);
            ctx.moveTo(6, -24); ctx.lineTo(10, -17);
            ctx.stroke();

            // Three microchip IC modules with tiny silver side pins!
            const drawChip = (cx, cy, sz, fillCol, borderCol) => {
                ctx.globalAlpha = 1;
                ctx.fillStyle = '#cbd5e1';
                for (let p = -1; p <= 1; p++) {
                    ctx.fillRect(cx + p * 2.7 - 0.6, cy - sz / 2 - 2.0, 1.2, 2.0);
                    ctx.fillRect(cx + p * 2.7 - 0.6, cy + sz / 2, 1.2, 2.0);
                    ctx.fillRect(cx - sz / 2 - 2.0, cy + p * 2.7 - 0.6, 2.0, 1.2);
                    ctx.fillRect(cx + sz / 2, cy + p * 2.7 - 0.6, 2.0, 1.2);
                }
                ctx.fillStyle = fillCol;
                ctx.strokeStyle = borderCol;
                ctx.lineWidth = 1.0;
                ctx.fillRect(cx - sz / 2, cy - sz / 2, sz, sz);
                ctx.strokeRect(cx - sz / 2, cy - sz / 2, sz, sz);
            };
            drawChip(-13, -33, 7.6, '#2dd4bf', '#99f6e4'); // Left teal/cyan IC
            drawChip(0, -32, 7.2, '#cbd5e1', '#f8fafc');   // Center metallic silver IC
            drawChip(13, -33, 7.6, '#1e293b', '#64748b');  // Right dark charcoal IC

            // Tiny lower chest SMD pads matching logo (pink left, teal right)
            ctx.fillStyle = '#f472b6'; ctx.fillRect(-16, -20, 5.5, 2.8);
            ctx.fillStyle = teal;      ctx.fillRect(10.5, -20, 5.5, 2.8);

            // Via dots & tiny pink/cream accent dots
            [[-22, -26, cyan], [22, -26, cyan], [-18, -42, '#f472b6'], [18, -42, '#fde68a'],
             [-7, -41, '#fde68a'], [7, -41, '#f472b6'], [-10, -17, cyan], [10, -17, '#fde68a']].forEach(([dx, dy, dc]) => {
                ctx.fillStyle = dc;
                ctx.beginPath(); ctx.arc(dx, dy, 1.45, 0, Math.PI * 2); ctx.fill();
            });
        } else {
            // Compact PCB accent traces inside the green tunic V-neck window
            ctx.strokeStyle = cyan;
            ctx.lineWidth = 1.2;
            ctx.globalAlpha = pulse;
            ctx.beginPath();
            ctx.moveTo(0, -49); ctx.lineTo(0, -35);
            ctx.moveTo(-5, -46); ctx.lineTo(-3, -40);
            ctx.moveTo(5, -46); ctx.lineTo(3, -40);
            ctx.stroke();
            ctx.fillStyle = '#2dd4bf';
            ctx.fillRect(-3.2, -43.5, 6.4, 5.6);
        }

        // Iconic curved dark collar with bright mint-cyan outline & centered glowing 'X' emblem tag!
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#111827';
        ctx.strokeStyle = cyan;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-17, -56);
        ctx.quadraticCurveTo(0, -47, 17, -56);
        ctx.lineTo(18, -50);
        ctx.quadraticCurveTo(0, -41, -18, -50);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Centered glowing X tag
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = cyan;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, -49.2, 5.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#99f6e4';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-2.6, -51.8); ctx.lineTo(2.6, -46.6);
        ctx.moveTo(2.6, -51.8); ctx.lineTo(-2.6, -46.6);
        ctx.stroke();
        ctx.restore();
    }

    // Iggy-Byte is an original cyber-fantasy bipedal hero.
    function drawIggyHero(ctx, x, y, o) {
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
        ctx.translate(0, Math.sin(t * 2.7) * 1.0 - (Math.abs(walk) > 0.01 ? Math.abs(Math.sin(walk)) * 1.8 : 0));
        ctx.rotate((o.lean || 0) + Math.sin(t * 1.7) * 0.010);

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

        // Cute waggy Boston Terrier stub tail!
        const tailWag = Math.sin(t * (expr === 'win' || expr === 'happy' ? 14 : 6)) * 0.42;
        ctx.save();
        ctx.translate(-26, -24);
        ctx.rotate(-0.55 + tailWag);
        ctx.fillStyle = '#182235'; ctx.strokeStyle = '#070b14'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(-7, -3, 8.5, 5.2, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();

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

        // Bipedal hind legs (2 paws on ground with crisp alternating heroic stride!)
        const isWalking = Math.abs(walk) > 0.01;
        const l1 = isWalking ? Math.sin(walk) * 5.8 : 0;
        const l2 = isWalking ? -Math.sin(walk) * 5.8 : 0;
        const lift1 = isWalking ? Math.max(0, Math.cos(walk)) * 7.5 : 0;
        const lift2 = isWalking ? Math.max(0, -Math.cos(walk)) * 7.5 : 0;
        const drawLeg = (lx, ly, colTop) => {
            ctx.save();
            ctx.lineWidth = 2.8;
            ctx.strokeStyle = '#0f172a';
            if (hasGear) {
                // Articulated upper leg + fitted brown Link boot + rolled leather cuff
                ctx.fillStyle = colTop;
                ctx.beginPath();
                ctx.roundRect(lx - 7.5, ly - 26, 15, 14, 6);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#92400e';
                ctx.beginPath();
                ctx.roundRect(lx - 8, ly - 16, 16, 14, 5);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#b45309';
                ctx.beginPath();
                ctx.roundRect(lx - 9.5, ly - 17.5, 19, 5, 2.5);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#78350f';
                ctx.beginPath();
                ctx.ellipse(lx + 3.2, ly - 2.5, 9.2, 5.2, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            } else {
                ctx.fillStyle = colTop;
                ctx.beginPath();
                ctx.roundRect(lx - 7.5, ly - 25, 15, 22, 7);
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath();
                ctx.ellipse(lx + 3.0, ly - 2.5, 9.2, 5.4, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        };
        // Only TWO hind legs stand on the ground! (Upper 2 paws are arms wielding sword & shield)
        drawLeg(-14 + l1, 4 - lift1, '#1e293b');
        drawLeg(14 + l2, 4 - lift2, '#111827');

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
            // Dark CyberCritter circuit fur peeking cleanly inside tunic V-neck + glowing X collar!
            ctx.fillStyle = '#111827';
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
            drawCyberChest(ctx, t, true);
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
            // Signature CyberCritter Logo.jpg charcoal fur base + mint-cyan PCB circuit board chest & X collar!
            ctx.fillStyle = '#111827';
            ctx.strokeStyle = '#5eead4';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, -34, 30, 26, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            drawCyberChest(ctx, t, false);
        }
        ctx.restore();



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

        // Cute expressive eyes (luminous cream happy arcs pop crisply on dark fur!)
        const blink = (Math.sin(t * 0.9) > 0.985 && expr === 'happy');
        const drawEye = (ex, ey) => {
            if (blink || expr === 'win') {
                ctx.lineCap = 'round';
                ctx.strokeStyle = 'rgba(255,255,255,0.28)';
                ctx.lineWidth = 8.2;
                ctx.beginPath();
                ctx.arc(ex, ey + 3, 8.0, Math.PI * 1.12, Math.PI * 1.88);
                ctx.stroke();
                ctx.strokeStyle = '#fef9c3';
                ctx.lineWidth = 4.4;
                ctx.beginPath();
                ctx.arc(ex, ey + 3, 8.0, Math.PI * 1.12, Math.PI * 1.88);
                ctx.stroke();
                return;
            }
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            const er = expr === 'shock' ? 11 : 9.6;
            ctx.beginPath();
            ctx.arc(ex, ey, er, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            const px = ex + (expr === 'brave' ? 1.8 : 0.8);
            const py = ey + 0.5;
            const ir = expr === 'shock' ? 4.4 : 6.2;
            const ig = ctx.createRadialGradient(px - 1, py - 1, 1, px, py, ir);
            ig.addColorStop(0, '#92400e');
            ig.addColorStop(0.55, '#451a03');
            ig.addColorStop(1, '#0f172a');
            ctx.fillStyle = ig;
            ctx.beginPath(); ctx.arc(px, py, ir, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#05080f';
            ctx.beginPath(); ctx.arc(px, py, ir * 0.5, 0, Math.PI * 2); ctx.fill();
            // Twin glossy catchlights
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(ex - 2.2, ey - 2.8, 2.8, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(ex + 2.5, ey + 2.6, 1.4, 0, Math.PI * 2); ctx.fill();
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

        // ---- UPPER BIPEDAL ARMS & PAWS (left arm wields Shield, right arm wields Master Sword!) ----
        const armSwing = isWalking ? Math.sin(walk) * 0.42 : 0;

        // Helper to draw an articulated upper arm ending in a crisp white Boston Terrier paw
        const drawArmPaw = (shoulderX, shoulderY, elbowAng, armLen, cuffCol) => {
            ctx.save();
            ctx.translate(shoulderX, shoulderY);
            ctx.rotate(elbowAng);
            ctx.fillStyle = hasGear ? '#16a34a' : '#111827';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.roundRect(-6.5, -5, 13, armLen, 6);
            ctx.fill(); ctx.stroke();
            if (hasGear) {
                // Wrist cuff / gauntlet accent
                ctx.fillStyle = cuffCol || '#92400e';
                ctx.beginPath(); ctx.roundRect(-7.5, armLen - 11, 15, 6, 3); ctx.fill(); ctx.stroke();
            }
            // Crisp white paw hand
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.arc(0, armLen + 1, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        };

        // Left arm / paw: swings naturally before gear, holds CyberCritters Shield once geared!
        if (!hasGear) {
            drawArmPaw(-25, -44, 0.28 + armSwing, 22);
        } else {
            const shX = shieldUp ? 22 : -24;
            const shY = shieldUp ? -46 : -44;
            const shAng = shieldUp ? -1.35 : (0.18 + armSwing * 0.45);
            drawArmPaw(shX, shY, shAng, shieldUp ? 18 : 20, '#92400e');
            ctx.save();
            ctx.translate(shieldUp ? 38 : -28, shieldUp ? -44 : -30);
            ctx.rotate(shieldUp ? 0.06 : -0.14);
            const sScale = shieldUp ? 1.15 : 0.86;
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
            // Golden Star-Crest emblem
            ctx.fillStyle = '#facc15';
            const tri = (tx, ty) => {
                ctx.beginPath(); ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + 6.5, ty + 4); ctx.lineTo(tx - 6.5, ty + 4); ctx.closePath(); ctx.fill();
            };
            tri(0, -10); tri(-6.8, 2); tri(6.8, 2);
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(0, 15, 5.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // Right arm / paw: swings naturally before sword pull, grips Master Sword hilt tightly across every pose!
        if (!hasSword) {
            drawArmPaw(25, -44, -0.28 - armSwing, 22);
        } else {
            const swordHandAng = expr === 'win' ? -2.25 : (swordAng < 0 ? -1.45 + swordAng * 0.25 : -0.65 + swordAng * 0.4);
            const armLen = 22;
            const rShoulderX = 24, rShoulderY = -44;
            const handX = rShoulderX - Math.sin(swordHandAng) * armLen;
            const handY = rShoulderY + Math.cos(swordHandAng) * armLen;
            drawArmPaw(rShoulderX, rShoulderY, swordHandAng, armLen, '#92400e');

            ctx.save();
            ctx.translate(handX, handY);
            const sAng = expr === 'win' ? 0.12 : (swordAng < 0 ? Math.max(0.24, -swordAng * 0.58) : swordAng);
            ctx.rotate(sAng);
            drawMasterSword(ctx, 1.0, glow, t);
            // Paw thumb/knuckle wrapping cleanly over the hilt
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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

    // Dark-fantasy Boss Greatsword (notched obsidian-steel blade, glowing crimson-magenta fuller,
    // spiked bronze-gold crossguard, dark wrapped grip & horned pommel)
    function drawBossGreatsword(ctx, t, shatter) {
        ctx.save();
        const pulse = 0.6 + 0.4 * Math.sin(t * 7.5);
        // Notched dark obsidian-steel wide blade
        const bg = ctx.createLinearGradient(-16, -18, 16, -148);
        bg.addColorStop(0, '#0f172a');
        bg.addColorStop(0.5, '#334155');
        bg.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#090310';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-13, -18);
        ctx.lineTo(-16, -54);
        ctx.lineTo(-10, -64); // battle notch
        ctx.lineTo(-15, -76);
        ctx.lineTo(-12, -126);
        ctx.lineTo(0, -158);   // menacing point
        ctx.lineTo(13, -124);
        ctx.lineTo(16, -90);
        ctx.lineTo(11, -80);  // battle notch
        ctx.lineTo(15, -66);
        ctx.lineTo(13, -18);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Glowing crimson-magenta fuller channel & runes
        ctx.strokeStyle = shatter > 0.2 ? '#fef08a' : ('rgba(255,46,196,' + (0.68 + 0.32 * pulse).toFixed(3) + ')');
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -132); ctx.stroke();
        ctx.strokeStyle = 'rgba(244,63,94,0.85)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-6, -42); ctx.lineTo(6, -50);
        ctx.moveTo(-6, -74); ctx.lineTo(6, -82);
        ctx.moveTo(-5, -104); ctx.lineTo(5, -112);
        ctx.stroke();

        // Energy fracture cracks when boss is dying
        if (shatter > 0.05) {
            ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(1, shatter * 1.4).toFixed(3) + ')';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-14, -64); ctx.lineTo(0, -72); ctx.lineTo(14, -68);
            ctx.moveTo(-12, -102); ctx.lineTo(2, -96); ctx.lineTo(13, -106);
            ctx.stroke();
        }

        // Spiked bronze-gold crossguard
        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-38, -22);
        ctx.lineTo(-18, -10);
        ctx.lineTo(0, -6);
        ctx.lineTo(18, -10);
        ctx.lineTo(38, -22);
        ctx.lineTo(24, -18);
        ctx.lineTo(12, -22);
        ctx.lineTo(0, -20);
        ctx.lineTo(-12, -22);
        ctx.lineTo(-24, -18);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Dark crimson core gem on guard
        ctx.fillStyle = '#ff2ec4';
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(6, -14); ctx.lineTo(0, -6); ctx.lineTo(-6, -14); ctx.closePath(); ctx.fill();

        // Dark wrapped grip & horned obsidian pommel
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-5.5, -6, 11, 28);
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(5, 8); ctx.moveTo(-5, 10); ctx.lineTo(5, 16); ctx.stroke();
        ctx.fillStyle = '#27272a'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-12, 22); ctx.lineTo(0, 34); ctx.lineTo(12, 22); ctx.lineTo(0, 26); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
    }

    // Towering armored storm-warden boss: the Static Warden.
    function drawStaticWarden(ctx, x, y, o) {
        o = o || {};
        const sc = o.scale || 1;
        const t = o.t || 0;
        const expr = o.expr || 'grin'; // grin, laugh, hurt, dizzy, roar
        const hit = clamp(o.hit || 0, 0, 1);
        const alpha = o.alpha !== undefined ? o.alpha : 1;
        const recoilX = hit > 0.01 ? Math.sin(t * 95) * 4 * hit + hit * 10 : 0;

        // If taking damage, render boss body into a reusable offscreen buffer so we can apply
        // a clean Final Fantasy-style crimson damage tint (source-atop) with ZERO yellow flash!
        let _mainCtx = null, _offC = null;
        const _useTint = hit > 0.02 && typeof document !== 'undefined';
        if (_useTint) {
            if (!drawStaticWarden._tintCanvas) {
                drawStaticWarden._tintCanvas = document.createElement('canvas');
                drawStaticWarden._tintCanvas.width = 480;
                drawStaticWarden._tintCanvas.height = 440;
            }
            _offC = drawStaticWarden._tintCanvas;
            const octx = _offC.getContext('2d');
            octx.clearRect(0, 0, _offC.width, _offC.height);
            _mainCtx = ctx;
            ctx = octx;
            ctx.save();
            ctx.translate(240, 340);
            ctx.scale(sc, sc);
        } else {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x + recoilX, y);
            ctx.scale(sc, sc);
        }

        const breathe = Math.sin(t * 3.1) * 4;
        const auraPulse = 0.55 + Math.sin(t * 4.8) * 0.25;

        // Heavy ground contact shadow + corrupted floor sigil
        ctx.fillStyle = 'rgba(5,2,14,0.62)';
        ctx.beginPath(); ctx.ellipse(0, 12, 114, 24, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(244,63,94,' + (0.28 + 0.22 * auraPulse) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 12, 128 + Math.sin(t * 3) * 6, 28, 0, 0, Math.PI * 2); ctx.stroke();

        // Dark-magic radial aura & rotating arcane sigil ring behind him
        const bgAura = ctx.createRadialGradient(0, -118, 22, 0, -118, 175);
        bgAura.addColorStop(0, 'rgba(190,18,60,' + (0.30 * auraPulse) + ')');
        bgAura.addColorStop(0.5, 'rgba(88,28,135,' + (0.26 * auraPulse) + ')');
        bgAura.addColorStop(1, 'rgba(15,5,24,0)');
        ctx.fillStyle = bgAura;
        ctx.beginPath(); ctx.arc(0, -118, 175, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.translate(0, -126);
        ctx.rotate(t * 0.7);
        ctx.strokeStyle = 'rgba(244,63,94,0.34)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([16, 10]);
        ctx.beginPath(); ctx.arc(0, 0, 134, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Tattered billowing obsidian cape with jagged torn bottom & shadow tendrils
        const cw = Math.sin(t * 5.0) * 18;
        const capeG = ctx.createLinearGradient(0, -165, 0, 16);
        capeG.addColorStop(0, '#1e0a36');
        capeG.addColorStop(0.65, '#3b0764');
        capeG.addColorStop(1, '#0c0416');
        ctx.fillStyle = capeG;
        ctx.strokeStyle = '#090310';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-88, -158);
        ctx.quadraticCurveTo(-152 + cw, -80, -138 + cw * 1.25, 10);
        ctx.lineTo(-96 + cw * 0.8, -16);
        ctx.lineTo(-56 + cw * 0.5, 14);
        ctx.lineTo(-18, -18);
        ctx.lineTo(22, 16);
        ctx.lineTo(66 - cw * 0.5, -14);
        ctx.lineTo(104 - cw * 0.8, 12);
        ctx.lineTo(138 - cw * 1.25, 8);
        ctx.quadraticCurveTo(152 - cw, -80, 88, -158);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Crimson inner cape lining glint
        ctx.strokeStyle = 'rgba(225,29,72,0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-78, -148);
        ctx.quadraticCurveTo(-124 + cw, -72, -112 + cw, -4);
        ctx.moveTo(78, -148);
        ctx.quadraticCurveTo(124 - cw, -72, 112 - cw, -4);
        ctx.stroke();

        // Orbiting corrupted rune shards (diamond obsidian crystals + electric glow)
        for (let i = 0; i < 4; i++) {
            const a = t * 2.1 + i * Math.PI * 0.5;
            const ox = Math.cos(a) * 136;
            const oy = -114 + Math.sin(a * 1.4) * 36;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(t * 2.4 + i);
            ctx.fillStyle = '#0f071c';
            ctx.strokeStyle = i % 2 === 0 ? '#f43f5e' : '#38bdf8';
            ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 0); ctx.lineTo(0, 14); ctx.lineTo(-10, 0); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#7dd3fc';
            ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // Broad-shouldered armored demon torso (obsidian-violet + bronze trim; preserves colors on hit)
        const bodyCol = '#2e1045';
        const armorCol = '#1f232c';
        const bronze = '#b45309';

        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = '#090310';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-88, -146 + breathe);
        ctx.quadraticCurveTo(-98, -72, -60, -8);
        ctx.lineTo(60, -8);
        ctx.quadraticCurveTo(98, -72, 88, -146 + breathe);
        ctx.quadraticCurveTo(0, -172 + breathe, -88, -146 + breathe);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Cracked obsidian & bronze breastplate
        ctx.fillStyle = armorCol;
        ctx.strokeStyle = bronze;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-64, -138 + breathe);
        ctx.lineTo(64, -138 + breathe);
        ctx.lineTo(48, -44 + breathe * 0.5);
        ctx.lineTo(0, -24 + breathe * 0.5);
        ctx.lineTo(-48, -44 + breathe * 0.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Glowing corrupted chest rune core + pulsing energy cracks
        const coreR = 22 + Math.sin(t * 6.5) * 3;
        const cg = ctx.createRadialGradient(0, -86 + breathe * 0.7, 3, 0, -86 + breathe * 0.7, coreR * 1.9);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.28, '#ff2ec4');
        cg.addColorStop(0.62, '#dc2626');
        cg.addColorStop(1, 'rgba(220,38,38,0)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(0, -86 + breathe * 0.7, coreR * 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff2ec4';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -110 + breathe * 0.7); ctx.lineTo(18, -86 + breathe * 0.7);
        ctx.lineTo(0, -62 + breathe * 0.7); ctx.lineTo(-18, -86 + breathe * 0.7);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Glowing armor fissure cracks radiating from core
        ctx.strokeStyle = 'rgba(251,113,133,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, -86 + breathe * 0.7); ctx.lineTo(-38, -104 + breathe); ctx.lineTo(-50, -96 + breathe);
        ctx.moveTo(18, -86 + breathe * 0.7); ctx.lineTo(36, -70 + breathe); ctx.lineTo(48, -76 + breathe);
        ctx.moveTo(0, -62 + breathe * 0.7); ctx.lineTo(-8, -42 + breathe * 0.5);
        ctx.stroke();

        // Spiked bronze-trimmed obsidian shoulder pauldrons & clawed gauntlets crackling with dark lightning
        const armRaise = expr === 'roar' || expr === 'laugh' ? -38 : (Math.sin(t * 3.8) * 10);
        const drawArm = (side) => {
            // Spiked shoulder pauldron
            ctx.save();
            ctx.translate(side * 86, -138 + breathe);
            ctx.fillStyle = armorCol; ctx.strokeStyle = bronze; ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, 34, 24, side * 0.25, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            // Shoulder spikes
            ctx.fillStyle = '#d6d3d1'; ctx.strokeStyle = '#18181b'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(side * 12, -16); ctx.lineTo(side * 36, -42); ctx.lineTo(side * 28, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.translate(side * 96, -118 + breathe);
            ctx.rotate(side * (0.34 + armRaise * 0.016));
            ctx.fillStyle = bodyCol; ctx.strokeStyle = '#090310'; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.roundRect(-22, -12, 44, 72, 18); ctx.fill(); ctx.stroke();
            // Armored bronze gauntlet cuff
            ctx.fillStyle = bronze; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3;
            ctx.fillRect(-25, 34, 50, 14); ctx.strokeRect(-25, 34, 50, 14);
            // Dark clawed fist
            ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#090310';
            ctx.beginPath(); ctx.arc(0, 58, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Sharp metallic claws
            ctx.fillStyle = '#e2e8f0';
            for (let cl = -1; cl <= 1; cl++) {
                ctx.beginPath();
                ctx.moveTo(cl * 10 - 3, 72); ctx.lineTo(cl * 12, 92); ctx.lineTo(cl * 10 + 3, 72);
                ctx.closePath(); ctx.fill();
            }
            // Imposing dark-fantasy Greatsword gripped firmly in boss's left clawed gauntlet (facing Iggy!)
            if (side === -1 && !(o.hideSword)) {
                ctx.save();
                ctx.translate(-2, 58);
                const swTilt = expr === 'roar' ? -0.92 : (expr === 'laugh' ? -0.58 + Math.sin(t * 14) * 0.12 : (expr === 'dizzy' ? -1.45 : -0.78 + Math.sin(t * 3.2) * 0.08));
                ctx.rotate(swTilt + (o.swordTilt || 0));
                drawBossGreatsword(ctx, t, o.shatter || 0);
                // Clawed fingers gripping tightly over hilt
                ctx.fillStyle = '#18181b';
                ctx.strokeStyle = '#090310';
                ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.arc(0, 6, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.restore();
            }
            // Crackling dark lightning around fists when roaring/grinning
            if (expr === 'roar' || expr === 'laugh') {
                ctx.strokeStyle = side < 0 ? '#38bdf8' : '#ff2ec4';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(-16, 62); ctx.lineTo(Math.sin(t * 32) * 8, 76); ctx.lineTo(18, 66);
                ctx.stroke();
            }
            ctx.restore();
        };
        drawArm(-1);
        drawArm(1);

        // Menacing armored skull-demon head with ridged ram horns & dark iron crown
        ctx.save();
        ctx.translate(0, -182 + breathe + (expr === 'laugh' ? Math.sin(t * 22) * 7 : 0));

        // Huge curved metallic-sheened jagged ram horns
        const drawHorn = (side) => {
            const hg = ctx.createLinearGradient(side * 24, -20, side * 90, -96);
            hg.addColorStop(0, '#57534e');
            hg.addColorStop(0.55, '#d6d3d1');
            hg.addColorStop(1, '#f8fafc');
            ctx.fillStyle = hg;
            ctx.strokeStyle = '#1c1917';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(side * 30, -16);
            ctx.quadraticCurveTo(side * 96, -24, side * 90, -96);
            ctx.quadraticCurveTo(side * 72, -62, side * 46, -42);
            ctx.quadraticCurveTo(side * 26, -34, side * 16, -24);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Ridged horn rings
            ctx.strokeStyle = 'rgba(28,25,23,0.55)'; ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(side * 44, -26); ctx.lineTo(side * 56, -40);
            ctx.moveTo(side * 64, -44); ctx.lineTo(side * 76, -56);
            ctx.stroke();
        };
        drawHorn(-1); drawHorn(1);

        // Armored jaw/face plate
        ctx.fillStyle = '#3b1557';
        ctx.strokeStyle = '#090310';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-48, -32);
        ctx.quadraticCurveTo(0, -56, 48, -32);
        ctx.lineTo(54, 10);
        ctx.lineTo(28, 42);
        ctx.lineTo(-28, 42);
        ctx.lineTo(-54, 10);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Dark-iron jagged war crown with glowing crimson gem
        ctx.fillStyle = '#27272a';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-36, -36); ctx.lineTo(-30, -70); ctx.lineTo(-14, -48); ctx.lineTo(0, -82);
        ctx.lineTo(14, -48); ctx.lineTo(30, -70); ctx.lineTo(36, -36);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff2ec4';
        ctx.beginPath(); ctx.arc(0, -54, 6.5, 0, Math.PI * 2); ctx.fill();

        // Glowing fiery slit eyes with energy trails (or comical X eyes when bonked/dizzy!)
        const drawBossEye = (ex) => {
            if (expr === 'dizzy' || expr === 'hurt') {
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 4.5;
                ctx.beginPath(); ctx.moveTo(ex - 9, -15); ctx.lineTo(ex + 9, 1); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(ex + 9, -15); ctx.lineTo(ex - 9, 1); ctx.stroke();
            } else {
                const eg = ctx.createRadialGradient(ex, -8, 1, ex, -8, 22);
                eg.addColorStop(0, '#fef08a');
                eg.addColorStop(0.45, '#ef4444');
                eg.addColorStop(1, 'rgba(239,68,68,0)');
                ctx.fillStyle = eg;
                ctx.beginPath(); ctx.arc(ex, -8, 22, 0, Math.PI * 2); ctx.fill();
                // Narrow angry glowing slit eye
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.moveTo(ex - 14, -13); ctx.quadraticCurveTo(ex, -3, ex + 14, -10);
                ctx.quadraticCurveTo(ex, 0, ex - 14, -13); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(ex - 2, -11, 4, 8);
                // Trailing energy wisp flicking outward
                ctx.strokeStyle = 'rgba(244,63,94,0.8)'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(ex + (ex < 0 ? -12 : 12), -10); ctx.lineTo(ex + (ex < 0 ? -30 : 30), -18 + Math.sin(t * 14) * 5); ctx.stroke();
            }
        };
        drawBossEye(-21); drawBossEye(21);

        // Heavy armored snout & snarling magma-glow mouth + razor tusks
        ctx.fillStyle = '#581c87';
        ctx.strokeStyle = '#090310';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-20, 4); ctx.lineTo(20, 4); ctx.lineTo(26, 22); ctx.lineTo(-26, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#180524';
        ctx.beginPath(); ctx.arc(-8, 13, 4, 0, Math.PI * 2); ctx.arc(8, 13, 4, 0, Math.PI * 2); ctx.fill();

        const mouthOpen = expr === 'laugh' || expr === 'roar';
        ctx.fillStyle = mouthOpen ? '#dc2626' : '#0f0518';
        ctx.beginPath();
        ctx.ellipse(0, 31, mouthOpen ? 26 : 20, mouthOpen ? 12 : 5, 0, 0, Math.PI);
        ctx.fill();
        if (mouthOpen) {
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.ellipse(0, 33, 14, 5, 0, 0, Math.PI); ctx.fill();
        }
        // Sharp curved metallic upward tusks
        ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2.5;
        [-1, 1].forEach(ts => {
            ctx.beginPath();
            ctx.moveTo(ts * 20, 32);
            ctx.quadraticCurveTo(ts * 28, 16, ts * 16, 4);
            ctx.lineTo(ts * 10, 28);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        });

        // Circling dizzy stars when bonked!
        if (expr === 'dizzy') {
            for (let i = 0; i < 4; i++) {
                const a = t * 5 + i * Math.PI * 0.5;
                drawSparkle(ctx, Math.cos(a) * 66, -86 + Math.sin(a) * 14, 14, '#fde047', t * 4);
            }
        }
        ctx.restore();
        ctx.restore();

        if (_useTint && _mainCtx) {
            const octx = _offC.getContext('2d');
            octx.save();
            octx.globalCompositeOperation = 'source-atop';
            // Smooth crimson/red Final Fantasy damage tint (alpha 0.0 -> 0.40 max)
            octx.fillStyle = 'rgba(220,38,38,' + (hit * 0.40).toFixed(3) + ')';
            octx.fillRect(0, 0, _offC.width, _offC.height);
            octx.restore();

            _mainCtx.save();
            _mainCtx.globalAlpha = alpha;
            _mainCtx.drawImage(_offC, x + recoilX - 240, y - 340);
            _mainCtx.restore();
        }
    }

    // Reusable Epic Gothic Fortress & Citadel silhouette with buttresses, spires, stained-glass & banners
    function drawEpicCastle(ctx, x, y, sc, t, mode) {
        // mode: 'meadow' | 'sunset' | 'dark'
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc, sc);
        const body = mode === 'dark' ? '#140c21' : (mode === 'sunset' ? '#31124f' : '#475569');
        const mid  = mode === 'dark' ? '#1f1333' : (mode === 'sunset' ? '#4c1d95' : '#64748b');
        const lit  = mode === 'dark' ? '#3b1d5e' : (mode === 'sunset' ? '#7c3aed' : '#94a3b8');
        const rim  = mode === 'dark' ? 'rgba(244,63,94,0.42)' : (mode === 'sunset' ? 'rgba(253,186,116,0.55)' : 'rgba(224,242,254,0.55)');
        const winC = mode === 'dark' ? '#ff2ec4' : '#fde047';
        const winG = mode === 'dark' ? 'rgba(255,46,196,0.48)' : 'rgba(253,224,71,0.48)';
        const banC = mode === 'dark' ? '#be123c' : (mode === 'sunset' ? '#f59e0b' : '#0284c7');

        // Craggy rock cliff foundation
        ctx.fillStyle = mode === 'dark' ? '#0b0714' : '#334155';
        ctx.beginPath();
        ctx.moveTo(-185, 130); ctx.lineTo(-148, 38); ctx.lineTo(148, 38); ctx.lineTo(188, 130);
        ctx.closePath(); ctx.fill();

        // Outer rampart wall & arched stone bridge approach
        ctx.fillStyle = body;
        ctx.fillRect(-146, -12, 292, 62);
        // Battlement crenellations along rampart
        for (let cx = -142; cx <= 134; cx += 22) {
            ctx.fillRect(cx, -24, 12, 14);
        }

        // Flying buttresses flanking main keep
        [-1, 1].forEach(side => {
            ctx.fillStyle = mid;
            ctx.beginPath();
            ctx.moveTo(side * 34, -84);
            ctx.quadraticCurveTo(side * 72, -52, side * 90, 40);
            ctx.lineTo(side * 70, 40);
            ctx.quadraticCurveTo(side * 56, -34, side * 34, -56);
            ctx.closePath(); ctx.fill();
        });

        // Side turrets with steep needle spires
        [[-118, -88, 22, 118, 52], [-66, -118, 24, 148, 58], [66, -118, 24, 148, 58], [118, -88, 22, 118, 52]].forEach(([tx, ty, tw, th, sh], bi) => {
            ctx.fillStyle = body;
            ctx.fillRect(tx - tw, ty, tw * 2, th);
            ctx.fillStyle = lit;
            ctx.fillRect(tx - tw + 4, ty, tw * 0.55, th);
            // Spire roof
            ctx.fillStyle = mid;
            ctx.beginPath(); ctx.moveTo(tx - tw - 6, ty + 4); ctx.lineTo(tx, ty - sh); ctx.lineTo(tx + tw + 6, ty + 4); ctx.closePath(); ctx.fill();
            // Rim light edge on spire
            ctx.strokeStyle = rim; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(tx, ty - sh); ctx.lineTo(tx - tw - 6, ty + 4); ctx.stroke();
            // Fluttering pennant banner
            const fw = Math.sin(t * 4.5 + bi * 1.4) * 5;
            ctx.fillStyle = banC;
            ctx.beginPath(); ctx.moveTo(tx, ty - sh - 22); ctx.lineTo(tx, ty - sh - 3); ctx.lineTo(tx + 24, ty - sh - 12 + fw); ctx.closePath(); ctx.fill();
        });

        // Soaring central keep & Gothic spire
        ctx.fillStyle = body;
        ctx.fillRect(-40, -158, 80, 198);
        ctx.fillStyle = lit;
        ctx.fillRect(-34, -158, 22, 198);
        ctx.fillStyle = mid;
        ctx.beginPath(); ctx.moveTo(-48, -156); ctx.lineTo(0, -242); ctx.lineTo(48, -156); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = rim; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, -242); ctx.lineTo(-48, -156); ctx.stroke();
        // Top royal/cursed banner
        const tfw = Math.sin(t * 5.0) * 6;
        ctx.fillStyle = banC;
        ctx.beginPath(); ctx.moveTo(0, -270); ctx.lineTo(0, -244); ctx.lineTo(32, -256 + tfw); ctx.closePath(); ctx.fill();

        // Central glowing rose stained-glass window + arched lancet windows
        const rg = ctx.createRadialGradient(0, -112, 4, 0, -112, 42);
        rg.addColorStop(0, winC);
        rg.addColorStop(0.5, winG);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(0, -112, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = winC;
        ctx.beginPath(); ctx.arc(0, -112, 14, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = body; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(-14, -112); ctx.lineTo(14, -112); ctx.moveTo(0, -126); ctx.lineTo(0, -98); ctx.stroke();

        // Arched windows on keep & turrets
        ctx.fillStyle = winC;
        [[-16, -64, 10, 22], [6, -64, 10, 22], [-72, -88, 12, 22], [60, -88, 12, 22],
         [-124, -62, 10, 18], [114, -62, 10, 18], [-10, 4, 20, 36]].forEach(([wx, wy, ww, wh]) => {
            ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, [ww / 2, ww / 2, 0, 0]); ctx.fill();
        });

        // Flickering torch dots along outer rampart
        for (let fx = -120; fx <= 120; fx += 60) {
            const fl = 3.5 + Math.sin(t * 14 + fx) * 1.2;
            ctx.fillStyle = mode === 'dark' ? '#fb7185' : '#fbbf24';
            ctx.beginPath(); ctx.arc(fx, -14, fl, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    // Parallax sunlit meadow, silky amber sun, natural waterfall, forest & grand Citadel (Scenes 1 & 5)
    function drawMeadowBackdrop(ctx, t, sunsetMix, isEnding) {
        const sky = ctx.createLinearGradient(0, -120, 0, VH + 100);
        sky.addColorStop(0, lerpColor('#0369a1', '#1e1b4b', sunsetMix));
        sky.addColorStop(0.42, lerpColor('#38bdf8', '#c2410c', sunsetMix));
        sky.addColorStop(0.74, lerpColor('#bae6fd', '#f59e0b', sunsetMix));
        sky.addColorStop(1, lerpColor('#dcfce7', '#fde68a', sunsetMix));
        ctx.fillStyle = sky;
        ctx.fillRect(-160, -120, VW + 320, VH + 240);

        // Soft feathered golden-amber sun corona
        const sx = lerp(1025, 630, sunsetMix);
        const sy = lerp(136, 336, sunsetMix);
        const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 340);
        sg.addColorStop(0, lerpColor('rgba(255,247,194,0.92)', 'rgba(254,215,170,0.92)', sunsetMix));
        sg.addColorStop(0.18, lerpColor('rgba(253,224,71,0.62)', 'rgba(251,146,60,0.66)', sunsetMix));
        sg.addColorStop(0.45, lerpColor('rgba(251,191,36,0.24)', 'rgba(234,88,12,0.26)', sunsetMix));
        sg.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 340, 0, Math.PI * 2); ctx.fill();

        // Warm diagonal volumetric sunbeams
        ctx.save();
        for (let r = 0; r < 6; r++) {
            const ang = lerp(1.08, 0.72, sunsetMix) + r * 0.16 + Math.sin(t * 0.4 + r) * 0.02;
            const rayLen = 960;
            const rg = ctx.createLinearGradient(sx, sy, sx - Math.cos(ang) * rayLen, sy + Math.sin(ang) * rayLen);
            rg.addColorStop(0, lerpColor('rgba(254,240,138,0.18)', 'rgba(253,186,116,0.20)', sunsetMix));
            rg.addColorStop(1, 'rgba(254,240,138,0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - Math.cos(ang - 0.045) * rayLen, sy + Math.sin(ang - 0.045) * rayLen);
            ctx.lineTo(sx - Math.cos(ang + 0.045) * rayLen, sy + Math.sin(ang + 0.045) * rayLen);
            ctx.closePath(); ctx.fill();
        }
        ctx.restore();

        // Volumetric drifting clouds (kept low/wide on ending so Title stays razor clean!)
        const cloudTop = lerpColor('#f8fafc', '#fed7aa', sunsetMix);
        const cloudBot = lerpColor('rgba(148,197,235,0.45)', 'rgba(157,23,77,0.38)', sunsetMix);
        const count = isEnding ? 4 : 7;
        for (let i = 0; i < count; i++) {
            const depth = 0.6 + (i % 3) * 0.25;
            const cx = isEnding
                ? [140, 1140, 290, 1080][i] + Math.sin(t * 0.12 + i) * 14
                : ((i * 235 + t * (9 + i * 2.6) * depth) % (VW + 440)) - 220;
            const cy = isEnding ? [124, 118, 304, 308][i] : 62 + (i % 3) * 52;
            ctx.globalAlpha = isEnding ? 0.56 : 0.72 + (i % 3) * 0.08;
            drawCloud(ctx, cx, cy, 0.72 + (i % 3) * 0.22, cloudTop, cloudBot);
        }
        ctx.globalAlpha = 1;

        // Distant flapping birds
        ctx.strokeStyle = lerpColor('rgba(30,41,59,0.52)', 'rgba(49,46,129,0.62)', sunsetMix);
        ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (let b = 0; b < 5; b++) {
            const bx = ((b * 185 + t * (26 + b * 6)) % (VW + 120)) - 60;
            const by = 115 + (b % 3) * 34 + Math.sin(t * 2.1 + b * 1.7) * 10;
            const flap = Math.sin(t * 8.5 + b * 2.3) * 5.5;
            ctx.beginPath(); ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by); ctx.quadraticCurveTo(bx + 4, by - 4, bx + 9, by + flap); ctx.stroke();
        }

        // Far misty mountain range with sunlit snow caps (overscan!)
        ctx.fillStyle = lerpColor('#6497b1', '#5b21b6', sunsetMix);
        ctx.beginPath(); ctx.moveTo(-160, 445);
        ctx.lineTo(110, 295); ctx.lineTo(240, 385); ctx.lineTo(395, 252);
        ctx.lineTo(540, 378); ctx.lineTo(710, 275); ctx.lineTo(860, 365);
        ctx.lineTo(1060, 260); ctx.lineTo(1200, 355); ctx.lineTo(VW + 160, 325);
        ctx.lineTo(VW + 160, VH + 100); ctx.lineTo(-160, VH + 100); ctx.closePath(); ctx.fill();
        if (sunsetMix < 0.5) {
            ctx.fillStyle = 'rgba(248,250,252,0.58)';
            [[110, 295], [395, 252], [710, 275], [1060, 260]].forEach(([mx, my]) => {
                ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx - 38, my + 44);
                ctx.lineTo(mx - 10, my + 34); ctx.lineTo(mx + 8, my + 48); ctx.lineTo(mx + 38, my + 40);
                ctx.closePath(); ctx.fill();
            });
        }

        // Atmospheric valley haze
        const haze = ctx.createLinearGradient(0, 310, 0, 470);
        haze.addColorStop(0, lerpColor('rgba(224,242,254,0)', 'rgba(254,215,170,0)', sunsetMix));
        haze.addColorStop(0.65, lerpColor('rgba(224,242,254,0.38)', 'rgba(254,215,170,0.32)', sunsetMix));
        haze.addColorStop(1, lerpColor('rgba(224,242,254,0)', 'rgba(254,215,170,0)', sunsetMix));
        ctx.fillStyle = haze; ctx.fillRect(-160, 310, VW + 320, 160);

        // Grand Gothic Citadel perched cleanly on hill (lower-right during Ending for ZERO title overlap!)
        if (isEnding) {
            drawEpicCastle(ctx, 1085, 424, 0.64, t, 'sunset');
        } else {
            drawEpicCastle(ctx, 932, 412, 0.96, t, sunsetMix > 0.4 ? 'sunset' : 'meadow');
        }

        // Distant natural waterfall tucked into rounded rocky outcrop + foaming mist pool!
        const wfX = 148, wfTop = 348, wfH = 132;
        ctx.fillStyle = lerpColor('#475569', '#312e81', sunsetMix);
        ctx.beginPath();
        ctx.moveTo(74, 482);
        ctx.quadraticCurveTo(96, wfTop + 26, 134, wfTop);
        ctx.quadraticCurveTo(175, wfTop - 10, 214, wfTop + 12);
        ctx.quadraticCurveTo(246, wfTop + 34, 258, 484);
        ctx.closePath(); ctx.fill();
        const wfGrad = ctx.createLinearGradient(wfX, wfTop, wfX, wfTop + wfH);
        wfGrad.addColorStop(0, lerpColor('#e0f2fe', '#fef3c7', sunsetMix * 0.5));
        wfGrad.addColorStop(1, lerpColor('#38bdf8', '#fb923c', sunsetMix * 0.4));
        ctx.fillStyle = wfGrad;
        ctx.beginPath();
        ctx.moveTo(wfX + 2, wfTop + 8); ctx.lineTo(wfX + 28, wfTop + 8);
        ctx.quadraticCurveTo(wfX + 34, wfTop + wfH * 0.6, wfX + 32, wfTop + wfH);
        ctx.lineTo(wfX - 2, wfTop + wfH);
        ctx.quadraticCurveTo(wfX - 4, wfTop + wfH * 0.6, wfX + 2, wfTop + 8);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.6;
        for (let s = 0; s < 5; s++) {
            const sy2 = wfTop + 10 + ((t * 145 + s * 28) % (wfH - 20));
            ctx.beginPath(); ctx.moveTo(wfX + 4 + s * 5, sy2); ctx.lineTo(wfX + 4 + s * 5, sy2 + 15); ctx.stroke();
        }
        const splash = ctx.createRadialGradient(wfX + 15, wfTop + wfH - 2, 2, wfX + 15, wfTop + wfH - 2, 34);
        splash.addColorStop(0, 'rgba(255,255,255,0.72)'); splash.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = splash;
        ctx.beginPath(); ctx.ellipse(wfX + 15, wfTop + wfH - 2, 34 + Math.sin(t * 5) * 4, 14, 0, 0, Math.PI * 2); ctx.fill();

        // Layered parallax hills & sculpted oak trees
        ctx.fillStyle = lerpColor('#4ade80', '#166534', sunsetMix * 0.65);
        ctx.beginPath(); ctx.moveTo(-160, 442); ctx.quadraticCurveTo(320, 336, 640, 434); ctx.quadraticCurveTo(960, 326, VW + 160, 424); ctx.lineTo(VW + 160, VH + 100); ctx.lineTo(-160, VH + 100); ctx.closePath(); ctx.fill();

        const drawTree = (tx, ty, sc, shade, hi) => {
            const sway = Math.sin(t * 1.8 + tx * 0.03) * 3.5 * sc;
            ctx.fillStyle = lerpColor('#5c3a21', '#3b1d0d', sunsetMix * 0.5);
            ctx.beginPath();
            ctx.moveTo(tx - 11 * sc, ty + 4);
            ctx.quadraticCurveTo(tx - 6 * sc, ty - 24 * sc, tx - 5 * sc, ty - 48 * sc);
            ctx.lineTo(tx + 5 * sc, ty - 48 * sc);
            ctx.quadraticCurveTo(tx + 6 * sc, ty - 24 * sc, tx + 11 * sc, ty + 4);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = shade;
            ctx.beginPath();
            ctx.arc(tx + sway - 20 * sc, ty - 48 * sc, 24 * sc, 0, Math.PI * 2);
            ctx.arc(tx + sway + 20 * sc, ty - 46 * sc, 22 * sc, 0, Math.PI * 2);
            ctx.arc(tx + sway, ty - 70 * sc, 29 * sc, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = hi;
            ctx.beginPath();
            ctx.arc(tx + sway - 10 * sc, ty - 74 * sc, 16 * sc, 0, Math.PI * 2);
            ctx.arc(tx + sway + 12 * sc, ty - 62 * sc, 13 * sc, 0, Math.PI * 2);
            ctx.fill();
        };
        const tBack = lerpColor('#14532d', '#0f3923', sunsetMix * 0.6);
        const tMid  = lerpColor('#16a34a', '#15803d', sunsetMix * 0.55);
        const tLit  = lerpColor('#4ade80', '#eab308', sunsetMix * 0.45);
        [[58, 468, 1.05, tBack, tMid], [122, 474, 0.85, tMid, tLit], [268, 456, 0.92, tBack, tMid], [352, 470, 0.78, tMid, tLit], [1082, 462, 1.08, tBack, tMid], [1172, 474, 0.92, tMid, tLit], [1240, 468, 1.15, tBack, tMid]].forEach(([tx, ty, sc, col, hi]) => {
            if (isEnding && tx > 980 && tx < 1190) return;
            drawTree(tx, ty, sc, col, hi);
        });

        ctx.fillStyle = lerpColor('#22c55e', '#15803d', sunsetMix * 0.55);
        ctx.beginPath(); ctx.moveTo(-160, 496); ctx.quadraticCurveTo(420, 428, 860, 506); ctx.quadraticCurveTo(1090, 456, VW + 160, 490); ctx.lineTo(VW + 160, VH + 100); ctx.lineTo(-160, VH + 100); ctx.closePath(); ctx.fill();

        const fg = ctx.createLinearGradient(0, 520, 0, VH + 100);
        fg.addColorStop(0, lerpColor('#16a34a', '#14532d', sunsetMix * 0.4));
        fg.addColorStop(1, '#052e16');
        ctx.fillStyle = fg; ctx.fillRect(-160, 535, VW + 320, VH - 435);

        // Smooth winding flagstone path & glowing emerald crystal gem
        ctx.fillStyle = lerpColor('rgba(226,232,240,0.44)', 'rgba(254,243,199,0.22)', sunsetMix);
        ctx.beginPath();
        ctx.moveTo(-140, 588);
        ctx.quadraticCurveTo(420, 616, 775, 594);
        ctx.quadraticCurveTo(1040, 578, VW + 140, 608);
        ctx.lineTo(VW + 140, 632);
        ctx.quadraticCurveTo(1040, 604, 775, 618);
        ctx.quadraticCurveTo(420, 642, -140, 614);
        ctx.closePath(); ctx.fill();
        for (let s = 0; s < 11; s++) {
            const stx = 60 + s * 108;
            const sty = 602 + Math.sin(s * 0.72) * 10;
            ctx.fillStyle = lerpColor('rgba(248,250,252,0.52)', 'rgba(254,243,199,0.28)', sunsetMix);
            ctx.beginPath(); ctx.ellipse(stx, sty, 24 + (s % 2) * 7, 7.5, (hash(s) - 0.5) * 0.14, 0, Math.PI * 2); ctx.fill();
        }
        if (!isEnding) {
            ctx.save();
            ctx.translate(1112, 588 + Math.sin(t * 3.5) * 4);
            ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#dcfce7'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, -3); ctx.lineTo(7, 5); ctx.lineTo(0, 11); ctx.lineTo(-7, 5); ctx.lineTo(-7, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // Lush swaying multi-blade meadow tufts, wildflowers & drifting golden pollen
        for (let i = 0; i < 40; i++) {
            const gx = hash(i * 3.1) * (VW + 120) - 60, gy = 544 + hash(i * 7.7) * 150, sw = Math.sin(t * 2.8 + i) * 5.5;
            ctx.strokeStyle = i % 2 === 0 ? '#4ade80' : '#86efac'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(gx, gy); ctx.lineTo(gx + sw, gy - 18);
            ctx.moveTo(gx + 5, gy); ctx.lineTo(gx + 5 + sw * 0.75, gy - 13);
            ctx.stroke();
            if (i % 3 === 0) {
                ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f472b6';
                ctx.beginPath(); ctx.arc(gx + sw, gy - 19, 4.6, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(gx + sw, gy - 19, 1.8, 0, Math.PI * 2); ctx.fill();
            }
        }
        for (let i = 0; i < 24; i++) {
            const fx = ((hash(i * 11.3) * VW + t * (24 + (i % 4) * 9)) % (VW + 40)) - 20;
            const fy = (hash(i * 5.9) * 540 + Math.sin(t * 2 + i) * 24 + 580) % 600;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.85)' : 'rgba(134,239,172,0.72)';
            ctx.beginPath(); ctx.ellipse(fx, fy, 3 + (i % 3), 2 + (i % 2), t * 2 + i, 0, Math.PI * 2); ctx.fill();
        }
    }

    // Ancient Cloudbreak Observatory Ruins & Looming Dark Citadel Arena (Scenes 2, 3 & 4 battle)
    function drawRuinsBackdrop(ctx, t, clearSkyMix) {
        const sky = ctx.createLinearGradient(0, -120, 0, VH + 100);
        sky.addColorStop(0, lerpColor('#0a0219', '#0369a1', clearSkyMix));
        sky.addColorStop(0.46, lerpColor('#3b0764', '#ea580c', clearSkyMix));
        sky.addColorStop(0.78, lerpColor('#701a42', '#f59e0b', clearSkyMix));
        sky.addColorStop(1, lerpColor('#0f172a', '#fde68a', clearSkyMix));
        ctx.fillStyle = sky;
        ctx.fillRect(-160, -120, VW + 320, VH + 240);

        // Atmospheric twilight horizon band & distant ridges (overscan!)
        const hBand = ctx.createLinearGradient(0, 210, 0, 520);
        hBand.addColorStop(0, 'rgba(15,23,42,0)');
        hBand.addColorStop(0.55, lerpColor('rgba(136,19,55,0.34)', 'rgba(251,146,60,0.42)', clearSkyMix));
        hBand.addColorStop(0.85, lerpColor('rgba(88,28,135,0.38)', 'rgba(253,224,71,0.34)', clearSkyMix));
        hBand.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = hBand;
        ctx.fillRect(-160, 210, VW + 320, 310);

        // Far layered jagged mountain ridges silhouetted in twilight haze
        ctx.fillStyle = lerpColor('#1b1033', '#4c1d95', clearSkyMix);
        ctx.beginPath(); ctx.moveTo(-160, 525);
        ctx.lineTo(95, 345); ctx.lineTo(220, 415); ctx.lineTo(360, 310);
        ctx.lineTo(510, 400); ctx.lineTo(640, 360); ctx.lineTo(790, 405);
        ctx.lineTo(945, 295); ctx.lineTo(1110, 385); ctx.lineTo(VW + 160, 330);
        ctx.lineTo(VW + 160, 560); ctx.lineTo(-160, 560); ctx.closePath(); ctx.fill();

        // Soft feathered elliptical volumetric storm wisps (ZERO rectangular hard edges!)
        ctx.save();
        for (let b = 0; b < 4; b++) {
            const bx = ((b * 390 - t * (12 + b * 4)) % (VW + 620)) - 220;
            const by = 118 + b * 48;
            const bg = ctx.createRadialGradient(bx, by, 10, bx, by, 230);
            bg.addColorStop(0, lerpColor('rgba(139,92,246,0.22)', 'rgba(254,215,170,0.22)', clearSkyMix));
            bg.addColorStop(1, 'rgba(30,27,75,0)');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.ellipse(bx, by, 230, 34, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Sunbeams breaking through clearing sky during Victory!
        if (clearSkyMix > 0.08) {
            ctx.save();
            ctx.globalAlpha = clearSkyMix * 0.48;
            for (let r = 0; r < 6; r++) {
                const bx = 260 + r * 155;
                const rg = ctx.createLinearGradient(640, -60, bx, 620);
                rg.addColorStop(0, 'rgba(254,240,138,0.72)');
                rg.addColorStop(1, 'rgba(254,240,138,0)');
                ctx.fillStyle = rg;
                ctx.beginPath(); ctx.moveTo(640, -60); ctx.lineTo(bx - 56, 640); ctx.lineTo(bx + 56, 640); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
        }

        // Dramatic forked crimson-cyan lightning bolt in storm
        if (clearSkyMix < 0.3 && Math.sin(t * 5.7) > 0.96) {
            ctx.fillStyle = 'rgba(244,114,182,0.16)';
            ctx.fillRect(-160, -120, VW + 320, VH + 240);
            ctx.save();
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4;
            ctx.shadowColor = '#ff2ec4'; ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.moveTo(615, -20); ctx.lineTo(590, 95); ctx.lineTo(632, 165); ctx.lineTo(582, 260); ctx.lineTo(605, 345);
            ctx.moveTo(632, 165); ctx.lineTo(676, 228); ctx.lineTo(660, 290);
            ctx.stroke();
            ctx.restore();
        }

        // Swirling parallax volumetric storm clouds
        for (let i = 0; i < 8; i++) {
            const cx = ((i * 210 + t * (20 + i * 3.2)) % (VW + 440)) - 220;
            ctx.globalAlpha = 0.72;
            drawCloud(ctx, cx, 72 + (i % 3) * 44, 0.95 + (i % 2) * 0.35, lerpColor('#311e68', '#fed7aa', clearSkyMix), lerpColor('rgba(15,5,36,0.58)', 'rgba(234,88,12,0.42)', clearSkyMix));
        }
        ctx.globalAlpha = 1;

        // Looming Dark Citadel towering behind the battle arena!
        drawEpicCastle(ctx, 640, 442, 1.24, t, clearSkyMix > 0.55 ? 'sunset' : 'dark');

        // Atmospheric mist bank separating the citadel from foreground combat readability
        const mist = ctx.createLinearGradient(0, 380, 0, 535);
        mist.addColorStop(0, 'rgba(15,23,42,0)');
        mist.addColorStop(0.7, lerpColor('rgba(15,5,36,0.55)', 'rgba(254,243,199,0.22)', clearSkyMix));
        mist.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = mist; ctx.fillRect(-160, 380, VW + 320, 155);

        // Broken mossy columns with swaying vines & twin flickering iron braziers
        const drawPillar = (px, h, broken) => {
            ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 4;
            ctx.fillRect(px - 28, 540 - h, 56, h); ctx.strokeRect(px - 28, 540 - h, 56, h);
            ctx.fillStyle = 'rgba(56,189,248,' + (0.45 + 0.35 * Math.sin(t * 4 + px)) + ')';
            ctx.fillRect(px - 5, 540 - h + 30, 10, Math.max(20, h - 80));
            if (!broken) { ctx.fillStyle = '#334155'; ctx.fillRect(px - 38, 540 - h - 16, 76, 18); ctx.strokeRect(px - 38, 540 - h - 16, 76, 18); }
            const vs = Math.sin(t * 2.2 + px) * 6;
            ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(px + 20, 540 - h + 10); ctx.quadraticCurveTo(px + 26 + vs, 540 - h + 46, px + 18 + vs * 1.3, 540 - h + 86); ctx.stroke();
        };
        drawPillar(112, 290, false);
        drawPillar(265, 175, true);
        drawPillar(1015, 195, true);
        drawPillar(1168, 310, false);

        [210, 1070].forEach((tx, bi) => {
            const flk = Math.sin(t * 17 + bi * 3.1) * 5;
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#020617'; ctx.lineWidth = 3;
            ctx.fillRect(tx - 6, 446, 12, 94);
            ctx.beginPath(); ctx.moveTo(tx - 24, 434); ctx.lineTo(tx + 24, 434); ctx.lineTo(tx + 14, 452); ctx.lineTo(tx - 14, 452); ctx.closePath(); ctx.fill(); ctx.stroke();
            const fg = ctx.createRadialGradient(tx, 412, 6, tx, 412, 104 + flk);
            fg.addColorStop(0, 'rgba(254,240,138,0.88)'); fg.addColorStop(0.35, 'rgba(249,115,22,0.45)'); fg.addColorStop(1, 'rgba(249,115,22,0)');
            ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(tx, 412, 104 + flk, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(tx - 16, 434); ctx.quadraticCurveTo(tx - 8 + flk * 0.5, 388, tx, 382 - flk); ctx.quadraticCurveTo(tx + 10 - flk * 0.4, 392, tx + 16, 434); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.moveTo(tx - 9, 434); ctx.quadraticCurveTo(tx, 402 - flk * 0.6, tx + 9, 434); ctx.closePath(); ctx.fill();
        });

        // Arena stone floor with overscan flagstones, reflective rain puddle & sanctum ring!
        const fl = ctx.createLinearGradient(0, 520, 0, VH + 100);
        fl.addColorStop(0, '#334155');
        fl.addColorStop(1, '#070a12');
        ctx.fillStyle = fl; ctx.fillRect(-160, 526, VW + 320, VH - 420);
        ctx.strokeStyle = 'rgba(15,23,42,0.58)'; ctx.lineWidth = 2;
        for (let fx = -128; fx <= VW + 128; fx += 128) {
            ctx.beginPath(); ctx.moveTo(fx, 526); ctx.lineTo((fx - 640) * 1.45 + 640, VH + 100); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(56,189,248,0.52)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(640, 598, 430, 44, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(244,63,94,0.34)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(640, 598, 250, 26, 0, 0, Math.PI * 2); ctx.stroke();

        // Rain-slick shallow puddle reflecting twilight/dawn glow!
        const pudG = ctx.createRadialGradient(640, 646, 10, 640, 650, 220);
        pudG.addColorStop(0, lerpColor('rgba(103,232,249,0.26)', 'rgba(254,240,138,0.36)', clearSkyMix));
        pudG.addColorStop(0.7, lerpColor('rgba(56,189,248,0.12)', 'rgba(251,146,60,0.16)', clearSkyMix));
        pudG.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = pudG;
        ctx.beginPath(); ctx.ellipse(640, 650, 220, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = lerpColor('rgba(125,211,252,0.24)', 'rgba(254,249,195,0.40)', clearSkyMix);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(640, 650, 148 + Math.sin(t * 2.8) * 10, 11, 0, 0, Math.PI * 2); ctx.stroke();

        // Floating glowing embers / energy motes
        for (let i = 0; i < 32; i++) {
            const ex = hash(i * 4.3) * VW;
            const ey = VH - ((t * 54 + hash(i * 9.1) * VH) % VH);
            ctx.fillStyle = i % 3 === 0 ? 'rgba(244,63,94,0.82)' : (i % 3 === 1 ? 'rgba(56,189,248,0.82)' : 'rgba(254,240,138,0.78)');
            ctx.beginPath(); ctx.arc(ex + Math.sin(t * 3 + i) * 14, ey, 2.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
        }
    }

    // Cinematic Arcane Powerup Aura: rotating sacred ground circle, harmonic pillar,
    // spiralling energy ribbons, levitating pebbles, wind streaks & halo crown
    function drawArcanePowerupAura(ctx, x, y, t, intensity, palette) {
        if (intensity <= 0.01) return;
        const p = clamp(intensity, 0, 1.35);
        const pal = palette || 'gold';
        const cCore = pal === 'cyan' ? '#e0f2fe' : '#fef9c3';
        const cMain = pal === 'cyan' ? '#38bdf8' : '#facc15';
        const cAlt  = pal === 'cyan' ? '#818cf8' : '#38bdf8';
        const cGlow = pal === 'cyan' ? 'rgba(56,189,248,' : 'rgba(250,204,21,';

        ctx.save();
        // Multi-ring rotating sacred ground circle beneath Iggy
        ctx.save();
        ctx.translate(x, y + 4);
        ctx.scale(1, 0.24);
        const ringR = 76 + p * 74;
        ctx.fillStyle = cGlow + (0.20 * Math.min(1, p)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(0, 0, ringR * 1.15, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = cGlow + (0.85 * Math.min(1, p)).toFixed(3) + ')';
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();

        // Rotating dashed rune arc
        ctx.save();
        ctx.rotate(t * 1.8);
        ctx.strokeStyle = cAlt;
        ctx.globalAlpha = 0.72 * Math.min(1, p);
        ctx.lineWidth = 3.5;
        ctx.setLineDash([18, 12]);
        ctx.beginPath(); ctx.arc(0, 0, ringR * 0.78, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // Orbiting Star-Crest/diamond rune motifs
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const rx = Math.cos(a) * ringR * 0.89;
            const ry = Math.sin(a) * ringR * 0.89;
            ctx.fillStyle = i % 2 === 0 ? cCore : cMain;
            ctx.beginPath();
            ctx.moveTo(rx, ry - 9); ctx.lineTo(rx + 8, ry);
            ctx.lineTo(rx, ry + 9); ctx.lineTo(rx - 8, ry);
            ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        ctx.restore();

        // Soaring volumetric light pillar with soft edges
        const beamW = 52 + p * 54 + Math.sin(t * 14) * 8;
        const beamH = 440 + p * 120;
        const bg = ctx.createLinearGradient(x - beamW, y, x + beamW, y);
        bg.addColorStop(0, cGlow + '0)');
        bg.addColorStop(0.28, cGlow + (0.20 * Math.min(1, p)).toFixed(3) + ')');
        bg.addColorStop(0.5, 'rgba(255,255,255,' + (0.44 * Math.min(1, p)).toFixed(3) + ')');
        bg.addColorStop(0.72, cGlow + (0.20 * Math.min(1, p)).toFixed(3) + ')');
        bg.addColorStop(1, cGlow + '0)');
        ctx.fillStyle = bg;
        ctx.fillRect(x - beamW, y - beamH, beamW * 2, beamH + 8);

        // Soft vertical fade mask on top of beam using rising harmonic rings
        for (let hr = 0; hr < 3; hr++) {
            const hp = ((t * 1.35 + hr / 3) % 1);
            const ry = y - 10 - hp * (260 + p * 110);
            const rr = (62 + p * 44) * (0.72 + Math.sin(hp * Math.PI) * 0.35);
            ctx.strokeStyle = cGlow + ((1 - hp) * 0.78 * Math.min(1, p)).toFixed(3) + ')';
            ctx.lineWidth = 4 * (1 - hp) + 1.2;
            ctx.beginPath(); ctx.ellipse(x, ry, rr, rr * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
        }

        // Shimmering halo crown behind Iggy
        ctx.save();
        ctx.translate(x, y - 92);
        ctx.rotate(-t * 1.2);
        ctx.globalAlpha = 0.58 * Math.min(1, p);
        ctx.strokeStyle = cMain;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 62 + Math.sin(t * 8) * 4, 0, Math.PI * 2); ctx.stroke();
        for (let sp = 0; sp < 8; sp++) {
            const a = (sp / 8) * Math.PI * 2;
            const r1 = 56, r2 = 74 + (sp % 2) * 14;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke();
        }
        ctx.restore();

        // Spiralling energy ribbons & converging glowing motes
        ctx.lineCap = 'round';
        for (let rb = 0; rb < 2; rb++) {
            ctx.strokeStyle = rb === 0 ? cMain : cAlt;
            ctx.globalAlpha = 0.65 * Math.min(1, p);
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            for (let s = 0; s <= 18; s++) {
                const sf = s / 18;
                const ang = t * 5.2 + rb * Math.PI + sf * Math.PI * 2.5;
                const rad = (96 + p * 34) * (1 - sf * 0.55);
                const sx = x + Math.cos(ang) * rad;
                const sy = y + 2 - sf * (220 + p * 90);
                if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Upward wind streaks & levitating pebbles
        for (let w = 0; w < 8; w++) {
            const wp = (t * 2.4 + w * 0.13) % 1;
            const wx = x + Math.sin(w * 2.7) * (58 + p * 52);
            const wy = y - wp * 280;
            ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - wp) * 0.55 * Math.min(1, p)).toFixed(3) + ')';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(wx, wy + 18); ctx.lineTo(wx, wy - 14); ctx.stroke();
        }
        for (let pb = 0; pb < 7; pb++) {
            const pp = (t * 1.1 + pb * 0.17) % 1;
            const px = x + Math.cos(pb * 1.9 + t * 1.4) * (72 + (pb % 3) * 26);
            const py = y - 8 - pp * (110 + p * 60);
            ctx.fillStyle = pb % 2 === 0 ? cMain : '#94a3b8';
            ctx.globalAlpha = (1 - pp) * 0.85 * Math.min(1, p);
            ctx.beginPath(); ctx.ellipse(px, py, 4.5, 3, t * 4 + pb, 0, Math.PI * 2); ctx.fill();
        }

        // Ascending glowing sparkles
        for (let i = 0; i < 10; i++) {
            const a = t * 4.5 + i * (Math.PI * 0.2);
            const r = 82 + Math.sin(t * 3 + i) * 22;
            const sy = y - 24 - ((t * 120 + i * 28) % 210);
            drawSparkle(ctx, x + Math.cos(a) * r, sy, 10 + (i % 3) * 4, i % 2 === 0 ? cCore : cAlt, t * 6 + i);
        }
        ctx.restore();
    }

    // Razor-sharp multi-layered tapered crescent blade slash + cross-slash impact glint + dual shockwaves
    function drawRazorSlash(ctx, cx, cy, p, hitX, hitY, radius) {
        p = clamp(p, 0, 1);
        const fade = Math.pow(1 - p, 1.35);

        const drawTaperedArc = (r, widthMax, a0, a1, color, alpha) => {
            const steps = 18;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = color;
            const outer = [], inner = [];
            for (let i = 0; i <= steps; i++) {
                const u = i / steps;
                const a = lerp(a0, a1, u);
                const taper = Math.sin(u * Math.PI);
                const w = widthMax * taper * (0.45 + 0.55 * u);
                outer.push([cx + Math.cos(a) * (r + w * 0.55), cy + Math.sin(a) * (r + w * 0.55)]);
                inner.push([cx + Math.cos(a) * (r - w * 0.45), cy + Math.sin(a) * (r - w * 0.45)]);
            }
            ctx.beginPath();
            ctx.moveTo(outer[0][0], outer[0][1]);
            for (let i = 1; i <= steps; i++) ctx.lineTo(outer[i][0], outer[i][1]);
            for (let i = steps; i >= 0; i--) ctx.lineTo(inner[i][0], inner[i][1]);
            ctx.closePath(); ctx.fill();
            ctx.restore();
        };

        // Trailing ghost arc slightly behind
        drawTaperedArc(radius + 14, 24 * (1 - p * 0.4), -1.95, 0.72, '#a855f7', fade * 0.36);
        // Royal gold outer flare
        drawTaperedArc(radius + 6, 36 * (1 - p * 0.35), -1.88, 0.92, '#facc15', fade * 0.85);
        // Vivid cyan inner blade ribbon
        drawTaperedArc(radius - 2, 24 * (1 - p * 0.35), -1.80, 0.98, '#38bdf8', fade * 0.96);
        // Blazing hot-white core
        drawTaperedArc(radius - 6, 10 * (1 - p * 0.3), -1.65, 1.02, '#ffffff', fade);

        // Angled cross-slash burst & sharp star-flare glint right on the Static Warden's chest
        ctx.save();
        ctx.translate(hitX, hitY);
        ctx.globalAlpha = fade;
        const flareLen = 78 + p * 125;
        [-0.62, 0.48].forEach((ang, ai) => {
            ctx.save();
            ctx.rotate(ang);
            ctx.fillStyle = ai === 0 ? '#ffffff' : '#7dd3fc';
            ctx.beginPath();
            ctx.moveTo(-flareLen, 0); ctx.lineTo(0, -(11 - p * 7));
            ctx.lineTo(flareLen, 0); ctx.lineTo(0, (11 - p * 7));
            ctx.closePath(); ctx.fill();
            ctx.restore();
        });
        drawSparkle(ctx, 0, 0, 38 * (1 - p * 0.45), '#fef9c3', p * 2.4);
        ctx.restore();

        // Expanding dual shockwave rings (tight bright inner + thin fast outer)
        ctx.strokeStyle = 'rgba(56,189,248,' + (fade * 0.92).toFixed(3) + ')';
        ctx.lineWidth = 7 * (1 - p) + 1.2;
        ctx.beginPath(); ctx.arc(hitX, hitY, 20 + p * 128, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = 'rgba(254,240,138,' + (fade * 0.72).toFixed(3) + ')';
        ctx.lineWidth = 3 * (1 - p) + 0.8;
        ctx.beginPath(); ctx.arc(hitX, hitY, 34 + p * 190, 0, Math.PI * 2); ctx.stroke();

        // Cascading directional electric sparks & glowing embers peeling off armor
        for (let sk = 0; sk < 12; sk++) {
            const sa = -1.25 + (sk / 11) * 2.55 + Math.sin(sk * 3.1) * 0.14;
            const r0 = 20 + p * 46;
            const r1 = 56 + p * (118 + (sk % 3) * 34);
            ctx.strokeStyle = sk % 3 === 0 ? 'rgba(254,240,138,' + fade.toFixed(3) + ')' : 'rgba(224,242,254,' + fade.toFixed(3) + ')';
            ctx.lineWidth = sk % 3 === 0 ? 3.2 : 2.2;
            ctx.beginPath();
            ctx.moveTo(hitX + Math.cos(sa) * r0, hitY + Math.sin(sa) * r0);
            ctx.lineTo(hitX + Math.cos(sa) * r1, hitY + Math.sin(sa) * r1);
            ctx.stroke();
        }
        for (let em = 0; em < 8; em++) {
            const ea = -0.9 + (em / 7) * 1.8;
            const ex = hitX + Math.cos(ea) * (36 + p * (120 + (em % 2) * 55));
            const ey = hitY + Math.sin(ea) * (28 + p * 80) + p * p * 54;
            ctx.fillStyle = em % 2 === 0 ? 'rgba(251,146,60,' + fade.toFixed(3) + ')' : 'rgba(254,240,138,' + fade.toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(ex, ey, 3.8 * (1 - p * 0.5), 0, Math.PI * 2); ctx.fill();
        }
    }

    // Cinematic Heroic Prismatic Multi-Slash Flurry (Scene 4 climax!)
    function drawHeroicMultiSlash(ctx, cx, cy, vt) {
        const slashes = [
            { t0: 2.05, dur: 0.90, rot: -0.52, r: 156, a0: -1.65, a1: 1.05, c1: '#38bdf8', c2: '#2563eb' }, // Cyan-Sapphire diagonal
            { t0: 2.40, dur: 0.90, rot: 2.62,  r: 162, a0: -1.55, a1: 1.15, c1: '#4ade80', c2: '#facc15' }, // Emerald-Gold reverse
            { t0: 2.75, dur: 0.90, rot: -1.28, r: 168, a0: -1.45, a1: 1.25, c1: '#fb7185', c2: '#c026d3' }, // Rose-Gold / Magenta rising
            { t0: 3.15, dur: 1.18, rot: 0.35,  r: 192, a0: -1.85, a1: 1.28, c1: '#facc15', c2: '#38bdf8' }, // Finale Gold-Cyan sweep 1
            { t0: 3.18, dur: 1.18, rot: -2.75, r: 184, a0: -1.80, a1: 1.22, c1: '#f472b6', c2: '#4ade80' }, // Finale Magenta-Emerald X-cross
        ];

        const drawRibbon = (p, rot, r, a0, a1, c1, c2) => {
            const fade = Math.pow(1 - p, 1.25);
            const steps = 20;
            const drawBand = (widthMax, offR, col, alpha) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(rot);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = col;
                const outer = [], inner = [];
                for (let i = 0; i <= steps; i++) {
                    const u = i / steps;
                    const a = lerp(a0, a1, u);
                    const w = widthMax * Math.sin(u * Math.PI) * (0.4 + 0.6 * u);
                    outer.push([Math.cos(a) * (r + offR + w * 0.55), Math.sin(a) * (r + offR + w * 0.55)]);
                    inner.push([Math.cos(a) * (r + offR - w * 0.45), Math.sin(a) * (r + offR - w * 0.45)]);
                }
                ctx.beginPath();
                ctx.moveTo(outer[0][0], outer[0][1]);
                for (let i = 1; i <= steps; i++) ctx.lineTo(outer[i][0], outer[i][1]);
                for (let i = steps; i >= 0; i--) ctx.lineTo(inner[i][0], inner[i][1]);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            };
            drawBand(42 * (1 - p * 0.35), 10, c2, fade * 0.62);
            drawBand(28 * (1 - p * 0.35), 2,  c1, fade * 0.92);
            drawBand(11 * (1 - p * 0.28), -3, '#ffffff', fade);
        };

        slashes.forEach((s) => {
            if (vt > s.t0 && vt < s.t0 + s.dur) {
                const p = clamp((vt - s.t0) / s.dur, 0, 1);
                drawRibbon(p, s.rot, s.r, s.a0, s.a1, s.c1, s.c2);
            }
        });

        // Glowing Star-Crest / starburst flare & prismatic spark fountain on X-slash finale
        if (vt > 3.12 && vt < 4.55) {
            const fp = clamp((vt - 3.12) / 1.43, 0, 1);
            const fade = Math.pow(1 - fp, 1.3);
            const prism = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#818cf8', '#fb923c'];

            // Expanding dual prismatic shockwave rings
            ctx.save();
            ctx.globalAlpha = fade * 0.9;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 9 * (1 - fp) + 1.5;
            ctx.beginPath(); ctx.arc(cx, cy, 28 + fp * 210, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 5 * (1 - fp) + 1.0;
            ctx.beginPath(); ctx.arc(cx, cy, 52 + fp * 310, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();

            // Glowing rotating Star-Crest flare at center
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(fp * 0.8);
            ctx.globalAlpha = fade;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 4;
            const tr = 28 + fp * 72;
            ctx.beginPath();
            ctx.moveTo(0, -tr); ctx.lineTo(tr * 0.88, tr * 0.56); ctx.lineTo(-tr * 0.88, tr * 0.56);
            ctx.closePath(); ctx.stroke();
            drawSparkle(ctx, 0, 0, 56 * (1 - fp * 0.35), '#ffffff', fp * 3.2);
            ctx.restore();

            // Prismatic spark fountain (18 colorful streaks!)
            for (let i = 0; i < 18; i++) {
                const a = (i / 18) * Math.PI * 2 + fp * 0.55;
                const r0 = 26 + fp * 75;
                const r1 = 68 + fp * (195 + (i % 3) * 48);
                ctx.save();
                ctx.globalAlpha = fade;
                ctx.strokeStyle = prism[i % prism.length];
                ctx.lineWidth = i % 3 === 0 ? 4.2 : 2.8;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
                ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
                ctx.stroke();
                ctx.restore();
            }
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
            const walkEnd = 3.85;
            const pullTime = 4.7;
            const prox = smooth(0.8, 4.1, t); // Pedestal awakens as Iggy nears!
            const camZoom = lerp(1.0, 1.10, easeInOut(p));
            const camShiftX = lerp(36, -24, smooth(0.5, 6.2, t));
            ctx.translate(VW / 2 + camShiftX, VH / 2);
            ctx.scale(camZoom, camZoom);
            ctx.translate(-VW / 2, -VH / 2);

            drawMeadowBackdrop(ctx, t, 0.0);

            // Reactive Pedestal with gleaming Cyber-Master Sword
            if (t < pullTime) {
                const auraR = 92 + prox * 62 + Math.sin(t * 6) * 8;
                const pg = ctx.createRadialGradient(775, 466, 8, 775, 466, auraR);
                pg.addColorStop(0, 'rgba(254,249,195,' + (0.45 + prox * 0.42).toFixed(3) + ')');
                pg.addColorStop(0.45, 'rgba(56,189,248,' + (0.45 + prox * 0.30).toFixed(3) + ')');
                pg.addColorStop(1, 'rgba(56,189,248,0)');
                ctx.fillStyle = pg;
                ctx.beginPath(); ctx.arc(775, 466, auraR, 0, Math.PI * 2); ctx.fill();

                // Warming cyan-gold ground rune ring as Iggy approaches
                if (prox > 0.08) {
                    ctx.save();
                    ctx.translate(775, 586);
                    ctx.scale(1, 0.22);
                    ctx.strokeStyle = 'rgba(56,189,248,' + (prox * 0.72).toFixed(3) + ')';
                    ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.arc(0, 0, 78 + prox * 38, 0, Math.PI * 2); ctx.stroke();
                    ctx.restore();
                }
            }
            // Dramatic warm diagonal spotlight / god ray illuminating the Master Sword in the stone!
            if (t < pullTime) {
                ctx.save();
                const rayG = ctx.createLinearGradient(835, 190, 775, 530);
                rayG.addColorStop(0, 'rgba(254,249,195,0)');
                rayG.addColorStop(0.55, 'rgba(254,249,195,' + (0.14 + prox * 0.14).toFixed(3) + ')');
                rayG.addColorStop(1, 'rgba(56,189,248,' + (0.18 + prox * 0.18).toFixed(3) + ')');
                ctx.fillStyle = rayG;
                ctx.beginPath();
                ctx.moveTo(815, 175); ctx.lineTo(905, 175); ctx.lineTo(845, 540); ctx.lineTo(705, 540);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            }

            // Multi-tiered carved mossy granite pedestal (BACK layer)
            ctx.fillStyle = '#475569'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3.5;
            // Lower wide stepped plinth
            ctx.fillRect(692, 574, 166, 18); ctx.strokeRect(692, 574, 166, 18);
            // Main beveled granite block
            const pGrad = ctx.createLinearGradient(714, 522, 836, 574);
            pGrad.addColorStop(0, '#cbd5e1'); pGrad.addColorStop(0.55, '#94a3b8'); pGrad.addColorStop(1, '#64748b');
            ctx.fillStyle = pGrad;
            ctx.fillRect(714, 522, 122, 54); ctx.strokeRect(714, 522, 122, 54);
            // Back half of top stone cap
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(700, 508, 150, 14); ctx.strokeRect(700, 508, 150, 14);

            // Master Sword drawn BETWEEN back cap and recessed front lip so it truly embeds DEEP in the stone!
            if (t < pullTime) {
                ctx.save();
                ctx.translate(775, 424);
                ctx.scale(1, -1); // blade plunges deeply downward into the granite slot!
                drawMasterSword(ctx, 1.08, 0.28 + prox * 0.65, t);
                ctx.restore();
            }

            // Recessed dark blade slot & OVERLAPPING stone front lip (drawn IN FRONT of lower blade!)
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(760, 514, 30, 8);
            ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(700, 519); ctx.lineTo(760, 519); ctx.lineTo(760, 521); ctx.lineTo(790, 521); ctx.lineTo(790, 519); ctx.lineTo(850, 519);
            ctx.lineTo(850, 528); ctx.lineTo(700, 528); ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Subtle carved glowing Star-Crest emblem on front granite face
            ctx.save();
            ctx.translate(775, 550);
            ctx.fillStyle = 'rgba(250,204,21,' + (0.28 + prox * 0.55).toFixed(3) + ')';
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
            const pt = (tx, ty) => {
                ctx.beginPath(); ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + 6.5, ty + 4.5); ctx.lineTo(tx - 6.5, ty + 4.5); ctx.closePath();
                ctx.fill(); ctx.stroke();
            };
            pt(0, -6.5); pt(-7, 5); pt(7, 5);
            ctx.restore();

            // Lush mossy tufts & ivy tendrils clinging to pedestal corners
            ctx.fillStyle = '#15803d';
            ctx.beginPath(); ctx.arc(708, 519, 8, 0, Math.PI * 2); ctx.arc(720, 524, 6, 0, Math.PI * 2);
            ctx.arc(840, 522, 8, 0, Math.PI * 2); ctx.arc(829, 526, 5.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#22c55e';
            ctx.beginPath(); ctx.arc(707, 517, 4.5, 0, Math.PI * 2); ctx.arc(839, 520, 4.5, 0, Math.PI * 2); ctx.fill();

            if (t < pullTime) {
                // Rising golden & cyan motes emerging straight from the recessed stone slot!
                for (let m = 0; m < 6; m++) {
                    const mp = (t * 0.85 + m * 0.17) % 1;
                    const mx = 775 + Math.sin(t * 3.8 + m * 1.6) * (14 + prox * 22);
                    const my = 516 - mp * (120 + prox * 45);
                    drawSparkle(ctx, mx, my, (7 + prox * 6) * (1 - mp * 0.35), m % 2 === 0 ? '#fef9c3' : '#7dd3fc', t * 4 + m);
                }
            }

            // Smooth 4-beat heroic walk cycle -> awe-struck anticipation pause -> leap & pull sword!
            const walkProg = easeInOut(clamp(t / walkEnd, 0, 1));
            const ix = t < walkEnd ? lerp(110, 560, walkProg)
                : (t < 7.2 ? 560 : lerp(560, 540, smooth(7.2, 8.8, t)));
            const stridePhase = t * 9.5;
            const hop = t < walkEnd ? Math.abs(Math.sin(stridePhase)) * 14 * (1 - smooth(walkEnd - 0.35, walkEnd, t))
                : (t > 4.2 && t < 5.2 ? Math.sin((t - 4.2) * Math.PI) * 58 : (t > 9.6 && t < 10.4 ? Math.sin((t - 9.6) * Math.PI * 1.25) * 28 : 0));
            const bodySquashX = t < walkEnd ? 1 + Math.cos(stridePhase * 2) * 0.035 : (t > 3.85 && t < 4.22 ? 1.07 : 1);
            const bodySquashY = t < walkEnd ? 1 - Math.cos(stridePhase * 2) * 0.035 : (t > 3.85 && t < 4.22 ? 0.93 : 1);
            const hasSword = t >= pullTime;
            const hasGear = t >= 7.2;
            const swordAng = t < 7.2 ? -0.15 : (t < 9.5 ? lerp(-0.15, -1.0, easeOut((t - 7.2) / 0.6)) : -0.45 + Math.sin(t * 5) * 0.08);
            const expr = t > 9.5 && t < 10.8 ? 'bark' : (t > 4.7 ? 'brave' : 'happy');

            // Timed soft paw dust puffs behind Iggy during his heroic walk
            if (t < walkEnd + 0.3) {
                for (let d = 0; d < 6; d++) {
                    const stepT = d * 0.62 + 0.18;
                    const age = t - stepT;
                    if (age > 0 && age < 0.72) {
                        const dp = age / 0.72;
                        const dx = lerp(110, 560, easeInOut(clamp(stepT / walkEnd, 0, 1))) - 22 - dp * 28;
                        const dy = 590 - dp * 14;
                        ctx.fillStyle = 'rgba(241,245,249,' + ((1 - dp) * 0.48).toFixed(3) + ')';
                        ctx.beginPath(); ctx.arc(dx, dy, 8 + dp * 16, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath(); ctx.arc(dx + 14, dy + 2, 6 + dp * 11, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }

            // Sword pull & Hero gear awakening beam!
            const pullPower = t > 4.6 && t < 8.4 ? Math.sin(clamp((t - 4.6) / 3.8, 0, 1) * Math.PI) * 1.15 : 0;
            if (pullPower > 0.02) {
                drawArcanePowerupAura(ctx, ix, 592, t, pullPower, t < 6.8 ? 'cyan' : 'gold');
            }

            drawIggyHero(ctx, ix, 592 - hop, {
                t, scale: 1.48, walk: t < walkEnd ? t * 12 : 0,
                hasSword, hasGear, swordAng, expr,
                squashX: bodySquashX, squashY: bodySquashY,
                glow: pullPower > 0.02 ? 0.35 + pullPower * 0.75 : 0.15
            });

            if (t > 9.6 && t < 11.2) {
                drawComicText(ctx, 'BARK!!', ix + 135, 318, 48, '#fef08a', '#0f172a', -0.11);
            }

            // Smooth dark-purple fade at end of Scene 1 (overscan!)
            if (t > 11.2) {
                ctx.fillStyle = 'rgba(15,5,36,' + smooth(11.2, 12.0, t) + ')';
                ctx.fillRect(-160, -120, VW + 320, VH + 240);
            }

        } else if (t < 23.0) {
            // ================= SCENE 2: THE ENCOUNTER =================
            const lt = t - 12.0;
            if (lt < 1.2) addShake(8 * (1 - lt / 1.2));
            if (lt > 2.4 && lt < 4.0) addShake(10);
            ctx.translate(shakeX, shakeY);
            drawRuinsBackdrop(ctx, t, 0.0);

            // Swirling portal opens & spawns the Static Warden!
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
                drawStaticWarden(ctx, 900, lerp(640, 560, emerge), {
                    t, scale: 1.05 * emerge,
                    expr: lt > 4.2 && lt < 6.8 ? 'laugh' : 'grin'
                });
                if (lt > 4.2 && lt < 6.8) {
                    drawComicText(ctx, 'MWAHAHA!!', 895, 168, 52, '#f472b6', '#1e0a36', 0.07);
                }
            }

            // Iggy reacts with cute shock, then turns fierce & determined!
            const expr = lt < 4.0 ? 'happy' : (lt < 8.4 ? 'shock' : 'brave');
            const iHop = lt > 3.6 && lt < 4.1 ? Math.sin((lt - 3.6) / 0.5 * Math.PI) * 58 : 0;
            drawIggyHero(ctx, 290, 578 - iHop, {
                t, scale: 1.38, expr, hasSword: true, hasGear: true,
                swordAng: lt > 8.4 ? -0.95 : -0.45,
                shieldUp: lt > 8.4
            });
            if (lt > 4.2 && lt < 7.6) {
                drawComicText(ctx, 'WHOA!!', 310, 290, 48, '#7dd3fc', '#0f172a', -0.09);
            }

            if (lt < 0.7) {
                ctx.fillStyle = 'rgba(15,5,36,' + (1 - lt / 0.7) + ')';
                ctx.fillRect(-160, -120, VW + 320, VH + 240);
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
                if (bt > 3.95 && bt < 4.45) bossHit = Math.sin(clamp((bt - 3.95) / 0.5, 0, 1) * Math.PI);
            } else if (bt < 10.0) {
                // Beat B: Leaping cyan sword slash!
                const ct = bt - 5.0;
                iggyX = ct < 1.3 ? lerp(292, 690, easeOut(ct / 1.3)) : lerp(690, 360, easeInOut(clamp((ct - 2.3) / 1.8, 0, 1)));
                iggyY = ct < 1.5 ? 578 - Math.sin((ct / 1.5) * Math.PI) * 145 : 578;
                swordAng = ct > 0.7 && ct < 1.6 ? lerp(-2.1, 1.3, (ct - 0.7) / 0.9) : -0.65;
                if (ct > 1.1 && ct < 1.65) {
                    addShake(14);
                    bossHit = 1 - smooth(1.1, 1.65, ct) * 0.85; bossExpr = 'hurt';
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

            // Beat A: Detailed dark-magic charging orb, shadow-flame comet with electric filaments & deflect!
            if (bt < 5.0) {
                const drawDarkComet = (ox, oy, dir, colMain, colOuter) => {
                    // Trailing shadow-flame smoke ribbon
                    for (let tr = 1; tr <= 6; tr++) {
                        const tx = ox - dir * tr * 22;
                        const ty = oy + Math.sin(t * 22 + tr) * 6;
                        ctx.fillStyle = colOuter;
                        ctx.globalAlpha = 0.36 * (1 - tr / 7);
                        ctx.beginPath(); ctx.arc(tx, ty, 24 - tr * 2.8, 0, Math.PI * 2); ctx.fill();
                    }
                    ctx.globalAlpha = 1;
                    // Layered glowing plasma core
                    const og = ctx.createRadialGradient(ox, oy, 4, ox, oy, 48);
                    og.addColorStop(0, '#ffffff');
                    og.addColorStop(0.28, colMain);
                    og.addColorStop(0.65, colOuter);
                    og.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(ox, oy, 48, 0, Math.PI * 2); ctx.fill();
                    // Crackling dark lightning filaments orbiting orb
                    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.2;
                    for (let f = 0; f < 3; f++) {
                        const a = t * 18 + f * 2.1;
                        ctx.beginPath();
                        ctx.moveTo(ox + Math.cos(a) * 14, oy + Math.sin(a) * 14);
                        ctx.lineTo(ox + Math.cos(a + 0.5) * 32, oy + Math.sin(a + 0.5) * 32);
                        ctx.stroke();
                    }
                };
                // Telegraph charging gauntlet orb on the Static Warden
                if (bt > 0.15 && bt < 0.72) {
                    const cp = (bt - 0.15) / 0.57;
                    const og = ctx.createRadialGradient(822, 486, 3, 822, 486, 18 + cp * 42);
                    og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, '#ff2ec4'); og.addColorStop(1, 'rgba(136,19,55,0)');
                    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(822, 486, 18 + cp * 42, 0, Math.PI * 2); ctx.fill();
                }
                if (bt > 0.6 && bt < 2.4) drawDarkComet(lerp(820, 350, (bt - 0.6) / 1.8), 495, -1, '#ff2ec4', 'rgba(159,18,57,0.85)');
                if (bt >= 2.4 && bt < 3.65) drawDarkComet(lerp(350, 860, (bt - 2.4) / 1.25), 490, 1, '#38bdf8', 'rgba(37,99,235,0.85)');
                if (bt > 2.0 && bt < 3.8) drawDarkComet(lerp(820, 350, (bt - 2.0) / 1.8), 498, -1, '#ff2ec4', 'rgba(159,18,57,0.85)');
                if (bt >= 3.8 && bt < 4.25) drawDarkComet(lerp(350, 860, (bt - 3.8) / 0.45), 490, 1, '#38bdf8', 'rgba(37,99,235,0.85)');
                if ((bt > 2.35 && bt < 2.75) || (bt > 3.75 && bt < 4.12)) {
                    drawComicText(ctx, 'CLANG!', 392, 316, 48, '#fde047', '#0f172a', -0.11);
                    drawSparkle(ctx, 355, 495, 36, '#ffffff', t * 8);
                }
                if (bt > 3.95 && bt < 4.75) drawComicText(ctx, 'OOF!', 905, 224, 48, '#fb7185', '#1e0a36', 0.12);
            }

            // Beat A extra: Glowing Paw Shield barrier dome on deflect!
            if (bt > 2.15 && bt < 2.85) {
                const sp = (bt - 2.15) / 0.7;
                ctx.strokeStyle = 'rgba(56,189,248,' + (1 - sp) + ')';
                ctx.lineWidth = 10 * (1 - sp) + 2;
                ctx.beginPath(); ctx.arc(348, 495, 42 + sp * 78, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
            }

            // Beat B: Razor-sharp tapered crescent sword slash + twin afterimages & cross-slash impact!
            if (bt > 5.7 && bt < 7.05) {
                const sp = (bt - 5.7) / 1.35;
                // Twin dashing afterimage ghosts
                [1, 2].forEach(gi => {
                    ctx.save(); ctx.globalAlpha = (0.30 / gi) * (1 - sp);
                    drawIggyHero(ctx, iggyX - gi * 54, iggyY + gi * 18, {
                        t, scale: 1.34 - gi * 0.04, expr: 'brave', hasSword: true, hasGear: true,
                        swordAng: -1.7 - gi * 0.25, noShadow: true
                    });
                    ctx.restore();
                });
                drawRazorSlash(ctx, 772, 452, sp, bossX - 18, bossY - 96, 144);
                drawComicText(ctx, 'SLASH!!', 760, 206, 56, '#38bdf8', '#0f172a', -0.09);
            }

            // Beat C: Pulsing crimson telegraph rune circle, ground fissures, erupting magma-violet pillars, lightning & shards!
            if (bt > 10.0 && bt < 10.55) {
                const tp = (bt - 10.0) / 0.55;
                ctx.strokeStyle = 'rgba(244,63,94,' + (0.4 + tp * 0.6) + ')';
                ctx.lineWidth = 6;
                ctx.beginPath(); ctx.ellipse(905, 580, 260 - tp * 140, 32, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = 'rgba(192,38,211,' + (0.35 + tp * 0.55) + ')';
                ctx.setLineDash([14, 8]);
                ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.ellipse(905, 580, 210 - tp * 100, 24, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.setLineDash([]);
            }
            if (bt > 10.4 && bt < 13.0) {
                const sw = (bt - 10.4) / 2.6;
                const fade = 1 - sw;
                // Glowing ground fissure crack racing left across the arena floor
                ctx.strokeStyle = 'rgba(255,46,196,' + (fade * 0.9) + ')';
                ctx.lineWidth = 6 * fade + 1.5;
                ctx.beginPath();
                ctx.moveTo(905, 582);
                ctx.lineTo(790, 594); ctx.lineTo(680, 576); ctx.lineTo(560, 592); ctx.lineTo(430, 578); ctx.lineTo(290, 590);
                ctx.stroke();

                // Twin sweeping shockwave rings
                ctx.strokeStyle = 'rgba(244,63,94,' + fade + ')';
                ctx.lineWidth = 16;
                ctx.beginPath(); ctx.ellipse(905, 580, 80 + sw * 840, 26 + sw * 54, 0, 0, Math.PI * 2); ctx.stroke();
                ctx.strokeStyle = 'rgba(250,204,21,' + (fade * 0.85) + ')';
                ctx.lineWidth = 6;
                ctx.beginPath(); ctx.ellipse(905, 580, 50 + sw * 680, 18 + sw * 38, 0, 0, Math.PI * 2); ctx.stroke();

                // Erupting magma-violet energy pillars with hot white cores & rising embers
                if (sw < 0.72) {
                    const ph = Math.sin((sw / 0.72) * Math.PI) * 340;
                    [720, 540, 360].forEach((px, pi) => {
                        const pw = 52 - pi * 4;
                        const pg = ctx.createLinearGradient(px, 584, px, 584 - ph);
                        pg.addColorStop(0, 'rgba(255,46,196,0.92)');
                        pg.addColorStop(0.55, 'rgba(139,92,246,0.58)');
                        pg.addColorStop(1, 'rgba(139,92,246,0)');
                        ctx.fillStyle = pg;
                        ctx.fillRect(px - pw / 2, 584 - ph * (0.78 + pi * 0.10), pw, ph);
                        const core = ctx.createLinearGradient(px, 584, px, 584 - ph * 0.85);
                        core.addColorStop(0, 'rgba(254,249,195,0.88)');
                        core.addColorStop(1, 'rgba(254,249,195,0)');
                        ctx.fillStyle = core;
                        ctx.fillRect(px - 8, 584 - ph * 0.82, 16, ph * 0.82);
                    });
                }
                // Billowing dust waves & flying stone shards
                for (let rk = 0; rk < 12; rk++) {
                    const ra = (rk / 12) * Math.PI + 0.06;
                    const rx = 905 + Math.cos(ra) * (40 + sw * 450);
                    const ry = 576 - Math.sin(ra) * (135 * (1 - sw) * Math.sin(sw * Math.PI) * 2.3);
                    ctx.save(); ctx.translate(rx, ry); ctx.rotate(sw * 10 + rk);
                    ctx.fillStyle = rk % 3 === 0 ? '#94a3b8' : (rk % 2 === 0 ? '#64748b' : '#334155');
                    ctx.fillRect(-7, -5, 14, 10);
                    ctx.restore();
                }
                if (bt > 10.4 && bt < 11.5) drawComicText(ctx, 'BOOM!!', 905, 212, 58, '#f472b6', '#1e0a36', 0.08);
            }

            // Beat D: Rapid alternating razor clash sparks & cross-flares
            if (bt > 14.5 && bt < 16.7) {
                const cp = (bt - 14.5) * 4.5;
                const flAng = Math.sin(cp * 3.1) * 0.6;
                ctx.save(); ctx.translate(712, 476); ctx.rotate(flAng);
                ctx.fillStyle = '#fef9c3';
                ctx.beginPath(); ctx.moveTo(-64, 0); ctx.lineTo(0, -8); ctx.lineTo(64, 0); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
                ctx.rotate(Math.PI * 0.5); ctx.fillStyle = '#7dd3fc';
                ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(0, -6); ctx.lineTo(48, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
                ctx.restore();
                drawSparkle(ctx, 712, 476, 30 + Math.sin(t * 42) * 12, '#fde047', t * 9);
                drawComicText(ctx, 'CLASH!', 710, 268, 46, '#fef08a', '#0f172a', Math.sin(t * 18) * 0.12);
            }

            drawStaticWarden(ctx, bossX, bossY, { t, scale: 1.05, expr: bossExpr, hit: bossHit });
            drawIggyHero(ctx, iggyX, iggyY, {
                t, scale: 1.38, expr: iggyExpr, hasSword: true, hasGear: true,
                swordAng, shieldUp, glow: iggyGlow, flip: iggyFlip, squashX, squashY, noShadow: iggyY < 540
            });

            // Epic Golden Courage sacred circle, harmonic light pillar, ribbons & halo at 39.2–42.0s!
            if (bt > 16.2) {
                const cp = clamp((bt - 16.2) / 2.4, 0, 1.15);
                drawArcanePowerupAura(ctx, iggyX, iggyY + 6, t, cp, 'gold');
            }

        } else if (t < 53.0) {
            // ================= SCENE 4: THE VICTORY! =================
            const vt = t - 42.0;
            const clearMix = smooth(5.2, 9.0, vt);
            if (vt > 3.2 && vt < 4.2) addShake(18 * (1 - (vt - 3.2)));
            ctx.translate(shakeX, shakeY);
            drawRuinsBackdrop(ctx, t, clearMix);

            // Expanding radial impact burst (overscan & balanced so both hero and crimson boss read!)
            if (vt > 3.2 && vt < 4.4) {
                const fp = (vt - 3.2) / 1.2;
                const rg = ctx.createRadialGradient(935, 420, 10, 935, 420, 120 + fp * 480);
                rg.addColorStop(0, 'rgba(254,249,195,' + (0.42 * (1 - fp)) + ')');
                rg.addColorStop(0.45, 'rgba(56,189,248,' + (0.24 * (1 - fp)) + ')');
                rg.addColorStop(1, 'rgba(15,23,42,0)');
                ctx.fillStyle = rg;
                ctx.fillRect(-160, -120, VW + 320, VH + 240);
                ctx.strokeStyle = 'rgba(254,240,138,' + (0.85 * (1 - fp)) + ')';
                ctx.lineWidth = 10 * (1 - fp) + 1.5;
                ctx.beginPath(); ctx.arc(935, 420, 48 + fp * 360, 0, Math.PI * 2); ctx.stroke();
            }

            // Iggy stops clearly left of the towering Static Warden during the prismatic climax!
            const ix = vt < 3.4 ? lerp(290, 735, easeInOut(vt / 3.4)) : (vt < 5.0 ? lerp(735, 640, easeOut((vt - 3.4) / 1.6)) : 640);
            const iy = vt < 3.4 ? 578 - Math.sin((vt / 3.4) * Math.PI) * 165 : (vt > 6.5 ? 578 - Math.abs(Math.sin((vt - 6.5) * 7)) * 34 : 578);
            const spinAmt = vt < 3.7 ? 1 : Math.max(0, 1 - (vt - 3.7) / 0.8);

            // Dramatic 3-Stage Boss Defeat Sequence!
            if (vt < 5.9) {
                const st1 = clamp((vt - 3.2) / 0.9, 0, 1);  // Stage 1: stagger & armor fracture
                const st2 = clamp((vt - 4.1) / 1.1, 0, 1);  // Stage 2: weapon shatter & explosions
                const st3 = clamp((vt - 5.2) / 0.7, 0, 1);  // Stage 3: radiant burst & dissolve
                const bxDeath = 955 + (vt > 3.2 ? Math.sin(t * 48) * 10 * (1 - st3) + st1 * 22 : 0);
                const byDeath = 560 - st2 * 28;
                const dAlpha = vt < 5.1 ? 1 : Math.max(0, 1 - st3);

                drawStaticWarden(ctx, bxDeath, byDeath, {
                    t,
                    scale: 1.05 * (1 - st3 * 0.18),
                    expr: vt < 3.15 ? 'grin' : (vt < 4.5 ? 'roar' : 'dizzy'),
                    hit: (vt > 2.05 && vt < 3.15 ? 0.55 + 0.35 * Math.sin((vt - 2.05) * 18) : (vt >= 3.15 && vt < 4.3 ? 0.55 + 0.35 * Math.sin(t * 28) : 0)),
                    shatter: st1,
                    swordTilt: -st1 * 0.65,
                    hideSword: vt > 4.25, // shattered into flying shards!
                    alpha: dAlpha
                });

                // Stage 1: Glowing energy fracture cracks erupting across armor
                if (vt > 3.25 && vt < 5.4) {
                    ctx.save();
                    ctx.translate(bxDeath, byDeath - 108);
                    ctx.strokeStyle = 'rgba(255,46,196,' + (1 - st3).toFixed(3) + ')';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.moveTo(-42, -30); ctx.lineTo(-10, -8); ctx.lineTo(18, -36);
                    ctx.moveTo(-10, -8); ctx.lineTo(28, 22); ctx.lineTo(48, 8);
                    ctx.moveTo(-24, 34); ctx.lineTo(0, 10); ctx.lineTo(-8, -42);
                    ctx.stroke();
                    ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * (1 - st3)).toFixed(3) + ')';
                    ctx.lineWidth = 1.8;
                    ctx.stroke();
                    ctx.restore();
                }

                // Stage 2: Flying shattered greatsword shards + staggered localized explosion pops!
                if (vt > 4.2 && vt < 5.7) {
                    const sp = (vt - 4.2) / 1.5;
                    for (let sh = 0; sh < 7; sh++) {
                        const sa = -1.9 + sh * 0.52;
                        const sx = bxDeath - 78 + Math.cos(sa) * sp * (190 + (sh % 3) * 55);
                        const sy = byDeath - 140 + Math.sin(sa) * sp * 140 + sp * sp * 110;
                        ctx.save(); ctx.translate(sx, sy); ctx.rotate(sp * 11 + sh);
                        ctx.globalAlpha = 1 - sp;
                        ctx.fillStyle = sh % 2 === 0 ? '#1e293b' : '#ff2ec4';
                        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.5;
                        ctx.beginPath(); ctx.moveTo(-10, -6); ctx.lineTo(12, 0); ctx.lineTo(-6, 8); ctx.closePath();
                        ctx.fill(); ctx.stroke();
                        ctx.restore();
                    }
                    // Staggered localized dark-magenta/gold explosions popping across boss
                    [[bxDeath - 42, byDeath - 135, 0.0], [bxDeath + 48, byDeath - 110, 0.18], [bxDeath - 12, byDeath - 68, 0.36], [bxDeath + 24, byDeath - 165, 0.52]].forEach(([ex, ey, delay]) => {
                        const lp = clamp((sp - delay) / 0.45, 0, 1);
                        if (lp > 0 && lp < 1) {
                            const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, 14 + lp * 58);
                            eg.addColorStop(0, 'rgba(255,255,255,' + (1 - lp).toFixed(3) + ')');
                            eg.addColorStop(0.45, 'rgba(244,63,94,' + (0.85 * (1 - lp)).toFixed(3) + ')');
                            eg.addColorStop(1, 'rgba(139,92,246,0)');
                            ctx.fillStyle = eg;
                            ctx.beginPath(); ctx.arc(ex, ey, 14 + lp * 58, 0, Math.PI * 2); ctx.fill();
                        }
                    });
                }

                // Stage 3: Soaring golden-cyan dissolution pillar & drifting ash/ember swarm!
                if (vt > 5.05 && vt < 6.3) {
                    const dp = clamp((vt - 5.05) / 1.25, 0, 1);
                    const pg = ctx.createLinearGradient(bxDeath - 72, byDeath, bxDeath + 72, byDeath);
                    pg.addColorStop(0, 'rgba(56,189,248,0)');
                    pg.addColorStop(0.5, 'rgba(254,249,195,' + (0.65 * (1 - dp)).toFixed(3) + ')');
                    pg.addColorStop(1, 'rgba(56,189,248,0)');
                    ctx.fillStyle = pg;
                    ctx.fillRect(bxDeath - 72, 0, 144, byDeath + 20);
                }
            }
            if (vt > 3.2 && vt < 4.4) drawComicText(ctx, 'BONK!!', 875, 162, 68, '#fde047', '#0f172a', 0.11);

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

            // Brief fading launch powerup circle as Iggy blasts off
            if (vt < 0.85) {
                drawArcanePowerupAura(ctx, 290, 584, t, (1 - vt / 0.85) * 0.9, 'gold');
            }
            // Heroic diagonal motion speedlines behind Iggy's final charge
            if (vt > 0.25 && vt < 3.65) {
                ctx.save();
                const slAlpha = Math.sin(clamp((vt - 0.25) / 3.4, 0, 1) * Math.PI) * 0.36;
                const slCols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80'];
                for (let s = 0; s < 14; s++) {
                    const sx = ((s * 145 + t * 920) % (VW + 240)) - 120;
                    const sy = 90 + (s * 43) % 520;
                    ctx.strokeStyle = slCols[s % slCols.length];
                    ctx.globalAlpha = slAlpha * (0.5 + 0.5 * (s % 2));
                    ctx.lineWidth = s % 3 === 0 ? 3.5 : 2;
                    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 110, sy + 24); ctx.stroke();
                }
                ctx.restore();
            }
            // Vibrant prismatic-gold comet ribbon trailing behind Iggy's Spin Attack!
            if (vt < 3.65) {
                const ribCols = ['rgba(253,224,71,', 'rgba(56,189,248,', 'rgba(74,222,128,', 'rgba(244,114,182,', 'rgba(129,140,248,'];
                for (let tr = 1; tr <= 12; tr++) {
                    const vt2 = Math.max(0, vt - tr * 0.055);
                    const tx = lerp(290, 910, easeInOut(vt2 / 3.5));
                    const ty = 578 - Math.sin((vt2 / 3.5) * Math.PI) * 190 - 44;
                    const al = (0.58 * (1 - tr / 13)).toFixed(3);
                    ctx.fillStyle = ribCols[tr % ribCols.length] + al + ')';
                    ctx.beginPath(); ctx.arc(tx, ty, 44 - tr * 3.1, 0, Math.PI * 2); ctx.fill();
                }
            }
            // Heroic colorful multi-slash flurry climax on the Static Warden!
            if (vt > 2.0 && vt < 4.6) {
                drawHeroicMultiSlash(ctx, 905, 425, vt);
            }
            // Dramatic disintegration energy beams shooting from the Static Warden as he explodes!
            if (vt > 3.2 && vt < 5.0) {
                const dp = (vt - 3.2) / 1.8;
                ctx.save();
                ctx.translate(905, 420);
                for (let bm = 0; bm < 8; bm++) {
                    const ba = (bm / 8) * Math.PI * 2 + dp * 1.4;
                    ctx.strokeStyle = bm % 2 === 0 ? 'rgba(254,240,138,' + (1 - dp) + ')' : 'rgba(255,46,196,' + (1 - dp) + ')';
                    ctx.lineWidth = 14 * (1 - dp);
                    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ba) * (90 + dp * 420), Math.sin(ba) * (90 + dp * 420)); ctx.stroke();
                }
                ctx.restore();
            }

            // Iggy holds Cyber-Master Sword triumphantly overhead!
            drawIggyHero(ctx, ix, iy, {
                t, scale: 1.48,
                expr: vt > 5.6 ? 'win' : 'brave',
                hasSword: true, hasGear: true,
                swordAng: vt > 5.6 ? -0.15 : -0.65,
                spin: spinAmt, glow: vt > 5.5 ? 0.95 : 1.1,
                noShadow: iy < 540
            });
            if (vt > 6.2 && vt < 10.6) {
                drawHeart(ctx, ix - 135, 368 + Math.sin(t * 5) * 12, 0.95, '#fb7185');
                drawHeart(ctx, ix + 150, 355 + Math.cos(t * 5) * 12, 0.85, '#f472b6');
                drawComicText(ctx, 'VICTORY!', 640, 138, 70, '#fef08a', '#0f172a', -0.04);
            }

            // Warm golden crossfade to Ending Title Scene (overscan!)
            if (vt > 10.0) {
                ctx.fillStyle = 'rgba(254,243,199,' + smooth(10.0, 11.0, vt) + ')';
                ctx.fillRect(-160, -120, VW + 320, VH + 240);
            }

        } else {
            // ================= SCENE 5: THE ENDING TITLE SCREEN =================
            const et = t - 53.0;
            drawMeadowBackdrop(ctx, t, 0.82, true);

            // Iggy standing proudly on left overlook with luminous smiling eyes (ZERO overlap with title!)
            drawIggyHero(ctx, 218, 588, {
                t, scale: 1.44, expr: 'win', hasSword: true, hasGear: true,
                swordAng: -0.45, glow: 0.45
            });

            // Soft vignette backdrop so gold title pops like a real movie finale!
            const vg = ctx.createRadialGradient(630, 212, 120, VW / 2, VH / 2, 780);
            vg.addColorStop(0, 'rgba(15,23,42,0.10)');
            vg.addColorStop(1, 'rgba(15,23,42,0.68)');
            ctx.fillStyle = vg;
            ctx.fillRect(-160, -120, VW + 320, VH + 240);

            // Animated embossed title reveal in wide open twilight sky (x=630, ZERO castle overlap!)
            const tIn = easeBack(clamp((et - 1.2) / 1.1, 0, 1));
            const sIn = smooth(2.6, 4.0, et);
            if (et > 1.0) {
                ctx.save();
                ctx.translate(630, 210);
                ctx.scale(0.88 + tIn * 0.12, 0.88 + tIn * 0.12);
                ctx.globalAlpha = clamp((et - 1.0) / 0.8, 0, 1);

                // Glowing golden Star-Crest emblem above title!
                ctx.save(); ctx.translate(0, -104);
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4;
                const gTri = (tx, ty) => {
                    ctx.beginPath(); ctx.moveTo(tx, ty - 22); ctx.lineTo(tx + 22, ty + 15); ctx.lineTo(tx - 22, ty + 15); ctx.closePath(); ctx.fill(); ctx.stroke();
                };
                gTri(0, -31); gTri(-23, 10); gTri(23, 10);
                drawSparkle(ctx, Math.sin(t * 2.5) * 42, -20, 15, '#ffffff', t * 3);
                ctx.restore();

                // Main embossed fantasy serif title (74px leaves wide twilight sky before castle!)
                ctx.font = '900 74px Georgia, "Times New Roman", serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.lineJoin = 'round';
                ctx.lineWidth = 17; ctx.strokeStyle = 'rgba(15,23,42,0.72)'; ctx.strokeText('LEGEND OF IGGY', 2, 5);
                ctx.lineWidth = 13; ctx.strokeStyle = '#1e1b4b'; ctx.strokeText('LEGEND OF IGGY', 0, 0);
                const tg = ctx.createLinearGradient(0, -40, 0, 40);
                tg.addColorStop(0, '#fef9c3');
                tg.addColorStop(0.45, '#facc15');
                tg.addColorStop(1, '#d97706');
                ctx.fillStyle = tg;
                ctx.fillText('LEGEND OF IGGY', 0, 0);

                // Subtle shimmering diagonal glint across title
                if (et > 3.2) {
                    const gx = lerp(-300, 300, ((et - 3.2) % 3.6) / 3.6);
                    drawSparkle(ctx, gx, -12, 21, 'rgba(255,255,255,0.9)', t * 4);
                }

                // Ornate gold divider rule with central cyan diamond jewel
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.moveTo(-225 * sIn, 52); ctx.lineTo(-18 * sIn, 52);
                ctx.moveTo(18 * sIn, 52); ctx.lineTo(225 * sIn, 52);
                ctx.stroke();
                ctx.globalAlpha = sIn;
                ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.moveTo(0, 42); ctx.lineTo(10, 52); ctx.lineTo(0, 62); ctx.lineTo(-10, 52); ctx.closePath(); ctx.fill(); ctx.stroke();

                // Subtitle: A Dog's Bravery
                ctx.font = 'italic 700 39px Georgia, "Times New Roman", serif';
                ctx.lineWidth = 8; ctx.strokeStyle = '#0f172a'; ctx.strokeText("A Dog's Bravery", 0, 92);
                ctx.fillStyle = '#fef3c7'; ctx.fillText("A Dog's Bravery", 0, 92);

                if (et > 5.8) {
                    ctx.globalAlpha = smooth(5.8, 7.0, et) * 0.9;
                    ctx.font = 'italic 600 22px Georgia, "Times New Roman", serif';
                    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(2,6,23,0.78)';
                    ctx.strokeText('— FIN —', 0, 146);
                    ctx.fillStyle = '#fde68a'; ctx.fillText('— FIN —', 0, 146);
                }
                ctx.restore();
            }

            if (et < 0.8) {
                ctx.fillStyle = 'rgba(254,243,199,' + (1 - et / 0.8) + ')';
                ctx.fillRect(-160, -120, VW + 320, VH + 240);
            }
        }

        // Subtle global cinema vignette frame in screen space
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const fVig = ctx.createRadialGradient(VW / 2, VH / 2, VW * 0.35, VW / 2, VH / 2, VW * 0.72);
        fVig.addColorStop(0, 'rgba(0,0,0,0)');
        fVig.addColorStop(1, 'rgba(4,8,20,0.32)');
        ctx.fillStyle = fVig;
        ctx.fillRect(0, 0, VW, VH);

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
                '      <span class="loi-badge">⛵ SECRET CINEMA</span>',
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
                const hoverT = pct * DURATION;
                this.hoverEl.style.left = (clamp(pct, 0.08, 0.92) * 100).toFixed(2) + '%';
                this.hoverEl.textContent = fmtTime(hoverT) + ' · ' + chapterFor(hoverT).label;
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
            Sound.lastBirdT = -10;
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
            Sound.stopAmbience();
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
            if (!this.playing) Sound.stopAmbience();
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
                    Sound.stopAmbience();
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
