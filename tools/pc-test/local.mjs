/* What a visitor gets BEFORE the two Firebase console steps are done,
   and if Firebase is unreachable entirely. No network to production. */
import puppeteer from 'puppeteer-core';
const wait = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const ok = (n, p, d) => { results.push({ n, p: !!p }); console.log((p ? 'PASS  ' : 'FAIL  ') + n + (d ? '   [' + d + ']' : '')); };

async function run(label, prep) {
  const b = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: 'new', protocolTimeout: 240000,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-dev-shm-usage']
  });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.evaluateOnNewDocument(() => {
    window.__netCalls = [];
    const origFetch = window.fetch;
    window.fetch = function (u) {
      const url = String((u && u.url) || u || '');
      if (/identitytoolkit|securetoken|firestore|googleapis/.test(url)) window.__netCalls.push(url);
      return origFetch.apply(this, arguments);
    };
  });
  await p.evaluateOnNewDocument(prep);
  await p.setViewport({ width: 1100, height: 760 });
  await p.goto('http://localhost:8765/index.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 240; i++) {
    if (await p.evaluate(() => !!(window.crib3d && window.crib3d.ready))) break;
    await wait(250);
  }
  await p.evaluate(() => window.openCyberPC());
  await p.waitForFunction(() => window.CyberPC.Desktop.booted === true, { timeout: 30000 });
  await wait(700);
  return { b, p, errs, label };
}

/* --- CritterOS is purely local: no network, no accounts --- */
{
  const { b, p, errs } = await run('local-only', () => {
    try { localStorage.setItem('cybercritters_crib3d_quality', 'medium'); } catch (e) {}
  });
  const s = await p.evaluate(() => ({
    booted: window.CyberPC.Desktop.booted,
    icons: document.querySelectorAll('#cyber-pc .pc-ico').length,
    noAuth: typeof window.PCAuth === 'undefined' && typeof window.PCCloud === 'undefined',
    noSession: typeof window.CyberPC.Session === 'undefined',
    noAccountApp: typeof window.CyberPC.apps.openAccount === 'undefined'
  }));
  ok('N1 the desktop boots with five icons and no account layer',
     s.booted && s.icons === 5 && s.noAuth && s.noSession && s.noAccountApp, JSON.stringify(s));

  const work = await p.evaluate(() => {
    const V = window.CyberPC.VFS;
    const art = (window.cribArticles || [])[0];
    const folderRefused = V.create('desktop', 'Offline Folder', 'folder') === null;
    const link = art ? V.create('docs', art.title.slice(0, 32), 'link', { articleId: String(art.id) }) : null;
    window.CyberPC.Desktop.refresh();
    return { folderRefused, filed: !!link && V.get(link.id).pid === 'docs' };
  });
  ok('N2 folders cannot be created, but article shortcuts can still be filed',
     work.folderRefused && work.filed, JSON.stringify(work));

  // nothing in the Start menu or the tray offers an account
  await p.evaluate(() => document.querySelector('#cyber-pc .pc-startbtn').click());
  await wait(300);
  const ui = await p.evaluate(() => ({
    menu: [...document.querySelectorAll('#cyber-pc .pc-start-list button')]
            .map(e => e.textContent.trim().replace(/\s+/g, ' ')),
    tray: [...document.querySelectorAll('#cyber-pc .pc-tray button')].map(e => e.title),
    avatar: document.querySelectorAll('#cyber-pc .pc-avatar').length
  }));
  ok('N3 no sign-in, account entry or avatar anywhere in the shell',
     !/Account|Sign in|Guest/i.test(ui.menu.join('|')) &&
     !/account/i.test(ui.tray.join('|')) && ui.avatar === 0,
     ui.menu.join(' / '));
  await p.screenshot({ path: '/Users/saibyasachiruhan/Desktop/Contact page/tools/pc-test/shots/e1-start-no-account.png' });
  await p.evaluate(() => document.querySelector('#cyber-pc .pc-startbtn').click());

  // and no request is made to any identity or database host
  const calls = await p.evaluate(() => (window.__netCalls || []));
  ok('N4 CritterOS makes no identity or database requests',
     calls.length === 0, calls.slice(0, 3).join(', '));

  const real = errs.filter(e => !/favicon|Failed to load resource/.test(e));
  ok('N5 no uncaught errors', real.length === 0, real.slice(0, 2).join('; '));
  await p.screenshot({ path: '/Users/saibyasachiruhan/Desktop/Contact page/tools/pc-test/shots/e2-local-desktop.png' });
  await b.close();
}

const pass = results.filter(r => r.p).length;
console.log(`\n========  ${pass}/${results.length} local-only checks passed  ========`);
results.filter(r => !r.p).forEach(r => console.log('  FAILED: ' + r.n));
process.exit(pass === results.length ? 0 : 1);
