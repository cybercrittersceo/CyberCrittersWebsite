/* ============================================================
   CYBERCRITTERS PC  -  a working mini desktop environment
   ------------------------------------------------------------
   Boots when the 3D gaming PC is clicked. Virtual filesystem in
   IndexedDB, real window manager, and applications that read the
   site's ACTUAL published articles rather than a copy of them.

   Nothing here can touch the visitor's real machine: the
   "filesystem" is a set of records in their own browser.
   ============================================================ */
(function () {
'use strict';

const DB_VER = 1, STORE = 'nodes';

/* ------------------------------------------------------------------
   STORAGE

   One desktop per browser, kept in this browser alone. There are no
   accounts and nothing is sent anywhere.

   The "__guest" suffix on these names is historical: an earlier build
   kept one store per signed-in account. Keeping the names means every
   desktop already saved on a visitor's machine is found exactly where
   it was left, with nothing to migrate.
   ------------------------------------------------------------------ */
const LEGACY_DB = 'cybercritters_pc';
const LEGACY_PREF = 'cybercritters_pc_prefs_v1';
const LEGACY_NODES = 'cybercritters_pc_nodes_v1';
const scopeDb   = () => 'cybercritters_pc__guest';
const scopePref = () => LEGACY_PREF + '::guest';
const scopeLs   = () => LEGACY_NODES + '::guest';

const uid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* Built-in nodes. Their ids are fixed, so a corrupted record can always be
   repaired back to a known-good name instead of being recreated or dropped. */
/* Removed features. Nothing is retired at present: Notepad and the Recycle
   Bin are part of the desktop again, so their records are kept, not cleared.
   The lists stay here (empty) because the repair pass still consults them and
   a future removal should go through the same audited path. */
const RETIRED_IDS = [];
const RETIRED_KINDS = [];
const BUILTIN = {
    desktop:        { name: 'Desktop',             kind: 'folder', pid: null,      fixed: true },
    docs:           { name: 'Documents',           kind: 'folder', pid: 'desktop', fixed: false },
    'app-computer': { name: 'My Computer',         kind: 'app',    pid: 'desktop', fixed: true, app: 'computer' },
    'app-notepad':  { name: 'Notepad',             kind: 'app',    pid: 'desktop', fixed: true, app: 'notepad' },
    'app-articles': { name: 'Articles',            kind: 'app',    pid: 'desktop', fixed: true, app: 'articles' },
    'app-about':    { name: 'About CyberCritters', kind: 'app',    pid: 'desktop', fixed: true, app: 'about' },
    'app-settings': { name: 'Settings',            kind: 'app',    pid: 'desktop', fixed: true, app: 'settings' },
    trash:          { name: 'Recycle Bin',         kind: 'trash',  pid: 'desktop', fixed: true }
};
/* Shown when a visitor tries to delete something that is not their own note. */
const DELETE_REFUSAL = 'Only notes you created can be deleted. Documents, folders, article shortcuts and applications are kept.';
const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ------------------------------------------------------------------
   PREFERENCES
   ------------------------------------------------------------------ */
const PREF_DEFAULTS = { wallpaper: 'grid', accent: '#5ad8ff', volume: 0.6, muted: false,
                        startupSound: true, iconSize: 'md', crt: true };
const Prefs = {
    d: Object.assign({}, PREF_DEFAULTS),
    load() {
        this.d = Object.assign({}, PREF_DEFAULTS);
        let raw = null;
        try { raw = JSON.parse(localStorage.getItem(scopePref()) || 'null'); } catch (e) {}
        // a desktop saved before accounts existed belongs to the guest here
        if (!raw) {
            try { raw = JSON.parse(localStorage.getItem(LEGACY_PREF) || 'null'); } catch (e) {}
        }
        if (raw) Object.assign(this.d, raw);
    },
    save() { try { localStorage.setItem(scopePref(), JSON.stringify(this.d)); } catch (e) {} },
    replace(obj) { this.d = Object.assign({}, PREF_DEFAULTS, obj || {}); this.save(); }
};

/* ------------------------------------------------------------------
   VIRTUAL FILESYSTEM
   Records live in IndexedDB. If IDB is unavailable (private mode,
   blocked storage) it degrades to localStorage, and if that fails
   too the desktop still runs - it just will not remember anything.
   ------------------------------------------------------------------ */
const VFS = {
    db: null, nodes: new Map(), degraded: false, reason: '',

    async open() {
        try {
            this.db = await new Promise((res, rej) => {
                if (!window.indexedDB) return rej(new Error('no indexedDB'));
                const rq = indexedDB.open(scopeDb(), DB_VER);
                rq.onupgradeneeded = () => {
                    const db = rq.result;
                    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
                };
                rq.onsuccess = () => res(rq.result);
                rq.onerror = () => rej(rq.error || new Error('idb open failed'));
                setTimeout(() => rej(new Error('idb timeout')), 4000);
            });
        } catch (e) {
            this.degraded = true; this.reason = e.message || 'storage unavailable';
        }
        await this.loadAll();
        if (!this.nodes.size) await this.adoptLegacy();
        this.ensureRoots();
        this.repair();
        return this;
    },
    /* Desktops saved before accounts existed sit in the old unscoped
       database. Copy them into the guest scope - never move or delete,
       so an older build still finds its data if the visitor goes back. */
    async adoptLegacy() {
        try {
            if (!window.indexedDB) return;
            const old = await new Promise((res, rej) => {
                const rq = indexedDB.open(LEGACY_DB, DB_VER);
                rq.onupgradeneeded = () => { try { rq.transaction.abort(); } catch (e) {} };
                rq.onsuccess = () => res(rq.result);
                rq.onerror = () => rej(rq.error);
                setTimeout(() => rej(new Error('timeout')), 3000);
            });
            if (!old.objectStoreNames.contains(STORE)) { old.close(); return; }
            const rows = await new Promise((res, rej) => {
                const rq = old.transaction(STORE, 'readonly').objectStore(STORE).getAll();
                rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error);
            });
            old.close();
            rows.forEach(n => { this.nodes.set(n.id, n); this.persist(n); });
            if (rows.length) this.adoptedLegacy = rows.length;
        } catch (e) { /* nothing to adopt */ }
    },

    async loadAll() {
        this.nodes.clear();
        if (this.db) {
            try {
                const all = await new Promise((res, rej) => {
                    const tx = this.db.transaction(STORE, 'readonly');
                    const rq = tx.objectStore(STORE).getAll();
                    rq.onsuccess = () => res(rq.result || []);
                    rq.onerror = () => rej(rq.error);
                });
                all.forEach(n => this.nodes.set(n.id, n));
                return;
            } catch (e) { this.degraded = true; this.reason = 'read failed'; }
        }
        try {
            let raw = JSON.parse(localStorage.getItem(scopeLs()) || 'null');
            if (!raw) raw = JSON.parse(localStorage.getItem(LEGACY_NODES) || 'null');
            (raw || []).forEach(n => this.nodes.set(n.id, n));
        } catch (e) {}
    },
    persist(node) {
        if (this.db) {
            try {
                const tx = this.db.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).put(node);
                return;
            } catch (e) { this.degraded = true; this.reason = 'write failed'; }
        }
        this.flushLS();
    },
    /* The raw store primitive. purge() is the only legitimate caller and it
       has already cleared canDelete, but a built-in id must never reach the
       delete path by any route, so refuse it here as a last line. */
    /* Clearing a retired record out of storage. Used only by the repair
       pass; nothing a visitor can click reaches it. */
    dropRecord(id) {
        if (this.db) {
            try { this.db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id); return true; }
            catch (e) { this.degraded = true; }
        }
        this.flushLS();
        return true;
    },
    remove(id) {
        if (BUILTIN[id]) return false;
        this.nodes.delete(id);
        if (this.db) {
            try { this.db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id); return; }
            catch (e) { this.degraded = true; }
        }
        this.flushLS();
        return true;
    },
    flushLS() {
        try { localStorage.setItem(scopeLs(), JSON.stringify([...this.nodes.values()])); }
        catch (e) { this.degraded = true; this.reason = 'quota exceeded'; }
    },

    ensureRoots() {
        Object.keys(BUILTIN).forEach(id => {
            if (this.nodes.has(id)) return;
            const b = BUILTIN[id];
            const n = { id, pid: b.pid, name: b.name, kind: b.kind, protected: true,
                        origin: 'system', fixed: !!b.fixed,
                        createdAt: Date.now(), updatedAt: Date.now(), trashed: false };
            if (b.app) n.app = b.app;
            this.nodes.set(id, n); this.persist(n);
        });
    },

    /* ----------------------------------------------------------------
       REPAIR - runs on every open, and is idempotent.

       Earlier builds let a protected item be dragged onto the bin and
       left stale icon coordinates behind, so a desktop saved by one of
       those builds can hold records that should never have been there.
       This rescues them in place rather than resetting anything, and
       never removes a record.
       ---------------------------------------------------------------- */
    repair() {
        const log = { stamped: 0, rescued: [], renamed: [], reparented: [], positions: 0 };

        // 1. ownership metadata. Anything the visitor made is theirs; built-ins
        //    are system. Older records predate the field, so stamp them once.
        this.nodes.forEach(n => {
            if (BUILTIN[n.id]) {
                if (n.origin !== 'system' || n.protected !== true) {
                    n.origin = 'system'; n.protected = true; log.stamped++; this.persist(n);
                }
            } else if (!n.origin) {
                n.origin = 'user'; log.stamped++; this.persist(n);
            }
        });

        // 2. built-in records must still describe a built-in
        Object.keys(BUILTIN).forEach(id => {
            const n = this.nodes.get(id), b = BUILTIN[id];
            if (!n) return;
            n.fixed = !!b.fixed;
            if (typeof n.name !== 'string' || !n.name.trim()) { n.name = b.name; log.renamed.push(id); }
            n.kind = b.kind;
            if (b.app) n.app = b.app;
            if (id !== 'desktop' && (!n.pid || !this.nodes.has(n.pid) || n.pid === 'trash')) {
                n.pid = b.pid; log.reparented.push(id);
            }
            if (id === 'desktop') n.pid = null;
            this.persist(n);
        });

        // 3. the Recycle Bin holds deleted notes and nothing else. A note the
        //    visitor deleted stays deleted; anything else that ever ended up in
        //    there (an older build allowed a protected item to be dragged onto
        //    the bin) is lifted back out, because only notes are deletable.
        [...this.nodes.values()].forEach(n => {
            if (!n.trashed && n.pid !== 'trash') return;
            if (n.id === 'trash') return;
            if (this.canDelete(n)) {
                // a legitimately deleted note - leave it in the bin, but make
                // sure both halves of its state agree
                if (n.pid !== 'trash' || n.trashed !== true) {
                    if (n.pid !== 'trash') { n.prevPid = n.pid; }
                    n.pid = 'trash'; n.trashed = true; this.persist(n);
                }
                return;
            }
            const home = (n.prevPid && this.nodes.has(n.prevPid) && n.prevPid !== 'trash')
                ? n.prevPid : 'desktop';
            const un = (node, top) => {
                node.trashed = false;
                if (top) { node.pid = home || 'desktop'; delete node.prevPid; }
                this.persist(node);
                [...this.nodes.values()].filter(c => c.pid === node.id).forEach(c => un(c, false));
            };
            un(n, true);
            log.rescued.push(n.name);
        });

        // 3b. retire the Notepad launcher, the Recycle Bin and any notes an
        //     earlier build left behind, so no icon opens something that is
        //     no longer there. Folders and article shortcuts are untouched,
        //     and anything that lived inside a retired record is re-homed.
        log.retired = [];
        [...this.nodes.values()].forEach(n => {
            if (RETIRED_IDS.indexOf(n.id) === -1 && RETIRED_KINDS.indexOf(n.kind) === -1) return;
            const home = n.pid && this.nodes.has(n.pid) && n.pid !== n.id ? n.pid : 'desktop';
            [...this.nodes.values()].filter(c => c.pid === n.id).forEach(c => {
                c.pid = home; this.persist(c);
            });
            this.nodes.delete(n.id);
            this.dropRecord(n.id);
            log.retired.push(n.name);
        });

        // 3c. folders can no longer be created, so any a visitor made under an
        //     earlier build are orphans of a removed feature. Retire them, but
        //     move the article shortcuts inside them somewhere they stay
        //     reachable rather than disappearing with the folder.
        log.foldersRetired = [];
        [...this.nodes.values()].forEach(n => {
            if (n.kind !== 'folder' || n.protected || BUILTIN[n.id]) return;
            if (n.origin !== 'user') return;
            const home = this.nodes.has('docs') ? 'docs' : 'desktop';
            [...this.nodes.values()].filter(c => c.pid === n.id).forEach(c => {
                c.pid = c.kind === 'link' ? home : 'desktop';
                c.name = this.uniqueName(c.pid, c.name);
                this.persist(c);
            });
            this.nodes.delete(n.id);
            this.dropRecord(n.id);
            log.foldersRetired.push(n.name);
        });

        // 4. icon coordinates. A hijacked drag could leave a half-applied
        //    position, which is what made labels overlap - drop anything
        //    that is not a sane number and let the grid lay it out again.
        const seen = new Set();
        [...this.nodes.values()].filter(n => n.pid === 'desktop' && !n.trashed).forEach(n => {
            const bad = (v) => typeof v !== 'number' || !isFinite(v) || v < 0 || v > 20000;
            if (n.x === undefined && n.y === undefined) return;
            const key = Math.round(n.x / 8) + ':' + Math.round(n.y / 8);
            if (bad(n.x) || bad(n.y) || seen.has(key)) {
                delete n.x; delete n.y; log.positions++; this.persist(n);
            } else seen.add(key);
        });

        this.repairLog = log;
        return log;
    },

    /* ----------------------------------------------------------------
       THE deletion rule, in one place. Every delete path asks this.
       It reads the record's type and origin, never its filename, so
       renaming a folder to "notes.txt" changes nothing.
       ---------------------------------------------------------------- */
    /* What a visitor may add: a note of their own, or an article shortcut
       filed into a folder. Folders stay fixed - the desktop ships with the
       ones it has and no more. */
    canCreate(kind) { return kind === 'link' || kind === 'note'; },

    /* ----------------------------------------------------------------
       THE deletion rule, in one place. Every delete, restore and purge
       path asks this, and the UI only ever reflects it.

       A visitor may delete exactly one thing: a note they created
       themselves. It reads the record's kind and origin, never its
       filename, so renaming a folder to "notes.txt" changes nothing, and
       a built-in id can never qualify however its record is edited.

       Everything else - Documents and other folders, article shortcuts,
       applications, the Recycle Bin and the desktop itself - is kept.
       ---------------------------------------------------------------- */
    canDelete(idOrNode) {
        const n = typeof idOrNode === 'string' ? this.get(idOrNode) : idOrNode;
        if (!n) return false;
        if (BUILTIN[n.id]) return false;        // never a built-in, by id
        if (n.fixed || n.protected) return false;
        if (n.kind !== 'note') return false;    // notes only
        return n.origin === 'user';             // and only the visitor's own
    },
    canMove(idOrNode) {
        const n = typeof idOrNode === 'string' ? this.get(idOrNode) : idOrNode;
        if (!n) return false;
        return !n.fixed && n.id !== 'desktop';  // moving is not deleting
    },

    /* Drop every trace of the open desktop from memory and close its
       database. Called on sign-in and sign-out, before the next identity
       opens, so nothing from the previous one can be read or written. */
    shut() {
        try { if (this.db) this.db.close(); } catch (e) {}
        this.db = null;
        this.nodes.clear();
        this.degraded = false; this.reason = '';
        this.repairLog = null; this.adoptedLegacy = 0;
    },

    /* ---- queries ---- */
    get(id) { return this.nodes.get(id); },
    children(pid, includeTrashed) {
        return [...this.nodes.values()]
            .filter(n => n.pid === pid && (includeTrashed ? true : !n.trashed))
            .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name)
                                              : rank(a.kind) - rank(b.kind)));
    },
    pathOf(id) {
        const out = []; let n = this.get(id);
        while (n) { out.unshift(n); n = n.pid ? this.get(n.pid) : null; }
        return out;
    },
    isAncestor(maybeAncestor, id) {
        let n = this.get(id);
        while (n) { if (n.id === maybeAncestor) return true; n = n.pid ? this.get(n.pid) : null; }
        return false;
    },

    /* ---- mutations ---- */
    uniqueName(pid, base) {
        const sibs = this.children(pid, true).map(n => n.name.toLowerCase());
        if (!sibs.includes(base.toLowerCase())) return base;
        let i = 2;
        const dot = base.lastIndexOf('.');
        const stem = dot > 0 ? base.slice(0, dot) : base;
        const ext = dot > 0 ? base.slice(dot) : '';
        while (sibs.includes((stem + ' (' + i + ')' + ext).toLowerCase())) i++;
        return stem + ' (' + i + ')' + ext;
    },
    create(pid, name, kind, extra) {
        if (!this.canCreate(kind)) return null;      // checked here, not in the UI
        const n = Object.assign({
            id: uid(), pid, name: this.uniqueName(pid, name), kind,
            origin: 'user', protected: false, fixed: false,
            createdAt: Date.now(), updatedAt: Date.now(), trashed: false
        }, extra || {});
        this.nodes.set(n.id, n); this.persist(n);
        return n;
    },
    rename(id, name) {
        const n = this.get(id); if (!n || n.protected) return false;
        name = String(name).trim().slice(0, 64);
        if (!name) return false;
        n.name = this.uniqueName(n.pid, name); n.updatedAt = Date.now();
        this.persist(n); return true;
    },
    move(id, pid) {
        const n = this.get(id); if (!n || !this.canMove(n)) return false;
        if (id === pid || this.isAncestor(id, pid)) return false;   // no loops
        // Dropping something on the bin means "delete it", which only works
        // for a note the visitor made. Everything else is refused here.
        if (pid === 'trash') return this.trash(id);
        const dest = this.get(pid);
        if (!dest || dest.trashed) return false;
        n.pid = pid; n.name = this.uniqueName(pid, n.name); n.updatedAt = Date.now();
        this.persist(n); return true;
    },
    update(id, patch) {
        const n = this.get(id); if (!n) return false;
        Object.assign(n, patch, { updatedAt: Date.now() });
        this.persist(n); return true;
    },
    /* ---- deletion, restore and permanent removal: notes only ---- */

    /* Move a note to the Recycle Bin. Remembers where it came from so
       Restore puts it back in the same place. */
    trash(id) {
        const n = this.get(id);
        if (!this.canDelete(n)) return false;
        if (n.trashed) return true;
        n.prevPid = n.pid;
        n.pid = 'trash';
        n.trashed = true;
        n.updatedAt = Date.now();
        this.persist(n);
        return true;
    },

    /* Put a deleted note back where it was. If its old home has gone, it
       lands on the desktop rather than disappearing. */
    restore(id) {
        const n = this.get(id);
        if (!n || !n.trashed) return false;
        if (!this.canDelete(n)) return false;
        const home = (n.prevPid && this.nodes.has(n.prevPid) && n.prevPid !== 'trash')
            ? n.prevPid : 'desktop';
        n.pid = home;
        n.trashed = false;
        delete n.prevPid;
        n.name = this.uniqueName(home, n.name);
        n.updatedAt = Date.now();
        this.persist(n);
        return true;
    },

    /* Permanent removal. Asks the same rule again rather than trusting that
       the record reached the bin legitimately. */
    purge(id) {
        const n = this.get(id);
        if (!this.canDelete(n)) return false;
        this.nodes.delete(id);
        this.dropRecord(id);
        return true;
    },

    /* Empty the bin. Only ever removes records the rule allows, so anything
       else sitting in there is left alone for repair() to lift back out. */
    emptyTrash() {
        let removed = 0;
        [...this.nodes.values()]
            .filter(n => n.trashed && this.canDelete(n))
            .forEach(n => { if (this.purge(n.id)) removed++; });
        return removed;
    },

    trashed() {
        return [...this.nodes.values()]
            .filter(n => n.trashed && this.canDelete(n))
            .sort((a, b) => b.updatedAt - a.updatedAt);
    },
    trashCount() { return this.trashed().length; }
};
function rank(kind) { return kind === 'folder' ? 0 : kind === 'app' ? 1 : kind === 'trash' ? 3 : 2; }

/* ------------------------------------------------------------------
   SOUND - original chimes, synthesised. Nothing copyrighted, nothing
   downloaded. Honours the mute/volume preferences.
   ------------------------------------------------------------------ */
const Snd = {
    ctx: null, bus: null,
    init() {
        if (this.ctx) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.bus = this.ctx.createGain();
        this.bus.connect(this.ctx.destination);
        this.apply();
    },
    apply() { if (this.bus) this.bus.gain.value = Prefs.d.muted ? 0 : Prefs.d.volume; },
    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    note(f, t0, dur, type, vol, pan) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + t0;
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        let tail = g;
        if (this.ctx.createStereoPanner && pan !== undefined) {
            const p = this.ctx.createStereoPanner(); p.pan.value = pan;
            g.connect(p); tail = p;
        }
        o.connect(g); tail.connect(this.bus);
        o.start(t); o.stop(t + dur + 0.05);
    },
    /* An original rising major-9th arpeggio with a soft pad underneath.
       Vintage-computer feeling without reproducing anyone's recording. */
    startup() {
        if (!Prefs.d.startupSound) return;
        this.init(); this.resume();
        const F = [261.63, 392.00, 523.25, 659.25, 783.99];
        F.forEach((f, i) => {
            this.note(f, 0.10 + i * 0.13, 1.5 - i * 0.08, 'sine', 0.16, (i % 2 ? 0.35 : -0.35));
            this.note(f * 2, 0.10 + i * 0.13, 0.7, 'triangle', 0.05, (i % 2 ? -0.5 : 0.5));
        });
        this.note(130.81, 0.06, 2.1, 'sine', 0.10, 0);
        this.note(196.00, 0.30, 1.8, 'sine', 0.07, 0);
    },
    shutdown() {
        this.init(); this.resume();
        [523.25, 392.00, 311.13, 261.63].forEach((f, i) =>
            this.note(f, i * 0.14, 0.9 - i * 0.1, 'sine', 0.15, i % 2 ? 0.3 : -0.3));
        this.note(130.81, 0.1, 1.4, 'sine', 0.08, 0);
    },
    ui(kind) {
        this.init();
        if (!this.ctx) return;
        switch (kind) {
            case 'open':   this.note(660, 0, 0.12, 'sine', 0.10); this.note(880, 0.05, 0.14, 'sine', 0.08); break;
            case 'close':  this.note(520, 0, 0.11, 'sine', 0.09); this.note(390, 0.05, 0.13, 'sine', 0.07); break;
            case 'click':  this.note(1200, 0, 0.04, 'square', 0.04); break;
            case 'error':  this.note(220, 0, 0.18, 'square', 0.12); this.note(185, 0.14, 0.24, 'square', 0.1); break;
            case 'trash':  this.note(300, 0, 0.1, 'triangle', 0.09); this.note(180, 0.08, 0.22, 'triangle', 0.09); break;
            case 'restore':this.note(440, 0, 0.1, 'triangle', 0.09); this.note(760, 0.08, 0.16, 'triangle', 0.09); break;
            case 'save':   this.note(880, 0, 0.09, 'sine', 0.09); this.note(1175, 0.07, 0.13, 'sine', 0.08); break;
        }
    }
};

/* A small, polite notice above the taskbar. Used whenever the desktop
   refuses something, so a rejected drag explains itself instead of
   looking like nothing happened. */
let toastEl = null, toastTimer = null;
function toast(msg, kind) {
    const host = document.querySelector('#cyber-pc .pc-screen');
    if (!host) return;
    if (!toastEl || !toastEl.isConnected) {
        toastEl = document.createElement('div');
        toastEl.className = 'pc-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        host.appendChild(toastEl);
    }
    toastEl.textContent = msg;                       // textContent: never markup
    toastEl.dataset.kind = kind || 'info';
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl && toastEl.classList.remove('on'), 2600);
}

window.CyberPC = { VFS, Prefs, Snd, esc, uid, toast, BUILTIN, DELETE_REFUSAL,
                   scopeDb, scopePref, scopeLs };
})();

/* ============================================================
   WINDOW MANAGER + DESKTOP SHELL
   ============================================================ */
(function () {
'use strict';
const PC = window.CyberPC;
const { VFS, Prefs, Snd, esc, uid } = PC;

let root = null, deskEl = null, taskEl = null, winLayer = null, clockEl = null;
let zTop = 10, booted = false;
const wins = new Map();

/* ---------------- window manager ---------------- */
const WM = {
    open(opts) {
        // single-instance apps focus instead of duplicating
        if (opts.key && wins.has(opts.key)) { this.focus(wins.get(opts.key)); return wins.get(opts.key); }
        const id = opts.key || uid();
        const w = document.createElement('div');
        w.className = 'pc-win';
        w.style.width = (opts.w || 560) + 'px';
        w.style.height = (opts.h || 380) + 'px';
        const n = wins.size;
        w.style.left = Math.max(8, Math.min((opts.x !== undefined ? opts.x : 40 + n * 26), deskEl.clientWidth - 200)) + 'px';
        w.style.top  = Math.max(8, Math.min((opts.y !== undefined ? opts.y : 30 + n * 22), deskEl.clientHeight - 140)) + 'px';
        w.innerHTML =
            '<div class="pc-tb"><span class="pc-ic">' + esc(opts.icon || '▣') + '</span>' +
            '<span class="pc-ti"></span>' +
            '<span class="pc-btns"><button data-a="min">–</button>' +
            '<button data-a="max">□</button><button data-a="close">✕</button></span></div>' +
            '<div class="pc-body"></div><div class="pc-grip"></div>';
        w.querySelector('.pc-ti').textContent = opts.title || 'Window';
        const body = w.querySelector('.pc-body');
        if (opts.el) body.appendChild(opts.el);
        winLayer.appendChild(w);

        const rec = { id, el: w, body, title: opts.title || 'Window', icon: opts.icon || '▣',
                      min: false, max: false, prev: null, onClose: opts.onClose };
        wins.set(id, rec);
        this.focus(rec);
        this.bindChrome(rec);
        this.addTask(rec);
        Snd.ui('open');
        return rec;
    },
    bindChrome(rec) {
        const w = rec.el, tb = w.querySelector('.pc-tb');
        tb.addEventListener('pointerdown', (e) => {
            if (e.target.closest('.pc-btns')) return;
            this.focus(rec);
            if (rec.max) return;
            const r = w.getBoundingClientRect(), d = deskEl.getBoundingClientRect();
            const ox = e.clientX - r.left, oy = e.clientY - r.top;
            const mv = (ev) => {
                // windows are kept inside the usable desktop area
                const nx = Math.max(0, Math.min(ev.clientX - d.left - ox, deskEl.clientWidth - 60));
                const ny = Math.max(0, Math.min(ev.clientY - d.top - oy, deskEl.clientHeight - 28));
                w.style.left = nx + 'px'; w.style.top = ny + 'px';
            };
            const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
            window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
            e.preventDefault();
        });
        tb.addEventListener('dblclick', (e) => { if (!e.target.closest('.pc-btns')) this.toggleMax(rec); });
        w.querySelector('[data-a="min"]').onclick = () => this.minimise(rec);
        w.querySelector('[data-a="max"]').onclick = () => this.toggleMax(rec);
        w.querySelector('[data-a="close"]').onclick = () => this.close(rec.id);
        w.addEventListener('pointerdown', () => this.focus(rec), true);
        const grip = w.querySelector('.pc-grip');
        grip.addEventListener('pointerdown', (e) => {
            e.stopPropagation(); this.focus(rec);
            const sx = e.clientX, sy = e.clientY;
            const sw = w.offsetWidth, sh = w.offsetHeight;
            const mv = (ev) => {
                w.style.width = Math.max(260, Math.min(sw + ev.clientX - sx, deskEl.clientWidth)) + 'px';
                w.style.height = Math.max(160, Math.min(sh + ev.clientY - sy, deskEl.clientHeight)) + 'px';
            };
            const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
            window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
            e.preventDefault();
        });
    },
    focus(rec) {
        if (rec.min) { rec.min = false; rec.el.style.display = ''; }
        zTop++; rec.el.style.zIndex = zTop;
        wins.forEach(r => r.el.classList.toggle('on', r === rec));
        this.syncTasks();
    },
    minimise(rec) { rec.min = true; rec.el.style.display = 'none'; this.syncTasks(); },
    toggleMax(rec) {
        const w = rec.el;
        if (!rec.max) {
            rec.prev = { l: w.style.left, t: w.style.top, w: w.style.width, h: w.style.height };
            w.style.left = '0px'; w.style.top = '0px';
            w.style.width = deskEl.clientWidth + 'px'; w.style.height = deskEl.clientHeight + 'px';
            rec.max = true;
        } else {
            Object.assign(w.style, { left: rec.prev.l, top: rec.prev.t, width: rec.prev.w, height: rec.prev.h });
            rec.max = false;
        }
    },
    close(id) {
        const rec = wins.get(id); if (!rec) return;
        if (rec.onClose) { try { rec.onClose(); } catch (e) {} }
        rec.el.remove(); wins.delete(id);
        const b = taskEl.querySelector('[data-win="' + CSS.escape(id) + '"]');
        if (b) b.remove();
        Snd.ui('close');
        this.syncTasks();
    },
    closeAll() { [...wins.keys()].forEach(k => this.close(k)); },
    addTask(rec) {
        const b = document.createElement('button');
        b.className = 'pc-task'; b.setAttribute('data-win', rec.id);
        b.innerHTML = '<span>' + esc(rec.icon) + '</span>';
        b.appendChild(document.createTextNode(' ' + rec.title));
        b.onclick = () => {
            if (rec.min) this.focus(rec);
            else if (rec.el.classList.contains('on')) this.minimise(rec);
            else this.focus(rec);
        };
        taskEl.appendChild(b);
        this.syncTasks();
    },
    syncTasks() {
        taskEl.querySelectorAll('.pc-task').forEach(b => {
            const rec = wins.get(b.getAttribute('data-win'));
            if (!rec) return;
            b.classList.toggle('on', !rec.min && rec.el.classList.contains('on'));
            b.classList.toggle('min', rec.min);
        });
    },
    dialog(title, html, buttons, opts) {
        const el = document.createElement('div');
        el.className = 'pc-dlg';
        el.innerHTML = '<div class="pc-dlg-msg">' + html + '</div><div class="pc-dlg-row"></div>';
        const row = el.querySelector('.pc-dlg-row');
        const rec = WM.open({ title, icon: '⚑', el,
                              w: (opts && opts.w) || 380, h: (opts && opts.h) || 170 });
        rec.el.classList.add('pc-modal');
        zTop += 50; rec.el.style.zIndex = zTop;        // dialogs always on top
        (buttons || [{ label: 'OK' }]).forEach(b => {
            const btn = document.createElement('button');
            btn.className = 'pc-b'; btn.textContent = b.label;
            btn.onclick = () => { WM.close(rec.id); if (b.fn) b.fn(); };
            row.appendChild(btn);
        });
        const f = row.querySelector('button'); if (f) f.focus();
        return rec;
    },
    prompt(title, label, value, cb) {
        const el = document.createElement('div');
        el.className = 'pc-dlg';
        el.innerHTML = '<div class="pc-dlg-msg">' + esc(label) + '<br><input class="pc-in" type="text"></div><div class="pc-dlg-row"></div>';
        const input = el.querySelector('input'); input.value = value || '';
        const row = el.querySelector('.pc-dlg-row');
        const rec = WM.open({ title, icon: '✎', el, w: 380, h: 180 });
        rec.el.classList.add('pc-modal');
        zTop += 50; rec.el.style.zIndex = zTop;
        const ok = () => { const v = input.value; WM.close(rec.id); cb(v); };
        const mk = (label2, fn) => { const b = document.createElement('button'); b.className = 'pc-b';
            b.textContent = label2; b.onclick = fn; row.appendChild(b); return b; };
        mk('OK', ok); mk('Cancel', () => WM.close(rec.id));
        input.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Enter') ok();
            if (e.key === 'Escape') WM.close(rec.id);
        });
        setTimeout(() => { input.focus(); input.select(); }, 30);
        return rec;
    },
    count() { return wins.size; },
    has(key) { return wins.has(key); },
    /* highest non-minimised window, used by Escape */
    topWindow() {
        let best = null, bz = -1;
        wins.forEach(r => {
            if (r.min) return;
            const z = parseInt(r.el.style.zIndex || '0', 10);
            if (z > bz) { bz = z; best = r; }
        });
        return best;
    },
    /* re-render any open window that exposes a refresh hook */
    refreshAll() { wins.forEach(r => { if (typeof r.refresh === 'function') { try { r.refresh(); } catch (e) {} } }); }
};

PC.WM = WM;
PC._shellRefs = () => ({ root, deskEl, taskEl, winLayer, clockEl });
PC._setShell = (o) => {
    if (!o) { root = deskEl = taskEl = winLayer = clockEl = null; return; }
    root = o.root; deskEl = o.deskEl || o.desk; taskEl = o.taskEl;
    winLayer = o.winLayer; clockEl = o.clockEl || null;
};
PC._wins = wins;
PC._zBump = () => ++zTop;
})();

/* ============================================================
   APPLICATIONS
   ============================================================ */
(function () {
'use strict';
const PC = window.CyberPC;
const { VFS, Prefs, Snd, esc, WM } = PC;

const PILLARS = {
    research:  '01. BLOG & RESEARCH',
    security:  '02. SECURITY UPDATES',
    guidance:  '03. PRACTICAL GUIDANCE',
    awareness: '04. AWARENESS & OUTREACH'
};
const ICON = { folder: '\u{1F4C1}', link: '\u{1F517}', note: '\u{1F4DD}',
               computer: '\u{1F5A5}', articles: '\u{1F4F0}', notepad: '\u{1F4DD}',
               about: 'ℹ', settings: '⚙', pillar: '\u{1F4D8}',
               trash: '\u{1F5D1}', trashFull: '\u{1F5D1}' };

/* real published articles - read from the site, never copied */
function articles() {
    const a = window.cribArticles;
    return Array.isArray(a) ? a : [];
}
function articleById(id) { return articles().find(x => String(x.id) === String(id)); }

function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

/* ---------------- FILE EXPLORER ---------------- */
function openExplorer(startId, title) {
    const box = el('<div class="pc-exp">' +
        '<div class="pc-exp-bar">' +
          '<button class="pc-b" data-a="back">←</button>' +
          '<button class="pc-b" data-a="fwd">→</button>' +
          '<button class="pc-b" data-a="up">↑</button>' +
          '<span class="pc-path"></span>' +
          '<input class="pc-in pc-search" placeholder="Search">' +
          '<button class="pc-b" data-a="view">☷</button>' +
          '<select class="pc-in pc-sort"><option value="name">Name</option>' +
            '<option value="kind">Type</option><option value="date">Date</option></select>' +
        '</div>' +
        '<div class="pc-exp-main"><div class="pc-items"></div></div>' +
        '<div class="pc-exp-foot"><span class="pc-count"></span></div></div>');
    const items = box.querySelector('.pc-items');
    const pathEl = box.querySelector('.pc-path');
    const searchEl = box.querySelector('.pc-search');
    const sortEl = box.querySelector('.pc-sort');
    let cur = startId || 'desktop', hist = [cur], hi = 0, grid = true, sel = null;

    function render() {
        const node = VFS.get(cur) || VFS.get('desktop');
        cur = node.id;
        pathEl.textContent = VFS.pathOf(cur).map(n => n.name).join(' › ');
        const q = searchEl.value.trim().toLowerCase();
        // Inside the Recycle Bin the trashed records are the point, so ask
        // for them explicitly; everywhere else they stay hidden.
        let list = VFS.children(cur, cur === 'trash');
        if (q) list = list.filter(n => n.name.toLowerCase().includes(q));
        const s = sortEl.value;
        list.sort((a, b) => s === 'date' ? b.updatedAt - a.updatedAt
                         : s === 'kind' ? (a.kind + a.name).localeCompare(b.kind + b.name)
                         : a.name.localeCompare(b.name));
        items.className = 'pc-items' + (grid ? '' : ' list');
        items.innerHTML = '';
        list.forEach(n => items.appendChild(itemEl(n)));
        box.querySelector('.pc-count').textContent = list.length + ' item' + (list.length === 1 ? '' : 's');
        if (!list.length) items.appendChild(el('<div class="pc-empty">This folder is empty.</div>'));
    }
    function itemEl(n) {
        const d = el('<div class="pc-item" tabindex="0"><span class="pc-item-ic"></span><span class="pc-item-nm"></span></div>');
        d.querySelector('.pc-item-ic').textContent = n.kind === 'app' ? (ICON[n.app] || '▣') : (ICON[n.kind] || '▣');
        d.querySelector('.pc-item-nm').textContent = n.name;
        d.dataset.id = n.id;
        if (n.kind === 'folder') {
            d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('drop'); });
            d.addEventListener('dragleave', () => d.classList.remove('drop'));
            d.addEventListener('drop', e => {
                e.preventDefault(); e.stopPropagation(); d.classList.remove('drop');
                handleDrop(e, n.id); render();
            });
        }
        d.draggable = VFS.canMove(n);
        d.addEventListener('dragstart', e => {
            e.dataTransfer.setData('text/plain', JSON.stringify({ kind: 'node', id: n.id }));
            e.dataTransfer.effectAllowed = 'move';
        });
        d.onclick = () => { sel = n.id; [...items.children].forEach(c => c.classList.toggle('sel', c === d)); };
        d.ondblclick = () => openNode(n);
        d.oncontextmenu = (e) => { e.preventDefault(); sel = n.id; ctxMenu(e, n, render); };
        return d;
    }
    function handleDrop(e, pid) {
        let data; try { data = JSON.parse(e.dataTransfer.getData('text/plain') || '{}'); } catch (x) { return; }
        if (data.kind === 'node') {
            if (!VFS.move(data.id, pid)) {
                Snd.ui('error'); PC.toast('That item cannot be moved there.', 'warn'); return;
            }
            Snd.ui('save');
        }
        else if (data.kind === 'article') {
            const a = articleById(data.id);
            if (a) { VFS.create(pid, a.title.slice(0, 48), 'link', { articleId: String(a.id) }); Snd.ui('save'); }
        }
    }
    function nav(id) { hist = hist.slice(0, hi + 1); hist.push(id); hi = hist.length - 1; cur = id; render(); }
    function openNode(n) {
        if (n.kind === 'folder') nav(n.id);
        else if (n.kind === 'link') openArticle(n.articleId);
        else if (n.kind === 'app') launch(n.app);
        else if (n.kind === 'note') openNotepad(n.id);
        else if (n.kind === 'trash') openRecycleBin();
    }
    box.querySelector('[data-a="back"]').onclick = () => { if (hi > 0) { hi--; cur = hist[hi]; render(); } };
    box.querySelector('[data-a="fwd"]').onclick = () => { if (hi < hist.length - 1) { hi++; cur = hist[hi]; render(); } };
    box.querySelector('[data-a="up"]').onclick = () => { const n = VFS.get(cur); if (n && n.pid) nav(n.pid); };
    box.querySelector('[data-a="view"]').onclick = () => { grid = !grid; render(); };
    searchEl.oninput = render; sortEl.onchange = render;
    box.querySelector('.pc-exp-main').addEventListener('dragover', e => e.preventDefault());
    box.querySelector('.pc-exp-main').addEventListener('drop', e => { e.preventDefault(); handleDrop(e, cur); render(); });
    box.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
        const n = sel && VFS.get(sel);
        if (e.key === 'Delete' && n) {
            if (VFS.canDelete(n)) {
                if (VFS.trash(n.id)) {
                    Snd.ui('trash');
                    PC.toast('"' + n.name + '" moved to the Recycle Bin.');
                    sel = null; render(); Desktop.refresh(); WM.refreshAll();
                }
            } else { Snd.ui('error'); PC.toast(PC.DELETE_REFUSAL, 'warn'); }
        }
        if (e.key === 'F2' && n) {
            if (n.protected) { Snd.ui('error'); PC.toast('Built-in items keep their names.', 'warn'); return; }
            WM.prompt('Rename', 'New name:', n.name, v => { if (v) { VFS.rename(n.id, v); render(); Desktop.refresh(); } });
        }
    });
    render();
    const rec = WM.open({ key: 'exp-' + (startId || 'desktop'), title: title || 'File Explorer',
                          icon: ICON.folder, el: box, w: 620, h: 420 });
    rec.refresh = render;
    return rec;
}

/* ---------------- ARTICLES ---------------- */
function openArticles(filter, title, key) {
    const box = el('<div class="pc-arts">' +
        '<div class="pc-exp-bar"><input class="pc-in pc-search" placeholder="Search articles">' +
        '<select class="pc-in pc-sort"><option value="date">Newest</option>' +
        '<option value="title">Title</option><option value="author">Author</option></select>' +
        '<span class="pc-hint">Drag an article onto a folder to save a shortcut</span></div>' +
        '<div class="pc-art-list"></div></div>');
    const list = box.querySelector('.pc-art-list');
    const s = box.querySelector('.pc-search'), so = box.querySelector('.pc-sort');
    function render() {
        let a = articles();
        if (filter) a = a.filter(x => x.category === filter);
        const q = s.value.trim().toLowerCase();
        if (q) a = a.filter(x => (x.title + ' ' + x.author + ' ' + (x.summary || '')).toLowerCase().includes(q));
        a = a.slice().sort((x, y) => so.value === 'title' ? x.title.localeCompare(y.title)
                                   : so.value === 'author' ? String(x.author).localeCompare(String(y.author))
                                   : String(y.date || '').localeCompare(String(x.date || '')));
        list.innerHTML = '';
        if (!a.length) { list.appendChild(el('<div class="pc-empty">No articles published in this category yet.</div>')); return; }
        a.forEach(x => {
            const d = el('<div class="pc-art" draggable="true"><div class="pc-art-t"></div>' +
                         '<div class="pc-art-m"></div><div class="pc-art-s"></div></div>');
            d.querySelector('.pc-art-t').textContent = x.title;
            d.querySelector('.pc-art-m').textContent = (x.author || '') + '  ·  ' + (x.dateLabel || x.date || '') +
                '  ·  ' + (x.readTime || '') + '  ·  ' + (x.category || '');
            d.querySelector('.pc-art-s').textContent = x.summary || '';
            d.ondblclick = () => openArticle(x.id);
            d.addEventListener('dragstart', e =>
                e.dataTransfer.setData('text/plain', JSON.stringify({ kind: 'article', id: String(x.id) })));
            list.appendChild(d);
        });
    }
    s.oninput = render; so.onchange = render; render();
    return WM.open({ key: key || 'articles', title: title || 'CyberCritters Articles',
                     icon: ICON.articles, el: box, w: 640, h: 430 });
}
function openArticle(id) {
    const a = articleById(id);
    if (!a) {
        // a shortcut can outlive its article; say so instead of breaking
        WM.dialog('Article unavailable',
            'That article is no longer published.<br>The shortcut is kept so you can delete it yourself.',
            [{ label: 'OK' }]);
        Snd.ui('error'); return;
    }
    const box = el('<div class="pc-reader"></div>');
    box.appendChild(el('<h2 class="pc-r-t"></h2>')).textContent = a.title;
    const meta = el('<div class="pc-r-m"></div>');
    meta.textContent = (a.author || '') + '  ·  ' + (a.dateLabel || a.date || '') + '  ·  ' + (a.category || '');
    box.appendChild(meta);
    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'pc-r-b';
    bodyWrap.innerHTML = a.contentHtml || ('<p>' + esc(a.summary || '') + '</p>');
    box.appendChild(bodyWrap);
    return WM.open({ key: 'art-' + a.id, title: a.title.slice(0, 42), icon: ICON.articles,
                     el: box, w: 600, h: 440 });
}

/* ---------------- ABOUT ---------------- */
function openAbout() {
    const box = el('<div class="pc-about"></div>');
    box.appendChild(el('<h2>CyberCritters</h2>'));
    const m = el('<p class="pc-mission"></p>');
    m.textContent = 'Mission of the project: delivering news, security updates, and practical guidance ' +
                    'to help keep all critters — and their devices — safe and connected.';
    box.appendChild(m);
    box.appendChild(el('<h3>The four pillars</h3>'));
    const defs = [
        ['01. Blog and Research', 'Newsletters and readable research that turn digital developments into useful takeaways.', 'research'],
        ['02. Security Updates', 'Timely notices on threats, patches and incidents worth acting on.', 'security'],
        ['03. Practical Guidance', 'Step-by-step help you can apply the same day.', 'guidance'],
        ['04. Awareness & Outreach', 'Making security understandable for people outside the field.', 'awareness']
    ];
    defs.forEach(([t, d, kkey]) => {
        const row = el('<div class="pc-pillar"><div class="pc-pillar-t"></div><div class="pc-pillar-d"></div>' +
                       '<button class="pc-b">Open articles</button></div>');
        row.querySelector('.pc-pillar-t').textContent = t;
        row.querySelector('.pc-pillar-d').textContent = d;
        row.querySelector('button').onclick = () => openArticles(PILLARS[kkey], t, 'pil-' + kkey);
        box.appendChild(row);
    });
    const note = el('<p class="pc-note-small"></p>');
    note.textContent = 'This desktop is saved locally in this browser only. It is not synced between devices, ' +
                       'and clearing site data will reset it.';
    box.appendChild(note);
    return WM.open({ key: 'about', title: 'About CyberCritters', icon: ICON.about, el: box, w: 560, h: 420 });
}

/* ---------------- SETTINGS ---------------- */
function openSettings() {
    const box = el('<div class="pc-set"></div>');
    const row = (label, ctrl) => { const r = el('<div class="pc-set-row"><span></span></div>');
        r.querySelector('span').textContent = label; r.appendChild(ctrl); box.appendChild(r); return r; };
    const sel = (opts, val, fn) => { const s = document.createElement('select'); s.className = 'pc-in';
        opts.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l;
            if (v === val) o.selected = true; s.appendChild(o); });
        s.onchange = () => fn(s.value); return s; };
    const rng = (val, fn) => { const i = document.createElement('input'); i.type = 'range';
        i.min = 0; i.max = 100; i.value = Math.round(val * 100); i.className = 'pc-in';
        i.oninput = () => fn(i.value / 100); return i; };
    const chk = (val, fn) => { const i = document.createElement('input'); i.type = 'checkbox';
        i.checked = !!val; i.onchange = () => fn(i.checked); return i; };

    row('Wallpaper', sel([['grid', 'Neon grid'], ['sunset', 'Sunset'], ['deep', 'Deep space'], ['plain', 'Plain']],
        Prefs.d.wallpaper, v => { Prefs.d.wallpaper = v; Prefs.save(); Desktop.applyTheme(); }));
    row('Accent colour', sel([['#5ad8ff', 'Cyan'], ['#b4ff5a', 'Lime'], ['#ff5fa2', 'Pink'], ['#ffd36b', 'Amber']],
        Prefs.d.accent, v => { Prefs.d.accent = v; Prefs.save(); Desktop.applyTheme(); }));
    row('Icon size', sel([['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']],
        Prefs.d.iconSize, v => { Prefs.d.iconSize = v; Prefs.save(); Desktop.applyTheme(); }));
    row('CRT effect', chk(Prefs.d.crt, v => { Prefs.d.crt = v; Prefs.save(); Desktop.applyTheme(); }));
    row('Volume', rng(Prefs.d.volume, v => { Prefs.d.volume = v; Prefs.save(); Snd.apply(); }));
    row('Muted', chk(Prefs.d.muted, v => { Prefs.d.muted = v; Prefs.save(); Snd.apply(); }));
    row('Startup sound', chk(Prefs.d.startupSound, v => { Prefs.d.startupSound = v; Prefs.save(); }));
    const info = el('<p class="pc-note-small"></p>');
    info.textContent = VFS.degraded
        ? 'Storage is limited in this browser (' + VFS.reason + '). The desktop works, but may not be remembered.'
        : 'Your desktop, folders and notes are saved in this browser only.';
    box.appendChild(info);
    return WM.open({ key: 'settings', title: 'Settings', icon: ICON.settings, el: box, w: 460, h: 400 });
}


/* ---------------- NOTEPAD ----------------
   The one place a visitor creates content of their own. A note is an
   ordinary VFS record of kind 'note' with origin 'user', which is exactly
   what VFS.canDelete() allows them to delete again.
   ------------------------------------------------------------------ */
function openNotepad(noteId) {
    // Single instance: if it is already open, just show the requested note in
    // the window that is actually on screen.
    if (WM.has('notepad')) {
        const live = WM.open({ key: 'notepad' });
        if (noteId && live && typeof live.loadNote === 'function') { live.loadNote(noteId); }
        return live;
    }
    const box = el('<div class="pc-pad">' +
        '<div class="pc-exp-bar">' +
          '<button class="pc-b" data-a="new">➕ New note</button>' +
          '<button class="pc-b" data-a="save">💾 Save</button>' +
          '<button class="pc-b" data-a="del">🗑 Delete</button>' +
          '<span class="pc-path pc-pad-name"></span>' +
        '</div>' +
        '<div class="pc-pad-main">' +
          '<div class="pc-pad-list"></div>' +
          '<textarea class="pc-pad-text" spellcheck="true" placeholder="Write a note…"></textarea>' +
        '</div>' +
        '<div class="pc-exp-foot"><span class="pc-pad-status"></span></div></div>');

    const listEl = box.querySelector('.pc-pad-list');
    const textEl = box.querySelector('.pc-pad-text');
    const nameEl = box.querySelector('.pc-pad-name');
    const statusEl = box.querySelector('.pc-pad-status');
    let curId = null;
    let dirty = false;

    const myNotes = () => [...VFS.nodes.values()]
        .filter(n => VFS.canDelete(n) && !n.trashed)
        .sort((a, b) => b.updatedAt - a.updatedAt);

    function status(msg) { statusEl.textContent = msg; }

    function renderList() {
        const notes = myNotes();
        listEl.innerHTML = '';
        if (!notes.length) {
            listEl.appendChild(el('<div class="pc-empty">No notes yet.</div>'));
        }
        notes.forEach(n => {
            const row = el('<button class="pc-pad-item"><span class="pc-pad-item-nm"></span>' +
                           '<span class="pc-pad-item-dt"></span></button>');
            row.querySelector('.pc-pad-item-nm').textContent = n.name;
            row.querySelector('.pc-pad-item-dt').textContent =
                new Date(n.updatedAt).toLocaleDateString();
            row.classList.toggle('sel', n.id === curId);
            row.onclick = () => { if (confirmDiscard()) load(n.id); };
            listEl.appendChild(row);
        });
    }

    function confirmDiscard() {
        if (!dirty) return true;
        return window.confirm('This note has unsaved changes. Discard them?');
    }

    function load(id) {
        const n = VFS.get(id);
        if (!n) { curId = null; textEl.value = ''; nameEl.textContent = ''; renderList(); return; }
        curId = id;
        textEl.value = typeof n.body === 'string' ? n.body : '';
        nameEl.textContent = n.name;
        dirty = false;
        status('Opened ' + n.name);
        renderList();
    }

    function newNote() {
        if (!confirmDiscard()) return;
        WM.prompt('New note', 'Name this note:', 'Untitled note', v => {
            const name = String(v || '').trim();
            if (!name) return;
            const n = VFS.create('desktop', name.slice(0, 64), 'note', { body: '' });
            if (!n) { Snd.ui('error'); PC.toast('That note could not be created.', 'warn'); return; }
            Snd.ui('save');
            load(n.id);
            Desktop.refresh();
            status('Created ' + n.name);
        });
    }

    function save() {
        if (!curId) { newNote(); return; }
        const n = VFS.get(curId);
        if (!n || !VFS.canDelete(n)) { Snd.ui('error'); PC.toast('That note is no longer available.', 'warn'); return; }
        VFS.update(curId, { body: textEl.value });
        dirty = false;
        Snd.ui('save');
        status('Saved ' + n.name + ' at ' + new Date().toLocaleTimeString());
        renderList();
        Desktop.refresh();
    }

    function del() {
        const n = curId && VFS.get(curId);
        if (!n) { Snd.ui('error'); PC.toast('Open a note first.', 'warn'); return; }
        if (!VFS.canDelete(n)) { Snd.ui('error'); PC.toast(DELETE_REFUSAL, 'warn'); return; }
        WM.dialog('Move to Recycle Bin?',
            'This moves <b>' + esc(n.name) + '</b> to the Recycle Bin.<br><br>' +
            'You can restore it from there, or delete it permanently.',
            [{ label: 'Cancel' },
             { label: 'Move to Recycle Bin', primary: true, fn: () => {
                 if (VFS.trash(n.id)) {
                     Snd.ui('trash');
                     PC.toast('"' + n.name + '" moved to the Recycle Bin.');
                     curId = null; textEl.value = ''; nameEl.textContent = ''; dirty = false;
                     renderList(); Desktop.refresh(); refreshBin();
                     status('Moved to the Recycle Bin');
                 }
             } }], { h: 240 });
    }

    textEl.addEventListener('input', () => { dirty = true; status('Unsaved changes'); });
    box.querySelector('[data-a="new"]').onclick = newNote;
    box.querySelector('[data-a="save"]').onclick = save;
    box.querySelector('[data-a="del"]').onclick = del;
    box.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
    });

    if (noteId && VFS.get(noteId)) { load(noteId); } else { renderList(); status('Ready'); }

    const rec = WM.open({ key: 'notepad', title: 'Notepad', icon: ICON.notepad,
                          el: box, w: 620, h: 430 });
    rec.refresh = renderList;
    rec.loadNote = load;
    return rec;
}

/* ---------------- RECYCLE BIN ----------------
   Deleted notes, with Restore and permanent Delete. Both paths ask
   VFS.canDelete() again rather than trusting that a record in here is
   safe to remove.
   ------------------------------------------------------------------ */
function openRecycleBin() {
    const box = el('<div class="pc-bin">' +
        '<div class="pc-exp-bar">' +
          '<button class="pc-b" data-a="restore">↩ Restore</button>' +
          '<button class="pc-b" data-a="purge">✖ Delete permanently</button>' +
          '<button class="pc-b" data-a="empty">🧹 Empty bin</button>' +
        '</div>' +
        '<div class="pc-exp-main"><div class="pc-items list"></div></div>' +
        '<div class="pc-exp-foot"><span class="pc-count"></span></div></div>');
    const items = box.querySelector('.pc-items');
    let sel = null;

    function render() {
        const list = VFS.trashed();
        items.innerHTML = '';
        list.forEach(n => {
            const d = el('<div class="pc-item" tabindex="0"><span class="pc-item-ic"></span>' +
                         '<span class="pc-item-nm"></span></div>');
            d.querySelector('.pc-item-ic').textContent = ICON.note;
            d.querySelector('.pc-item-nm').textContent = n.name;
            d.dataset.id = n.id;
            d.classList.toggle('sel', n.id === sel);
            d.onclick = () => { sel = n.id; render(); };
            d.ondblclick = () => doRestore();
            items.appendChild(d);
        });
        if (!list.length) {
            items.appendChild(el('<div class="pc-empty">The Recycle Bin is empty.</div>'));
            sel = null;
        }
        box.querySelector('.pc-count').textContent =
            list.length + ' deleted note' + (list.length === 1 ? '' : 's');
    }

    function doRestore() {
        const n = sel && VFS.get(sel);
        if (!n) { Snd.ui('error'); PC.toast('Select a note to restore.', 'warn'); return; }
        if (VFS.restore(n.id)) {
            Snd.ui('restore');
            PC.toast('"' + n.name + '" restored.');
            sel = null; render(); Desktop.refresh(); refreshPad();
        }
    }

    function doPurge() {
        const n = sel && VFS.get(sel);
        if (!n) { Snd.ui('error'); PC.toast('Select a note first.', 'warn'); return; }
        WM.dialog('Delete permanently?',
            '<b>' + esc(n.name) + '</b> will be removed for good.<br><br>This cannot be undone.',
            [{ label: 'Cancel' },
             { label: 'Delete permanently', primary: true, fn: () => {
                 if (VFS.purge(n.id)) {
                     Snd.ui('trash');
                     PC.toast('"' + n.name + '" deleted permanently.');
                     sel = null; render(); Desktop.refresh();
                 } else { Snd.ui('error'); PC.toast(DELETE_REFUSAL, 'warn'); }
             } }], { h: 230 });
    }

    function doEmpty() {
        const count = VFS.trashCount();
        if (!count) { Snd.ui('error'); PC.toast('The Recycle Bin is already empty.', 'warn'); return; }
        WM.dialog('Empty the Recycle Bin?',
            'This permanently removes ' + count + ' deleted note' + (count === 1 ? '' : 's') +
            '.<br><br>This cannot be undone.',
            [{ label: 'Cancel' },
             { label: 'Empty bin', primary: true, fn: () => {
                 const removed = VFS.emptyTrash();
                 Snd.ui('trash');
                 PC.toast(removed + ' note' + (removed === 1 ? '' : 's') + ' deleted permanently.');
                 sel = null; render(); Desktop.refresh();
             } }], { h: 230 });
    }

    box.querySelector('[data-a="restore"]').onclick = doRestore;
    box.querySelector('[data-a="purge"]').onclick = doPurge;
    box.querySelector('[data-a="empty"]').onclick = doEmpty;
    box.addEventListener('keydown', e => {
        if (e.key === 'Delete' && sel) { doPurge(); e.preventDefault(); }
    });

    render();
    const rec = WM.open({ key: 'recycle', title: 'Recycle Bin', icon: ICON.trash,
                          el: box, w: 520, h: 380 });
    rec.refresh = render;
    return rec;
}

/* Keep every open window in step when one of them changes the filesystem.
   WM.refreshAll() calls the refresh hook on anything that exposes one, which
   covers Notepad, the Recycle Bin and any open Explorer at once. */
function refreshBin() { WM.refreshAll(); }
function refreshPad() { WM.refreshAll(); }

/* ---------------- launcher + context menu ---------------- */
function launch(app) {
    switch (app) {
        case 'computer':  return openExplorer('desktop', 'My Computer');
        case 'notepad':   return openNotepad();
        case 'trash':     return openRecycleBin();
        case 'explorer':  return openExplorer('desktop', 'File Explorer');
        case 'articles':  return openArticles(null, 'CyberCritters Articles', 'articles');
        case 'research':  return openArticles(PILLARS.research, 'Research & Blog', 'pil-research');
        case 'security':  return openArticles(PILLARS.security, 'Security Updates', 'pil-security');
        case 'guidance':  return openArticles(PILLARS.guidance, 'Practical Guidance', 'pil-guidance');
        case 'awareness': return openArticles(PILLARS.awareness, 'Awareness & Outreach', 'pil-awareness');
        case 'about':     return openAbout();
        case 'settings':  return openSettings();
    }
}

let menuEl = null;
function ctxMenu(e, node, after) {
    closeMenus();
    const m = document.createElement('div');
    m.className = 'pc-ctx';
    const add = (label, fn, dim) => {
        const b = document.createElement('button');
        b.textContent = label; if (dim) b.disabled = true;
        b.onclick = () => { closeMenus(); fn && fn(); };
        m.appendChild(b);
    };
    if (node) {
        add('Open', () => {
            if (node.kind === 'folder') openExplorer(node.id, node.name);
            else if (node.kind === 'link') openArticle(node.articleId);
            else if (node.kind === 'app') launch(node.app);
            else if (node.kind === 'note') openNotepad(node.id);
            else if (node.kind === 'trash') openRecycleBin();
        });
        add('Rename', () => WM.prompt('Rename', 'New name:', node.name, v => {
            if (v) { VFS.rename(node.id, v); after && after(); Desktop.refresh(); } }), node.protected);

        // Delete is offered only for a note the visitor made. For anything
        // else the entry stays visible but disabled, so the rule is legible
        // rather than hidden.
        if (VFS.canDelete(node)) {
            add('Delete', () => {
                if (VFS.trash(node.id)) {
                    Snd.ui('trash');
                    PC.toast('"' + node.name + '" moved to the Recycle Bin.');
                    after && after(); Desktop.refresh(); WM.refreshAll();
                }
            });
        } else {
            add('Delete (protected)', () => {
                Snd.ui('error'); PC.toast(PC.DELETE_REFUSAL, 'warn');
            }, true);
        }

        if (node.id === 'trash') {
            add('Open Recycle Bin', () => openRecycleBin());
        }
    } else {
        add('Settings', () => launch('settings'));
        add('About CyberCritters', () => launch('about'));
    }
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.min(e.clientX, window.innerWidth - r.width - 8) + 'px';
    m.style.top = Math.min(e.clientY, window.innerHeight - r.height - 8) + 'px';
    menuEl = m;
}
function closeMenus() { if (menuEl) { menuEl.remove(); menuEl = null; } Desktop.closeStart && Desktop.closeStart(); }

PC.apps = { openExplorer, openArticles, openArticle, openAbout, openSettings,
            openNotepad, openRecycleBin, launch };
PC.ctxMenu = ctxMenu; PC.closeMenus = closeMenus; PC.PILLARS = PILLARS; PC.ICON = ICON;
PC._articles = articles;
let Desktop = { refresh() {}, applyTheme() {} };
PC._bindDesktop = (d) => { Desktop = d; };
})();

/* ============================================================
   DESKTOP SHELL  -  icons, taskbar, start menu, boot, shutdown
   ============================================================ */
(function () {
'use strict';
const PC = window.CyberPC;
const { VFS, Prefs, Snd, WM, apps, ctxMenu, closeMenus, ICON, toast, DELETE_REFUSAL } = PC;

const GRID = { w: 92, h: 96, pad: 14 };          /* icon cell, small size */
const SIZES = { sm: [78, 84], md: [92, 96], lg: [112, 116] };

let root = null, desk = null, iconsEl = null, taskEl = null, clockEl = null,
    startBtn = null, startMenu = null, booted = false, keyHandler = null, selId = null,
    resizeHandler = null;

/* ---------- theme ---------- */
function applyTheme() {
    if (!root) return;
    const [w, h] = SIZES[Prefs.d.iconSize] || SIZES.md;
    GRID.w = w; GRID.h = h;
    root.dataset.wall = Prefs.d.wallpaper;
    root.dataset.icon = Prefs.d.iconSize;
    root.classList.toggle('crt', !!Prefs.d.crt);
    root.style.setProperty('--pc-accent', Prefs.d.accent);
    refresh();
}

/* ---------- desktop icons ---------- */
/* A wide desktop fills top-to-bottom then starts a new column, the way a
   real one does. A phone is far taller than it is wide, so that would leave
   one lonely column beside an empty screen - there it flows left-to-right. */
/* The nth cell of the grid. A wide desktop fills top-to-bottom then starts
   a new column; a phone is far taller than it is wide, so there it flows
   left-to-right instead of leaving one lonely column. */
function cellAt(i) {
    const w = desk.clientWidth, h = desk.clientHeight;
    if (w < 560) {
        const cols = Math.max(1, Math.floor((w - GRID.pad) / GRID.w));
        return { x: GRID.pad + (i % cols) * GRID.w, y: GRID.pad + Math.floor(i / cols) * GRID.h };
    }
    const rows = Math.max(1, Math.floor((h - 48) / GRID.h));
    return { x: GRID.pad + Math.floor(i / rows) * GRID.w, y: GRID.pad + (i % rows) * GRID.h };
}

/* Work out where every icon goes in one pass.

   Positions a visitor chose by dragging are reserved FIRST; icons without
   one then take the next cell that is still free. Handing out cells by list
   index instead let an auto-placed icon land exactly on top of a dragged
   one, which is what made two labels print over each other. */
function layout(list) {
    const taken = new Set();
    const key = (p) => Math.round(p.x / 8) + ':' + Math.round(p.y / 8);
    const placed = new Map();
    list.forEach(n => {
        if (typeof n.x !== 'number' || typeof n.y !== 'number') return;
        const p = { x: n.x, y: n.y };
        if (taken.has(key(p))) return;      // two saved positions on one cell
        placed.set(n.id, p);
        taken.add(key(p));
    });
    let cell = 0;
    list.forEach(n => {
        if (placed.has(n.id)) return;
        let p = cellAt(cell);
        while (taken.has(key(p)) && cell < 400) { cell++; p = cellAt(cell); }
        taken.add(key(p));
        placed.set(n.id, p);
        cell++;
    });
    return placed;
}
function refresh() {
    if (!iconsEl) return;
    const list = VFS.children('desktop');
    const places = layout(list);
    iconsEl.innerHTML = '';
    list.forEach((n) => {
        const pos = places.get(n.id) || { x: GRID.pad, y: GRID.pad };
        const d = document.createElement('div');
        d.className = 'pc-ico' + (selId === n.id ? ' sel' : '');
        d.style.left = pos.x + 'px'; d.style.top = pos.y + 'px';
        d.dataset.id = n.id; d.tabIndex = 0;
        const ic = document.createElement('div'); ic.className = 'pc-ico-g';
        ic.textContent = n.kind === 'app' ? (ICON[n.app] || '▣') : (ICON[n.kind] || '▣');
        const lb = document.createElement('div'); lb.className = 'pc-ico-l';
        lb.textContent = n.name;                                   /* textContent = safe */
        d.appendChild(ic); d.appendChild(lb);

        d.onclick = (e) => { e.stopPropagation(); select(n.id); };
        d.ondblclick = () => openNode(n);
        d.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); select(n.id); ctxMenu(e, n, refresh); };
        d.onkeydown = (e) => {
            if (e.key === 'Enter') openNode(n);
            if (e.key === 'Delete') tryTrash(n);
            if (e.key === 'F2') {
                if (n.protected) { Snd.ui('error'); toast('Built-in items keep their names.', 'warn'); }
                else WM.prompt('Rename', 'New name:', n.name, v => { if (v) { VFS.rename(n.id, v); refresh(); } });
            }
        };
        /* drop onto folders / bin */
        if (n.kind === 'folder') {
            d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('drop'); });
            d.addEventListener('dragleave', () => d.classList.remove('drop'));
            d.addEventListener('drop', e => {
                e.preventDefault(); e.stopPropagation(); d.classList.remove('drop');
                let data; try { data = JSON.parse(e.dataTransfer.getData('text/plain') || '{}'); } catch (x) { return; }
                if (data.kind === 'node' && data.id !== n.id) {
                    if (!VFS.move(data.id, n.id)) {
                        Snd.ui('error'); toast('That item cannot be moved there.', 'warn');
                    } else Snd.ui('save');
                } else if (data.kind === 'article' && n.kind === 'folder') {
                    const a = PC._articles().find(x => String(x.id) === data.id);
                    if (a) { VFS.create(n.id, a.title.slice(0, 48), 'link', { articleId: data.id }); Snd.ui('save'); }
                }
                refresh(); WM.refreshAll && WM.refreshAll();
            });
        }
        makeDraggable(d, n);
        iconsEl.appendChild(d);
    });
}
/* ------------------------------------------------------------------
   Desktop icons are dragged with POINTER events only.

   They used to also carry the browser's native HTML5 drag. Both started
   from the same gesture: the pointer handler nudged the icon by the
   first few pixels, then the native drag took over the gesture and the
   pointerup that would have finished the move never arrived. The icon
   was left stranded part-way between two grid cells - overlapping the
   label beneath it - and its window listeners were never removed.

   One mechanism owns the gesture now. Icons still ACCEPT native drops,
   because article tiles in the Articles window are dragged that way.
   ------------------------------------------------------------------ */
function makeDraggable(d, n) {
    d.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (e.target.closest('a, input, textarea, select')) return;
        const dr = desk.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY;
        const ox = parseFloat(d.style.left) || 0, oy = parseFloat(d.style.top) || 0;
        let moved = false, done = false;
        try { d.setPointerCapture(e.pointerId); } catch (err) {}

        const mv = (ev) => {
            const dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
            moved = true;
            d.classList.add('dragging');
            d.style.left = Math.max(0, Math.min(dr.width - GRID.w, ox + dx)) + 'px';
            d.style.top  = Math.max(0, Math.min(dr.height - GRID.h, oy + dy)) + 'px';
            const over = targetUnder(ev.clientX, ev.clientY, d);
            if (over !== hoverTarget) {
                if (hoverTarget) hoverTarget.classList.remove('drop');
                hoverTarget = over;
                if (hoverTarget) hoverTarget.classList.add('drop');
            }
        };
        const snapBack = () => {
            d.style.transition = 'left .16s ease, top .16s ease';
            d.style.left = ox + 'px'; d.style.top = oy + 'px';
            setTimeout(() => { if (d.isConnected) d.style.transition = ''; }, 200);
        };
        const finish = (ev) => {
            if (done) return; done = true;
            cleanup();
            d.classList.remove('dragging');
            if (hoverTarget) hoverTarget.classList.remove('drop');
            const dropOn = hoverTarget ? VFS.get(hoverTarget.dataset.id) : null;
            hoverTarget = null;
            if (!moved) return;                          // a plain click, not a drag

            if (dropOn) {
                const okay = VFS.move(n.id, dropOn.id);
                if (okay) { Snd.ui('save'); refresh(); WM.refreshAll(); }
                else { snapBack(); }                     // refused: put it back, unchanged
                return;
            }
            // free placement: snap to the nearest grid cell and remember it
            const x = Math.max(0, Math.round((parseFloat(d.style.left) - GRID.pad) / GRID.w) * GRID.w + GRID.pad);
            const y = Math.max(0, Math.round((parseFloat(d.style.top)  - GRID.pad) / GRID.h) * GRID.h + GRID.pad);
            const cellKey = Math.round(x / 8) + ':' + Math.round(y / 8);
            VFS.children('desktop').forEach(other => {
                if (other.id === n.id) return;
                if (typeof other.x !== 'number' || typeof other.y !== 'number') return;
                if (Math.round(other.x / 8) + ':' + Math.round(other.y / 8) !== cellKey) return;
                // that cell is spoken for: let the displaced icon reflow
                delete other.x; delete other.y;
                VFS.update(other.id, {});
            });
            VFS.update(n.id, { x, y });
            refresh();          // re-run the layout so nothing is left stacked
        };
        const cancel = () => { if (done) return; done = true; cleanup();
            d.classList.remove('dragging');
            if (hoverTarget) { hoverTarget.classList.remove('drop'); hoverTarget = null; }
            if (moved) snapBack(); };
        function cleanup() {
            d.removeEventListener('pointermove', mv);
            d.removeEventListener('pointerup', finish);
            d.removeEventListener('pointercancel', cancel);
            window.removeEventListener('pointerup', finish);
            try { d.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        d.addEventListener('pointermove', mv);
        d.addEventListener('pointerup', finish);
        d.addEventListener('pointercancel', cancel);
        window.addEventListener('pointerup', finish);    // belt and braces
        e.preventDefault();
    });

    /* long-press opens the context menu on touch */
    let lp = null;
    d.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        lp = setTimeout(() => { select(n.id); ctxMenu({ clientX: t.clientX, clientY: t.clientY,
            preventDefault() {} }, n, refresh); }, 520);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(ev =>
        d.addEventListener(ev, () => { if (lp) { clearTimeout(lp); lp = null; } }, { passive: true }));
}

let hoverTarget = null;
/* which folder or bin icon sits under the pointer, ignoring the icon being dragged */
function targetUnder(x, y, self) {
    const stack = document.elementsFromPoint(x, y);
    for (const el of stack) {
        const ico = el.closest && el.closest('.pc-ico');
        if (!ico || ico === self) continue;
        const node = VFS.get(ico.dataset.id);
        // A folder accepts a move; the bin accepts a delete.
        if (node && (node.kind === 'folder' || node.kind === 'trash')) return ico;
        return null;
    }
    return null;
}

function select(id) { selId = id; [...iconsEl.children].forEach(c => c.classList.toggle('sel', c.dataset.id === id)); }
function openNode(n) {
    if (n.kind === 'app') apps.launch(n.app);
    else if (n.kind === 'folder') apps.openExplorer(n.id, n.name);
    else if (n.kind === 'link') apps.openArticle(n.articleId);
    else if (n.kind === 'note') apps.openNotepad(n.id);
    else if (n.kind === 'trash') apps.openRecycleBin();
}
/* The single delete entry point for the desktop. quiet=true is used by a
   drag, where the snap-back plus the toast already say what happened and a
   modal on top of it would be noise. */
function tryTrash(n, quiet) {
    if (!n) return false;

    // Only a note the visitor created can go. Everything else is kept, and
    // says so rather than failing silently.
    if (!VFS.canDelete(n)) {
        Snd.ui('error');
        toast(DELETE_REFUSAL, 'warn');
        if (!quiet) WM.dialog('This item is kept',
            '<b>' + PC.esc(n.name) + '</b> cannot be deleted.<br><br>' +
            'Only notes you created can be deleted. Documents, folders, article ' +
            'shortcuts and applications stay where they are \u2014 you can still ' +
            'rename and move the ones you made.',
            null, { h: 240 });
        return false;
    }

    const done = () => {
        if (VFS.trash(n.id)) {
            Snd.ui('trash');
            toast('"' + n.name + '" moved to the Recycle Bin.');
            refresh(); WM.refreshAll();
        }
    };

    if (quiet) { done(); return true; }

    WM.dialog('Move to Recycle Bin?',
        'This moves <b>' + PC.esc(n.name) + '</b> to the Recycle Bin.<br><br>' +
        'You can restore it from there, or delete it permanently.',
        [{ label: 'Cancel' }, { label: 'Move to Recycle Bin', fn: done }], { h: 240 });
    return true;
}

/* ---------- start menu ---------- */
const MENU = [
    ['My Computer', 'computer'], ['File Explorer', 'explorer'],
    ['Notepad', 'notepad'], ['Articles', 'articles'],
    ['Research &amp; Blog', 'research'], ['Security Updates', 'security'],
    ['Practical Guidance', 'guidance'], ['Awareness &amp; Outreach', 'awareness'],
    ['About CyberCritters', 'about'],
    ['Recycle Bin', 'trash'],
    ['Settings', 'settings']
];
function buildStart() {
    startMenu = document.createElement('div');
    startMenu.className = 'pc-start';
    startMenu.hidden = true;
    const side = document.createElement('div'); side.className = 'pc-start-side';
    side.textContent = 'CyberCritters';
    startMenu.appendChild(side);
    const list = document.createElement('div'); list.className = 'pc-start-list';

    MENU.forEach(([label, app]) => {
        const b = document.createElement('button');
        b.innerHTML = '<span class="pc-mi">' + (ICON[app] || ICON.pillar) + '</span>';
        b.appendChild(document.createTextNode(label.replace(/&amp;/g, '&')));
        b.onclick = () => { closeStart(); apps.launch(app); };
        list.appendChild(b);
    });
    const hr = document.createElement('div'); hr.className = 'pc-start-hr'; list.appendChild(hr);
    const off = document.createElement('button');
    off.className = 'pc-off';
    off.innerHTML = '<span class="pc-mi">⏻</span>';
    off.appendChild(document.createTextNode('Shut down'));
    off.onclick = () => { closeStart(); shutdown(); };
    list.appendChild(off);
    startMenu.appendChild(list);
    return startMenu;
}
function toggleStart() {
    if (!startMenu) return;
    const willOpen = startMenu.hidden;
    startMenu.hidden = !willOpen;
    startBtn.classList.toggle('on', willOpen);
    if (willOpen) Snd.ui('click');
}
function closeStart() { if (startMenu && !startMenu.hidden) { startMenu.hidden = true; startBtn.classList.remove('on'); } }

/* ---------- clock ---------- */
let clockTimer = null;
function tickClock() {
    if (!clockEl) return;
    const d = new Date();
    clockEl.querySelector('.pc-time').textContent =
        d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    clockEl.querySelector('.pc-date').textContent =
        d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/* ---------- build ---------- */
function build() {
    root = document.createElement('div');
    root.id = 'cyber-pc';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'CyberCritters PC');

    const screenEl = document.createElement('div');
    screenEl.className = 'pc-screen';

    desk = document.createElement('div');
    desk.className = 'pc-desk';
    iconsEl = document.createElement('div'); iconsEl.className = 'pc-icons';
    const winLayer = document.createElement('div'); winLayer.className = 'pc-winlayer';
    desk.appendChild(iconsEl); desk.appendChild(winLayer);

    desk.addEventListener('click', () => { select(null); closeMenus(); });
    desk.addEventListener('contextmenu', e => {
        if (e.target !== desk && e.target !== iconsEl) return;
        e.preventDefault(); select(null); ctxMenu(e, null, refresh);
    });
    desk.addEventListener('dragover', e => e.preventDefault());
    desk.addEventListener('drop', e => {
        e.preventDefault();
        let data; try { data = JSON.parse(e.dataTransfer.getData('text/plain') || '{}'); } catch (x) { return; }
        if (data.kind === 'node') {
            if (!VFS.move(data.id, 'desktop')) { Snd.ui('error'); toast('That item cannot be moved there.', 'warn'); }
            refresh(); WM.refreshAll();
        }
        else if (data.kind === 'article') {
            const a = PC._articles().find(x => String(x.id) === data.id);
            if (a) { VFS.create('desktop', a.title.slice(0, 48), 'link', { articleId: data.id }); Snd.ui('save'); refresh(); }
        }
    });

    /* taskbar */
    const bar = document.createElement('div'); bar.className = 'pc-bar';
    startBtn = document.createElement('button');
    startBtn.className = 'pc-startbtn';
    startBtn.innerHTML = '<span class="pc-logo">◈</span> Start';
    startBtn.onclick = (e) => { e.stopPropagation(); toggleStart(); };
    taskEl = document.createElement('div'); taskEl.className = 'pc-tasks';
    const tray = document.createElement('div'); tray.className = 'pc-tray';
    /* "Leave PC" lives in the tray rather than floating over the desktop,
       where on a phone it sat on top of a full-screen window's own buttons. */
    const quit = document.createElement('button');
    quit.className = 'pc-quit'; quit.type = 'button';
    quit.title = 'Return to the room (Esc)';
    quit.innerHTML = '<span class="pc-mi">\u23CF</span><span class="pc-quit-t">Leave PC</span>';
    quit.onclick = () => shutdown();
    tray.appendChild(quit);
    const vol = document.createElement('button');
    vol.className = 'pc-trayb'; vol.title = 'Mute / unmute';
    const paintVol = () => vol.textContent = Prefs.d.muted ? '\u{1F507}' : '\u{1F50A}';
    paintVol();
    vol.onclick = () => { Prefs.d.muted = !Prefs.d.muted; Prefs.save(); Snd.apply(); paintVol(); };
    const setb = document.createElement('button');
    setb.className = 'pc-trayb'; setb.textContent = ICON.settings; setb.title = 'Settings';
    setb.onclick = () => apps.launch('settings');
    clockEl = document.createElement('div'); clockEl.className = 'pc-clock';
    clockEl.innerHTML = '<div class="pc-time"></div><div class="pc-date"></div>';
    tray.appendChild(vol); tray.appendChild(setb); tray.appendChild(clockEl);
    bar.appendChild(startBtn); bar.appendChild(taskEl); bar.appendChild(tray);

    screenEl.appendChild(desk); screenEl.appendChild(buildStart()); screenEl.appendChild(bar);

    root.appendChild(screenEl);
    document.body.appendChild(root);
    PC._setShell({ root, deskEl: desk, winLayer, taskEl, clockEl });
    return root;
}

/* ---------- keyboard ---------- */
function bindKeys() {
    keyHandler = (e) => {
        if (!booted) return;
        const t = e.target;
        const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
        if (e.key === 'Escape') {
            e.stopPropagation();
            if (startMenu && !startMenu.hidden) { closeStart(); return; }
            if (document.querySelector('.pc-ctx')) { closeMenus(); return; }
            const top = WM.topWindow();
            if (top) { WM.close(top.id); return; }
            shutdown(); return;
        }
        if (typing) { e.stopPropagation(); return; }
        if (e.key === 'Delete' && selId) { const n = VFS.get(selId); if (n) tryTrash(n); e.preventDefault(); }
        if (e.key === 'F2' && selId) {
            const n = VFS.get(selId);
            if (n && !n.protected) WM.prompt('Rename', 'New name:', n.name, v => { if (v) { VFS.rename(n.id, v); refresh(); } });
            e.preventDefault();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            [...iconsEl.children].forEach(c => c.classList.add('sel')); e.preventDefault();
        }
        /* the PC owns the keyboard while it is open - nothing leaks to the site or the arcade */
        if (!e.metaKey && !e.ctrlKey) e.stopPropagation();
    };
    window.addEventListener('keydown', keyHandler, true);
}

/* ---------- boot ---------- */
const POST = [
    'CyberCritters BIOS v2.4  ·  (c) Critter Systems',
    'CPU .............. CRITTER-9 @ 3.3 GHz',
    'Memory test ...... 65536 KB  OK',
    'Detecting drives . C: CRITTERDISK  OK',
    'Loading CritterOS ...'
];
async function boot() {
    if (booted) return;
    Prefs.load();
    await VFS.open();
    build();
    applyTheme();
    bindKeys();

    const bootEl = document.createElement('div');
    bootEl.className = 'pc-boot';
    const pre = document.createElement('pre'); pre.className = 'pc-post';
    bootEl.appendChild(pre);
    const logo = document.createElement('div');
    logo.className = 'pc-bootlogo';
    logo.innerHTML = '<div class="pc-bl-mark">◈</div><div class="pc-bl-name">CritterOS</div>' +
                     '<div class="pc-bl-bar"><i></i></div>';
    logo.hidden = true;
    bootEl.appendChild(logo);
    root.querySelector('.pc-screen').appendChild(bootEl);
    root.classList.add('booting');

    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    for (const line of POST) { pre.textContent += line + '\n'; await wait(170); }
    await wait(260);
    pre.hidden = true; logo.hidden = false;
    Snd.startup();                                   /* the chime plays with the splash */
    await wait(1500);
    bootEl.classList.add('gone');
    root.classList.remove('booting');
    booted = true;
    setTimeout(() => bootEl.remove(), 420);
    tickClock();
    clockTimer = setInterval(tickClock, 15000);
    resizeHandler = () => { if (booted) refresh(); };
    window.addEventListener('resize', resizeHandler);
    refresh();
}

/* ---------- shutdown ---------- */
function shutdown() {
    if (!booted) return;
    booted = false;
    closeStart(); closeMenus();
    const fade = document.createElement('div');
    fade.className = 'pc-shut';
    fade.innerHTML = '<div>Shutting down…</div>';
    root.querySelector('.pc-screen').appendChild(fade);
    Snd.shutdown();
    setTimeout(() => {
        WM.closeAll();
        if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
        if (keyHandler) { window.removeEventListener('keydown', keyHandler, true); keyHandler = null; }
        if (resizeHandler) { window.removeEventListener('resize', resizeHandler); resizeHandler = null; }
        if (root) { root.remove(); root = null; }
        desk = iconsEl = taskEl = clockEl = startBtn = startMenu = null;
        selId = null;
        PC._setShell(null);
        document.body.classList.remove('pc-open');
    }, 760);
}

const Desktop = { refresh, applyTheme, closeStart, boot, shutdown,
                  get booted() { return booted; } };
PC._bindDesktop(Desktop);
PC.Desktop = Desktop;

window.openCyberPC = function () {
    if (booted || document.getElementById('cyber-pc')) return;
    document.body.classList.add('pc-open');
    boot().catch(err => {
        console.error('[CyberPC] boot failed', err);
        document.body.classList.remove('pc-open');
        if (root) { root.remove(); root = null; }
    });
};
window.closeCyberPC = shutdown;
})();
