/* ============================================================
   CyberCritters - LUXURY ARCADE LOUNGE

   The lounge features from the Luxury Arcade Lounge demo, built on top of
   the systems this site already has rather than beside them.

   The room's floor is genuinely full - the furniture sits at 0.11-0.18m
   gaps and fitCameraToRoom() only eases back for objects on the protected
   list, which is closed. So anything that cannot be a safely-framed physical
   prop is built here as a real interactive panel in the existing Y2K window
   manager, and the 3D side is limited to compact or wall-mounted pieces and
   to new interactions on furniture that is already in the room.

   Everything here REUSES:
     - the window manager        openWindow / closeWindow / bringToFront / startDrag
     - the arcade                window.openCyberArcadeGame, window.CyberArcade
     - the 3D attractions        window.openAttraction3D  (pool, hoops, darts)
     - the pets                  window.playCritterAction, window.setCritter3D
     - the lighting rig          window.setCrib3DRGB / setCrib3DFloorGlow / setCrib3DTheme
     - the economy               claimOnce()  (one-time payouts, already protected)
     - the save                  saveCribProgress()

   It creates no second renderer, no second state machine, no second
   operating system and no second economy.
   ============================================================ */
(function () {
'use strict';

/* ---------- safe access to the site's own functions ------------------
   lounge.js loads after crib.js but before crib3d.js finishes booting, so
   every call out is guarded. A missing host function degrades to a no-op
   instead of throwing into the page. */
const host = {
    sfx(n)        { if (typeof window.playSfx === 'function') window.playSfx(n); },
    say(t)        { if (typeof window.cribFeedback === 'function') window.cribFeedback(t); },
    toast(t)      {
        if (typeof window.showToast === 'function') window.showToast(t);
        else if (typeof window.cribFeedback === 'function') window.cribFeedback(t);
    },
    save()        { if (typeof window.saveCribProgress === 'function') window.saveCribProgress(); },
    stats()       { if (typeof window.updateStatsUI === 'function') window.updateStatsUI(); },
    front(id)     { if (typeof window.bringToFront === 'function') window.bringToFront(id); },
    open(id)      { if (typeof window.openWindow === 'function') window.openWindow(id); },
    close(id)     { if (typeof window.closeWindow === 'function') window.closeWindow(id); },
    drag(e, id)   { if (typeof window.startDrag === 'function') window.startDrag(e, id); },
    /* The one-time payout the site already uses. Never pays twice for the
       same id, so none of the lounge features can be farmed for BITZ. */
    claim(id, amt) {
        if (typeof window.claimOnce === 'function') return window.claimOnce(id, amt);
        return 0;
    },
    state() { return window.state || null; }
};

const $ = (sel, root) => (root || document).querySelector(sel);
const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;      // textContent, never innerHTML, for values
    return n;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- shared window shell --------------------------------------
   Builds a window with the same markup, classes and drag/close wiring as
   the hand-written ones in index.html, so the lounge panels look and
   behave exactly like the rest of the desktop. */
function makeWindow(id, icon, title, posCls) {
    let win = document.getElementById(id);
    if (win) return win;
    win = el('div', 'y2k-window hidden fixed ' + (posCls ||
          'top-16 left-1/2 -translate-x-1/2 w-[94vw] sm:w-[520px]') + ' rounded-md z-30');
    win.id = id;
    win.addEventListener('mousedown', () => host.front(id));

    const bar = el('div', 'y2k-titlebar');
    bar.addEventListener('mousedown', (e) => host.drag(e, id));
    bar.addEventListener('touchstart', (e) => host.drag(e, id), { passive: true });
    const left = el('div', 'flex items-center gap-2');
    left.appendChild(el('span', null, icon));
    left.appendChild(el('span', 'font-pixel text-[10px] text-white', title));
    const x = el('button', 'bg-[#ff0055] text-white font-pixel text-[10px] px-2 py-0.5 border border-white rounded', 'X');
    x.addEventListener('click', () => host.close(id));
    bar.appendChild(left); bar.appendChild(x);

    const body = el('div', 'p-3 sm:p-4 space-y-3 max-h-[78vh] overflow-y-auto');
    body.setAttribute('data-body', '');
    win.appendChild(bar); win.appendChild(body);
    document.body.appendChild(win);
    return win;
}
const bodyOf = (win) => win.querySelector('[data-body]');

/* A labelled note that this panel is a simulated readout, not a measurement
   of anything real. Used wherever the demo showed "live" telemetry. */
function simNote(text) {
    const n = el('p', 'font-silk text-[9px] text-[#7a8ba3] leading-snug', text);
    return n;
}

function btn(label, cls) {
    return el('button',
        'font-pixel text-[9px] px-2 py-1 border rounded transition-colors ' +
        (cls || 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black'),
        label);
}

/* Section heading inside a panel. */
function head(text, colour) {
    return el('h4', 'font-pixel text-[10px] ' + (colour || 'text-[#00f3ff]'), text);
}

/* =====================================================================
   1. CYBER GP - RACING SIMULATOR COCKPIT

   The driver station that fronts the rig's race. Ignition calls
   openCyberArcadeGame('racer'), which is the original pseudo-3D arcade
   racer in arcade.js. There is still exactly one racing engine on the site
   and one race state machine; this panel does not simulate anything itself.

   The racer is registered hidden, so this button and the cockpit model are
   the only ways to reach it - it is not in the arcade menu.

   The dials here are a themed frame for the launch button and are labelled
   as such: they do not score anything and they pay nothing.
   ===================================================================== */
const CyberGP = {
    id: 'win-cybergp',
    cv: null, ctx: null, bgCv: null, rpmGrad: null, raf: null, t: 0, lastTs: 0, lastDrawTs: 0,
    dom: null, revTimer: 0,
    revving: false, boostArmed: true, drsOn: false, tcOn: true,
    driveMode: 'RACE', // ECO | SPORT | RACE | OVERDRIVE
    steerTarget: 0, steerCur: 0,
    build() {
        const win = makeWindow(this.id, '🏎️', 'CYBER_GP_COCKPIT.EXE // TELEMETRY & IGNITION',
                               'top-8 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[680px] max-w-[96vw]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        // Top F1 / Cyberpunk Driver Station Banner + Shift-Light LED Strip!
        const topHead = el('div', 'flex items-center justify-between gap-2');
        topHead.appendChild(head('🏎️ CYBER GP // F1 TELEMETRY COCKPIT', 'text-[#ff5fa2]'));
        const modePill = el('span', 'font-pixel text-[7px] px-2 py-0.5 rounded border border-[#00f3ff] bg-[#071a2d] text-[#7df9ff]', 'MODE: RACE');
        modePill.id = 'gpModeBadge';
        topHead.appendChild(modePill);
        b.appendChild(topHead);

        // Live 15-LED Formula Shift Light Bar
        const ledBar = el('div', 'grid grid-cols-15 gap-1 bg-[#040710] border border-slate-700 rounded-md px-2 py-1.5');
        ledBar.style.display = 'grid';
        ledBar.style.gridTemplateColumns = 'repeat(15, 1fr)';
        ledBar.id = 'gpShiftLeds';
        for (let i = 0; i < 15; i++) {
            const led = el('span', 'h-2 rounded-full transition-opacity duration-75');
            const col = i < 5 ? '#39ff14' : (i < 10 ? '#facc15' : '#ff2e63');
            led.style.cssText = 'background:' + col + ';box-shadow:0 0 8px ' + col + ';opacity:0.18;';
            ledBar.appendChild(led);
        }
        b.appendChild(ledBar);

        // Main Interactive Cockpit Cluster Canvas (Live Radial Tachometer, Gear/MPH HUD, Steering Yoke, G-Force Radar, Tire Temps!)
        const clusterWrap = el('div', 'bg-[#03060f] border-2 border-[#ff5fa2] rounded-lg p-1.5 shadow-[0_0_22px_rgba(255,95,162,0.28)]');
        const cv = document.createElement('canvas');
        cv.width = 620; cv.height = 236;
        cv.className = 'w-full h-auto block rounded';
        clusterWrap.appendChild(cv);
        b.appendChild(clusterWrap);
        this.cv = cv;
        this.ctx = cv.getContext('2d');

        // Pedal & Telemetry Bars (preserves gpRev, gpThr, gpBrk IDs!)
        const barsRow = el('div', 'grid grid-cols-3 gap-2 bg-[#060c1a] border border-slate-700/90 rounded-lg p-2');
        const mkBar = (label, colour, id, unit) => {
            const cell = el('div', 'space-y-1');
            const top = el('div', 'flex justify-between items-center');
            top.appendChild(el('span', 'font-pixel text-[6px] text-[#9fc4dd]', label));
            const val = el('span', 'font-mono text-[10px] font-bold', '0' + (unit || ''));
            val.style.color = colour; val.id = id + 'Val';
            top.appendChild(val);
            const track = el('div', 'w-full h-2 bg-[#0c1628] border border-[#243b55] rounded-sm overflow-hidden');
            const fill = el('div', 'h-full'); fill.id = id;
            fill.style.cssText = 'width:0%;background:' + colour + ';box-shadow:0 0 6px ' + colour + ';';
            track.appendChild(fill);
            cell.appendChild(top); cell.appendChild(track);
            return cell;
        };
        barsRow.appendChild(mkBar('ENGINE RPM', '#ff5fa2', 'gpRev', ''));
        barsRow.appendChild(mkBar('THROTTLE',   '#39ff14', 'gpThr', '%'));
        barsRow.appendChild(mkBar('BRAKE',      '#00f3ff', 'gpBrk', '%'));
        b.appendChild(barsRow);

        // Interactive Cockpit Switchboard (Drive Mode Selector + DRS / ERS / TC Toggles + Wheel Test)
        const swGrid = el('div', 'grid grid-cols-2 sm:grid-cols-4 gap-1.5');
        const modes = ['ECO', 'SPORT', 'RACE', 'OVERDRIVE'];
        const modeBtn = btn('⚙️ MODE: RACE', 'border-[#00f3ff] text-[#7df9ff] hover:bg-[#00f3ff] hover:text-black text-[7px]');
        modeBtn.addEventListener('click', () => {
            this.driveMode = modes[(modes.indexOf(this.driveMode) + 1) % modes.length];
            modeBtn.textContent = '⚙️ MODE: ' + this.driveMode;
            const mb = document.getElementById('gpModeBadge');
            if (mb) mb.textContent = 'MODE: ' + this.driveMode;
            host.sfx('click');
        });
        const drsBtn = btn('🪽 DRS: CLOSED', 'border-[#facc15] text-[#fde047] hover:bg-[#facc15] hover:text-black text-[7px]');
        drsBtn.addEventListener('click', () => {
            this.drsOn = !this.drsOn;
            drsBtn.textContent = this.drsOn ? '🪽 DRS: OPEN!' : '🪽 DRS: CLOSED';
            host.sfx('blip');
        });
        const ersBtn = btn('⚡ ERS: ARMED', 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black text-[7px]');
        ersBtn.addEventListener('click', () => {
            this.boostArmed = !this.boostArmed;
            ersBtn.textContent = this.boostArmed ? '⚡ ERS: ARMED' : '⚡ ERS: HARVEST';
            host.sfx('blip');
        });
        const warm = btn('🔥 REV ENGINE', 'border-[#ff9f1c] text-[#ffb84d] hover:bg-[#ff9f1c] hover:text-black text-[7px]');
        warm.addEventListener('click', () => this.rev());
        swGrid.appendChild(modeBtn); swGrid.appendChild(drsBtn); swGrid.appendChild(ersBtn); swGrid.appendChild(warm);
        b.appendChild(swGrid);

        // Big Illuminated IGNITION Launch Bar + Best Score Strip
        const launchRow = el('div', 'flex flex-col sm:flex-row gap-2 items-stretch sm:items-center');
        const ignite = btn('▶ IGNITION // LAUNCH CYBER RACER',
            'flex-1 border-2 border-[#ff38c4] bg-gradient-to-r from-[#5a0b3e] via-[#8f0b5c] to-[#5a0b3e] text-white hover:brightness-125 py-2.5 text-[9px] sm:text-[10px] font-bold shadow-[0_0_20px_rgba(255,0,160,0.45)]');
        ignite.addEventListener('click', () => this.launch());
        launchRow.appendChild(ignite);
        b.appendChild(launchRow);

        const best = el('p', 'font-pixel text-[8px] sm:text-[9px] text-[#ffe14d] text-center bg-black/60 border border-amber-500/35 rounded py-1 px-2');
        best.id = 'gpBestLine';
        b.appendChild(best);

        b.appendChild(simNote(
            'These dials are simulated: they are generated in this panel and are ' +
            'not telemetry from the race. IGNITION drops you straight into CYBER RACER — the ' +
            'arcade run down the projected road, dodging traffic for boosts and overtakes. ' +
            'It keeps the same high-score entry, so your old best still shows.'));
        return win;
    },
    open() {
        this.build();
        host.open(this.id);
        this.refreshBest();
        this.loop();
    },
    refreshBest() {
        const line = document.getElementById('gpBestLine');
        if (!line) return;
        let best = 0;
        try { best = window.CyberArcade.Store.high('racer') || 0; } catch (e) { best = 0; }
        line.textContent = best ? ('🏆 CIRCUIT BEST  ' + best + '  (from the cockpit)')
                                : '🏆 CIRCUIT BEST  --  hit IGNITION to set your first lap record';
    },
    initCache() {
        if (this.bgCv || !this.cv) return;
        const W = this.cv.width, H = this.cv.height;
        const bg = document.createElement('canvas');
        bg.width = W; bg.height = H;
        const c = bg.getContext('2d');
        c.fillStyle = '#03060f'; c.fillRect(0, 0, W, H);
        // Static carbon cockpit grid
        c.strokeStyle = 'rgba(0,243,255,0.06)'; c.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 24) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); }
        for (let gy = 0; gy < H; gy += 24) { c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }
        // Static tachometer housing & tick marks
        const tx = 122, ty = 124, tr = 88;
        const startA = Math.PI * 0.78, endA = Math.PI * 2.22, spanA = endA - startA;
        c.strokeStyle = '#142038'; c.lineWidth = 14; c.lineCap = 'round';
        c.beginPath(); c.arc(tx, ty, tr, startA, endA); c.stroke();
        for (let k = 0; k <= 9; k++) {
            const a = startA + (k / 9) * spanA;
            c.strokeStyle = k >= 7 ? '#ff2e63' : '#94a3b8'; c.lineWidth = 2;
            c.beginPath();
            c.moveTo(tx + Math.cos(a) * (tr - 16), ty + Math.sin(a) * (tr - 16));
            c.lineTo(tx + Math.cos(a) * (tr - 8),  ty + Math.sin(a) * (tr - 8));
            c.stroke();
            c.fillStyle = k >= 7 ? '#ff6b8b' : '#cbd5e1'; c.font = 'bold 10px monospace'; c.textAlign = 'center';
            c.fillText(String(k), tx + Math.cos(a) * (tr - 27), ty + Math.sin(a) * (tr - 27) + 4);
        }
        c.fillStyle = '#7df9ff'; c.font = 'bold 9px monospace';
        c.fillText('RPM ×1000', tx, ty + 62);
        // Static center speedo bezel
        const cx = 310;
        c.fillStyle = '#071224'; c.strokeStyle = '#00f3ff'; c.lineWidth = 2;
        c.beginPath(); c.rect(cx - 76, 14, 152, 46); c.fill(); c.stroke();
        c.fillStyle = '#94a3b8'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
        c.fillText('MPH', cx + 44, 45);
        // Static G-force radar rings & crosshairs
        const rx = 502, gy = 76, gr = 48;
        c.strokeStyle = 'rgba(0,243,255,0.35)'; c.lineWidth = 1.5;
        [gr, gr * 0.55].forEach(rad => { c.beginPath(); c.arc(rx, gy, rad, 0, Math.PI * 2); c.stroke(); });
        c.beginPath(); c.moveTo(rx - gr, gy); c.lineTo(rx + gr, gy); c.moveTo(rx, gy - gr); c.lineTo(rx, gy + gr); c.stroke();
        this.bgCv = bg;
        const rpmGrad = this.ctx.createLinearGradient(tx - tr, ty, tx + tr, ty);
        rpmGrad.addColorStop(0, '#00f3ff'); rpmGrad.addColorStop(0.55, '#39ff14');
        rpmGrad.addColorStop(0.82, '#facc15'); rpmGrad.addColorStop(1, '#ff2e63');
        this.rpmGrad = rpmGrad;
        const ledWrap = document.getElementById('gpShiftLeds');
        this.dom = {
            rev: document.getElementById('gpRev'), revVal: document.getElementById('gpRevVal'),
            thr: document.getElementById('gpThr'), thrVal: document.getElementById('gpThrVal'),
            brk: document.getElementById('gpBrk'), brkVal: document.getElementById('gpBrkVal'),
            leds: ledWrap ? Array.from(ledWrap.children) : [],
            lastLit: -1
        };
    },
    rev() {
        host.sfx('powerup');
        this.revving = true;
        if (this.revTimer) clearTimeout(this.revTimer);
        this.revTimer = setTimeout(() => { this.revving = false; this.revTimer = 0; }, 1900);
    },
    drawCluster(rev, thr, brk, steerDeg) {
        const c = this.ctx; if (!c) return;
        this.initCache();
        const H = this.cv.height;
        c.drawImage(this.bgCv, 0, 0);

        // --- LEFT DIAL: RADIAL TACHOMETER (zero shadowBlur — layered glow strokes!) ---
        const tx = 122, ty = 124, tr = 88;
        const startA = Math.PI * 0.78, endA = Math.PI * 2.22, spanA = endA - startA;
        c.strokeStyle = this.rpmGrad; c.lineWidth = 14; c.lineCap = 'round';
        c.beginPath(); c.arc(tx, ty, tr, startA, startA + spanA * rev); c.stroke();
        const nA = startA + spanA * rev;
        const nx = tx + Math.cos(nA) * (tr - 14), ny = ty + Math.sin(nA) * (tr - 14);
        c.strokeStyle = 'rgba(255,46,99,0.34)'; c.lineWidth = 8;
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(nx, ny); c.stroke();
        c.strokeStyle = '#ff2e63'; c.lineWidth = 3.2;
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(nx, ny); c.stroke();
        c.fillStyle = '#0f172a'; c.beginPath(); c.arc(tx, ty, 28, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#00f3ff'; c.lineWidth = 2; c.stroke();
        const gear = rev < 0.14 ? 'N' : String(Math.min(6, 1 + Math.floor(rev * 6)));
        c.fillStyle = '#fde047'; c.font = 'bold 26px monospace'; c.textAlign = 'center';
        c.fillText(gear, tx, ty + 9);

        // --- CENTER: DIGITAL SPEEDO + F1 STEERING YOKE (layered halo, zero shadowBlur!) ---
        const cx = 310, cy = 114;
        const mph = Math.round(rev * (this.driveMode === 'OVERDRIVE' ? 255 : (this.driveMode === 'RACE' ? 228 : 190)));
        c.fillStyle = '#00f3ff'; c.font = 'bold 28px monospace'; c.textAlign = 'center';
        c.fillText(String(mph).padStart(3, '0'), cx - 18, 47);

        c.save();
        c.translate(cx, cy + 36);
        c.rotate((steerDeg * Math.PI) / 180);
        c.lineJoin = 'round';
        c.strokeStyle = 'rgba(57,255,20,0.28)'; c.lineWidth = 15;
        c.beginPath(); c.rect(-64, -34, 128, 68); c.stroke();
        c.strokeStyle = '#39ff14'; c.lineWidth = 8.5;
        c.beginPath(); c.rect(-64, -34, 128, 68); c.stroke();
        c.fillStyle = '#0f172a'; c.fillRect(-44, -20, 88, 40);
        c.strokeStyle = '#ff00a0'; c.lineWidth = 2; c.strokeRect(-44, -20, 88, 40);
        [[-26, -6, '#00f3ff'], [-26, 8, '#facc15'], [26, -6, '#ff00a0'], [26, 8, '#39ff14']].forEach(([bx, by, bc]) => {
            c.fillStyle = bc; c.beginPath(); c.arc(bx, by, 4.5, 0, Math.PI * 2); c.fill();
        });
        c.fillStyle = '#e2f6ff'; c.font = 'bold 10px monospace'; c.textAlign = 'center';
        c.fillText('CYBER GP', 0, 4);
        c.restore();

        // DRS & ERS status badges at bottom center
        c.fillStyle = this.drsOn ? '#39ff14' : '#1e293b';
        c.fillRect(cx - 66, H - 24, 58, 16);
        c.fillStyle = this.drsOn ? '#020612' : '#64748b'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText('DRS ' + (this.drsOn ? 'OPEN' : 'OFF'), cx - 37, H - 13);
        c.fillStyle = this.boostArmed ? '#ff00a0' : '#1e293b';
        c.fillRect(cx + 8, H - 24, 58, 16);
        c.fillStyle = this.boostArmed ? '#ffffff' : '#64748b';
        c.fillText('ERS ' + (this.boostArmed ? 'HOT' : 'CHG'), cx + 37, H - 13);

        // --- RIGHT PANEL: LIVE G-FORCE DOT + 4-TIRE THERMAL MONITOR ---
        const rx = 502, gy = 76, gr = 48;
        const gxOff = (steerDeg / 36) * (gr * 0.72);
        const gyOff = (brk - thr) * (gr * 0.68);
        c.fillStyle = 'rgba(255,0,160,0.28)'; c.beginPath(); c.arc(rx + gxOff, gy + gyOff, 11, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ff00a0'; c.beginPath(); c.arc(rx + gxOff, gy + gyOff, 6.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#94a3b8'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
        c.fillText('G-FORCE ' + (Math.hypot(gxOff, gyOff) / gr * 2.4).toFixed(1) + 'G', rx, gy + gr + 14);

        const baseT = 76 + Math.round(rev * 28);
        [['FL', rx - 44, 162], ['FR', rx + 14, 162], ['RL', rx - 44, 194], ['RR', rx + 14, 194]].forEach(([lbl, tx2, ty2], idx) => {
            const tmp = baseT + (idx % 2 ? 2 : -1);
            const tc = tmp > 96 ? '#ff2e63' : (tmp > 86 ? '#facc15' : '#39ff14');
            c.fillStyle = '#091426'; c.strokeStyle = tc; c.lineWidth = 1.8;
            c.fillRect(tx2, ty2, 34, 24); c.strokeRect(tx2, ty2, 34, 24);
            c.fillStyle = tc; c.font = 'bold 9px monospace'; c.textAlign = 'center';
            c.fillText(lbl, tx2 + 17, ty2 + 10);
            c.fillStyle = '#e2f6ff'; c.font = 'bold 8px monospace';
            c.fillText(tmp + '°', tx2 + 17, ty2 + 20);
        });
    },
    loop() {
        if (this.raf) return;
        this.initCache();
        this.lastTs = performance.now();
        this.lastDrawTs = 0;
        const step = (ts) => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            this.raf = requestAnimationFrame(step);
            if (ts - this.lastDrawTs < 33) return; // smooth 30Hz cluster saves half the CPU/GPU budget
            const dt = Math.min(0.1, Math.max(0.016, (ts - this.lastTs) / 1000));
            this.lastTs = ts; this.lastDrawTs = ts;
            this.t += dt;
            const modeMul = this.driveMode === 'OVERDRIVE' ? 1.0 : (this.driveMode === 'RACE' ? 0.85 : (this.driveMode === 'SPORT' ? 0.68 : 0.45));
            const amp = this.revving ? 1.0 : (0.28 * modeMul + 0.14);
            const rev = Math.min(1, (0.48 + 0.50 * Math.sin(this.t * (this.revving ? 8.5 : 2.1))) * amp + (this.drsOn ? 0.10 : 0));
            const thr = Math.min(1, (0.50 + 0.50 * Math.sin(this.t * (this.revving ? 7.0 : 1.6) + 1.1)) * amp);
            const brk = Math.min(1, (0.50 + 0.50 * Math.sin(this.t * 1.3 + 2.2)) * amp * 0.45);
            const steerDeg = Math.sin(this.t * (this.revving ? 4.2 : 1.3)) * (this.revving ? 34 : 11);

            const d = this.dom;
            if (d) {
                if (d.rev) d.rev.style.width = Math.round(rev * 100) + '%';
                if (d.revVal) d.revVal.textContent = String(Math.round(rev * 9000));
                if (d.thr) d.thr.style.width = Math.round(thr * 100) + '%';
                if (d.thrVal) d.thrVal.textContent = Math.round(thr * 100) + '%';
                if (d.brk) d.brk.style.width = Math.round(brk * 100) + '%';
                if (d.brkVal) d.brkVal.textContent = Math.round(brk * 100) + '%';
                const litCount = Math.round(rev * 15);
                if (litCount !== d.lastLit) {
                    d.lastLit = litCount;
                    for (let i = 0; i < d.leds.length; i++) d.leds[i].style.opacity = i < litCount ? '1' : '0.16';
                }
            }
            this.drawCluster(rev, thr, brk, steerDeg);
        };
        this.raf = requestAnimationFrame(step);
    },
    launch() {
        host.sfx('powerup');
        if (typeof window.openCyberArcadeGame === 'function' && window.openCyberArcadeGame('racer')) {
            host.close(this.id);
            host.say('Cyber GP: green light, get on the throttle.');
            return true;
        }
        host.say('Cyber GP: the circuit is not available right now.');
        return false;
    }
};
window.openCyberGP = function () { CyberGP.open(); };

/* =====================================================================
   2. LUXURY SMART MINI-BAR

   An illuminated fridge, a dispenser, a real pouring animation and a glass
   that fills from the drink that was actually chosen.

   This is decorative hospitality, not commerce: the drinks are invented
   soft drinks, there is no purchasing, no checkout and no alcohol. It also
   cannot be farmed - the refreshment bonus is a one-time claimOnce payout
   and the pet pick-me-up is capped and rate limited, so clicking the bar
   repeatedly does nothing after the first serve.
   ===================================================================== */
const DRINKS = [
    { id: 'pawvolt',  name: 'PAW-VOLT ENERGY', colour: '#00f3ff', foam: '#cffafe', note: 'electric blue-razz // zero sugar // zero proof', boost: 8 },
    { id: 'bytefizz', name: 'BYTE-FIZZ LIME',  colour: '#39ff14', foam: '#dcfce7', note: 'cyber citrus-lime // zero proof',  boost: 7 },
    { id: 'iggyberry',name: 'IGGY-BERRY BLAST',colour: '#ff00a0', foam: '#fce7f3', note: 'neon wild-berry // zero proof',    boost: 8 },
    { id: 'critbrew', name: 'CRITTER-BREW',    colour: '#fff01f', foam: '#fef9c3', note: 'vanilla-ginger cola // zero proof',boost: 6 },
    { id: 'glitchgp', name: 'GLITCH GRAPE',    colour: '#a855f7', foam: '#f3e8ff', note: 'holographic grape // zero proof',  boost: 7 },
    { id: 'krnlcrm',  name: 'KERNEL CREAM',    colour: '#fb923c', foam: '#ffedd5', note: 'spiced amber cream // zero proof', boost: 6 }
];

const MiniBar = {
    id: 'win-minibar',
    sel: DRINKS[0], pouring: false, poured: false, lastServe: 0, served: 0,
    mixins: { ice: true, fizz: true, foam: true, citrus: false, straw: true },
    glassFill: null, stream: null, fridgeLamp: null, glassEl: null,
    iceLayer: null, bubbleLayer: null, citrusEl: null, strawEl: null,
    fillPctEl: null, servedEl: null, raf: null, t: 0,
    build() {
        const win = makeWindow(this.id, '🥤', 'CYBERCRITTERS_DRINKS.EXE',
                               'top-14 left-1/2 -translate-x-1/2 w-[95vw]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'y2k-body cc-bar-body';

        /* --- Header & Telemetry Pill ---------------------------------- */
        const hdr = el('div', 'cc-ui-hdr');
        const hLeft = el('div', '');
        hLeft.appendChild(el('div', 'cc-ui-eyebrow', 'LOUNGE HOSPITALITY · ZERO-PROOF FOUNTAIN'));
        hLeft.appendChild(el('div', 'cc-ui-title', 'CYBERCRITTERS SODA BAR & MIXER'));
        hdr.appendChild(hLeft);
        hdr.appendChild(el('span', 'cc-ui-pill is-cyan', '❄ 36°F CHILLED'));
        b.appendChild(hdr);

        /* --- Live Telemetry Strip ------------------------------------- */
        const telem = el('div', 'cc-bar-kpi-grid');
        const mkKpi = (lbl, val, cls, id) => {
            const k = el('div', 'cc-ui-kpi');
            k.appendChild(el('div', 'cc-ui-kpi-lbl', lbl));
            const v = el('div', 'cc-ui-kpi-val ' + cls, val);
            if (id) v.id = id;
            k.appendChild(v);
            return { k, v };
        };
        const kTemp = mkKpi('TEMP', '36°F', 'is-cyan');
        const kFill = mkKpi('FILL', '0%', 'is-lime', 'barFillPct');
        const kSrv  = mkKpi('SERVED', '0', 'is-amber', 'barServedCount');
        const kMode = mkKpi('PROOF', '0.0%', 'is-pink');
        this.fillPctEl = kFill.v; this.servedEl = kSrv.v;
        telem.appendChild(kTemp.k); telem.appendChild(kFill.k); telem.appendChild(kSrv.k); telem.appendChild(kMode.k);
        b.appendChild(telem);

        /* --- Illuminated CyberCritters Cooler Rack -------------------- */
        const fridge = el('div', 'cc-bar-cooler');
        const lamp = el('div', 'cc-bar-lamp');
        fridge.appendChild(lamp);
        this.fridgeLamp = lamp;

        const shelf = el('div', 'cc-bar-shelf');
        DRINKS.forEach((d) => {
            const slot = el('button', 'cc-bar-can-card');
            slot.type = 'button';
            slot.setAttribute('data-drink', d.id);
            const can = el('div', 'cc-bar-can');
            can.style.background = 'linear-gradient(160deg,#091224 0%,' + d.colour + '88 42%,' + d.colour + '33 70%,#07101d 100%)';
            can.style.borderColor = d.colour;
            can.style.boxShadow = '0 0 12px ' + d.colour + '44';
            can.textContent = '🐾';
            const lid = el('div', 'cc-bar-can-lid');
            can.appendChild(lid);
            const sheen = el('div', 'cc-bar-can-sheen');
            can.appendChild(sheen);
            slot.appendChild(can);
            slot.appendChild(el('span', 'cc-bar-can-name', d.name));
            const tag = el('span', 'cc-bar-can-tag', '+' + d.boost + ' EN');
            tag.style.color = d.colour;
            slot.appendChild(tag);
            slot.addEventListener('click', () => this.select(d.id));
            shelf.appendChild(slot);
        });
        fridge.appendChild(shelf);
        b.appendChild(fridge);

        /* --- Interactive Mix-In / Garnish Toggle Strip ---------------- */
        const mixRow = el('div', 'cc-bar-mixrow');
        mixRow.appendChild(el('span', 'cc-ui-sec-lbl', 'MIX-INS'));
        [
            ['ice',    '🧊 ICE'],
            ['fizz',   '🫧 FIZZ'],
            ['foam',   '☁️ FOAM'],
            ['citrus', '🍊 CITRUS'],
            ['straw',  '🥤 STRAW']
        ].forEach(([key, label]) => {
            const bt = el('button', 'cc-bar-chip');
            bt.type = 'button';
            bt.setAttribute('data-mixin', key);
            bt.textContent = label;
            bt.addEventListener('click', () => {
                this.mixins[key] = !this.mixins[key];
                host.sfx('click');
                this.syncMixins();
            });
            mixRow.appendChild(bt);
        });
        b.appendChild(mixRow);

        /* --- Brushed Fountain Dispenser Bay + Layered Glass ----------- */
        const bay = el('div', 'cc-bar-bay');
        const faucet = el('div', 'cc-bar-faucet');
        bay.appendChild(faucet);
        const nozzle = el('div', 'cc-bar-nozzle');
        bay.appendChild(nozzle);

        const stream = el('div', 'cc-bar-stream');
        bay.appendChild(stream);
        this.stream = stream;

        const glassWrap = el('div', 'cc-bar-glass-wrap');
        const straw = el('div', 'cc-bar-straw');
        glassWrap.appendChild(straw);
        this.strawEl = straw;

        const citrus = el('div', 'cc-bar-citrus');
        glassWrap.appendChild(citrus);
        this.citrusEl = citrus;

        const glass = el('div', 'cc-bar-glass');
        this.glassEl = glass;

        const fill = el('div', 'cc-bar-fill');
        const foam = el('div', 'cc-bar-foam');
        fill.appendChild(foam);

        const iceLayer = el('div', 'cc-bar-layer');
        [[10, 12, -12], [28, 18, 18], [40, 8, -6]].forEach(([lx, ty, rot]) => {
            const cube = el('div', 'cc-bar-ice');
            cube.style.left = lx + 'px';
            cube.style.top = ty + 'px';
            cube.style.transform = 'rotate(' + rot + 'deg)';
            iceLayer.appendChild(cube);
        });
        fill.appendChild(iceLayer);
        this.iceLayer = iceLayer;

        const bubbleLayer = el('div', 'cc-bar-layer');
        [[12, 68, 4], [24, 48, 3], [36, 56, 5], [48, 40, 3], [18, 30, 4], [44, 24, 3]].forEach(([lx, ty, sz]) => {
            const bub = el('div', 'cc-bar-bubble');
            bub.style.left = lx + 'px';
            bub.style.top = ty + 'px';
            bub.style.width = sz + 'px';
            bub.style.height = sz + 'px';
            bubbleLayer.appendChild(bub);
        });
        fill.appendChild(bubbleLayer);
        this.bubbleLayer = bubbleLayer;

        glass.appendChild(fill);
        glass.appendChild(el('div', 'cc-bar-glass-glare'));
        glassWrap.appendChild(glass);
        bay.appendChild(glassWrap);
        this.glassFill = fill; this.glassFoam = foam;

        bay.appendChild(el('div', 'cc-bar-tray'));
        const layout = el('div', 'cc-bar-layout');
        const leftZ = el('div', 'cc-bar-left');
        leftZ.appendChild(fridge);
        leftZ.appendChild(mixRow);
        layout.appendChild(leftZ);
        layout.appendChild(bay);
        b.appendChild(layout);

        /* --- Selection Readout & Primary CTAs ------------------------- */
        const label = el('p', 'cc-bar-sel'); label.id = 'barSelLine';
        b.appendChild(label);

        const row = el('div', 'cc-ui-actions');
        const pour = el('button', 'cc-ui-cta cc-ui-cta--cyan', '🍾 POUR DRINK');
        pour.type = 'button';
        pour.addEventListener('click', () => this.pour());
        const serve = el('button', 'cc-ui-cta cc-ui-cta--amber', '✨ SERVE TO LOUNGE');
        serve.type = 'button';
        serve.addEventListener('click', () => this.serve());
        const tidy = el('button', 'cc-ui-cta cc-ui-cta--ghost', 'CLEAR GLASS');
        tidy.type = 'button';
        tidy.addEventListener('click', () => this.clearGlass());
        row.appendChild(pour); row.appendChild(serve); row.appendChild(tidy);
        b.appendChild(row);

        const status = el('p', 'cc-ui-status'); status.id = 'barStatus';
        b.appendChild(status);

        b.appendChild(simNote(
            'All drinks here are invented soft drinks. The mini-bar is decoration — ' +
            'there is no purchasing, no checkout and no alcohol. The refreshment bonus ' +
            'pays once ever; serving again is just the animation.'));
        this.select(this.sel.id);
        this.syncMixins();
        return win;
    },
    syncMixins() {
        document.querySelectorAll('[data-mixin]').forEach((bt) => {
            const k = bt.getAttribute('data-mixin');
            bt.classList.toggle('is-active', !!this.mixins[k]);
        });
        if (this.iceLayer) this.iceLayer.style.display = this.mixins.ice ? 'block' : 'none';
        if (this.bubbleLayer) this.bubbleLayer.style.display = this.mixins.fizz ? 'block' : 'none';
        if (this.citrusEl) this.citrusEl.style.display = this.mixins.citrus ? 'block' : 'none';
        if (this.strawEl) this.strawEl.style.display = this.mixins.straw ? 'block' : 'none';
        if (this.glassFoam && this.poured) this.glassFoam.style.opacity = this.mixins.foam ? '0.92' : '0';
    },
    open() { this.build(); host.open(this.id); },
    select(id) {
        const d = DRINKS.find(x => x.id === id) || DRINKS[0];
        this.sel = d;
        host.sfx('click');
        const line = document.getElementById('barSelLine');
        if (line) { line.textContent = 'SELECTED  ' + d.name + '  ·  ' + d.note + '  ·  +' + d.boost + ' energy'; line.style.color = d.colour; }
        document.querySelectorAll('[data-drink]').forEach((s) => {
            const on = s.getAttribute('data-drink') === d.id;
            s.classList.toggle('is-active', on);
            s.style.borderColor = on ? d.colour : '';
            s.style.boxShadow = on ? '0 0 14px ' + d.colour + '55' : '';
        });
        if (this.fridgeLamp) {
            this.fridgeLamp.style.background =
                'radial-gradient(120% 65% at 50% 0%,' + d.colour + '44,transparent 70%)';
        }
    },
    /* The actual pour: the stream appears, the glass fills over ~1.4s in the
       drink's own colour with active mix-ins, then foam settles on top. */
    pour() {
        if (this.pouring) return;
        const d = this.sel;
        this.pouring = true;
        host.sfx('powerup');
        const stream = this.stream, fill = this.glassFill, foam = this.glassFoam;
        if (stream) {
            stream.style.background = 'linear-gradient(180deg,' + d.colour + 'cc,' + d.colour + ')';
            stream.style.boxShadow = '0 0 10px ' + d.colour;
            stream.style.height = '84px';
            stream.style.opacity = '1';
        }
        if (fill) {
            fill.style.background = 'linear-gradient(180deg,' + d.colour + 'ee,' + d.colour + 'aa)';
            fill.style.transition = 'height 1.4s linear';
            requestAnimationFrame(() => { fill.style.height = '78%'; });
        }
        if (this.fillPctEl) this.fillPctEl.textContent = '78%';
        if (foam) { foam.style.background = d.foam; }
        this.syncMixins();
        setTimeout(() => {
            if (stream) { stream.style.opacity = '0'; stream.style.height = '0'; }
            if (foam && this.mixins.foam) { foam.style.opacity = '0.92'; }
            this.pouring = false;
            this.poured = true;
            const s = document.getElementById('barStatus');
            if (s) s.textContent = d.name + ' poured with your mix-ins. Ready to serve!';
            host.sfx('click');
        }, 1450);
    },
    clearGlass() {
        const fill = this.glassFill, foam = this.glassFoam;
        if (fill) { fill.style.transition = 'height .3s linear'; fill.style.height = '0%'; }
        if (foam) foam.style.opacity = '0';
        if (this.fillPctEl) this.fillPctEl.textContent = '0%';
        this.poured = false;
        host.sfx('click');
        const s = document.getElementById('barStatus');
        if (s) s.textContent = 'Glass cleared.';
    },
    serve() {
        const s = document.getElementById('barStatus');
        if (!this.poured) {
            if (s) s.textContent = 'Pour a drink first.';
            host.sfx('glitch');
            return;
        }
        const d = this.sel;
        this.served++;
        if (this.servedEl) this.servedEl.textContent = String(this.served);
        const paid = host.claim('lounge-minibar-first-serve', 15);
        const st = host.state();
        const now = Date.now();
        let energised = false;
        if (st && typeof st.energy === 'number' && now - this.lastServe > 90000) {
            const before = st.energy;
            st.energy = clamp(st.energy + d.boost, 0, 100);
            energised = st.energy > before;
            this.lastServe = now;
            host.stats(); host.save();
        }
        let msg = d.name + ' served.';
        if (paid) msg += '  +' + paid + ' BITZ (first serve only)';
        if (energised) msg += '  Pet refreshed +' + d.boost + ' energy.';
        else if (!paid) msg += '  No bonus — already claimed.';
        if (s) s.textContent = msg;
        host.say('Mini-bar: ' + d.name + ' served in the lounge.');
        host.sfx('powerup');
        this.clearGlass();
    }
};
window.openMiniBar = function () { MiniBar.open(); };

/* =====================================================================
   3. PET AGILITY CENTER

   Drives the FOUR ANIMALS THAT ARE ALREADY IN THE ROOM through their own
   existing animation controller. No new model, no block-style dog, no new
   rig: every run calls window.setCritter3D / window.playCritterAction,
   which are the same hooks the habitat buttons use, so the animals keep
   their real gaits and never slide, teleport or snap pose.

   The courses are species-appropriate on purpose. A brown bear cub and a
   European hedgehog are not put through dog agility equipment - they get
   enrichment work suited to them (foraging, scent work, shelter runs),
   which is both truer to the animals and truer to how this site already
   models them.

   Anti-farming is kept: each course pays once, ever, through claimOnce,
   and a run costs energy and has a cooldown.
   ===================================================================== */
const COURSES = {
    iggybyte: {
        label: 'BOSTON TERRIER · SHORT-BURST AGILITY',
        kind: 'agility',
        why: 'A high-energy companion breed: short, fast bursts with frequent resets.',
        action: 'play',
        stations: [
            { n: 'WEAVE POLES',   t: 2.2, clip: 'play' },
            { n: 'LOW HURDLE',    t: 1.6, clip: 'play' },
            { n: 'TUNNEL DASH',   t: 2.0, clip: 'play' },
            { n: 'HANDLER RECALL', t: 1.8, clip: 'pet' }
        ]
    },
    kodavolt: {
        label: 'WHITE SHEPSKY · DISTANCE & SCENT COURSE',
        kind: 'agility',
        why: 'A working breed that ranges: longer legs between stations and real nose work.',
        action: 'train',
        stations: [
            { n: 'LONG RUN-OUT',  t: 2.6, clip: 'train' },
            { n: 'SCENT GATE',    t: 2.2, clip: 'train' },
            { n: 'A-FRAME CLIMB', t: 2.0, clip: 'play' },
            { n: 'HANDLER RECALL', t: 1.8, clip: 'pet' }
        ]
    },
    gettyspaghetti: {
        label: 'ORANGE TABBY · FELINE ENRICHMENT TRAIL',
        kind: 'enrichment',
        why: 'A cat-friendly route built around stalking, low platforms and toy chasing.',
        action: 'play',
        stations: [
            { n: 'FEATHER-TOY STALK', t: 2.4, clip: 'play' },
            { n: 'LOW PERCH HOP',    t: 2.0, clip: 'train' },
            { n: 'TUNNEL INSPECTION',t: 2.2, clip: 'train' },
            { n: 'TREAT PUZZLE',     t: 1.8, clip: 'feed' }
        ]
    },
    hamster: {
        label: 'HAMSTER-PLUMBER · FORAGE & TUNNEL CIRCUIT',
        kind: 'enrichment',
        why: 'A small-animal course focused on foraging, sheltered tunnels and gentle exploration.',
        action: 'play',
        stations: [
            { n: 'SEED FORAGE',       t: 2.2, clip: 'feed' },
            { n: 'WIDE TUNNEL RUN',   t: 2.0, clip: 'train' },
            { n: 'NESTING CHECK',     t: 2.4, clip: 'rest' },
            { n: 'SUNFLOWER REWARD',  t: 1.8, clip: 'feed' }
        ]
    },
    bramcore: {
        label: 'BROWN BEAR CUB · ENRICHMENT CIRCUIT',
        kind: 'enrichment',
        why: 'Bear cubs are not run through dog agility. This is foraging and manipulation work, which is what a cub actually does.',
        action: 'play',
        stations: [
            { n: 'LOG ROLL FORAGE', t: 2.8, clip: 'play' },
            { n: 'SCENT PUZZLE',    t: 2.6, clip: 'train' },
            { n: 'SIT-UP INSPECT',  t: 2.2, clip: 'rest' },
            { n: 'HONEY REWARD',    t: 2.0, clip: 'feed' }
        ]
    },
    spikenode: {
        label: 'HEDGEHOG · FORAGE & SHELTER TRAIL',
        kind: 'enrichment',
        why: 'A nocturnal insectivore that scuttles and pauses constantly. Low obstacles, shelter and near-constant nose work — no jumps, no climbing.',
        action: 'play',
        stations: [
            { n: 'LEAF-LITTER FORAGE', t: 2.4, clip: 'play' },
            { n: 'LOW TUNNEL',         t: 2.0, clip: 'train' },
            { n: 'SHELTER RUN',        t: 2.2, clip: 'rest' },
            { n: 'MEALWORM REWARD',    t: 1.8, clip: 'feed' }
        ]
    }
};
const PET_NAMES = {
    iggybyte: 'IGGY-BYTE', kodavolt: 'BLIZZARD-BOLT',
    gettyspaghetti: 'GEDDY-SPAGHETTI', hamster: 'HAMSTER-PLUMBER',
    bramcore: 'BRAM-CORE', spikenode: 'SPIKE-NODE'
};

const Agility = {
    id: 'win-agility',
    pet: 'iggybyte', running: false, lastRun: 0, stationEl: null, bestTimes: {}, activeView: 'agility',
    build() {
        const win = makeWindow(this.id, '🏅', 'PET_AGILITY_CENTER.EXE',
                               'top-12 left-3 sm:left-8 w-[95vw] sm:w-[540px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.classList.add('cc-ag-body');

        // Header strip: CyberCritters 2.0 sports-lab hero
        const hdr = el('div', 'cc-ag-hdr');
        const hLeft = el('div', 'cc-ag-hdr-left');
        const hEyebrow = el('div', 'cc-ag-eyebrow', 'CYBERCRITTERS // PERFORMANCE STUDIO');
        const hTitle = el('div', 'cc-ag-title', 'AGILITY & ENRICHMENT LAB');
        hLeft.appendChild(hEyebrow); hLeft.appendChild(hTitle);
        const hPill = el('span', 'cc-ag-mode-pill', 'READY'); hPill.id = 'agModePill';
        hdr.appendChild(hLeft); hdr.appendChild(hPill);
        b.appendChild(hdr);

        // Section 1: Athlete Roster Grid (3x2 sleek cards with mode pill)
        const icons = { iggybyte: '🐶', kodavolt: '🐺', gettyspaghetti: '🐱', hamster: '🐹', bramcore: '🐻', spikenode: '🦔' };
        b.appendChild(el('div', 'cc-ag-sec-lbl', '01 · SELECT ATHLETE'));
        const pick = el('div', 'cc-ag-roster');
        Object.keys(COURSES).forEach((id) => {
            const c = COURSES[id];
            const isAg = c.kind === 'agility';
            const p = el('button', 'cc-ag-pet-btn' + (isAg ? ' is-agility' : ' is-enrichment'));
            p.type = 'button';
            p.setAttribute('data-pet', id);
            const topRow = el('div', 'cc-ag-pet-top');
            topRow.appendChild(el('span', 'cc-ag-pet-ic', icons[id] || '🐾'));
            topRow.appendChild(el('span', 'cc-ag-pet-tg', isAg ? 'AGILITY' : 'ENRICH'));
            const nm = el('span', 'cc-ag-pet-nm', PET_NAMES[id]);
            p.appendChild(topRow); p.appendChild(nm);
            p.addEventListener('click', () => this.choose(id));
            pick.appendChild(p);
        });
        b.appendChild(pick);

        const why = el('p', 'cc-ag-why'); why.id = 'agWhy';
        b.appendChild(why);

        // Section 2: Telemetry Readout Strip + Smooth Progress Track
        const kpi = el('div', 'cc-ag-kpi-grid');
        const makeKpi = (lbl, val, id, cls) => {
            const c = el('div', 'cc-ag-kpi');
            c.appendChild(el('div', 'cc-ag-kpi-lbl', lbl));
            const v = el('div', 'cc-ag-kpi-val ' + (cls || ''), val); v.id = id;
            c.appendChild(v);
            return c;
        };
        kpi.appendChild(makeKpi('ELAPSED', '0.00s', 'agTimer', 'is-cyan'));
        kpi.appendChild(makeKpi('SPLIT', '0 / 4', 'agSplit', 'is-slate'));
        kpi.appendChild(makeKpi('BOOSTS', '0', 'agBoostCount', 'is-amber'));
        kpi.appendChild(makeKpi('MEDAL / PB', '—', 'agMedal', 'is-lime'));
        b.appendChild(kpi);

        const progWrap = el('div', 'cc-ag-prog-track');
        const progFill = el('div', 'cc-ag-prog-fill'); progFill.id = 'agProgFill';
        progWrap.appendChild(progFill);
        b.appendChild(progWrap);

        // Section 3: Minimalist Futuristic Course Diagram Canvas + Split Cards
        const track = el('div', 'cc-ag-arena-card');
        const agCv = document.createElement('canvas');
        agCv.width = 520; agCv.height = 148; agCv.id = 'agArenaCanvas';
        agCv.className = 'cc-ag-canvas block w-full';
        this.cv = agCv; this.ctx = agCv.getContext('2d');
        track.appendChild(agCv);
        const stations = el('div', 'cc-ag-stations'); stations.id = 'agStations';
        track.appendChild(stations);
        b.appendChild(track);
        this.stationEl = stations;

        // Section 4: Segmented 3D Camera & Zoom Controls
        const camWrap = el('div', 'cc-ag-cam-card');
        const camTop = el('div', 'cc-ag-sec-row');
        camTop.appendChild(el('span', 'cc-ag-sec-lbl', '02 · 3D CAMERA'));
        const camBtns = el('div', 'cc-ag-cam-btns');
        const views = [
            ['agility', 'MAT'],
            ['agilitySide', 'SIDE'],
            ['agilityTop', 'TOP'],
            ['agilityJump', 'JUMP'],
            ['agilityWeave', 'WEAVE'],
            ['agilityTunnel', 'TUNNEL'],
            ['room', 'ROOM']
        ];
        views.forEach(([key, label]) => {
            const vb = el('button', 'cc-ag-view-btn', label);
            vb.type = 'button';
            vb.setAttribute('data-ag-view', key);
            vb.addEventListener('click', () => {
                this.activeView = key;
                this.syncViewButtons();
                if (typeof window.crib3dFocusView === 'function') window.crib3dFocusView(key);
                host.sfx('click');
            });
            camBtns.appendChild(vb);
        });
        const orbBtn = el('button', 'cc-ag-view-btn', '360°');
        orbBtn.type = 'button';
        orbBtn.addEventListener('click', () => {
            if (typeof window.crib3dToggle360 === 'function') window.crib3dToggle360();
            host.sfx('click');
        });
        camBtns.appendChild(orbBtn);
        camTop.appendChild(camBtns);
        camWrap.appendChild(camTop);

        const zoomRow = el('div', 'cc-ag-zoom-row');
        zoomRow.appendChild(el('span', 'cc-ag-zoom-lbl', 'ZOOM'));
        const zSlider = document.createElement('input');
        zSlider.type = 'range'; zSlider.min = '120'; zSlider.max = '600'; zSlider.value = '340';
        zSlider.className = 'cc-ag-zoom-slider'; zSlider.setAttribute('aria-label', '3D agility mat zoom');
        const zVal = el('span', 'cc-ag-zoom-val', '340%');
        zSlider.addEventListener('input', () => {
            const pct = Number(zSlider.value) || 340;
            zVal.textContent = pct + '%';
            if (typeof window.crib3dSetZoom === 'function') window.crib3dSetZoom(pct);
        });
        zoomRow.appendChild(zSlider); zoomRow.appendChild(zVal);
        camWrap.appendChild(zoomRow);
        b.appendChild(camWrap);

        // Status line & primary CTAs
        const status = el('p', 'cc-ag-status'); status.id = 'agStatus';
        b.appendChild(status);

        const row = el('div', 'cc-ag-actions');
        const run = el('button', 'cc-ag-cta cc-ag-cta--primary', '▶ START COURSE');
        run.type = 'button';
        run.addEventListener('click', () => this.run());
        const cheer = el('button', 'cc-ag-cta cc-ag-cta--boost', '⚡ BOOST');
        cheer.type = 'button';
        cheer.addEventListener('click', () => {
            if (!this.running) { host.sfx('click'); return; }
            this.boosts = (this.boosts || 0) + 1;
            const bEl = document.getElementById('agBoostCount');
            if (bEl) bEl.textContent = String(this.boosts);
            const mEl = document.getElementById('agMedal');
            if (mEl) mEl.textContent = this.boosts >= 4 ? '🥇 GOLD' : (this.boosts >= 2 ? '🥈 SILVER' : '🥉 BRONZE');
            host.sfx('powerup');
            this.drawArena(this._prog || 0.2, this._activeIdx || 0, 1);
            if (status) status.textContent = '⚡ SPEED BOOST x' + this.boosts + '! Keep cheering!';
        });
        const resetBtn = el('button', 'cc-ag-cta cc-ag-cta--ghost', '↺ RESET');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', () => {
            if (this._timer) { clearTimeout(this._timer); this._timer = null; }
            if (this._sw) { clearInterval(this._sw); this._sw = null; }
            this.running = false; this.boosts = 0; this._prog = 0; this._activeIdx = -1;
            const tEl = document.getElementById('agTimer'); if (tEl) tEl.textContent = '0.00s';
            const spEl = document.getElementById('agSplit'); if (spEl) spEl.textContent = '0 / 4';
            const bEl = document.getElementById('agBoostCount'); if (bEl) bEl.textContent = '0';
            const pf = document.getElementById('agProgFill'); if (pf) pf.style.width = '0%';
            const mp = document.getElementById('agModePill'); if (mp) { mp.textContent = 'READY'; mp.dataset.mode = 'ready'; }
            this.paintStations(-1);
            this.drawArena(0, -1, 0);
            if (status) status.textContent = 'Ready. ' + COURSES[this.pet].stations.length + ' stations.';
            host.sfx('click');
        });
        row.appendChild(run); row.appendChild(cheer); row.appendChild(resetBtn);
        b.appendChild(row);

        b.appendChild(simNote(
            'Runs drive the live 3D critter through its existing animation controller. ' +
            'The bear and the hedgehog run enrichment circuits rather than dog agility equipment. ' +
            'First completion pays +20 BITZ once per animal; runs use energy and have a 20s breather.'));
        this.syncViewButtons();
        this.choose(this.pet, true);
        return win;
    },
    syncViewButtons() {
        document.querySelectorAll('[data-ag-view]').forEach((btn) => {
            btn.classList.toggle('is-active', btn.getAttribute('data-ag-view') === this.activeView);
        });
    },
    drawArena(prog, activeIdx, burst) {
        if (!this.ctx || !this.cv) return;
        const x = this.ctx, W = this.cv.width, H = this.cv.height;
        // Clean modern dark-slate + emerald stadium track backdrop
        const bg = x.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#071422');
        bg.addColorStop(1, '#091f1a');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        // Subtle vertical lane bands
        for (let i = 0; i < 10; i++) {
            x.fillStyle = i % 2 ? 'rgba(0,232,255,0.025)' : 'rgba(52,211,153,0.035)';
            x.fillRect(i * (W / 10), 0, W / 10, H);
        }
        // Minimal perimeter frame
        x.strokeStyle = 'rgba(0,232,255,0.32)'; x.lineWidth = 1.5; x.strokeRect(10, 10, W - 20, H - 20);
        // Clean progress track rail across center
        x.strokeStyle = 'rgba(148,163,184,0.28)'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(42, 74); x.lineTo(W - 42, 74); x.stroke();
        const pClamped = Math.max(0, Math.min(1, prog));
        const px = 42 + pClamped * (W - 84);
        const railGrad = x.createLinearGradient(42, 0, px, 0);
        railGrad.addColorStop(0, '#00e8ff'); railGrad.addColorStop(1, '#84cc16');
        x.strokeStyle = railGrad; x.lineWidth = 4;
        x.beginPath(); x.moveTo(42, 74); x.lineTo(px, 74); x.stroke();
        // 4 sleek station nodes
        const obsX = [104, 214, 326, 434];
        const names = ['01 WEAVE', '02 JUMP', '03 TUNNEL', '04 FINISH'];
        obsX.forEach((ox, idx) => {
            const done = activeIdx > idx, cur = activeIdx === idx;
            x.fillStyle = cur ? '#1f2937' : (done ? '#0d2b1f' : '#0b1322');
            x.beginPath(); x.arc(ox, 74, cur ? 19 : 16, 0, Math.PI * 2); x.fill();
            x.strokeStyle = cur ? '#fbbf24' : (done ? '#34d399' : '#00e8ff');
            x.lineWidth = cur ? 3 : 2;
            x.stroke();
            x.fillStyle = done ? '#34d399' : (cur ? '#fde047' : '#cbd5e1');
            x.font = 'bold 10px monospace'; x.textAlign = 'center';
            x.fillText(String(idx + 1), ox, 78);
            x.font = 'bold 9px monospace';
            x.fillStyle = cur ? '#fde047' : (done ? '#6ee7b7' : '#94a3b8');
            x.fillText(names[idx], ox, 118);
        });
        // Athlete progress avatar with clean glow ring
        const icons = { iggybyte: '🐶', kodavolt: '🐺', gettyspaghetti: '🐱', hamster: '🐹', bramcore: '🐻', spikenode: '🦔' };
        const hop = activeIdx === 1 ? -16 : (activeIdx >= 0 ? -Math.abs(Math.sin(pClamped * 16)) * 6 : 0);
        if (burst) {
            x.beginPath(); x.arc(px, 44 + hop, 24, 0, Math.PI * 2);
            x.strokeStyle = 'rgba(251, 191, 36, 0.85)'; x.lineWidth = 3; x.stroke();
        }
        x.beginPath(); x.arc(px, 44 + hop, 15, 0, Math.PI * 2);
        x.fillStyle = activeIdx >= 0 ? '#0f2d22' : '#0b1d33'; x.fill();
        x.strokeStyle = activeIdx >= 0 ? '#84cc16' : '#00e8ff'; x.lineWidth = 2.5; x.stroke();
        x.font = '16px serif'; x.textAlign = 'center';
        x.fillText(icons[this.pet] || '🐾', px, 50 + hop);
    },
    open() {
        const wasBuilt = !!document.getElementById(this.id);
        this.build();
        const st = host.state();
        const want = (st && st.activeCritterId && COURSES[st.activeCritterId]) ? st.activeCritterId : this.pet;
        if (!wasBuilt || this.pet !== want) this.choose(want, true);
        this.drawArena(0, -1, 0);
        host.open(this.id);
    },
    choose(id, silent) {
        if (this.running) return;
        if (!COURSES[id]) return;
        this.pet = id;
        if (!silent) host.sfx('click');
        const c = COURSES[id];
        document.querySelectorAll('[data-pet]').forEach((p) => {
            p.classList.toggle('is-active', p.getAttribute('data-pet') === id);
        });
        const why = document.getElementById('agWhy');
        if (why) why.textContent = c.label + ' — ' + c.why;
        const mEl = document.getElementById('agMedal');
        if (mEl) mEl.textContent = this.bestTimes[id] ? ('PB ' + this.bestTimes[id].toFixed(2) + 's') : '—';
        this.paintStations(-1);
        const s = document.getElementById('agStatus');
        if (s) s.textContent = 'Ready. ' + c.stations.length + ' stations.';
        const spEl = document.getElementById('agSplit'); if (spEl) spEl.textContent = '0 / ' + c.stations.length;
        const pf = document.getElementById('agProgFill'); if (pf) pf.style.width = '0%';
        const mp = document.getElementById('agModePill'); if (mp) { mp.textContent = 'READY'; mp.dataset.mode = 'ready'; }
        this.drawArena(0, -1, 0);
        const st = host.state();
        if (typeof window.setCritter3D === 'function' && (!st || st.activeCritterId !== id)) {
            if (st) st.activeCritterId = id;
            try { window.setCritter3D(id); } catch (e) { /* room may still be booting */ }
        }
    },
    paintStations(active) {
        const wrap = this.stationEl || document.getElementById('agStations');
        if (!wrap) return;
        wrap.textContent = '';
        COURSES[this.pet].stations.forEach((st, i) => {
            const done = active > i, now = active === i;
            const cell = el('div', 'cc-ag-split-card ' + (now ? 'is-now' : done ? 'is-done' : ''));
            const top = el('div', 'cc-ag-split-top', '0' + (i + 1) + ' · ' + st.t.toFixed(1) + 's');
            const name = el('div', 'cc-ag-split-name', st.n);
            const stateLbl = el('div', 'cc-ag-split-state', now ? 'ACTIVE' : done ? 'DONE' : 'QUEUED');
            cell.appendChild(top); cell.appendChild(name); cell.appendChild(stateLbl);
            wrap.appendChild(cell);
        });
    },
    run() {
        const s = document.getElementById('agStatus');
        if (this.running) return;
        const now = Date.now();
        if (now - this.lastRun < 20000) {
            const wait = Math.ceil((20000 - (now - this.lastRun)) / 1000);
            if (s) s.textContent = 'The animal needs a breather — ' + wait + 's.';
            host.sfx('glitch');
            return;
        }
        const st = host.state();
        if (st && typeof st.energy === 'number' && st.energy < 18) {
            if (s) s.textContent = 'Too tired to run a course. Rest or visit the mini-bar first.';
            host.sfx('glitch');
            return;
        }
        const c = COURSES[this.pet];
        this.running = true; this.lastRun = now; this.boosts = 0; this._runStart = performance.now();
        const bEl = document.getElementById('agBoostCount'); if (bEl) bEl.textContent = '0';
        const mEl = document.getElementById('agMedal'); if (mEl) mEl.textContent = '—';
        const mp = document.getElementById('agModePill'); if (mp) { mp.textContent = 'LIVE RUN'; mp.dataset.mode = 'live'; }
        if (this._sw) { clearInterval(this._sw); this._sw = null; }
        this._sw = setInterval(() => {
            const tEl = document.getElementById('agTimer');
            if (tEl && this.running) tEl.textContent = ((performance.now() - this._runStart) / 1000).toFixed(2) + 's';
        }, 80);
        if (this._timer) { clearTimeout(this._timer); this._timer = null; }
        host.sfx('powerup');
        if (typeof window.setCritter3D === 'function') {
            try { window.setCritter3D(this.pet); } catch (e) {}
        }

        let i = 0;
        const nextStation = () => {
            if (!this.running) return;
            if (i >= c.stations.length) {
                if (this._sw) { clearInterval(this._sw); this._sw = null; }
                return this.finish();
            }
            const station = c.stations[i];
            this.paintStations(i);
            this._activeIdx = i;
            this._prog = (i + 0.5) / c.stations.length;
            const spEl = document.getElementById('agSplit'); if (spEl) spEl.textContent = (i + 1) + ' / ' + c.stations.length;
            const pf = document.getElementById('agProgFill'); if (pf) pf.style.width = Math.round(((i + 0.65) / c.stations.length) * 100) + '%';
            this.drawArena(this._prog, i, 0);
            if (s) s.textContent = PET_NAMES[this.pet] + ' — ' + station.n;
            if (typeof window.playCritterAction === 'function') {
                try { window.playCritterAction(station.clip); } catch (e) {}
            }
            host.sfx('click');
            i++;
            this._timer = setTimeout(nextStation, station.t * 1000);
        };
        nextStation();
    },
    finish() {
        const c = COURSES[this.pet];
        this.running = false;
        const elapsed = this._runStart ? (performance.now() - this._runStart) / 1000 : 0;
        if (elapsed > 0 && (!this.bestTimes[this.pet] || elapsed < this.bestTimes[this.pet])) {
            this.bestTimes[this.pet] = elapsed;
        }
        this.paintStations(c.stations.length);
        const pf = document.getElementById('agProgFill'); if (pf) pf.style.width = '100%';
        const spEl = document.getElementById('agSplit'); if (spEl) spEl.textContent = c.stations.length + ' / ' + c.stations.length;
        const mp = document.getElementById('agModePill'); if (mp) { mp.textContent = 'COMPLETE'; mp.dataset.mode = 'done'; }
        this.drawArena(1, c.stations.length, 1);
        const st = host.state();
        if (st && typeof st.energy === 'number') {
            st.energy = clamp(st.energy - 10, 0, 100);
            host.stats();
        }
        const paid = host.claim('lounge-agility-' + this.pet, 20);
        const s = document.getElementById('agStatus');
        let msg = PET_NAMES[this.pet] + ' completed the ' +
                  (c.kind === 'agility' ? 'agility course' : 'enrichment circuit') + '.';
        msg += paid ? ('  +' + paid + ' BITZ (first completion)') : '  Already rewarded — run for the fun of it.';
        if (s) s.textContent = msg;
        host.say('Agility Center: ' + PET_NAMES[this.pet] + ' finished its course.');
        host.sfx('powerup');
        host.save();
        if (typeof window.playCritterAction === 'function') {
            try { window.playCritterAction('rest'); } catch (e) {}
        }
    }
};
window.openAgilityCenter = function () { Agility.open(); };

/* =====================================================================
   4. SMART LOUNGE TABLE

   An upgrade to the coffee table that is ALREADY in the room, not a second
   table. The table keeps its position, its protected status and the
   boombox that rides on it; this only gives it a touchscreen with three
   modes.

   Audio EQ is driven by the boombox's real playing state. Room Climate is
   openly simulated - it is a lounge prop, not a reading from anybody's
   thermostat, and it says so. The radar plots the room's ACTUAL object
   positions, read from crib3d at open time.
   ===================================================================== */
const LoungeTable = {
    id: 'win-lounge', mode: 'eq', raf: null, t: 0, cv: null,
    _peaks: new Array(32).fill(0.1), _hoverObj: null,
    build() {
        const win = makeWindow(this.id, '💡', 'SMART_LOUNGE_TABLE.EXE',
                               'bottom-16 left-4 sm:left-10 w-[94vw] sm:w-[500px]');
        win.classList.add('lt-win');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        // Futuristic Header Strip
        const hdr = el('div', 'lt-header');
        const titleWrap = el('div', 'lt-title-wrap');
        titleWrap.appendChild(el('div', 'lt-kicker', 'CYBER LOUNGE OS v4.0 // SURFACE DECK'));
        titleWrap.appendChild(el('div', 'lt-title', 'SMART LOUNGE TABLE'));
        hdr.appendChild(titleWrap);
        const statusPill = el('span', 'lt-status-pill', '● LIVE');
        statusPill.id = 'ltStatusPill';
        hdr.appendChild(statusPill);
        b.appendChild(hdr);

        // Sleek Segmented Mode Tabs
        const tabs = el('div', 'lt-tabs');
        [['eq', 'AUDIO EQ'], ['climate', 'CLIMATE'], ['radar', 'HOLO RADAR']].forEach(([k, lbl]) => {
            const t = el('button', 'lt-tab', lbl);
            t.type = 'button';
            t.setAttribute('data-ltmode', k);
            t.addEventListener('click', () => this.setMode(k));
            tabs.appendChild(t);
        });
        b.appendChild(tabs);

        // High-DPI Obsidian Glass Display Frame
        const screen = el('div', 'lt-screen');
        const cv = document.createElement('canvas');
        cv.width = 640; cv.height = 300;
        cv.className = 'lt-canvas';
        screen.appendChild(cv);
        const hoverTag = el('div', 'lt-hover-tag hidden', '');
        hoverTag.id = 'ltHoverTag';
        screen.appendChild(hoverTag);
        b.appendChild(screen);
        this.cv = cv;

        // Compact Footer Quick-Action Bar + Honest Readout Note
        const foot = el('div', 'lt-footer');
        const note = el('p', 'lt-note'); note.id = 'ltNote';
        foot.appendChild(note);
        const bbBtn = el('button', 'lt-action-btn', 'OPEN BOOMBOX');
        bbBtn.type = 'button';
        bbBtn.addEventListener('click', () => {
            host.sfx('click');
            if (window.openWindow) window.openWindow('win-boombox');
        });
        foot.appendChild(bbBtn);
        b.appendChild(foot);

        this.setMode('eq');
        return win;
    },
    open() { this.build(); host.open(this.id); this.loop(); },
    setMode(m) {
        this.mode = m;
        host.sfx('click');
        document.querySelectorAll('[data-ltmode]').forEach((t) => {
            const on = t.getAttribute('data-ltmode') === m;
            t.classList.toggle('is-active', on);
        });
        const pill = document.getElementById('ltStatusPill');
        if (pill) {
            pill.textContent = m === 'eq' ? '● AUDIO SYNC' : (m === 'climate' ? '● SIMULATED' : '● LIVE MAP');
        }
        const hoverTag = document.getElementById('ltHoverTag');
        if (hoverTag && m !== 'radar') hoverTag.classList.add('hidden');
        const note = document.getElementById('ltNote');
        if (!note) return;
        if (m === 'eq') {
            note.textContent = 'Follows the boombox’s real playing state: the bars move while a track plays. The bar heights are simulated.';
        } else if (m === 'climate') {
            note.textContent = 'These readings are simulated. This panel is not connected to a thermostat or any other real sensor.';
        } else {
            note.textContent = 'Map of the 3D room’s actual object positions — hover a blip to preview or click to interact.';
        }
        if (m === 'radar') this.wireRadar(); else this.unwireRadar();
    },
    audioPlaying() {
        const badge = document.getElementById('trackStateBadge');
        if (badge) return /play/i.test(badge.textContent || '');
        return false;
    },
    trackName() {
        const t = document.getElementById('trackTitleDisplay');
        return t ? (t.textContent || '').trim() : '';
    },
    loop() {
        if (this.raf) return;
        let last = 0;
        const step = (ts) => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            if (ts - last >= 40) {
                last = ts;
                this.t += 1 / 25;
                this.draw();
            }
            this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },
    draw() {
        const cv = this.cv; if (!cv) return;
        const x = cv.getContext('2d'), W = cv.width, H = cv.height;
        const bg = x.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#040a18'); bg.addColorStop(0.55, '#071228'); bg.addColorStop(1, '#030812');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        // Subtle blueprint grid
        x.strokeStyle = 'rgba(0,243,255,0.07)'; x.lineWidth = 1;
        for (let gx = 0; gx <= W; gx += 40) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
        for (let gy = 0; gy <= H; gy += 30) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
        if (this.mode === 'eq') this.drawEQ(x, W, H);
        else if (this.mode === 'climate') this.drawClimate(x, W, H);
        else this.drawRadar(x, W, H);
    },
    drawEQ(x, W, H) {
        const playing = this.audioPlaying();
        x.fillStyle = 'rgba(8, 22, 46, 0.9)'; x.fillRect(0, 0, W, 34);
        x.fillStyle = playing ? '#39ff14' : '#7a9ab8';
        x.font = 'bold 13px monospace';
        const label = playing ? ('▶ NOW PLAYING: ' + (this.trackName() || 'BOOMBOX AUDIO').slice(0, 46)) : '■ BOOMBOX STANDBY';
        x.fillText(label, 14, 22);

        const bars = 32, padX = 18, bw = (W - padX * 2) / bars, baseY = H - 72;
        for (let i = 0; i < bars; i++) {
            const target = playing
                ? clamp((0.26 + 0.72 * Math.abs(Math.sin(this.t * (2.2 + i * 0.17) + i * 0.55))) * (1 - i / (bars * 2.1)), 0.06, 1)
                : 0.06 + 0.025 * Math.sin(this.t * 0.9 + i * 0.6);
            if (target > this._peaks[i]) this._peaks[i] = target;
            else this._peaks[i] = Math.max(target, this._peaks[i] - 0.014);
            const h = target * 165;
            const grd = x.createLinearGradient(0, baseY - h, 0, baseY);
            grd.addColorStop(0, '#ff2a85'); grd.addColorStop(0.5, '#ffe14d'); grd.addColorStop(1, '#00f3ff');
            x.fillStyle = grd;
            x.fillRect(padX + i * bw + 2, baseY - h, bw - 4, h);
            x.fillStyle = '#ffffff';
            x.fillRect(padX + i * bw + 2, baseY - this._peaks[i] * 165 - 4, bw - 4, 2.5);
        }
        x.fillStyle = 'rgba(0,243,255,0.35)'; x.fillRect(padX, baseY + 2, W - padX * 2, 1.5);
        // Live waveform strip below
        x.strokeStyle = playing ? '#39ff14' : '#33526e'; x.lineWidth = 2;
        x.beginPath();
        const amp = playing ? 16 : 3;
        for (let wx = padX; wx <= W - padX; wx += 6) {
            const wy = H - 30 + Math.sin(wx * 0.045 + this.t * 6.0) * amp + Math.sin(wx * 0.11 - this.t * 3.4) * (amp * 0.38);
            if (wx === padX) x.moveTo(wx, wy); else x.lineTo(wx, wy);
        }
        x.stroke();
    },
    drawClimate(x, W, H) {
        const temp = 21.5 + Math.sin(this.t * 0.11) * 0.9;
        const hum = 44 + Math.sin(this.t * 0.07 + 1.4) * 5;
        const air = 92 + Math.sin(this.t * 0.05 + 0.4) * 4;
        x.fillStyle = 'rgba(8, 22, 46, 0.9)'; x.fillRect(0, 0, W, 34);
        x.fillStyle = '#9fc4dd'; x.font = 'bold 13px monospace';
        x.fillText('ROOM CLIMATE // SIMULATED LOUNGE TELEMETRY', 14, 22);
        const cards = [
            ['TEMPERATURE', temp.toFixed(1) + '°C', '#ff9f4d', clamp((temp - 16) / 12, 0, 1)],
            ['HUMIDITY',    hum.toFixed(0) + '%',   '#00f3ff', clamp(hum / 100, 0, 1)],
            ['AIR QUALITY', air.toFixed(0) + '/100', '#39ff14', clamp(air / 100, 0, 1)]
        ];
        cards.forEach(([lbl, val, col, frac], i) => {
            const cx = 18 + i * 204, cy = 54, cw = 192, ch = 222;
            x.fillStyle = 'rgba(5, 16, 36, 0.85)'; x.fillRect(cx, cy, cw, ch);
            x.strokeStyle = col; x.lineWidth = 1.8; x.strokeRect(cx, cy, cw, ch);
            // Radial arc gauge
            const gx = cx + cw / 2, gy = cy + 106, gr = 56;
            x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 10;
            x.beginPath(); x.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 2.25); x.stroke();
            x.strokeStyle = col; x.lineWidth = 10;
            x.beginPath(); x.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * frac)); x.stroke();
            x.fillStyle = col; x.font = 'bold 26px monospace';
            const tw = x.measureText(val).width;
            x.fillText(val, gx - tw / 2, gy + 9);
            x.fillStyle = '#c8ddf0'; x.font = 'bold 13px monospace';
            const lw = x.measureText(lbl).width;
            x.fillText(lbl, gx - lw / 2, cy + 194);
        });
    },
    radarPoints() {
        const pts = [];
        const objs = window.crib3d && window.crib3d.objects;
        if (!objs) return pts;
        objs.forEach((o, name) => {
            if (!o || !o.position) return;
            pts.push({ name, x: o.position.x, z: o.position.z,
                       tip: (o.userData && o.userData.tooltip) || '',
                       act: o.userData && o.userData.action });
        });
        return pts;
    },
    drawRadar(x, W, H) {
        x.fillStyle = 'rgba(8, 22, 46, 0.9)'; x.fillRect(0, 0, W, 34);
        const pts = this.radarPoints();
        x.fillStyle = '#00f3ff'; x.font = 'bold 13px monospace';
        x.fillText('HOLO STRATEGY RADAR // ' + pts.length + ' LIVE OBJECTS', 14, 22);
        const cx = W / 2, cy = H / 2 + 16, R = Math.min(W, H - 40) / 2 - 12;
        x.strokeStyle = 'rgba(0,243,255,0.34)'; x.lineWidth = 1.3;
        for (let i = 1; i <= 3; i++) {
            x.beginPath(); x.arc(cx, cy, R * i / 3, 0, Math.PI * 2); x.stroke();
        }
        x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy);
        x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
        const a = (this.t * 1.15) % (Math.PI * 2);
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, 'rgba(57,255,20,0.38)'); g.addColorStop(1, 'rgba(57,255,20,0)');
        x.save(); x.beginPath(); x.moveTo(cx, cy);
        x.arc(cx, cy, R, a - 0.52, a); x.closePath(); x.fillStyle = g; x.fill(); x.restore();
        x.strokeStyle = '#39ff14'; x.lineWidth = 2.2;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke();

        this._hit = [];
        let far = 0.001;
        pts.forEach((p) => { far = Math.max(far, Math.hypot(p.x, p.z)); });
        const SCALE = (R - 8) / far;
        pts.forEach((p) => {
            const px = cx + p.x * SCALE, py = cy + p.z * SCALE;
            if (Math.hypot(px - cx, py - cy) > R) return;
            const lit = Math.abs(((a - Math.atan2(p.z, p.x) + Math.PI * 4) % (Math.PI * 2))) < 0.55;
            const isHov = this._hoverObj && this._hoverObj.name === p.name;
            x.fillStyle = isHov ? '#ffe14d' : (p.act ? (lit ? '#b4ff5a' : '#39ff14') : '#386e8f');
            x.beginPath(); x.arc(px, py, isHov ? 6.5 : (p.act ? 4.8 : 2.8), 0, Math.PI * 2); x.fill();
            if (p.act && (lit || isHov)) {
                x.strokeStyle = isHov ? 'rgba(255,225,77,0.8)' : 'rgba(57,255,20,0.45)';
                x.lineWidth = 1.5;
                x.beginPath(); x.arc(px, py, isHov ? 11 : 9, 0, Math.PI * 2); x.stroke();
            }
            this._hit.push({ px, py, p });
        });
    },
    _findBlip(ev) {
        if (!this._hit || !this.cv) return null;
        const r = this.cv.getBoundingClientRect();
        const sx = this.cv.width / r.width, sy = this.cv.height / r.height;
        const mx = (ev.clientX - r.left) * sx, my = (ev.clientY - r.top) * sy;
        let best = null, bd = 18;
        for (const h of this._hit) {
            const d = Math.hypot(h.px - mx, h.py - my);
            if (d < bd) { bd = d; best = h.p; }
        }
        return best;
    },
    wireRadar() {
        if (this._radarFn || !this.cv) return;
        this._radarFn = (ev) => {
            if (this.mode !== 'radar') return;
            const best = this._findBlip(ev);
            if (!best) return;
            host.sfx('click');
            if (typeof best.act === 'function') {
                host.say('Lounge table: opening ' + (best.tip || best.name));
                try { best.act(); } catch (e) {}
            } else {
                host.say('Lounge table: ' + (best.tip || best.name));
            }
        };
        this._radarMoveFn = (ev) => {
            if (this.mode !== 'radar') return;
            const best = this._findBlip(ev);
            this._hoverObj = best;
            const tag = document.getElementById('ltHoverTag');
            if (!tag) return;
            if (best) {
                tag.textContent = (best.tip || best.name).replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
                tag.classList.remove('hidden');
            } else {
                tag.classList.add('hidden');
            }
        };
        this.cv.addEventListener('click', this._radarFn);
        this.cv.addEventListener('pointermove', this._radarMoveFn);
        this.cv.style.cursor = 'crosshair';
    },
    unwireRadar() {
        if (this._radarFn && this.cv) {
            this.cv.removeEventListener('click', this._radarFn);
            this.cv.removeEventListener('pointermove', this._radarMoveFn);
            this.cv.style.cursor = '';
        }
        this._radarFn = null;
        this._radarMoveFn = null;
        this._hoverObj = null;
    }
};
window.openLoungeTable = function () { LoungeTable.open(); };

/* =====================================================================
   5. CINEMA GAMING WALL

   A wall display that launches things that ALREADY EXIST: the arcade's own
   cabinets and this site's own media windows. It is a launcher and a
   screen, not an operating system - CritterOS stays the only one - and it
   hosts no copyrighted film or game media.
   ===================================================================== */
const Cinema = {
    id: 'win-cinema', raf: null, t: 0, cv: null, nowPlaying: null,
    build() {
        const win = makeWindow(this.id, '🎬', 'CINEMA_GAMING_WALL.EXE',
                               'top-14 left-1/2 -translate-x-1/2 w-[94vw] sm:w-[560px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('CINEMA GAMING WALL', 'text-[#ff5fa2]'));

        const screen = el('div', 'bg-black border-2 border-[#ff5fa2] rounded p-2');
        const cv = document.createElement('canvas');
        cv.width = 480; cv.height = 180;
        cv.style.cssText = 'width:100%;height:auto;display:block;image-rendering:pixelated;';
        screen.appendChild(cv);
        b.appendChild(screen);
        this.cv = cv;

        b.appendChild(el('p', 'font-pixel text-[9px] text-[#00f3ff]', 'ARCADE CHANNELS'));
        const games = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2'); games.id = 'cwGames';
        b.appendChild(games);

        b.appendChild(el('p', 'font-pixel text-[9px] text-[#00f3ff]', 'CYBERCRITTERS CHANNELS'));
        const media = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2');
        [['📰 BLOG', 'win-blog'], ['🃏 DECK', 'win-deck'],
         ['🐾 HABITAT', 'win-habitat'], ['🎨 DECOR', 'win-decor'],
         ['❓ FAQ', 'win-faq'], ['📜 HISTORY', 'win-history']].forEach(([lbl, w]) => {
            const t = btn(lbl, 'border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff] hover:text-black');
            t.addEventListener('click', () => {
                if (!document.getElementById(w)) { host.say('That channel is not installed.'); return; }
                this.tune(lbl.replace(/^\S+\s/, ''));
                host.open(w);
            });
            media.appendChild(t);
        });
        b.appendChild(media);

        b.appendChild(simNote(
            'Every channel here opens something this site already has — an arcade cabinet ' +
            'or one of its own windows. The wall hosts no film or game media of its own, and ' +
            'it is a launcher, not a second operating system: CritterOS remains the only one. ' +
            'The lounge attractions — 8-ball, foosball, the hoop cage, the GP circuit and the ' +
            'oche — are deliberately NOT listed here. Each one belongs to its own equipment in ' +
            'the room and is opened by clicking that equipment, so there is one way in to each.'));
        this.fillGames();
        return win;
    },
    /* Only the arcade's own cabinets. This used to walk Object.keys(A.games),
       which made the wall a second launcher for the lounge attractions and the
       pinball table - exactly the duplicate entry point the room is meant to
       own. It now reads the arcade's authoritative menu order, so anything
       that belongs to a piece of equipment in the room cannot appear here. */
    fillGames() {
        const wrap = document.getElementById('cwGames');
        if (!wrap) return;
        wrap.textContent = '';
        const A = window.CyberArcade;
        if (!A || !A.games) {
            wrap.appendChild(el('p', 'font-silk text-[9px] text-[#7a8ba3]', 'Arcade not loaded.'));
            return;
        }
        const list = (typeof A.menuOrder === 'function')
            ? A.menuOrder()
            : Object.keys(A.games).filter((k) => !A.games[k].hidden);
        list.forEach((id) => {
            const d = A.games[id];
            if (!d || d.hidden) return;
            const t = btn((d.icon || '') + ' ' + d.title,
                'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black');
            t.addEventListener('click', () => {
                this.tune(d.title);
                if (d.external) {
                    host.open('win-arcade');
                } else if (typeof window.openCyberArcadeGame === 'function') {
                    window.openCyberArcadeGame(id);
                }
            });
            wrap.appendChild(t);
        });
    },
    tune(name) {
        this.nowPlaying = name;
        host.sfx('powerup');
        host.say('Cinema wall: ' + name);
    },
    open() { this.build(); this.fillGames(); host.open(this.id); this.loop(); },
    loop() {
        if (this.raf) return;
        let last = 0;
        const step = (ts) => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            if (ts - last >= 50) {
                last = ts;
                this.t += 1 / 20; this.draw();
            }
            this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },
    draw() {
        const cv = this.cv; if (!cv) return;
        const x = cv.getContext('2d'), W = cv.width, H = cv.height;
        const g = x.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#120b22'); g.addColorStop(1, '#03060f');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        // scan sweep
        for (let i = 0; i < H; i += 3) {
            x.fillStyle = 'rgba(125,249,255,0.035)'; x.fillRect(0, i, W, 1);
        }
        const beam = (Math.sin(this.t * 0.7) * 0.5 + 0.5) * W;
        const bg = x.createRadialGradient(beam, H / 2, 10, beam, H / 2, W / 2);
        bg.addColorStop(0, 'rgba(255,95,162,.22)'); bg.addColorStop(1, 'rgba(255,95,162,0)');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.font = 'bold 15px monospace'; x.fillStyle = '#ff5fa2';
        x.fillText('CINEMA GAMING WALL', 16, 30);
        x.font = '10px monospace'; x.fillStyle = '#9fe8ff';
        x.fillText(this.nowPlaying ? ('NOW SHOWING · ' + this.nowPlaying)
                                   : 'STANDBY · choose a channel below', 16, 52);
        // a little equaliser strip so the wall reads as alive
        for (let i = 0; i < 40; i++) {
            const h = (0.2 + 0.8 * Math.abs(Math.sin(this.t * 1.7 + i * 0.4))) * 34;
            x.fillStyle = i % 3 ? 'rgba(57,255,20,.55)' : 'rgba(255,225,77,.55)';
            x.fillRect(16 + i * 11, H - 18 - h, 7, h);
        }
    }
};
window.openCinemaWall = function () { Cinema.open(); };

/* =====================================================================
   6. INTERACTIVE FLOORPLAN / MINIMAP

   Generated entirely from the LIVE SCENE: the room extents and every blip
   come from crib3d's own object map and bounding boxes at the moment the
   map is drawn. Nothing here is a hardcoded coordinate copied from the
   demo, whose room was a different size altogether.

   Clicking a blip runs that object's OWN existing interaction - the same
   function a click in the 3D room would run. It never moves, rotates or
   re-fits the camera: the fixed-camera system is left exactly alone.

   It collapses to its title bar so it can sit open in a corner.
   ===================================================================== */
const Floorplan = {
    id: 'win-map', raf: null, t: 0, cv: null, collapsed: false, pts: [], hover: null,
    build() {
        const win = makeWindow(this.id, '🗺️', 'ROOM_FLOORPLAN.EXE',
                               'bottom-16 right-4 sm:right-8 w-[90vw] sm:w-[340px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        // collapse control lives in the title bar, beside the close button
        const bar = win.querySelector('.y2k-titlebar');
        if (bar) {
            const c = el('button',
                'bg-[#00f3ff] text-black font-pixel text-[10px] px-2 py-0.5 border border-white rounded mr-1', '–');
            c.id = 'mapCollapse';
            c.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); });
            bar.insertBefore(c, bar.lastChild);
        }

        const screen = el('div', 'bg-black border-2 border-[#00f3ff] rounded p-1');
        const cv = document.createElement('canvas');
        cv.width = 320; cv.height = 300;
        cv.style.cssText = 'width:100%;height:auto;display:block;image-rendering:pixelated;cursor:crosshair;';
        screen.appendChild(cv);
        b.appendChild(screen);
        this.cv = cv;

        const line = el('p', 'font-pixel text-[9px] text-[#ffe14d] min-h-[14px]'); line.id = 'mapLine';
        b.appendChild(line);
        b.appendChild(simNote(
            'Drawn from the live room: extents and blips are read from the 3D scene each ' +
            'frame, not from fixed coordinates. Clicking a blip runs that object’s own ' +
            'interaction. The camera is never moved or re-framed by this map.'));

        cv.addEventListener('mousemove', (e) => this.onMove(e));
        cv.addEventListener('mouseleave', () => { this.hover = null; });
        cv.addEventListener('click', (e) => this.onClick(e));
        return win;
    },
    open() { this.build(); host.open(this.id); this.loop(); },
    toggle() {
        const win = document.getElementById(this.id);
        if (!win) return;
        this.collapsed = !this.collapsed;
        const b = bodyOf(win);
        if (b) b.style.display = this.collapsed ? 'none' : '';
        const c = document.getElementById('mapCollapse');
        if (c) c.textContent = this.collapsed ? '+' : '–';
        host.sfx('click');
    },
    /* Read the room straight out of the live scene. */
    scan() {
        const out = { min: [Infinity, Infinity], max: [-Infinity, -Infinity], items: [] };
        const objs = window.crib3d && window.crib3d.objects;
        if (!objs) return out;
        objs.forEach((o, name) => {
            if (!o || !o.position) return;
            const x = o.position.x, z = o.position.z;
            if (!isFinite(x) || !isFinite(z)) return;
            out.items.push({
                name, x, z,
                tip: (o.userData && o.userData.tooltip) || name,
                act: o.userData && o.userData.action,
                glow: (o.userData && o.userData.glow) || null
            });
            out.min[0] = Math.min(out.min[0], x); out.max[0] = Math.max(out.max[0], x);
            out.min[1] = Math.min(out.min[1], z); out.max[1] = Math.max(out.max[1], z);
        });
        if (!out.items.length) return out;
        // pad so nothing sits on the border
        const padX = 0.9, padZ = 0.9;
        out.min[0] -= padX; out.max[0] += padX;
        out.min[1] -= padZ; out.max[1] += padZ;
        return out;
    },
    project(cvW, cvH, s) {
        const m = 16;
        const spanX = s.max[0] - s.min[0], spanZ = s.max[1] - s.min[1];
        if (!isFinite(spanX) || spanX <= 0 || spanZ <= 0) return null;
        const k = Math.min((cvW - m * 2) / spanX, (cvH - m * 2 - 14) / spanZ);
        const offX = (cvW - spanX * k) / 2, offZ = (cvH - 14 - spanZ * k) / 2 + 14;
        return { k, toPx: (x, z) => [offX + (x - s.min[0]) * k, offZ + (z - s.min[1]) * k] };
    },
    loop() {
        if (this.raf) return;
        let last = 0;
        const step = (ts) => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            if (ts - last >= 60) {
                last = ts;
                this.t += 1 / 16;
                if (!this.collapsed) this.draw();
            }
            this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },
    draw() {
        const cv = this.cv; if (!cv) return;
        const x = cv.getContext('2d'), W = cv.width, H = cv.height;
        x.fillStyle = '#03080f'; x.fillRect(0, 0, W, H);
        const s = this.scan();
        const pr = this.project(W, H, s);
        x.font = '9px monospace';
        if (!pr) {
            x.fillStyle = '#5f87a6';
            x.fillText('waiting for the room to finish loading…', 12, H / 2);
            this.pts = [];
            return;
        }
        // floor plate + grid at one metre
        const [x0, z0] = pr.toPx(s.min[0], s.min[1]);
        const [x1, z1] = pr.toPx(s.max[0], s.max[1]);
        x.fillStyle = '#061421'; x.fillRect(x0, z0, x1 - x0, z1 - z0);
        x.strokeStyle = '#0e2a40'; x.lineWidth = 1;
        for (let m = Math.ceil(s.min[0]); m <= s.max[0]; m++) {
            const [px] = pr.toPx(m, s.min[1]);
            x.beginPath(); x.moveTo(px, z0); x.lineTo(px, z1); x.stroke();
        }
        for (let m = Math.ceil(s.min[1]); m <= s.max[1]; m++) {
            const [, pz] = pr.toPx(s.min[0], m);
            x.beginPath(); x.moveTo(x0, pz); x.lineTo(x1, pz); x.stroke();
        }
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2;
        x.strokeRect(x0, z0, x1 - x0, z1 - z0);

        // blips
        this.pts = [];
        s.items.forEach((it) => {
            const [px, pz] = pr.toPx(it.x, it.z);
            const live = typeof it.act === 'function';
            const isHover = this.hover === it.name;
            const pulse = live ? 0.5 + 0.5 * Math.sin(this.t * 3 + px * 0.05) : 0;
            x.beginPath();
            x.arc(px, pz, isHover ? 7 : (live ? 4 + pulse * 1.3 : 2.6), 0, 7);
            x.fillStyle = isHover ? '#ffe14d' : (live ? '#39ff14' : '#2d5f7a');
            x.fill();
            if (live) {
                x.strokeStyle = 'rgba(57,255,20,' + (0.25 + pulse * 0.3) + ')';
                x.lineWidth = 1; x.beginPath(); x.arc(px, pz, 8 + pulse * 3, 0, 7); x.stroke();
            }
            this.pts.push({ px, pz, it });
        });

        // legend + scale
        x.fillStyle = '#5f87a6';
        x.fillText('FLOORPLAN · ' + s.items.length + ' objects · ' +
                   (s.max[0] - s.min[0]).toFixed(1) + ' × ' + (s.max[1] - s.min[1]).toFixed(1) + ' m', 8, 11);
        // one-metre scale bar
        x.strokeStyle = '#9fc4dd'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(8, H - 8); x.lineTo(8 + pr.k, H - 8); x.stroke();
        x.fillStyle = '#9fc4dd'; x.fillText('1 m', 10 + pr.k, H - 5);
    },
    pick(ev) {
        if (!this.cv || !this.pts.length) return null;
        const r = this.cv.getBoundingClientRect();
        const sx = this.cv.width / r.width, sy = this.cv.height / r.height;
        const mx = (ev.clientX - r.left) * sx, my = (ev.clientY - r.top) * sy;
        let best = null, bd = 13;
        for (const p of this.pts) {
            const d = Math.hypot(p.px - mx, p.pz - my);
            if (d < bd) { bd = d; best = p.it; }
        }
        return best;
    },
    onMove(ev) {
        const hit = this.pick(ev);
        this.hover = hit ? hit.name : null;
        const line = document.getElementById('mapLine');
        if (line) line.textContent = hit ? hit.tip : '';
        if (this.cv) this.cv.style.cursor = hit ? 'pointer' : 'crosshair';
    },
    onClick(ev) {
        const hit = this.pick(ev);
        if (!hit) return;
        host.sfx('click');
        if (typeof hit.act === 'function') {
            host.say('Floorplan: ' + hit.tip);
            try { hit.act(); } catch (e) {}
        } else {
            host.say('Floorplan: ' + hit.tip + ' (no interaction)');
        }
    }
};
window.openFloorplan = function () { Floorplan.open(); };

/* =====================================================================
   7. SMART LIGHTING - added INTO the existing Decor Studio

   The studio already owns five room themes, an RGB mode/brightness/hue rig
   and the floor-ring glow. Those are left exactly as they are. What was
   genuinely missing is whole-room SCENE PRESETS and a FREE COLOUR PICKER,
   so only those two are added, into the existing win-decor panel. No second
   lighting controller is created, and nothing here recolours an animal or
   any unrelated object - it drives the same three hooks the studio uses.
   ===================================================================== */
const LIGHT_SCENES = [
    { id: 'lounge',  name: 'LOUNGE WARM',   theme: 'wood',   mode: 'static', hue: 0.08, bright: 0.85, speed: 0.08, floor: '#ff9f4d' },
    { id: 'party',   name: 'PARTY PULSE',   theme: 'cyber',  mode: 'cycle',  hue: 0.90, bright: 1.00, speed: 0.22, floor: '#ff2d78' },
    { id: 'cinema',  name: 'CINEMA DIM',    theme: 'ice',    mode: 'static', hue: 0.60, bright: 0.38, speed: 0.06, floor: '#2d6cff' },
    { id: 'focus',   name: 'FOCUS WORK',    theme: 'matrix', mode: 'wave',   hue: 0.30, bright: 0.92, speed: 0.10, floor: '#39ff14' },
    { id: 'sunset',  name: 'SUNSET CHILL',  theme: 'sunset', mode: 'wave',   hue: 0.03, bright: 0.72, speed: 0.09, floor: '#ff5fa2' }
];

const SmartLight = {
    installed: false,
    /* hex -> hue 0..1, so the picker can drive the existing hue-based rig */
    hexHue(hex) {
        const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (!m) return 0.5;
        const r = parseInt(m[1], 16) / 255, g = parseInt(m[2], 16) / 255, b = parseInt(m[3], 16) / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
        if (!d) return 0;
        let h;
        if (mx === r) h = ((g - b) / d) % 6;
        else if (mx === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6; if (h < 0) h += 1;
        return h;
    },
    apply(scene) {
        host.sfx('powerup');
        if (typeof window.setCrib3DTheme === 'function') { try { window.setCrib3DTheme(scene.theme); } catch (e) {} }
        if (typeof window.setCrib3DRGB === 'function') {
            try { window.setCrib3DRGB({ mode: scene.mode, hue: scene.hue, brightness: scene.bright, speed: scene.speed }); } catch (e) {}
        }
        if (typeof window.setCrib3DFloorGlow === 'function') { try { window.setCrib3DFloorGlow(scene.floor); } catch (e) {} }
        if (typeof window.syncDecorStudioUI === 'function') { try { window.syncDecorStudioUI(); } catch (e) {} }
        host.say('Lighting scene: ' + scene.name);
        host.save();
    },
    accent(hex) {
        const hue = this.hexHue(hex);
        if (typeof window.setCrib3DRGB === 'function') { try { window.setCrib3DRGB({ hue: hue }); } catch (e) {} }
        if (typeof window.setCrib3DFloorGlow === 'function') { try { window.setCrib3DFloorGlow(hex); } catch (e) {} }
        const lbl = document.getElementById('accentHexLabel');
        if (lbl) lbl.textContent = hex.toUpperCase();
        if (typeof window.syncDecorStudioUI === 'function') { try { window.syncDecorStudioUI(); } catch (e) {} }
        host.save();
    },
    /* Append a section to the Decor Studio that already exists. If that
       window is not present, nothing is added and nothing breaks. */
    install() {
        if (this.installed) return false;
        const decor = document.getElementById('win-decor');
        if (!decor) return false;
        const host_ = decor.querySelector('[data-smart-light-slot]') ||
                      decor.querySelector('[data-body]') ||
                      decor.querySelector('.p-4, .p-3') || decor;
        const wrap = el('div', 'decor-section flex items-center justify-between gap-2 flex-wrap');
        wrap.style.borderColor = 'rgba(0, 243, 255, 0.35)';
        wrap.id = 'smartLightSection';

        const left = el('div', 'flex items-center gap-1.5');
        left.appendChild(el('span', 'decor-label text-[#00f3ff]', 'ACCENT'));
        const picker = document.createElement('input');
        picker.type = 'color'; picker.value = '#00f3ff'; picker.id = 'accentPicker';
        picker.title = 'Syncs RGB hue and floor ring color together';
        picker.style.cssText = 'width:26px;height:20px;border:1px solid #475569;background:#02111c;padding:0;cursor:pointer;border-radius:3px;';
        picker.addEventListener('input', () => this.accent(picker.value));
        left.appendChild(picker);
        const lbl = el('span', 'font-silk text-[9px] text-[#00f3ff]', '#00F3FF'); lbl.id = 'accentHexLabel';
        left.appendChild(lbl);
        wrap.appendChild(left);

        const swWrap = el('div', 'flex items-center gap-1.5');
        ['#00f3ff', '#39ff14', '#ff2d78', '#f59e0b', '#b36bff'].forEach((hx) => {
            const sw = el('button', 'decor-swatch rounded');
            sw.type = 'button';
            sw.title = 'Accent ' + hx.toUpperCase();
            sw.style.cssText = 'width:18px;height:18px;border:1px solid #64748b;background:' + hx + ';padding:0;';
            sw.addEventListener('click', () => { picker.value = hx; this.accent(hx); });
            swWrap.appendChild(sw);
        });
        wrap.appendChild(swWrap);
        host_.appendChild(wrap);
        // Also attach an Adoptable Pet Spotlight banner button into #win-adopt
        const adoptWin = document.getElementById('win-adopt');
        if (adoptWin && !document.getElementById('adoptSpotlightLaunchRow')) {
            const spotRow = el('div', 'mt-3 pt-3 border-t border-pink-500/40');
            spotRow.id = 'adoptSpotlightLaunchRow';
            const spotBtn = btn("❤️ THIS MONTH'S REAL-LIFE ADOPTABLE PET SPOTLIGHT ↗",
                                'w-full py-2 border-[#ff00a0] bg-[#ff00a0]/20 text-[#fff01f] hover:bg-[#ff00a0] hover:text-white');
            spotBtn.addEventListener('click', () => AdoptSpotlight.open());
            spotRow.appendChild(spotBtn);
            const adoptBody = adoptWin.lastElementChild;
            (adoptBody || adoptWin).appendChild(spotRow);
        }
        this.installed = true;
        return true;
    }
};

/* =====================================================================
   8. LUXURY DECORATIONS - collectible display

   A trophy cabinet for what the player has ACTUALLY done: it reads the
   arcade's own achievement list and high-score table. Nothing is invented
   and nothing is unlocked by opening it. It is a panel rather than new
   furniture because the room has no safely-framed floor left, and because
   the existing bookshelf stays the only bookshelf.
   ===================================================================== */
const Collectibles = {
    id: 'win-trophy',
    build() {
        const win = makeWindow(this.id, '🏆', 'COLLECTIBLE_DISPLAY.EXE',
                               'top-20 left-1/2 -translate-x-1/2 w-[94vw] sm:w-[480px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.appendChild(head('COLLECTIBLE DISPLAY CABINET', 'text-[#ffe14d]'));
        const list = el('div', 'space-y-2'); list.id = 'trophyList';
        b.appendChild(list);
        b.appendChild(simNote(
            'Everything shown is read from the arcade’s own achievement and high-score ' +
            'records. Opening this cabinet unlocks nothing and awards nothing.'));
        return win;
    },
    open() { this.build(); this.fill(); host.open(this.id); },
    fill() {
        const list = document.getElementById('trophyList');
        if (!list) return;
        list.textContent = '';
        const A = window.CyberArcade;
        if (!A) { list.appendChild(el('p', 'font-silk text-[9px] text-[#7a8ba3]', 'Arcade not loaded.')); return; }

        // --- high scores, straight from the arcade's store
        const scores = el('div', 'bg-black border border-[#243b55] rounded p-2 space-y-1');
        scores.appendChild(el('p', 'font-pixel text-[9px] text-[#00f3ff]', 'CABINET RECORDS'));
        let any = false;
        Object.keys(A.games).forEach((id) => {
            let hs = 0;
            try { hs = A.Store.high(id) || 0; } catch (e) { hs = 0; }
            if (!hs) return;
            any = true;
            const r = el('div', 'flex justify-between');
            r.appendChild(el('span', 'font-silk text-[9px] text-[#9fc4dd]', A.games[id].title));
            r.appendChild(el('span', 'font-pixel text-[9px] text-[#ffe14d]', String(hs)));
            scores.appendChild(r);
        });
        if (!any) scores.appendChild(el('p', 'font-silk text-[9px] text-[#7a8ba3]', 'No records yet — play a cabinet.'));
        list.appendChild(scores);

        // --- achievements, straight from the arcade's own list
        const ach = el('div', 'bg-black border border-[#243b55] rounded p-2 space-y-1');
        ach.appendChild(el('p', 'font-pixel text-[9px] text-[#00f3ff]', 'ACHIEVEMENTS'));
        const defs = A.ACHIEVEMENTS || [];
        let won = [];
        try { won = (A.Store.data && A.Store.data.ach) || []; } catch (e) { won = []; }
        if (!defs.length) {
            ach.appendChild(el('p', 'font-silk text-[9px] text-[#7a8ba3]', 'No achievement list available.'));
        } else {
            defs.forEach((d) => {
                const id = d.id || d.key || d.name;
                const got = Array.isArray(won) ? won.indexOf(id) !== -1 : !!(won && won[id]);
                const r = el('div', 'flex justify-between items-center gap-2');
                const n = el('span', 'font-silk text-[9px]', (got ? '★ ' : '☆ ') + (d.name || d.title || id));
                n.style.color = got ? '#ffe14d' : '#4d6578';
                r.appendChild(n);
                if (d.desc) {
                    const dd = el('span', 'font-silk text-[8px] text-right', d.desc);
                    dd.style.color = got ? '#9fc4dd' : '#3d5164';
                    r.appendChild(dd);
                }
                ach.appendChild(r);
            });
        }
        list.appendChild(ach);
    }
};
window.openCollectibles = function () { Collectibles.open(); };

/* =====================================================================
   9. CRITTER CLAW MACHINE — PLAYABLE ARCADE MINI-GAME

   Opened directly by clicking the 3D Cyber-Critter Claw Machine in the room
   (or from the Lounge Hub). Real trolley motion, pendulum cable sway, 3-prong
   claw grab physics, prize drop chute, and a collectible prize shelf. Each
   unique prize pays a one-time discovery bonus through claimOnce (no farming).
   ===================================================================== */
const CLAW_PRIZES = [
    { id: 'iggy',    name: 'MINI IGGY-BYTE',       icon: '🐶', col: '#00f3ff', rim: '#ff00a0', r: 19, tier: 'LEGENDARY' },
    { id: 'koda',    name: 'MINI BLIZZARD-BOLT',   icon: '🐺', col: '#38bdf8', rim: '#e0f2fe', r: 19, tier: 'EPIC' },
    { id: 'getty',   name: 'MINI GEDDY-SPAGHETTI', icon: '🐱', col: '#f97316', rim: '#fde68a', r: 19, tier: 'EPIC' },
    { id: 'hamster', name: 'MINI HAMSTER-PLUMBER', icon: '🐹', col: '#39ff14', rim: '#00f3ff', r: 18, tier: 'RARE' },
    { id: 'bram',    name: 'MINI BRAM-CORE',       icon: '🐻', col: '#f59e0b', rim: '#39ff14', r: 20, tier: 'EPIC' },
    { id: 'spike',   name: 'MINI SPIKE-NODE',      icon: '🦔', col: '#ec4899', rim: '#00f3ff', r: 18, tier: 'RARE' },
    { id: 'orb',     name: 'CYBER DATA ORB',       icon: '🔵', col: '#06b6d4', rim: '#a5f3fc', r: 18, tier: 'COMMON' },
    { id: 'bone',    name: 'CYBER CHEW-BONE',      icon: '🦴', col: '#84cc16', rim: '#ecfccb', r: 18, tier: 'COMMON' },
    { id: 'shield',  name: 'ZERO-TRUST SHIELD',    icon: '🛡️', col: '#10b981', rim: '#39ff14', r: 19, tier: 'RARE' },
    { id: 'trophy',  name: 'GOLDEN PAW TROPHY',    icon: '🏆', col: '#eab308', rim: '#fef08a', r: 19, tier: 'LEGENDARY' },
    { id: 'synth',   name: 'SYNTHWAVE HEADSET',    icon: '🎧', col: '#a855f7', rim: '#f472b6', r: 18, tier: 'RARE' },
    { id: 'glitch',  name: 'GLITCH CORE CUBE',     icon: '⚡', col: '#f43f5e', rim: '#fff01f', r: 18, tier: 'LEGENDARY' }
];

const ClawGame = {
    id: 'win-claw',
    cv: null, raf: null, lastTs: 0, animT: 0,
    state: 'idle',           // idle | lowering | grabbing | lifting | returning | dropping
    clawX: 540, clawY: 118, clawOpen: 1, sway: 0, swayV: 0,
    moveDir: 0, turboSpeed: false,
    streak: 0, drops: 0, charge: 0, winFlashT: 0, shockT: 0, shockX: 0, shockY: 0,
    lastWonPrize: null, drawerOpen: false,
    prizes: [], caught: null, falling: null,
    won: {}, particles: [], floaters: [], stars: [],
    statusText: 'STEER ◀ ▶ OR DRAG ON GLASS  ·  SPACE / DROP CLAW',
    _bgCv: null, _hudCache: null,

    initStars() {
        if (this.stars.length) return;
        for (let i = 0; i < 65; i++) {
            this.stars.push({
                x: (i * 151) % 960,
                y: 66 + ((i * 89) % 420),
                r: (i % 5 === 0) ? 2.1 : 1.1,
                ph: i * 0.73,
                col: i % 4 === 0 ? '#00f3ff' : (i % 4 === 1 ? '#ff7ad8' : (i % 4 === 2 ? '#ffe14d' : '#e2f4ff'))
            });
        }
    },

    resetPile() {
        this.initStars();
        this.prizes = [];
        // Two wide staggered tiers inside the spacious 960x540 cabinet pit (x = 248..892)
        CLAW_PRIZES.forEach((def, i) => {
            const row = i < 6 ? 0 : 1;
            const colIdx = row === 0 ? i : (i - 6);
            const span = row === 0 ? 590 : 520;
            const startX = row === 0 ? 276 : 312;
            const baseR = def.r * 1.48;
            const x = startX + (colIdx / 5) * span + (((i * 29) % 15) - 7);
            const y = row === 0 ? (492 - baseR) : (432 - baseR);
            this.prizes.push({
                ...def, r: baseR,
                x, y, baseY: y, vx: 0, vy: 0,
                phase: i * 0.85, wobble: 0, collected: false
            });
        });
        this.caught = null;
        this.falling = null;
        this.state = 'idle';
        this.clawY = 118;
        this.clawOpen = 1;
        this.setStatus('12 CYBER-CRITTER CAPSULES READY  ·  LINE UP THE LASER!');
        this.renderShelf();
        this.resetClawState(true);
    },

    getPawLogo() {
        if (this._pawLogo) return this._pawLogo;
        const img = new Image();
        img.src = '/images/cyber-paw-logo.png';
        img.onload = () => { this._bgCv = null; };
        this._pawLogo = img;
        return img;
    },

    resetClawState(snapHome) {
        this.state = 'idle';
        this.moveDir = 0;
        this.clawY = 118;
        this.clawOpen = 1;
        this.grabTimer = 0;
        this.dropTimer = 0;
        this.sway = 0;
        this.swayV = 0;
        this.caught = null;
        this.falling = null;
        if (snapHome) this.clawX = 540;
        this.updateHud();
    },

    setStatus(msg) {
        this.statusText = msg;
    },

    getTargetUnderClaw() {
        let best = null, bestDist = 48;
        for (const p of this.prizes) {
            if (p.collected || p === this.caught || p === this.falling) continue;
            const dx = Math.abs(p.x - this.clawX);
            if (dx < bestDist) { bestDist = dx; best = p; }
        }
        return best ? { prize: best, dist: bestDist, pct: Math.round(clamp((1 - bestDist / 48) * 100, 0, 100)) } : null;
    },

    updateHud() {
        const cache = this._hudCache || (this._hudCache = {});
        const deg = this.moveDir * 24;
        if (cache.deg !== deg) {
            cache.deg = deg;
            const stick = document.getElementById('clawJoyStick');
            if (stick) stick.style.transform = 'rotate(' + deg + 'deg)';
        }
        const hyper = this.charge >= 100;
        const dropBtn = document.getElementById('clawDropBtn');
        if (dropBtn && cache.hyper !== hyper) {
            cache.hyper = hyper;
            dropBtn.textContent = hyper ? '⚡ HYPER DROP!' : '▼ DROP CLAW';
            dropBtn.style.borderColor = hyper ? '#fde047' : '#ff7ad8';
            dropBtn.style.background = hyper
                ? 'linear-gradient(180deg, #facc15 0%, #b45309 100%)'
                : 'linear-gradient(180deg, #ff17ab 0%, #9b0062 100%)';
            dropBtn.style.color = hyper ? '#120802' : '#ffffff';
        }
    },

    renderShelf() {
        const pips = document.getElementById('clawPips');
        if (pips) {
            pips.textContent = '';
            CLAW_PRIZES.forEach((def) => {
                const qty = this.won[def.id] || 0;
                const pip = document.createElement('button');
                pip.type = 'button';
                pip.className = 'claw-pip' + (qty > 0 ? ' won' : '');
                pip.title = qty > 0
                    ? (def.name + ' [' + def.tier + '] ×' + qty)
                    : ('??? ' + def.tier + ' — click to view Trophy Case');
                if (qty > 0) {
                    pip.style.borderColor = def.col;
                    pip.style.boxShadow = '0 0 8px ' + def.col + '66';
                }
                const ic = document.createElement('span');
                ic.textContent = def.icon;
                pip.appendChild(ic);
                if (qty > 0) {
                    const q = document.createElement('span');
                    q.className = 'claw-pip-qty';
                    q.textContent = '×' + qty;
                    q.style.color = def.col;
                    pip.appendChild(q);
                }
                pip.addEventListener('click', () => this.toggleDrawer(true));
                pips.appendChild(pip);
            });
        }
        const grid = document.getElementById('clawDrawerGrid');
        if (grid) {
            grid.textContent = '';
            CLAW_PRIZES.forEach((def) => {
                const qty = this.won[def.id] || 0;
                const card = el('div', '');
                card.style.cssText = qty > 0
                    ? ('display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;border:1.5px solid ' + def.col + ';background:linear-gradient(135deg,#0c213b,#050b18);box-shadow:0 0 12px ' + def.col + '33;')
                    : 'display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;border:1.5px solid #1e293b;background:#060a16;opacity:0.6;';
                const ic = document.createElement('span');
                ic.textContent = def.icon;
                ic.style.cssText = 'font-size:22px;line-height:1;' + (qty > 0 ? '' : 'filter:grayscale(1);opacity:0.45;');
                const meta = document.createElement('div');
                const nm = document.createElement('div');
                nm.textContent = qty > 0 ? def.name : '??? LOCKED';
                nm.style.cssText = 'font-family:Silkscreen,monospace;font-size:9px;color:' + (qty > 0 ? '#e6f9ff' : '#64748b') + ';';
                const sub = document.createElement('div');
                sub.textContent = def.tier + (qty > 0 ? (' · ×' + qty) : '');
                sub.style.cssText = 'font-family:monospace;font-size:9px;color:' + (qty > 0 ? def.col : '#475569') + ';';
                meta.appendChild(nm); meta.appendChild(sub);
                card.appendChild(ic); card.appendChild(meta);
                grid.appendChild(card);
            });
        }
        const sumEl = document.getElementById('clawDrawerSummary');
        if (sumEl) {
            sumEl.textContent = Object.keys(this.won).length + ' / ' + CLAW_PRIZES.length + ' COLLECTED';
        }
        this.updateHud();
    },

    toggleDrawer(force) {
        const dr = document.getElementById('clawDrawer');
        if (!dr) return;
        this.drawerOpen = (typeof force === 'boolean') ? force : !this.drawerOpen;
        dr.classList.toggle('hidden', !this.drawerOpen);
        if (this.drawerOpen) this.renderShelf();
    },

    build() {
        const win = makeWindow(this.id, '🧸', 'CYBER_UFO_CLAW_3000.EXE', 'inset-0');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        this._hudCache = {};

        // 1. Full-Screen Canvas Stage (fills ~90% of viewport with crisp 960x540 Cyber UFO arcade cabinet!)
        const stage = document.createElement('div');
        stage.className = 'claw-stage';
        const cv = document.createElement('canvas');
        cv.width = 960; cv.height = 540;
        cv.className = 'claw-canvas';
        stage.appendChild(cv);
        this.cv = cv;
        this._bgCv = null;

        // Optional clean floating Trophy Case Drawer (hidden during play so screen stays pure & clean!)
        const drawer = document.createElement('div');
        drawer.id = 'clawDrawer';
        drawer.className = 'claw-drawer hidden';
        const dHead = document.createElement('div');
        dHead.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(0,243,255,0.35);padding-bottom:8px;';
        const dTitle = document.createElement('span');
        dTitle.textContent = '🏆 TROPHY CASE';
        dTitle.style.cssText = 'font-family:"Press Start 2P",monospace;font-size:11px;color:#00f3ff;';
        const dSum = document.createElement('span');
        dSum.id = 'clawDrawerSummary';
        dSum.style.cssText = 'font-family:Silkscreen,monospace;font-size:10px;color:#fde047;';
        const dClose = document.createElement('button');
        dClose.type = 'button';
        dClose.textContent = '✕ CLOSE';
        dClose.className = 'claw-btn claw-btn-case';
        dClose.style.height = '30px';
        dClose.addEventListener('click', () => this.toggleDrawer(false));
        dHead.appendChild(dTitle); dHead.appendChild(dSum); dHead.appendChild(dClose);
        const dGrid = document.createElement('div');
        dGrid.id = 'clawDrawerGrid';
        dGrid.className = 'claw-drawer-grid';
        drawer.appendChild(dHead); drawer.appendChild(dGrid);
        stage.appendChild(drawer);
        b.appendChild(stage);

        // Direct pointer drag / click-to-aim / double-tap drop right on the glass!
        let draggingClaw = false, lastTapTs = 0;
        const aimClaw = (clientX) => {
            if (this.state !== 'idle') return;
            const rc = this.cv.getBoundingClientRect();
            const scale = Math.min(rc.width / this.cv.width, rc.height / this.cv.height);
            const drawW = this.cv.width * scale;
            const leftOff = rc.left + (rc.width - drawW) * 0.5;
            const normX = ((clientX - leftOff) / Math.max(1, drawW)) * this.cv.width;
            this.clawX = clamp(normX, 248, 892);
        };
        this.cv.addEventListener('pointerdown', (e) => {
            if (this.drawerOpen) return;
            e.preventDefault();
            draggingClaw = true;
            this.cv.setPointerCapture && this.cv.setPointerCapture(e.pointerId);
            aimClaw(e.clientX);
            const nowTs = performance.now();
            if (nowTs - lastTapTs < 280) this.drop();
            lastTapTs = nowTs;
        });
        this.cv.addEventListener('pointermove', (e) => {
            if (!draggingClaw) return;
            e.preventDefault(); aimClaw(e.clientX);
        });
        const stopDrag = () => { draggingClaw = false; };
        this.cv.addEventListener('pointerup', stopDrag);
        this.cv.addEventListener('pointercancel', stopDrag);

        // 2. Single Sleek Arcade Control Rail (pure CSS flexbox — zero bloat, zero scroll!)
        const rail = document.createElement('div');
        rail.className = 'claw-rail';

        const leftGrp = document.createElement('div');
        leftGrp.className = 'claw-group';
        const joyBase = document.createElement('div');
        joyBase.className = 'claw-joy-base';
        const joyStick = document.createElement('div');
        joyStick.id = 'clawJoyStick';
        joyStick.className = 'claw-joy-stick';
        const joyBall = document.createElement('span');
        joyBall.className = 'claw-joy-ball';
        joyStick.appendChild(joyBall);
        joyBase.appendChild(joyStick);
        leftGrp.appendChild(joyBase);

        const mkHold = (label, dir) => {
            const bt = document.createElement('button');
            bt.type = 'button';
            bt.textContent = label;
            bt.className = 'claw-btn claw-btn-move';
            const start = (e) => { e.preventDefault(); this.moveDir = dir; this.updateHud(); };
            const stop = () => { if (this.moveDir === dir) { this.moveDir = 0; this.updateHud(); } };
            bt.addEventListener('pointerdown', start);
            bt.addEventListener('pointerup', stop);
            bt.addEventListener('pointerleave', stop);
            bt.addEventListener('pointercancel', stop);
            return bt;
        };
        leftGrp.appendChild(mkHold('◀ L', -1));
        leftGrp.appendChild(mkHold('R ▶', 1));
        rail.appendChild(leftGrp);

        const dropBtn = document.createElement('button');
        dropBtn.type = 'button';
        dropBtn.id = 'clawDropBtn';
        dropBtn.textContent = '▼ DROP CLAW';
        dropBtn.className = 'claw-btn claw-btn-drop';
        dropBtn.addEventListener('click', () => this.drop());
        rail.appendChild(dropBtn);

        const rightGrp = document.createElement('div');
        rightGrp.className = 'claw-group';
        const pips = document.createElement('div');
        pips.id = 'clawPips';
        pips.className = 'claw-pips';
        rightGrp.appendChild(pips);

        const spdBtn = document.createElement('button');
        spdBtn.type = 'button';
        spdBtn.textContent = '⚡ STD';
        spdBtn.className = 'claw-btn claw-btn-util';
        spdBtn.addEventListener('click', () => {
            this.turboSpeed = !this.turboSpeed;
            spdBtn.textContent = this.turboSpeed ? '⚡ TURBO' : '⚡ STD';
            host.sfx('click');
        });
        const restockBtn = document.createElement('button');
        restockBtn.type = 'button';
        restockBtn.textContent = '↻';
        restockBtn.title = 'Restock all 12 capsules';
        restockBtn.className = 'claw-btn claw-btn-util claw-btn-gold';
        restockBtn.addEventListener('click', () => { host.sfx('click'); this.resetPile(); });
        rightGrp.appendChild(spdBtn);
        rightGrp.appendChild(restockBtn);
        rail.appendChild(rightGrp);
        b.appendChild(rail);

        this.resetPile();

        // Keyboard controls active only while Claw window is visible
        if (!this._keyWired) {
            this._keyWired = true;
            window.addEventListener('keydown', (e) => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) return;
                const tag = (document.activeElement && document.activeElement.tagName) || '';
                if (tag === 'INPUT' || tag === 'TEXTAREA') return;
                if (e.key === 'Escape') {
                    if (this.drawerOpen) { this.toggleDrawer(false); }
                    else { this.moveDir = 0; host.close(this.id); }
                    e.preventDefault();
                } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { this.moveDir = -1; this.updateHud(); e.preventDefault(); }
                else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { this.moveDir = 1; this.updateHud(); e.preventDefault(); }
                else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
                    if (!this.drawerOpen) this.drop();
                    e.preventDefault();
                }
            });
            window.addEventListener('keyup', (e) => {
                if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && this.moveDir === -1) { this.moveDir = 0; this.updateHud(); }
                if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && this.moveDir === 1) { this.moveDir = 0; this.updateHud(); }
            });
            window.addEventListener('blur', () => {
                if (this.moveDir !== 0) { this.moveDir = 0; this.updateHud(); }
            });
        }
        return win;
    },

    open() {
        this.build();
        this.toggleDrawer(false);
        this.resetClawState(true);
        host.open(this.id);
        this.loop();
    },

    drop() {
        if (this.state === 'resetting') {
            this.state = 'idle';
            this.clawY = 118;
            this.clawOpen = 1;
            this.sway = 0;
            this.swayV = 0;
        }
        if (this.state !== 'idle') return;
        const remaining = this.prizes.filter((p) => !p.collected);
        if (!remaining.length) {
            this.resetPile();
            return;
        }
        this.drops++;
        this.state = 'lowering';
        this.moveDir = 0;
        this.clawOpen = 1;
        host.sfx('click');
        this.setStatus(this.charge >= 100 ? 'HYPER-GRIP ENGAGED — GUARANTEED LOCK!' : 'WINCH ENGAGED — LOWERING PINCERS…');
        this.updateHud();
    },

    spawnSparkles(x, y, col, count) {
        const n = count || 34;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 70 + Math.random() * 230;
            this.particles.push({
                x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
                life: 1, col: i % 4 === 0 ? '#fde047' : (i % 4 === 1 ? col : (i % 4 === 2 ? '#00f3ff' : '#ff00a0')),
                sz: 3 + Math.random() * 4.5
            });
        }
    },

    addFloater(x, y, text, col) {
        this.floaters.push({ x, y, text, col: col || '#ffe14d', life: 1.6 });
    },

    step(dt) {
        this.animT += dt;
        if (this.winFlashT > 0) this.winFlashT = Math.max(0, this.winFlashT - dt);
        if (this.shockT > 0) this.shockT = Math.max(0, this.shockT - dt * 2.2);
        const MIN_X = 248, MAX_X = 892, CHUTE_X = 118, TOP_Y = 118, FLOOR_Y = 492;
        const spdMul = this.turboSpeed ? 1.55 : 1.0;

        // Smooth trolley motion + realistic damped pendulum cable sway
        let accel = 0;
        if (this.state === 'idle' && this.moveDir !== 0) {
            const prevX = this.clawX;
            this.clawX = clamp(this.clawX + this.moveDir * 355 * spdMul * dt, MIN_X, MAX_X);
            accel = (this.clawX - prevX) / Math.max(dt, 0.01);
        }
        this.swayV += (-this.sway * 18 - this.swayV * 4.2 - accel * 0.008) * dt;
        this.sway += this.swayV * dt;

        // Gentle capsule wobble settling
        for (const p of this.prizes) {
            if (p.wobble > 0) p.wobble = Math.max(0, p.wobble - dt * 3.5);
        }

        if (this.state === 'lowering') {
            this.clawY += 320 * spdMul * dt;
            let hitY = FLOOR_Y - 34;
            let best = null, bestDist = 48;
            for (const p of this.prizes) {
                if (p.collected) continue;
                const dx = Math.abs(p.x - this.clawX);
                if (dx < bestDist && this.clawY + 34 >= p.y - p.r * 0.65) {
                    bestDist = dx; best = p; hitY = Math.min(hitY, p.y - 14);
                }
            }
            if (this.clawY >= hitY) {
                this.clawY = hitY;
                this.state = 'grabbing';
                this.grabTimer = 0.30;
                // Nudge nearby capsules for tactile arcade weight!
                for (const p of this.prizes) {
                    if (!p.collected && Math.abs(p.x - this.clawX) < 88 && Math.abs(p.y - this.clawY) < 95) {
                        p.wobble = 1.0;
                    }
                }
                const hyper = this.charge >= 100;
                if (best && bestDist <= 42) {
                    const edgeFactor = 1 - (bestDist / 48);
                    const odds = hyper ? 1.0 : (0.60 + edgeFactor * 0.38);
                    if (Math.random() < odds) {
                        this.caught = best;
                        this.charge = hyper ? 0 : Math.min(100, this.charge + 25);
                        this.shockX = best.x; this.shockY = best.y; this.shockT = 1.0;
                        this.setStatus((hyper ? '⚡ HYPER-LOCKED ' : 'LOCKED ONTO ') + best.icon + ' ' + best.name + '!');
                        this.spawnSparkles(best.x, best.y, best.col, 24);
                        this.addFloater(best.x, best.y - 28, hyper ? 'HYPER GRAB!' : 'GRABBED!', hyper ? '#fde047' : '#39ff14');
                        host.sfx('coin');
                    } else {
                        this.streak = 0;
                        this.charge = Math.min(100, this.charge + 25);
                        this.setStatus('SLIPPED! +25% HYPER-GRIP CHARGED  ·  AIM DEAD-CENTER!');
                        this.addFloater(this.clawX, this.clawY - 10, 'SLIP! +25%⚡', '#ff5fa2');
                        host.sfx('glitch');
                    }
                } else {
                    this.streak = 0;
                    this.charge = Math.min(100, this.charge + 25);
                    this.setStatus('MISSED! +25% HYPER-GRIP CHARGED  ·  LINE UP THE GREEN LASER!');
                    this.addFloater(this.clawX, this.clawY - 10, '+25% CHARGE', '#00f3ff');
                    host.sfx('glitch');
                }
                this.updateHud();
            }
        } else if (this.state === 'grabbing') {
            this.clawOpen = Math.max(0.14, this.clawOpen - dt * 4.8);
            this.grabTimer -= dt;
            if (this.grabTimer <= 0) this.state = 'lifting';
        } else if (this.state === 'lifting') {
            this.clawY -= 270 * spdMul * dt;
            if (this.caught) {
                this.caught.x += (this.clawX - this.caught.x) * Math.min(1, dt * 14);
                this.caught.y = this.clawY + 42;
            }
            if (this.clawY <= TOP_Y) {
                this.clawY = TOP_Y;
                this.state = this.caught ? 'returning' : 'idle';
                if (!this.caught) this.clawOpen = 1;
                this.updateHud();
            }
        } else if (this.state === 'returning') {
            const dx = CHUTE_X - this.clawX;
            const mv = Math.sign(dx) * Math.min(Math.abs(dx), 340 * spdMul * dt);
            this.clawX += mv;
            if (this.caught) {
                this.caught.x = this.clawX;
                this.caught.y = this.clawY + 42;
            }
            if (Math.abs(this.clawX - CHUTE_X) < 3) {
                this.clawX = CHUTE_X;
                this.state = 'dropping';
                this.dropTimer = 0;
                this.falling = this.caught;
                this.caught = null;
                if (this.falling) { this.falling.vx = 0; this.falling.vy = 60; this.falling.bounces = 0; }
                this.updateHud();
            }
        } else if (this.state === 'dropping') {
            this.clawOpen = Math.min(1, this.clawOpen + dt * 5.2);
            this.dropTimer = (this.dropTimer || 0) + dt;
            if (this.falling) {
                this.falling.vy += 1280 * dt;
                this.falling.y += this.falling.vy * dt;
                const restY = FLOOR_Y - 22;
                if (this.falling.y >= restY) {
                    this.falling.y = restY;
                    if (!this.falling.bounces && this.dropTimer < 1.2) {
                        this.falling.vy = -Math.min(280, Math.abs(this.falling.vy) * 0.30);
                        this.falling.bounces = 1;
                        this.spawnSparkles(CHUTE_X, FLOOR_Y - 36, this.falling.col, 18);
                        host.sfx('blip');
                    } else {
                        // Always settle and collect cleanly on second floor contact (never fall through!)
                        const prize = this.falling;
                        prize.collected = true;
                        this.falling = null;
                        this.won[prize.id] = (this.won[prize.id] || 0) + 1;
                        this.streak++;
                        this.winFlashT = 2.4;
                        this.shockX = CHUTE_X; this.shockY = FLOOR_Y - 40; this.shockT = 1.0;
                        this.lastWonPrize = prize;
                        this.spawnSparkles(CHUTE_X, FLOOR_Y - 40, prize.col, 52);
                        const paid = host.claim('claw-prize-' + prize.id, 10);
                        this.addFloater(CHUTE_X + 120, 290, '★ ' + prize.name + (paid ? ' +' + paid + ' BITZ!' : ' ★'), '#fde047');
                        host.sfx('powerup');
                        this.setStatus('★ WON ' + prize.icon + ' ' + prize.name + ' [' + prize.tier + ']' + (paid ? (' +' + paid + ' BITZ!') : ''));
                        host.say('Critter Claw: won ' + prize.name + '!');
                        this.renderShelf();
                        host.save();
                        // Begin smooth automatic home-reset while resetting claw mechanism immediately
                        this.clawY = TOP_Y;
                        this.clawOpen = 1;
                        this.caught = null;
                        this.grabTimer = 0;
                        this.dropTimer = 0;
                        this.moveDir = 0;
                        this.sway = 0;
                        this.swayV = 0;
                        this.state = 'resetting';
                        this.updateHud();
                    }
                } else if (this.dropTimer > 2.2) {
                    // Failsafe: never hang in 'dropping'
                    const prize = this.falling;
                    prize.collected = true;
                    this.falling = null;
                    this.won[prize.id] = (this.won[prize.id] || 0) + 1;
                    this.streak++;
                    this.renderShelf();
                    host.save();
                    this.resetClawState(true);
                }
            } else {
                this.resetClawState(false);
                this.state = 'resetting';
            }
        } else if (this.state === 'resetting') {
            this.clawOpen = Math.min(1, this.clawOpen + dt * 5.0);
            this.clawY = TOP_Y;
            const HOME_X = 540;
            const dx = HOME_X - this.clawX;
            const mv = Math.sign(dx) * Math.min(Math.abs(dx), 620 * spdMul * dt);
            this.clawX += mv;
            // Allow immediate player override so resetting never blocks replay
            if (Math.abs(this.clawX - HOME_X) < 4 || this.moveDir !== 0) {
                if (this.moveDir === 0) this.clawX = HOME_X;
                this.state = 'idle';
                this.clawOpen = 1;
                this.sway = 0;
                this.swayV = 0;
                this.dropTimer = 0;
                const remaining = this.prizes.filter((p) => !p.collected).length;
                if (remaining === 0) {
                    this.setStatus('🏆 ALL 12 PRIZES CLEARED! DROP OR ↻ TO RESTOCK!');
                }
                this.updateHud();
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.vy += 420 * dt;
            pt.x += pt.vx * dt; pt.y += pt.vy * dt;
            pt.life -= dt * 1.15;
            if (pt.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floaters.length - 1; i >= 0; i--) {
            const fl = this.floaters[i];
            fl.y -= 48 * dt;
            fl.life -= dt;
            if (fl.life <= 0) this.floaters.splice(i, 1);
        }
    },

    getBackdropCanvas(W, H) {
        if (this._bgCv && this._bgCv.width === W && this._bgCv.height === H) return this._bgCv;
        const off = document.createElement('canvas');
        off.width = W; off.height = H;
        const c = off.getContext('2d');
        // Deep architectural dark-slate arcade glass backdrop with subtle mirrored perspective chamber
        const bg = c.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#050b18'); bg.addColorStop(0.5, '#0b1428'); bg.addColorStop(1, '#060c18');
        c.fillStyle = bg; c.fillRect(0, 0, W, H);
        // Back wall recessed anodized flute paneling
        for (let fx = 64; fx < W - 64; fx += 36) {
            c.fillStyle = (fx / 36) % 2 === 0 ? 'rgba(148,163,184,0.035)' : 'rgba(2,6,18,0.22)';
            c.fillRect(fx, 86, 18, 372);
        }
        // Perspective chrome/obsidian inner side walls (adds physical 3D cabinet depth!)
        const sideL = c.createLinearGradient(28, 0, 74, 0);
        sideL.addColorStop(0, '#091122'); sideL.addColorStop(0.7, '#111d34'); sideL.addColorStop(1, '#070e1c');
        c.fillStyle = sideL;
        c.beginPath(); c.moveTo(28, 66); c.lineTo(76, 92); c.lineTo(76, 456); c.lineTo(28, H - 38); c.closePath(); c.fill();
        const sideR = c.createLinearGradient(W - 74, 0, W - 28, 0);
        sideR.addColorStop(0, '#070e1c'); sideR.addColorStop(0.3, '#111d34'); sideR.addColorStop(1, '#091122');
        c.fillStyle = sideR;
        c.beginPath(); c.moveTo(W - 28, 66); c.lineTo(W - 76, 92); c.lineTo(W - 76, 456); c.lineTo(W - 28, H - 38); c.closePath(); c.fill();

        // Ambient cabinet side wash (cyan right, rose left)
        const washL = c.createRadialGradient(140, 380, 20, 140, 380, 340);
        washL.addColorStop(0, 'rgba(244,63,142,0.18)'); washL.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = washL; c.fillRect(0, 0, W, H);
        const washR = c.createRadialGradient(780, 180, 20, 780, 180, 360);
        washR.addColorStop(0, 'rgba(34,211,238,0.16)'); washR.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = washR; c.fillRect(0, 0, W, H);

        // Brushed dark-anodized cabinet structural side pillars & inner back-panel bevel
        c.fillStyle = '#070c16';
        c.fillRect(0, 58, 28, H - 58); c.fillRect(W - 28, 58, 28, H - 58);
        c.strokeStyle = 'rgba(148,163,184,0.24)'; c.lineWidth = 1.5;
        c.strokeRect(28, 66, W - 56, H - 104);
        c.strokeStyle = 'rgba(34,211,238,0.18)'; c.lineWidth = 1.2;
        c.strokeRect(76, 92, W - 152, 364);
        [[0, 58, 28, 66], [W, 58, W - 28, 66], [28, 66, 76, 92], [W - 28, 66, W - 76, 92], [28, H - 38, 76, 456], [W - 28, H - 38, W - 76, 456]].forEach(([x1, y1, x2, y2]) => {
            c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        });
        // Subtle precision grid & portal halo on back glass
        c.strokeStyle = 'rgba(34,211,238,0.065)'; c.lineWidth = 1;
        for (let gx = 76; gx <= W - 76; gx += 48) { c.beginPath(); c.moveTo(gx, 92); c.lineTo(gx, 456); c.stroke(); }
        for (let gy = 92; gy <= 456; gy += 48) { c.beginPath(); c.moveTo(76, gy); c.lineTo(W - 76, gy); c.stroke(); }
        c.strokeStyle = 'rgba(139,92,246,0.24)'; c.lineWidth = 2;
        c.beginPath(); c.arc(540, 268, 128, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(0,243,255,0.22)'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(540, 268, 148, 0, Math.PI * 2); c.stroke();
        // Official CyberCritters Paw Logo watermark (no generic paw substitute!)
        const pawImg = this.getPawLogo();
        if (pawImg && pawImg.complete && pawImg.naturalWidth > 0) {
            const aspect = pawImg.naturalWidth / pawImg.naturalHeight;
            const lh = 136, lw = lh * aspect;
            c.save();
            c.globalAlpha = 0.16;
            c.drawImage(pawImg, 540 - lw / 2, 268 - lh / 2, lw, lh);
            c.restore();
        }
        // Sleek integrated dark-glass Marquee Crown Header Bar
        const mG = c.createLinearGradient(0, 0, 0, 62);
        mG.addColorStop(0, '#0f172a'); mG.addColorStop(1, '#09101d');
        c.fillStyle = mG; c.fillRect(0, 0, W, 60);
        const ruleG = c.createLinearGradient(0, 0, W, 0);
        ruleG.addColorStop(0, '#22d3ee'); ruleG.addColorStop(0.5, '#f472b6'); ruleG.addColorStop(1, '#a3e635');
        c.fillStyle = ruleG; c.fillRect(0, 58, W, 2.5);
        // Overhead spotlight cans inside ceiling soffit
        for (const sx of [165, 395, 625, 815]) {
            c.fillStyle = '#0f172a'; c.fillRect(sx - 18, 86, 36, 10);
            c.fillStyle = 'rgba(207,250,254,0.85)'; c.fillRect(sx - 12, 95, 24, 3);
        }
        // Dual-Rail Brushed Chrome Overhead Gantry Track + End Pulley Mounts
        const rG = c.createLinearGradient(0, 66, 0, 86);
        rG.addColorStop(0, '#1e293b'); rG.addColorStop(0.42, '#e2e8f0'); rG.addColorStop(0.65, '#94a3b8'); rG.addColorStop(1, '#0f172a');
        c.fillStyle = rG; c.fillRect(28, 68, W - 56, 16);
        c.fillStyle = '#0f172a'; c.fillRect(36, 73, W - 72, 4); // timing belt channel
        c.fillStyle = '#22d3ee'; c.fillRect(28, 84, W - 56, 2.5);
        [38, W - 38].forEach((px) => {
            c.fillStyle = '#334155'; c.beginPath(); c.arc(px, 76, 9, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#94a3b8'; c.beginPath(); c.arc(px, 76, 4.5, 0, Math.PI * 2); c.fill();
        });
        // Stepped Prize Showcase Riser + Tufted Prize Pit Deck with perspective bevel trim
        const rDeck = c.createLinearGradient(0, 454, 0, 494);
        rDeck.addColorStop(0, '#0d192b'); rDeck.addColorStop(1, '#12223a');
        c.fillStyle = rDeck; c.fillRect(76, 456, W - 152, 38);
        c.fillStyle = 'rgba(0,243,255,0.22)'; c.fillRect(76, 456, W - 152, 2);
        const fG = c.createLinearGradient(0, 492, 0, H);
        fG.addColorStop(0, '#132033'); fG.addColorStop(1, '#080e18');
        c.fillStyle = fG; c.fillRect(204, 492, W - 232, 48);
        c.fillStyle = '#a3e635'; c.fillRect(204, 492, W - 232, 3);
        c.fillStyle = 'rgba(148,163,184,0.24)';
        for (let tx = 240; tx < W - 44; tx += 64) { c.fillRect(tx, 504, 2, 12); }
        this._bgCv = off;
        return off;
    },

    draw() {
        const cv = this.cv; if (!cv) return;
        const c = cv.getContext('2d'), W = cv.width, H = cv.height;
        const T = this.animT;
        const hyper = this.charge >= 100;

        c.drawImage(this.getBackdropCanvas(W, H), 0, 0);

        // Twinkling deep-space stars inside the cabinet glass
        for (const st of this.stars) {
            c.globalAlpha = 0.28 + 0.52 * Math.abs(Math.sin(T * 1.9 + st.ph));
            c.fillStyle = st.col;
            c.beginPath(); c.arc(st.x, st.y, st.r, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;

        // Integrated Live HUD in the Top Marquee Crown with official CyberCritter Paw Logo!
        const pawCrown = this.getPawLogo();
        let txtX = 22;
        if (pawCrown && pawCrown.complete && pawCrown.naturalWidth > 0) {
            const aspect = pawCrown.naturalWidth / pawCrown.naturalHeight;
            const lh = 42, lw = lh * aspect;
            c.drawImage(pawCrown, 14, 8, lw, lh);
            txtX = 14 + lw + 10;
        }
        const tgtCrown = this.getTargetUnderClaw();
        c.textBaseline = 'middle';
        c.textAlign = 'left';
        c.fillStyle = '#00e8ff'; c.font = 'bold 9.5px monospace';
        c.fillText('CYBERCRITTERS 2.0  ·  UFO CATCHER 3000', txtX, 16);
        c.fillStyle = '#f8fafc'; c.font = 'bold 17px monospace';
        c.fillText('CRITTER CLAW', txtX, 36);
        if (tgtCrown && this.state === 'idle' && tgtCrown.pct >= 45) {
            const tc = tgtCrown.prize.col || '#00e8ff';
            c.fillStyle = tc; c.font = 'bold 11px monospace';
            c.fillText('▸ LOCKED: ' + tgtCrown.prize.icon + ' ' + tgtCrown.prize.name + ' [' + tgtCrown.prize.tier + ']', txtX + 148, 36);
        } else {
            c.fillStyle = this.state === 'resetting' ? '#34d399' : '#94a3b8';
            c.font = 'bold 10.5px monospace';
            const stMsg = this.state === 'resetting' ? 'RESETTING CLAW TO HOME...' : String(this.statusText || '').slice(0, 40);
            c.fillText('· ' + stMsg, txtX + 148, 36);
        }

        // Right-side pill telemetry chips: FREE PLAY, PRIZES, STREAK + segmented HYPER-GRIP bar
        const got = Object.keys(this.won).length;
        const drawChip = (cx, cy, cw, ch, strokeCol, txt, txtCol) => {
            c.fillStyle = 'rgba(11,16,27,0.92)';
            c.strokeStyle = strokeCol; c.lineWidth = 1.3;
            c.beginPath(); c.roundRect(cx, cy, cw, ch, 6); c.fill(); c.stroke();
            c.fillStyle = txtCol; c.font = 'bold 11px monospace'; c.textAlign = 'center';
            c.fillText(txt, cx + cw / 2, cy + ch / 2 + 0.5);
        };
        drawChip(W - 352, 8, 122, 22, 'rgba(52,211,153,0.55)', 'FREE PLAY · 0 BZ', '#6ee7b7');
        drawChip(W - 222, 8, 118, 22, 'rgba(0,232,255,0.55)',  'PRIZES ' + got + '/' + CLAW_PRIZES.length, '#e0f2fe');
        drawChip(W - 96,  8, 76,  22, 'rgba(251,191,36,0.55)', '🔥 ' + this.streak, '#fde047');

        // Segmented Hyper-Grip Magnet Capacitor bar
        const bx = W - 222, by = 36, bw = 202, bh = 14;
        c.fillStyle = '#060911';
        c.beginPath(); c.roundRect(bx, by, bw, bh, 4); c.fill();
        c.strokeStyle = hyper ? '#fde047' : 'rgba(139,92,246,0.65)'; c.lineWidth = 1.4; c.stroke();
        const segs = 12, segGap = 2.5, segW = (bw - 6 - segGap * (segs - 1)) / segs;
        const litSegs = Math.round((this.charge / 100) * segs);
        for (let si = 0; si < segs; si++) {
            const sx = bx + 3 + si * (segW + segGap);
            if (si < litSegs) {
                c.fillStyle = hyper ? '#fde047' : (si > 7 ? '#ec4899' : (si > 3 ? '#8b5cf6' : '#00e8ff'));
            } else {
                c.fillStyle = 'rgba(51,65,85,0.45)';
            }
            c.fillRect(sx, by + 3, segW, bh - 6);
        }
        c.textAlign = 'right';
        c.fillStyle = hyper ? '#fde047' : '#94a3b8'; c.font = 'bold 10px monospace';
        c.fillText(hyper ? '⚡ HYPER READY' : ('HYPER ' + this.charge + '%'), bx - 8, 43);

        // Vertical chasing RGB neon LED pillar strips along left & right cabinet walls
        for (let i = 0; i < 14; i++) {
            const ly = 96 + i * 28;
            const lit = (i === Math.floor(T * 10) % 14) || this.winFlashT > 0;
            const col = this.winFlashT > 0
                ? ['#ff00a0', '#00f3ff', '#39ff14', '#ffe14d'][(i + Math.floor(T * 14)) % 4]
                : (i % 2 ? '#00f3ff' : '#ff00a0');
            c.fillStyle = col;
            c.globalAlpha = lit ? 0.95 : 0.28;
            c.fillRect(8, ly, 10, 16);
            c.fillRect(W - 18, ly, 10, 16);
        }
        c.globalAlpha = 1;

        // Chasing marquee bulbs along overhead rail + animated timing belt notches
        for (let b = 0; b < 24; b++) {
            const rx = 44 + b * 38;
            const on = (b === Math.floor(T * 11) % 24) || this.winFlashT > 0;
            c.fillStyle = on ? '#ffe14d' : 'rgba(255,0,160,0.45)';
            c.beginPath(); c.arc(rx, 62, on ? 4.2 : 2.6, 0, Math.PI * 2); c.fill();
        }
        const beltPhase = ((this.clawX * 0.65) % 14 + 14) % 14;
        c.fillStyle = 'rgba(148,163,184,0.35)';
        for (let tx = 48 + beltPhase; tx < W - 48; tx += 14) {
            c.fillRect(tx, 73.5, 4, 3);
        }

        // Dynamic glossy cabinet glass sheen + Moving Overhead Spotlight Cone shining down onto the capsules!
        const gSheen = c.createLinearGradient(0, 68, W * 0.42, H - 30);
        gSheen.addColorStop(0, 'rgba(255,255,255,0.06)'); gSheen.addColorStop(0.28, 'rgba(255,255,255,0.0)');
        gSheen.addColorStop(0.75, 'rgba(0,243,255,0.025)'); gSheen.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gSheen; c.fillRect(20, 68, W - 40, H - 90);
        const spG = c.createLinearGradient(this.clawX, 86, this.clawX, 492);
        spG.addColorStop(0, hyper ? 'rgba(250,204,21,0.20)' : 'rgba(0,243,255,0.16)');
        spG.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = spG;
        c.beginPath();
        c.moveTo(this.clawX - 30, 86);
        c.lineTo(this.clawX + 30, 86);
        c.lineTo(this.clawX + 142, 492);
        c.lineTo(this.clawX - 142, 492);
        c.closePath(); c.fill();

        // Illuminated Acrylic Prize Chute (Left Side) with optical drop sensor beam
        const chuteGlow = this.winFlashT > 0 ? (0.36 + Math.sin(T * 22) * 0.16) : 0.12;
        c.fillStyle = this.winFlashT > 0 ? `rgba(57,255,20,${chuteGlow})` : 'rgba(0,243,255,0.11)';
        c.fillRect(32, 290, 170, 240);
        c.fillStyle = 'rgba(255,0,160,0.24)'; c.fillRect(198, 290, 10, 240);
        c.strokeStyle = '#ff00a0'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(203, 290); c.lineTo(203, 530); c.stroke();
        c.fillStyle = '#ff7ad8'; c.beginPath(); c.arc(203, 290, 7, 0, Math.PI * 2); c.fill();
        // Infrared chute sensor beam + emitters
        c.strokeStyle = this.winFlashT > 0 ? 'rgba(57,255,20,0.9)' : 'rgba(244,63,142,0.45)';
        c.lineWidth = this.winFlashT > 0 ? 3 : 1.5;
        c.beginPath(); c.moveTo(36, 405); c.lineTo(196, 405); c.stroke();
        [36, 196].forEach(sx => {
            c.fillStyle = this.winFlashT > 0 ? '#39ff14' : '#f43f8e';
            c.beginPath(); c.arc(sx, 405, 4, 0, Math.PI * 2); c.fill();
        });
        for (let ch = 0; ch < 4; ch++) {
            const cy = 330 + ch * 42 + ((T * 52) % 42);
            c.strokeStyle = this.winFlashT > 0 ? '#39ff14' : 'rgba(0,243,255,0.52)';
            c.lineWidth = 3.5;
            c.beginPath(); c.moveTo(86, cy); c.lineTo(118, cy + 16); c.lineTo(150, cy); c.stroke();
        }
        c.fillStyle = this.winFlashT > 0 ? '#39ff14' : '#7df9ff';
        c.font = 'bold 16px monospace'; c.textAlign = 'center';
        c.fillText(this.winFlashT > 0 ? '★ WINNER! ★' : 'PRIZE CHUTE', 118, 314);

        // Precision Laser Targeting Reticle
        const tgt = this.getTargetUnderClaw();
        if (this.state === 'idle') {
            const locked = tgt && tgt.pct >= 62;
            const beamCol = hyper ? '#fde047' : (locked ? '#39ff14' : '#ff00a0');
            c.save();
            c.strokeStyle = beamCol;
            c.globalAlpha = locked || hyper ? 0.72 : 0.35;
            c.setLineDash([8, 7]); c.lineWidth = locked || hyper ? 3 : 2;
            c.beginPath(); c.moveTo(this.clawX, this.clawY + 42); c.lineTo(this.clawX, 490); c.stroke();
            c.setLineDash([]);
            c.beginPath(); c.ellipse(this.clawX, 490, locked ? 30 + Math.sin(T * 14) * 5 : 22, 7, 0, 0, Math.PI * 2); c.stroke();
            c.restore();
            if (locked) {
                c.fillStyle = hyper ? '#fde047' : '#39ff14';
                c.font = 'bold 14px monospace'; c.textAlign = 'center';
                c.fillText((hyper ? 'HYPER ' : 'LOCK ') + tgt.pct + '%', this.clawX, this.clawY + 72);
            }
        }

        // Expanding shockwave ring on grab / win
        if (this.shockT > 0) {
            c.save();
            c.globalAlpha = this.shockT * 0.85;
            c.strokeStyle = hyper ? '#fde047' : '#39ff14';
            c.lineWidth = 4;
            c.beginPath(); c.arc(this.shockX, this.shockY, (1 - this.shockT) * 140 + 24, 0, Math.PI * 2); c.stroke();
            c.restore();
        }

        // Showcase Two-Tone Crystal-Dome Gachapon Capsules with Inner Figurine Glow
        const drawPrize = (p) => {
            const bob = (p === this.caught || p === this.falling) ? 0 : Math.sin(T * 2.1 + p.phase) * 2.0;
            const wob = p.wobble > 0 ? Math.sin(T * 38 + p.phase) * p.wobble * 4.5 : 0;
            const px = p.x + wob, py = p.y + bob;
            c.save();
            if (p !== this.caught && p !== this.falling) {
                c.fillStyle = 'rgba(0,0,0,0.52)';
                c.beginPath(); c.ellipse(px, p.baseY + p.r - 1, p.r * 0.90, 6.5, 0, 0, Math.PI * 2); c.fill();
            }
            c.translate(px, py);
            if (p.tier === 'LEGENDARY') {
                c.strokeStyle = `rgba(254,240,138,${0.55 + Math.sin(T * 6 + p.phase) * 0.35})`;
                c.lineWidth = 3.5;
                c.beginPath(); c.arc(0, 0, p.r + 5.5, 0, Math.PI * 2); c.stroke();
            }
            // Lower colored anodized capsule cup
            const lowG = c.createRadialGradient(-p.r * 0.25, p.r * 0.15, 2, 0, 0, p.r);
            lowG.addColorStop(0, p.col); lowG.addColorStop(0.65, p.col); lowG.addColorStop(1, '#070b18');
            c.fillStyle = lowG;
            c.beginPath(); c.arc(0, 0, p.r, 0, Math.PI); c.closePath(); c.fill();
            // Upper transparent crystal showcase dome
            const topG = c.createRadialGradient(-p.r * 0.3, -p.r * 0.45, 2, 0, 0, p.r);
            topG.addColorStop(0, 'rgba(255,255,255,0.68)'); topG.addColorStop(0.45, 'rgba(186,230,253,0.22)'); topG.addColorStop(1, 'rgba(15,23,42,0.55)');
            c.fillStyle = topG;
            c.beginPath(); c.arc(0, 0, p.r, Math.PI, 0); c.closePath(); c.fill();
            // Inner soft spotlight aura + prize figurine icon
            const coreG = c.createRadialGradient(0, -2, 1, 0, -2, p.r * 0.72);
            coreG.addColorStop(0, p.col + '55'); coreG.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = coreG; c.beginPath(); c.arc(0, -2, p.r * 0.72, 0, Math.PI * 2); c.fill();
            c.font = '27px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(p.icon, 0, 0);
            // Metallic equator lock seam + clasp button + outer rarity bezel
            c.strokeStyle = '#cbd5e1'; c.lineWidth = 3;
            c.beginPath(); c.moveTo(-p.r + 1.5, 1.5); c.lineTo(p.r - 1.5, 1.5); c.stroke();
            c.fillStyle = '#f8fafc'; c.beginPath(); c.arc(0, 1.5, 3.8, 0, Math.PI * 2); c.fill();
            c.strokeStyle = p.rim; c.lineWidth = 2.6;
            c.beginPath(); c.arc(0, 0, p.r, 0, Math.PI * 2); c.stroke();
            c.fillStyle = 'rgba(255,255,255,0.48)';
            c.beginPath(); c.ellipse(-p.r * 0.34, -p.r * 0.42, p.r * 0.28, p.r * 0.14, -0.5, 0, Math.PI * 2); c.fill();
            c.restore();
        };
        for (const p of this.prizes) {
            if (!p.collected && p !== this.caught && p !== this.falling) drawPrize(p);
        }
        if (this.caught) drawPrize(this.caught);
        if (this.falling) drawPrize(this.falling);

        // Coiled Spiral Power Umbilical Cord tracking moving trolley from left rail block
        const cordEndX = Math.max(52, this.clawX - 38);
        c.strokeStyle = '#1e293b'; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(42, 82);
        const loops = Math.max(6, Math.round((cordEndX - 42) / 22));
        for (let li = 1; li <= loops * 8; li++) {
            const u = li / (loops * 8);
            const cx = 42 + u * (cordEndX - 42);
            const sag = Math.sin(u * Math.PI) * 14;
            const cy = 82 + sag + Math.sin(u * loops * Math.PI * 2) * 5.5;
            c.lineTo(cx, cy);
        }
        c.stroke();
        c.strokeStyle = '#38bdf8'; c.lineWidth = 1.6; c.stroke();

        // Motorized Wheeled Stepper Trolley Carriage + Winch Drum + Pneumatic 3-Prong Hydraulic Claw
        c.fillStyle = '#0f172a'; c.fillRect(this.clawX - 42, 64, 84, 28);
        c.fillStyle = '#1e293b'; c.fillRect(this.clawX - 38, 66, 76, 24);
        c.strokeStyle = hyper ? '#fde047' : '#ff00a0'; c.lineWidth = 2.4; c.strokeRect(this.clawX - 42, 64, 84, 28);
        [-26, 26].forEach(wx => {
            c.fillStyle = '#e2e8f0'; c.beginPath(); c.arc(this.clawX + wx, 70, 5.8, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#0f172a'; c.beginPath(); c.arc(this.clawX + wx, 70, 2.2, 0, Math.PI * 2); c.fill();
        });
        c.fillStyle = hyper ? '#fde047' : (this.state === 'idle' ? '#39ff14' : '#ffe14d');
        c.fillRect(this.clawX - 15, 74, 30, 8);

        const tipX = this.clawX + Math.sin(this.sway) * Math.min(46, (this.clawY - 92) * 0.26);
        c.strokeStyle = '#e2e8f0'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(this.clawX, 92); c.lineTo(tipX, this.clawY); c.stroke();

        c.save();
        c.translate(tipX, this.clawY);
        c.rotate(this.sway * 0.35);
        // Spring damper cuff + CNC actuator cylinder
        c.fillStyle = '#475569'; c.fillRect(-9, -22, 18, 10);
        c.fillStyle = '#1e293b'; c.fillRect(-17, -12, 34, 18);
        c.strokeStyle = '#64748b'; c.lineWidth = 1.5; c.strokeRect(-17, -12, 34, 18);
        c.fillStyle = '#e2e8f0'; c.beginPath(); c.arc(0, 6, 15, 0, Math.PI * 2); c.fill();
        c.strokeStyle = hyper ? '#fde047' : '#00f3ff'; c.lineWidth = 3; c.stroke();
        c.fillStyle = this.caught ? '#39ff14' : (hyper ? '#fde047' : '#ff00a0');
        c.beginPath(); c.arc(0, 6, 6.8, 0, Math.PI * 2); c.fill();
        const spread = 0.26 + this.clawOpen * 0.62;
        [-1, 1].forEach((s) => {
            const jx = s * Math.sin(spread) * 39, jy = 29;
            const ex = s * Math.sin(spread * 0.48) * 26, ey = 56;
            c.strokeStyle = '#94a3b8'; c.lineWidth = 2.4;
            c.beginPath(); c.moveTo(0, 12); c.lineTo(jx * 0.72, jy * 0.85); c.stroke();
            c.strokeStyle = '#e2e8f0'; c.lineWidth = 6.5; c.lineCap = 'round'; c.lineJoin = 'round';
            c.beginPath(); c.moveTo(s * 6, 6); c.lineTo(jx, jy); c.lineTo(ex, ey); c.stroke();
            c.fillStyle = hyper ? '#fde047' : '#00f3ff'; c.beginPath(); c.arc(jx, jy, 4.4, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#ff00a0'; c.beginPath(); c.arc(ex, ey, 5.4, 0, Math.PI * 2); c.fill();
        });
        c.strokeStyle = '#94a3b8'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(0, 9); c.lineTo(0, 48); c.stroke();
        c.restore();

        // Celebratory Confetti Particles & Floating Win Text
        for (const pt of this.particles) {
            c.globalAlpha = Math.max(0, pt.life);
            c.fillStyle = pt.col;
            c.beginPath(); c.arc(pt.x, pt.y, pt.sz || 4, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
        for (const fl of this.floaters) {
            c.save();
            c.globalAlpha = clamp(fl.life, 0, 1);
            c.font = 'bold 20px monospace'; c.textAlign = 'center';
            c.strokeStyle = '#020612'; c.lineWidth = 5; c.strokeText(fl.text, fl.x, fl.y);
            c.fillStyle = fl.col; c.fillText(fl.text, fl.x, fl.y);
            c.restore();
        }

        // Front Glass Diagonal Gloss Reflections
        c.save();
        c.fillStyle = 'rgba(255,255,255,0.032)';
        c.beginPath(); c.moveTo(0, 58); c.lineTo(210, 58); c.lineTo(70, H); c.lineTo(0, H); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(260, 58); c.lineTo(304, 58); c.lineTo(164, H); c.lineTo(120, H); c.closePath(); c.fill();
        c.restore();
    },

    loop() {
        if (this.raf) return;
        this.lastTs = performance.now();
        const tick = (ts) => {
            const w = document.getElementById(this.id);
            if (!w || w.classList.contains('hidden')) { this.raf = null; this.moveDir = 0; return; }
            const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
            this.lastTs = ts;
            this.step(dt);
            this.draw();
            this.raf = requestAnimationFrame(tick);
        };
        this.raf = requestAnimationFrame(tick);
    }
};
window.openClawGame = function () { ClawGame.open(); };

/* =====================================================================
   8. PCB SOLDER MASTER — INTERACTIVE SOLDERING STATION MINI-GAME
   Hold the 350°C iron tip on each glowing copper pad until the thermal
   gauge hits the green SWEET SPOT, then release for a shiny silver
   solder fillet, sparks, smoke wisps, and energized neon PCB traces!
   ===================================================================== */
const SOLDER_BOARDS = [
    {
        name: 'LVL 1: CYBER-PAW LED BADGE',
        bg: '#092619', trace: '#39ff14', speed: 0.72, sweetLo: 0.54, sweetHi: 0.85,
        chip: { x: 185, y: 112, w: 90, h: 56, label: 'PAW-MCU' },
        pads: [
            { x: 96,  y: 72,  lbl: 'LED1' }, { x: 364, y: 72,  lbl: 'LED2' },
            { x: 84,  y: 140, lbl: 'VCC'  }, { x: 376, y: 140, lbl: 'GND'  },
            { x: 136, y: 212, lbl: 'PWM'  }, { x: 324, y: 212, lbl: 'DAT'  }
        ]
    },
    {
        name: 'LVL 2: FLIPPER GPIO SHIELD',
        bg: '#0b1c36', trace: '#00f3ff', speed: 0.88, sweetLo: 0.58, sweetHi: 0.84,
        chip: { x: 175, y: 108, w: 110, h: 64, label: 'SUB-GHZ' },
        pads: [
            { x: 90,  y: 62,  lbl: '3V3' }, { x: 170, y: 62,  lbl: 'TX'  },
            { x: 290, y: 62,  lbl: 'RX'  }, { x: 370, y: 62,  lbl: 'SCK' },
            { x: 90,  y: 216, lbl: 'MOSI'}, { x: 170, y: 216, lbl: 'MISO'},
            { x: 290, y: 216, lbl: 'CS'  }, { x: 370, y: 216, lbl: 'GND' }
        ]
    },
    {
        name: 'LVL 3: CRITTER-CORE MOTHERBOARD',
        bg: '#230b30', trace: '#ff00a0', speed: 1.05, sweetLo: 0.62, sweetHi: 0.84,
        chip: { x: 176, y: 104, w: 108, h: 72, label: 'CRITTER-9' },
        pads: [
            { x: 76,  y: 66,  lbl: 'CLK' }, { x: 158, y: 56,  lbl: 'BUS0'},
            { x: 302, y: 56,  lbl: 'BUS1'}, { x: 384, y: 66,  lbl: 'IRQ' },
            { x: 64,  y: 140, lbl: '5V'  }, { x: 396, y: 140, lbl: '3V3' },
            { x: 76,  y: 214, lbl: 'DMA' }, { x: 158, y: 224, lbl: 'RAM0'},
            { x: 302, y: 224, lbl: 'RAM1'}, { x: 384, y: 214, lbl: 'RST' }
        ]
    }
];

const SOLDER_DIFFS = {
    easy:   { label: 'EASY',   speedMul: 0.72, sweetBonus:  0.08, tipWear: 0.60, timeLimit: 75, scoreMul: 1.0, col: '#39ff14' },
    normal: { label: 'NORMAL', speedMul: 1.00, sweetBonus:  0.00, tipWear: 1.00, timeLimit: 55, scoreMul: 1.5, col: '#00f3ff' },
    pro:    { label: 'PRO',    speedMul: 1.32, sweetBonus: -0.05, tipWear: 1.45, timeLimit: 40, scoreMul: 2.2, col: '#ff00a0' }
};

const SolderGame = {
    id: 'win-solder',
    cv: null, ctx: null, raf: null, lastTs: 0,
    level: 0, diffKey: 'normal', timerOn: false, timeLeft: 55, timeMax: 55, timedOut: false,
    score: 0, combo: 0, perfects: 0, fluxCharges: 2, fluxBoost: 0, tipClean: 100,
    pads: [], ironX: 230, ironY: 140, heatingIdx: -1, heat: 0, holding: false,
    sparks: [], smoke: [], popups: [], boardWon: false,
    statusEl: null, hudEl: null, timerBarEl: null, timerTxtEl: null, timerWrapEl: null,
    get diff() { return SOLDER_DIFFS[this.diffKey] || SOLDER_DIFFS.normal; },
    build() {
        const win = makeWindow(this.id, '🔥', 'PCB_SOLDER_MASTER.EXE',
                               'top-10 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[590px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'y2k-body cc-sd-body';

        // Sleek hardware workbench header
        const hdr = el('div', 'cc-ui-hdr');
        const hLeft = el('div', '');
        hLeft.appendChild(el('div', 'cc-ui-eyebrow', 'HAKKO-GRADE WORKBENCH · ESD SAFE 350°C'));
        hLeft.appendChild(el('div', 'cc-ui-title', 'PCB SOLDER MASTER'));
        hdr.appendChild(hLeft);
        const opts = el('div', 'cc-sd-opts');
        ['easy', 'normal', 'pro'].forEach((dk) => {
            const db = el('button', 'cc-sd-seg', SOLDER_DIFFS[dk].label);
            db.type = 'button';
            db.setAttribute('data-sd-diff', dk);
            db.addEventListener('click', () => {
                this.diffKey = dk;
                host.sfx('click');
                this.syncControls();
                this.loadLevel(this.level);
            });
            opts.appendChild(db);
        });
        const tgl = el('button', 'cc-sd-timer-btn', '⏱ TIMER: OFF');
        tgl.type = 'button';
        tgl.id = 'solderTimerBtn';
        tgl.addEventListener('click', () => {
            this.timerOn = !this.timerOn;
            this.timedOut = false;
            this.timeMax = this.diff.timeLimit;
            this.timeLeft = this.diff.timeLimit;
            host.sfx('click');
            this.syncControls();
            this.updateHud();
        });
        opts.appendChild(tgl);
        hdr.appendChild(opts);
        b.appendChild(hdr);

        // Quick board selector tabs (LVL 1..3)
        const tabs = el('div', 'cc-sd-tabs');
        SOLDER_BOARDS.forEach((brd, bi) => {
            const tb = el('button', 'cc-sd-tab', 'LVL ' + (bi + 1) + ' · ' + brd.chip.label);
            tb.type = 'button';
            tb.setAttribute('data-sd-lvl', String(bi));
            tb.addEventListener('click', () => {
                host.sfx('click');
                this.loadLevel(bi);
                this.syncControls();
            });
            tabs.appendChild(tb);
        });
        b.appendChild(tabs);

        // 5-Card Digital Instrument KPI Strip
        const hud = el('div', 'cc-sd-kpi-grid');
        this.hudEl = hud;
        b.appendChild(hud);

        // Joint Completion Progress Bar
        const pTrack = el('div', 'cc-ui-prog-track');
        const pFill = el('div', 'cc-ui-prog-fill');
        pTrack.appendChild(pFill);
        this.progFillEl = pFill;
        b.appendChild(pTrack);

        // Optional Timer Bar (shown only when TIMER is toggled ON)
        const tWrap = el('div', 'hidden cc-sd-timer-bar');
        const tTrack = el('div', 'cc-sd-timer-track');
        const tFill = el('div', 'cc-sd-timer-fill');
        tFill.style.width = '100%';
        tTrack.appendChild(tFill);
        const tTxt = el('span', 'cc-sd-timer-txt', '55s');
        tWrap.appendChild(el('span', 'cc-ui-sec-lbl', '⏱ TIME'));
        tWrap.appendChild(tTrack);
        tWrap.appendChild(tTxt);
        this.timerWrapEl = tWrap;
        this.timerBarEl = tFill;
        this.timerTxtEl = tTxt;
        b.appendChild(tWrap);

        // ESD Anti-Static Bench Mat Frame holding the PCB Canvas
        const matFrame = el('div', 'cc-sd-mat');
        const cv = document.createElement('canvas');
        cv.width = 500; cv.height = 296;
        cv.className = 'w-full block cc-sd-canvas';
        cv.style.cssText = 'cursor:none;touch-action:none;max-height:330px;';
        this.cv = cv;
        this.ctx = cv.getContext('2d');
        matFrame.appendChild(cv);
        b.appendChild(matFrame);

        // Compact component/joint state legend strip
        const legend = el('div', 'cc-sd-legend');
        [
            ['#fbbf24', 'OPEN PAD'],
            ['#34d399', 'SWEET SPOT'],
            ['#e2e8f0', 'PERFECT FILLET'],
            ['#38bdf8', 'COLD JOINT'],
            ['#f43f5e', 'BURNT']
        ].forEach(([col, lbl]) => {
            const it = el('span', 'cc-sd-leg-item');
            const sw = el('i', 'cc-sd-leg-dot');
            sw.style.background = col;
            it.appendChild(sw);
            it.appendChild(document.createTextNode(lbl));
            legend.appendChild(it);
        });
        b.appendChild(legend);

        const msg = el('p', 'cc-ui-status',
                       'Aim at a pulsing gold pad, HOLD to heat into the GREEN sweet spot, then RELEASE!');
        this.statusEl = msg;
        b.appendChild(msg);

        const row = el('div', 'cc-ui-actions');
        const fluxBtn = el('button', 'cc-ui-cta cc-ui-cta--cyan', '🧪 FLUX PEN (2)');
        fluxBtn.type = 'button';
        fluxBtn.id = 'solderFluxBtn';
        fluxBtn.addEventListener('click', () => this.useFlux());
        const woolBtn = el('button', 'cc-ui-cta cc-ui-cta--amber', '✨ CLEAN TIP');
        woolBtn.type = 'button';
        woolBtn.addEventListener('click', () => {
            this.tipClean = 100;
            this.spawnBurst(this.ironX, this.ironY, '#ffe14d', 8);
            this.say('Tip dipped in brass wool — shiny & thermally stable!');
            host.sfx('click');
            this.updateHud();
        });
        const retryBtn = el('button', 'cc-ui-cta cc-ui-cta--ghost', '↻ RETRY');
        retryBtn.type = 'button';
        retryBtn.addEventListener('click', () => { this.loadLevel(this.level); host.sfx('click'); });
        const nextBtn = el('button', 'cc-ui-cta cc-ui-cta--lime', '▶ NEXT');
        nextBtn.type = 'button';
        nextBtn.addEventListener('click', () => {
            this.loadLevel((this.level + 1) % SOLDER_BOARDS.length);
            this.syncControls();
            host.sfx('click');
        });
        const labBtn = el('button', 'cc-ui-cta cc-ui-cta--ghost', '📟 SCOPE');
        labBtn.type = 'button';
        labBtn.addEventListener('click', () => {
            if (window.openWorkshopBench) { window.openWorkshopBench(); }
        });
        row.appendChild(fluxBtn); row.appendChild(woolBtn); row.appendChild(retryBtn); row.appendChild(nextBtn); row.appendChild(labBtn);
        b.appendChild(row);

        const toBoard = (ev) => {
            const r = cv.getBoundingClientRect();
            return {
                x: ((ev.clientX - r.left) / r.width) * cv.width,
                y: ((ev.clientY - r.top) / r.height) * cv.height
            };
        };
        cv.addEventListener('pointermove', (e) => {
            const p = toBoard(e);
            this.ironX = p.x; this.ironY = p.y;
        });
        cv.addEventListener('pointerdown', (e) => {
            const p = toBoard(e);
            this.ironX = p.x; this.ironY = p.y;
            this.startHeat();
            try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        });
        const stop = () => { this.releaseHeat(); };
        cv.addEventListener('pointerup', stop);
        cv.addEventListener('pointercancel', stop);

        this.syncControls();
        this.loadLevel(0);
        return win;
    },
    syncControls() {
        document.querySelectorAll('[data-sd-diff]').forEach((elBtn) => {
            const dk = elBtn.getAttribute('data-sd-diff');
            const on = dk === this.diffKey;
            elBtn.classList.toggle('is-active', on);
            elBtn.style.borderColor = on ? SOLDER_DIFFS[dk].col : '';
            elBtn.style.color = on ? SOLDER_DIFFS[dk].col : '';
        });
        document.querySelectorAll('[data-sd-lvl]').forEach((tb) => {
            tb.classList.toggle('is-active', Number(tb.getAttribute('data-sd-lvl')) === this.level);
        });
        const tgl = document.getElementById('solderTimerBtn');
        if (tgl) {
            tgl.textContent = this.timerOn ? '⏱ TIMER: ON' : '⏱ TIMER: OFF';
            tgl.classList.toggle('is-on', this.timerOn);
        }
        if (this.timerWrapEl) this.timerWrapEl.classList.toggle('hidden', !this.timerOn);
    },
    say(t) { if (this.statusEl) this.statusEl.textContent = t; },
    addPopup(x, y, txt, col) {
        this.popups.push({ x, y, txt, col, life: 0.95 });
    },
    useFlux() {
        if (this.fluxCharges <= 0) { this.say('No flux charges left on this board!'); host.sfx('glitch'); return; }
        this.fluxCharges--;
        this.fluxBoost = 2;
        this.addPopup(this.ironX, this.ironY - 12, 'FLUX +2', '#00f3ff');
        this.say('Flux applied! Next 2 joints have a wider green sweet spot!');
        host.sfx('powerup');
        this.updateHud();
    },
    loadLevel(idx) {
        this.level = idx;
        const B = SOLDER_BOARDS[idx];
        const sx = 500 / 460, sy = 296 / 280;
        this.pads = B.pads.map((p) => ({ x: Math.round(p.x * sx), y: Math.round(p.y * sy), lbl: p.lbl, state: 'open', quality: '' }));
        this.heatingIdx = -1; this.heat = 0; this.holding = false; this.boardWon = false; this.timedOut = false;
        this.fluxCharges = 2; this.fluxBoost = 0; this.tipClean = 100;
        this.timeMax = this.diff.timeLimit;
        this.timeLeft = this.diff.timeLimit;
        this.sparks = []; this.smoke = []; this.popups = [];
        this.say(B.name + ' [' + this.diff.label + '] — hold iron on gold pads & release in GREEN!');
        this.syncControls();
        this.updateHud();
    },
    updateHud() {
        if (!this.hudEl) return;
        const done = this.pads.filter(p => p.state === 'good').length;
        const total = Math.max(1, this.pads.length);
        const pctDone = Math.round((done / total) * 100);
        if (this.progFillEl) this.progFillEl.style.width = pctDone + '%';
        const tipCls = this.tipClean >= 70 ? 'is-lime' : (this.tipClean >= 45 ? 'is-amber' : 'is-pink');
        this.hudEl.textContent = '';
        [
            ['BOARD',  'LVL ' + (this.level + 1) + '/' + SOLDER_BOARDS.length, 'is-cyan'],
            ['JOINTS', done + '/' + this.pads.length, 'is-lime'],
            ['SCORE',  String(this.score), 'is-amber'],
            ['COMBO',  'x' + Math.max(1, this.combo), 'is-pink'],
            ['TIP',    Math.round(this.tipClean) + '%', tipCls]
        ].forEach(([lbl, val, cls]) => {
            const k = el('div', 'cc-ui-kpi');
            k.appendChild(el('div', 'cc-ui-kpi-lbl', lbl));
            k.appendChild(el('div', 'cc-ui-kpi-val ' + cls, val));
            this.hudEl.appendChild(k);
        });
        if (this.timerOn && this.timerBarEl && this.timerTxtEl) {
            const pct = Math.max(0, Math.min(100, (this.timeLeft / Math.max(1, this.timeMax)) * 100));
            this.timerBarEl.style.width = pct.toFixed(1) + '%';
            this.timerBarEl.style.backgroundColor = pct > 50 ? '#a3e635' : (pct > 25 ? '#facc15' : '#f43f5e');
            this.timerTxtEl.textContent = Math.ceil(Math.max(0, this.timeLeft)) + 's';
        }
        const fb = document.getElementById('solderFluxBtn');
        if (fb) fb.textContent = '🧪 FLUX (' + this.fluxCharges + ')' + (this.fluxBoost > 0 ? ' ★' : '');
    },
    startHeat() {
        if (this.boardWon || this.timedOut) return;
        let best = -1, bestD = 32;
        for (let i = 0; i < this.pads.length; i++) {
            if (this.pads[i].state === 'good') continue;
            const d = Math.hypot(this.ironX - this.pads[i].x, this.ironY - this.pads[i].y);
            if (d < bestD) { bestD = d; best = i; }
        }
        if (best >= 0) {
            this.heatingIdx = best;
            this.heat = 0;
            this.holding = true;
            host.sfx('click');
        }
    },
    spawnBurst(x, y, col, n) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 45 + Math.random() * 125;
            this.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.42 + Math.random() * 0.28, col });
        }
    },
    releaseHeat() {
        if (!this.holding || this.heatingIdx < 0) { this.holding = false; return; }
        const pad = this.pads[this.heatingIdx];
        const B = SOLDER_BOARDS[this.level];
        const d = this.diff;
        const bonus = (this.fluxBoost > 0 ? 0.08 : 0) + d.sweetBonus;
        const lo = Math.max(0.36, Math.min(0.76, B.sweetLo - bonus));
        const hi = Math.min(0.95, Math.max(lo + 0.14, B.sweetHi + bonus));
        const h = this.heat;
        this.holding = false;
        this.heatingIdx = -1;
        this.heat = 0;

        if (h >= lo && h <= hi) {
            pad.state = 'good';
            this.combo++;
            this.perfects++;
            if (this.fluxBoost > 0) this.fluxBoost--;
            this.tipClean = Math.max(30, this.tipClean - 12 * d.tipWear);
            const pts = Math.round(100 * this.combo * d.scoreMul);
            this.score += pts;
            this.spawnBurst(pad.x, pad.y, '#39ff14', 16);
            this.spawnBurst(pad.x, pad.y, '#ffe14d', 10);
            this.addPopup(pad.x, pad.y - 18, '+' + pts + ' PERFECT!', '#39ff14');
            this.say('✨ PERFECT SILVER FILLET on ' + pad.lbl + '! +' + pts + ' PTS (Combo x' + this.combo + ')');
            host.sfx('powerup');
            if (this.pads.every(p => p.state === 'good')) {
                this.boardWon = true;
                const bonusPts = Math.round(250 * (this.level + 1) * d.scoreMul);
                this.score += bonusPts;
                const bitz = Math.round((12 + this.level * 6) * d.scoreMul);
                if (window.CyberArcade && window.CyberArcade.Reward) {
                    window.CyberArcade.Reward.award(bitz, 'PCB Solder Master');
                }
                this.addPopup(250, 92, '⚡ BOARD POWERED!', '#ffe14d');
                this.say('⚡ BOARD POWERED UP! +' + bonusPts + ' PTS & +' + bitz + ' BITZ! Click NEXT BOARD!');
                host.say('Soldering Station: completed ' + B.name + '!');
            }
        } else if (h < lo) {
            this.combo = 0;
            pad.state = 'cold';
            this.addPopup(pad.x, pad.y - 18, 'COLD JOINT', '#38bdf8');
            this.say('❄️ COLD JOINT on ' + pad.lbl + ' — hold a bit longer until the arc enters GREEN!');
            host.sfx('glitch');
        } else {
            this.combo = 0;
            pad.state = 'burnt';
            this.tipClean = Math.max(20, this.tipClean - 22 * d.tipWear);
            this.spawnBurst(pad.x, pad.y, '#ff3355', 14);
            this.addPopup(pad.x, pad.y - 18, 'OVERHEATED!', '#ff3355');
            this.say('🔥 OVERHEATED ' + pad.lbl + '! Clean tip & retry before the red zone!');
            host.sfx('glitch');
        }
        this.updateHud();
    },
    step(dt) {
        const B = SOLDER_BOARDS[this.level];
        if (this.timerOn && !this.boardWon && !this.timedOut) {
            this.timeLeft = Math.max(0, this.timeLeft - dt);
            if (Math.floor((this.timeLeft + dt) * 4) !== Math.floor(this.timeLeft * 4)) this.updateHud();
            if (this.timeLeft <= 0) {
                this.timedOut = true;
                this.holding = false; this.heatingIdx = -1; this.heat = 0;
                this.say('⏱ TIME UP! Click RETRY (or toggle TIMER OFF for relaxed mode).');
                host.sfx('glitch');
            }
        }
        if (this.holding && this.heatingIdx >= 0) {
            const pad = this.pads[this.heatingIdx];
            const cleanMul = 1 + (100 - this.tipClean) * 0.004;
            this.heat += dt * B.speed * this.diff.speedMul * cleanMul;
            if (Math.random() < 0.55) {
                this.smoke.push({ x: pad.x + (Math.random() - 0.5) * 10, y: pad.y - 6, vy: -28 - Math.random() * 24, r: 4, life: 0.8 });
            }
            if (this.heat >= 1.02) this.releaseHeat();
        }
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const s = this.sparks[i];
            s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.life -= dt;
            if (s.life <= 0) this.sparks.splice(i, 1);
        }
        for (let i = this.smoke.length - 1; i >= 0; i--) {
            const sm = this.smoke[i];
            sm.y += sm.vy * dt; sm.x += Math.sin(sm.life * 8) * 10 * dt; sm.r += 16 * dt; sm.life -= dt;
            if (sm.life <= 0) this.smoke.splice(i, 1);
        }
        for (let i = this.popups.length - 1; i >= 0; i--) {
            const pp = this.popups[i];
            pp.y -= 28 * dt; pp.life -= dt;
            if (pp.life <= 0) this.popups.splice(i, 1);
        }
    },
    draw() {
        const x = this.ctx, W = this.cv.width, H = this.cv.height;
        const B = SOLDER_BOARDS[this.level];
        const sx = W / 460, sy = H / 280;
        const t = performance.now() * 0.001;

        // Lush FR-4 soldermask gradient with subtle fiberglass diagonal weave sheen
        const bgG = x.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, W * 0.65);
        bgG.addColorStop(0, this.boardWon ? '#11442c' : B.bg);
        bgG.addColorStop(1, '#040c0a');
        x.fillStyle = bgG; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(255,255,255,0.035)'; x.lineWidth = 1;
        for (let gx = 16; gx < W; gx += 16) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
        for (let gy = 16; gy < H; gy += 16) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
        // Inner silkscreen border frame
        x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = 1.5;
        x.strokeRect(10, 10, W - 20, H - 20);

        // Decorative SMD resistors & ceramic caps around board corners for authentic PCB richness
        const drawSmd = (rx, ry, col, vert) => {
            const rw = vert ? 9 : 18, rh = vert ? 18 : 9;
            x.fillStyle = '#d4d4d8'; x.fillRect(rx - rw / 2, ry - rh / 2, rw, rh);
            x.fillStyle = col;
            if (vert) x.fillRect(rx - rw / 2, ry - 4, rw, 8);
            else x.fillRect(rx - 4, ry - rh / 2, 8, rh);
        };
        drawSmd(52, 46, '#2563eb', false); drawSmd(W - 52, 46, '#b45309', false);
        drawSmd(52, H - 46, '#b45309', false); drawSmd(W - 52, H - 46, '#2563eb', false);
        drawSmd(W / 2 - 82, 34, '#0f172a', false); drawSmd(W / 2 + 82, 34, '#0f172a', false);

        // Gold ENIG corner mounting holes with chamfered rings
        [[20,20],[W-20,20],[20,H-20],[W-20,H-20]].forEach(([mx, my]) => {
            x.fillStyle = '#070a12'; x.beginPath(); x.arc(mx, my, 8, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#eab308'; x.lineWidth = 3.2; x.stroke();
            x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 1;
            x.beginPath(); x.arc(mx, my, 10.5, -0.8, 0.9); x.stroke();
        });

        // Copper / energized glowing PCB traces with smooth elbows & vias
        const c = { x: B.chip.x * sx, y: B.chip.y * sy, w: B.chip.w * sx, h: B.chip.h * sy };
        const ccx = c.x + c.w / 2, ccy = c.y + c.h / 2;
        this.pads.forEach((p) => {
            const lit = p.state === 'good';
            if (lit) {
                x.strokeStyle = B.trace; x.globalAlpha = 0.25; x.lineWidth = 8;
                x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x, ccy); x.lineTo(ccx, ccy); x.stroke();
                x.globalAlpha = 1;
            }
            x.strokeStyle = lit ? B.trace : 'rgba(218,165,72,0.42)';
            x.lineWidth = lit ? 3.2 : 2.2;
            x.lineJoin = 'round';
            x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x, ccy); x.lineTo(ccx, ccy); x.stroke();
            // Micro copper via ring at elbow
            x.fillStyle = '#06110d'; x.beginPath(); x.arc(p.x, ccy, 3.2, 0, Math.PI * 2); x.fill();
            x.strokeStyle = lit ? B.trace : '#b8860b'; x.lineWidth = 1.4; x.stroke();
        });

        // Central QFP Microchip IC with gold gull-wing leads, recessed bevel & glowing LEDs!
        const leadCol = this.boardWon ? '#39ff14' : '#eab308';
        x.fillStyle = leadCol;
        for (let i = 0; i < 6; i++) {
            const lx = c.x + 12 + i * ((c.w - 24) / 5);
            x.fillRect(lx - 2, c.y - 7, 4, 8);
            x.fillRect(lx - 2, c.y + c.h - 1, 4, 8);
        }
        for (let j = 0; j < 4; j++) {
            const ly = c.y + 10 + j * ((c.h - 20) / 3);
            x.fillRect(c.x - 7, ly - 2, 8, 4);
            x.fillRect(c.x + c.w - 1, ly - 2, 8, 4);
        }
        const icG = x.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h);
        icG.addColorStop(0, '#1e293b'); icG.addColorStop(0.5, '#0f172a'); icG.addColorStop(1, '#090d16');
        x.fillStyle = icG; x.fillRect(c.x, c.y, c.w, c.h);
        x.strokeStyle = this.boardWon ? '#39ff14' : B.trace;
        x.lineWidth = this.boardWon ? 3 : 2;
        x.strokeRect(c.x, c.y, c.w, c.h);
        // Pin-1 orientation notch dot
        x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(c.x + 9, c.y + 9, 2.8, 0, Math.PI * 2); x.fill();
        x.fillStyle = this.boardWon ? '#39ff14' : '#f1f5f9';
        x.font = 'bold 13px monospace'; x.textAlign = 'center';
        x.fillText(c.label || B.chip.label, ccx, ccy + 4);
        // Dual status LEDs above/below chip (glow bright on win!) + brushed solder-iron tip heat halo
        const allDone = this.boardWon;
        [ccx - 24, ccx + 24].forEach((lx, li) => {
            x.fillStyle = allDone ? (li ? '#00f3ff' : '#39ff14') : '#1e293b';
            x.beginPath(); x.arc(lx, c.y + c.h - 9, 3.2, 0, Math.PI * 2); x.fill();
            if (allDone) {
                x.fillStyle = li ? 'rgba(0,243,255,0.28)' : 'rgba(57,255,20,0.28)';
                x.beginPath(); x.arc(lx, c.y + c.h - 9, 8, 0, Math.PI * 2); x.fill();
            }
        });
        // Subtle rosin flux bench vignette rim light
        const rv = x.createRadialGradient(this.ironX, this.ironY, 4, this.ironX, this.ironY, 72);
        rv.addColorStop(0, this.holding ? 'rgba(251,146,60,0.20)' : 'rgba(56,189,248,0.10)');
        rv.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = rv; x.fillRect(0, 0, W, H);

        // Solder Pads (ENIG gold rings, gleaming domed fillets, scorch marks, radial heat arc!)
        const bonus = (this.fluxBoost > 0 ? 0.08 : 0) + this.diff.sweetBonus;
        const lo = Math.max(0.36, Math.min(0.76, B.sweetLo - bonus));
        const hi = Math.min(0.95, Math.max(lo + 0.14, B.sweetHi + bonus));
        this.pads.forEach((p, idx) => {
            if (p.state === 'good') {
                // Gleaming metallic domed solder fillet + emerald halo
                const halo = x.createRadialGradient(p.x, p.y, 10, p.x, p.y, 24);
                halo.addColorStop(0, 'rgba(57,255,20,0.38)'); halo.addColorStop(1, 'rgba(57,255,20,0)');
                x.fillStyle = halo; x.beginPath(); x.arc(p.x, p.y, 24, 0, Math.PI * 2); x.fill();
                const gr = x.createRadialGradient(p.x - 5, p.y - 5, 1.5, p.x, p.y, 15);
                gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#e2e8f0');
                gr.addColorStop(0.75, '#64748b'); gr.addColorStop(1, '#334155');
                x.fillStyle = gr; x.beginPath(); x.arc(p.x, p.y, 14.5, 0, Math.PI * 2); x.fill();
                x.strokeStyle = '#39ff14'; x.lineWidth = 2; x.stroke();
            } else {
                // Optional scorch bloom on burnt pads
                if (p.state === 'burnt') {
                    const sg = x.createRadialGradient(p.x, p.y, 6, p.x, p.y, 23);
                    sg.addColorStop(0, 'rgba(20,6,6,0.9)'); sg.addColorStop(1, 'rgba(255,40,70,0)');
                    x.fillStyle = sg; x.beginPath(); x.arc(p.x, p.y, 23, 0, Math.PI * 2); x.fill();
                }
                const pulse = 17 + Math.sin(t * 5 + idx) * 3;
                x.strokeStyle = p.state === 'burnt' ? '#ff3355' : (p.state === 'cold' ? '#38bdf8' : '#fde047');
                x.lineWidth = 1.6; x.beginPath(); x.arc(p.x, p.y, pulse, 0, Math.PI * 2); x.stroke();
                const cpG = x.createRadialGradient(p.x - 4, p.y - 4, 2, p.x, p.y, 14);
                if (p.state === 'cold') { cpG.addColorStop(0, '#94a3b8'); cpG.addColorStop(1, '#334155'); }
                else if (p.state === 'burnt') { cpG.addColorStop(0, '#7f1d1d'); cpG.addColorStop(1, '#2a0808'); }
                else { cpG.addColorStop(0, '#fde047'); cpG.addColorStop(0.55, '#c87d2e'); cpG.addColorStop(1, '#7c3f14'); }
                x.fillStyle = cpG; x.beginPath(); x.arc(p.x, p.y, 14, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#050810'; x.beginPath(); x.arc(p.x, p.y, 5.2, 0, Math.PI * 2); x.fill();
            }
            // Crisp silkscreen label pill
            x.fillStyle = 'rgba(4,8,16,0.72)'; x.fillRect(p.x - 18, p.y + 18, 36, 12);
            x.fillStyle = '#e2e8f0'; x.font = 'bold 9px monospace'; x.textAlign = 'center';
            x.fillText(p.lbl, p.x, p.y + 27);

            // Dual radial heat-arc ring + bar thermal sweet-spot gauge while heating!
            if (this.holding && this.heatingIdx === idx) {
                const a0 = -Math.PI * 0.5;
                x.lineWidth = 4.5;
                x.strokeStyle = 'rgba(56,189,248,0.45)';
                x.beginPath(); x.arc(p.x, p.y, 23, a0, a0 + lo * Math.PI * 2); x.stroke();
                x.strokeStyle = 'rgba(57,255,20,0.88)';
                x.beginPath(); x.arc(p.x, p.y, 23, a0 + lo * Math.PI * 2, a0 + hi * Math.PI * 2); x.stroke();
                x.strokeStyle = 'rgba(255,40,80,0.85)';
                x.beginPath(); x.arc(p.x, p.y, 23, a0 + hi * Math.PI * 2, a0 + Math.PI * 2); x.stroke();
                // Horizontal fine bar + live °C readout
                const bw = 72, bh = 10, bx = p.x - bw / 2, by = p.y - 40;
                x.fillStyle = '#050914'; x.fillRect(bx, by, bw, bh);
                x.fillStyle = 'rgba(57,255,20,0.48)'; x.fillRect(bx + bw * lo, by, bw * (hi - lo), bh);
                x.fillStyle = 'rgba(255,40,80,0.58)'; x.fillRect(bx + bw * hi, by, bw * (1 - hi), bh);
                const hc = this.heat > hi ? '#ff3355' : (this.heat >= lo ? '#39ff14' : '#38bdf8');
                x.fillStyle = hc; x.fillRect(bx, by, Math.min(1, this.heat) * bw, bh);
                x.strokeStyle = '#ffffff'; x.lineWidth = 1.2; x.strokeRect(bx, by, bw, bh);
                x.fillStyle = hc; x.font = 'bold 9px monospace';
                x.fillText(Math.round(180 + this.heat * 260) + '°C', p.x, by - 4);
            }
        });

        // Smoke wisps, golden sparks & floating feedback popups
        this.smoke.forEach((sm) => {
            x.fillStyle = 'rgba(226,232,240,' + Math.max(0, sm.life * 0.42) + ')';
            x.beginPath(); x.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); x.fill();
        });
        this.sparks.forEach((s) => {
            x.fillStyle = s.col; x.fillRect(s.x - 2, s.y - 2, 4, 4);
        });
        this.popups.forEach((pp) => {
            x.globalAlpha = Math.max(0, Math.min(1, pp.life * 1.4));
            x.fillStyle = pp.col; x.font = 'bold 11px monospace'; x.textAlign = 'center';
            x.fillText(pp.txt, pp.x, pp.y);
            x.globalAlpha = 1;
        });

        // Heated 350°C Soldering Iron with glowing halo, vents, rubber grip & cable!
        x.save();
        x.translate(this.ironX, this.ironY);
        x.rotate(-0.62);
        // Power cord tail
        x.strokeStyle = '#0f172a'; x.lineWidth = 4;
        x.beginPath(); x.moveTo(86, 0); x.quadraticCurveTo(108, 12, 126, -6); x.stroke();
        // Ergonomic grip handle + cyan collar + cooling vents
        const hg = x.createLinearGradient(28, -8, 28, 8);
        hg.addColorStop(0, '#38bdf8'); hg.addColorStop(0.5, '#0369a1'); hg.addColorStop(1, '#082f49');
        x.fillStyle = hg; x.fillRect(28, -8, 58, 16);
        x.fillStyle = '#00f3ff'; x.fillRect(36, -8, 4, 16);
        x.fillStyle = '#0f172a';
        for (let vi = 0; vi < 4; vi++) x.fillRect(48 + vi * 7, -6, 3, 12);
        // Steel barrel + heat-shield collar
        x.fillStyle = '#cbd5e1'; x.fillRect(12, -4, 16, 8);
        x.fillStyle = '#475569'; x.fillRect(25, -6, 5, 12);
        // Glowing heated tip + thermal bloom halo
        if (this.holding) {
            const tg = x.createRadialGradient(3, 0, 1, 3, 0, 16);
            tg.addColorStop(0, 'rgba(255,240,150,0.85)'); tg.addColorStop(1, 'rgba(255,80,0,0)');
            x.fillStyle = tg; x.beginPath(); x.arc(3, 0, 16, 0, Math.PI * 2); x.fill();
        }
        x.fillStyle = this.holding ? '#ffea61' : '#fb923c';
        x.beginPath(); x.moveTo(0, 0); x.lineTo(13, -4); x.lineTo(13, 4); x.closePath(); x.fill();
        x.restore();
    },
    open() {
        this.build();
        host.open(this.id);
        this.lastTs = performance.now();
        if (!this.raf) {
            const loop = (ts) => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) { this.raf = null; return; }
                const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
                this.lastTs = ts;
                this.step(dt);
                this.draw();
                this.raf = requestAnimationFrame(loop);
            };
            this.raf = requestAnimationFrame(loop);
        }
    }
};
window.openSolderGame = function () { SolderGame.open(); };

/* =====================================================================
   9. GLOBAL CYBER NEWS GLOBE — LIVE CONSTANTLY-UPDATING WORLD FEED
   Opened by clicking the Holographic Globe on the fireplace mantel.
   Draws an animated live world cyber map + fetches recent global
   cybersecurity stories (auto-refreshing every 60 seconds with clean
   offline fallback).
   ===================================================================== */
const GLOBE_REGIONS = [
    { id: 'ALL',    label: '🌍 ALL REGIONS', x: 240, y: 78,  col: '#00f3ff' },
    { id: 'NA',     label: '🌎 N. AMERICA',  x: 112, y: 58,  col: '#39ff14' },
    { id: 'EU',     label: '🇪🇺 EUROPE',      x: 248, y: 50,  col: '#00f3ff' },
    { id: 'APAC',   label: '🌏 ASIA-PAC',    x: 372, y: 66,  col: '#ff00a0' },
    { id: 'GLOBAL', label: '🛰️ GLOBAL',      x: 292, y: 108, col: '#ffe14d' }
];
const FALLBACK_CYBER_NEWS = [
    { title: 'CISA Adds Critical Edge-Router Zero-Day to Known Exploited Vulnerabilities Catalog', region: 'NA', tag: 'CVE / PATCH', source: 'CISA Advisory', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', ts: Date.now() - 18 * 60000 },
    { title: 'European CERT Issues Joint Guidance on Passkey Adoption & Phishing-Resistant MFA', region: 'EU', tag: 'ADVISORY', source: 'ENISA Brief', url: 'https://www.enisa.europa.eu/', ts: Date.now() - 47 * 60000 },
    { title: 'APAC Cloud Providers Roll Out Automated Credential-Stuffing Defenses Across Edge Nodes', region: 'APAC', tag: 'INTEL', source: 'Global SOC', url: 'https://news.ycombinator.com/', ts: Date.now() - 95 * 60000 },
    { title: 'Open-Source Maintainers Patch High-Severity TLS Certificate Parsing Flaw in Core Library', region: 'GLOBAL', tag: 'CVE / PATCH', source: 'Security Watch', url: 'https://nvd.nist.gov/', ts: Date.now() - 140 * 60000 },
    { title: 'Browser Vendors Ship Out-of-Band Memory-Safety Patch — Immediate Restart Recommended', region: 'GLOBAL', tag: 'CVE / PATCH', source: 'Patch Digest', url: 'https://cybercritters.net/', ts: Date.now() - 210 * 60000 }
];

const CyberNewsGlobe = {
    id: 'win-cybernews',
    cv: null, ctx: null, raf: null, pollTimer: null, tickTimer: null,
    region: 'ALL', tagFilter: 'ALL', query: '',
    rotY: -0.35, rotX: 0.28, dragging: false, dragX: 0, dragY: 0, autoSpin: true,
    items: [], lastSync: 0, nextRefresh: 60, isLive: false,
    _projectedNodes: [],
    listEl: null, statusEl: null, kpiEl: null, pillEl: null, syncBarEl: null, spinBtnEl: null,
    detectRegion(txt) {
        const s = (txt || '').toLowerCase();
        if (/\b(us|usa|cisa|fbi|nist|american|canada|texas|california)\b/.test(s)) return 'NA';
        if (/\b(eu|uk|ncsc|germany|france|europe|gdpr|enisa|london|berlin)\b/.test(s)) return 'EU';
        if (/\b(japan|korea|china|india|singapore|australia|taiwan|apac|tokyo)\b/.test(s)) return 'APAC';
        return 'GLOBAL';
    },
    detectTag(txt) {
        const s = (txt || '').toLowerCase();
        if (/\b(cve|zero-day|0day|patch|vuln|rce|flaw|bug)\b/.test(s)) return 'CVE / PATCH';
        if (/\b(breach|leak|ransomware|hack|stolen|extort)\b/.test(s)) return 'BREACH';
        if (/\b(cisa|alert|warning|advisory|guidance)\b/.test(s)) return 'ADVISORY';
        return 'INTEL';
    },
    ago(ts) {
        const m = Math.max(1, Math.floor((Date.now() - ts) / 60000));
        if (m < 60) return m + 'm ago';
        const h = Math.floor(m / 60);
        if (h < 24) return h + 'h ago';
        return Math.floor(h / 24) + 'd ago';
    },
    project3D(latDeg, lonDeg, cx, cy, R, lift) {
        const lat = latDeg * Math.PI / 180;
        const lon = lonDeg * Math.PI / 180 + this.rotY;
        const r = R * (lift || 1);
        const x0 = Math.cos(lat) * Math.sin(lon);
        const y0 = Math.sin(lat);
        const z0 = Math.cos(lat) * Math.cos(lon);
        const cosX = Math.cos(this.rotX), sinX = Math.sin(this.rotX);
        const y1 = y0 * cosX - z0 * sinX;
        const z1 = y0 * sinX + z0 * cosX;
        return { x: cx + x0 * r, y: cy - y1 * r, z: z1 };
    },
    build() {
        const win = makeWindow(this.id, '🌍', 'GLOBAL_CYBER_NEWS.EXE',
                               'top-10 left-1/2 -translate-x-1/2');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'y2k-body cc-gn-body';

        // Header + Semantic Status Pill
        const hdr = el('div', 'cc-ui-hdr');
        const hLeft = el('div', '');
        hLeft.appendChild(el('div', 'cc-ui-eyebrow', 'CYBERCRITTERS 2.0 · LIVE THREAT INTELLIGENCE'));
        hLeft.appendChild(el('div', 'cc-ui-title', 'GLOBAL CYBER NEWS GLOBE'));
        hdr.appendChild(hLeft);
        const pill = el('span', 'cc-ui-pill is-amber', '● SYNCING');
        this.pillEl = pill;
        hdr.appendChild(pill);
        b.appendChild(hdr);

        // Two-Column Ops Layout (left: interactive 3D Globe + KPIs, right: filterable feed)
        const grid = el('div', 'cc-gn-layout');

        // LEFT COLUMN: Interactive 3D Rotating Globe
        const leftCol = el('div', 'cc-gn-left');
        const mapCard = el('div', 'cc-gn-map-card');
        const cv = document.createElement('canvas');
        cv.width = 300; cv.height = 280;
        cv.className = 'w-full block cc-gn-canvas';
        cv.title = 'Drag to spin the 3D globe · Click a glowing beacon to filter';
        let movedDist = 0;
        cv.addEventListener('pointerdown', (e) => {
            this.dragging = true;
            movedDist = 0;
            this.dragX = e.clientX;
            this.dragY = e.clientY;
            try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        });
        cv.addEventListener('pointermove', (e) => {
            if (!this.dragging) return;
            const dx = e.clientX - this.dragX;
            const dy = e.clientY - this.dragY;
            movedDist += Math.hypot(dx, dy);
            this.dragX = e.clientX;
            this.dragY = e.clientY;
            this.rotY += dx * 0.010;
            this.rotX = clamp(this.rotX + dy * 0.008, -0.75, 0.75);
            this.drawMap();
        });
        const endDrag = (e) => {
            if (!this.dragging) return;
            this.dragging = false;
            if (movedDist < 6) {
                const rc = cv.getBoundingClientRect();
                const mx = ((e.clientX - rc.left) / Math.max(1, rc.width)) * cv.width;
                const my = ((e.clientY - rc.top) / Math.max(1, rc.height)) * cv.height;
                let hit = null, bestD = 26;
                this._projectedNodes.forEach((n) => {
                    if (n.z < -0.15) return;
                    const d = Math.hypot(mx - n.x, my - n.y);
                    if (d < bestD) { bestD = d; hit = n.id; }
                });
                if (hit) {
                    this.region = this.region === hit ? 'ALL' : hit;
                    host.sfx('click');
                    this.renderList();
                    this.drawMap();
                }
            }
        };
        cv.addEventListener('pointerup', endDrag);
        cv.addEventListener('pointercancel', () => { this.dragging = false; });
        this.cv = cv; this.ctx = cv.getContext('2d');
        mapCard.appendChild(cv);

        const gFoot = el('div', 'cc-gn-map-bar');
        gFoot.appendChild(el('span', 'cc-gn-map-hint', 'DRAG TO SPIN · CLICK BEACON'));
        const spinBtn = el('button', 'cc-gn-spin-btn is-active', '⟳ SPIN: ON');
        spinBtn.type = 'button';
        spinBtn.addEventListener('click', () => {
            this.autoSpin = !this.autoSpin;
            spinBtn.textContent = this.autoSpin ? '⟳ SPIN: ON' : '⟳ SPIN: OFF';
            spinBtn.classList.toggle('is-active', this.autoSpin);
            host.sfx('click');
        });
        this.spinBtnEl = spinBtn;
        gFoot.appendChild(spinBtn);
        mapCard.appendChild(gFoot);
        leftCol.appendChild(mapCard);

        // Live 2x2 KPI Summary Grid under the 3D Globe
        const kpi = el('div', 'cc-gn-kpi-grid');
        this.kpiEl = kpi;
        leftCol.appendChild(kpi);

        // Auto-sync countdown bar
        const stWrap = el('div', 'cc-gn-sync');
        const st = el('div', 'cc-gn-status', 'CONNECTING TO LIVE FEED...');
        this.statusEl = st;
        const syncTrack = el('div', 'cc-ui-prog-track');
        const syncFill = el('div', 'cc-ui-prog-fill');
        syncFill.style.width = '100%';
        syncTrack.appendChild(syncFill);
        this.syncBarEl = syncFill;
        stWrap.appendChild(st); stWrap.appendChild(syncTrack);
        leftCol.appendChild(stWrap);

        // RIGHT COLUMN: Filters, Search & News Card Stream
        const rightCol = el('div', 'cc-gn-right');
        const bar = el('div', 'cc-gn-controls');
        const pills = el('div', 'cc-gn-pills');
        GLOBE_REGIONS.forEach((rg) => {
            const p = el('button', 'cc-gn-chip', rg.label);
            p.type = 'button';
            p.setAttribute('data-gn-reg', rg.id);
            p.addEventListener('click', () => {
                this.region = rg.id;
                host.sfx('click');
                this.renderList();
                this.drawMap();
            });
            pills.appendChild(p);
        });
        const refBtn = el('button', 'cc-ui-cta cc-ui-cta--lime cc-gn-ref', '↻ REFRESH');
        refBtn.type = 'button';
        refBtn.addEventListener('click', () => { host.sfx('click'); this.fetchLive(true); });
        bar.appendChild(pills); bar.appendChild(refBtn);
        rightCol.appendChild(bar);

        const subBar = el('div', 'cc-gn-subbar');
        const tagsWrap = el('div', 'cc-gn-pills');
        ['ALL', 'CVE / PATCH', 'BREACH', 'ADVISORY', 'INTEL'].forEach((tg) => {
            const tb = el('button', 'cc-gn-tagchip', tg === 'ALL' ? 'ALL' : tg);
            tb.type = 'button';
            tb.setAttribute('data-gn-tag', tg);
            tb.addEventListener('click', () => {
                this.tagFilter = tg;
                host.sfx('click');
                this.renderList();
            });
            tagsWrap.appendChild(tb);
        });
        const search = document.createElement('input');
        search.type = 'search';
        search.className = 'cc-gn-search';
        search.placeholder = 'Search headlines or domain…';
        search.setAttribute('aria-label', 'Filter global cyber news');
        search.addEventListener('input', () => {
            this.query = String(search.value || '').trim().toLowerCase();
            this.renderList();
        });
        subBar.appendChild(tagsWrap);
        subBar.appendChild(search);
        rightCol.appendChild(subBar);

        const list = el('div', 'cc-gn-list');
        this.listEl = list;
        rightCol.appendChild(list);

        grid.appendChild(leftCol);
        grid.appendChild(rightCol);
        b.appendChild(grid);

        this.items = FALLBACK_CYBER_NEWS.slice();
        this.renderList();
        this.drawMap();
        return win;
    },
    async fetchLive(manual) {
        if (this.statusEl && manual) this.statusEl.textContent = 'SYNCING LATEST GLOBAL BRIEF...';
        if (this.pillEl && manual) { this.pillEl.textContent = '● SYNCING'; this.pillEl.className = 'cc-ui-pill is-amber'; }
        this.nextRefresh = 60;
        try {
            const urls = [
                'https://hn.algolia.com/api/v1/search_by_date?tags=story&query=cybersecurity&hitsPerPage=12',
                'https://hn.algolia.com/api/v1/search_by_date?tags=story&query=vulnerability&hitsPerPage=10'
            ];
            const resps = await Promise.all(urls.map(u => fetchJsonWithTimeout(u, 8000).catch(() => ({ hits: [] }))));
            const seen = new Set();
            const hits = [];
            resps.forEach(d => {
                (Array.isArray(d && d.hits) ? d.hits : []).forEach(h => {
                    if (h && typeof h.title === 'string' && h.title.trim() && !seen.has(h.objectID)) { seen.add(h.objectID); hits.push(h); }
                });
            });
            hits.sort((a, b) => (b.created_at_i || 0) - (a.created_at_i || 0));
            const parsed = hits
                .slice(0, 18)
                .map(h => {
                    const cleanTitle = String(h.title || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 200);
                    const rawLink = safeUrl(h.url);
                    const safeId = String(h.objectID || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
                    const link = rawLink || ('https://news.ycombinator.com/item?id=' + encodeURIComponent(safeId));
                    let hostName = 'Global Wire';
                    try { hostName = new URL(link).hostname.replace(/^www\./, '').slice(0, 80); } catch (e) {}
                    return {
                        title: cleanTitle,
                        region: this.detectRegion(cleanTitle + ' ' + hostName),
                        tag: this.detectTag(cleanTitle),
                        source: hostName,
                        url: link,
                        ts: Number.isFinite(h.created_at_i) ? h.created_at_i * 1000 : Date.now()
                    };
                });
            if (parsed.length) {
                this.items = parsed;
                this.isLive = true;
                this.lastSync = Date.now();
                this.renderList();
                this.updateStatus();
                return;
            }
        } catch (e) {}
        this.isLive = false;
        this.lastSync = Date.now();
        this.renderList();
        this.updateStatus();
    },
    updateStatus() {
        if (this.pillEl) {
            this.pillEl.textContent = this.isLive ? '● LIVE FEED' : '● CACHED';
            this.pillEl.className = 'cc-ui-pill ' + (this.isLive ? 'is-lime' : 'is-cyan');
        }
        if (this.syncBarEl) {
            this.syncBarEl.style.width = Math.max(0, Math.min(100, (this.nextRefresh / 60) * 100)).toFixed(1) + '%';
        }
        if (!this.statusEl) return;
        const ts = this.lastSync ? new Date(this.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--';
        this.statusEl.textContent = (this.isLive ? 'LIVE' : 'OFFLINE CACHE') + ' · ' + ts + ' · SYNC ' + this.nextRefresh + 's';
    },
    renderList() {
        if (!this.listEl) return;
        if (this.kpiEl) {
            const cCve = this.items.filter(i => i.tag === 'CVE / PATCH').length;
            const cBr  = this.items.filter(i => i.tag === 'BREACH').length;
            const cAdv = this.items.filter(i => i.tag === 'ADVISORY').length;
            this.kpiEl.textContent = '';
            [
                ['TOTAL',   String(this.items.length), 'is-cyan'],
                ['CVE',     String(cCve),              'is-amber'],
                ['BREACH',  String(cBr),               'is-pink'],
                ['ADVISORY', String(cAdv),             'is-violet']
            ].forEach(([lbl, val, cls]) => {
                const k = el('div', 'cc-ui-kpi');
                k.appendChild(el('div', 'cc-ui-kpi-lbl', lbl));
                k.appendChild(el('div', 'cc-ui-kpi-val ' + cls, val));
                this.kpiEl.appendChild(k);
            });
        }
        document.querySelectorAll('[data-gn-reg]').forEach((b) => {
            b.classList.toggle('is-active', b.getAttribute('data-gn-reg') === this.region);
        });
        document.querySelectorAll('[data-gn-tag]').forEach((b) => {
            b.classList.toggle('is-active', b.getAttribute('data-gn-tag') === this.tagFilter);
        });
        let shown = this.region === 'ALL' ? this.items : this.items.filter(i => i.region === this.region);
        if (this.tagFilter !== 'ALL') shown = shown.filter(i => i.tag === this.tagFilter);
        if (this.query) {
            const q = this.query;
            shown = shown.filter(i =>
                String(i.title || '').toLowerCase().includes(q) ||
                String(i.source || '').toLowerCase().includes(q));
        }
        this.listEl.textContent = '';
        if (!shown.length) {
            this.listEl.appendChild(el('div', 'cc-gn-empty', 'No matching briefings — try ALL REGIONS or clear search.'));
            return;
        }
        shown.forEach((it) => {
            const tagCol = it.tag === 'BREACH' ? '#ec4899' : (it.tag === 'CVE / PATCH' ? '#fbbf24' : (it.tag === 'ADVISORY' ? '#34d399' : '#00e8ff'));
            const row = el('a', 'cc-gn-card');
            row.style.borderLeftColor = tagCol;
            row.href = safeUrl(it.url) || 'https://news.ycombinator.com/';
            row.target = '_blank';
            row.rel = 'noopener noreferrer';
            const top = el('div', 'cc-gn-card-top');
            const badge = el('span', 'cc-gn-badge', it.tag + ' · ' + it.region);
            badge.style.color = tagCol;
            badge.style.borderColor = tagCol + '66';
            badge.style.background = tagCol + '1a';
            const meta = el('span', 'cc-gn-meta', it.source + ' · ' + this.ago(it.ts) + ' ↗');
            top.appendChild(badge); top.appendChild(meta);
            const title = el('div', 'cc-gn-card-title', it.title);
            row.appendChild(top); row.appendChild(title);
            this.listEl.appendChild(row);
        });
    },
    drawMap() {
        const x = this.ctx, W = this.cv.width, H = this.cv.height;
        const t = performance.now() * 0.001;
        const cx = W * 0.5, cy = H * 0.51, R = Math.min(W, H) * 0.375;

        // Deep obsidian space vignette
        const bg = x.createRadialGradient(cx, cy, R * 0.25, cx, cy, W * 0.72);
        bg.addColorStop(0, '#0c1528'); bg.addColorStop(0.65, '#070b14'); bg.addColorStop(1, '#04060c');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);

        // Subtle starfield background
        x.fillStyle = 'rgba(226,232,240,0.45)';
        for (let s = 0; s < 28; s++) {
            const sx = (s * 97 + 19) % W, sy = (s * 61 + 11) % H;
            x.fillRect(sx, sy, (s % 5 === 0 ? 2 : 1), (s % 5 === 0 ? 2 : 1));
        }

        // Atmospheric Fresnel cyan-violet outer limb glow
        const halo = x.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.24);
        halo.addColorStop(0, 'rgba(0,232,255,0.22)');
        halo.addColorStop(0.45, 'rgba(139,92,246,0.14)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = halo;
        x.beginPath(); x.arc(cx, cy, R * 1.24, 0, Math.PI * 2); x.fill();

        // Dark 3D sphere body with directional specular lighting
        const sphG = x.createRadialGradient(cx - R * 0.36, cy - R * 0.38, R * 0.10, cx, cy, R);
        sphG.addColorStop(0, '#182b4a'); sphG.addColorStop(0.55, '#091121'); sphG.addColorStop(1, '#04070e');
        x.fillStyle = sphG;
        x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill();

        // Back half of tilted orbital satellite ring
        x.save();
        x.translate(cx, cy);
        x.rotate(-0.28);
        x.strokeStyle = 'rgba(139,92,246,0.34)';
        x.lineWidth = 1.4;
        x.beginPath(); x.ellipse(0, 0, R * 1.28, R * 0.28, 0, Math.PI, Math.PI * 2); x.stroke();
        x.restore();

        // Clip globe interior for crisp lat/lon wireframe & 3D continent polygons
        x.save();
        x.beginPath(); x.arc(cx, cy, R - 0.5, 0, Math.PI * 2); x.clip();

        // 3D Latitude & Longitude graticule lines
        x.lineWidth = 0.85;
        for (let lat = -60; lat <= 60; lat += 30) {
            x.strokeStyle = lat === 0 ? 'rgba(0,232,255,0.28)' : 'rgba(148,163,184,0.14)';
            x.beginPath();
            for (let lon = -180; lon <= 180; lon += 10) {
                const p = this.project3D(lat, lon, cx, cy, R, 1);
                if (lon === -180) x.moveTo(p.x, p.y);
                else x.lineTo(p.x, p.y);
            }
            x.stroke();
        }
        for (let lon = -180; lon < 180; lon += 30) {
            x.strokeStyle = 'rgba(148,163,184,0.12)';
            x.beginPath();
            for (let lat = -85; lat <= 85; lat += 10) {
                const p = this.project3D(lat, lon, cx, cy, R, 1);
                if (lat === -85) x.moveTo(p.x, p.y);
                else x.lineTo(p.x, p.y);
            }
            x.stroke();
        }

        // 3D stylized continent silhouettes (lat, lon pairs)
        const LAND3D = [
            [[70,-162],[70,-138],[68,-112],[62,-95],[58,-80],[52,-60],[44,-66],[38,-75],[30,-81],[25,-81],[29,-90],[26,-97],[18,-95],[12,-84],[16,-94],[22,-106],[32,-117],[40,-124],[50,-128],[60,-142],[64,-162]], // N. America
            [[76,-58],[81,-24],[72,-18],[62,-42],[68,-54]], // Greenland
            [[11,-75],[9,-62],[2,-50],[-6,-35],[-16,-39],[-24,-43],[-36,-54],[-54,-67],[-50,-74],[-32,-72],[-14,-77],[-2,-81]], // S. America
            [[60,-6],[70,18],[66,34],[58,36],[50,36],[44,30],[40,22],[44,12],[36,-6],[44,-9],[52,0]], // Europe
            [[58,-6],[58,0],[50,1],[51,-5]], // UK & Ireland
            [[36,-6],[36,10],[31,20],[32,32],[20,38],[11,50],[-2,42],[-16,38],[-26,34],[-34,25],[-34,18],[-20,13],[-6,11],[4,8],[6,-6],[14,-16],[26,-15]], // Africa
            [[70,38],[72,72],[72,118],[66,170],[54,142],[44,132],[34,120],[22,114],[12,108],[2,102],[8,96],[22,88],[18,74],[8,77],[24,66],[26,56],[14,44],[30,36],[42,40],[56,36]], // Asia
            [[44,142],[38,140],[31,131],[36,136]], // Japan
            [[-12,130],[-14,142],[-22,150],[-36,150],[-38,142],[-34,126],[-34,115],[-22,114],[-14,126]] // Australia
        ];
        LAND3D.forEach((poly) => {
            const pts = poly.map(([la, lo]) => this.project3D(la, lo, cx, cy, R, 1));
            const avgZ = pts.reduce((a, p) => a + p.z, 0) / pts.length;
            if (avgZ < -0.15) return;
            const front = avgZ > 0.1;
            x.fillStyle = front ? 'rgba(0,232,255,0.20)' : 'rgba(139,92,246,0.08)';
            x.strokeStyle = front ? 'rgba(0,232,255,0.62)' : 'rgba(139,92,246,0.25)';
            x.lineWidth = front ? 1.2 : 0.7;
            x.beginPath();
            pts.forEach((p, i) => i === 0 ? x.moveTo(p.x, p.y) : x.lineTo(p.x, p.y));
            x.closePath(); x.fill(); x.stroke();
        });

        // 3D Regional Beacons & Great-Circle Arc Packets
        const NODES3D = [
            { id: 'NA',     lat: 39,  lon: -98,  col: '#34d399' },
            { id: 'EU',     lat: 51,  lon: 12,   col: '#00e8ff' },
            { id: 'APAC',   lat: 34,  lon: 130,  col: '#ec4899' },
            { id: 'GLOBAL', lat: -10, lon: 18,   col: '#fbbf24' }
        ];
        for (let i = 0; i < NODES3D.length; i++) {
            const a = NODES3D[i], b = NODES3D[(i + 1) % NODES3D.length];
            x.strokeStyle = 'rgba(236,72,153,0.42)';
            x.lineWidth = 1.2;
            x.beginPath();
            let started = false;
            for (let k = 0; k <= 16; k++) {
                const u = k / 16;
                const la = a.lat + (b.lat - a.lat) * u;
                const lo = a.lon + (b.lon - a.lon) * u;
                const lift = 1 + Math.sin(u * Math.PI) * 0.16;
                const p = this.project3D(la, lo, cx, cy, R, lift);
                if (p.z > -0.1) {
                    if (!started) { x.moveTo(p.x, p.y); started = true; }
                    else x.lineTo(p.x, p.y);
                } else { started = false; }
            }
            x.stroke();
            const u = (t * 0.36 + i * 0.25) % 1;
            const pk = this.project3D(a.lat + (b.lat - a.lat) * u, a.lon + (b.lon - a.lon) * u, cx, cy, R, 1 + Math.sin(u * Math.PI) * 0.16);
            if (pk.z > 0) {
                x.fillStyle = '#e0f2fe';
                x.beginPath(); x.arc(pk.x, pk.y, 2.8, 0, Math.PI * 2); x.fill();
            }
        }
        x.restore();

        // Crisp glowing globe rim border
        x.strokeStyle = 'rgba(0,232,255,0.62)';
        x.lineWidth = 1.5;
        x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();

        // Front half of tilted orbital satellite ring + orbiting satellite beacon
        x.save();
        x.translate(cx, cy);
        x.rotate(-0.28);
        x.strokeStyle = 'rgba(0,232,255,0.55)';
        x.lineWidth = 1.5;
        x.beginPath(); x.ellipse(0, 0, R * 1.28, R * 0.28, 0, 0, Math.PI); x.stroke();
        const satA = t * 0.9;
        const satX = Math.cos(satA) * R * 1.28, satY = Math.sin(satA) * R * 0.28;
        if (Math.sin(satA) >= 0) {
            x.fillStyle = '#ec4899';
            x.beginPath(); x.arc(satX, satY, 3.6, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#ffffff';
            x.beginPath(); x.arc(satX, satY, 1.6, 0, Math.PI * 2); x.fill();
        }
        x.restore();

        // Draw foreground clickable 3D markers & store projected screen coords
        const nodes = [
            { id: 'NA',     lat: 39,  lon: -98,  col: '#34d399' },
            { id: 'EU',     lat: 51,  lon: 12,   col: '#00e8ff' },
            { id: 'APAC',   lat: 34,  lon: 130,  col: '#ec4899' },
            { id: 'GLOBAL', lat: -10, lon: 18,   col: '#fbbf24' }
        ];
        this._projectedNodes = nodes.map((n) => {
            const p = this.project3D(n.lat, n.lon, cx, cy, R, 1.02);
            return { ...n, x: p.x, y: p.y, z: p.z };
        });
        this._projectedNodes.forEach((n, idx) => {
            if (n.z < -0.08) return;
            const active = (this.region === 'ALL' || this.region === n.id);
            const r = 6 + ((t * 14 + idx * 5) % 14);
            x.strokeStyle = n.col; x.globalAlpha = active ? (1 - (r - 6) / 14) * 0.85 : 0.18;
            x.lineWidth = 1.6; x.beginPath(); x.arc(n.x, n.y, r, 0, Math.PI * 2); x.stroke();
            x.globalAlpha = active ? Math.min(1, 0.5 + n.z * 0.6) : 0.35;
            x.fillStyle = n.col; x.beginPath(); x.arc(n.x, n.y, this.region === n.id ? 6 : 4.2, 0, Math.PI * 2); x.fill();
            x.fillStyle = 'rgba(6,9,17,0.88)';
            x.fillRect(n.x - 20, n.y - 20, 40, 12);
            x.fillStyle = this.region === n.id ? n.col : '#e2e8f0';
            x.font = 'bold 8.5px monospace'; x.textAlign = 'center';
            x.fillText(n.id, n.x, n.y - 11);
            x.globalAlpha = 1;
        });
    },
    open() {
        this.build();
        host.open(this.id);
        this.fetchLive(false);
        if (!this.tickTimer) {
            this.tickTimer = setInterval(() => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) return;
                this.nextRefresh--;
                if (this.nextRefresh <= 0) this.fetchLive(false);
                else this.updateStatus();
            }, 1000);
        }
        if (!this.raf) {
            let last = performance.now();
            const loop = (now) => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) { this.raf = null; return; }
                const dt = Math.min(0.05, (now - last) / 1000);
                last = now;
                if (this.autoSpin && !this.dragging) this.rotY += dt * 0.28;
                this.drawMap();
                this.raf = requestAnimationFrame(loop);
            };
            this.raf = requestAnimationFrame(loop);
        }
    }
};
window.openCyberNewsGlobe = function () { CyberNewsGlobe.open(); };

/* =====================================================================
   10. CYBER 3D PRINTER LAB — INTERACTIVE LAYER-BY-LAYER MINI-GAME
   Pick a CyberCritters STL model & neon filament spool, keep nozzle temp
   in the green 200-215°C sweet spot, clear random filament clogs, and
   fabricate glowing 3D collectibles for BITZ!
   ===================================================================== */
const PRINT_MODELS = [
    { id: 'iggy',    name: 'IGGY-BYTE FIGURINE',   layers: 12, shape: 'dog' },
    { id: 'paw',     name: 'CYBER-PAW KEYCHAIN',   layers: 10, shape: 'paw' },
    { id: 'flipper', name: 'FLIPPER ZERO SHELL',   layers: 11, shape: 'box' },
    { id: 'cube',    name: 'MINI GAMECUBE CHARM',  layers: 12, shape: 'cube' }
];
const PRINT_SPOOLS = [
    { id: 'cyan', name: 'CYBER CYAN', col: '#00f3ff' },
    { id: 'pink', name: 'HYPER PINK', col: '#ff00a0' },
    { id: 'lime', name: 'VOLT LIME',  col: '#39ff14' },
    { id: 'gold', name: 'SOLAR GOLD', col: '#facc15' }
];

const PrinterGame = {
    id: 'win-printer3d',
    cv: null, ctx: null, raf: null, lastTs: 0,
    model: PRINT_MODELS[0], spool: PRINT_SPOOLS[0],
    printing: false, printComplete: false, lastCompleted: null,
    layer: 0, progress: 0, temp: 207, tempDrift: 0,
    quality: 100, clogged: false, clogTimer: 0, nozX: 0.5, nozDir: 1,
    printedCount: 0, sparks: [], statusEl: null, hudEl: null,
    build() {
        const win = makeWindow(this.id, '🖨️', '3D_PRINTER_LAB.EXE',
                               'top-12 left-1/2 -translate-x-1/2 w-[95vw] sm:w-[530px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('🖨️ CYBER 3D PRINTER LAB // FABRICATE COLLECTIBLES', 'text-[#facc15]'));

        // Model & Filament selectors
        const selRow = el('div', 'flex flex-wrap gap-1.5 items-center justify-between');
        const mWrap = el('div', 'flex flex-wrap gap-1');
        PRINT_MODELS.forEach((m) => {
            const bt = el('button', 'y2k-btn px-2 py-0.5 rounded font-silk text-[8px]', m.name);
            bt.setAttribute('data-pm', m.id);
            bt.addEventListener('click', () => {
                if (this.printing) {
                    this.say('Print in progress — finish or click RESET PLATE to switch models!');
                    host.sfx('click');
                    return;
                }
                this.model = m;
                this.resetPrinter({ silent: true });
                this.syncSelectors();
                this.say('Ready: ' + m.name + ' (' + m.layers + ' layers) loaded on clean build plate. Click START PRINT!');
                host.sfx('click');
            });
            mWrap.appendChild(bt);
        });
        const sWrap = el('div', 'flex gap-1 items-center');
        PRINT_SPOOLS.forEach((s) => {
            const sw = el('button', 'w-5 h-5 rounded-full border-2 transition');
            sw.title = s.name;
            sw.style.background = s.col;
            sw.setAttribute('data-ps', s.id);
            sw.addEventListener('click', () => {
                this.spool = s;
                host.sfx('click');
                this.syncSelectors();
                this.updateHud();
                if (this.ctx) this.draw();
            });
            sWrap.appendChild(sw);
        });
        selRow.appendChild(mWrap); selRow.appendChild(sWrap);
        b.appendChild(selRow);

        const hud = el('div', 'grid grid-cols-4 gap-1.5');
        hud.id = 'printerHudGrid';
        [['pTempCard', 'NOZZLE', '207°C', '#39ff14'],
         ['pLayerCard', 'LAYER', '0/12', '#00f3ff'],
         ['pQualCard', 'QUALITY', '100%', '#facc15'],
         ['pDoneCard', 'PRINTED', '0', '#ff00a0']].forEach(([cid, lbl, val, col]) => {
            const box = el('div', 'bg-[#070f1e] border rounded px-2 py-1 text-center');
            box.style.borderColor = col + '66';
            box.appendChild(el('div', 'font-pixel text-[6px] text-slate-400', lbl));
            const v = el('div', 'font-pixel text-[10px]', val);
            v.id = cid; v.style.color = col;
            box.appendChild(v);
            hud.appendChild(box);
        });
        this.hudEl = hud;
        b.appendChild(hud);

        // Smooth animated print progress bar
        const pTrack = el('div', 'w-full h-2.5 rounded-full bg-[#091224] border border-[#00f3ff]/40 overflow-hidden');
        const pFill = el('div', 'h-full transition-all duration-150');
        pFill.id = 'printerProgBar';
        pFill.style.cssText = 'width:0%;background:linear-gradient(90deg,#00f3ff,#39ff14);';
        pTrack.appendChild(pFill);
        b.appendChild(pTrack);

        const cv = document.createElement('canvas');
        cv.width = 460; cv.height = 235;
        cv.className = 'w-full rounded border-2 border-[#00f3ff] bg-[#060b16] block';
        this.cv = cv; this.ctx = cv.getContext('2d');
        b.appendChild(cv);

        const st = el('p', 'font-pixel text-[8px] text-[#39ff14] min-h-[16px]',
                      'Pick a model & neon spool, click START PRINT, and keep nozzle temp in 200-215°C!');
        this.statusEl = st;
        b.appendChild(st);

        const ctrls = el('div', 'flex flex-wrap gap-2 items-center');
        const startBtn = btn('▶ START PRINT', 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black');
        startBtn.id = 'printerStartBtn';
        startBtn.addEventListener('click', () => this.startPrint());
        const heatBtn = btn('🔥 HEAT +', 'border-[#fb923c] text-[#fb923c] hover:bg-[#fb923c] hover:text-black');
        heatBtn.addEventListener('click', () => { this.temp = Math.min(235, this.temp + 6.5); host.sfx('click'); this.updateHud(); });
        const coolBtn = btn('❄️ COOL FAN -', 'border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff] hover:text-black');
        coolBtn.addEventListener('click', () => { this.temp = Math.max(175, this.temp - 6.5); host.sfx('click'); this.updateHud(); });
        const clogBtn = btn('🧹 CLEAR CLOG', 'border-[#ff00a0] text-[#ff00a0] hover:bg-[#ff00a0] hover:text-black');
        clogBtn.id = 'printerClogBtn';
        clogBtn.addEventListener('click', () => this.clearClog());
        const resetBtn = btn('↺ RESET PLATE', 'border-[#94a3b8] text-[#cbd5e1] hover:bg-[#334155] hover:text-white');
        resetBtn.id = 'printerResetBtn';
        resetBtn.addEventListener('click', () => { this.resetPrinter(); host.sfx('click'); });
        ctrls.appendChild(startBtn); ctrls.appendChild(heatBtn); ctrls.appendChild(coolBtn); ctrls.appendChild(clogBtn); ctrls.appendChild(resetBtn);
        b.appendChild(ctrls);

        this.syncSelectors();
        this.updateHud();
        return win;
    },
    syncSelectors() {
        document.querySelectorAll('[data-pm]').forEach(b => {
            const on = b.getAttribute('data-pm') === this.model.id;
            b.style.borderColor = on ? '#facc15' : '';
            b.style.color = on ? '#facc15' : '';
            b.style.opacity = (this.printing && !on) ? '0.45' : '1';
        });
        document.querySelectorAll('[data-ps]').forEach(b => {
            const on = b.getAttribute('data-ps') === this.spool.id;
            b.style.borderColor = on ? '#ffffff' : '#1e293b';
            b.style.transform = on ? 'scale(1.18)' : '';
        });
    },
    say(t) { if (this.statusEl) this.statusEl.textContent = t; },
    resetPrinter(opts) {
        const silent = !!(opts && opts.silent);
        this.printing = false;
        this.printComplete = false;
        this.lastCompleted = null;
        this.layer = 0;
        this.progress = 0;
        this.temp = 207;
        this.tempDrift = 0;
        this.quality = 100;
        this.clogged = false;
        this.clogTimer = 0;
        this.nozX = 0.5;
        this.nozDir = 1;
        this.sparks = [];
        this.syncSelectors();
        this.updateHud();
        if (this.ctx) this.draw();
        if (!silent) {
            this.say('Build plate cleared & printer reset. Select any model & click START PRINT!');
        }
    },
    startPrint() {
        if (this.printing) return;
        this.resetPrinter({ silent: true });
        this.printing = true;
        this.clogTimer = 3.2 + Math.random() * 2.5;
        this.tempDrift = (Math.random() > 0.5 ? 1 : -1) * 5.2;
        this.syncSelectors();
        this.say('Printing ' + this.model.name + ' in ' + this.spool.name + ' — balance temp in GREEN zone!');
        host.sfx('powerup');
        this.updateHud();
    },
    clearClog() {
        if (!this.clogged) { this.say('Nozzle is flowing cleanly — no clog to clear!'); host.sfx('click'); return; }
        this.clogged = false;
        this.clogTimer = 4.0 + Math.random() * 3.0;
        this.quality = Math.min(100, this.quality + 4);
        this.say('✨ Nozzle unclogged! Smooth extrusion resumed (+4% quality)!');
        host.sfx('powerup');
        this.updateHud();
    },
    updateHud() {
        const pct = Math.max(0, Math.min(100, Math.round((this.progress / Math.max(1, this.model.layers)) * 100)));
        const inZone = (this.temp >= 200 && this.temp <= 215);
        const tEl = document.getElementById('pTempCard');
        if (tEl) { tEl.textContent = Math.round(this.temp) + '°C'; tEl.style.color = inZone ? '#39ff14' : (this.temp > 215 ? '#ff3355' : '#38bdf8'); }
        const lEl = document.getElementById('pLayerCard');
        if (lEl) lEl.textContent = Math.min(this.model.layers, Math.floor(this.progress)) + '/' + this.model.layers;
        const qEl = document.getElementById('pQualCard');
        if (qEl) qEl.textContent = Math.round(this.quality) + '%';
        const dEl = document.getElementById('pDoneCard');
        if (dEl) dEl.textContent = String(this.printedCount);
        const pBar = document.getElementById('printerProgBar');
        if (pBar) {
            pBar.style.width = pct + '%';
            pBar.style.background = this.clogged ? '#ff0055' : ('linear-gradient(90deg,' + this.spool.col + ',#39ff14)');
        }
        const cb = document.getElementById('printerClogBtn');
        if (cb) {
            cb.style.boxShadow = this.clogged ? '0 0 14px #ff00a0' : '';
            cb.textContent = this.clogged ? '⚠️ CLEAR CLOG NOW!' : '🧹 CLEAR CLOG';
        }
        const sb = document.getElementById('printerStartBtn');
        if (sb) {
            sb.disabled = this.printing;
            sb.style.opacity = this.printing ? '0.55' : '1';
            sb.textContent = this.printing ? '⏳ PRINTING...' : (this.printComplete ? '▶ PRINT AGAIN' : '▶ START PRINT');
        }
    },
    step(dt) {
        if (this.lastCompleted && !this.printing) {
            this.lastCompleted.timer -= dt;
            if (this.lastCompleted.timer <= 0) {
                this.lastCompleted = null;
                this.printComplete = false;
                this.updateHud();
            }
        }
        if (!this.printing) return;
        // Gentle unpredictable thermal drift requiring HEAT+ / COOL- balance
        if (Math.random() < dt * 0.45) this.tempDrift = (Math.random() - 0.5) * 13;
        this.temp = Math.max(175, Math.min(238, this.temp + this.tempDrift * dt));
        const inZone = (this.temp >= 200 && this.temp <= 215);
        if (!inZone) this.quality = Math.max(25, this.quality - dt * 5.5);

        this.clogTimer -= dt;
        if (!this.clogged && this.clogTimer <= 0 && this.progress < this.model.layers - 1.2) {
            this.clogged = true;
            this.say('⚠️ FILAMENT CLOG DETECTED! Click CLEAR CLOG to resume smooth extrusion!');
            host.sfx('glitch');
        }
        if (this.clogged) {
            this.quality = Math.max(20, this.quality - dt * 7.5);
        } else {
            // Sweep nozzle across bed & build layers
            this.nozX += this.nozDir * dt * 1.15;
            if (this.nozX > 0.85) { this.nozX = 0.85; this.nozDir = -1; }
            if (this.nozX < 0.15) { this.nozX = 0.15; this.nozDir = 1; }
            this.progress += dt * (inZone ? 0.92 : 0.48);
            this.layer = Math.min(this.model.layers, Math.floor(this.progress));
            if (Math.random() < 0.35) {
                this.sparks.push({ x: 130 + this.nozX * 200, y: 188 - this.progress * 10, vy: -18 - Math.random() * 14, life: 0.4 });
            }
        }
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            this.sparks[i].y += this.sparks[i].vy * dt; this.sparks[i].life -= dt;
            if (this.sparks[i].life <= 0) this.sparks.splice(i, 1);
        }
        if (this.progress >= this.model.layers) {
            const doneModel = this.model;
            const doneSpool = this.spool;
            const q = Math.round(this.quality);
            const bitz = q >= 85 ? 18 : 10;
            this.printedCount++;
            const earned = host.claim('printer3d_' + doneModel.id, bitz) || 0;
            // Fully reset internal print state, build plate, nozzle, sparks, and progress
            // so another model can be selected and printed immediately with zero stale state.
            this.printing = false;
            this.printComplete = true;
            this.clogged = false;
            this.clogTimer = 0;
            this.layer = 0;
            this.progress = 0;
            this.temp = 207;
            this.tempDrift = 0;
            this.quality = 100;
            this.nozX = 0.5;
            this.nozDir = 1;
            this.sparks = [];
            this.lastCompleted = { model: doneModel, spool: doneSpool, quality: q, bitz: earned, timer: 2.8 };
            this.syncSelectors();
            this.say('🎉 PRINT COMPLETE! ' + doneModel.name + ' (' + q + '% Quality)' + (earned ? ' • +' + earned + ' BITZ!' : ' • Collectible logged!') + ' Plate reset & ready!');
            host.say('3D Printer: fabricated ' + doneModel.name + ' (' + q + '% quality)!');
            host.sfx('powerup');
        }
        this.updateHud();
    },
    draw() {
        const x = this.ctx, W = this.cv.width, H = this.cv.height;
        const now = performance.now() * 0.001;
        const inZone = (this.temp >= 200 && this.temp <= 215);
        // Dark anodized enclosure backdrop + smoked glass ambient tint
        const bg = x.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0a1222'); bg.addColorStop(0.55, '#070c18'); bg.addColorStop(1, '#050812');
        x.fillStyle = bg; x.fillRect(0, 0, W, H);
        // Subtle enclosure precision coordinate grid
        x.strokeStyle = 'rgba(0,243,255,0.06)'; x.lineWidth = 1;
        for (let gx = 72; gx <= 388; gx += 20) { x.beginPath(); x.moveTo(gx, 18); x.lineTo(gx, 204); x.stroke(); }
        for (let gy = 18; gy <= 204; gy += 20) { x.beginPath(); x.moveTo(72, gy); x.lineTo(388, gy); x.stroke(); }
        // Overhead LED strip bar casting volumetric light cone across the PEI bed
        const ledG = x.createLinearGradient(0, 18, 0, 175);
        ledG.addColorStop(0, 'rgba(224,242,254,0.28)'); ledG.addColorStop(0.5, 'rgba(0,243,255,0.07)'); ledG.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = ledG; x.fillRect(78, 22, 304, 165);
        x.fillStyle = '#e0f2fe'; x.fillRect(102, 21, 256, 3);
        // Diagonal glass reflection sheen
        x.fillStyle = 'rgba(255,255,255,0.025)';
        x.beginPath(); x.moveTo(86, 18); x.lineTo(148, 18); x.lineTo(98, 204); x.lineTo(72, 204); x.closePath(); x.fill();
        // Brushed 2020 T-slot aluminum CoreXY extrusion gantry frame + black corner gussets
        x.strokeStyle = '#64748b'; x.lineWidth = 7; x.strokeRect(72, 18, 316, 186);
        x.strokeStyle = '#1e293b'; x.lineWidth = 1.5; x.strokeRect(72, 18, 316, 186);
        [[69, 15], [375, 15], [69, 191], [375, 191]].forEach(([cx, cy]) => {
            x.fillStyle = '#334155'; x.fillRect(cx, cy, 16, 16);
            x.fillStyle = '#94a3b8'; x.fillRect(cx + 6, cy + 6, 4, 4);
        });
        // Twin vertical Z lead screws
        [86, 368].forEach((lx) => {
            x.fillStyle = '#94a3b8'; x.fillRect(lx, 24, 6, 168);
            x.strokeStyle = '#334155'; x.lineWidth = 1;
            for (let sy = 28; sy < 190; sy += 6) { x.beginPath(); x.moveTo(lx, sy); x.lineTo(lx + 6, sy + 2); x.stroke(); }
        });
        // Heated PEI spring-steel build plate with thermal glow aura shifting by temperature
        const bedAura = this.temp > 215 ? 'rgba(255,51,85,0.34)' : (inZone ? 'rgba(251,146,60,0.30)' : 'rgba(56,189,248,0.22)');
        const bGlow = x.createLinearGradient(0, 180, 0, 210);
        bGlow.addColorStop(0, 'rgba(0,0,0,0)'); bGlow.addColorStop(1, bedAura);
        x.fillStyle = bGlow; x.fillRect(92, 178, 276, 20);
        x.fillStyle = '#1e293b'; x.fillRect(92, 194, 276, 14);
        x.fillStyle = '#facc15'; x.fillRect(96, 194, 268, 2);
        x.fillStyle = this.temp > 215 ? '#ff3355' : '#fb923c'; x.fillRect(102, 206, 256, 4);
        x.strokeStyle = 'rgba(250,204,21,0.52)'; x.lineWidth = 1;
        for (let tx = 104; tx <= 356; tx += 28) { x.beginPath(); x.moveTo(tx, 194); x.lineTo(tx, 200); x.stroke(); }

        // Digital PID Temperature gauge bar on right side
        const gx = 408, gy = 26, gw = 26, gh = 172;
        x.fillStyle = '#070f1e'; x.fillRect(gx, gy, gw, gh);
        const mapT = (t) => gy + gh - ((t - 175) / (238 - 175)) * gh;
        const yHi = mapT(215), yLo = mapT(200);
        x.fillStyle = 'rgba(57,255,20,0.30)'; x.fillRect(gx, yHi, gw, yLo - yHi);
        x.strokeStyle = '#39ff14'; x.lineWidth = 1.5; x.strokeRect(gx, yHi, gw, yLo - yHi);
        const yCur = mapT(this.temp);
        const tCol = inZone ? '#39ff14' : (this.temp > 215 ? '#ff3355' : '#38bdf8');
        x.fillStyle = tCol; x.fillRect(gx + 3, yCur, gw - 6, gy + gh - yCur);
        x.fillStyle = '#ffffff'; x.fillRect(gx + 2, yCur - 1, gw - 4, 2);
        x.strokeStyle = '#64748b'; x.lineWidth = 1.5; x.strokeRect(gx, gy, gw, gh);
        x.fillStyle = tCol; x.font = 'bold 9px monospace'; x.textAlign = 'center';
        x.fillText(Math.round(this.temp) + '°C', gx + gw / 2, gy + gh + 14);
        x.fillStyle = '#39ff14'; x.font = '7px monospace'; x.fillText('OK', gx + gw / 2, yHi + 10);

        // Detailed spoked filament spool + wound strands + runout sensor on left side
        x.save(); x.translate(36, 72); x.rotate(this.printing && !this.clogged ? now * 2.2 : 0);
        x.strokeStyle = this.spool.col; x.lineWidth = 9;
        x.beginPath(); x.arc(0, 0, 20, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.28)'; x.lineWidth = 1.5;
        x.beginPath(); x.arc(0, 0, 17, 0, Math.PI * 2); x.stroke();
        x.strokeStyle = '#0f172a'; x.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
            const a = k * Math.PI * 2 / 3;
            x.beginPath(); x.moveTo(-Math.cos(a) * 20, -Math.sin(a) * 20); x.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); x.stroke();
        }
        x.fillStyle = '#1e293b'; x.beginPath(); x.arc(0, 0, 8, 0, Math.PI * 2); x.fill();
        x.restore();
        x.fillStyle = '#1e293b'; x.fillRect(58, 42, 12, 16);
        x.fillStyle = this.clogged ? '#ff0055' : '#39ff14'; x.fillRect(62, 48, 4, 4);
        x.fillStyle = '#94a3b8'; x.font = 'bold 7px monospace'; x.textAlign = 'center';
        x.fillText(this.spool.id.toUpperCase(), 36, 108);

        // REAL-TIME MODEL EXTRUSION! Render actual recognizable STL silhouette onto a clipped reveal buffer
        // with blueprint ghost wireframe, infill cross-hatch ahead of the nozzle, and molten active scanline!
        const cxM = 230, baseY = 192, modH = 120, modTop = baseY - modH;
        const frac = Math.max(0, Math.min(1, this.progress / this.model.layers));
        const curPrintY = baseY - frac * modH;
        const activeLayerIdx = Math.floor(this.progress);
        const layerFrac = this.progress - activeLayerIdx;
        const goingRight = (activeLayerIdx % 2 === 0);
        const spanW = this.model.shape === 'box' ? 142 : (this.model.shape === 'paw' ? 124 : (this.model.shape === 'cube' ? 112 : 112));
        const sweepX = goingRight ? (cxM - spanW / 2 + layerFrac * spanW) : (cxM + spanW / 2 - layerFrac * spanW);
        const nozPx = this.printing ? Math.max(cxM - spanW / 2 - 4, Math.min(cxM + spanW / 2 + 4, sweepX)) : (130 + this.nozX * 200);
        const nozY = Math.max(46, curPrintY - 16);

        // Curved PTFE Bowden tube with traveling filament highlight beads
        x.strokeStyle = '#cbd5e1'; x.lineWidth = 3.5;
        x.beginPath(); x.moveTo(36, 52); x.bezierCurveTo(100, 12, nozPx - 20, 12, nozPx, nozY - 16); x.stroke();
        x.strokeStyle = this.spool.col; x.lineWidth = 1.4;
        x.setLineDash([6, 8]); x.lineDashOffset = this.printing && !this.clogged ? -now * 28 : 0;
        x.beginPath(); x.moveTo(36, 52); x.bezierCurveTo(100, 12, nozPx - 20, 12, nozPx, nozY - 16); x.stroke();
        x.setLineDash([]);

        // Helper drawing each ACTUAL recognizable STL object (used for ghost preview + clipped real extrusion!)
        const drawSTL = (ghost) => {
            const fill = ghost ? 'rgba(0,243,255,0.06)' : this.spool.col;
            const edge = ghost ? 'rgba(0,243,255,0.28)' : 'rgba(255,255,255,0.45)';
            const shd = ghost ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.28)';
            const acc = ghost ? 'rgba(0,243,255,0.18)' : '#0f172a';
            x.fillStyle = fill; x.strokeStyle = edge; x.lineWidth = ghost ? 1.2 : 1.5;
            if (ghost) x.setLineDash([4, 4]);
            if (this.model.shape === 'dog') {
                // Iggy-Byte Boston Terrier Figurine: base plinth, paws, tuxedo torso, collar, round head, bat ears, snout & eyes!
                x.fillRect(cxM - 54, baseY - 10, 108, 10); x.strokeRect(cxM - 54, baseY - 10, 108, 10);
                // Body & legs
                x.beginPath(); x.roundRect ? x.roundRect(cxM - 34, baseY - 62, 68, 52, 14) : x.rect(cxM - 34, baseY - 62, 68, 52);
                x.fill(); x.stroke();
                if (!ghost) {
                    x.fillStyle = '#f8fafc'; x.fillRect(cxM - 15, baseY - 58, 30, 44); // white Boston tuxedo chest
                    x.fillStyle = '#00f3ff'; x.fillRect(cxM - 28, baseY - 64, 56, 7);  // glowing collar
                    x.fillStyle = fill;
                }
                // Bat ears
                [[-1, -30], [1, 30]].forEach(([s, ex]) => {
                    x.beginPath(); x.moveTo(cxM + ex - s * 8, baseY - 94); x.lineTo(cxM + ex + s * 10, baseY - 122);
                    x.lineTo(cxM + ex + s * 14, baseY - 84); x.closePath(); x.fill(); x.stroke();
                    if (!ghost) { x.fillStyle = '#f472b6'; x.beginPath(); x.moveTo(cxM + ex - s * 3, baseY - 94); x.lineTo(cxM + ex + s * 8, baseY - 114); x.lineTo(cxM + ex + s * 9, baseY - 90); x.closePath(); x.fill(); x.fillStyle = fill; }
                });
                // Head
                x.beginPath(); x.arc(cxM, baseY - 82, 30, 0, Math.PI * 2); x.fill(); x.stroke();
                if (!ghost) {
                    x.fillStyle = '#f8fafc'; x.fillRect(cxM - 5, baseY - 108, 10, 26); // blaze stripe
                    x.beginPath(); x.ellipse(cxM, baseY - 72, 17, 11, 0, 0, Math.PI * 2); x.fill(); // muzzle
                    x.fillStyle = acc; x.beginPath(); x.arc(cxM - 13, baseY - 86, 5.5, 0, Math.PI * 2); x.arc(cxM + 13, baseY - 86, 5.5, 0, Math.PI * 2); x.fill();
                    x.fillStyle = '#fff'; x.beginPath(); x.arc(cxM - 11.5, baseY - 87.5, 2, 0, Math.PI * 2); x.arc(cxM + 14.5, baseY - 87.5, 2, 0, Math.PI * 2); x.fill();
                    x.fillStyle = acc; x.beginPath(); x.ellipse(cxM, baseY - 75, 5.5, 3.8, 0, 0, Math.PI * 2); x.fill(); // nose
                }
            } else if (this.model.shape === 'paw') {
                // Cyber-Paw Keychain: keyring loop + rounded palm pad + 4 sculpted toe beans!
                x.beginPath(); x.arc(cxM, baseY - 106, 12, 0, Math.PI * 2); x.stroke();
                x.beginPath(); x.ellipse(cxM, baseY - 38, 46, 36, 0, 0, Math.PI * 2); x.fill(); x.stroke();
                [[-44, -76, 16, 20, -0.35], [-16, -90, 15, 21, -0.1], [16, -90, 15, 21, 0.1], [44, -76, 16, 20, 0.35]].forEach(([ox, oy, rx, ry, rot]) => {
                    x.save(); x.translate(cxM + ox, baseY + oy); x.rotate(rot);
                    x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.restore();
                });
                if (!ghost) {
                    x.strokeStyle = 'rgba(0,243,255,0.65)'; x.lineWidth = 2.5;
                    x.beginPath(); x.arc(cxM, baseY - 38, 22, 0, Math.PI * 2); x.stroke();
                    x.fillStyle = '#060b16'; x.beginPath(); x.arc(cxM, baseY - 106, 6, 0, Math.PI * 2); x.fill();
                }
            } else if (this.model.shape === 'box') {
                // Flipper Zero Shell: beveled rounded body + glowing orange LCD screen + D-pad + IR bezel!
                x.beginPath(); x.roundRect ? x.roundRect(cxM - 70, baseY - 88, 140, 82, 16) : x.rect(cxM - 70, baseY - 88, 140, 82);
                x.fill(); x.stroke();
                if (!ghost) {
                    x.fillStyle = '#1e293b'; x.fillRect(cxM - 56, baseY - 74, 70, 44);
                    x.fillStyle = '#fb923c'; x.fillRect(cxM - 52, baseY - 70, 62, 36); // iconic LCD
                    x.fillStyle = '#0f172a'; x.font = 'bold 10px monospace'; x.textAlign = 'center'; x.fillText('CYBER', cxM - 21, baseY - 49);
                    // D-pad & back button
                    x.fillStyle = '#e2e8f0'; x.beginPath(); x.arc(cxM + 36, baseY - 52, 15, 0, Math.PI * 2); x.fill();
                    x.fillStyle = '#fb923c'; x.beginPath(); x.arc(cxM + 36, baseY - 52, 6, 0, Math.PI * 2); x.fill();
                    x.fillStyle = '#0f172a'; x.fillRect(cxM - 56, baseY - 22, 22, 6);
                }
            } else {
                // Mini GameCube Charm: sculpted indigo cube + disc lid circle + carry handle + 4 controller ports + amber LED!
                x.fillRect(cxM - 48, baseY - 110, 96, 12); x.strokeRect(cxM - 48, baseY - 110, 96, 12); // top handle
                x.fillRect(cxM - 52, baseY - 94, 104, 88); x.strokeRect(cxM - 52, baseY - 94, 104, 88);
                if (!ghost) {
                    x.fillStyle = '#d7dae2'; x.fillRect(cxM - 44, baseY - 82, 88, 66);
                    x.fillStyle = '#1e293b'; x.fillRect(cxM - 34, baseY - 34, 68, 12);
                    [[-24], [-8], [8], [24]].forEach(([px]) => { x.fillStyle = '#020617'; x.beginPath(); x.arc(cxM + px, baseY - 28, 4, 0, Math.PI * 2); x.fill(); });
                    x.fillStyle = '#334155'; x.beginPath(); x.arc(cxM, baseY - 62, 18, 0, Math.PI * 2); x.fill();
                    x.strokeStyle = '#94a3b8'; x.lineWidth = 2; x.stroke();
                    x.fillStyle = '#fb923c'; x.fillRect(cxM + 30, baseY - 76, 7, 7); // power LED
                }
            }
            // Grounded drop shadow
            if (!ghost) { x.fillStyle = shd; x.fillRect(cxM - spanW / 2, baseY - 2, spanW, 2); }
            x.setLineDash([]);
        };

        // 1. Subtle blueprint wireframe target silhouette so player sees what is being printed!
        drawSTL(true);

        // 2. Clipped completed printed layers BELOW current scanline with horizontal FDM layer lines & cylindrical gloss!
        if (frac > 0.005) {
            x.save();
            x.beginPath();
            x.rect(cxM - 90, curPrintY, 180, baseY - curPrintY + 2);
            // Also reveal the active extruded bead RIGHT behind the moving nozzle tip!
            if (this.printing && !this.clogged) {
                const bx0 = goingRight ? cxM - spanW / 2 : sweepX;
                const bw = goingRight ? (sweepX - (cxM - spanW / 2)) : (cxM + spanW / 2 - sweepX);
                x.rect(bx0, curPrintY - 10, Math.max(0, bw), 11);
            }
            x.clip();
            drawSTL(false);
            // Authentic fine horizontal FDM layer lines + 3D cylindrical specular wrap
            x.fillStyle = 'rgba(0,0,0,0.16)';
            for (let ly = baseY; ly >= curPrintY - 10; ly -= 5) x.fillRect(cxM - 85, ly, 170, 1);
            const cylS = x.createLinearGradient(cxM - spanW / 2, 0, cxM + spanW / 2, 0);
            cylS.addColorStop(0, 'rgba(0,0,0,0.28)'); cylS.addColorStop(0.28, 'rgba(255,255,255,0.20)');
            cylS.addColorStop(0.75, 'rgba(0,0,0,0.04)'); cylS.addColorStop(1, 'rgba(0,0,0,0.32)');
            x.fillStyle = cylS; x.fillRect(cxM - 85, modTop - 10, 170, modH + 14);
            x.restore();
            // Hot glowing molten filament bead edge right at the nozzle tip!
            if (this.printing && !this.clogged) {
                x.strokeStyle = '#fef08a'; x.lineWidth = 2.5;
                x.beginPath();
                x.moveTo(goingRight ? Math.max(cxM - spanW / 2, nozPx - 26) : Math.min(cxM + spanW / 2, nozPx + 26), curPrintY - 2);
                x.lineTo(nozPx, curPrintY - 2);
                x.stroke();
            }
        }
        x.globalAlpha = 1;

        // Extruder linear rail + Voron Stealthburner carriage + glowing logo + twin cooling ducts + brass nozzle
        x.fillStyle = '#475569'; x.fillRect(76, nozY - 12, 308, 6);
        x.fillStyle = '#94a3b8'; x.fillRect(76, nozY - 11, 308, 2);
        x.fillStyle = '#0f172a'; x.fillRect(nozPx - 20, nozY - 20, 40, 22);
        x.strokeStyle = this.clogged ? '#ff0055' : '#38bdf8'; x.lineWidth = 2;
        x.strokeRect(nozPx - 20, nozY - 20, 40, 22);
        x.fillStyle = this.clogged ? '#ff0055' : '#00f3ff';
        x.fillRect(nozPx - 5, nozY - 15, 10, 4); // glowing toolhead chevron
        x.fillStyle = '#334155'; x.fillRect(nozPx - 26, nozY - 6, 8, 14); x.fillRect(nozPx + 18, nozY - 6, 8, 14); // cooling ducts
        x.fillStyle = '#b45309'; x.fillRect(nozPx - 9, nozY + 2, 18, 6);
        x.fillStyle = '#facc15';
        x.beginPath(); x.moveTo(nozPx - 6, nozY + 8); x.lineTo(nozPx + 6, nozY + 8); x.lineTo(nozPx, nozY + 18); x.closePath(); x.fill();
        if (this.printing && !this.clogged) {
            x.fillStyle = 'rgba(255,200,70,0.45)';
            x.beginPath(); x.arc(nozPx, nozY + 18, 5.5, 0, Math.PI * 2); x.fill();
        }

        // Glow sparks under nozzle
        this.sparks.forEach(s => {
            x.fillStyle = this.spool.col; x.globalAlpha = Math.max(0, s.life * 2);
            x.fillRect(s.x - 2, s.y - 2, 4, 4);
        });
        x.globalAlpha = 1;
        if (this.clogged) {
            x.fillStyle = 'rgba(255,0,85,0.22)'; x.fillRect(72, 18, 316, 186);
            x.fillStyle = '#ff3366'; x.font = 'bold 14px monospace'; x.textAlign = 'center';
            x.fillText('⚠ FILAMENT CLOG — CLICK CLEAR CLOG!', 230, 56);
        } else if (this.lastCompleted && !this.printing) {
            const lc = this.lastCompleted;
            const alpha = Math.max(0.2, Math.min(1, lc.timer / 0.8));
            x.save();
            x.globalAlpha = alpha;
            x.fillStyle = 'rgba(5,16,28,0.84)';
            x.fillRect(92, 34, 276, 48);
            x.strokeStyle = '#39ff14';
            x.lineWidth = 1.5;
            x.strokeRect(92, 34, 276, 48);
            x.fillStyle = '#39ff14';
            x.font = 'bold 11px monospace';
            x.textAlign = 'center';
            x.fillText('✓ COMPLETE: ' + lc.model.name, 230, 53);
            x.fillStyle = '#e2e8f0';
            x.font = '9px monospace';
            x.fillText('QUALITY ' + lc.quality + '%' + (lc.bitz ? ' · +' + lc.bitz + ' BITZ' : ' · READY') + ' · PLATE RESET', 230, 70);
            x.restore();
        } else if (!this.printing) {
            x.fillStyle = 'rgba(0,243,255,0.82)';
            x.font = 'bold 8px monospace';
            x.textAlign = 'right';
            x.fillText('READY · ' + this.model.name, 362, 34);
        }
    },
    open() {
        this.build();
        if (!this.printing && (this.progress >= this.model.layers || this.printComplete)) {
            this.resetPrinter({ silent: true });
        } else {
            this.syncSelectors();
            this.updateHud();
        }
        host.open(this.id);
        this.lastTs = performance.now();
        if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
        const loop = (ts) => {
            const w = document.getElementById(this.id);
            if (!w || w.classList.contains('hidden')) { this.raf = null; return; }
            const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
            this.lastTs = ts;
            this.step(dt);
            this.draw();
            this.raf = requestAnimationFrame(loop);
        };
        this.raf = requestAnimationFrame(loop);
    }
};
window.openPrinterGame = function () { PrinterGame.open(); };

/* =====================================================================
   11. GAMER MINI-FRIDGE — STOCKED WITH IGGY BEER & CHILLED CANS
   Distinct from the Regular Tap Bar Counter! Features frosty craft
   IGGY BEER (Boston Terrier root beer / brew), temperature dial, RGB
   interior lighting switcher, and chilled can-pop animation.
   ===================================================================== */
const FRIDGE_STOCK = [
    { id: 'iggybeer',  name: 'IGGY BEER',       tag: 'SIGNATURE CRAFT ROOT BEER', col: '#f59e0b', badge: '🍺', boost: 10, desc: 'Ice-cold amber craft cyber root beer brewed for the Iggy-Byte crew — frosty vanilla foam, zero proof!' },
    { id: 'iggyzero',  name: 'IGGY BEER DARK',  tag: 'SPICED ZERO-SUGAR BREW',    col: '#d97706', badge: '🍻', boost: 9,  desc: 'Bold dark spiced sassafras & cyber-ginger root beer straight from the top shelf.' },
    { id: 'pawvolt',   name: 'PAW-VOLT CHILL',  tag: 'FROSTED ENERGY CAN',        col: '#00f3ff', badge: '⚡', boost: 8,  desc: 'Sub-zero blue-raspberry energy can with crisp glowing pull-tab.' },
    { id: 'bytefizz',  name: 'BYTE-FIZZ LIME',  tag: 'CITRUS SODA CAN',           col: '#39ff14', badge: '🧪', boost: 7,  desc: 'Neon lime-citrus fizz chilled to perfection at 36°F.' },
    { id: 'iggyberry', name: 'IGGY-BERRY ICE',  tag: 'NEON BERRY SPARKLER',       col: '#ff00a0', badge: '🍓', boost: 8,  desc: 'Sparkling berry blast with icy mist condensation.' },
    { id: 'h2o',       name: 'CYBER H2O',       tag: 'PURE HYDRATION',            col: '#38bdf8', badge: '🧊', boost: 6,  desc: 'Ultra-crisp filtered glacier water — stay hydrated while coding!' }
];

const MiniFridge = {
    id: 'win-fridge',
    sel: FRIDGE_STOCK[0], tempF: 36, ledCol: '#f59e0b', popped: 0, lastBoost: 0, poppedEl: null,
    build() {
        const win = makeWindow(this.id, '🍺', 'GAMER_MINI_FRIDGE.EXE',
                               'top-14 left-1/2 -translate-x-1/2 w-[95vw] sm:w-[500px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'y2k-body cc-fr-body';

        // Sleek cooler console header
        const hdr = el('div', 'cc-ui-hdr');
        const hLeft = el('div', '');
        hLeft.appendChild(el('div', 'cc-ui-eyebrow', 'CHILLED BEVERAGE VAULT · GLASS DOOR'));
        hLeft.appendChild(el('div', 'cc-ui-title', 'GAMER MINI-FRIDGE'));
        hdr.appendChild(hLeft);
        hdr.appendChild(el('span', 'cc-ui-pill is-amber', '● COOLING'));
        b.appendChild(hdr);

        // Glass-door illuminated fridge cavity
        const cavity = el('div', 'cc-fr-cavity');
        cavity.id = 'fridgeCavity';
        cavity.style.borderColor = this.ledCol;
        cavity.style.boxShadow = 'inset 0 0 36px rgba(245,158,11,0.22)';

        // Top digital thermostat strip inside fridge
        const topBar = el('div', 'cc-fr-topbar');
        const tempSpan = el('span', 'cc-fr-temp', '❄ ' + this.tempF + '°F CHILLED');
        tempSpan.id = 'fridgeTempRead';
        const cntSpan = el('span', 'cc-fr-cnt', 'CRACKED 0');
        this.poppedEl = cntSpan;
        const rgbRow = el('div', 'cc-fr-rgb');
        rgbRow.appendChild(el('span', 'cc-ui-sec-lbl', 'LED'));
        [
            ['#f59e0b', 'Amber'],
            ['#00e8ff', 'Cyan'],
            ['#8b5cf6', 'Violet'],
            ['#ec4899', 'Magenta'],
            ['#34d399', 'Emerald']
        ].forEach(([c, label]) => {
            const dot = el('button', 'cc-fr-swatch');
            dot.type = 'button';
            dot.style.background = c;
            dot.title = label + ' LED accent';
            dot.setAttribute('aria-label', label + ' LED accent');
            dot.addEventListener('click', () => {
                this.ledCol = c;
                cavity.style.borderColor = c;
                cavity.style.boxShadow = 'inset 0 0 40px ' + c + '48';
                rgbRow.querySelectorAll('.cc-fr-swatch').forEach(s => s.classList.toggle('is-active', s === dot));
                if (typeof window.setMiniFridge3D === 'function') window.setMiniFridge3D(this.tempF, this.ledCol);
                host.sfx('click');
            });
            if (c === this.ledCol) dot.classList.add('is-active');
            rgbRow.appendChild(dot);
        });
        topBar.appendChild(tempSpan);
        topBar.appendChild(cntSpan);
        topBar.appendChild(rgbRow);
        cavity.appendChild(topBar);

        // Live Precision Thermostat Slider (32°F–42°F) synced with 3D OLED header
        const thermRow = el('div', 'cc-fr-therm-row');
        const tMin = el('span', 'cc-fr-therm-end', '32°F');
        const tSlider = document.createElement('input');
        tSlider.type = 'range'; tSlider.min = '32'; tSlider.max = '42'; tSlider.value = String(this.tempF);
        tSlider.id = 'fridgeTempSlider';
        tSlider.className = 'cc-fr-therm-slider';
        tSlider.setAttribute('aria-label', 'Mini fridge temperature in Fahrenheit');
        const tMax = el('span', 'cc-fr-therm-end', '42°F');
        const syncTempUI = () => {
            const tr = document.getElementById('fridgeTempRead');
            if (tr) tr.textContent = '❄ ' + this.tempF + '°F ' + (this.tempF <= 35 ? 'SUB-ZERO' : 'CHILLED');
            tSlider.value = String(this.tempF);
            if (typeof window.setMiniFridge3D === 'function') window.setMiniFridge3D(this.tempF, this.ledCol);
        };
        tSlider.addEventListener('input', () => {
            this.tempF = Number(tSlider.value) || 36;
            syncTempUI();
        });
        thermRow.appendChild(tMin); thermRow.appendChild(tSlider); thermRow.appendChild(tMax);
        cavity.appendChild(thermRow);

        // Illuminated glass shelves with shaded craft bottles & tall cans
        const shelf = el('div', 'cc-fr-shelf');
        FRIDGE_STOCK.forEach((item, idx) => {
            const card = el('button', 'cc-fr-card');
            card.type = 'button';
            card.setAttribute('data-fridge-item', item.id);
            const isBottle = idx < 2;
            const vessel = el('div', 'cc-fr-vessel');
            if (isBottle) {
                vessel.classList.add('is-bottle');
                vessel.style.background = 'linear-gradient(155deg,' + item.col + 'cc 0%,#78350f 62%,#451a03 100%)';
                vessel.style.borderColor = item.col;
                vessel.style.boxShadow = '0 0 12px ' + item.col + '44';
                const neck = el('div', 'cc-fr-neck');
                neck.style.borderColor = item.col;
                const cap = el('div', 'cc-fr-cap');
                const lbl = el('div', 'cc-fr-lbl', 'IGGY');
                lbl.style.background = item.col;
                vessel.appendChild(neck); vessel.appendChild(cap); vessel.appendChild(lbl);
            } else {
                vessel.classList.add('is-can');
                vessel.style.background = 'linear-gradient(155deg,#091224 0%,' + item.col + '88 45%,#091224 100%)';
                vessel.style.borderColor = item.col;
                vessel.style.boxShadow = '0 0 12px ' + item.col + '44';
                vessel.appendChild(el('div', 'cc-fr-lid'));
                vessel.appendChild(el('span', 'cc-fr-ico', item.badge));
            }
            const nm = el('div', 'cc-fr-name', item.name);
            nm.style.color = item.col;
            const tg = el('div', 'cc-fr-tag', item.tag);
            const boost = el('span', 'cc-fr-boost', '+' + item.boost + ' EN');
            boost.style.color = item.col;
            card.appendChild(vessel); card.appendChild(nm); card.appendChild(tg); card.appendChild(boost);
            card.addEventListener('click', () => this.select(item.id));
            shelf.appendChild(card);
        });
        cavity.appendChild(shelf);
        cavity.appendChild(el('div', 'cc-fr-glare'));
        b.appendChild(cavity);

        const desc = el('div', 'cc-fr-desc');
        desc.id = 'fridgeDesc';
        b.appendChild(desc);

        const actions = el('div', 'cc-ui-actions');
        const popBtn = el('button', 'cc-ui-cta cc-ui-cta--amber', '🍺 POP OPEN COLD ONE');
        popBtn.type = 'button';
        popBtn.addEventListener('click', () => this.popDrink());
        const chillBtn = el('button', 'cc-ui-cta cc-ui-cta--cyan', '❄ EXTRA FROST (-2°F)');
        chillBtn.type = 'button';
        chillBtn.addEventListener('click', () => {
            this.tempF = this.tempF <= 33 ? 42 : this.tempF - 2;
            syncTempUI();
            host.sfx('click');
        });
        actions.appendChild(popBtn); actions.appendChild(chillBtn);
        b.appendChild(actions);

        const st = el('p', 'cc-ui-status', 'Grab an ice-cold IGGY BEER or chilled cyber drink from the fridge!');
        st.id = 'fridgeStatus';
        b.appendChild(st);

        this.select('iggybeer');
        return win;
    },
    select(id) {
        const it = FRIDGE_STOCK.find(x => x.id === id) || FRIDGE_STOCK[0];
        this.sel = it;
        host.sfx('click');
        document.querySelectorAll('[data-fridge-item]').forEach(c => {
            const on = c.getAttribute('data-fridge-item') === it.id;
            c.classList.toggle('is-active', on);
            c.style.borderColor = on ? it.col : '';
            c.style.boxShadow = on ? ('0 0 14px ' + it.col + '44') : '';
        });
        const d = document.getElementById('fridgeDesc');
        if (d) {
            d.textContent = '';
            const b = document.createElement('strong');
            b.style.color = it.col;
            b.textContent = it.badge + ' ' + it.name;
            d.appendChild(b);
            d.appendChild(document.createTextNode(' — ' + it.desc));
        }
    },
    popDrink() {
        const it = this.sel;
        this.popped++;
        if (this.poppedEl) this.poppedEl.textContent = 'CRACKED ' + this.popped;
        const paid = host.claim('gamer-fridge-iggy-beer', 15);
        const st = host.state();
        const now = Date.now();
        let boostMsg = '';
        if (st && typeof st.energy === 'number' && now - this.lastBoost > 45000) {
            st.energy = clamp(st.energy + it.boost, 0, 100);
            this.lastBoost = now;
            host.stats(); host.save();
            boostMsg = ' (+' + it.boost + ' Critter Energy!)';
        }
        const status = document.getElementById('fridgeStatus');
        if (status) {
            status.textContent = '*PSSSHT!* Cracked open an ice-cold ' + it.name + ' at ' + this.tempF + '°F!' +
                (paid ? ' +' + paid + ' BITZ!' : '') + boostMsg;
        }
        host.say('Mini-Fridge: cracked open an ice-cold ' + it.name + '!');
        host.sfx('powerup');
    },
    open() { this.build(); host.open(this.id); }
};
window.openMiniFridge = function () { MiniFridge.open(); };

/* =====================================================================
   12. CRITTER SMASH MELEE — SUPER SMASH BROS. KNOCKOFF (CRT TV & GAMECUBE)
   True Smash Bros. percentage-based knockback, 3-stock battle, double jump,
   Light Jab, Heavy Smash Launch, Up-B Recovery, falling Smash Orbs, and
   Blast-Zone KO explosions!
   ===================================================================== */
const SMASH_FIGHTERS = [
    { id: 'iggy',    name: 'IGGY-BYTE',       shape: 'dog',     col: '#00f3ff', accent: '#ff00a0', spd: 215, jmp: 395, pwr: 1.05, wt: 1.00, icon: '🐶', spec: 'Bark Wave',     specType: 'proj',  specCol: '#00f3ff', ult: 'Omega Bark Beam',     ultType: 'beam' },
    { id: 'koda',    name: 'BLIZZARD-BOLT',   shape: 'wolf',    col: '#e0f2fe', accent: '#38bdf8', spd: 235, jmp: 410, pwr: 0.98, wt: 0.95, icon: '🐺', spec: 'Frost Shard',   specType: 'proj',  specCol: '#7dd3fc', ult: 'Glacier Storm',       ultType: 'blizzard' },
    { id: 'getty',   name: 'GEDDY-SPAGHETTI', shape: 'cat',     col: '#f97316', accent: '#facc15', spd: 252, jmp: 425, pwr: 0.92, wt: 0.88, icon: '🐱', spec: 'Noodle Dash',   specType: 'dash',  specCol: '#fde047', ult: 'Pasta Tornado',       ultType: 'tornado' },
    { id: 'hamster', name: 'HAMSTER-PLUMBER', shape: 'hamster', col: '#c89262', accent: '#39ff14', spd: 220, jmp: 390, pwr: 1.02, wt: 0.92, icon: '🐹', spec: 'Wrench Toss',   specType: 'proj',  specCol: '#39ff14', ult: 'Pipe Wrench Barrage', ultType: 'barrage' },
    { id: 'bram',    name: 'BRAM-CORE',       shape: 'bear',    col: '#d97706', accent: '#39ff14', spd: 186, jmp: 368, pwr: 1.24, wt: 1.22, icon: '🐻', spec: 'Core Slam',     specType: 'burst', specCol: '#f59e0b', ult: 'Reactor Quake',       ultType: 'quake' },
    { id: 'spike',   name: 'SPIKE-NODE',      shape: 'hog',     col: '#a855f7', accent: '#39ff14', spd: 226, jmp: 400, pwr: 1.08, wt: 0.96, icon: '🦔', spec: 'Spin Node',     specType: 'dash',  specCol: '#c084fc', ult: 'Quill Nova',          ultType: 'nova' },
    { id: 'nova',    name: 'NOVA-FOX',        shape: 'fox',     col: '#f43f5e', accent: '#facc15', spd: 248, jmp: 420, pwr: 1.00, wt: 0.90, icon: '🦊', spec: 'Starburst',     specType: 'proj',  specCol: '#fb7185', ult: 'Supernova Meteor',    ultType: 'meteor' },
    { id: 'panda',   name: 'GLITCH-PANDA',    shape: 'panda',   col: '#f1f5f9', accent: '#10b981', spd: 196, jmp: 382, pwr: 1.16, wt: 1.18, icon: '🐼', spec: 'Glitch Pulse',  specType: 'burst', specCol: '#34d399', ult: 'Kernel Panic',        ultType: 'glitch' },
    { id: 'owl',     name: 'BYTE-OWL',        shape: 'owl',     col: '#6366f1', accent: '#22d3ee', spd: 218, jmp: 448, pwr: 0.96, wt: 0.86, icon: '🦉', spec: 'Sonic Feather', specType: 'proj',  specCol: '#67e8f9', ult: 'Cyber Talon Dive',    ultType: 'dive' },
    { id: 'shark',   name: 'VOLT-SHARK',      shape: 'shark',   col: '#0ea5e9', accent: '#facc15', spd: 228, jmp: 392, pwr: 1.14, wt: 1.10, icon: '🦈', spec: 'Arc Lunge',     specType: 'dash',  specCol: '#38bdf8', ult: 'Volt Tsunami',        ultType: 'tsunami' }
];

const SMASH_STAGES = [
    {
        id: 'crt', name: 'CRT Battleground',
        bgTop: '#060318', bgBot: '#130b36', grid: 'rgba(0,243,255,0.09)', edge: '#00f3ff', platEdge: '#ff00a0',
        plats: [
            { x: 95,  y: 280, w: 410, h: 18, solid: true },
            { x: 135, y: 196, w: 112, h: 9,  solid: false },
            { x: 353, y: 196, w: 112, h: 9,  solid: false },
            { x: 244, y: 132, w: 112, h: 9,  solid: false }
        ]
    },
    {
        id: 'fd', name: 'Server Stack FD',
        bgTop: '#020b12', bgBot: '#06202e', grid: 'rgba(57,255,20,0.08)', edge: '#39ff14', platEdge: '#00f3ff',
        plats: [
            { x: 70,  y: 282, w: 460, h: 20, solid: true }
        ]
    },
    {
        id: 'sky', name: 'Desk Skyline',
        bgTop: '#160524', bgBot: '#0b1433', grid: 'rgba(250,204,21,0.08)', edge: '#facc15', platEdge: '#38bdf8',
        plats: [
            { x: 105, y: 284, w: 390, h: 17, solid: true },
            { x: 225, y: 162, w: 150, h: 9,  solid: false },
            { x: 95,  y: 220, w: 96,  h: 9,  solid: false },
            { x: 409, y: 220, w: 96,  h: 9,  solid: false }
        ]
    },
    {
        id: 'vault', name: 'Firewall Vault',
        bgTop: '#14030b', bgBot: '#29071a', grid: 'rgba(255,42,85,0.08)', edge: '#ff2a55', platEdge: '#facc15',
        plats: [
            { x: 85,  y: 282, w: 430, h: 18, solid: true },
            { x: 115, y: 202, w: 104, h: 9,  solid: false },
            { x: 381, y: 202, w: 104, h: 9,  solid: false }
        ]
    },
    {
        id: 'dojo', name: 'Neon Rooftop Dojo',
        bgTop: '#0d0626', bgBot: '#260d3d', grid: 'rgba(244,114,182,0.06)', edge: '#f472b6', platEdge: '#fde047',
        plats: [
            { x: 92,  y: 282, w: 416, h: 18, solid: true },
            { x: 210, y: 176, w: 180, h: 9,  solid: false },
            { x: 98,  y: 228, w: 88,  h: 9,  solid: false },
            { x: 414, y: 228, w: 88,  h: 9,  solid: false }
        ]
    },
    {
        id: 'castle', name: 'Cyber Castle',
        bgTop: '#0b0a20', bgBot: '#1e1b4b', grid: 'rgba(129,140,248,0.08)', edge: '#818cf8', platEdge: '#38bdf8',
        plats: [
            { x: 52,  y: 286, w: 496, h: 22, solid: true },
            { x: 64,  y: 196, w: 120, h: 9,  solid: false },
            { x: 416, y: 196, w: 120, h: 9,  solid: false },
            { x: 200, y: 230, w: 200, h: 9,  solid: false },
            { x: 224, y: 138, w: 152, h: 9,  solid: false }
        ]
    },
    {
        id: 'stadium', name: 'Critter Stadium',
        bgTop: '#041418', bgBot: '#0f2933', grid: 'rgba(0,243,255,0.07)', edge: '#22d3ee', platEdge: '#39ff14',
        plats: [
            { x: 76,  y: 284, w: 448, h: 18, solid: true },
            { x: 140, y: 206, w: 118, h: 9,  solid: false },
            { x: 342, y: 206, w: 118, h: 9,  solid: false }
        ]
    },
    {
        id: 'corneria', name: 'Packet Carrier',
        bgTop: '#060218', bgBot: '#1b0b38', grid: 'rgba(255,0,160,0.08)', edge: '#ff00a0', platEdge: '#00f3ff',
        plats: [
            { x: 68,  y: 274, w: 464, h: 18, solid: true },
            { x: 86,  y: 186, w: 88,  h: 9,  solid: false },
            { x: 242, y: 212, w: 132, h: 9,  solid: false },
            { x: 454, y: 170, w: 84,  h: 9,  solid: false }
        ]
    },
    {
        id: 'dream', name: 'Cloud Fountain',
        bgTop: '#070322', bgBot: '#1e1040', grid: 'rgba(192,132,252,0.07)', edge: '#c084fc', platEdge: '#facc15',
        plats: [
            { x: 102, y: 282, w: 396, h: 18, solid: true },
            { x: 244, y: 146, w: 112, h: 9,  solid: false }
        ]
    }
];

const SMASH_DIFF = {
    'VERY EASY': { react: 0.75, atkRate: 0.85, dodge: 0.02, recover: 0.45, spdMult: 0.65, chaseItem: 0.08 },
    EASY:        { react: 1.80, atkRate: 2.00, dodge: 0.08, recover: 0.65, spdMult: 0.82, chaseItem: 0.15 },
    NORMAL:      { react: 3.10, atkRate: 3.80, dodge: 0.22, recover: 0.88, spdMult: 1.00, chaseItem: 0.45 },
    HARD:        { react: 4.80, atkRate: 5.80, dodge: 0.40, recover: 0.98, spdMult: 1.12, chaseItem: 0.78 },
    INSANE:      { react: 7.20, atkRate: 8.60, dodge: 0.62, recover: 1.00, spdMult: 1.24, chaseItem: 0.95 }
};

const SMASH_ITEMS = [
    { kind: 'sword',     name: 'USB Beam Sword',   col: '#00f3ff', uses: 5, reach: 78, dmg: 14, kb: 168, scale: 3.0, icon: '⚔' },
    { kind: 'hammer',    name: 'LAN Hammer',       col: '#facc15', uses: 3, reach: 68, dmg: 24, kb: 215, scale: 3.8, icon: '🔨' },
    { kind: 'whip',      name: 'Patch Cable Whip', col: '#39ff14', uses: 5, reach: 94, dmg: 12, kb: 145, scale: 2.5, icon: '〰' },
    { kind: 'bomb',      name: 'Thermal Bomb',     col: '#ff2a55', uses: 1, reach: 60, dmg: 22, kb: 205, scale: 3.6, icon: '💣' },
    { kind: 'heal',      name: 'Battery Pack',     col: '#34d399', uses: 0, reach: 0,  dmg: 0,  kb: 0,   scale: 0,   icon: '🔋' },
    { kind: 'blaster',   name: 'Laser Blaster',    col: '#38bdf8', uses: 6, reach: 260,dmg: 10, kb: 115, scale: 1.8, icon: '🔫' },
    { kind: 'boomerang', name: 'Keycap Boomerang', col: '#fb923c', uses: 3, reach: 220,dmg: 13, kb: 140, scale: 2.2, icon: '🪃' },
    { kind: 'cryofan',   name: 'Cryo Fan',         col: '#67e8f9', uses: 3, reach: 220,dmg: 11, kb: 125, scale: 1.9, icon: '❄' }
];

const CritterSmash = {
    id: 'win-smash',
    cv: null, ctx: null, raf: null, lastTs: 0, clock: 0,
    rosterIdx: 0, stageIdx: 0, diffKey: 'NORMAL', muted: false, paused: false, touchOpen: false,
    isMax: false, matchState: 'title', listeningAction: null,
    keybinds: null, keybindEls: {}, startOverlayEl: null, startBtnEl: null, startMetaEl: null,
    DEFAULT_KEYS: {
        left: 'a', right: 'd', jump: 'w', drop: 's',
        jab: 'j', smash: 'k', special: 'l', shield: 'u',
        pause: 'p', rematch: 'r'
    },
    KEYS_STORAGE_KEY: 'critterSmashKeybinds_v1',
    keys: {}, p1: null, cpu: null,
    fx: [], rings: [], projs: [], orbs: [], items: [], coreItems: [],
    orbTimer: 6.0, itemTimer: 3.8, coreTimer: 16.0,
    envTimer: 5.2, envActive: 0, envDir: 1, movPlatX: 300, vaultLaserY: 195, dreamLY: 205, dreamRY: 180,
    ultBanner: '', ultBannerCol: '#facc15', ultBannerTimer: 0, ultFlash: 0,
    ultVfxType: '', ultVfxTimer: 0, ultVfxX: 300, ultVfxY: 200, ultVfxFace: 1, ultVfxCol: '#facc15',
    fsBound: false, VW: 600, VH: 340,
    winner: null, hitstop: 0, shake: 0, combo: 0, comboTimer: 0,
    hudEl: null, msgEl: null, touchPadEl: null, keyDownFn: null, keyUpFn: null,
    audioCtx: null, musicTimer: null, musicStep: 0, musicStageId: null, musicGain: null,

    sfx(kind) {
        if (this.muted) return;
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            if (!this.audioCtx) this.audioCtx = new AC();
            const c = this.audioCtx;
            if (c.state === 'suspended') c.resume().catch(() => {});
            const o = c.createOscillator(), g = c.createGain();
            o.connect(g); g.connect(c.destination);
            const now = c.currentTime;
            if (kind === 'jab') { o.type = 'triangle'; o.frequency.setValueAtTime(320, now); o.frequency.exponentialRampToValueAtTime(140, now + 0.06); g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.07); o.start(now); o.stop(now + 0.08); }
            else if (kind === 'smash') { o.type = 'sawtooth'; o.frequency.setValueAtTime(190, now); o.frequency.exponentialRampToValueAtTime(55, now + 0.16); g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.17); o.start(now); o.stop(now + 0.18); }
            else if (kind === 'spec') { o.type = 'square'; o.frequency.setValueAtTime(520, now); o.frequency.exponentialRampToValueAtTime(880, now + 0.11); g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12); o.start(now); o.stop(now + 0.13); }
            else if (kind === 'ult') { o.type = 'sawtooth'; o.frequency.setValueAtTime(240, now); o.frequency.exponentialRampToValueAtTime(980, now + 0.18); o.frequency.exponentialRampToValueAtTime(110, now + 0.48); g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.50); o.start(now); o.stop(now + 0.52); }
            else if (kind === 'core') { o.type = 'sine'; o.frequency.setValueAtTime(523, now); o.frequency.setValueAtTime(659, now + 0.07); o.frequency.setValueAtTime(784, now + 0.14); o.frequency.setValueAtTime(1046, now + 0.21); g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.42); o.start(now); o.stop(now + 0.44); }
            else if (kind === 'jump') { o.type = 'sine'; o.frequency.setValueAtTime(260, now); o.frequency.exponentialRampToValueAtTime(480, now + 0.08); g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09); o.start(now); o.stop(now + 0.10); }
            else if (kind === 'shield') { o.type = 'sine'; o.frequency.setValueAtTime(640, now); o.frequency.exponentialRampToValueAtTime(300, now + 0.06); g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.07); o.start(now); o.stop(now + 0.08); }
            else if (kind === 'ko') { o.type = 'sawtooth'; o.frequency.setValueAtTime(420, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.38); g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.40); o.start(now); o.stop(now + 0.41); }
            else if (kind === 'win') { o.type = 'triangle'; o.frequency.setValueAtTime(440, now); o.frequency.setValueAtTime(554, now + 0.1); o.frequency.setValueAtTime(659, now + 0.2); g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.42); o.start(now); o.stop(now + 0.44); }
        } catch (_) {}
    },


    // === Unique Web Audio API Procedural Music Loops (1 per Stage) ===
    STAGE_TRACKS: {
        crt:   { bpm: 130, bass: [55,55,65.4,55, 73.4,73.4,65.4,49], lead: [220,261.6,329.6,392, 329.6,261.6,293.7,246.9], wave: 'square', bwave: 'sawtooth', vol: 0.048 },
        fd:    { bpm: 138, bass: [41.2,41.2,49,41.2, 55,41.2,61.7,49], lead: [164.8,196,246.9,220, 164.8,246.9,293.7,246.9], wave: 'sawtooth', bwave: 'sawtooth', vol: 0.044 },
        sky:   { bpm: 115, bass: [65.4,65.4,73.4,82.4, 98,98,87.3,73.4], lead: [261.6,329.6,392,493.9, 392,329.6,349.2,293.7], wave: 'triangle', bwave: 'triangle', vol: 0.052 },
        vault: { bpm: 142, bass: [46.2,46.2,46.2,51.9, 46.2,46.2,61.7,55], lead: [185,185,220,185, 233.1,185,277.2,220], wave: 'square', bwave: 'sawtooth', vol: 0.042 },
        dojo:  { bpm: 122, bass: [58.3,58.3,73.4,58.3, 87.3,73.4,65.4,58.3], lead: [293.7,349.2,440,523.3, 440,349.2,392,293.7], wave: 'sine', bwave: 'triangle', vol: 0.056 }
    },

    ensureAudioCtx() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            if (!this.audioCtx) this.audioCtx = new AC();
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
            return this.audioCtx;
        } catch (_) { return null; }
    },

    startMusic() {
        if (this.muted || this.paused || this.matchState !== 'playing' || this.winner) return;
        const st = SMASH_STAGES[this.stageIdx] || SMASH_STAGES[0];
        const tr = this.STAGE_TRACKS[st.id] || this.STAGE_TRACKS.crt;
        if (this.musicTimer && this.musicStageId === st.id) return;
        this.stopMusic();
        const c = this.ensureAudioCtx();
        this.musicStageId = st.id;
        this.musicStep = 0;
        const stepMs = Math.max(85, Math.round((60000 / tr.bpm) / 2));
        if (c) {
            try {
                const mg = c.createGain();
                mg.gain.setValueAtTime(tr.vol, c.currentTime);
                mg.connect(c.destination);
                this.musicGain = mg;
            } catch (_) { this.musicGain = null; }
        }
        this.musicTimer = setInterval(() => {
            if (this.muted || this.paused || this.matchState !== 'playing' || this.winner) return;
            const ctx = this.audioCtx;
            if (!ctx || !this.musicGain) { this.musicStep = (this.musicStep + 1) % 16; return; }
            try {
                const now = ctx.currentTime;
                const s = this.musicStep;
                const dur = Math.max(0.06, (stepMs / 1000) * 0.82);
                // Bass pulse
                const bFreq = tr.bass[s % tr.bass.length];
                const bo = ctx.createOscillator(), bg = ctx.createGain();
                bo.type = tr.bwave;
                bo.frequency.setValueAtTime(bFreq, now);
                bg.gain.setValueAtTime(0.55, now);
                bg.gain.exponentialRampToValueAtTime(0.001, now + dur);
                bo.connect(bg); bg.connect(this.musicGain);
                bo.start(now); bo.stop(now + dur + 0.01);
                // Lead / arp melody on off-beats & phrases
                if (s % 2 === 0 || s % 8 === 7) {
                    const lFreq = tr.lead[s % tr.lead.length] * (s >= 8 ? 1.0 : 1.0);
                    const lo = ctx.createOscillator(), lg = ctx.createGain();
                    lo.type = tr.wave;
                    lo.frequency.setValueAtTime(lFreq, now);
                    if (st.id === 'dojo') lo.frequency.exponentialRampToValueAtTime(lFreq * 0.992, now + dur);
                    lg.gain.setValueAtTime(st.id === 'dojo' ? 0.38 : 0.26, now);
                    lg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.92);
                    lo.connect(lg); lg.connect(this.musicGain);
                    lo.start(now); lo.stop(now + dur + 0.01);
                }
                // Soft synthesized kick/tick rhythm
                if (s % 4 === 0) {
                    const ko = ctx.createOscillator(), kg = ctx.createGain();
                    ko.type = 'sine';
                    ko.frequency.setValueAtTime(st.id === 'vault' ? 145 : 120, now);
                    ko.frequency.exponentialRampToValueAtTime(38, now + 0.09);
                    kg.gain.setValueAtTime(0.75, now);
                    kg.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
                    ko.connect(kg); kg.connect(this.musicGain);
                    ko.start(now); ko.stop(now + 0.11);
                }
            } catch (_) {}
            this.musicStep = (this.musicStep + 1) % 16;
        }, stepMs);
    },

    stopMusic() {
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
        this.musicStageId = null;
        if (this.musicGain) {
            try { this.musicGain.disconnect(); } catch (_) {}
            this.musicGain = null;
        }
    },

    syncMusic() {
        if (this.muted || this.paused || this.matchState !== 'playing' || this.winner) {
            this.stopMusic();
        } else {
            this.startMusic();
        }
    },

    pctColor(p) {
        if (p >= 120) return '#ff2a55';
        if (p >= 80) return '#fb923c';
        if (p >= 40) return '#facc15';
        return '#e2e8f0';
    },

    syncFullscreenUI() {
        const win = document.getElementById(this.id);
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement || null;
        const inFs = !!(win && fsEl === win);
        if (win) {
            const maxBtn = win.querySelector('[data-smash-max]');
            if (maxBtn) {
                maxBtn.textContent = this.isMax ? '❐' : '□';
                maxBtn.title = this.isMax ? 'Restore window' : 'Maximize';
                maxBtn.setAttribute('aria-pressed', String(this.isMax));
            }
            const fsBtn = win.querySelector('[data-smash-fs]');
            if (fsBtn) {
                fsBtn.textContent = inFs ? '❐' : '⛶';
                fsBtn.title = inFs ? 'Exit full screen' : 'Full screen';
                fsBtn.setAttribute('aria-pressed', String(inFs));
            }
        }
    },

    bindFullscreenListener() {
        if (this.fsBound || typeof document === 'undefined' || !document.addEventListener) return;
        this.fsBound = true;
        const onFs = () => {
            const win = document.getElementById(this.id);
            const fsEl = document.fullscreenElement || document.webkitFullscreenElement || null;
            if (!fsEl && win && win.classList.contains('is-max') && this.isMax) {
                // Keep maximized state cleared cleanly when exiting browser fullscreen via Esc
                this.isMax = false;
                win.classList.remove('is-max');
            }
            this.syncFullscreenUI();
        };
        document.addEventListener('fullscreenchange', onFs);
        document.addEventListener('webkitfullscreenchange', onFs);
    },

    toggleMaximize() {
        const win = document.getElementById(this.id);
        if (!win) return;
        this.isMax = !this.isMax;
        win.classList.toggle('is-max', this.isMax);
        this.syncFullscreenUI();
    },

    toggleFullscreen() {
        const win = document.getElementById(this.id);
        if (!win) return;
        this.bindFullscreenListener();
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement || null;
        if (fsEl === win) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) Promise.resolve(exit.call(document)).catch(() => {});
            this.isMax = false;
            win.classList.remove('is-max');
            this.syncFullscreenUI();
        } else if (win.requestFullscreen || win.webkitRequestFullscreen) {
            this.isMax = true;
            win.classList.add('is-max');
            const req = win.requestFullscreen || win.webkitRequestFullscreen;
            Promise.resolve(req.call(win)).catch(() => {});
            this.syncFullscreenUI();
        } else {
            this.toggleMaximize();
        }
    },

    closeWindow() {
        const win = document.getElementById(this.id);
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement || null;
        if (fsEl && (fsEl === win || (win && win.contains && win.contains(fsEl)))) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) Promise.resolve(exit.call(document)).catch(() => {});
        }
        this.isMax = false;
        this.listeningAction = null;
        this.keys = {};
        if (this.raf && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(this.raf);
        }
        this.raf = null;
        this.stopMusic();
        if (win) {
            win.classList.remove('is-max');
            win.classList.add('hidden');
        }
        this.syncFullscreenUI();
        if (typeof host !== 'undefined' && host && typeof host.close === 'function') {
            try { host.close(this.id); } catch (_) {}
        }
    },

    loadKeybinds() {
        const base = Object.assign({}, this.DEFAULT_KEYS);
        try {
            if (typeof localStorage !== 'undefined') {
                const raw = localStorage.getItem(this.KEYS_STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                        Object.keys(base).forEach(act => {
                            const v = parsed[act];
                            if (typeof v === 'string' && v.length > 0 && v.length <= 16) base[act] = v.toLowerCase();
                        });
                    }
                }
            }
        } catch (_) {}
        this.keybinds = base;
        return base;
    },

    saveKeybinds() {
        try {
            if (typeof localStorage !== 'undefined' && this.keybinds) {
                localStorage.setItem(this.KEYS_STORAGE_KEY, JSON.stringify(this.keybinds));
            }
        } catch (_) {}
    },

    resetKeybinds() {
        this.keybinds = Object.assign({}, this.DEFAULT_KEYS);
        this.listeningAction = null;
        this.saveKeybinds();
        this.syncKeybindUI();
        this.say('Controls reset to defaults.');
    },

    formatKey(k) {
        if (!k) return '?';
        if (k === ' ') return 'SPACE';
        if (k.startsWith('arrow')) return k.slice(5).toUpperCase();
        return k.toUpperCase();
    },

    syncKeybindUI() {
        if (!this.keybinds) this.loadKeybinds();
        Object.keys(this.keybindEls || {}).forEach(act => {
            const bt = this.keybindEls[act];
            if (!bt) return;
            const listening = this.listeningAction === act;
            bt.textContent = listening ? 'PRESS KEY...' : this.formatKey(this.keybinds[act]);
            bt.classList.toggle('is-listening', listening);
        });
    },

    syncStartOverlay() {
        if (!this.startOverlayEl) return;
        const show = (this.matchState === 'title');
        this.startOverlayEl.classList.toggle('hidden', !show);
        if (show && this.startMetaEl && this.p1 && this.cpu) {
            const st = SMASH_STAGES[this.stageIdx];
            while (this.startMetaEl.firstChild) this.startMetaEl.removeChild(this.startMetaEl.firstChild);
            const row = el('div', 'smash-vs-card');
            const p1Chip = el('span', 'smash-vs-fighter');
            p1Chip.style.borderColor = this.p1.spec.col;
            p1Chip.style.color = this.p1.spec.col;
            p1Chip.textContent = 'P1 ' + this.p1.spec.icon + ' ' + this.p1.spec.name;
            const vsSep = el('span', 'smash-vs-sep', 'VS');
            const cpuChip = el('span', 'smash-vs-fighter');
            cpuChip.style.borderColor = '#ff4fd8';
            cpuChip.style.color = '#ff4fd8';
            cpuChip.textContent = 'CPU ' + this.cpu.spec.icon + ' ' + this.cpu.spec.name;
            const stageChip = el('span', 'smash-vs-stage', '· ' + st.name + ' [' + this.diffKey + ']');
            row.appendChild(p1Chip); row.appendChild(vsSep); row.appendChild(cpuChip); row.appendChild(stageChip);
            this.startMetaEl.appendChild(row);
        }
    },

    startMatch() {
        if (this.matchState === 'playing') return;
        this.matchState = 'playing';
        this.paused = false;
        this.keys = {};
        this.syncSelectors();
        this.syncStartOverlay();
        host.sfx('click');
        this.startMusic();
        this.say('FIGHT! ' + this.p1.spec.name + ' vs ' + this.cpu.spec.name + ' — ' + SMASH_STAGES[this.stageIdx].name + ' [' + this.diffKey + ']');
    },

    returnToSetup() {
        this.matchState = 'title';
        this.paused = false;
        this.keys = {};
        this.stopMusic();
        this.resetMatch(true);
        this.syncSelectors();
        this.syncStartOverlay();
        this.say('Select Fighter, Stage & Difficulty — then press START MATCH!');
    },

    build() {
        const win = makeWindow(this.id, '💥', 'CRITTER_SMASH_MELEE.EXE',
                               'top-6 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[600px]');
        const tb = win.querySelector('.y2k-titlebar');
        if (tb && !tb.querySelector('.smash-window-controls')) {
            const closeBtn = tb.querySelector('button');
            const ctrlWrap = document.createElement('div');
            ctrlWrap.className = 'smash-window-controls';
            ctrlWrap.setAttribute('role', 'group');
            ctrlWrap.setAttribute('aria-label', 'Smash window controls');

            const maxBtn = document.createElement('button');
            maxBtn.type = 'button';
            maxBtn.className = 'blog-window-control';
            maxBtn.setAttribute('data-smash-max', '');
            maxBtn.setAttribute('aria-pressed', 'false');
            maxBtn.setAttribute('aria-label', 'Maximize Smash window');
            maxBtn.title = 'Maximize';
            maxBtn.textContent = '□';
            maxBtn.addEventListener('click', (e) => { e.stopPropagation(); this.toggleMaximize(); });

            const fsBtn = document.createElement('button');
            fsBtn.type = 'button';
            fsBtn.className = 'blog-window-control';
            fsBtn.setAttribute('data-smash-fs', '');
            fsBtn.setAttribute('aria-pressed', 'false');
            fsBtn.setAttribute('aria-label', 'Toggle Smash fullscreen');
            fsBtn.title = 'Full screen';
            fsBtn.textContent = '⛶';
            fsBtn.addEventListener('click', (e) => { e.stopPropagation(); this.toggleFullscreen(); });

            ctrlWrap.appendChild(maxBtn);
            ctrlWrap.appendChild(fsBtn);
            if (closeBtn) {
                closeBtn.className = 'blog-window-control blog-window-control-close';
                closeBtn.onclick = (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.closeWindow(); };
                ctrlWrap.appendChild(closeBtn);
            }
            this.bindFullscreenListener();
            tb.appendChild(ctrlWrap);
        }

        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('💥 CRITTER SMASH MELEE // 10-FIGHTER ARENA', 'text-[#ff00a0]'));

        // Fighter roster grid (10 unique fighters with color-coded signature pips)
        const fBtns = el('div', 'flex flex-wrap gap-1 smash-roster-row');
        SMASH_FIGHTERS.forEach((f, idx) => {
            const bt = el('button', 'y2k-btn smash-f-btn px-1.5 py-0.5 rounded font-silk text-[7px]', f.icon + ' ' + f.name);
            bt.setAttribute('data-sm-f', String(idx));
            bt.style.setProperty('--sm-col', f.col);
            bt.setAttribute('title', f.spec + ' | ULT: ' + f.ult);
            bt.addEventListener('click', () => {
                if (this.matchState === 'playing') {
                    this.say('Fighter locked during active match! Click SETUP to change fighter.');
                    return;
                }
                this.rosterIdx = idx; host.sfx('click'); this.resetMatch(true);
            });
            fBtns.appendChild(bt);
        });
        b.appendChild(fBtns);

        // Dedicated Stage Row (never shares a line with Difficulty!)
        const stageRow = el('div', 'flex flex-wrap gap-1 items-center w-full smash-stage-row');
        stageRow.setAttribute('data-sm-stage-row', '');
        SMASH_STAGES.forEach((st, si) => {
            const sb = el('button', 'y2k-btn smash-st-btn px-1.5 py-0.5 rounded font-pixel text-[7px]', st.name);
            sb.setAttribute('data-sm-st', String(si));
            sb.style.setProperty('--st-col', st.edge || '#facc15');
            sb.addEventListener('click', () => { this.stageIdx = si; host.sfx('click'); this.resetMatch(this.matchState === 'title'); });
            stageRow.appendChild(sb);
        });
        b.appendChild(stageRow);

        // Dedicated Difficulty + Utility Row underneath Stages
        const diffCtrlRow = el('div', 'flex flex-wrap gap-1 items-center justify-between w-full');
        const diffSel = el('div', 'flex flex-wrap gap-0.5 items-center');
        diffSel.setAttribute('data-sm-diff-row', '');
        ['VERY EASY', 'EASY', 'NORMAL', 'HARD', 'INSANE'].forEach(dk => {
            const db = el('button', 'y2k-btn px-1.5 py-0.5 rounded font-pixel text-[7px]', dk);
            db.setAttribute('data-sm-df', dk);
            db.addEventListener('click', () => {
                this.diffKey = dk; host.sfx('click'); this.syncSelectors(); this.syncStartOverlay();
                this.say('CPU Difficulty set to ' + dk + '.');
            });
            diffSel.appendChild(db);
        });

        const rightCtrl = el('div', 'flex flex-wrap gap-1 items-center');
        const muteBt = btn('🔊', 'border-cyan-400 text-cyan-300 text-[8px] py-0.5 px-1.5');
        muteBt.setAttribute('title', 'Toggle Sound');
        muteBt.addEventListener('click', () => { this.muted = !this.muted; muteBt.textContent = this.muted ? '🔇' : '🔊'; this.syncMusic(); });
        const pauseBt = btn('⏸', 'border-amber-400 text-amber-300 text-[8px] py-0.5 px-1.5');
        pauseBt.setAttribute('title', 'Pause (P)');
        pauseBt.addEventListener('click', () => this.togglePause());
        const touchBt = btn('🎮', 'border-pink-400 text-pink-300 text-[8px] py-0.5 px-1.5');
        touchBt.setAttribute('title', 'Toggle Touch Controls');
        touchBt.addEventListener('click', () => {
            this.touchOpen = !this.touchOpen;
            if (this.touchPadEl) this.touchPadEl.classList.toggle('hidden', !this.touchOpen);
        });
        const setupBt = btn('⚙ SETUP', 'border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff] hover:text-black text-[7px] py-0.5 px-2');
        setupBt.setAttribute('title', 'Return to pre-match setup to change fighter');
        setupBt.addEventListener('click', () => { host.sfx('click'); this.returnToSetup(); });
        const rst = btn('↻ REMATCH', 'border-[#facc15] text-[#facc15] hover:bg-[#facc15] hover:text-black text-[7px] py-0.5 px-2');
        rst.addEventListener('click', () => { host.sfx('click'); this.resetMatch(false); });
        rightCtrl.appendChild(muteBt); rightCtrl.appendChild(pauseBt); rightCtrl.appendChild(touchBt); rightCtrl.appendChild(setupBt); rightCtrl.appendChild(rst);
        diffCtrlRow.appendChild(diffSel); diffCtrlRow.appendChild(rightCtrl);
        b.appendChild(diffCtrlRow);

        // Safe-DOM Arcade Telemetry HUD strip (paired P1 vs CPU fighter cards)
        const hud = el('div', 'smash-hud-bar');
        this.hudEl = hud;
        b.appendChild(hud);

        // Arena canvas
        const cv = document.createElement('canvas');
        cv.width = 1200; cv.height = 680;
        cv.tabIndex = 0;
        cv.className = 'rounded border-2 border-[#00f3ff] bg-[#050816] block outline-none';
        cv.addEventListener('pointerdown', () => { try { cv.focus(); } catch (_) {} });
        this.cv = cv; this.ctx = cv.getContext('2d');
        const arenaWrap = el('div', 'smash-arena-wrap');
        arenaWrap.appendChild(cv);

        // Pre-match CyberCritters Retro 3D Pixel-Block PRESS START overlay
        const startOv = el('div', 'smash-start-overlay');
        const startMeta = el('div', 'font-silk text-[10px] sm:text-[11px] text-[#facc15] tracking-wide', '');
        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'smash-press-start-btn';
        startBtn.setAttribute('data-smash-start', '');
        startBtn.setAttribute('aria-label', 'Press Start to begin battle');
        startBtn.title = 'Click or press ENTER / SPACE to start!';
        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox', '0 0 360 156');
        svg.setAttribute('class', 'smash-ps-svg');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'PRESS START');
        const defs = document.createElementNS(svgNS, 'defs');
        const grad = document.createElementNS(svgNS, 'linearGradient');
        grad.setAttribute('id', 'ccPressGrad');
        grad.setAttribute('x1', '0'); grad.setAttribute('y1', '0');
        grad.setAttribute('x2', '0'); grad.setAttribute('y2', '1');
        [['0%', '#00f3ff'], ['22%', '#00f3ff'], ['22.1%', '#38bdf8'], ['44%', '#38bdf8'],
         ['44.1%', '#8b5cf6'], ['68%', '#8b5cf6'], ['68.1%', '#ec4899'], ['86%', '#ec4899'],
         ['86.1%', '#ff2a55'], ['100%', '#ff2a55']].forEach(([off, col]) => {
            const stop = document.createElementNS(svgNS, 'stop');
            stop.setAttribute('offset', off);
            stop.setAttribute('stop-color', col);
            grad.appendChild(stop);
        });
        defs.appendChild(grad);
        svg.appendChild(defs);
        const mkLine = (txt, y) => {
            const grp = document.createElementNS(svgNS, 'g');
            // Chunky 3D extruded black drop shadow layers
            [[6, 6], [5, 5], [4, 4], [3, 3], [2, 2]].forEach(([dx, dy]) => {
                const st = document.createElementNS(svgNS, 'text');
                st.setAttribute('x', String(180 - dx));
                st.setAttribute('y', String(y + dy));
                st.setAttribute('text-anchor', 'middle');
                st.setAttribute('font-family', '"Press Start 2P", monospace');
                st.setAttribute('font-size', '52');
                st.setAttribute('font-weight', '900');
                st.setAttribute('letter-spacing', '3');
                st.setAttribute('fill', '#050816');
                st.setAttribute('stroke', '#000000');
                st.setAttribute('stroke-width', '9');
                st.setAttribute('stroke-linejoin', 'round');
                st.textContent = txt;
                grp.appendChild(st);
            });
            // Crisp white inner rim highlight
            const rim = document.createElementNS(svgNS, 'text');
            rim.setAttribute('x', '180'); rim.setAttribute('y', String(y));
            rim.setAttribute('text-anchor', 'middle');
            rim.setAttribute('font-family', '"Press Start 2P", monospace');
            rim.setAttribute('font-size', '52');
            rim.setAttribute('font-weight', '900');
            rim.setAttribute('letter-spacing', '3');
            rim.setAttribute('fill', 'none');
            rim.setAttribute('stroke', '#ffffff');
            rim.setAttribute('stroke-width', '5');
            rim.setAttribute('stroke-linejoin', 'round');
            rim.textContent = txt;
            grp.appendChild(rim);
            // Gradient band foreground fill
            const fg = document.createElementNS(svgNS, 'text');
            fg.setAttribute('x', '180'); fg.setAttribute('y', String(y));
            fg.setAttribute('text-anchor', 'middle');
            fg.setAttribute('font-family', '"Press Start 2P", monospace');
            fg.setAttribute('font-size', '52');
            fg.setAttribute('font-weight', '900');
            fg.setAttribute('letter-spacing', '3');
            fg.setAttribute('fill', 'url(#ccPressGrad)');
            fg.textContent = txt;
            grp.appendChild(fg);
            return grp;
        };
        svg.appendChild(mkLine('PRESS', 66));
        svg.appendChild(mkLine('START', 136));
        startBtn.appendChild(svg);
        startBtn.addEventListener('click', () => this.startMatch());
        startBtn.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { e.preventDefault(); this.startMatch(); } });
        const startHint = el('div', 'font-pixel text-[7px] sm:text-[8px] text-cyan-200/90', 'PICK FIGHTER · STAGE · DIFFICULTY — THEN CLICK OR PRESS ENTER / SPACE');
        startOv.appendChild(startBtn);
        startOv.appendChild(startMeta);
        startOv.appendChild(startHint);
        this.startOverlayEl = startOv;
        this.startMetaEl = startMeta;
        this.startBtnEl = startBtn;
        arenaWrap.appendChild(startOv);
        b.appendChild(arenaWrap);

        // Click-to-Rebind Keycap Legend Bar (persisted in localStorage)
        this.loadKeybinds();
        this.keybindEls = {};
        const keysBar = el('div', 'flex flex-wrap gap-x-2 gap-y-1 items-center justify-center bg-[#060d1c] border border-cyan-500/30 rounded px-2 py-1 font-pixel text-[7px] text-cyan-200');
        [
            ['left', 'Left'], ['right', 'Right'], ['jump', 'Jump'], ['drop', 'Drop'],
            ['jab', 'Jab×3'], ['smash', 'Smash'], ['special', 'Spec/ULT'],
            ['shield', 'Shield'], ['pause', 'Pause'], ['rematch', 'Rematch']
        ].forEach(([act, label]) => {
            const chip = el('span', 'inline-flex items-center gap-1');
            const cap = el('button', 'smash-keybind-btn px-1 py-0.5 rounded bg-[#13223b] border border-cyan-400/50 text-[#39ff14]', this.formatKey(this.keybinds[act]));
            cap.type = 'button';
            cap.setAttribute('data-sm-bind', act);
            cap.title = 'Click to rebind ' + label;
            cap.addEventListener('click', (e) => {
                e.stopPropagation();
                this.listeningAction = (this.listeningAction === act) ? null : act;
                this.syncKeybindUI();
                this.say(this.listeningAction ? 'Press any key to bind ' + label + ' (Esc to cancel)...' : 'Rebind cancelled.');
            });
            this.keybindEls[act] = cap;
            const lbl = el('span', 'text-slate-300', label);
            chip.appendChild(cap); chip.appendChild(lbl);
            keysBar.appendChild(chip);
        });
        const resetKeysBtn = el('button', 'y2k-btn px-1.5 py-0.5 rounded border border-amber-400/70 text-amber-300 text-[7px]', 'Reset Keys');
        resetKeysBtn.type = 'button';
        resetKeysBtn.setAttribute('data-sm-reset-keys', '');
        resetKeysBtn.addEventListener('click', (e) => { e.stopPropagation(); this.resetKeybinds(); });
        keysBar.appendChild(resetKeysBtn);
        b.appendChild(keysBar);

        // Multi-touch neon arcade controls for mobile / coarse-pointer devices
        const isTouch = (typeof window !== 'undefined' && window.matchMedia &&
            window.matchMedia('(pointer: coarse), (hover: none), (max-width: 820px)').matches);
        this.touchOpen = !!isTouch;
        const pad = el('div', 'mob-game-pad smash-touch-pad smash-touch-deck' + (this.touchOpen ? '' : ' hidden'));
        pad.setAttribute('aria-label', 'Touch controls');
        this.touchPadEl = pad;
        this._activePointers = new Map();
        this._clearTouchInputs = () => {
            if (this._activePointers) this._activePointers.clear();
            this.keys.left = false;
            this.keys.right = false;
            this.keys.down = false;
            this.keys.shield = false;
            pad.querySelectorAll('.is-pressed').forEach(n => n.classList.remove('is-pressed'));
        };

        const syncMoveFromPointers = () => {
            let l = false, r = false, d = false, sh = false;
            this._activePointers.forEach(act => {
                if (act === 'left') l = true;
                else if (act === 'right') r = true;
                else if (act === 'down') d = true;
                else if (act === 'shield') sh = true;
            });
            this.keys.left = l;
            this.keys.right = r;
            this.keys.down = d;
            this.keys.shield = sh;
            const map = { left: btnLeft, right: btnRight, down: btnDown, shield: btnShield };
            Object.keys(map).forEach(k => map[k] && map[k].classList.toggle('is-pressed', !!this.keys[k]));
        };

        // Left: Multi-touch D-pad with smooth thumb-slide between Left / Right / Up / Down
        const dpad = el('div', 'smash-dpad');
        const mkDir = (txt, cls, dir, aria) => {
            const db = el('button', 'smash-tbtn smash-tbtn-dir ' + cls, txt);
            db.type = 'button';
            db.setAttribute('data-sm-dir', dir);
            db.setAttribute('aria-label', aria);
            return db;
        };
        const btnUp = mkDir('▲', 'smash-dpad-up', 'up', 'Jump');
        const btnLeft = mkDir('◄', 'smash-dpad-left', 'left', 'Move Left');
        const btnRight = mkDir('►', 'smash-dpad-right', 'right', 'Move Right');
        const btnDown = mkDir('▼', 'smash-dpad-down', 'down', 'Drop or Fast-Fall');
        dpad.appendChild(btnUp);
        dpad.appendChild(btnLeft);
        dpad.appendChild(btnRight);
        dpad.appendChild(btnDown);

        const resolveDirAt = (clientX, clientY) => {
            const target = document.elementFromPoint(clientX, clientY);
            const btn = target && target.closest ? target.closest('[data-sm-dir]') : null;
            if (btn) return btn.getAttribute('data-sm-dir');
            const rc = dpad.getBoundingClientRect();
            const dx = clientX - (rc.left + rc.width / 2);
            const dy = clientY - (rc.top + rc.height / 2);
            if (Math.hypot(dx, dy) < 12) return null;
            if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
            return dy < 0 ? 'up' : 'down';
        };
        const onDpadPointer = (e) => {
            e.preventDefault();
            const prev = this._activePointers.get(e.pointerId);
            const dir = resolveDirAt(e.clientX, e.clientY);
            if (dir === 'up') {
                if (prev !== 'up') {
                    this._activePointers.set(e.pointerId, 'up');
                    btnUp.classList.add('is-pressed');
                    if (this.matchState === 'title') this.startMatch();
                    else if (this.p1) this.tryJump(this.p1);
                }
            } else if (dir) {
                if (prev === 'up') btnUp.classList.remove('is-pressed');
                this._activePointers.set(e.pointerId, dir);
            } else {
                if (prev === 'up') btnUp.classList.remove('is-pressed');
                this._activePointers.delete(e.pointerId);
            }
            syncMoveFromPointers();
        };
        const onDpadRelease = (e) => {
            const prev = this._activePointers.get(e.pointerId);
            if (prev === 'up') btnUp.classList.remove('is-pressed');
            this._activePointers.delete(e.pointerId);
            syncMoveFromPointers();
        };
        dpad.addEventListener('pointerdown', (e) => {
            try { dpad.setPointerCapture(e.pointerId); } catch (_) {}
            onDpadPointer(e);
        });
        dpad.addEventListener('pointermove', (e) => {
            if (this._activePointers.has(e.pointerId)) onDpadPointer(e);
        });
        dpad.addEventListener('pointerup', onDpadRelease);
        dpad.addEventListener('pointercancel', onDpadRelease);
        dpad.addEventListener('lostpointercapture', onDpadRelease);
        dpad.addEventListener('contextmenu', e => e.preventDefault());
        pad.appendChild(dpad);

        // Right: Color-coded neon arcade action buttons (multi-touch safe)
        const acts = el('div', 'smash-acts');
        const mkAct = (txt, cls, aria, onDown, holdKey) => {
            const ab = el('button', 'smash-tbtn smash-tbtn-act ' + cls, txt);
            ab.type = 'button';
            ab.setAttribute('aria-label', aria);
            ab.addEventListener('pointerdown', e => {
                e.preventDefault();
                e.stopPropagation();
                try { ab.setPointerCapture(e.pointerId); } catch (_) {}
                ab.classList.add('is-pressed');
                if (holdKey) {
                    this._activePointers.set(e.pointerId, holdKey);
                    syncMoveFromPointers();
                } else {
                    if (this.matchState === 'title') this.startMatch();
                    else onDown();
                }
            });
            const rel = (e) => {
                ab.classList.remove('is-pressed');
                if (holdKey) {
                    this._activePointers.delete(e.pointerId);
                    syncMoveFromPointers();
                }
            };
            ab.addEventListener('pointerup', rel);
            ab.addEventListener('pointercancel', rel);
            ab.addEventListener('lostpointercapture', rel);
            ab.addEventListener('contextmenu', e => e.preventDefault());
            return ab;
        };
        acts.appendChild(mkAct('JAB', 'smash-btn-jab', 'Jab combo', () => this.attack(this.p1, this.cpu, 'jab')));
        acts.appendChild(mkAct('SMASH', 'smash-btn-smash', 'Smash attack', () => this.attack(this.p1, this.cpu, 'smash')));
        acts.appendChild(mkAct('SPEC', 'smash-btn-spec', 'Special or Ultimate', () => {
            if (this.p1 && !this.p1.onGround && this.p1.y > (this.VH || 340) - 64) this.upSpecial(this.p1);
            else this.doSpecial(this.p1, this.cpu);
        }));
        const btnShield = mkAct('SHIELD', 'smash-btn-shield', 'Hold to Shield', null, 'shield');
        acts.appendChild(btnShield);
        pad.appendChild(acts);
        b.appendChild(pad);

        // Ensure stuck touch/keyboard state clears automatically on blur, tab hide, or cancel
        if (!this._globalClearBound) {
            this._globalClearBound = true;
            window.addEventListener('blur', () => { if (this._clearTouchInputs) this._clearTouchInputs(); });
            document.addEventListener('visibilitychange', () => {
                if (document.hidden && this._clearTouchInputs) this._clearTouchInputs();
            });
        }

        const msg = el('div', 'font-pixel text-[8px] text-[#39ff14] min-h-[16px]', '');
        this.msgEl = msg;
        b.appendChild(msg);

        this.resetMatch(true);
        return win;
    },

    syncSelectors() {
        const locked = (this.matchState === 'playing');
        document.querySelectorAll('[data-sm-f]').forEach(b => {
            const idx = Number(b.getAttribute('data-sm-f'));
            const on = idx === this.rosterIdx;
            const fi = SMASH_FIGHTERS[idx];
            const col = (fi && fi.col) || '#00f3ff';
            b.style.borderColor = on ? col : '';
            b.style.color = on ? col : '';
            b.classList.toggle('is-active', on);
            b.classList.toggle('is-locked', locked && !on);
            b.disabled = locked;
            if (locked) b.setAttribute('title', 'Locked during match — click SETUP to change fighter');
            else if (fi) b.setAttribute('title', fi.spec + ' | ULT: ' + fi.ult);
        });
        document.querySelectorAll('[data-sm-st]').forEach(b => {
            const idx = Number(b.getAttribute('data-sm-st'));
            const on = idx === this.stageIdx;
            const st = SMASH_STAGES[idx];
            const col = (st && st.edge) || '#facc15';
            b.style.borderColor = on ? col : '';
            b.style.color = on ? col : '';
            b.classList.toggle('is-active', on);
            b.classList.toggle('is-locked', locked && !on);
            b.disabled = locked;
            b.setAttribute('title', locked ? 'Locked during match — click SETUP to change stage' : 'Select stage');
        });
        document.querySelectorAll('[data-sm-df]').forEach(b => {
            const on = b.getAttribute('data-sm-df') === this.diffKey;
            b.style.borderColor = on ? '#39ff14' : '';
            b.style.color = on ? '#39ff14' : '';
            b.classList.toggle('is-active', on);
            b.classList.toggle('is-locked', locked && !on);
            b.disabled = locked;
            b.setAttribute('title', locked ? 'Locked during match — click SETUP to change difficulty' : 'Select difficulty');
        });
    },

    makeFighter(spec, x, face, isCpu) {
        const st = SMASH_STAGES[this.stageIdx] || SMASH_STAGES[0];
        const mainPl = st.plats[0];
        const fh = 32;
        return {
            spec, x, y: mainPl.y - fh / 2, vx: 0, vy: 0, w: 28, h: fh, face, isCpu,
            pct: 0, stocks: 3, jumps: 2, onGround: true, grounded: true,
            atkCd: 0, atkAnim: 0, atkType: '', jabStep: 0, jabWindow: 0,
            stun: 0, invuln: 0.9, hitFlash: 0, superReady: false, ultReady: false,
            slowTimer: 0, shield: 100, shielding: false, heldItem: null, trail: [],
            squashX: 1, squashY: 1, stride: 0
        };
    },

    resetMatch(stayOnTitle) {
        if (stayOnTitle === true) this.matchState = 'title';
        else if (stayOnTitle === false) this.matchState = 'playing';
        const pSpec = SMASH_FIGHTERS[this.rosterIdx];
        const cSpec = SMASH_FIGHTERS[(this.rosterIdx + 3) % SMASH_FIGHTERS.length];
        this.p1 = this.makeFighter(pSpec, Math.round(this.VW * 0.30), 1, false);
        this.cpu = this.makeFighter(cSpec, Math.round(this.VW * 0.70), -1, true);
        this.fx = []; this.rings = []; this.projs = []; this.orbs = []; this.items = []; this.coreItems = [];
        this.koBeams = []; this.dmgPopups = [];
        this.orbTimer = 6.0; this.itemTimer = 3.2; this.coreTimer = 15.0 + Math.random() * 8.0;
        this.envTimer = 5.0; this.envActive = 0; this.envDir = 1; this.vaultLaserY = 195;
        this.ultBanner = ''; this.ultBannerTimer = 0; this.ultFlash = 0;
        this.winner = null; this.hitstop = 0; this.shake = 0;
        this.combo = 0; this.comboTimer = 0; this.paused = false;
        this.syncSelectors();
        this.syncStartOverlay();
        this.say(this.matchState === 'title'
            ? 'SETUP: ' + pSpec.name + ' vs ' + cSpec.name + ' — Press START MATCH when ready!'
            : 'GO! ' + pSpec.name + ' [SP: ' + pSpec.spec + ' | ULT: ' + pSpec.ult + '] vs ' + cSpec.name + ' — ' + SMASH_STAGES[this.stageIdx].name + ' [' + this.diffKey + ']');
        this.updateHud();
        this.syncMusic();
    },

    togglePause() {
        if (this.winner) return;
        this.paused = !this.paused;
        this.syncMusic();
        this.say(this.paused ? 'PAUSED — Press P to resume.' : 'RESUMED!');
    },

    say(t) { if (this.msgEl) this.msgEl.textContent = t; },

    updateHud() {
        if (!this.hudEl || !this.p1 || !this.cpu) return;
        while (this.hudEl.firstChild) this.hudEl.removeChild(this.hudEl.firstChild);
        const mkSide = (f, tag) => {
            const card = el('div', 'smash-hud-card' + (f.isCpu ? ' is-cpu' : ' is-p1'));
            const col = f.isCpu ? '#ff4fd8' : f.spec.col;
            card.style.borderColor = col + '88';
            const top = el('div', 'smash-hud-top');
            const name = el('span', 'smash-hud-name', tag + ' ' + f.spec.icon + ' ' + f.spec.name);
            name.style.color = col;
            const stocks = el('span', 'smash-hud-stocks', '●'.repeat(Math.max(0, f.stocks)) + '○'.repeat(Math.max(0, 3 - f.stocks)));
            stocks.style.color = f.isCpu ? '#ff4fd8' : '#39ff14';
            const pct = el('span', 'smash-hud-pct', Math.round(f.pct) + '%');
            pct.style.color = this.pctColor(f.pct);
            top.appendChild(name); top.appendChild(stocks); top.appendChild(pct);
            if (f.heldItem) {
                const ib = el('span', 'smash-hud-chip', f.heldItem.icon + 'x' + f.heldItem.uses);
                ib.style.borderColor = f.heldItem.col;
                ib.style.color = f.heldItem.col;
                top.appendChild(ib);
            }
            if (f.ultReady) {
                const ub = el('span', 'smash-hud-chip is-ult', '⚡ULT');
                top.appendChild(ub);
            } else if (f.slowTimer > 0) {
                const sb = el('span', 'smash-hud-chip is-slow', '❄SLOW');
                top.appendChild(sb);
            }
            const shTrack = el('div', 'smash-hud-shield-track');
            const shFill = el('div', 'smash-hud-shield-fill');
            shFill.style.width = Math.max(0, Math.min(100, Math.round(f.shield))) + '%';
            shFill.style.background = f.isCpu ? '#ff4fd8' : '#38bdf8';
            shTrack.appendChild(shFill);
            card.appendChild(top);
            card.appendChild(shTrack);
            return card;
        };
        this.hudEl.appendChild(mkSide(this.p1, 'P1'));
        if (this.combo >= 2 && this.comboTimer > 0) {
            const cb = el('span', 'smash-hud-combo', this.combo + ' HIT!');
            this.hudEl.appendChild(cb);
        } else {
            const vs = el('span', 'smash-hud-vs', 'VS');
            this.hudEl.appendChild(vs);
        }
        this.hudEl.appendChild(mkSide(this.cpu, 'CPU'));
    },

    tryJump(f) {
        if (!f || this.winner || this.paused || f.stun > 0) return;
        if (f.jumps > 0) {
            const slowM = f.slowTimer > 0 ? 0.86 : 1.0;
            f.vy = -f.spec.jmp * slowM;
            f.jumps--; f.onGround = false; f.shielding = false;
            f.squashX = 0.82; f.squashY = 1.24;
            this.spawnFx(f.x, f.y + f.h / 2, '#00f3ff', 6);
            this.sfx('jump');
        }
    },

    upSpecial(f) {
        if (!f || this.winner || this.paused || f.atkCd > 0) return;
        f.vy = -445; f.vx = f.face * 185;
        f.atkCd = 0.72; f.atkAnim = 0.25; f.atkType = 'rec'; f.shielding = false;
        f.squashX = 0.80; f.squashY = 1.25;
        this.spawnFx(f.x, f.y, '#facc15', 11);
        this.rings.push({ x: f.x, y: f.y, r: 8, maxR: 34, col: '#facc15', life: 0.28 });
        this.sfx('spec');
    },

    triggerUltimate(att, def) {
        att.ultReady = false;
        att.atkCd = 0.65; att.atkAnim = 0.42; att.atkType = 'ult'; att.shielding = false;
        this.ultBanner = att.spec.name + ' // ' + att.spec.ult.toUpperCase() + '!';
        this.ultBannerCol = att.spec.specCol || '#facc15';
        this.ultBannerTimer = 1.95;
        this.ultFlash = 0.36;
        this.ultVfxType = att.spec.ultType || 'beam';
        this.ultVfxTimer = 1.35;
        this.ultVfxX = att.x;
        this.ultVfxY = att.y;
        this.ultVfxFace = att.face;
        this.ultVfxCol = att.spec.specCol || '#facc15';
        this.hitstop = 0.11;
        this.shake = 12;
        this.sfx('ult');
        this.rings.push({ x: att.x, y: att.y, r: 12, maxR: 135, col: '#facc15', life: 0.48 });
        this.spawnFx(att.x, att.y, '#facc15', 28);
        this.say('⚡ ULTIMATE! ' + att.spec.name + ' unleashed ' + att.spec.ult + '!');

        const ut = att.spec.ultType;
        if (ut === 'beam' || ut === 'tsunami') {
            for (let k = 0; k < 4; k++) {
                this.projs.push({
                    ownerCpu: att.isCpu, isUlt: true, x: att.x + att.face * (20 + k * 22), y: att.y - (ut === 'tsunami' ? -6 : 2),
                    vx: att.face * 440, vy: 0, r: ut === 'tsunami' ? 16 : 13, dmg: 16 * att.spec.pwr,
                    col: ut === 'tsunami' ? '#38bdf8' : '#00f3ff', life: 1.3
                });
            }
        } else if (ut === 'blizzard') {
            for (let k = -2; k <= 2; k++) {
                this.projs.push({
                    ownerCpu: att.isCpu, isUlt: true, isCryo: true, x: att.x + att.face * 18, y: att.y - 10 + k * 14,
                    vx: att.face * (310 + Math.abs(k) * 35), vy: k * 42, r: 10, dmg: 12 * att.spec.pwr,
                    col: '#7dd3fc', life: 1.4
                });
            }
        } else if (ut === 'tornado' || ut === 'nova' || ut === 'glitch' || ut === 'quake') {
            this.rings.push({ x: att.x, y: att.y, r: 18, maxR: 185, col: att.spec.specCol, life: 0.56 });
            this.spawnFx(att.x, att.y, att.spec.specCol, 34);
            if (Math.hypot(def.x - att.x, def.y - att.y) < 175) {
                this.applyHit(att, def, 34 * att.spec.pwr, 255, 4.4, 0.42, att.spec.specCol, true);
            }
        } else if (ut === 'barrage' || ut === 'meteor') {
            for (let k = 0; k < 5; k++) {
                this.projs.push({
                    ownerCpu: att.isCpu, isUlt: true, isBomb: ut === 'meteor',
                    x: def.x - 90 + k * 45, y: 12 - k * 14,
                    vx: (ut === 'meteor' ? (att.face * 45) : 0), vy: 360, r: 11, dmg: 13 * att.spec.pwr,
                    col: ut === 'meteor' ? '#fb7185' : '#39ff14', life: 1.4
                });
            }
        } else if (ut === 'dive') {
            att.x = def.x - att.face * 24;
            att.y = Math.max(40, def.y - 26);
            att.vx = att.face * 260; att.vy = 220;
            this.spawnFx(def.x, def.y, '#67e8f9', 26);
            this.applyHit(att, def, 32 * att.spec.pwr, 245, 4.2, 0.40, '#67e8f9', true);
        }
        this.updateHud();
    },

    doSpecial(att, def) {
        if (!att || !def || this.winner || this.paused || att.atkCd > 0 || att.stun > 0) return;
        if (att.ultReady) { this.triggerUltimate(att, def); return; }
        att.atkCd = 0.56; att.atkAnim = 0.24; att.atkType = 'spec'; att.shielding = false;
        const st = att.spec.specType;
        this.sfx('spec');
        if (st === 'proj') {
            this.projs.push({
                ownerCpu: att.isCpu, x: att.x + att.face * 18, y: att.y - 2,
                vx: att.face * 345, vy: 0, r: 8, dmg: 11 * att.spec.pwr,
                col: att.spec.specCol, life: 1.4
            });
            this.spawnFx(att.x + att.face * 18, att.y, att.spec.specCol, 7);
        } else if (st === 'dash') {
            att.vx = att.face * 380; att.vy = -70;
            this.spawnFx(att.x, att.y, att.spec.specCol, 12);
            const dx = def.x - att.x, dy = def.y - att.y;
            if (Math.abs(dx) < 78 && Math.abs(dy) < 40 && (dx * att.face) >= -10) {
                this.applyHit(att, def, 13 * att.spec.pwr, 155, 2.5, 0.22, att.spec.specCol, true);
            }
        } else {
            this.rings.push({ x: att.x, y: att.y, r: 10, maxR: 72, col: att.spec.specCol, life: 0.34 });
            this.spawnFx(att.x, att.y, att.spec.specCol, 16);
            if (Math.hypot(def.x - att.x, def.y - att.y) < 74) {
                this.applyHit(att, def, 15 * att.spec.pwr, 175, 2.8, 0.26, att.spec.specCol, true);
            }
        }
    },

    applyHit(att, def, dmg, baseKb, kbScale, stun, col, isBig) {
        if (!def || def.invuln > 0) return;
        if (def.shielding && def.shield > 8) {
            def.shield = Math.max(0, def.shield - (isBig ? 28 : 14));
            this.spawnFx(def.x, def.y, '#38bdf8', 8);
            this.sfx('shield');
            return;
        }
        const boost = (att && att.superReady && isBig) ? 1.4 : 1.0;
        if (att && isBig && att.superReady) att.superReady = false;
        const dmgVal = dmg * boost;
        def.pct += dmgVal;
        const wtDiv = def.spec.wt || 1.0;
        const kb = (baseKb + def.pct * kbScale) * boost / wtDiv;
        const dir = att ? (def.x >= att.x ? 1 : -1) : 1;
        def.vx = dir * kb * 0.94;
        def.vy = -((isBig ? 175 : 108) + def.pct * (isBig ? 2.05 : 1.08)) * boost / wtDiv;
        def.stun = stun;
        def.hitFlash = 0.14;
        def.squashX = 1.24; def.squashY = 0.78;
        this.hitstop = isBig ? 0.06 : 0.028;
        this.shake = isBig ? 6.5 : 2.5;
        this.spawnFx(def.x, def.y, col, isBig ? 16 : 9);
        if (this.dmgPopups) {
            this.dmgPopups.push({
                x: def.x + (Math.random() - 0.5) * 14,
                y: def.y - 24,
                vy: -42,
                txt: '+' + Math.max(1, Math.round(dmgVal)) + '%',
                col: isBig ? '#fde047' : '#ffffff',
                big: !!isBig,
                life: 0.62
            });
            if (this.dmgPopups.length > 14) this.dmgPopups.shift();
        }
        if (isBig) this.rings.push({ x: def.x, y: def.y, r: 6, maxR: 40, col, life: 0.26 });
        if (att && !att.isCpu) { this.combo++; this.comboTimer = 2.0; }
        this.sfx(isBig ? 'smash' : 'jab');
        this.updateHud();
    },

    attack(att, def, kind) {
        if (!att || !def || this.winner || this.paused || att.atkCd > 0 || att.stun > 0) return;
        const isSmash = (kind === 'smash');
        if (!isSmash) {
            if (att.jabWindow > 0) att.jabStep = (att.jabStep + 1) % 3;
            else att.jabStep = 0;
            att.jabWindow = 0.55;
        }
        const stepBonus = (!isSmash && att.jabStep === 2) ? 1.35 : 1.0;
        att.atkCd = isSmash ? 0.44 : (att.jabStep === 2 ? 0.30 : 0.18);
        att.atkAnim = isSmash ? 0.24 : 0.14;
        att.atkType = isSmash ? 'smash' : ('jab' + att.jabStep);
        att.shielding = false;

        // Thrown / Ranged Weapon Items
        const hi = att.heldItem;
        if (hi && hi.kind === 'bomb') {
            att.heldItem = null;
            this.projs.push({
                ownerCpu: att.isCpu, isBomb: true, x: att.x + att.face * 18, y: att.y - 6,
                vx: att.face * 245, vy: -195, r: 9, dmg: hi.dmg, col: hi.col, life: 1.8
            });
            this.spawnFx(att.x + att.face * 18, att.y, hi.col, 9);
            this.sfx('spec'); this.updateHud(); return;
        }
        if (hi && hi.kind === 'blaster') {
            this.projs.push({
                ownerCpu: att.isCpu, isLaser: true, x: att.x + att.face * 20, y: att.y - 2,
                vx: att.face * 490, vy: 0, r: 5, dmg: hi.dmg * att.spec.pwr, col: hi.col, life: 1.1
            });
            this.spawnFx(att.x + att.face * 20, att.y - 2, hi.col, 6);
            hi.uses--; if (hi.uses <= 0) att.heldItem = null;
            att.atkType = 'item_blaster'; att.atkCd = 0.22;
            this.sfx('spec'); this.updateHud(); return;
        }
        if (hi && hi.kind === 'boomerang') {
            this.projs.push({
                ownerCpu: att.isCpu, isBoomerang: true, x: att.x + att.face * 18, y: att.y - 2,
                vx: att.face * 340, vy: -14, r: 9, dmg: hi.dmg * att.spec.pwr, col: hi.col, life: 1.45,
                age: 0, ret: false
            });
            hi.uses--; if (hi.uses <= 0) att.heldItem = null;
            att.atkType = 'item_boomerang'; att.atkCd = 0.34;
            this.sfx('spec'); this.updateHud(); return;
        }
        if (hi && hi.kind === 'cryofan') {
            this.projs.push({
                ownerCpu: att.isCpu, isCryo: true, isSpin: true, x: att.x + att.face * 18, y: att.y - 2,
                vx: att.face * 310, vy: 0, r: 10, dmg: hi.dmg * att.spec.pwr, col: hi.col, life: 1.35
            });
            hi.uses--; if (hi.uses <= 0) att.heldItem = null;
            att.atkType = 'item_cryofan'; att.atkCd = 0.32;
            this.sfx('spec'); this.updateHud(); return;
        }

        const reach = hi ? hi.reach : (isSmash ? 56 : 44);
        const dx = def.x - att.x, dy = def.y - att.y;
        const inFront = (dx * att.face) >= -14 && Math.abs(dx) <= reach && Math.abs(dy) <= 44;
        if (hi) { att.atkType = 'item_' + hi.kind; att.atkAnim = 0.26; }
        if (inFront) {
            if (hi) {
                this.applyHit(att, def, hi.dmg * att.spec.pwr, hi.kb, hi.scale, 0.30, hi.col, true);
                hi.uses--; if (hi.uses <= 0) att.heldItem = null;
                this.updateHud();
            } else {
                this.applyHit(
                    att, def,
                    (isSmash ? 18 : 7.5 * stepBonus) * att.spec.pwr,
                    isSmash ? 165 : (att.jabStep === 2 ? 125 : 82),
                    isSmash ? 3.2 : (att.jabStep === 2 ? 2.1 : 1.45),
                    isSmash ? 0.28 : 0.14,
                    isSmash ? '#ff00a0' : '#39ff14',
                    isSmash || att.jabStep === 2
                );
            }
        } else {
            if (hi && isSmash) { hi.uses--; if (hi.uses <= 0) att.heldItem = null; this.updateHud(); }
            this.sfx('jab');
        }
    },

    spawnFx(x, y, col, n) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, s = 55 + Math.random() * 140;
            this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, life: 0.22 + Math.random() * 0.2 });
        }
    },

    respawn(f) {
        f.stocks--;
        this.sfx('ko');
        const kx = Math.max(18, Math.min(this.VW - 18, f.x));
        const ky = Math.max(18, Math.min(this.VH - 18, f.y));
        const ang = Math.atan2(this.VH * 0.5 - ky, this.VW * 0.5 - kx);
        const kCol = f.isCpu ? '#ff4fd8' : f.spec.col;
        this.shake = 10.5;
        this.spawnFx(kx, ky, '#ff2a55', 26);
        this.spawnFx(kx, ky, '#fde047', 14);
        this.rings.push({ x: kx, y: ky, r: 12, maxR: 92, col: '#ff2a55', life: 0.48 });
        if (this.koBeams) {
            this.koBeams.push({ x: kx, y: ky, ang, col: kCol, life: 0.72, maxLife: 0.72 });
        }
        if (f.stocks <= 0) {
            this.winner = f.isCpu ? 'P1' : 'CPU';
            this.stopMusic();
            this.sfx('win');
            this.say(this.winner === 'P1' ? '🏆 GAME! ' + this.p1.spec.name + ' WINS!' : '💥 GAME! CPU ' + this.cpu.spec.name + ' WINS — Try again!');
            this.updateHud(); return;
        }
        const mp = (SMASH_STAGES[this.stageIdx] || SMASH_STAGES[0]).plats[0];
        f.x = f.isCpu ? Math.round(this.VW * 0.68) : Math.round(this.VW * 0.32); f.y = mp.y - f.h / 2; f.vx = 0; f.vy = 0;
        f.onGround = true; f.grounded = true;
        f.pct = 0; f.jumps = 2; f.stun = 0; f.invuln = 1.6; f.superReady = false; f.ultReady = false; f.slowTimer = 0; f.shield = 100; f.heldItem = null;
        this.updateHud();
    },

    stepFighter(f, dt, moveDir) {
        if (f.atkCd > 0) f.atkCd -= dt;
        if (f.atkAnim > 0) f.atkAnim -= dt;
        if (f.jabWindow > 0) f.jabWindow -= dt;
        if (f.stun > 0) f.stun -= dt;
        if (f.invuln > 0) f.invuln -= dt;
        if (f.hitFlash > 0) f.hitFlash -= dt;
        if (f.slowTimer > 0) {
            f.slowTimer = Math.max(0, f.slowTimer - dt);
            if (f.slowTimer === 0) this.updateHud();
        }
        f.squashX += (1 - f.squashX) * Math.min(1, dt * 12);
        f.squashY += (1 - f.squashY) * Math.min(1, dt * 12);

        if (f.shielding) { f.shield = Math.max(0, f.shield - dt * 26); moveDir = 0; }
        else f.shield = Math.min(100, f.shield + dt * 15);

        const slowMult = f.slowTimer > 0 ? 0.52 : 1.0;
        if (f.stun <= 0) {
            if (moveDir !== 0) {
                f.vx += (moveDir * f.spec.spd * slowMult - f.vx) * Math.min(1, dt * 11);
                f.face = moveDir > 0 ? 1 : -1;
                if (f.onGround) f.stride += dt * 14 * Math.abs(moveDir);
            } else {
                f.vx *= Math.pow(0.012, dt);
                f.stride *= 0.85;
            }
        } else {
            f.vx *= Math.pow(0.45, dt);
        }
        f.vy += 880 * dt;
        const prevY = f.y;
        const wasGround = f.onGround;
        f.x += f.vx * dt; f.y += f.vy * dt;
        f.onGround = false;

        if (f.stun > 0 || Math.abs(f.vx) > 290 || f.atkType === 'spec' || f.atkType === 'ult') {
            f.trail.push({ x: f.x, y: f.y, col: f.ultReady ? '#facc15' : f.spec.col, life: 0.16 });
            if (f.trail.length > 7) f.trail.shift();
        }
        for (let i = f.trail.length - 1; i >= 0; i--) {
            f.trail[i].life -= dt;
            if (f.trail[i].life <= 0) f.trail.splice(i, 1);
        }

        const st = SMASH_STAGES[this.stageIdx];
        const dropDown = (!f.isCpu && this.keys.down);
        for (const pl of st.plats) {
            if (!pl.solid && dropDown) continue;
            const withinX = f.x + f.w * 0.36 > pl.x && f.x - f.w * 0.36 < pl.x + pl.w;
            if (withinX && f.vy >= 0 && prevY + f.h / 2 <= pl.y + 8 && f.y + f.h / 2 >= pl.y) {
                f.y = pl.y - f.h / 2; f.vy = 0; f.onGround = true; f.grounded = true; f.jumps = 2;
                if (!wasGround) { f.squashX = 1.18; f.squashY = 0.84; }
            }
        }
        if (st.id === 'crt' || st.id === 'sky') {
            const mpY = st.id === 'crt' ? 140 : 118;
            const mpW = 76, mpX = this.movPlatX - mpW / 2;
            const inMp = f.x + f.w * 0.36 > mpX && f.x - f.w * 0.36 < mpX + mpW;
            if (!dropDown && inMp && f.vy >= 0 && prevY + f.h / 2 <= mpY + 8 && f.y + f.h / 2 >= mpY) {
                f.y = mpY - f.h / 2; f.vy = 0; f.onGround = true; f.grounded = true; f.jumps = 2;
            }
        } else if (st.id === 'dream') {
            const dPlats = [
                { x: 118, y: this.dreamLY, w: 96 },
                { x: 386, y: this.dreamRY, w: 96 }
            ];
            for (const dp of dPlats) {
                const inDp = f.x + f.w * 0.36 > dp.x && f.x - f.w * 0.36 < dp.x + dp.w;
                if (!dropDown && inDp && f.vy >= 0 && prevY + f.h / 2 <= dp.y + 8 && f.y + f.h / 2 >= dp.y) {
                    f.y = dp.y - f.h / 2; f.vy = 0; f.onGround = true; f.grounded = true; f.jumps = 2;
                }
            }
        }
        if (f.x < -64 || f.x > this.VW + 64 || f.y > this.VH + 52 || f.y < -140) this.respawn(f);
    },

    step(dt) {
        this.clock += dt;
        if (this.paused || this.matchState === 'title') return;
        this.shake = Math.max(0, this.shake - dt * 28);
        if (this.ultBannerTimer > 0) this.ultBannerTimer = Math.max(0, this.ultBannerTimer - dt);
        if (this.ultFlash > 0) this.ultFlash = Math.max(0, this.ultFlash - dt);
        if (this.ultVfxTimer > 0) this.ultVfxTimer = Math.max(0, this.ultVfxTimer - dt);
        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0 && this.combo >= 2) { this.combo = 0; this.updateHud(); }
        }
        if (this.hitstop > 0) { this.hitstop -= dt; return; }

        for (let i = this.fx.length - 1; i >= 0; i--) {
            const p = this.fx[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
            if (p.life <= 0) this.fx.splice(i, 1);
        }
        for (let i = this.rings.length - 1; i >= 0; i--) {
            const rg = this.rings[i]; rg.life -= dt; rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 10);
            if (rg.life <= 0) this.rings.splice(i, 1);
        }
        if (this.koBeams) {
            for (let i = this.koBeams.length - 1; i >= 0; i--) {
                this.koBeams[i].life -= dt;
                if (this.koBeams[i].life <= 0) this.koBeams.splice(i, 1);
            }
        }
        if (this.dmgPopups) {
            for (let i = this.dmgPopups.length - 1; i >= 0; i--) {
                const dp = this.dmgPopups[i]; dp.y += dp.vy * dt; dp.vy *= Math.pow(0.25, dt); dp.life -= dt;
                if (dp.life <= 0) this.dmgPopups.splice(i, 1);
            }
        }
        if (this.winner) return;

        // Player input
        const pDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
        this.p1.shielding = !!this.keys.shield && this.p1.onGround && this.p1.shield > 5;
        this.stepFighter(this.p1, dt, pDir);

        // Difficulty-scaled AI rival (VERY EASY -> INSANE)
        const df = SMASH_DIFF[this.diffKey] || SMASH_DIFF.NORMAL;
        const c = this.cpu, p = this.p1;
        let cDir = 0;
        const mainPl = SMASH_STAGES[this.stageIdx].plats[0];
        if (c.x < mainPl.x + 18) cDir = 1;
        else if (c.x > mainPl.x + mainPl.w - 18) cDir = -1;
        else if (this.coreItems.length && Math.random() < df.chaseItem) {
            cDir = (this.coreItems[0].x > c.x ? 1 : -1) * df.spdMult;
        } else if (!c.heldItem && this.items.length && Math.random() < df.chaseItem) {
            cDir = (this.items[0].x > c.x ? 1 : -1) * df.spdMult;
        } else if (Math.abs(p.x - c.x) > 36) cDir = (p.x > c.x ? 1 : -1) * df.spdMult;

        if (c.y > this.VH - 66 && c.vy > 35 && Math.random() < df.recover) {
            if (c.jumps > 0) this.tryJump(c);
            else if (c.atkCd <= 0) this.upSpecial(c);
        } else if (c.onGround && p.y < c.y - 46 && Math.random() < dt * df.react) {
            this.tryJump(c);
        }
        const dist = Math.abs(p.x - c.x);
        if (p.atkAnim > 0 && dist < 62 && c.onGround && Math.random() < dt * df.dodge * 12) {
            c.shielding = true;
        } else {
            c.shielding = false;
        }
        if (c.ultReady && dist < 170 && c.atkCd <= 0 && Math.random() < dt * (df.atkRate * 0.45)) {
            c.face = p.x >= c.x ? 1 : -1;
            this.doSpecial(c, p);
        } else if (dist < 48 && Math.abs(p.y - c.y) < 36 && c.atkCd <= 0 && Math.random() < dt * df.atkRate) {
            c.face = p.x >= c.x ? 1 : -1;
            this.attack(c, p, (this.diffKey !== 'VERY EASY' && p.pct > 55) ? 'smash' : 'jab');
        } else if (dist > 85 && dist < 240 && Math.abs(p.y - c.y) < 32 && c.atkCd <= 0 && Math.random() < dt * (df.atkRate * 0.25)) {
            c.face = p.x >= c.x ? 1 : -1;
            this.doSpecial(c, p);
        }
        this.stepFighter(c, dt, cDir);

        // Projectiles (supports Bombs, Lasers, Boomerangs, Cryo Fans, Ultimates)
        for (let i = this.projs.length - 1; i >= 0; i--) {
            const pr = this.projs[i];
            const target = pr.ownerCpu ? this.p1 : this.cpu;
            const owner = pr.ownerCpu ? this.cpu : this.p1;
            if (pr.isBomb) pr.vy += 520 * dt;
            if (pr.isBoomerang) {
                pr.age = (pr.age || 0) + dt;
                if (pr.age > 0.42 && !pr.ret) pr.ret = true;
                if (pr.ret) {
                    const dx = owner.x - pr.x, dy = owner.y - pr.y;
                    const len = Math.max(1, Math.hypot(dx, dy));
                    pr.vx += ((dx / len) * 380 - pr.vx) * Math.min(1, dt * 8);
                    pr.vy += ((dy / len) * 380 - pr.vy) * Math.min(1, dt * 8);
                    if (len < 20) { this.projs.splice(i, 1); continue; }
                }
            }
            pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
            const hitRad = pr.isBomb ? 28 : (pr.isUlt ? 28 : 20);
            if (Math.hypot(target.x - pr.x, target.y - pr.y) < hitRad || (pr.isBomb && pr.life <= 0.02)) {
                if (pr.isBomb) {
                    this.rings.push({ x: pr.x, y: pr.y, r: 8, maxR: 72, col: '#ff2a55', life: 0.36 });
                    this.spawnFx(pr.x, pr.y, '#facc15', 22);
                    this.shake = 7.5;
                    if (Math.hypot(target.x - pr.x, target.y - pr.y) < 68) {
                        this.applyHit(owner, target, pr.dmg, 205, 3.6, 0.30, '#ff2a55', true);
                    }
                } else {
                    if (pr.isCryo) target.slowTimer = 2.6;
                    this.applyHit(owner, target, pr.dmg, pr.isUlt ? 195 : 120, pr.isUlt ? 3.1 : 2.0, pr.isUlt ? 0.24 : 0.16, pr.col, !!pr.isUlt);
                }
                this.projs.splice(i, 1); continue;
            }
            if (pr.life <= 0 || pr.x < -36 || pr.x > this.VW + 36 || pr.y > this.VH + 35) this.projs.splice(i, 1);
        }

        // 8 Cyber Weapon Items
        this.itemTimer -= dt;
        if (this.itemTimer <= 0 && this.items.length < 2) {
            const spec = SMASH_ITEMS[Math.floor(Math.random() * SMASH_ITEMS.length)];
            const mainPl2 = SMASH_STAGES[this.stageIdx].plats[0];
            const spawnX = mainPl2.x + 30 + Math.random() * Math.max(40, mainPl2.w - 60);
            this.items.push({
                kind: spec.kind, name: spec.name, col: spec.col, uses: spec.uses,
                reach: spec.reach, dmg: spec.dmg, kb: spec.kb, scale: spec.scale, icon: spec.icon,
                x: spawnX, y: 18, vy: 120, landY: mainPl2.y - 10, life: 16
            });
            this.itemTimer = 6.2 + Math.random() * 3.5;
        }
        for (let i = this.items.length - 1; i >= 0; i--) {
            const it = this.items[i];
            it.life -= dt;
            if (it.y < it.landY) it.y = Math.min(it.landY, it.y + it.vy * dt);
            if (it.life <= 0) { this.items.splice(i, 1); continue; }
            for (const f of [this.p1, this.cpu]) {
                if (Math.hypot(f.x - it.x, f.y - it.y) < 26) {
                    if (it.kind === 'heal') {
                        f.pct = Math.max(0, f.pct - 25);
                        this.spawnFx(it.x, it.y, '#34d399', 14);
                        if (!f.isCpu) this.say('🔋 Battery Pack! -25% Damage restored!');
                    } else {
                        f.heldItem = {
                            kind: it.kind, name: it.name, col: it.col, uses: it.uses,
                            reach: it.reach, dmg: it.dmg, kb: it.kb, scale: it.scale, icon: it.icon
                        };
                        this.spawnFx(it.x, it.y, it.col, 10);
                        if (!f.isCpu) this.say(it.icon + ' Equipped ' + it.name + ' (' + it.uses + ' uses)!');
                    }
                    this.sfx('spec'); this.updateHud();
                    this.items.splice(i, 1); break;
                }
            }
        }

        // Rare SUPER ITEM: OVERCLOCK CORE
        this.coreTimer -= dt;
        if (this.coreTimer <= 0 && this.coreItems.length < 1 && !this.p1.ultReady && !this.cpu.ultReady) {
            const mainPl3 = SMASH_STAGES[this.stageIdx].plats[0];
            this.coreItems.push({
                x: mainPl3.x + 55 + Math.random() * Math.max(40, mainPl3.w - 110),
                y: 22, vy: 58, landY: mainPl3.y - 16, life: 15
            });
            this.coreTimer = 22.0 + Math.random() * 10.0;
            this.sfx('core');
            this.say('⚡ RARE OVERCLOCK CORE SPAWNED! Grab it to unlock your ULTIMATE!');
        }
        for (let i = this.coreItems.length - 1; i >= 0; i--) {
            const co = this.coreItems[i];
            co.life -= dt;
            if (co.y < co.landY) co.y = Math.min(co.landY, co.y + co.vy * dt);
            if (co.life <= 0) { this.coreItems.splice(i, 1); continue; }
            for (const f of [this.p1, this.cpu]) {
                if (Math.hypot(f.x - co.x, f.y - co.y) < 28) {
                    f.ultReady = true;
                    f.pct = Math.max(0, f.pct - 15);
                    this.spawnFx(co.x, co.y, '#facc15', 24);
                    this.rings.push({ x: co.x, y: co.y, r: 8, maxR: 64, col: '#facc15', life: 0.44 });
                    this.sfx('core'); this.updateHud();
                    this.coreItems.splice(i, 1);
                    if (!f.isCpu) this.say('⚡ OVERCLOCK READY! Press L / C to unleash ' + f.spec.ult + '!');
                    break;
                }
            }
        }

        // Active stage-specific environmental mechanics (9 Melee-inspired stages!)
        const stObj = SMASH_STAGES[this.stageIdx];
        const midX = this.VW / 2;
        this.envTimer -= dt;
        if (this.envActive > 0) this.envActive = Math.max(0, this.envActive - dt);

        if (stObj.id === 'crt') {
            this.movPlatX = midX + Math.sin(this.clock * 1.1) * 145;
            if (this.envTimer <= 0) {
                this.envTimer = 7.5; this.envActive = 0.65;
                this.rings.push({ x: midX, y: 278, r: 14, maxR: 210, col: '#00f3ff', life: 0.55 });
                [this.p1, this.cpu].forEach(f => { if (f && f.onGround) f.vx += (f.x >= midX ? 1 : -1) * 185; });
                this.sfx('spec');
            }
        } else if (stObj.id === 'fd') {
            if (this.envTimer <= 0) { this.envTimer = 6.8; this.envActive = 2.6; }
            if (this.envActive > 0) {
                [this.p1, this.cpu].forEach(f => { if (f && Math.abs(f.x - midX) < 72 && f.y > 110) f.vy -= 540 * dt; });
            }
        } else if (stObj.id === 'sky') {
            this.movPlatX = midX + Math.sin(this.clock * 0.95) * 135;
            if (this.envTimer <= 0) { this.envTimer = 7.2; this.envActive = 2.8; this.envDir = Math.random() > 0.5 ? 1 : -1; }
            if (this.envActive > 0) {
                [this.p1, this.cpu].forEach(f => { if (f && !f.onGround) f.vx += this.envDir * 155 * dt; });
            }
        } else if (stObj.id === 'vault') {
            if (this.envTimer <= 0) {
                this.envTimer = 7.4; this.envActive = 2.2;
                this.vaultLaserY = 185 + Math.sin(this.clock) * 40;
                this.sfx('spec');
            }
            if (this.envActive > 0 && this.envActive < 1.35) {
                [this.p1, this.cpu].forEach(f => {
                    if (f && Math.abs(f.y - this.vaultLaserY) < 16 && f.invuln <= 0 && !f.shielding) {
                        this.applyHit(null, f, 8, 120, 1.5, 0.16, '#ff2a55', false);
                    }
                });
            }
        } else if (stObj.id === 'dojo') {
            if (this.envTimer <= 0) { this.envTimer = 8.0; this.envActive = 3.0; this.envDir = Math.random() > 0.5 ? 1 : -1; }
            if (this.envActive > 0) {
                [this.p1, this.cpu].forEach(f => { if (f && !f.onGround) f.vx += this.envDir * 85 * dt; });
            }
        } else if (stObj.id === 'castle') {
            // Cyber Castle: low-gravity floating updraft along outer towers
            [this.p1, this.cpu].forEach(f => { if (f && !f.onGround && (f.x < 120 || f.x > 480)) f.vy -= 140 * dt; });
        } else if (stObj.id === 'stadium') {
            // Critter Stadium: pulsing crowd hype boost on center ring
            if (this.envTimer <= 0) { this.envTimer = 8.0; this.envActive = 2.4; this.rings.push({ x: midX, y: 280, r: 16, maxR: 220, col: '#39ff14', life: 0.55 }); }
        } else if (stObj.id === 'corneria') {
            // Packet Carrier: periodic slipstream thruster tailwind
            if (this.envTimer <= 0) { this.envTimer = 7.6; this.envActive = 2.6; this.sfx('spec'); }
            if (this.envActive > 0) {
                [this.p1, this.cpu].forEach(f => { if (f && !f.onGround) f.vx -= 115 * dt; });
            }
        } else if (stObj.id === 'dream') {
            // Cloud Fountain: twin independently rising/sinking floating platforms!
            this.dreamLY = 205 + Math.sin(this.clock * 1.15) * 42;
            this.dreamRY = 205 + Math.cos(this.clock * 1.05) * 42;
        }

        // Falling Smash Orbs
        this.orbTimer -= dt;
        if (this.orbTimer <= 0 && this.orbs.length < 1) {
            this.orbs.push({ x: 140 + Math.random() * (this.VW - 280), y: 24, vy: 58 });
            this.orbTimer = 9.0;
        }
        for (let i = this.orbs.length - 1; i >= 0; i--) {
            const o = this.orbs[i]; o.y += o.vy * dt;
            if (o.y > stObj.plats[0].y - 12) o.y = stObj.plats[0].y - 12;
            for (const f of [this.p1, this.cpu]) {
                if (Math.hypot(f.x - o.x, f.y - o.y) < 26) {
                    f.pct = Math.max(0, f.pct - 20); f.superReady = true;
                    this.spawnFx(o.x, o.y, '#facc15', 14);
                    this.rings.push({ x: o.x, y: o.y, r: 6, maxR: 38, col: '#facc15', life: 0.30 });
                    this.orbs.splice(i, 1); this.sfx('spec'); this.updateHud();
                    if (!f.isCpu) this.say('⭐ SMASH ORB! -20% Damage & Next Smash Supercharged!');
                    break;
                }
            }
        }
    },

    drawDetailedItem(x, kind, col, clock, isHeld) {
        x.save();
        x.lineJoin = 'round';
        x.lineCap = 'round';
        const glow = (c, r) => {
            x.save();
            x.fillStyle = c; x.globalAlpha = 0.24;
            x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
            x.restore();
        };
        if (kind === 'sword') {
            if (!isHeld) x.rotate(-0.68);
            const sx = isHeld ? 2 : -11;
            // Energy blade glow
            x.fillStyle = col; x.globalAlpha = 0.28;
            x.beginPath(); x.roundRect(sx + 6, -4.8, 22, 9.6, 4); x.fill();
            x.globalAlpha = 1;
            // Tapered plasma blade + bright core
            x.fillStyle = col; x.strokeStyle = '#020617'; x.lineWidth = 1.2;
            x.beginPath(); x.moveTo(sx + 7, -2.8); x.lineTo(sx + 26, -1.6); x.lineTo(sx + 30, 0); x.lineTo(sx + 26, 1.6); x.lineTo(sx + 7, 2.8); x.closePath();
            x.fill(); x.stroke();
            x.fillStyle = '#ffffff';
            x.beginPath(); x.moveTo(sx + 8, -1.0); x.lineTo(sx + 27, 0); x.lineTo(sx + 8, 1.0); x.closePath(); x.fill();
            // USB-C guard & hilt
            x.fillStyle = '#94a3b8'; x.strokeStyle = '#020617'; x.lineWidth = 1.1;
            x.beginPath(); x.roundRect(sx + 4, -6.2, 3.6, 12.4, 1.2); x.fill(); x.stroke();
            x.fillStyle = '#1e293b';
            x.beginPath(); x.roundRect(sx - 4, -2.6, 8.2, 5.2, 1.2); x.fill(); x.stroke();
            x.fillStyle = '#38bdf8'; x.fillRect(sx - 1.5, -1.1, 3.5, 2.2);
        } else if (kind === 'hammer') {
            if (!isHeld) x.rotate(-0.52);
            const sx = isHeld ? 0 : -8;
            // Handle + wrapped grip
            x.fillStyle = '#92400e'; x.strokeStyle = '#020617'; x.lineWidth = 1.1;
            x.beginPath(); x.roundRect(sx - 2, -2.1, 20, 4.2, 1.5); x.fill(); x.stroke();
            x.fillStyle = '#1e293b';
            for (let gx = 0; gx < 3; gx++) x.fillRect(sx + gx * 2.8, -2.2, 1.4, 4.4);
            // Oversized LAN Ethernet mallet head
            const hg = x.createLinearGradient(sx + 13, -9.5, sx + 24, 9.5);
            hg.addColorStop(0, '#fef08a'); hg.addColorStop(0.5, col); hg.addColorStop(1, '#b45309');
            x.fillStyle = hg; x.strokeStyle = '#020617'; x.lineWidth = 1.3;
            x.beginPath(); x.roundRect(sx + 13, -9.5, 11.5, 19, 2.5); x.fill(); x.stroke();
            // Metallic steel face caps
            x.fillStyle = '#cbd5e1';
            x.fillRect(sx + 14.5, -10.2, 8.5, 2.4);
            x.fillRect(sx + 14.5, 7.8, 8.5, 2.4);
            // Glowing RJ45 pin LED strip
            x.fillStyle = '#0f172a'; x.fillRect(sx + 15.8, -4.5, 6, 9);
            x.fillStyle = '#39ff14';
            for (let py = -3; py <= 3; py += 2) x.fillRect(sx + 17.2, py - 0.5, 3.2, 1.1);
        } else if (kind === 'whip') {
            if (!isHeld) x.rotate(-0.2);
            const sx = isHeld ? 0 : -9;
            const wave = Math.sin(clock * 11) * 2.4;
            // Outer neon cable glow
            x.strokeStyle = col; x.globalAlpha = 0.3; x.lineWidth = 5.5;
            x.beginPath(); x.moveTo(sx + 2, 0); x.bezierCurveTo(sx + 9, -11 + wave, sx + 17, 11 - wave, sx + 25, -2 + wave * 0.6); x.stroke();
            x.globalAlpha = 1;
            // Dark outer jacket + bright neon fiber core
            x.strokeStyle = '#020617'; x.lineWidth = 3.8;
            x.beginPath(); x.moveTo(sx + 2, 0); x.bezierCurveTo(sx + 9, -11 + wave, sx + 17, 11 - wave, sx + 25, -2 + wave * 0.6); x.stroke();
            x.strokeStyle = col; x.lineWidth = 2.0;
            x.stroke();
            // Molded RJ45 plug handle
            x.fillStyle = '#334155'; x.strokeStyle = '#020617'; x.lineWidth = 1.1;
            x.beginPath(); x.roundRect(sx - 3, -3.2, 6.5, 6.4, 1.2); x.fill(); x.stroke();
            // Sparking data tip
            x.fillStyle = '#ffffff';
            x.beginPath(); x.arc(sx + 25, -2 + wave * 0.6, 2.2, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#facc15';
            x.beginPath(); x.arc(sx + 25, -2 + wave * 0.6, 1.1, 0, Math.PI * 2); x.fill();
        } else if (kind === 'bomb') {
            const ox = isHeld ? 8 : 0;
            const pulse = 0.65 + 0.35 * Math.sin(clock * 14);
            glow('#ff2a55', 10.5);
            // Iron sphere w/ specular highlight
            const bg = x.createRadialGradient(ox - 2.5, -2.5, 1, ox, 0, 7.6);
            bg.addColorStop(0, '#475569'); bg.addColorStop(0.55, '#0f172a'); bg.addColorStop(1, '#020617');
            x.fillStyle = bg; x.strokeStyle = '#020617'; x.lineWidth = 1.2;
            x.beginPath(); x.arc(ox, 0.8, 7.2, 0, Math.PI * 2); x.fill(); x.stroke();
            // Glowing thermal seam ring
            x.strokeStyle = `rgba(255,42,85,${pulse.toFixed(2)})`; x.lineWidth = 1.6;
            x.beginPath(); x.arc(ox, 0.8, 4.6, 0.2, Math.PI - 0.2); x.stroke();
            // Collar + fuse + crackling spark
            x.fillStyle = '#94a3b8'; x.fillRect(ox - 2.6, -7.2, 5.2, 2.8);
            x.strokeStyle = '#fde68a'; x.lineWidth = 1.5;
            x.beginPath(); x.moveTo(ox, -7.2); x.quadraticCurveTo(ox + 3, -11, ox + 5.5, -9.2); x.stroke();
            x.fillStyle = '#facc15';
            x.beginPath(); x.arc(ox + 5.5, -9.2, 2.4 * (0.8 + pulse * 0.35), 0, Math.PI * 2); x.fill();
            x.fillStyle = '#ffffff';
            x.beginPath(); x.arc(ox + 5.5, -9.2, 1.1, 0, Math.PI * 2); x.fill();
        } else if (kind === 'heal') {
            glow('#34d399', 10);
            // Metallic battery terminal cap
            x.fillStyle = '#cbd5e1'; x.strokeStyle = '#020617'; x.lineWidth = 1.1;
            x.beginPath(); x.roundRect(-3.4, -9.4, 6.8, 3, 1); x.fill(); x.stroke();
            // Beveled dark cell casing
            x.fillStyle = '#064e3b'; x.strokeStyle = '#020617'; x.lineWidth = 1.3;
            x.beginPath(); x.roundRect(-6.8, -6.8, 13.6, 15.2, 2.4); x.fill(); x.stroke();
            // Glowing segmented charge bars
            const lit = 2 + Math.round((Math.sin(clock * 5) + 1) * 0.5);
            for (let b = 0; b < 3; b++) {
                x.fillStyle = b < lit ? '#34d399' : '#065f46';
                x.fillRect(-4.6, 3.8 - b * 4.2, 9.2, 2.8);
            }
            // Crisp white medical plus
            x.fillStyle = '#ffffff';
            x.fillRect(-1.1, -1.5, 2.2, 6);
            x.fillRect(-3.0, 0.4, 6, 2.2);
        } else if (kind === 'blaster') {
            const sx = isHeld ? 0 : -8;
            // Tactical laser receiver body
            x.fillStyle = '#1e293b'; x.strokeStyle = '#020617'; x.lineWidth = 1.2;
            x.beginPath(); x.roundRect(sx - 1, -4.6, 16.5, 7.6, 2); x.fill(); x.stroke();
            // Grip
            x.fillStyle = '#0f172a';
            x.beginPath(); x.moveTo(sx + 1, 2.5); x.lineTo(sx - 2, 8); x.lineTo(sx + 3.5, 8); x.lineTo(sx + 5.8, 2.5); x.closePath(); x.fill(); x.stroke();
            // Plasma top rail & glowing muzzle
            x.fillStyle = col;
            x.fillRect(sx + 2.5, -5.8, 9.5, 2.1);
            x.fillStyle = '#ffffff'; x.fillRect(sx + 14.5, -2.6, 4.2, 3.6);
            x.strokeStyle = col; x.lineWidth = 1.2;
            x.strokeRect(sx + 14.2, -3.0, 4.8, 4.4);
            // Cooling vents
            x.fillStyle = '#38bdf8';
            x.fillRect(sx + 3.5, -2.2, 2.2, 2.8);
            x.fillRect(sx + 7.0, -2.2, 2.2, 2.8);
        } else if (kind === 'boomerang') {
            x.rotate(isHeld ? -0.35 : clock * 2.8);
            x.fillStyle = col; x.strokeStyle = '#020617'; x.lineWidth = 1.3;
            x.beginPath();
            x.moveTo(-2, -9.5); x.quadraticCurveTo(9, 0, -2, 9.5);
            x.lineTo(-5.5, 7.2); x.quadraticCurveTo(3.2, 0, -5.5, -7.2); x.closePath();
            x.fill(); x.stroke();
            // Glowing keycap inlays
            x.fillStyle = '#fef08a';
            x.fillRect(-3.2, -6.2, 2.8, 2.8);
            x.fillRect(1.6, -1.4, 2.8, 2.8);
            x.fillRect(-3.2, 3.4, 2.8, 2.8);
        } else if (kind === 'cryofan') {
            const ox = isHeld ? 8 : 0;
            glow('#67e8f9', 10);
            // Spinning frost turbine blades
            x.save(); x.translate(ox, 0); x.rotate(clock * (isHeld ? 7 : 5.5));
            for (let b = 0; b < 5; b++) {
                x.save(); x.rotate((b / 5) * Math.PI * 2);
                x.fillStyle = b % 2 === 0 ? '#e0f2fe' : col;
                x.strokeStyle = '#0c4a6e'; x.lineWidth = 0.8;
                x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(5, -2.8, 7.6, -0.5); x.quadraticCurveTo(4.8, 2.4, 0, 0); x.fill(); x.stroke();
                x.restore();
            }
            x.restore();
            // Armored ring housing
            x.strokeStyle = '#020617'; x.lineWidth = 3.0;
            x.beginPath(); x.arc(ox, 0, 8.2, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = col; x.lineWidth = 1.5;
            x.beginPath(); x.arc(ox, 0, 8.2, 0, Math.PI * 2); x.stroke();
            // Center icy hub
            x.fillStyle = '#ffffff'; x.strokeStyle = '#0369a1'; x.lineWidth = 1.0;
            x.beginPath(); x.arc(ox, 0, 2.4, 0, Math.PI * 2); x.fill(); x.stroke();
        }
        x.restore();
    },

    drawFighter(f) {
        const x = this.ctx;
        // Speed / Ultimate trail
        f.trail.forEach(tr => {
            x.save();
            x.globalAlpha = Math.max(0, tr.life * 2.5);
            x.fillStyle = tr.col;
            x.beginPath(); x.ellipse(tr.x, tr.y, 12, 14, 0, 0, Math.PI * 2); x.fill();
            x.restore();
        });

        x.save();
        x.translate(f.x, f.y);

        // Smooth non-flickering spawn protection aura halo
        if (f.invuln > 0) {
            const halo = x.createRadialGradient(0, -2, 8, 0, -2, 24);
            halo.addColorStop(0, 'rgba(255,255,255,0.28)');
            halo.addColorStop(0.65, 'rgba(56,189,248,0.20)');
            halo.addColorStop(1, 'rgba(56,189,248,0)');
            x.fillStyle = halo;
            x.beginPath(); x.arc(0, -2, 24, 0, Math.PI * 2); x.fill();
            x.strokeStyle = 'rgba(224,242,254,0.72)';
            x.lineWidth = 1.6;
            x.beginPath(); x.arc(0, -2, 20.5, 0, Math.PI * 2); x.stroke();
        }

        // Ultimate Ready pulsing golden aura
        if (f.ultReady) {
            const pulse = 1 + Math.sin(this.clock * 12) * 0.16;
            const ag = x.createRadialGradient(0, 0, 6, 0, 0, 27 * pulse);
            ag.addColorStop(0, 'rgba(250,204,21,0.55)');
            ag.addColorStop(0.6, 'rgba(255,0,160,0.22)');
            ag.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = ag;
            x.beginPath(); x.arc(0, 0, 27 * pulse, 0, Math.PI * 2); x.fill();
        }

        // Dynamic action lean & recoil tilt
        if (f.hitFlash > 0) x.rotate(-0.18);
        else if (f.atkAnim > 0) x.rotate(0.14);
        else if (Math.abs(f.vx || 0) > 60 && f.onGround) x.rotate(0.06);

        // Flip facing + squash-and-stretch
        x.scale(f.face * f.squashX, f.squashY);

        const bodyCol = f.hitFlash > 0 ? '#ffffff' : (f.slowTimer > 0 ? '#67e8f9' : f.spec.col);
        const accCol  = f.hitFlash > 0 ? '#ffffff' : f.spec.accent;
        const sh = f.spec.shape;
        const legSwing = f.onGround ? Math.sin(f.stride) * 4.8 : 3.2;
        const armSwing = f.onGround ? -Math.sin(f.stride) * 3.5 : (f.vy < 0 ? -4 : 3);
        const breath = Math.sin(this.clock * 4.2 + (f.isCpu ? 2.1 : 0)) * 0.7;
        const isAtk = f.atkAnim > 0;
        const isHurt = f.hitFlash > 0;
        const isBlink = !isAtk && !isHurt && (Math.sin(this.clock * 0.9 + (f.isCpu ? 3.2 : 0)) > 0.985);

        // Grounded contact shadow (crisper & darker when standing flush on platform)
        x.fillStyle = f.onGround ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.22)';
        x.beginPath(); x.ellipse(0, 16.5, f.onGround ? 15 : 10, f.onGround ? 4 : 2.5, 0, 0, Math.PI * 2); x.fill();

        // Crisp dark contour, gradient fill, eye & paw helpers for HD arcade silhouettes
        const rimOutline = (w = 1.45, col = 'rgba(2, 6, 23, 0.92)') => {
            x.strokeStyle = col;
            x.lineWidth = w;
            x.lineJoin = 'round';
            x.lineCap = 'round';
            x.stroke();
        };
        const shadedFill = (x0, y0, x1, y1, topCol, botCol) => {
            if (isHurt) return '#ffffff';
            const g = x.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0, topCol);
            g.addColorStop(1, botCol);
            return g;
        };
        const eyeGlint = (ex, ey, r) => {
            x.fillStyle = '#ffffff';
            x.beginPath(); x.arc(ex - r * 0.28, ey - r * 0.28, Math.max(0.75, r * 0.42), 0, Math.PI * 2); x.fill();
            x.beginPath(); x.arc(ex + r * 0.28, ey + r * 0.24, Math.max(0.45, r * 0.2), 0, Math.PI * 2); x.fill();
        };
        const drawExprEye = (ex, ey, r, irisCol, browCol = '#0f172a') => {
            if (isHurt) {
                x.strokeStyle = '#0f172a'; x.lineWidth = 1.6;
                x.beginPath(); x.moveTo(ex - r, ey - r * 0.65); x.lineTo(ex + r, ey + r * 0.65);
                x.moveTo(ex + r, ey - r * 0.65); x.lineTo(ex - r, ey + r * 0.65); x.stroke();
                return;
            }
            if (isBlink) {
                x.strokeStyle = browCol; x.lineWidth = 1.5;
                x.beginPath(); x.moveTo(ex - r, ey); x.lineTo(ex + r, ey); x.stroke();
                return;
            }
            x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(ex, ey, r + 0.5, 0, Math.PI * 2); x.fill(); rimOutline(1.0);
            x.fillStyle = irisCol; x.beginPath(); x.arc(ex + 0.35, ey, r * 0.78, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#020617'; x.beginPath(); x.arc(ex + 0.55, ey, r * 0.42, 0, Math.PI * 2); x.fill();
            eyeGlint(ex + 0.3, ey, r * 0.85);
            if (isAtk) {
                x.strokeStyle = browCol; x.lineWidth = 1.6;
                x.beginPath(); x.moveTo(ex - r - 0.8, ey - r - 1.2); x.lineTo(ex + r + 0.6, ey - r + 0.6); x.stroke();
            }
        };
        const drawFeet = (col, r, padCol = 'rgba(244,114,182,0.55)') => {
            // Back foot
            x.fillStyle = col;
            x.beginPath(); x.ellipse(-5 + legSwing, 14.2, r, r * 0.64, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.3);
            // Front foot
            x.fillStyle = col;
            x.beginPath(); x.ellipse(5 - legSwing, 14.2, r, r * 0.64, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.3);
            if (!isHurt && padCol) {
                x.fillStyle = padCol;
                x.beginPath(); x.arc(5 - legSwing + 1.2, 14.6, Math.max(0.8, r * 0.25), 0, Math.PI * 2); x.fill();
            }
        };

        if (sh === 'dog') {
            // IGGY-BYTE: Detailed Boston Terrier cyber pup (wagging stub tail, tuxedo body, circuit harness, LED collar, bat ears, snout)
            const wag = Math.sin(this.clock * (isAtk ? 24 : 11)) * 0.35;
            x.save(); x.translate(-11.5, 6); x.rotate(-0.55 + wag);
            x.fillStyle = shadedFill(-4, -3, 4, 3, '#1e293b', '#020617');
            x.beginPath(); x.ellipse(-2, 0, 4.4, 3, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.2);
            x.restore();
            drawFeet('#f1f5f9', 4.6, '#ff4fd8');
            // Back paw/arm swing
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(-9, 3 - armSwing * 0.5, 3.6, 5.2, 0.25, 0, Math.PI * 2); x.fill(); rimOutline(1.2);
            // Tuxedo body with shaded curve
            x.fillStyle = shadedFill(-11, -5, 11, 14, '#1e293b', '#020617');
            x.beginPath(); x.roundRect(-11.5, -4.5 + breath * 0.5, 23, 18.5, 8); x.fill(); rimOutline();
            // White tuxedo chest bib
            x.fillStyle = shadedFill(-2, -3, 7, 13, '#ffffff', '#cbd5e1');
            x.beginPath(); x.ellipse(2.6, 5 + breath * 0.5, 6.8, 8.2, 0.08, 0, Math.PI * 2); x.fill(); rimOutline(0.8, 'rgba(15,23,42,0.35)');
            // Cyber circuit harness lines on back/flank
            if (!isHurt) {
                x.strokeStyle = bodyCol; x.lineWidth = 1.1;
                x.beginPath(); x.moveTo(-9, 2); x.lineTo(-4, 2); x.lineTo(-2, 6); x.lineTo(-6, 9); x.stroke();
                x.strokeStyle = accCol; x.lineWidth = 1.0;
                x.beginPath(); x.moveTo(-8, 6); x.lineTo(-4, 10); x.stroke();
                x.fillStyle = bodyCol; x.beginPath(); x.arc(-4, 2, 1.3, 0, Math.PI * 2); x.fill();
                x.fillStyle = accCol; x.beginPath(); x.arc(-6, 9, 1.2, 0, Math.PI * 2); x.fill();
            }
            // Glowing LED cyber collar + pulsing buckle tag
            x.strokeStyle = '#0f172a'; x.lineWidth = 4.2; x.beginPath(); x.moveTo(-9.5, -3 + breath * 0.4); x.lineTo(9.5, -3 + breath * 0.4); x.stroke();
            x.strokeStyle = bodyCol; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-9, -3 + breath * 0.4); x.lineTo(9, -3 + breath * 0.4); x.stroke();
            x.fillStyle = accCol; x.beginPath(); x.arc(5.2, -1.6 + breath * 0.4, 2.7, 0, Math.PI * 2); x.fill(); rimOutline(0.9);
            x.fillStyle = '#00f3ff'; x.beginPath(); x.arc(5.2, -1.6 + breath * 0.4, 1.25, 0, Math.PI * 2); x.fill();
            // Front arm
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(8.5, 4 + armSwing * 0.6, 3.3, 4.8, isAtk ? -0.9 : -0.2, 0, Math.PI * 2); x.fill(); rimOutline(1.2);
            x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(9.4, 7.6 + armSwing * 0.6, 2.4, 0, Math.PI * 2); x.fill(); rimOutline(0.9);
            // Head + tall Boston bat ears with inner magenta glow
            const earTwitch = Math.sin(this.clock * 7) > 0.9 ? -1.4 : 0;
            [[-8.5, -17, -12, -29.5 + earTwitch, -2, -19.5], [5.5, -17, 10.5, -29.5, 13, -15]].forEach(e => {
                x.fillStyle = shadedFill(e[0], e[3], e[4], e[1], '#1e293b', '#020617');
                x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); x.lineTo(e[4], e[5]); x.closePath(); x.fill(); rimOutline(1.3);
                x.fillStyle = shadedFill(e[0], e[3] + 4, e[4], e[1], accCol, '#701a75');
                x.beginPath(); x.moveTo(e[0] + 1.5, e[1] - 1); x.lineTo(e[2], e[3] + 4.5); x.lineTo(e[4] - 1.5, e[5] - 1); x.closePath(); x.fill();
            });
            x.fillStyle = shadedFill(-11, -21, 11, -1, '#1e293b', '#020617');
            x.beginPath(); x.ellipse(0.5, -10.5 + breath * 0.4, 12, 10.4, 0, 0, Math.PI * 2); x.fill(); rimOutline();
            // White tuxedo blaze + expressive muzzle
            x.fillStyle = '#f8fafc';
            x.beginPath(); x.roundRect(-0.5, -19.8 + breath * 0.4, 3.6, 11, 1.5); x.fill();
            x.beginPath(); x.ellipse(6.5, -6.8 + breath * 0.4, 6.8, 5, 0, 0, Math.PI * 2); x.fill(); rimOutline(0.9, 'rgba(15,23,42,0.35)');
            // Glossy nose + happy smile / attack fang
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(11, -8 + breath * 0.4, 2.5, 1.9, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(10.3, -8.7 + breath * 0.4, 0.7, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#0f172a'; x.lineWidth = 1.2;
            x.beginPath(); x.arc(7.5, -5.2 + breath * 0.4, isAtk ? 3.2 : 2.6, 0.15, Math.PI * 0.85); x.stroke();
            if (isAtk) {
                x.fillStyle = '#fb7185'; x.beginPath(); x.ellipse(9.5, -3.5 + breath * 0.4, 2.2, 2.8, 0.2, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(6.2, -5.1); x.lineTo(7, -3.1); x.lineTo(7.9, -5.1); x.fill();
            }
            drawExprEye(4.2, -12.3 + breath * 0.4, 2.6, bodyCol, '#00f3ff');

        } else if (sh === 'wolf') {
            // BLIZZARD-BOLT: Arctic cyber-wolf (layered fluffy frost tail, sculpted ruff, metallic snout, glowing lightning visor)
            const tailSway = Math.sin(this.clock * 8) * 0.18;
            x.save(); x.translate(-10, 4); x.rotate(-0.45 + tailSway);
            x.fillStyle = shadedFill(-14, -8, 0, 8, '#f0f9ff', '#38bdf8');
            x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-11, -13, -15, -3); x.quadraticCurveTo(-10, 8, 0, 4); x.closePath(); x.fill(); rimOutline(1.3);
            x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(-11.5, -3, 3.8, 2.6, -0.3, 0, Math.PI * 2); x.fill();
            x.restore();
            drawFeet('#38bdf8', 4.6, '#e0f2fe');
            x.fillStyle = shadedFill(-11, -5, 11, 14, '#e0f2fe', '#0284c7');
            x.beginPath(); x.roundRect(-11.5, -5 + breath * 0.4, 23, 19, 8); x.fill(); rimOutline();
            // Chest ice plate
            x.fillStyle = '#f8fafc'; x.beginPath(); x.ellipse(3, 5 + breath * 0.4, 6.2, 7.6, 0, 0, Math.PI * 2); x.fill();
            if (!isHurt) {
                x.strokeStyle = '#38bdf8'; x.lineWidth = 1.1;
                x.beginPath(); x.moveTo(-7, 2); x.lineTo(-2, 5); x.lineTo(-6, 10); x.stroke();
            }
            // Sculpted layered arctic ruff
            x.fillStyle = shadedFill(-12, -8, 12, 2, '#ffffff', '#bae6fd');
            x.beginPath();
            x.moveTo(-12, -4);
            for (let i = -10; i <= 10; i += 4) x.lineTo(i, (i % 8 === 0 ? 3 : -1.5) + breath * 0.4);
            x.lineTo(12, -4); x.lineTo(0, -8); x.closePath(); x.fill(); rimOutline(1.1);
            // Head + double-tone pointed wolf ears
            [[-7.5, -17, -10.5, -29.5, -1, -18.5], [2, -18, 7.5, -29.5, 10.5, -16]].forEach(e => {
                x.fillStyle = shadedFill(e[0], e[3], e[4], e[1], '#f0f9ff', '#0284c7');
                x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); x.lineTo(e[4], e[5]); x.closePath(); x.fill(); rimOutline(1.3);
                x.fillStyle = '#7dd3fc';
                x.beginPath(); x.moveTo(e[0] + 1.4, e[1] - 1); x.lineTo(e[2] + 0.2, e[3] + 4.5); x.lineTo(e[4] - 1.4, e[5] - 1); x.closePath(); x.fill();
            });
            x.fillStyle = shadedFill(-11, -21, 12, -2, '#f0f9ff', '#38bdf8');
            x.beginPath(); x.ellipse(1, -11.2 + breath * 0.4, 11.8, 9.8, 0, 0, Math.PI * 2); x.fill(); rimOutline();
            // Pointed snout & fang
            x.fillStyle = shadedFill(7, -13, 18, -5, '#ffffff', '#bae6fd');
            x.beginPath(); x.moveTo(7.5, -12.5 + breath * 0.4); x.lineTo(18.5, -8.5 + breath * 0.4); x.lineTo(8, -4.5 + breath * 0.4); x.closePath(); x.fill(); rimOutline(1.2);
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(17.5, -8.8 + breath * 0.4, 2.2, 1.6, 0, 0, Math.PI * 2); x.fill();
            if (isAtk) { x.fillStyle = '#e0f2fe'; x.beginPath(); x.moveTo(10, -5.8); x.lineTo(11.5, -3); x.lineTo(13, -6.2); x.fill(); }
            // Tactical lightning visor
            x.fillStyle = shadedFill(-3, -15, 11, -10, '#0f172a', '#0369a1');
            x.beginPath(); x.roundRect(-2.5, -15 + breath * 0.4, 12, 5.2, 2); x.fill(); rimOutline(1.1);
            x.fillStyle = '#38bdf8'; x.fillRect(-1, -14 + breath * 0.4, 9.5, 3);
            x.fillStyle = '#facc15';
            x.beginPath(); x.moveTo(-1, -14.2 + breath * 0.4); x.lineTo(4.2, -12.5 + breath * 0.4); x.lineTo(1.5, -10.5 + breath * 0.4); x.lineTo(6.5, -11.5 + breath * 0.4); x.strokeStyle = '#fef08a'; x.lineWidth = 1.1; x.stroke();

        } else if (sh === 'cat') {
            // GEDDY-SPAGHETTI: Golden-orange tabby cat (curling noodle tail, flowing bandana, whiskers, tabby stripes)
            const tailWave = Math.sin(this.clock * 9) * 3;
            x.strokeStyle = '#020617'; x.lineWidth = 6.2; x.lineCap = 'round';
            x.beginPath(); x.moveTo(-10, 8); x.bezierCurveTo(-22, 4 + tailWave, -19, -9, -11, -13 - tailWave * 0.5); x.stroke();
            x.strokeStyle = shadedFill(-20, -14, -10, 8, '#facc15', '#ea580c'); x.lineWidth = 3.8;
            x.beginPath(); x.moveTo(-10, 8); x.bezierCurveTo(-22, 4 + tailWave, -19, -9, -11, -13 - tailWave * 0.5); x.stroke();
            drawFeet('#fb923c', 4.3, '#fda4af');
            x.fillStyle = shadedFill(-11, -5, 11, 14, '#fdba74', '#ea580c');
            x.beginPath(); x.roundRect(-11, -4.5 + breath * 0.4, 22, 18.5, 8); x.fill(); rimOutline();
            // Cream belly & tabby stripes
            x.fillStyle = '#fef3c7'; x.beginPath(); x.ellipse(2.5, 6 + breath * 0.4, 5.5, 7, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#c2410c';
            x.fillRect(-9, 2, 4.5, 2.2); x.fillRect(-8.5, 6.5, 4, 2.2);
            // Flowing crimson bandana + animated trailing tails
            const bFlap = Math.sin(this.clock * 12) * 2.5;
            x.fillStyle = '#dc2626';
            x.beginPath(); x.moveTo(-9, -2); x.lineTo(-19, -5 + bFlap); x.lineTo(-16, 1 + bFlap); x.closePath(); x.fill(); rimOutline(1.0);
            x.fillStyle = shadedFill(-10, -4, 10, 5, '#ef4444', '#991b1b');
            x.beginPath(); x.moveTo(-10.5, -3.2 + breath * 0.4); x.lineTo(10.5, -3.2 + breath * 0.4); x.lineTo(2, 4.8 + breath * 0.4); x.closePath(); x.fill(); rimOutline(1.2);
            // Head + pointed ears
            [[-9, -15, -10.5, -26, -2, -18], [2, -18, 9.5, -26, 10.5, -15]].forEach(e => {
                x.fillStyle = shadedFill(e[0], e[3], e[4], e[1], '#fdba74', '#ea580c');
                x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); x.lineTo(e[4], e[5]); x.closePath(); x.fill(); rimOutline(1.3);
                x.fillStyle = '#fda4af';
                x.beginPath(); x.moveTo(e[0] + 1.5, e[1] - 1); x.lineTo(e[2], e[3] + 4.5); x.lineTo(e[4] - 1.5, e[5] - 1); x.closePath(); x.fill();
            });
            x.fillStyle = shadedFill(-11, -21, 11, -2, '#fdba74', '#ea580c');
            x.beginPath(); x.ellipse(0.5, -11.2 + breath * 0.4, 11.4, 9.8, 0, 0, Math.PI * 2); x.fill(); rimOutline();
            // Tabby forehead stripes
            x.fillStyle = '#b45309';
            x.beginPath(); x.roundRect(-2.5, -20.2 + breath * 0.4, 2.2, 5.2, 1); x.roundRect(1, -20.5 + breath * 0.4, 2.2, 6, 1); x.roundRect(4.5, -19.8 + breath * 0.4, 2, 4.6, 1); x.fill();
            // Snout, pink nose, grin & crisp whiskers
            x.fillStyle = '#fef3c7'; x.beginPath(); x.ellipse(6.2, -7.2 + breath * 0.4, 5.4, 3.8, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#fb7185'; x.beginPath(); x.moveTo(8.5, -8.5); x.lineTo(10.8, -8.5); x.lineTo(9.6, -7); x.closePath(); x.fill();
            x.strokeStyle = '#1e1b4b'; x.lineWidth = 1.3;
            x.beginPath(); x.arc(6.5, -6.5 + breath * 0.4, isAtk ? 3.4 : 2.8, 0.1, Math.PI * 0.9); x.stroke();
            x.strokeStyle = '#fef9c3'; x.lineWidth = 1.0;
            x.beginPath();
            x.moveTo(8, -8.2); x.lineTo(17, -10.4); x.moveTo(8.5, -6.8); x.lineTo(17.5, -6.2); x.moveTo(8, -5.5); x.lineTo(16, -3);
            x.stroke();
            drawExprEye(4.8, -12.2 + breath * 0.4, 2.5, '#10b981', '#7c2d12');

        } else if (sh === 'hamster') {
            // HAMSTER-PLUMBER: Chubby hamster (stitched denim overalls, brass buttons, peaked green cap w/ emblem, mustache, puffy blush cheeks)
            drawFeet('#7c2d12', 4.6, '#fb7185');
            x.fillStyle = shadedFill(-13, -6, 13, 14, '#e0a972', '#92400e');
            x.beginPath(); x.ellipse(0, 2 + breath * 0.4, 13.8, 13.2, 0, 0, Math.PI * 2); x.fill(); rimOutline();
            // White shirt sleeve arm
            x.fillStyle = '#f8fafc'; x.beginPath(); x.ellipse(9.5, 2 + armSwing * 0.5, 4.2, 4.6, isAtk ? -0.9 : -0.2, 0, Math.PI * 2); x.fill(); rimOutline(1.2);
            // Stitched blue denim overalls
            x.fillStyle = shadedFill(-11, 1, 11, 14, '#3b82f6', '#1e3a8a');
            x.beginPath(); x.roundRect(-11.2, 2 + breath * 0.4, 22.4, 12.2, 5); x.fill(); rimOutline(1.3);
            x.fillRect(-8, -5.5 + breath * 0.4, 3.6, 9.5); x.fillRect(4.4, -5.5 + breath * 0.4, 3.6, 9.5);
            // Work belt & pocket stitching
            x.fillStyle = '#451a03'; x.fillRect(-11, 6 + breath * 0.4, 22, 2.4);
            x.fillStyle = '#facc15'; x.fillRect(-1.5, 5.5 + breath * 0.4, 5, 3.4); // buckle
            x.beginPath(); x.arc(-6.2, 2.5 + breath * 0.4, 1.9, 0, Math.PI * 2); x.arc(6.2, 2.5 + breath * 0.4, 1.9, 0, Math.PI * 2); x.fill(); rimOutline(0.8);
            // Head + round inner-pink ears + rosy puffy cheeks
            [[-9.5, -17.5], [8.5, -17.5]].forEach(([ex, ey]) => {
                x.fillStyle = '#a16207'; x.beginPath(); x.arc(ex, ey + breath * 0.4, 4.4, 0, Math.PI * 2); x.fill(); rimOutline(1.2);
                x.fillStyle = '#fda4af'; x.beginPath(); x.arc(ex, ey + breath * 0.4, 2.2, 0, Math.PI * 2); x.fill();
            });
            x.fillStyle = shadedFill(-12, -20, 12, 0, '#e5b27a', '#a16207');
            x.beginPath(); x.ellipse(0, -10.2 + breath * 0.4, 12.2, 9.8, 0, 0, Math.PI * 2); x.fill(); rimOutline();
            x.fillStyle = '#fef3c7'; x.beginPath(); x.ellipse(6.8, -6.8 + breath * 0.4, 5.8, 4.2, 0, 0, Math.PI * 2); x.fill();
            x.fillStyle = 'rgba(251,113,133,0.58)'; x.beginPath(); x.ellipse(2.2, -7.2 + breath * 0.4, 2.7, 1.7, 0, 0, Math.PI * 2); x.fill();
            // Bushy plumber mustache & pink nose
            x.fillStyle = '#451a03';
            x.beginPath(); x.ellipse(7.5, -6.5 + breath * 0.4, 4.5, 2.0, 0.1, 0, Math.PI * 2); x.fill(); rimOutline(0.8);
            x.fillStyle = '#fb7185'; x.beginPath(); x.arc(10.5, -8.8 + breath * 0.4, 1.8, 0, Math.PI * 2); x.fill();
            // Peaked green plumber cap with crisp white/gold emblem
            x.fillStyle = shadedFill(-12, -22, 12, -13, '#4ade80', '#15803d');
            x.beginPath(); x.ellipse(0, -15.5 + breath * 0.4, 12.5, 7.2, 0, Math.PI, Math.PI * 2); x.fill(); rimOutline(1.3);
            x.fillStyle = '#166534'; x.beginPath(); x.roundRect(1, -17.5 + breath * 0.4, 13.8, 3.8, 2); x.fill(); rimOutline(1.2);
            x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(3.5, -18.8 + breath * 0.4, 3, 0, Math.PI * 2); x.fill(); rimOutline(0.8);
            x.fillStyle = '#15803d'; x.font = 'bold 4.2px sans-serif'; x.textAlign = 'center'; x.fillText('H', 3.5, -17.4 + breath * 0.4);
            drawExprEye(4.8, -11.4 + breath * 0.4, 2.3, '#0f172a', '#451a03');

        } else if (sh === 'bear') {
            // BRAM-CORE: Armored cyber-bear (faceted armor plating, glowing pauldrons + vents, hex chest reactor core, heavy gauntlets)
            drawFeet('#334155', 5.6, accCol);
            x.fillStyle = shadedFill(-14, -7, 14, 15, '#f59e0b', '#78350f');
            x.beginPath(); x.roundRect(-14.5, -6 + breath * 0.4, 29, 21, 9); x.fill(); rimOutline(1.6);
            // Chest armor harness plate
            x.fillStyle = shadedFill(-10, -4, 10, 11, '#475569', '#0f172a');
            x.beginPath(); x.roundRect(-10.5, -3 + breath * 0.4, 21, 13.5, 4); x.fill(); rimOutline(1.2);
            // Dual armored shoulder pauldrons with rivets & lime vents
            [-11.5, 11.5].forEach(px => {
                x.fillStyle = shadedFill(px - 6, -9, px + 6, 3, '#64748b', '#1e293b');
                x.beginPath(); x.arc(px, -3 + breath * 0.4, 6.4, 0, Math.PI * 2); x.fill(); rimOutline(1.3);
                x.fillStyle = accCol; x.fillRect(px - 2.2, -4 + breath * 0.4, 4.4, 1.8);
                x.fillStyle = '#e2e8f0'; x.beginPath(); x.arc(px - 3, -6 + breath * 0.4, 0.9, 0, Math.PI * 2); x.arc(px + 3, 0 + breath * 0.4, 0.9, 0, Math.PI * 2); x.fill();
            });
            // Pulsing hexagonal chest reactor core
            const corePulse = 1 + Math.sin(this.clock * 7) * 0.14;
            x.fillStyle = '#020617'; x.beginPath(); x.arc(2, 4 + breath * 0.4, 6.4, 0, Math.PI * 2); x.fill(); rimOutline(1.1);
            x.fillStyle = accCol; x.beginPath(); x.arc(2, 4 + breath * 0.4, 4.0 * corePulse, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#ffffff'; x.beginPath(); x.arc(2, 4 + breath * 0.4, 1.7, 0, Math.PI * 2); x.fill();
            // Head + rounded ears + cyber visor
            [[-9.5, -20.5], [9.5, -20.5]].forEach(([ex, ey]) => {
                x.fillStyle = shadedFill(ex - 4, ey - 4, ex + 4, ey + 4, '#f59e0b', '#78350f');
                x.beginPath(); x.arc(ex, ey + breath * 0.4, 4.7, 0, Math.PI * 2); x.fill(); rimOutline(1.3);
                x.fillStyle = '#fde68a'; x.beginPath(); x.arc(ex, ey + breath * 0.4, 2.1, 0, Math.PI * 2); x.fill();
            });
            x.fillStyle = shadedFill(-12, -23, 12, -3, '#f59e0b', '#92400e');
            x.beginPath(); x.ellipse(0, -13.2 + breath * 0.4, 12.2, 10.2, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.5);
            x.fillStyle = shadedFill(2, -14, 13, -6, '#fef3c7', '#d97706');
            x.beginPath(); x.ellipse(7.2, -9.8 + breath * 0.4, 5.8, 4.2, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.0);
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(11.4, -10.8 + breath * 0.4, 2.4, 1.8, 0, 0, Math.PI * 2); x.fill();
            // Fierce glowing visor strip
            x.fillStyle = '#0f172a'; x.beginPath(); x.roundRect(-1, -17.2 + breath * 0.4, 9.5, 4.4, 1.5); x.fill();
            x.fillStyle = accCol; x.fillRect(0.2, -16.1 + breath * 0.4, 7.2, 2.2);

        } else if (sh === 'hog') {
            // SPIKE-NODE: Cyber hedgehog (7 layered glowing-node quills, metallic speed boots, neon visor, circuit spine)
            for (let qi = 0; qi < 7; qi++) {
                const a = Math.PI * 0.56 + qi * 0.25;
                const qLen = 21 + (qi % 2 === 0 ? 4.5 : 0);
                x.fillStyle = shadedFill(-18, -22, 0, 8, qi % 2 === 0 ? '#c084fc' : '#6b21a8', '#3b0764');
                x.beginPath();
                x.moveTo(-2, -6);
                x.lineTo(Math.cos(a) * qLen, Math.sin(a) * (qLen - 4) - 8);
                x.lineTo(-2 + Math.cos(a + 0.24) * 10, -6 + Math.sin(a + 0.24) * 10);
                x.closePath(); x.fill(); rimOutline(1.1);
                // Glowing neon circuit node at quill tip
                const tx = Math.cos(a) * (qLen - 1.5);
                const ty = Math.sin(a) * (qLen - 5.5) - 8;
                x.fillStyle = accCol; x.beginPath(); x.arc(tx, ty, 2.2, 0, Math.PI * 2); x.fill(); rimOutline(0.7);
            }
            // Speed boots with white stripe
            drawFeet('#dc2626', 4.8, '#f8fafc');
            x.fillStyle = '#f8fafc';
            x.fillRect(-7 + legSwing, 12.8, 5, 1.6); x.fillRect(3 - legSwing, 12.8, 5, 1.6);
            // Body + chest patch
            x.fillStyle = shadedFill(-10, -6, 12, 14, '#e2e8f0', '#94a3b8');
            x.beginPath(); x.ellipse(2, 3 + breath * 0.4, 10.5, 11.2, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.4);
            x.fillStyle = '#a855f7'; x.beginPath(); x.ellipse(2, -9.2 + breath * 0.4, 10.4, 9.8, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.4);
            // Pointed snout + peach muzzle
            x.fillStyle = shadedFill(5, -11, 18, -3, '#ffedd5', '#fdba74');
            x.beginPath(); x.moveTo(7.5, -10.5 + breath * 0.4); x.lineTo(18, -7 + breath * 0.4); x.lineTo(7.5, -3.5 + breath * 0.4); x.closePath(); x.fill(); rimOutline(1.1);
            x.fillStyle = '#0f172a'; x.beginPath(); x.arc(17, -7.4 + breath * 0.4, 1.9, 0, Math.PI * 2); x.fill();
            // Sleek neon visor goggles
            x.fillStyle = '#0f172a'; x.beginPath(); x.roundRect(-0.5, -14 + breath * 0.4, 10.5, 4.8, 2); x.fill();
            x.fillStyle = accCol; x.fillRect(0.8, -12.9 + breath * 0.4, 8, 2.5);
            x.fillStyle = '#ffffff'; x.fillRect(1.5, -12.8 + breath * 0.4, 3, 1);

        } else if (sh === 'fox') {
            // NOVA-FOX: Starlight cyber fox (oversized gradient fluffy tail, black-tipped ears, forehead star gem, orbiting stars)
            const tSway = Math.sin(this.clock * 9) * 0.16;
            x.save(); x.translate(-10, 4); x.rotate(-0.32 + tSway);
            x.fillStyle = shadedFill(-18, -6, 0, 8, '#fb7185', '#9f1239');
            x.beginPath(); x.ellipse(-8, 0, 12.5, 7.2, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.3);
            x.fillStyle = shadedFill(-20, -4, -10, 4, '#ffffff', '#fde047');
            x.beginPath(); x.ellipse(-16.5, 0, 5.2, 4.2, 0, 0, Math.PI * 2); x.fill();
            x.restore();
            drawFeet('#1e293b', 4.2, '#facc15');
            x.fillStyle = shadedFill(-10, -5, 10, 14, '#fb7185', '#be123c');
            x.beginPath(); x.roundRect(-10.2, -4 + breath * 0.4, 20.4, 18, 7.5); x.fill(); rimOutline(1.4);
            x.fillStyle = '#fff7ed'; x.beginPath(); x.ellipse(3.2, 5.2 + breath * 0.4, 5.8, 7.4, 0, 0, Math.PI * 2); x.fill();
            // Tall dark-tipped fox ears with gold inner glow
            [[-7.5, -16, -10, -30.5, 0, -18], [2, -18, 8.5, -30.5, 10.5, -16]].forEach(e => {
                x.fillStyle = shadedFill(e[0], e[3], e[4], e[1], '#fb7185', '#9f1239');
                x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); x.lineTo(e[4], e[5]); x.closePath(); x.fill(); rimOutline(1.3);
                x.fillStyle = '#0f172a'; x.beginPath(); x.moveTo(e[2] - 1.5, e[3] + 5); x.lineTo(e[2], e[3]); x.lineTo(e[2] + 2.2, e[3] + 5.5); x.closePath(); x.fill();
                x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(e[0] + 1.5, e[1] - 1); x.lineTo(e[2], e[3] + 7); x.lineTo(e[4] - 1.5, e[5] - 1); x.closePath(); x.fill();
            });
            x.fillStyle = shadedFill(-10, -20, 11, -2, '#fb7185', '#be123c');
            x.beginPath(); x.ellipse(1, -11.2 + breath * 0.4, 10.8, 8.8, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.4);
            // Forehead star gem + snout
            x.fillStyle = '#facc15'; x.beginPath(); x.arc(4, -17 + breath * 0.4, 1.8, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(7.5, -12.5 + breath * 0.4); x.lineTo(18, -8.2 + breath * 0.4); x.lineTo(7.5, -4.8 + breath * 0.4); x.closePath(); x.fill(); rimOutline(1.1);
            x.fillStyle = '#0f172a'; x.beginPath(); x.arc(17.5, -8.4 + breath * 0.4, 1.6, 0, Math.PI * 2); x.fill();
            // Star visor
            x.fillStyle = '#0f172a'; x.beginPath(); x.roundRect(-1.5, -14.5 + breath * 0.4, 11, 4.2, 1.8); x.fill();
            x.fillStyle = accCol; x.fillRect(-0.5, -13.6 + breath * 0.4, 9, 2.4);
            // Orbiting star sparkle
            if (!isHurt) {
                const sa = this.clock * 4.5;
                x.fillStyle = '#fef08a'; x.beginPath(); x.arc(Math.cos(sa) * 18, -8 + Math.sin(sa) * 9, 1.8, 0, Math.PI * 2); x.fill();
            }

        } else if (sh === 'panda') {
            // GLITCH-PANDA: Iconic cyber panda (glossy black ears/eye-patches, glowing emerald headphones, circuit belly, RGB glitch slices)
            drawFeet('#0f172a', 5.2, '#34d399');
            x.fillStyle = shadedFill(-13, -6, 13, 14, '#1e293b', '#020617');
            x.beginPath(); x.roundRect(-13.2, -5.2 + breath * 0.4, 26.4, 19.2, 9); x.fill(); rimOutline(1.5);
            x.fillStyle = shadedFill(-8, -2, 10, 12, '#ffffff', '#cbd5e1');
            x.beginPath(); x.ellipse(1.5, 5.2 + breath * 0.4, 9.6, 8.6, 0, 0, Math.PI * 2); x.fill();
            if (!isHurt) {
                x.strokeStyle = 'rgba(16,185,129,0.5)'; x.lineWidth = 0.9;
                x.beginPath(); x.moveTo(-5, 5); x.lineTo(8, 5); x.moveTo(1.5, -1); x.lineTo(1.5, 11); x.stroke();
            }
            // Ears + head
            [[-9.2, -19.5], [9.2, -19.5]].forEach(([ex, ey]) => {
                x.fillStyle = '#0f172a'; x.beginPath(); x.arc(ex, ey + breath * 0.4, 5, 0, Math.PI * 2); x.fill(); rimOutline(1.2);
            });
            x.fillStyle = shadedFill(-12, -22, 12, -2, '#ffffff', '#cbd5e1');
            x.beginPath(); x.ellipse(0, -12 + breath * 0.4, 12.6, 10.2, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.5);
            // Headphone band + glowing emerald earcup
            x.strokeStyle = '#334155'; x.lineWidth = 2.8;
            x.beginPath(); x.arc(0, -13 + breath * 0.4, 13.2, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(-10.5, -12 + breath * 0.4, 3.6, 5.4, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.1);
            x.fillStyle = accCol; x.beginPath(); x.ellipse(-10.5, -12 + breath * 0.4, 1.8, 3.2, 0, 0, Math.PI * 2); x.fill();
            // Dark panda eye patch + glowing cyber eye + nose
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(4.8, -12 + breath * 0.4, 4.6, 3.8, 0.2, 0, Math.PI * 2); x.fill();
            drawExprEye(5, -12 + breath * 0.4, 2.2, accCol, '#10b981');
            x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(10.2, -9.2 + breath * 0.4, 2, 1.5, 0, 0, Math.PI * 2); x.fill();
            // Smooth gliding dual-color RGB accent bars (no harsh strobing flicker)
            if (!isHurt) {
                const glY = Math.sin(this.clock * 2.8) * 5;
                x.fillStyle = 'rgba(0,243,255,0.55)'; x.fillRect(-14, -10 + glY, 9, 1.8);
                x.fillStyle = 'rgba(255,0,160,0.55)'; x.fillRect(6, -13 - glY * 0.7, 9, 1.8);
            }

        } else if (sh === 'owl') {
            // BYTE-OWL: Tactical feathered cyber-owl (layered flapping wings, scalloped chest feathers, oversized golden HUD eyes, sharp talons)
            drawFeet('#f59e0b', 4.0, '#fef08a');
            const flap = f.onGround ? Math.sin(this.clock * 4) * 1.2 : Math.sin(this.clock * 22) * 7;
            // Back layered wing
            x.fillStyle = shadedFill(-18, -6, -4, 14, '#818cf8', '#312e81');
            x.beginPath(); x.ellipse(-11.5, 1.5 - flap, 7.8, 12.2, 0.42, 0, Math.PI * 2); x.fill(); rimOutline(1.3);
            x.strokeStyle = '#67e8f9'; x.lineWidth = 1.0;
            x.beginPath(); x.moveTo(-16, 2 - flap); x.lineTo(-9, 6 - flap); x.moveTo(-15, 6 - flap); x.lineTo(-9, 10 - flap); x.stroke();
            // Body + scalloped chest plumage
            x.fillStyle = shadedFill(-12, -17, 12, 14, '#818cf8', '#312e81');
            x.beginPath(); x.ellipse(0, -1.8 + breath * 0.4, 12.6, 15.2, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.5);
            x.fillStyle = '#e0e7ff'; x.beginPath(); x.ellipse(2.4, 4.5 + breath * 0.4, 7.8, 8.8, 0, 0, Math.PI * 2); x.fill();
            x.strokeStyle = 'rgba(79,70,229,0.55)'; x.lineWidth = 1.0;
            for (let fy = 1; fy <= 9; fy += 4) { x.beginPath(); x.arc(2.4, fy + breath * 0.4, 4.5, 0.2, Math.PI - 0.2); x.stroke(); }
            // Ear tufts
            [[-8, -14, -12, -25.5, -1.5, -16], [2, -16, 9.5, -25.5, 10.5, -14]].forEach(e => {
                x.fillStyle = '#4f46e5'; x.beginPath(); x.moveTo(e[0], e[1]); x.lineTo(e[2], e[3]); x.lineTo(e[4], e[5]); x.closePath(); x.fill(); rimOutline(1.2);
            });
            // Big golden HUD eyes + hooked beak
            [[-1.2, -10.5], [7.2, -10.5]].forEach(([ex, ey]) => {
                x.fillStyle = '#facc15'; x.beginPath(); x.arc(ex, ey + breath * 0.4, 4.4, 0, Math.PI * 2); x.fill(); rimOutline(1.1);
                x.fillStyle = '#0f172a'; x.beginPath(); x.arc(ex + 0.8, ey + breath * 0.4, 2.2, 0, Math.PI * 2); x.fill();
                eyeGlint(ex + 0.6, ey - 0.2 + breath * 0.4, 2.0);
            });
            x.fillStyle = shadedFill(2, -9, 11, -2, '#fb923c', '#c2410c');
            x.beginPath(); x.moveTo(3, -8.5 + breath * 0.4); x.lineTo(11, -5 + breath * 0.4); x.lineTo(3, -2.5 + breath * 0.4); x.closePath(); x.fill(); rimOutline(1.0);

        } else {
            // VOLT-SHARK: Electric cyber-shark (tall dorsal fin w/ volt stripe, forked tail, armor collar, pulsing gills, toothy grin)
            const tailWag = Math.sin(this.clock * 11) * 0.14;
            x.save(); x.translate(-10, 3); x.rotate(tailWag);
            x.fillStyle = shadedFill(-14, -8, 0, 12, '#38bdf8', '#0369a1');
            x.beginPath(); x.moveTo(0, 0); x.lineTo(-14, -10); x.lineTo(-8, 0); x.lineTo(-14, 10); x.closePath(); x.fill(); rimOutline(1.3);
            x.restore();
            // Tall dorsal fin with electric-yellow edge stripe
            x.fillStyle = shadedFill(-9, -29, 7, -14, '#38bdf8', '#0369a1');
            x.beginPath(); x.moveTo(-4, -14 + breath * 0.4); x.lineTo(-9.5, -29 + breath * 0.4); x.lineTo(6.5, -15 + breath * 0.4); x.closePath(); x.fill(); rimOutline(1.3);
            x.strokeStyle = '#facc15'; x.lineWidth = 1.6;
            x.beginPath(); x.moveTo(-7.5, -25.5 + breath * 0.4); x.lineTo(4.2, -16 + breath * 0.4); x.stroke();
            drawFeet('#0369a1', 4.6, '#38bdf8');
            // Torso & white underbelly
            x.fillStyle = shadedFill(-13, -16, 14, 13, '#38bdf8', '#075985');
            x.beginPath(); x.ellipse(1, -2 + breath * 0.4, 13.8, 14.8, 0, 0, Math.PI * 2); x.fill(); rimOutline(1.5);
            x.fillStyle = shadedFill(-3, -4, 12, 12, '#f0f9ff', '#bae6fd');
            x.beginPath(); x.ellipse(4.5, 3 + breath * 0.4, 8.6, 9.2, 0, 0, Math.PI * 2); x.fill();
            // Glowing pulsing cyan gill slits
            x.strokeStyle = '#facc15'; x.lineWidth = 2.0;
            for (let g = 0; g < 3; g++) {
                x.beginPath(); x.moveTo(-5.5 + g * 3.2, -5.5 + breath * 0.4); x.lineTo(-6.5 + g * 3.2, 2.5 + breath * 0.4); x.stroke();
            }
            // Razor-sharp toothy grin
            x.fillStyle = '#020617'; x.beginPath(); x.roundRect(4, -9.2 + breath * 0.4, 10.6, isAtk ? 6.6 : 5.2, 2.2); x.fill(); rimOutline(0.9);
            x.fillStyle = '#ffffff';
            for (let t = 5; t < 13.5; t += 2.8) { x.beginPath(); x.moveTo(t, -9.2 + breath * 0.4); x.lineTo(t + 1.4, -5.4 + breath * 0.4); x.lineTo(t + 2.8, -9.2 + breath * 0.4); x.fill(); }
            drawExprEye(5.2, -13.2 + breath * 0.4, 2.4, accCol, '#0369a1');
        }

        // Subtle rim-light sheen across character silhouette
        if (!isHurt) {
            x.save();
            const sheen = x.createLinearGradient(-12, -22, 12, 12);
            sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
            sheen.addColorStop(0.42, 'rgba(255,255,255,0.02)');
            sheen.addColorStop(1, 'rgba(2,6,23,0.12)');
            x.fillStyle = sheen;
            x.beginPath(); x.ellipse(0, -2, 12.2, 14.2, 0, 0, Math.PI * 2); x.fill();
            x.restore();
        }

        // Held weapon item visual right beside fighter (shared high-detail vector renderer)
        if (f.heldItem) {
            const hi = f.heldItem;
            const swing = f.atkAnim > 0 ? 0.85 : -0.22;
            x.save();
            x.translate(12, 0);
            x.rotate(swing);
            this.drawDetailedItem(x, hi.kind, hi.col, this.clock, true);
            x.restore();
        }

        // Multi-layered luminous melee slash / attack arc
        if (f.atkAnim > 0) {
            const isSmash = (f.atkType === 'smash' || (f.atkType || '').startsWith('item_') || f.atkType === 'ult');
            const sCol = f.atkType === 'ult' ? '#facc15' : (f.atkType === 'rec' ? '#facc15' : (isSmash ? '#ff00a0' : '#39ff14'));
            const sRad = isSmash ? 25 : 19;
            x.save();
            x.strokeStyle = sCol; x.globalAlpha = 0.34; x.lineWidth = isSmash ? 11 : 7;
            x.beginPath(); x.arc(16, 0, sRad, -1.15, 1.15); x.stroke();
            x.globalAlpha = 0.95; x.lineWidth = isSmash ? 5.5 : 3.5;
            x.beginPath(); x.arc(16, 0, sRad, -1.05, 1.05); x.stroke();
            x.strokeStyle = '#ffffff'; x.lineWidth = isSmash ? 2.2 : 1.5;
            x.beginPath(); x.arc(16, 0, sRad + 1, -0.78, 0.78); x.stroke();
            x.restore();
        }
        x.restore();

        // Cyber hex-shield dome with active health ring
        if (f.shielding && f.shield > 0) {
            const r = 10 + (f.shield / 100) * 16;
            const shCol = f.isCpu ? '#ff4fd8' : '#38bdf8';
            const shG = x.createRadialGradient(f.x - r * 0.28, f.y - r * 0.32, 2, f.x, f.y, r);
            shG.addColorStop(0, 'rgba(255,255,255,0.28)');
            shG.addColorStop(0.65, f.isCpu ? 'rgba(255,79,216,0.24)' : 'rgba(56,189,248,0.26)');
            shG.addColorStop(1, 'rgba(2,6,23,0.42)');
            x.fillStyle = shG;
            x.strokeStyle = shCol;
            x.lineWidth = 2.2;
            x.beginPath(); x.arc(f.x, f.y, r, 0, Math.PI * 2); x.fill(); x.stroke();
            x.strokeStyle = 'rgba(255,255,255,0.45)';
            x.lineWidth = 1.2;
            x.beginPath(); x.arc(f.x, f.y, r - 3.5, -Math.PI * 0.5, -Math.PI * 0.5 + (f.shield / 100) * Math.PI * 2); x.stroke();
        }

        // Sharp dark-outlined floating damage & nameplate badge
        x.save();
        x.textAlign = 'center';
        x.lineJoin = 'round';
        x.font = 'bold 8.5px monospace';
        x.lineWidth = 3.2; x.strokeStyle = 'rgba(2,6,23,0.92)';
        x.strokeText(f.isCpu ? 'CPU' : 'P1', f.x, f.y - 33);
        x.fillStyle = f.isCpu ? '#ff4fd8' : '#39ff14';
        x.fillText(f.isCpu ? 'CPU' : 'P1', f.x, f.y - 33);
        x.font = 'bold 10.5px monospace';
        x.strokeText(Math.round(f.pct) + '%', f.x, f.y - 22);
        x.fillStyle = this.pctColor(f.pct);
        x.fillText(Math.round(f.pct) + '%', f.x, f.y - 22);
        x.restore();
    },

    draw() {
        const x = this.ctx;
        const cw = this.cv.width, ch = this.cv.height;
        const W = this.VW || 600, H = this.VH || 340;
        const st = SMASH_STAGES[this.stageIdx];
        const floorY = st.plats[0].y;
        x.save();
        if (x.setTransform) x.setTransform(cw / W, 0, 0, ch / H, 0, 0);
        if (this.shake > 0.2) {
            x.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
        }

        const gr = x.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, st.bgTop); gr.addColorStop(1, st.bgBot);
        x.fillStyle = gr; x.fillRect(-12, -12, W + 24, H + 24);

        const scroll = (this.clock * 18) % 40;
        x.strokeStyle = st.grid; x.lineWidth = 1;
        for (let gx = -scroll; gx < W; gx += 40) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
        for (let gy = 0; gy < H; gy += 40) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }

        if (st.id === 'crt') {
            const backL = x.createRadialGradient(W * 0.24, H * 0.36, 12, W * 0.24, H * 0.36, 260);
            backL.addColorStop(0, 'rgba(0,243,255,0.24)'); backL.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = backL; x.fillRect(0, 0, W, H);
            const backR = x.createRadialGradient(W * 0.78, H * 0.32, 12, W * 0.78, H * 0.32, 260);
            backR.addColorStop(0, 'rgba(255,0,160,0.22)'); backR.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = backR; x.fillRect(0, 0, W, H);
            const sway = Math.sin(this.clock * 0.7) * 34;
            x.fillStyle = 'rgba(0,243,255,0.06)';
            x.beginPath(); x.moveTo(80, 0); x.lineTo(170, 0); x.lineTo(310 + sway, H); x.lineTo(155 + sway, H); x.closePath(); x.fill();
            x.fillStyle = 'rgba(255,0,160,0.06)';
            x.beginPath(); x.moveTo(430, 0); x.lineTo(520, 0); x.lineTo(445 - sway, H); x.lineTo(290 - sway, H); x.closePath(); x.fill();
            const cabCols = ['#00f3ff', '#ff00a0', '#39ff14', '#facc15', '#a855f7', '#38bdf8'];
            for (let ai = 0; ai < 6; ai++) {
                const ax = 68 + ai * 78, ay = 166 + (ai % 2) * 14, ac = cabCols[ai];
                x.fillStyle = 'rgba(13, 10, 34, 0.86)'; x.fillRect(ax, ay, 54, H - ay);
                x.strokeStyle = 'rgba(148,163,184,0.18)'; x.strokeRect(ax, ay, 54, H - ay);
                x.fillStyle = ac; x.globalAlpha = 0.65; x.fillRect(ax + 4, ay + 6, 46, 9);
                x.globalAlpha = 0.25; x.fillRect(ax + 6, ay + 20, 42, 28); x.globalAlpha = 1;
            }
            const bass = 1 + Math.abs(Math.sin(this.clock * 4.5)) * 0.14;
            [6, W - 48].forEach(sx => {
                x.fillStyle = '#0c0b20'; x.fillRect(sx, 118, 42, 210);
                x.strokeStyle = 'rgba(0,243,255,0.32)'; x.lineWidth = 1.5; x.strokeRect(sx, 118, 42, 210);
                [164, 232].forEach(cy => {
                    x.fillStyle = '#191636'; x.beginPath(); x.arc(sx + 21, cy, 14.5 * bass, 0, Math.PI * 2); x.fill();
                    x.strokeStyle = '#ff00a0'; x.beginPath(); x.arc(sx + 21, cy, 9 * bass, 0, Math.PI * 2); x.stroke();
                });
            });
            x.fillStyle = 'rgba(0,0,0,0.10)';
            for (let sy = 0; sy < H; sy += 4) x.fillRect(0, sy, W, 1);

        } else if (st.id === 'fd') {
            [115, W / 2, W - 115].forEach(lx => {
                const lg = x.createLinearGradient(lx, 0, lx, H);
                lg.addColorStop(0, 'rgba(0,243,255,0.16)'); lg.addColorStop(0.65, 'rgba(57,255,20,0.06)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = lg; x.beginPath(); x.moveTo(lx - 26, 0); x.lineTo(lx + 26, 0); x.lineTo(lx + 68, H); x.lineTo(lx - 68, H); x.closePath(); x.fill();
            });
            for (let ci = 0; ci < 3; ci++) {
                x.strokeStyle = ['#00f3ff', '#39ff14', '#facc15'][ci]; x.globalAlpha = 0.28; x.lineWidth = 2;
                x.beginPath(); x.moveTo(0, 20 + ci * 12); x.quadraticCurveTo(W / 2, 78 + ci * 16, W, 20 + ci * 12); x.stroke();
            }
            x.globalAlpha = 1;
            for (let ri = 0; ri < 10; ri++) {
                const rx = 6 + ri * 59, ry = 76 + (ri % 2) * 16;
                x.fillStyle = 'rgba(3, 18, 28, 0.88)'; x.fillRect(rx, ry, 52, H - ry);
                x.strokeStyle = 'rgba(57,255,20,0.22)'; x.strokeRect(rx, ry, 52, H - ry);
                for (let li = 0; li < 9; li++) {
                    const rowY = ry + 10 + li * 24;
                    x.fillStyle = 'rgba(15, 36, 48, 0.9)'; x.fillRect(rx + 4, rowY, 44, 13);
                    const b1 = Math.sin(this.clock * 5.2 + ri * 1.4 + li * 0.9);
                    x.fillStyle = b1 > 0.3 ? '#39ff14' : (b1 < -0.5 ? '#facc15' : '#0f3d2e');
                    x.fillRect(rx + 7, rowY + 4, 4, 4);
                    x.fillStyle = (Math.sin(this.clock * 3.1 + ri + li) > 0) ? '#00f3ff' : '#0c4a6e';
                    x.fillRect(rx + 14, rowY + 4, 4, 4);
                    x.fillStyle = 'rgba(0,243,255,0.26)'; x.fillRect(rx + 22, rowY + 4, 22, 4);
                }
            }

        } else if (st.id === 'sky') {
            const sky = x.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#090424'); sky.addColorStop(0.42, '#280d54'); sky.addColorStop(0.72, '#831843'); sky.addColorStop(1, '#fb7185');
            x.fillStyle = sky; x.fillRect(-12, -12, W + 24, H + 24);
            for (let si = 0; si < 34; si++) {
                const tw = 0.35 + Math.abs(Math.sin(this.clock * 2.5 + si)) * 0.65;
                x.fillStyle = 'rgba(255,255,255,' + tw.toFixed(2) + ')';
                x.fillRect((si * 83) % W, (si * 31) % 138 + 6, si % 4 === 0 ? 2.2 : 1.5, si % 4 === 0 ? 2.2 : 1.5);
            }
            const sg = x.createLinearGradient(0, 126, 0, 276);
            sg.addColorStop(0, '#fde047'); sg.addColorStop(0.55, '#fb923c'); sg.addColorStop(1, '#ec4899');
            x.fillStyle = sg; x.beginPath(); x.arc(W / 2, 206, 74, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#280d54';
            for (let bi = 0; bi < 6; bi++) x.fillRect(W / 2 - 78, 202 + bi * 12, 156, 3 + bi);
            for (let bi = 0; bi < 12; bi++) {
                const bx = bi * 51, bh = 62 + ((bi * 37) % 102);
                x.fillStyle = '#0f0826'; x.fillRect(bx, H - bh, 48, bh);
                x.fillStyle = 'rgba(250,204,21,0.34)';
                for (let wy = H - bh + 8; wy < H - 10; wy += 13) {
                    x.fillRect(bx + 6, wy, 6, 4); x.fillRect(bx + 20, wy, 6, 4); x.fillRect(bx + 34, wy, 6, 4);
                }
            }
            if (this.envActive > 0) {
                x.strokeStyle = 'rgba(250,204,21,0.32)'; x.lineWidth = 1.6;
                for (let wi = 0; wi < 12; wi++) {
                    const wy = 24 + wi * 24;
                    const wx = ((this.clock * 280 * this.envDir) + wi * 77) % (W + 100);
                    const rx = this.envDir > 0 ? wx - 50 : W - wx + 50;
                    x.beginPath(); x.moveTo(rx, wy); x.lineTo(rx + this.envDir * 36, wy); x.stroke();
                }
            }

        } else if (st.id === 'vault') {
            const vg = x.createRadialGradient(W / 2, 160, 20, W / 2, 160, 260);
            vg.addColorStop(0, 'rgba(255,42,85,0.28)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = vg; x.fillRect(0, 0, W, H);
            x.strokeStyle = 'rgba(250,204,21,0.28)'; x.lineWidth = 4;
            x.beginPath(); x.arc(W / 2, 168, 108, 0, Math.PI * 2); x.stroke();
            x.strokeStyle = 'rgba(255,42,85,0.40)'; x.lineWidth = 2.2;
            x.beginPath(); x.arc(W / 2, 168, 84, this.clock * 0.4, this.clock * 0.4 + Math.PI * 1.4); x.stroke();
            x.strokeStyle = 'rgba(255,42,85,0.15)'; x.lineWidth = 1.2;
            for (let hx = 36; hx < W; hx += 64) {
                for (let hy = 38; hy < 260; hy += 54) {
                    x.beginPath();
                    for (let k = 0; k < 6; k++) {
                        const a = (k / 6) * Math.PI * 2;
                        const px = hx + Math.cos(a) * 18, py = hy + Math.sin(a) * 18;
                        if (k === 0) x.moveTo(px, py); else x.lineTo(px, py);
                    }
                    x.closePath(); x.stroke();
                }
            }
            const sp = Math.sin(this.clock * 1.2) * 150;
            x.fillStyle = 'rgba(255,42,85,0.08)';
            x.beginPath(); x.moveTo(22, 0); x.lineTo(58, 0); x.lineTo(300 + sp, H); x.lineTo(180 + sp, H); x.closePath(); x.fill();
            x.beginPath(); x.moveTo(W - 22, 0); x.lineTo(W - 58, 0); x.lineTo(300 - sp, H); x.lineTo(420 - sp, H); x.closePath(); x.fill();

        } else if (st.id === 'dojo') {
            const dg = x.createLinearGradient(0, 0, 0, H);
            dg.addColorStop(0, '#0b0624'); dg.addColorStop(0.55, '#2b0f45'); dg.addColorStop(1, '#581c87');
            x.fillStyle = dg; x.fillRect(-12, -12, W + 24, H + 24);
            x.fillStyle = 'rgba(254,240,138,0.92)'; x.beginPath(); x.arc(W * 0.78, 76, 36, 0, Math.PI * 2); x.fill();
            x.fillStyle = 'rgba(244,114,182,0.16)'; x.beginPath(); x.arc(W * 0.78, 76, 62, 0, Math.PI * 2); x.fill();
            [135, W / 2, W - 135].forEach((px, pi) => {
                const py = 148 + (pi === 1 ? -22 : 12);
                x.fillStyle = '#0f0720'; x.fillRect(px - 28, py, 56, H - py);
                for (let tier = 0; tier < 3; tier++) {
                    const ty = py + tier * 28;
                    x.beginPath(); x.moveTo(px - 48 + tier * 4, ty); x.lineTo(px, ty - 14); x.lineTo(px + 48 - tier * 4, ty); x.closePath(); x.fill();
                }
                x.fillStyle = '#fb7185'; x.beginPath(); x.arc(px - 34, py + 14, 4.5, 0, Math.PI * 2); x.arc(px + 34, py + 14, 4.5, 0, Math.PI * 2); x.fill();
            });
            x.strokeStyle = 'rgba(52,211,153,0.35)'; x.lineWidth = 4.5;
            [24, 50, W - 24, W - 50].forEach(bx => { x.beginPath(); x.moveTo(bx, 16); x.lineTo(bx, H); x.stroke(); });
            x.strokeStyle = 'rgba(186,230,253,0.18)'; x.lineWidth = 1;
            for (let ri = 0; ri < 22; ri++) {
                const rx = (ri * 37 + this.clock * 95) % W, ry = (ri * 53 + this.clock * 240) % H;
                x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 4, ry + 13); x.stroke();
            }
            for (let pi = 0; pi < 14; pi++) {
                const px = (pi * 59 + this.clock * 28) % W;
                const py = (pi * 41 + this.clock * 22 + Math.sin(this.clock * 2 + pi) * 14) % H;
                x.fillStyle = 'rgba(249,168,212,0.78)'; x.beginPath(); x.ellipse(px, py, 3.2, 1.9, this.clock + pi, 0, Math.PI * 2); x.fill();
            }

        } else if (st.id === 'castle') {
            // CYBER CASTLE (Hyrule Temple-inspired grand twilight citadel)
            const cg = x.createLinearGradient(0, 0, 0, H);
            cg.addColorStop(0, '#07061a'); cg.addColorStop(0.55, '#1e1b4b'); cg.addColorStop(1, '#312e81');
            x.fillStyle = cg; x.fillRect(-12, -12, W + 24, H + 24);
            // Drifting twilight clouds
            for (let ci = 0; ci < 5; ci++) {
                const cx = ((ci * 145 + this.clock * (8 + ci * 2)) % (W + 140)) - 70;
                x.fillStyle = 'rgba(129,140,248,0.12)';
                x.beginPath(); x.ellipse(cx, 54 + (ci % 3) * 28, 62, 16, 0, 0, Math.PI * 2); x.fill();
            }
            // Flanking tall battlements & glowing spire windows
            [[32, 92, 68], [W - 100, 92, 68], [136, 134, 52], [W - 188, 134, 52]].forEach(([tx, ty, tw]) => {
                x.fillStyle = '#0f102e'; x.fillRect(tx, ty, tw, H - ty);
                x.strokeStyle = 'rgba(129,140,248,0.35)'; x.lineWidth = 1.4; x.strokeRect(tx, ty, tw, H - ty);
                for (let b = 0; b < 4; b++) x.fillRect(tx + b * (tw / 3.5), ty - 10, 10, 10);
                // Pointed spire
                x.beginPath(); x.moveTo(tx + 8, ty); x.lineTo(tx + tw / 2, ty - 42); x.lineTo(tx + tw - 8, ty); x.closePath(); x.fill();
                x.fillStyle = '#38bdf8'; x.globalAlpha = 0.65;
                x.beginPath(); x.roundRect(tx + tw / 2 - 6, ty + 18, 12, 22, 6); x.fill();
                x.globalAlpha = 1;
            });
            // Grand center stained-glass cyber rose arch
            const ag = x.createRadialGradient(W / 2, 180, 12, W / 2, 180, 118);
            ag.addColorStop(0, 'rgba(56,189,248,0.32)'); ag.addColorStop(0.55, 'rgba(129,140,248,0.18)'); ag.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = ag; x.beginPath(); x.arc(W / 2, 180, 118, 0, Math.PI * 2); x.fill();
            x.strokeStyle = 'rgba(129,140,248,0.45)'; x.lineWidth = 2.5;
            x.beginPath(); x.arc(W / 2, 186, 68, Math.PI, Math.PI * 2); x.stroke();
            x.beginPath(); x.moveTo(W / 2 - 68, 186); x.lineTo(W / 2 - 68, 286); x.moveTo(W / 2 + 68, 186); x.lineTo(W / 2 + 68, 286); x.stroke();
            // Outer low-gravity floating updraft glow columns
            [62, W - 62].forEach(ux => {
                const ug = x.createLinearGradient(ux - 46, 0, ux + 46, 0);
                ug.addColorStop(0, 'rgba(56,189,248,0)'); ug.addColorStop(0.5, 'rgba(56,189,248,0.10)'); ug.addColorStop(1, 'rgba(56,189,248,0)');
                x.fillStyle = ug; x.fillRect(ux - 46, 0, 92, H);
                for (let s = 0; s < 3; s++) {
                    const sy = H - ((this.clock * 90 + s * 110) % H);
                    x.strokeStyle = 'rgba(186,230,253,0.42)'; x.lineWidth = 1.6;
                    x.beginPath(); x.moveTo(ux - 14 + s * 14, sy); x.lineTo(ux - 14 + s * 14, sy - 22); x.stroke();
                }
            });

        } else if (st.id === 'stadium') {
            // CRITTER STADIUM (Pokémon Stadium-inspired esports arena + live Jumbotron!)
            const sg = x.createLinearGradient(0, 0, 0, H);
            sg.addColorStop(0, '#04121b'); sg.addColorStop(0.65, '#0c2838'); sg.addColorStop(1, '#05141c');
            x.fillStyle = sg; x.fillRect(-12, -12, W + 24, H + 24);
            // Diagonal floodlight beams
            [90, W - 90].forEach((fx, fi) => {
                const fg = x.createLinearGradient(fx, 0, W / 2, H);
                fg.addColorStop(0, fi === 0 ? 'rgba(34,211,238,0.22)' : 'rgba(57,255,20,0.20)');
                fg.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = fg; x.beginPath(); x.moveTo(fx - 24, 0); x.lineTo(fx + 24, 0); x.lineTo(W / 2 + 120, H); x.lineTo(W / 2 - 120, H); x.closePath(); x.fill();
            });
            // Tiered cheering crowd dots
            for (let row = 0; row < 4; row++) {
                const cy = 222 + row * 18;
                for (let cx = 18; cx < W; cx += 16) {
                    const hop = Math.sin(this.clock * (this.envActive > 0 ? 14 : 5) + cx * 0.15 + row) * (this.envActive > 0 ? 3 : 1.2);
                    x.fillStyle = (cx + row) % 3 === 0 ? 'rgba(34,211,238,0.45)' : ((cx + row) % 2 === 0 ? 'rgba(57,255,20,0.38)' : 'rgba(250,204,21,0.35)');
                    x.beginPath(); x.arc(cx, cy + hop, 3.2, 0, Math.PI * 2); x.fill();
                }
            }
            // Giant Center Live Jumbotron Screen
            x.fillStyle = '#07111e'; x.strokeStyle = this.envActive > 0 ? '#39ff14' : '#22d3ee'; x.lineWidth = 3;
            x.beginPath(); x.roundRect(W / 2 - 126, 28, 252, 92, 8); x.fill(); x.stroke();
            x.fillStyle = 'rgba(34,211,238,0.08)'; x.fillRect(W / 2 - 120, 34, 240, 80);
            // Animated EQ bars inside Jumbotron
            for (let ei = 0; ei < 20; ei++) {
                const eh = 8 + Math.abs(Math.sin(this.clock * 6 + ei * 0.6)) * (this.envActive > 0 ? 30 : 18);
                x.fillStyle = ei % 2 === 0 ? 'rgba(57,255,20,0.45)' : 'rgba(34,211,238,0.45)';
                x.fillRect(W / 2 - 108 + ei * 11, 108 - eh, 7, eh);
            }
            // Live match readout on Jumbotron
            x.textAlign = 'center';
            x.fillStyle = this.envActive > 0 ? '#39ff14' : '#22d3ee';
            x.font = 'bold 10px monospace';
            x.fillText(this.envActive > 0 ? '⚡ HYPE SURGE ⚡' : 'CRITTER STADIUM LIVE', W / 2, 50);
            if (this.p1 && this.cpu) {
                x.font = 'bold 18px monospace';
                x.fillStyle = '#39ff14'; x.fillText(Math.round(this.p1.pct) + '%', W / 2 - 64, 76);
                x.fillStyle = '#facc15'; x.font = 'bold 11px monospace'; x.fillText('VS', W / 2, 73);
                x.font = 'bold 18px monospace';
                x.fillStyle = '#ff4fd8'; x.fillText(Math.round(this.cpu.pct) + '%', W / 2 + 64, 76);
            }

        } else if (st.id === 'corneria') {
            // PACKET CARRIER (Starfox Corneria-inspired flying cyber battleship!)
            const kg = x.createLinearGradient(0, 0, 0, H);
            kg.addColorStop(0, '#040114'); kg.addColorStop(0.55, '#19083a'); kg.addColorStop(1, '#3b0764');
            x.fillStyle = kg; x.fillRect(-12, -12, W + 24, H + 24);
            // Warp-speed streaking starfield racing left-to-right
            for (let si = 0; si < 42; si++) {
                const sy = (si * 47) % H;
                const spd = 220 + (si % 4) * 95;
                const sx = W - ((this.clock * spd + si * 73) % (W + 80));
                const len = 10 + (si % 4) * 9;
                x.strokeStyle = si % 5 === 0 ? '#00f3ff' : (si % 3 === 0 ? '#f472b6' : 'rgba(255,255,255,0.65)');
                x.lineWidth = si % 4 === 0 ? 1.8 : 1.0;
                x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + len, sy); x.stroke();
            }
            // Distant planet horizon glow
            const pg = x.createRadialGradient(W * 0.72, 110, 8, W * 0.72, 110, 90);
            pg.addColorStop(0, 'rgba(255,0,160,0.45)'); pg.addColorStop(0.6, 'rgba(139,92,246,0.18)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = pg; x.beginPath(); x.arc(W * 0.72, 110, 90, 0, Math.PI * 2); x.fill();
            // Winged cyber starship bridge & giant glowing thruster plume
            x.fillStyle = '#1e1b4b'; x.strokeStyle = '#ff00a0'; x.lineWidth = 1.6;
            x.beginPath(); x.moveTo(410, 274); x.lineTo(485, 226); x.lineTo(525, 226); x.lineTo(548, 274); x.closePath(); x.fill(); x.stroke();
            x.fillStyle = '#00f3ff'; x.fillRect(492, 234, 24, 9);
            // Massive rear thruster flame pulsing leftward
            const thr = 1 + Math.sin(this.clock * 28) * 0.16;
            const tg = x.createLinearGradient(68, 282, -18 * thr, 282);
            tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.28, '#00f3ff'); tg.addColorStop(0.65, '#ff00a0'); tg.addColorStop(1, 'rgba(255,0,160,0)');
            x.fillStyle = tg;
            x.beginPath(); x.moveTo(68, 274); x.lineTo(-24 * thr, 283); x.lineTo(68, 292); x.closePath(); x.fill();
            if (this.envActive > 0) {
                x.strokeStyle = 'rgba(0,243,255,0.45)'; x.lineWidth = 2;
                for (let wi = 0; wi < 10; wi++) {
                    const wy = 32 + wi * 28;
                    const wx = W - ((this.clock * 460 + wi * 88) % (W + 80));
                    x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + 48, wy); x.stroke();
                }
            }

        } else {
            // CLOUD FOUNTAIN (Fountain of Dreams-inspired aurora sky & shimmering waterfall!)
            const fg = x.createLinearGradient(0, 0, 0, H);
            fg.addColorStop(0, '#04021a'); fg.addColorStop(0.5, '#190c3d'); fg.addColorStop(1, '#3b1c6e');
            x.fillStyle = fg; x.fillRect(-12, -12, W + 24, H + 24);
            // Twinkling dream stars
            for (let si = 0; si < 40; si++) {
                const tw = 0.4 + Math.abs(Math.sin(this.clock * 2.2 + si * 1.1)) * 0.6;
                x.fillStyle = si % 3 === 0 ? `rgba(250,204,21,${tw.toFixed(2)})` : `rgba(224,242,254,${tw.toFixed(2)})`;
                x.beginPath(); x.arc((si * 97) % W, (si * 43) % 165, si % 5 === 0 ? 2.1 : 1.3, 0, Math.PI * 2); x.fill();
            }
            // Flowing neon aurora ribbons
            [['rgba(192,132,252,0.22)', 52], ['rgba(56,189,248,0.18)', 76], ['rgba(250,204,21,0.12)', 98]].forEach(([col, ay], ai) => {
                x.strokeStyle = col; x.lineWidth = 14; x.lineCap = 'round';
                x.beginPath();
                for (let ax = -20; ax <= W + 20; ax += 30) {
                    const y = ay + Math.sin(this.clock * 0.9 + ax * 0.012 + ai) * 18;
                    if (ax === -20) x.moveTo(ax, y); else x.lineTo(ax, y);
                }
                x.stroke();
            });
            // Glowing central fountain waterfall & shimmer mist
            const wf = x.createLinearGradient(W / 2 - 48, 140, W / 2 + 48, 140);
            wf.addColorStop(0, 'rgba(192,132,252,0)'); wf.addColorStop(0.5, 'rgba(167,243,208,0.42)'); wf.addColorStop(1, 'rgba(192,132,252,0)');
            x.fillStyle = wf; x.fillRect(W / 2 - 48, 150, 96, 134);
            x.strokeStyle = 'rgba(255,255,255,0.42)'; x.lineWidth = 1.6;
            for (let drop = 0; drop < 8; drop++) {
                const dx = W / 2 - 28 + drop * 8;
                const dy = 152 + ((this.clock * 120 + drop * 29) % 126);
                x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx, dy + 12); x.stroke();
            }
            // Crescent moon basin reflection behind main deck
            const mr = 16 + Math.sin(this.clock * 3.5) * 6;
            x.strokeStyle = 'rgba(250,204,21,0.45)'; x.lineWidth = 1.8;
            x.beginPath(); x.ellipse(W / 2, 282, mr * 3.2, 6, 0, 0, Math.PI * 2); x.stroke();
        }

        // Stage platforms with beveled chrome top rail & energy trim
        st.plats.forEach(pl => {
            const pCol = pl.solid ? st.edge : st.platEdge;
            if (pl.solid) {
                const dg = x.createLinearGradient(0, pl.y, 0, pl.y + pl.h);
                dg.addColorStop(0, '#131d36'); dg.addColorStop(1, '#060a16');
                x.fillStyle = dg; x.fillRect(pl.x, pl.y, pl.w, pl.h);
                x.fillStyle = '#0f172a'; x.beginPath();
                x.moveTo(pl.x + 14, pl.y + pl.h); x.lineTo(pl.x + pl.w - 14, pl.y + pl.h); x.lineTo(pl.x + pl.w / 2, pl.y + 42);
                x.closePath(); x.fill();
                x.strokeStyle = pCol; x.globalAlpha = 0.30; x.lineWidth = 1.4; x.stroke(); x.globalAlpha = 1;
                x.fillStyle = pCol; x.globalAlpha = 0.65;
                for (let rx = pl.x + 18; rx < pl.x + pl.w - 18; rx += 32) x.fillRect(rx, pl.y + 6, 6, 3);
                x.globalAlpha = 1;
            } else {
                x.fillStyle = 'rgba(15, 23, 42, 0.88)'; x.fillRect(pl.x, pl.y, pl.w, pl.h);
            }
            x.strokeStyle = pCol; x.lineWidth = 2.4; x.strokeRect(pl.x, pl.y, pl.w, pl.h);
            x.fillStyle = 'rgba(255,255,255,0.45)';
            x.fillRect(pl.x + 2, pl.y + 1, Math.max(0, pl.w - 4), 1.6);
        });

        // Stage-specific hazard & moving platform overlays (matched 1:1 to stepFighter collision!)
        if (st.id === 'crt') {
            const mpX = this.movPlatX - 38;
            x.fillStyle = 'rgba(0,243,255,0.28)'; x.fillRect(mpX, 140, 76, 8);
            x.strokeStyle = '#00f3ff'; x.lineWidth = 1.8; x.strokeRect(mpX, 140, 76, 8);
            x.fillStyle = '#e0f2fe'; x.fillRect(mpX + 6, 141.5, 64, 1.5);
        } else if (st.id === 'fd') {
            const ventX = W / 2 - 70;
            x.fillStyle = this.envActive > 0 ? 'rgba(57,255,20,0.48)' : 'rgba(15,50,40,0.72)';
            x.fillRect(ventX, floorY - 4, 140, 5);
            if (this.envActive > 0) {
                for (let ui = 0; ui < 8; ui++) {
                    const ux = ventX + 10 + ui * 17, uy = floorY - 6 - (((this.clock * 165) + ui * 34) % 165);
                    x.strokeStyle = ui % 2 === 0 ? '#00f3ff' : '#facc15'; x.lineWidth = 2.2; x.globalAlpha = 0.68;
                    x.beginPath(); x.moveTo(ux, uy); x.lineTo(ux, uy - 22); x.stroke();
                }
                x.globalAlpha = 1;
            }
        } else if (st.id === 'sky') {
            const dxp = this.movPlatX - 38;
            x.fillStyle = 'rgba(250,204,21,0.28)'; x.fillRect(dxp, 118, 76, 8);
            x.strokeStyle = '#facc15'; x.lineWidth = 1.8; x.strokeRect(dxp, 118, 76, 8);
            x.fillStyle = '#fef08a'; x.fillRect(dxp + 6, 119.5, 64, 1.5);
        } else if (st.id === 'vault' && this.envActive > 0) {
            const firing = this.envActive < 1.35;
            if (firing) {
                x.strokeStyle = 'rgba(255,42,85,0.32)'; x.lineWidth = 14;
                x.beginPath(); x.moveTo(0, this.vaultLaserY); x.lineTo(W, this.vaultLaserY); x.stroke();
            }
            x.strokeStyle = firing ? '#ffffff' : 'rgba(250,204,21,0.78)';
            x.lineWidth = firing ? 3.5 : 2;
            x.setLineDash(firing ? [] : [10, 7]);
            x.beginPath(); x.moveTo(0, this.vaultLaserY); x.lineTo(W, this.vaultLaserY); x.stroke();
            x.setLineDash([]);
        } else if (st.id === 'dream') {
            // Twin independently rising/sinking floating platforms!
            [[118, this.dreamLY], [386, this.dreamRY]].forEach(([dx, dy]) => {
                x.strokeStyle = 'rgba(192,132,252,0.24)'; x.lineWidth = 2;
                x.beginPath(); x.moveTo(dx + 48, dy + 9); x.lineTo(dx + 48, floorY); x.stroke();
                x.fillStyle = 'rgba(24,14,52,0.92)'; x.fillRect(dx, dy, 96, 9);
                x.strokeStyle = '#facc15'; x.lineWidth = 2; x.strokeRect(dx, dy, 96, 9);
                x.fillStyle = '#c084fc'; x.fillRect(dx + 6, dy + 2, 84, 2);
            });
        }

        // Cyber weapon items (custom high-detail vector sprites + ground pedestal glow)
        this.items.forEach(it => {
            const bob = Math.sin(this.clock * 5.2 + it.x * 0.1) * 2.8;
            const iy = it.y + bob;
            const pulse = 1 + Math.sin(this.clock * 7.5) * 0.12;
            x.save();
            // Ground pedestal shadow & light cone
            x.fillStyle = it.col; x.globalAlpha = 0.24;
            x.beginPath(); x.ellipse(it.x, it.landY + 10, 14, 3.6, 0, 0, Math.PI * 2); x.fill();
            // Rotating halo ring
            x.strokeStyle = it.col; x.lineWidth = 1.8; x.globalAlpha = 0.72;
            x.beginPath(); x.arc(it.x, iy, 14.5 * pulse, 0, Math.PI * 2); x.stroke();
            // Crisp dark capsule backing
            x.globalAlpha = 1;
            const cg = x.createRadialGradient(it.x - 3, iy - 3, 2, it.x, iy, 13);
            cg.addColorStop(0, 'rgba(30,41,59,0.92)');
            cg.addColorStop(1, 'rgba(6,10,24,0.95)');
            x.fillStyle = cg;
            x.beginPath(); x.arc(it.x, iy, 12.6, 0, Math.PI * 2); x.fill();
            x.strokeStyle = 'rgba(255,255,255,0.42)'; x.lineWidth = 0.9; x.stroke();
            x.save();
            x.translate(it.x, iy);
            x.scale(0.86, 0.86);
            this.drawDetailedItem(x, it.kind, it.col, this.clock, false);
            x.restore();
            x.restore();
        });

        // Rare OVERCLOCK CORE with vertical light beam & rainbow pulse
        this.coreItems.forEach(co => {
            const beam = x.createLinearGradient(co.x - 16, 0, co.x + 16, 0);
            beam.addColorStop(0, 'rgba(250,204,21,0)');
            beam.addColorStop(0.5, 'rgba(250,204,21,0.28)');
            beam.addColorStop(1, 'rgba(250,204,21,0)');
            x.fillStyle = beam; x.fillRect(co.x - 16, 0, 32, H);
            const hue = (this.clock * 180) % 360;
            const pulse = 1 + Math.sin(this.clock * 14) * 0.22;
            x.strokeStyle = `hsl(${hue}, 95%, 65%)`; x.lineWidth = 3;
            x.beginPath(); x.arc(co.x, co.y, 14 * pulse, 0, Math.PI * 2); x.stroke();
            x.fillStyle = '#facc15'; x.beginPath(); x.arc(co.x, co.y, 9, 0, Math.PI * 2); x.fill();
            x.fillStyle = '#0f172a'; x.font = 'bold 11px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.fillText('⚡', co.x, co.y + 1);
        });

        // Smash Orbs & Projectiles
        this.orbs.forEach(o => {
            x.fillStyle = '#facc15'; x.beginPath(); x.arc(o.x, o.y, 10, 0, Math.PI * 2); x.fill();
            x.strokeStyle = '#ffffff'; x.lineWidth = 2;
            x.beginPath(); x.moveTo(o.x - 10, o.y); x.lineTo(o.x + 10, o.y); x.moveTo(o.x, o.y - 10); x.lineTo(o.x, o.y + 10); x.stroke();
        });
        this.projs.forEach(pr => {
            x.save();
            x.translate(pr.x, pr.y);
            if (pr.isBoomerang || pr.isSpin) x.rotate(this.clock * 22);
            if (pr.isLaser) {
                x.fillStyle = pr.col; x.fillRect(-10, -2.5, 20, 5);
                x.fillStyle = '#ffffff'; x.fillRect(-6, -1, 12, 2);
            } else if (pr.isBoomerang) {
                x.strokeStyle = pr.col; x.lineWidth = 4;
                x.beginPath(); x.moveTo(-5, -7); x.lineTo(5, 0); x.lineTo(-5, 7); x.stroke();
            } else if (pr.isSpin) {
                x.strokeStyle = pr.col; x.lineWidth = 2.5;
                for (let b = 0; b < 4; b++) {
                    const a = (b / 4) * Math.PI * 2;
                    x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); x.stroke();
                }
            } else {
                x.fillStyle = pr.col; x.beginPath(); x.arc(0, 0, pr.r, 0, Math.PI * 2); x.fill();
                x.strokeStyle = '#ffffff'; x.lineWidth = 1.5; x.stroke();
            }
            x.restore();
        });

        if (this.p1) this.drawFighter(this.p1);
        if (this.cpu) this.drawFighter(this.cpu);

        // Expanding rings & sparks
        this.rings.forEach(rg => {
            x.save(); x.globalAlpha = Math.max(0, rg.life * 2.4);
            x.strokeStyle = rg.col; x.lineWidth = 3;
            x.beginPath(); x.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); x.stroke();
            x.restore();
        });
        this.fx.forEach(p => {
            x.fillStyle = p.col; x.globalAlpha = Math.max(0, p.life * 2.2);
            x.fillRect(p.x - 3, p.y - 3, 6, 6);
        });
        x.globalAlpha = 1;

        // 10 Supercharged Animated Overclock Ultimate VFX Animations
        if (this.ultVfxTimer > 0 && this.ultVfxType) {
            const p = Math.max(0, Math.min(1, 1 - (this.ultVfxTimer / 1.35)));
            const alpha = Math.max(0, Math.min(1, this.ultVfxTimer * 1.45));
            const ux = this.ultVfxX, uy = this.ultVfxY, uf = this.ultVfxFace;
            const ultCol = this.ultVfxCol || '#facc15';
            x.save();
            // Cinematic vignette + anime radiating action speedlines
            const vig = x.createRadialGradient(ux, uy, 45, W / 2, H / 2, W * 0.65);
            vig.addColorStop(0, 'rgba(0,0,0,0)');
            vig.addColorStop(1, 'rgba(2,6,23,0.58)');
            x.globalAlpha = alpha * 0.9;
            x.fillStyle = vig; x.fillRect(0, 0, W, H);
            x.strokeStyle = ultCol; x.globalAlpha = alpha * 0.34; x.lineWidth = 1.6;
            for (let sl = 0; sl < 22; sl++) {
                const sa = (sl / 22) * Math.PI * 2 + p * 0.4;
                const r0 = 135 + ((sl * 29 + p * 180) % 90);
                x.beginPath();
                x.moveTo(W / 2 + Math.cos(sa) * r0, H / 2 + Math.sin(sa) * r0 * 0.62);
                x.lineTo(W / 2 + Math.cos(sa) * (W * 0.7), H / 2 + Math.sin(sa) * (H * 0.75));
                x.stroke();
            }

            x.globalAlpha = alpha;
            if (this.ultVfxType === 'beam') {
                // IGGY-BYTE: Omega Bark Beam (multi-core plasma cannon + 6 shock rings + electric arcs)
                const bw = 28 + Math.sin(p * 26) * 8;
                const beamX = uf > 0 ? ux : 0;
                const bg = x.createLinearGradient(0, uy - bw * 1.6, 0, uy + bw * 1.6);
                bg.addColorStop(0, 'rgba(0,243,255,0)');
                bg.addColorStop(0.28, 'rgba(0,243,255,0.55)');
                bg.addColorStop(0.5, '#ffffff');
                bg.addColorStop(0.72, 'rgba(255,0,160,0.55)');
                bg.addColorStop(1, 'rgba(255,0,160,0)');
                x.fillStyle = bg; x.fillRect(beamX, uy - bw * 1.6, W, bw * 3.2);
                // Muzzle star burst
                x.fillStyle = '#ffffff';
                x.beginPath(); x.arc(ux + uf * 8, uy, 16 + Math.sin(p * 30) * 5, 0, Math.PI * 2); x.fill();
                // Racing sonic rings
                for (let ri = 0; ri < 6; ri++) {
                    const rx = ux + uf * ((p * 620 + ri * 85) % 620);
                    x.strokeStyle = ri % 2 === 0 ? '#ffffff' : '#00f3ff'; x.lineWidth = 3;
                    x.beginPath(); x.ellipse(rx, uy, 9, 26 + ri * 4, 0, 0, Math.PI * 2); x.stroke();
                }
                // Crackling lightning tendrils along beam
                x.strokeStyle = '#facc15'; x.lineWidth = 2;
                x.beginPath();
                x.moveTo(ux, uy);
                for (let lx = 0; lx < 10; lx++) {
                    x.lineTo(ux + uf * lx * 48, uy + Math.sin(p * 42 + lx * 1.9) * 24);
                }
                x.stroke();
            } else if (this.ultVfxType === 'blizzard') {
                // BLIZZARD-BOLT: Glacier Storm (swirling frost vortex + multi-depth crystal shards)
                x.fillStyle = 'rgba(125,211,252,0.22)'; x.fillRect(0, 0, W, H);
                for (let vr = 0; vr < 3; vr++) {
                    x.strokeStyle = vr % 2 === 0 ? '#e0f2fe' : '#38bdf8'; x.lineWidth = 3;
                    x.beginPath(); x.arc(ux, uy, 32 + p * 180 + vr * 26, p * 8 + vr, p * 8 + vr + Math.PI * 1.15); x.stroke();
                }
                for (let si = 0; si < 38; si++) {
                    const sx = (si * 43 + p * 460 * uf) % (W + 60) - 30;
                    const sy = (si * 29 + p * 340) % H;
                    const len = 12 + (si % 3) * 8;
                    x.strokeStyle = si % 3 === 0 ? '#ffffff' : '#7dd3fc'; x.lineWidth = si % 3 === 0 ? 2.6 : 1.6;
                    x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + uf * len, sy + len * 0.9); x.stroke();
                }
                x.fillStyle = 'rgba(224,242,254,0.38)';
                x.fillRect(0, floorY - 14, W, 16);
            } else if (this.ultVfxType === 'tornado') {
                // GEDDY-SPAGHETTI: Pasta Tornado (towering 16-ring golden vortex + ribbons + meatballs)
                for (let ty = 0; ty < 16; ty++) {
                    const wy = floorY + 2 - ty * 17;
                    const rad = 20 + ty * 5.2 + Math.sin(p * 20 + ty) * 7;
                    const sway = Math.sin(p * 14 + ty * 0.5) * 18;
                    x.strokeStyle = ty % 3 === 0 ? '#fef08a' : (ty % 2 === 0 ? '#facc15' : '#fb923c');
                    x.lineWidth = 3.5;
                    x.beginPath(); x.ellipse(ux + sway, wy, rad, 8, 0, 0, Math.PI * 2); x.stroke();
                }
                for (let mb = 0; mb < 8; mb++) {
                    const a = p * 14 + mb * 0.785;
                    const mx = ux + Math.cos(a) * (42 + (mb % 3) * 26);
                    const my = floorY - 25 - (mb * 28) + Math.sin(a) * 14;
                    x.fillStyle = '#991b1b'; x.strokeStyle = '#fde047'; x.lineWidth = 1.2;
                    x.beginPath(); x.arc(mx, my, 7, 0, Math.PI * 2); x.fill(); x.stroke();
                }
            } else if (this.ultVfxType === 'barrage') {
                // HAMSTER-PLUMBER: Pipe Wrench Barrage (9 spinning glowing wrenches w/ impact rings)
                const cols = ['#39ff14', '#facc15', '#00f3ff', '#ff00a0', '#fb923c'];
                for (let wi = 0; wi < 9; wi++) {
                    const wx = 44 + wi * 64;
                    const wy = -30 + p * (H + 90) - wi * 24;
                    const c = cols[wi % cols.length];
                    x.strokeStyle = c; x.globalAlpha = alpha * 0.35; x.lineWidth = 4;
                    x.beginPath(); x.moveTo(wx, Math.max(0, wy - 44)); x.lineTo(wx, wy); x.stroke();
                    x.globalAlpha = alpha;
                    x.save(); x.translate(wx, wy); x.rotate(p * 22 + wi);
                    x.fillStyle = '#e2e8f0'; x.strokeStyle = c; x.lineWidth = 1.8;
                    x.fillRect(-13, -3.8, 26, 7.6); x.strokeRect(-13, -3.8, 26, 7.6);
                    x.fillStyle = c; x.fillRect(8, -8, 7, 16);
                    x.restore();
                    if (wy > floorY - 12 && wy < floorY + 26) {
                        x.strokeStyle = c; x.lineWidth = 2.5;
                        x.beginPath(); x.ellipse(wx, floorY, 22, 6, 0, 0, Math.PI * 2); x.stroke();
                    }
                }
            } else if (this.ultVfxType === 'quake') {
                // BRAM-CORE: Reactor Quake (glowing ground fissure + 9 erupting multi-core plasma pillars)
                x.strokeStyle = '#facc15'; x.lineWidth = 4;
                x.beginPath(); x.moveTo(Math.max(20, ux - 220 * p), floorY); x.lineTo(Math.min(W - 20, ux + 220 * p), floorY); x.stroke();
                for (let qi = -4; qi <= 4; qi++) {
                    const qx = ux + qi * 52;
                    const delay = Math.abs(qi) * 0.08;
                    const qp = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
                    const qh = Math.max(0, (1 - Math.abs(qi) * 0.12) * (195 + Math.sin(p * 24 + qi) * 26) * Math.sin(qp * Math.PI));
                    if (qh > 4) {
                        const pg = x.createLinearGradient(qx, floorY - qh, qx, floorY);
                        pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.35, qi % 2 === 0 ? '#f59e0b' : '#39ff14'); pg.addColorStop(1, 'rgba(245,158,11,0.18)');
                        x.fillStyle = pg; x.fillRect(qx - 13, floorY - qh, 26, qh);
                        x.strokeStyle = '#fef08a'; x.lineWidth = 1.6; x.strokeRect(qx - 13, floorY - qh, 26, qh);
                    }
                }
            } else if (this.ultVfxType === 'nova') {
                // SPIKE-NODE: Quill Nova (dual counter-rotating starburst waves of tapered needle quills)
                const coreR = 24 + Math.sin(p * Math.PI) * 52;
                const ng = x.createRadialGradient(ux, uy, 4, ux, uy, coreR);
                ng.addColorStop(0, '#ffffff'); ng.addColorStop(0.5, '#c084fc'); ng.addColorStop(1, 'rgba(57,255,20,0)');
                x.fillStyle = ng; x.beginPath(); x.arc(ux, uy, coreR, 0, Math.PI * 2); x.fill();
                for (let wave = 0; wave < 2; wave++) {
                    const count = 16;
                    for (let ni = 0; ni < count; ni++) {
                        const a = (ni / count) * Math.PI * 2 + (wave === 0 ? p * 1.8 : -p * 1.4);
                        const r1 = 18 + p * (wave === 0 ? 190 : 120);
                        const r2 = r1 + 42;
                        x.strokeStyle = wave === 0 ? (ni % 2 === 0 ? '#c084fc' : '#39ff14') : '#ffffff';
                        x.lineWidth = wave === 0 ? 4 : 2.2;
                        x.beginPath(); x.moveTo(ux + Math.cos(a) * r1, uy + Math.sin(a) * r1);
                        x.lineTo(ux + Math.cos(a) * r2, uy + Math.sin(a) * r2); x.stroke();
                    }
                }
            } else if (this.ultVfxType === 'meteor') {
                // NOVA-FOX: Supernova Meteor (blazing comet trail + sky flash + massive impact dome)
                const impactP = Math.min(1, p * 1.45);
                const mx = 75 + impactP * (W * 0.52), my = -30 + impactP * (floorY + 30);
                // Comet ribbon tail
                const tg = x.createLinearGradient(mx - 170, my - 150, mx, my);
                tg.addColorStop(0, 'rgba(244,63,94,0)'); tg.addColorStop(0.55, 'rgba(251,146,60,0.65)'); tg.addColorStop(1, '#fef08a');
                x.strokeStyle = tg; x.lineWidth = 28; x.lineCap = 'round';
                x.beginPath(); x.moveTo(mx - 170, my - 150); x.lineTo(mx, my); x.stroke();
                const mg = x.createRadialGradient(mx, my, 4, mx, my, 52);
                mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.35, '#fde047'); mg.addColorStop(0.68, '#f43f5e'); mg.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = mg; x.beginPath(); x.arc(mx, my, 52, 0, Math.PI * 2); x.fill();
                if (p > 0.62) {
                    const ep = (p - 0.62) / 0.38;
                    const dg = x.createRadialGradient(mx, floorY, 10, mx, floorY, 210 * ep);
                    dg.addColorStop(0, 'rgba(255,255,255,0.85)'); dg.addColorStop(0.45, 'rgba(244,63,94,0.58)'); dg.addColorStop(1, 'rgba(244,63,94,0)');
                    x.fillStyle = dg; x.beginPath(); x.arc(mx, floorY, 210 * ep, Math.PI, Math.PI * 2); x.fill();
                }
            } else if (this.ultVfxType === 'glitch') {
                // GLITCH-PANDA: Kernel Panic (chromatic RGB bands + hex matrix rain + wireframe pulse)
                for (let gi = 0; gi < 11; gi++) {
                    const gy = (gi * 34 + p * 180) % H;
                    const gw = 140 + ((gi * 97) % (W - 140));
                    const gx = (gi % 2 === 0 ? 0 : W - gw);
                    x.fillStyle = gi % 2 === 0 ? 'rgba(0,243,255,0.26)' : 'rgba(255,0,160,0.26)';
                    x.fillRect(gx, gy, gw, 11);
                }
                x.fillStyle = '#34d399'; x.font = 'bold 12px monospace';
                for (let bi = 0; bi < 14; bi++) {
                    const lbl = ['0101', 'ERR!', '0xFF', 'NULL', 'ROOT'][bi % 5];
                    x.fillText(lbl, 22 + bi * 42, (p * 360 + bi * 31) % H);
                }
            } else if (this.ultVfxType === 'dive') {
                // BYTE-OWL: Cyber Talon Dive (triple sweeping golden/cyan arcs + glowing feather burst)
                [[0, '#facc15', 9], [18, '#ffffff', 4], [-18, '#67e8f9', 5]].forEach(([off, col, lw]) => {
                    x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round';
                    x.beginPath();
                    x.moveTo(ux - uf * (175 + off), 6);
                    x.quadraticCurveTo(ux + uf * off, uy, ux + uf * (135 - off), floorY);
                    x.stroke();
                });
                for (let fi = 0; fi < 14; fi++) {
                    const fx = ux + uf * (-120 + fi * 22 + p * 40);
                    const fy = 40 + ((fi * 29 + p * 220) % (floorY - 30));
                    x.fillStyle = fi % 2 === 0 ? '#fde047' : '#67e8f9';
                    x.beginPath(); x.ellipse(fx, fy, 6, 2.2, fi * 0.5 + p * 4, 0, Math.PI * 2); x.fill();
                }
            } else {
                // VOLT-SHARK: Volt Tsunami (colossal curling cyan wave + foam spray + 3 crackling bolts)
                const wx = uf > 0 ? (-90 + p * (W + 180)) : (W + 90 - p * (W + 180));
                const wg = x.createRadialGradient(wx, floorY, 12, wx, floorY, 96);
                wg.addColorStop(0, 'rgba(224,242,254,0.85)'); wg.addColorStop(0.55, 'rgba(14,165,233,0.62)'); wg.addColorStop(1, 'rgba(2,132,199,0)');
                x.fillStyle = wg; x.beginPath(); x.arc(wx, floorY, 96, Math.PI, Math.PI * 2); x.fill();
                x.strokeStyle = '#ffffff'; x.lineWidth = 4;
                x.beginPath(); x.arc(wx, floorY, 82, Math.PI * 1.15, Math.PI * 1.85); x.stroke();
                for (let bi = -1; bi <= 1; bi++) {
                    const bx = wx + bi * 28;
                    x.strokeStyle = '#facc15'; x.lineWidth = 3;
                    x.beginPath();
                    x.moveTo(bx - 12, floorY - 96);
                    x.lineTo(bx + 12, floorY - 62);
                    x.lineTo(bx - 8, floorY - 36);
                    x.lineTo(bx + 14, floorY);
                    x.stroke();
                }
            }
            x.restore();
        }

        // Directional Blast-Zone KO Star Beams!
        if (this.koBeams && this.koBeams.length) {
            this.koBeams.forEach(kb => {
                const kp = Math.max(0, Math.min(1, kb.life / (kb.maxLife || 0.72)));
                const len = 140 + (1 - kp) * 260;
                const spread = 22 + kp * 56;
                x.save();
                x.translate(kb.x, kb.y);
                x.rotate(kb.ang);
                x.globalAlpha = kp;
                const bg = x.createLinearGradient(0, 0, len, 0);
                bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.28, kb.col); bg.addColorStop(0.7, '#ff2a55'); bg.addColorStop(1, 'rgba(255,42,85,0)');
                x.fillStyle = bg;
                x.beginPath(); x.moveTo(0, 0); x.lineTo(len, -spread); x.lineTo(len * 0.88, 0); x.lineTo(len, spread); x.closePath(); x.fill();
                x.fillStyle = '#ffffff';
                x.beginPath(); x.arc(0, 0, 14 * kp, 0, Math.PI * 2); x.fill();
                x.restore();
            });
        }

        // Floating Impact Damage Callouts (+DMG%)
        if (this.dmgPopups && this.dmgPopups.length) {
            this.dmgPopups.forEach(dp => {
                x.save();
                x.globalAlpha = Math.min(1, dp.life * 2.4);
                x.textAlign = 'center';
                x.font = dp.big ? 'bold 13px monospace' : 'bold 10.5px monospace';
                x.lineWidth = 3.5; x.strokeStyle = 'rgba(2,6,23,0.92)';
                x.strokeText(dp.txt, dp.x, dp.y);
                x.fillStyle = dp.col;
                x.fillText(dp.txt, dp.x, dp.y);
                x.restore();
            });
        }

        // Cinematic Ultimate flash & animated slide-in callout banner
        if (this.ultFlash > 0) {
            x.fillStyle = 'rgba(255,255,255,' + Math.min(0.62, this.ultFlash * 1.85).toFixed(2) + ')';
            x.fillRect(0, 0, W, H);
        }
        if (this.ultBannerTimer > 0 && this.ultBanner) {
            const slide = Math.min(1, (1.95 - this.ultBannerTimer) * 6.5);
            const bx = (1 - slide) * -W * 0.45;
            x.save();
            x.translate(bx, 0);
            x.globalAlpha = Math.min(1, this.ultBannerTimer * 2.1);
            x.fillStyle = 'rgba(4,8,24,0.92)';
            x.fillRect(0, 34, W, 30);
            x.strokeStyle = this.ultBannerCol; x.lineWidth = 2.5;
            x.beginPath(); x.moveTo(0, 34); x.lineTo(W, 34); x.moveTo(0, 64); x.lineTo(W, 64); x.stroke();
            x.fillStyle = '#fef08a'; x.font = 'bold 14px monospace'; x.textAlign = 'center';
            x.fillText('⚡ ' + this.ultBanner, W / 2, 54);
            x.restore();
        }

        // Framed Arcade Pause or Victory Splash Card
        if (this.paused || this.winner) {
            x.fillStyle = 'rgba(3, 6, 18, 0.72)'; x.fillRect(0, 0, W, H);
            const cardCol = this.paused ? '#facc15' : (this.winner === 'P1' ? '#39ff14' : '#ff2a55');
            const cw = 360, ch = 104, cx = (W - cw) / 2, cy = (H - ch) / 2;
            x.fillStyle = 'rgba(8, 13, 28, 0.94)';
            x.beginPath(); x.roundRect(cx, cy, cw, ch, 12); x.fill();
            x.strokeStyle = cardCol; x.lineWidth = 2.8; x.stroke();
            x.textAlign = 'center';
            const headline = this.paused ? 'PAUSED' : (this.winner === 'P1' ? 'GAME! P1 WINS!' : 'GAME! CPU WINS');
            const sub = this.paused
                ? 'PRESS P TO RESUME'
                : (this.winner === 'P1'
                    ? this.p1.spec.icon + ' ' + this.p1.spec.name + '  ·  PRESS R OR REMATCH'
                    : this.cpu.spec.icon + ' ' + this.cpu.spec.name + '  ·  PRESS R OR REMATCH');
            x.fillStyle = cardCol; x.font = 'bold 26px monospace';
            x.fillText(headline, W / 2, cy + 44);
            x.fillStyle = '#e0f2fe'; x.font = 'bold 11px monospace';
            x.fillText(sub, W / 2, cy + 78);
        }
        x.restore();
    },

    bindKeys() {
        if (!this.keybinds) this.loadKeybinds();
        if (this.keyDownFn) return;
        this.keyDownFn = (e) => {
            const w = document.getElementById(this.id);
            if (!w || w.classList.contains('hidden')) return;
            const k = e.key.toLowerCase();
            // Handle click-to-rebind capture cleanly
            if (this.listeningAction) {
                e.preventDefault();
                e.stopPropagation();
                if (k === 'escape') {
                    this.listeningAction = null;
                    this.syncKeybindUI();
                    this.say('Rebind cancelled.');
                    return;
                }
                const targetAct = this.listeningAction;
                const prevKey = this.keybinds[targetAct];
                // Swap duplicate keys if another action already used this key
                Object.keys(this.keybinds).forEach(otherAct => {
                    if (otherAct !== targetAct && this.keybinds[otherAct] === k) {
                        this.keybinds[otherAct] = prevKey;
                    }
                });
                this.keybinds[targetAct] = k;
                this.listeningAction = null;
                this.saveKeybinds();
                this.syncKeybindUI();
                this.say('Bound ' + targetAct.toUpperCase() + ' to ' + this.formatKey(k) + '!');
                return;
            }
            if (this.matchState === 'title') {
                if (k === 'enter' || k === ' ') {
                    e.preventDefault();
                    this.startMatch();
                }
                return;
            }
            if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
            const kb = this.keybinds;
            if (k === kb.left || k === 'arrowleft') this.keys.left = true;
            if (k === kb.right || k === 'arrowright') this.keys.right = true;
            if (k === kb.drop || k === 'arrowdown') this.keys.down = true;
            if (k === kb.shield || k === 'e') this.keys.shield = true;
            if ((k === kb.jump || k === 'arrowup' || k === ' ') && !e.repeat) this.tryJump(this.p1);
            if ((k === kb.jab || k === 'z') && !e.repeat) this.attack(this.p1, this.cpu, 'jab');
            if ((k === kb.smash || k === 'x') && !e.repeat) this.attack(this.p1, this.cpu, 'smash');
            if ((k === kb.special || k === 'c') && !e.repeat) {
                if (e.shiftKey || (this.p1 && !this.p1.onGround && this.p1.y > (this.VH || 340) - 64)) this.upSpecial(this.p1);
                else this.doSpecial(this.p1, this.cpu);
            }
            if (k === 'shift' && !e.repeat && this.p1 && !this.p1.onGround) this.upSpecial(this.p1);
            if (k === kb.pause && !e.repeat) this.togglePause();
            if (k === kb.rematch && !e.repeat) this.resetMatch(false);
        };
        this.keyUpFn = (e) => {
            const k = e.key.toLowerCase();
            const kb = this.keybinds || this.DEFAULT_KEYS;
            if (k === kb.left || k === 'arrowleft') this.keys.left = false;
            if (k === kb.right || k === 'arrowright') this.keys.right = false;
            if (k === kb.drop || k === 'arrowdown') this.keys.down = false;
            if (k === kb.shield || k === 'e') this.keys.shield = false;
        };
        window.addEventListener('keydown', this.keyDownFn);
        window.addEventListener('keyup', this.keyUpFn);
    },

    open() {
        this.build();
        this.bindKeys();
        host.open(this.id);
        this.lastTs = performance.now();
        if (!this.raf) {
            const loop = (ts) => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) { this.raf = null; return; }
                const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
                this.lastTs = ts;
                this.step(dt);
                this.draw();
                this.raf = requestAnimationFrame(loop);
            };
            this.raf = requestAnimationFrame(loop);
        }
    }
};
window.openSmashGame = function () { CritterSmash.open(); };

/* =====================================================================
   13. FIREWALL TOWER DEFENSE — UNIQUE CINEMA GAMING WALL STRATEGY GAME
   Deploy capped squads of Laser, Frost, Plasma, Tesla, Sniper & EMP units
   (no timer!) to stop escalating waves of Trojans, Worms, Swarms,
   Shielded armor, Bosses & the Zero-Day Mega Boss!
   ===================================================================== */
const TD_COLS = 12, TD_ROWS = 7, TD_CELL = 40;
const TD_PATH = [
    [0,1],[1,1],[2,1],[2,2],[2,3],[2,4],[2,5],
    [3,5],[4,5],[5,5],[5,4],[5,3],[5,2],[5,1],
    [6,1],[7,1],[8,1],[8,2],[8,3],[8,4],[8,5],
    [9,5],[10,5],[10,4],[10,3],[11,3]
];
const TD_DIFFS = {
    easy:   { label: 'EASY',   credits: 210, hp: 15, hpMul: 0.85, spdMul: 0.88, waves: 6, maxUnits: 10, reward: 22, col: '#39ff14' },
    normal: { label: 'NORMAL', credits: 170, hp: 10, hpMul: 1.05, spdMul: 1.00, waves: 7, maxUnits: 9,  reward: 35, col: '#00f3ff' },
    pro:    { label: 'PRO',    credits: 145, hp: 7,  hpMul: 1.32, spdMul: 1.15, waves: 8, maxUnits: 8,  reward: 50, col: '#ff00a0' }
};
const TD_TOWERS = {
    laser:  { name: 'LASER',  tag: 'FAST',   icon: '⚡', cost: 40,  cap: 4, range: 102, rate: 0.38, dmg: 16, col: '#00f3ff', splash: 0,  slow: 0,   chain: 0, pierce: false, stun: 0 },
    frost:  { name: 'FROST',  tag: 'SLOW',   icon: '❄',  cost: 55,  cap: 3, range: 94,  rate: 0.85, dmg: 11, col: '#38bdf8', splash: 50, slow: 0.5, chain: 0, pierce: false, stun: 0 },
    plasma: { name: 'PLASMA', tag: 'AOE',    icon: '💥', cost: 90,  cap: 2, range: 120, rate: 1.15, dmg: 48, col: '#ff00a0', splash: 50, slow: 0,   chain: 0, pierce: false, stun: 0 },
    tesla:  { name: 'TESLA',  tag: 'CHAIN',  icon: '🌩', cost: 75,  cap: 2, range: 108, rate: 0.72, dmg: 22, col: '#facc15', splash: 0,  slow: 0,   chain: 3, pierce: false, stun: 0 },
    sniper: { name: 'SNIPER', tag: 'PIERCE', icon: '🎯', cost: 110, cap: 2, range: 215, rate: 1.62, dmg: 84, col: '#fb7185', splash: 0,  slow: 0,   chain: 0, pierce: true,  stun: 0 },
    emp:    { name: 'EMP',    tag: 'STUN',   icon: '🛡', cost: 80,  cap: 2, range: 86,  rate: 2.10, dmg: 14, col: '#a855f7', splash: 86, slow: 0,   chain: 0, pierce: true,  stun: 0.78 }
};

const FirewallTD = {
    id: 'win-cinema-td',
    cv: null, ctx: null, raf: null, lastTs: 0, time: 0,
    diffKey: 'normal', sellMode: false,
    selType: 'laser', credits: 170, hp: 10, maxHp: 10, wave: 0, maxWaves: 7,
    kills: 0, hoverCol: -1, hoverRow: -1,
    towers: [], enemies: [], shots: [], particles: [], popups: [], spawnQ: [], spawnCd: 0,
    won: false, lost: false, hudEl: null, msgEl: null, sellBtn: null, waveBtn: null,
    diff() { return TD_DIFFS[this.diffKey] || TD_DIFFS.normal; },
    isPath(c, r) { return TD_PATH.some(p => p[0] === c && p[1] === r); },
    countType(k) {
        let n = 0;
        for (let i = 0; i < this.towers.length; i++) if (this.towers[i].type === k) n++;
        return n;
    },
    wavePreview(w) {
        if (w > this.maxWaves) return 'FINAL VICTORY';
        if (w === 1) return 'TROJAN';
        if (w === 2) return 'TROJAN + WORM';
        if (w === 3) return 'WORM + SWARM + SHIELD';
        if (w === this.maxWaves) return 'ZERO-DAY MEGA BOSS + ESCORTS!';
        if (w >= 6) return 'MULTI-BOSS + SHIELD + SWARM';
        return 'BOSS + SHIELD + WORM';
    },
    build() {
        const win = makeWindow(this.id, '🛡️', 'FIREWALL_TOWER_DEFENSE.EXE',
                               'top-4 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[560px]');
        // Explicit inline bounds guarantee single-screen no-scroll fit on every monitor (never relies on missing Tailwind width classes)
        win.style.width = 'min(96vw, 590px)';
        win.style.maxHeight = 'calc(100dvh - 48px)';
        win.style.top = '12px';
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'p-2 space-y-1.5 overflow-hidden';

        const hdr = el('div', 'flex flex-wrap items-center justify-between gap-1.5');
        hdr.appendChild(head('🛡️ FIREWALL // CYBER TOWER DEFENSE', 'text-[#00f3ff]'));
        const diffBar = el('div', 'flex items-center gap-1');
        ['easy', 'normal', 'pro'].forEach(k => {
            const db = el('button', 'px-2 py-0.5 rounded border font-pixel text-[7px] transition cursor-pointer bg-[#070f1e]');
            db.textContent = TD_DIFFS[k].label;
            db.setAttribute('data-td-diff', k);
            db.addEventListener('click', () => {
                if (this.diffKey === k) return;
                this.diffKey = k;
                host.sfx('click');
                this.reset();
            });
            diffBar.appendChild(db);
        });
        hdr.appendChild(diffBar);
        b.appendChild(hdr);

        const hud = el('div', 'grid grid-cols-4 gap-1.5');
        this.hudEl = hud;
        b.appendChild(hud);

        const cv = document.createElement('canvas');
        cv.width = TD_COLS * TD_CELL; cv.height = TD_ROWS * TD_CELL;
        cv.className = 'rounded-md border-2 border-[#ff00a0]/85 bg-[#040916] block cursor-crosshair shadow-[0_0_14px_rgba(0,243,255,0.16)]';
        cv.style.cssText = 'width:auto;max-width:100%;height:auto;max-height:calc(100dvh - 280px);aspect-ratio:12/7;margin:0 auto;';
        this.cv = cv; this.ctx = cv.getContext('2d');
        const gridOf = (e) => {
            const r = cv.getBoundingClientRect();
            return {
                c: Math.floor(((e.clientX - r.left) / r.width) * TD_COLS),
                r: Math.floor(((e.clientY - r.top) / r.height) * TD_ROWS)
            };
        };
        cv.addEventListener('mousemove', (e) => {
            const g = gridOf(e);
            this.hoverCol = g.c; this.hoverRow = g.r;
        });
        cv.addEventListener('mouseleave', () => { this.hoverCol = -1; this.hoverRow = -1; });
        cv.addEventListener('click', (e) => {
            const g = gridOf(e);
            if (this.sellMode) this.sellTower(g.c, g.r);
            else this.placeTower(g.c, g.r);
        });
        cv.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const g = gridOf(e);
            this.sellTower(g.c, g.r);
        });
        b.appendChild(cv);

        // Compact 3-column arsenal grid with live per-unit caps!
        const towerGrid = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-1.5');
        Object.keys(TD_TOWERS).forEach((k) => {
            const sp = TD_TOWERS[k];
            const bt = el('button', 'flex flex-col items-start rounded border bg-[#071022] px-2 py-1 font-pixel text-[6.8px] leading-tight cursor-pointer transition');
            bt.setAttribute('data-td-t', k);
            bt.addEventListener('click', () => {
                this.sellMode = false;
                this.selType = k;
                host.sfx('click');
                this.syncSel();
            });
            towerGrid.appendChild(bt);
        });
        b.appendChild(towerGrid);

        const actBar = el('div', 'flex flex-wrap gap-1.5 items-center justify-between');
        const leftActs = el('div', 'flex flex-wrap gap-1.5 items-center');
        const waveBtn = btn('▶ SEND WAVE', 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black text-[7.5px] py-1 px-2');
        waveBtn.addEventListener('click', () => this.startWave());
        this.waveBtn = waveBtn;
        const sellBtn = btn('💰 SELL (75%)', 'border-[#fb923c] text-[#fb923c] hover:bg-[#fb923c] hover:text-black text-[7.5px] py-1 px-2');
        sellBtn.addEventListener('click', () => {
            this.sellMode = !this.sellMode;
            host.sfx('click');
            this.syncSel();
            this.say(this.sellMode ? 'SELL MODE: click any placed unit (or right-click anytime) for 75% refund!' : 'Build mode active.');
        });
        this.sellBtn = sellBtn;
        leftActs.appendChild(waveBtn); leftActs.appendChild(sellBtn);
        const rightActs = el('div', 'flex flex-wrap gap-1.5 items-center');
        const rstBtn = btn('↻ RESET', 'border-[#facc15] text-[#facc15] hover:bg-[#facc15] hover:text-black text-[7.5px] py-1 px-2');
        rstBtn.addEventListener('click', () => { host.sfx('click'); this.reset(); });
        const chBtn = btn('📺 CHANNELS', 'border-[#a855f7] text-[#a855f7] hover:bg-[#a855f7] hover:text-black text-[7.5px] py-1 px-2');
        chBtn.addEventListener('click', () => { if (window.openCinemaWall) window.openCinemaWall(); });
        rightActs.appendChild(rstBtn); rightActs.appendChild(chBtn);
        actBar.appendChild(leftActs); actBar.appendChild(rightActs);
        b.appendChild(actBar);

        const msg = el('p', 'font-pixel text-[7px] text-[#39ff14] bg-[#06101e] border border-[#1e293b] rounded px-2 py-1',
                       'Deploy units (limits per type & squad), right-click to sell, then hit SEND WAVE!');
        this.msgEl = msg;
        b.appendChild(msg);

        this.reset();
        return win;
    },
    say(t) { if (this.msgEl) this.msgEl.textContent = t; },
    syncControls() {
        document.querySelectorAll('[data-td-diff]').forEach(elBtn => {
            const k = elBtn.getAttribute('data-td-diff');
            const d = TD_DIFFS[k];
            const on = k === this.diffKey;
            elBtn.style.borderColor = on ? d.col : '#334155';
            elBtn.style.color = on ? '#040916' : '#94a3b8';
            elBtn.style.background = on ? d.col : '#070f1e';
            elBtn.style.boxShadow = on ? '0 0 8px ' + d.col + '66' : '';
        });
    },
    syncSel() {
        const deckFull = this.towers.length >= this.diff().maxUnits;
        document.querySelectorAll('[data-td-t]').forEach(bt => {
            const k = bt.getAttribute('data-td-t');
            const sp = TD_TOWERS[k];
            const used = this.countType(k);
            const atCap = used >= sp.cap;
            const on = !this.sellMode && k === this.selType;
            bt.textContent = sp.icon + ' ' + sp.name + ' $' + sp.cost + '\n[' + sp.tag + ']  ' + used + '/' + sp.cap;
            bt.style.whiteSpace = 'pre-line';
            bt.style.opacity = (atCap || deckFull) && !on ? '0.48' : '1';
            bt.style.borderColor = on ? sp.col : (atCap ? '#475569' : '#1e293b');
            bt.style.color = on ? sp.col : (atCap ? '#64748b' : '#cbd5e1');
            bt.style.background = on ? 'rgba(15,23,42,0.95)' : '#071022';
            bt.style.boxShadow = on ? '0 0 8px ' + sp.col + '44' : '';
        });
        if (this.sellBtn) {
            this.sellBtn.style.background = this.sellMode ? '#fb923c' : '';
            this.sellBtn.style.color = this.sellMode ? '#040916' : '';
        }
    },
    reset() {
        const d = this.diff();
        this.credits = d.credits;
        this.maxHp = d.hp;
        this.hp = d.hp;
        this.maxWaves = d.waves;
        this.wave = 0;
        this._clearedWave = 0;
        this.kills = 0;
        this.sellMode = false;
        this.towers = []; this.enemies = []; this.shots = []; this.particles = []; this.popups = []; this.spawnQ = [];
        this.won = false; this.lost = false;
        this.syncControls(); this.syncSel(); this.updateHud();
        this.say(d.label + ' — ' + d.waves + ' waves | Limit: ' + d.maxUnits + ' units max. Next: ' + this.wavePreview(1));
    },
    updateHud() {
        if (!this.hudEl) return;
        const d = this.diff();
        const hpPct = Math.max(0, Math.min(100, Math.round((this.hp / this.maxHp) * 100)));
        const hpCol = hpPct > 60 ? '#39ff14' : (hpPct > 30 ? '#facc15' : '#ff3b5c');
        const hpCls = hpPct > 60 ? 'cc-ok' : (hpPct > 30 ? 'cc-warn' : 'cc-bad');
        const capFull = this.towers.length >= d.maxUnits;
        this.hudEl.innerHTML =
            '<div class="bg-[#071022] border border-[#00f3ff]/45 rounded px-2 py-1">' +
                '<div class="font-pixel text-[6px] text-[#64748b]">WAVE</div>' +
                '<div class="font-pixel text-[8.5px] text-[#00f3ff] mt-0.5">' + this.wave + '/' + this.maxWaves + '</div>' +
            '</div>' +
            '<div class="bg-[#071022] border border-[#39ff14]/45 rounded px-2 py-1">' +
                '<div class="flex justify-between items-center font-pixel text-[6px] text-[#64748b]"><span>CORE HP</span><span class="' + hpCls + '">' + this.hp + '/' + this.maxHp + '</span></div>' +
                '<div class="w-full h-1.5 bg-[#0f172a] rounded overflow-hidden mt-1 border border-[#1e293b]"><div class="h-full" data-hp-bar></div></div>' +
            '</div>' +
            '<div class="bg-[#071022] border border-[#facc15]/45 rounded px-2 py-1">' +
                '<div class="font-pixel text-[6px] text-[#64748b]">CREDITS</div>' +
                '<div class="font-pixel text-[8.5px] text-[#facc15] mt-0.5">$' + this.credits + '</div>' +
            '</div>' +
            '<div class="bg-[#071022] border border-[#ff00a0]/45 rounded px-2 py-1">' +
                '<div class="font-pixel text-[6px] text-[#64748b]">SQUAD / KO</div>' +
                '<div class="font-pixel text-[8.5px] mt-0.5 ' + (capFull ? 'cc-warn' : 'cc-pink') + '">' + this.towers.length + '/' + d.maxUnits + ' · ' + this.kills + '</div>' +
            '</div>';
        const hpBar = this.hudEl.querySelector('[data-hp-bar]');
        if (hpBar) { hpBar.style.width = hpPct + '%'; hpBar.style.backgroundColor = hpCol; }
    },
    spawnBurst(px, py, col, count) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 26 + Math.random() * 82;
            this.particles.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, life: 0.25 + Math.random() * 0.22, max: 0.47, r: 1.4 + Math.random() * 2.1 });
        }
        if (this.particles.length > 130) this.particles.splice(0, this.particles.length - 130);
    },
    addPopup(px, py, txt, col) {
        this.popups.push({ x: px, y: py, txt, col, life: 0.9, max: 0.9 });
    },
    sellTower(c, r) {
        const idx = this.towers.findIndex(t => t.c === c && t.r === r);
        if (idx < 0) return;
        const tw = this.towers.splice(idx, 1)[0];
        const refund = Math.round(tw.spec.cost * 0.75);
        this.credits += refund;
        this.spawnBurst(tw.x, tw.y, '#facc15', 8);
        this.addPopup(tw.x, tw.y - 8, '+$' + refund, '#facc15');
        this.say('Sold ' + tw.spec.name + ' for $' + refund + ' — slot freed!');
        host.sfx('click');
        this.syncSel(); this.updateHud();
    },
    placeTower(c, r) {
        if (this.lost || this.won) return;
        if (c < 0 || r < 0 || c >= TD_COLS || r >= TD_ROWS || this.isPath(c, r)) {
            this.say('Cannot build on the active fiber bus — choose an open tile beside it!');
            host.sfx('glitch'); return;
        }
        if (this.towers.some(t => t.c === c && t.r === r)) return;
        const d = this.diff();
        if (this.towers.length >= d.maxUnits) {
            this.say('Squad limit reached (' + d.maxUnits + '/' + d.maxUnits + ') — SELL a unit to reposition!');
            host.sfx('glitch'); return;
        }
        const spec = TD_TOWERS[this.selType];
        const used = this.countType(this.selType);
        if (used >= spec.cap) {
            this.say(spec.name + ' cap reached (' + used + '/' + spec.cap + ') — pick another defense type!');
            host.sfx('glitch'); return;
        }
        if (this.credits < spec.cost) {
            this.say('Need $' + spec.cost + ' for ' + spec.name + ' (defeat packets or SELL to earn $!)');
            host.sfx('glitch'); return;
        }
        this.credits -= spec.cost;
        const tx = (c + 0.5) * TD_CELL, ty = (r + 0.5) * TD_CELL;
        this.towers.push({ c, r, x: tx, y: ty, type: this.selType, spec, cd: 0, aim: -Math.PI / 2, kick: 0 });
        this.spawnBurst(tx, ty, spec.col, 9);
        this.addPopup(tx, ty - 10, '-$' + spec.cost, spec.col);
        host.sfx('click');
        this.syncSel(); this.updateHud();
    },
    startWave() {
        if (this.lost || this.won) { this.reset(); return; }
        if (this.spawnQ.length || this.enemies.length) {
            this.say('Current wave is still active!'); return;
        }
        if (this.wave >= this.maxWaves) return;
        const d = this.diff();
        this.wave++;
        const w = this.wave;
        const scaleHp = d.hpMul * (1 + (w - 1) * 0.25 + (w - 1) * (w - 1) * 0.048);
        const scaleSpd = d.spdMul * (1 + (w - 1) * 0.048);
        const mk = (kind) => {
            if (kind === 'ZERODAY') return { kind, hp: Math.round(440 * scaleHp), spd: 32 * scaleSpd, bounty: 110, shield: true, col: '#d946ef', gap: 0.72, dmg: 5 };
            if (kind === 'BOSS')    return { kind, hp: Math.round(215 * scaleHp), spd: 35 * scaleSpd, bounty: 58,  shield: w >= 5, col: '#ff0055', gap: 0.78, dmg: 3 };
            if (kind === 'SHIELD')  return { kind, hp: Math.round(96  * scaleHp), spd: 46 * scaleSpd, bounty: 28,  shield: true, col: '#06b6d4', gap: 0.66, dmg: 2 };
            if (kind === 'SWARM')   return { kind, hp: Math.round(24  * scaleHp), spd: 76 * scaleSpd, bounty: 9,   shield: false, col: '#a3e635', gap: 0.28, dmg: 1 };
            if (kind === 'WORM')    return { kind, hp: Math.round(36  * scaleHp), spd: 86 * scaleSpd, bounty: 19,  shield: false, col: '#facc15', gap: 0.45, dmg: 1 };
            return { kind: 'TROJAN', hp: Math.round(54 * scaleHp), spd: 52 * scaleSpd, bounty: 14, shield: false, col: '#fb923c', gap: 0.56, dmg: 1 };
        };
        const count = 6 + w * 3 + (this.diffKey === 'pro' ? 2 : 0);
        for (let i = 0; i < count; i++) {
            if (w >= 3 && i % 5 === 2) { this.spawnQ.push(mk('SHIELD')); continue; }
            if (w >= 3 && i % 4 === 3) { this.spawnQ.push(mk('SWARM')); this.spawnQ.push(mk('SWARM')); continue; }
            if (w >= 2 && i % 3 === 1) { this.spawnQ.push(mk('WORM')); continue; }
            this.spawnQ.push(mk('TROJAN'));
        }
        if (w >= 4 && w < this.maxWaves) {
            this.spawnQ.push(mk('BOSS'));
            if (w >= 6) this.spawnQ.splice(Math.floor(this.spawnQ.length * 0.5), 0, mk('BOSS'));
        }
        if (w === this.maxWaves) {
            this.spawnQ.splice(Math.floor(this.spawnQ.length * 0.45), 0, mk('BOSS'));
            this.spawnQ.push(mk('BOSS'));
            this.spawnQ.push(mk('ZERODAY'));
        }
        this.spawnCd = 0.16;
        this.say('🚨 WAVE ' + w + '/' + this.maxWaves + ' — ' + this.spawnQ.length + ' threats: ' + this.wavePreview(w));
        host.sfx('powerup');
        this.updateHud();
    },
    applyDamage(e, rawDmg, pierce, stripShield) {
        if (stripShield && e.shield) {
            e.shield = false;
            this.addPopup(e.x, e.y - 16, 'SHIELD OFF!', '#38bdf8');
        }
        const dmg = (e.shield && !pierce) ? rawDmg * 0.5 : rawDmg;
        e.hp -= dmg;
        e.hitT = 0.10;
    },
    step(dt) {
        this.time += dt;
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.93; p.vy *= 0.93;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.popups.length - 1; i >= 0; i--) {
            const f = this.popups[i];
            f.life -= dt; f.y -= 24 * dt;
            if (f.life <= 0) this.popups.splice(i, 1);
        }
        if (this.lost || this.won) return;

        // Spawn wave packets with per-type cadence
        if (this.spawnQ.length) {
            this.spawnCd -= dt;
            if (this.spawnCd <= 0) {
                const q = this.spawnQ.shift();
                this.enemies.push({
                    ...q, maxHp: q.hp, seg: 0, hitT: 0, slowT: 0, stunT: 0,
                    x: (TD_PATH[0][0] + 0.5) * TD_CELL, y: (TD_PATH[0][1] + 0.5) * TD_CELL
                });
                this.spawnCd = Math.max(0.22, (q.gap || 0.55) * (this.diffKey === 'pro' ? 0.85 : 1));
            }
        }
        // Move enemies along path
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            e.slowT = Math.max(0, e.slowT - dt);
            e.stunT = Math.max(0, e.stunT - dt);
            e.hitT = Math.max(0, e.hitT - dt);
            if (e.stunT > 0) continue; // EMP freeze!
            const spd = e.spd * (e.slowT > 0 ? 0.5 : 1);
            const nxt = TD_PATH[e.seg + 1];
            if (!nxt) {
                const dmg = e.dmg || 1;
                this.hp = Math.max(0, this.hp - dmg);
                this.spawnBurst(e.x, e.y, '#ff0055', 14);
                this.addPopup(e.x - 16, e.y - 12, '-' + dmg + ' HP', '#ff3b5c');
                this.enemies.splice(i, 1);
                host.sfx('glitch');
                if (this.hp <= 0) {
                    this.lost = true;
                    this.say('💀 CORE BREACHED on Wave ' + this.wave + '! Click RESET to rebuild.');
                }
                this.updateHud(); continue;
            }
            const tx = (nxt[0] + 0.5) * TD_CELL, ty = (nxt[1] + 0.5) * TD_CELL;
            const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
            if (d <= spd * dt) { e.x = tx; e.y = ty; e.seg++; }
            else { e.x += (dx / d) * spd * dt; e.y += (dy / d) * spd * dt; }
        }
        // Diverse defense targeting & firing
        this.towers.forEach(tw => {
            tw.cd = Math.max(0, tw.cd - dt);
            tw.kick = Math.max(0, tw.kick - dt * 10);
            if (tw.type === 'frost' || tw.type === 'emp') tw.aim += dt * (tw.type === 'emp' ? 2.2 : 1.4);
            let best = null;
            for (const e of this.enemies) {
                if (Math.hypot(e.x - tw.x, e.y - tw.y) <= tw.spec.range) {
                    if (tw.type === 'sniper') {
                        if (!best || e.hp > best.hp) best = e; // snipes highest HP!
                    } else {
                        if (!best || e.seg > best.seg) best = e;
                    }
                }
            }
            if (best && tw.type !== 'frost' && tw.type !== 'emp') {
                tw.aim = Math.atan2(best.y - tw.y, best.x - tw.x);
            }
            if (best && tw.cd <= 0) {
                tw.cd = tw.spec.rate;
                tw.kick = 1;
                const sp = tw.spec;
                if (tw.type === 'emp') {
                    // Radial EMP shockwave stuns & strips armor in range!
                    this.shots.push({ kind: 'emp', x1: tw.x, y1: tw.y, x2: tw.x, y2: tw.y, col: sp.col, splash: sp.range, life: 0.34, max: 0.34 });
                    this.enemies.forEach(e => {
                        if (Math.hypot(e.x - tw.x, e.y - tw.y) <= sp.range) {
                            this.applyDamage(e, sp.dmg, true, true);
                            e.stunT = Math.max(e.stunT, sp.stun);
                        }
                    });
                } else if (tw.type === 'tesla') {
                    // Chain lightning across up to 3 nearby enemies!
                    const hit = [best];
                    let cur = best;
                    for (let j = 1; j < sp.chain; j++) {
                        let nxtE = null, nxtD = 88;
                        for (const e of this.enemies) {
                            if (hit.includes(e)) continue;
                            const dist = Math.hypot(e.x - cur.x, e.y - cur.y);
                            if (dist < nxtD) { nxtD = dist; nxtE = e; }
                        }
                        if (!nxtE) break;
                        hit.push(nxtE); cur = nxtE;
                    }
                    let px1 = tw.x, py1 = tw.y;
                    hit.forEach(e => {
                        this.shots.push({ kind: 'arc', x1: px1, y1: py1, x2: e.x, y2: e.y, col: sp.col, splash: 0, life: 0.22, max: 0.22 });
                        this.applyDamage(e, sp.dmg, false, false);
                        px1 = e.x; py1 = e.y;
                    });
                } else {
                    this.shots.push({ kind: tw.type, x1: tw.x, y1: tw.y, x2: best.x, y2: best.y, col: sp.col, splash: sp.splash, life: tw.type === 'sniper' ? 0.28 : 0.19, max: tw.type === 'sniper' ? 0.28 : 0.19 });
                    const hitList = sp.splash > 0
                        ? this.enemies.filter(e => Math.hypot(e.x - best.x, e.y - best.y) <= sp.splash)
                        : [best];
                    hitList.forEach(e => {
                        this.applyDamage(e, sp.dmg, sp.pierce, false);
                        if (sp.slow > 0) e.slowT = 2.2;
                    });
                    if (sp.splash > 0) this.spawnBurst(best.x, best.y, sp.col, 6);
                    if (tw.type === 'sniper') this.spawnBurst(best.x, best.y, '#fef08a', 7);
                }
            }
        });
        // Collect defeated enemies
        let changed = false;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (e.hp <= 0) {
                this.credits += e.bounty;
                this.kills++;
                changed = true;
                this.spawnBurst(e.x, e.y, e.col, e.kind === 'ZERODAY' ? 28 : (e.kind === 'BOSS' ? 18 : 9));
                this.addPopup(e.x, e.y - 8, '+$' + e.bounty, '#facc15');
                this.enemies.splice(i, 1);
            }
        }
        if (changed) this.updateHud();
        for (let i = this.shots.length - 1; i >= 0; i--) {
            this.shots[i].life -= dt;
            if (this.shots[i].life <= 0) this.shots.splice(i, 1);
        }
        // Wave cleared / victory check (with wave bonus credits!)
        if (this.wave > 0 && !this.spawnQ.length && !this.enemies.length && !this.won) {
            if (!this._clearedWave || this._clearedWave < this.wave) {
                this._clearedWave = this.wave;
                if (this.wave >= this.maxWaves) {
                    this.won = true;
                    const rew = this.diff().reward;
                    if (window.CyberArcade && window.CyberArcade.Reward) window.CyberArcade.Reward.award(rew, 'Firewall Tower Defense');
                    this.say('🏆 ALL ' + this.maxWaves + ' WAVES DEFENDED (' + this.diff().label + ')! +' + rew + ' BITZ!');
                    host.say('Cinema Gaming Wall: cleared Firewall Tower Defense!');
                    host.sfx('powerup');
                } else {
                    const bonus = 24 + this.wave * 7;
                    this.credits += bonus;
                    this.addPopup(TD_COLS * TD_CELL * 0.5, 34, 'WAVE CLEAR +$' + bonus, '#39ff14');
                    this.say('✅ Wave ' + this.wave + ' cleared (+$' + bonus + ')! Next: ' + this.wavePreview(this.wave + 1) + ' — hit SEND WAVE!');
                    host.sfx('powerup');
                    this.updateHud();
                }
            }
        }
    },
    draw() {
        const x = this.ctx, W = this.cv.width, H = this.cv.height, t = this.time;
        x.fillStyle = '#050b18'; x.fillRect(0, 0, W, H);

        // Tactical grid tiles
        for (let r = 0; r < TD_ROWS; r++) {
            for (let c = 0; c < TD_COLS; c++) {
                const path = this.isPath(c, r);
                const px0 = c * TD_CELL, py0 = r * TD_CELL;
                x.fillStyle = path ? '#0e1d3b' : ((c + r) % 2 ? '#061022' : '#071328');
                x.fillRect(px0 + 1, py0 + 1, TD_CELL - 2, TD_CELL - 2);
                x.strokeStyle = path ? 'rgba(0,243,255,0.22)' : 'rgba(57,255,20,0.09)';
                x.lineWidth = 1; x.strokeRect(px0 + 1, py0 + 1, TD_CELL - 2, TD_CELL - 2);
                if (!path) {
                    x.fillStyle = 'rgba(0,243,255,0.16)';
                    x.fillRect(px0 + 3, py0 + 3, 2, 2);
                }
            }
        }

        // Glowing fiber-optic conduit bus + animated packet flow
        const tracePath = () => {
            x.beginPath();
            TD_PATH.forEach((p, i) => {
                const px = (p[0] + 0.5) * TD_CELL, py = (p[1] + 0.5) * TD_CELL;
                if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
            });
        };
        x.lineCap = 'round'; x.lineJoin = 'round';
        tracePath(); x.strokeStyle = 'rgba(0,243,255,0.15)'; x.lineWidth = 15; x.stroke();
        tracePath(); x.strokeStyle = 'rgba(0,243,255,0.34)'; x.lineWidth = 7; x.stroke();
        tracePath(); x.strokeStyle = '#00f3ff'; x.lineWidth = 2.4; x.stroke();
        x.save(); x.setLineDash([7, 13]); x.lineDashOffset = -t * 38;
        tracePath(); x.strokeStyle = 'rgba(255,255,255,0.62)'; x.lineWidth = 1.6; x.stroke();
        x.restore();

        // Ingress IN portal badge
        const start = TD_PATH[0];
        const sx0 = (start[0] + 0.5) * TD_CELL, sy0 = (start[1] + 0.5) * TD_CELL;
        x.strokeStyle = '#ff00a0'; x.lineWidth = 2;
        x.beginPath(); x.arc(sx0, sy0, 12 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); x.stroke();
        x.fillStyle = '#3b0764'; x.beginPath(); x.arc(sx0, sy0, 9.5, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#ff7ad9'; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('IN', sx0, sy0 + 0.5);

        // Ornate Core Server reactor fortress + subtle ambient rotating SOC radar sweep
        const end = TD_PATH[TD_PATH.length - 1];
        const cx = (end[0] + 0.5) * TD_CELL, cy = (end[1] + 0.5) * TD_CELL;
        const hpRatio = this.maxHp > 0 ? this.hp / this.maxHp : 0;
        const coreCol = hpRatio > 0.6 ? '#39ff14' : (hpRatio > 0.3 ? '#facc15' : '#ff3b5c');
        x.save(); x.translate(cx, cy);
        const cg = x.createRadialGradient(0, 0, 6, 0, 0, 34);
        cg.addColorStop(0, coreCol + '30'); cg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = cg; x.beginPath(); x.arc(0, 0, 34, 0, Math.PI * 2); x.fill();
        x.rotate(t * 0.8);
        x.strokeStyle = coreCol; x.lineWidth = 2; x.setLineDash([6, 4]);
        x.beginPath(); x.arc(0, 0, 18, 0, Math.PI * 2); x.stroke(); x.restore();
        x.fillStyle = '#0a2218'; x.beginPath(); x.arc(cx, cy, 15, 0, Math.PI * 2); x.fill();
        x.strokeStyle = coreCol; x.lineWidth = 2.2; x.stroke();
        x.fillStyle = coreCol; x.font = 'bold 8px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText('CORE', cx, cy + 0.5);

        // Hover preview OR existing turret range inspect
        if (!this.lost && !this.won && this.hoverCol >= 0 && this.hoverRow >= 0 && this.hoverCol < TD_COLS && this.hoverRow < TD_ROWS) {
            const existing = this.towers.find(tw => tw.c === this.hoverCol && tw.r === this.hoverRow);
            const hx = (this.hoverCol + 0.5) * TD_CELL, hy = (this.hoverRow + 0.5) * TD_CELL;
            if (existing) {
                x.save();
                x.fillStyle = this.sellMode ? 'rgba(251,146,60,0.20)' : existing.spec.col + '18';
                x.beginPath(); x.arc(existing.x, existing.y, existing.spec.range, 0, Math.PI * 2); x.fill();
                x.strokeStyle = this.sellMode ? '#fb923c' : existing.spec.col; x.setLineDash([5, 4]); x.lineWidth = 1.5; x.stroke();
                x.restore();
            } else if (!this.sellMode) {
                const sp = TD_TOWERS[this.selType];
                const ok = !this.isPath(this.hoverCol, this.hoverRow) &&
                           this.credits >= sp.cost &&
                           this.countType(this.selType) < sp.cap &&
                           this.towers.length < this.diff().maxUnits;
                const hCol = ok ? sp.col : '#ff3b5c';
                x.save();
                x.fillStyle = ok ? sp.col + '18' : 'rgba(255,59,92,0.16)';
                x.beginPath(); x.arc(hx, hy, sp.range, 0, Math.PI * 2); x.fill();
                x.strokeStyle = hCol; x.setLineDash([5, 5]); x.lineWidth = 1.5; x.stroke();
                x.setLineDash([]);
                x.strokeRect(this.hoverCol * TD_CELL + 2, this.hoverRow * TD_CELL + 2, TD_CELL - 4, TD_CELL - 4);
                x.restore();
            }
        }

        // Deployed 3D-shaded octagonal turrets (6 distinct silhouettes!)
        this.towers.forEach(tw => {
            const col = tw.spec.col;
            x.save(); x.translate(tw.x, tw.y);
            x.fillStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.arc(0, 2, 15, 0, Math.PI * 2); x.fill();
            x.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
                const vx = Math.cos(a) * 14.5, vy = Math.sin(a) * 14.5;
                if (i === 0) x.moveTo(vx, vy); else x.lineTo(vx, vy);
            }
            x.closePath(); x.fillStyle = '#0f172a'; x.fill(); x.strokeStyle = col; x.lineWidth = 2; x.stroke();
            x.fillStyle = col + '24'; x.beginPath(); x.arc(0, 0, 10, 0, Math.PI * 2); x.fill();

            x.rotate(tw.aim);
            const rec = tw.kick * 3;
            if (tw.type === 'laser') {
                x.fillStyle = '#cbd5e1'; x.fillRect(2 - rec, -5, 13, 3); x.fillRect(2 - rec, 2, 13, 3);
                x.fillStyle = col; x.beginPath(); x.arc(0, 0, 6.5, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#fff'; x.beginPath(); x.arc(1, 0, 2.4, 0, Math.PI * 2); x.fill();
            } else if (tw.type === 'frost') {
                for (let k = 0; k < 6; k++) {
                    const a = (k / 6) * Math.PI * 2;
                    x.strokeStyle = '#bae6fd'; x.lineWidth = 2;
                    x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); x.stroke();
                }
                x.fillStyle = '#38bdf8'; x.beginPath(); x.arc(0, 0, 6, 0, Math.PI * 2); x.fill();
            } else if (tw.type === 'tesla') {
                x.strokeStyle = '#facc15'; x.lineWidth = 2;
                x.beginPath(); x.arc(0, 0, 8.5, 0, Math.PI * 2); x.stroke();
                x.fillStyle = '#fef08a'; x.beginPath(); x.arc(0, 0, 4.8, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#00f3ff'; x.fillRect(-2, -11, 4, 22);
            } else if (tw.type === 'sniper') {
                x.fillStyle = '#e2e8f0'; x.fillRect(-2 - rec, -2, 19, 4);
                x.fillStyle = '#fb7185'; x.fillRect(4 - rec, -3.5, 8, 7);
                x.fillStyle = '#fef08a'; x.beginPath(); x.arc(0, 0, 4.5, 0, Math.PI * 2); x.fill();
            } else if (tw.type === 'emp') {
                x.strokeStyle = '#c084fc'; x.lineWidth = 2; x.setLineDash([4, 3]);
                x.beginPath(); x.arc(0, 0, 10, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
                x.fillStyle = '#39ff14'; x.beginPath(); x.arc(0, 0, 5.2, 0, Math.PI * 2); x.fill();
            } else {
                x.fillStyle = '#3b0764'; x.fillRect(0 - rec, -5.5, 14, 11);
                x.strokeStyle = '#ff00a0'; x.lineWidth = 1.5; x.strokeRect(0 - rec, -5.5, 14, 11);
                x.fillStyle = '#ff00a0'; x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#fde047'; x.beginPath(); x.arc(2 - rec, 0, 2.8, 0, Math.PI * 2); x.fill();
            }
            x.restore();
        });

        // Weapon VFX: beams, jagged Tesla chain arcs, Sniper rail lances & radial EMP waves!
        this.shots.forEach(s => {
            const k = Math.max(0, s.life / s.max);
            x.save();
            if (s.kind === 'emp') {
                const rad = s.splash * (1 - k * 0.85);
                x.globalAlpha = k * 0.85;
                x.strokeStyle = '#a855f7'; x.lineWidth = 4;
                x.beginPath(); x.arc(s.x1, s.y1, rad, 0, Math.PI * 2); x.stroke();
                x.strokeStyle = '#39ff14'; x.lineWidth = 1.5;
                x.beginPath(); x.arc(s.x1, s.y1, rad * 0.86, 0, Math.PI * 2); x.stroke();
            } else if (s.kind === 'arc') {
                x.globalAlpha = k;
                x.strokeStyle = '#facc15'; x.lineWidth = 3.2;
                x.beginPath(); x.moveTo(s.x1, s.y1);
                for (let j = 1; j <= 3; j++) {
                    const p = j / 4;
                    x.lineTo(s.x1 + (s.x2 - s.x1) * p + (Math.random() - 0.5) * 14,
                             s.y1 + (s.y2 - s.y1) * p + (Math.random() - 0.5) * 14);
                }
                x.lineTo(s.x2, s.y2); x.stroke();
                x.strokeStyle = '#ffffff'; x.lineWidth = 1.2; x.stroke();
            } else {
                x.globalAlpha = k * 0.55;
                x.strokeStyle = s.col; x.lineWidth = s.kind === 'sniper' ? 8 : 6.5; x.lineCap = 'round';
                x.beginPath(); x.moveTo(s.x1, s.y1); x.lineTo(s.x2, s.y2); x.stroke();
                x.globalAlpha = k;
                x.strokeStyle = '#ffffff'; x.lineWidth = s.kind === 'sniper' ? 2.6 : 1.8;
                x.beginPath(); x.moveTo(s.x1, s.y1); x.lineTo(s.x2, s.y2); x.stroke();
                if (s.splash > 0) {
                    x.globalAlpha = k * 0.7; x.strokeStyle = s.col; x.lineWidth = 2.4;
                    x.beginPath(); x.arc(s.x2, s.y2, s.splash * (1.1 - k * 0.55), 0, Math.PI * 2); x.stroke();
                }
            }
            x.restore();
        });

        // Distinct malware silhouettes + shield/frost/stun indicators + health bars
        this.enemies.forEach(e => {
            const r = e.kind === 'ZERODAY' ? 14 : (e.kind === 'BOSS' ? 12 : (e.kind === 'SWARM' ? 6 : (e.kind === 'WORM' ? 7.5 : 9.5)));
            const col = e.hitT > 0 ? '#ffffff' : (e.stunT > 0 ? '#c084fc' : (e.slowT > 0 ? '#38bdf8' : e.col));
            x.save(); x.translate(e.x, e.y);
            if (e.shield) {
                x.strokeStyle = '#22d3ee'; x.lineWidth = 2;
                x.beginPath(); x.arc(0, 0, r + 4, 0, Math.PI * 2); x.stroke();
            }
            if (e.stunT > 0) {
                x.strokeStyle = '#39ff14'; x.setLineDash([3, 3]); x.lineWidth = 1.6;
                x.beginPath(); x.arc(0, 0, r + 6.5, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
            }
            if (e.kind === 'ZERODAY' || e.kind === 'BOSS') {
                x.save(); x.rotate(t * (e.kind === 'ZERODAY' ? 3.2 : 2.1));
                x.strokeStyle = e.kind === 'ZERODAY' ? '#e879f9' : '#ff0055'; x.lineWidth = 1.8;
                x.beginPath();
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * Math.PI * 2;
                    const rr = i % 2 ? r + 2 : r + 6;
                    if (i === 0) x.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
                }
                x.closePath(); x.stroke(); x.restore();
                x.fillStyle = col; x.beginPath(); x.arc(0, 0, r - 1, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#fef08a'; x.beginPath(); x.arc(-3.5, -1, 2, 0, Math.PI * 2); x.arc(3.5, -1, 2, 0, Math.PI * 2); x.fill();
            } else if (e.kind === 'SWARM') {
                x.fillStyle = col; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill();
                x.fillStyle = '#052e16'; x.fillRect(-2, -1, 4, 2);
            } else if (e.kind === 'WORM') {
                x.fillStyle = col; x.beginPath(); x.moveTo(0, -r); x.lineTo(r, 0); x.lineTo(0, r); x.lineTo(-r, 0); x.closePath(); x.fill();
                x.fillStyle = '#0f172a'; x.beginPath(); x.arc(0, 0, 2, 0, Math.PI * 2); x.fill();
            } else {
                x.fillStyle = col; x.beginPath();
                const sides = e.kind === 'SHIELD' ? 8 : 6;
                for (let i = 0; i < sides; i++) {
                    const a = (i / sides) * Math.PI * 2;
                    if (i === 0) x.moveTo(Math.cos(a) * r, Math.sin(a) * r); else x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
                }
                x.closePath(); x.fill();
                x.fillStyle = '#09090b'; x.fillRect(-4, -2.5, 3, 2.5); x.fillRect(1, -2.5, 3, 2.5);
            }
            x.restore();

            const bw = (e.kind === 'BOSS' || e.kind === 'ZERODAY') ? 30 : 20;
            const hpPct = Math.max(0, e.hp / e.maxHp);
            x.fillStyle = '#020617'; x.fillRect(e.x - bw / 2 - 1, e.y - r - 9, bw + 2, 5);
            x.fillStyle = hpPct > 0.5 ? '#39ff14' : (hpPct > 0.25 ? '#facc15' : '#ff3b5c');
            x.fillRect(e.x - bw / 2, e.y - r - 8, bw * hpPct, 3);
        });

        this.particles.forEach(p => {
            x.globalAlpha = Math.max(0, p.life / p.max);
            x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, p.r, 0, Math.PI * 2); x.fill();
        });
        x.globalAlpha = 1;
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 9px monospace';
        this.popups.forEach(f => {
            x.globalAlpha = Math.max(0, f.life / f.max);
            x.fillStyle = '#020617'; x.fillText(f.txt, f.x + 1, f.y + 1);
            x.fillStyle = f.col; x.fillText(f.txt, f.x, f.y);
        });
        x.globalAlpha = 1;

        if (this.won || this.lost) {
            x.fillStyle = 'rgba(3,7,18,0.78)'; x.fillRect(0, 0, W, H);
            const col = this.won ? '#39ff14' : '#ff3b5c';
            x.strokeStyle = col; x.lineWidth = 2.5;
            x.strokeRect(W / 2 - 152, H / 2 - 42, 304, 84);
            x.fillStyle = '#071022'; x.fillRect(W / 2 - 150, H / 2 - 40, 300, 80);
            x.fillStyle = col; x.font = 'bold 17px monospace';
            x.fillText(this.won ? 'FIREWALL SECURE!' : 'CORE BREACHED!', W / 2, H / 2 - 10);
            x.fillStyle = '#e2e8f0'; x.font = 'bold 10px monospace';
            x.fillText(this.diff().label + '  ·  ' + this.kills + ' PACKETS BLOCKED', W / 2, H / 2 + 16);
        }
    },
    open() {
        this.build();
        host.open(this.id);
        this.lastTs = performance.now();
        if (!this.raf) {
            const loop = (ts) => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) { this.raf = null; return; }
                const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
                this.lastTs = ts;
                this.step(dt);
                this.draw();
                this.raf = requestAnimationFrame(loop);
            };
            this.raf = requestAnimationFrame(loop);
        }
    }
};
window.openCinemaGame = function () { FirewallTD.open(); };

/* =====================================================================
   CYBERSECURITY & ETHICAL HACKING OPEN-SOURCE PDF LIBRARY (#win-library)
   Real, free, Creative Commons / Public Domain downloadable PDF books.
   ===================================================================== */
const CYBER_PDF_BOOKS = [
    {
        title: 'OWASP Web Security Testing Guide (WSTG v4.2)',
        author: 'OWASP Foundation Community',
        category: 'ETHICAL HACKING',
        license: 'CC BY-SA 4.0',
        pages: '490+ pp.',
        accent: '#00f3ff',
        desc: 'The gold-standard open-source manual for web app penetration testing — covers recon, auth bypass, SQLi, XSS, API testing, and reporting.',
        pdfUrl: 'https://github.com/OWASP/wstg/releases/latest/download/wstg-v4.2.pdf',
        homeUrl: 'https://owasp.org/www-project-web-security-testing-guide/'
    },
    {
        title: 'OWASP Mobile Application Security Testing Guide (MASTG)',
        author: 'OWASP MAS Project',
        category: 'ETHICAL HACKING',
        license: 'CC BY-SA 4.0',
        pages: '600+ pp.',
        accent: '#ff00a0',
        desc: 'Comprehensive open-source handbook for reverse engineering, dynamic instrumentation, and ethical hacking of Android & iOS applications.',
        pdfUrl: 'https://github.com/OWASP/owasp-mastg/releases/latest/download/OWASP_MASTG.pdf',
        homeUrl: 'https://mas.owasp.org/MASTG/'
    },
    {
        title: 'NIST SP 800-115: Technical Guide to Security Testing & Assessment',
        author: 'NIST (U.S. Dept. of Commerce)',
        category: 'ETHICAL HACKING',
        license: 'PUBLIC DOMAIN',
        pages: '80 pp.',
        accent: '#39ff14',
        desc: 'Official methodology for network discovery, vulnerability scanning, password cracking audits, social engineering tests, and ethical pentest planning.',
        pdfUrl: 'https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-115.pdf',
        homeUrl: 'https://csrc.nist.gov/pubs/sp/800/115/final'
    },
    {
        title: 'NIST Cybersecurity Framework (CSF) 2.0',
        author: 'NIST Cybersecurity Team',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '32 pp.',
        accent: '#fff01f',
        desc: 'Modern blueprint for defending organizations and home labs across Govern, Identify, Protect, Detect, Respond, and Recover functions.',
        pdfUrl: 'https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf',
        homeUrl: 'https://www.nist.gov/cyberframework'
    },
    {
        title: 'CISA #StopRansomware Guide (v3)',
        author: 'CISA, FBI, NSA & MS-ISAC',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '28 pp.',
        accent: '#fb923c',
        desc: 'Practical blue-team playbook for hardening endpoints, stopping ransomware lateral movement, building immutable backups, and incident response.',
        pdfUrl: 'https://www.cisa.gov/sites/default/files/2023-10/StopRansomware-Guide-508C-v3_1.pdf',
        homeUrl: 'https://www.cisa.gov/stopransomware/ransomware-guide'
    },
    {
        title: 'MITRE ATT&CK: Design and Philosophy',
        author: 'MITRE Corporation',
        category: 'DEFENSE & BLUE TEAM',
        license: 'FREE OPEN PDF',
        pages: '44 pp.',
        accent: '#a855f7',
        desc: 'Learn how real-world adversary tactics, techniques, and procedures (TTPs) are mapped so red and blue teams speak one shared language.',
        pdfUrl: 'https://attack.mitre.org/docs/ATTACK_Design_and_Philosophy_March_2020.pdf',
        homeUrl: 'https://attack.mitre.org/'
    },
    {
        title: 'The Linux Command Line (5th Internet Edition)',
        author: 'William Shotts',
        category: 'LINUX & NETWORKING',
        license: 'CC BY-NC-ND',
        pages: '544 pp.',
        accent: '#39ff14',
        desc: 'Beloved free book teaching bash shells, permissions, processes, networking utilities, regex, and shell scripting — essential for every ethical hacker.',
        pdfUrl: 'https://sourceforge.net/projects/linuxcommand/files/TLCL/19.01/TLCL-19.01.pdf/download',
        homeUrl: 'https://linuxcommand.org/tlcl.php'
    },
    {
        title: "Beej's Guide to Network Programming",
        author: 'Brian "Beej" Hall',
        category: 'LINUX & NETWORKING',
        license: 'CC BY-NC-ND 3.0',
        pages: '160+ pp.',
        accent: '#00f3ff',
        desc: 'Classic open-source guide to TCP/IP sockets, IPv4/IPv6 packet flow, ports, and low-level network tools used in security research.',
        pdfUrl: 'https://beej.us/guide/bgnet/pdf/bgnet_usl_c_1.pdf',
        homeUrl: 'https://beej.us/guide/bgnet/'
    },
    {
        title: 'Crypto 101 — Introductory Course on Cryptography',
        author: 'Laurens Van Houtven (lvh)',
        category: 'CRYPTOGRAPHY',
        license: 'CC BY-NC-SA',
        pages: '270+ pp.',
        accent: '#ff5fa2',
        desc: 'Hands-on open-source textbook breaking down XOR, AES block ciphers, RSA, TLS handshakes, password hashing, and common crypto implementation flaws.',
        pdfUrl: 'https://www.crypto101.io/Crypto101.pdf',
        homeUrl: 'https://www.crypto101.io/'
    },
    {
        title: 'OWASP Application Security Verification Standard (ASVS 4.0.3)',
        author: 'OWASP ASVS Project',
        category: 'ETHICAL HACKING',
        license: 'CC BY-SA 4.0',
        pages: '115 pp.',
        accent: '#00f3ff',
        desc: 'Actionable checklist of security controls and pentest verification criteria for web apps, APIs, auth sessions, and cloud architectures.',
        pdfUrl: 'https://github.com/OWASP/ASVS/raw/v4.0.3/4.0/OWASP%20Application%20Security%20Verification%20Standard%204.0.3-en.pdf',
        homeUrl: 'https://owasp.org/www-project-application-security-verification-standard/'
    },
    {
        title: 'Reverse Engineering for Beginners (RE4B)',
        author: 'Dennis Yurichev',
        category: 'ETHICAL HACKING',
        license: 'CC BY-SA 4.0',
        pages: '1,100+ pp.',
        accent: '#ff00a0',
        desc: 'Massive free textbook teaching x86/x64 & ARM assembly, compiler internals, binary disassembly, and malware reverse engineering from scratch.',
        pdfUrl: 'https://beginners.re/RE4B-EN.pdf',
        homeUrl: 'https://beginners.re/'
    },
    {
        title: 'NIST SP 800-207: Zero Trust Architecture',
        author: 'NIST (Scott Rose et al.)',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '59 pp.',
        accent: '#39ff14',
        desc: 'The foundational Zero Trust guide — never trust, always verify. Covers micro-segmentation, identity-aware proxies, and policy engines.',
        pdfUrl: 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf',
        homeUrl: 'https://csrc.nist.gov/pubs/sp/800/207/final'
    },
    {
        title: 'NIST SP 800-63B: Digital Identity & Authentication Guidelines',
        author: 'NIST Digital Identity Team',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '67 pp.',
        accent: '#fff01f',
        desc: 'Modern password rules, phishing-resistant FIDO2/WebAuthn MFA, passkeys, session timeouts, and stopping credential stuffing.',
        pdfUrl: 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-63b.pdf',
        homeUrl: 'https://pages.nist.gov/800-63-3/'
    },
    {
        title: 'CISA Phishing Guidance: Stopping the Attack Cycle',
        author: 'CISA, NSA, FBI & MS-ISAC',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '24 pp.',
        accent: '#fb923c',
        desc: 'Real-world red/blue insights on modern phishing kits, adversary-in-the-middle (AiTM) MFA bypasses, DMARC/SPF/DKIM, and user defense.',
        pdfUrl: 'https://www.cisa.gov/sites/default/files/2023-10/Phishing%20Guidance%20-%20Stopping%20the%20Attack%20Cycle%20at%20Phase%20One_508c.pdf',
        homeUrl: 'https://www.cisa.gov/resources-tools/resources/phishing-guidance-stopping-attack-cycle-phase-one'
    },
    {
        title: 'CISA Cyber Essentials Starter Kit',
        author: 'CISA (Cybersecurity & Infrastructure Security Agency)',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '26 pp.',
        accent: '#38bdf8',
        desc: 'Beginner-friendly roadmap for securing households, small teams, backups, patching cadences, and everyday cyber hygiene.',
        pdfUrl: 'https://www.cisa.gov/sites/default/files/publications/Cyber_Essentials_Starter_Kit_03.12.2021_508_FINAL.pdf',
        homeUrl: 'https://www.cisa.gov/cyber-essentials'
    },
    {
        title: 'NSA & CISA Kubernetes Hardening Guide (v1.2)',
        author: 'NSA & CISA Cloud Security',
        category: 'DEFENSE & BLUE TEAM',
        license: 'PUBLIC DOMAIN',
        pages: '60 pp.',
        accent: '#a855f7',
        desc: 'Deep-dive container & cloud security handbook covering pod isolation, RBAC least privilege, network policies, secrets, and audit logging.',
        pdfUrl: 'https://media.defense.gov/2022/Aug/29/2003066362/-1/-1/0/CTR_KUBERNETES_HARDENING_GUIDANCE_1.2_20220829.PDF',
        homeUrl: 'https://www.cisa.gov/news-events/alerts/2022/03/15/updated-kubernetes-hardening-guide'
    },
    {
        title: 'NIST SP 800-61 Rev. 2: Computer Security Incident Handling Guide',
        author: 'NIST Incident Response Group',
        category: 'INCIDENT RESPONSE & FORENSICS',
        license: 'PUBLIC DOMAIN',
        pages: '79 pp.',
        accent: '#ff2e63',
        desc: 'Essential SOC playbook covering Preparation, Detection & Analysis, Containment, Eradication, Recovery, and Post-Incident Lessons Learned.',
        pdfUrl: 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-61r2.pdf',
        homeUrl: 'https://csrc.nist.gov/pubs/sp/800/61/r2/final'
    },
    {
        title: 'NIST SP 800-86: Digital Forensics & Incident Response Guide',
        author: 'NIST (Kent, Chevalier, Grance & Dang)',
        category: 'INCIDENT RESPONSE & FORENSICS',
        license: 'PUBLIC DOMAIN',
        pages: '121 pp.',
        accent: '#f43f5e',
        desc: 'Step-by-step guide to forensic evidence collection, volatile RAM capture, disk imaging, log timeline analysis, and chain of custody.',
        pdfUrl: 'https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf',
        homeUrl: 'https://csrc.nist.gov/pubs/sp/800/86/final'
    },
    {
        title: 'CISA Cybersecurity Incident & Vulnerability Playbooks',
        author: 'CISA Federal Cyber Defense',
        category: 'INCIDENT RESPONSE & FORENSICS',
        license: 'PUBLIC DOMAIN',
        pages: '32 pp.',
        accent: '#fb923c',
        desc: 'Standardized response flowcharts and checklists for triaging zero-day vulnerabilities and active network intrusions.',
        pdfUrl: 'https://www.cisa.gov/sites/default/files/publications/Federal_Government_Cybersecurity_Incident_and_Vulnerability_Response_Playbooks_508C.pdf',
        homeUrl: 'https://www.cisa.gov/resources-tools/resources/cybersecurity-incident-and-vulnerability-response-playbooks'
    },
    {
        title: "Wireshark User's Guide — Packet Capture & Analysis",
        author: 'Wireshark Foundation Community',
        category: 'LINUX & NETWORKING',
        license: 'GNU GPL v2',
        pages: '280+ pp.',
        accent: '#00f3ff',
        desc: 'Complete official manual for capturing packets, writing display filters, inspecting TCP streams, TLS handshakes, and spotting network anomalies.',
        pdfUrl: 'https://www.wireshark.org/download/docs/Wireshark%20User%27s%20Guide.pdf',
        homeUrl: 'https://www.wireshark.org/docs/'
    },
    {
        title: 'Computer Networks: A Systems Approach',
        author: 'Larry Peterson & Bruce Davie',
        category: 'LINUX & NETWORKING',
        license: 'CC BY 4.0',
        pages: '800+ pp.',
        accent: '#39ff14',
        desc: 'Classic university networking textbook released open-source — explains Ethernet, IP routing, BGP, TCP congestion control, DNS, and firewalls.',
        pdfUrl: 'https://book.systemsapproach.org/book.pdf',
        homeUrl: 'https://book.systemsapproach.org/'
    },
    {
        title: "The Debian Administrator's Handbook",
        author: 'Raphaël Hertzog & Roland Mas',
        category: 'LINUX & NETWORKING',
        license: 'CC BY-SA 3.0 / GPL',
        pages: '500+ pp.',
        accent: '#fff01f',
        desc: 'Comprehensive Linux sysadmin & hardening guide covering systemd, firewalls (nftables), SSH, SELinux/AppArmor, and server security.',
        pdfUrl: 'https://debian-handbook.info/download/stable/debian-handbook.pdf',
        homeUrl: 'https://debian-handbook.info/'
    },
    {
        title: 'A Graduate Course in Applied Cryptography',
        author: 'Dan Boneh (Stanford) & Victor Shoup (NYU)',
        category: 'CRYPTOGRAPHY',
        license: 'FREE OPEN TEXTBOOK',
        pages: '850+ pp.',
        accent: '#a855f7',
        desc: 'World-renowned free cryptography textbook covering authenticated encryption, elliptic curves, zero-knowledge proofs, and TLS 1.3.',
        pdfUrl: 'https://toc.cryptobook.us/book.pdf',
        homeUrl: 'https://toc.cryptobook.us/'
    }
];

const CyberLibrary = {
    id: 'win-library',
    cat: 'ALL',
    query: '',
    build() {
        const win = makeWindow(this.id, '📚', 'CYBER_LIBRARY.EXE // OPEN-SOURCE PDF SHELF',
                               'top-12 left-1/2 -translate-x-1/2 w-[95vw] sm:w-[720px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.classList.add('cc-lib-body');

        const hero = el('div', 'cc-lib-hero');
        const titleWrap = el('div', 'cc-lib-hero-copy');
        const eyebrow = el('div', 'cc-lib-eyebrow font-pixel', 'CYBERCRITTERS // OBSIDIAN ARCHIVE');
        const title = el('div', 'cc-lib-title font-pixel', 'OPEN-SOURCE CYBERSECURITY & ETHICAL HACKING PDFs');
        const sub = el('div', 'cc-lib-sub', '100% free, legal Creative Commons & Public Domain manuals ready to read or download.');
        titleWrap.appendChild(eyebrow);
        titleWrap.appendChild(title);
        titleWrap.appendChild(sub);
        hero.appendChild(titleWrap);

        const heroRight = el('div', 'cc-lib-hero-actions');
        const blogBtn = btn('📡 OPEN CYBER BLOG', 'cc-lib-blog-btn shrink-0');
        blogBtn.addEventListener('click', () => {
            window.triggerBookshelfFX && window.triggerBookshelfFX('#ff00a0', 0);
            host.open('win-blog');
        });
        heroRight.appendChild(blogBtn);
        hero.appendChild(heroRight);
        b.appendChild(hero);

        // Search + category filter bar
        const ctrl = el('div', 'cc-lib-ctrl');
        const search = el('input', 'cc-lib-search');
        search.type = 'search';
        search.placeholder = 'Search OWASP, NIST, Linux, Crypto, Pentesting...';
        search.addEventListener('input', () => { this.query = search.value.trim().toLowerCase(); this.renderList(); });
        ctrl.appendChild(search);
        this.countEl = el('div', 'cc-lib-count font-silk');
        ctrl.appendChild(this.countEl);
        b.appendChild(ctrl);

        const cats = ['ALL', 'ETHICAL HACKING', 'DEFENSE & BLUE TEAM', 'INCIDENT RESPONSE & FORENSICS', 'LINUX & NETWORKING', 'CRYPTOGRAPHY'];
        const CAT_ACCENTS = {
            ALL: '#00f3ff',
            'ETHICAL HACKING': '#ff00a0',
            'DEFENSE & BLUE TEAM': '#38bdf8',
            'INCIDENT RESPONSE & FORENSICS': '#39ff14',
            'LINUX & NETWORKING': '#fff01f',
            CRYPTOGRAPHY: '#a855f7'
        };
        const catRow = el('div', 'cc-lib-cats');
        this.catBtns = [];
        cats.forEach((c, ci) => {
            const cb = btn(c, 'cc-lib-cat');
            cb.dataset.cat = c;
            cb.addEventListener('click', () => {
                this.cat = c;
                window.triggerBookshelfFX && window.triggerBookshelfFX(CAT_ACCENTS[c] || '#00f3ff', ci);
                this.renderList();
            });
            this.catBtns.push(cb);
            catRow.appendChild(cb);
        });
        b.appendChild(catRow);

        this.listEl = el('div', 'cc-lib-grid');
        b.appendChild(this.listEl);

        const foot = el('div', 'cc-lib-foot');
        foot.textContent = 'Tip: All links point directly to official open-source project releases (OWASP, NIST, CISA, MITRE, Creative Commons authors).';
        b.appendChild(foot);

        this.renderList();
        return win;
    },
    renderList() {
        if (!this.listEl) return;
        this.catBtns.forEach(cb => {
            const on = cb.dataset.cat === this.cat;
            cb.classList.toggle('is-active', on);
            cb.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const items = CYBER_PDF_BOOKS.filter(bk => {
            if (this.cat !== 'ALL' && bk.category !== this.cat) return false;
            if (!this.query) return true;
            const hay = (bk.title + ' ' + bk.author + ' ' + bk.category + ' ' + bk.desc + ' ' + bk.license).toLowerCase();
            return hay.includes(this.query);
        });
        this.countEl.textContent = `SHOWING ${items.length} OF ${CYBER_PDF_BOOKS.length} FREE OPEN-SOURCE PDF BOOKS`;
        this.listEl.innerHTML = '';
        if (!items.length) {
            this.listEl.appendChild(el('div', 'cc-lib-empty text-center text-xs text-gray-400 py-6', 'No books matched that filter. Try clearing the search!'));
            return;
        }
        items.forEach((bk, idx) => {
            const card = el('div', 'cc-lib-card');
            card.style.setProperty('--cc-book-accent', bk.accent);
            card.addEventListener('mouseenter', () => {
                window.triggerBookshelfFX && window.triggerBookshelfFX(bk.accent, idx);
            });

            const top = el('div', 'space-y-1.5');
            const badges = el('div', 'cc-lib-badges');
            const volB = el('span', 'cc-lib-vol font-pixel', 'VOL.' + String(idx + 1).padStart(2, '0'));
            const catB = el('span', 'cc-lib-cat-pill font-pixel', bk.category);
            const licB = el('span', 'cc-lib-lic font-silk', bk.license);
            const pgB = el('span', 'cc-lib-pg font-silk', bk.pages);
            badges.appendChild(volB); badges.appendChild(catB); badges.appendChild(licB); badges.appendChild(pgB);
            top.appendChild(badges);

            top.appendChild(el('div', 'cc-lib-book-title font-pixel', bk.title));
            top.appendChild(el('div', 'cc-lib-book-author font-silk', 'By ' + bk.author));
            top.appendChild(el('p', 'cc-lib-book-desc', bk.desc));
            card.appendChild(top);

            const actions = el('div', 'cc-lib-actions');
            const dl = document.createElement('a');
            dl.href = bk.pdfUrl;
            dl.target = '_blank';
            dl.rel = 'noopener noreferrer';
            dl.className = 'cc-lib-dl font-pixel';
            dl.textContent = '⬇ DOWNLOAD PDF ↗';
            dl.addEventListener('click', () => {
                window.triggerBookshelfFX && window.triggerBookshelfFX(bk.accent, idx);
                host.sfx('click');
                host.toast('📚 Opening PDF: ' + bk.title);
            });
            actions.appendChild(dl);

            const src = document.createElement('a');
            src.href = bk.homeUrl;
            src.target = '_blank';
            src.rel = 'noopener noreferrer';
            src.className = 'cc-lib-docs font-silk';
            src.textContent = 'DOCS ↗';
            src.addEventListener('click', () => {
                window.triggerBookshelfFX && window.triggerBookshelfFX(bk.accent, idx);
                host.sfx('click');
            });
            actions.appendChild(src);

            card.appendChild(actions);
            this.listEl.appendChild(card);
        });
    },
    open() {
        this.build();
        host.open(this.id);
        window.triggerBookshelfFX && window.triggerBookshelfFX('#00f3ff', 0);
    }
};
window.openCyberLibrary = function () { CyberLibrary.open(); };

/* =====================================================================
   ADOPTABLE PET SPOTLIGHT (#win-adopt-spotlight)
   Paste any real adoptable dog listing link, view a rich link preview,
   and edit the spotlight headline/name/breed/description with Crew Admin!
   ===================================================================== */
const SPOTLIGHT_STORAGE_KEY = 'cybercritters_adopt_spotlight_v1';
const SPOTLIGHT_UNLOCK_KEY  = 'cybercritters_blog_admin_unlocked';
const SPOTLIGHT_AUTH_ENDPOINT = '/api/admin-auth';

async function verifySpotlightPass(entered) {
    if (typeof window.fetch !== 'function') {
        return { ok: false, locked: false, waitSec: 0, error: 'Server authentication is unavailable.' };
    }
    try {
        const resp = await window.fetch(SPOTLIGHT_AUTH_ENDPOINT, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'login', password: String(entered || '') })
        });
        const data = await resp.json().catch(() => ({}));
        return {
            ok: Boolean(resp.ok && data && data.ok),
            locked: Boolean(data && data.locked),
            waitSec: Number(data && data.waitSec) || 0,
            error: (data && data.error) || ''
        };
    } catch (_) {
        return { ok: false, locked: false, waitSec: 0, error: 'Unable to reach the admin authentication service.' };
    }
}
const SPOTLIGHT_DEFAULT = {
    headline: "This Month's Spotlight For Adoptable Pet!",
    name: 'Milo — Good Boy Looking For Home',
    breed: 'Boston Terrier / Mixed Breed',
    age: '2 Years Old • Medium (24 lbs)',
    location: 'Local Rescue Partner • Ready for Adoption',
    tags: 'Friendly, House-Trained, Loves Tennis Balls, Vaccinated',
    description: 'Paste any real adoptable dog link from Petfinder, Adopt-a-Pet, or your local animal shelter! Crew can click "EDIT SPOTLIGHT" below to update the monthly featured dog, pull a live link preview, and share their story with the CyberCritters community.',
    url: 'https://www.petfinder.com/search/dogs-for-adoption/',
    imageUrl: '',
    previewTitle: 'Adoptable Dogs Near You — Petfinder',
    previewDesc: 'Browse real-life rescue dogs waiting for their forever home and copy a specific dog listing URL into the CyberCritters Spotlight editor.',
    previewImage: '',
    previewSite: 'petfinder.com',
    updatedAt: 'Featured Slot Ready'
};

function isPrivateOrLocalHost(hostname) {
    const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
    if (!h) return true;
    if (h === 'localhost' || h === '0.0.0.0' || h === '::1' || h === '::' || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.localhost')) return true;
    if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^0\./.test(h)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
    if (/^(fc|fd|fe8|fe9|fea|feb)/i.test(h)) return true;
    return false;
}

async function fetchJsonWithTimeout(url, timeoutMs) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 8000) : null;
    try {
        const resp = await fetch(url, {
            mode: 'cors',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: ctrl ? ctrl.signal : undefined
        });
        if (!resp.ok) return null;
        return await resp.json();
    } finally {
        if (timer) clearTimeout(timer);
    }
}

function safeUrl(raw) {
    const s = String(raw || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!s) return '';
    let candidate = s;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) {
        if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(candidate)) candidate = 'https://' + candidate;
        else return '';
    }
    try {
        const u = new URL(candidate);
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
        if (u.username || u.password) return '';
        if (isPrivateOrLocalHost(u.hostname)) return '';
        return u.href;
    } catch (_) {
        return '';
    }
}

function hostOf(u) {
    try { return new URL(u).hostname.replace(/^www\./, ''); }
    catch (_) { return 'adopt-listing'; }
}

const AdoptSpotlight = {
    id: 'win-adopt-spotlight',
    editing: false,
    data: null,
    load() {
        try {
            const raw = localStorage.getItem(SPOTLIGHT_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    const clean = Object.assign({}, SPOTLIGHT_DEFAULT);
                    Object.keys(SPOTLIGHT_DEFAULT).forEach(k => {
                        if (typeof parsed[k] === 'string') clean[k] = parsed[k].slice(0, 1200);
                    });
                    // Re-validate URL fields on load in case localStorage was modified.
                    clean.url = safeUrl(clean.url);
                    clean.imageUrl = safeUrl(clean.imageUrl);
                    clean.previewImage = safeUrl(clean.previewImage);
                    return clean;
                }
            }
        } catch (_) {}
        return Object.assign({}, SPOTLIGHT_DEFAULT);
    },
    save(next) {
        const clean = Object.assign({}, SPOTLIGHT_DEFAULT);
        if (next && typeof next === 'object' && !Array.isArray(next)) {
            Object.keys(SPOTLIGHT_DEFAULT).forEach(k => {
                if (typeof next[k] === 'string') clean[k] = next[k].slice(0, 1200);
            });
        }
        clean.url = safeUrl(clean.url);
        clean.imageUrl = safeUrl(clean.imageUrl);
        clean.previewImage = safeUrl(clean.previewImage);
        clean.updatedAt = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        this.data = clean;
        try { localStorage.setItem(SPOTLIGHT_STORAGE_KEY, JSON.stringify(this.data)); } catch (_) {}
        if (window.updateSpotlightBoard3D) {
            try { window.updateSpotlightBoard3D(this.data); } catch (_) {}
        }
    },
    isAdminUnlocked() {
        try {
            const v = sessionStorage.getItem(SPOTLIGHT_UNLOCK_KEY);
            return v === 'true' || v === '1';
        } catch (_) { return false; }
    },
    setAdminUnlocked() {
        try { sessionStorage.setItem(SPOTLIGHT_UNLOCK_KEY, 'true'); } catch (_) {}
    },
    async fetchLinkPreview(rawUrl) {
        const clean = safeUrl(rawUrl);
        if (!clean) return { ok: false, error: 'Please paste a valid public https:// adoption website URL first.' };
        const domain = hostOf(clean);
        try {
            const json = await fetchJsonWithTimeout('https://api.microlink.io/?url=' + encodeURIComponent(clean), 8000);
            if (json && typeof json === 'object') {
                const d = (json.data && typeof json.data === 'object') ? json.data : {};
                const img = safeUrl((d.image && d.image.url) || (d.logo && d.logo.url) || '');
                const str = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '';
                return {
                    ok: true,
                    url: clean,
                    previewTitle: str(d.title, 200) || ('Adoptable Pet Listing on ' + domain),
                    previewDesc: str(d.description, 400) || ('View full adoption profile, photos, and application info on ' + domain + '.'),
                    previewImage: img,
                    previewSite: str(d.publisher, 80) || domain
                };
            }
        } catch (_) {}
        // Graceful fallback when offline or blocked by shelter host
        return {
            ok: true,
            fallback: true,
            url: clean,
            previewTitle: 'Adoptable Pet Listing — ' + domain,
            previewDesc: 'Direct adoption link ready! Click below to open the shelter page and meet this adoptable pup.',
            previewImage: '',
            previewSite: domain
        };
    },
    build() {
        const win = makeWindow(this.id, '❤️', 'ADOPTABLE_PET_SPOTLIGHT.EXE',
                               'top-12 left-1/2 -translate-x-1/2 w-[95vw] sm:w-[680px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        this.data = this.load();
        this.container = el('div', 'space-y-3');
        b.appendChild(this.container);
        this.render();
        return win;
    },
    render() {
        if (!this.container) return;
        const d = this.data || this.load();
        this.data = d;
        this.container.innerHTML = '';

        // Top Neon Spotlight Banner
        const banner = el('div', 'rounded-lg border-2 border-[#ff00a0] p-3 text-center relative overflow-hidden');
        banner.style.background = 'linear-gradient(135deg, rgba(255,0,160,0.22), rgba(0,243,255,0.14) 55%, rgba(12,10,28,0.95))';
        banner.appendChild(el('div', 'font-pixel text-[10px] sm:text-[11px] text-[#fff01f] tracking-wide', '❤️ ' + (d.headline || SPOTLIGHT_DEFAULT.headline)));
        banner.appendChild(el('div', 'text-[11px] text-cyan-200 mt-1', 'Real-life rescue dogs looking for a loving home • Updated: ' + (d.updatedAt || 'Now')));
        this.container.appendChild(banner);

        if (!this.editing) {
            // === PUBLIC SPOTLIGHT CARD ===
            const hero = el('div', 'grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-3 bg-[#090f20] border border-cyan-500/40 rounded-lg p-3');

            // Photo frame
            const photoBox = el('div', 'w-full h-48 sm:h-full min-h-[180px] rounded-md border-2 border-[#00f3ff] overflow-hidden bg-[#0e172a] flex flex-col items-center justify-center relative');
            const bestImg = safeUrl(d.imageUrl) || safeUrl(d.previewImage);
            if (bestImg) {
                const img = document.createElement('img');
                img.src = bestImg;
                img.alt = d.name || 'Adoptable Pet';
                img.referrerPolicy = 'no-referrer';
                img.className = 'w-full h-full object-cover';
                img.onerror = () => {
                    photoBox.innerHTML = '<div class="text-5xl">🐶</div><div class="font-pixel text-[8px] text-[#00f3ff] mt-2">RESCUE PUP</div>';
                };
                photoBox.appendChild(img);
            } else {
                photoBox.innerHTML = '<div class="text-5xl">🐾</div><div class="font-pixel text-[8px] text-[#ff5fa2] mt-2 text-center px-2">PASTE PET PHOTO OR LINK</div>';
            }
            hero.appendChild(photoBox);

            // Pet Details
            const info = el('div', 'space-y-2');
            info.appendChild(el('div', 'font-pixel text-sm text-[#39ff14]', d.name || 'Adoptable Dog'));

            const metaGrid = el('div', 'grid grid-cols-1 gap-1 text-xs');
            if (d.breed)    metaGrid.appendChild(el('div', 'text-cyan-200', '🐕 Breed: ' + d.breed));
            if (d.age)      metaGrid.appendChild(el('div', 'text-yellow-200', '🎂 Age / Size: ' + d.age));
            if (d.location) metaGrid.appendChild(el('div', 'text-pink-200', '📍 Shelter / Location: ' + d.location));
            info.appendChild(metaGrid);

            const tagList = String(d.tags || '').split(',').map(s => s.trim()).filter(Boolean);
            if (tagList.length) {
                const tagWrap = el('div', 'flex flex-wrap gap-1.5 pt-0.5');
                tagList.forEach(t => {
                    tagWrap.appendChild(el('span', 'font-silk text-[10px] px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-400/50 text-[#00f3ff]', t));
                });
                info.appendChild(tagWrap);
            }
            info.appendChild(el('p', 'text-xs text-gray-200 leading-relaxed pt-1', d.description || ''));
            hero.appendChild(info);
            this.container.appendChild(hero);

            // === LIVE LINK PREVIEW CARD ===
            const cleanUrl = safeUrl(d.url);
            if (cleanUrl) {
                const domain = d.previewSite || hostOf(cleanUrl);
                const prevWrap = el('a', 'block rounded-lg border-2 border-[#39ff14]/70 hover:border-[#39ff14] bg-[#07151c] p-3 transition no-underline');
                prevWrap.href = cleanUrl;
                prevWrap.target = '_blank';
                prevWrap.rel = 'noopener noreferrer';

                const pHead = el('div', 'flex items-center justify-between gap-2 mb-2');
                const domRow = el('div', 'flex items-center gap-2 min-w-0');
                const fav = document.createElement('img');
                fav.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(hostOf(cleanUrl)) + '&sz=64';
                fav.alt = '';
                fav.referrerPolicy = 'no-referrer';
                fav.className = 'w-4 h-4 rounded-sm shrink-0';
                fav.onerror = () => { fav.style.display = 'none'; };
                domRow.appendChild(fav);
                domRow.appendChild(el('span', 'font-pixel text-[8px] text-[#39ff14] truncate', 'LINK PREVIEW // ' + domain.toUpperCase()));
                pHead.appendChild(domRow);
                pHead.appendChild(el('span', 'font-pixel text-[8px] px-2 py-0.5 rounded bg-[#39ff14] text-black shrink-0', 'VISIT LISTING ↗'));
                prevWrap.appendChild(pHead);

                const pBody = el('div', 'flex items-start gap-3');
                if (safeUrl(d.previewImage)) {
                    const pImg = document.createElement('img');
                    pImg.src = safeUrl(d.previewImage);
                    pImg.alt = 'Listing preview';
                    pImg.referrerPolicy = 'no-referrer';
                    pImg.className = 'w-20 h-20 rounded border border-cyan-400/50 object-cover shrink-0';
                    pImg.onerror = () => { pImg.style.display = 'none'; };
                    pBody.appendChild(pImg);
                }
                const pTxt = el('div', 'min-w-0 space-y-1');
                pTxt.appendChild(el('div', 'font-pixel text-[9px] text-white leading-snug', d.previewTitle || ('Adopt ' + (d.name || 'this pet') + ' on ' + domain)));
                pTxt.appendChild(el('div', 'text-[11px] text-gray-300 leading-snug', d.previewDesc || 'Click to open the full real-life adoption profile.'));
                pTxt.appendChild(el('div', 'text-[10px] text-cyan-400 truncate font-mono', cleanUrl));
                pBody.appendChild(pTxt);
                prevWrap.appendChild(pBody);

                this.container.appendChild(prevWrap);
            }

            // Action Footer (Edit button + Copy link + Digital Adopt Pod)
            const foot = el('div', 'flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-cyan-500/30');
            const editBtn = btn('✏️ EDIT SPOTLIGHT (ADMIN)', 'border-[#fff01f] text-[#fff01f] hover:bg-[#fff01f] hover:text-black');
            editBtn.addEventListener('click', () => {
                if (!this.isAdminUnlocked()) {
                    this.showUnlockPrompt();
                } else {
                    this.editing = true;
                    this.render();
                }
            });
            foot.appendChild(editBtn);

            const podBtn = btn('🛸 VIRTUAL CRITTER POD', 'border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff] hover:text-black');
            podBtn.addEventListener('click', () => { host.open('win-adopt'); });
            foot.appendChild(podBtn);
            this.container.appendChild(foot);
            return;
        }

        // === ADMIN EDITOR MODE ===
        const form = el('div', 'space-y-2.5 bg-[#090e1f] border border-[#fff01f]/60 rounded-lg p-3');
        form.appendChild(el('div', 'font-pixel text-[9px] text-[#fff01f]', '🛠️ CREW SPOTLIGHT EDITOR // PASTE ADOPTION LINK & DETAILS'));

        const makeField = (labelText, key, placeholder, isTextarea) => {
            const wrap = el('div', 'space-y-1');
            wrap.appendChild(el('label', 'block font-silk text-[10px] text-cyan-300', labelText));
            const inp = document.createElement(isTextarea ? 'textarea' : 'input');
            inp.className = 'w-full bg-[#050814] border border-cyan-500/50 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#00f3ff]';
            if (isTextarea) inp.rows = 3;
            inp.placeholder = placeholder;
            inp.value = d[key] || '';
            wrap.appendChild(inp);
            return { wrap, inp };
        };

        const fHeadline = makeField('Spotlight Banner Headline', 'headline', "This Month's Spotlight For Adoptable Pet!", false);
        form.appendChild(fHeadline.wrap);

        // URL row + Fetch Live Preview button
        const urlWrap = el('div', 'space-y-1');
        urlWrap.appendChild(el('label', 'block font-silk text-[10px] text-[#39ff14]', 'Adoption Website URL (Copy & Paste from Petfinder, Adopt-a-Pet, Local Rescue, etc.)'));
        const urlRow = el('div', 'flex flex-wrap gap-1.5');
        const urlInp = document.createElement('input');
        urlInp.type = 'url';
        urlInp.className = 'flex-1 min-w-[200px] bg-[#050814] border border-[#39ff14]/60 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#39ff14]';
        urlInp.placeholder = 'https://www.petfinder.com/dog/...';
        urlInp.value = d.url || '';
        const fetchBtn = btn('✨ FETCH LINK PREVIEW', 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black shrink-0');
        urlRow.appendChild(urlInp);
        urlRow.appendChild(fetchBtn);
        urlWrap.appendChild(urlRow);
        const fetchStatus = el('div', 'text-[10px] text-cyan-200 min-h-[14px]');
        urlWrap.appendChild(fetchStatus);
        form.appendChild(urlWrap);

        const row1 = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
        const fName  = makeField('Pet Name', 'name', 'e.g. Bella', false);
        const fBreed = makeField('Breed / Mix', 'breed', 'e.g. Boston Terrier Mix', false);
        row1.appendChild(fName.wrap); row1.appendChild(fBreed.wrap);
        form.appendChild(row1);

        const row2 = el('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
        const fAge = makeField('Age & Size', 'age', 'e.g. 1.5 Years • Small (18 lbs)', false);
        const fLoc = makeField('Shelter / Rescue & Location', 'location', 'e.g. Paws Rescue • Austin, TX', false);
        row2.appendChild(fAge.wrap); row2.appendChild(fLoc.wrap);
        form.appendChild(row2);

        const fImg  = makeField('Pet Photo URL (Optional — auto-fills from link preview if available)', 'imageUrl', 'https://.../dog-photo.jpg', false);
        const fTags = makeField('Traits / Tags (comma-separated)', 'tags', 'Friendly, Good with Kids, House-Trained', false);
        const fDesc = makeField('Description & Adoption Story', 'description', 'Tell visitors what makes this pup special and how to adopt them!', true);
        form.appendChild(fImg.wrap);
        form.appendChild(fTags.wrap);
        form.appendChild(fDesc.wrap);

        // Live preview metadata state inside editor
        let draftPreview = {
            previewTitle: d.previewTitle || '',
            previewDesc: d.previewDesc || '',
            previewImage: d.previewImage || '',
            previewSite: d.previewSite || ''
        };

        fetchBtn.addEventListener('click', async () => {
            fetchStatus.textContent = '⏳ Fetching live link preview...';
            const res = await this.fetchLinkPreview(urlInp.value);
            if (!res.ok) {
                fetchStatus.textContent = '⚠️ ' + res.error;
                return;
            }
            draftPreview = {
                previewTitle: res.previewTitle,
                previewDesc: res.previewDesc,
                previewImage: res.previewImage,
                previewSite: res.previewSite
            };
            if (!fImg.inp.value.trim() && res.previewImage) fImg.inp.value = res.previewImage;
            fetchStatus.textContent = res.fallback
                ? '✅ Link verified! (' + res.previewSite + ' — ready for custom photo & info)'
                : '✅ Live preview fetched: "' + res.previewTitle.slice(0, 60) + '"';
            host.sfx('click');
        });

        const btnRow = el('div', 'flex flex-wrap items-center gap-2 pt-2 border-t border-cyan-500/30');
        const saveBtn = btn('💾 SAVE SPOTLIGHT', 'border-[#39ff14] bg-[#39ff14]/20 text-[#39ff14] hover:bg-[#39ff14] hover:text-black');
        saveBtn.addEventListener('click', () => {
            const clean = safeUrl(urlInp.value);
            const next = {
                headline: fHeadline.inp.value.trim() || SPOTLIGHT_DEFAULT.headline,
                name: fName.inp.value.trim() || 'Featured Adoptable Dog',
                breed: fBreed.inp.value.trim(),
                age: fAge.inp.value.trim(),
                location: fLoc.inp.value.trim(),
                tags: fTags.inp.value.trim(),
                description: fDesc.inp.value.trim(),
                url: clean,
                imageUrl: safeUrl(fImg.inp.value),
                previewTitle: draftPreview.previewTitle || (clean ? 'Adopt ' + (fName.inp.value.trim() || 'this pet') + ' on ' + hostOf(clean) : ''),
                previewDesc: draftPreview.previewDesc || fDesc.inp.value.trim().slice(0, 140),
                previewImage: draftPreview.previewImage || safeUrl(fImg.inp.value),
                previewSite: draftPreview.previewSite || (clean ? hostOf(clean) : '')
            };
            this.save(next);
            this.editing = false;
            this.render();
            host.sfx('click');
            host.toast('❤️ Adoptable Pet Spotlight updated & synced to 3D stand!');
        });

        const cancelBtn = btn('CANCEL', 'border-gray-500 text-gray-300 hover:border-white hover:text-white');
        cancelBtn.addEventListener('click', () => { this.editing = false; this.render(); });

        const resetBtn = btn('RESET SAMPLE', 'border-pink-500/60 text-pink-300 hover:bg-pink-500 hover:text-black ml-auto');
        resetBtn.addEventListener('click', () => {
            this.save(SPOTLIGHT_DEFAULT);
            this.editing = false;
            this.render();
            host.toast('↺ Spotlight reset to default template.');
        });

        btnRow.appendChild(saveBtn);
        btnRow.appendChild(cancelBtn);
        btnRow.appendChild(resetBtn);
        form.appendChild(btnRow);
        this.container.appendChild(form);
    },
    showUnlockPrompt() {
        if (!this.container) return;
        if (this.container.querySelector('[data-spotlight-auth]')) return;
        const box = el('div', 'rounded-lg border-2 border-[#fff01f] bg-[#140a24] p-3 space-y-2');
        box.setAttribute('data-spotlight-auth', '1');
        box.appendChild(el('div', 'font-pixel text-[9px] text-[#fff01f]', '🔒 ENTER ADMIN PASSWORD TO EDIT SPOTLIGHT'));
        const row = el('div', 'flex flex-wrap gap-2');
        const pw = document.createElement('input');
        pw.type = 'password';
        pw.placeholder = 'Admin password...';
        pw.className = 'flex-1 min-w-[160px] bg-[#050814] border border-[#fff01f]/60 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none';
        const go = btn('UNLOCK', 'border-[#39ff14] text-[#39ff14] hover:bg-[#39ff14] hover:text-black');
        const msg = el('div', 'text-[10px] text-pink-400');
        const submit = async () => {
            const res = await verifySpotlightPass(pw.value.trim());
            if (res.ok) {
                this.setAdminUnlocked();
                this.editing = true;
                this.render();
                host.sfx('click');
            } else {
                msg.textContent = res.locked
                    ? `Too many attempts. Try again in ${res.waitSec}s.`
                    : (res.error || 'Incorrect password. Please try again.');
                pw.select();
            }
        };
        go.addEventListener('click', submit);
        pw.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
        row.appendChild(pw); row.appendChild(go);
        box.appendChild(row); box.appendChild(msg);
        this.container.appendChild(box);
        pw.focus();
    },
    open() { this.build(); this.data = this.load(); this.render(); host.open(this.id); }
};
window.openAdoptSpotlight = function () { AdoptSpotlight.open(); };

/* =====================================================================
   NETWORK RACK CONFIG GAME (#win-netrack / NET_RACK_OPS.EXE)
   Simple, tactile visual rack (NGFW-01 Firewall + CORE-SW-24 Switch +
   Security Shields) with live animated packet-flow simulation & CLI output!
   ===================================================================== */
const NET_VLANS = [
    { id: 10, label: 'V10:ADMIN', col: '#00f3ff' },
    { id: 20, label: 'V20:GUEST', col: '#fff01f' },
    { id: 30, label: 'V30:DMZ',   col: '#39ff14' },
    { id: 40, label: 'V40:IoT',   col: '#ff5fa2' }
];

const NET_MISSIONS = [
    {
        id: 1,
        code: 'M01',
        title: 'PERIMETER LOCKDOWN',
        brief: 'Block insecure TELNET (23) and exposed RDP (3389) on NGFW-01 while keeping HTTPS (443) and DNS (53) online!',
        reward: 35,
        showFirewall: true, showSwitch: false, showShields: false,
        initAcl: { '443': 'ALLOW', '53': 'ALLOW', '23': 'ALLOW', '3389': 'ALLOW', '22': 'DENY', '445': 'DENY' },
        initPorts: [
            { p: 1, dev: 'ADMIN PC', vlan: 10, up: true },
            { p: 2, dev: 'WEB SRV',  vlan: 30, up: true },
            { p: 3, dev: 'IGGY POD', vlan: 40, up: true },
            { p: 4, dev: 'GUEST AP', vlan: 20, up: true },
            { p: 5, dev: 'KIOSK',    vlan: 20, up: true },
            { p: 6, dev: 'WALL JCK', vlan: 10, up: false }
        ],
        initShields: { ddos: false, dhcp: false, portSec: false },
        checks: [
            { type: 'acl', port: '443',  want: 'ALLOW', msg: 'Allow HTTPS (443) so visitors can reach CyberCritters.net' },
            { type: 'acl', port: '53',   want: 'ALLOW', msg: 'Allow DNS (53) so name resolution stays online' },
            { type: 'acl', port: '23',   want: 'DENY',  msg: 'Deny TELNET (23) — plaintext remote login is unsafe!' },
            { type: 'acl', port: '3389', want: 'DENY',  msg: 'Deny RDP (3389) — stop brute-force attacks from WAN!' }
        ],
        packets: [
            { label: 'HTTPS:443', evil: false, check: (s) => s.acl['443'] === 'ALLOW', stopAt: 'fw' },
            { label: 'DNS:53',    evil: false, check: (s) => s.acl['53']  === 'ALLOW', stopAt: 'fw' },
            { label: 'TELNET:23', evil: true,  check: (s) => s.acl['23']  === 'DENY',  stopAt: 'fw' },
            { label: 'RDP:3389',  evil: true,  check: (s) => s.acl['3389']=== 'DENY',  stopAt: 'fw' },
            { label: 'HTTPS:443', evil: false, check: (s) => s.acl['443'] === 'ALLOW', stopAt: 'fw' },
            { label: 'TELNET:23', evil: true,  check: (s) => s.acl['23']  === 'DENY',  stopAt: 'fw' }
        ]
    },
    {
        id: 2,
        code: 'M02',
        title: 'CRITTER IoT VLAN SEGMENTATION',
        brief: 'A smart feeder on P3 is scanning Admin PC! Move P3 to V40:IoT, put Guest AP (P4) on V20:GUEST, keep P1 on V10:ADMIN, and SHUT down unused P6!',
        reward: 40,
        showFirewall: false, showSwitch: true, showShields: false,
        initAcl: { '443': 'ALLOW', '53': 'ALLOW', '23': 'DENY', '3389': 'DENY', '22': 'ALLOW', '445': 'DENY' },
        initPorts: [
            { p: 1, dev: 'ADMIN PC',   vlan: 10, up: true },
            { p: 2, dev: 'WEB SRV',    vlan: 30, up: true },
            { p: 3, dev: 'SMART BOWL', vlan: 10, up: true },
            { p: 4, dev: 'GUEST WIFI', vlan: 10, up: true },
            { p: 5, dev: 'PRINTER',    vlan: 40, up: true },
            { p: 6, dev: 'UNUSED JCK', vlan: 10, up: true }
        ],
        initShields: { ddos: false, dhcp: false, portSec: false },
        checks: [
            { type: 'portVlan', p: 1, want: 10,    msg: 'Keep P1 (ADMIN PC) UP on V10:ADMIN' },
            { type: 'portUp',   p: 1, want: true,  msg: 'P1 (ADMIN PC) must stay UP' },
            { type: 'portVlan', p: 3, want: 40,    msg: 'Move P3 (SMART BOWL) into isolated V40:IoT' },
            { type: 'portVlan', p: 4, want: 20,    msg: 'Move P4 (GUEST WIFI) into V20:GUEST' },
            { type: 'portUp',   p: 6, want: false, msg: 'Shut down unused wall jack P6 (SHUT)' }
        ],
        packets: [
            { label: 'ADMIN LAN',  evil: false, check: (s) => s.ports[0].up && s.ports[0].vlan === 10, stopAt: 'sw' },
            { label: 'IoT SCAN',   evil: true,  check: (s) => s.ports[2].vlan === 40,                  stopAt: 'sw' },
            { label: 'GUEST WEB',  evil: false, check: (s) => s.ports[3].up && s.ports[3].vlan === 20, stopAt: 'sw' },
            { label: 'ROGUE PLUG', evil: true,  check: (s) => !s.ports[5].up,                          stopAt: 'sw' },
            { label: 'IoT TELEM',  evil: false, check: (s) => s.ports[2].up && s.ports[2].vlan === 40, stopAt: 'sw' }
        ]
    },
    {
        id: 3,
        code: 'M03',
        title: 'RANSOMWARE WORM CONTAINMENT',
        brief: 'SMB worm spotted on Kiosk P5! Block SMB (445) & RDP (3389) at the firewall, SHUT down infected P5 on the switch, and keep HTTPS (443) + SSH (22) up!',
        reward: 45,
        showFirewall: true, showSwitch: true, showShields: false,
        initAcl: { '443': 'ALLOW', '53': 'ALLOW', '22': 'ALLOW', '23': 'DENY', '3389': 'ALLOW', '445': 'ALLOW' },
        initPorts: [
            { p: 1, dev: 'ADMIN PC',   vlan: 10, up: true },
            { p: 2, dev: 'WEB SRV',    vlan: 30, up: true },
            { p: 3, dev: 'IGGY POD',   vlan: 40, up: true },
            { p: 4, dev: 'GUEST WIFI', vlan: 20, up: true },
            { p: 5, dev: 'INFECTED!',  vlan: 10, up: true },
            { p: 6, dev: 'BACKUP NAS', vlan: 10, up: true }
        ],
        initShields: { ddos: false, dhcp: false, portSec: false },
        checks: [
            { type: 'acl',    port: '445',  want: 'DENY',  msg: 'Deny SMB (445) to halt lateral ransomware spread' },
            { type: 'acl',    port: '3389', want: 'DENY',  msg: 'Deny RDP (3389) to stop remote hijacking' },
            { type: 'acl',    port: '443',  want: 'ALLOW', msg: 'Keep HTTPS (443) ALLOWED for users' },
            { type: 'acl',    port: '22',   want: 'ALLOW', msg: 'Keep SSH (22) ALLOWED for incident response' },
            { type: 'portUp', p: 5,         want: false,   msg: 'Quarantine infected Kiosk P5 (toggle to SHUT)' },
            { type: 'portUp', p: 6,         want: true,    msg: 'Keep Backup NAS (P6) UP for recovery' }
        ],
        packets: [
            { label: 'SMB:445 WORM', evil: true,  check: (s) => s.acl['445'] === 'DENY',  stopAt: 'fw' },
            { label: 'HTTPS:443',    evil: false, check: (s) => s.acl['443'] === 'ALLOW', stopAt: 'fw' },
            { label: 'KIOSK SPREAD', evil: true,  check: (s) => !s.ports[4].up,           stopAt: 'sw' },
            { label: 'SSH:22 OPS',   evil: false, check: (s) => s.acl['22']  === 'ALLOW', stopAt: 'fw' },
            { label: 'RDP:3389',     evil: true,  check: (s) => s.acl['3389']=== 'DENY',  stopAt: 'fw' },
            { label: 'NAS SYNC',     evil: false, check: (s) => s.ports[5].up,            stopAt: 'sw' }
        ]
    },
    {
        id: 4,
        code: 'M04',
        title: 'ZERO-TRUST DMZ LAUNCH',
        brief: 'Publish our new Web Server (P2) safely in V30:DMZ! Allow HTTPS (443), deny plaintext HTTP (80) & TELNET (23), and enable DDoS Rate Limiting!',
        reward: 50,
        showFirewall: true, showSwitch: true, showShields: true,
        initAcl: { '443': 'DENY', '80': 'ALLOW', '53': 'ALLOW', '23': 'ALLOW', '3389': 'DENY', '445': 'DENY' },
        initPorts: [
            { p: 1, dev: 'ADMIN PC',   vlan: 10, up: true },
            { p: 2, dev: 'WEB SERVER', vlan: 10, up: true },
            { p: 3, dev: 'IGGY POD',   vlan: 40, up: true },
            { p: 4, dev: 'GUEST WIFI', vlan: 20, up: true },
            { p: 5, dev: 'SOC SIEM',   vlan: 10, up: true },
            { p: 6, dev: 'SPARE',      vlan: 20, up: false }
        ],
        initShields: { ddos: false, dhcp: true, portSec: false },
        checks: [
            { type: 'portVlan', p: 2, want: 30,     msg: 'Assign P2 (WEB SERVER) to V30:DMZ (never Admin VLAN!)' },
            { type: 'portUp',   p: 2, want: true,   msg: 'Keep P2 (WEB SERVER) UP' },
            { type: 'acl',      port: '443', want: 'ALLOW', msg: 'Allow encrypted HTTPS (443) traffic' },
            { type: 'acl',      port: '80',  want: 'DENY',  msg: 'Deny unencrypted plaintext HTTP (80)' },
            { type: 'acl',      port: '23',  want: 'DENY',  msg: 'Deny TELNET (23)' },
            { type: 'shield',   key: 'ddos', want: true,    msg: 'Enable DDoS RATE LIMIT shield on NGFW-01' }
        ],
        packets: [
            { label: 'HTTPS->DMZ', evil: false, check: (s) => s.acl['443'] === 'ALLOW' && s.ports[1].up && s.ports[1].vlan === 30, stopAt: 'sw' },
            { label: 'HTTP:80',    evil: true,  check: (s) => s.acl['80'] === 'DENY',  stopAt: 'fw' },
            { label: 'BOTNET DDoS',evil: true,  check: (s) => !!s.shields.ddos,        stopAt: 'fw' },
            { label: 'TELNET:23',  evil: true,  check: (s) => s.acl['23'] === 'DENY',  stopAt: 'fw' },
            { label: 'HTTPS->DMZ', evil: false, check: (s) => s.acl['443'] === 'ALLOW' && s.ports[1].vlan === 30, stopAt: 'sw' }
        ]
    },
    {
        id: 5,
        code: 'M05',
        title: 'ROGUE SWITCH & DHCP SPOOF',
        brief: 'An attacker plugged a rogue router into P6 trying to spoof DHCP! Turn ON DHCP Snooping & Port Security (MAC Lock), SHUT P6, and deny SMB (445)!',
        reward: 55,
        showFirewall: true, showSwitch: true, showShields: true,
        initAcl: { '443': 'ALLOW', '53': 'ALLOW', '23': 'DENY', '3389': 'DENY', '445': 'ALLOW', '22': 'ALLOW' },
        initPorts: [
            { p: 1, dev: 'ADMIN PC',   vlan: 10, up: true },
            { p: 2, dev: 'WEB SERVER', vlan: 30, up: true },
            { p: 3, dev: 'IGGY POD',   vlan: 40, up: true },
            { p: 4, dev: 'GUEST WIFI', vlan: 20, up: true },
            { p: 5, dev: 'DHCP SRV',   vlan: 10, up: true },
            { p: 6, dev: 'ROGUE BOX!', vlan: 10, up: true }
        ],
        initShields: { ddos: true, dhcp: false, portSec: false },
        checks: [
            { type: 'shield', key: 'dhcp',    want: true,  msg: 'Enable DHCP SNOOPING on CORE-SW-24' },
            { type: 'shield', key: 'portSec', want: true,  msg: 'Enable PORT SECURITY (MAC Lock) on CORE-SW-24' },
            { type: 'portUp', p: 6,           want: false, msg: 'Shut down rogue jack P6 (SHUT)' },
            { type: 'acl',    port: '445',    want: 'DENY',  msg: 'Deny SMB (445) across perimeter' },
            { type: 'acl',    port: '53',     want: 'ALLOW', msg: 'Keep DNS (53) ALLOWED' }
        ],
        packets: [
            { label: 'DHCP SPOOF', evil: true,  check: (s) => !!s.shields.dhcp,    stopAt: 'sw' },
            { label: 'MAC FLOOD',  evil: true,  check: (s) => !!s.shields.portSec, stopAt: 'sw' },
            { label: 'ROGUE P6',   evil: true,  check: (s) => !s.ports[5].up,      stopAt: 'sw' },
            { label: 'DNS:53 OK',  evil: false, check: (s) => s.acl['53'] === 'ALLOW', stopAt: 'fw' },
            { label: 'SMB:445',    evil: true,  check: (s) => s.acl['445'] === 'DENY', stopAt: 'fw' }
        ]
    },
    {
        id: 6,
        code: 'M06',
        title: 'SOC BOSS WAVE: FULL RACK OPS!',
        brief: 'Red Team full-scale assault! Allow HTTPS (443) & DNS (53); Deny TELNET (23), RDP (3389) & SMB (445); Route P2->V30:DMZ, P3->V40:IoT, SHUT P6; Enable ALL 3 Shields!',
        reward: 80,
        showFirewall: true, showSwitch: true, showShields: true,
        initAcl: { '443': 'DENY', '53': 'ALLOW', '23': 'ALLOW', '3389': 'ALLOW', '445': 'ALLOW', '22': 'ALLOW' },
        initPorts: [
            { p: 1, dev: 'ADMIN PC',   vlan: 10, up: true },
            { p: 2, dev: 'WEB SERVER', vlan: 10, up: true },
            { p: 3, dev: 'IGGY POD',   vlan: 10, up: true },
            { p: 4, dev: 'GUEST WIFI', vlan: 20, up: true },
            { p: 5, dev: 'SOC SIEM',   vlan: 10, up: true },
            { p: 6, dev: 'INTRUDER!',  vlan: 10, up: true }
        ],
        initShields: { ddos: false, dhcp: false, portSec: false },
        checks: [
            { type: 'acl',      port: '443',  want: 'ALLOW', msg: 'Allow HTTPS (443)' },
            { type: 'acl',      port: '53',   want: 'ALLOW', msg: 'Allow DNS (53)' },
            { type: 'acl',      port: '23',   want: 'DENY',  msg: 'Deny TELNET (23)' },
            { type: 'acl',      port: '3389', want: 'DENY',  msg: 'Deny RDP (3389)' },
            { type: 'acl',      port: '445',  want: 'DENY',  msg: 'Deny SMB (445)' },
            { type: 'portVlan', p: 2, want: 30,    msg: 'Move P2 (WEB SERVER) to V30:DMZ' },
            { type: 'portVlan', p: 3, want: 40,    msg: 'Move P3 (IGGY POD) to V40:IoT' },
            { type: 'portUp',   p: 6, want: false, msg: 'SHUT down Intruder Port P6' },
            { type: 'shield',   key: 'ddos',    want: true, msg: 'Enable DDoS RATE LIMIT' },
            { type: 'shield',   key: 'dhcp',    want: true, msg: 'Enable DHCP SNOOPING' },
            { type: 'shield',   key: 'portSec', want: true, msg: 'Enable PORT SECURITY' }
        ],
        packets: [
            { label: 'DDoS FLOOD', evil: true,  check: (s) => !!s.shields.ddos,        stopAt: 'fw' },
            { label: 'HTTPS->DMZ', evil: false, check: (s) => s.acl['443'] === 'ALLOW' && s.ports[1].vlan === 30, stopAt: 'sw' },
            { label: 'TELNET:23',  evil: true,  check: (s) => s.acl['23'] === 'DENY',  stopAt: 'fw' },
            { label: 'SMB:445',    evil: true,  check: (s) => s.acl['445'] === 'DENY', stopAt: 'fw' },
            { label: 'DHCP SPOOF', evil: true,  check: (s) => !!s.shields.dhcp && !!s.shields.portSec, stopAt: 'sw' },
            { label: 'IoT ISOLAT', evil: true,  check: (s) => s.ports[2].vlan === 40 && !s.ports[5].up, stopAt: 'sw' },
            { label: 'DNS:53 OK',  evil: false, check: (s) => s.acl['53'] === 'ALLOW', stopAt: 'fw' }
        ]
    }
];

const ACL_NAMES = {
    '443':  'HTTPS (Web TLS)',
    '80':   'HTTP (Plaintext)',
    '53':   'DNS (Lookup)',
    '22':   'SSH (Admin)',
    '23':   'TELNET (Legacy)',
    '3389': 'RDP (Remote)',
    '445':  'SMB (File Share)'
};

const NetworkRackGame = {
    id: 'win-netrack',
    levelIdx: 0,
    cleared: {},
    state: null,
    simPackets: [],
    sparks: [],
    simActive: false,
    raf: null,
    lastTs: 0,
    cliLog: 'NGFW-01# show running-config // Ready for operator commands...',
    loadMission(idx) {
        this.levelIdx = clamp(idx, 0, NET_MISSIONS.length - 1);
        const m = NET_MISSIONS[this.levelIdx];
        this.state = {
            acl: Object.assign({}, m.initAcl),
            ports: m.initPorts.map(p => Object.assign({}, p)),
            shields: Object.assign({}, m.initShields)
        };
        this.simPackets = [];
        this.sparks = [];
        this.simActive = false;
        this.cliLog = `rack-ops(${m.code})# Mission loaded: ${m.title}`;
        this.renderControls();
        if (this.resultBox) {
            this.resultBox.className = 'rounded border border-cyan-500/40 bg-[#060f1d] p-2.5 text-xs text-cyan-200';
            this.resultBox.textContent = 'Configure the rack units above, then click ▶ DEPLOY & RUN PACKET TEST to verify live traffic!';
        }
    },
    evaluate() {
        const m = NET_MISSIONS[this.levelIdx];
        const fails = [];
        m.checks.forEach(c => {
            if (c.type === 'acl' && this.state.acl[c.port] !== c.want) fails.push(c.msg);
            if (c.type === 'portVlan') {
                const pt = this.state.ports.find(x => x.p === c.p);
                if (!pt || pt.vlan !== c.want) fails.push(c.msg);
            }
            if (c.type === 'portUp') {
                const pt = this.state.ports.find(x => x.p === c.p);
                if (!pt || pt.up !== c.want) fails.push(c.msg);
            }
            if (c.type === 'shield' && !!this.state.shields[c.key] !== c.want) fails.push(c.msg);
        });
        return fails;
    },
    runPacketTest() {
        const m = NET_MISSIONS[this.levelIdx];
        const fails = this.evaluate();
        this.simPackets = [];
        this.sparks = [];
        this.simActive = true;
        host.sfx('click');

        m.packets.forEach((pk, i) => {
            const ok = pk.check(this.state);
            // X coordinates on 580px canvas: WAN=52, FW=205, SW=375, DEST=525
            const targetX = pk.evil
                ? (ok ? (pk.stopAt === 'fw' ? 195 : 365) : 520)
                : (ok ? 520 : (pk.stopAt === 'fw' ? 195 : 365));
            this.simPackets.push({
                label: pk.label,
                evil: pk.evil,
                ok: ok,
                x: 42 - i * 82,
                y: 52 + (i % 3) * 18,
                targetX: targetX,
                speed: 235,
                done: false
            });
        });

        this.cliLog = 'NGFW-01# commit && test-packet-flow --live // ' + (fails.length ? fails.length + ' issue(s) found' : 'ALL CHECKS PASSED!');
        if (this.cliEl) this.cliEl.textContent = this.cliLog;

        if (!fails.length) {
            this.cleared[m.id] = true;
            const paid = host.claim('netrack_m' + m.id, m.reward);
            const clearedCount = Object.keys(this.cleared).length;
            this.resultBox.className = 'rounded border-2 border-[#39ff14] bg-[#082214] p-2.5 space-y-2';
            this.resultBox.innerHTML = '';
            const hdr = el('div', 'font-pixel text-[9px] text-[#39ff14]',
                `✅ ${m.code} CLEARED! PACKET FLOW SECURE! ${paid ? '(+' + paid + ' BITZ!)' : '(ALREADY CLAIMED)'}`);
            this.resultBox.appendChild(hdr);
            this.resultBox.appendChild(el('div', 'text-xs text-cyan-100',
                clearedCount === NET_MISSIONS.length
                    ? '🏆 ALL 6 NETWORK RACK MISSIONS MASTERED! You earned Certified Critter Net-Eng status!'
                    : `All legitimate traffic delivered and every attack blocked cleanly! (${clearedCount}/${NET_MISSIONS.length} missions complete)`));
            const auditRes = this.exportAuditTxt(m, fails);
            if (auditRes && auditRes.ok) {
                this.resultBox.appendChild(el('div', 'font-mono text-[10px] text-[#00f3ff]',
                    '📄 Audit saved to CritterOS Desktop: ' + auditRes.name + (auditRes.queued ? ' (queued for PC boot)' : '')));
            }
            const btnRow = el('div', 'flex flex-wrap gap-2 pt-1');
            if (this.levelIdx < NET_MISSIONS.length - 1) {
                const nextB = btn('NEXT MISSION ▶', 'border-[#39ff14] bg-[#39ff14]/20 text-[#39ff14] hover:bg-[#39ff14] hover:text-black');
                nextB.addEventListener('click', () => this.loadMission(this.levelIdx + 1));
                btnRow.appendChild(nextB);
            }

            this.resultBox.appendChild(btnRow);
            host.toast('🔌 Rack Mission ' + m.code + ' Cleared & Audit .txt sent to CritterOS!');
        } else {
            this.resultBox.className = 'rounded border-2 border-[#ff2e63] bg-[#240a16] p-2.5 space-y-1';
            this.resultBox.innerHTML = '';
            this.resultBox.appendChild(el('div', 'font-pixel text-[9px] text-[#ff5fa2]', `⚠️ CONFIG NEEDS ${fails.length} FIX${fails.length > 1 ? 'ES' : ''}:`));
            fails.slice(0, 4).forEach(f => {
                this.resultBox.appendChild(el('div', 'text-xs text-yellow-200', '• ' + f));
            });
        }
        this.renderMissionBar();
    },
    exportAuditTxt(mission, fails) {
        const m = mission || NET_MISSIONS[this.levelIdx];
        const fl = fails || this.evaluate();
        const now = new Date();
        const stamp = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
        const fname = 'NetRack-Audit-' + m.code + '.txt';
        const aclLines = Object.keys(this.state.acl).map(p => '  PORT ' + p.padEnd(5) + ' -> ' + this.state.acl[p]).join('\n');
        const portLines = this.state.ports.map(p => '  Gi0/' + p.p + ' (' + p.dev.padEnd(14) + ') | VLAN ' + String(p.vlan).padEnd(3) + ' | ' + (p.up ? 'LINK UP' : 'SHUTDOWN')).join('\n');
        const shieldLines = Object.keys(this.state.shields).map(k => '  ' + k.toUpperCase().padEnd(10) + ': ' + (this.state.shields[k] ? 'ENABLED' : 'DISABLED')).join('\n');
        const report = [
            '================================================================',
            '  CYBERCRITTERS // 6U NETWORK RACK CONFIGURATION AUDIT REPORT',
            '================================================================',
            'Timestamp : ' + stamp,
            'Mission   : ' + m.code + ' — ' + m.title,
            'Result    : ' + (fl.length ? ('FAILED (' + fl.length + ' finding(s))') : 'PASS — ZERO-TRUST VERIFIED'),
            '',
            '[1] PERIMETER FIREWALL ACL TABLE (PAW-NGFW-01)',
            aclLines,
            '',
            '[2] CORE SWITCH PORT & VLAN ALLOCATION (CORE-SW-10G)',
            portLines,
            '',
            '[3] ACTIVE DEFENSE MODULES',
            shieldLines,
            '',
            '[4] AUDIT FINDINGS',
            fl.length ? fl.map(x => '  [FAIL] ' + x).join('\n') : '  [PASS] All ACL, VLAN, port state, and IPS checks passed.',
            '================================================================'
        ].join('\n');
        if (typeof window.critterOSWriteDesktopFile === 'function') {
            window.critterOSWriteDesktopFile('Rack-Audit-History.txt',
                '[' + stamp + '] 6U NET RACK AUDIT (' + m.code + '): ' + (fl.length ? 'FAIL (' + fl.length + ')' : 'PASS') + ' -> ' + fname,
                { append: true, separator: '\n' });
            return window.critterOSWriteDesktopFile(fname, report, { append: false });
        }
        return { ok: false, error: 'unavailable' };
    },
    build() {
        const win = makeWindow(this.id, '🔌', 'NET_RACK_OPS.EXE // FIREWALL & SWITCH LAB',
                               'top-10 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[740px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'y2k-body cc-net-body';

        // Unified CyberCritters 2.0 Enterprise Header
        const hdr = el('div', 'cc-ui-hdr');
        const hLeft = el('div', '');
        hLeft.appendChild(el('div', 'cc-ui-eyebrow', '6U WALL RACK // ENTERPRISE NETWORK LAB'));
        hLeft.appendChild(el('div', 'cc-ui-title', 'FIREWALL & SWITCH OPERATIONS'));
        hdr.appendChild(hLeft);
        hdr.appendChild(el('span', 'cc-ui-pill is-cyan', '● LINK READY'));
        b.appendChild(hdr);

        // Top mission selector strip
        this.missionBar = el('div', 'cc-net-missionbar');
        b.appendChild(this.missionBar);

        // Mission briefing banner
        this.briefBox = el('div', 'cc-net-brief');
        b.appendChild(this.briefBox);

        // Animated Live Packet Flow Canvas
        const cvWrap = el('div', 'cc-net-canvas-wrap');
        this.cv = document.createElement('canvas');
        this.cv.width = 580; this.cv.height = 132;
        this.cv.className = 'w-full h-auto block';
        cvWrap.appendChild(this.cv);
        b.appendChild(cvWrap);

        // Dynamic tactile rack controls (Firewall + Switch + Shields)
        this.controlsWrap = el('div', 'cc-net-units');
        b.appendChild(this.controlsWrap);

        // Live CLI echo strip
        this.cliEl = el('div', 'cc-net-cli', this.cliLog);
        b.appendChild(this.cliEl);

        // Action row
        const actRow = el('div', 'cc-ui-actions');
        const testBtn = el('button', 'cc-ui-cta cc-ui-cta--lime', '▶ DEPLOY & RUN PACKET TEST');
        testBtn.type = 'button';
        testBtn.addEventListener('click', () => this.runPacketTest());
        const resetBtn = el('button', 'cc-ui-cta cc-ui-cta--ghost', '↺ RESET LEVEL');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', () => this.loadMission(this.levelIdx));
        actRow.appendChild(testBtn); actRow.appendChild(resetBtn);
        b.appendChild(actRow);

        // Checklist feedback box
        this.resultBox = el('div', 'rounded border border-cyan-500/40 bg-[#060f1d] p-2.5 text-xs text-cyan-200');
        b.appendChild(this.resultBox);

        this.loadMission(0);
        return win;
    },
    renderMissionBar() {
        if (!this.missionBar) return;
        this.missionBar.innerHTML = '';
        const pills = el('div', 'flex flex-wrap gap-1.5');
        NET_MISSIONS.forEach((m, idx) => {
            const on = idx === this.levelIdx;
            const done = !!this.cleared[m.id];
            const pb = el('button', 'cc-net-pill' + (on ? ' is-active' : (done ? ' is-done' : '')), (done ? '✓ ' : '') + m.code);
            pb.type = 'button';
            pb.addEventListener('click', () => this.loadMission(idx));
            pills.appendChild(pb);
        });
        this.missionBar.appendChild(pills);
        const prog = el('div', 'cc-ui-pill is-amber',
            `CLEARED ${Object.keys(this.cleared).length}/${NET_MISSIONS.length}`);
        this.missionBar.appendChild(prog);
    },
    renderControls() {
        this.renderMissionBar();
        const m = NET_MISSIONS[this.levelIdx];
        this.briefBox.innerHTML = '';
        this.briefBox.appendChild(el('div', 'cc-net-brief-title', `${m.code} // ${m.title}`));
        this.briefBox.appendChild(el('div', 'cc-net-brief-text', m.brief));

        this.controlsWrap.innerHTML = '';
        if (this.cliEl) this.cliEl.textContent = this.cliLog;

        // 1U: NGFW-01 FIREWALL ACL PANEL
        if (m.showFirewall) {
            const fwBox = el('div', 'cc-net-unit is-fw');
            const fHead = el('div', 'cc-net-unit-hdr');
            fHead.appendChild(el('span', 'cc-net-unit-tag is-fw', '1U · NGFW-01'));
            fHead.appendChild(el('span', 'cc-net-unit-sub', 'PERIMETER FIREWALL ACL — TAP TO TOGGLE'));
            fwBox.appendChild(fHead);
            const grid = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2');
            Object.keys(this.state.acl).forEach(port => {
                const allow = this.state.acl[port] === 'ALLOW';
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'cc-net-acl-card' + (allow ? ' is-allow' : ' is-deny');
                const lft = el('div', '');
                lft.appendChild(el('div', 'cc-net-port-lbl', 'PORT ' + port));
                lft.appendChild(el('div', 'cc-net-port-sub', ACL_NAMES[port] || 'TCP/UDP'));
                const badge = el('span', 'cc-net-state-badge ' + (allow ? 'is-allow' : 'is-deny'), allow ? 'ALLOW' : 'DENY');
                card.appendChild(lft); card.appendChild(badge);
                card.addEventListener('click', () => {
                    this.state.acl[port] = allow ? 'DENY' : 'ALLOW';
                    this.cliLog = `NGFW-01(config)# access-list 101 ${this.state.acl[port].toLowerCase()} tcp any any eq ${port}`;
                    host.sfx('click');
                    this.renderControls();
                });
                grid.appendChild(card);
            });
            fwBox.appendChild(grid);
            this.controlsWrap.appendChild(fwBox);
        }

        // 2U: CORE-SW-24 MANAGED SWITCH PORT & VLAN BAY
        if (m.showSwitch) {
            const swBox = el('div', 'cc-net-unit is-sw');
            const sHead = el('div', 'cc-net-unit-hdr');
            sHead.appendChild(el('span', 'cc-net-unit-tag is-sw', '2U · CORE-SW-24'));
            sHead.appendChild(el('span', 'cc-net-unit-sub', 'MANAGED VLAN & PORT ISOLATION'));
            swBox.appendChild(sHead);
            const grid = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2');
            this.state.ports.forEach(pt => {
                const vInfo = NET_VLANS.find(v => v.id === pt.vlan) || NET_VLANS[0];
                const card = el('div', 'cc-net-sw-card' + (pt.up ? '' : ' is-shut'));
                card.style.borderColor = pt.up ? (vInfo.col + '88') : '';
                const top = el('div', 'flex items-center justify-between gap-1');
                top.appendChild(el('span', 'cc-net-port-lbl', `Gi0/${pt.p}`));
                const stBtn = document.createElement('button');
                stBtn.type = 'button';
                stBtn.className = 'cc-net-state-badge ' + (pt.up ? 'is-allow' : 'is-deny');
                stBtn.textContent = pt.up ? '● UP' : '✕ SHUT';
                stBtn.addEventListener('click', () => {
                    pt.up = !pt.up;
                    this.cliLog = `CORE-SW-24(config-if)# interface Gi0/${pt.p} -> ${pt.up ? 'no shutdown' : 'shutdown'}`;
                    host.sfx('click');
                    this.renderControls();
                });
                top.appendChild(stBtn);
                card.appendChild(top);
                card.appendChild(el('div', 'cc-net-port-sub truncate', pt.dev));

                const vBtn = document.createElement('button');
                vBtn.type = 'button';
                vBtn.className = 'cc-net-vlan-btn';
                vBtn.style.cssText = `background:${vInfo.col}1f;border-color:${vInfo.col}aa;color:${vInfo.col};`;
                vBtn.textContent = vInfo.label + ' ↻';
                vBtn.addEventListener('click', () => {
                    const idx = NET_VLANS.findIndex(v => v.id === pt.vlan);
                    const nextV = NET_VLANS[(idx + 1) % NET_VLANS.length];
                    pt.vlan = nextV.id;
                    this.cliLog = `CORE-SW-24(config-if)# int Gi0/${pt.p} -> switchport access vlan ${nextV.id}`;
                    host.sfx('click');
                    this.renderControls();
                });
                card.appendChild(vBtn);
                grid.appendChild(card);
            });
            swBox.appendChild(grid);
            this.controlsWrap.appendChild(swBox);
        }

        // 3U: IDS/IPS & SWITCH SECURITY SHIELDS
        if (m.showShields) {
            const shBox = el('div', 'cc-net-unit is-ids');
            const shHead = el('div', 'cc-net-unit-hdr');
            shHead.appendChild(el('span', 'cc-net-unit-tag is-ids', '3U · IDS-02'));
            shHead.appendChild(el('span', 'cc-net-unit-sub', 'ACTIVE IPS & L2 PROTECTION SHIELDS'));
            shBox.appendChild(shHead);
            const row = el('div', 'grid grid-cols-1 sm:grid-cols-3 gap-2');
            const defs = [
                { key: 'ddos',    name: 'DDoS RATE LIMIT', cli: 'ngfw dos-policy rate-limit enable' },
                { key: 'dhcp',    name: 'DHCP SNOOPING',   cli: 'ip dhcp snooping vlan 10,20,30,40' },
                { key: 'portSec', name: 'PORT SECURITY',   cli: 'switchport port-security mac-address sticky' }
            ];
            defs.forEach(d => {
                const on = !!this.state.shields[d.key];
                const b2 = document.createElement('button');
                b2.type = 'button';
                b2.className = 'cc-net-shield-btn' + (on ? ' is-on' : '');
                b2.textContent = (on ? '🛡️ ' : '○ ') + d.name + (on ? ' · ON' : ' · OFF');
                b2.addEventListener('click', () => {
                    this.state.shields[d.key] = !on;
                    this.cliLog = `IDS-02(config)# ${this.state.shields[d.key] ? '' : 'no '}${d.cli}`;
                    host.sfx('click');
                    this.renderControls();
                });
                row.appendChild(b2);
            });
            shBox.appendChild(row);
            this.controlsWrap.appendChild(shBox);
        }
    },
    drawCanvas(ts, dt) {
        if (!this.cv) return;
        const ctx = this.cv.getContext('2d');
        const W = 580, H = 132;
        ctx.fillStyle = '#040914';
        ctx.fillRect(0, 0, W, H);

        // Subtle grid
        ctx.strokeStyle = 'rgba(0,243,255,0.08)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
        for (let gy = 0; gy < H; gy += 28) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

        // Connecting fiber links
        ctx.strokeStyle = '#1e3a5f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(58, 66); ctx.lineTo(520, 66);
        ctx.stroke();

        // Animated fiber pulse line
        const pulseX = 58 + ((ts * 0.09) % 462);
        const grad = ctx.createLinearGradient(pulseX - 30, 0, pulseX + 30, 0);
        grad.addColorStop(0, 'rgba(0,243,255,0)');
        grad.addColorStop(0.5, 'rgba(0,243,255,0.7)');
        grad.addColorStop(1, 'rgba(0,243,255,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.max(58, pulseX - 30), 66);
        ctx.lineTo(Math.min(520, pulseX + 30), 66);
        ctx.stroke();

        // 4 Topology Nodes
        const nodes = [
            { x: 52,  title: 'WAN / NET', sub: 'TRAFFIC',  col: '#94a3b8', ico: '🌐' },
            { x: 205, title: 'NGFW-01',   sub: 'FIREWALL', col: '#ff2e63', ico: '🔥' },
            { x: 375, title: 'CORE-SW24', sub: 'VLAN SW',  col: '#00f3ff', ico: '🔀' },
            { x: 525, title: 'CRIB LAN',  sub: 'DMZ/IoT',  col: '#39ff14', ico: '🐾' }
        ];
        nodes.forEach(n => {
            ctx.fillStyle = '#0a1426';
            ctx.strokeStyle = n.col;
            ctx.lineWidth = 2;
            ctx.fillRect(n.x - 42, 34, 84, 64);
            ctx.strokeRect(n.x - 42, 34, 84, 64);
            ctx.font = '18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(n.ico, n.x, 58);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px monospace';
            ctx.fillText(n.title, n.x, 76);
            ctx.fillStyle = n.col;
            ctx.font = '9px monospace';
            ctx.fillText(n.sub, n.x, 90);
        });

        // Step & draw live simulated packets
        for (let i = 0; i < this.simPackets.length; i++) {
            const p = this.simPackets[i];
            if (!p.done) {
                p.x += p.speed * dt;
                if (p.x >= p.targetX) {
                    p.x = p.targetX;
                    p.done = true;
                    const sparkCol = p.ok ? '#39ff14' : '#ff2e63';
                    const tag = p.evil
                        ? (p.ok ? '🛡️ BLOCKED!' : '💥 BREACH!')
                        : (p.ok ? '✅ OK!' : '❌ CUT OFF!');
                    this.sparks.push({ x: p.x, y: p.y - 8, life: 1.0, col: sparkCol, text: tag });
                }
            }
            if (!p.done && p.x > 16) {
                ctx.fillStyle = p.evil ? '#ff2e63' : '#00f3ff';
                ctx.fillRect(p.x - 32, p.y - 9, 64, 18);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1;
                ctx.strokeRect(p.x - 32, p.y - 9, 64, 18);
                ctx.fillStyle = '#050814';
                ctx.font = 'bold 9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(p.label.slice(0, 10), p.x, p.y + 3);
            }
        }

        // Floating sparks & result tags
        for (let i = this.sparks.length - 1; i >= 0; i--) {
            const sp = this.sparks[i];
            sp.life -= dt * 0.9;
            sp.y -= dt * 22;
            if (sp.life <= 0) { this.sparks.splice(i, 1); continue; }
            ctx.globalAlpha = Math.max(0, sp.life);
            ctx.fillStyle = sp.col;
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(sp.text, sp.x, sp.y);
            ctx.globalAlpha = 1;
        }
    },
    open() {
        this.build();
        host.open(this.id);
        if (!this.raf) {
            this.lastTs = performance.now();
            const loop = (ts) => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) { this.raf = null; return; }
                const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
                this.lastTs = ts;
                this.drawCanvas(ts, dt);
                this.raf = requestAnimationFrame(loop);
            };
            this.raf = requestAnimationFrame(loop);
        }
    }
};
const RACK_BLADES = [
    { id: 'sw1',  u: 'U42', h: '1U', name: 'CORE-SW-10G',  role: '48-Port SFP+ Fiber Core Switch', temp: 34, cpu: 22, mem: 31, net: 6.4, lat: 0.4, watts: 145, fan: 4100, ip: '10.0.0.1',   vlan: 'TRUNK 1-99', fw: 'NOS 14.8.2', col: '#00f3ff', status: 'ONLINE',     face: 'switch', bays: 24, cve: 0 },
    { id: 'fw1',  u: 'U40', h: '2U', name: 'PAW-NGFW-01',  role: 'Zero-Trust HA Perimeter NGFW',   temp: 39, cpu: 46, mem: 54, net: 4.8, lat: 0.9, watts: 210, fan: 4800, ip: '10.0.0.2',   vlan: 'WAN / DMZ',  fw: 'PAW-OS 9.4', col: '#ff00a0', status: 'PROTECTING', face: 'firewall', bays: 12, cve: 0 },
    { id: 'pp1',  u: 'U38', h: '1U', name: 'CAT6A-PATCH',  role: '24-Port Shielded Keystone Bay',  temp: 26, cpu: 2,  mem: 4,  net: 9.2, lat: 0.1, watts: 5,   fan: 0,    ip: 'L1-PASSIVE', vlan: 'STRUCTURED', fw: 'PASSIVE',    col: '#facc15', status: 'LINKED',     face: 'patch', bays: 24, cve: 0 },
    { id: 'cmpA', u: 'U34', h: '4U', name: 'CRITTER-AI-A', role: 'Dual-GPU Tensor Compute Node A', temp: 52, cpu: 76, mem: 68, net: 3.1, lat: 1.4, watts: 680, fan: 6200, ip: '10.0.10.4',  vlan: 'VLAN 10 AI', fw: 'CUDA 13.1',  col: '#39ff14', status: 'COMPUTING',  face: 'compute', bays: 8, cve: 0 },
    { id: 'cmpB', u: 'U30', h: '4U', name: 'CRITTER-AI-B', role: '3D Sim & Sandbox Node B',        temp: 47, cpu: 59, mem: 52, net: 2.5, lat: 1.2, watts: 540, fan: 5400, ip: '10.0.10.5',  vlan: 'VLAN 10 AI', fw: 'KVM 8.2',    col: '#38bdf8', status: 'ACTIVE',     face: 'compute', bays: 8, cve: 0 },
    { id: 'raid', u: 'U24', h: '4U', name: 'RAID-ZFS-01',  role: '8-Bay NVMe Gen5 ZFS Pool (96TB)',temp: 36, cpu: 24, mem: 72, net: 5.7, lat: 0.6, watts: 320, fan: 4300, ip: '10.0.20.8',  vlan: 'VLAN 20 SAN',fw: 'ZFS 2.3.1',  col: '#a855f7', status: 'SCRUB OK',   face: 'storage', bays: 8, cve: 0 },
    { id: 'ups',  u: 'U04', h: '4U', name: 'UPS-240V-PRO', role: 'Double-Conversion Sinewave UPS', temp: 29, cpu: 100,mem: 34, net: 0.2, lat: 0.2, watts: 85,  fan: 2600, ip: '10.0.0.99',  vlan: 'MGMT OOB',   fw: 'PWR 6.1',    col: '#fb923c', status: '100% CHG',   face: 'ups', bays: 6, cve: 0 }
];

const SOC_LOG_POOL = [
    ['ALLOW', '#39ff14', 'PAW-NGFW-01: TLS 1.3 mTLS handshake verified -> 10.0.10.4:443'],
    ['IDS',   '#ff00a0', 'SURICATA: Blocked port-scan probe from 185.220.x.x (Drop Rule #408)'],
    ['NET',   '#00f3ff', 'CORE-SW-10G: SFP+ uplink eth1/48 optical RX -2.1 dBm (NOMINAL)'],
    ['ZFS',   '#a855f7', 'RAID-ZFS-01: Pool tank0 scrub verified 0 checksum errors (96.0 TB)'],
    ['AI',    '#38bdf8', 'CRITTER-AI-A: Tensor queue latency 1.4ms · thermal headroom +18°C'],
    ['ALLOW', '#39ff14', 'PAW-NGFW-01: Zero-Trust device cert renewed for IGGY-BYTE_HABITAT'],
    ['PWR',   '#fb923c', 'UPS-240V-PRO: Line 239.8V 60.0Hz · Battery runtime 74 min @ 41% load'],
    ['IDS',   '#facc15', 'SIEM: Rate-limited suspicious credential spray · IP quarantined 24h']
];

const ServerRackSOC = {
    id: 'win-racksoc',
    sel: RACK_BLADES[0],
    tab: 'telemetry',
    coolMode: 'NORMAL', // NORMAL | TURBO | LIQUID
    audited: false,
    auditCount: 0,
    lastAuditFile: '',
    rebooting: Object.create(null),
    offline: Object.create(null),
    tickCount: 0,
    logs: [],
    // Pro Lab Digital Storage Oscilloscope (DSO) state
    scopeCh: { cpu: true, mem: true, net: true, pwr: true },
    scopeHold: false,
    scopePersist: true,
    scopeScale: 1,      // 1x, 2x, 4x timebase zoom
    scopeTrig: 68,      // trigger threshold %
    drillTicks: 0,      // live DDoS / Load Drill countdown ticks
    histCpu: [24, 32, 28, 41, 37, 45, 39, 52, 48, 36, 42, 34, 49, 44, 38, 33, 41, 37, 44, 40, 36, 48, 43, 39, 45, 42, 38, 47, 41, 39, 43, 40],
    histPrevCpu: [22, 30, 26, 39, 36, 42, 37, 50, 46, 35, 40, 32, 46, 42, 36, 31, 39, 35, 42, 39, 34, 46, 41, 37, 43, 40, 36, 45, 39, 37, 41, 38],
    histMem: [42, 43, 45, 44, 46, 48, 47, 50, 51, 49, 48, 50, 52, 51, 49, 47, 48, 50, 52, 53, 51, 50, 49, 51, 50, 52, 51, 53, 52, 50, 51, 52],
    histNet: [3.2, 4.1, 3.8, 5.2, 4.7, 6.1, 5.4, 6.8, 6.2, 4.9, 5.6, 5.1, 6.4, 5.8, 5.0, 4.4, 5.2, 4.9, 5.8, 6.3, 5.5, 6.9, 6.1, 5.7, 6.0, 5.4, 5.9, 6.5, 5.8, 5.3, 5.7, 6.1],
    histPwr: [48, 50, 49, 54, 52, 56, 53, 60, 58, 51, 55, 52, 59, 56, 53, 50, 54, 53, 57, 58, 55, 61, 57, 55, 58, 56, 54, 59, 56, 54, 56, 55],
    fftBins:  Array.from({ length: 24 }, (_, i) => 22 + ((i * 19) % 48)),
    fftPeaks: Array.from({ length: 24 }, (_, i) => 30 + ((i * 19) % 48)),
    topoPackets: [],
    _iv: null,

    coolDelta() {
        return this.coolMode === 'LIQUID' ? -12 : (this.coolMode === 'TURBO' ? -7 : 0);
    },

    bladeTemp(b) {
        if (this.offline[b.id]) return 22;
        const drillBump = this.drillTicks > 0 ? 7 : 0;
        return Math.max(21, b.temp + this.coolDelta() + drillBump + (this.rebooting[b.id] ? 3 : 0));
    },

    writeAuditToCritterOS(kind) {
        this.auditCount++;
        const now = new Date();
        const iso = now.toISOString();
        const stamp = iso.replace('T', ' ').slice(0, 19) + ' UTC';
        const fileStamp = iso.replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
        const fname = 'Rack-SOC-Audit-' + fileStamp + '.txt';
        let totalW = 0, totalNet = 0, onlineCount = 0;
        const rows = RACK_BLADES.map((bl) => {
            const isOff = !!this.offline[bl.id];
            const isBoot = !!this.rebooting[bl.id];
            const t = this.bladeTemp(bl);
            const fan = isOff ? 0 : Math.round(bl.fan * (this.coolMode === 'TURBO' ? 1.45 : this.coolMode === 'LIQUID' ? 0.85 : 1.0));
            if (!isOff) { totalW += bl.watts; totalNet += bl.net; onlineCount++; }
            const st = isBoot ? 'REBOOTING' : (isOff ? 'STANDBY' : bl.status);
            return '  ' + bl.u.padEnd(4) + ' ' + bl.name.padEnd(13) + ' | ' + bl.ip.padEnd(11) + ' | ' +
                bl.vlan.padEnd(11) + ' | CPU ' + String(isOff ? 0 : bl.cpu).padStart(3) + '% | MEM ' +
                String(isOff ? 0 : bl.mem).padStart(2) + '% | ' + String(t).padStart(2) + 'C | ' +
                String(fan).padStart(4) + ' RPM | ' + st;
        });
        const peakCpu = Math.round(Math.max.apply(null, this.histCpu));
        const avgCpu = Math.round(this.histCpu.reduce((a, b) => a + b, 0) / this.histCpu.length);
        const peakNet = Math.max.apply(null, this.histNet).toFixed(2);
        const pue = this.coolMode === 'LIQUID' ? '1.08' : (this.coolMode === 'TURBO' ? '1.21' : '1.14');
        const sig = ('CC' + ((now.getTime() ^ 0x5f3759df) >>> 0).toString(16).toUpperCase().padStart(8, '0') + 'PAW01');
        const recentLogs = this.logs.slice(0, 8).map(l => '  [' + l.ts + '] ' + l.tag.padEnd(6) + ' ' + l.msg);

        const body = [
            '========================================================================',
            '  CYBERCRITTERS // CRITTER-NET RACK 01 — SOC SECURITY & HEALTH AUDIT',
            '========================================================================',
            'Report File   : ' + fname,
            'Audit Type    : ' + (kind || 'FULL ZERO-TRUST & TELEMETRY AUDIT'),
            'Audit Number  : #' + String(this.auditCount).padStart(3, '0'),
            'Timestamp     : ' + stamp,
            'Cooling Mode  : ' + this.coolMode + ' (Thermal Offset ' + this.coolDelta() + 'C | PUE ' + pue + ')',
            'Rack Load     : ' + (totalW / 1000).toFixed(2) + ' kW (' + onlineCount + '/' + RACK_BLADES.length + ' blades active)',
            'Throughput    : ' + totalNet.toFixed(1) + ' Gbps agg | Peak ' + peakNet + ' Gbps',
            'Selected Node : ' + this.sel.name + ' (' + this.sel.u + ') — CPU Avg ' + avgCpu + '% / Peak ' + peakCpu + '%',
            'Threat Level  : ' + (this.drillTicks > 0 ? 'DEFCON 2 (DDoS MITIGATION DRILL ACTIVE)' : 'DEFCON 5 (NOMINAL — 0 OPEN EXPLOITS / 0 CRITICAL CVES)'),
            '',
            '[1] 42U RACK BLADE INVENTORY & LIVE TELEMETRY',
            '  SLOT NODE          | IP          | VLAN        | CPU      | MEM     | TMP | FAN      | STATUS',
            '  -----------------------------------------------------------------------------------------------',
            rows.join('\n'),
            '',
            '[2] ZERO-TRUST COMPLIANCE & FIREWALL CHECKLIST',
            '  [PASS] PAW-NGFW-01 TLS 1.3 mTLS Enforcement .......... VERIFIED',
            '  [PASS] CORE-SW-10G VLAN Segmentation (10/20/MGMT) .... VERIFIED',
            '  [PASS] Suricata IDS/IPS Ruleset (48,920 sigs) ........ UP TO DATE',
            '  [PASS] RAID-ZFS-01 Pool tank0 Integrity Scrub ........ 0 ERRORS',
            '  [PASS] UPS-240V-PRO Sinewave Failover Battery ........ 100% READY',
            '  [PASS] Out-of-Band Management Lockout ................ ENFORCED',
            '',
            '[3] RECENT SIEM TELEMETRY EVENTS',
            recentLogs.length ? recentLogs.join('\n') : '  (No events captured)',
            '',
            'Audit Verification Signature : ' + sig,
            '========================================================================'
        ].join('\n');

        let res = { ok: false, error: 'unavailable', name: fname };
        if (typeof window.critterOSWriteDesktopFile === 'function') {
            res = window.critterOSWriteDesktopFile(fname, body, { append: false });
            window.critterOSWriteDesktopFile(
                'Rack-Audit-History.txt',
                '[' + stamp + '] #' + String(this.auditCount).padStart(3, '0') + ' ' + fname +
                    ' | ' + onlineCount + '/' + RACK_BLADES.length + ' UP | ' + (totalW / 1000).toFixed(2) +
                    ' kW | COOL=' + this.coolMode + ' | 0 CVEs | SIG=' + sig,
                { append: true, separator: '\n' }
            );
        }
        if (res && res.ok) this.lastAuditFile = res.name || fname;
        return res;
    },

    build() {
        const win = makeWindow(this.id, '🖥️', 'CRITTER-NET // RACK 01 SOC TELEMETRY CONSOLE',
                               'top-5 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[900px] max-w-[96vw]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.className = 'y2k-body cc-soc-body';

        // Unified Enterprise SOC Header
        const hdr = el('div', 'cc-ui-hdr');
        const hLeft = el('div', '');
        hLeft.appendChild(el('div', 'cc-ui-eyebrow', '42U ENTERPRISE RACK · ZERO-TRUST SOC'));
        hLeft.appendChild(el('div', 'cc-ui-title', 'CRITTER-NET // RACK 01 CONSOLE'));
        hdr.appendChild(hLeft);
        hdr.appendChild(el('span', 'cc-ui-pill is-lime', '● 7/7 ONLINE'));
        b.appendChild(hdr);

        // Top Datacenter KPI Telemetry Header Strip (6 glowing SOC tiles)
        const kpiBar = el('div', 'cc-soc-kpis');
        kpiBar.id = 'rackKpiBar';
        const kpiDefs = [
            ['rackKpiPwr',    'RACK LOAD',   '1.98 kW',    'text-[#fb923c]'],
            ['rackKpiPue',    'PUE / COOL',  '1.14 · STD', 'text-[#00e8ff]'],
            ['rackKpiTemp',   'DELTA-T',     '+9.4°C',     'text-[#34d399]'],
            ['rackKpiPps',    'THROUGHPUT',  '31.7 Gbps',  'text-[#a78bfa]'],
            ['rackKpiLat',    'AVG LATENCY', '0.68 ms',    'text-[#fbbf24]'],
            ['rackKpiDefcon', 'THREAT LVL',  'DEFCON 5',   'text-[#34d399]']
        ];
        kpiDefs.forEach(([id, lbl, val, cls]) => {
            const card = el('div', 'cc-ui-kpi');
            card.appendChild(el('div', 'cc-ui-kpi-lbl', lbl));
            const v = el('div', 'font-pixel text-[8px] sm:text-[9px] mt-1 ' + cls, val);
            v.id = id;
            card.appendChild(v);
            kpiBar.appendChild(card);
        });
        b.appendChild(kpiBar);

        // Main Split: Left Realistic 42U Rack Elevation | Right 4-Tab SOC Command & Pro Lab Oscilloscope
        const split = el('div', 'cc-soc-split');

        // ---- LEFT: REALISTIC 42U RACK CABINET ELEVATION ----
        const rackWrap = el('div', 'cc-soc-cabinet');
        const rackHead = el('div', 'flex items-center justify-between pb-1.5 border-b border-slate-700/60');
        rackHead.appendChild(el('span', 'font-pixel text-[7px] text-[#00e8ff]', '42U FRONT ELEVATION // RACK 01'));
        rackHead.appendChild(el('span', 'font-mono text-[9px] text-[#34d399]', '● LINK SYNC'));
        rackWrap.appendChild(rackHead);

        const rackChassis = el('div', 'cc-soc-chassis');
        rackChassis.id = 'rackElevationList';
        RACK_BLADES.forEach((bl) => {
            const row = el('button', 'cc-soc-blade');
            row.type = 'button';
            row.setAttribute('data-blade', bl.id);
            row.style.setProperty('--blade-col', bl.col);

            const top = el('div', 'cc-soc-blade-top');
            const left = el('div', 'cc-soc-blade-id');
            const uTag = el('span', 'cc-soc-utag', bl.u);
            const dot = el('span', 'cc-soc-led-dot');
            dot.setAttribute('data-led-main', bl.id);
            dot.style.cssText = 'background:' + bl.col + ';box-shadow:0 0 8px ' + bl.col + ';';
            const nm = el('span', 'cc-soc-blade-name', bl.name);
            left.appendChild(uTag); left.appendChild(dot); left.appendChild(nm);

            const tBadge = el('span', 'cc-soc-temp', bl.temp + '°C');
            tBadge.setAttribute('data-temp-badge', bl.id);
            tBadge.style.color = bl.col;
            top.appendChild(left); top.appendChild(tBadge);
            row.appendChild(top);

            const plate = el('div', 'cc-soc-plate');
            plate.setAttribute('data-plate', bl.id);
            if (bl.face === 'switch' || bl.face === 'patch') {
                const ports = el('div', 'cc-soc-ports');
                const cnt = bl.face === 'switch' ? 18 : 14;
                for (let p = 0; p < cnt; p++) {
                    const jack = el('span', 'cc-soc-jack');
                    jack.setAttribute('data-port', bl.id + '-' + p);
                    jack.style.cssText = bl.face === 'switch'
                        ? ('background:' + (p % 3 === 0 ? '#34d399' : '#00e8ff') + ';opacity:' + (p % 4 === 0 ? '0.95' : '0.45') + ';')
                        : ('background:' + ['#fbbf24', '#00e8ff', '#ec4899', '#34d399'][p % 4] + ';opacity:0.85;');
                    ports.appendChild(jack);
                }
                plate.appendChild(ports);
                plate.appendChild(el('span', 'cc-soc-plate-lbl', bl.face === 'switch' ? 'SFP+ 40G' : 'CAT6A'));
            } else if (bl.face === 'firewall') {
                const bar = el('div', 'cc-soc-fw-track');
                const fill = el('div', 'cc-soc-fw-fill');
                fill.style.width = '82%';
                fill.setAttribute('data-fw-bar', bl.id);
                bar.appendChild(fill);
                plate.appendChild(bar);
                plate.appendChild(el('span', 'cc-soc-plate-lbl is-rose', 'IDS/HA'));
            } else if (bl.face === 'compute' || bl.face === 'storage') {
                const bays = el('div', 'cc-soc-bays');
                for (let d = 0; d < 6; d++) {
                    const caddy = el('span', 'cc-soc-caddy');
                    const act = el('span', 'cc-soc-caddy-led');
                    act.setAttribute('data-port', bl.id + '-' + d);
                    act.style.cssText = 'background:' + bl.col + ';opacity:' + (d % 2 ? '0.95' : '0.45') + ';';
                    caddy.appendChild(act);
                    bays.appendChild(caddy);
                }
                plate.appendChild(bays);
                plate.appendChild(el('span', 'cc-soc-plate-lbl', bl.face === 'storage' ? '8×NVMe' : '2×GPU'));
            } else {
                const bat = el('div', 'cc-soc-bat');
                for (let u = 0; u < 8; u++) bat.appendChild(el('span', 'cc-soc-bat-cell'));
                plate.appendChild(bat);
                plate.appendChild(el('span', 'cc-soc-plate-lbl is-amber', '240V 100%'));
            }
            row.appendChild(plate);

            row.addEventListener('click', () => this.select(bl.id));
            rackChassis.appendChild(row);
        });
        rackWrap.appendChild(rackChassis);
        split.appendChild(rackWrap);

        // ---- RIGHT: 4-TAB INTERACTIVE SOC COMMAND & PRO LAB OSCILLOSCOPE DECK ----
        const rightCol = el('div', 'cc-soc-right');

        const tabBar = el('div', 'grid grid-cols-2 sm:grid-cols-4 gap-1.5');
        [
            ['telemetry', '📊 DSO SCOPE'],
            ['topology',  '🌐 TOPOLOGY'],
            ['thermal',   '🌡️ THERMAL/PDU'],
            ['soclog',    '🛡️ SIEM & AUDIT']
        ].forEach(([tid, tlbl]) => {
            const tb = el('button', 'cc-soc-tab', tlbl);
            tb.type = 'button';
            tb.setAttribute('data-soctab', tid);
            tb.addEventListener('click', () => this.switchTab(tid));
            tabBar.appendChild(tb);
        });
        rightCol.appendChild(tabBar);

        // TAB 1: NODE INSPECTOR + PRO LAB 4-CHANNEL DIGITAL STORAGE OSCILLOSCOPE + FFT SPECTRUM!
        const paneTel = el('div', 'space-y-1.5');
        paneTel.id = 'rackPaneTelemetry';
        const info = el('div', 'cc-soc-panel space-y-1.5');
        info.id = 'rackBladeInfo';
        paneTel.appendChild(info);

        // Interactive Pro Lab Oscilloscope Controls Toolbar
        const scopeBar = el('div', 'flex flex-wrap items-center justify-between gap-1 bg-[#040a16] border border-slate-700/70 rounded-lg px-2 py-1.5');
        const chWrap = el('div', 'flex flex-wrap items-center gap-1');
        [
            ['cpu', 'CH1 CPU', '#00e8ff'],
            ['mem', 'CH2 MEM', '#a78bfa'],
            ['net', 'CH3 NET', '#fbbf24'],
            ['pwr', 'CH4 PWR', '#34d399']
        ].forEach(([ck, clbl]) => {
            const cb = el('button', 'font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border transition', clbl);
            cb.type = 'button';
            cb.setAttribute('data-ch', ck);
            cb.addEventListener('click', () => {
                this.scopeCh[ck] = !this.scopeCh[ck];
                host.sfx('click');
                this.syncScopeToolbar();
                this.drawChart();
            });
            chWrap.appendChild(cb);
        });
        const modWrap = el('div', 'flex items-center gap-1');
        const holdB = el('button', 'font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-amber-400/60 text-amber-300 bg-[#1a1304]', 'RUN');
        holdB.type = 'button'; holdB.id = 'rackScopeHold';
        holdB.addEventListener('click', () => {
            this.scopeHold = !this.scopeHold;
            host.sfx('click');
            this.syncScopeToolbar();
            this.drawChart();
        });
        const tbB = el('button', 'font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-cyan-500/60 text-cyan-200 bg-[#07182b]', '50ms/d');
        tbB.type = 'button'; tbB.id = 'rackScopeScale';
        tbB.addEventListener('click', () => {
            this.scopeScale = this.scopeScale === 1 ? 2 : (this.scopeScale === 2 ? 4 : 1);
            host.sfx('click');
            this.syncScopeToolbar();
            this.drawChart();
        });
        const persB = el('button', 'font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-emerald-400/60 text-emerald-300 bg-[#061f12]', 'PERSIST');
        persB.type = 'button'; persB.id = 'rackScopePersist';
        persB.addEventListener('click', () => {
            this.scopePersist = !this.scopePersist;
            host.sfx('click');
            this.syncScopeToolbar();
            this.drawChart();
        });
        modWrap.appendChild(holdB); modWrap.appendChild(tbB); modWrap.appendChild(persB);
        scopeBar.appendChild(chWrap); scopeBar.appendChild(modWrap);
        paneTel.appendChild(scopeBar);

        const cv = document.createElement('canvas');
        cv.width = 560; cv.height = 274;
        cv.className = 'w-full rounded-lg border border-[#00e8ff]/45 bg-[#02060f] block shadow-[0_0_24px_rgba(0,232,255,0.14)]';
        this.cv = cv; this.ctx = cv.getContext('2d');
        paneTel.appendChild(cv);
        rightCol.appendChild(paneTel);

        // TAB 2: LIVE ANIMATED NETWORK TOPOLOGY & PACKET-FLOW GRAPH
        const paneTopo = el('div', 'space-y-2 hidden');
        paneTopo.id = 'rackPaneTopology';
        const topoCv = document.createElement('canvas');
        topoCv.width = 560; topoCv.height = 266;
        topoCv.className = 'w-full rounded-lg border border-[#8b5cf6]/50 bg-[#030612] block cursor-pointer';
        this.topoCv = topoCv; this.topoCtx = topoCv.getContext('2d');
        topoCv.addEventListener('click', (e) => this.handleTopoClick(e));
        paneTopo.appendChild(topoCv);
        const topoHint = el('div', 'cc-soc-panel font-mono text-[10px] text-cyan-200 flex items-center justify-between gap-2');
        topoHint.appendChild(el('span', '', 'Live L2/L3 optical mesh — click any rack node in the graph to inspect.'));
        const burstBtn = btn('⚡ INJECT BURST', 'border-[#ec4899] text-[#f472b6] hover:bg-[#ec4899] hover:text-black text-[7px] shrink-0');
        burstBtn.addEventListener('click', () => {
            host.sfx('blip');
            for (let k = 0; k < 12; k++) this.spawnTopoPacket(true);
            this.pushLog('NET', '#ec4899', 'Stress-test packet burst injected across CORE-SW-10G (10G full-duplex)');
            this.drawTopology();
        });
        topoHint.appendChild(burstBtn);
        paneTopo.appendChild(topoHint);
        rightCol.appendChild(paneTopo);

        // TAB 3: LIVE THERMAL AIRFLOW HEATMAP + COOLING PROFILES + SMART PDU
        const paneThm = el('div', 'space-y-2 hidden');
        paneThm.id = 'rackPaneThermal';
        const hmCv = document.createElement('canvas');
        hmCv.width = 560; hmCv.height = 196;
        hmCv.className = 'w-full rounded-lg border border-[#fb923c]/50 bg-[#050814] block';
        this.hmCv = hmCv; this.hmCtx = hmCv.getContext('2d');
        paneThm.appendChild(hmCv);

        const coolRow = el('div', 'grid grid-cols-3 gap-1.5');
        [
            ['NORMAL', '💨 STD AIR'],
            ['TURBO',  '🌀 FAN TURBO'],
            ['LIQUID', '❄️ CRYO LOOP']
        ].forEach(([cm, clbl]) => {
            const cb = btn(clbl, 'border-[#00e8ff] text-[#67e8f9] hover:bg-[#00e8ff] hover:text-black text-[7px] sm:text-[8px]');
            cb.setAttribute('data-cool', cm);
            cb.addEventListener('click', () => {
                this.coolMode = cm;
                host.sfx('click');
                this.pushLog('COOL', '#00e8ff', 'HVAC Profile switched to ' + cm + ' (delta ' + this.coolDelta() + '°C)');
                this.syncUI();
            });
            coolRow.appendChild(cb);
        });
        paneThm.appendChild(coolRow);

        const pduBox = el('div', 'cc-soc-panel space-y-1.5');
        pduBox.id = 'rackPduBox';
        paneThm.appendChild(pduBox);
        rightCol.appendChild(paneThm);

        // TAB 4: LIVE SIEM FIREWALL LOG + TELEMETRY AUDIT EXPORT
        const paneLog = el('div', 'space-y-2 hidden');
        paneLog.id = 'rackPaneSoclog';
        const logBox = el('div', 'bg-[#020610] border border-[#34d399]/40 rounded-lg p-2.5 font-mono text-[10px] leading-relaxed h-[242px] overflow-y-auto space-y-1');
        logBox.id = 'rackSiemLog';
        paneLog.appendChild(logBox);

        const logBtns = el('div', 'grid grid-cols-3 gap-1.5');
        const pingBtn = btn('📡 PING SWEEP', 'border-[#00e8ff] text-[#67e8f9] hover:bg-[#00e8ff] hover:text-black text-[7px]');
        pingBtn.addEventListener('click', () => {
            host.sfx('blip');
            this.pushLog('PING', '#00e8ff', 'ICMP sweep 10.0.0.0/16: 7/7 rack hosts replied (avg 0.34ms)');
            this.renderLogs();
        });
        const flushBtn = btn('🧹 SYNC IDS', 'border-[#ec4899] text-[#f472b6] hover:bg-[#ec4899] hover:text-black text-[7px]');
        flushBtn.addEventListener('click', () => {
            host.sfx('click');
            this.pushLog('IDS', '#ec4899', 'PAW-NGFW-01: Threat intel signatures refreshed (48,920 rules active)');
            this.renderLogs();
        });
        const dumpBtn = btn('📄 SAVE AUDIT .TXT', 'border-[#34d399] text-[#6ee7b7] hover:bg-[#34d399] hover:text-black text-[7px]');
        dumpBtn.addEventListener('click', () => this.runAuditAndExport('MANUAL TELEMETRY SNAPSHOT'));
        logBtns.appendChild(pingBtn); logBtns.appendChild(flushBtn); logBtns.appendChild(dumpBtn);
        paneLog.appendChild(logBtns);
        rightCol.appendChild(paneLog);

        // Persistent Bottom Action Deck
        const ctrls = el('div', 'grid grid-cols-3 gap-1.5 pt-1');
        const fanBtn = el('button', 'cc-ui-cta cc-ui-cta--cyan text-[7px] sm:text-[7.5px]', '🌀 COOL: NORMAL');
        fanBtn.type = 'button'; fanBtn.id = 'rackFanBtn';
        fanBtn.addEventListener('click', () => {
            const order = ['NORMAL', 'TURBO', 'LIQUID'];
            this.coolMode = order[(order.indexOf(this.coolMode) + 1) % order.length];
            host.sfx('click');
            this.pushLog('COOL', '#00e8ff', 'Rack cooling cycled to ' + this.coolMode);
            this.syncUI();
        });
        const auditBtn = el('button', 'cc-ui-cta cc-ui-cta--lime text-[7px] sm:text-[7.5px]', '🔍 RUN AUDIT');
        auditBtn.type = 'button';
        auditBtn.addEventListener('click', () => this.runAuditAndExport('ZERO-TRUST DEEP AUDIT'));
        const drillBtn = el('button', 'cc-ui-cta cc-ui-cta--amber text-[7px] sm:text-[7.5px]', '⚡ DDoS DRILL');
        drillBtn.type = 'button'; drillBtn.id = 'rackDrillBtn';
        drillBtn.addEventListener('click', () => this.triggerStressDrill());
        ctrls.appendChild(fanBtn); ctrls.appendChild(auditBtn); ctrls.appendChild(drillBtn);
        rightCol.appendChild(ctrls);

        split.appendChild(rightCol);
        b.appendChild(split);

        const status = el('p', 'cc-ui-status',
                          'CRITTER-NET Rack 01 online — inspect 4-channel DSO oscilloscope, FFT spectrum, or launch a live DDoS mitigation drill.');
        status.id = 'rackSocStatus';
        b.appendChild(status);

        if (!this.logs.length) {
            SOC_LOG_POOL.slice(0, 5).forEach(([t, c, m]) => this.pushLog(t, c, m));
        }
        for (let k = 0; k < 8; k++) this.spawnTopoPacket(false);
        this.syncScopeToolbar();
        this.switchTab('telemetry');
        this.select(this.sel.id);
        return win;
    },

    triggerStressDrill() {
        if (this.drillTicks > 0) {
            this.drillTicks = 0;
            this.pushLog('IDS', '#39ff14', 'DDoS Mitigation Drill aborted — traffic normalized to baseline.');
            const st = document.getElementById('rackSocStatus');
            if (st) st.textContent = '🛡️ DDoS Mitigation Drill ended · Rack returned to DEFCON 5 nominal.';
            host.sfx('click');
            this.syncUI();
            return;
        }
        this.drillTicks = 36; // ~7 seconds of intense live oscilloscope + FFT + topology surge!
        this.scopeHold = false;
        host.sfx('powerup');
        for (let k = 0; k < 14; k++) this.spawnTopoPacket(true);
        this.pushLog('ALERT', '#ff2e63', 'SYN-FLOOD DRILL INITIATED: 480k pkt/s botnet wave hitting PAW-NGFW-01!');
        this.pushLog('IDS', '#facc15', 'AUTOSCRUB ENGAGED: Rate-limiting edge ASNs & spinning up AI-A telemetry filter...');
        const st = document.getElementById('rackSocStatus');
        if (st) st.textContent = '⚡ LIVE DDoS & LOAD DRILL ACTIVE — Watch DSO waveforms & FFT spectrum surge as PAW-NGFW mitigates!';
        this.syncScopeToolbar();
        this.syncUI();
    },

    syncScopeToolbar() {
        const chCols = { cpu: this.sel.col, mem: '#a855f7', net: '#facc15', pwr: '#39ff14' };
        document.querySelectorAll('[data-ch]').forEach((btnEl) => {
            const k = btnEl.getAttribute('data-ch');
            const on = !!this.scopeCh[k];
            const c = chCols[k] || '#00f3ff';
            btnEl.style.cssText = on
                ? ('border-color:' + c + ';color:' + c + ';background:' + c + '1f;box-shadow:0 0 8px ' + c + '44;')
                : 'border-color:#334155;color:#475569;background:#050912;';
        });
        const hb = document.getElementById('rackScopeHold');
        if (hb) {
            hb.textContent = this.scopeHold ? '⏸ HOLD' : '● RUN';
            hb.style.cssText = this.scopeHold
                ? 'border-color:#ff2e63;color:#ff8aa8;background:#2b0914;'
                : 'border-color:#39ff14;color:#86efac;background:#072212;';
        }
        const tb = document.getElementById('rackScopeScale');
        if (tb) tb.textContent = (this.scopeScale === 1 ? '50ms/d' : this.scopeScale === 2 ? '20ms/d' : '10ms/d');
        const pb = document.getElementById('rackScopePersist');
        if (pb) {
            pb.style.opacity = this.scopePersist ? '1' : '0.42';
        }
    },

    runAuditAndExport(kind) {
        const paid = host.claim('rack-soc-audit', 20);
        this.audited = true;
        const res = this.writeAuditToCritterOS(kind);
        this.pushLog('AUDIT', '#39ff14', 'AUDIT COMPLETE: 7/7 blades verified · Exported ' + (res.name || 'audit.txt') + ' -> CritterOS Desktop!');
        const st = document.getElementById('rackSocStatus');
        if (st) {
            st.textContent = '✅ Audit saved to CritterOS Desktop: ' + (res.name || 'Rack-SOC-Audit.txt') +
                (res.queued ? ' (queued for PC boot)' : '') + (paid ? ' · +' + paid + ' BITZ!' : '');
        }
        host.sfx('powerup');
        if (host.toast && res.ok) host.toast('📄 Audit report ' + res.name + ' saved to CritterOS Desktop!');
        this.renderLogs();
    },

    pushLog(tag, col, msg) {
        const now = new Date();
        const ts = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
        this.logs.unshift({ ts, tag, col, msg });
        if (this.logs.length > 28) this.logs.pop();
    },

    switchTab(tid) {
        this.tab = tid;
        host.sfx('click');
        ['telemetry', 'topology', 'thermal', 'soclog'].forEach((k) => {
            const p = document.getElementById('rackPane' + k.charAt(0).toUpperCase() + k.slice(1));
            if (p) p.classList.toggle('hidden', k !== tid);
        });
        document.querySelectorAll('[data-soctab]').forEach((btnEl) => {
            const on = btnEl.getAttribute('data-soctab') === tid;
            btnEl.classList.toggle('is-active', on);
        });
        this.syncUI();
    },

    select(id) {
        this.sel = RACK_BLADES.find(x => x.id === id) || RACK_BLADES[0];
        host.sfx('click');
        document.querySelectorAll('[data-blade]').forEach(el => {
            const on = el.getAttribute('data-blade') === this.sel.id;
            el.classList.toggle('is-active', on);
        });
        this.syncScopeToolbar();
        this.syncUI();
    },

    rebootBlade(id) {
        const bl = RACK_BLADES.find(x => x.id === id);
        if (!bl || this.rebooting[id]) return;
        this.rebooting[id] = 6;
        this.offline[id] = false;
        host.sfx('blip');
        this.pushLog('PDU', '#facc15', 'Power-cycling ' + bl.name + ' (' + bl.u + ') via smart PDU...');
        const st = document.getElementById('rackSocStatus');
        if (st) st.textContent = '🔄 Power-cycling ' + bl.name + ' — POST & kernel init in progress...';
        this.syncUI();
    },

    syncUI() {
        const fanBtn = document.getElementById('rackFanBtn');
        if (fanBtn) fanBtn.textContent = '🌀 COOL: ' + this.coolMode;
        const drillBtn = document.getElementById('rackDrillBtn');
        if (drillBtn) {
            drillBtn.textContent = this.drillTicks > 0 ? '🛑 STOP DRILL' : '⚡ DDoS DRILL';
        }
        document.querySelectorAll('[data-cool]').forEach((el) => {
            const on = el.getAttribute('data-cool') === this.coolMode;
            el.style.background = on ? '#00f3ff' : '';
            el.style.color = on ? '#020612' : '';
        });

        let totalW = 0, totalNet = 0, sumTemp = 0, sumLat = 0, activeN = 0;
        const drillOn = this.drillTicks > 0;
        RACK_BLADES.forEach((bl) => {
            if (!this.offline[bl.id]) {
                totalW += bl.watts + (this.coolMode === 'TURBO' ? 28 : this.coolMode === 'LIQUID' ? 42 : 0) + (drillOn ? 65 : 0);
                totalNet += bl.net * (drillOn ? 1.85 : 1.0);
                sumLat += bl.lat * (drillOn ? 2.4 : 1.0);
                activeN++;
            }
            const t = this.bladeTemp(bl);
            sumTemp += t;
            const tb = document.querySelector('[data-temp-badge="' + bl.id + '"]');
            if (tb) tb.textContent = this.rebooting[bl.id] ? 'BOOT' : (this.offline[bl.id] ? 'OFF' : (t + '°C'));
        });
        const kPwr = document.getElementById('rackKpiPwr');
        const kPue = document.getElementById('rackKpiPue');
        const kTmp = document.getElementById('rackKpiTemp');
        const kPps = document.getElementById('rackKpiPps');
        const kLat = document.getElementById('rackKpiLat');
        const kDef = document.getElementById('rackKpiDefcon');
        if (kPwr) kPwr.textContent = (totalW / 1000).toFixed(2) + ' kW';
        if (kPue) kPue.textContent = (this.coolMode === 'LIQUID' ? '1.08' : this.coolMode === 'TURBO' ? '1.21' : '1.14') + ' · ' + this.coolMode.slice(0, 3);
        if (kTmp) kTmp.textContent = '+' + Math.max(2.1, (sumTemp / RACK_BLADES.length - 23)).toFixed(1) + '°C';
        if (kPps) kPps.textContent = Math.max(0, totalNet + (Math.random() - 0.5) * 0.8).toFixed(1) + ' Gbps';
        if (kLat) kLat.textContent = (activeN ? (sumLat / activeN + (Math.random() - 0.5) * 0.08) : 0).toFixed(2) + ' ms';
        if (kDef) {
            kDef.textContent = drillOn ? 'DEFCON 2' : 'DEFCON 5';
            kDef.className = 'font-pixel text-[8px] sm:text-[9px] ' + (drillOn ? 'text-[#ff2e63]' : 'text-[#39ff14]');
        }

        this.updateBlade();
        this.updatePduPanel();
        this.renderLogs();
        this.drawChart();
        this.drawTopology();
        this.drawHeatmap();
    },

    updateBlade() {
        const info = document.getElementById('rackBladeInfo');
        if (!info) return;
        const b = this.sel;
        const tNow = this.bladeTemp(b);
        const isBoot = !!this.rebooting[b.id];
        const isOff = !!this.offline[b.id];
        const drillOn = this.drillTicks > 0;
        const stTxt = isBoot ? 'REBOOTING' : (isOff ? 'POWERED OFF' : (drillOn ? 'MITIGATING' : b.status));
        const cpuNow = isOff ? 0 : (isBoot ? 92 : Math.min(99, b.cpu + (drillOn ? 26 : 0)));
        const memNow = isOff ? 0 : (isBoot ? 18 : Math.min(96, b.mem + (drillOn ? 14 : 0)));
        const fanNow = isOff ? 0 : Math.round(b.fan * (this.coolMode === 'TURBO' ? 1.45 : this.coolMode === 'LIQUID' ? 0.85 : 1.0) * (drillOn ? 1.25 : 1.0));

        info.textContent = '';
        const headRow = el('div', 'flex items-center justify-between gap-2');
        const h = el('div', 'font-pixel text-[9px] sm:text-[10px]', b.u + ' (' + b.h + ') // ' + b.name);
        h.style.color = b.col;
        const badge = el('span', 'font-pixel text-[6px] px-1.5 py-0.5 rounded border', stTxt);
        badge.style.cssText = 'border-color:' + (isOff || drillOn ? '#ff2e63' : b.col) + ';color:' + (isOff || drillOn ? '#ff8aa8' : b.col) + ';';
        headRow.appendChild(h); headRow.appendChild(badge);
        info.appendChild(headRow);

        const meta = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-1 font-mono text-[9px] text-cyan-200 bg-[#040915] rounded p-1.5 border border-slate-800');
        meta.appendChild(el('span', '', 'IP: ' + b.ip));
        meta.appendChild(el('span', '', 'VLAN: ' + b.vlan));
        meta.appendChild(el('span', '', 'FW: ' + b.fw));
        meta.appendChild(el('span', '', 'PWR: ' + (isOff ? 0 : b.watts + (drillOn ? 65 : 0)) + 'W'));
        meta.appendChild(el('span', '', 'FAN: ' + fanNow + ' RPM'));
        meta.appendChild(el('span', '', 'LINK: ' + (isOff ? '0.0' : (b.net * (drillOn ? 1.85 : 1)).toFixed(1)) + 'G · ' + b.lat + 'ms'));
        info.appendChild(meta);

        const bars = el('div', 'grid grid-cols-3 gap-2');
        [
            ['CPU', cpuNow + '%', cpuNow, b.col],
            ['MEM', memNow + '%', memNow, '#a855f7'],
            ['TEMP', tNow + '°C', Math.min(100, Math.round((tNow / 75) * 100)), tNow > 48 ? '#ff4d4d' : '#39ff14']
        ].forEach(([lbl, txt, pct, col]) => {
            const cell = el('div', 'space-y-0.5');
            const r = el('div', 'flex justify-between font-pixel text-[6px]');
            r.appendChild(el('span', 'text-slate-400', lbl));
            const vv = el('span', '', txt); vv.style.color = col;
            r.appendChild(vv);
            const tr = el('div', 'w-full h-1.5 bg-slate-900 rounded overflow-hidden border border-slate-800');
            const fl = el('div', 'h-full transition-all');
            fl.style.cssText = 'width:' + pct + '%;background:' + col + ';box-shadow:0 0 6px ' + col + ';';
            tr.appendChild(fl);
            cell.appendChild(r); cell.appendChild(tr);
            bars.appendChild(cell);
        });
        info.appendChild(bars);
    },

    updatePduPanel() {
        const box = document.getElementById('rackPduBox');
        if (!box) return;
        box.textContent = '';
        box.appendChild(el('div', 'font-pixel text-[7px] text-[#facc15] pb-1 border-b border-slate-800', 'SMART PDU // SELECTED BLADE CONTROL: ' + this.sel.name));
        const row = el('div', 'grid grid-cols-2 gap-1.5');
        const reb = btn('🔄 REBOOT ' + this.sel.u, 'border-[#facc15] text-[#facc15] hover:bg-[#facc15] hover:text-black text-[7px]');
        reb.addEventListener('click', () => this.rebootBlade(this.sel.id));
        const isOff = !!this.offline[this.sel.id];
        const pwr = btn(isOff ? '⚡ POWER ON' : '⏻ STANDBY OFF', (isOff ? 'border-[#39ff14] text-[#39ff14]' : 'border-[#ff4d6d] text-[#ff4d6d]') + ' text-[7px]');
        pwr.addEventListener('click', () => {
            this.offline[this.sel.id] = !this.offline[this.sel.id];
            host.sfx('click');
            this.pushLog('PDU', this.offline[this.sel.id] ? '#ff4d6d' : '#39ff14',
                this.sel.name + (this.offline[this.sel.id] ? ' switched to STANDBY' : ' powered ONLINE'));
            this.syncUI();
        });
        row.appendChild(reb); row.appendChild(pwr);
        box.appendChild(row);
    },

    renderLogs() {
        const logBox = document.getElementById('rackSiemLog');
        if (!logBox) return;
        logBox.textContent = '';
        this.logs.forEach((l) => {
            const line = el('div', 'flex gap-1.5 items-start border-b border-slate-900/90 pb-0.5');
            line.appendChild(el('span', 'text-slate-500 shrink-0', '[' + l.ts + ']'));
            const tg = el('span', 'font-bold shrink-0', l.tag);
            tg.style.color = l.col;
            line.appendChild(tg);
            line.appendChild(el('span', 'text-slate-200 break-words', l.msg));
            logBox.appendChild(line);
        });
    },

    // ULTRA-DETAILED PRO LAB 4-CHANNEL DIGITAL STORAGE OSCILLOSCOPE (DSO) + 24-BAND FFT SPECTRUM ANALYZER!
    drawChart() {
        if (!this.ctx) return;
        const x = this.ctx, W = this.cv.width, H = this.cv.height;
        const padL = 36, padR = 76, topY = 22, scopeH = 136, botY = topY + scopeH;
        const plotW = W - padL - padR;
        const fftTop = botY + 26, fftH = H - fftTop - 8;

        // Deep CRT phosphor backdrop
        x.fillStyle = '#02060f'; x.fillRect(0, 0, W, H);
        const crtG = x.createRadialGradient(padL + plotW * 0.5, topY + scopeH * 0.5, 24, padL + plotW * 0.5, topY + scopeH * 0.5, plotW * 0.65);
        crtG.addColorStop(0, this.drillTicks > 0 ? '#1c0818' : '#07172b');
        crtG.addColorStop(1, '#02050c');
        x.fillStyle = crtG; x.fillRect(padL, topY, plotW, scopeH);

        // Precision Oscilloscope Graticule (8x4 major divisions + center crosshair minor sub-ticks!)
        x.strokeStyle = 'rgba(0,243,255,0.13)'; x.lineWidth = 1;
        for (let r = 0; r <= 4; r++) {
            const gy = topY + (r / 4) * scopeH;
            x.beginPath(); x.moveTo(padL, gy); x.lineTo(padL + plotW, gy); x.stroke();
            x.fillStyle = '#64748b'; x.font = 'bold 8px monospace';
            x.fillText(String(100 - r * 25).padStart(3, ' ') + '%', 2, gy + 3);
        }
        for (let c = 0; c <= 8; c++) {
            const gx = padL + (c / 8) * plotW;
            x.beginPath(); x.moveTo(gx, topY); x.lineTo(gx, botY); x.stroke();
        }
        // Center crosshair ticks (authentic Tektronix / Rigol DSO look!)
        const midX = padL + plotW * 0.5, midY = topY + scopeH * 0.5;
        x.strokeStyle = 'rgba(0,243,255,0.34)'; x.lineWidth = 1;
        for (let t = 0; t <= 40; t++) {
            const tx = padL + (t / 40) * plotW;
            x.beginPath(); x.moveTo(tx, midY - 2.5); x.lineTo(tx, midY + 2.5); x.stroke();
        }
        for (let t = 0; t <= 20; t++) {
            const ty = topY + (t / 20) * scopeH;
            x.beginPath(); x.moveTo(midX - 2.5, ty); x.lineTo(midX + 2.5, ty); x.stroke();
        }

        // Slice sample window according to timebase zoom (1x=32pts, 2x=18pts, 4x=10pts)
        const takeN = this.scopeScale === 1 ? this.histCpu.length : (this.scopeScale === 2 ? 18 : 10);
        const sliceOf = (arr) => arr.slice(-takeN);
        const cpuS = sliceOf(this.histCpu);
        const prevS = sliceOf(this.histPrevCpu);
        const memS = sliceOf(this.histMem);
        const netS = sliceOf(this.histNet).map(v => Math.min(100, v * 10));
        const pwrS = sliceOf(this.histPwr);
        const n = cpuS.length;
        const xAt = (i) => padL + (i / Math.max(1, n - 1)) * plotW;
        const yPct = (v) => botY - 4 - (Math.max(0, Math.min(100, v)) / 100) * (scopeH - 8);

        // Smooth spline helper for pro laboratory curve rendering
        const strokeSpline = (arr, col, lw, glow, dashed, fillAlpha) => {
            if (!arr.length) return;
            x.save();
            if (dashed) x.setLineDash([5, 3]);
            if (glow) { x.shadowColor = col; x.shadowBlur = glow; }
            x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.lineCap = 'round';
            x.beginPath();
            x.moveTo(xAt(0), yPct(arr[0]));
            for (let i = 1; i < arr.length - 1; i++) {
                const xc = (xAt(i) + xAt(i + 1)) * 0.5;
                const yc = (yPct(arr[i]) + yPct(arr[i + 1])) * 0.5;
                x.quadraticCurveTo(xAt(i), yPct(arr[i]), xc, yc);
            }
            x.lineTo(xAt(arr.length - 1), yPct(arr[arr.length - 1]));
            x.stroke();
            if (fillAlpha) {
                x.shadowBlur = 0;
                x.lineTo(padL + plotW, botY); x.lineTo(padL, botY); x.closePath();
                const ag = x.createLinearGradient(0, topY, 0, botY);
                ag.addColorStop(0, col + fillAlpha); ag.addColorStop(1, 'rgba(0,0,0,0)');
                x.fillStyle = ag; x.fill();
            }
            x.restore();
        };

        // Trigger threshold horizontal cursor & clean non-overlapping left-side pill badge
        const trigY = yPct(this.scopeTrig);
        const triggered = cpuS[n - 1] >= this.scopeTrig;
        x.save();
        x.setLineDash([3, 4]);
        x.strokeStyle = triggered ? 'rgba(255,46,99,0.78)' : 'rgba(250,204,21,0.52)';
        x.lineWidth = 1.2;
        x.beginPath(); x.moveTo(padL, trigY); x.lineTo(padL + plotW, trigY); x.stroke();
        x.restore();
        // Tiny trigger tick arrow at plot edges (T:% readout lives cleanly in the top header bar!)
        x.fillStyle = triggered ? '#ff4d6d' : '#facc15';
        x.beginPath(); x.moveTo(padL + 1, trigY); x.lineTo(padL - 5, trigY - 3.5); x.lineTo(padL - 5, trigY + 3.5); x.closePath(); x.fill();
        x.beginPath(); x.moveTo(padL + plotW - 1, trigY); x.lineTo(padL + plotW + 5, trigY - 3.5); x.lineTo(padL + plotW + 5, trigY + 3.5); x.closePath(); x.fill();

        // Clip all waveforms strictly inside the scope plot box so glow/cursors never bleed over text!
        x.save();
        x.beginPath();
        x.rect(padL + 1, topY + 1, plotW - 2, scopeH - 2);
        x.clip();
        if (this.scopeCh.pwr) strokeSpline(pwrS, '#39ff14', 1.6, 0, false, null);
        if (this.scopeCh.mem) strokeSpline(memS, '#a855f7', 1.8, 0, false, null);
        if (this.scopeCh.net) strokeSpline(netS, '#facc15', 2.0, 5, true, null);
        if (this.scopeCh.cpu) {
            if (this.scopePersist) strokeSpline(prevS, this.sel.col + '55', 1.8, 0, false, null);
            strokeSpline(cpuS, this.sel.col, 2.7, 11, false, '44');
            // Glowing live CRT beam cursor head inset cleanly from right edge
            const bx = Math.min(padL + plotW - 7, xAt(n - 1)), by = yPct(cpuS[n - 1]);
            x.fillStyle = '#ffffff'; x.beginPath(); x.arc(bx, by, 3.4, 0, Math.PI * 2); x.fill();
            x.strokeStyle = this.sel.col; x.lineWidth = 2; x.beginPath(); x.arc(bx, by, 6.2, 0, Math.PI * 2); x.stroke();
        }
        x.restore();

        // Dedicated non-overlapping right-gutter channel telemetry pill cards!
        const rightVals = [
            ['CH1', Math.round(cpuS[n - 1]) + '%', this.sel.col, this.scopeCh.cpu],
            ['CH2', Math.round(memS[n - 1]) + '%', '#a855f7', this.scopeCh.mem],
            ['CH3', this.histNet[this.histNet.length - 1].toFixed(1) + 'G', '#facc15', this.scopeCh.net],
            ['CH4', Math.round(pwrS[n - 1]) + '%', '#39ff14', this.scopeCh.pwr]
        ];
        rightVals.forEach(([tag, val, col, on], idx) => {
            const ry = topY + 6 + idx * 32;
            const rx = padL + plotW + 9;
            const rw = padR - 13;
            x.fillStyle = on ? 'rgba(6,16,32,0.92)' : 'rgba(10,14,24,0.6)';
            x.fillRect(rx, ry, rw, 26);
            x.strokeStyle = on ? col : '#1e293b'; x.lineWidth = 1;
            x.strokeRect(rx, ry, rw, 26);
            x.fillStyle = on ? col : '#475569';
            x.font = 'bold 8px monospace';
            x.fillText(tag, rx + 5, ry + 10);
            x.fillStyle = on ? '#f8fafc' : '#475569';
            x.font = 'bold 10px monospace';
            x.fillText(val, rx + 5, ry + 22);
        });

        // Scope border & evenly-spaced non-overlapping top status header
        x.strokeStyle = this.drillTicks > 0 ? '#ff2e63' : 'rgba(0,243,255,0.45)';
        x.lineWidth = 1.4; x.strokeRect(padL, topY, plotW, scopeH);

        x.fillStyle = '#e2f6ff'; x.font = 'bold 9.5px monospace';
        x.fillText('DSO-4200 // ' + this.sel.name, 6, 14);
        x.save();
        x.textAlign = 'center';
        x.fillStyle = this.scopeHold ? '#ff2e63' : (this.drillTicks > 0 ? '#ff2e63' : '#39ff14');
        const trigMode = this.scopeHold ? '■ TRIG HOLD' : (this.drillTicks > 0 ? '▲ DDoS SURGE!' : '● TRIG AUTO');
        x.fillText(`${trigMode} · T:${this.scopeTrig}%`, padL + plotW * 0.5, 14);
        x.textAlign = 'right';
        const divTxt = this.scopeScale === 1 ? '50ms/div' : (this.scopeScale === 2 ? '20ms/div' : '10ms/div');
        x.fillStyle = '#7df9ff'; x.fillText('TB: ' + divTxt + ' · 20GSa/s', W - 6, 14);
        x.restore();

        // Live Digital Measurement Readout Strip between Scope & FFT!
        const minV = Math.round(Math.min.apply(null, cpuS));
        const maxV = Math.round(Math.max.apply(null, cpuS));
        const avgV = Math.round(cpuS.reduce((a, b) => a + b, 0) / n);
        const rmsV = Math.round(Math.sqrt(cpuS.reduce((a, b) => a + b * b, 0) / n));
        const jitMs = (0.12 + Math.abs(cpuS[n - 1] - cpuS[Math.max(0, n - 2)]) * 0.018).toFixed(2);
        x.fillStyle = '#061122'; x.fillRect(padL, botY + 3, plotW, 18);
        x.strokeStyle = 'rgba(0,243,255,0.25)'; x.lineWidth = 1; x.strokeRect(padL, botY + 3, plotW, 18);
        x.font = 'bold 9px monospace';
        x.fillStyle = '#94a3b8';
        x.fillText(`MIN:${minV}%  AVG:${avgV}%  MAX:${maxV}%  RMS:${rmsV}%  JITTER:${jitMs}ms  Vpp:${maxV - minV}%`, padL + 8, botY + 15);

        // ---- LOWER STRIP: 24-BAND LIVE FFT PACKET SPECTRUM ANALYZER (DEDICATED HEADER STRIP -> ZERO BAR OVERLAP!) ----
        const fftHeadH = 18;
        const fftPlotTop = fftTop + fftHeadH + 3;
        const fftPlotBot = fftTop + fftH - 3;
        const fftPlotH = Math.max(24, fftPlotBot - fftPlotTop);

        x.fillStyle = '#030814'; x.fillRect(padL, fftTop, plotW, fftH);
        // Dedicated isolated header bar strictly ABOVE the spectrum bars!
        x.fillStyle = this.drillTicks > 0 ? '#240714' : '#061122';
        x.fillRect(padL, fftTop, plotW, fftHeadH);
        x.strokeStyle = this.drillTicks > 0 ? 'rgba(255,46,99,0.55)' : 'rgba(0,243,255,0.28)';
        x.lineWidth = 1;
        x.beginPath(); x.moveTo(padL, fftTop + fftHeadH); x.lineTo(padL + plotW, fftTop + fftHeadH); x.stroke();
        x.strokeRect(padL, fftTop, plotW, fftH);

        x.fillStyle = '#64748b'; x.font = 'bold 8px monospace';
        x.fillText('FFT', 6, fftPlotTop + 14);
        x.fillText('dBm', 6, fftPlotTop + 26);

        const ppsRate = Math.round((this.drillTicks > 0 ? 460 : 88) + this.fftBins[4] * 1.4);
        x.font = 'bold 8px monospace';
        x.fillStyle = '#cbd5e1';
        x.fillText('SPECTRUM 0Hz..10GHz · ' + ppsRate + 'k pkt/s', padL + 6, fftTop + 12);
        x.save();
        x.textAlign = 'right';
        x.fillStyle = this.drillTicks > 0 ? '#ff4d6d' : '#7df9ff';
        x.fillText(this.drillTicks > 0 ? '● SYN FLOOD SCRUBBING' : 'NOISE FLOOR -92dBm', padL + plotW - 6, fftTop + 12);
        x.restore();

        const nb = this.fftBins.length;
        const bw = (plotW - 10) / nb;
        for (let i = 0; i < nb; i++) {
            const v = Math.max(4, Math.min(100, this.fftBins[i]));
            const pk = Math.max(v, Math.min(100, this.fftPeaks[i]));
            const bh = (v / 100) * (fftPlotH - 4);
            const py = Math.max(fftPlotTop + 3, fftPlotBot - bh);
            const bx = padL + 5 + i * bw;
            const bgBar = x.createLinearGradient(0, fftPlotTop, 0, fftPlotBot);
            bgBar.addColorStop(0, '#ff00a0');
            bgBar.addColorStop(0.45, '#facc15');
            bgBar.addColorStop(1, '#00f3ff');
            x.fillStyle = bgBar;
            x.fillRect(bx + 1, py, Math.max(3, bw - 3), fftPlotBot - py);
            // Floating peak-hold cap strictly clamped inside plot region below header!
            const capY = Math.max(fftPlotTop + 2, fftPlotBot - (pk / 100) * (fftPlotH - 4));
            x.fillStyle = pk > 78 ? '#ff4d6d' : '#fef08a';
            x.fillRect(bx + 1, capY - 2, Math.max(3, bw - 3), 2.5);
        }
    },

    topoNodes() {
        return [
            { id: 'wan',  x: 60,  y: 132, lbl: 'WAN',    sub: '10G ISP',  col: '#facc15', blade: null },
            { id: 'fw1',  x: 174, y: 132, lbl: 'NGFW',   sub: '10.0.0.2', col: '#ff00a0', blade: 'fw1' },
            { id: 'sw1',  x: 304, y: 132, lbl: 'CORE-SW',sub: '10.0.0.1', col: '#00f3ff', blade: 'sw1' },
            { id: 'cmpA', x: 468, y: 48,  lbl: 'AI-A',   sub: 'GPU NODE', col: '#39ff14', blade: 'cmpA' },
            { id: 'cmpB', x: 468, y: 106, lbl: 'AI-B',   sub: 'SIM NODE', col: '#38bdf8', blade: 'cmpB' },
            { id: 'raid', x: 468, y: 164, lbl: 'ZFS-01', sub: '96TB SAN', col: '#a855f7', blade: 'raid' },
            { id: 'ups',  x: 468, y: 222, lbl: 'UPS-PRO',sub: '240V OOB', col: '#fb923c', blade: 'ups' }
        ];
    },

    spawnTopoPacket(burst) {
        const paths = [
            ['wan', 'fw1', 'sw1', 'cmpA'],
            ['wan', 'fw1', 'sw1', 'cmpB'],
            ['wan', 'fw1', 'sw1', 'raid'],
            ['cmpA', 'sw1', 'raid'],
            ['wan', 'fw1']
        ];
        const p = (this.drillTicks > 0 && Math.random() < 0.55) ? ['wan', 'fw1'] : paths[Math.floor(Math.random() * paths.length)];
        const blocked = p.length === 2;
        this.topoPackets.push({
            path: p, seg: 0, t: 0,
            spd: (burst || this.drillTicks > 0) ? (0.30 + Math.random() * 0.16) : (0.16 + Math.random() * 0.10),
            col: blocked ? '#ff2e63' : (burst ? '#facc15' : '#00f3ff'),
            blocked
        });
        if (this.topoPackets.length > 30) this.topoPackets.shift();
    },

    handleTopoClick(e) {
        if (!this.topoCv) return;
        const r = this.topoCv.getBoundingClientRect();
        const mx = (e.clientX - r.left) * (this.topoCv.width / Math.max(1, r.width));
        const my = (e.clientY - r.top) * (this.topoCv.height / Math.max(1, r.height));
        const hit = this.topoNodes().find(nd => nd.blade && Math.hypot(mx - nd.x, my - nd.y) < 36);
        if (hit) this.select(hit.blade);
    },

    drawTopology() {
        if (!this.topoCtx) return;
        const x = this.topoCtx, W = this.topoCv.width, H = this.topoCv.height;
        x.fillStyle = '#030612'; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(0,243,255,0.08)'; x.lineWidth = 1;
        for (let gy = 24; gy < H; gy += 24) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }
        for (let gx = 32; gx < W; gx += 32) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }

        const nodes = this.topoNodes();
        const byId = Object.create(null);
        nodes.forEach(nd => { byId[nd.id] = nd; });

        [['wan', 'fw1'], ['fw1', 'sw1'], ['sw1', 'cmpA'], ['sw1', 'cmpB'], ['sw1', 'raid'], ['sw1', 'ups']].forEach(([a, b]) => {
            const na = byId[a], nb = byId[b];
            const isOff = (na.blade && this.offline[na.blade]) || (nb.blade && this.offline[nb.blade]);
            x.strokeStyle = isOff ? 'rgba(239,68,68,0.35)' : (this.drillTicks > 0 && a === 'wan' ? 'rgba(255,46,99,0.75)' : 'rgba(0,243,255,0.38)');
            x.lineWidth = 2.4;
            x.beginPath(); x.moveTo(na.x, na.y); x.lineTo(nb.x, nb.y); x.stroke();
        });

        for (let i = this.topoPackets.length - 1; i >= 0; i--) {
            const pk = this.topoPackets[i];
            pk.t += pk.spd;
            if (pk.t >= 1) {
                pk.t = 0; pk.seg++;
                if (pk.seg >= pk.path.length - 1) {
                    this.topoPackets.splice(i, 1);
                    this.spawnTopoPacket(false);
                    continue;
                }
            }
            const na = byId[pk.path[pk.seg]], nb = byId[pk.path[pk.seg + 1]];
            if (!na || !nb) continue;
            const px = na.x + (nb.x - na.x) * pk.t;
            const py = na.y + (nb.y - na.y) * pk.t;
            x.save();
            x.shadowColor = pk.col; x.shadowBlur = 10;
            x.fillStyle = pk.col;
            x.beginPath(); x.arc(px, py, pk.blocked ? 4.8 : 3.8, 0, Math.PI * 2); x.fill();
            x.restore();
        }

        nodes.forEach((nd) => {
            const isSel = nd.blade && this.sel && this.sel.id === nd.blade;
            const isOff = nd.blade && this.offline[nd.blade];
            x.save();
            if (isSel) { x.shadowColor = nd.col; x.shadowBlur = 16; }
            x.fillStyle = isOff ? '#1f0b12' : '#081428';
            x.strokeStyle = isOff ? '#ef4444' : (isSel ? '#ffffff' : nd.col);
            x.lineWidth = isSel ? 3 : 2;
            x.beginPath(); x.roundRect(nd.x - 44, nd.y - 21, 88, 42, 7); x.fill(); x.stroke();
            x.restore();
            x.textAlign = 'center';
            x.fillStyle = isOff ? '#fca5a5' : nd.col;
            x.font = 'bold 10px monospace';
            x.fillText(nd.lbl, nd.x, nd.y - 3);
            x.fillStyle = '#cbd5e1';
            x.font = '9px monospace';
            x.fillText(isOff ? 'OFFLINE' : nd.sub, nd.x, nd.y + 12);
        });
        x.textAlign = 'left';
        x.fillStyle = '#94a3b8'; x.font = 'bold 10px monospace';
        x.fillText('LIVE PACKET TOPOLOGY // ZERO-TRUST OPTIC MESH', 10, 16);
    },

    drawHeatmap() {
        if (!this.hmCtx) return;
        const x = this.hmCtx, W = this.hmCv.width, H = this.hmCv.height;
        x.fillStyle = '#040814'; x.fillRect(0, 0, W, H);
        x.fillStyle = '#e2f6ff'; x.font = 'bold 10px monospace';
        x.fillText('LIVE 42U THERMAL AIRFLOW MAP (' + this.coolMode + ' · INTAKE 21°C)', 10, 16);
        const topY = 28, rowH = 22;
        RACK_BLADES.forEach((bl, idx) => {
            const t = this.bladeTemp(bl);
            const norm = Math.max(0, Math.min(1, (t - 20) / 40));
            const y = topY + idx * (rowH + 1);
            const g = x.createLinearGradient(122, y, W - 56, y);
            const hotCol = norm > 0.65 ? '#ff2e4c' : (norm > 0.38 ? '#facc15' : '#39ff14');
            g.addColorStop(0, '#0ea5e9');
            g.addColorStop(0.45, hotCol);
            g.addColorStop(1, norm > 0.55 ? '#ff006e' : '#22c55e');
            x.fillStyle = '#091224'; x.fillRect(122, y, W - 182, rowH - 3);
            x.fillStyle = g;
            x.fillRect(122, y, (W - 182) * (0.28 + norm * 0.72), rowH - 3);
            const flowX = 126 + ((this.tickCount * 16 + idx * 31) % Math.max(40, Math.round((W - 194) * (0.28 + norm * 0.72))));
            x.fillStyle = 'rgba(255,255,255,0.68)';
            x.fillRect(flowX, y + 7, 9, 3);
            x.fillStyle = '#cbd5e1'; x.font = 'bold 9px monospace';
            x.fillText(bl.u + ' ' + bl.name.slice(0, 10), 8, y + 13);
            x.fillStyle = hotCol;
            x.fillText(t + '°C', W - 46, y + 13);
        });
    },

    blinkLeds() {
        document.querySelectorAll('[data-port]').forEach((p) => {
            if (Math.random() < (this.drillTicks > 0 ? 0.72 : 0.34)) p.style.opacity = Math.random() > 0.38 ? '0.98' : '0.20';
        });
    },

    open() {
        this.build();
        host.open(this.id);
        this.syncUI();
        if (!this._iv) {
            this._iv = setInterval(() => {
                const w = document.getElementById(this.id);
                if (!w || w.classList.contains('hidden')) { clearInterval(this._iv); this._iv = null; return; }
                this.tickCount++;
                let changed = false;
                if (this.drillTicks > 0) {
                    this.drillTicks--;
                    if (this.drillTicks === 0) {
                        changed = true;
                        this.pushLog('ALLOW', '#39ff14', 'DDoS MITIGATION COMPLETE: 100% malicious packets dropped · 0ms downtime!');
                        const st = document.getElementById('rackSocStatus');
                        if (st) st.textContent = '✅ DDoS Drill mitigated cleanly · Rack restored to DEFCON 5 nominal!';
                    } else if (this.drillTicks % 8 === 0) {
                        this.pushLog('IDS', '#ff2e63', 'PAW-NGFW-01: Dropped 64k SYN flood frames · DDoS scrubbing ' + Math.round((1 - this.drillTicks / 36) * 100) + '%');
                        this.renderLogs();
                    }
                }
                for (const k in this.rebooting) {
                    if (this.rebooting[k] > 0) {
                        this.rebooting[k]--;
                        changed = true;
                        if (this.rebooting[k] === 0) {
                            delete this.rebooting[k];
                            const bl = RACK_BLADES.find(x => x.id === k);
                            if (bl) this.pushLog('SYS', '#39ff14', bl.name + ' boot complete · services healthy.');
                        }
                    }
                }

                if (!this.scopeHold) {
                    const isOff = !!this.offline[this.sel.id];
                    const drillOn = this.drillTicks > 0;
                    const wave = Math.sin(this.tickCount * 0.48) * 9 + Math.cos(this.tickCount * 1.12) * 5;
                    const base = isOff ? 0 : Math.min(96, Math.max(8, (this.sel.cpu || 18) + (drillOn ? 32 : 0)));
                    this.histPrevCpu.shift();
                    this.histPrevCpu.push(this.histCpu[this.histCpu.length - 1]);
                    this.histCpu.shift();
                    this.histCpu.push(isOff ? 0 : Math.max(4, Math.min(99, base + wave + (Math.random() - 0.5) * (drillOn ? 18 : 10))));

                    const baseMem = isOff ? 0 : Math.min(95, Math.max(6, (this.sel.mem || 24) + (drillOn ? 14 : 0)));
                    this.histMem.shift();
                    this.histMem.push(isOff ? 0 : Math.max(4, Math.min(97, baseMem + Math.sin(this.tickCount * 0.22) * 4 + (Math.random() - 0.5) * 3)));

                    const baseNet = isOff ? 0 : Math.max(0.4, (this.sel.net || 1.2) * (drillOn ? 1.55 : 1.0));
                    this.histNet.shift();
                    this.histNet.push(isOff ? 0 : Math.max(0.1, Math.min(9.9, baseNet + Math.cos(this.tickCount * 0.65) * 1.1 + (Math.random() - 0.5) * 1.0)));

                    const basePwr = isOff ? 4 : Math.min(96, (this.bladeTemp(this.sel) / 72) * 100);
                    this.histPwr.shift();
                    this.histPwr.push(Math.max(4, Math.min(98, basePwr + Math.sin(this.tickCount * 0.35) * 4)));

                    // Update 24-band live FFT spectrum + slow-falling peak-hold caps
                    for (let i = 0; i < this.fftBins.length; i++) {
                        const harmonic = Math.abs(Math.sin(this.tickCount * 0.32 + i * 0.45)) * (drillOn ? 58 : 34);
                        const target = isOff ? 5 : Math.min(98, (drillOn ? 34 : 14) + harmonic + Math.random() * (drillOn ? 24 : 16));
                        this.fftBins[i] = this.fftBins[i] * 0.42 + target * 0.58;
                        this.fftPeaks[i] = Math.max(this.fftBins[i], this.fftPeaks[i] - 2.6);
                    }
                }

                if (this.tickCount % 9 === 0) {
                    const pick = SOC_LOG_POOL[Math.floor(Math.random() * SOC_LOG_POOL.length)];
                    this.pushLog(pick[0], pick[1], pick[2]);
                    this.renderLogs();
                }
                if (this.tickCount % 2 === 0) this.blinkLeds();
                if (changed) this.syncUI();
                else {
                    if (this.tab === 'telemetry') this.drawChart();
                    else if (this.tab === 'topology') this.drawTopology();
                    else if (this.tab === 'thermal') this.drawHeatmap();
                }
            }, 180);
        }
    }
};
window.openServerRackSOC = function () { ServerRackSOC.open(); };
window.openNetworkRackGame = function () { NetworkRackGame.open(); };

/* =====================================================================
   LOUNGE HUB - one launcher for everything above
   ===================================================================== */
const ENTRIES = [
    ['🐶', 'SORRY MR. CODY!',         '3D Boston Terrier couch chase + secrets & trophies!', () => window.openSorryMrCody && window.openSorryMrCody()],
    ['🔌', 'NETWORK RACK CONFIG',     'Configure racked firewalls, VLANs & switches!', () => NetworkRackGame.open()],
    ['❤️', 'ADOPTABLE PET SPOTLIGHT', "This Month's Real-Life Adoptable Dog + Link Preview", () => AdoptSpotlight.open()],
    ['📚', 'CYBERSECURITY PDF LIBRARY', 'Free open-source cybersecurity & hacking PDF books', () => CyberLibrary.open()],
    ['🛍️', 'OFFICIAL MERCH RACK',     'New CyberCritters Fourthwall merch shop',    () => window.openMerchShop && window.openMerchShop()],
    ['🔥', 'PCB SOLDER MASTER',       'Solder CyberCritters circuit boards & earn Bitz', () => SolderGame.open()],
    ['💥', 'CRITTER SMASH MELEE',     'Smash Bros. knockoff on CRT TV & GameCube',   () => CritterSmash.open()],
    ['🛡️', 'FIREWALL TOWER DEFENSE',  'Unique strategy game on Cinema Gaming Wall',  () => FirewallTD.open()],
    ['🖨️', 'CYBER 3D PRINTER LAB',    'Fabricate 3D CyberCritter collectibles',       () => PrinterGame.open()],
    ['🍺', 'GAMER MINI-FRIDGE',       'Ice-cold IGGY BEER & frosted cyber cans',      () => MiniFridge.open()],
    ['🌍', 'GLOBAL CYBER NEWS GLOBE', 'Live world cybersecurity news & threat feed',  () => CyberNewsGlobe.open()],
    ['🧸', 'CRITTER CLAW MACHINE',    'Play the claw game & win CyberCritter prizes', () => ClawGame.open()],
    ['🏎️', 'CYBER GP',          'Racing cockpit — launches Cyber Racer', () => CyberGP.open()],
    ['🥤', 'CYBERCRITTERS DRINK BAR', 'Pour & serve CyberCritters neon drinks',     () => MiniBar.open()],
    ['🏅', 'AGILITY CENTER',          'Run a course with your animal',              () => Agility.open()],
    ['💡', 'LOUNGE TABLE',            'EQ, climate and holo radar',                 () => LoungeTable.open()],
    ['🎬', 'CINEMA WALL',             'Launch any cabinet or channel',              () => Cinema.open()],
    ['🗺️', 'FLOORPLAN',         'Live minimap of this room',                  () => Floorplan.open()],
    ['🏆', 'COLLECTIBLES',            'Records and achievements',                   () => Collectibles.open()]
];

const Hub = {
    id: 'win-lounge-hub',
    build() {
        const win = makeWindow(this.id, '✨', 'LUXURY_LOUNGE.EXE',
                               'top-16 left-1/2 -translate-x-1/2 w-[94vw] sm:w-[460px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.appendChild(head('LUXURY ARCADE LOUNGE', 'text-[#ff5fa2]'));
        const grid = el('div', 'space-y-2');
        ENTRIES.forEach(([icon, name, desc, fn]) => {
            const row = el('button', 'w-full flex items-center gap-3 rounded border p-2 text-left transition-colors');
            row.style.cssText = 'border-color:#243b55;background:#02111c;';
            row.addEventListener('mouseenter', () => { row.style.borderColor = '#ff5fa2'; });
            row.addEventListener('mouseleave', () => { row.style.borderColor = '#243b55'; });
            row.appendChild(el('span', 'text-lg', icon));
            const txt = el('div', 'flex-1');
            txt.appendChild(el('div', 'font-pixel text-[9px] text-[#ffe14d]', name));
            txt.appendChild(el('div', 'font-silk text-[8px] text-[#7a8ba3]', desc));
            row.appendChild(txt);
            row.addEventListener('click', () => { host.sfx('click'); fn(); });
            grid.appendChild(row);
        });
        b.appendChild(grid);
        return win;
    },
    open() { this.build(); host.open(this.id); }
};
window.openLoungeHub = function () { Hub.open(); };

/* =====================================================================
   BOOT
   ===================================================================== */
/* Adds a way into the Agility Center from the habitat window the site
   already has, rather than editing that panel's markup. Nothing existing is
   moved or removed - one row is appended. */
const HabitatLink = {
    installed: false,
    install() {
        if (this.installed) return true;
        const win = document.getElementById('win-habitat');
        if (!win) return false;
        if (document.getElementById('agilityLaunchRow')) { this.installed = true; return true; }
        const row = el('div', 'mt-2 pt-2 border-t border-cyan-500/30 flex flex-wrap gap-2');
        row.id = 'agilityLaunchRow';
        const a = btn('\ud83c\udfc5 AGILITY & ENRICHMENT CENTER',
                      'border-[#b4ff5a] text-[#b4ff5a] hover:bg-[#b4ff5a] hover:text-black');
        a.addEventListener('click', () => Agility.open());
        const bar = btn('\ud83c\udf79 MINI-BAR',
                        'border-[#00f3ff] text-[#00f3ff] hover:bg-[#00f3ff] hover:text-black');
        bar.addEventListener('click', () => MiniBar.open());
        row.appendChild(a); row.appendChild(bar);
        // the window's scrollable body is its last block child
        const body = win.lastElementChild;
        (body || win).appendChild(row);
        // Also attach an Adoptable Pet Spotlight banner button into #win-adopt
        const adoptWin = document.getElementById('win-adopt');
        if (adoptWin && !document.getElementById('adoptSpotlightLaunchRow')) {
            const spotRow = el('div', 'mt-3 pt-3 border-t border-pink-500/40');
            spotRow.id = 'adoptSpotlightLaunchRow';
            const spotBtn = btn("❤️ THIS MONTH'S REAL-LIFE ADOPTABLE PET SPOTLIGHT ↗",
                                'w-full py-2 border-[#ff00a0] bg-[#ff00a0]/20 text-[#fff01f] hover:bg-[#ff00a0] hover:text-white');
            spotBtn.addEventListener('click', () => AdoptSpotlight.open());
            spotRow.appendChild(spotBtn);
            const adoptBody = adoptWin.lastElementChild;
            (adoptBody || adoptWin).appendChild(spotRow);
        }
        this.installed = true;
        return true;
    }
};

function boot() {
    // both of these attach to panels that already exist; if one is not there
    // yet we retry briefly and then give up quietly
    const tasks = [SmartLight, HabitatLink];
    const tryAll = () => tasks.every(t => t.install());
    if (!tryAll()) {
        let tries = 0;
        const t = setInterval(() => {
            if (tryAll() || ++tries > 40) clearInterval(t);
        }, 250);
    }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

/* =====================================================================
   INTERACTIVE CRITTERCO INDUSTRIES // PIP-IGGY 3000 (#win-pipboy3000)
   Authentic Fallout-style wrist-computer themed 100% around CyberCritters:
   STATS (Vault-Iggy Status, S.P.E.C.I.A.L., Cyber Skills, Critter Perks),
   ITEMS (CyberCritters Weapons, Apparel, Aid, Misc with Equip/Use),
   DATA (Fast-Travel Local Crib Map, Quests, CritterCo Holotapes, Live Radio),
   plus Phosphor Color switcher synced live to the 3D desk Pip-Iggy 3000!
   ===================================================================== */
const PIP_THEMES = [
    { id: 'green', name: 'GREEN', col: '#28ff4c', dim: 'rgba(40,255,76,0.22)',  bg: '#031708', glow: 'rgba(40,255,76,0.45)' },
    { id: 'amber', name: 'AMBER', col: '#ffb000', dim: 'rgba(255,176,0,0.22)',  bg: '#180e02', glow: 'rgba(255,176,0,0.45)' },
    { id: 'blue',  name: 'BLUE',  col: '#38bdf8', dim: 'rgba(56,189,248,0.22)', bg: '#03121c', glow: 'rgba(56,189,248,0.45)' },
    { id: 'white', name: 'WHITE', col: '#e2f1ff', dim: 'rgba(226,241,255,0.22)',bg: '#0d1117', glow: 'rgba(226,241,255,0.42)' }
];

const PipBoy3000 = {
    id: 'win-pipboy3000',
    mode: 'STATS',
    sub: { STATS: 'STATUS', ITEMS: 'WEAPONS', DATA: 'LOCAL MAP' },
    themeIdx: 0,
    lightOn: false,
    crtLines: true,
    vatsIdx: 0,
    vatsPart: 0,
    vatsKills: 0,
    vatsFlash: false,
    hp: 92, maxHp: 100, ap: 95, maxAp: 95, rad: 12,
    limbs: { head: 100, torso: 96, larm: 100, rarm: 88, lleg: 100, rleg: 94 },
    bonusSpecial: 3,
    special: [
        { k: 'S', name: 'Strength',     val: 6,  desc: 'Raw CritterCo brawn. Boosts carry capacity for server racks, coffee mugs, and bench gear.' },
        { k: 'P', name: 'Perception',   val: 9,  desc: 'Sharp Boston Terrier ears. Sniffs out phishing lures, rogue packets, and zero-days instantly.' },
        { k: 'E', name: 'Endurance',    val: 7,  desc: 'Radiation & caffeine resistance for marathon SOC threat-hunting shifts in the Digital Crib.' },
        { k: 'C', name: 'Charisma',     val: 8,  desc: 'CyberCritters outreach charm. Every rescue pup and community defender instantly rallies to you.' },
        { k: 'I', name: 'Intelligence', val: 10, desc: 'Maxed Cyber-Defense mastery. Unlocks 6U firewall tuning, Linux forensics, and GrapheneOS ops.' },
        { k: 'A', name: 'Agility',      val: 7,  desc: 'Zoomies-level reflexes for Critter Smash Melee, Orb Runner, and rapid incident containment.' },
        { k: 'L', name: 'Luck',         val: 8,  desc: 'Boosts Claw Machine rare pulls and critical threat-radar hits across the Wasteland Web.' }
    ],
    selIdx: { SPECIAL: 4, SKILLS: 0, PERKS: 0, WEAPONS: 0, APPAREL: 0, AID: 0, MISC: 0, QUESTS: 0, NOTES: 0 },
    skills: [
        { name: 'Cyber Science',    val: 100, desc: 'Hardening CritterOS terminals, configuring 6U NGFW firewall racks, and decoding packet captures.' },
        { name: 'Packet Lockpick',  val: 95,  desc: 'Auditing misconfigured ports, weak credentials, and exposed endpoints before raiders find them.' },
        { name: 'Bench Repair',     val: 92,  desc: 'Precision PCB micro-soldering on the Hakko station and tuning the 3D printer.' },
        { name: 'OpSec Sneak',      val: 88,  desc: 'Running hardened GrapheneOS on Pixel 9 Pro with sandboxed apps and zero telemetry.' },
        { name: 'Community Speech', val: 84,  desc: 'Turning complex security alerts into clear, practical guidance everyone can use.' },
        { name: 'Firewall Ops',     val: 80,  desc: 'Handling the PAW-9000 Cyber Laser Rifle and blocking DDoS waves in Firewall TD.' },
        { name: 'Merch Barter',     val: 76,  desc: 'Scoring maximum Cyber-Bitz in the arcade and unlocking rare gear at the Merch Rack.' },
        { name: 'Paw Medicine',     val: 74,  desc: 'Boosting Critter-Stimpak & Packet-RadAway recovery — keeping Iggy healthy at 100%.' }
    ],
    perks: [
        { name: 'Critter Whiz',            req: 'INT 7, Cyber Science 70', desc: 'Instant mastery inside CritterOS PassForge, Phishing Spotter, Port Scanner, and Cipher labs.' },
        { name: 'Good Boy Friend (Iggy)',  req: 'CHA 6',                   desc: 'Boston Terriers & rescue dogs always greet you with zoomies and +25% Paw Security.' },
        { name: 'Open-Source Scholar',     req: 'INT 4',                   desc: 'Read 23 free open-source cybersecurity & ethical hacking PDF books from the Crib Library.' },
        { name: 'Packet Express Conductor',req: 'Cyber Science 50',        desc: 'Grants 1st-person Train Cab clearance, turbo throttle, and priority whistle right-of-way.' },
        { name: 'Zero-Day Rage!',          req: 'INT 5, Cyber Science 50', desc: 'When a critical CVE hits the Global News Globe, patching speed and espresso intake double.' },
        { name: 'Workbench Rigging',       req: 'Bench Repair 90',         desc: 'Keep every retro console, N64 pad, GameCube, and Nixie clock running like mint.' }
    ],
    items: {
        WEAPONS: [
            { name: 'PAW-9000 Cyber Laser',   dmg: 32, wg: 7.5, val: 950, cnd: 96,  eq: true,  desc: 'CritterCo microfusion firewall disruptor. Vaporizes phishing domains on contact.' },
            { name: 'Iggy Tennis Launcher',   dmg: 16, wg: 3.5, val: 420, cnd: 100, eq: false, desc: 'Fires glowing neon-lime cyber tennis balls inside the Habitat Pod for peak zoomies.' },
            { name: 'Silenced Packet Blaster',dmg: 20, wg: 3.0, val: 340, cnd: 90,  eq: false, desc: 'Quietly drops spoofed SYN floods and rogue beacons on port 443.' },
            { name: 'Hakko Soldering Iron +2',dmg: 14, wg: 1.5, val: 195, cnd: 98,  eq: false, desc: '400°C precision electronics rework iron straight from the Crib workbench.' },
            { name: 'Malware EMP Grenade (x3)',dmg: 48,wg: 1.5, val: 260, cnd: 100, eq: false, desc: 'CritterCo electromagnetic pulse that nukes botnet C2 nodes in one flash.' }
        ],
        APPAREL: [
            { name: 'CyberCritters Hoodie',   dr: 22, wg: 2.0, val: 280, cnd: 100, eq: true,  desc: 'Official Fourthwall CyberCritters armored hoodie. +2 Charisma, +10 Paw Defense.' },
            { name: 'T-51b Iggy Power Armor', dr: 54, wg: 42.0,val: 2600,cnd: 98,  eq: false, desc: 'Custom CritterCo fusion power armor with Boston Terrier ear-antenna vents!' },
            { name: 'Logitech G435 Headset',  dr: 8,  wg: 0.4, val: 160, cnd: 100, eq: true,  desc: 'Cotton Candy Blue & Raspberry wireless comms headset. +10 Radio Signal.' },
            { name: 'Vault-27 Critter Suit',  dr: 12, wg: 1.0, val: 110, cnd: 95,  eq: false, desc: 'Official Year of Iggy 2027 CritterCo jumpsuit. +5 Cyber Science, +3 Repair.' }
        ],
        AID: [
            { name: 'Critter-Stimpak',     qty: 8, wg: 0.0, val: 25, effect: 'HP +30, Heals Paws',   kind: 'stimpak', desc: 'CritterCo auto-injector that restores HP and mends tired paws & limbs.' },
            { name: 'Packet-RadAway',      qty: 5, wg: 0.0, val: 30, effect: 'RAD -25, Purges Junk', kind: 'radaway', desc: 'Flushes tracking cookies, digital radiation, and bad packets cleanly out.' },
            { name: 'Ice-Cold Iggy Beer',  qty: 4, wg: 1.0, val: 45, effect: 'HP +10, AP +20',       kind: 'beer',    desc: 'Frosted signature craft brew chilled inside the Crib Gamer Mini-Fridge.' },
            { name: 'Cyber-Cola Quantum',  qty: 2, wg: 1.0, val: 85, effect: 'AP MAX, RAD +3',       kind: 'quantum', desc: 'Neon-cyan glowing CritterCo energy soda! Instant full Action Point recharge.' },
            { name: 'Encrypted Paw Treat', qty: 6, wg: 0.2, val: 15, effect: 'Feeds Active Critter', kind: 'treat',   desc: 'AES-256 crunchy dog biscuit — tosses a real treat to Iggy in the 3D pod!' }
        ],
        MISC: [
            { name: 'Pixel 9 Pro (GrapheneOS)', wg: 0.2, val: 999, desc: 'Verified Boot locked, sandboxed apps, zero telemetry — sitting right on your desk.' },
            { name: 'CritterCo N64 Controller', wg: 0.4, val: 125, desc: 'Classic gray 3-prong trident controller ready for Cyber GP racing.' },
            { name: 'CritterCo Holotape Drive', wg: 0.1, val: 175, desc: 'Encrypted tape packed with incident response guides & Year of Iggy logs.' },
            { name: 'Iggy-Byte Bobblehead',     wg: 0.5, val: 500, desc: 'Rare Boston Terrier desk collectible. Permanently boosts Cyber Intelligence!' },
            { name: 'FIDO2 Bobby Pins (x14)',   wg: 0.0, val: 28,  desc: 'Hardware security keys & physical lock-audit kit for CritterCo field work.' }
        ]
    },
    activeQuest: 0,
    quests: [
        { title: 'Secure Your Paw!',           done: false, loc: 'PC RIG',      preset: 'pc',      steps: ['Boot CritterOS on the curved ultrawide desk monitor', 'Run PassForge & Phishing Spotter security labs', 'Keep all devices patched with phishing-resistant MFA'] },
        { title: 'Fortify the 6U Firewall Rack',done: false, loc: 'NET RACK',   preset: 'netrack', steps: ['Inspect the wall-mounted 6U Network Rack left of desk', 'Configure NGFW-01 firewall policies & VLAN segmentation', 'Verify green zero-trust packet flow across all 6 missions'] },
        { title: 'Rescue Pup of the Wasteland',done: false, loc: 'SPOTLIGHT',   action: () => AdoptSpotlight.open(), steps: ['Open ADOPT_SPOTLIGHT.PET from the dock or 3D kiosk', 'Meet this month\'s real-life adoptable rescue dog', 'Share their shelter link to help them find a forever home'] },
        { title: 'Holotapes of the Library',   done: false, loc: 'BOOKSHELF',   action: () => CyberLibrary.open(), steps: ['Visit the wooden bookshelf beside the 3D printer', 'Explore 23 free open-source cybersecurity & hacking PDFs', 'Download a guide on Linux, networking, or forensics'] },
        { title: 'All Aboard Packet Express',  done: false, loc: 'TRAIN CAB',   preset: 'train',   steps: ['Board the 1st-person Train Cab via VIEWS ▾', 'Sound the train whistle & test speed/brake throttle', 'Patrol the entire Digital Crib from the ceiling track'] },
        { title: 'Chill at the Mini-Fridge',   done: false, loc: 'MINI-FRIDGE', action: () => MiniFridge.open(), steps: ['Crack open an Ice-Cold Iggy Beer from the Mini-Fridge', 'Spin 2000s techno or anime themes on the Cyber Boombox', 'Try a round of Critter Smash Melee on the CRT TV'] }
    ],
    notes: [
        { title: 'CRITTERCO // FOUNDER LOG',     body: 'CRITTERCO INDUSTRIES HOLOTAPE #001\n\nWelcome to the CyberCritters Digital Crib! Founded in 2026 to deliver practical, approachable cybersecurity guidance so everyday people keep their paws, devices, and families safe.\n\n— Jacob Weingardt, Founder' },
        { title: 'CRITTERCO // REAL LIFE IGGY',  body: 'CRITTERCO INDUSTRIES HOLOTAPE #002\n\nSUBJECT: THE REAL LIFE IGGY\nClick the framed desk photo beside your monitor stand to see the real-life Boston Terrier who inspired CyberCritters.\n\nGOOD BOY RATING: 100 / 100.' },
        { title: 'CRITTERCO // GRAPHENEOS OPS',  body: 'CRITTERCO INDUSTRIES HOLOTAPE #003\n\nFIELD DEVICE: PIXEL 9 PRO (GRAPHENEOS)\n• Hardware Verified Boot: LOCKED\n• Hardened Malloc & Exploit Guards: ON\n• Per-App Network/Sensor Scopes: ARMED\n• Telemetry Leakage: 0 BYTES' },
        { title: 'CRITTERCO // PIP-IGGY MANUAL', body: 'CRITTERCO INDUSTRIES (TM) PIP-IGGY 3000\n\n• Click the color switch on the left bezel to swap phosphor themes (GREEN, AMBER, BLUE, WHITE) — your 3D desk Pip-Iggy updates live too!\n• Click DATA → LOCAL MAP to Fast Travel around the 3D room.\n• Click DATA → RADIO for live Wasteland synth broadcasts.' }
    ],
    radioStation: -1,
    radioAudio: null,
    radioTimer: null,
    rafId: null,
    vbCanvas: null,
    radioCanvas: null,
    sfx(kind) {
        if (!this._ac) {
            setTimeout(() => {
                try {
                    if (!this._ac) this._ac = new (window.AudioContext || window.webkitAudioContext)();
                    this.sfx(kind);
                } catch (_) {}
            }, 0);
            return;
        }
        try {
            const ac = this._ac;
            if (ac.state === 'suspended') ac.resume();
            const now = ac.currentTime;
            const o = ac.createOscillator();
            const g = ac.createGain();
            if (kind === 'tab') {
                o.type = 'square'; o.frequency.setValueAtTime(620, now); o.frequency.exponentialRampToValueAtTime(980, now + 0.045);
                g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
                o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.06);
            } else if (kind === 'heal') {
                o.type = 'sawtooth'; o.frequency.setValueAtTime(340, now); o.frequency.linearRampToValueAtTime(760, now + 0.16);
                g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.23);
            } else if (kind === 'equip') {
                o.type = 'triangle'; o.frequency.setValueAtTime(420, now); o.frequency.setValueAtTime(640, now + 0.04);
                g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
                o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.12);
            } else {
                o.type = 'square'; o.frequency.setValueAtTime(510, now);
                g.gain.setValueAtTime(0.045, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
                o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.04);
            }
        } catch (_) {}
    },
    stopRadio() {
        if (this.radioTimer) { clearInterval(this.radioTimer); this.radioTimer = null; }
        this.radioStation = -1;
    },
    tuneRadio(idx) {
        if (this.radioStation === idx) {
            this.stopRadio();
            this.sfx('click');
            this.render();
            return;
        }
        this.stopRadio();
        this.radioStation = idx;
        this.sfx('tab');
        // Play distinct retro Web Audio broadcast per station!
        const patterns = [
            // 0: CyberCritters Wasteland Radio
            { bpm: 128, wave: 'triangle', notes: [261.6, 329.6, 392.0, 440.0, 392.0, 329.6, 293.7, 349.2, 440.0, 493.9, 440.0, 349.2] },
            // 1: Iggy's Mojave Lo-Fi Beacon
            { bpm: 78,  wave: 'sine',     notes: [220.0, 261.6, 329.6, 293.7, 196.0, 246.9, 293.7, 220.0] },
            // 2: CritterCo SOC Emergency Signal
            { bpm: 150, wave: 'square',   notes: [880, 0, 880, 0, 660, 0, 0, 0, 880, 0, 660, 0] }
        ];
        const st = patterns[idx];
        if (st) {
            let step = 0;
            const playNote = () => {
                const win = document.getElementById(this.id);
                if (!win || win.classList.contains('hidden')) { this.stopRadio(); return; }
                const freq = st.notes[step % st.notes.length];
                step++;
                if (!freq) return;
                try {
                    if (!this._ac) this._ac = new (window.AudioContext || window.webkitAudioContext)();
                    const ac = this._ac;
                    if (ac.state === 'suspended') ac.resume();
                    const now = ac.currentTime;
                    const o = ac.createOscillator();
                    const g = ac.createGain();
                    o.type = st.wave;
                    o.frequency.setValueAtTime(freq, now);
                    const dur = 60 / st.bpm * 0.8;
                    g.gain.setValueAtTime(0.035, now);
                    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
                    o.connect(g); g.connect(ac.destination);
                    o.start(now); o.stop(now + dur + 0.02);
                } catch (_) {}
            };
            playNote();
            this.radioTimer = setInterval(playNote, Math.round((60 / st.bpm) * 1000));
        }
        this.render();
    },
    theme() { return PIP_THEMES[this.themeIdx]; },
    sync3D() {
        const th = this.theme();
        if (window.setPipBoy3DState) {
            try { window.setPipBoy3DState(this.mode, th.col, th.bg); } catch (_) {}
        }
    },
    build() {
        const win = makeWindow(this.id, '📟', 'CRITTERCO INDUSTRIES // PIP-IGGY 3000',
                               'top-10 left-1/2 -translate-x-1/2 w-[96vw] sm:w-[740px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;
        b.style.padding = '8px';
        b.style.background = '#171c19';
        this.root = el('div', 'pb-root space-y-2');
        b.appendChild(this.root);
        // Stop radio & animation loop cleanly when window closes or minimizes
        const closeBtn = win.querySelector('button');
        if (closeBtn) closeBtn.addEventListener('click', () => { this.stopRadio(); this.stopAnim(); });
        if (!this._obs && typeof MutationObserver === 'function') {
            this._obs = new MutationObserver(() => {
                const hidden = win.classList.contains('hidden');
                const min = win.classList.contains('cc-win-minimized');
                if (hidden) this.stopRadio();
                if (hidden || min) this.stopAnim();
                else this.startAnim();
            });
            this._obs.observe(win, { attributes: true, attributeFilter: ['class'] });
        }
        this.render();
        this.startAnim();
        return win;
    },
    stopAnim() {
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    },
    startAnim() {
        if (this.rafId) return;
        const win = document.getElementById(this.id);
        if (!win || win.classList.contains('hidden') || win.classList.contains('cc-win-minimized')) return;
        const loop = (ts) => {
            const w = document.getElementById(this.id);
            if (!w || w.classList.contains('hidden') || w.classList.contains('cc-win-minimized')) {
                this.rafId = null;
                return;
            }
            const t = ts * 0.001;
            const th = this.theme();
            if (this.vbCanvas && this.vbCanvas.isConnected) this.drawVaultBoy(this.vbCanvas, t, th);
            if (this.radioCanvas && this.radioCanvas.isConnected) this.drawRadioWave(this.radioCanvas, t, th);
            this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
    },
    drawVaultBoy(cv, t, th) {
        const ctx = cv.getContext('2d');
        const W = 185, H = 195;
        ctx.save();
        ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.strokeStyle = th.col; ctx.fillStyle = th.col;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const bob = Math.sin(t * 4.4) * 2.5;
        const wag = Math.sin(t * 10.0) * 4.5;
        const cx = W / 2, cy = 62 + bob;

        // Tactical CRT radar backdrop (concentric rings + degree ticks + sweep cone)
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, 98, 66, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, 98, 44, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, 98, 22, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 61, 98 + Math.sin(a) * 61);
            ctx.lineTo(cx + Math.cos(a) * 67, 98 + Math.sin(a) * 67);
            ctx.stroke();
        }
        ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(cx - 76, 98); ctx.lineTo(cx + 76, 98); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, 24); ctx.lineTo(cx, 172); ctx.stroke();
        ctx.setLineDash([]);
        // Phosphor corner brackets framing Vault-Iggy
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 1.6;
        const brk = (bx, by, dx, dy) => {
            ctx.beginPath(); ctx.moveTo(bx + dx * 10, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + dy * 10); ctx.stroke();
        };
        brk(cx - 56, 26, 1, 1); brk(cx + 56, 26, -1, 1); brk(cx - 56, 170, 1, -1); brk(cx + 56, 170, -1, -1);
        const sweepAng = (t * 0.95) % (Math.PI * 2);
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        ctx.moveTo(cx, 98);
        ctx.arc(cx, 98, 66, sweepAng - 0.52, sweepAng);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Soft phosphor fill tint behind Vault-Iggy silhouette for crisp depth
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.beginPath(); ctx.ellipse(cx, cy + 2, 22, 18.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(cx - 19, cy + 22, 38, 42, 11); ctx.fill();
        ctx.restore();

        ctx.lineWidth = 2.6;
        // Tall sculpted Boston Terrier bat-ears with crisp inner fold
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 8); ctx.quadraticCurveTo(cx - 28, cy - 28, cx - 22, cy - 35); ctx.quadraticCurveTo(cx - 11, cy - 28, cx - 6, cy - 16);
        ctx.moveTo(cx + 18, cy - 8); ctx.quadraticCurveTo(cx + 28, cy - 28, cx + 22, cy - 35); ctx.quadraticCurveTo(cx + 11, cy - 28, cx + 6, cy - 16);
        ctx.stroke();
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy - 12); ctx.lineTo(cx - 20, cy - 27); ctx.lineTo(cx - 10, cy - 16);
        ctx.moveTo(cx + 16, cy - 12); ctx.lineTo(cx + 20, cy - 27); ctx.lineTo(cx + 10, cy - 16);
        ctx.stroke();

        // Expressive rounded Boston Terrier head + tuxedo blaze shading
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(cx, cy, 22, 18.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.beginPath(); ctx.moveTo(cx - 6, cy - 18); ctx.lineTo(cx + 6, cy - 18); ctx.lineTo(cx + 8, cy + 12); ctx.lineTo(cx - 8, cy + 12); ctx.closePath(); ctx.fill();
        ctx.restore();

        // Bright expressive eyes (blinking + shiny catchlight)
        ctx.lineWidth = 2.2;
        const blink = (Math.floor(t * 2.4) % 9) === 0;
        if (blink) {
            ctx.beginPath();
            ctx.moveTo(cx - 13, cy - 3); ctx.lineTo(cx - 5, cy - 3);
            ctx.moveTo(cx + 5, cy - 3);  ctx.lineTo(cx + 13, cy - 3);
            ctx.stroke();
        } else {
            ctx.beginPath(); ctx.arc(cx - 9.5, cy - 3, 4.8, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx + 9.5, cy - 3, 4.8, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx - 8.5, cy - 3.2, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 10.5, cy - 3.2, 2.3, 0, Math.PI * 2); ctx.fill();
            // Cute eyebrow flicks
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(cx - 9.5, cy - 7, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx + 9.5, cy - 7, 5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        }

        // Nose, smiling Boston muzzle & bouncing tongue
        ctx.beginPath(); ctx.ellipse(cx, cy + 4.5, 4.8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 8.5); ctx.quadraticCurveTo(cx - 5, cy + 13, cx, cy + 9.5);
        ctx.quadraticCurveTo(cx + 5, cy + 13, cx + 10, cy + 8.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy + 14 + Math.abs(Math.sin(t * 5.0)) * 1.3, 3.6, 4.4, 0, 0, Math.PI);
        ctx.stroke();

        // Vault-Tec Armored Cyber Collar + Paw Medallion
        const app = this.items.APPAREL || [];
        const isEq = (nm) => app.some((a) => a.eq && a.name.indexOf(nm) !== -1);
        const hasArmor = isEq('Power Armor');
        const hasHoodie = !hasArmor && isEq('Hoodie');
        const hasVault = !hasArmor && !hasHoodie && isEq('Vault-27');
        const hasHeadset = isEq('Headset');
        const eqWep = (this.items.WEAPONS || []).find((w) => w.eq);

        // Wireless Logitech G435 Headset drawn snugly over head & ears when equipped!
        if (hasHeadset) {
            ctx.save();
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(cx, cy - 2, 26, Math.PI * 1.12, Math.PI * 1.88);
            ctx.stroke();
            ctx.lineWidth = 2.0;
            ctx.fillRect(cx - 29, cy - 9, 8, 15);
            ctx.strokeRect(cx - 29, cy - 9, 8, 15);
            ctx.fillRect(cx + 21, cy - 9, 8, 15);
            ctx.strokeRect(cx + 21, cy - 9, 8, 15);
            ctx.restore();
        }

        // Collar & Medallion
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(cx - 15, cy + 19.5); ctx.quadraticCurveTo(cx, cy + 24, cx + 15, cy + 19.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy + 24, 3.8, 0, Math.PI * 2); ctx.fill();

        // === LIVE EQUIPPED OUTFIT RENDERED DIRECTLY ON VAULT-IGGY! ===
        if (hasArmor) {
            // T-51b Iggy Power Armor (bulky chest plate + glowing fusion core + chunky pauldrons + ear vents!)
            ctx.save();
            ctx.lineWidth = 3.0;
            ctx.beginPath(); ctx.roundRect(cx - 24, cy + 22, 48, 44, 12); ctx.stroke();
            // Heavy armored pauldrons
            ctx.beginPath(); ctx.ellipse(cx - 26, cy + 31, 9, 11, 0.2, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(cx + 26, cy + 31, 9, 11, -0.2, 0, Math.PI * 2); ctx.stroke();
            // Chest fusion reactor ring
            ctx.beginPath(); ctx.arc(cx, cy + 39, 8.5, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx, cy + 39, 4.2, 0, Math.PI * 2); ctx.fill();
            // Armored waist hydraulic plates & collar lip
            ctx.lineWidth = 2.0;
            ctx.strokeRect(cx - 19, cy + 52, 38, 8);
            ctx.beginPath(); ctx.moveTo(cx - 14, cy + 22); ctx.lineTo(cx - 19, cy + 15); ctx.lineTo(cx + 19, cy + 15); ctx.lineTo(cx + 14, cy + 22); ctx.stroke();
            // Power armor tactical visor bar over eyes
            ctx.globalAlpha = 0.3; ctx.fillRect(cx - 15, cy - 8, 30, 8); ctx.globalAlpha = 1;
            ctx.strokeRect(cx - 15, cy - 8, 30, 8);
            ctx.font = 'bold 6.5px monospace'; ctx.textAlign = 'center';
            ctx.fillText('T51b', cx, cy + 59);
            ctx.restore();
        } else if (hasHoodie) {
            // Official CyberCritters Hoodie (hood collar + drawstrings + kangaroo pocket + paw crest!)
            ctx.save();
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.roundRect(cx - 21, cy + 23, 42, 42, 14); ctx.stroke();
            // Draped hoodie collar bunched softly behind neck
            ctx.beginPath(); ctx.arc(cx, cy + 22, 18, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
            // Hanging drawstrings
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - 6, cy + 25); ctx.lineTo(cx - 7, cy + 40);
            ctx.moveTo(cx + 6, cy + 25); ctx.lineTo(cx + 7, cy + 39);
            ctx.stroke();
            ctx.beginPath(); ctx.arc(cx - 7, cy + 41, 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 7, cy + 40, 1.5, 0, Math.PI * 2); ctx.fill();
            // Front kangaroo pocket
            ctx.strokeRect(cx - 13, cy + 48, 26, 12);
            ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
            ctx.fillText('CC', cx, cy + 42);
            ctx.restore();
        } else if (hasVault) {
            // Vault-27 Critter Suit (collared jumpsuit + vertical zipper + utility belt + "27")
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(cx - 19, cy + 23, 38, 41, 11); ctx.stroke();
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(cx, cy + 27); ctx.lineTo(cx, cy + 52); ctx.stroke();
            ctx.strokeRect(cx - 18, cy + 51, 36, 6);
            ctx.fillRect(cx - 4, cy + 50, 8, 8);
            ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
            ctx.fillText('27', cx, cy + 44);
        } else {
            // Classic tuxedo Boston chest fur (no outfit equipped!)
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(cx - 17, cy + 23, 34, 40, 12); ctx.stroke();
            ctx.save();
            ctx.globalAlpha = 0.25;
            ctx.beginPath(); ctx.ellipse(cx, cy + 42, 9, 14, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        // Cute wagging nub tail peeking left hip
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - (hasArmor ? 24 : 19), cy + 55);
        ctx.quadraticCurveTo(cx - 30, cy + 49 + wag * 0.45, cx - 28, cy + 42 + wag * 0.85);
        ctx.stroke();

        // Articulated arms — right paw proudly wears a glowing mini Pip-Boy, left paw holds EQUIPPED WEAPON!
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx - (hasArmor ? 25 : 20), cy + 32); ctx.quadraticCurveTo(cx - 31, cy + 40, cx - 35, cy + 49 + Math.sin(t * 3) * 2);
        ctx.moveTo(cx + (hasArmor ? 25 : 20), cy + 32); ctx.quadraticCurveTo(cx + 33, cy + 33, cx + 41, cy + 22 - bob * 0.7);
        ctx.stroke();
        // Mini Pip-Boy cuff on waving arm
        ctx.lineWidth = 1.8;
        ctx.fillRect(cx + 29, cy + 25 - bob * 0.4, 8, 6);
        ctx.beginPath(); ctx.arc(cx - 36, cy + 50 + Math.sin(t * 3) * 2, 4, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 42, cy + 20 - bob * 0.7, 4.4, 0, Math.PI * 2); ctx.stroke();

        // Draw equipped weapon right in Iggy's left paw!
        if (eqWep) {
            ctx.save();
            ctx.translate(cx - 38, cy + 50 + Math.sin(t * 3) * 2);
            ctx.lineWidth = 1.8;
            if (eqWep.name.indexOf('Laser') !== -1) {
                ctx.strokeRect(-18, -5, 18, 7);
                ctx.beginPath(); ctx.moveTo(-18, -2); ctx.lineTo(-26, -2); ctx.stroke();
                ctx.fillRect(-10, 2, 5, 6);
            } else if (eqWep.name.indexOf('Tennis') !== -1) {
                ctx.strokeRect(-18, -6, 18, 10);
                ctx.beginPath(); ctx.arc(-21, -1, 4.5, 0, Math.PI * 2); ctx.fill();
            } else if (eqWep.name.indexOf('Blaster') !== -1) {
                ctx.strokeRect(-22, -4, 22, 5);
                ctx.fillRect(-6, 1, 4, 6);
            } else if (eqWep.name.indexOf('Soldering') !== -1) {
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -14); ctx.stroke();
                ctx.beginPath(); ctx.arc(-19, -15, 2.5, 0, Math.PI * 2); ctx.fill();
            } else if (eqWep.name.indexOf('Grenade') !== -1) {
                ctx.beginPath(); ctx.arc(-9, 1, 6, 0, Math.PI * 2); ctx.stroke();
                ctx.fillRect(-11, -7, 4, 3);
            }
            ctx.restore();
        }

        // Sculpted legs & rounded Boston boots
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 64); ctx.lineTo(cx - 13, cy + 91); ctx.lineTo(cx - 21, cy + 91);
        ctx.moveTo(cx + 10, cy + 64); ctx.lineTo(cx + 13, cy + 91); ctx.lineTo(cx + 21, cy + 91);
        ctx.stroke();

        // 6 Segmented Iggy Limb Condition Bars (HD, LP, RP, TR, BL, BR)
        const bars = [
            { k: 'head',  x: cx - 20, y: 14,  w: 40, lbl: 'HD' },
            { k: 'larm',  x: 8,       y: 88,  w: 36, lbl: 'LP' },
            { k: 'rarm',  x: W - 44,  y: 88,  w: 36, lbl: 'RP' },
            { k: 'torso', x: cx - 20, y: 178, w: 40, lbl: 'TR' },
            { k: 'lleg',  x: 10,      y: 148, w: 36, lbl: 'BL' },
            { k: 'rleg',  x: W - 46,  y: 148, w: 36, lbl: 'BR' }
        ];
        ctx.font = 'bold 8.5px monospace'; ctx.textAlign = 'center';
        bars.forEach(b => {
            const pct = Math.max(0, Math.min(100, this.limbs[b.k])) / 100;
            const bCol = pct < 0.65 ? '#ffb000' : th.col;
            ctx.strokeStyle = bCol; ctx.lineWidth = 1.4;
            ctx.strokeRect(b.x, b.y, b.w, 8);
            const segs = 5;
            const sw = (b.w - 4) / segs;
            ctx.fillStyle = bCol;
            for (let s = 0; s < segs; s++) {
                if ((s + 0.5) / segs <= pct) {
                    ctx.fillRect(b.x + 2 + s * sw, b.y + 2, sw - 1.5, 4);
                }
            }
            ctx.fillText(b.lbl + ' ' + Math.round(pct * 100) + '%', b.x + b.w / 2, b.y - 3);
        });
        ctx.restore();
    },
    drawRadioWave(cv, t, th) {
        const ctx = cv.getContext('2d');
        const W = 250, H = 148;
        ctx.save();
        ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
        ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
        // Retro oscilloscope grid
        ctx.strokeStyle = th.dim; ctx.lineWidth = 1;
        for (let x = 0; x <= W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y <= H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        ctx.strokeStyle = th.col; ctx.lineWidth = 2.4;
        ctx.beginPath();
        const active = this.radioStation >= 0;
        const freqA = this.radioStation === 0 ? 0.08 : (this.radioStation === 1 ? 0.045 : 0.14);
        const spd   = this.radioStation === 0 ? 6.5  : (this.radioStation === 1 ? 2.4   : 9.0);
        for (let x = 0; x <= W; x += 3) {
            const env = Math.sin((x / W) * Math.PI);
            const amp = active ? (22 + Math.sin(t * 3.1) * 10) * env : 2.5;
            const y = H / 2 + (active
                ? Math.sin(x * freqA + t * spd) * amp + Math.cos(x * freqA * 2.1 - t * spd * 0.7) * (amp * 0.35)
                : (Math.sin(x * 0.2 + t * 5) * 1.5));
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        // Signal strength meter bars (top-right corner)
        for (let i = 0; i < 5; i++) {
            const lit = active && i < (4 + (Math.sin(t * 3.7 + i) > -0.25 ? 1 : 0));
            ctx.fillStyle = lit ? th.col : th.dim;
            const bh = 4 + i * 2.6;
            ctx.fillRect(W - 40 + i * 6, 22 - bh, 4, bh);
        }
        ctx.fillStyle = th.col; ctx.font = 'bold 10px monospace';
        ctx.fillText(active ? 'SIGNAL LOCKED // ON AIR' : 'NO CARRIER // SELECT STATION', 10, H - 10);
        ctx.restore();
    },
    render() {
        if (!this.root) return;
        const th = this.theme();
        this.root.innerHTML = '';
        this.sync3D();

        // === OUTER OVERSEER'S EDITION PIP-BOY 3000 MK V CHASSIS (brushed champagne-gold + olive-steel!) ===
        const shell = el('div', 'pb-shell rounded-xl border-2 p-2.5 sm:p-3 transition-all');
        shell.style.cssText = `background:linear-gradient(155deg,#7c6a43,#4f452d 42%,#2a271d 88%);border-color:#c6ad72;box-shadow:inset 0 2px 6px rgba(255,244,210,0.28),0 0 ${this.lightOn ? '40px ' + th.col : '18px rgba(0,0,0,0.82)'};`;

        // Main horizontal frame: Left Bezel Hardware + Recessed Curved Phosphor CRT Display
        const frame = el('div', 'pb-shell-frame');

        // --- LEFT HARDWARE CONTROL HOUSING (Bolts, Danger-Arc RAD Gauge, LEDs, Knurled Rotary Dial, Speaker Louvers) ---
        const leftHw = el('div', 'pb-left-hw');

        // Engraved manufacturer plate
        const plate = el('div', 'pb-serial-plate', 'CRITTERCO');
        leftHw.appendChild(plate);

        // Analog RAD Geiger Gauge (danger arc green->amber->red + glass glare + red sweep needle!)
        const radWrap = el('div', 'flex flex-col items-center');
        const radDial = el('div', 'pb-rad-dial');
        const radArc = el('div', 'pb-rad-arc');
        radDial.appendChild(radArc);
        const ticks = el('div', 'pb-rad-ticks');
        ticks.textContent = '0  50  100';
        radDial.appendChild(ticks);
        const needle = el('div', 'pb-rad-needle');
        const deg = -68 + Math.min(100, this.rad) * 1.36;
        needle.style.transform = `translateX(-50%) rotate(${deg}deg)`;
        radDial.appendChild(needle);
        const pin = el('div', 'pb-rad-pin');
        radDial.appendChild(pin);
        radWrap.appendChild(radDial);
        radWrap.appendChild(el('div', 'font-mono text-[9px] text-[#f4e2a0] font-bold tracking-wider mt-1', `RADS ${this.rad}`));
        leftHw.appendChild(radWrap);

        // Labeled Status Bulbs Strip (PWR / RAD / LGT)
        const bulbs = el('div', 'pb-led-strip');
        [
            { col: th.col, on: true, tip: 'PWR' },
            { col: '#ff2e2e', on: this.rad > 20, tip: 'RAD' },
            { col: '#ffb000', on: this.lightOn, tip: 'LGT' }
        ].forEach(b => {
            const cell = el('div', 'pb-led-cell');
            const d = el('span', 'pb-led-dot');
            d.style.cssText = `background:${b.on ? b.col : '#232824'};box-shadow:${b.on ? '0 0 9px ' + b.col : 'inset 0 1px 2px rgba(0,0,0,.8)'};`;
            cell.appendChild(d);
            cell.appendChild(el('span', 'pb-led-lbl', b.tip));
            bulbs.appendChild(cell);
        });
        leftHw.appendChild(bulbs);

        // Interactive Knurled Brass Rotary Tuning Dial (click to cycle phosphor theme!)
        const knobWrap = el('div', 'flex flex-col items-center gap-1');
        const knobBtn = el('button', 'pb-rotary-knob');
        knobBtn.type = 'button';
        knobBtn.title = 'Rotate dial to switch phosphor theme';
        knobBtn.setAttribute('aria-label', 'Switch phosphor color theme');
        const knobInd = el('span', 'pb-knob-ind');
        knobInd.style.cssText = `background:${th.col};box-shadow:0 0 8px ${th.col};transform:translateX(-50%) rotate(${-50 + this.themeIdx * 36}deg);`;
        knobBtn.appendChild(knobInd);
        knobBtn.onclick = () => {
            this.themeIdx = (this.themeIdx + 1) % PIP_THEMES.length;
            this.sfx('click');
            this.render();
        };
        knobWrap.appendChild(knobBtn);
        knobWrap.appendChild(el('div', 'pb-knob-lbl', `DIAL · ${th.name}`));
        leftHw.appendChild(knobWrap);

        // Machined cooling / speaker louver grille
        const grille = el('div', 'pb-grille');
        for (let gi = 0; gi < 4; gi++) grille.appendChild(el('span', 'pb-grille-slot'));
        leftHw.appendChild(grille);

        // Phosphor Color & Flashlight Hardware Switches
        const hwBtns = el('div', 'flex flex-col gap-1.5 w-full');
        const colBtn = el('button', 'pb-hw-btn w-full', `◐ ${th.name}`);
        colBtn.type = 'button';
        colBtn.style.cssText = `border-color:${th.col};color:${th.col};`;
        colBtn.onclick = () => {
            this.themeIdx = (this.themeIdx + 1) % PIP_THEMES.length;
            this.sfx('click');
            this.render();
        };
        const lgtBtn = el('button', 'pb-hw-btn w-full', this.lightOn ? '◉ LGT:ON' : '○ LIGHT');
        lgtBtn.type = 'button';
        lgtBtn.style.cssText = `background:${this.lightOn ? th.col : '#101411'};border-color:${th.col};color:${this.lightOn ? '#051008' : th.col};`;
        lgtBtn.onclick = () => {
            this.lightOn = !this.lightOn;
            this.sfx('click');
            this.render();
        };
        const crtBtn = el('button', 'pb-hw-btn w-full', this.crtLines ? '▤ CRT:ON' : '▢ CRT:OFF');
        crtBtn.type = 'button';
        crtBtn.style.cssText = `border-color:${th.dim};color:${th.col};opacity:${this.crtLines ? '1' : '0.68'};`;
        crtBtn.onclick = () => {
            this.crtLines = !this.crtLines;
            this.sfx('click');
            this.render();
        };
        hwBtns.appendChild(colBtn); hwBtns.appendChild(lgtBtn); hwBtns.appendChild(crtBtn);
        leftHw.appendChild(hwBtns);
        leftHw.appendChild(el('div', 'pb-model-stamp', 'MK V · 3000'));
        frame.appendChild(leftHw);

        // --- CENTER RECESSED CURVED FALLOUT PHOSPHOR CRT DISPLAY ---
        const crt = el('div', 'pb-crt rounded-xl border-[4px] p-3 font-mono relative overflow-hidden flex flex-col justify-between');
        crt.style.cssText = `background:radial-gradient(ellipse at 50% 45%,${th.bg} 0%,#010a03 100%);border-color:#0b0e0b;color:${th.col};box-shadow:inset 0 0 38px rgba(0,0,0,0.92),inset 0 0 18px ${th.dim},0 0 10px ${th.dim};text-shadow:0 0 7px ${th.glow};`;
        // Scanline & subtle glass sheen overlay inside CRT (toggleable via ▤ CRT button!)
        const scan = el('div', 'pointer-events-none absolute inset-0');
        scan.style.cssText = 'background:repeating-linear-gradient(0deg,rgba(0,0,0,0.28) 0 1px,transparent 1px 3px),linear-gradient(135deg,rgba(255,255,255,0.06) 0%,transparent 36%);opacity:' + (this.crtLines ? '0.65' : '0.08') + ';';
        crt.appendChild(scan);

        // Live Compass Heading Strip across top bezel of CRT
        const compass = el('div', 'pb-compass relative z-10', 'W · · NW · · [ N · CRIB ] · · NE · · E');
        compass.style.borderColor = th.dim;
        crt.appendChild(compass);

        // AUTHENTIC FALLOUT TOP CATEGORY NOTCH TABS: STAT | INV | DATA | MAP | RADIO
        const curSub = this.sub[this.mode];
        const activeTop = (this.mode === 'DATA' && curSub === 'LOCAL MAP') ? 'MAP'
                        : (this.mode === 'DATA' && curSub === 'RADIO') ? 'RADIO'
                        : (this.mode === 'STATS' ? 'STAT' : (this.mode === 'ITEMS' ? 'INV' : 'DATA'));
        const topTabBar = el('div', 'relative z-10 flex items-end justify-between gap-1 mb-1');
        [
            { key: 'STAT',  go: () => { this.mode = 'STATS'; } },
            { key: 'INV',   go: () => { this.mode = 'ITEMS'; } },
            { key: 'DATA',  go: () => { this.mode = 'DATA'; if (this.sub.DATA === 'LOCAL MAP' || this.sub.DATA === 'RADIO') this.sub.DATA = 'QUESTS'; } },
            { key: 'MAP',   go: () => { this.mode = 'DATA'; this.sub.DATA = 'LOCAL MAP'; } },
            { key: 'RADIO', go: () => { this.mode = 'DATA'; this.sub.DATA = 'RADIO'; } }
        ].forEach((tb) => {
            const on = activeTop === tb.key;
            const b = el('button', 'flex-1 py-1 px-1 font-mono text-xs sm:text-sm font-bold tracking-widest transition whitespace-nowrap', tb.key);
            b.type = 'button';
            b.style.cssText = on
                ? `color:${th.col};border:2px solid ${th.col};border-bottom:2px solid transparent;border-radius:4px 4px 0 0;background:${th.dim};text-shadow:0 0 10px ${th.col};margin-bottom:-2px;z-index:2;`
                : `color:${th.col};opacity:0.55;border:none;border-bottom:2px solid ${th.col};background:transparent;`;
            b.onclick = () => { tb.go(); this.sfx('tab'); this.render(); };
            topTabBar.appendChild(b);
        });
        crt.appendChild(topTabBar);

        // AUTHENTIC SUB-TAB STRIP DIRECTLY UNDER ACTIVE NOTCH!
        const subMap = {
            STATS: ['STATUS', 'V.A.T.S.', 'S.P.E.C.I.A.L.', 'SKILLS', 'PERKS'],
            ITEMS: ['WEAPONS', 'APPAREL', 'AID', 'MISC'],
            DATA:  ['QUESTS', 'NOTES', 'LOCAL MAP', 'RADIO']
        };
        const subBarTop = el('div', 'pb-subbar relative z-10 border-b');
        subBarTop.style.borderColor = th.dim;
        subMap[this.mode].forEach((s) => {
            const on = curSub === s;
            const b = el('button', 'tracking-wider transition', on ? `[ ${s} ]` : s);
            b.type = 'button';
            b.style.cssText = on ? `color:${th.col};opacity:1;text-shadow:0 0 10px ${th.col};` : `color:${th.col};opacity:0.48;`;
            b.onclick = () => { this.sub[this.mode] = s; this.sfx('click'); this.render(); };
            subBarTop.appendChild(b);
        });
        crt.appendChild(subBarTop);

        // MAIN SCREEN BODY
        const content = el('div', 'pb-content relative z-10 flex-1 pr-1');
        this.vbCanvas = null;
        this.radioCanvas = null;

        if (this.mode === 'STATS') {
            if (curSub === 'STATUS') {
                const grid = el('div', 'pb-status-grid grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-3 items-center');
                const cv = document.createElement('canvas');
                cv.width = 370; cv.height = 390;
                cv.className = 'pb-vb-cv mx-auto block';
                this.vbCanvas = cv;
                grid.appendChild(cv);

                const right = el('div', 'space-y-2 text-xs');
                const petName = (window.state && window.state.activeCritterId) ? String(window.state.activeCritterId).toUpperCase() : 'IGGY-BYTE';
                const hdr = el('div', 'flex items-center justify-between gap-2 pb-1 border-b');
                hdr.style.borderColor = th.dim;
                hdr.appendChild(el('div', 'font-bold text-sm tracking-wide', `PIP-IGGY 3000 // ${petName}`));
                const pill = el('span', 'pb-os-pill', 'OS v3.05');
                pill.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                hdr.appendChild(pill);
                right.appendChild(hdr);

                // Segmented HP / AP / RAD visual condition bars
                const meters = el('div', 'space-y-1.5');
                [
                    { lbl: 'HP',  val: this.hp,  max: this.maxHp, col: th.col },
                    { lbl: 'AP',  val: this.ap,  max: this.maxAp, col: th.col },
                    { lbl: 'RAD', val: this.rad, max: 100,        col: this.rad > 45 ? '#ffb000' : th.col }
                ].forEach(m => {
                    const row = el('div', 'pb-meter-row');
                    row.appendChild(el('span', 'pb-meter-lbl', m.lbl));
                    const trk = el('div', 'pb-meter-trk');
                    trk.style.borderColor = m.col;
                    const fl = el('div', 'pb-meter-fill');
                    fl.style.cssText = `width:${Math.round(Math.min(100, (m.val / m.max) * 100))}%;background:repeating-linear-gradient(90deg,${m.col} 0 8px,transparent 8px 10px);box-shadow:0 0 8px ${m.col};`;
                    trk.appendChild(fl);
                    row.appendChild(trk);
                    row.appendChild(el('span', 'pb-meter-val', `${m.val}/${m.max}`));
                    meters.appendChild(row);
                });
                right.appendChild(meters);

                // Resistance & Status Chip Strip (live DR from equipped APPAREL!)
                const totalDr = (this.items.APPAREL || []).reduce((s, a) => s + (a.eq ? (a.dr || 0) : 0), 0);
                const resRow = el('div', 'pb-res-row');
                [
                    ['🛡 DR',  String(totalDr)],
                    ['⚡ EN',  String(totalDr > 40 ? 48 : 35)],
                    ['☢ RES',  String(totalDr > 40 ? 85 : 68)],
                    ['★ PAW',  'GOOD']
                ].forEach(([k, v]) => {
                    const c = el('div', 'pb-res-chip');
                    c.style.cssText = `border-color:${th.dim};background:${th.dim};`;
                    c.appendChild(el('span', 'opacity-75 text-[9px]', k));
                    c.appendChild(el('span', 'font-bold text-[10px]', v));
                    resRow.appendChild(c);
                });
                right.appendChild(resRow);

                // Live Equipped Gear Quick-Swap Strip (shows worn clothes & weapon right on STATUS!)
                const eqBody = (this.items.APPAREL || []).find(a => a.eq && a.name.indexOf('Headset') === -1);
                const eqHead = (this.items.APPAREL || []).find(a => a.eq && a.name.indexOf('Headset') !== -1);
                const eqWepObj = (this.items.WEAPONS || []).find(w => w.eq);
                const gearRow = el('div', 'flex flex-wrap gap-1 text-[10px]');
                const mkGearChip = (lbl, fn) => {
                    const gc = el('button', 'px-1.5 py-0.5 rounded border font-bold transition', lbl);
                    gc.type = 'button';
                    gc.style.cssText = `border-color:${th.dim};background:rgba(0,0,0,.3);color:${th.col};`;
                    gc.onclick = fn;
                    return gc;
                };
                gearRow.appendChild(mkGearChip('👕 ' + (eqBody ? eqBody.name.replace('CyberCritters ', '') : 'NO OUTFIT'), () => {
                    this.mode = 'ITEMS'; this.sub.ITEMS = 'APPAREL'; this.sfx('tab'); this.render();
                }));
                if (eqHead) {
                    gearRow.appendChild(mkGearChip('🎧 G435', () => {
                        this.mode = 'ITEMS'; this.sub.ITEMS = 'APPAREL'; this.sfx('tab'); this.render();
                    }));
                }
                gearRow.appendChild(mkGearChip('🔫 ' + (eqWepObj ? eqWepObj.name.replace('Cyber ', '') : 'UNARMED'), () => {
                    this.mode = 'ITEMS'; this.sub.ITEMS = 'WEAPONS'; this.sfx('tab'); this.render();
                }));
                right.appendChild(gearRow);

                right.appendChild(el('div', 'opacity-85 leading-snug text-[11px]', 'CRITTERCO STATUS: ALL PAWS NOMINAL — FIREWALL ARMED'));

                const stimCount = this.items.AID.find(i => i.kind === 'stimpak').qty;
                const radCount  = this.items.AID.find(i => i.kind === 'radaway').qty;
                const actRow = el('div', 'flex flex-wrap gap-1.5 pt-1');
                const mkAction = (label, fn) => {
                    const b = el('button', 'px-2 py-1 rounded border text-[11px] font-bold transition', label);
                    b.type = 'button';
                    b.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                    b.onclick = fn;
                    return b;
                };
                actRow.appendChild(mkAction(`+ CRITTER-STIM (${stimCount})`, () => this.useAid('stimpak')));
                actRow.appendChild(mkAction(`☢ RAD-PURGE (${radCount})`, () => this.useAid('radaway')));
                actRow.appendChild(mkAction('⚡ TEST RADS', () => {
                    this.hp = Math.max(35, this.hp - 14);
                    this.rad = Math.min(85, this.rad + 12);
                    this.limbs.rarm = Math.max(45, this.limbs.rarm - 18);
                    this.limbs.lleg = Math.max(50, this.limbs.lleg - 14);
                    this.sfx('click');
                    this.render();
                }));
                right.appendChild(actRow);
                // Compact Fallout-style system telemetry strip so expanded monitors look richly balanced
                const specGrid = el('div', 'pb-stat-mini grid grid-cols-2 gap-1.5 pt-2');
                [
                    ['UNIT', 'PIP-IGGY 3000 MK V'],
                    ['PHOSPHOR', th.name + (this.lightOn ? ' · LIGHT ON' : '')],
                    ['FIREWALL', 'NGFW-01 ARMED'],
                    ['OPSEC', 'ZERO TELEMETRY']
                ].forEach(([k, v]) => {
                    const card = el('div', 'px-2 py-1 rounded border text-[10px]');
                    card.style.cssText = `border-color:${th.dim};background:${th.dim};`;
                    card.appendChild(el('div', 'opacity-70 text-[9px]', k));
                    card.appendChild(el('div', 'font-bold truncate', v));
                    specGrid.appendChild(card);
                });
                right.appendChild(specGrid);
                grid.appendChild(right);
                content.appendChild(grid);
            } else if (curSub === 'V.A.T.S.') {
                const threats = [
                    { name: 'PHISH-BOT MK II', hp: 100, svg: '<svg viewBox="0 0 120 120" width="110" height="110" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="60" r="50" stroke-dasharray="6 5" opacity=".45"/><line x1="60" y1="4" x2="60" y2="20"/><line x1="60" y1="100" x2="60" y2="116"/><line x1="4" y1="60" x2="20" y2="60"/><line x1="100" y1="60" x2="116" y2="60"/><path d="M60 22 V36"/><path d="M60 22 C74 16 80 28 70 36"/><rect x="34" y="38" width="52" height="44" rx="10" fill="currentColor" fill-opacity=".14"/><circle cx="48" cy="56" r="6" fill="currentColor"/><circle cx="72" cy="56" r="6" fill="currentColor"/><path d="M44 70 Q60 79 76 70"/><path d="M26 50 H34 M86 50 H94"/><path d="M48 82 V94 M72 82 V94"/></svg>', parts: [{ n: 'LURE ANTENNA', p: 95 }, { n: 'OPTIC CORE', p: 84 }, { n: 'SMTP PORT', p: 68 }] },
                    { name: 'MALWARE-SLIME',   hp: 100, svg: '<svg viewBox="0 0 120 120" width="110" height="110" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="60" r="50" stroke-dasharray="6 5" opacity=".45"/><path d="M24 72 C24 38 40 24 60 24 C80 24 96 38 96 72 C96 84 86 90 78 86 C70 82 68 92 60 92 C52 92 50 82 42 86 C34 90 24 84 24 72 Z" fill="currentColor" fill-opacity=".16"/><circle cx="48" cy="56" r="6" fill="currentColor"/><circle cx="72" cy="56" r="6" fill="currentColor"/><path d="M45 72 L52 67 L60 74 L68 67 L75 72"/><circle cx="38" cy="40" r="4"/><circle cx="84" cy="44" r="3"/><path d="M60 12 V24 M12 60 H24 M96 60 H108"/></svg>', parts: [{ n: 'PAYLOAD SAC', p: 90 }, { n: 'REGISTRY LINK', p: 76 }, { n: 'NUCLEUS', p: 62 }] },
                    { name: 'WEAK-PW-IMP',     hp: 100, svg: '<svg viewBox="0 0 120 120" width="110" height="110" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="60" r="50" stroke-dasharray="6 5" opacity=".45"/><path d="M36 48 L44 26 L56 40 L60 22 L64 40 L76 26 L84 48"/><rect x="34" y="48" width="52" height="40" rx="8" fill="currentColor" fill-opacity=".15"/><circle cx="60" cy="64" r="8" fill="currentColor"/><path d="M60 72 V81"/><text x="60" y="102" font-size="11" font-family="monospace" font-weight="bold" text-anchor="middle" fill="currentColor" stroke="none">123456</text></svg>', parts: [{ n: 'HEADER CROWN', p: 92 }, { n: 'HASH SHIELD', p: 80 }, { n: 'PASSKEY', p: 58 }] }
                ];
                const tgt = threats[this.vatsIdx % threats.length];
                const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3 items-center');
                const view = el('div', 'pb-vats-box rounded border p-3 flex flex-col items-center justify-center gap-2 relative');
                view.style.cssText = `border-color:${th.col};background:${this.vatsFlash ? th.col : 'rgba(0,0,0,.35)'};color:${this.vatsFlash ? th.bg : th.col};transition:background .15s ease;`;
                view.appendChild(el('div', 'text-[10px] tracking-widest opacity-85 font-bold', `V.A.T.S. LOCK // PATCHED: ${this.vatsKills}`));
                const ico = el('div', 'pb-vats-svg');
                ico.innerHTML = tgt.svg;
                view.appendChild(ico);
                view.appendChild(el('div', 'font-bold text-sm tracking-wider', tgt.name));
                view.appendChild(el('div', 'text-[11px] opacity-90', `HIT PROB: ${tgt.parts[this.vatsPart].p}%  ·  COST: 10 AP`));
                const rhs = el('div', 'space-y-1.5 text-xs');
                tgt.parts.forEach((pt, pi) => {
                    const on = pi === this.vatsPart;
                    const row = el('button', 'w-full flex items-center justify-between px-2.5 py-1.5 rounded font-bold transition');
                    row.type = 'button';
                    row.style.cssText = on ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};color:${th.col};`;
                    row.appendChild(el('span', '', (on ? '▶ ' : '  ') + pt.n));
                    row.appendChild(el('span', '', pt.p + '%'));
                    row.onclick = () => { this.vatsPart = pi; this.sfx('click'); this.render(); };
                    rhs.appendChild(row);
                });
                const fireBtn = el('button', 'w-full px-3 py-1.5 rounded border-2 font-bold tracking-wider transition mt-1', '[ ⚡ FIRE CYBER-PATCH ]');
                fireBtn.type = 'button';
                fireBtn.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                fireBtn.onclick = () => {
                    if (this.ap < 10) {
                        this.ap = this.maxAp;
                        host.toast('⚡ Action Points recharged!');
                    }
                    this.ap = Math.max(0, this.ap - 10);
                    this.vatsKills++;
                    this.vatsFlash = true;
                    this.sfx('heal');
                    if (window.state && typeof window.state.bitz === 'number') {
                        window.state.bitz += 10;
                        if (window.updateStatsUI) window.updateStatsUI();
                        if (window.saveCribProgress) window.saveCribProgress();
                    }
                    host.toast(`🎯 V.A.T.S. PATCHED ${tgt.name}! +10 BITZ`);
                    this.render();
                    setTimeout(() => {
                        this.vatsFlash = false;
                        this.vatsIdx = (this.vatsIdx + 1) % threats.length;
                        this.vatsPart = 0;
                        this.render();
                    }, 220);
                };
                rhs.appendChild(fireBtn);
                grid.appendChild(view); grid.appendChild(rhs);
                content.appendChild(grid);
            } else if (curSub === 'S.P.E.C.I.A.L.') {
                const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3');
                const list = el('div', 'space-y-1');
                this.special.forEach((sp, i) => {
                    const active = this.selIdx.SPECIAL === i;
                    const row = el('div', 'flex items-center justify-between px-2 py-1 rounded cursor-pointer text-xs font-bold');
                    row.style.cssText = active ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};`;
                    row.onclick = () => { this.selIdx.SPECIAL = i; this.sfx('click'); this.render(); };
                    row.appendChild(el('span', '', `${sp.name}`));
                    const rCtl = el('span', 'flex items-center gap-1.5');
                    const minus = el('button', 'px-1.5 rounded border text-[10px]', '−');
                    minus.type = 'button';
                    minus.style.cssText = active ? `border-color:${th.bg};color:${th.bg};` : `border-color:${th.col};`;
                    minus.onclick = (e) => { e.stopPropagation(); if (sp.val > 1) { sp.val--; this.bonusSpecial++; this.sfx('click'); this.render(); } };
                    const plus = el('button', 'px-1.5 rounded border text-[10px]', '+');
                    plus.type = 'button';
                    plus.style.cssText = active ? `border-color:${th.bg};color:${th.bg};` : `border-color:${th.col};`;
                    plus.onclick = (e) => { e.stopPropagation(); if (sp.val < 10 && this.bonusSpecial > 0) { sp.val++; this.bonusSpecial--; this.sfx('equip'); this.render(); } };
                    rCtl.appendChild(minus); rCtl.appendChild(el('span', 'w-5 text-center', String(sp.val))); rCtl.appendChild(plus);
                    row.appendChild(rCtl);
                    list.appendChild(row);
                });
                const sp = this.special[this.selIdx.SPECIAL] || this.special[0];
                const det = el('div', 'p-2.5 rounded border space-y-2 text-xs');
                det.style.borderColor = th.dim;
                det.appendChild(el('div', 'text-lg font-bold tracking-wider', `${sp.k} // ${sp.name.toUpperCase()} : ${sp.val}`));
                det.appendChild(el('p', 'leading-relaxed opacity-90', sp.desc));
                det.appendChild(el('div', 'pt-1 border-t text-[11px] font-bold', `UNSPENT SPECIAL POINTS: ${this.bonusSpecial}`));
                grid.appendChild(list); grid.appendChild(det);
                content.appendChild(grid);
            } else if (curSub === 'SKILLS' || curSub === 'PERKS') {
                const isSkills = curSub === 'SKILLS';
                const arr = isSkills ? this.skills : this.perks;
                const key = isSkills ? 'SKILLS' : 'PERKS';
                const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3');
                const list = el('div', 'space-y-1');
                arr.forEach((it, i) => {
                    const active = this.selIdx[key] === i;
                    const row = el('div', 'flex items-center justify-between px-2 py-1 rounded cursor-pointer text-xs font-bold');
                    row.style.cssText = active ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};`;
                    row.onclick = () => { this.selIdx[key] = i; this.sfx('click'); this.render(); };
                    row.appendChild(el('span', '', it.name));
                    row.appendChild(el('span', '', isSkills ? String(it.val) : 'ACTIVE'));
                    list.appendChild(row);
                });
                const cur = arr[this.selIdx[key]] || arr[0];
                const det = el('div', 'p-2.5 rounded border space-y-2 text-xs');
                det.style.borderColor = th.dim;
                det.appendChild(el('div', 'text-sm font-bold', cur.name.toUpperCase()));
                if (cur.req) det.appendChild(el('div', 'text-[10px] opacity-80', 'REQUIREMENT: ' + cur.req));
                if (isSkills) det.appendChild(el('div', 'text-base font-bold', `SKILL LEVEL: ${cur.val} / 100`));
                det.appendChild(el('p', 'leading-relaxed opacity-90', cur.desc));
                grid.appendChild(list); grid.appendChild(det);
                content.appendChild(grid);
            }
        } else if (this.mode === 'ITEMS') {
            const cat = curSub;
            const arr = this.items[cat] || [];
            const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3');
            const list = el('div', 'space-y-1');
            arr.forEach((it, i) => {
                const active = (this.selIdx[cat] || 0) === i;
                const row = el('div', 'flex items-center justify-between px-2 py-1 rounded cursor-pointer text-xs font-bold');
                row.style.cssText = active ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};`;
                row.onclick = () => { this.selIdx[cat] = i; this.sfx('click'); this.render(); };
                const prefix = it.eq ? '■ ' : '  ';
                const suffix = it.qty != null ? ` (${it.qty})` : '';
                row.appendChild(el('span', 'truncate', prefix + it.name + suffix));
                row.appendChild(el('span', 'shrink-0 ml-1', it.dmg != null ? `DMG ${it.dmg}` : (it.dr != null ? `DR ${it.dr}` : `${it.val}c`)));
                list.appendChild(row);
            });
            const cur = arr[this.selIdx[cat] || 0] || arr[0];
            const det = el('div', 'p-2.5 rounded border space-y-2 text-xs');
            det.style.borderColor = th.dim;
            if (cur) {
                det.appendChild(el('div', 'text-sm font-bold', cur.name.toUpperCase()));
                const statsLine = [
                    cur.dmg != null ? `DMG ${cur.dmg}` : null,
                    cur.dr  != null ? `DR ${cur.dr}`   : null,
                    cur.wg  != null ? `WG ${cur.wg}`   : null,
                    cur.val != null ? `VAL ${cur.val}` : null
                ].filter(Boolean).join('  │  ');
                det.appendChild(el('div', 'text-[11px] font-bold', statsLine));
                if (cur.cnd != null) {
                    const barW = el('div', 'flex items-center gap-2 text-[10px]');
                    barW.appendChild(el('span', '', 'CND'));
                    const trk = el('div', 'flex-1 h-2 border'); trk.style.borderColor = th.col;
                    const fl = el('div', 'h-full'); fl.style.cssText = `width:${cur.cnd}%;background:${th.col};`;
                    trk.appendChild(fl); barW.appendChild(trk); barW.appendChild(el('span', '', cur.cnd + '%'));
                    det.appendChild(barW);
                }
                if (cur.effect) det.appendChild(el('div', 'text-[11px] font-bold', 'EFFECT: ' + cur.effect));
                det.appendChild(el('p', 'leading-relaxed opacity-90', cur.desc));
                if (cat === 'WEAPONS' || cat === 'APPAREL') {
                    const eqBtn = el('button', 'px-2.5 py-1 rounded border text-[11px] font-bold', cur.eq ? '[■ UNEQUIP]' : '[ EQUIP ]');
                    eqBtn.type = 'button';
                    eqBtn.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                    eqBtn.onclick = () => {
                        if (cat === 'WEAPONS') arr.forEach(w => { if (w !== cur) w.eq = false; });
                        else if (cat === 'APPAREL' && cur.name.indexOf('Headset') === -1) {
                            arr.forEach(a => { if (a !== cur && a.name.indexOf('Headset') === -1) a.eq = false; });
                        }
                        cur.eq = !cur.eq;
                        this.sfx('equip');
                        host.toast(`📟 Pip-Iggy 3000: ${cur.eq ? 'Equipped' : 'Unequipped'} ${cur.name}`);
                        this.render();
                    };
                    det.appendChild(eqBtn);
                } else if (cat === 'AID') {
                    const useBtn = el('button', 'px-2.5 py-1 rounded border text-[11px] font-bold', cur.qty > 0 ? `[ USE (${cur.qty}) ]` : '[ EMPTY ]');
                    useBtn.type = 'button';
                    useBtn.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                    useBtn.onclick = () => this.useAid(cur.kind);
                    det.appendChild(useBtn);
                }
            }
            grid.appendChild(list); grid.appendChild(det);
            content.appendChild(grid);
        } else if (this.mode === 'DATA') {
            if (curSub === 'LOCAL MAP') {
                const wrap = el('div', 'pb-map-wrap space-y-2 text-xs');
                wrap.appendChild(el('div', 'font-bold text-[11px]', 'CRITTERCO LOCAL MAP // DIGITAL CRIB — CLICK ANY MARKER TO FAST TRAVEL'));
                const mapBox = el('div', 'pb-map-box relative rounded border h-[185px] overflow-hidden');
                mapBox.style.cssText = `border-color:${th.col};background:repeating-linear-gradient(0deg,${th.dim} 0 1px,transparent 1px 22px),repeating-linear-gradient(90deg,${th.dim} 0 1px,transparent 1px 22px);`;
                const nodes = [
                    { lbl: 'PC RIG & PIP-IGGY', x: 26, y: 20, preset: 'pc' },
                    { lbl: '6U NET RACK',       x: 11, y: 34, preset: 'netrack' },
                    { lbl: 'CRITTER POD',       x: 50, y: 50, preset: 'critter' },
                    { lbl: 'TV & RED LIONS',    x: 80, y: 52, preset: 'tv' },
                    { lbl: 'MERCH RACK',        x: 42, y: 80, preset: 'merch' },
                    { lbl: 'SOLDER & ARCADE',   x: 18, y: 74, preset: 'solder' },
                    { lbl: 'TRAIN CAB POV',     x: 78, y: 20, preset: 'train' }
                ];
                // Phosphor corridor route lines connecting room landmarks
                const ns = 'http://www.w3.org/2000/svg';
                const svg = document.createElementNS(ns, 'svg');
                svg.setAttribute('viewBox', '0 0 100 100');
                svg.setAttribute('preserveAspectRatio', 'none');
                svg.setAttribute('class', 'pointer-events-none absolute inset-0 w-full h-full');
                const ring = document.createElementNS(ns, 'circle');
                ring.setAttribute('cx', '50'); ring.setAttribute('cy', '50'); ring.setAttribute('r', '18');
                ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', th.col);
                ring.setAttribute('stroke-opacity', '0.28'); ring.setAttribute('stroke-width', '0.45');
                ring.setAttribute('stroke-dasharray', '2 2');
                svg.appendChild(ring);
                const links = [[0,1],[0,2],[0,6],[1,5],[2,3],[2,4],[2,5],[2,6],[4,5],[3,6]];
                links.forEach(([a, b]) => {
                    const ln = document.createElementNS(ns, 'line');
                    ln.setAttribute('x1', String(nodes[a].x)); ln.setAttribute('y1', String(nodes[a].y));
                    ln.setAttribute('x2', String(nodes[b].x)); ln.setAttribute('y2', String(nodes[b].y));
                    ln.setAttribute('stroke', th.col); ln.setAttribute('stroke-opacity', '0.35');
                    ln.setAttribute('stroke-width', '0.45'); ln.setAttribute('stroke-dasharray', '1.8 1.4');
                    svg.appendChild(ln);
                });
                mapBox.appendChild(svg);
                nodes.forEach(n => {
                    const m = el('button', 'pb-map-node absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border text-[9px] font-bold transition whitespace-nowrap', '◆ ' + n.lbl);
                    m.type = 'button';
                    m.style.cssText = `left:${n.x}%;top:${n.y}%;background:${th.bg};border-color:${th.col};color:${th.col};`;
                    m.onclick = () => {
                        this.sfx('equip');
                        if (window.crib3dFocusView) window.crib3dFocusView(n.preset);
                        host.toast('📟 Pip-Iggy Fast Travel → ' + n.lbl);
                        if (window.closeWindow) window.closeWindow(this.id);
                    };
                    mapBox.appendChild(m);
                });
                wrap.appendChild(mapBox);
                content.appendChild(wrap);
            } else if (curSub === 'QUESTS') {
                const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3');
                const list = el('div', 'space-y-1');
                this.quests.forEach((q, i) => {
                    const active = this.selIdx.QUESTS === i;
                    const row = el('div', 'flex items-center justify-between px-2 py-1 rounded cursor-pointer text-xs font-bold');
                    row.style.cssText = active ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};`;
                    row.onclick = () => { this.selIdx.QUESTS = i; this.activeQuest = i; this.sfx('click'); this.render(); };
                    row.appendChild(el('span', 'truncate', (this.activeQuest === i ? '■ ' : '  ') + q.title));
                    list.appendChild(row);
                });
                const q = this.quests[this.selIdx.QUESTS] || this.quests[0];
                const det = el('div', 'p-2.5 rounded border space-y-2 text-xs');
                det.style.borderColor = th.dim;
                det.appendChild(el('div', 'text-sm font-bold', q.title.toUpperCase()));
                const ul = el('div', 'space-y-1 text-[11px]');
                q.steps.forEach(s => ul.appendChild(el('div', '', '▸ ' + s)));
                det.appendChild(ul);
                const goBtn = el('button', 'px-2.5 py-1 rounded border text-[11px] font-bold', `[ FAST TRAVEL: ${q.loc} ]`);
                goBtn.type = 'button';
                goBtn.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                goBtn.onclick = () => {
                    this.sfx('equip');
                    if (window.closeWindow) window.closeWindow(this.id);
                    if (q.action) q.action();
                    else if (q.preset && window.crib3dFocusView) window.crib3dFocusView(q.preset);
                };
                det.appendChild(goBtn);
                grid.appendChild(list); grid.appendChild(det);
                content.appendChild(grid);
            } else if (curSub === 'NOTES') {
                const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3');
                const list = el('div', 'space-y-1');
                this.notes.forEach((n, i) => {
                    const active = this.selIdx.NOTES === i;
                    const row = el('div', 'px-2 py-1 rounded cursor-pointer text-xs font-bold truncate', (active ? '▶ ' : '  ') + n.title);
                    row.style.cssText = active ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};`;
                    row.onclick = () => { this.selIdx.NOTES = i; this.sfx('click'); this.render(); };
                    list.appendChild(row);
                });
                const cur = this.notes[this.selIdx.NOTES] || this.notes[0];
                const det = el('pre', 'p-2.5 rounded border text-[11px] whitespace-pre-wrap leading-relaxed font-mono', cur.body);
                det.style.borderColor = th.dim;
                grid.appendChild(list); grid.appendChild(det);
                content.appendChild(grid);
            } else if (curSub === 'RADIO') {
                const grid = el('div', 'pb-split-grid grid grid-cols-1 sm:grid-cols-2 gap-3 items-center');
                const list = el('div', 'space-y-1.5');
                const stations = [
                    { name: 'CyberCritters Wasteland Radio', idx: 0 },
                    { name: "Iggy's Mojave Lo-Fi Beacon",    idx: 1 },
                    { name: 'CritterCo SOC Emergency Signal',idx: 2 }
                ];
                stations.forEach(st => {
                    const on = this.radioStation === st.idx;
                    const row = el('button', 'w-full text-left px-2.5 py-1.5 rounded text-xs font-bold transition', (on ? '■ [ON AIR] ' : '  ') + st.name);
                    row.type = 'button';
                    row.style.cssText = on ? `background:${th.col};color:${th.bg};text-shadow:none;` : `border:1px solid ${th.dim};color:${th.col};`;
                    row.onclick = () => this.tuneRadio(st.idx);
                    list.appendChild(row);
                });
                const bbBtn = el('button', 'w-full text-left px-2.5 py-1.5 rounded text-xs font-bold border transition', '📻 Open Full Crib Boombox ↗');
                bbBtn.type = 'button';
                bbBtn.style.cssText = `border-color:${th.col};background:${th.dim};color:${th.col};`;
                bbBtn.onclick = () => { this.stopRadio(); host.open('win-boombox'); };
                list.appendChild(bbBtn);

                const cv = document.createElement('canvas');
                cv.width = 500; cv.height = 296;
                cv.className = 'pb-radio-cv w-full rounded border';
                cv.style.borderColor = th.col;
                this.radioCanvas = cv;
                grid.appendChild(list); grid.appendChild(cv);
                content.appendChild(grid);
            }
        }
        crt.appendChild(content);

        // AUTHENTIC FALLOUT BOTTOM TELEMETRY BAR (HP | LEVEL + XP BAR | AP | CAPS/BITZ | DATE)
        const bitz = (window.state && window.state.bitz != null) ? window.state.bitz : 250;
        const lv   = (window.state && window.state.level != null) ? window.state.level : 5;
        const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const foot = el('div', 'pb-telemetry relative z-10');
        const hpBox = el('div', 'px-2 py-1 rounded-sm whitespace-nowrap', `HP ${this.hp}/${this.maxHp}`);
        hpBox.style.cssText = `background:${th.dim};border-top:2px solid ${th.col};`;
        const lvBox = el('div', 'px-2 py-1 rounded-sm flex items-center gap-2');
        lvBox.style.cssText = `background:${th.dim};border-top:2px solid ${th.col};`;
        lvBox.appendChild(el('span', 'whitespace-nowrap', `LEVEL ${lv}`));
        const xpTrk = el('div', 'flex-1 h-2 border'); xpTrk.style.borderColor = th.col;
        const xpFill = el('div', 'h-full'); xpFill.style.cssText = `width:${Math.min(100, 38 + (bitz % 62))}%;background:${th.col};`;
        xpTrk.appendChild(xpFill); lvBox.appendChild(xpTrk);
        const apBox = el('div', 'px-2 py-1 rounded-sm whitespace-nowrap', `AP ${this.ap}/${this.maxAp}`);
        apBox.style.cssText = `background:${th.dim};border-top:2px solid ${th.col};`;
        const dtBox = el('div', 'pb-telemetry-dt px-2 py-1 rounded-sm whitespace-nowrap', `BITZ ${bitz} · ${nowStr}`);
        dtBox.style.cssText = `background:${th.dim};border-top:2px solid ${th.col};`;
        foot.appendChild(hpBox); foot.appendChild(lvBox); foot.appendChild(apBox); foot.appendChild(dtBox);
        crt.appendChild(foot);
        frame.appendChild(crt);
        shell.appendChild(frame);

        // === BOTTOM 3 PHYSICAL PIP-BOY 3000 HARDWARE MODE BUTTONS (STATS / ITEMS / DATA) ===
        const hwFooter = el('div', 'pb-hw-footer grid grid-cols-3 gap-2 pt-2.5 mt-2 border-t border-[#525c53]');
        ['STATS', 'ITEMS', 'DATA'].forEach(m => {
            const on = this.mode === m;
            const b = el('button', 'rounded-md py-1.5 px-2 font-mono font-bold text-xs tracking-widest border-2 flex flex-col items-center gap-1 transition');
            b.type = 'button';
            b.style.cssText = `background:linear-gradient(180deg,${on ? '#37423a' : '#252b27'},#171b18);border-color:${on ? th.col : '#4d574f'};color:${on ? th.col : '#98a69a'};box-shadow:${on ? '0 0 12px ' + th.dim : 'none'};`;
            const led = el('span', 'w-10 h-1.5 rounded-full inline-block');
            led.style.cssText = `background:${on ? th.col : '#2a302c'};box-shadow:${on ? '0 0 8px ' + th.col : 'none'};`;
            b.appendChild(led);
            b.appendChild(el('span', '', m));
            b.onclick = () => { this.mode = m; this.sfx('tab'); this.render(); };
            hwFooter.appendChild(b);
        });
        shell.appendChild(hwFooter);
        this.root.appendChild(shell);
    },
    useAid(kind) {
        const it = this.items.AID.find(i => i.kind === kind);
        if (!it || it.qty <= 0) { host.toast('📟 Out of ' + (it ? it.name : 'item') + '!'); return; }
        it.qty--;
        this.sfx('heal');
        if (kind === 'stimpak') {
            this.hp = Math.min(this.maxHp, this.hp + 30);
            Object.keys(this.limbs).forEach(k => { this.limbs[k] = Math.min(100, this.limbs[k] + 35); });
            host.toast('💉 Critter-Stimpak applied! HP & paws restored.');
        } else if (kind === 'radaway') {
            this.rad = Math.max(0, this.rad - 25);
            host.toast('☢️ Packet-RadAway administered! Junk & rads purged.');
        } else if (kind === 'beer') {
            this.hp = Math.min(this.maxHp, this.hp + 10);
            this.ap = Math.min(this.maxAp, this.ap + 20);
            host.toast('🍺 Ice-Cold Iggy Beer refreshed HP & AP!');
        } else if (kind === 'quantum') {
            this.ap = this.maxAp;
            this.rad = Math.min(99, this.rad + 3);
            host.toast('⚡ Cyber-Cola Quantum! AP maxed (+3 RAD).');
        } else if (kind === 'treat') {
            if (window.petAction) { try { window.petAction('treat'); } catch (_) {} }
            host.toast('🦴 Encrypted Paw Treat tossed to your active critter!');
        }
        this.render();
    },
    prewarm() {
        if (!document.getElementById(this.id)) {
            this.build();
            this._openSig = this.themeIdx + '|' + this.hp + '|' + this.ap + '|' + this.rad + '|' + (window.state?.activeCritterId || '') + '|' + (window.state?.bitz ?? 0);
        }
    },
    open() {
        const sig = this.themeIdx + '|' + this.hp + '|' + this.ap + '|' + this.rad + '|' + (window.state?.activeCritterId || '') + '|' + (window.state?.bitz ?? 0);
        const wasMissing = !document.getElementById(this.id);
        this.build();
        if (!wasMissing && this._openSig !== sig) {
            this.render();
            this._openSig = sig;
        } else if (wasMissing) {
            this._openSig = sig;
        }
        host.open(this.id);
        this.startAnim();
        this.sfx('tab');
    }
};
window.openPipBoy3000 = function () { PipBoy3000.open(); };

/* Exposed so the 3D props and the tests can reach the lounge directly. */
window.CribLounge = {
    hub: Hub, gp: CyberGP, bar: MiniBar, fridge: MiniFridge, printer: PrinterGame,
    smash: CritterSmash, td: FirewallTD, library: CyberLibrary, spotlight: AdoptSpotlight, netrack: NetworkRackGame,
    pipboy: PipBoy3000,
    agility: Agility, claw: ClawGame, solder: SolderGame, globe: CyberNewsGlobe,
    table: LoungeTable, cinema: Cinema, map: Floorplan,
    light: SmartLight, trophy: Collectibles, habitatLink: HabitatLink,
    DRINKS, FRIDGE_STOCK, PRINT_MODELS, SMASH_FIGHTERS, CYBER_PDF_BOOKS, NET_MISSIONS, COURSES, LIGHT_SCENES, PET_NAMES, CLAW_PRIZES, SOLDER_BOARDS,
    open(which) {
        const m = { hub: Hub, gp: CyberGP, bar: MiniBar, fridge: MiniFridge, printer: PrinterGame,
                    smash: CritterSmash, td: FirewallTD, library: CyberLibrary, spotlight: AdoptSpotlight, netrack: NetworkRackGame,
                    pipboy: PipBoy3000,
                    agility: Agility, claw: ClawGame, solder: SolderGame,
                    globe: CyberNewsGlobe, table: LoungeTable, cinema: Cinema, map: Floorplan, trophy: Collectibles };
        if (m[which]) { m[which].open(); return true; }
        return false;
    }
};
})();
