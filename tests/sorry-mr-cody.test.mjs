/* End-to-end behavioural & secret tests for Sorry Mr. Cody! 3D Arcade,
 * the upgraded Pinball3D board, shared CyberSecrets vault, and room wiring.
 */
import { launch, newPage } from './harness/cdp.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const results = [];
let group = '';
function describe(n) { group = n; }
async function it(name, fn) {
  try { await fn(); results.push({ group, name, ok: true }); }
  catch (e) { results.push({ group, name, ok: false, err: e.message }); }
}
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m || 'eq'}: expected ${b}, got ${a}`); };
const ok = (v, m) => { if (!v) throw new Error(m || 'expected truthy'); };
const gt = (a, b, m) => { if (!(a > b)) throw new Error(`${m || 'gt'}: expected > ${b}, got ${a}`); };

let _close = null;
const teardown = async () => { if (_close) { const f = _close; _close = null; try { await f(); } catch {} } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { teardown().then(() => process.exit(130)); });

(async () => {
  describe('cache tokens');
  await it('index.html ?v= tokens match every bundled file on disk', async () => {
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
    const bad = [];
    for (const m of html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))\?v=([a-f0-9]+)"/g)) {
      const [, file, tok] = m;
      const raw = readFileSync(join(ROOT, file));
      const buf = Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
      const want = createHash('md5').update(buf).digest('hex').slice(0, tok.length);
      if (want !== tok) bad.push(`${file}: token ${tok} != ${want}`);
    }
    if (bad.length) throw new Error(bad.join(' | '));
  });

  const { browser, close } = await launch({ headless: true, width: 1440, height: 900, gpu: false });
  _close = close;
  const page = await newPage(browser, { width: 1440, height: 900 });
  await page.goto(BASE + '/index.html');
  await page.waitFor(() => window.CyberArcade && window.CyberSecrets && window.CyberAttract3D && window.SorryMrCodyAPI && window.CyberTrophyModels,
    { timeout: 120000, label: 'arcade + pinball + sorry-mr-cody' });

  describe('shared vault & menu invariants');
  await it('CyberArcade lists Sorry Mr. Cody right alongside the rest of the arcade games', async () => {
    const r = await page.eval(() => ({
      menu: window.CyberArcade.menuOrder(),
      hasSorry: !!window.CyberArcade.games.sorrycody,
      hidden: !!(window.CyberArcade.games.sorrycody && window.CyberArcade.games.sorrycody.hidden),
      sec: window.CyberSecrets.counts(),
      models: window.CyberSecrets.MODELS.length,
      relics: window.CyberSecrets.COLLECTIBLES.length,
      secrets: window.CyberSecrets.SECRETS.length
    }));
    eq(r.menu.join(','), 'invaders,breaker,snake,pong,maze,classic,sorrycody', 'menu order');
    eq(r.hasSorry, true, 'sorrycody registered');
    eq(r.hidden, false, 'sorrycody visible in arcade menu with the rest');
    eq(r.models, 10, '10 unlockable 3D models');
    eq(r.relics, 14, '14 hidden collectibles');
    eq(r.secrets, 12, '12 discoverable secrets');
  });

  describe('Sorry Mr. Cody 3D gameplay & secrets');
  await it('builds a full playable 3D living room, Boston Terrier Mr. Cody, and distinct Max & Leo', async () => {
    const r = await page.eval(() => {
      window.CyberSecrets.resetAll();
      const g = new window.SorryMrCodyAPI.Game({ attract: false });
      let meshes = 0;
      g.scene.traverse((o) => { if (o.isMesh) meshes++; });
      const info = {
        meshes,
        codyRig: !!g.cody.mesh.userData.rig,
        maxRig: !!g.brothers[0].mesh.userData.rig,
        leoRig: !!g.brothers[1].mesh.userData.rig,
        maxName: g.brothers[0].name,
        leoName: g.brothers[1].name,
        cushions: g.cushions.length,
        relicCount: Object.keys(g.relicMeshes).length,
        hasCouch: !!g.scene.getObjectByName('heroCouch')
      };
      g.dispose();
      return info;
    });
    gt(r.meshes, 80, 'rich 3D living room geometry');
    eq(r.codyRig, true, 'Mr. Cody articulated rig');
    eq(r.maxRig, true, 'Max articulated rig');
    eq(r.leoRig, true, 'Leo articulated rig');
    eq(r.cushions, 3, '3 bouncy cushions');
    eq(r.relicCount, 7, '7 hidden house collectibles');
    eq(r.hasCouch, true, 'hero couch exists');
  });

  await it('jumps onto couch shouting "Sorry Mr. Cody!", restarts chase on jump-off, and triggers secrets', async () => {
    const r = await page.eval(() => {
      window.CyberSecrets.resetAll();
      const g = new window.SorryMrCodyAPI.Game({ attract: false });
      const max = g.brothers[0];
      // Land on couch!
      max.x = 0; max.z = -1.65; max.y = 0.7; max.jumping = true; max.vy = -1.5;
      g.onLandOnCouch(max);
      const afterCouch = {
        onCouch: max.onCouch,
        round: g.round,
        escapes: g.escapes,
        mult: g.mult,
        score: g.score,
        bubble: g.bubbles[0] ? g.bubbles[0].text : '',
        dogState: g.cody.state
      };
      // Jump off couch -> restarts chase!
      g.brotherJump(max);
      const afterOff = { onCouch: max.onCouch, jumping: max.jumping, dogState: g.cody.state };
      // Test interactive secrets: lamp 3x disco, clock midnight, TV ch. 9, couch stomp 3x, B-O-N-E biscuit rain!
      g.interactProp('lamp'); g.interactProp('lamp'); g.interactProp('lamp');
      const discoOn = g.discoT > 0;
      g.interactProp('clock');
      const midnightOn = g.midnightT > 0;
      g.interactProp('tv'); g.interactProp('tv');
      const tvSecret = g.tvChannel === 2;
      g.interactProp('chest');
      g.interactProp('couch'); g.interactProp('couch'); g.interactProp('couch');
      'BONE'.split('').forEach((ch) => g.onSecretKey(ch));
      const ufoOn = g.ufoT > 0;
      const rainCount = g.biscuitRain.length;
      const decoyOk = g.tossDecoy(max);
      // Step chase AI briefly
      for (let i = 0; i < 40; i++) g.step(1 / 60, null);
      const sv = window.CyberSecrets;
      const out = {
        afterCouch, afterOff, discoOn, midnightOn, tvSecret, ufoOn, rainCount, decoyOk,
        secDisco: sv.hasSecret('sec_disco_lamp'),
        secMidnight: sv.hasSecret('sec_midnight_clock'),
        secTv: sv.hasSecret('sec_tv_channel'),
        secStomp: sv.hasSecret('sec_couch_stomp'),
        secCode: sv.hasSecret('sec_code_cody'),
        modGrandpa: sv.hasModel('grandpa_cody'),
        modGoblin: sv.hasModel('couch_goblin'),
        modUfo: sv.hasModel('ufo_saucer'),
        modGeddy: sv.hasModel('geddy_cat'),
        codyMoved: Math.hypot(g.cody.vx, g.cody.vz) > 0.01 || g.cody.anim > 0
      };
      g.dispose();
      return out;
    });
    eq(r.afterCouch.onCouch, true, 'brother landed on couch');
    eq(r.afterCouch.round, 2, 'round escalated');
    eq(r.afterCouch.escapes, 1, 'escape counted');
    gt(r.afterCouch.score, 0, 'dare points banked');
    ok(/SORRY MR\. CODY/i.test(r.afterCouch.bubble), 'shouted Sorry Mr. Cody! bubble: ' + r.afterCouch.bubble);
    eq(r.afterCouch.dogState, 'COUCH_WAIT', 'Mr. Cody waits impatiently by couch');
    eq(r.afterOff.onCouch, false, 'jumped off couch');
    eq(r.afterOff.dogState, 'LOCKED_ON', 'chase restarted');
    eq(r.discoOn, true, 'lamp 3x activated disco zoomies');
    eq(r.midnightOn, true, 'clock activated midnight zoomies');
    eq(r.tvSecret, true, 'TV switched to secret channel 9');
    eq(r.ufoOn, true, 'B-O-N-E triggered UFO biscuit rain');
    gt(r.rainCount, 5, 'golden biscuits fell');
    eq(r.decoyOk, true, 'squeaky decoy tossed');
    eq(r.secDisco && r.secMidnight && r.secTv && r.secStomp && r.secCode, true, 'all Sorry Mr. Cody secrets persisted');
    eq(r.modGrandpa && r.modGoblin && r.modUfo && r.modGeddy, true, 'unlockable 3D models persisted');
    eq(r.codyMoved, true, 'Mr. Cody actively animates & chases');
  });

  describe('Pinball 3D upgraded secrets & pop-ups');
  await it('triggers flipper codes, C-O-D-Y bank, secret bumpers, trapdoor, trifecta & shared trophies', async () => {
    const r = await page.eval(() => {
      window.CyberSecrets.resetAll();
      const pb = new window.CyberAttract3D.classes.Pinball3D();
      // Flipper code 1: L L R R L R -> SORRY MR. CODY MODE!
      ['L', 'L', 'R', 'R', 'L', 'R'].forEach((s) => pb.recordFlip(s));
      const sorryActive = pb.sorryModeT > 0;
      const codyOpen = pb.codyBankOpen;
      const bumpersOpen = pb.secretBumpersOpen;
      const trapOpen = pb.trapdoor.open;
      const popupCody = pb.popupModel && pb.popupModel.id;
      // Flipper code 2: R L R L R R -> DISCO DUCK MODE! (rareCd prevents immediate back-to-back ramp spam!)
      ['R', 'L', 'R', 'L', 'R', 'R'].forEach((s) => pb.recordFlip(s));
      const discoActive = pb.discoT > 0;
      const rareCooldownHeld = pb.popupModel && pb.popupModel.id === 'boston_os_box';
      // Reset rare cooldown explicitly to verify Royal Duckie emergence on the next rare trigger
      pb.rareCd = 0;
      ['R', 'L', 'R', 'L', 'R', 'R'].forEach((s) => pb.recordFlip(s));
      const popupDuck = pb.popupModel && pb.popupModel.id;
      // Hyper Trifecta combo
      pb.trifecta.leftRampT = pb.t;
      pb.trifecta.bladeT = pb.t;
      pb.codyBank.forEach((x) => { x.hit = true; });
      pb.checkTrifecta();
      const trifectaDone = pb.trifecta.done;
      const popupGolden = pb.popupModel && pb.popupModel.id;
      // UFO cameo
      pb.triggerUfoFlyover();
      const ufoVisible = pb.pbUfo && pb.pbUfo.visible;
      // Test Interactive Launch Ramp + ball hit right into the rare emerged 3D object!
      pb.rareRampY = 0.0;
      const hitBefore = pb.rareHits;
      const scoreBeforeHit = pb.score;
      const b = pb.balls[0];
      b.inLane = false; b.x = -0.02; b.z = 0.22; b.vx = 0; b.vz = -1.8; b.rail = null; b.railT = 0;
      for (let i = 0; i < 45; i++) pb.step(1 / 60, window.CyberAttract3D.testInput());
      const rareHitTriggered = pb.rareHits > hitBefore;
      const rareScoreGained = pb.score > scoreBeforeHit;
      const hud = pb.hud();
      const sv = window.CyberSecrets;
      const out = {
        sorryActive, codyOpen, bumpersOpen, trapOpen, popupCody,
        discoActive, rareCooldownHeld, popupDuck, trifectaDone, popupGolden, ufoVisible, hud,
        rareHitTriggered, rareScoreGained,
        rareCatalogCount: pb._rareCatalog().length,
        hasHatch: !!pb.rareHatch, hasRamp: !!pb.rareRamp,
        score: pb.score, mult: pb.mult,
        starCount: pb.starSwitches.length,
        relicCount: pb.pbRelics.length,
        secSorry: sv.hasSecret('sec_pb_sorry'),
        secDisco: sv.hasSecret('sec_pb_disco'),
        secTrifecta: sv.hasSecret('sec_pb_trifecta'),
        secUfo: sv.hasSecret('sec_pb_ufo'),
        modGold: sv.hasModel('golden_cody'),
        modDuck: sv.hasModel('sir_quacks'),
        modUfo: sv.hasModel('ufo_saucer')
      };
      pb.dispose();
      return out;
    });
    eq(r.sorryActive, true, 'L-L-R-R-L-R triggered Sorry Mr. Cody mode');
    eq(r.codyOpen, true, 'C-O-D-Y targets opened');
    eq(r.bumpersOpen, true, 'secret pop-up bumpers opened');
    eq(r.trapOpen, true, 'bonus trapdoor opened');
    eq(r.popupCody, 'boston_os_box', "Rare Boston-O's object popup appeared");
    eq(r.discoActive, true, 'R-L-R-L-R-R triggered Disco mode');
    eq(r.rareCooldownHeld, true, '90s rare cooldown prevented immediate ramp spam');
    eq(r.popupDuck, 'golden_duck', 'Rare Royal Duckie object popup appeared after cooldown');
    eq(r.trifectaDone, true, 'Hyper Trifecta completed');
    eq(r.popupGolden, 'prism_phoenix', 'Mythic Prism Phoenix popup appeared');
    eq(r.rareCatalogCount, 10, '10 varied rare 3D object/creature models');
    eq(r.hasHatch && r.hasRamp, true, 'split floor hatch and interactive ramp built');
    eq(r.rareHitTriggered && r.rareScoreGained, true, 'ball rode interactive ramp into rare object and scored reward');
    eq(r.ufoVisible, true, 'UFO flyover appeared');
    eq(r.starCount, 5, '5 star rollover switches');
    eq(r.relicCount, 7, '7 hidden pinball relics');
    eq(r.secSorry && r.secDisco && r.secTrifecta && r.secUfo, true, 'pinball secrets persisted');
    eq(r.modGold && r.modDuck && r.modUfo, true, 'pinball 3D trophy unlocks persisted');
    ok(r.score >= 15000, 'combo + secret scoring works: ' + r.score);
  });

  await it('supports 4 difficulties, countdown timer, independent Jacob/Michael survival & continuous day/night unaffected by couch jumps', async () => {
    const r = await page.eval(() => {
      const api = window.SorryMrCodyAPI;
      const diffs = api.DIFF_ORDER.map((id) => ({
        id, base: api.DIFFICULTIES[id].codyBase, goal: api.DIFFICULTIES[id].goalSec, lives: api.DIFFICULTIES[id].lives, react: api.DIFFICULTIES[id].reaction
      }));
      const g = new api.Game({ attract: false, difficulty: 'hard' });
      const jacob = g.brothers[0], mike = g.brothers[1];
      const t0 = g.dayTime;
      const startLeft = g.timeLeft;
      const startJacobLives = jacob.lives;
      // Couch jump MUST advance round without altering dayTime!
      jacob.x = 0; jacob.z = -1.65; jacob.y = 0.7; jacob.jumping = true; jacob.vy = -1.5;
      g.onLandOnCouch(jacob);
      const afterCouchDayTime = g.dayTime;
      // Tag Michael repeatedly down to 0 lives -> Michael caught, Jacob COMPLETELY unaffected!
      for (let k = 0; k < 5; k++) { mike.invT = 0; g.tagBrother(mike); }
      const mikeCaught = mike.caught;
      const jacobSafe = jacob.lives === startJacobLives && g.over === false && g.lives === startJacobLives;
      // Rescue Michael with high-five!
      jacob.onCouch = false; jacob.jumping = false; jacob.caught = false;
      jacob.x = mike.x + 0.1; jacob.z = mike.z + 0.1;
      for (let i = 0; i < 60; i++) g.step(1 / 60, null);
      const afterStepDayTime = g.dayTime;
      const timerMoved = g.elapsed > 0.8 && g.timeLeft < startLeft;
      const rescued = !mike.caught && g.rescues >= 1;
      // Verify Hypernova Pinball3D redesign features
      const pb = new window.CyberAttract3D.classes.Pinball3D();
      const pbInfo = {
        sideLeds: pb.sideLedMats.length,
        rareCorners: pb.rareCornerMats.length,
        hasUnderglow: !!pb.underglowMat,
        hasLaserShield: !!pb.saveLaserMat,
        hasOverheadBar: !!pb.overheadBarMat
      };
      pb.dispose();
      g.dispose();
      return {
        diffs, t0, afterCouchDayTime, afterStepDayTime,
        mikeCaught, jacobSafe, rescued, timerMoved, pbInfo
      };
    });
    eq(r.diffs.length, 4, '4 difficulty settings');
    ok(r.diffs[0].base < r.diffs[1].base && r.diffs[1].base < r.diffs[2].base && r.diffs[2].base < r.diffs[3].base, 'Cody speed scales across Easy/Normal/Hard/Extreme');
    ok(Math.abs(r.afterCouchDayTime - r.t0) < 0.0001, 'couch jump NEVER shifts day/night time');
    ok(r.afterStepDayTime !== r.afterCouchDayTime, 'day/night time advances continuously');
    eq(r.mikeCaught, true, 'Michael enters caught/rescue state when out of lives');
    eq(r.jacobSafe, true, 'Jacob is unaffected and keeps playing when Michael is caught');
    eq(r.rescued, true, 'high-five revives Michael');
    eq(r.timerMoved, true, 'elapsed and countdown timer advance smoothly');
    eq(r.pbInfo.sideLeds, 16, '16 Hypernova addressable side LEDs');
    eq(r.pbInfo.rareCorners, 4, '4 rare vault hatch corner strobe beacons');
    eq(r.pbInfo.hasUnderglow && r.pbInfo.hasLaserShield && r.pbInfo.hasOverheadBar, true, 'Hypernova underglow, laser save shield & overhead LED bar built');
  });

  await it('live UI shell opens Sorry Mr. Cody and Trophy Viewer cleanly with zero console errors', async () => {
    const r = await page.eval(() => {
      const opened = window.openSorryMrCody();
      const st = window.sorryMrCodyState();
      window.openCyberSecretsVault('mr_cody');
      const vaultOpen = document.getElementById('cc-secrets-modal').classList.contains('on');
      window.closeSorryMrCody();
      const modal = document.getElementById('cc-secrets-modal');
      if (modal) modal.classList.remove('on');
      return { opened, st, vaultOpen };
    });
    eq(r.opened, true, 'shell opened');
    eq(r.st.open, true, 'state reports open');
    eq(r.vaultOpen, true, 'trophy vault modal opened');
    const errs = page.errors.filter((e) => !/favicon|ERR_|_vercel/.test(e));
    if (errs.length) throw new Error('console errors: ' + errs.slice(0, 4).join(' | '));
  });

  await it('3D room removes sorryCodyCabinet while preserving clawMachine and Boston-O\'s shelf', async () => {
    await page.waitFor(() => window.crib3d && window.crib3d.ready, { timeout: 240000, label: 'crib3d ready' });
    const r = await page.eval(() => {
      const objs = window.crib3d.objects;
      const cab = objs.get('sorryCodyCabinet');
      const claw = objs.get('clawMachine');
      const shelf = objs.get('holoDisplay');
      const hasBostonOs = !!(shelf && shelf.getObjectByName('BostonOs_Centerpiece_Scene'));
      const hasOldBox = !!(shelf && shelf.getObjectByName('Cereal_Box_BostonOs'));
      const hasDog = !!(shelf && shelf.getObjectByName('Cartoon_Boston_Terrier'));
      const loveOpened = typeof window.openCodyLoveModal === 'function' ? window.openCodyLoveModal() : false;
      const loveText = document.getElementById('cody-love-modal')?.textContent || '';
      document.getElementById('cody-love-modal')?.classList.remove('on');
      const g2 = new window.SorryMrCodyAPI.Game({ attract: false });
      const broNames = g2.brothers.map((b) => b.name).join(',');
      g2.dispose();
      const noPlay2 = !document.querySelector('#sorry-cody [data-a="play2"]');
      const noSwitch = !document.querySelector('#sorry-cody [data-k="switch"]');
      return {
        cabRemoved: !cab,
        clawExists: !!claw,
        hasBostonOs, hasOldBox, hasDog,
        loveOpened, loveText, broNames, noPlay2, noSwitch
      };
    });
    eq(r.cabRemoved, true, 'sorryCodyCabinet removed from 3D room');
    eq(r.clawExists, true, 'clawMachine preserved in 3D room');
    eq(r.hasBostonOs && r.hasOldBox && r.hasDog, true, "Boston-O's centerpiece, box & pup mounted on shelf");
    eq(r.loveOpened && /Cody Will Always Love You/i.test(r.loveText), true, '2D Cody love modal opens cleanly');
    eq(r.broNames, 'JACOB,MICHAEL', 'brothers renamed to Jacob and Michael');
    eq(r.noPlay2 && r.noSwitch, true, 'Player 2 and switch buttons removed');
  });

  try { await page.close(); } catch {}
  await teardown();

  let last = '', pass = 0, fail = 0;
  for (const r of results) {
    if (r.group !== last) { console.log('\n  ' + r.group.toUpperCase()); last = r.group; }
    if (r.ok) { pass++; console.log('    ok   ' + r.name); }
    else { fail++; console.log('    FAIL ' + r.name + '\n         ' + r.err); }
  }
  console.log('\n  ' + pass + ' passed, ' + fail + ' failed, ' + results.length + ' total\n');
  process.exit(fail ? 1 : 0);
})().catch(async (e) => {
  console.error('suite crashed: ' + (e && e.stack || e));
  await teardown();
  process.exit(1);
});
