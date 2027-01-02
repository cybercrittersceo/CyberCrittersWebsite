import { launch, newPage } from './harness/cdp.mjs';
import { createHash } from 'node:crypto';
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
    const bundle = app === 'academy' ? 'critter-academy.min.js' : 'iggy-adventure.min.js';
    check(index.includes(bundle),
      'the site must load the ' + app + ' application');
    const builtBundle = readFileSync(join(ROOT, bundle));
    check(builtBundle.length > 0,
      'the production bundle for ' + app + ' must exist');
    if (app === 'iggy-adventure') {
      const token = createHash('md5').update(builtBundle).digest('hex').slice(0, 12);
      check(index.includes(bundle + '?v=' + token),
        'the home page must use the current game bundle hash');
    }
  }
  results.push('CritterOS and the home page register both new apps');
  const { browser, close } = await launch({ width: 1280, height: 900 });
  closeBrowser = close;
  const page = await newPage(browser, { width: 1280, height: 900 });
  try {
    await browser.send('Emulation.setEmulatedMedia',
      { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, page.sessionId);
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
      const reducedMotion = engine.reducedMotion;
      engine.burst(200, 120, 20, '#aaffff');
      const reducedMotionParticleCount = engine.particles.length;
      engine.particles = [];
      const x = engine.player.x;
      engine.keys.arrowright = true; engine.update(0.1); engine.keys.arrowright = false;
      const moved = engine.player.x > x;
      engine.player.x = 280; engine.player.facing = 1;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true, cancelable: true }));
      const dashKeyWorks = engine.player.dash > 0;
      window.dispatchEvent(new KeyboardEvent('keyup', { key: 'c', bubbles: true }));
      const dashStart = engine.player.x;
      engine.update(0.1);
      const dashed = engine.player.x > dashStart + 50 && engine.player.invuln > 0;
      const dashCooldown = engine.player.dashCooldown > 0;
      engine.player.dash = 0;
      engine.player.x = 400; engine.player.facing = 1;
      const hp = engine.enemies[0].hp; engine.startAttack(); engine.update(0.13);
      const enemyTookDamage = engine.enemies[0].hp === hp - 1;
      engine.chapter = 0; engine.resetChapter();
      const attackNames = window.IggyAdventure.attacks.join(',');
      const attackControls = ['attack', 'claw', 'pounce', 'howl'].every((name) =>
        engine.controls.querySelector('[data-action="' + name + '"]'));
      const clawTarget = engine.enemies[0];
      engine.player.x = clawTarget.x - 55; engine.player.y = 430; engine.player.facing = 1;
      engine.player.attackCooldown = 0; engine.player.attackReady = true; engine.player.invuln = 10;
      const clawHp = clawTarget.hp;
      engine.controls.querySelector('[data-action="claw"]').dispatchEvent(
        new Event('pointerdown', { bubbles: true, cancelable: true }));
      const clawTouchWorks = engine.player.attackKind === 'claw';
      engine.update(0.2);
      const clawsDamage = clawTarget.hp < clawHp;
      engine.player.x = clawTarget.x - 150; engine.player.y = 430; engine.player.vy = 0;
      engine.player.attack = 0; engine.player.attackCooldown = 0; engine.player.attackReady = true;
      engine.player.pounce = 0; clawTarget.knockback = 0;
      const pounceStart = engine.player.x, pounceHp = clawTarget.hp;
      engine.startAttack('pounce'); engine.update(0.18);
      const pounceMovesAndHits = engine.player.x > pounceStart + 50 && clawTarget.hp < pounceHp;
      engine.chapter = 0; engine.resetChapter();
      const howlTarget = engine.enemies[0];
      engine.player.x = howlTarget.x - 90; engine.player.y = 430; engine.player.facing = 1;
      engine.player.overdrive = 100; engine.player.attack = 0; engine.player.attackCooldown = 0;
      engine.player.attackReady = true; engine.player.invuln = 10;
      engine.draw();
      const howlHp = howlTarget.hp;
      engine.controls.querySelector('[data-action="howl"]').dispatchEvent(
        new Event('pointerdown', { bubbles: true, cancelable: true }));
      const howlStarted = engine.player.attackKind === 'howl';
      const howlConsumesCharge = howlStarted && engine.player.overdrive === 0 && engine.player.overdriveTime > 0;
      engine.update(0.3);
      const howlHitsNearbyFoe = howlTarget.hp < howlHp;
      const crystalCount = engine.crystals;
      engine.player.x = 260; engine.player.y = 430; engine.update(0.01);
      const saved = JSON.parse(localStorage.getItem(window.IggyAdventure.saveKey));
      const crystalSaved = engine.crystals === crystalCount + 1
        && saved.crystals === engine.crystals && saved.chapter === engine.chapter;
      const groveBoss = engine.enemies.find((enemy) => enemy.boss);
      engine.player.x = groveBoss.x - 80; engine.player.facing = 1;
      engine.player.overdriveTime = 0;
      engine.player.attack = 0; engine.player.attackCooldown = 0; engine.player.attackReady = true;
      const guardedHp = groveBoss.hp;
      engine.startAttack(); engine.update(0.13);
      const guardBlocksBark = groveBoss.hp === guardedHp;
      engine.player.attack = 0; engine.player.attackCooldown = 0;
      engine.player.attackReady = true; engine.player.hitThisAttack = false;
      groveBoss.vulnerable = true; engine.startAttack(); engine.update(0.13);
      const exposedCoreTakesDamage = groveBoss.hp === guardedHp - 1;
      engine.chapter = 1; engine.resetChapter();
      const echoBoss = engine.enemies.find((enemy) => enemy.boss);
      engine.bossAttack(echoBoss, engine.player);
      const echoVolley = engine.projectiles.length;
      engine.chapter = 2; engine.resetChapter();
      const wardenBoss = engine.enemies.find((enemy) => enemy.boss);
      engine.bossAttack(wardenBoss, engine.player);
      const wardenWave = engine.projectiles.length;
      const bosses = window.IggyAdventure.stages.map((stage) => stage.boss);
      engine.chapter = 0; engine.resetChapter();
      const musicButton = engine.controls.querySelector('[data-action="music"]');
      musicButton.click(); const musicOff = !engine.music.enabled && musicButton.getAttribute('aria-pressed') === 'false';
      musicButton.click(); const musicOn = engine.music.enabled && musicButton.getAttribute('aria-pressed') === 'true';
      engine.music.pause();
      const oldContext = engine.music.context, oldTone = engine.music.tone, oldPad = engine.music.choirPad;
      const oldNextTime = engine.music.nextTime, oldStep = engine.music.step;
      let melodyNotes = 0, choirNotes = 0;
      engine.music.context = { state: 'running', currentTime: 0, destination: {} };
      engine.music.nextTime = 0.04; engine.music.step = 0;
      engine.music.tone = () => { melodyNotes++; };
      engine.music.choirPad = (notes) => { choirNotes = notes.length; };
      engine.music.schedule();
      engine.music.context = oldContext; engine.music.tone = oldTone; engine.music.choirPad = oldPad;
      engine.music.nextTime = oldNextTime; engine.music.step = oldStep;
      engine.music.start();
      const fantasyHarmony = choirNotes === 3 && melodyNotes > 0
        && window.IggyAdventure.musicStyle === 'original-fantasy-choir-synth';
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
        reducedMotion, reducedMotionParticleCount,
        attackNames, attackControls, clawTouchWorks, clawsDamage, pounceMovesAndHits,
        howlConsumesCharge, howlHitsNearbyFoe, fantasyHarmony,
        enemyTookDamage, crystalSaved, bosses, dashKeyWorks, dashed, dashCooldown, guardBlocksBark,
        exposedCoreTakesDamage, echoVolley, wardenWave, musicOff, musicOn,
        animatedForest: forest !== movingForest, distinctLandscapes: new Set([forest, ruins, keep]).size,
        animatedVictory: victory !== movingVictory };
    });
    equal(adventure.title, 'Legend of Iggy', 'adventure window title');
    equal(adventure.chapters, 6, 'distinct adventure chapters');
    equal(adventure.canvas.join('x'), '960x540', 'cinematic canvas dimensions');
    check(adventure.duplicateFocused, 'opening the adventure twice reuses its window and loop');
    check(adventure.moved, 'player movement responds to input');
    check(adventure.reducedMotion && adventure.reducedMotionParticleCount < 20,
      'reduced-motion preference limits decorative effects without disabling gameplay');
    check(adventure.enemyTookDamage, 'bark attack damages a nearby enemy');
    equal(adventure.attackNames, 'bark,claw,pounce,howl', 'the game offers a four-move combat kit');
    check(adventure.attackControls, 'all combat moves have touch-accessible controls');
    check(adventure.clawTouchWorks, 'the claw button triggers its move through pointer input');
    check(adventure.clawsDamage, 'the close-range paw strike damages an enemy');
    check(adventure.pounceMovesAndHits, 'pounce propels Iggy forward and hits enemies');
    check(adventure.howlConsumesCharge && adventure.howlHitsNearbyFoe,
      'charged Cyber Howl spends overdrive and damages nearby foes');
    check(adventure.fantasyHarmony, 'the original fantasy score schedules melody and a three-note choir pad');
    check(adventure.crystalSaved, 'crystal and chapter progress persist in the existing save slot');
    equal(adventure.bosses.join(', '), 'Bramblebyte Guardian, Echo Sentinel, Static Warden, Glacial Leviathan, Cinder Colossus, Chrono Archon',
      'each stage has its own boss identity');
    check(adventure.dashKeyWorks, 'C keyboard input triggers the dash action');
    check(adventure.dashed && adventure.dashCooldown, 'dash moves quickly, grants brief invulnerability, and enters cooldown');
    check(adventure.guardBlocksBark, 'boss defenses block bark until the core is exposed');
    check(adventure.exposedCoreTakesDamage, 'bark damages the boss core during its exposed window');
    equal(adventure.echoVolley, 3, 'Echo Sentinel attacks with a three-orb spread');
    equal(adventure.wardenWave, 2, 'Static Warden attacks with a two-sided ground wave');
    check(adventure.musicOff && adventure.musicOn, 'original background music can be muted and resumed');
    check(adventure.animatedForest, 'forest details animate between frames');
    equal(adventure.distinctLandscapes, 3, 'each chapter renders a distinct landscape');
    check(adventure.animatedVictory, 'victory scene has animated details');
    results.push('Legend of Iggy opens, moves, attacks, and animates chapter and victory scenes');

    await page.setViewport({ width: 390, height: 844 });
    const combatControlsFit = await page.eval(() => {
      const controls = document.querySelector('.pc-adventure-controls');
      const bounds = controls.getBoundingClientRect();
      return Array.from(controls.querySelectorAll('button')).every((button) => {
        const rect = button.getBoundingClientRect();
        return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1;
      });
    });
    check(combatControlsFit, 'combat buttons wrap inside the mobile game window');
    await page.setViewport({ width: 1280, height: 900 });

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

    await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'World Explorer');
      card.querySelector('button').click();
    });
    const mapSetup = await page.eval(() => {
      const stage = document.querySelector('.pc-academy-map-activity');
      const regions = Array.from(stage.querySelectorAll('.pc-academy-map-region'));
      const wrong = regions.find((region) => region.dataset.continent !== stage.dataset.target);
      wrong.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return { regions: regions.length, target: stage.dataset.target,
        feedback: stage.querySelector('.pc-academy-feedback').textContent,
        points: window.__academy.academy.progress.points,
        nextVisible: !stage.querySelector('.pc-academy-next').hidden };
    });
    equal(mapSetup.regions, 7, 'interactive map presents all seven continents');
    check(mapSetup.feedback.startsWith('Good try!'), 'map gives a useful explanation for an incorrect selection');
    equal(mapSetup.points, 5, 'incorrect map selection does not award points');
    check(mapSetup.nextVisible, 'map allows another round after feedback');
    const mapAnswer = await page.eval(() => {
      document.querySelector('.pc-academy-map-activity .pc-academy-next').click();
      const stage = document.querySelector('.pc-academy-map-activity');
      const target = stage.dataset.target;
      const region = stage.querySelector('[data-continent="' + target + '"]');
      region.focus();
      region.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return { feedback: stage.querySelector('.pc-academy-feedback').textContent,
        score: window.__academy.academy.progress.points,
        wins: window.__academy.academy.progress.tracks.geography,
        disabled: region.getAttribute('aria-disabled') };
    });
    check(mapAnswer.feedback.startsWith('That’s right!'), 'keyboard map selection is accepted with a learning fact');
    equal(mapAnswer.score, 10, 'correct map selection awards one set of points');
    equal(mapAnswer.wins, 1, 'map progress is saved to the geography track');
    equal(mapAnswer.disabled, 'true', 'answered map regions cannot claim repeat rewards');
    results.push('World Explorer teaches continent locations through an accessible interactive map');

    await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'History Time Machine');
      card.querySelector('button').click();
    });
    const timelineSetup = await page.eval(() => {
      const list = document.querySelector('.pc-academy-timeline');
      const rows = Array.from(list.children);
      const order = rows.map((row) => row.dataset.event);
      const chronological = rows.slice().sort((a, b) => Number(a.dataset.year) - Number(b.dataset.year)).map((row) => row.dataset.event);
      if (order.join(',') === chronological.join(',')) rows[0].querySelector('[data-direction="down"]').click();
      document.querySelector('.pc-academy-timeline-check').click();
      return { eventCount: rows.length, feedback: document.querySelector('.pc-academy-feedback').textContent,
        points: window.__academy.academy.progress.points,
        controlsLabeled: rows.every((row) => Array.from(row.querySelectorAll('button')).every((button) => button.getAttribute('aria-label'))) };
    });
    equal(timelineSetup.eventCount, 5, 'history timeline contains five dated events');
    check(timelineSetup.feedback.startsWith('Almost!'), 'incorrect timeline order provides corrective guidance');
    equal(timelineSetup.points, 10, 'incorrect timeline does not award points');
    check(timelineSetup.controlsLabeled, 'timeline move controls have accessible names');
    const timelineAnswer = await page.eval(() => {
      const list = document.querySelector('.pc-academy-timeline');
      const chronological = Array.from(list.children).sort((a, b) => Number(a.dataset.year) - Number(b.dataset.year)).map((row) => row.dataset.event);
      chronological.forEach((id, destination) => {
        let current = Array.from(list.children).findIndex((row) => row.dataset.event === id);
        while (current > destination) {
          list.querySelector('[data-event="' + id + '"] [data-direction="up"]').click();
          current--;
        }
      });
      document.querySelector('.pc-academy-timeline-check').click();
      return { feedback: document.querySelector('.pc-academy-feedback').textContent,
        points: window.__academy.academy.progress.points,
        wins: window.__academy.academy.progress.tracks.history,
        disabled: document.querySelector('.pc-academy-timeline-check').disabled };
    });
    check(timelineAnswer.feedback.startsWith('Timeline complete!'), 'chronological timeline receives completion feedback');
    equal(timelineAnswer.points, 15, 'solved timeline awards one set of points');
    equal(timelineAnswer.wins, 1, 'timeline completion advances history progress once');
    check(timelineAnswer.disabled, 'completed timeline cannot repeatedly claim rewards');
    results.push('History Time Machine supports accessible timeline ordering and one-time rewards');

    await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Reading & Spelling');
      card.querySelector('button').click();
      Array.from(document.querySelectorAll('.pc-academy-reading-options button')).find((b) => b.textContent.includes('Read the Moonpetal story')).click();
    });
    const readingStart = await page.eval(() => ({
      story: document.querySelector('.pc-academy-story-text').textContent,
      choices: document.querySelectorAll('.pc-academy-reading-story .pc-academy-choice').length
    }));
    check(readingStart.story.includes('Moonpetal Forest'), 'reading adventure opens with a story passage');
    equal(readingStart.choices, 3, 'story presents three comprehension choices');
    const readingMiss = await page.eval(() => {
      const choice = Array.from(document.querySelectorAll('.pc-academy-reading-story .pc-academy-choice')).find((b) => b.textContent !== 'Beside the reeds');
      choice.click();
      return { feedback: document.querySelector('.pc-academy-feedback').textContent,
        points: window.__academy.academy.progress.points,
        disabled: Array.from(document.querySelectorAll('.pc-academy-reading-story .pc-academy-choice')).every((b) => b.disabled) };
    });
    check(readingMiss.feedback.includes('last sentence'), 'reading feedback points to a story clue');
    equal(readingMiss.points, 15, 'incorrect reading answer awards no points');
    check(readingMiss.disabled, 'answer choices lock after the feedback is shown');
    const readingStory = await page.eval(() => {
      const answer = (text) => Array.from(document.querySelectorAll('.pc-academy-reading-story .pc-academy-choice')).find((b) => b.textContent === text).click();
      document.querySelector('.pc-academy-reading-next').click();
      answer('They stepped across steady stones together');
      document.querySelector('.pc-academy-reading-next').click();
      answer('Iggy helping a friend and finding a safe way home');
      const finalFeedback = document.querySelector('.pc-academy-feedback').textContent;
      document.querySelector('.pc-academy-reading-next').click();
      return { finalFeedback, points: window.__academy.academy.progress.points,
        wins: window.__academy.academy.progress.tracks.reading,
        spellingAvailable: Array.from(document.querySelectorAll('.pc-academy-reading-options button')).some((b) => b.textContent.includes('Practice spelling')) };
    });
    check(readingStory.finalFeedback.startsWith('That’s right!'), 'story comprehension receives explanatory feedback');
    equal(readingStory.points, 25, 'correct story choices award points once');
    equal(readingStory.wins, 2, 'reading story progress is saved per correct scene');
    check(readingStory.spellingAvailable, 'spelling practice remains available after the story');
    const spelling = await page.eval(() => {
      Array.from(document.querySelectorAll('.pc-academy-reading-options button')).find((b) => b.textContent.includes('Practice spelling')).click();
      return !!document.querySelector('.pc-academy-scramble');
    });
    check(spelling, 'existing word-and-spelling practice remains intact');
    results.push('Reading trail adds a comprehension story while preserving spelling practice');

    await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Science Safari');
      card.querySelector('button').click();
      Array.from(document.querySelectorAll('.pc-academy-reading-options button')).find((b) => b.textContent.includes('water-cycle lab')).click();
    });
    const waterCycle = await page.eval(() => {
      const button = (text) => Array.from(document.querySelectorAll('.pc-academy-water-lab button')).find((b) => b.textContent.includes(text));
      const readState = () => ({ status: document.querySelector('.pc-academy-water-status').textContent,
        feedback: document.querySelector('.pc-academy-water-lab .pc-academy-feedback').textContent,
        points: window.__academy.academy.progress.points });
      const initial = readState();
      button('Cool the cloud').click();
      const needsWater = readState();
      button('Add sunlight').click();
      const warming = readState();
      button('Add sunlight').click();
      const evaporation = readState();
      button('Cool the cloud').click();
      const rainfall = readState();
      button('Cool the cloud').click();
      const noRepeatReward = readState();
      return { initial, needsWater, warming, evaporation, rainfall, noRepeatReward,
        scienceWins: window.__academy.academy.progress.tracks.science };
    });
    check(waterCycle.initial.status.includes('Creek: 4 drops'), 'water cycle begins with a visible creek supply');
    check(waterCycle.needsWater.feedback.includes('Warm some creek water first'), 'cloud cannot rain before water vapor forms');
    check(waterCycle.warming.feedback.includes('warming'), 'first sunlight step warms the water');
    check(waterCycle.evaporation.feedback.includes('evaporates'), 'additional sunlight models evaporation');
    check(waterCycle.rainfall.feedback.includes('condensed'), 'cooling models condensation and rainfall');
    check(waterCycle.rainfall.status.includes('Creek: 4 drops'), 'rain returns water to the creek');
    equal(waterCycle.rainfall.points, 30, 'completed water cycle awards one set of points');
    equal(waterCycle.noRepeatReward.points, 30, 'repeating an empty-cloud action cannot claim another reward');
    equal(waterCycle.scienceWins, 1, 'water cycle completion advances science progress');
    results.push('Science Safari models warming, evaporation, condensation, and rainfall');

    const scienceQuiz = await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Science Safari');
      card.querySelector('button').click();
      Array.from(document.querySelectorAll('.pc-academy-reading-options button')).find((b) => b.textContent.includes('science quiz')).click();
      return document.querySelectorAll('.pc-academy-choices .pc-academy-choice').length;
    });
    equal(scienceQuiz, 4, 'science quiz activity remains available alongside the simulation');

    const brain = await page.eval(() => {
      document.querySelector('.pc-academy-back').click();
      const card = Array.from(document.querySelectorAll('.pc-academy-card')).find((n) => n.querySelector('h3').textContent === 'Memory Meadow');
      card.querySelector('button').click();
      const cards = document.querySelectorAll('.pc-academy-memory-card');
      cards[0].click(); cards[1].click();
      return { cards: cards.length, moves: document.querySelector('.pc-academy-memory-status').textContent,
        revealed: cards[0].textContent !== '?' && cards[1].textContent !== '?',
        announced: cards[0].getAttribute('aria-label') === cards[0].textContent + ' memory card' };
    });
    equal(brain.cards, 8, 'memory activity creates four pairs');
    check(brain.moves.includes('Moves: 1'), 'memory activity counts moves');
    check(brain.revealed, 'memory cards reveal their critter pictures');
    check(brain.announced, 'memory card labels announce the revealed critter');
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
