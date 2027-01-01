# Luxury Arcade Lounge — current physical placements

The original layout was planned with `tools/layout/plan-space.mjs --probe`.
Several attraction positions have since changed in the live scene; the current
group positions and fixed-camera visibility below were rechecked with
`tests/attractions.test.mjs`, and physical/motion clearances with
`tests/clearance.test.mjs`. Older probe results in this file are superseded.

Floor shell (not the walled box): x -3.90..7.05, z -3.90..6.75.
Camera (fixed, unchanged): pos (7.519, 6.520, 9.051), fov 34, target (-0.15, 1.15, -0.55).
Larger x or larger z = nearer the camera. Frame edges are NDC +/-1.

## Zone A — GAMING (right flank)

The sizes below are world-axis-aligned bounding boxes from the live scene
(x x z x y), and the in-frame percentage is the share of the projected object
rectangle visible at the fixed 1600x900 reference size.

| # | Object | Group centre (x,z) | World bounds W x D x H | y span | Verified |
|---|--------|--------------|---------------------|--------|----------|
| 1 | Pool table | 5.10, 2.75 | 1.42 x 0.95 x 0.87 | 0..0.87 | 52% in frame; 18% x 35%; rover route clearance passes |
| 2 | Racing cockpit | 5.80, 0.95 | 1.46 x 1.18 x 1.20 | 0..1.20 | 90% in frame; 19% x 37% |
| 3 | Foosball table | 6.35, -1.85 | 0.92 x 1.06 x 1.06 | 0..1.06 | 91% in frame; 11% x 24% |
| 4 | Basketball cabinet | 6.35, -3.30 | 0.96 x 0.97 x 1.93 | 0..1.93 | 62% in frame; 12% x 32% |
| 5 | Dartboard (wall) | 4.35, -3.82 | 0.80 x 0.20 x 0.95 | 0.98..1.93 | 100% in frame; 7% x 14% |
| 6 | Cinema wall + console shelf | 5.75, -3.80 | 1.98 x 0.39 x 1.62 | 1.63..3.25 | 64% in frame; 19% x 28% |
| 7 | Trophy cabinet | 6.35, -0.55 | 0.54 x 0.48 x 1.58 | 0..1.58 | 100% in frame; 9% x 29% |
| 8 | Collectible shelf | 5.75, -3.84 | 1.76 x 0.24 x 0.34 | 3.28..3.62 | 57% in frame; 15% x 9% |

Staging note: the cockpit stands behind the pool table; the lower foreground
table does not bury the taller rig. Darts, cinema and basketball occupy separate
physical geometry zones along the back wall. Their exact meshes, rather than
overlapping group bounding boxes, are checked by the clearance suite.

## Zone B — LOUNGE / BAR (front left)

| # | Object | Group centre (x,z) | World bounds W x D x H | y span | Verified |
|---|--------|--------------|---------------------|--------|----------|
| 9 | Bar counter | -2.95, 5.70 | 1.00 x 1.31 x 1.46 | 0..1.46 | 69% in frame; 17% x 32% |
| 10 | Back-bar gantry (lit shelving) | -3.159, 5.77 | 0.54 x 1.08 x 0.91 | 1.10..2.01 | 53% in frame; 13% x 21% |
| 10b | Bar stool | -2.12, 5.57 | 0.46 x 0.46 x 0.83 | 0..0.83 | 100% in frame; 7% x 17% |
| 10c | Smart lounge display | -0.51, 5.80 | 0.58 x 0.53 x 0.02 | 0.52..0.54 | 100% in frame; 7% x 8% |

The counter, gantry and stool retain their measured relative arrangement. Their
current positions clear `pinball` and remain inside the fixed camera frame;
the exact mesh-clearance check passes.

## Zone C — PET AGILITY (open play floor, in front of the dome)

| # | Object | Group centre (x,z) | World bounds W x D x H | Verified |
|---|--------|--------------|---------------------|----------|
| 11 | A-frame ramp | 0.90, 4.82 | 0.66 x 0.72 x 0.48 | 100% in frame; 9% x 17% |
| 12 | Weave poles | 1.78, 4.86 | 0.74 x 0.18 x 0.70 | 85% in frame; 7% x 18% |
| 13 | Crawl tunnel | 1.48, 5.56 | 0.82 x 0.52 x 0.51 | 52% in frame; 10% x 20% |
| 14 | Ball launcher post | 2.10, 5.18 | 0.37 x 0.34 x 0.84 | 59% in frame; 6% x 19% |
| 15 | Pet mat + bed + toys | 1.35, 5.20 | 1.65 x 1.34 x 0.14 | 52% in frame; 20% x 28% |

The tunnel is raised slightly above the mat and the launcher is set forward of
it, so the bed, tunnel and launcher do not intersect. Their clearances and the
rover, ceiling-train, drone and room-shell envelopes are verified by
`tests/clearance.test.mjs`.

Rejected: the pocket immediately in front of the habitat (x -0.8..1.6, z 2.1..2.8).
It is free floor but the `workshop` and `plushie` sit between it and the lens:
A-frame there was **86% hidden**, launcher **77% hidden**. The chosen column
(mat bounds x 0.52..2.17, z 4.55..5.89) is the current clear floor area.

## Motion-volume clearance

- Rover route: x -2.98..5.02, z -2.69..2.06. Zone C is at z >= 3.9 (clear by 1.84 m).
  Zone A items 1-2 are at x >= 4.24 / z >= 0.36; item 1 and 2 sit beside the route's
  +x extreme and are checked per-prop by `tests/clearance.test.mjs`.
- Drone oval: z -2.40..2.00, lowest airframe point y 2.385. Tallest new floor prop
  is the basketball cabinet at 1.95 m, and it is at z -3.47 (outside the oval).
- Ceiling train: y 3.45, z0 -3.15. Cinema wall top is 3.15 m at z -3.80 — clear.

## Existing objects and framing

No existing room furniture or saved data was removed or resized by these layout
adjustments. Earlier occlusion percentages in the original plan were not
re-measured for the current placements; the attraction suite reports visibility
and geometry, while the clearance suite confirms that existing meshes remain
unobstructed by collision.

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

## Current layout follow-up

- The pool table was moved to group position `(5.10, 2.75)`. It now projects
  52% inside the fixed frame and clears the rover route by the measured floor
  bounds.
- The bar counter, gantry and stool were moved as a group to keep their
  relationship intact while improving framing; `pinball` clearance passes.
- The agility tunnel now sits just above the mat surface, and the launcher is
  forward of the tunnel. All pet-area mesh clearances pass.
- The live `crib3d.js` reference hash in `index.html` must be refreshed whenever
  this scene changes; the current cache-busting token is verified alongside
  the final checks.
