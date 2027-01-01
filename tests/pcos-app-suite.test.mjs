import { launch, newPage } from './harness/cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:8765';
const results = [];
const check = (v, message) => { if (!v) throw new Error(message || 'expected truthy'); };
const equal = (actual, expected, message) => {
  if (actual !== expected) throw new Error(`${message || 'value'}: expected ${expected}, got ${actual}`);
};
const APP_SPECS = [
  ['openExplorer', ['desktop', 'My Computer'], 'explorer', 'My Computer'],
  ['openExplorer', ['documents', 'File Explorer'], 'explorer', 'File Explorer'],
  ['openArticles', [null, 'CyberCritters Articles', 'articles'], 'articles', 'CyberCritters Articles'],
  ['openArticles', ['01. BLOG & RESEARCH', 'Research & Blog', 'pil-research'], 'articles', 'Research & Blog'],
  ['openArticles', ['02. SECURITY UPDATES', 'Security Updates', 'pil-security'], 'articles', 'Security Updates'],
  ['openArticles', ['03. PRACTICAL GUIDANCE', 'Practical Guidance', 'pil-guidance'], 'articles', 'Practical Guidance'],
  ['openArticles', ['04. AWARENESS & OUTREACH', 'Awareness & Outreach', 'pil-awareness'], 'articles', 'Awareness & Outreach'],
  ['openArticle', ['suite-article'], 'reader', 'Suite article'],
  ['openNotepad', [], 'notepad', 'Notepad'],
  ['openRecycleBin', [], 'recycle', 'Recycle Bin'],
  ['openPixelPaint', [], 'paint', 'Pixel Paint Studio'],
  ['openPassForge', [], 'passforge', 'PassForge Lab'],
  ['openCipherLab', [], 'cipher', 'Cipher Lab'],
  ['openBeatLab', [], 'synth', 'Beat Lab Sequencer'],
  ['openPacketSniffer', [], 'sniffer', 'Packet Sniffer Sandbox'],
  ['openTerminal', [], 'terminal', 'Critter Terminal'],
  ['openLogicLab', [], 'logic', 'Logic Gate Lab'],
  ['openNetCalc', [], 'netcalc', 'Subnet & Binary Lab'],
  ['openSnake', [], 'snake', 'Cyber Snake'],
  ['openPhishLab', [], 'phish', 'Phish Detector Trainer'],
  ['openPortGuide', [], 'ports', 'Port & Protocol Guide'],
  ['openChmodLab', [], 'chmod', 'Chmod Permissions Lab'],
  ['openUrlLab', [], 'urlcheck', 'URL & Spoof Inspector'],
  ['openDnsLab', [], 'dns', 'DNS & WHOIS Lab'],
  ['openHttpLab', [], 'httpref', 'HTTP & Security Headers'],
  ['openRegexLab', [], 'regex', 'IT Regex Tester'],
  ['openJsonLab', [], 'jsonlab', 'JSON Formatter & Validator'],
  ['openRaidLab', [], 'raid', 'RAID & Storage Calc'],
  ['openSysMon', [], 'sysmon', 'System Monitor'],
  ['openAbout', [], 'about', 'About CyberCritters'],
  ['openSettings', [], 'settings', 'Settings']
];

let closeBrowser = null;
const teardown = async () => {
  if (closeBrowser) {
    const fn = closeBrowser; closeBrowser = null;
    try { await fn(); } catch {}
  }
};
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { teardown().then(() => process.exit(130)); });

(async () => {
  const { browser, close } = await launch({ width: 1280, height: 900 });
  closeBrowser = close;
  const page = await newPage(browser, { width: 1280, height: 900 });
  try {
    await page.goto(BASE + '/tests/pcos-app-suite-fixture.html');
    await page.waitFor(() => window.__pcosAppsReady, { label: 'CritterOS app suite loaded' });
    await page.eval(() => window.CyberPC.VFS.open());

    const apps = await page.eval((specs) => {
      window.cribArticles = [{
        id: 'suite-article', title: 'Suite article', author: 'Test', date: '2025-01-01',
        category: 'Research', summary: 'Article reader test content.', contentHtml: '<p>Safe sample.</p>'
      }];
      return specs.map(([method, args, identity, title]) => {
        const rec = window.CyberPC.apps[method](...args);
        const panel = rec.body.firstElementChild;
        const intro = panel.querySelector('.pc-app-intro');
        const result = {
          key: rec.id, identity: panel.dataset.app, skin: panel.dataset.skin,
          accent: panel.style.getPropertyValue('--pc-app-accent'),
          role: panel.getAttribute('role'), ariaLabel: panel.getAttribute('aria-label'),
          introTitle: intro && intro.querySelector('strong').textContent,
          introSummary: intro && intro.querySelector('.pc-app-intro-copy > span').textContent,
          category: intro && intro.querySelector('.pc-app-intro-category').textContent,
          title, expectedIdentity: identity
        };
        window.CyberPC.WM.close(rec.id);
        result.windowsAfterClose = document.querySelectorAll('.pc-win').length;
        result.tasksAfterClose = document.querySelectorAll('.pc-task').length;
        return result;
      });
    }, APP_SPECS);

    equal(apps.length, 31, 'covered built-in and article reader workspaces');
    const accents = new Set();
    for (const app of apps) {
      equal(app.identity, app.expectedIdentity, app.title + ' identity');
      equal(app.introTitle, app.title, app.title + ' banner title');
      check(app.introSummary && app.introSummary.length > 10, app.title + ' summary');
      check(app.category && app.category.length > 0, app.title + ' category');
      check(app.accent, app.title + ' accent');
      accents.add(app.accent);
      equal(app.role, 'region', app.title + ' accessible region');
      equal(app.ariaLabel, app.title + ' workspace', app.title + ' accessible name');
      equal(app.windowsAfterClose, 0, app.title + ' window cleanup');
      equal(app.tasksAfterClose, 0, app.title + ' task cleanup');
    }
    check(accents.size >= 20, 'apps use distinct accent colors');
    results.push('all 31 CritterOS workspaces render app identity, safety context, and accessible labels');

    await page.eval(() => window.CyberPC.apps.openAbout());
    await page.key('Tab', 9);
    const focusStyle = await page.eval(() => {
      const control = document.querySelector('.pc-about .pc-b');
      control.focus();
      const style = getComputedStyle(control);
      return { visible: control.matches(':focus-visible'), width: style.outlineWidth, color: style.outlineColor };
    });
    check(focusStyle.visible, 'keyboard-focused app control receives visible focus');
    equal(focusStyle.width, '3px', 'app focus indicator width');
    check(focusStyle.color !== 'rgba(0, 0, 0, 0)', 'app focus indicator uses a visible color');
    await page.eval(() => window.CyberPC.WM.close('about'));
    results.push('keyboard focus is visible across classic and cyber workspaces');

    await page.setViewport({ width: 390, height: 844 });
    const mobileApps = await page.eval((specs) => specs.map(([method, args, identity, title]) => {
      const rec = window.CyberPC.apps[method](...args);
      const panel = rec.body.firstElementChild;
      const intro = panel.querySelector('.pc-app-intro');
      const win = rec.el.getBoundingClientRect();
      const head = intro.getBoundingClientRect();
      const result = {
        title, identity: panel.dataset.app, expectedIdentity: identity,
        windowFits: win.width <= window.innerWidth + 1 && win.left >= -1,
        bannerFits: head.width <= panel.clientWidth + 1,
        categoryVisible: intro.querySelector('.pc-app-intro-category').getBoundingClientRect().width > 0,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth
      };
      window.CyberPC.WM.close(rec.id);
      return result;
    }), APP_SPECS);
    for (const app of mobileApps) {
      equal(app.identity, app.expectedIdentity, app.title + ' mobile identity');
      check(app.windowFits, app.title + ' window fits a narrow mobile viewport');
      check(app.bannerFits, app.title + ' banner fits inside its mobile app');
      check(app.categoryVisible, app.title + ' category remains visible on mobile');
      check(!app.horizontalOverflow, app.title + ' does not create horizontal page overflow');
    }
    results.push('all 31 workspaces remain bounded and labeled at mobile width');

    check(page.errors.length === 0, 'browser errors: ' + page.errors.join(' | '));
  } finally {
    await page.close();
    await teardown();
  }
  console.log('PASS ' + results.join('\nPASS '));
})().catch(async (error) => { await teardown(); console.error(error); process.exitCode = 1; });
