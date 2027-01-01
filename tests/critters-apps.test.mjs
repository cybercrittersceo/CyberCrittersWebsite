import { launch, newPage } from './harness/cdp.mjs';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BASE || 'http://localhost:8765';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (v, message) => { if (!v) throw new Error(message || 'expected truthy'); };
const equal = (actual, expected, message) => {
  if (actual !== expected) throw new Error(`${message || 'value'}: expected ${expected}, got ${actual}`);
};

let closeBrowser = null;
const teardown = async () => { if (closeBrowser) { const fn = closeBrowser; closeBrowser = null; try { await fn(); } catch {} } };
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { teardown().then(() => process.exit(130)); });

(async () => {
  const source = readFileSync(join(ROOT, 'pcos.js'), 'utf8');
  const index = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const app of ['iggy-adventure', 'academy']) {
    check(source.includes("'app-" + app + "'"), 'CritterOS must preserve the ' + app + ' app in its desktop');
    check(source.includes("case '" + app + "'"), 'CritterOS must route the ' + app + ' app');
    check(index.includes(app === 'academy' ? 'critter-academy.js' : 'iggy-adventure.js'),
      'the site must load the ' + app + ' application');
  }
  results.push('CritterOS and the home page register both new apps');
  const { browser, close } = await launch({ width: 1280, height: 900 });
  closeBrowser = close;
  const page = await newPage(browser, { width: 1280, height: 900 });
  try {
    await page.goto(BASE + '/tests/critters-apps-fixture.html');
    await page.waitFor(() => window.__appsReady, { label: 'Critter apps loaded' });
    await page.eval(() => {
      localStorage.removeItem(window.IggyAdventure.saveKey);
      localStorage.removeItem(window.CritterAcademy.saveKey);
    });

    const adventure = await page.eval(() => {
      const rec = window.IggyAdventure.open(window.CyberPC);
      window.__adventure = rec;
      const duplicateFocused = window.IggyAdventure.open(window.CyberPC) === rec;
      const engine = rec.adventure;
      const x = engine.player.x;
      engine.keys.arrowright = true; engine.update(0.1); engine.keys.arrowright = false;
      const moved = engine.player.x > x;
      engine.player.x = 400; engine.player.facing = 1;
      const hp = engine.enemies[0].hp; engine.startAttack(); engine.update(0.13);
      const enemyTookDamage = engine.enemies[0].hp === hp - 1;
      engine.chapter = 0; engine.resetChapter(); engine.time = 1.1; engine.draw();
      const forest = engine.canvas.toDataURL();
      engine.time = 1.8; engine.draw();
      const movingForest = engine.canvas.toDataURL();
      engine.chapter = 1; engine.resetChapter(); engine.draw();
      const ruins = engine.canvas.toDataURL();
      engine.chapter = 2; engine.resetChapter(); engine.draw();
      const keep = engine.canvas.toDataURL();
      engine.won = true; engine.time = 3.1; engine.draw();
      const victory = engine.canvas.toDataURL();
      engine.time = 3.8; engine.draw();
      const movingVictory = engine.canvas.toDataURL();
      return { title: rec.title, chapters: window.IggyAdventure.chapters.length,
        canvas: [engine.canvas.width, engine.canvas.height], duplicateFocused, moved,
        enemyTookDamage,
        animatedForest: forest !== movingForest, distinctLandscapes: new Set([forest, ruins, keep]).size,
        animatedVictory: victory !== movingVictory };
    });
    equal(adventure.title, 'Legend of Iggy', 'adventure window title');
    equal(adventure.chapters, 3, 'distinct adventure chapters');
    equal(adventure.canvas.join('x'), '960x540', 'cinematic canvas dimensions');
    check(adventure.duplicateFocused, 'opening the adventure twice reuses its window and loop');
    check(adventure.moved, 'player movement responds to input');
    check(adventure.enemyTookDamage, 'bark attack damages a nearby enemy');
    check(adventure.animatedForest, 'forest details animate between frames');
    equal(adventure.distinctLandscapes, 3, 'each chapter renders a distinct landscape');
    check(adventure.animatedVictory, 'victory scene has animated details');
    results.push('Legend of Iggy opens, moves, attacks, and animates chapter and victory scenes');

    const academy = await page.eval(() => {
      window.CyberPC.WM.close('iggy-adventure');
      const rec = window.CritterAcademy.open(window.CyberPC);
      window.__academy = rec;
      return { title: rec.title, tracks: document.querySelectorAll('.pc-academy-card').length,
        names: Array.from(document.querySelectorAll('.pc-academy-card h3')).map((n) => n.textContent) };
    });
    equal(academy.title, 'Critter Academy', 'academy title');
    equal(academy.tracks, 8, 'all eight learning tracks are present');
    for (const track of ['Maths Mountain', 'Reading & Spelling', 'Science Safari', 'World Explorer',
      'History Time Machine', 'Memory Meadow', 'Creative Studio', 'Typing Trail']) {
      check(academy.names.includes(track), 'missing learning track ' + track);
    }
    await page.setViewport({ width: 390, height: 844 });
    const mobileColumns = await page.eval(() =>
      getComputedStyle(document.querySelector('.pc-academy-grid')).gridTemplateColumns.split(' ').length);
    equal(mobileColumns, 2, 'mobile Academy uses a compact two-column layout');
    await page.setViewport({ width: 1280, height: 900 });

    const math = await page.eval(() => {
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Maths Mountain');
      card.querySelector('button').click();
      const question = document.querySelector('.pc-academy-question').textContent;
      const m = question.match(/What is (\d+) ([+\-×÷]) (\d+)\?/);
      let answer;
      if (m[2] === '+') answer = Number(m[1]) + Number(m[3]);
      else if (m[2] === '-') answer = Number(m[1]) - Number(m[3]);
      else if (m[2] === '×') answer = Number(m[1]) * Number(m[3]);
      else answer = Number(m[1]) / Number(m[3]);
      const input = document.querySelector('.pc-academy-answer'); input.value = String(answer);
      document.querySelector('.pc-academy-activity > .pc-academy-btn').click();
      return { feedback: document.querySelector('.pc-academy-feedback').textContent,
        score: window.__academy.academy.progress.points, completed: window.__academy.academy.progress.tracks.math };
    });
    check(math.feedback.includes('That’s right!'), 'math accepts a correct answer with feedback');
    equal(math.score, 5, 'correct answer awards points once');
    equal(math.completed, 1, 'correct answer advances track progress');

    const brain = await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Memory Meadow');
      card.querySelector('button').click();
      const cards = document.querySelectorAll('.pc-academy-memory-card');
      cards[0].click(); cards[1].click();
      return { cards: cards.length, moves: document.querySelector('.pc-academy-memory-status').textContent,
        revealed: cards[0].textContent !== '?' && cards[1].textContent !== '?' };
    });
    equal(brain.cards, 8, 'memory activity creates four pairs');
    check(brain.moves.includes('Moves: 1'), 'memory activity counts moves');
    check(brain.revealed, 'memory cards reveal their critter pictures');
    results.push('academy tracks, math rewards, and memory activity work');

    const typing = await page.eval(() => {
      window.CyberPC.WM.close('academy');
      const rec = window.CritterAcademy.open(window.CyberPC);
      window.__academy = rec;
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Typing Trail');
      card.querySelector('button').click();
      const text = document.querySelector('.pc-academy-typing-target').textContent;
      const input = document.querySelector('.pc-academy-typing-input'); input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      Array.from(document.querySelectorAll('.pc-academy-activity > .pc-academy-btn')).find((b) => b.textContent === 'Check typing').click();
      return { feedback: document.querySelector('.pc-academy-feedback').textContent,
        disabled: input.disabled, wins: rec.academy.progress.tracks.typing };
    });
    check(typing.feedback.includes('Great practice!'), 'typing validates the entered sentence');
    check(typing.disabled, 'successful typing attempt cannot repeatedly claim rewards');
    equal(typing.wins, 1, 'typing progress is saved');
    results.push('typing practice validates and rewards accurate work');
  } finally {
    await page.close();
    await teardown();
  }
  console.log('PASS ' + results.join('\nPASS '));
})().catch(async (error) => { await teardown(); console.error(error); process.exitCode = 1; });
