import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const CHROME = process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/* `gpu: true` drops the SwiftShader pin so Chrome uses the real GPU backend
   (Metal, on this machine). The tests keep the software rasteriser on purpose:
   it is deterministic and it works the same on a headless CI box. But a
   SCREENSHOT at 1600x900 through SwiftShader renders at well under 1 fps, so
   visual capture opts in to hardware instead. Nothing in the test suites
   passes this flag. */
export async function launch({ width = 1440, height = 900, headless = true, gpu = false } = {}) {
  const port = 9200 + Math.floor(Math.random() * 600);
  const dir = join(process.env.TMPDIR || process.env.TEMP || '/tmp', `cdp-${Date.now()}-${port}`);
  mkdirSync(dir, { recursive: true });
  const args = [
    `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-dev-shm-usage', '--mute-audio', '--hide-scrollbars',
    `--window-size=${width},${height}`, 'about:blank'
  ];
  if (gpu) args.splice(1, 0, '--ignore-gpu-blocklist');
  else args.splice(1, 0, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
  if (headless) args.unshift('--headless=new');
  const proc = spawn(CHROME, args, { stdio: 'ignore', detached: false });

  let wsUrl = null;
  for (let i = 0; i < 160; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      const j = await r.json();
      if (j.webSocketDebuggerUrl) { wsUrl = j.webSocketDebuggerUrl; break; }
    } catch { /* not up yet */ }
    await sleep(400);
  }
  if (!wsUrl) { try { proc.kill(); } catch {} throw new Error('chrome did not expose a debugging endpoint'); }

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('ws failed')); });

  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else { for (const f of listeners) { try { f(msg); } catch {} } }
  };
  const browser = {
    send(method, params = {}, sessionId) {
      const i = ++id;
      return new Promise((res, rej) => {
        // unref the timer, and clear it on settle, so a finished script can exit
        const t = setTimeout(() => { if (pending.has(i)) { pending.delete(i); rej(new Error('cdp timeout: ' + method)); } }, 180000);
        if (t.unref) t.unref();
        pending.set(i, { res: (v) => { clearTimeout(t); res(v); },
                         rej: (e) => { clearTimeout(t); rej(e); } });
        ws.send(JSON.stringify(sessionId ? { id: i, method, params, sessionId } : { id: i, method, params }));
      });
    },
    on(f) { listeners.push(f); }
  };
  const close = async () => {
    try { ws.close(); } catch {}
    try { proc.kill('SIGKILL'); } catch {}
    await sleep(400);
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  };
  return { browser, close, port };
}

export async function newPage(browser, { width = 1440, height = 900 } = {}) {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => browser.send(m, p, sessionId);
  const logs = [], errors = [];
  browser.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = (msg.params.args || []).map(a => a.value ?? a.description ?? a.type).join(' ');
      logs.push({ type: msg.params.type, text });
      if (msg.params.type === 'error') errors.push(text);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push(d.exception?.description || d.text);
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error')
      errors.push(msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
  });
  await S('Runtime.enable'); await S('Page.enable'); await S('Log.enable');
  await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const page = {
    sessionId, logs, errors,
    async goto(url, { timeout = 60000 } = {}) {
      const done = new Promise((resolve) => {
        browser.on((m) => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') resolve(); });
      });
      await S('Page.navigate', { url });
      await Promise.race([done, sleep(timeout)]);
    },
    async eval(fn, ...args) {
      const r = await S('Runtime.evaluate', {
        expression: `(${fn.toString()})(...${JSON.stringify(args)})`,
        awaitPromise: true, returnByValue: true, userGesture: true
      });
      if (r.exceptionDetails) throw new Error('eval threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async waitFor(fn, { timeout = 30000, interval = 150, label = 'condition' } = {}) {
      const t0 = Date.now();
      for (;;) {
        let v = false;
        try { v = await page.eval(fn); } catch {}
        if (v) return v;
        if (Date.now() - t0 > timeout) throw new Error('timeout waiting for ' + label);
        await sleep(interval);
      }
    },
    /* Shrinking the viewport is the cheapest way to make a software-rendered
       3D page responsive again: SwiftShader shades every pixel on the CPU, so
       1280x860 is about a million pixels a frame competing with the test's own
       evaluations. Structural checks need the DOM, not the picture. */
    async setViewport({ width, height, mobile = false, scale = 1 }) {
      await S('Emulation.setDeviceMetricsOverride',
              { width, height, deviceScaleFactor: scale, mobile });
      return true;
    },
    async clickAt(x, y) {
      for (const type of ['mousePressed', 'mouseReleased'])
        await S('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, buttons: type === 'mousePressed' ? 1 : 0 });
    },
    async key(code, keyCode) {
      await S('Input.dispatchKeyEvent', { type: 'keyDown', key: code, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
      await S('Input.dispatchKeyEvent', { type: 'keyUp', key: code, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
    },
    async screenshot(path) {
      const { data } = await S('Page.captureScreenshot', { format: 'png' });
      mkdirSync(join(path, '..'), { recursive: true });
      writeFileSync(path, Buffer.from(data, 'base64'));
      return path;
    },
    async close() { await browser.send('Target.closeTarget', { targetId }); }
  };
  return page;
}
