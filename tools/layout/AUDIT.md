# Luxury Arcade Lounge — physical build audit

Written for: the CyberCritters.net developer.

> Historical snapshot of the original lounge build. Several prop positions have
> since changed; use `PLACEMENT.md` and the live `attractions`/`clearance` tests
> for current coordinates, visibility and collision results.

Every position below was **measured from the live scene**, never estimated.
`tools/layout/measure-room.mjs` boots the real room and dumps a world box for
every object plus the live camera matrices. `tools/layout/plan-space.mjs
--probe` then answers, for a candidate box: does it collide in 3D, how much of
it lands inside the fixed camera's frame, and what does it cover up.
`tools/layout/PLACEMENT.md` is the plan that came out of that, written **before**
any geometry existed.

The previous pass added panels and re-used existing objects, and the room did
look almost unchanged. That was the wrong answer to the brief. This pass adds
seventeen objects made of real meshes.

---

## A. Physically visible 3D objects added — 17 objects, 12 attractions

All figures measured by `tests/attractions.test.mjs` through the live camera at
the reference 1600x900 window. "In frame" is the share of the object's own
projected rectangle that lands inside the frame; "size" is its share of frame
width x height.

### Gaming zone (right flank)

| Object | World centre | Height | Meshes / tris | In frame | Size | Opens |
|---|---|---|---|---|---|---|
| **Pool table** | 4.83, 2.16 | 1.45 | 39 / 1900 | 64% | 20% x 44% | `openCyberArcadeGame('pool')` |
| **Cyber GP cockpit** | 5.00, 0.88 | 1.20 | 38 / 1164 | 91% | 17% x 35% | `openCyberGP()` |
| **Foosball table** | 5.72, -2.33 | 1.05 | 120 / 3852 | 100% | 11% x 23% | `openCyberArcadeGame('foos')` |
| **Basketball cabinet** | 5.56, -3.40 | 1.93 | 47 / 1808 | 100% | 11% x 31% | `openCyberArcadeGame('hoops')` |
| **Neon dartboard** | 4.68, -3.77 | 0.95 | 15 / 1608 | 100% | 7% x 14% | `openCyberArcadeGame('darts')` |
| **Cinema gaming wall** | 5.25, -3.67 | 1.61 | 25 / 552 | 90% | 18% x 28% | `openCinemaWall()` |
| **Trophy cabinet** | 5.70, -1.52 | 1.58 | 31 / 1648 | 100% | 8% x 26% | `openCollectibles()` |
| **Collectible shelf** | 5.20, -3.73 | 0.34 | 19 / 264 | 94% | 14% x 9% | `openCollectibles()` |

What each one is actually built from:

- **Pool table** — carcass on four legs with brass feet, green felt bed, four
  cushion rails, six pockets with nets, a broken rack of eight balls plus a cue
  ball, a triangle on the rail, two cues leaning on the corner, under-rail LED.
- **Cyber GP cockpit** — RGB floor platform, chassis rails and cross member,
  bucket seat with bolsters, headrest and harness straps, wheel deck, rimmed
  steering wheel with spokes and an LED arc, gear shifter with knob, three-pedal
  box, and a curved ultrawide on a mast whose screen faces the camera and runs
  an **animated chase-cam race preview** (road, kerbs, rival cars, lap and speed
  HUD). The preview is a canvas animation; clicking the rig opens the real
  Cyber Racer.
- **Foosball table** — cabinet on four legs, felt pitch with centre circle and
  markings, eight rods carrying 23 player figures in cyan and pink, handles both
  ends, the ball, score sliders on the end rail, ball-return cup, base glow.
- **Basketball cabinet** — base cabinet with lit side stripes, tilted ball-return
  ramp with two balls in the trough, **two** backboards with glass, lit squares,
  rims and nets, mounting arms, upright mast, marquee header with seven chasing
  bulbs, twin score panels.
- **Neon dartboard** — wall cabinet panel, a real 20-wedge board face drawn to a
  canvas (doubles, trebles, numbers, outer bull and bull), a **glowing LED
  surround** that pulses, a wire surround ring, three darts stuck in the board
  with lit flights, and a score strip.
- **Cinema gaming wall** — two-layer backlit wash, bezel, 1.62 x 0.96 screen
  running an **animated four-channel attract loop**, angled acoustic fins,
  soundbar with nine drivers and an LED, and a console shelf carrying two
  consoles with lit indicators and a controller.
- **Trophy cabinet** — lit floor case, three glass-fronted shelves with cups,
  plates and figures, lit shelf edges, crown light.
- **Collectible shelf** — backlit wall unit, two shelves, seven window-boxed
  collectibles, a cup, pulsing lip.

### Lounge / bar (front left)

| Object | World centre | Height | Meshes / tris | In frame | Size | Opens |
|---|---|---|---|---|---|---|
| **Bar counter** | -3.00, 5.27 | 1.46 | 41 / 1480 | 94% | 13% x 30% | `openMiniBar()` |
| **Back-bar gantry** | -3.00, 5.03 | 0.96 | 78 / 2580 | 100% | 8% x 20% | `openMiniBar()` |
| **Bar stool** | -2.05, 5.62 | 0.83 | 6 / 708 | 100% | 6% x 16% | `openMiniBar()` |

- **Bar counter** — body with toe kick and front panelling, stone countertop,
  brass foot rail on uprights, under-counter LED, a **glass-door mini-fridge**
  with a lit interior and ten cans on two shelves, a **dual-tap dispenser** with
  two levers and a lit base, drip tray, a poured glass and a clean one, and a
  menu card. A **pouring animation** runs on a 7s loop: the left lever pulls,
  a stream runs for 1.8s, the glass fills, holds, and resets.
- **Back-bar gantry** — uprights and crown, backlit panel, **three illuminated
  shelves** carrying 20 bottles with lit label bands and five hanging stems,
  with a soft chase along the shelf edges.
- **Bar stool** — weighted base, column, brass foot ring, upholstered seat with
  an LED ring, low backrest.

### Pet agility area (open play floor, in front of the dome)

| Object | World centre | Height | Meshes / tris | In frame | Size | Opens |
|---|---|---|---|---|---|---|
| **Agility mat + bed + toys** | 0.91, 4.47 | 0.14 | 12 / 864 | 67% | 18% x 25% | `openAgilityCenter()` |
| **A-frame ramp** | 0.55, 4.10 | 0.48 | 13 / 156 | 100% | 9% x 16% | `openAgilityCenter()` |
| **Weave poles** | 1.35, 4.15 | 0.70 | 26 / 1012 | 100% | 6% x 16% | `openAgilityCenter()` |
| **Crawl tunnel** | 1.02, 4.82 | 0.51 | 9 / 2344 | 70% | 9% x 18% | `openAgilityCenter()` |
| **Ball launcher** | 1.64, 4.66 | 0.84 | 10 / 764 | 68% | 5% x 18% | `openAgilityCenter()` |

Turf mat with lane markings, a bolster **pet bed**, and **toys** (two balls and
a bone); a two-ramp **A-frame** with grip battens, contact-zone paint and an
apex bar; five banded **weave poles** on a base; a ribbed open **crawl tunnel**
with dark mouth rings; a **ball launcher** on a post with a glass hopper of
balls, a lit panel and an angled chute whose muzzle pulses.

### Lounge table

| Object | World centre | Height | Meshes / tris | In frame | Size | Opens |
|---|---|---|---|---|---|---|
| **Smart lounge display** | -0.25, 4.75 | 0.03 | 5 / 728 | 100% | 5% x 6% | `openLoungeTable()` |

An inset display on the coffee table's free bay, clear of the boombox already
standing there, running a live EQ with a climate row **labelled "SIM READINGS ·
NOT A SENSOR"**, plus a lit lip and a pulsing wireless charge pad.

**Count: 17 new objects, forming 12 distinct recognizable attractions**
(pool, racing cockpit, foosball, basketball, darts, cinema wall, mini-bar
counter + back bar, bar stool, trophy cabinet, collectible shelf, the agility
area as one five-piece set, and the lounge table display).

---

## B. Existing 3D objects visibly upgraded — none

I am not going to pad this category. **No existing object's geometry, scale,
position or material was changed in this pass.** The smart lounge display is a
*new* object resting on the existing `CoffeeTable_01`; the table's own mesh is
untouched. The interaction re-wiring from the earlier pass (the gamepad, the
coffee table, the fridge and the CRT gaining tooltips and lounge actions) is an
interaction change, not a visible upgrade, and belongs in neither A nor B.

---

## C. Application-only features — unchanged, still panel-only

These were already application-only and stay that way. None of them was counted
as a physical addition:

- **Interactive floorplan / minimap** (`openFloorplan`) — no physical object.
- **Smart lighting / decor studio** — reached from the existing wall panel
  (`wallPad`, a physical object added in the earlier pass).
- **The games themselves.** Every new cabinet opens a 2D game window. That is
  how the room's existing arcade has always worked; the cabinet is the physical
  object, the game is the application.
- **Side table near the lounge seating.** Asked for, not built — see below.

---

## Not built, with the measurements

**Side table beside the lounge seating.** Required footprint ~0.45 x 0.45.
Available space: the floor around `ArmChair_01` (x -2.44..-1.30, z -1.58..-0.46)
is inside the rover's route, which runs x -2.98..5.02, z -2.69..2.06 and needs
0.22 m of clearance. The remaining front-left floor is taken by `pinball`
(x -3.47..-2.01, z 3.48..4.58), the bar counter (x -3.76..-2.24, z 4.92..5.61),
the stool and `CoffeeTable_01` (x -1.75..0.05, z 3.87..5.63). The only gap is
x -3.9..-2.3 at z 5.7..6.0, which is 0.3 m deep and falls below the bottom of
frame. **Alternative:** drop the bar stool and put a 0.45 m side table at
(-2.05, 5.62) instead — it is the same verified spot. I chose seating over a
side table because the brief listed "seating/side tables" and the room had no
bar seating at all.

---

## Existing objects knowingly occluded — nothing removed, nothing resized

- `calathea_orbifolia_01` (floor planter, 0.31 m tall, x 4.23..6.06,
  z -1.20..0.06): 70% of its screen rectangle falls behind the racing cockpit
  and 24% behind the foosball table. It stays at full size in its original
  position. The right-mid pocket is the only floor that can host the cockpit.
- `modern_wooden_cabinet`: 22% behind the pool table.
- `CoffeeTable_01`: covers 20% of the bar counter. The counter is still 94% in
  frame and the gantry above it is unobstructed.

---

## Layout decisions that were measured, not guessed

- **The floor is the shell, not the walled box.** x -3.90..6.20, z -3.90..6.00 =
  100.0 m2, of which 38.4 m2 was free. An earlier analysis gridded only the
  7.8 x 7.8 box and concluded "the floor is full" — it had missed objects out to
  x 6.06 and z 5.63.
- **Heights descend toward the camera.** The 1.22 m cockpit stands *behind* the
  0.80 m pool table. The other way round, the cockpit buried the pool table
  about 80%.
- **Darts, cinema and basketball share one wall by stacking.** The only free run
  of back wall is x 4.35..6.20, 1.85 m wide — not enough for darts (0.80) beside
  a cinema screen (1.75). They do not share it side by side: the dartboard tops
  out at 1.93, the basketball cabinet at 1.93, and the cinema starts at 2.05.
- **The agility area is not in front of the dome.** That floor is free, but the
  `workshop` and `plushie` sit between it and the lens: an A-frame there measured
  **86% hidden** and a launcher **77% hidden**. The chosen column (x 0.2..1.8,
  z 3.9..4.9) is the nearest clear floor with an open sightline.
- **The back bar is free-standing, not wall-mounted.** The left wall at that z is
  at the extreme edge of frame — only 56% of a wall shelf there is in view — and
  running the bar along z collided with `pinball`.

---

## Constraints held

- **Room dimensions unchanged.** `ROOM = { w: 7.8, d: 7.8, h: 3.5 }`,
  `SHELL = { farX: 6.20, farZ: 6.00, h: 4.20 }` — untouched.
- **Camera unchanged and still fixed.** No orbit, no zoom, no free movement.
  Nothing new was added to `PROTECTED` or `PROTECTED_PROPS`, so the auto-fit
  cannot pull the camera back to accommodate a new prop — `tests/clearance.test.mjs`
  asserts this by reading both lists out of the source.
- **Nothing moved, removed or shrunk.** The dome, pod, arcade and Cyberball
  cabinets, electronics lab, plushie, coffee table, boombox, bookshelf,
  fireplace, gaming desk, ceiling train, drone, rover and room architecture are
  all exactly where they were.
- **Motion volumes clear**, measured per prop: rover route (closest new prop
  0.28 m, needs 0.22), ceiling train, and the drone oval.
- **No second economy and no farming.** Clicking all 17 attractions three times
  over leaves BITZ unchanged. There is no `window.appState`. The two lounge
  payouts remain the existing one-time `claimOnce` grants.
- **Nothing committed, pushed or deployed.** `HEAD` is still `2352b04`.

---

## Screenshots

In `shots/`, all captured from the real site in a browser by
`tools/layout/shoot.mjs` (which boots `index.html`, hides the site's own
windows so the shot is of the room, counts real painted frames, then grabs the
framebuffer):

| File | What it shows |
|---|---|
| `01-before-wide.png` | the room before this pass, at the shipped fixed camera |
| `02-after-wide.png` | the same camera, after |
| `03-gaming-pool-gp.png` | pool table and racing cockpit, race preview running on its monitor |
| `04-back-right.png` | cinema wall, dartboard, basketball cabinet, foosball, trophy cabinet |
| `05-minibar.png` | bar counter, mini-fridge, taps, back-bar gantry, stool |
| `06-agility.png` | mat, A-frame, weave poles, tunnel, ball launcher, bed and toys |
| `07-lounge-display.png` | the smart display inset in the coffee table |

The close-ups move the camera **for the headless capture only**. Nothing is
written back to the site and the shipped camera is untouched — `--cam/--look`
exist solely so a prop can be photographed from close range. (Aiming it took
two goes: the render loop calls `controls.update()` every frame, which ends in
`object.lookAt(target)` and snapped the heading straight back, so the first
batch of close-ups photographed the wrong corner. The capture now stubs
`lookAt` after aiming, in the headless process only.)

The two wide shots use the shipped camera with no override at all.

---

## Tests

| Suite | Result |
|---|---|
| `tests/lounge-games.test.mjs` | the four lounge cabinets and the arcade menu |
| `tests/lounge.test.mjs` | the lounge panels |
| `tests/clearance.test.mjs` | **8 / 8** — no mesh of any new prop overlaps anything, and measured gaps to train, drone and rover |
| `tests/attractions.test.mjs` | **12 / 12** — new: geometry is real, positioned as planned, inside the frame, clickable, wired to existing systems, mints nothing |
| `tests/site-integration.test.mjs` | the real site end to end |

It also caught a real bug this build introduced: `index.html` pins every script
with a `?v=<md5>` cache token, and growing `crib3d.js` left that token stale
(`0c65eb53b9` against a file hashing `ce8eeec6d0`). A returning visitor would
have been served the cached old room and seen none of this work. Token
refreshed; all 19 tokens across the seven pages now match their files.

Two test changes worth calling out, because both make the suite **stricter**,
not looser:

1. `clearance.test.mjs` now compares **mesh to mesh** with a group-box broad
   phase. Group boxes were giving false positives (`ceilingTrain` is a loop of
   track on thin posts, so its box is a near-room-sized slab of air) *and*
   would have hidden real ones, since a group box never tells you which part
   touched. The five genuine collisions in the first build — a floor marker in
   the rover's route, a lit ring inside the boombox, foosball handles in the
   rover route and in the trophy cabinet, backboard arms through the back wall,
   a backlight overhanging the wall's end — were all caught this way.
2. Its "inside the room" bound was wrong before and is corrected: it used
   `ROOM.w/2` on both axes, which calls the whole right-hand floor "outside the
   room". The walkable floor is the shell.
