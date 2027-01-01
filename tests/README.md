# Tests

Browser tests driven over the Chrome DevTools Protocol. They need the local
dev server running:

    python3 -m http.server 8765        # from the project root
    ./tests/run.sh                     # all browser suites

Point them elsewhere with `BASE=http://localhost:9000 ./tests/run.sh`.

Run the new adventure and learning hub checks on their own with:

    node tests/critters-apps.test.mjs

Run the standalone cinematic-short check with:

    node tests/legend-of-iggy-film.test.mjs

Run the CritterOS workspace identity and mobile layout check on its own with:

    node tests/pcos-app-suite.test.mjs

## Suites

| file | what it covers | page |
|---|---|---|
| `legend-of-iggy-film.test.mjs` | the real Legend of Iggy short, distinct scene renders, animation, captions, close/reopen, and fullscreen control | `legend-of-iggy-fixture.html` |
| `critters-apps.test.mjs` | Legend of Iggy movement, dash/invulnerability, three distinct telegraphing bosses, exposed-core combat, synthesized music toggle, animated chapter landscapes and victory; Critter Academy stories, science, maps, timeline, math, memory, typing, and mobile layout | `critters-apps-fixture.html` |
| `pcos-app-suite.test.mjs` | app identity, safety context, accessible names, window cleanup, and mobile bounds for all 31 built-in workspaces | `pcos-app-suite-fixture.html` |
| `cabinet-games.test.mjs` | the two cabinet games that belong to furniture: the original pseudo-3D CYBER RACER behind the cockpit's ignition, and the 2D 11-a-side foosball table (formation, all eight rods, the opponent, stuck-ball recovery at four frame rates, first to five both ways) | `fixture.html` |
| `lounge-games.test.mjs` | the three 3D lounge attractions (8-ball, twin-hoop, 301 darts), their difficulty gates, that each belongs to one piece of equipment and to no menu, and that they add no second economy | `attract3d-fixture.html` |
| `lounge.test.mjs` | the lounge features: Cyber GP, mini-bar, agility centre, lounge table, cinema wall, floorplan, smart lighting, collectibles | `lounge-fixture.html` |
| `clearance.test.mjs` | that the new room props physically fit: no mesh overlaps any existing object, and real measured gaps to the ceiling train, the drone's oval and the rover's route | `index.html` |
| `attractions.test.mjs` | that the Luxury Arcade Lounge attractions are REAL GEOMETRY: built from meshes, standing where the layout analysis put them, inside the fixed camera's frame, clickable, and wired to the systems that already existed | `index.html` |
| `site-integration.test.mjs` | the real site: cache tokens, six critter builds and roster labels, bounded article reading and complete close/reopen behavior, the arcade's own cabinets, 3D attractions, lounge props, and room interactions | `index.html` |
| `article-editor.test.mjs` | live writing stats, publish checklist, and accessible block reordering | `article-editor.html` |
| `blog-reader.test.mjs` | bounded embedded article sizing, persisted reader theme hooks, and accessible minimize/maximize/full-screen controls | source integration |
| `critter-design.test.mjs` | Hamster-Emily's glasses-and-fur portrait and clothing-free 3D model | source integration |
| `comment-moderation.test.mjs` | server moderation decisions, authenticated writes, rate/duplicate checks, and Firestore write denial | `/api/comments` |

The focused blog checks need Node.js 20 or newer and the repository dependencies
installed (`npm install`); run them with:

    node --test tests/blog-reader.test.mjs tests/comment-moderation.test.mjs tests/critter-design.test.mjs

The editor's browser checks run with the other browser suites in `tests/run.sh`.

Browser-driven suites default to Chrome. Set `CHROME_BIN` to a Chrome or
Chromium executable path when running them on another platform.

`attract3d-fixture.html` loads `arcade.js`, `attract3d.js` and `crib.css`,
and nothing else. The full site builds the whole 3D room first; under a
software renderer that made runs slow and made them fail intermittently in
ways that looked like flaky game logic but were really the page not finishing
loading. None of the three attraction engines touches the room — each owns its
own scene and camera — so the bare fixture is both faster and a truer unit
boundary. `site-integration.test.mjs` keeps the real page covered.

`fixture.html` is the same idea for `arcade.js` alone and is still used by
anything that needs the cabinet games without the attractions.

The attraction engines are driven through `step(dt, input)` with a detached
input map from `CyberAttract3D.testInput()`, so a test steps the simulation by
hand and never depends on a render frame rate or a real key event. Three
things in that suite are worth knowing about:

* **Every attraction opens on a difficulty gate, so a raw engine is frozen.**
  `new Pool3D()` comes up with `picking === true` and ignores aim and power
  until a setting is confirmed. The suite's `make(id, diffIdx)` sets `diffIdx`
  and taps `start` the way a visitor does, then clears `_fireLock`; the arrows
  wrap, so walking them to "the end" never terminates. `makeRaw(id)` returns
  the engine still sitting on its gate, which is what the gate's own tests
  want. A test that pokes `g.power` or `g.charging` directly is not measuring
  the game: both hoops and pool bind power to a sweeping meter now, and
  writing the field skips the only part that takes skill.
* **"A ball pushed up through the ring must not score"** has to be read the
  instant the ball clears the ring. Leave the simulation running and gravity
  brings it back down through, which is a real basket and makes the assertion
  meaningless.
* **One test projects by hand instead of rendering.** "A fresh table is aimed
  at the rack, and shows it" multiplies a ball's world position through the
  camera's `matrixWorldInverse` and `projectionMatrix` itself and checks the
  result lands inside normalised device coordinates. It is written that way
  because framing is not something physics can see: the pool table once
  opened aimed across its own width at a side cushion, with the eye so low
  that the rack sat above the horizon and off screen. Every physics test
  passed. Set the camera by hand in that test and it stops measuring anything.

`attractions.test.mjs` is the slow one, about four minutes, and all of it is
the room rendering in software: at 1600x900 with no GPU it paints roughly two
frames a second. Two things follow from that, and both are load-bearing.

* **Stopping the render loop is required, not best effort.** It used to try
  six times and carry on regardless; while the room was still booting all six
  failed silently and the whole second half ran against a live loop. Calling
  all seventeen prop actions is 185ms of JavaScript, but the evaluate that
  does it took 40 seconds to return and the next one 110, against a 180
  second CDP limit. Whichever assertions landed in a busy window timed out,
  and a different pair each run - which reads as a flake and is not one.
  Hence `settle()` after each sweep: it spends a call on getting the page to
  answer, so the backlog lands there instead of inside an assertion.
* **The 1600x900 window is the measurement.** It is tempting to shrink it,
  and it does make the suite fast. It also changes every framing figure: at
  800x450, the same 16:9 aspect, `poolTable` reads 73% on screen instead of
  64% and `petMat` 82% instead of 67%. The fit is not aspect-only, so a
  smaller window quietly lowers the bar this suite exists to hold.

`lounge-fixture.html` does the same for `lounge.js`: it loads the real
`crib.css`, `arcade.js` and `lounge.js`, but stands in for `crib.js` and
`crib3d.js` with **recording stubs**. Because the stubs record every call,
these tests assert that a feature drove the site's own hook with the right
argument — that a lighting scene really called `setCrib3DTheme`, that an
agility station really called `playCritterAction` — rather than only that a
button exists. The stub room also lets a test move an object and prove the
floorplan follows it, which is how "generated from the live scene" is
actually verified.

`clearance.test.mjs` answers a different question from the rest: not "does
the feature work" but "does it fit". The room was already full, so any new
prop has to be proved not to clip anything. It boots the real room once,
computes a world-space box for every registered object by walking the actual
mesh geometry, and checks the new props against all of them. The three moving
systems are measured against the constants in `crib3d.js` — `TRACK`,
`DRONE_PATH`, `ROVER_ROUTE` — read out of the source at run time, so widening
the drone's oval or moving the rail makes this test fail instead of leaving it
passing on stale numbers. It is its own file precisely so it can be re-run in
a couple of minutes after nudging a prop, without the fourteen-test
integration suite.

## What these tests are for

The games are only worth having if they are real games, so the tests check
behaviour rather than presence: that a struck ball actually picks up speed,
that a cushion turns a ball back, that a shot has to fall *through* the ring
to count, and that a dart scores the value of the ring it actually landed in.

Several assert the negative case, because that is where an arcade game is
easiest to fake:

- idling never scores, in any of the games
- coming up through the net from below is not a basket
- a ball driven into the side wall beside the goal mouth is not a goal
- a dart that lands off the board adds nothing, and still costs a dart
- the LED ring lights only from a scoring hit, never from a throw
- none of the games credit BITZ themselves - that stays with the shell's
  existing one-win reward

## Gotchas

- **Always tear Chrome down.** Orphaned debug browsers pile up fast and the
  next run then fails at launch, which reads as a flaky test but is a leaked
  process. Both suites close on every exit path. To clear strays by hand:
  `ps aux | grep '[C]hrome' | grep 'user-data-dir=.*cdp-' | awk '{print $2}' | xargs kill -9`
- **Step games by hand, do not wait on frames.** Headless software rendering
  runs at well under 1 fps here. The tests call `update(dt)` directly, so they
  are deterministic and fast regardless of render speed.
- **Mind what else moves.** The foosball rods track the ball on their own, so
  a test that steps too long can have a rod-man intercept the ball and change
  the result. Keep positional tests to the few frames they actually need.
- **The foosball opponent only has two hands.** It drives the rod nearest the
  ball plus its keeper; the other two hold a neutral line and cannot swing.
  A test that wants a particular CPU rod to play the ball has to park the ball
  on *that rod's own lane* — 26px to one side can leave a neighbour closer,
  and the rod under test then correctly does nothing. Measure the peak slide,
  not the final one: once the ball is gone the rod drifts back to its rest
  line, so a before/after reading of a rod that went out, swung and came home
  is zero.
- **Close lounge panels between heavy checks on the real page.** Each open
  panel runs its own draw loop; eight of them on top of the 3D render loop
  saturate the main thread under a software renderer and later evaluations
  time out. `site-integration.test.mjs` calls `closePanels()` first for this
  reason.
- **The 3D page needs a quiet machine.** `site-integration.test.mjs` renders
  the room in software. When the box is loaded it can drop below one frame
  per ten seconds, and a motion check that waits on wall-clock then samples a
  single frame and calls a moving train stopped. That test polls the frame
  counter and only judges movement once it has four frames; if it reports
  that too few frames rendered, that is the machine, not the room.
- **`playSfx` swallows unknown names.** It builds an oscillator and never
  starts it, so a mistyped sound is silent rather than an error. `lounge.js`
  once asked for `'error'`, which does not exist. A test now pins every sound
  the lounge asks for to the names `crib.js` actually branches on.
- **A coincident face is not a collision.** A wall-mounted plate's back face
  can land exactly on the wall plane, and two boxes that merely touch share a
  zero-volume intersection. `clearance.test.mjs` allows 1mm before it calls
  an overlap an overlap.
- **A group's bounding box is the wrong shape to collide against.**
  `ceilingTrain` is a loop of track on thin posts, so its box is a slab over
  most of the room and almost all of it is air: against that box, every piece
  of furniture under the loop reads as a collision. The cinema wall and the
  basketball cabinet tripped the same way — the cinema's box reaches down to
  its console shelf, the cabinet's reaches up to its marquee, and the boxes
  cross in a corner where neither has any geometry. `clearance.test.mjs` now
  uses group boxes only as a broad phase to pick candidate pairs, then
  compares the actual meshes.
- **Measure drift from the group's origin, not its bounding box.** A leaning
  pool cue or a foosball handle pushes a bounding box 10cm off centre without
  the piece having moved at all.
- **Some props are meant to rest on another object.** The lounge display sits
  on the coffee table. `clearance.test.mjs` keeps an explicit `RESTS_ON` list
  and still bounds the contact, so resting on a table passes but sinking into
  it does not.
- **Don't assert against a panel's own disclaimer.** Two early tests failed
  because the mini-bar says "no checkout" and the hedgehog course says "no
  jumps" — a naive substring search for banned wording matches the very text
  that rules it out. Scope those checks to the controls and the data.
