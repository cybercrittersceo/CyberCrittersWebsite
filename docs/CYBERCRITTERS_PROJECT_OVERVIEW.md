# CyberCritters developer handoff

This checkout began at CyberCrittersWebsite main revision `5596685`. CyberCritters.net teaches security through a virtual pet room, interactive simulations, games and published reporting. The slogan is “Secure Your Paw!”

## Running the project

Use Node 22 and Chrome for the tested setup. Install locked dependencies with `npm ci`. Start the static site from the checkout root with `python3 -m http.server 8765 --bind 127.0.0.1`. Open http://127.0.0.1:8765/ and allow Three.js to load from jsDelivr. If Chrome drops concurrent requests on macOS, increase the Python server backlog.

```sh
python3 -c 'import http.server as h; h.ThreadingHTTPServer.request_queue_size=256; h.test(HandlerClass=h.SimpleHTTPRequestHandler,port=8765,bind="127.0.0.1")'
```

In a second shell, use the same origin for all pages. Storage and anonymous identity are origin-specific. Set CHROME_BIN if Chrome is outside the default macOS path.

```sh
export BASE=http://127.0.0.1:8765
node --test tests/{visitor,admin-auth,comment-moderation,blog-reader,critter-design}.test.mjs
SHOTS=shots/iggy node tests/tour.test.mjs
for suite in cabinet-games lounge-games lounge article-editor clearance attractions site-integration
do
  node "tests/$suite.test.mjs"
done
```

The individual commands avoid the broad Chrome process cleanup in tests/run.sh. The Python server cannot execute Vercel functions. The tour test uses a clean browser, mocked Firebase responses and mocked comment mutations. Use a local Vercel runtime with isolated credentials for end-to-end backend work. Never test writes against production data.

## How the room works

- index.html loads precompiled Tailwind, crib.css, pcos.css, external scripts and Three.js 0.160 via import map. bootstrap.js registers sw.js. events.js connects existing data-ev handlers. Preserve vercel.json security headers and the hashes of inline blocks.
- crib.js owns CRITTER_DB, the window manager, pet care, BITZ, claimOnce, audio, settings, blog UI and simulated commands. The main save is `cybercritters_crib_save_v1`. Preserve claimed reward IDs, unlocked pets and settings.
- crib3d.js builds the room, loads assets from models, textures and hdri, and registers interactive pick roots in `crib3d.objects`. Each has a tooltip and an action. The shared animation frame advances rigs, transport, train, rover, drone, lighting and rendering. The shipped revision includes orbit, presets, zoom, train and free-roam controls. The guide never invokes them. Preserve measured clearances and test picking through the default view.
- The live sculpted rigs take precedence over installed GLBs. Iggy-Byte, Blizzard-Bolt and Bram-Core are the exceptions: meshy-critters.js loads models/critters/{iggybyte,kodavolt,bramcore}-meshy.glb (the team's Meshy sculpts, built by tools/critter-gen/meshy-dog.mjs and meshy-bear.mjs) and gives them the same joints, so animateRig() drives them like the others. The tour guide wears its own copy of Iggy. Their sculpted versions remain the fallback. Check them with tests/meshy-critters.test.mjs. The display names and save IDs are Iggy-Byte (iggybyte, Boston Terrier), Blizzard-Bolt (kodavolt, white Shepsky), Bram-Core (bramcore, bear), Spike-Node (spikenode, hedgehog), Geddy-Spaghetti (gettyspaghetti, tabby) and Hamster-Plumber (hamster). Never rename saved IDs to match changed display names.

## Games and desktop

arcade.js keeps scores and payout history in `cybercritters_arcade_v1`. Its cabinet order is invaders, breaker, snake, pong, maze and classic. The physical pinball, racing and foosball stations use pinball, racer and foos. attract3d.js owns pool, hoops and darts. lounge.js connects command windows, floorplan, racing setup, activity center, smart table, bar, collectibles, library, soldering, printing, claw, Smash, network and tower defense. Keep physical games separate from the cabinet menu.

pcos.js and pcos.css implement CritterOS, including boot, windows, Explorer, article shortcuts, settings and notes. The guest filesystem uses IndexedDB (cybercritters_pc__guest) with browser fallback and legacy migration. Only visitor notes may be deleted. Preserve built-in files and the deletion guard.

The CritterOS Legend of Iggy game is `iggy-adventure.js` (separate from the 62-second cinematic short). It is a three-stage, side-scrolling cyber-fantasy brawler with the black-and-white circuit-armored Boston Terrier, stage-specific bosses, a saved crystal total and chapter, bark/claw-combo/pounce attacks, a crystal- and hit-charged Cyber Howl, boss telegraphs and exposed-core windows, and a short invulnerable dash. It reduces decorative particles and atmospheric motion when the system requests reduced motion. Its original Web Audio fantasy score layers a sustained choir-like synth pad, melody, high chimes and bass; it is an original composition, not a transcription of a game soundtrack. Keep the existing `critteros_iggy_adventure_v1` save key and `IggyAdventure.open()` entry point.

## Content, identity and security

The room and editorial pages use data/articles.json, data/iggy-tips.json and data/adoptions.json. site.js manages reading, editing, browser caches, publication through GitHub and article comments. See BLOG_PUBLISHING.md and FIREBASE_COMMENTS.md alongside the current code. Article IDs are stable. Use a real article URL with its id query parameter.

visitor.js reads the existing `cybercritters_anon_identity` record and `cybercritters_comment_auth_v2` session metadata. It serializes creation with Web Locks when supported, falls back to synchronous local access and keeps a memory fallback if storage is denied. The room calls visitorName() only. Article code retains the in-flight auth promise, refresh and anonymous sign-in. Once authenticated, commentVisitor(uid) rereads the identity and reconciles only its private key. The local nickname survives that transition. This is browser-local, without cross-device linking.

Firestore reads provide shared comments. Writes go through api/comments.mjs with server-side Firebase identity verification and moderation. firestore.rules denies direct writes. api/admin-auth.mjs handles administrator sessions separately. api/gif-search.mjs proxies GIF searches. Never use an anonymous UID or local UI unlock flag as admin authorization. Keep server secrets and tokens out of logs and UI.

manifest.webmanifest, sw.js, offline.html and .well-known/assetlinks.json support installation and Android association. The worker uses network-first page and feed requests, bounded runtime caching and avoids API and large media caching. A cold offline browser cannot reliably load this 3D room.

## Iggy guide

index.html loads tour.js separately from Three.js. After scene readiness, crib3d.js connects the foreground presenter. Without WebGL, a ten-second fallback enables text-only navigation. The panel lives in index.html and tour.css. Start from the welcome, the Iggy Tutorial shortcut above Cyber Blog, the mobile Tutorial pill beside Apps or the taskbar. Maybe Later, Skip, Close and Pause save different outcomes where appropriate. Reloading a running tour offers resume. Finish records completion. Launching again after completion or skipping starts a replay.

The local key `cybercritters_tour:<nickname>` stores version, status, current stop ID, completed IDs and update time. Missing objects are logged and the corresponding explanation stays available as text. A removed current ID falls back to the first available stop. Storage denial limits progress to this visit. The nickname is a public label, never an authorization credential. The guide makes no backend writes.

Iggy is a large on-screen presenter. Keep his paws in place on the illuminated base. tour-guide.js creates one instance of the existing sculpted Boston Terrier with independent joints. The main render loop draws him in a foreground Three.js scene with a separate orthographic lens. It reuses the room renderer, saves and restores viewport and scissor state, and leaves the visitor camera untouched. The guide turns, nods, blinks, raises a paw, moves his jaw during dialogue and reacts when the visitor returns. When the active pet is Iggy, his habitat model is temporarily hidden while the speaker is visible. Other pets keep animating. No navigation grid or room walking is involved.

The tour is text only. There is no spoken narration. tour.js plays audio/iggy-bark.mp3 once for each new line, except after returning from Try it or while the boombox volume is zero. train-sound.js loops audio/train-loop.mp3 quietly while Packet Express moves and fades it out under full-screen apps. Jaw animation follows a timed gesture scaled to the length of the current line, without phoneme synchronization. Reduced motion limits the gestures. A temporary outline and projected label indicate each attraction. Off-screen targets use directional cues. Room objects can be partly occluded depending on camera settings.

tour-stops.js maps stable IDs to object names and optional window actions. Try It delegates to the room. Existing first-use rewards can apply when visitors explicitly activate equipment. No tour rewards are minted. The observer suspends dialogue while windows and game shells are open. Test new shells for pause and return. Do not start a second animation loop, move the camera or change object materials.

## Route in this revision

1. Secure your paw! (critter)
2. Meet the crew (habitat)
3. A little TLC (domeToyBone)
4. Teleporter pod (pod)
5. Boot CritterOS (monitorMain)
6. Security library (wooden_bookshelf_worn)
7. Blog and Iggy Tips (monitorMain)
8. News around the globe (feeder)
9. Inside the rig (pcTower)
10. Pocket computers (pixel9ProGraphene)
11. Pip-Iggy 3000 (critterCoPipIggy)
12. Security operations (monitorSide)
13. Firewalls and switches (netRack)
14. Cyber-Deck (holoPedestal)
15. Eyes in the sky (drone)
16. Ground patrol (rover)
17. Packet Express (ceilingTrain)
18. Electronics lab (workshop)
19. 3D print lab (printer)
20. Retro arcade (arcade)
21. Cyberball 2099 (pinball)
22. Cyber GP (cybergpRig)
23. Table football (foosball)
24. Lounge 8-ball (poolTable)
25. Twin hoops (hoopsCab)
26. Tungsten 301 (dartsWall)
27. Firewall Tower Defense (cinemaWall)
28. Critter Smash Melee (gameCubeStation)
29. Critter claw (clawMachine)
30. Agility center (petMat)
31. Critter coolers (miniBar)
32. Smart lounge (loungeDisplay)
33. Boombox (boombox)
34. The collection (trophyTower)
35. Decor Studio (wallPad)
36. Adoption spotlight (adoptSpotlightStand)
37. Find the community (socialSign)
38. Find your way (habitat)
39. Tour complete! (critter)

## Validation and limits

The browser suite samples the presenter in the shared WebGL render pass to verify stationary horizontal position and moving joints. It exercises all 39 entries, including the 37 optional interactions. It uses a fresh Chrome profile and reloads within the profile. It checks Maybe Later, Back, Pause, reload and resume, active pet handling, completion, nickname reconciliation, mock comment editing and deletion, mobile touch, reduced motion, rewards, camera position and script errors. Data from production users is never needed. The test opens games and closes them without completing each game. The tour does not pay BITZ. The existing hardware inspector (+10), rover (+15), whistle (+15) and pinball (+20) first-use handlers gave a new test visitor 60 BITZ in total. A repeat rover opening paid zero.

The added room scripts and stylesheet total approximately 28 KB uncompressed, excluding HTML and the small changes in existing scripts. The guide uses one cached sculpt, with at most one additional animated animal while another pet is selected. It reuses the room frame and canvas bounds. Tour controls, motion and markers stop when suspended. Frame rate and GPU memory on physical phones have not been profiled.

### Baseline comparison from the first implementation

The 30 Node tests passed, including four new identity tests. Cabinet games, lounge games, lounge UI and article editor passed. Three older suites failed on both a clean archive of 5596685 and the updated checkout. No tests were relaxed.

| Suite | Clean archive | Updated checkout | What remains |
| --- | --- | --- | --- |
| clearance | Aborted | Aborted | Expects 20 or more rover waypoints. This revision has nine. |
| attractions | 9/12 | 9/12 | Legacy positions, framing of pool and back bar, and old cinema handler expectations. |
| site-integration | 14/19 | 15/19 | Train movement assertion, dome toy picking, missing lounge prop reference and two static-server Vercel analytics 404s. Cache hash check now passes. |

Preserve these results as context. Recheck actual geometry and intent before changing the older expectations. The automated checks do not prove every possible camera angle, pet transition, obstacle or third-party service is working. The accessibility checks use Chrome mobile emulation and keyboard-accessible controls. No physical device or screen-reader audit was performed.

### Changed files

- New implementation files are visitor.js, tour.js, tour-guide.js, tour-stops.js and tour.css.
- index.html adds dialogue, marker elements and a taskbar control. crib3d.js supplies the rig and frame hooks. crib.js adds the volume-controlled cue and cleans up one obsolete portrait comment. Animal geometry is unchanged.
- site.js imports the shared visitor functions. article.html, article-editor.html, blog.html, faq.html, history.html, privacy.html and team.html load it as a module. Refresh query hashes when these dependencies change.
- New support files are tests/visitor.test.mjs, tests/tour.test.mjs, AGENTS.md and this overview. Screenshots are local, under the existing ignored shots/iggy directory.

### Screenshot index

[Welcome](../shots/iggy/welcome.png) · [Presenter](../shots/iggy/presenter.png) · [Second companion](../shots/iggy/companion.png) · [PC marker](../shots/iggy/highlight.png) · [Boot](../shots/iggy/desktop.png) · [Controls](../shots/iggy/controls.png) · [Arcade demo](../shots/iggy/demo.png) · [Resume](../shots/iggy/resumed.png) · [Completion](../shots/iggy/completion.png) · [Returning visitor](../shots/iggy/returning.png) · [Mobile](../shots/iggy/mobile.png)
