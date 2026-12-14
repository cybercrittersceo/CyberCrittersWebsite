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
    wheel: null, revNeedle: null, raf: null, t: 0, revving: false,
    build() {
        const win = makeWindow(this.id, '🏎️', 'CYBER_GP_SIMULATOR.EXE',
                               'top-14 left-1/2 -translate-x-1/2 w-[94vw] sm:w-[520px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('CYBER GP // DRIVER STATION', 'text-[#ff5fa2]'));

        // --- cockpit view: wheel + dials
        const deck = el('div', 'bg-black border-2 border-[#ff5fa2] rounded p-3 flex items-center gap-4');
        const wheelWrap = el('div', 'relative shrink-0');
        wheelWrap.style.width = '96px'; wheelWrap.style.height = '96px';
        const wheel = el('div', '');
        wheel.style.cssText =
            'width:96px;height:96px;border-radius:50%;border:7px solid #39ff14;' +
            'box-shadow:0 0 14px rgba(57,255,20,.55),inset 0 0 12px rgba(57,255,20,.35);' +
            'position:relative;transition:transform .12s linear;';
        // spokes
        const sp1 = el('div'); sp1.style.cssText = 'position:absolute;left:50%;top:50%;width:62px;height:6px;background:#39ff14;transform:translate(-50%,-50%);';
        const sp2 = el('div'); sp2.style.cssText = 'position:absolute;left:50%;top:50%;width:6px;height:30px;background:#39ff14;transform:translate(-50%,0);';
        const hub = el('div'); hub.style.cssText = 'position:absolute;left:50%;top:50%;width:22px;height:22px;border-radius:50%;background:#0a1020;border:2px solid #39ff14;transform:translate(-50%,-50%);';
        wheel.appendChild(sp1); wheel.appendChild(sp2); wheel.appendChild(hub);
        wheelWrap.appendChild(wheel);
        this.wheel = wheel;

        const dials = el('div', 'flex-1 space-y-2');
        const mkBar = (label, colour, id) => {
            const row = el('div', '');
            const top = el('div', 'flex justify-between');
            top.appendChild(el('span', 'font-silk text-[9px] text-[#9fc4dd]', label));
            const val = el('span', 'font-pixel text-[9px]', '0');
            val.style.color = colour; val.id = id + 'Val';
            top.appendChild(val);
            const track = el('div', 'w-full h-2 bg-[#101b2d] border border-[#243b55] rounded-sm overflow-hidden');
            const fill = el('div', 'h-full'); fill.id = id;
            fill.style.cssText = 'width:0%;background:' + colour + ';transition:width .12s linear;';
            track.appendChild(fill);
            row.appendChild(top); row.appendChild(track);
            return row;
        };
        dials.appendChild(mkBar('ENGINE RPM', '#ff5fa2', 'gpRev'));
        dials.appendChild(mkBar('THROTTLE', '#39ff14', 'gpThr'));
        dials.appendChild(mkBar('BRAKE', '#00f3ff', 'gpBrk'));
        deck.appendChild(wheelWrap); deck.appendChild(dials);
        b.appendChild(deck);

        // --- ignition
        const row = el('div', 'flex flex-wrap gap-2 items-center');
        const ignite = btn('▶ IGNITION // ENTER THE CIRCUIT',
            'border-[#ff5fa2] text-[#ff5fa2] hover:bg-[#ff5fa2] hover:text-black');
        ignite.addEventListener('click', () => this.launch());
        const warm = btn('REV ENGINE');
        warm.addEventListener('click', () => this.rev());
        row.appendChild(ignite); row.appendChild(warm);
        b.appendChild(row);

        const best = el('p', 'font-pixel text-[9px] text-[#ffe14d]');
        best.id = 'gpBestLine';
        b.appendChild(best);

        b.appendChild(simNote(
            'The dials above are a cockpit dressing for the launch button. ' +
            'They are generated here and are not telemetry from the race. ' +
            'IGNITION drops you into CYBER RACER — the arcade run down the ' +
            'projected road, dodging traffic for boosts and overtakes. It is the ' +
            'same game the cockpit in the room opens, and it keeps the same ' +
            'high-score entry it always had, so an old best still reads back. ' +
            'Nothing in this panel awards BITZ.'));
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
        line.textContent = best ? ('CIRCUIT BEST  ' + best + '  (from the cockpit)')
                                : 'CIRCUIT BEST  --  run a race to set one';
    },
    /* Purely visual: spins the wheel and sweeps the dials for a moment. */
    rev() {
        host.sfx('powerup');
        this.revving = true;
        setTimeout(() => { this.revving = false; }, 1600);
    },
    loop() {
        if (this.raf) return;
        const step = () => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            this.t += 1 / 60;
            const amp = this.revving ? 1 : 0.22;
            const rev = (0.5 + 0.5 * Math.sin(this.t * (this.revving ? 9 : 2.1))) * amp;
            const thr = (0.5 + 0.5 * Math.sin(this.t * (this.revving ? 7 : 1.6) + 1.1)) * amp;
            const brk = (0.5 + 0.5 * Math.sin(this.t * 1.3 + 2.2)) * amp * 0.5;
            const set = (id, v) => {
                const f = document.getElementById(id), t = document.getElementById(id + 'Val');
                if (f) f.style.width = Math.round(v * 100) + '%';
                if (t) t.textContent = Math.round(v * (id === 'gpRev' ? 9000 : 100));
            };
            set('gpRev', rev); set('gpThr', thr); set('gpBrk', brk);
            if (this.wheel) this.wheel.style.transform =
                'rotate(' + (Math.sin(this.t * (this.revving ? 4.5 : 1.2)) * (this.revving ? 34 : 9)) + 'deg)';
            this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },
    /* The whole point: hand straight off to the rig's race. */
    launch() {
        host.sfx('powerup');
        if (typeof window.openCyberArcadeGame === 'function' && window.openCyberArcadeGame('racer')) {
            host.close(this.id);
            host.say('Cyber GP: green light, get on the throttle.');
            return true;
        }
        // nothing opened - say so rather than faking a race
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
    { id: 'fizz',  name: 'NEON FIZZ',     colour: '#39ff14', foam: '#d6ffd0', note: 'citrus soda // zero proof', boost: 6 },
    { id: 'cola',  name: 'CIRCUIT COLA',  colour: '#b4571f', foam: '#f0d2b0', note: 'cola // zero proof',       boost: 5 },
    { id: 'punch', name: 'PIXEL PUNCH',   colour: '#ff2d78', foam: '#ffd3e6', note: 'berry punch // zero proof', boost: 7 },
    { id: 'volt',  name: 'VOLT TONIC',    colour: '#00e5ff', foam: '#cdf6ff', note: 'citrus tonic // zero proof', boost: 8 }
];

const MiniBar = {
    id: 'win-minibar',
    sel: DRINKS[0], pouring: false, lastServe: 0, served: 0,
    glassFill: null, stream: null, fridgeLamp: null, raf: null, t: 0,
    build() {
        const win = makeWindow(this.id, '🍹', 'SMART_MINIBAR.EXE',
                               'top-16 right-4 sm:right-8 w-[94vw] sm:w-[440px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('LUXURY SMART MINI-BAR', 'text-[#00f3ff]'));

        /* --- illuminated fridge --------------------------------------- */
        const fridge = el('div', 'rounded border-2 p-2');
        fridge.style.cssText =
            'border-color:#00f3ff;background:linear-gradient(180deg,#041826,#020a12);' +
            'box-shadow:inset 0 0 26px rgba(0,243,255,.22);position:relative;overflow:hidden;';
        const lamp = el('div');
        lamp.style.cssText =
            'position:absolute;inset:0;pointer-events:none;background:' +
            'radial-gradient(120% 60% at 50% 0%,rgba(0,243,255,.30),transparent 70%);' +
            'transition:opacity .35s ease;opacity:.55;';
        fridge.appendChild(lamp);
        this.fridgeLamp = lamp;

        const shelf = el('div', 'relative grid grid-cols-4 gap-2');
        DRINKS.forEach((d) => {
            const slot = el('button', 'rounded border p-1 flex flex-col items-center gap-1 transition-transform');
            slot.style.cssText = 'border-color:#13405c;background:#02111c;';
            slot.setAttribute('data-drink', d.id);
            // a little bottle drawn from divs, tinted to the drink
            const bottle = el('div');
            bottle.style.cssText =
                'width:16px;height:34px;border-radius:3px 3px 5px 5px;position:relative;' +
                'background:linear-gradient(180deg,' + d.colour + '55,' + d.colour + 'dd);' +
                'border:1px solid ' + d.colour + ';box-shadow:0 0 8px ' + d.colour + '66;';
            const neck = el('div');
            neck.style.cssText =
                'position:absolute;left:50%;top:-7px;width:6px;height:8px;transform:translateX(-50%);' +
                'background:' + d.colour + ';border-radius:2px;';
            bottle.appendChild(neck);
            slot.appendChild(bottle);
            slot.appendChild(el('span', 'font-silk text-[7px] text-[#9fc4dd] text-center leading-tight', d.name));
            slot.addEventListener('click', () => this.select(d.id));
            shelf.appendChild(slot);
        });
        fridge.appendChild(shelf);
        b.appendChild(fridge);

        /* --- dispenser + glass ---------------------------------------- */
        const bay = el('div', 'bg-black border-2 border-[#39ff14] rounded p-3 flex items-end justify-center gap-5');
        bay.style.cssText += 'position:relative;min-height:132px;';

        // nozzle
        const nozzle = el('div');
        nozzle.style.cssText =
            'position:absolute;top:8px;left:50%;transform:translateX(-50%);width:26px;height:14px;' +
            'background:#2a3344;border:1px solid #5d6a80;border-radius:3px;';
        bay.appendChild(nozzle);

        // the pour stream
        const stream = el('div');
        stream.style.cssText =
            'position:absolute;top:22px;left:50%;transform:translateX(-50%);width:5px;height:0;' +
            'border-radius:3px;opacity:0;transition:opacity .12s linear;';
        bay.appendChild(stream);
        this.stream = stream;

        // the glass
        const glass = el('div');
        glass.style.cssText =
            'position:relative;width:58px;height:78px;border:2px solid #9fd8ff;border-top:none;' +
            'border-radius:0 0 10px 10px;background:rgba(160,220,255,.08);overflow:hidden;';
        const fill = el('div');
        fill.style.cssText =
            'position:absolute;left:0;right:0;bottom:0;height:0%;transition:height .25s linear;';
        const foam = el('div');
        foam.style.cssText =
            'position:absolute;left:0;right:0;top:-5px;height:7px;border-radius:50%;opacity:0;';
        fill.appendChild(foam);
        glass.appendChild(fill);
        bay.appendChild(glass);
        this.glassFill = fill; this.glassFoam = foam;
        b.appendChild(bay);

        /* --- selection + controls ------------------------------------- */
        const label = el('p', 'font-pixel text-[9px] text-[#39ff14]'); label.id = 'barSelLine';
        b.appendChild(label);

        const row = el('div', 'flex flex-wrap gap-2');
        const pour = btn('🍾 POUR');
        pour.addEventListener('click', () => this.pour());
        const serve = btn('SERVE TO LOUNGE', 'border-[#ffe14d] text-[#ffe14d] hover:bg-[#ffe14d] hover:text-black');
        serve.addEventListener('click', () => this.serve());
        const tidy = btn('CLEAR GLASS', 'border-[#7a8ba3] text-[#7a8ba3] hover:bg-[#7a8ba3] hover:text-black');
        tidy.addEventListener('click', () => this.clearGlass());
        row.appendChild(pour); row.appendChild(serve); row.appendChild(tidy);
        b.appendChild(row);

        const status = el('p', 'font-pixel text-[9px] text-[#ffe14d]'); status.id = 'barStatus';
        b.appendChild(status);

        b.appendChild(simNote(
            'All drinks here are invented soft drinks. The mini-bar is decoration — ' +
            'there is no purchasing, no checkout and no alcohol. The refreshment bonus ' +
            'pays once ever; serving again is just the animation.'));
        this.select(this.sel.id);
        return win;
    },
    open() { this.build(); host.open(this.id); },
    select(id) {
        const d = DRINKS.find(x => x.id === id) || DRINKS[0];
        this.sel = d;
        host.sfx('click');
        const line = document.getElementById('barSelLine');
        if (line) { line.textContent = 'SELECTED  ' + d.name + '  ·  ' + d.note; line.style.color = d.colour; }
        document.querySelectorAll('[data-drink]').forEach((s) => {
            const on = s.getAttribute('data-drink') === d.id;
            s.style.borderColor = on ? d.colour : '#13405c';
            s.style.transform = on ? 'translateY(-2px)' : '';
            s.style.boxShadow = on ? '0 0 10px ' + d.colour + '66' : '';
        });
        if (this.fridgeLamp) {
            this.fridgeLamp.style.background =
                'radial-gradient(120% 60% at 50% 0%,' + d.colour + '44,transparent 70%)';
        }
    },
    /* The actual pour: the stream appears, the glass fills over ~1.4s in the
       drink's own colour, then a head of foam settles on top. */
    pour() {
        if (this.pouring) return;
        const d = this.sel;
        this.pouring = true;
        host.sfx('powerup');
        const stream = this.stream, fill = this.glassFill, foam = this.glassFoam;
        if (stream) {
            stream.style.background = 'linear-gradient(180deg,' + d.colour + 'cc,' + d.colour + ')';
            stream.style.boxShadow = '0 0 8px ' + d.colour;
            stream.style.height = '44px';
            stream.style.opacity = '1';
        }
        if (fill) {
            fill.style.background = 'linear-gradient(180deg,' + d.colour + 'dd,' + d.colour + ')';
            fill.style.transition = 'height 1.4s linear';
            // next frame, so the transition actually runs
            requestAnimationFrame(() => { fill.style.height = '78%'; });
        }
        if (foam) { foam.style.background = d.foam; }
        setTimeout(() => {
            if (stream) { stream.style.opacity = '0'; stream.style.height = '0'; }
            if (foam) { foam.style.opacity = '0.9'; }
            this.pouring = false;
            this.poured = true;
            const s = document.getElementById('barStatus');
            if (s) s.textContent = d.name + ' poured. Ready to serve.';
            host.sfx('click');
        }, 1450);
    },
    clearGlass() {
        const fill = this.glassFill, foam = this.glassFoam;
        if (fill) { fill.style.transition = 'height .3s linear'; fill.style.height = '0%'; }
        if (foam) foam.style.opacity = '0';
        this.poured = false;
        host.sfx('click');
        const s = document.getElementById('barStatus');
        if (s) s.textContent = 'Glass cleared.';
    },
    /* Serving is where anything can be earned, and it is deliberately dull
       after the first time: one claimOnce payout ever, and a small capped
       energy top-up no more than once every 90 seconds. */
    serve() {
        const s = document.getElementById('barStatus');
        if (!this.poured) {
            if (s) s.textContent = 'Pour a drink first.';
            host.sfx('glitch');
            return;
        }
        const d = this.sel;
        this.served++;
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
        label: 'HUSKY · DISTANCE & SCENT COURSE',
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
    iggybyte: 'IGGY-BYTE', kodavolt: 'KODA-VOLT',
    bramcore: 'BRAM-CORE', spikenode: 'SPIKE-NODE'
};

const Agility = {
    id: 'win-agility',
    pet: 'iggybyte', running: false, lastRun: 0, stationEl: null,
    build() {
        const win = makeWindow(this.id, '🏅', 'PET_AGILITY_CENTER.EXE',
                               'top-16 left-4 sm:left-10 w-[94vw] sm:w-[480px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('PET AGILITY & ENRICHMENT CENTER', 'text-[#b4ff5a]'));

        // --- pick an animal (the four that already live in the room)
        const pick = el('div', 'grid grid-cols-2 sm:grid-cols-4 gap-2');
        Object.keys(COURSES).forEach((id) => {
            const p = el('button', 'rounded border p-2 font-pixel text-[8px] transition-colors');
            p.style.cssText = 'border-color:#243b55;color:#9fc4dd;background:#02111c;';
            p.setAttribute('data-pet', id);
            p.textContent = PET_NAMES[id];
            p.addEventListener('click', () => this.choose(id));
            pick.appendChild(p);
        });
        b.appendChild(pick);

        const why = el('p', 'font-silk text-[9px] text-[#7a8ba3] leading-snug'); why.id = 'agWhy';
        b.appendChild(why);

        // --- the course track
        const track = el('div', 'bg-black border-2 border-[#b4ff5a] rounded p-3 space-y-2');
        const lane = el('div', 'relative h-9 rounded bg-[#06121e] border border-[#1d3a2a] overflow-hidden');
        const runner = el('div'); runner.id = 'agRunner';
        runner.style.cssText =
            'position:absolute;top:50%;left:0;width:18px;height:18px;border-radius:50%;' +
            'transform:translate(-50%,-50%);background:#b4ff5a;box-shadow:0 0 10px #b4ff5a;' +
            'transition:left .25s linear;';
        lane.appendChild(runner);
        track.appendChild(lane);
        const stations = el('div', 'grid grid-cols-4 gap-1'); stations.id = 'agStations';
        track.appendChild(stations);
        b.appendChild(track);
        this.stationEl = stations;

        const status = el('p', 'font-pixel text-[9px] text-[#ffe14d]'); status.id = 'agStatus';
        b.appendChild(status);

        const row = el('div', 'flex flex-wrap gap-2');
        const run = btn('▶ RUN COURSE', 'border-[#b4ff5a] text-[#b4ff5a] hover:bg-[#b4ff5a] hover:text-black');
        run.addEventListener('click', () => this.run());
        row.appendChild(run);
        b.appendChild(row);

        b.appendChild(simNote(
            'Each run drives the animal that is already in the room through its own ' +
            'animation controller — the same one the habitat buttons use. The bear and ' +
            'the hedgehog run enrichment circuits rather than dog agility equipment. ' +
            'A course pays its completion bonus once ever, costs energy, and has a cooldown.'));
        this.choose(this.pet);
        return win;
    },
    open() {
        this.build();
        const st = host.state();
        if (st && st.activeCritterId && COURSES[st.activeCritterId]) this.choose(st.activeCritterId);
        host.open(this.id);
    },
    choose(id) {
        if (this.running) return;
        if (!COURSES[id]) return;
        this.pet = id;
        host.sfx('click');
        const c = COURSES[id];
        document.querySelectorAll('[data-pet]').forEach((p) => {
            const on = p.getAttribute('data-pet') === id;
            p.style.borderColor = on ? '#b4ff5a' : '#243b55';
            p.style.color = on ? '#b4ff5a' : '#9fc4dd';
        });
        const why = document.getElementById('agWhy');
        if (why) why.textContent = c.label + ' — ' + c.why;
        this.paintStations(-1);
        const s = document.getElementById('agStatus');
        if (s) s.textContent = 'Ready. ' + c.stations.length + ' stations.';
        const r = document.getElementById('agRunner');
        if (r) r.style.left = '0%';
        // make this the active critter in the room so the run is visible
        if (typeof window.setCritter3D === 'function') {
            try { window.setCritter3D(id); } catch (e) { /* room may still be booting */ }
        }
    },
    paintStations(active) {
        const wrap = this.stationEl || document.getElementById('agStations');
        if (!wrap) return;
        wrap.textContent = '';
        COURSES[this.pet].stations.forEach((st, i) => {
            const cell = el('div', 'rounded border px-1 py-1 text-center');
            const done = active > i, now = active === i;
            cell.style.cssText = 'border-color:' + (now ? '#ffe14d' : done ? '#b4ff5a' : '#243b55') +
                                 ';background:' + (now ? 'rgba(255,225,77,.12)' : 'transparent') + ';';
            const t = el('div', 'font-silk text-[7px] leading-tight', st.n);
            t.style.color = now ? '#ffe14d' : done ? '#b4ff5a' : '#7a8ba3';
            cell.appendChild(t);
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
        this.running = true; this.lastRun = now;
        host.sfx('powerup');
        if (typeof window.setCritter3D === 'function') {
            try { window.setCritter3D(this.pet); } catch (e) {}
        }

        let i = 0;
        const runner = document.getElementById('agRunner');
        const nextStation = () => {
            if (i >= c.stations.length) return this.finish();
            const station = c.stations[i];
            this.paintStations(i);
            if (runner) runner.style.left = Math.round(((i + 0.5) / c.stations.length) * 100) + '%';
            if (s) s.textContent = PET_NAMES[this.pet] + ' — ' + station.n;
            // drive the REAL animal with its existing action controller
            if (typeof window.playCritterAction === 'function') {
                try { window.playCritterAction(station.clip); } catch (e) {}
            }
            host.sfx('click');
            i++;
            setTimeout(nextStation, station.t * 1000);
        };
        nextStation();
    },
    finish() {
        const c = COURSES[this.pet];
        this.running = false;
        this.paintStations(c.stations.length);
        const runner = document.getElementById('agRunner');
        if (runner) runner.style.left = '100%';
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
    build() {
        const win = makeWindow(this.id, '💡', 'SMART_LOUNGE_TABLE.EXE',
                               'bottom-16 left-4 sm:left-10 w-[94vw] sm:w-[440px]');
        const b = bodyOf(win);
        if (b.childElementCount) return win;

        b.appendChild(head('SMART LOUNGE TABLE // SURFACE', 'text-[#ffe14d]'));

        const tabs = el('div', 'flex flex-wrap gap-2');
        [['eq', 'AUDIO EQ'], ['climate', 'ROOM CLIMATE'], ['radar', 'HOLO RADAR']].forEach(([k, lbl]) => {
            const t = btn(lbl, 'border-[#243b55] text-[#9fc4dd] hover:bg-[#ffe14d] hover:text-black');
            t.setAttribute('data-ltmode', k);
            t.addEventListener('click', () => this.setMode(k));
            tabs.appendChild(t);
        });
        b.appendChild(tabs);

        const screen = el('div', 'bg-black border-2 border-[#ffe14d] rounded p-2');
        const cv = document.createElement('canvas');
        cv.width = 400; cv.height = 190;
        cv.style.cssText = 'width:100%;height:auto;display:block;image-rendering:pixelated;';
        screen.appendChild(cv);
        b.appendChild(screen);
        this.cv = cv;

        const note = el('p', 'font-silk text-[9px] text-[#7a8ba3] leading-snug'); note.id = 'ltNote';
        b.appendChild(note);
        this.setMode('eq');
        return win;
    },
    open() { this.build(); host.open(this.id); this.loop(); },
    setMode(m) {
        this.mode = m;
        host.sfx('click');
        document.querySelectorAll('[data-ltmode]').forEach((t) => {
            const on = t.getAttribute('data-ltmode') === m;
            t.style.borderColor = on ? '#ffe14d' : '#243b55';
            t.style.color = on ? '#ffe14d' : '#9fc4dd';
        });
        const note = document.getElementById('ltNote');
        if (!note) return;
        if (m === 'eq') {
            note.textContent = 'Audio EQ follows the boombox’s real playing state: the bars move while a ' +
                               'track is playing and settle when it is stopped.';
        } else if (m === 'climate') {
            note.textContent = 'Room Climate is a simulated lounge readout generated in this panel. ' +
                               'It is not connected to a thermostat and does not read any real sensor, ' +
                               'in this room or anywhere else.';
        } else {
            note.textContent = 'The radar plots the room’s actual object positions, read from the live ' +
                               '3D scene. Tap a blip to open that object’s own interaction.';
        }
        if (m === 'radar') this.wireRadar(); else this.unwireRadar();
    },
    /* --- boombox state, read not invented ----------------------------- */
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
        const step = () => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            this.t += 1 / 60;
            this.draw();
            this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
    },
    draw() {
        const cv = this.cv; if (!cv) return;
        const x = cv.getContext('2d'), W = cv.width, H = cv.height;
        x.fillStyle = '#040a12'; x.fillRect(0, 0, W, H);
        if (this.mode === 'eq') this.drawEQ(x, W, H);
        else if (this.mode === 'climate') this.drawClimate(x, W, H);
        else this.drawRadar(x, W, H);
    },
    drawEQ(x, W, H) {
        const playing = this.audioPlaying();
        const bars = 24, bw = (W - 20) / bars;
        for (let i = 0; i < bars; i++) {
            const base = playing
                ? (0.30 + 0.70 * Math.abs(Math.sin(this.t * (2.1 + i * 0.21) + i * 0.6)))
                      * (1 - i / (bars * 1.8))
                : 0.05 + 0.02 * Math.sin(this.t * 0.8 + i);
            const h = clamp(base, 0.02, 1) * (H - 46);
            const grd = x.createLinearGradient(0, H - 22 - h, 0, H - 22);
            grd.addColorStop(0, '#ff5fa2'); grd.addColorStop(0.5, '#ffe14d'); grd.addColorStop(1, '#39ff14');
            x.fillStyle = grd;
            x.fillRect(10 + i * bw + 1, H - 22 - h, bw - 2, h);
        }
        x.fillStyle = playing ? '#39ff14' : '#5f87a6';
        x.font = '9px monospace';
        x.fillText(playing ? 'PLAYING  ' + this.trackName().slice(0, 42) : 'BOOMBOX STOPPED', 10, 14);
        x.fillStyle = '#243b55'; x.fillRect(10, H - 22, W - 20, 1);
    },
    drawClimate(x, W, H) {
        // a slow, obviously-synthetic lounge readout
        const temp = 21.5 + Math.sin(this.t * 0.11) * 0.9;
        const hum = 44 + Math.sin(this.t * 0.07 + 1.4) * 5;
        const air = 92 + Math.sin(this.t * 0.05 + 0.4) * 4;
        x.font = '9px monospace';
        x.fillStyle = '#5f87a6'; x.fillText('ROOM CLIMATE  (simulated lounge readout)', 10, 14);
        const rows = [
            ['TEMPERATURE', temp.toFixed(1) + ' °C', '#ff9f4d', (temp - 16) / 12],
            ['HUMIDITY',    hum.toFixed(0) + ' %',        '#00f3ff', hum / 100],
            ['AIR QUALITY', air.toFixed(0) + ' / 100',    '#39ff14', air / 100]
        ];
        rows.forEach((r, i) => {
            const y = 40 + i * 46;
            x.fillStyle = '#9fc4dd'; x.fillText(r[0], 10, y);
            x.fillStyle = r[2]; x.font = 'bold 15px monospace';
            x.fillText(r[1], W - 10 - x.measureText(r[1]).width, y + 4);
            x.font = '9px monospace';
            x.fillStyle = '#101b2d'; x.fillRect(10, y + 10, W - 20, 7);
            x.fillStyle = r[2]; x.fillRect(10, y + 10, (W - 20) * clamp(r[3], 0, 1), 7);
        });
    },
    /* --- holographic strategy radar over the REAL room ---------------- */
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
        const cx = W / 2, cy = H / 2 + 6, R = Math.min(W, H) / 2 - 16;
        x.strokeStyle = '#13405c'; x.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
            x.beginPath(); x.arc(cx, cy, R * i / 3, 0, 7); x.stroke();
        }
        x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy);
        x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
        // sweep
        const a = (this.t * 1.1) % (Math.PI * 2);
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, 'rgba(57,255,20,.35)'); g.addColorStop(1, 'rgba(57,255,20,0)');
        x.save(); x.beginPath(); x.moveTo(cx, cy);
        x.arc(cx, cy, R, a - 0.45, a); x.closePath(); x.fillStyle = g; x.fill(); x.restore();

        const pts = this.radarPoints();
        this._hit = [];
        /* Scale from the room's ACTUAL extents, not a fixed divisor. A fixed
           scale quietly dropped whatever fell outside the circle, which made
           the radar claim to plot the room while hiding its far corner. */
        let far = 0.001;
        pts.forEach((p) => { far = Math.max(far, Math.hypot(p.x, p.z)); });
        const SCALE = (R - 4) / far;
        pts.forEach((p) => {
            const px = cx + p.x * SCALE, py = cy + p.z * SCALE;
            if (Math.hypot(px - cx, py - cy) > R) return;
            const lit = Math.abs(((a - Math.atan2(p.z, p.x) + Math.PI * 4) % (Math.PI * 2))) < 0.5;
            x.fillStyle = p.act ? (lit ? '#b4ff5a' : '#39ff14') : '#2d5f7a';
            x.beginPath(); x.arc(px, py, p.act ? 3.4 : 2.2, 0, 7); x.fill();
            this._hit.push({ px, py, p });
        });
        x.font = '9px monospace'; x.fillStyle = '#5f87a6';
        x.fillText('HOLO STRATEGY RADAR · ' + pts.length + ' objects', 10, 14);
    },
    wireRadar() {
        if (this._radarFn || !this.cv) return;
        this._radarFn = (ev) => {
            if (this.mode !== 'radar' || !this._hit) return;
            const r = this.cv.getBoundingClientRect();
            const sx = this.cv.width / r.width, sy = this.cv.height / r.height;
            const mx = (ev.clientX - r.left) * sx, my = (ev.clientY - r.top) * sy;
            let best = null, bd = 14;
            for (const h of this._hit) {
                const d = Math.hypot(h.px - mx, h.py - my);
                if (d < bd) { bd = d; best = h.p; }
            }
            if (!best) return;
            host.sfx('click');
            if (typeof best.act === 'function') {
                host.say('Lounge table: opening ' + (best.tip || best.name));
                try { best.act(); } catch (e) {}
            } else {
                host.say('Lounge table: ' + (best.tip || best.name));
            }
        };
        this.cv.addEventListener('click', this._radarFn);
        this.cv.style.cursor = 'crosshair';
    },
    unwireRadar() {
        if (this._radarFn && this.cv) {
            this.cv.removeEventListener('click', this._radarFn);
            this.cv.style.cursor = '';
        }
        this._radarFn = null;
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
        const step = () => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            this.t += 1 / 60; this.draw();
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
        const step = () => {
            const win = document.getElementById(this.id);
            if (!win || win.classList.contains('hidden')) { this.raf = null; return; }
            this.t += 1 / 60;
            if (!this.collapsed) this.draw();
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
        host.save();
    },
    /* Append a section to the Decor Studio that already exists. If that
       window is not present, nothing is added and nothing breaks. */
    install() {
        if (this.installed) return false;
        const decor = document.getElementById('win-decor');
        if (!decor) return false;
        const host_ = decor.querySelector('[data-body]') ||
                      decor.querySelector('.p-4, .p-3') || decor;
        const wrap = el('div', 'space-y-2 pt-3 mt-3 border-t border-[#243b55]');
        wrap.id = 'smartLightSection';
        wrap.appendChild(head('SMART LIGHTING SCENES', 'text-[#ffe14d]'));

        const grid = el('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2');
        LIGHT_SCENES.forEach((sc) => {
            const t = btn(sc.name, 'border-[#ffe14d] text-[#ffe14d] hover:bg-[#ffe14d] hover:text-black');
            t.addEventListener('click', () => this.apply(sc));
            grid.appendChild(t);
        });
        wrap.appendChild(grid);

        const row = el('div', 'flex items-center gap-2 flex-wrap');
        row.appendChild(el('span', 'font-silk text-[9px] text-[#9fc4dd]', 'CUSTOM ACCENT'));
        const picker = document.createElement('input');
        picker.type = 'color'; picker.value = '#39ff14'; picker.id = 'accentPicker';
        picker.style.cssText = 'width:34px;height:24px;border:1px solid #243b55;background:#02111c;padding:0;cursor:pointer;';
        picker.addEventListener('input', () => this.accent(picker.value));
        row.appendChild(picker);
        const lbl = el('span', 'font-pixel text-[9px] text-[#39ff14]', '#39FF14'); lbl.id = 'accentHexLabel';
        row.appendChild(lbl);
        // a few quick swatches
        ['#39ff14', '#00f3ff', '#ff2d78', '#ffe14d', '#b36bff'].forEach((hx) => {
            const sw = el('button', 'rounded');
            sw.style.cssText = 'width:20px;height:20px;border:1px solid #243b55;background:' + hx + ';';
            sw.addEventListener('click', () => { picker.value = hx; this.accent(hx); });
            row.appendChild(sw);
        });
        wrap.appendChild(row);
        wrap.appendChild(simNote(
            'These drive the room’s existing lighting rig — the same theme, RGB and ' +
            'floor-glow controls this studio already owns. No second lighting controller ' +
            'is created, and animal colours are never touched.'));
        host_.appendChild(wrap);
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
   LOUNGE HUB - one launcher for everything above
   ===================================================================== */
const ENTRIES = [
    ['🏎️', 'CYBER GP',          'Racing cockpit — launches Cyber Racer', () => CyberGP.open()],
    ['🍹', 'SMART MINI-BAR',          'Pour and serve a drink',                     () => MiniBar.open()],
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

/* Exposed so the 3D props and the tests can reach the lounge directly. */
window.CribLounge = {
    hub: Hub, gp: CyberGP, bar: MiniBar, agility: Agility,
    table: LoungeTable, cinema: Cinema, map: Floorplan,
    light: SmartLight, trophy: Collectibles, habitatLink: HabitatLink,
    DRINKS, COURSES, LIGHT_SCENES, PET_NAMES,
    open(which) {
        const m = { hub: Hub, gp: CyberGP, bar: MiniBar, agility: Agility,
                    table: LoungeTable, cinema: Cinema, map: Floorplan, trophy: Collectibles };
        if (m[which]) { m[which].open(); return true; }
        return false;
    }
};
})();
