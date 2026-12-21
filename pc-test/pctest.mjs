/* CyberCritters PC - functional test harness (tests A-H)
   Boots the real page, drives the real desktop, asserts real DOM state. */
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = 'tools/pc-test/shots';
fs.mkdirSync(OUT, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = 'http://localhost:8765/index.html';

const results = [];
let shotN = 0;
function ok(name, pass, detail) {
  results.push({ name, pass: !!pass, detail: detail || '' });
  console.log((pass ? 'PASS  ' : 'FAIL  ') + name + (detail ? '   [' + detail + ']' : ''));
}
const wait = ms => new Promise(r => setTimeout(r, ms));

const b = await puppeteer.launch({
  executablePath: CHROME, headless: 'new', protocolTimeout: 240000,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist',
         '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required']
});
const page = await b.newPage();
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await page.evaluateOnNewDocument(() => {
  try { localStorage.setItem('cybercritters_crib3d_quality', 'medium'); } catch (e) {}
});
await page.setViewport({ width: 1240, height: 780 });

async function shot(label) {
  shotN++;
  const f = `${OUT}/${String(shotN).padStart(2, '0')}-${label}.png`;
  await page.screenshot({ path: f });
  console.log('      shot -> ' + f);
  return f;
}

await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 240; i++) {
  if (await page.evaluate(() => !!(window.crib3d && window.crib3d.ready))) break;
  await wait(250);
}
await wait(1500);

/* -------- A. the 3D monitor actually launches the desktop -------- */
const hasHook = await page.evaluate(() => typeof window.openCyberPC === 'function');
ok('A1 openCyberPC exposed by pcos.js', hasHook);
/* Drive the REAL pointer path. The room's own raycaster decides what is
   under the cursor, so sweep the canvas with synthetic pointermove events,
   read back the tooltip the scene itself reports, and click that pixel. */
const target = await page.evaluate(() => {
  const mon = window.crib3d && window.crib3d.objects && window.crib3d.objects.get('monitorMain');
  const handler = mon && mon.userData && mon.userData.action ? String(mon.userData.action) : '';
  const cv = document.querySelector('#crib3d canvas') || document.querySelector('canvas');
  if (!cv) return { handler, hit: null, note: 'no canvas' };
  const r = cv.getBoundingClientRect();
  const realTip = window.showTooltip;
  let tip = '';
  window.showTooltip = (ev, t) => { tip = t || ''; };
  let hit = null;
  for (let y = r.top + 8; y < r.bottom - 8 && !hit; y += 14) {
    for (let x = r.left + 8; x < r.right - 8 && !hit; x += 14) {
      tip = '';
      cv.dispatchEvent(new PointerEvent('pointermove',
        { clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }));
      if (tip.includes('BOOT CRITTEROS')) hit = { x: Math.round(x), y: Math.round(y), tip };
    }
  }
  window.showTooltip = realTip;
  return { handler, hit };
});
ok('A2 gaming-PC click handler calls openCyberPC',
   target.handler.includes('openCyberPC'),
   target.handler.replace(/\s+/g, ' ').slice(0, 64) || 'monitorMain not registered');
ok('A2b the monitor is reachable by the room’s own raycaster',
   !!target.hit, target.hit ? JSON.stringify(target.hit) : 'no pixel reported the PC tooltip');
if (target.hit) {
  await page.mouse.click(target.hit.x, target.hit.y);
  await wait(500);
}
let bootedByClick = await page.evaluate(() => !!document.getElementById('cyber-pc'));
if (!bootedByClick) { await page.evaluate(() => window.openCyberPC()); await wait(300); }
ok('A2c clicking that pixel boots the desktop', bootedByClick,
   bootedByClick ? '' : 'had to fall back to the direct call');
await page.waitForSelector('#cyber-pc .pc-boot', { timeout: 5000 });
await shot('boot-post');
const bootTxt = await page.$eval('#cyber-pc .pc-post', e => e.textContent);
ok('A3 boot sequence shows POST text', /CyberCritters BIOS/.test(bootTxt), bootTxt.split('\n')[0]);
await page.waitForFunction(() => window.CyberPC.Desktop.booted === true, { timeout: 15000 });
await wait(400);
await shot('desktop');
const iconCount = await page.$$eval('#cyber-pc .pc-ico', e => e.length);
ok('A4 desktop icons rendered', iconCount === 5, iconCount + ' icons');
const iconNames = await page.$$eval('#cyber-pc .pc-ico .pc-ico-l', e => e.map(x => x.textContent));
ok('A4b no Notepad or Recycle Bin on the desktop',
   !iconNames.some(t => /Notepad|Recycle/i.test(t)), iconNames.join(' | '));
const audioMade = await page.evaluate(() => !!window.CyberPC.Snd.ctx);
ok('A5 startup chime synthesised (AudioContext created)', audioMade);

/* -------- B. window management -------- */
await page.evaluate(() => window.CyberPC.apps.launch('computer'));
await page.evaluate(() => window.CyberPC.apps.launch('settings'));
await page.evaluate(() => window.CyberPC.apps.launch('about'));
await wait(300);
let wc = await page.$$eval('#cyber-pc .pc-win', e => e.length);
let tc = await page.$$eval('#cyber-pc .pc-task', e => e.length);
ok('B1 three windows open with three taskbar buttons', wc === 3 && tc === 3, `${wc} wins / ${tc} tasks`);
await shot('windows-open');

// minimise the notepad via its titlebar button
await page.evaluate(() => {
  const r = [...window.CyberPC._wins.values()].find(w => w.title === 'Settings');
  r.el.querySelector('[data-a="min"]').click();
});
await wait(200);
let minned = await page.evaluate(() => {
  const r = [...window.CyberPC._wins.values()].find(w => w.title === 'Settings');
  return r.min === true && r.el.style.display === 'none';
});
ok('B2 minimise hides the window, keeps the taskbar button', minned &&
   (await page.$$eval('#cyber-pc .pc-task', e => e.length)) === 3);
// restore from the taskbar
await page.evaluate(() => {
  const r = [...window.CyberPC._wins.values()].find(w => w.title === 'Settings');
  document.querySelector('#cyber-pc .pc-task[data-win="' + CSS.escape(r.id) + '"]').click();
});
await wait(200);
ok('B3 taskbar click restores the window', await page.evaluate(() => {
  const r = [...window.CyberPC._wins.values()].find(w => w.title === 'Settings');
  return r.min === false && r.el.style.display !== 'none';
}));
// maximise / restore
const maxed = await page.evaluate(() => {
  const r = [...window.CyberPC._wins.values()].find(w => w.title === 'Settings');
  r.el.querySelector('[data-a="max"]').click();
  const w1 = r.el.offsetWidth;
  r.el.querySelector('[data-a="max"]').click();
  return { w1, w2: r.el.offsetWidth, desk: document.querySelector('#cyber-pc .pc-desk').clientWidth };
});
ok('B4 maximise fills the desktop and restores', maxed.w1 === maxed.desk && maxed.w2 < maxed.desk,
   `${maxed.w1} -> ${maxed.w2} of ${maxed.desk}`);
// drag the About window by its titlebar
const dragged = await page.evaluate(async () => {
  const r = [...window.CyberPC._wins.values()].find(w => w.title === 'About CyberCritters');
  const tb = r.el.querySelector('.pc-tb');
  const b = tb.getBoundingClientRect();
  const before = r.el.offsetLeft;
  const ev = (t, x, y) => new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, button: 0 });
  tb.dispatchEvent(ev('pointerdown', b.left + 40, b.top + 8));
  window.dispatchEvent(ev('pointermove', b.left + 190, b.top + 70));
  window.dispatchEvent(ev('pointerup', b.left + 190, b.top + 70));
  await new Promise(r2 => requestAnimationFrame(r2));
  return { before, after: r.el.offsetLeft };
});
ok('B5 windows drag by the titlebar', dragged.after - dragged.before > 100,
   `${dragged.before} -> ${dragged.after}`);
// close everything
await page.evaluate(() => window.CyberPC.WM.closeAll());
await wait(200);
ok('B6 closing removes windows and taskbar buttons',
   (await page.$$eval('#cyber-pc .pc-win', e => e.length)) === 0 &&
   (await page.$$eval('#cyber-pc .pc-task', e => e.length)) === 0);

/* -------- C. real articles, read from the site -------- */
const artInfo = await page.evaluate(() => {
  const a = window.cribArticles || [];
  return { n: a.length, titles: a.slice(0, 3).map(x => x.title), cats: [...new Set(a.map(x => x.category))] };
});
ok('C1 the desktop sees the site\'s published articles', artInfo.n > 0, artInfo.n + ' articles');
await page.evaluate(() => window.CyberPC.apps.launch('articles'));
await wait(350);
const listed = await page.$$eval('#cyber-pc .pc-art', e => e.length);
ok('C2 Articles app lists every published article', listed === artInfo.n, `${listed} of ${artInfo.n}`);
await shot('articles');
// open one and check the real body came through
await page.evaluate(() => document.querySelector('#cyber-pc .pc-art')
  .dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));

await wait(400);
const reader = await page.evaluate(() => {
  const r = document.querySelector('#cyber-pc .pc-reader');
  if (!r) return null;
  return { title: r.querySelector('.pc-r-t').textContent,
           chars: r.querySelector('.pc-r-b').textContent.trim().length,
           imgs: r.querySelectorAll('.pc-r-b img').length };
});
ok('C3 article reader shows the real article body', reader && reader.chars > 400,
   reader ? `${reader.chars} chars, ${reader.imgs} img` : 'no reader');
await shot('article-reader');
// pillar filters
const pillarCounts = {};
for (const p of ['research', 'security', 'guidance', 'awareness']) {
  await page.evaluate(k => window.CyberPC.apps.launch(k), p);
  await wait(250);
  pillarCounts[p] = await page.evaluate(k => {
    const rec = window.CyberPC._wins.get('pil-' + k);
    return rec ? rec.el.querySelectorAll('.pc-art').length : -1;
  }, p);
}
const pillarTotal = Object.values(pillarCounts).reduce((a, c) => a + Math.max(0, c), 0);
ok('C4 four pillar views partition the articles', pillarTotal === artInfo.n,
   JSON.stringify(pillarCounts) + ' total ' + pillarTotal + ' vs ' + artInfo.n);
await page.evaluate(() => window.CyberPC.WM.closeAll());

/* -------- D. filesystem: what may and may not be created -------- */
const fsRes = await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const art = window.cribArticles[0], art2 = window.cribArticles[1] || art;
  // folders are fixed: creation is refused in the filesystem, not just the UI
  const madeFolder = V.create('desktop', 'My Research', 'folder');
  const madeNote = V.create('desktop', 'notes.txt', 'note', { body: 'x' });
  const madeInDocs = V.create('docs', 'Nested', 'folder');
  // filing an article shortcut is still allowed
  const l1 = V.create('docs', art.title.slice(0, 40), 'link', { articleId: String(art.id) });
  const l2 = V.create('docs', art.title.slice(0, 40), 'link', { articleId: String(art.id) });
  const l3 = V.create('desktop', art2.title.slice(0, 40), 'link', { articleId: String(art2.id) });
  const movedOut = V.move(l3.id, 'docs');
  const renamed = V.rename(l1.id, 'My saved read');
  return {
    folderRefused: madeFolder === null && madeNote === null && madeInDocs === null,
    noStrayRecords: ![...V.nodes.values()].some(n => n.name === 'My Research' || n.name === 'notes.txt'),
    linkMade: !!l1 && V.get(l1.id).pid === 'docs',
    dupName: l2.name,
    movedOut: movedOut === true && V.get(l3.id).pid === 'docs',
    renamed: renamed === true && V.get(l1.id).name === 'My saved read',
    canCreate: { folder: V.canCreate('folder'), note: V.canCreate('note'), link: V.canCreate('link') },
    path: V.pathOf(l1.id).map(n => n.name).join('/')
  };
});
ok('D1 creating a folder is refused by the filesystem, on the desktop and inside Documents',
   fsRes.folderRefused && fsRes.noStrayRecords, JSON.stringify(fsRes.canCreate));
ok('D2 article shortcuts can still be filed', fsRes.linkMade);
ok('D3 a shortcut moves between the desktop and Documents', fsRes.movedOut);
ok('D4 duplicate names are disambiguated', fsRes.dupName.includes('(2)'), fsRes.dupName);
ok('D5 a shortcut can be renamed', fsRes.renamed);
ok('D6 breadcrumb path is correct',
   fsRes.path === 'Desktop/Documents/My saved read', fsRes.path);

await page.evaluate(() => window.CyberPC.Desktop.refresh());
await page.evaluate(() => window.CyberPC.apps.openExplorer('desktop', 'My Computer'));
await wait(300);
const expItems = await page.$$eval('#cyber-pc .pc-item', e => e.length);
ok('D7 explorer lists the desktop contents', expItems >= 5, expItems + ' items');
const expNames = await page.$$eval('#cyber-pc .pc-item .pc-item-nm', e => e.map(x => x.textContent));
const expButtons = await page.$$eval('#cyber-pc .pc-exp-foot .pc-b', e => e.map(x => x.textContent));
ok('D7b File Explorer offers no New folder or New note button, and lists no bin',
   expButtons.length === 0 && !expNames.some(t => /Recycle|Notepad/i.test(t)),
   'buttons: ' + (expButtons.join(', ') || '(none)'));
await shot('explorer');

const dropRes = await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const art = window.cribArticles[2] || window.cribArticles[0];
  const before = V.children('docs').filter(k => k.kind === 'link').length;
  // the real HTML5 drag payload the Articles app emits, dropped on Documents
  const dt = new DataTransfer();
  dt.setData('text/plain', JSON.stringify({ kind: 'article', id: String(art.id) }));
  const tile = [...document.querySelectorAll('#cyber-pc .pc-ico')]
    .find(x => x.dataset.id === 'docs');
  tile.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  const kids = V.children('docs').filter(k => k.kind === 'link');
  return { before, after: kids.length,
           linksTo: kids.some(k => k.articleId === String(art.id)), artId: String(art.id) };
});
ok('D8 dragging an article onto Documents files a shortcut',
   dropRes.after === dropRes.before + 1 && dropRes.linksTo, JSON.stringify(dropRes));
// and the shortcut opens the real article
await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const link = [...V.nodes.values()].find(n => n.kind === 'link');
  window.CyberPC.apps.openArticle(link.articleId);
});
await wait(350);
ok('D9 a filed shortcut opens the real article',
   await page.evaluate(() => !!document.querySelector('#cyber-pc .pc-reader')));
await page.evaluate(() => window.CyberPC.WM.closeAll());

/* -------- E/F. Notepad and the Recycle Bin are gone -------- */
const goneRes = await page.evaluate(() => {
  const PC = window.CyberPC, V = PC.VFS;
  return {
    noNotepadApp: typeof PC.apps.openNotepad === 'undefined',
    noTrashApp: typeof PC.apps.openTrash === 'undefined',
    launchNotepad: PC.apps.launch('notepad'),
    launchTrash: PC.apps.launch('trash'),
    windows: PC._wins.size,
    noNotepadNode: !V.get('app-notepad'),
    noTrashNode: !V.get('trash'),
    noNoteRecords: [...V.nodes.values()].filter(n => n.kind === 'note' || n.kind === 'trash').length,
    icons: [...document.querySelectorAll('#cyber-pc .pc-ico .pc-ico-l')].map(e => e.textContent)
  };
});
ok('E1 the Notepad application is gone', goneRes.noNotepadApp && goneRes.noNotepadNode);
ok('E2 the Recycle Bin application is gone', goneRes.noTrashApp && goneRes.noTrashNode);
ok('E3 launching them by name opens nothing',
   goneRes.launchNotepad === undefined && goneRes.launchTrash === undefined && goneRes.windows === 0,
   goneRes.windows + ' windows');
ok('E4 no note or bin records remain in the filesystem', goneRes.noNoteRecords === 0,
   goneRes.noNoteRecords + ' left');

/* nothing at all may be deleted now */
const delRes = await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const f = V.get('docs');
  const art = window.cribArticles[0];
  const link = V.create(f.id, art.title.slice(0, 40), 'link', { articleId: String(art.id) });
  return {
    canDeleteFolder: V.canDelete(f), canDeleteLink: V.canDelete(link),
    trashFolder: V.trash(f.id), trashLink: V.trash(link.id),
    purgeFolder: V.purge(f.id),
    moveToOldBin: V.move(f.id, 'trash'),
    folderAlive: !!V.get(f.id) && V.get(f.id).pid === 'desktop' && !V.get(f.id).trashed,
    linkAlive: !!V.get(link.id) && V.get(link.id).pid === f.id,
    appsAlive: ['app-computer','app-articles','app-about','app-settings','docs']
      .every(id => !!V.get(id))
  };
});
ok('F1 canDelete() is false for everything now',
   delRes.canDeleteFolder === false && delRes.canDeleteLink === false);
ok('F2 trash(), purge() and move-to-bin all refuse',
   delRes.trashFolder === false && delRes.trashLink === false &&
   delRes.purgeFolder === false && delRes.moveToOldBin === false, JSON.stringify(delRes));
ok('F3 Documents, its shortcut and every built-in survive',
   delRes.folderAlive && delRes.linkAlive && delRes.appsAlive);
await page.evaluate(() => { window.CyberPC.Desktop.refresh(); });
await wait(200);
await shot('desktop-no-notepad');

/* -------- G. settings + theming -------- */
await page.evaluate(() => window.CyberPC.apps.launch('settings'));
await wait(250);
const themed = await page.evaluate(async () => {
  const sels = [...document.querySelectorAll('#cyber-pc .pc-set .pc-set-row')];
  const pick = (label, val) => {
    const row = sels.find(r => r.firstElementChild.textContent === label);
    const s = row.querySelector('select');
    s.value = val; s.dispatchEvent(new Event('change'));
  };
  pick('Wallpaper', 'sunset'); pick('Accent colour', '#ff5fa2'); pick('Icon size', 'lg');
  const crtRow = sels.find(r => r.firstElementChild.textContent === 'CRT effect');
  const cb = crtRow.querySelector('input'); cb.checked = false; cb.dispatchEvent(new Event('change'));
  await new Promise(r => setTimeout(r, 120));
  const root = document.getElementById('cyber-pc');
  return { wall: root.dataset.wall, icon: root.dataset.icon,
           accent: root.style.getPropertyValue('--pc-accent').trim(),
           crt: root.classList.contains('crt'),
           scopedKey: window.CyberPC.scopePref(),
           stored: JSON.parse(localStorage.getItem(window.CyberPC.scopePref()) || '{}'),
           unscoped: localStorage.getItem('cybercritters_pc_prefs_v1') };
});
ok('G1 wallpaper, accent, icon size and CRT all apply live',
   themed.wall === 'sunset' && themed.accent === '#ff5fa2' && themed.icon === 'lg' && themed.crt === false,
   JSON.stringify({ w: themed.wall, a: themed.accent, i: themed.icon, c: themed.crt }));
ok('G2 preferences are written to this identity\u2019s own storage key',
   themed.stored.wallpaper === 'sunset' && themed.stored.accent === '#ff5fa2' &&
   /::guest$/.test(themed.scopedKey), themed.scopedKey);
await shot('settings-sunset');

/* -------- H. safety: no script execution, no real files, no key leakage -------- */
const safety = await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const evil = '<img src=x onerror="window.__XSS=1">';
  const art = window.cribArticles[0];
  // a visitor controls shortcut names, so that is where hostile text can land
  const f = V.create('desktop', evil, 'link', { articleId: String(art.id) });
  const js = V.create('desktop', 'payload.js', 'link', { articleId: String(art.id) });
  window.CyberPC.Desktop.refresh();
  const tile = [...document.querySelectorAll('#cyber-pc .pc-ico')].find(x => x.dataset.id === f.id);
  const label = tile.querySelector('.pc-ico-l');
  return {
    xss: !!window.__XSS,
    labelIsText: label.children.length === 0 && label.textContent === evil,
    noImgInjected: !tile.querySelector('img'),
    jsIsLink: V.get(js.id).kind === 'link',
    jsNotDeletable: V.canDelete(js) === false && V.trash(js.id) === false,
    evilId: f.id, jsId: js.id
  };
});
ok('H1 a hostile filename renders as literal text, not markup',
   safety.labelIsText && safety.noImgInjected && !safety.xss, JSON.stringify(safety));
ok('H2 a shortcut named payload.js is inert and still undeletable',
   safety.jsIsLink && safety.jsNotDeletable);
// typing inside the PC must not reach the site or the arcade
const leak = await page.evaluate(async () => {
  let leaked = 0;
  const spy = () => leaked++;
  document.addEventListener('keydown', spy);          // bubble phase, outside #cyber-pc
  window.CyberPC.apps.openExplorer('desktop', 'My Computer');
  await new Promise(r => setTimeout(r, 250));
  const input = document.querySelector('#cyber-pc .pc-search');
  input.focus();
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
  await new Promise(r => setTimeout(r, 60));
  document.removeEventListener('keydown', spy);
  window.CyberPC.WM.closeAll();
  return leaked;
});
ok('H3 keystrokes inside the PC do not leak to the page', leak === 0, leak + ' leaked');
const siteIntact = await page.evaluate(() => ({
  blogWin: !!document.getElementById('win-blog'),
  nav: document.querySelectorAll('nav a, .nav a').length,
  arcade: typeof window.openCyberArcade === 'function',
  bitz: !!(window.state && typeof window.state.bitz !== 'undefined'),
  fire: typeof window.toggleFireplace === 'function',
  articlesUntouched: Array.isArray(window.cribArticles) && window.cribArticles.length > 0
}));
ok('H4 the site, arcade, BITZ and blog are untouched',
   siteIntact.blogWin && siteIntact.arcade && siteIntact.bitz && siteIntact.fire && siteIntact.articlesUntouched,
   JSON.stringify(siteIntact));

/* -------- persistence across a full reload -------- */
await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  // the hostile-named folder is protected like any other - park it in Documents
  const evil = [...V.nodes.values()].find(n => n.name.startsWith('<img'));
  if (evil) V.move(evil.id, 'docs');
  const a = window.cribArticles[3] || window.cribArticles[0];
  V.create('desktop', 'Persist Me', 'link', { articleId: String(a.id) });
  V.update('app-settings', { x: 300, y: 200 });
});
await wait(500);
await page.evaluate(() => window.closeCyberPC());
await wait(1200);
ok('I1 shutdown removes the desktop from the DOM',
   await page.evaluate(() => !document.getElementById('cyber-pc')));
await shot('shutdown-back-in-room');

await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
for (let i = 0; i < 240; i++) {
  if (await page.evaluate(() => !!(window.crib3d && window.crib3d.ready))) break;
  await wait(250);
}
await page.evaluate(() => window.openCyberPC());
await page.waitForFunction(() => window.CyberPC.Desktop.booted === true, { timeout: 20000 });
await wait(400);
const persisted = await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const root = document.getElementById('cyber-pc');
  return {
    shortcut: [...V.nodes.values()].some(n => n.name === 'Persist Me'),
    docsLinks: V.children('docs').filter(n => n.kind === 'link').length,
    noStrayFolders: [...V.nodes.values()].filter(n => n.kind === 'folder' && !n.protected).length,
    pos: (() => { const n = V.get('app-settings'); return n.x === 300 && n.y === 200; })(),
    wall: root.dataset.wall, accent: root.style.getPropertyValue('--pc-accent').trim(),
    degraded: V.degraded, reason: V.reason
  };
});
ok('I2 shortcuts and Documents contents survive a full page reload',
   persisted.shortcut && persisted.docsLinks >= 1, JSON.stringify(persisted));
ok('I2b no user-created folders exist or reappear',
   persisted.noStrayFolders === 0, persisted.noStrayFolders + ' stray folders');
ok('I3 icon positions survive a reload', persisted.pos);
ok('I4 appearance settings survive a reload',
   persisted.wall === 'sunset' && persisted.accent === '#ff5fa2',
   persisted.wall + ' / ' + persisted.accent);
ok('I5 IndexedDB is the live store (not a degraded fallback)', persisted.degraded === false,
   persisted.reason);
await shot('persisted-after-reload');

/* start menu + context menu visuals */
await page.evaluate(() => document.querySelector('#cyber-pc .pc-startbtn').click());
await wait(250);
const menuItems = await page.$$eval('#cyber-pc .pc-start-list button', e => e.map(x => x.textContent.trim()));
ok('J1 Start menu lists every app plus Shut down',
   menuItems.length === 10 && /Shut down/.test(menuItems.join('|')) &&
   /My Computer/.test(menuItems[0]),
   menuItems.length + ' entries, first: ' + menuItems[0].replace(/\s+/g, ' '));
ok('J1b the Start menu offers no Notepad, Recycle Bin or account sign-in',
   !/Notepad|Recycle|Account|Sign in/i.test(menuItems.join('|')),
   menuItems.join(' / ').replace(/\s+/g, ' '));
await shot('start-menu');
await page.evaluate(() => document.querySelector('#cyber-pc .pc-startbtn').click());
await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const n = V.get('docs');
  window.CyberPC.ctxMenu({ clientX: 420, clientY: 260, preventDefault() {} }, n, () => {});
});
await wait(200);
const ctxItems = await page.$$eval('.pc-ctx button', e => e.map(x => ({ t: x.textContent, dis: x.disabled })));
ok('J2 right-click menu on Documents offers Open, with Rename and Delete disabled',
   ctxItems.map(c => c.t).join(',') === 'Open,Rename,Delete (protected)' &&
   ctxItems[2].dis === true && ctxItems[1].dis === true && ctxItems[0].dis === false,
   JSON.stringify(ctxItems.map(c => c.t + (c.dis ? '(off)' : ''))));
await page.evaluate(() => window.CyberPC.closeMenus());
await page.evaluate(() => {
  const V = window.CyberPC.VFS;
  const art = window.cribArticles[0];
  const n = V.create('desktop', art.title.slice(0, 40), 'link', { articleId: String(art.id) });
  window.CyberPC.ctxMenu({ clientX: 420, clientY: 260, preventDefault() {} }, n, () => {});
});
await wait(200);
const ctxLink = await page.$$eval('.pc-ctx button', e => e.map(x => ({ t: x.textContent, dis: x.disabled })));
ok('J3 right-click Delete is disabled for an article shortcut too',
   ctxLink.map(c => c.t).join(',') === 'Open,Rename,Delete (protected)' && ctxLink[2].dis === true,
   JSON.stringify(ctxLink.map(c => c.t + (c.dis ? '(off)' : ''))));
await shot('context-menu');
await page.evaluate(() => window.CyberPC.closeMenus());

/* ------------- summary ------------- */
console.log('\n--- runtime errors ---');
const real = errs.filter(e => !/favicon|Failed to load resource/.test(e));
real.slice(0, 12).forEach(e => console.log('  ' + e));
ok('K1 no uncaught JS errors during the whole run', real.length === 0, real.length + ' errors');

const pass = results.filter(r => r.pass).length;
console.log(`\n================  ${pass}/${results.length} checks passed  ================`);
results.filter(r => !r.pass).forEach(r => console.log('  FAILED: ' + r.name + '  ' + r.detail));
fs.writeFileSync('tools/pc-test/report.json', JSON.stringify({ results, errors: real }, null, 2));
await b.close();
process.exit(pass === results.length ? 0 : 1);
