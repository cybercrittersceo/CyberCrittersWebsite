# Luxury Arcade Lounge — final physical placements

Every row below was verified with `tools/layout/plan-space.mjs --probe` against
`room.json`, which was measured from the **live scene** by
`tools/layout/measure-room.mjs`. Nothing here is guessed.

Floor domain (the shell, not the walled box): x -3.90..6.20, z -3.90..6.00 = 100.0 m2.
Free floor before this work: 38.4 m2 (38%).
Camera (fixed, unchanged): pos (7.519, 6.520, 9.051), fov 34, target (-0.15, 1.15, -0.55).
Larger x or larger z = nearer the camera. Frame edges are NDC +/-1.

## Zone A — GAMING (right flank, x 4.3..6.2)

| # | Object | Centre (x,z) | Footprint W x D x H | y span | Verified |
|---|--------|--------------|---------------------|--------|----------|
| 1 | Pool table | 4.95, 2.15 | 1.42 x 0.86 x 0.80 | 0..0.80 | on screen 16.6% x 31.2%; hides cabinet 22%; hidden by nothing |
| 2 | Racing cockpit | 5.00, 0.85 | 1.42 x 0.98 x 1.22 | 0..1.22 | on screen 16.4% x 33.8%; no collision; hides calathea 70% |
| 3 | Foosball table | 5.72, -2.33 | 0.70 x 1.04 x 0.95 (rotY 90) | 0..0.95 | FULLY on screen 8.9% x 21.1%; hides nothing |
| 4 | Basketball cabinet | 5.56, -3.40 | 0.92 x 0.86 x 1.95 | 0..1.95 | FULLY on screen 10.9% x 30.6%; hides nothing; hidden by nothing |
| 5 | Dartboard (wall) | 4.68, -3.82 | 0.80 x 0.16 x 0.95 | 0.98..1.93 | FULLY on screen 6.8% x 14.2%; hides nothing; hidden by nothing |
| 6 | Cinema wall + console shelf | 5.25, -3.80 | 1.75 x 0.20 x 1.10 | 2.05..3.15 | on screen 15.0% x 19.7%; hides nothing; hidden by nothing |

Staging note: heights descend toward the camera (cockpit 1.22 behind pool 0.80),
so the low table does not bury the tall rig. The reverse order buried pool ~80%.
Darts sits **below** the cinema wall (tops 1.93 vs base 2.05) and **left** of the
basketball cabinet (top 1.95), so all three share the only free back-wall run
(x 4.35..6.20) without overlapping.

## Zone B — LOUNGE / BAR (front left)

| # | Object | Centre (x,z) | Footprint W x D x H | y span | Verified |
|---|--------|--------------|---------------------|--------|----------|
| 7 | Bar counter | -3.00, 5.25 | 1.45 x 0.60 x 1.10 | 0..1.10 | FULLY on screen 11.5% x 24.6%; hides nothing; 20% behind CoffeeTable |
| 8 | Back-bar gantry (lit shelving) | -3.00, 5.03 | 1.40 x 0.22 x 0.85 | 1.10..1.95 | FULLY on screen 8.3% x 18.5%; hides nothing; hidden by nothing |
| 8b | Bar stool | -2.05, 5.62 | 0.38 x 0.38 x 0.83 | 0..0.83 | FULLY on screen; hides nothing. Moved from the probed (-2.30, 5.55), where the seat cut 0.07m into the counter body |

The gantry is free-standing on the counter's back edge, not wall-mounted: the
left wall at this z is at the extreme left of frame (only 56% of a wall shelf
there is in view), and running the bar along z instead collided with `pinball`
(x -3.47..-2.01, z 3.48..4.58).

## Zone C — PET AGILITY (open play floor, in front of the dome)

| # | Object | Centre (x,z) | Footprint W x D x H | Verified |
|---|--------|--------------|---------------------|----------|
| 9  | A-frame ramp | 0.55, 4.10 | 0.62 x 0.70 x 0.46 | FULLY on screen; hides nothing; hidden by nothing |
| 10 | Weave poles | 1.35, 4.15 | 0.74 x 0.22 x 0.70 | FULLY on screen; hides nothing; hidden by nothing |
| 11 | Crawl tunnel | 1.02, 4.82 | 0.78 x 0.48 x 0.48 | 73% of height in frame; hides nothing |
| 12 | Ball launcher post | 1.66, 4.66 | 0.44 x 0.44 x 0.78 | head fully in frame; hides nothing |
| 13 | Pet mat + bed + toys | 0.92, 4.45 | 1.64 x 1.30 x 0.14 | flat; hides only CoffeeTable_01 19% |

The tunnel, launcher and mat moved from their first probed spots (0.70/4.70,
1.62/4.52 and 1.05/4.40) so that the four pieces, the bolster bed and the toys
all fit on one mat without intersecting each other, and so that the mat clears
`plushie` (x 1.77..3.23, z 2.48..3.92) entirely — at 1.90 x 1.40 it overlapped
that corner. Each new position was re-probed before building.

Rejected: the pocket immediately in front of the habitat (x -0.8..1.6, z 2.1..2.8).
It is free floor but the `workshop` and `plushie` sit between it and the lens:
A-frame there was **86% hidden**, launcher **77% hidden**. The chosen column
(x 0.2..1.8, z 3.9..4.9) is the nearest clear floor with an unobstructed sightline.

## Motion-volume clearance

- Rover route: x -2.98..5.02, z -2.69..2.06. Zone C is at z >= 3.9 (clear by 1.84 m).
  Zone A items 1-2 are at x >= 4.24 / z >= 0.36; item 1 and 2 sit beside the route's
  +x extreme and are checked per-prop by `tests/clearance.test.mjs`.
- Drone oval: z -2.40..2.00, lowest airframe point y 2.385. Tallest new floor prop
  is the basketball cabinet at 1.95 m, and it is at z -3.47 (outside the oval).
- Ceiling train: y 3.45, z0 -3.15. Cinema wall top is 3.15 m at z -3.80 — clear.

## Existing objects knowingly occluded (nothing removed, nothing resized)

- `calathea_orbifolia_01` (floor planter, x 4.23..6.06, y 0..0.31, z -1.20..0.06):
  70% of its screen rect falls behind the racing cockpit, 24% behind the foosball
  table. It stays at full size in its original position. The right-mid pocket is
  the only floor that can host the cockpit at all.
- `modern_wooden_cabinet`: 22% behind the pool table.
- `CoffeeTable_01` is in front of the bar counter and covers 20% of it — the
  counter is still fully on screen and the gantry above it is unobstructed.

## Corrections made after the first build

The first build was measured by `tests/clearance.test.mjs` against the real
scene, and five pieces had to move. Each number below is the measured problem,
not an estimate:

- **Dartboard** carried a floor oche marker 1.55 m out from the wall, which put
  a new object inside the rover's route. Removed.
- **Lounge display**'s lit lip ring (r 0.26) reached 0.010 m into the boombox
  already standing on that table. Ring reduced to r 0.225.
- **Foosball** rods and handles stick out past the cabinet on both sides: the
  near handles came within 0.11 m of the rover route (it needs 0.22 m) and the
  far ones overlapped the trophy cabinet by 0.090 m. Table shortened 1.14 ->
  1.04, rods 0.90 -> 0.80, handles pulled in, whole table moved to x 5.72.
- **Basketball cabinet**'s backboard mounting arms reach 0.48 m behind it and
  went 0.05 m through the back wall. Moved z -3.47 -> -3.40.
- **Trophy tower** moved z -1.60 -> -1.52 to thread the 0.13 m gap between the
  foosball handles and the calathea planter.
- **Cinema wall**'s backlight plate (1.95 wide) overhung the end of the back
  wall by 0.025 m. Reduced to 1.86.
