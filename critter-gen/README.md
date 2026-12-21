# CyberCritters animal generator

The four animals are **custom-modelled in Blender** (headless, via the `bpy`
Python module) because no suitable free realistic model exists for all four
species. These scripts rebuild them from scratch.

## Technique

An anatomical **skeleton of connected vertices**, each carrying a radius, is
turned into ONE continuous quad surface by Blender's **Skin modifier**, then
smoothed with **Subdivision Surface**. There are no overlapping primitives —
the body is a single skin whose cross-section follows real anatomy.

Coat colour and markings are painted into **vertex colours** (the Boston
Terrier's tuxedo, the husky's agouti mask, the bear's dark legs and pale
muzzle, the hedgehog's pale face). Fur micro-relief comes from the CC0 coat
normal maps in `textures/`. Eyes, noses, claws and the hedgehog's 420-quill
mantle are separate geometry.

## Rebuild

```sh
python3.11 -m venv venv && ./venv/bin/python -m pip install "bpy==4.5.16"
./venv/bin/python bramcore.py  --out ../../models/critters/bramcore.glb \
    --fur "../../textures/curly_teddy_natural/nor_gl.jpg"
```
Short-coat species (terrier, hedgehog) use `textures/polar_fleece/nor_gl.jpg`.

## Cyber accents

Each animal carries a restrained tech identity in the site's palette: cyan for
the terrier, electric blue for the husky, green for the bear, magenta for the
hedgehog. They stay animals - the markings are roughly a tenth of the surface.

The accents are a **continuous function of position on the animal**, baked into
the UV layout as an **emissive map** (`bake_emissive`). Two earlier approaches
failed:

- **Swapping whole faces onto a glow material.** At ~5mm per face a "fine
  circuit trace" stair-steps into a zigzag that reads as damage, not design.
  Still the right tool for discrete objects - the hedgehog's lit quills are
  done this way, because a quill *is* one small object.
- **Normalised bounding-box coordinates.** Guessing where the chest was on
  each species put the bear's core on its elbow. Accents are now anchored to
  the SAME named joints that shaped the body (`ring`, `blob`, `shell`,
  `along`, `seg_frame`), so "a ring around the neck" means the neck whatever
  the proportions.

`seg_frame` gives (t, radius, angle) about a body axis. Keying a marking off
the **radius** only ever makes rings around the body - that is what turned the
husky's first lightning bolt into a ribcage. Longitudinal markings key off the
**angle** and let t run.

The room looks DOWN on the habitat dome, so the back is the surface a visitor
actually sees. Dorsal elements are deliberately the strongest: the bear's core
sits between the shoulders, not on the chest, where it was invisible.

## Things learned the hard way

- **glTF does not export Blender procedural nodes.** A noise-driven coat
  exported pure white. Vertex colours and image textures are what survive.
- **Voxel remesh made it worse**, not better: coarse voxels erased the ears
  and muzzle; fine voxels plus decimation shattered the surface into flat
  shards. Plain skin + subdivision is the better path here.
- **The Skin modifier leaves flat shards where limbs branch** off the widest
  spine vertex. Re-rooting the hind limbs one vertex forward removed them.
- Re-importing the exported GLB into Blender to render it drops COLOR_0, so
  those renders looked white even though the asset was correct. Verify in
  three.js, not in a Blender re-import.
- **glTF emissiveFactor, emissiveTexture and KHR_materials_emissive_strength
  DO survive**, unlike procedural nodes. Baking the procedural yourself and
  shipping a plain image is the way round the limitation above.
- Animation checks need a sampling window of several seconds. The hedgehog's
  idle holds a pose long enough that a 1.2s sample called a working rig static.


## Rigs and animation clips

Each generator now builds a real **armature** from the same joint dictionary
that shaped the skin, binds the mesh with automatic weights, and authors eight
actions which the glTF exporter writes as clips:

`idle · look · walk · sniff · sit · sleep · eat · react`

Bones are named after their CHILD joint, so rotating `fshoL` swings the whole
front-left leg. The walk cycle moves diagonal pairs (front-left with
back-right) and only bends the knee on the swing half, so the planted paw does
not skate.

Per-species timing lives in `PROFILES` in `critterlib.py`: the bear's walk
cycle is 34 frames and the hedgehog's is 12, which is what makes one lumber
and the other scuttle.

## Orientation

These models are built facing Blender **+Y**. The glTF exporter maps that onto
**−Z**, and the room's heading maths treats **+Z** as forward — so every
animal rendered showing its back. The correction is a single per-model `yaw`
in `CRITTER_MODEL_FIX` in `crib3d.js`, not a rotation sprinkled through the
animation code.


## The floating-nose bug

The first rigged export skinned **only the body mesh**. Eyes, nose, claws and
the hedgehog's entire 420-quill mantle stayed as separate *unskinned* nodes in
world space — confirmed by reading the GLB: every one reported
`skinned=False, WEIGHTS_0=False` while the body reported `True`. So when the
head bone rotated, the body's muzzle deformed and the nose sphere simply
stayed where it was.

The fix is in `tag_rigid` / `join_into` / `enforce_rigid_weights`:

1. each rigid part is tagged with the bone it should ride,
2. the parts are **joined into the body mesh before binding**, so one skinned
   mesh carries everything,
3. after automatic weights, the tagged vertices are pinned 100% to their bone
   (automatic weights would smear a nose across skull *and* neck, which makes
   it stretch when the head turns),
4. the rigid set is grown slightly into the surrounding skin so the seam moves
   as one piece.

The hedgehog's quill mantle is joined *without* a rigid tag, so automatic
weights let it deform with the back as it should.

Verified in the browser by sampling the nose-tip-to-muzzle gap across the
look / sniff / eat / walk / react clips: worst-case variation is now 0.0–7 mm
(normal skin deformation) where previously the nose was detached geometry.


## The repetitive-twitch bug (two causes, both measured)

Earlier attempts — crossfading, acceleration, cooldowns, speed profiles — did
not fix it because none of them touched the actual cause. Reading the exported
GLB animation samplers and comparing each clip's first and last keyframe gave
the answer directly:

```
clip        dur  end->start discontinuity
eat        4.25   0.0 deg
idle       4.25   0.0 deg
look       3.38   0.1 deg
react      2.83   0.0 deg
sit        1.42  65.9 deg   <-- SNAPS
sleep      1.42  57.3 deg   <-- SNAPS
sniff      2.83   0.0 deg
walk       1.42   0.0 deg
```

**Cause 1 — the clips.** `sit` and `sleep` are POSES, not cycles: they end 66
and 57 degrees away from where they start, because an animal that sits down
stays sat. They were being played on `LoopRepeat`, so the rig settled into the
pose then snapped back to neutral and re-settled, over and over. Every other
clip measures 0.0–0.2 degrees and loops safely.

**Cause 2 — the controller.** Switching those clips to `LoopOnce` +
`clampWhenFinished` only half-fixed it, because `playClip` guarded
re-triggering with `next.isRunning()`. **A clamped, finished action reports
`isRunning() === false`**, so every frame after the pose settled fell through
to `reset()` and replayed the clip. The guard now tests `p.current` alone.

Verified by sampling every bone's quaternion per rendered frame and measuring
the worst frame-to-frame jump:

| | before | after |
|---|---|---|
| worst jump while resting | 65.8 deg | 7.6–12.1 deg |
| snaps > 25 deg in 9 s | up to 35 | **0** |

`snap-test.mjs` is the harness; it is the test that found this after the
geometry- and error-count checks had all passed.


## Correction: the bear's "8.4 mm floating nose" was a TEST bug

For two rounds this was reported as a real unresolved defect. It was not.

`nose.mjs` isolates the snout by taking the forward-most vertices of the
skinned mesh — but it used **maximum Z**. These models are authored facing
Blender +Y, which the glTF exporter maps to **−Z**, so the snout is at
*minimum* Z. The test was measuring the **rump**, which legitimately deforms
when the hip and spine bones move. That is why only the bear — the species
whose clips move the spine most — ever showed a non-zero number, and why
tightening the muzzle weights never moved it.

With the axis corrected, all four animals measure **0.0000 m** gap variation
across look / sniff / eat / walk / react.

The weight inspection that chased it was still worth doing, and it found a
real (if minor) issue: the muzzle seam was a 2-bone blend, 91.6% `nose` /
8.4% `skullm`. Linear blend skinning across two bones is not a rigid
transform, so that seam could shear slightly. `pin_snout` now binds the whole
snout to one bone, which is also anatomically right — a muzzle is solid skull.
Head movement is unaffected: the head still rotates on the neck and skull
bones.

**Lesson worth keeping:** a measurement harness is code too, and a confident
number from a harness nobody has checked is worth less than it looks. Three
rounds of geometry checks, clipping scans and error counts all passed while
the animals were visibly twitching.
