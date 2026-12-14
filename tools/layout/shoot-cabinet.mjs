#!/usr/bin/env node
/* Screenshot a cabinet game through the same entry point its equipment uses.
   Usage: node tools/layout/shoot-cabinet.mjs shots/out.png foos [--warm=4] [--keys=up,fire] [--size=WxH] */
import { launch, newPage } from '../../tests/harness/cdp.mjs';

const args = process.argv.slice(2);
const out = args[0], id = args[1];
const flag = (n, d) => { const a = args.find(x => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
if (!out || !id) { console.error('usage: shoot-cabinet.mjs <out.png> <gameId> [--warm=S] [--keys=a,b] [--size=WxH]'); process.exit(2); }
const warm = parseFloat(flag('warm', '4'));
const keys = flag('keys', '').split(',').filter(Boolean);
const [w, h] = flag('size', '1280x800').split('x').map(Number);

const { browser, close } = await launch({ headless: true, width: w, height: h, gpu: true });
try {
  const page = await newPage(browser, { width: w, height: h });
  await page.goto('http://localhost:8765/index.html');
  await page.waitFor(() => window.CyberArcade && typeof window.CyberArcade.menuOrder === 'function',
                     { timeout: 300000, label: 'arcade' });
  const started = await page.eval((gid) => {
    document.querySelectorAll('[id^="win-"]').forEach(e => e.classList.add('hidden'));
    const ok = window.openCyberArcadeGame(gid);
    const S = window.CyberArcade.Shell;
    return { ok, state: S.state, gameId: S.gameId };
  }, id);
  if (!started.ok) throw new Error('did not start: ' + JSON.stringify(started));
  if (keys.length) await page.eval((ks) => { for (const k of ks) window.CyberArcade.Input.setVirtual(k, true); }, keys);
  await new Promise(r => setTimeout(r, warm * 1000));
  const info = await page.eval(() => {
    const S = window.CyberArcade.Shell, g = S.game;
    return { state: S.state, id: S.gameId,
             score: g ? g.score : null,
             detail: g && g.goalsFor != null ? (g.goalsFor + '-' + g.goalsAgainst) : null };
  });
  await page.screenshot(out);
  console.log('wrote ' + out + '  (' + w + 'x' + h + ')  ' + JSON.stringify(info));
  const errs = page.errors.filter(e => !/favicon/.test(e));
  if (errs.length) console.log('page errors: ' + JSON.stringify(errs.slice(0, 3)));
} finally { await close(); }
