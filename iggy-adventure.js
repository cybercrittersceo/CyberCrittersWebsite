(function () {
'use strict';

const W = 960, H = 540, SAVE_KEY = 'critteros_iggy_adventure_v1';
const CHAPTERS = [
    { name: 'Moonpetal Forest', boss: 'Bramblebyte Guardian', bossType: 'bramblebyte', bossHp: 6, scale: [0, 3, 5, 7, 10, 12], sky: ['#78d9d4', '#d2f3c8'], ground: '#315b43', hill: '#5d9b70', far: '#527b9c', kind: 'forest' },
    { name: 'Sunken Ruins', boss: 'Echo Sentinel', bossType: 'echo-sentinel', bossHp: 7, scale: [2, 5, 7, 9, 12, 14], sky: ['#e7a477', '#ffe1a0'], ground: '#75604c', hill: '#b48061', far: '#796987', kind: 'ruins' },
    { name: 'Stormglass Keep', boss: 'Static Warden', bossType: 'static-warden', bossHp: 9, scale: [0, 3, 5, 8, 10, 12], sky: ['#342c67', '#a16ba4'], ground: '#34364f', hill: '#565276', far: '#44476e', kind: 'castle' }
];
const ATTACKS = {
    bark: { duration: 0.34, cooldown: 0.3, range: 136, vertical: 76, damage: 1, color: '#87f7ff' },
    claw: { duration: 0.3, cooldown: 0.24, range: 84, vertical: 72, damage: 1, color: '#fa8fff' },
    pounce: { duration: 0.4, cooldown: 0.62, range: 132, vertical: 116, damage: 2, color: '#ffe28b' },
    howl: { duration: 0.68, cooldown: 0.8, range: 254, vertical: 150, damage: 3, color: '#c4a4ff' }
};
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
let currentWindow = null;
const midiHz = (note) => 440 * Math.pow(2, (note - 69) / 12);

class AdventureMusic {
    constructor(engine) {
        this.engine = engine;
        this.context = null;
        this.timer = null;
        this.nextTime = 0;
        this.step = 0;
        this.enabled = true;
        this.style = 'original fantasy choir synth';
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
        if (!this.context) this.context = new AudioContextConstructor();
        if (this.context.state === 'suspended') this.context.resume().catch(() => {});
        if (this.timer) return;
        this.nextTime = this.context.currentTime + 0.04;
        this.timer = window.setInterval(() => this.schedule(), 70);
        this.schedule();
    }
    tone(frequency, start, duration, volume, type) {
        const oscillator = this.context.createOscillator();
        const gain = this.context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(volume, start + 0.018);
        gain.gain.setValueAtTime(volume * 0.68, start + duration * 0.58);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(this.context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.015);
    }
    choirPad(frequencies, start, duration) {
        frequencies.forEach((frequency, index) => {
            [-6, 6].forEach((detune) => {
                const oscillator = this.context.createOscillator();
                const gain = this.context.createGain();
                oscillator.type = 'triangle';
                oscillator.frequency.setValueAtTime(frequency, start);
                oscillator.detune.setValueAtTime(detune, start);
                gain.gain.setValueAtTime(0.0001, start);
                gain.gain.linearRampToValueAtTime(index === 0 ? 0.006 : 0.0045, start + 0.72);
                gain.gain.setValueAtTime(index === 0 ? 0.006 : 0.0045, start + duration * 0.78);
                gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
                oscillator.connect(gain);
                gain.connect(this.context.destination);
                oscillator.start(start);
                oscillator.stop(start + duration + 0.02);
            });
        });
    }
    schedule() {
        if (!this.enabled || !this.context || this.context.state !== 'running') return;
        if (document.hidden || this.engine.paused || this.engine.won) return;
        const chapter = CHAPTERS[this.engine.chapter];
        const motif = [0, 2, 4, 2, 5, 4, 2, 0, 0, 2, 5, 7, 5, 4, 2, 3];
        const beat = 0.34;
        while (this.nextTime < this.context.currentTime + 0.16) {
            const note = chapter.scale[motif[this.step % motif.length] % chapter.scale.length];
            const octave = this.step % 8 === 6 ? 12 : 0;
            this.tone(midiHz(72 + note + octave), this.nextTime, beat * 1.65, 0.018, 'triangle');
            if (this.step % 4 === 2) {
                this.tone(midiHz(84 + note), this.nextTime, beat * 2.2, 0.009, 'sine');
            }
            if (this.step % 16 === 0) {
                const progression = [0, 3, 4, 2];
                const root = progression[Math.floor(this.step / 16) % progression.length];
                const chordNote = (degree) => chapter.scale[degree % chapter.scale.length]
                    + Math.floor(degree / chapter.scale.length) * 12;
                this.choirPad([0, 2, 4].map((degree) => midiHz(48 + chordNote(root + degree))),
                    this.nextTime, beat * 15.6);
            }
            if (this.step % 4 === 0) {
                const bass = chapter.scale[(this.step / 4) % chapter.scale.length];
                this.tone(midiHz(36 + bass), this.nextTime, beat * 3.2, 0.032, 'sine');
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
        this.paused = false;
        this.frame = 0;
        this.hiddenTimer = null;
        this.particles = [];
        this.projectiles = [];
        this.music = new AdventureMusic(this);
        this.player = {
            x: 110, y: 430, vy: 0, facing: 1, hp: 3, invuln: 0, attack: 0,
            attackReady: true, attackCooldown: 0, attackKind: 'bark', attackDuration: 0.34,
            hitThisAttack: false, comboStep: 0, comboTimer: 0, pounce: 0,
            overdrive: 0, overdriveTime: 0, grounded: true
        };
        this.resetChapter();
        this.bind();
        this.music.start();
        this.draw();
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick.bind(this));
    }
    resetChapter() {
        const places = this.chapter === 0 ? [400, 780, 1190, 1530]
            : this.chapter === 1 ? [350, 720, 1120, 1590] : [390, 790, 1220, 1640];
        const stage = CHAPTERS[this.chapter];
        this.enemies = places.map((x, i) => ({
            x, home: x, hp: i === 3 ? stage.bossHp : 2,
            max: i === 3 ? stage.bossHp : 2,
            type: i === 3 ? stage.bossType : (i % 2 ? 'bat' : 'imp'),
            name: i === 3 ? stage.boss : '',
            boss: i === 3, phase: 'guard', phaseTimer: 1.1 + this.chapter * 0.25,
            vulnerable: false, attackDone: false, t: i * 0.9, hit: 0, alive: true
        }));
        this.pickups = [260, 610, 1000, 1370, 1760].map((x, i) => ({
            x, y: i % 2 ? 364 : 386, got: false, bob: i * 1.7
        }));
        this.player.x = 110; this.player.y = 430; this.player.vy = 0;
        this.player.hp = 4; this.player.maxHp = 4; this.player.invuln = 0; this.player.grounded = true;
        this.player.dash = 0; this.player.dashCooldown = 0; this.player.pounce = 0;
        this.player.attack = 0; this.player.attackReady = true; this.player.attackCooldown = 0;
        this.player.comboStep = 0; this.player.comboTimer = 0; this.player.overdriveTime = 0;
        this.camera = 0;
        this.worldWidth = this.chapter === 2 ? 2140 : 1920;
        this.gateOpen = false;
        this.projectiles = [];
        this.music && this.music.start();
    }
    bind() {
        this.keydown = (e) => {
            const key = e.key.toLowerCase();
            const win = this.canvas.closest('.pc-win');
            if (!win || !win.classList.contains('on')) return;
            if (['arrowleft','arrowright','arrowup',' ','a','d','w','x','j','z','v','b','escape','shift','c'].includes(key)) e.preventDefault();
            if (key === 'escape') {
                this.paused = !this.paused;
                if (this.paused) this.music.pause();
                else this.music.start();
                this.draw();
                return;
            }
            this.keys[key] = true;
            if ((key === ' ' || key === 'arrowup' || key === 'w') && this.player.grounded && !this.paused) {
                this.player.vy = -480; this.player.grounded = false;
            }
            if ((key === 'x' || key === 'j') && !this.paused) this.startAttack('bark');
            if (key === 'z' && !this.paused) this.startAttack('claw');
            if (key === 'v' && !this.paused) this.startAttack('pounce');
            if (key === 'b' && !this.paused) this.startAttack('howl');
            if ((key === 'shift' || key === 'c') && !this.paused) this.startDash();
        };
        this.keyup = (e) => { this.keys[e.key.toLowerCase()] = false; };
        this.blur = () => { this.keys = Object.create(null); };
        window.addEventListener('keydown', this.keydown);
        window.addEventListener('keyup', this.keyup);
        window.addEventListener('blur', this.blur);
        this.controls.querySelectorAll('[data-move]').forEach((button) => {
            const dir = Number(button.dataset.move);
            const release = () => { this.keys[dir < 0 ? 'arrowleft' : 'arrowright'] = false; };
            button.addEventListener('pointerdown', (e) => {
                e.preventDefault(); button.setPointerCapture && button.setPointerCapture(e.pointerId);
                this.keys[dir < 0 ? 'arrowleft' : 'arrowright'] = true;
            });
            ['pointerup','pointercancel','lostpointercapture'].forEach((name) => button.addEventListener(name, release));
        });
        this.controls.querySelector('[data-action="jump"]').addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (this.player.grounded && !this.paused) { this.player.vy = -480; this.player.grounded = false; }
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
    startDash() {
        const p = this.player;
        if (p.dashCooldown > 0 || this.won || this.paused || this.transition !== 0) return;
        p.dash = 0.18;
        p.dashCooldown = 1.15;
        p.invuln = Math.max(p.invuln, 0.38);
        p.dashFacing = p.facing;
        this.burst(p.x - this.camera, p.y - 20, 12, '#64f4ff');
    }
    startAttack(kind) {
        kind = kind || 'bark';
        const p = this.player, attack = ATTACKS[kind];
        if (!attack || !p.attackReady || p.attackCooldown > 0 || this.won || this.paused || this.transition !== 0) return false;
        if (kind === 'howl' && p.overdrive < 100) return false;
        if (kind === 'claw') {
            p.comboStep = p.comboTimer > 0 ? p.comboStep % 3 + 1 : 1;
            p.comboTimer = 0.82;
        }
        p.attackKind = kind;
        p.attack = attack.duration;
        p.attackDuration = attack.duration;
        p.attackCooldown = attack.cooldown;
        p.attackReady = false;
        p.hitThisAttack = false;
        if (kind === 'pounce') {
            p.pounce = 0.28;
            p.vy = Math.min(p.vy, -300);
            p.grounded = false;
            p.invuln = Math.max(p.invuln, 0.2);
        } else if (kind === 'howl') {
            p.overdrive = 0;
            p.overdriveTime = 2.8;
            this.burst(p.x - this.camera, p.y - 36, 36, attack.color);
        }
        return true;
    }
    bossAttack(enemy, player) {
        enemy.attackDone = true;
        if (enemy.type === 'bramblebyte') {
            enemy.chargeDir = Math.sign(player.x - enemy.x) || 1;
            enemy.x = clamp(enemy.x + enemy.chargeDir * 48, 80, this.worldWidth - 80);
            this.burst(enemy.x - this.camera, 410, 14, '#a7f36b');
        } else if (enemy.type === 'echo-sentinel') {
            const dx = player.x - enemy.x, dy = player.y - 30 - 350;
            const base = Math.atan2(dy, dx);
            [-0.22, 0, 0.22].forEach((spread) => {
                const angle = base + spread;
                this.projectiles.push({
                    x: enemy.x, y: 350, vx: Math.cos(angle) * 245, vy: Math.sin(angle) * 245,
                    life: 3.2, color: '#f5cb79', radius: 11, type: 'orb'
                });
            });
        } else {
            const direction = Math.sign(player.x - enemy.x) || 1;
            [-1, 1].forEach((side) => {
                this.projectiles.push({
                    x: enemy.x + side * 48, y: 421, vx: direction * 310, vy: 0,
                    life: 2, color: '#8de8ff', radius: 15, type: 'wave'
                });
            });
        }
    }
    updateBoss(enemy, dt, player) {
        if (!enemy.boss || Math.abs(enemy.x - player.x) > 450) return;
        enemy.phaseTimer -= dt;
        if (enemy.phaseTimer > 0) return;
        if (enemy.phase === 'guard') {
            enemy.phase = 'tell';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 0.72 : 0.8;
            enemy.attackDone = false;
        } else if (enemy.phase === 'tell') {
            enemy.phase = 'attack';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 0.38 : 0.24;
            enemy.vulnerable = false;
            this.bossAttack(enemy, player);
        } else if (enemy.phase === 'attack') {
            enemy.phase = 'recover';
            enemy.phaseTimer = enemy.type === 'static-warden' ? 1.25 : 1.05;
            enemy.vulnerable = true;
            this.burst(enemy.x - this.camera, 346, 8, '#fff3a6');
        } else {
            enemy.phase = 'guard';
            enemy.phaseTimer = enemy.type === 'bramblebyte' ? 1.35 : 1.15;
            enemy.vulnerable = false;
        }
    }
    save() {
        this.saved = { chapter: this.chapter, crystals: this.crystals, best: Math.max(this.saved.best, this.crystals) };
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.saved)); } catch (e) {}
    }
    update(dt) {
        this.time += dt;
        if (this.paused || this.won) return;
        if (this.transition > 0) {
            this.transition -= dt;
            if (this.transition <= 0) {
                this.chapter++;
                if (this.chapter >= CHAPTERS.length) {
                    this.won = true; this.music.pause(); this.save(); return;
                }
                this.resetChapter(); this.save(); this.transition = -0.75;
            }
            return;
        }
        if (this.transition < 0) { this.transition = Math.min(0, this.transition + dt); return; }

        const p = this.player, left = this.keys.arrowleft || this.keys.a;
        const right = this.keys.arrowright || this.keys.d;
        const speed = p.overdriveTime > 0 ? 310 : 260;
        if (p.dash > 0) {
            p.dash = Math.max(0, p.dash - dt);
            p.x += p.dashFacing * 700 * dt;
        } else if (p.pounce > 0) {
            p.pounce = Math.max(0, p.pounce - dt);
            p.x += p.facing * 365 * dt;
        } else if (left !== right) {
            p.x += (right ? 1 : -1) * speed * dt; p.facing = right ? 1 : -1;
        }
        p.dashCooldown = Math.max(0, p.dashCooldown - dt);
        p.attackCooldown = Math.max(0, p.attackCooldown - dt);
        p.comboTimer = Math.max(0, p.comboTimer - dt);
        p.overdriveTime = Math.max(0, p.overdriveTime - dt);
        p.x = clamp(p.x, 34, this.worldWidth - 36);
        p.vy += 1120 * dt;
        p.y += p.vy * dt;
        if (p.y >= 430) { p.y = 430; p.vy = 0; p.grounded = true; }
        if (p.attack > 0) {
            p.attack = Math.max(0, p.attack - dt);
            const attack = ATTACKS[p.attackKind] || ATTACKS.bark;
            if (!p.hitThisAttack && p.attack < p.attackDuration * 0.64) {
                p.hitThisAttack = true;
                this.projectiles = this.projectiles.filter((orb) => {
                    if (Math.abs(orb.x - p.x) > attack.range || Math.abs(orb.y - (p.y - 30)) > attack.vertical
                        || (p.attackKind !== 'howl' && (orb.x - p.x) * p.facing < -10)) return true;
                    this.burst(orb.x - this.camera, orb.y, 13, '#d6ffff');
                    return false;
                });
                this.enemies.forEach((enemy) => {
                    if (!enemy.alive || Math.abs(enemy.x - p.x) > attack.range
                        || Math.abs((enemy.boss ? 350 : 400) - p.y) > Math.max(attack.vertical, enemy.boss ? 100 : 0)
                        || (p.attackKind !== 'howl' && (enemy.x - p.x) * p.facing < -8)) return;
                    if (enemy.boss && !enemy.vulnerable) {
                        this.burst(enemy.x - this.camera, 350, 5, '#a9bdcb');
                        return;
                    }
                    const comboDamage = p.attackKind === 'claw' && p.comboStep === 3 ? 1 : 0;
                    const overdriveDamage = p.overdriveTime > 0 && p.attackKind !== 'howl' ? 1 : 0;
                    enemy.hp -= attack.damage + comboDamage + overdriveDamage;
                    enemy.hit = 0.32;
                    enemy.knockback = Math.sign(enemy.x - p.x || p.facing) * (p.attackKind === 'pounce' ? 155 : 82);
                    p.overdrive = clamp(p.overdrive + (enemy.boss ? 22 : 14), 0, 100);
                    this.burst(enemy.x - this.camera, 350, p.attackKind === 'howl' ? 22 : 12, attack.color);
                    if (enemy.hp <= 0) {
                        enemy.alive = false; this.burst(enemy.x - this.camera, 354, 24, '#8cf5ff');
                    }
                });
            }
        } else if (!p.attackReady) p.attackReady = true;
        if (p.invuln > 0) p.invuln -= dt;
        this.enemies.forEach((enemy) => {
            enemy.t += dt; if (enemy.hit > 0) enemy.hit -= dt;
            if (!enemy.alive) return;
            if (enemy.knockback) {
                enemy.x += enemy.knockback * dt;
                enemy.knockback *= Math.max(0, 1 - dt * 7);
                if (Math.abs(enemy.knockback) < 8) enemy.knockback = 0;
            }
            if (enemy.boss) {
                this.updateBoss(enemy, dt, p);
                if (enemy.type === 'bramblebyte' && enemy.phase === 'attack') enemy.x += (enemy.chargeDir || 1) * 330 * dt;
                enemy.x = clamp(enemy.x, enemy.home - 125, enemy.home + 125);
            } else {
                const range = enemy.type === 'bat' ? 100 : 68;
                if (Math.abs(enemy.x - p.x) < range && Math.abs(enemy.x - enemy.home) < 150) {
                    enemy.x += Math.sign(p.x - enemy.x) * 44 * dt;
                } else {
                    enemy.x += Math.sin(enemy.t * 1.3) * 9 * dt;
                }
            }
            if (Math.abs(enemy.x - p.x) < (enemy.boss ? 57 : 44) && p.invuln <= 0) {
                p.hp--; p.invuln = 1.1; p.x = clamp(p.x - p.facing * 78, 34, this.worldWidth - 36);
                this.burst(p.x - this.camera, 380, 15, '#ff8092');
                if (p.hp <= 0) { p.hp = p.maxHp; p.x = Math.max(100, p.x - 180); }
            }
        });
        this.projectiles.forEach((orb) => {
            orb.x += orb.vx * dt; orb.y += orb.vy * dt; orb.life -= dt;
            if (orb.life > 0 && Math.abs(orb.x - p.x) < orb.radius + 22
                && Math.abs(orb.y - (p.y - 27)) < orb.radius + 18 && p.invuln <= 0) {
                orb.life = 0; p.hp--; p.invuln = 1.1;
                p.x = clamp(p.x - p.facing * 54, 34, this.worldWidth - 36);
                this.burst(p.x - this.camera, p.y - 30, 12, '#ff8092');
                if (p.hp <= 0) { p.hp = p.maxHp; p.x = Math.max(100, p.x - 180); }
            }
        });
        this.projectiles = this.projectiles.filter((orb) => orb.life > 0 && orb.x > -80 && orb.x < this.worldWidth + 80);
        this.pickups.forEach((item) => {
            if (!item.got && Math.abs(item.x - p.x) < 34 && Math.abs(item.y - p.y) < 65) {
                item.got = true; this.crystals++; p.overdrive = clamp(p.overdrive + 20, 0, 100);
                this.burst(item.x - this.camera, item.y, 18, '#ffe88b'); this.save();
            }
        });
        this.gateOpen = this.enemies.every((enemy) => !enemy.alive);
        if (p.x > this.worldWidth - 54 && this.gateOpen) {
            this.transition = 0.75;
            this.burst(W / 2, H / 2, 55, '#a5ffff');
            this.save();
        } else if (p.x > this.worldWidth - 54) p.x = this.worldWidth - 54;
        this.camera = clamp(p.x - W * 0.36, 0, this.worldWidth - W);
        this.particles.forEach((particle) => { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.life -= dt; });
        this.particles = this.particles.filter((particle) => particle.life > 0);
    }
    burst(x, y, count, color) {
        const particleCount = this.reducedMotion ? Math.ceil(count * 0.35) : count;
        const motionScale = this.reducedMotion ? 0.42 : 1;
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2, speed = (40 + Math.random() * 180) * motionScale;
            this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 35,
                life: (0.35 + Math.random() * 0.55) * motionScale, max: 0.9, color, size: 2 + Math.random() * 4 });
        }
        if (this.particles.length > 240) this.particles.splice(0, this.particles.length - 240);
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
    polygon(points, fill, stroke) {
        const c = this.ctx; c.beginPath(); c.moveTo(points[0][0], points[0][1]);
        points.slice(1).forEach((p) => c.lineTo(p[0], p[1]));
        c.closePath(); c.fillStyle = fill; c.fill();
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
    }
    drawSky(chapter) {
        const c = this.ctx, gradient = c.createLinearGradient(0, 0, 0, H);
        gradient.addColorStop(0, chapter.sky[0]); gradient.addColorStop(1, chapter.sky[1]);
        c.fillStyle = gradient; c.fillRect(0, 0, W, H);
        const sunX = 790 - this.camera * 0.08, sunY = 96;
        c.save(); c.globalAlpha = 0.78;
        const sun = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 76);
        sun.addColorStop(0, chapter.kind === 'castle' ? '#fff1fd' : '#fff8c8');
        sun.addColorStop(1, 'rgba(255,244,198,0)');
        c.fillStyle = sun; c.beginPath(); c.arc(sunX, sunY, 76, 0, Math.PI * 2); c.fill();
        c.restore();
        for (let i = 0; i < 5; i++) {
            const x = ((i * 238 + this.time * (7 + i) - this.camera * 0.05) % (W + 220)) - 110;
            const y = 52 + (i % 3) * 47;
            c.fillStyle = 'rgba(255,255,255,0.28)';
            c.beginPath(); c.ellipse(x, y, 44, 13, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(x - 18, y - 5, 18, 12, 0, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(x + 12, y - 7, 23, 16, 0, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = chapter.far;
        for (let i = 0; i < 8; i++) {
            const x = i * 190 - (this.camera * 0.16 % 190);
            this.polygon([[x - 110, 340], [x + 10, 170 + (i % 3) * 35], [x + 130, 340]], chapter.far);
            this.polygon([[x - 15, 205 + (i % 3) * 35], [x + 10, 170 + (i % 3) * 35], [x + 38, 210 + (i % 3) * 35]], 'rgba(246,250,255,0.48)');
        }
        c.fillStyle = chapter.hill;
        for (let i = 0; i < 7; i++) {
            const x = i * 250 - (this.camera * 0.29 % 250);
            c.beginPath(); c.ellipse(x + 120, 354, 168, 72 + (i % 2) * 18, 0, Math.PI, 0); c.fill();
        }
    }
    drawForest(chapter) {
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            for (let i = -1; i < 9; i++) {
                const x = i * 150 - (this.camera * 0.62 % 150), sway = Math.sin(this.time * 1.3 + i) * 8;
                c.fillStyle = '#584b43'; c.fillRect(x + 42, 205, 24, 230);
                c.fillStyle = '#6e5948'; c.fillRect(x + 46, 217, 8, 205);
                c.strokeStyle = '#584b43'; c.lineWidth = 15; c.lineCap = 'round';
                c.beginPath(); c.moveTo(x + 54, 255); c.lineTo(x + 18 + sway, 177); c.stroke();
                c.beginPath(); c.moveTo(x + 55, 246); c.lineTo(x + 91 + sway, 168); c.stroke();
                [[50,180,63],[22,213,43],[85,209,47],[54,142,51],[103,160,40]].forEach((leaf,j) => {
                    c.fillStyle = ['#36785d','#438b60','#5ba56e','#397e68'][j % 4];
                    c.beginPath(); c.ellipse(x + leaf[0] + sway * (j % 2), leaf[1], leaf[2], leaf[2] * 0.72, 0, 0, Math.PI * 2); c.fill();
                    c.fillStyle = 'rgba(255,255,255,0.1)'; c.beginPath(); c.ellipse(x + leaf[0] - 8, leaf[1] - 9, leaf[2] * 0.38, 4, -0.3, 0, Math.PI * 2); c.fill();
                });
            }
            c.fillStyle = 'rgba(214,255,221,0.2)'; c.fillRect(0, 285, W, 18);
        } else if (chapter.kind === 'ruins') {
            for (let i = 0; i < 5; i++) {
                const x = i * 230 - (this.camera * 0.55 % 230) + 60;
                c.fillStyle = '#776957'; c.fillRect(x, 188, 28, 230);
                c.fillStyle = '#c9ae83'; c.fillRect(x + 4, 195, 6, 212);
                c.fillStyle = '#8d7a63'; c.fillRect(x - 18, 180, 64, 18);
                c.fillRect(x - 10, 169, 48, 12);
                if (i % 2 === 0) {
                    c.fillStyle = 'rgba(69,116,94,0.82)';
                    c.beginPath(); c.ellipse(x + 14, 177, 52, 16, 0, Math.PI, Math.PI * 2); c.fill();
                }
                c.strokeStyle = 'rgba(63,47,63,0.38)'; c.lineWidth = 3;
                c.beginPath(); c.moveTo(x + 20, 230); c.lineTo(x + 10, 258); c.lineTo(x + 26, 275); c.stroke();
            }
            c.fillStyle = 'rgba(255,238,202,0.32)';
            for (let i = 0; i < 4; i++) c.fillRect(120 + i * 210 - (this.camera * 0.2 % 180), 100, 8, 290);
        } else {
            c.fillStyle = '#39384e';
            const castleX = 420 - this.camera * 0.36;
            c.fillRect(castleX, 155, 330, 210);
            c.fillRect(castleX - 40, 205, 50, 160); c.fillRect(castleX + 320, 198, 50, 167);
            for (let i = 0; i < 3; i++) {
                const tx = castleX + i * 135;
                c.fillRect(tx, 112 + (i % 2) * 20, 56, 90);
                this.polygon([[tx - 8, 117 + (i % 2) * 20], [tx + 28, 63 + (i % 2) * 20], [tx + 64, 117 + (i % 2) * 20]], '#594d78');
                c.fillStyle = '#ffe4a3'; c.fillRect(tx + 22, 142 + (i % 2) * 20, 13, 24); c.fillStyle = '#39384e';
            }
            c.fillStyle = '#ffc875';
            for (let i = 0; i < 7; i++) c.fillRect(castleX + 18 + i * 45, 237, 9, 20);
            c.fillStyle = 'rgba(201,170,255,0.15)';
            for (let i = 0; i < 4; i++) {
                const x = (i * 290 + this.time * 12 - this.camera * 0.18) % (W + 80);
                c.beginPath(); c.arc(x, 80 + (i % 2) * 52, 21, 0, Math.PI * 2); c.fill();
            }
        }
    }
    drawGround(chapter) {
        const c = this.ctx;
        c.fillStyle = chapter.ground; c.fillRect(0, 432, W, 108);
        c.fillStyle = chapter.kind === 'forest' ? '#76b770' : chapter.kind === 'ruins' ? '#c2a073' : '#686587';
        c.fillRect(0, 432, W, 12);
        c.fillStyle = 'rgba(15,35,30,0.22)';
        for (let i = 0; i < 38; i++) {
            const x = (i * 61 - this.camera * 0.88) % (W + 70);
            c.fillRect((x + W + 70) % (W + 70), 453 + (i % 5) * 13, 14 + (i % 3) * 7, 2);
        }
        for (let i = 0; i < 21; i++) {
            const x = ((i * 97 - this.camera * 0.96) % (W + 60) + W + 60) % (W + 60);
            const sway = Math.sin(this.time * 3 + i) * 3;
            c.strokeStyle = chapter.kind === 'castle' ? '#a4a0cb' : '#9ad580';
            c.lineWidth = 2; c.beginPath(); c.moveTo(x, 436); c.quadraticCurveTo(x + sway, 420, x + sway * 1.4, 414 - (i % 3) * 4); c.stroke();
            if (i % 3 === 0) {
                c.fillStyle = '#ffdb91'; c.beginPath(); c.arc(x + sway, 410 - (i % 3) * 4, 4, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#fff6db'; c.beginPath(); c.arc(x + sway, 410 - (i % 3) * 4, 1.4, 0, Math.PI * 2); c.fill();
            }
        }
    }
    drawSceneDetails(chapter) {
        const c = this.ctx;
        if (chapter.kind === 'forest') {
            for (let i = -1; i < 8; i++) {
                const x = i * 172 - (this.camera * 0.82 % 172);
                c.fillStyle = '#294f3b';
                c.beginPath(); c.ellipse(x + 24, 431, 54, 25, 0, Math.PI, Math.PI * 2); c.fill();
                c.fillStyle = '#3e7650';
                c.beginPath(); c.ellipse(x + 54, 432, 40, 20, 0, Math.PI, Math.PI * 2); c.fill();
                if (i % 2 === 0) {
                    c.fillStyle = '#d7e58a'; c.beginPath(); c.arc(x + 22, 415, 5, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#fff2bb'; c.beginPath(); c.arc(x + 22, 415, 2, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#b77568'; c.beginPath(); c.ellipse(x + 89, 428, 9, 6, 0, Math.PI, Math.PI * 2); c.fill();
                    c.fillStyle = '#f1d6a5'; c.fillRect(x + 87, 428, 4, 7);
                }
            }
            const light = c.createLinearGradient(650, 140, 470, 430);
            light.addColorStop(0, 'rgba(255,244,176,0)');
            light.addColorStop(0.55, 'rgba(255,244,176,0.12)');
            light.addColorStop(1, 'rgba(255,244,176,0)');
            c.fillStyle = light; c.beginPath(); c.moveTo(590, 150); c.lineTo(720, 150);
            c.lineTo(570, 432); c.lineTo(445, 432); c.closePath(); c.fill();
        } else if (chapter.kind === 'ruins') {
            for (let i = -1; i < 10; i++) {
                const x = i * 124 - (this.camera * 0.9 % 124);
                c.fillStyle = i % 2 ? '#9a7958' : '#b08b61';
                c.beginPath(); c.ellipse(x + 20, 435, 29 + (i % 3) * 5, 7 + (i % 2) * 3, -0.08, 0, Math.PI * 2); c.fill();
                c.strokeStyle = 'rgba(78,61,57,0.35)'; c.lineWidth = 2;
                c.beginPath(); c.moveTo(x + 13, 429); c.lineTo(x + 19, 433); c.lineTo(x + 17, 438); c.stroke();
            }
            c.fillStyle = 'rgba(109,184,184,0.22)';
            for (let i = 0; i < 5; i++) {
                const x = i * 214 - (this.camera * 0.7 % 214) + 52;
                c.beginPath(); c.ellipse(x, 434, 34, 4 + Math.sin(this.time * 2 + i) * 1.5, 0, 0, Math.PI * 2); c.fill();
                c.strokeStyle = 'rgba(226,248,231,0.45)'; c.lineWidth = 1;
                c.beginPath(); c.moveTo(x - 18, 433); c.quadraticCurveTo(x, 430 + Math.sin(this.time * 2 + i) * 2, x + 17, 433); c.stroke();
            }
        } else {
            for (let i = -1; i < 9; i++) {
                const x = i * 154 - (this.camera * 0.88 % 154);
                const pulse = 0.55 + Math.sin(this.time * 2 + i) * 0.18;
                c.globalAlpha = pulse;
                c.fillStyle = '#7394c5';
                c.beginPath(); c.moveTo(x + 20, 433); c.lineTo(x + 31, 397 + (i % 3) * 5);
                c.lineTo(x + 43, 433); c.closePath(); c.fill();
                c.fillStyle = '#d4efff'; c.beginPath(); c.moveTo(x + 31, 402 + (i % 3) * 5);
                c.lineTo(x + 35, 430); c.lineTo(x + 27, 430); c.closePath(); c.fill();
                c.globalAlpha = 1;
                if (i % 2 === 0) {
                    const flame = 5 + Math.sin(this.time * 9 + i) * 1.5;
                    c.fillStyle = 'rgba(255,170,103,0.22)'; c.beginPath(); c.arc(x + 82, 405, 13 + flame, 0, Math.PI * 2); c.fill();
                    c.fillStyle = '#ffc875'; c.beginPath(); c.ellipse(x + 82, 405, 4, flame, 0, 0, Math.PI * 2); c.fill();
                }
            }
        }
    }
    drawAtmosphere(chapter) {
        const c = this.ctx;
        if (this.reducedMotion) return;
        if (chapter.kind === 'forest') {
            for (let i = 0; i < 18; i++) {
                const x = ((i * 71 + this.time * (12 + i % 5) - this.camera * 0.48) % (W + 32) + W + 32) % (W + 32) - 16;
                const y = 90 + ((i * 43 + this.time * (9 + i % 4)) % 300);
                c.save(); c.translate(x, y); c.rotate(Math.sin(this.time * 1.7 + i) * 0.7);
                c.globalAlpha = 0.42 + Math.sin(this.time * 2 + i) * 0.2;
                c.fillStyle = i % 3 ? '#f0d889' : '#d87870';
                c.beginPath(); c.ellipse(0, 0, 4, 2.2, 0, 0, Math.PI * 2); c.fill(); c.restore();
            }
            for (let i = 0; i < 11; i++) {
                const x = ((i * 103 + this.time * (4 + i % 3) - this.camera * 0.72) % (W + 20) + W + 20) % (W + 20);
                const y = 278 + (i * 37 % 125) + Math.sin(this.time * 2.8 + i) * 10;
                const glow = 3 + (Math.sin(this.time * 4 + i) + 1) * 2;
                c.globalAlpha = 0.4 + (Math.sin(this.time * 4 + i) + 1) * 0.24;
                c.shadowColor = '#e9ff9d'; c.shadowBlur = 12;
                c.fillStyle = '#f8ffbd'; c.beginPath(); c.arc(x, y, glow / 2, 0, Math.PI * 2); c.fill();
                c.shadowBlur = 0; c.globalAlpha = 1;
            }
        } else if (chapter.kind === 'ruins') {
            for (let i = 0; i < 24; i++) {
                const x = ((i * 53 + this.time * (3 + i % 4) - this.camera * 0.2) % (W + 12) + W + 12) % (W + 12);
                const y = 92 + ((i * 67 + this.time * (5 + i % 5)) % 328);
                const radius = 1 + (i % 3) * 0.45;
                c.globalAlpha = 0.18 + (Math.sin(this.time * 2 + i) + 1) * 0.16;
                c.fillStyle = i % 4 ? '#fff1cb' : '#c8eff0';
                c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1;
        } else {
            for (let i = 0; i < 28; i++) {
                const x = ((i * 47 + this.time * (9 + i % 4) - this.camera * 0.16) % (W + 12) + W + 12) % (W + 12);
                const y = 70 + ((i * 61 + this.time * (15 + i % 5)) % 360);
                c.globalAlpha = 0.28 + (i % 4) * 0.08;
                c.strokeStyle = i % 5 === 0 ? '#ffd59b' : '#d9edff'; c.lineWidth = i % 5 === 0 ? 2 : 1;
                c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y + 6 + i % 4); c.stroke();
            }
            c.globalAlpha = 1;
        }
    }
    drawPickup(item) {
        if (item.got) return;
        const c = this.ctx, x = item.x - this.camera, y = item.y + Math.sin(this.time * 3 + item.bob) * 8;
        c.save(); c.translate(x, y); c.rotate(this.time * 1.4);
        c.shadowColor = '#fff0a8'; c.shadowBlur = 18;
        this.polygon([[0,-15],[11,-4],[8,12],[0,17],[-8,12],[-11,-4]], '#ffe88b', '#fff8d2');
        c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.72)';
        c.beginPath(); c.moveTo(-2,-9); c.lineTo(3,-5); c.lineTo(0,7); c.lineTo(-4,1); c.fill();
        c.restore();
    }
    drawProjectile(orb) {
        const c = this.ctx, x = orb.x - this.camera, y = orb.y;
        if (x < -40 || x > W + 40) return;
        c.save(); c.translate(x, y);
        c.shadowColor = orb.color; c.shadowBlur = 20;
        if (orb.type === 'wave') {
            c.strokeStyle = orb.color; c.lineWidth = 8;
            c.beginPath(); c.ellipse(0, 0, 24, 15 + Math.sin(this.time * 17) * 3, 0, Math.PI, Math.PI * 2); c.stroke();
            c.fillStyle = 'rgba(125,232,255,0.42)';
            c.beginPath(); c.ellipse(0, 0, 15, 8, 0, Math.PI, Math.PI * 2); c.fill();
        } else {
            const orbGlow = c.createRadialGradient(-4, -5, 1, 0, 0, orb.radius * 1.8);
            orbGlow.addColorStop(0, '#ffffff'); orbGlow.addColorStop(0.35, orb.color); orbGlow.addColorStop(1, 'rgba(117,151,178,0)');
            c.fillStyle = orbGlow; c.beginPath(); c.arc(0, 0, orb.radius * 1.8, 0, Math.PI * 2); c.fill();
            c.strokeStyle = 'rgba(255,255,255,0.84)'; c.lineWidth = 2;
            c.beginPath(); c.arc(0, 0, orb.radius * (0.8 + Math.sin(this.time * 13) * 0.08), 0, Math.PI * 2); c.stroke();
        }
        c.restore();
    }
    drawEnemy(enemy) {
        if (!enemy.alive) return;
        const c = this.ctx, x = enemy.x - this.camera;
        if (x < -100 || x > W + 100) return;
        const hover = enemy.type === 'bat' ? Math.sin(enemy.t * 5) * 14 : 0;
        const y = enemy.type === 'bat' ? 362 + hover : 414;
        c.save(); c.translate(x, y); if (enemy.hit > 0) c.globalAlpha = 0.48;
        if (enemy.boss) {
            const pulse = 0.8 + Math.sin(enemy.t * 4) * 0.12;
            const colors = enemy.type === 'bramblebyte'
                ? ['#4f9a62', '#b5e78d', '#efffbd']
                : enemy.type === 'echo-sentinel'
                    ? ['#bd9363', '#f3d9a1', '#fff1c4']
                    : ['#626fc4', '#b9c9ff', '#e3fbff'];
            c.fillStyle = 'rgba(20,29,44,0.28)';
            c.beginPath(); c.ellipse(0, 7, 62, 12, 0, 0, Math.PI * 2); c.fill();
            if (enemy.phase === 'tell') {
                c.strokeStyle = enemy.type === 'bramblebyte' ? '#c5ff8b' : '#9af7ff';
                c.lineWidth = 5;
                c.globalAlpha = 0.5 + Math.sin(enemy.t * 17) * 0.25;
                c.beginPath(); c.ellipse(0, 5, 76 + Math.sin(enemy.t * 10) * 5, 18, 0, 0, Math.PI * 2); c.stroke();
                c.globalAlpha = enemy.hit > 0 ? 0.48 : 1;
            }
            if (enemy.vulnerable) {
                c.strokeStyle = '#fff2a1'; c.lineWidth = 5;
                c.beginPath(); c.ellipse(0, -49, 64 * pulse, 83 * pulse, 0, 0, Math.PI * 2); c.stroke();
            }
            if (enemy.type === 'bramblebyte') {
                c.fillStyle = '#385c45'; c.strokeStyle = '#233d32'; c.lineWidth = 4;
                c.beginPath(); c.ellipse(0, -34, 52, 50, 0, 0, Math.PI * 2); c.fill(); c.stroke();
                c.fillStyle = colors[0]; c.beginPath(); c.ellipse(0, -49, 45, 28, 0, 0, Math.PI * 2); c.fill(); c.stroke();
                for (let i = 0; i < 7; i++) {
                    const sx = -42 + i * 14;
                    this.polygon([[sx, -61], [sx + 8, -84 - Math.sin(enemy.t * 3 + i) * 4], [sx + 15, -59]], i % 2 ? '#a7e47c' : '#6fbf69');
                }
                c.fillStyle = '#e9ffd0'; c.beginPath(); c.arc(-14, -42, 8, 0, Math.PI * 2); c.arc(14, -42, 8, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#243c33'; c.beginPath(); c.arc(-13, -42, 3.2, 0, Math.PI * 2); c.arc(15, -42, 3.2, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#e9ffd0'; c.beginPath(); c.ellipse(0, -26, 7, 4, 0, 0, Math.PI * 2); c.fill();
                c.strokeStyle = '#e2f5bf'; c.lineWidth = 4;
                c.beginPath(); c.moveTo(-44, -15); c.lineTo(-56, -3); c.moveTo(44, -15); c.lineTo(56, -3); c.stroke();
                c.fillStyle = '#78f0e2'; c.beginPath(); c.arc(0, -15, 8 + Math.sin(enemy.t * 5) * 1.5, 0, Math.PI * 2); c.fill();
            } else if (enemy.type === 'echo-sentinel') {
                c.fillStyle = '#a1815d'; c.strokeStyle = '#4d493f'; c.lineWidth = 5;
                c.beginPath(); c.moveTo(-32, -75); c.lineTo(-52, -112); c.lineTo(-8, -94); c.lineTo(0, -117);
                c.lineTo(9, -94); c.lineTo(52, -112); c.lineTo(32, -75); c.lineTo(45, -27); c.lineTo(0, 2); c.lineTo(-45, -27); c.closePath();
                c.fill(); c.stroke();
                c.fillStyle = colors[1]; c.beginPath(); c.ellipse(0, -53, 35, 38, 0, 0, Math.PI * 2); c.fill(); c.stroke();
                c.fillStyle = '#304e60'; c.beginPath(); c.ellipse(-13, -58, 7, 10, 0, 0, Math.PI * 2); c.ellipse(13, -58, 7, 10, 0, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#bffff2'; c.beginPath(); c.arc(-13, -58, 3, 0, Math.PI * 2); c.arc(13, -58, 3, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#7ce4d8'; c.beginPath(); c.moveTo(0, -40); c.lineTo(11, -25); c.lineTo(0, -18); c.lineTo(-11, -25); c.closePath(); c.fill();
                c.strokeStyle = '#f6e5bb'; c.lineWidth = 6;
                c.beginPath(); c.moveTo(-31, -42); c.lineTo(-63, -23); c.lineTo(-56, 1); c.moveTo(31, -42); c.lineTo(63, -23); c.lineTo(56, 1); c.stroke();
                c.fillStyle = '#69dce1'; c.beginPath(); c.arc(0, -92, 7 * pulse, 0, Math.PI * 2); c.fill();
            } else {
                c.strokeStyle = 'rgba(125,232,255,0.65)'; c.lineWidth = 5;
                c.beginPath(); c.ellipse(0, -58, 68 * pulse, 88, enemy.t * 0.2, 0, Math.PI * 2); c.stroke();
                c.fillStyle = '#39447f'; c.strokeStyle = '#20294d'; c.lineWidth = 5;
                c.beginPath(); c.moveTo(-39, -15); c.lineTo(-53, -74); c.lineTo(-31, -111); c.lineTo(0, -124);
                c.lineTo(31, -111); c.lineTo(53, -74); c.lineTo(39, -15); c.lineTo(0, 4); c.closePath();
                c.fill(); c.stroke();
                c.fillStyle = colors[1]; c.beginPath(); c.ellipse(0, -66, 35, 38, 0, 0, Math.PI * 2); c.fill(); c.stroke();
                c.fillStyle = '#27304f'; c.beginPath(); c.arc(-13, -70, 8, 0, Math.PI * 2); c.arc(13, -70, 8, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#bfffff'; c.beginPath(); c.arc(-13, -70, 3, 0, Math.PI * 2); c.arc(13, -70, 3, 0, Math.PI * 2); c.fill();
                c.strokeStyle = '#c9fbff'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, -47); c.quadraticCurveTo(0, -35, 18, -47); c.stroke();
                c.fillStyle = '#82eaff'; c.beginPath(); c.arc(0, -22, 8 + Math.sin(enemy.t * 6) * 2, 0, Math.PI * 2); c.fill();
            }
            c.fillStyle = '#18243b';
            c.beginPath(); c.roundRect(-48, -142, 96, 7, 3); c.fill();
            c.fillStyle = colors[2];
            c.beginPath(); c.roundRect(-48, -142, 96 * (enemy.hp / enemy.max), 7, 3); c.fill();
            c.textAlign = 'center'; c.font = 'bold 13px system-ui'; c.fillStyle = '#fff';
            c.fillText(enemy.name, 0, -155);
            if (enemy.phase === 'tell') {
                c.font = 'bold 24px system-ui'; c.fillStyle = '#fff7b2'; c.fillText('!', 0, -169);
            }
            c.restore();
            return;
        }
        if (enemy.type === 'bat') {
            const flap = Math.sin(enemy.t * 12) * 0.34;
            c.fillStyle = '#514b75'; c.beginPath(); c.ellipse(-22, -4, 24, 11, -0.5 - flap, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.ellipse(22, -4, 24, 11, 0.5 + flap, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#805c87'; c.beginPath(); c.ellipse(0, 0, 19, 21, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ffd9a8'; c.beginPath(); c.arc(-6, -2, 3.2, 0, Math.PI*2); c.arc(6, -2, 3.2, 0, Math.PI*2); c.fill();
            c.fillStyle = '#352b4d'; c.beginPath(); c.arc(-6, -2, 1.2, 0, Math.PI*2); c.arc(6, -2, 1.2, 0, Math.PI*2); c.fill();
            c.fillStyle = '#f6d5bd'; c.beginPath(); c.arc(0, 7, 2.4, 0, Math.PI * 2); c.fill();
        } else {
            c.fillStyle = enemy.type === 'demon' ? '#66548e' : '#69a887';
            const bounce = Math.abs(Math.sin(enemy.t * 3.4)) * (enemy.type === 'demon' ? 2.8 : 1.8);
            c.beginPath(); c.ellipse(0, bounce, enemy.type === 'demon' ? 36 : 24, (enemy.type === 'demon' ? 39 : 27) - bounce * 0.35, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = enemy.type === 'demon' ? '#de9c64' : '#8fc39b';
            c.beginPath(); c.ellipse(0, -13, enemy.type === 'demon' ? 26 : 20, 18, 0, 0, Math.PI * 2); c.fill();
            const blink = Math.sin(enemy.t * 1.7 + 1.2) > 0.985;
            c.fillStyle = '#ffe8a3'; c.beginPath();
            if (blink) { c.ellipse(-7, -14, 4, 1.2, 0, 0, Math.PI * 2); c.ellipse(7, -14, 4, 1.2, 0, 0, Math.PI * 2); }
            else { c.arc(-7, -14, 4, 0, Math.PI * 2); c.arc(7, -14, 4, 0, Math.PI * 2); }
            c.fill();
            if (!blink) {
                c.fillStyle = '#4d3448'; c.beginPath(); c.arc(-7, -14, 1.6, 0, Math.PI * 2); c.arc(7, -14, 1.6, 0, Math.PI * 2); c.fill();
            }
            c.strokeStyle = '#503e50'; c.lineWidth = 1.7; c.beginPath(); c.arc(0, -2, enemy.type === 'demon' ? 5 : 3.5, 0.15, Math.PI - 0.15); c.stroke();
            if (enemy.type === 'demon') {
                const horn = Math.sin(enemy.t * 3) * 2;
                this.polygon([[-23,-24],[-31,-43-horn],[-12,-31]], '#d57a6e');
                this.polygon([[23,-24],[31,-43-horn],[12,-31]], '#d57a6e');
                c.fillStyle = '#ffda7e'; c.fillRect(-18, -52 - horn, 36, 4);
                c.fillStyle = 'rgba(255,126,150,0.35)'; c.beginPath(); c.ellipse(-27, -2, 5, 3, 0, 0, Math.PI * 2); c.ellipse(27, -2, 5, 3, 0, 0, Math.PI * 2); c.fill();
            }
        }
        for (let i = 0; i < enemy.max; i++) {
            c.fillStyle = i < enemy.hp ? '#ff8e9b' : 'rgba(36,30,50,0.5)';
            c.fillRect(-enemy.max * 5 + i * 11, -53, 8, 4);
        }
        c.restore();
    }
    drawIggy() {
        const c = this.ctx, p = this.player, x = p.x - this.camera, y = p.y;
        if (p.invuln > 0 && Math.floor(this.time * 16) % 2 === 0) return;
        const moving = !!(this.keys.arrowleft || this.keys.arrowright || this.keys.a || this.keys.d);
        const motionScale = this.reducedMotion ? 0.35 : 1;
        const stride = moving && p.grounded ? Math.sin(this.time * 20) * motionScale : 0;
        const leap = !p.grounded ? Math.sin(clamp(Math.abs(p.vy) / 480, 0, 1) * Math.PI) * 9 * motionScale : 0;
        const bob = p.grounded ? Math.abs(stride) * 2 : -7 - leap;
        const powered = p.overdriveTime > 0;
        const lean = p.attackKind === 'pounce' && p.pounce > 0 ? -0.2
            : p.attack > 0 ? 0.11 : moving ? 0.035 * Math.sin(this.time * 20) : 0;
        c.save(); c.translate(x, y + bob); c.scale(p.facing, 1); c.rotate(lean);
        c.fillStyle = 'rgba(27,41,42,0.27)'; c.beginPath();
        c.ellipse(0, 7, p.pounce > 0 ? 28 : 42, 8, 0, 0, Math.PI * 2); c.fill();
        if (powered) {
            c.save(); c.globalAlpha = 0.34 + Math.sin(this.time * 18) * 0.08;
            c.strokeStyle = '#ff7cff'; c.lineWidth = 8; c.shadowColor = '#7cefff'; c.shadowBlur = 25;
            c.beginPath(); c.ellipse(2, -43, 55, 55, 0, 0, Math.PI * 2); c.stroke(); c.restore();
        }
        if (moving || p.dash > 0 || p.pounce > 0) {
            c.save(); c.globalAlpha = p.dash > 0 ? 0.72 : 0.3; c.strokeStyle = '#67edff'; c.lineWidth = 3;
            for (let i = 0; i < (p.dash > 0 ? 5 : 3); i++) {
                const trail = i * 13 + (this.time * 10 % 8);
                c.beginPath(); c.moveTo(-35 - trail, -25 - (i % 2) * 9); c.lineTo(-56 - trail, -25 - (i % 2) * 9); c.stroke();
            }
            c.restore();
        }
        const legs = [-28, -8, 16, 34];
        legs.forEach((legX, index) => {
            const step = Math.sin(this.time * 20 + index * Math.PI) * (moving && p.grounded ? 8 : 1.5);
            const footY = p.pounce > 0 ? -18 + (index % 2) * 4 : -5 + step;
            c.strokeStyle = index > 1 ? '#f5f4f0' : '#171d29'; c.lineWidth = index > 1 ? 9 : 10; c.lineCap = 'round';
            c.beginPath(); c.moveTo(legX, -27); c.quadraticCurveTo(legX + step * 0.4, -15, legX + step, footY); c.stroke();
            c.fillStyle = '#f7f5ef'; c.beginPath(); c.ellipse(legX + step + 3, footY + 2, 7, 4.5, 0, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#72efff'; c.beginPath(); c.arc(legX + step + 5, footY + 2, 1.4, 0, Math.PI * 2); c.fill();
        });
        c.fillStyle = '#151a24'; c.strokeStyle = '#090d16'; c.lineWidth = 2.5;
        c.beginPath(); c.ellipse(-3, -36, 41, 22, -0.04, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#f5f4ef'; c.beginPath(); c.ellipse(23, -35, 18, 19, 0.18, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-12, -48, 18, 5, -0.18, 0, Math.PI * 2); c.fill();
        const tailWag = Math.sin(this.time * (moving ? 15 : 5)) * (moving ? 15 : 9) * motionScale;
        c.strokeStyle = '#151a24'; c.lineWidth = 7; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-38, -41); c.quadraticCurveTo(-57 + tailWag, -62, -53 + tailWag * 0.45, -42); c.stroke();
        c.strokeStyle = '#ff5bd7'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-34, -39); c.lineTo(-50 + tailWag * 0.3, -43); c.stroke();
        c.strokeStyle = '#ff47d2'; c.lineWidth = 3.5; c.shadowColor = '#ff47d2'; c.shadowBlur = powered ? 19 : 9;
        c.beginPath(); c.moveTo(-28, -47); c.lineTo(-14, -54); c.lineTo(-3, -49); c.lineTo(4, -58); c.lineTo(19, -52); c.stroke();
        c.strokeStyle = '#56eafa'; c.lineWidth = 2.5; c.shadowColor = '#56eafa';
        c.beginPath(); c.moveTo(-30, -30); c.lineTo(-16, -25); c.lineTo(-5, -33); c.lineTo(4, -28); c.stroke();
        c.shadowBlur = 0;
        c.fillStyle = '#181e2a'; c.strokeStyle = '#080d18'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(26, -57, 28, 25, 0.06, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#f5f4ef'; c.beginPath();
        c.moveTo(22, -81); c.quadraticCurveTo(28, -84, 34, -79); c.lineTo(41, -52);
        c.quadraticCurveTo(36, -37, 28, -38); c.lineTo(22, -51); c.closePath(); c.fill();
        c.fillStyle = '#f8f6f1'; c.beginPath(); c.ellipse(45, -43, 18, 11, 0.08, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#151a24'; c.strokeStyle = '#080d18'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(7, -73); c.lineTo(5, -111); c.quadraticCurveTo(25, -105, 29, -79); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(39, -78); c.lineTo(53, -112); c.quadraticCurveTo(69, -93, 62, -66); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#b84b72';
        c.beginPath(); c.moveTo(12, -80); c.lineTo(10, -102); c.quadraticCurveTo(20, -95, 23, -79); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(47, -80); c.lineTo(54, -102); c.quadraticCurveTo(61, -88, 57, -73); c.closePath(); c.fill();
        const blink = Math.sin(this.time * 1.6) > 0.992 && p.invuln <= 0;
        [[25, -59, 7], [47, -57, 6]].forEach((eye, index) => {
            c.fillStyle = '#f7f4ed'; c.beginPath(); c.arc(eye[0], eye[1], eye[2] + 1.5, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#151a24'; c.beginPath();
            if (blink) c.ellipse(eye[0], eye[1], eye[2] * 0.72, 1.5, 0, 0, Math.PI * 2);
            else c.arc(eye[0], eye[1], eye[2] * 0.76, 0, Math.PI * 2);
            c.fill();
            if (!blink) { c.fillStyle = '#fff'; c.beginPath(); c.arc(eye[0] - 1, eye[1] - 2, index ? 1.7 : 2.1, 0, Math.PI * 2); c.fill(); }
        });
        c.fillStyle = '#10141b'; c.beginPath(); c.ellipse(58, -45, 7, 5.2, -0.08, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(60, -47, 1.5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#75434c'; c.lineWidth = 1.8; c.beginPath();
        c.moveTo(48, -36); c.quadraticCurveTo(55, -29, 62, -35); c.stroke();
        if (p.attackKind === 'howl' && p.attack > 0) {
            c.fillStyle = '#f377a5'; c.beginPath(); c.ellipse(55, -32, 3.5, 6 + Math.sin(this.time * 30) * 1.5, 0, 0, Math.PI * 2); c.fill();
        }
        c.strokeStyle = '#087b91'; c.lineWidth = 10; c.beginPath(); c.arc(25, -38, 20, 0.12, 2.85); c.stroke();
        c.strokeStyle = '#47efff'; c.lineWidth = 4; c.beginPath(); c.arc(25, -38, 20, 0.12, 2.85); c.stroke();
        c.fillStyle = '#ff58d5'; c.shadowColor = '#ff58d5'; c.shadowBlur = 14;
        c.beginPath(); c.roundRect(35, -29, 10, 12, 4); c.fill();
        c.fillStyle = '#fff0ff'; c.beginPath(); c.arc(40, -24, 2, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
        if (p.attack > 0) {
            const progress = 1 - p.attack / p.attackDuration;
            c.save(); c.globalAlpha = 0.88 - progress * 0.38; c.shadowColor = ATTACKS[p.attackKind].color;
            c.shadowBlur = 17; c.strokeStyle = ATTACKS[p.attackKind].color;
            if (p.attackKind === 'claw') {
                c.lineWidth = 6;
                for (let i = 0; i < 3; i++) {
                    c.beginPath(); c.moveTo(43 + i * 6, -62 + i * 3); c.lineTo(65 + progress * 30 + i * 8, -42 + i * 11); c.stroke();
                }
            } else if (p.attackKind === 'howl') {
                c.lineWidth = 7;
                [0, 1].forEach((ring) => {
                    c.beginPath(); c.ellipse(18, -42, 38 + progress * 114 + ring * 22, 38 + progress * 65 + ring * 15, 0, -0.95, 0.95); c.stroke();
                });
            } else {
                c.lineWidth = p.attackKind === 'pounce' ? 8 : 6;
                c.beginPath(); c.arc(57, -47, 22 + progress * (p.attackKind === 'pounce' ? 32 : 46), -0.78, 0.78); c.stroke();
                if (p.attackKind === 'bark') {
                    c.beginPath(); c.arc(61, -47, 37 + progress * 57, -0.65, 0.65); c.stroke();
                    c.fillStyle = '#fff8d5'; c.beginPath(); c.arc(71 + progress * 27, -45, 3.5, 0, Math.PI * 2); c.fill();
                }
            }
            c.restore();
        }
        if (p.dash > 0) {
            c.strokeStyle = 'rgba(104,246,255,0.75)'; c.lineWidth = 3;
            for (let i = 0; i < 3; i++) {
                c.beginPath(); c.moveTo(-42 - i * 13, -25 - i * 5); c.lineTo(-70 - i * 13, -25 - i * 5); c.stroke();
            }
        }
        if (this.won) {
            const cheer = Math.sin(this.time * 5) * 3;
            c.strokeStyle = '#f2eee7'; c.lineWidth = 8; c.lineCap = 'round';
            c.beginPath(); c.moveTo(-17, -45); c.quadraticCurveTo(-35, -64 - cheer, -28, -78 - cheer); c.stroke();
            c.beginPath(); c.moveTo(10, -45); c.quadraticCurveTo(30, -67 + cheer, 26, -79 + cheer); c.stroke();
            c.fillStyle = '#fff2b1'; c.beginPath(); c.arc(28, -79 + cheer, 4, 0, Math.PI * 2); c.arc(-28, -78 - cheer, 4, 0, Math.PI * 2); c.fill();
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
    draw() {
        const c = this.ctx, chapter = CHAPTERS[Math.min(this.chapter, 2)];
        this.drawSky(chapter); this.drawForest(chapter); this.drawGround(chapter);
        this.drawSceneDetails(chapter);
        this.pickups.forEach((item) => this.drawPickup(item));
        this.projectiles.forEach((orb) => this.drawProjectile(orb));
        this.enemies.forEach((enemy) => this.drawEnemy(enemy));
        this.drawIggy(); this.drawParticles(); this.drawAtmosphere(chapter);
        c.fillStyle = 'rgba(16,26,43,0.84)'; c.fillRect(18, 16, 344, 78);
        c.strokeStyle = 'rgba(111,231,245,0.5)'; c.lineWidth = 1.5; c.strokeRect(18, 16, 344, 78);
        c.fillStyle = '#fff'; c.font = 'bold 17px system-ui'; c.fillText('LEGEND OF IGGY', 32, 41);
        c.fillStyle = '#73eaf2'; c.font = 'bold 10px system-ui'; c.fillText('CYBER TERRIER', 171, 40);
        c.fillStyle = '#d8f6e5'; c.font = '14px system-ui'; c.fillText((this.chapter + 1) + ' / ' + CHAPTERS.length + ' · ' + chapter.name, 32, 64);
        c.fillStyle = '#fff3a6'; c.font = 'bold 15px system-ui'; c.fillText('✦ ' + this.crystals, 276, 64);
        c.font = 'bold 16px system-ui'; c.fillStyle = '#ff8e9b';
        c.fillText('♥'.repeat(this.player.hp) + '♡'.repeat(this.player.maxHp - this.player.hp), 265, 41);
        c.fillStyle = 'rgba(5,12,25,0.72)'; c.fillRect(32, 77, 220, 8);
        c.fillStyle = this.player.overdrive >= 100 ? '#f27fff' : '#6af0ff';
        c.fillRect(32, 77, 220 * this.player.overdrive / 100, 8);
        c.strokeStyle = 'rgba(210,247,255,0.72)'; c.lineWidth = 1; c.strokeRect(32, 77, 220, 8);
        c.fillStyle = this.player.overdrive >= 100 ? '#ffd5ff' : '#c8f3fc';
        c.font = 'bold 9px system-ui'; c.fillText(this.player.overdrive >= 100 ? 'CYBER HOWL READY · B' : 'OVERDRIVE · ' + Math.floor(this.player.overdrive) + '%', 32, 73);
        const alive = this.enemies.filter((enemy) => enemy.alive).length;
        const boss = this.enemies.find((enemy) => enemy.boss && enemy.alive);
        c.fillStyle = 'rgba(16,26,43,0.84)'; c.fillRect(W - 274, 18, 256, 66);
        c.fillStyle = '#e6f4ff'; c.font = 'bold 13px system-ui'; c.textAlign = 'right';
        c.fillText(boss ? (boss.vulnerable ? boss.name + ' · CORE EXPOSED!' : boss.name + ' · ' + boss.phase.toUpperCase()) : alive ? 'Clear the trail of shadow sprites' : 'The sky gate is open →', W - 30, 39);
        c.fillStyle = '#a4d0df'; c.font = '12px system-ui'; c.fillText('Bark · Claws · Pounce · Howl', W - 30, 60); c.textAlign = 'left';
        const progress = clamp(this.player.x / (this.worldWidth - 40), 0, 1);
        c.fillStyle = 'rgba(21,27,42,0.66)'; c.fillRect(18, H - 25, W - 36, 8);
        c.fillStyle = '#a7f5e5'; c.fillRect(18, H - 25, (W - 36) * progress, 8);
        if (this.transition > 0) {
            const nextChapter = CHAPTERS[Math.min(this.chapter + 1, CHAPTERS.length - 1)];
            c.fillStyle = 'rgba(17,25,48,' + clamp(1 - this.transition / 0.75, 0, 1) + ')'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center'; c.fillStyle = '#efffff'; c.font = 'bold 30px system-ui';
            c.fillText(nextChapter.name, W / 2, H / 2);
            c.font = '16px system-ui'; c.fillStyle = '#a8e8f4'; c.fillText('A new signal is calling…', W / 2, H / 2 + 28); c.textAlign = 'left';
        } else if (this.transition < 0) {
            c.fillStyle = 'rgba(24,33,57,' + clamp(-this.transition / 0.75, 0, 1) + ')'; c.fillRect(0, 0, W, H);
        }
        if (this.paused) {
            c.fillStyle = 'rgba(22,30,49,0.76)'; c.fillRect(0, 0, W, H);
            c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 38px system-ui'; c.fillText('PAUSED', W / 2, H / 2);
            c.font = '18px system-ui'; c.fillText('Press Escape to continue', W / 2, H / 2 + 34); c.textAlign = 'left';
        }
        if (this.won) {
            c.fillStyle = 'rgba(22,30,49,0.72)'; c.fillRect(0, 0, W, H);
            c.textAlign = 'center'; c.shadowColor = '#ffe28b'; c.shadowBlur = 25;
            c.fillStyle = '#fff2b1'; c.font = 'bold 42px system-ui'; c.fillText('THE KEEP IS SAFE!', W / 2, H / 2 - 46);
            c.shadowBlur = 0; c.fillStyle = '#fff'; c.font = '20px system-ui';
            c.fillText('Iggy found ' + this.crystals + ' moon crystals. What a brave pup!', W / 2, H / 2 - 4);
            c.fillText('Your adventure is saved on this device.', W / 2, H / 2 + 30);
            for (let i = 0; i < 9; i++) {
                const angle = i * Math.PI * 2 / 9 + this.time * 0.32;
                const radius = 85 + Math.sin(this.time * 2 + i) * 8;
                const sx = W / 2 + Math.cos(angle) * radius, sy = H / 2 - 42 + Math.sin(angle) * radius * 0.55;
                c.globalAlpha = 0.55 + (Math.sin(this.time * 3 + i) + 1) * 0.2;
                c.fillStyle = i % 2 ? '#a5ffff' : '#ffe28b'; c.beginPath(); c.arc(sx, sy, 2.5 + (i % 3), 0, Math.PI * 2); c.fill();
            }
            c.globalAlpha = 1; c.textAlign = 'left';
        }
        this.status.textContent = this.won ? 'Adventure complete'
            : boss ? chapter.name + ' · ' + boss.name + ' · ' + boss.hp + ' / ' + boss.max + ' core'
                : chapter.name + ' · ' + alive + ' foes remaining';
        const dashButton = this.controls.querySelector('[data-action="dash"]');
        dashButton.disabled = this.player.dashCooldown > 0;
        dashButton.textContent = this.player.dashCooldown > 0
            ? 'Dash · ' + this.player.dashCooldown.toFixed(1) + 's'
            : 'Dash';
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
    const title = document.createElement('div');     title.innerHTML = '<strong>Moonpetal Quest</strong><span>Guide Iggy, the cyber Boston terrier, through three boss stages</span>';
    const status = document.createElement('span'); status.className = 'pc-adventure-status'; status.setAttribute('aria-live', 'polite');
    header.append(title, status);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Side-scrolling cyber-fantasy beat-em-up. Move with A and D, jump with space, bark with X, claw with Z, pounce with V, charge a Cyber Howl with B, and dash with C or Shift.');
    const controls = document.createElement('div'); controls.className = 'pc-adventure-controls';
    controls.innerHTML = '<button type="button" data-move="-1" aria-label="Move left">←</button><button type="button" data-action="jump">Jump</button><button type="button" data-action="attack">Bark · X</button><button type="button" data-action="claw">Claws · Z</button><button type="button" data-action="pounce">Pounce · V</button><button type="button" data-action="howl" disabled>Howl · 0%</button><button type="button" data-action="dash">Dash</button><button type="button" data-move="1" aria-label="Move right">→</button><button type="button" data-action="music" aria-label="Toggle original fantasy choir score" aria-pressed="true">♫ Score on</button>';
    const help = document.createElement('p'); help.className = 'pc-adventure-help';
    help.textContent = 'Fight through each side-scrolling stage: Bark X, Claw combo Z, Pounce V, Dash C/Shift. Hits and moon crystals charge Cyber Howl B; watch boss tells and strike exposed cores. Progress saves on this device.';
    panel.append(header, canvas, controls, help);
    const engine = new Adventure(canvas, status, controls);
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
    musicStyle: 'original-fantasy-choir-synth',
    saveKey: SAVE_KEY
};
})();
