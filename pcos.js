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
    'app-paint':    { name: 'Pixel Paint',         kind: 'app',    pid: 'desktop', fixed: true, app: 'paint' },
    'app-passforge':{ name: 'PassForge Lab',       kind: 'app',    pid: 'desktop', fixed: true, app: 'passforge' },
    'app-cipher':   { name: 'Cipher Lab',          kind: 'app',    pid: 'desktop', fixed: true, app: 'cipher' },
    'app-synth':    { name: 'Beat Lab',            kind: 'app',    pid: 'desktop', fixed: true, app: 'synth' },
    'app-sniffer':  { name: 'Packet Sniffer',      kind: 'app',    pid: 'desktop', fixed: true, app: 'sniffer' },
    'app-terminal': { name: 'Critter Terminal',    kind: 'app',    pid: 'desktop', fixed: true, app: 'terminal' },
    'app-logic':    { name: 'Logic Gate Lab',      kind: 'app',    pid: 'desktop', fixed: true, app: 'logic' },
    'app-netcalc':  { name: 'Subnet & Binary',     kind: 'app',    pid: 'desktop', fixed: true, app: 'netcalc' },
    'app-snake':    { name: 'Cyber Snake',         kind: 'app',    pid: 'desktop', fixed: true, app: 'snake' },
    'app-phish':    { name: 'Phish Detector',      kind: 'app',    pid: 'desktop', fixed: true, app: 'phish' },
    'app-ports':    { name: 'Port Guide & Quiz',   kind: 'app',    pid: 'desktop', fixed: true, app: 'ports' },
    'app-chmod':    { name: 'Chmod Lab',           kind: 'app',    pid: 'desktop', fixed: true, app: 'chmod' },
    'app-urlcheck': { name: 'URL Inspector',       kind: 'app',    pid: 'desktop', fixed: true, app: 'urlcheck' },
    'app-dns':      { name: 'DNS & WHOIS',         kind: 'app',    pid: 'desktop', fixed: true, app: 'dns' },
    'app-httpref':  { name: 'HTTP & Headers',      kind: 'app',    pid: 'desktop', fixed: true, app: 'httpref' },
    'app-regex':    { name: 'Regex Tester',        kind: 'app',    pid: 'desktop', fixed: true, app: 'regex' },
    'app-jsonlab':  { name: 'JSON Formatter',      kind: 'app',    pid: 'desktop', fixed: true, app: 'jsonlab' },
    'app-raid':     { name: 'RAID Calc',           kind: 'app',    pid: 'desktop', fixed: true, app: 'raid' },
    'app-sysmon':   { name: 'System Monitor',      kind: 'app',    pid: 'desktop', fixed: true, app: 'sysmon' },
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
const PREF_WALLPAPERS = new Set(['grid', 'sunset', 'deep', 'plain']);
const PREF_ICON_SIZES = new Set(['sm', 'md', 'lg']);
function sanitizePrefs(raw) {
    const out = Object.assign({}, PREF_DEFAULTS);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    if (typeof raw.wallpaper === 'string' && PREF_WALLPAPERS.has(raw.wallpaper)) out.wallpaper = raw.wallpaper;
    if (typeof raw.accent === 'string' && /^#[0-9a-f]{6}$/i.test(raw.accent)) out.accent = raw.accent;
    if (typeof raw.volume === 'number' && Number.isFinite(raw.volume)) out.volume = Math.max(0, Math.min(1, raw.volume));
    if (typeof raw.muted === 'boolean') out.muted = raw.muted;
    if (typeof raw.startupSound === 'boolean') out.startupSound = raw.startupSound;
    if (typeof raw.iconSize === 'string' && PREF_ICON_SIZES.has(raw.iconSize)) out.iconSize = raw.iconSize;
    if (typeof raw.crt === 'boolean') out.crt = raw.crt;
    return out;
}
const Prefs = {
    d: Object.assign({}, PREF_DEFAULTS),
    load() {
        let raw = null;
        try { raw = JSON.parse(localStorage.getItem(scopePref()) || 'null'); } catch (e) {}
        // a desktop saved before accounts existed belongs to the guest here
        if (!raw) {
            try { raw = JSON.parse(localStorage.getItem(LEGACY_PREF) || 'null'); } catch (e) {}
        }
        this.d = sanitizePrefs(raw);
    },
    save() { try { localStorage.setItem(scopePref(), JSON.stringify(this.d)); } catch (e) {} },
    replace(obj) { this.d = sanitizePrefs(obj); this.save(); }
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
            if (Array.isArray(raw)) {
                raw.forEach(n => {
                    if (n && typeof n === 'object' && !Array.isArray(n) && typeof n.id === 'string' && n.id && n.id !== '__proto__' && n.id !== 'constructor' && n.id !== 'prototype') {
                        this.nodes.set(n.id, n);
                    }
                });
            }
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
        const msgEl = document.createElement('div');
        msgEl.className = 'pc-dlg-msg';
        const tpl = document.createElement('template');
        tpl.innerHTML = String(html || '');
        const allowed = new Set(['BR', 'B', 'STRONG', 'EM', 'I', 'CODE', 'SPAN']);
        const cleanNode = (node) => {
            if (node.nodeType === 3) return document.createTextNode(node.nodeValue || '');
            if (node.nodeType !== 1) return null;
            if (!allowed.has(node.tagName)) {
                const frag = document.createDocumentFragment();
                Array.from(node.childNodes).forEach(ch => { const c = cleanNode(ch); if (c) frag.appendChild(c); });
                return frag;
            }
            const out = document.createElement(node.tagName.toLowerCase());
            Array.from(node.childNodes).forEach(ch => { const c = cleanNode(ch); if (c) out.appendChild(c); });
            return out;
        };
        Array.from(tpl.content.childNodes).forEach(ch => { const c = cleanNode(ch); if (c) msgEl.appendChild(c); });
        const row = document.createElement('div');
        row.className = 'pc-dlg-row';
        el.appendChild(msgEl);
        el.appendChild(row);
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
               paint: '\u{1F3A8}', passforge: '\u{1F510}', cipher: '\u{1F9E9}',
               synth: '\u{1F3B9}', sniffer: '\u{1F4E1}',
               terminal: '\u{1F4BB}', logic: '\u{1F50C}', netcalc: '\u{1F9EE}', snake: '\u{1F40D}',
               phish: '\u{1F3A3}', ports: '\u{1F4DA}', chmod: '\u{1F6E1}', urlcheck: '\u{1F50E}',
               dns: '\u{1F310}', httpref: '\u{1F6A6}', regex: '\u{1F50D}', jsonlab: '\u{1F9FE}',
               raid: '\u{1F4BE}', sysmon: '\u{1F4CA}',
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
function sanitizeArticleHtml(markup) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(markup || '');
    const blocked = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','SVG','MATH','FORM','INPUT','BUTTON','TEXTAREA','SELECT','BASE','NOSCRIPT','TEMPLATE']);
    const allowed = new Set(['A','B','BLOCKQUOTE','BR','CODE','DIV','EM','FIGCAPTION','FIGURE','H2','H3','H4','HR','I','IMG','LI','OL','P','PRE','SPAN','STRONG','U','UL','VIDEO']);
    const safeUrl = (val, kind) => {
        const s = String(val || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
        if (!s || /^\/\//.test(s)) return false;
        if (/^https?:\/\//i.test(s)) {
            try {
                const u = new URL(s);
                if (u.username || u.password) return false;
                return kind === 'src' ? u.protocol === 'https:' : (u.protocol === 'https:' || u.protocol === 'http:');
            } catch (_) { return false; }
        }
        if (kind === 'src') {
            return /^(\/(?!\/)|\.\/|\.\.\/|data:image\/(?:png|jpe?g|gif|webp|avif);base64,)/i.test(s) || /^[a-z0-9][a-z0-9._/-]*$/i.test(s);
        }
        return /^(mailto:|tel:|#|\/(?!\/)|\.\/|\.\.\/)/i.test(s) || /^[a-z0-9][a-z0-9._/-]*$/i.test(s);
    };
    const walk = (parent) => {
        Array.from(parent.childNodes).forEach(node => {
            if (node.nodeType === 3) return;
            if (node.nodeType !== 1) { node.remove(); return; }
            const tag = node.tagName.toUpperCase();
            if (blocked.has(tag)) { node.remove(); return; }
            if (!allowed.has(tag)) {
                walk(node);
                while (node.firstChild) parent.insertBefore(node.firstChild, node);
                node.remove();
                return;
            }
            Array.from(node.attributes).forEach(attr => {
                const name = attr.name.toLowerCase();
                if (tag === 'A' && name === 'href' && safeUrl(attr.value, 'href')) return;
                if (tag === 'IMG' && (name === 'alt' || (name === 'src' && safeUrl(attr.value, 'src')))) return;
                if (tag === 'VIDEO' && (name === 'class' || name === 'aria-label' || name === 'preload' || name === 'autoplay' || name === 'loop' || name === 'muted' || name === 'playsinline' || name === 'controls' || (name === 'src' && safeUrl(attr.value, 'src')))) return;
                node.removeAttribute(attr.name);
            });
            walk(node);
            if (tag === 'A') {
                if (!node.getAttribute('href')) {
                    while (node.firstChild) parent.insertBefore(node.firstChild, node);
                    node.remove();
                } else {
                    node.setAttribute('target', '_blank');
                    node.setAttribute('rel', 'noopener noreferrer');
                }
            } else if (tag === 'IMG') {
                const imgSrc = node.getAttribute('src');
                if (!imgSrc) {
                    node.remove();
                } else {
                    node.setAttribute('loading', 'lazy');
                    node.setAttribute('decoding', 'async');
                    if (/^https:\/\//i.test(imgSrc)) {
                        node.setAttribute('referrerpolicy', 'no-referrer');
                    }
                }
            }
        });
    };
    walk(tpl.content);
    return tpl.innerHTML;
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
    bodyWrap.innerHTML = a.contentHtml ? sanitizeArticleHtml(a.contentHtml) : ('<p>' + esc(a.summary || '') + '</p>');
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

/* ---------------- 1. PIXEL PAINT (16x16 Cyber Pixel Art Studio) ---------------- */
function openPixelPaint() {
    const N = 16;
    const PALETTE = [
        '#00f3ff', '#ff00a0', '#39ff14', '#fff01f', '#ffffff', '#0b0e18',
        '#1e293b', '#38bdf8', '#a855f7', '#f472b6', '#fb923c', '#ef4444',
        '#10b981', '#94a3b8'
    ];
    let grid = new Array(N * N).fill('');
    const history = [];
    let color = PALETTE[0], tool = 'draw', mirror = true, painting = false;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;height:100%;box-sizing:border-box;font-family:monospace;color:#dbeafe;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
          '<button class="pc-b" data-t="draw" style="border-color:#00f3ff;">✏️ Draw</button>' +
          '<button class="pc-b" data-t="fill">🪣 Fill</button>' +
          '<button class="pc-b" data-t="erase">🧽 Erase</button>' +
          '<button class="pc-b" data-a="mirror" style="border-color:#39ff14;color:#39ff14;">🪞 Mirror: ON</button>' +
          '<button class="pc-b" data-a="undo">↩ Undo</button>' +
          '<button class="pc-b" data-a="tpl">🐾 Paw Stamp</button>' +
          '<button class="pc-b" data-a="clear">Clear</button>' +
          '<button class="pc-b" data-a="png" style="border-color:#fff01f;color:#fff01f;">⬇ Save PNG</button>' +
        '</div>' +
        '<div style="display:flex;gap:12px;flex:1;min-height:0;align-items:flex-start;flex-wrap:wrap;">' +
          '<canvas width="288" height="288" style="background:#080c16;border:2px solid #00f3ff;border-radius:4px;cursor:crosshair;image-rendering:pixelated;touch-action:none;"></canvas>' +
          '<div style="display:flex;flex-direction:column;gap:8px;min-width:140px;flex:1;">' +
            '<div style="font-size:11px;color:#7dd3fc;">NEON PALETTE</div>' +
            '<div class="pp-pal" style="display:grid;grid-template-columns:repeat(7,22px);gap:4px;"></div>' +
            '<label style="font-size:11px;display:flex;align-items:center;gap:6px;">Custom: <input type="color" value="#00f3ff" style="width:28px;height:22px;border:1px solid #334155;background:#0b1220;"></label>' +
            '<div style="font-size:11px;color:#94a3b8;line-height:1.4;">Click or drag to paint pixel icons &amp; sprites. Toggle Mirror for symmetrical CyberCritter art, then export as PNG!</div>' +
          '</div>' +
        '</div>' +
    '</div>');

    const cv = wrap.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const CELL = cv.width / N;

    function pushHist() { history.push(grid.slice()); if (history.length > 25) history.shift(); }
    function drawGrid() {
        ctx.fillStyle = '#080c16'; ctx.fillRect(0, 0, cv.width, cv.height);
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const c = grid[y * N + x];
                if (c) { ctx.fillStyle = c; ctx.fillRect(x * CELL, y * CELL, CELL, CELL); }
            }
        }
        ctx.strokeStyle = 'rgba(148,163,184,0.14)'; ctx.lineWidth = 1;
        for (let i = 0; i <= N; i++) {
            ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, cv.height); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(cv.width, i * CELL); ctx.stroke();
        }
        if (mirror) {
            ctx.strokeStyle = 'rgba(57,255,20,0.45)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(cv.width / 2, 0); ctx.lineTo(cv.width / 2, cv.height); ctx.stroke();
        }
    }
    function flood(sx, sy, target, rep) {
        if (target === rep) return;
        const q = [[sx, sy]];
        while (q.length) {
            const [x, y] = q.pop();
            if (x < 0 || y < 0 || x >= N || y >= N) continue;
            if (grid[y * N + x] !== target) continue;
            grid[y * N + x] = rep;
            q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
        }
    }
    function stampPaw() {
        pushHist();
        grid.fill('');
        const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) grid[y * N + x] = c; };
        // Cute glowing CyberCritters paw template
        [[4,4],[5,4],[4,5],[5,5],[7,3],[8,3],[7,4],[8,4],[10,4],[11,4],[10,5],[11,5],[3,7],[12,7]].forEach(([x,y]) => put(x,y,'#ff00a0'));
        for (let y = 7; y <= 11; y++) for (let x = 5; x <= 10; x++) put(x, y, '#00f3ff');
        put(5,7,''); put(10,7,''); put(5,11,''); put(10,11,'');
        put(7,9,'#39ff14'); put(8,9,'#39ff14');
        drawGrid();
    }
    function paintAt(ev) {
        const r = cv.getBoundingClientRect();
        const x = Math.floor(((ev.clientX - r.left) / r.width) * N);
        const y = Math.floor(((ev.clientY - r.top) / r.height) * N);
        if (x < 0 || y < 0 || x >= N || y >= N) return;
        if (tool === 'fill') {
            flood(x, y, grid[y * N + x], color);
        } else {
            const val = tool === 'erase' ? '' : color;
            grid[y * N + x] = val;
            if (mirror) grid[y * N + (N - 1 - x)] = val;
        }
        drawGrid();
    }
    cv.addEventListener('pointerdown', (e) => { pushHist(); painting = true; paintAt(e); });
    cv.addEventListener('pointermove', (e) => { if (painting && tool !== 'fill') paintAt(e); });
    window.addEventListener('pointerup', () => { painting = false; });

    const palEl = wrap.querySelector('.pp-pal');
    PALETTE.forEach((c) => {
        const sw = document.createElement('button');
        sw.style.cssText = 'width:22px;height:22px;border-radius:3px;border:2px solid ' + (c === color ? '#fff' : '#334155') + ';background:' + c + ';cursor:pointer;';
        sw.onclick = () => {
            color = c; tool = 'draw';
            [...palEl.children].forEach(b => b.style.borderColor = '#334155');
            sw.style.borderColor = '#fff';
        };
        palEl.appendChild(sw);
    });
    wrap.querySelector('input[type="color"]').oninput = (e) => { color = e.target.value; tool = 'draw'; };
    wrap.querySelectorAll('[data-t]').forEach((b) => {
        b.onclick = () => {
            tool = b.dataset.t; Snd.ui('click');
            wrap.querySelectorAll('[data-t]').forEach(x => x.style.borderColor = '');
            b.style.borderColor = '#00f3ff';
        };
    });
    wrap.querySelector('[data-a="mirror"]').onclick = (e) => {
        mirror = !mirror;
        e.target.textContent = '🪞 Mirror: ' + (mirror ? 'ON' : 'OFF');
        e.target.style.color = mirror ? '#39ff14' : '#94a3b8';
        drawGrid(); Snd.ui('click');
    };
    wrap.querySelector('[data-a="undo"]').onclick = () => { if (history.length) { grid = history.pop(); drawGrid(); Snd.ui('click'); } };
    wrap.querySelector('[data-a="tpl"]').onclick = () => { stampPaw(); Snd.ui('click'); };
    wrap.querySelector('[data-a="clear"]').onclick = () => { pushHist(); grid.fill(''); drawGrid(); Snd.ui('click'); };
    wrap.querySelector('[data-a="png"]').onclick = () => {
        const out = document.createElement('canvas'); out.width = 256; out.height = 256;
        const oc = out.getContext('2d');
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (grid[y * N + x]) {
            oc.fillStyle = grid[y * N + x]; oc.fillRect(x * 16, y * 16, 16, 16);
        }
        const a = document.createElement('a');
        a.download = 'cybercritter-pixel-art.png'; a.href = out.toDataURL('image/png'); a.click();
        PC.toast('Pixel art exported as PNG!'); Snd.ui('save');
    };

    stampPaw();
    return WM.open({ key: 'paint', title: 'Pixel Paint Studio', icon: ICON.paint, el: wrap, w: 510, h: 400 });
}

/* ---------------- 2. PASSFORGE LAB (Password Strength & Diceware Generator) ---------------- */
function openPassForge() {
    const WORDS = ['cobalt','terrier','husky','cipher','orbit','prism','velvet','beacon','quartz','nebula','shield','circuit','matrix','harbor','falcon','zenith','vector','ember','spark','glacier','pixel','quantum','summit','radar'];
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:10px;padding:12px;font-family:monospace;color:#dbeafe;overflow-y:auto;height:100%;box-sizing:border-box;">' +
        '<div style="font-size:12px;color:#00f3ff;font-weight:bold;">🔐 PASSFORGE // LOCAL PASSWORD STRENGTH &amp; GENERATOR</div>' +
        '<div style="display:flex;gap:6px;">' +
          '<input class="pc-in pf-in" type="text" placeholder="Type any sample password to test entropy locally…" style="flex:1;font-family:monospace;">' +
          '<button class="pc-b pf-copy">📋 Copy</button>' +
        '</div>' +
        '<div style="background:#070d1a;border:1px solid #1e3a5f;border-radius:4px;padding:10px;">' +
          '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">' +
            '<span class="pf-grade" style="font-weight:bold;color:#94a3b8;">ENTER A PASSWORD</span>' +
            '<span class="pf-bits" style="color:#00f3ff;">0 bits</span>' +
          '</div>' +
          '<div style="height:10px;background:#0f172a;border-radius:4px;overflow:hidden;border:1px solid #1e293b;">' +
            '<div class="pf-bar" style="height:100%;width:0%;background:#ef4444;transition:width .18s,background .18s;"></div>' +
          '</div>' +
          '<div class="pf-time" style="font-size:11px;color:#fbbf24;margin-top:6px;">Estimated offline crack time: --</div>' +
          '<div class="pf-checks" style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px;font-size:10px;color:#94a3b8;"></div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
          '<button class="pc-b pf-phrase" style="border-color:#39ff14;color:#39ff14;">🎲 Generate Passphrase</button>' +
          '<button class="pc-b pf-rand" style="border-color:#00f3ff;color:#00f3ff;">⚡ Strong 18-Char Key</button>' +
        '</div>' +
        '<div style="font-size:10px;color:#64748b;line-height:1.4;">100% offline in your browser — nothing typed here is ever sent or saved anywhere.</div>' +
    '</div>');

    const inp = wrap.querySelector('.pf-in');
    const gradeEl = wrap.querySelector('.pf-grade');
    const bitsEl = wrap.querySelector('.pf-bits');
    const barEl = wrap.querySelector('.pf-bar');
    const timeEl = wrap.querySelector('.pf-time');
    const chkEl = wrap.querySelector('.pf-checks');

    function fmtTime(sec) {
        if (sec < 1) return 'Instant (< 1 second)';
        if (sec < 60) return Math.round(sec) + ' seconds';
        if (sec < 3600) return Math.round(sec / 60) + ' minutes';
        if (sec < 86400) return Math.round(sec / 3600) + ' hours';
        if (sec < 31536000) return Math.round(sec / 86400) + ' days';
        const yrs = sec / 31536000;
        if (yrs < 1000) return Math.round(yrs) + ' years';
        if (yrs < 1e6) return (yrs / 1e3).toFixed(1) + ' thousand years';
        if (yrs < 1e9) return (yrs / 1e6).toFixed(1) + ' million years';
        return 'Billions+ years';
    }
    function analyze() {
        const v = inp.value || '';
        const hasLow = /[a-z]/.test(v), hasUp = /[A-Z]/.test(v), hasNum = /[0-9]/.test(v), hasSym = /[^A-Za-z0-9]/.test(v);
        const pool = (hasLow ? 26 : 0) + (hasUp ? 26 : 0) + (hasNum ? 10 : 0) + (hasSym ? 32 : 0);
        const common = /^(password|123456|qwerty|admin|letmein|welcome)/i.test(v);
        const bits = (!v || !pool) ? 0 : Math.max(0, Math.round(v.length * Math.log2(pool) - (common ? 35 : 0)));
        const guessesPerSec = 1e10; // fast GPU cracking benchmark
        const secs = bits > 0 ? Math.pow(2, Math.min(bits, 100)) / (2 * guessesPerSec) : 0;
        const pct = Math.min(100, Math.round((bits / 90) * 100));
        let label = 'ENTER A PASSWORD', col = '#64748b';
        if (v) {
            if (bits < 36) { label = 'WEAK — EASY TO CRACK'; col = '#ef4444'; }
            else if (bits < 56) { label = 'FAIR — ADD LENGTH'; col = '#f59e0b'; }
            else if (bits < 76) { label = 'STRONG — SOLID DEFENCE'; col = '#00f3ff'; }
            else { label = 'FORTRESS — PAW SECURED!'; col = '#39ff14'; }
        }
        gradeEl.textContent = label; gradeEl.style.color = col;
        bitsEl.textContent = bits + ' bits entropy';
        barEl.style.width = pct + '%'; barEl.style.background = col;
        timeEl.textContent = v ? ('Est. fast-GPU crack time: ' + fmtTime(secs)) : 'Estimated offline crack time: --';
        const checks = [
            [v.length >= 12, '12+ characters'],
            [hasLow && hasUp, 'Upper & lowercase'],
            [hasNum, 'Contains numbers'],
            [hasSym, 'Contains symbols'],
            [!common, 'No common word']
        ];
        chkEl.innerHTML = checks.map(([ok, t]) =>
            '<span style="color:' + (ok ? '#39ff14' : '#64748b') + ';">' + (ok ? '✓ ' : '○ ') + esc(t) + '</span>'
        ).join('');
    }
    const randInt = (max) => {
        const a = new Uint32Array(1);
        if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
        else a[0] = Math.floor(Math.random() * 1e9);
        return a[0] % max;
    };
    wrap.querySelector('.pf-phrase').onclick = () => {
        const picked = [];
        for (let i = 0; i < 4; i++) picked.push(WORDS[randInt(WORDS.length)]);
        inp.value = picked.join('-') + '-' + (10 + randInt(89)) + '!';
        analyze(); Snd.ui('click');
    };
    wrap.querySelector('.pf-rand').onclick = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
        let out = '';
        for (let i = 0; i < 18; i++) out += chars[randInt(chars.length)];
        inp.value = out; analyze(); Snd.ui('click');
    };
    wrap.querySelector('.pf-copy').onclick = () => {
        if (!inp.value) return;
        navigator.clipboard && navigator.clipboard.writeText(inp.value).catch(() => {});
        PC.toast('Copied generated password!'); Snd.ui('save');
    };
    inp.oninput = analyze;
    analyze();
    return WM.open({ key: 'passforge', title: 'PassForge Lab', icon: ICON.passforge, el: wrap, w: 470, h: 350 });
}

/* ---------------- 3. CIPHER LAB (Caesar / Base64 / Morse + Audio / SHA-256) ---------------- */
function openCipherLab() {
    const MORSE = { A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.' };
    let mode = 'caesar', shift = 7;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:12px;font-family:monospace;color:#dbeafe;height:100%;box-sizing:border-box;overflow-y:auto;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
          '<button class="pc-b" data-m="caesar" style="border-color:#00f3ff;">Caesar</button>' +
          '<button class="pc-b" data-m="b64">Base64</button>' +
          '<button class="pc-b" data-m="hex">Hex</button>' +
          '<button class="pc-b" data-m="morse">Morse + Audio</button>' +
          '<button class="pc-b" data-m="sha256">SHA-256 Hash</button>' +
        '</div>' +
        '<div class="cl-shift-row" style="display:flex;align-items:center;gap:8px;font-size:11px;">' +
          '<span>Shift: <b class="cl-sv">7</b></span>' +
          '<input class="cl-sl" type="range" min="1" max="25" value="7" style="flex:1;">' +
          '<button class="pc-b cl-brute" style="font-size:10px;">🔓 Brute-Force</button>' +
        '</div>' +
        '<textarea class="pc-in cl-in" rows="3" style="width:100%;box-sizing:border-box;font-family:monospace;resize:none;">Secure Your Paw!</textarea>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<span style="font-size:11px;color:#39ff14;">OUTPUT:</span>' +
          '<div style="display:flex;gap:5px;">' +
            '<button class="pc-b cl-play" style="display:none;border-color:#fff01f;color:#fff01f;">🔊 Play Morse</button>' +
            '<button class="pc-b cl-swap">⇅ Decode / Swap</button>' +
          '</div>' +
        '</div>' +
        '<pre class="cl-out" style="margin:0;padding:8px;background:#070d1a;border:1px solid #00f3ff;border-radius:4px;min-height:72px;white-space:pre-wrap;word-break:break-all;font-size:11px;color:#a5f3fc;overflow-y:auto;flex:1;"></pre>' +
    '</div>');

    const inEl = wrap.querySelector('.cl-in');
    const outEl = wrap.querySelector('.cl-out');
    const slEl = wrap.querySelector('.cl-sl');
    const svEl = wrap.querySelector('.cl-sv');
    const shiftRow = wrap.querySelector('.cl-shift-row');
    const playBtn = wrap.querySelector('.cl-play');

    function caesar(str, k) {
        return str.replace(/[a-z]/gi, (ch) => {
            const base = ch <= 'Z' ? 65 : 97;
            return String.fromCharCode(((ch.charCodeAt(0) - base + k + 26) % 26) + base);
        });
    }
    async function compute() {
        const txt = inEl.value || '';
        shiftRow.style.display = mode === 'caesar' ? 'flex' : 'none';
        playBtn.style.display = mode === 'morse' ? '' : 'none';
        if (mode === 'caesar') {
            outEl.textContent = caesar(txt, shift);
        } else if (mode === 'b64') {
            try { outEl.textContent = btoa(unescape(encodeURIComponent(txt))); } catch (e) { outEl.textContent = '(encoding error)'; }
        } else if (mode === 'hex') {
            outEl.textContent = [...txt].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(' ').toUpperCase();
        } else if (mode === 'morse') {
            outEl.textContent = txt.toUpperCase().split('').map(c => c === ' ' ? '/' : (MORSE[c] || '')).filter(Boolean).join(' ');
        } else if (mode === 'sha256') {
            if (window.crypto && crypto.subtle) {
                const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
                outEl.textContent = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
            } else {
                outEl.textContent = 'WebCrypto SHA-256 requires a secure context.';
            }
        }
    }
    wrap.querySelectorAll('[data-m]').forEach((b) => {
        b.onclick = () => {
            mode = b.dataset.m; Snd.ui('click');
            wrap.querySelectorAll('[data-m]').forEach(x => x.style.borderColor = '');
            b.style.borderColor = '#00f3ff';
            compute();
        };
    });
    slEl.oninput = () => { shift = Number(slEl.value); svEl.textContent = shift; compute(); };
    inEl.oninput = compute;
    wrap.querySelector('.cl-brute').onclick = () => {
        const txt = inEl.value || '';
        const rows = [];
        for (let s = 1; s <= 13; s++) rows.push('ROT-' + String(s).padStart(2, '0') + ': ' + caesar(txt, 26 - s));
        outEl.textContent = rows.join('\n');
        Snd.ui('click');
    };
    wrap.querySelector('.cl-swap').onclick = () => {
        if (mode === 'caesar') { inEl.value = caesar(outEl.textContent, 26 - shift); }
        else if (mode === 'b64') { try { inEl.value = decodeURIComponent(escape(atob(outEl.textContent.trim()))); } catch (e) {} }
        compute(); Snd.ui('click');
    };
    playBtn.onclick = () => {
        const code = outEl.textContent.trim();
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || !code) return;
        const ac = new AC();
        let t0 = ac.currentTime + 0.04;
        for (const ch of code.slice(0, 60)) {
            if (ch === '.' || ch === '-') {
                const dur = ch === '.' ? 0.07 : 0.20;
                const osc = ac.createOscillator(), g = ac.createGain();
                osc.frequency.value = 680; osc.type = 'sine';
                g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
                osc.connect(g); g.connect(ac.destination);
                osc.start(t0); osc.stop(t0 + dur);
                t0 += dur + 0.06;
            } else if (ch === ' ') t0 += 0.14;
            else if (ch === '/') t0 += 0.26;
        }
        setTimeout(() => { try { ac.close(); } catch (e) {} }, Math.min(8000, (t0 - ac.currentTime + 0.3) * 1000));
    };
    compute();
    return WM.open({ key: 'cipher', title: 'Cipher Lab', icon: ICON.cipher, el: wrap, w: 500, h: 390 });
}

/* ---------------- 4. BEAT LAB (8-Step WebAudio Chiptune Sequencer) ---------------- */
function openBeatLab() {
    const STEPS = 8;
    const TRACKS = [
        { name: 'SYNTH', col: '#00f3ff', pat: [1,0,1,0,0,1,0,1] },
        { name: 'HI-HAT',col: '#fff01f', pat: [1,1,1,1,1,1,1,1] },
        { name: 'SNARE', col: '#ff00a0', pat: [0,0,1,0,0,0,1,0] },
        { name: 'KICK',  col: '#39ff14', pat: [1,0,0,1,1,0,0,0] }
    ];
    const MELODY = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.00, 659.25];
    let playing = false, step = 0, bpm = 122, timer = null, ac = null;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:10px;padding:12px;font-family:monospace;color:#dbeafe;height:100%;box-sizing:border-box;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;">' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="pc-b bl-play" style="border-color:#39ff14;color:#39ff14;">▶ PLAY</button>' +
            '<button class="pc-b bl-p1">Cyber Funk</button>' +
            '<button class="pc-b bl-p2">8-Bit Patrol</button>' +
            '<button class="pc-b bl-clr">Clear</button>' +
          '</div>' +
          '<label style="font-size:11px;display:flex;align-items:center;gap:5px;">BPM <b class="bl-bpm">122</b> <input class="bl-sl" type="range" min="80" max="165" value="122" style="width:76px;"></label>' +
        '</div>' +
        '<div class="bl-grid" style="display:flex;flex-direction:column;gap:7px;background:#070d1a;border:1px solid #00f3ff;border-radius:4px;padding:10px;flex:1;justify-content:center;"></div>' +
        '<div style="font-size:10px;color:#7dd3fc;">Click pads to compose live chiptune beats right inside CritterOS!</div>' +
    '</div>');

    const gridEl = wrap.querySelector('.bl-grid');
    const padRefs = [];
    TRACKS.forEach((tr, ti) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:grid;grid-template-columns:58px repeat(8,1fr);gap:5px;align-items:center;';
        const lbl = document.createElement('span');
        lbl.textContent = tr.name; lbl.style.cssText = 'font-size:10px;font-weight:bold;color:' + tr.col + ';';
        row.appendChild(lbl);
        padRefs[ti] = [];
        for (let s = 0; s < STEPS; s++) {
            const p = document.createElement('button');
            p.style.cssText = 'height:32px;border-radius:4px;border:1px solid #1e3a5f;cursor:pointer;transition:transform .06s;';
            p.onclick = () => { tr.pat[s] = tr.pat[s] ? 0 : 1; paintPads(); };
            row.appendChild(p);
            padRefs[ti].push(p);
        }
        gridEl.appendChild(row);
    });

    function paintPads(activeCol) {
        TRACKS.forEach((tr, ti) => {
            for (let s = 0; s < STEPS; s++) {
                const on = !!tr.pat[s], cur = (activeCol === s);
                const p = padRefs[ti][s];
                p.style.background = on ? tr.col : (cur ? '#172554' : '#0f172a');
                p.style.boxShadow = (on && cur) ? ('0 0 12px ' + tr.col) : (cur ? '0 0 6px #38bdf8' : 'none');
                p.style.opacity = on ? '1' : '0.65';
            }
        });
    }
    function trigStep(s) {
        if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); }
        if (!ac) return;
        const now = ac.currentTime;
        // Kick
        if (TRACKS[3].pat[s]) {
            const o = ac.createOscillator(), g = ac.createGain();
            o.frequency.setValueAtTime(140, now); o.frequency.exponentialRampToValueAtTime(38, now + 0.13);
            g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.16);
        }
        // Snare
        if (TRACKS[2].pat[s]) {
            const o = ac.createOscillator(), g = ac.createGain();
            o.type = 'triangle'; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(90, now + 0.08);
            g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
            o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.11);
        }
        // Hi-Hat
        if (TRACKS[1].pat[s]) {
            const o = ac.createOscillator(), g = ac.createGain();
            o.type = 'square'; o.frequency.setValueAtTime(4200, now);
            g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
            o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.04);
        }
        // Cyber Synth Lead
        if (TRACKS[0].pat[s]) {
            const o = ac.createOscillator(), g = ac.createGain();
            o.type = 'sawtooth'; o.frequency.setValueAtTime(MELODY[s % MELODY.length], now);
            g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.19);
        }
    }
    function stop() {
        playing = false;
        if (timer) { clearInterval(timer); timer = null; }
        wrap.querySelector('.bl-play').textContent = '▶ PLAY';
        paintPads(-1);
    }
    function start() {
        stop(); playing = true; step = 0;
        wrap.querySelector('.bl-play').textContent = '■ STOP';
        const ms = Math.round((60 / bpm / 2) * 1000);
        const tick = () => { paintPads(step); trigStep(step); step = (step + 1) % STEPS; };
        tick();
        timer = setInterval(tick, ms);
    }
    wrap.querySelector('.bl-play').onclick = () => { if (playing) stop(); else start(); };
    wrap.querySelector('.bl-sl').oninput = (e) => {
        bpm = Number(e.target.value); wrap.querySelector('.bl-bpm').textContent = bpm;
        if (playing) start();
    };
    wrap.querySelector('.bl-p1').onclick = () => {
        TRACKS[0].pat = [1,0,1,0,0,1,0,1]; TRACKS[1].pat = [1,1,1,1,1,1,1,1];
        TRACKS[2].pat = [0,0,1,0,0,0,1,0]; TRACKS[3].pat = [1,0,0,1,1,0,0,0];
        paintPads(playing ? step : -1);
    };
    wrap.querySelector('.bl-p2').onclick = () => {
        TRACKS[0].pat = [1,1,0,1,1,0,1,0]; TRACKS[1].pat = [1,0,1,0,1,0,1,1];
        TRACKS[2].pat = [0,0,1,0,0,1,0,1]; TRACKS[3].pat = [1,0,1,0,1,0,0,0];
        paintPads(playing ? step : -1);
    };
    wrap.querySelector('.bl-clr').onclick = () => { TRACKS.forEach(t => t.pat.fill(0)); paintPads(-1); };
    paintPads(-1);

    return WM.open({
        key: 'synth', title: 'Beat Lab Sequencer', icon: ICON.synth, el: wrap, w: 500, h: 320,
        onClose: () => { stop(); if (ac) { try { ac.close(); } catch (e) {} ac = null; } }
    });
}

/* ---------------- 5. PACKET SNIFFER (Simulated Firewall & Packet Inspector) ---------------- */
function openPacketSniffer() {
    const RULES = {
        telnet: { label: 'Block Telnet (:23)', on: true },
        ssh:    { label: 'Rate-Limit SSH (:22)', on: true },
        phish:  { label: 'Drop Phishing DNS', on: false },
        scan:   { label: 'Block Port Scans', on: false }
    };
    const TEMPLATES = [
        { proto: 'TLS 1.3', src: '10.0.4.12', dst: 'cybercritters.net:443', rule: null, info: 'Encrypted HTTPS GET /articles.json', threat: false },
        { proto: 'DNS',     src: '10.0.4.18', dst: '1.1.1.1:53',            rule: null, info: 'Query A cybercritters-shop.fourthwall.com', threat: false },
        { proto: 'TELNET',  src: '198.51.100.44', dst: '10.0.4.1:23',       rule: 'telnet', info: 'Cleartext admin login attempt (root/1234)', threat: true },
        { proto: 'SSH',     src: '203.0.113.77',  dst: '10.0.4.1:22',       rule: 'ssh', info: 'Rapid brute-force auth spray (42 tries/s)', threat: true },
        { proto: 'DNS',     src: '10.0.4.22', dst: 'paypa1-verify.xyz:53',  rule: 'phish', info: 'Suspicious lookalike phishing beacon lookup', threat: true },
        { proto: 'TCP SYN', src: '192.0.2.91', dst: '10.0.4.1:1-65535',     rule: 'scan', info: 'Sequential SYN stealth port scan detected', threat: true }
    ];
    let log = [], seq = 1, paused = false, blockedCount = 0, allowedCount = 0;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;font-family:monospace;color:#dbeafe;height:100%;box-sizing:border-box;">' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;">' +
          '<span style="font-size:11px;color:#00f3ff;font-weight:bold;">📡 SIMULATED FIREWALL SANDBOX</span>' +
          '<div style="display:flex;gap:6px;align-items:center;">' +
            '<span class="ps-stat" style="font-size:10px;color:#39ff14;">ALLOW: 0 | DROP: 0</span>' +
            '<button class="pc-b ps-pause">⏸ Pause</button>' +
          '</div>' +
        '</div>' +
        '<div class="ps-rules" style="display:flex;flex-wrap:wrap;gap:5px;"></div>' +
        '<div class="ps-list" style="flex:1;overflow-y:auto;background:#050a14;border:1px solid #1e3a5f;border-radius:4px;padding:4px;font-size:10px;"></div>' +
        '<div class="ps-detail" style="background:#0a1222;border:1px solid #00f3ff;border-radius:4px;padding:6px 8px;font-size:10px;color:#a5f3fc;min-height:42px;">Click any packet above to inspect headers &amp; toggle firewall rules to drop threats. (100% simulated educational data.)</div>' +
    '</div>');

    const rulesEl = wrap.querySelector('.ps-rules');
    const listEl = wrap.querySelector('.ps-list');
    const detEl = wrap.querySelector('.ps-detail');
    const statEl = wrap.querySelector('.ps-stat');

    function renderRules() {
        rulesEl.textContent = '';
        Object.keys(RULES).forEach((k) => {
            const r = RULES[k];
            const b = document.createElement('button');
            b.className = 'pc-b';
            b.style.cssText = 'font-size:10px;border-color:' + (r.on ? '#39ff14' : '#475569') + ';color:' + (r.on ? '#39ff14' : '#94a3b8') + ';';
            b.textContent = (r.on ? '🛡️ ' : '○ ') + r.label;
            b.onclick = () => { r.on = !r.on; Snd.ui('click'); renderRules(); };
            rulesEl.appendChild(b);
        });
    }
    function pushPacket() {
        if (paused) return;
        const tpl = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
        const dropped = !!(tpl.rule && RULES[tpl.rule] && RULES[tpl.rule].on);
        if (dropped) blockedCount++; else allowedCount++;
        const pkt = { id: seq++, ...tpl, dropped, ts: new Date().toLocaleTimeString([], { hour12: false }) };
        log.unshift(pkt);
        if (log.length > 26) log.pop();
        statEl.textContent = 'ALLOW: ' + allowedCount + ' | DROP: ' + blockedCount;
        listEl.textContent = '';
        log.forEach((p) => {
            const row = document.createElement('div');
            const col = p.dropped ? '#ff5da2' : (p.threat ? '#fbbf24' : '#39ff14');
            row.style.cssText = 'padding:3px 5px;border-bottom:1px solid #0f172a;cursor:pointer;display:flex;gap:8px;color:' + col + ';';
            row.textContent = '#' + String(p.id).padStart(3, '0') + ' [' + (p.dropped ? 'DROP ' : 'ALLOW') + '] ' + p.proto.padEnd(7) + ' ' + p.src + ' → ' + p.dst;
            row.onclick = () => {
                detEl.textContent = 'PKT #' + p.id + ' (' + p.ts + ') • ' + p.proto + ' • ' + p.src + ' → ' + p.dst +
                    '  |  ACTION: ' + (p.dropped ? 'DROPPED BY FIREWALL' : (p.threat ? 'ALLOWED (ENABLE RULE TO BLOCK!)' : 'SAFE TRAFFIC')) +
                    '  |  PAYLOAD: ' + p.info;
                Snd.ui('click');
            };
            listEl.appendChild(row);
        });
    }
    wrap.querySelector('.ps-pause').onclick = (e) => {
        paused = !paused;
        e.target.textContent = paused ? '▶ Resume' : '⏸ Pause';
        Snd.ui('click');
    };
    renderRules();
    for (let i = 0; i < 6; i++) pushPacket();
    const timer = setInterval(pushPacket, 1100);
    return WM.open({
        key: 'sniffer', title: 'Packet Sniffer Sandbox', icon: ICON.sniffer, el: wrap, w: 540, h: 380,
        onClose: () => clearInterval(timer)
    });
}

/* ---------------- 6. CRITTER TERMINAL (Interactive Cyber Shell) ---------------- */
function openTerminal() {
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;height:100%;padding:8px;box-sizing:border-box;font-family:monospace;gap:6px;">' +
        '<div class="tm-out" style="flex:1;overflow-y:auto;background:#040812;border:1px solid #00f3ff;border-radius:4px;padding:8px;font-size:12px;line-height:1.45;color:#39ff14;white-space:pre-wrap;"></div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
          '<span style="color:#00f3ff;font-size:12px;font-weight:bold;">critter@os:~$</span>' +
          '<input class="pc-in tm-in" type="text" placeholder="Type help, neofetch, ping, scan, ls, pet..." style="flex:1;font-family:monospace;font-size:12px;">' +
          '<button class="pc-b tm-run">RUN</button>' +
        '</div>' +
    '</div>');

    const out = wrap.querySelector('.tm-out');
    const inp = wrap.querySelector('.tm-in');
    const hist = []; let hi = -1;

    function print(txt, col) {
        const d = document.createElement('div');
        if (col) d.style.color = col;
        d.textContent = txt;
        out.appendChild(d);
        out.scrollTop = out.scrollHeight;
    }

    print('CritterOS CyberShell v3.0 — Type "help" for available commands.', '#00f3ff');

    function exec(raw) {
        const line = raw.trim();
        if (!line) return;
        hist.unshift(line); hi = -1;
        print('critter@os:~$ ' + line, '#7dd3fc');
        const parts = line.split(/\s+/);
        const cmd = parts[0].toLowerCase();
        const arg = parts.slice(1).join(' ');

        if (cmd === 'help') {
            print('Commands:\n  neofetch  — CyberCritters system info + ASCII paw\n  ls        — list virtual desktop files\n  ping <h>  — simulated latency ping\n  scan      — simulated local port check\n  pet       — send a high-five to your 3D critter\n  whoami    — show current operator\n  date      — current system clock\n  fortune   — cyber safety tip of the day\n  clear     — clear terminal screen', '#e2e8f0');
        } else if (cmd === 'neofetch') {
            print(
                '   /\\   /\\      operator@CritterOS\n' +
                '  (  o.o  )     -------------------\n' +
                '   >  ^  <      OS: CritterOS 3.0 Cyber Edition\n' +
                '  /| PAW |\\     Kernel: SecurePaw-64\n' +
                '   |_   _|      Apps: 14 Built-in Cyber Labs\n' +
                '                Shop: cybercritters-shop.fourthwall.com', '#00f3ff');
        } else if (cmd === 'ls') {
            const names = VFS.children('desktop').map(n => (n.kind === 'folder' ? '[DIR] ' : '      ') + n.name);
            print(names.join('\n') || '(empty)', '#a5f3fc');
        } else if (cmd === 'ping') {
            const host = arg || 'cybercritters.net';
            const ms = () => (8 + Math.random() * 11).toFixed(1);
            print('PING ' + host + ' (10.0.4.42): 56 data bytes\n64 bytes: icmp_seq=1 ttl=64 time=' + ms() + ' ms\n64 bytes: icmp_seq=2 ttl=64 time=' + ms() + ' ms\n64 bytes: icmp_seq=3 ttl=64 time=' + ms() + ' ms\n--- 0% packet loss (simulated) ---', '#39ff14');
        } else if (cmd === 'scan') {
            print('Simulated Self-Check on 127.0.0.1:\n  443/tcp  OPEN   HTTPS (TLS 1.3)\n   22/tcp  FILTERED  SSH Rate-Limited\n   23/tcp  CLOSED Telnet Blocked by PawGuard\nStatus: ALL PAWS SECURE!', '#facc15');
        } else if (cmd === 'pet') {
            if (window.interactCritter) window.interactCritter('pet');
            print('🐾 Sent a glowing cyber high-five to your critter in the dome!', '#ff4fd8');
        } else if (cmd === 'whoami') {
            print('Cyber Defender (Locally Owned & Operated Crew)', '#39ff14');
        } else if (cmd === 'date') {
            print(new Date().toString(), '#e2e8f0');
        } else if (cmd === 'fortune') {
            const tips = [
                'Use a unique passphrase + MFA on every account that matters.',
                'Updates patch real vulnerabilities — rebooting beats getting breached!',
                'Never plug unknown USB drives into your daily machine.',
                'Backups follow 3-2-1: 3 copies, 2 media types, 1 offline!'
            ];
            print('💡 TIP: ' + tips[Math.floor(Math.random() * tips.length)], '#facc15');
        } else if (cmd === 'clear') {
            out.textContent = '';
        } else {
            print('Command not found: ' + cmd + ' (type "help")', '#ff5da2');
        }
        Snd.ui('click');
    }

    wrap.querySelector('.tm-run').onclick = () => { exec(inp.value); inp.value = ''; inp.focus(); };
    inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { exec(inp.value); inp.value = ''; }
        else if (e.key === 'ArrowUp' && hist.length) { hi = Math.min(hist.length - 1, hi + 1); inp.value = hist[hi]; e.preventDefault(); }
        else if (e.key === 'ArrowDown') { hi = Math.max(-1, hi - 1); inp.value = hi >= 0 ? hist[hi] : ''; e.preventDefault(); }
    });
    setTimeout(() => inp.focus(), 40);
    return WM.open({ key: 'terminal', title: 'Critter Terminal', icon: ICON.terminal, el: wrap, w: 520, h: 360 });
}

/* ---------------- 7. LOGIC GATE LAB (Interactive Digital Circuit Sandbox) ---------------- */
function openLogicLab() {
    const CHALLENGES = [
        { desc: 'Make OUT = 1 only when BOTH A and B are 1 (Hint: AND gate)', check: (a, b, g, y) => g === 'AND' && a === 1 && b === 1 && y === 1 },
        { desc: 'Make OUT = 1 when A and B are DIFFERENT (Hint: XOR gate)', check: (a, b, g, y) => g === 'XOR' && a !== b && y === 1 },
        { desc: 'Make OUT = 0 using a NAND gate (Set both inputs ON)', check: (a, b, g, y) => g === 'NAND' && a === 1 && b === 1 && y === 0 },
        { desc: 'Make OUT = 1 using a NOR gate (Set both inputs OFF)', check: (a, b, g, y) => g === 'NOR' && a === 0 && b === 0 && y === 1 }
    ];
    let A = 1, B = 0, gate = 'XOR', chIdx = 0, solved = 0;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;height:100%;box-sizing:border-box;font-family:monospace;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
          '<span style="font-size:11px;color:#00f3ff;font-weight:bold;">🔌 DIGITAL LOGIC GATE SANDBOX</span>' +
          '<span class="lg-score" style="font-size:11px;color:#39ff14;">SOLVED: 0/4</span>' +
        '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          '<button class="pc-b lg-a" style="border-color:#39ff14;color:#39ff14;">INPUT A: 1</button>' +
          '<button class="pc-b lg-b">INPUT B: 0</button>' +
          '<span style="width:8px;"></span>' +
          '<button class="pc-b" data-g="AND">AND</button>' +
          '<button class="pc-b" data-g="OR">OR</button>' +
          '<button class="pc-b" data-g="XOR" style="border-color:#00f3ff;">XOR</button>' +
          '<button class="pc-b" data-g="NAND">NAND</button>' +
          '<button class="pc-b" data-g="NOR">NOR</button>' +
        '</div>' +
        '<canvas width="450" height="170" style="width:100%;background:#050a14;border:1px solid #00f3ff;border-radius:4px;"></canvas>' +
        '<div class="lg-ch" style="background:#0c162b;border:1px solid #facc15;border-radius:4px;padding:7px 9px;font-size:11px;color:#fde047;"></div>' +
    '</div>');

    const cv = wrap.querySelector('canvas'), x = cv.getContext('2d');
    const aBtn = wrap.querySelector('.lg-a'), bBtn = wrap.querySelector('.lg-b');
    const chEl = wrap.querySelector('.lg-ch'), scEl = wrap.querySelector('.lg-score');

    function evalGate(g, a, b) {
        if (g === 'AND')  return (a & b);
        if (g === 'OR')   return (a | b);
        if (g === 'XOR')  return (a ^ b);
        if (g === 'NAND') return (a & b) ? 0 : 1;
        return (a | b) ? 0 : 1;
    }
    function render() {
        const Y = evalGate(gate, A, B);
        aBtn.textContent = 'INPUT A: ' + A;
        aBtn.style.borderColor = A ? '#39ff14' : '#334155'; aBtn.style.color = A ? '#39ff14' : '#94a3b8';
        bBtn.textContent = 'INPUT B: ' + B;
        bBtn.style.borderColor = B ? '#39ff14' : '#334155'; bBtn.style.color = B ? '#39ff14' : '#94a3b8';

        x.fillStyle = '#050a14'; x.fillRect(0, 0, cv.width, cv.height);
        // Wires
        const wire = (x1, y1, x2, y2, hi) => {
            x.strokeStyle = hi ? '#39ff14' : '#334155';
            x.lineWidth = hi ? 4 : 2.5;
            x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
        };
        wire(64, 52, 175, 68, A);
        wire(64, 118, 175, 102, B);
        wire(275, 85, 376, 85, Y);

        // Input nodes
        [[50, 52, 'A', A], [50, 118, 'B', B]].forEach(([nx, ny, lbl, val]) => {
            x.fillStyle = val ? '#14532d' : '#1e293b';
            x.beginPath(); x.arc(nx, ny, 20, 0, Math.PI * 2); x.fill();
            x.strokeStyle = val ? '#39ff14' : '#64748b'; x.lineWidth = 2.5; x.stroke();
            x.fillStyle = '#fff'; x.font = 'bold 13px monospace'; x.textAlign = 'center';
            x.fillText(lbl + '=' + val, nx, ny + 5);
        });
        // Gate Chip Box
        x.fillStyle = '#0f1c36'; x.fillRect(175, 48, 100, 74);
        x.strokeStyle = '#00f3ff'; x.lineWidth = 2.5; x.strokeRect(175, 48, 100, 74);
        x.fillStyle = '#00f3ff'; x.font = 'bold 18px monospace'; x.textAlign = 'center';
        x.fillText(gate, 225, 91);
        // Output LED
        x.fillStyle = Y ? '#39ff14' : '#1e293b';
        x.beginPath(); x.arc(396, 85, 22, 0, Math.PI * 2); x.fill();
        x.strokeStyle = Y ? '#bbf7d0' : '#475569'; x.lineWidth = 3; x.stroke();
        x.fillStyle = Y ? '#052e16' : '#94a3b8'; x.font = 'bold 14px monospace';
        x.fillText(Y ? 'ON 1' : 'OFF 0', 396, 90);

        // Check active puzzle
        const cur = CHALLENGES[chIdx];
        if (cur && cur.check(A, B, gate, Y)) {
            solved = Math.min(CHALLENGES.length, solved + 1);
            chIdx = (chIdx + 1) % CHALLENGES.length;
            Snd.ui('save');
            PC.toast('⚡ Logic challenge solved!');
        }
        scEl.textContent = 'SOLVED: ' + solved + '/' + CHALLENGES.length;
        chEl.textContent = 'CHALLENGE ' + (chIdx + 1) + ': ' + CHALLENGES[chIdx].desc;
    }

    aBtn.onclick = () => { A = A ? 0 : 1; Snd.ui('click'); render(); };
    bBtn.onclick = () => { B = B ? 0 : 1; Snd.ui('click'); render(); };
    wrap.querySelectorAll('[data-g]').forEach((b) => {
        b.onclick = () => {
            gate = b.dataset.g; Snd.ui('click');
            wrap.querySelectorAll('[data-g]').forEach(el2 => el2.style.borderColor = '');
            b.style.borderColor = '#00f3ff';
            render();
        };
    });
    render();
    return WM.open({ key: 'logic', title: 'Logic Gate Lab', icon: ICON.logic, el: wrap, w: 495, h: 350 });
}

/* ---------------- 8. SUBNET & BINARY LAB (IPv4 CIDR + Base Converter) ---------------- */
function openNetCalc() {
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:9px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="font-size:11px;color:#00f3ff;font-weight:bold;">🧮 IPv4 SUBNET &amp; CIDR CALCULATOR</div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
          '<input class="pc-in nc-ip" value="192.168.42.15" style="flex:1;font-family:monospace;">' +
          '<span style="color:#00f3ff;">/</span>' +
          '<input class="pc-in nc-cidr" type="number" min="8" max="30" value="24" style="width:54px;font-family:monospace;">' +
        '</div>' +
        '<pre class="nc-out" style="margin:0;padding:8px;background:#050a14;border:1px solid #00f3ff;border-radius:4px;font-size:11px;color:#39ff14;line-height:1.45;"></pre>' +
        '<div style="font-size:11px;color:#ff4fd8;font-weight:bold;margin-top:2px;">⚡ LIVE NUMBER &amp; BINARY CONVERTER</div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
          '<span style="font-size:11px;">DEC:</span><input class="pc-in nc-dec" type="number" min="0" max="65535" value="255" style="width:90px;font-family:monospace;">' +
          '<span class="nc-conv" style="font-size:11px;color:#a5f3fc;flex:1;"></span>' +
        '</div>' +
    '</div>');

    const ipIn = wrap.querySelector('.nc-ip'), cidrIn = wrap.querySelector('.nc-cidr'), out = wrap.querySelector('.nc-out');
    const decIn = wrap.querySelector('.nc-dec'), convEl = wrap.querySelector('.nc-conv');

    const toIp = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    function calcNet() {
        const octs = (ipIn.value || '').trim().split('.').map(Number);
        const cidr = Math.max(8, Math.min(30, Number(cidrIn.value) || 24));
        if (octs.length !== 4 || octs.some(o => isNaN(o) || o < 0 || o > 255)) {
            out.textContent = 'Enter a valid IPv4 address (e.g., 10.0.4.12 / 24)';
            return;
        }
        const ip = ((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0;
        const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
        const net = (ip & mask) >>> 0;
        const bcast = (net | (~mask >>> 0)) >>> 0;
        const hosts = Math.max(0, (bcast - net) - 1);
        out.textContent =
            'Subnet Mask : ' + toIp(mask) + '\n' +
            'Network ID  : ' + toIp(net) + '/' + cidr + '\n' +
            'First Host  : ' + toIp(net + 1) + '\n' +
            'Last Host   : ' + toIp(bcast - 1) + '\n' +
            'Broadcast   : ' + toIp(bcast) + '\n' +
            'Usable Hosts: ' + hosts.toLocaleString() + '\n' +
            'Binary IP   : ' + octs.map(o => o.toString(2).padStart(8, '0')).join('.');
    }
    function calcConv() {
        const v = Math.max(0, Math.min(65535, Math.floor(Number(decIn.value) || 0)));
        const ch = (v >= 32 && v <= 126) ? ('  ASCII: "' + String.fromCharCode(v) + '"') : '';
        convEl.textContent = 'HEX: 0x' + v.toString(16).toUpperCase().padStart(2, '0') + '  BIN: ' + v.toString(2).padStart(8, '0') + ch;
    }
    ipIn.oninput = calcNet; cidrIn.oninput = calcNet; decIn.oninput = calcConv;
    calcNet(); calcConv();
    return WM.open({ key: 'netcalc', title: 'Subnet & Binary Lab', icon: ICON.netcalc, el: wrap, w: 470, h: 330 });
}

/* ---------------- 9. CYBER SNAKE (Neon Arcade Mini-Game Inside CritterOS) ---------------- */
function openSnake() {
    const COLS = 20, ROWS = 14, CELL = 18;
    const BEST_KEY = 'critteros_snake_best';
    let best = Number(localStorage.getItem(BEST_KEY) || 0);
    let snake = [{ x: 10, y: 7 }, { x: 9, y: 7 }, { x: 8, y: 7 }];
    let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
    let food = { x: 15, y: 7 }, score = 0, alive = true, timer = null;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;height:100%;box-sizing:border-box;font-family:monospace;align-items:center;">' +
        '<div style="width:100%;display:flex;justify-content:space-between;align-items:center;font-size:11px;">' +
          '<span class="sn-sc" style="color:#39ff14;font-weight:bold;">SCORE: 0  |  BEST: ' + best + '</span>' +
          '<button class="pc-b sn-rst">↻ Restart</button>' +
        '</div>' +
        '<canvas width="360" height="252" style="width:100%;max-width:360px;height:auto;background:#050a14;border:2px solid #00f3ff;border-radius:4px;touch-action:none;"></canvas>' +
        '<div class="pc-snake-pad" style="display:grid;grid-template-columns:repeat(3,auto);gap:6px;align-items:center;justify-items:center;margin-top:4px;">' +
          '<div></div><button class="pc-b" data-d="U" style="min-width:46px;min-height:40px;font-size:15px;touch-action:none;">▲</button><div></div>' +
          '<button class="pc-b" data-d="L" style="min-width:46px;min-height:40px;font-size:15px;touch-action:none;">◀</button>' +
          '<button class="pc-b" data-d="D" style="min-width:46px;min-height:40px;font-size:15px;touch-action:none;">▼</button>' +
          '<button class="pc-b" data-d="R" style="min-width:46px;min-height:40px;font-size:15px;touch-action:none;">▶</button>' +
        '</div>' +
        '<div style="font-size:10px;color:#94a3b8;">Swipe canvas, tap D-Pad, or use Arrows / WASD</div>' +
    '</div>');

    const cv = wrap.querySelector('canvas'), x = cv.getContext('2d'), scEl = wrap.querySelector('.sn-sc');

    function placeFood() {
        for (let tries = 0; tries < 50; tries++) {
            const fx = Math.floor(Math.random() * COLS), fy = Math.floor(Math.random() * ROWS);
            if (!snake.some(s => s.x === fx && s.y === fy)) { food = { x: fx, y: fy }; return; }
        }
    }
    function reset() {
        snake = [{ x: 10, y: 7 }, { x: 9, y: 7 }, { x: 8, y: 7 }];
        dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
        score = 0; alive = true; placeFood(); draw();
        scEl.textContent = 'SCORE: 0  |  BEST: ' + best;
    }
    function draw() {
        x.fillStyle = '#050a14'; x.fillRect(0, 0, cv.width, cv.height);
        x.strokeStyle = 'rgba(0,243,255,0.08)'; x.lineWidth = 1;
        for (let c = 0; c <= COLS; c++) { x.beginPath(); x.moveTo(c * CELL, 0); x.lineTo(c * CELL, cv.height); x.stroke(); }
        for (let r = 0; r <= ROWS; r++) { x.beginPath(); x.moveTo(0, r * CELL); x.lineTo(cv.width, r * CELL); x.stroke(); }
        // Neon Cyber-Apple
        x.fillStyle = '#ff00a0';
        x.beginPath(); x.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.38, 0, Math.PI * 2); x.fill();
        // Snake body
        snake.forEach((s, i) => {
            x.fillStyle = i === 0 ? '#00f3ff' : '#39ff14';
            x.fillRect(s.x * CELL + 2, s.y * CELL + 2, CELL - 4, CELL - 4);
        });
        if (!alive) {
            x.fillStyle = 'rgba(5,10,20,0.78)'; x.fillRect(0, 0, cv.width, cv.height);
            x.fillStyle = '#ff4fd8'; x.font = 'bold 20px monospace'; x.textAlign = 'center';
            x.fillText('GAME OVER — SCORE ' + score, cv.width / 2, cv.height / 2);
            x.fillStyle = '#a5f3fc'; x.font = '12px monospace';
            x.fillText('Click Restart to play again!', cv.width / 2, cv.height / 2 + 24);
        }
    }
    function step() {
        if (!alive) return;
        dir = nextDir;
        const head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
        if (snake.some(s => s.x === head.x && s.y === head.y)) {
            alive = false; Snd.ui('error'); draw(); return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
            score += 10;
            if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {} }
            scEl.textContent = 'SCORE: ' + score + '  |  BEST: ' + best;
            Snd.ui('save'); placeFood();
        } else {
            snake.pop();
        }
        draw();
    }
    function setDir(nx, ny) { if (nx !== -dir.x || ny !== -dir.y) nextDir = { x: nx, y: ny }; }
    const onKey = (e) => {
        if (!wrap.isConnected) return;
        if (e.key === 'ArrowUp' || e.key === 'w') { setDir(0, -1); e.preventDefault(); }
        else if (e.key === 'ArrowDown' || e.key === 's') { setDir(0, 1); e.preventDefault(); }
        else if (e.key === 'ArrowLeft' || e.key === 'a') { setDir(-1, 0); e.preventDefault(); }
        else if (e.key === 'ArrowRight' || e.key === 'd') { setDir(1, 0); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    wrap.querySelector('.sn-rst').onclick = () => { reset(); Snd.ui('click'); };
    const bindDir = (sel, dx, dy) => {
        const b = wrap.querySelector(sel);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); setDir(dx, dy); });
    };
    bindDir('[data-d="U"]', 0, -1);
    bindDir('[data-d="D"]', 0, 1);
    bindDir('[data-d="L"]', -1, 0);
    bindDir('[data-d="R"]', 1, 0);
    // Mobile touch swipe directly on the Snake canvas!
    let swX = 0, swY = 0;
    cv.addEventListener('touchstart', (e) => {
        if (!e.touches.length) return;
        swX = e.touches[0].clientX; swY = e.touches[0].clientY;
    }, { passive: true });
    cv.addEventListener('touchend', (e) => {
        if (!e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - swX;
        const dy = e.changedTouches[0].clientY - swY;
        if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
        else setDir(0, dy > 0 ? 1 : -1);
    }, { passive: true });

    draw();
    timer = setInterval(step, 130);
    return WM.open({
        key: 'snake', title: 'Cyber Snake', icon: ICON.snake, el: wrap, w: 404, h: 365,
        onClose: () => { clearInterval(timer); window.removeEventListener('keydown', onKey); }
    });
}

/* ---------------- 10. PHISH DETECTOR (Interactive Phishing Email Trainer) ---------------- */
function openPhishLab() {
    const CASES = [
        {
            from: 'security@paypa1-account-verify.xyz',
            subj: 'URGENT: Your account will be SUSPENDED in 2 hours!',
            body: 'Dear Valued Customer, unusual sign-in detected. Click below immediately to verify your SSN and password or lose access permanently.',
            link: 'http://paypa1-account-verify.xyz/login?reset=1',
            phish: true,
            why: 'PHISHING! Lookalike domain ("paypa1" with a 1 + ".xyz"), unencrypted HTTP link, artificial 2-hour panic, and asks for SSN + password.'
        },
        {
            from: 'updates@cybercritters.net',
            subj: 'Monthly Community Patch Digest — No Action Needed',
            body: 'Hi neighbors! Here is our plain-text summary of this month’s browser and router updates. You can always read the full guide by typing cybercritters.net directly in your browser.',
            link: 'https://cybercritters.net',
            phish: false,
            why: 'LEGITIMATE! Matches the real domain over HTTPS, creates zero panic, requests no credentials, and encourages navigating directly.'
        },
        {
            from: 'ceo-urgent-desk@gmail.com',
            subj: 'Quick favor — need 5 gift cards right now',
            body: 'I am stuck in a client meeting and cannot call. Please buy five $100 gift cards and email me the redemption codes ASAP. Keep this confidential!',
            link: '(no link — reply with gift card codes)',
            phish: true,
            why: 'PHISHING (Business Email Compromise)! Free @gmail.com address impersonating leadership, insists on secrecy, and demands untraceable gift cards.'
        },
        {
            from: 'no-reply@github.com',
            subj: '[GitHub] A new SSH key was added to your account',
            body: 'A new public SSH key was added to your account from Chrome on Windows. If you did not add this key, review your SSH settings in GitHub directly.',
            link: 'https://github.com/settings/keys',
            phish: false,
            why: 'LEGITIMATE! Genuine HTTPS github.com domain, standard security notification, and points to the real /settings/keys page.'
        },
        {
            from: 'delivery@usps-parcel-fee-track.info',
            subj: 'Package #9400 held — $2.95 redelivery fee required',
            body: 'Your address was incomplete. Pay $2.95 by midnight with your debit card to release your parcel.',
            link: 'https://usps.com.parcel-fee-track.info/pay',
            phish: true,
            why: 'PHISHING! Classic subdomain spoof — "usps.com" is only a subdomain of the real host "parcel-fee-track.info"!'
        },
        {
            from: 'it-helpdesk@company-portal-sso.net',
            subj: 'Mandatory Password Sync Required Today',
            body: 'Our mail server upgraded. Open the attached HTML file LoginForm.html to keep your inbox active.',
            link: 'Attachment: LoginForm.html (14 KB)',
            phish: true,
            why: 'PHISHING! Legitimate IT never asks you to type your password into a downloaded .html attachment.'
        }
    ];
    let idx = 0, score = 0, answered = false;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<span style="font-size:11px;color:#00f3ff;font-weight:bold;">🎣 PHISH DETECTOR // SPOT THE SCAM</span>' +
          '<span class="ph-sc" style="font-size:11px;color:#39ff14;">CASE 1/6  |  SCORE: 0</span>' +
        '</div>' +
        '<div style="background:#050a14;border:1px solid #1e3a5f;border-radius:4px;padding:9px;font-size:11px;line-height:1.45;">' +
          '<div><span style="color:#94a3b8;">FROM:</span> <b class="ph-from" style="color:#fde047;"></b></div>' +
          '<div><span style="color:#94a3b8;">SUBJ:</span> <b class="ph-subj" style="color:#ffffff;"></b></div>' +
          '<div class="ph-body" style="margin:7px 0;color:#cbd5e1;border-top:1px solid #1e293b;padding-top:6px;"></div>' +
          '<div style="background:#0b1326;border:1px dashed #334155;padding:4px 6px;border-radius:3px;font-size:10px;color:#38bdf8;">LINK PREVIEW: <span class="ph-link"></span></div>' +
        '</div>' +
        '<div style="display:flex;gap:7px;flex-wrap:wrap;">' +
          '<button class="pc-b ph-ok" style="border-color:#39ff14;color:#39ff14;flex:1;">✅ LEGITIMATE</button>' +
          '<button class="pc-b ph-bad" style="border-color:#ff4fd8;color:#ff4fd8;flex:1;">🚨 PHISHING</button>' +
          '<button class="pc-b ph-next" style="display:none;border-color:#00f3ff;color:#00f3ff;">NEXT CASE ▶</button>' +
        '</div>' +
        '<div class="ph-fb" style="background:#0a1222;border:1px solid #334155;border-radius:4px;padding:7px 9px;font-size:11px;color:#a5f3fc;min-height:46px;">Inspect sender, urgency, and link preview, then make your call!</div>' +
    '</div>');

    const scEl = wrap.querySelector('.ph-sc'), fromEl = wrap.querySelector('.ph-from');
    const subjEl = wrap.querySelector('.ph-subj'), bodyEl = wrap.querySelector('.ph-body');
    const linkEl = wrap.querySelector('.ph-link'), fbEl = wrap.querySelector('.ph-fb');
    const nextBtn = wrap.querySelector('.ph-next');

    function show() {
        const c = CASES[idx]; answered = false;
        scEl.textContent = 'CASE ' + (idx + 1) + '/' + CASES.length + '  |  SCORE: ' + score;
        fromEl.textContent = c.from; subjEl.textContent = c.subj;
        bodyEl.textContent = c.body; linkEl.textContent = c.link;
        fbEl.textContent = 'Inspect sender, urgency, and link preview, then make your call!';
        fbEl.style.borderColor = '#334155'; fbEl.style.color = '#a5f3fc';
        nextBtn.style.display = 'none';
    }
    function judge(guessPhish) {
        if (answered) return;
        answered = true;
        const c = CASES[idx], right = (guessPhish === c.phish);
        if (right) { score++; Snd.ui('save'); } else { Snd.ui('error'); }
        scEl.textContent = 'CASE ' + (idx + 1) + '/' + CASES.length + '  |  SCORE: ' + score;
        fbEl.textContent = (right ? '✓ CORRECT! ' : '✗ MISSED! ') + c.why;
        fbEl.style.borderColor = right ? '#39ff14' : '#ef4444';
        fbEl.style.color = right ? '#bbf7d0' : '#fecaca';
        nextBtn.style.display = '';
        nextBtn.textContent = idx + 1 < CASES.length ? 'NEXT CASE ▶' : '↻ PLAY AGAIN';
    }
    wrap.querySelector('.ph-ok').onclick = () => judge(false);
    wrap.querySelector('.ph-bad').onclick = () => judge(true);
    nextBtn.onclick = () => {
        if (idx + 1 < CASES.length) { idx++; } else { idx = 0; score = 0; }
        Snd.ui('click'); show();
    };
    show();
    return WM.open({ key: 'phish', title: 'Phish Detector Trainer', icon: ICON.phish, el: wrap, w: 520, h: 375 });
}

/* ---------------- 11. PORT & PROTOCOL GUIDE + QUIZ ---------------- */
function openPortGuide() {
    const PORTS = [
        { p: '21',   proto: 'FTP',        risk: 'HIGH',   desc: 'File Transfer Protocol — cleartext logins! Prefer SFTP (22).' },
        { p: '22',   proto: 'SSH / SFTP', risk: 'SAFE',   desc: 'Encrypted remote shell & secure file transfer. Use key auth!' },
        { p: '23',   proto: 'Telnet',     risk: 'HIGH',   desc: 'Unencrypted remote terminal — sends passwords in plaintext. Disable!' },
        { p: '25',   proto: 'SMTP',       risk: 'MED',    desc: 'Mail server relay. Use TLS / port 587 for authenticated sending.' },
        { p: '53',   proto: 'DNS',        risk: 'MED',    desc: 'Translates domains to IPs. Watch for DNS spoofing; consider DoH/DoT.' },
        { p: '80',   proto: 'HTTP',       risk: 'HIGH',   desc: 'Unencrypted web traffic. Always redirect to HTTPS (443).' },
        { p: '443',  proto: 'HTTPS',      risk: 'SAFE',   desc: 'TLS-encrypted web traffic (padlock). Standard for modern sites.' },
        { p: '445',  proto: 'SMB',        risk: 'HIGH',   desc: 'Windows file sharing — never expose directly to the public internet!' },
        { p: '3306', proto: 'MySQL',      risk: 'MED',    desc: 'Database port — bind to localhost/private VLAN, never public WAN.' },
        { p: '3389', proto: 'RDP',        risk: 'HIGH',   desc: 'Remote Desktop — top brute-force target. Put behind a VPN + MFA.' },
        { p: '5432', proto: 'PostgreSQL', risk: 'MED',    desc: 'PostgreSQL DB — keep restricted to internal app servers.' },
        { p: '8080', proto: 'HTTP-Alt',   risk: 'MED',    desc: 'Common local dev server & proxy port.' }
    ];
    let quizMode = false, qItem = null, qScore = 0;

    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;height:100%;box-sizing:border-box;font-family:monospace;">' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
          '<input class="pc-in pg-q" placeholder="Filter port or protocol (e.g. 443, SSH, RDP)..." style="flex:1;font-family:monospace;font-size:11px;">' +
          '<button class="pc-b pg-mode" style="border-color:#00f3ff;color:#00f3ff;">🎯 Quiz Mode</button>' +
        '</div>' +
        '<div class="pg-list" style="flex:1;overflow-y:auto;background:#050a14;border:1px solid #1e3a5f;border-radius:4px;padding:6px;font-size:11px;"></div>' +
        '<div class="pg-quiz" style="display:none;flex:1;flex-direction:column;gap:10px;background:#050a14;border:1px solid #00f3ff;border-radius:4px;padding:12px;">' +
          '<div class="pg-qhead" style="color:#fde047;font-size:12px;font-weight:bold;"></div>' +
          '<div class="pg-opts" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;"></div>' +
          '<div class="pg-qfb" style="font-size:11px;color:#a5f3fc;"></div>' +
        '</div>' +
    '</div>');

    const qIn = wrap.querySelector('.pg-q'), listEl = wrap.querySelector('.pg-list');
    const quizEl = wrap.querySelector('.pg-quiz'), modeBtn = wrap.querySelector('.pg-mode');
    const qHead = wrap.querySelector('.pg-qhead'), qOpts = wrap.querySelector('.pg-opts'), qFb = wrap.querySelector('.pg-qfb');

    function renderList() {
        const needle = (qIn.value || '').trim().toLowerCase();
        listEl.textContent = '';
        PORTS.filter(x => !needle || x.p.includes(needle) || x.proto.toLowerCase().includes(needle) || x.desc.toLowerCase().includes(needle))
            .forEach(x => {
                const col = x.risk === 'SAFE' ? '#39ff14' : (x.risk === 'MED' ? '#facc15' : '#ff4fd8');
                const row = el('<div style="padding:5px 6px;border-bottom:1px solid #0f172a;display:flex;flex-direction:column;gap:2px;">' +
                    '<div style="display:flex;justify-content:space-between;">' +
                      '<span><b style="color:#00f3ff;">:' + x.p + '</b> — <b style="color:#fff;">' + x.proto + '</b></span>' +
                      '<span style="color:' + col + ';font-size:10px;">[' + x.risk + ']</span>' +
                    '</div>' +
                    '<div style="font-size:10px;color:#94a3b8;">' + x.desc + '</div>' +
                '</div>');
                listEl.appendChild(row);
            });
    }
    function nextQuiz() {
        qItem = PORTS[Math.floor(Math.random() * PORTS.length)];
        const pool = [qItem];
        while (pool.length < 4) {
            const pick = PORTS[Math.floor(Math.random() * PORTS.length)];
            if (!pool.includes(pick)) pool.push(pick);
        }
        pool.sort(() => Math.random() - 0.5);
        qHead.textContent = 'Which port is used by ' + qItem.proto + '?  (Streak: ' + qScore + ')';
        qOpts.textContent = '';
        pool.forEach(o => {
            const b = document.createElement('button');
            b.className = 'pc-b'; b.textContent = 'Port ' + o.p;
            b.onclick = () => {
                if (o.p === qItem.p) { qScore++; Snd.ui('save'); qFb.textContent = '✓ Correct! Port ' + qItem.p + ' = ' + qItem.proto + '. ' + qItem.desc; qFb.style.color = '#39ff14'; }
                else { qScore = 0; Snd.ui('error'); qFb.textContent = '✗ Nope — ' + qItem.proto + ' uses Port ' + qItem.p + '.'; qFb.style.color = '#ff5da2'; }
                setTimeout(nextQuiz, 950);
            };
            qOpts.appendChild(b);
        });
    }
    qIn.oninput = renderList;
    modeBtn.onclick = () => {
        quizMode = !quizMode; Snd.ui('click');
        listEl.style.display = quizMode ? 'none' : '';
        quizEl.style.display = quizMode ? 'flex' : 'none';
        modeBtn.textContent = quizMode ? '📖 Reference' : '🎯 Quiz Mode';
        if (quizMode) { qFb.textContent = 'Pick the matching port number!'; nextQuiz(); }
    };
    renderList();
    return WM.open({ key: 'ports', title: 'Port & Protocol Guide', icon: ICON.ports, el: wrap, w: 500, h: 370 });
}

/* ---------------- 12. CHMOD PERMISSIONS LAB (Linux Security Builder) ---------------- */
function openChmodLab() {
    const perms = { o: [1, 1, 1], g: [1, 0, 1], p: [1, 0, 1] }; // default 755
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:9px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="font-size:11px;color:#00f3ff;font-weight:bold;">🛡️ LINUX FILE PERMISSIONS (CHMOD) BUILDER</div>' +
        '<div class="cm-grid" style="display:grid;grid-template-columns:90px repeat(3,1fr);gap:6px;background:#050a14;border:1px solid #1e3a5f;border-radius:4px;padding:9px;font-size:11px;align-items:center;">' +
          '<span></span><b style="color:#39ff14;text-align:center;">READ (4)</b><b style="color:#facc15;text-align:center;">WRITE (2)</b><b style="color:#ff4fd8;text-align:center;">EXEC (1)</b>' +
        '</div>' +
        '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;background:#071226;border:1px solid #00f3ff;border-radius:4px;padding:8px 10px;">' +
          '<div><div style="font-size:10px;color:#94a3b8;">OCTAL</div><b class="cm-oct" style="font-size:20px;color:#39ff14;">755</b></div>' +
          '<div><div style="font-size:10px;color:#94a3b8;">SYMBOLIC</div><b class="cm-sym" style="font-size:15px;color:#00f3ff;">-rwxr-xr-x</b></div>' +
          '<div><div style="font-size:10px;color:#94a3b8;">COMMAND</div><code class="cm-cmd" style="font-size:12px;color:#fde047;">chmod 755 file</code></div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          '<button class="pc-b" data-pre="600">🔐 SSH Key (600)</button>' +
          '<button class="pc-b" data-pre="644">📄 Web File (644)</button>' +
          '<button class="pc-b" data-pre="755">⚡ Script (755)</button>' +
          '<button class="pc-b" data-pre="777" style="border-color:#ef4444;color:#fca5a5;">⚠️ Risky (777)</button>' +
        '</div>' +
        '<div class="cm-adv" style="font-size:11px;padding:7px 9px;border-radius:4px;background:#0a1222;border:1px solid #334155;"></div>' +
    '</div>');

    const grid = wrap.querySelector('.cm-grid');
    const cbs = {};
    [['o', 'OWNER'], ['g', 'GROUP'], ['p', 'PUBLIC']].forEach(([k, lbl]) => {
        const l = document.createElement('b'); l.textContent = lbl; l.style.color = '#e2e8f0';
        grid.appendChild(l);
        cbs[k] = [];
        for (let i = 0; i < 3; i++) {
            const cell = document.createElement('label');
            cell.style.cssText = 'display:flex;justify-content:center;cursor:pointer;';
            const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!perms[k][i];
            cb.onchange = () => { perms[k][i] = cb.checked ? 1 : 0; Snd.ui('click'); update(); };
            cell.appendChild(cb); grid.appendChild(cell);
            cbs[k].push(cb);
        }
    });

    function update() {
        const d = (a) => a[0] * 4 + a[1] * 2 + a[2];
        const s = (a) => (a[0] ? 'r' : '-') + (a[1] ? 'w' : '-') + (a[2] ? 'x' : '-');
        const oct = '' + d(perms.o) + d(perms.g) + d(perms.p);
        const sym = '-' + s(perms.o) + s(perms.g) + s(perms.p);
        wrap.querySelector('.cm-oct').textContent = oct;
        wrap.querySelector('.cm-sym').textContent = sym;
        wrap.querySelector('.cm-cmd').textContent = 'chmod ' + oct + ' file';
        const adv = wrap.querySelector('.cm-adv');
        if (perms.p[1]) {
            adv.textContent = '🚨 SECURITY WARNING: Public WRITE is enabled! Any user on the system could overwrite or tamper with this file. Never use 777 on production servers.';
            adv.style.borderColor = '#ef4444'; adv.style.color = '#fecaca';
        } else if (oct === '600') {
            adv.textContent = '🔐 LOCKED DOWN (600): Only the owner can read or write — ideal for private SSH keys, API secrets, and config files!';
            adv.style.borderColor = '#39ff14'; adv.style.color = '#bbf7d0';
        } else if (oct === '644') {
            adv.textContent = '✅ STANDARD FILE (644): Owner can edit; everyone else is read-only. Safe default for HTML/CSS/documents.';
            adv.style.borderColor = '#00f3ff'; adv.style.color = '#a5f3fc';
        } else if (oct === '755') {
            adv.textContent = '✅ STANDARD EXECUTABLE (755): Owner can edit & run; group/public can run & read without modifying.';
            adv.style.borderColor = '#00f3ff'; adv.style.color = '#a5f3fc';
        } else {
            adv.textContent = 'Principle of Least Privilege: Grant only the minimum Read/Write/Execute bits required.';
            adv.style.borderColor = '#334155'; adv.style.color = '#cbd5e1';
        }
    }
    wrap.querySelectorAll('[data-pre]').forEach(b => {
        b.onclick = () => {
            const p = b.dataset.pre;
            ['o', 'g', 'p'].forEach((k, ki) => {
                const n = Number(p[ki]);
                perms[k] = [(n & 4) ? 1 : 0, (n & 2) ? 1 : 0, (n & 1) ? 1 : 0];
                perms[k].forEach((v, i) => { cbs[k][i].checked = !!v; });
            });
            Snd.ui('click'); update();
        };
    });
    update();
    return WM.open({ key: 'chmod', title: 'Chmod Permissions Lab', icon: ICON.chmod, el: wrap, w: 480, h: 345 });
}

/* ---------------- 13. URL & TRICK-LINK INSPECTOR ---------------- */
function openUrlLab() {
    const SAMPLES = [
        ['Safe HTTPS',    'https://cybercritters.net/articles?topic=security'],
        ['Subdomain Trap','https://paypal.com.verify-login.xyz/account/reset'],
        ['@ User Trick',  'https://google.com@198.51.100.44/signin'],
        ['Encoded XSS',   'http://shop-demo.example/search?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E']
    ];
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="font-size:11px;color:#00f3ff;font-weight:bold;">🔎 URL ANATOMY &amp; SPOOF INSPECTOR</div>' +
        '<input class="pc-in ul-in" value="https://paypal.com.verify-login.xyz/account/reset" style="width:100%;box-sizing:border-box;font-family:monospace;font-size:11px;">' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;"></div>' +
        '<pre class="ul-out" style="margin:0;padding:8px;background:#050a14;border:1px solid #00f3ff;border-radius:4px;font-size:11px;color:#a5f3fc;white-space:pre-wrap;word-break:break-all;flex:1;overflow-y:auto;"></pre>' +
        '<div class="ul-verdict" style="padding:7px 9px;border-radius:4px;font-size:11px;background:#0a1222;border:1px solid #334155;"></div>' +
    '</div>');

    const inp = wrap.querySelector('.ul-in'), out = wrap.querySelector('.ul-out'), verd = wrap.querySelector('.ul-verdict');
    const bar = wrap.children[2];
    SAMPLES.forEach(([lbl, url]) => {
        const b = document.createElement('button'); b.className = 'pc-b'; b.textContent = lbl;
        b.onclick = () => { inp.value = url; Snd.ui('click'); inspect(); };
        bar.appendChild(b);
    });

    function inspect() {
        const raw = (inp.value || '').trim();
        let u;
        try { u = new URL(raw); } catch (e) {
            out.textContent = 'Enter a full URL starting with http:// or https://';
            verd.textContent = 'Invalid URL syntax.'; verd.style.borderColor = '#64748b'; return;
        }
        const parts = u.hostname.split('.');
        const regDom = parts.length >= 2 ? parts.slice(-2).join('.') : u.hostname;
        const sub = parts.length > 2 ? parts.slice(0, -2).join('.') : '(none)';
        let decodedQ = u.search || '(none)';
        try { decodedQ = decodeURIComponent(decodedQ); } catch (e) {}

        const flags = [];
        if (u.protocol !== 'https:') flags.push('Unencrypted HTTP protocol');
        if (u.username || u.password) flags.push('Contains "@" userinfo trick — browser actually connects to ' + u.hostname + '!');
        if (/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) flags.push('Raw IP address instead of a real domain name');
        if (sub.includes('.com') || sub.includes('paypal') || sub.includes('bank')) flags.push('Suspicious brand name hidden inside subdomain ("' + sub + '")!');
        if (/<script|javascript:/i.test(decodedQ)) flags.push('Encoded script/XSS payload detected in query string!');

        out.textContent =
            'Protocol    : ' + u.protocol + '\n' +
            'UserInfo (@): ' + (u.username ? u.username + '  <-- DECOY!' : '(none)') + '\n' +
            'Subdomain   : ' + sub + '\n' +
            'TRUE DOMAIN : ' + regDom + '  <-- WHO ACTUALLY OWNS THIS SITE\n' +
            'Path        : ' + u.pathname + '\n' +
            'Decoded Qry : ' + decodedQ;

        if (flags.length) {
            verd.textContent = '🚨 RED FLAGS (' + flags.length + '): ' + flags.join(' • ');
            verd.style.borderColor = '#ff4fd8'; verd.style.color = '#fbcfe8';
        } else {
            verd.textContent = '✅ CLEAN ANATOMY: Encrypted HTTPS with no obvious spoofing tricks. Always double-check the TRUE DOMAIN ("' + regDom + '")!';
            verd.style.borderColor = '#39ff14'; verd.style.color = '#bbf7d0';
        }
    }
    inp.oninput = inspect;
    inspect();
    return WM.open({ key: 'urlcheck', title: 'URL & Spoof Inspector', icon: ICON.urlcheck, el: wrap, w: 510, h: 365 });
}

/* ---------------- 14. DNS & WHOIS LAB ---------------- */
function openDnsLab() {
    const ZONES = {
        'cybercritters.net': {
            reg: 'Locally Owned Independent Registry', age: '3+ years (Established)',
            a: '185.199.108.153', aaaa: '2606:50c0:8000::153',
            mx: '10 mail.cybercritters.net',
            txt: ['v=spf1 include:_spf.google.com ~all', 'v=DMARC1; p=quarantine; rua=mailto:dmarc@cybercritters.net'],
            ns: 'ns1.cybercritters.net, ns2.cybercritters.net', safe: true
        },
        'fourthwall.com': {
            reg: 'Cloudflare Registrar', age: '6+ years (Established)',
            a: '104.18.22.41', aaaa: '2606:4700::6812:1629',
            mx: '1 aspmx.l.google.com',
            txt: ['v=spf1 include:_spf.google.com -all', 'v=DMARC1; p=reject; pct=100'],
            ns: 'ada.ns.cloudflare.com, bob.ns.cloudflare.com', safe: true
        },
        'paypa1-login-alert.xyz': {
            reg: 'Offshore Privacy Proxy', age: '2 days old (BRAND NEW!)',
            a: '198.51.100.77', aaaa: '(none)',
            mx: '(none)',
            txt: ['(NO SPF RECORD!)', '(NO DMARC POLICY!)'],
            ns: 'ns1.suspicious-host.xyz', safe: false
        }
    };
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="font-size:11px;color:#00f3ff;font-weight:bold;">🌐 DNS RECORD &amp; WHOIS SIMULATOR</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          '<input class="pc-in dn-in" value="cybercritters.net" style="flex:1;font-family:monospace;font-size:11px;">' +
          '<button class="pc-b dn-go" style="border-color:#00f3ff;color:#00f3ff;">LOOKUP</button>' +
        '</div>' +
        '<div class="dn-pre" style="display:flex;gap:5px;flex-wrap:wrap;"></div>' +
        '<pre class="dn-out" style="margin:0;padding:8px;background:#050a14;border:1px solid #00f3ff;border-radius:4px;font-size:11px;color:#a5f3fc;white-space:pre-wrap;flex:1;overflow-y:auto;"></pre>' +
        '<div class="dn-note" style="font-size:10px;padding:6px 8px;border-radius:4px;background:#0a1222;border:1px solid #334155;"></div>' +
    '</div>');
    const inp = wrap.querySelector('.dn-in'), out = wrap.querySelector('.dn-out'), note = wrap.querySelector('.dn-note'), pre = wrap.querySelector('.dn-pre');
    Object.keys(ZONES).forEach(dom => {
        const b = document.createElement('button'); b.className = 'pc-b'; b.textContent = dom;
        b.onclick = () => { inp.value = dom; lookup(); };
        pre.appendChild(b);
    });
    function lookup() {
        const d = (inp.value || '').trim().toLowerCase();
        const z = ZONES[d] || {
            reg: 'Standard Public Registrar (Simulated)', age: '4 years',
            a: '93.184.216.34', aaaa: '2606:2800:220:1::248', mx: '10 mail.' + (d || 'example.com'),
            txt: ['v=spf1 mx -all', 'v=DMARC1; p=quarantine'], ns: 'ns1.' + (d || 'example.com'), safe: !/(xyz|login|verify|free-)/.test(d)
        };
        out.textContent =
            'DOMAIN    : ' + (d || 'cybercritters.net') + '\n' +
            'REGISTRAR : ' + z.reg + '\n' +
            'AGE       : ' + z.age + '\n' +
            'A Record  : ' + z.a + '\n' +
            'AAAA      : ' + z.aaaa + '\n' +
            'MX Record : ' + z.mx + '\n' +
            'NS        : ' + z.ns + '\n' +
            'TXT / SPF : ' + z.txt.join('\n            ');
        note.textContent = z.safe
            ? '✅ HEALTHY DNS: Established domain age + SPF & DMARC email authentication records protect against spoofing.'
            : '🚨 HIGH RISK DNS: Brand-new domain registration + missing SPF/DMARC records — classic phishing infrastructure!';
        note.style.borderColor = z.safe ? '#39ff14' : '#ff4fd8';
        note.style.color = z.safe ? '#bbf7d0' : '#fbcfe8';
        Snd.ui('click');
    }
    wrap.querySelector('.dn-go').onclick = lookup;
    lookup();
    return WM.open({ key: 'dns', title: 'DNS & WHOIS Lab', icon: ICON.dns, el: wrap, w: 515, h: 375 });
}

/* ---------------- 15. HTTP STATUS & SECURITY HEADERS GRADER ---------------- */
function openHttpLab() {
    const CODES = [
        ['200', 'OK', 'Request succeeded cleanly.', '#39ff14'],
        ['301', 'Moved Permanently', 'Redirect to new canonical URL (e.g. HTTP -> HTTPS).', '#00f3ff'],
        ['400', 'Bad Request', 'Malformed syntax or invalid client payload.', '#facc15'],
        ['401', 'Unauthorized', 'Authentication required (missing/expired token).', '#facc15'],
        ['403', 'Forbidden', 'Authenticated, but access is denied by policy.', '#fb923c'],
        ['404', 'Not Found', 'Requested resource does not exist on this server.', '#fb923c'],
        ['418', 'I\'m a Teapot', 'Classic RFC 2324 Easter egg status code!', '#a855f7'],
        ['429', 'Too Many Requests', 'Rate limiter engaged — blocks brute-force & scraping.', '#ff4fd8'],
        ['500', 'Internal Server Error', 'Unhandled backend exception — check server logs.', '#ef4444'],
        ['502', 'Bad Gateway', 'Reverse proxy/load balancer got an invalid upstream reply.', '#ef4444'],
        ['503', 'Service Unavailable', 'Server overloaded or in maintenance mode.', '#ef4444']
    ];
    const HDRS = [
        { k: 'Strict-Transport-Security', on: true,  desc: 'Forces HTTPS (HSTS)' },
        { k: 'Content-Security-Policy',   on: true,  desc: 'Blocks injected XSS scripts' },
        { k: 'X-Frame-Options',           on: true,  desc: 'Prevents clickjacking iframes' },
        { k: 'X-Content-Type-Options',    on: false, desc: 'Stops MIME-sniffing attacks' },
        { k: 'Referrer-Policy',           on: false, desc: 'Limits leaked URL paths' }
    ];
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<span style="font-size:11px;color:#00f3ff;font-weight:bold;">🚦 HTTP STATUS &amp; SECURITY HEADERS</span>' +
          '<span class="ht-grade" style="font-size:12px;font-weight:bold;color:#39ff14;">GRADE: B</span>' +
        '</div>' +
        '<div class="ht-hdrs" style="display:flex;flex-wrap:wrap;gap:5px;"></div>' +
        '<input class="pc-in ht-q" placeholder="Search status code (e.g. 403, 429, 502, teapot)..." style="font-family:monospace;font-size:11px;">' +
        '<div class="ht-list" style="flex:1;overflow-y:auto;background:#050a14;border:1px solid #1e3a5f;border-radius:4px;padding:6px;font-size:11px;"></div>' +
    '</div>');
    const hdrEl = wrap.querySelector('.ht-hdrs'), gEl = wrap.querySelector('.ht-grade');
    const qIn = wrap.querySelector('.ht-q'), listEl = wrap.querySelector('.ht-list');
    function paintHdrs() {
        hdrEl.textContent = '';
        let cnt = 0;
        HDRS.forEach(h => {
            if (h.on) cnt++;
            const b = document.createElement('button'); b.className = 'pc-b';
            b.style.cssText = 'font-size:10px;border-color:' + (h.on ? '#39ff14' : '#475569') + ';color:' + (h.on ? '#39ff14' : '#94a3b8') + ';';
            b.title = h.desc; b.textContent = (h.on ? '✓ ' : '○ ') + h.k;
            b.onclick = () => { h.on = !h.on; Snd.ui('click'); paintHdrs(); };
            hdrEl.appendChild(b);
        });
        const grades = ['F', 'D', 'C', 'B', 'A', 'A+'];
        gEl.textContent = 'HEADER GRADE: ' + grades[cnt];
        gEl.style.color = cnt >= 4 ? '#39ff14' : (cnt >= 2 ? '#facc15' : '#ef4444');
    }
    function paintList() {
        const s = (qIn.value || '').trim().toLowerCase();
        listEl.textContent = '';
        CODES.filter(c => !s || c[0].includes(s) || c[1].toLowerCase().includes(s) || c[2].toLowerCase().includes(s))
            .forEach(c => {
                listEl.appendChild(el('<div style="padding:4px 5px;border-bottom:1px solid #0f172a;"><b style="color:' + c[3] + ';">' + c[0] + ' ' + c[1] + '</b> — <span style="color:#cbd5e1;">' + c[2] + '</span></div>'));
            });
    }
    qIn.oninput = paintList;
    paintHdrs(); paintList();
    return WM.open({ key: 'httpref', title: 'HTTP & Security Headers', icon: ICON.httpref, el: wrap, w: 515, h: 375 });
}

/* ---------------- 16. REGEX TESTER LAB ---------------- */
function openRegexLab() {
    const PRESETS = [
        ['IPv4',  '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', 'Login from 192.168.1.42 and blocked 203.0.113.99 on port 22.'],
        ['Email', '[\\w.-]+@[\\w.-]+\\.\\w+', 'Contact CyberCrittersCEO@gmail.com or ops@cybercritters.net today!'],
        ['CVE',   'CVE-\\d{4}-\\d{4,7}', 'Patched CVE-2026-1042 and CVE-2025-48120 in today\'s security update.'],
        ['MAC',   '(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}', 'Switch port 4 learned MAC 00:1A:2B:3C:4D:5E and AA:BB:CC:11:22:33.']
    ];
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;">' +
        '<div style="font-size:11px;color:#00f3ff;font-weight:bold;">🔍 LIVE IT REGEX TESTER</div>' +
        '<div class="rx-pre" style="display:flex;gap:5px;flex-wrap:wrap;"></div>' +
        '<div style="display:flex;gap:5px;align-items:center;">' +
          '<span style="color:#39ff14;">/</span><input class="pc-in rx-pat" style="flex:1;font-family:monospace;font-size:11px;"><span style="color:#39ff14;">/</span>' +
          '<input class="pc-in rx-flg" value="gi" style="width:42px;font-family:monospace;font-size:11px;">' +
        '</div>' +
        '<textarea class="pc-in rx-txt" rows="3" style="width:100%;box-sizing:border-box;font-family:monospace;font-size:11px;resize:none;"></textarea>' +
        '<div class="rx-out" style="flex:1;overflow-y:auto;background:#050a14;border:1px solid #00f3ff;border-radius:4px;padding:8px;font-size:11px;color:#39ff14;white-space:pre-wrap;"></div>' +
    '</div>');
    const patEl = wrap.querySelector('.rx-pat'), flgEl = wrap.querySelector('.rx-flg');
    const txtEl = wrap.querySelector('.rx-txt'), outEl = wrap.querySelector('.rx-out'), pre = wrap.querySelector('.rx-pre');
    function run() {
        try {
            const pat = String(patEl.value || '');
            const flg = String(flgEl.value || 'g').replace(/[^dgimsuvy]/g, '');
            const txt = String(txtEl.value || '');
            if (pat.length > 200 || txt.length > 4000) {
                outEl.style.color = '#ff5da2';
                outEl.textContent = 'Limit: max 200-char regex and 4,000-char test text (prevents ReDoS freeze).';
                return;
            }
            const re = new RegExp(pat, flg || 'g');
            const m = txt.match(re) || [];
            outEl.style.color = '#39ff14';
            outEl.textContent = 'MATCHES (' + m.length + '):\n' + (m.length ? m.slice(0, 100).map((v, i) => '  [' + (i + 1) + '] ' + v).join('\n') : '  (no matches)');
        } catch (e) {
            outEl.style.color = '#ff5da2';
            outEl.textContent = 'Regex Syntax Error: ' + e.message;
        }
    }
    PRESETS.forEach(([lbl, p, t]) => {
        const b = document.createElement('button'); b.className = 'pc-b'; b.textContent = lbl;
        b.onclick = () => { patEl.value = p; txtEl.value = t; Snd.ui('click'); run(); };
        pre.appendChild(b);
    });
    patEl.value = PRESETS[0][1]; txtEl.value = PRESETS[0][2];
    patEl.oninput = run; flgEl.oninput = run; txtEl.oninput = run;
    run();
    return WM.open({ key: 'regex', title: 'IT Regex Tester', icon: ICON.regex, el: wrap, w: 500, h: 360 });
}

/* ---------------- 17. JSON VALIDATOR & FORMATTER ---------------- */
function openJsonLab() {
    const SAMPLE = '{"service":"pawguard-firewall","mode":"zero-trust","ports":[443,22],"blockTelnet":true,"owner":"CyberCritters"}';
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;">' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">' +
          '<button class="pc-b js-fmt" style="border-color:#39ff14;color:#39ff14;">✨ Pretty Format</button>' +
          '<button class="pc-b js-min">📦 Minify</button>' +
          '<button class="pc-b js-smp">📋 Sample Config</button>' +
          '<span class="js-st" style="font-size:10px;color:#39ff14;margin-left:auto;">READY</span>' +
        '</div>' +
        '<textarea class="pc-in js-in" style="flex:1;width:100%;box-sizing:border-box;font-family:monospace;font-size:11px;resize:none;line-height:1.45;"></textarea>' +
    '</div>');
    const ta = wrap.querySelector('.js-in'), st = wrap.querySelector('.js-st');
    function parse(indent) {
        try {
            const obj = JSON.parse(ta.value);
            ta.value = JSON.stringify(obj, null, indent);
            const keys = typeof obj === 'object' && obj ? Object.keys(obj).length : 0;
            st.textContent = '✓ VALID JSON (' + keys + ' top keys, ' + ta.value.length + ' chars)';
            st.style.color = '#39ff14'; Snd.ui('save');
        } catch (e) {
            st.textContent = '✗ INVALID: ' + e.message;
            st.style.color = '#ff5da2'; Snd.ui('error');
        }
    }
    ta.value = JSON.stringify(JSON.parse(SAMPLE), null, 2);
    wrap.querySelector('.js-fmt').onclick = () => parse(2);
    wrap.querySelector('.js-min').onclick = () => parse(0);
    wrap.querySelector('.js-smp').onclick = () => { ta.value = SAMPLE; parse(2); };
    return WM.open({ key: 'jsonlab', title: 'JSON Formatter & Validator', icon: ICON.jsonlab, el: wrap, w: 500, h: 350 });
}

/* ---------------- 18. SYSADMIN RAID & STORAGE CALCULATOR ---------------- */
function openRaidLab() {
    let level = '5', drives = 4, sizeTb = 4;
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:9px;padding:11px;height:100%;box-sizing:border-box;font-family:monospace;overflow-y:auto;">' +
        '<div style="font-size:11px;color:#00f3ff;font-weight:bold;">💾 SYSADMIN RAID &amp; STORAGE CALCULATOR</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
          '<button class="pc-b" data-r="0">RAID 0</button>' +
          '<button class="pc-b" data-r="1">RAID 1</button>' +
          '<button class="pc-b" data-r="5" style="border-color:#00f3ff;">RAID 5</button>' +
          '<button class="pc-b" data-r="6">RAID 6</button>' +
          '<button class="pc-b" data-r="10">RAID 10</button>' +
        '</div>' +
        '<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:11px;">' +
          '<label>Drives: <b class="rd-dc">4</b> <input class="rd-d" type="range" min="2" max="12" value="4"></label>' +
          '<label>Drive Size: <b class="rd-sc">4 TB</b> <input class="rd-s" type="range" min="1" max="20" value="4"></label>' +
        '</div>' +
        '<div class="rd-disks" style="display:flex;gap:5px;flex-wrap:wrap;padding:8px;background:#050a14;border:1px solid #1e3a5f;border-radius:4px;"></div>' +
        '<pre class="rd-out" style="margin:0;padding:8px;background:#071226;border:1px solid #00f3ff;border-radius:4px;font-size:11px;color:#39ff14;line-height:1.5;"></pre>' +
    '</div>');
    const dIn = wrap.querySelector('.rd-d'), sIn = wrap.querySelector('.rd-s');
    const dc = wrap.querySelector('.rd-dc'), sc = wrap.querySelector('.rd-sc');
    const disksEl = wrap.querySelector('.rd-disks'), outEl = wrap.querySelector('.rd-out');
    function calc() {
        let n = drives;
        if (level === '5' && n < 3) n = 3;
        if (level === '6' && n < 4) n = 4;
        if (level === '10') { n = Math.max(4, n - (n % 2)); }
        dc.textContent = n; sc.textContent = sizeTb + ' TB';
        const raw = n * sizeTb;
        let usable = raw, fault = '0 drives (NO REDUNDANCY!)', note = 'Pure striping — fastest, but 1 failed drive loses all data.';
        if (level === '1')  { usable = sizeTb; fault = (n - 1) + ' drive(s)'; note = 'Full mirroring across all drives — high read speed & redundancy.'; }
        if (level === '5')  { usable = (n - 1) * sizeTb; fault = '1 drive'; note = 'Striping + distributed parity — great balance of capacity & safety.'; }
        if (level === '6')  { usable = (n - 2) * sizeTb; fault = '2 drives'; note = 'Dual distributed parity — survives two simultaneous drive failures!'; }
        if (level === '10') { usable = (n / 2) * sizeTb; fault = '1 per mirror pair'; note = 'Striped mirrors — top IOPS & fast rebuilds for databases/VMs.'; }
        const eff = Math.round((usable / raw) * 100);
        disksEl.textContent = '';
        for (let i = 0; i < n; i++) {
            const isPar = (level === '5' && i === n - 1) || (level === '6' && i >= n - 2) || (level === '1' && i > 0) || (level === '10' && i % 2 === 1);
            const col = isPar ? '#ff4fd8' : '#00f3ff';
            disksEl.appendChild(el('<div style="padding:5px 7px;border:1px solid ' + col + ';border-radius:3px;font-size:10px;color:' + col + ';background:#091122;">HDD' + i + '<br>' + (isPar ? 'PAR/MIR' : 'DATA') + '</div>'));
        }
        outEl.textContent =
            'RAID Level      : RAID ' + level + '\n' +
            'Raw Capacity    : ' + raw + ' TB\n' +
            'Usable Capacity : ' + usable + ' TB (' + eff + '% efficiency)\n' +
            'Fault Tolerance : ' + fault + '\n' +
            'Summary         : ' + note;
    }
    wrap.querySelectorAll('[data-r]').forEach(b => {
        b.onclick = () => {
            level = b.dataset.r; Snd.ui('click');
            wrap.querySelectorAll('[data-r]').forEach(x => x.style.borderColor = '');
            b.style.borderColor = '#00f3ff'; calc();
        };
    });
    dIn.oninput = () => { drives = Number(dIn.value); calc(); };
    sIn.oninput = () => { sizeTb = Number(sIn.value); calc(); };
    calc();
    return WM.open({ key: 'raid', title: 'RAID & Storage Calc', icon: ICON.raid, el: wrap, w: 500, h: 365 });
}

/* ---------------- 19. CRITTEROS SYSTEM MONITOR ---------------- */
function openSysMon() {
    const PROCS = [
        { name: 'pawguard-fw',  cpu: 6.2,  mem: 48,  st: 'ACTIVE' },
        { name: 'critter-3d',   cpu: 18.4, mem: 192, st: 'RUNNING' },
        { name: 'dns-sinkhole', cpu: 2.1,  mem: 34,  st: 'ACTIVE' },
        { name: 'techno-dsp',   cpu: 4.5,  mem: 28,  st: 'READY' },
        { name: 'solder-ctrl',  cpu: 1.2,  mem: 16,  st: 'IDLE' }
    ];
    const hist = new Array(36).fill(28);
    const wrap = el('<div class="pc-cyber" style="display:flex;flex-direction:column;gap:8px;padding:10px;height:100%;box-sizing:border-box;font-family:monospace;">' +
        '<div style="display:flex;justify-content:space-between;font-size:11px;">' +
          '<span style="color:#00f3ff;font-weight:bold;">📊 CRITTEROS SYSTEM MONITOR</span>' +
          '<span class="sm-stat" style="color:#39ff14;">CPU: 32% | RAM: 318 MB</span>' +
        '</div>' +
        '<canvas width="460" height="105" style="width:100%;background:#050a14;border:1px solid #00f3ff;border-radius:4px;"></canvas>' +
        '<div class="sm-list" style="flex:1;overflow-y:auto;background:#050a14;border:1px solid #1e3a5f;border-radius:4px;padding:5px;font-size:11px;"></div>' +
    '</div>');
    const cv = wrap.querySelector('canvas'), x = cv.getContext('2d');
    const stEl = wrap.querySelector('.sm-stat'), listEl = wrap.querySelector('.sm-list');
    function tick() {
        let totCpu = 0, totMem = 0;
        PROCS.forEach(p => {
            p.cpu = Math.max(0.5, Math.min(35, p.cpu + (Math.random() - 0.5) * 2.8));
            totCpu += p.cpu; totMem += p.mem;
        });
        hist.push(Math.min(98, totCpu)); hist.shift();
        stEl.textContent = 'CPU: ' + Math.round(totCpu) + '%  |  RAM: ' + totMem + ' / 1024 MB';
        x.fillStyle = '#050a14'; x.fillRect(0, 0, cv.width, cv.height);
        x.strokeStyle = 'rgba(0,243,255,0.14)'; x.lineWidth = 1;
        for (let gy = 25; gy < cv.height; gy += 25) { x.beginPath(); x.moveTo(0, gy); x.lineTo(cv.width, gy); x.stroke(); }
        x.strokeStyle = '#39ff14'; x.lineWidth = 2.2; x.beginPath();
        hist.forEach((v, i) => {
            const px = (i / (hist.length - 1)) * cv.width;
            const py = cv.height - (v / 100) * (cv.height - 12) - 4;
            i === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
        });
        x.stroke();
        listEl.textContent = '';
        PROCS.forEach(p => {
            const row = el('<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;border-bottom:1px solid #0f172a;">' +
                '<span><b style="color:#00f3ff;">' + p.name + '</b> <span style="color:#64748b;">[' + p.st + ']</span></span>' +
                '<span style="color:#39ff14;">' + p.cpu.toFixed(1) + '% CPU · ' + p.mem + 'MB</span>' +
            '</div>');
            const rst = document.createElement('button'); rst.className = 'pc-b';
            rst.style.cssText = 'font-size:9px;padding:2px 6px;margin-left:8px;'; rst.textContent = '↻ Restart';
            rst.onclick = () => { p.st = 'RESTARTED'; p.cpu = 1.5; Snd.ui('click'); PC.toast('Service ' + p.name + ' restarted!'); };
            row.appendChild(rst);
            listEl.appendChild(row);
        });
    }
    tick();
    const timer = setInterval(tick, 950);
    return WM.open({ key: 'sysmon', title: 'System Monitor', icon: ICON.sysmon, el: wrap, w: 500, h: 350, onClose: () => clearInterval(timer) });
}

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
        case 'paint':     return openPixelPaint();
        case 'passforge': return openPassForge();
        case 'cipher':    return openCipherLab();
        case 'synth':     return openBeatLab();
        case 'sniffer':   return openPacketSniffer();
        case 'terminal':  return openTerminal();
        case 'logic':     return openLogicLab();
        case 'netcalc':   return openNetCalc();
        case 'snake':     return openSnake();
        case 'phish':     return openPhishLab();
        case 'ports':     return openPortGuide();
        case 'chmod':     return openChmodLab();
        case 'urlcheck':  return openUrlLab();
        case 'dns':       return openDnsLab();
        case 'httpref':   return openHttpLab();
        case 'regex':     return openRegexLab();
        case 'jsonlab':   return openJsonLab();
        case 'raid':      return openRaidLab();
        case 'sysmon':    return openSysMon();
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
            openNotepad, openRecycleBin, openPixelPaint, openPassForge,
            openCipherLab, openBeatLab, openPacketSniffer,
            openTerminal, openLogicLab, openNetCalc, openSnake,
            openPhishLab, openPortGuide, openChmodLab, openUrlLab,
            openDnsLab, openHttpLab, openRegexLab, openJsonLab, openRaidLab, openSysMon, launch };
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

        const isTouchMobile = () => window.innerWidth <= 768 ||
            document.documentElement.classList.contains('cc-android-app') ||
            (window.matchMedia && window.matchMedia('(max-width: 960px) and (max-height: 540px)').matches);
        d.onclick = (e) => {
            e.stopPropagation();
            select(n.id);
            // On mobile phones (portrait & landscape), single-tap opens CritterOS apps immediately (desktop keeps double-click!)
            if (isTouchMobile()) openNode(n);
        };
        d.ondblclick = () => { if (!isTouchMobile()) openNode(n); };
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
        if (!isTouchMobile()) makeDraggable(d, n);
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
        const isGroupDrag = selIds.has(n.id) && selIds.size > 1;
        const dragItems = isGroupDrag
            ? [...iconsEl.children]
                .filter(el => selIds.has(el.dataset.id))
                .map(el => ({ el, id: el.dataset.id, ox: parseFloat(el.style.left) || 0, oy: parseFloat(el.style.top) || 0 }))
            : [{ el: d, id: n.id, ox: parseFloat(d.style.left) || 0, oy: parseFloat(d.style.top) || 0 }];
        const dragIdSet = new Set(dragItems.map(it => it.id));
        let moved = false, done = false;
        try { d.setPointerCapture(e.pointerId); } catch (err) {}

        const mv = (ev) => {
            const rawDx = ev.clientX - sx, rawDy = ev.clientY - sy;
            if (!moved && Math.abs(rawDx) + Math.abs(rawDy) < 5) return;
            moved = true;
            // Clamp shared delta so the whole selected group stays inside desktop bounds
            let minDx = -Infinity, maxDx = Infinity, minDy = -Infinity, maxDy = Infinity;
            for (const it of dragItems) {
                minDx = Math.max(minDx, -it.ox);
                maxDx = Math.min(maxDx, (dr.width - GRID.w) - it.ox);
                minDy = Math.max(minDy, -it.oy);
                maxDy = Math.min(maxDy, (dr.height - GRID.h) - it.oy);
            }
            const dx = Math.max(minDx, Math.min(maxDx, rawDx));
            const dy = Math.max(minDy, Math.min(maxDy, rawDy));
            for (const it of dragItems) {
                it.el.classList.add('dragging');
                it.el.style.left = Math.max(0, Math.min(dr.width - GRID.w, it.ox + dx)) + 'px';
                it.el.style.top  = Math.max(0, Math.min(dr.height - GRID.h, it.oy + dy)) + 'px';
            }
            const validOver = targetUnder(ev.clientX, ev.clientY, dragIdSet);
            if (validOver !== hoverTarget) {
                if (hoverTarget) hoverTarget.classList.remove('drop');
                hoverTarget = validOver;
                if (hoverTarget) hoverTarget.classList.add('drop');
            }
        };
        const snapBack = () => {
            for (const it of dragItems) {
                it.el.style.transition = 'left .16s ease, top .16s ease';
                it.el.style.left = it.ox + 'px'; it.el.style.top = it.oy + 'px';
                setTimeout(() => { if (it.el.isConnected) it.el.style.transition = ''; }, 200);
            }
        };
        const finish = (ev) => {
            if (done) return; done = true;
            cleanup();
            for (const it of dragItems) it.el.classList.remove('dragging');
            if (hoverTarget) hoverTarget.classList.remove('drop');
            const finalTarget = moved ? (hoverTarget || targetUnder(ev.clientX, ev.clientY, dragIdSet)) : null;
            const dropOn = finalTarget ? VFS.get(finalTarget.dataset.id) : null;
            hoverTarget = null;
            if (!moved) return;                          // a plain click, not a drag

            if (dropOn) {
                if (dropOn.kind === 'trash') {
                    const count = tryTrashSelected(dragItems.map(it => it.id));
                    if (!count) snapBack();
                    return;
                }
                if (isGroupDrag) {
                    let movedCount = 0;
                    for (const it of dragItems) {
                        if (it.id === dropOn.id) continue;
                        if (VFS.move(it.id, dropOn.id)) movedCount++;
                    }
                    if (movedCount) {
                        Snd.ui('save');
                        select(null);
                        toast('Moved ' + movedCount + ' item' + (movedCount === 1 ? '' : 's') + ' to "' + dropOn.name + '".');
                        refresh(); WM.refreshAll();
                    } else { snapBack(); }
                    return;
                }
                const okay = VFS.move(n.id, dropOn.id);
                if (okay) { Snd.ui('save'); refresh(); WM.refreshAll(); }
                else { snapBack(); }                     // refused: put it back, unchanged
                return;
            }
            // free placement: snap each dragged icon to its nearest grid cell preserving relative offsets
            const occupied = new Set();
            for (const it of dragItems) {
                const x = Math.max(0, Math.round((parseFloat(it.el.style.left) - GRID.pad) / GRID.w) * GRID.w + GRID.pad);
                const y = Math.max(0, Math.round((parseFloat(it.el.style.top)  - GRID.pad) / GRID.h) * GRID.h + GRID.pad);
                const cellKey = Math.round(x / 8) + ':' + Math.round(y / 8);
                occupied.add(cellKey);
                VFS.update(it.id, { x, y });
            }
            VFS.children('desktop').forEach(other => {
                if (dragIdSet.has(other.id)) return;
                if (typeof other.x !== 'number' || typeof other.y !== 'number') return;
                if (!occupied.has(Math.round(other.x / 8) + ':' + Math.round(other.y / 8))) return;
                delete other.x; delete other.y;
                VFS.update(other.id, {});
            });
            refresh();          // re-run the layout so nothing is left stacked
        };
        const cancel = () => { if (done) return; done = true; cleanup();
            for (const it of dragItems) it.el.classList.remove('dragging');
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
function targetUnder(x, y, exclude) {
    const skip = (ico) => {
        if (!ico) return true;
        if (exclude instanceof Set) return exclude.has(ico.dataset && ico.dataset.id);
        return ico === exclude;
    };
    const stack = (document.elementsFromPoint ? document.elementsFromPoint(x, y) : []);
    for (const el of stack) {
        const ico = el.closest && el.closest('.pc-ico');
        if (!ico || skip(ico)) continue;
        const node = VFS.get(ico.dataset.id);
        if (node && (node.kind === 'folder' || node.kind === 'trash')) return ico;
    }
    // Fallback bounding-rect hit-test so dragged group icons never block Recycle Bin drops
    if (iconsEl && iconsEl.children) {
        for (const ico of iconsEl.children) {
            if (skip(ico)) continue;
            const node = VFS.get(ico.dataset && ico.dataset.id);
            if (!node || (node.kind !== 'folder' && node.kind !== 'trash')) continue;
            const r = ico.getBoundingClientRect && ico.getBoundingClientRect();
            if (r && x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) return ico;
        }
    }
    return null;
}

const selIds = new Set();
let marqueeEl = null, selCountEl = null, marqueeJustDragged = false;

function tryTrashSelected(ids) {
    const list = (ids || [...selIds]).map(id => VFS.get(id)).filter(Boolean);
    if (!list.length) return 0;
    const removable = list.filter(node => node.kind !== 'trash' && VFS.canDelete(node));
    const skipped = list.length - removable.length;
    if (!removable.length) {
        Snd.ui('error');
        toast(DELETE_REFUSAL, 'warn');
        return 0;
    }
    let trashed = 0;
    for (const node of removable) {
        if (VFS.trash(node.id)) trashed++;
    }
    if (trashed) {
        Snd.ui('trash');
        toast('Moved ' + trashed + ' item' + (trashed === 1 ? '' : 's') + ' to the Recycle Bin' + (skipped ? ' (' + skipped + ' protected kept).' : '.'));
        select(null);
        refresh();
        WM.refreshAll();
    }
    return trashed;
}

function syncSelectionUI() {
    if (iconsEl) {
        [...iconsEl.children].forEach(c => c.classList.toggle('sel', selIds.has(c.dataset.id)));
    }
    if (selCountEl) {
        if (selIds.size > 1) {
            selCountEl.textContent = '';
            const lbl = document.createElement('span');
            lbl.textContent = selIds.size + ' selected';
            selCountEl.appendChild(lbl);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pc-sel-trash';
            btn.textContent = 'Trash';
            btn.title = 'Move selected removable items to the Recycle Bin';
            btn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                tryTrashSelected([...selIds]);
            });
            selCountEl.appendChild(btn);
            selCountEl.hidden = false;
        } else {
            selCountEl.hidden = true;
        }
    }
}
function select(id, opts) {
    const toggle = !!(opts && opts.toggle);
    if (!id) {
        selIds.clear();
        selId = null;
    } else if (toggle) {
        if (selIds.has(id)) {
            selIds.delete(id);
            selId = selIds.size ? [...selIds][selIds.size - 1] : null;
        } else {
            selIds.add(id);
            selId = id;
        }
    } else {
        selIds.clear();
        selIds.add(id);
        selId = id;
    }
    syncSelectionUI();
}
function applyMarqueeRect(rx1, ry1, rx2, ry2) {
    if (!iconsEl) return;
    selIds.clear();
    let last = null;
    [...iconsEl.children].forEach(c => {
        const rc = c.getBoundingClientRect();
        const hit = !(rc.right < rx1 || rc.left > rx2 || rc.bottom < ry1 || rc.top > ry2);
        if (hit && c.dataset.id) {
            selIds.add(c.dataset.id);
            last = c.dataset.id;
        }
    });
    selId = last;
    syncSelectionUI();
}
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
    ['Notepad', 'notepad'], ['Pixel Paint', 'paint'],
    ['PassForge Lab', 'passforge'], ['Cipher Lab', 'cipher'],
    ['Beat Lab', 'synth'], ['Packet Sniffer', 'sniffer'],
    ['Critter Terminal', 'terminal'], ['Logic Gate Lab', 'logic'],
    ['Subnet &amp; Binary', 'netcalc'], ['Cyber Snake', 'snake'],
    ['Phish Detector', 'phish'], ['Port Guide &amp; Quiz', 'ports'],
    ['Chmod Lab', 'chmod'], ['URL Inspector', 'urlcheck'],
    ['DNS &amp; WHOIS', 'dns'], ['HTTP &amp; Headers', 'httpref'],
    ['Regex Tester', 'regex'], ['JSON Formatter', 'jsonlab'],
    ['RAID Calc', 'raid'], ['System Monitor', 'sysmon'],
    ['Articles', 'articles'],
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
    const brandWall = document.createElement('div');
    brandWall.className = 'pc-wall-brand';
    brandWall.innerHTML =
        '<div class="pc-wall-ring">' +
          '<img class="pc-wall-logo" src="images/cyber-paw-logo.png" alt="CyberCritters Paw Logo">' +
        '</div>' +
        '<div class="pc-wall-caption">CYBERCRITTERS // CRITTEROS</div>' +
        '<div class="pc-wall-sub">SECURE YOUR PAW!</div>';
    iconsEl = document.createElement('div'); iconsEl.className = 'pc-icons';
    const winLayer = document.createElement('div'); winLayer.className = 'pc-winlayer';
    desk.appendChild(brandWall); desk.appendChild(iconsEl); desk.appendChild(winLayer);

    marqueeEl = document.createElement('div');
    marqueeEl.className = 'pc-marquee';
    marqueeEl.hidden = true;
    selCountEl = document.createElement('div');
    selCountEl.className = 'pc-sel-count';
    selCountEl.hidden = true;
    desk.appendChild(marqueeEl);
    desk.appendChild(selCountEl);

    let mqStart = null;
    desk.addEventListener('mousedown', e => {
        if (e.button !== 0) return;
        if (e.target !== desk && e.target !== iconsEl) return;
        const dr = desk.getBoundingClientRect();
        mqStart = { cx: e.clientX, cy: e.clientY, x: e.clientX - dr.left, y: e.clientY - dr.top, dr };
        marqueeJustDragged = false;
    });
    window.addEventListener('mousemove', e => {
        if (!mqStart || !marqueeEl) return;
        const dx = e.clientX - mqStart.cx, dy = e.clientY - mqStart.cy;
        if (!marqueeJustDragged && Math.hypot(dx, dy) < 6) return;
        marqueeJustDragged = true;
        const dr = mqStart.dr;
        const x1 = Math.min(mqStart.cx, e.clientX), y1 = Math.min(mqStart.cy, e.clientY);
        const x2 = Math.max(mqStart.cx, e.clientX), y2 = Math.max(mqStart.cy, e.clientY);
        marqueeEl.hidden = false;
        marqueeEl.style.left = (x1 - dr.left) + 'px';
        marqueeEl.style.top = (y1 - dr.top) + 'px';
        marqueeEl.style.width = (x2 - x1) + 'px';
        marqueeEl.style.height = (y2 - y1) + 'px';
        applyMarqueeRect(x1, y1, x2, y2);
    });
    window.addEventListener('mouseup', () => {
        if (!mqStart) return;
        mqStart = null;
        if (marqueeEl) marqueeEl.hidden = true;
    });

    desk.addEventListener('click', () => {
        if (marqueeJustDragged) { marqueeJustDragged = false; closeMenus(); return; }
        select(null); closeMenus();
    });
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
        if (typing) { return; }
        if (e.key === 'Escape' && selIds.size) { select(null); }
        if ((e.key === 'Delete' || e.key === 'Backspace') && (selIds.size || selId)) {
            if (selIds.size > 1) {
                tryTrashSelected([...selIds]);
            } else {
                const targetId = selIds.size === 1 ? [...selIds][0] : selId;
                const n = VFS.get(targetId);
                if (n) tryTrash(n);
            }
            e.preventDefault();
        }
        if (e.key === 'F2' && selId && selIds.size <= 1) {
            const n = VFS.get(selId);
            if (n && !n.protected) WM.prompt('Rename', 'New name:', n.name, v => { if (v) { VFS.rename(n.id, v); refresh(); } });
            e.preventDefault();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            selIds.clear();
            if (iconsEl) {
                [...iconsEl.children].forEach(c => {
                    if (c.dataset && c.dataset.id) selIds.add(c.dataset.id);
                });
            }
            selId = selIds.size ? [...selIds][selIds.size - 1] : null;
            syncSelectionUI();
            e.preventDefault();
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
    flushPendingDesktopFiles();
    build();
    applyTheme();
    bindKeys();

    const bootEl = document.createElement('div');
    bootEl.className = 'pc-boot';
    const pre = document.createElement('pre'); pre.className = 'pc-post';
    bootEl.appendChild(pre);
    const logo = document.createElement('div');
    logo.className = 'pc-bootlogo';
    logo.innerHTML = '<img src="images/cyber-paw-logo.png" alt="CyberCritters" style="width:92px;height:92px;object-fit:contain;margin:0 auto 6px;display:block;filter:drop-shadow(0 0 16px #00f3ff);">' +
                     '<div class="pc-bl-name">CritterOS</div>' +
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

/* ---------- Safe external API for Drone / Rover plain-text desktop logs ---------- */
const PENDING_FILES_KEY = 'cc_pending_desktop_files_v1';
const MAX_DESKTOP_FILE_LEN = 24000;
let pendingDesktopFiles = [];

function sanitizeDesktopFilename(raw) {
    let name = String(raw || 'Log.txt').trim();
    name = name.replace(/[\\\/:*?"<>|\x00-\x1f]/g, '').replace(/\s+/g, '-');
    name = name.replace(/[^a-zA-Z0-9._-]/g, '');
    if (!name || name === '.txt') name = 'CritterOS-Log.txt';
    if (!/\.txt$/i.test(name)) name = name + '.txt';
    return name.slice(0, 64);
}

function loadPendingQueue() {
    try {
        const raw = JSON.parse(localStorage.getItem(PENDING_FILES_KEY) || '[]');
        if (Array.isArray(raw)) pendingDesktopFiles = raw.slice(-24);
    } catch (_) {}
}

function savePendingQueue() {
    try {
        localStorage.setItem(PENDING_FILES_KEY, JSON.stringify(pendingDesktopFiles.slice(-24)));
    } catch (_) {}
}

function applyDesktopFileWrite(filename, content, opts) {
    const safeName = sanitizeDesktopFilename(filename);
    const append = !!(opts && opts.append);
    const sep = (opts && typeof opts.separator === 'string') ? opts.separator : '\n\n';
    const cleanText = String(content == null ? '' : content).slice(0, MAX_DESKTOP_FILE_LEN);

    const existing = [...VFS.nodes.values()].find(
        n => n.pid === 'desktop' && !n.trashed && n.kind === 'note' &&
             String(n.name || '').toLowerCase() === safeName.toLowerCase()
    );
    if (existing) {
        let nextBody = append ? (String(existing.body || '') + (existing.body ? sep : '') + cleanText) : cleanText;
        if (nextBody.length > MAX_DESKTOP_FILE_LEN) {
            nextBody = nextBody.slice(nextBody.length - MAX_DESKTOP_FILE_LEN);
        }
        VFS.update(existing.id, { body: nextBody });
        return { ok: true, id: existing.id, name: existing.name, appended: append, bytes: nextBody.length };
    }
    const created = VFS.create('desktop', safeName, 'note', { body: cleanText });
    if (!created) return { ok: false, error: 'create_failed' };
    return { ok: true, id: created.id, name: created.name, appended: false, bytes: cleanText.length };
}

function flushPendingDesktopFiles() {
    try {
        loadPendingQueue();
        if (!pendingDesktopFiles.length || !VFS.nodes.has('desktop')) return;
        const batch = pendingDesktopFiles.slice();
        pendingDesktopFiles = [];
        savePendingQueue();
        batch.forEach(item => {
            if (item && item.filename) applyDesktopFileWrite(item.filename, item.content, item.opts);
        });
    } catch (_) {}
}

window.critterOSWriteDesktopFile = function (filename, content, opts) {
    try {
        const safeName = sanitizeDesktopFilename(filename);
        const cleanText = String(content == null ? '' : content).slice(0, MAX_DESKTOP_FILE_LEN);
        const safeOpts = { append: !!(opts && opts.append), separator: (opts && typeof opts.separator === 'string') ? opts.separator : '\n\n' };
        if (VFS && VFS.nodes && VFS.nodes.has('desktop')) {
            const res = applyDesktopFileWrite(safeName, cleanText, safeOpts);
            if (booted && typeof refresh === 'function') refresh();
            if (typeof WM !== 'undefined' && WM && typeof WM.refreshAll === 'function') WM.refreshAll();
            return Object.assign({ queued: false }, res);
        }
        loadPendingQueue();
        pendingDesktopFiles.push({ filename: safeName, content: cleanText, opts: safeOpts, ts: Date.now() });
        savePendingQueue();
        return { ok: true, queued: true, name: safeName, appended: safeOpts.append, bytes: cleanText.length };
    } catch (e) {
        return { ok: false, error: String(e && e.message || e) };
    }
};

window.closeCyberPC = shutdown;
})();
