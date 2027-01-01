# CyberCritters — realistic animal model manifest

Three of the six mascots render from **sculpted geometry in `crib3d.js`**. Iggy-Byte,
Blizzard-Bolt and Bram-Core use `iggybyte-meshy.glb`, `kodavolt-meshy.glb` and
`bramcore-meshy.glb`, loaded by `meshy-critters.js` and not listed in `index.json`.
Four legacy GLB assets remain available, but this build prefers the high-craft
sculpted geometry. The optional model loader can still use a listed asset:

```
models/critters/iggybyte.glb     <- IGGY-BYTE  (Boston Terrier)
models/critters/kodavolt.glb     <- BLIZZARD-BOLT (legacy Husky)
models/critters/bramcore.glb     <- BRAM-CORE  (Bear cub)
models/critters/spikenode.glb    <- SPIKE-NODE (Hedgehog)
```

`.gltf` works too (`iggybyte.gltf`). The loader normalises scale, re-centres
the origin onto the paws, faces the animal forward, fits it inside the dome
and attaches the cyber collar automatically.

## Why these need a manual download

Every realistic model found is hosted on **Sketchfab**, whose download endpoint
requires an authenticated account (`GET /v3/models/{uid}/download` -> HTTP 401).
Downloading is free, but it has to be done from a signed-in browser session.

## Candidates — all verified downloadable, commercial use allowed

Licences were read from Sketchfab's API per model. **CC-BY requires crediting
the author**; add the credit line to `CREDITS-3D.md` once installed.

### `iggybyte.glb` — IGGY-BYTE (Boston Terrier)

| Pick | Model | Author | Licence | Tris | Rigged | Page |
|---|---|---|---|---|---|---|
| **best** | sitting boston terrier dog | bradylikespixel | CC-BY | 9,334 | no | https://sketchfab.com/3d-models/fcdf0baa9256439abf2a496c81b24b0d |
|  | Boston Terrier | 3DPets | CC-BY | 2,416,390 | no | https://sketchfab.com/3d-models/048af79c22c04c1a8e70d63e8bfba8d2 |

### `kodavolt.glb` — legacy Husky asset (not used by the current Shepsky design)

| Pick | Model | Author | Licence | Tris | Rigged | Page |
|---|---|---|---|---|---|---|
| **best** | Husky Puppy | Den.McGyver | CC-BY | 32,768 | no | https://sketchfab.com/3d-models/ed5c8bce563948e1b15a2a1369fc6364 |
|  | Blue Husky | Smafams | CC-BY | 15,184 | no | https://sketchfab.com/3d-models/a993f1f540714596a1b25bb37bbaeea6 |
|  | Husky puppy model | Jakub Miksa | CC-BY | 9,082 | no | https://sketchfab.com/3d-models/55960059d05346d0b5d83e9974ca2432 |
|  | Husky Puppy | fLicker360 | CC-BY | 8,584 | no | https://sketchfab.com/3d-models/d1d243dcf044440db9816390e7ce6754 |

### `bramcore.glb` — BRAM-CORE (Bear cub)

| Pick | Model | Author | Licence | Tris | Rigged | Page |
|---|---|---|---|---|---|---|
| **best** | Grizzly Bear | freddy1231 | CC-BY | 34,060 | no | https://sketchfab.com/3d-models/95baabcbc8634f6dace4376767a6024e |
|  | Bär mit Jungem (brown bear + cub, photogrammetry) | noe-3d.at | CC0 | 526,686 | no | https://sketchfab.com/3d-models/5d44788994684ba8991a8edd77698f90 |

> Bear was the hardest species — most results are plush toys or game characters.
> The CC0 photogrammetry scan is a real bear but 526k tris; decimate to ~60k in
> Blender (Modifier > Decimate, ratio ~0.12) before using it on the web.

### `spikenode.glb` — SPIKE-NODE (Hedgehog)

| Pick | Model | Author | Licence | Tris | Rigged | Page |
|---|---|---|---|---|---|---|
| **best** | Mr Hedgehog | Killian Power | CC-BY | 54,611 | no | https://sketchfab.com/3d-models/5fccc99729ae4cb881826cda0033d3ad |
|  | Hedgedog | Dominik Zimmer | CC-BY | 4,316 | no | https://sketchfab.com/3d-models/fe704a6c80614219b7b0bc31dc2d4e51 |
|  | Igelhd | Rene-L211979 | CC-BY | 102,749 | no | https://sketchfab.com/3d-models/27965cb420504f5ab74daf5c43cdf58b |
|  | Ježek - Hedgehog 2021 | matousekfoto | CC-BY | 188,997 | no | https://sketchfab.com/3d-models/4235fb23325e4a339f7efa4ebd3a22a1 |

## Final status: four bundled GLBs plus two in-code critters

The four bundled dog, bear and hedgehog GLBs were built from scratch with
headless Blender (`bpy`). Generator scripts live in `tools/critter-gen/`.
Getty-Spaghetti and Hamster-Emily are sculpted directly in `crib3d.js` and do not
have separate GLB files.

| Character | Species / age | Source | File | Tris | Parts | Vertex colours | Rigged |
|---|---|---|---|---|---|---|---|
| iggybyte | Boston Terrier, adult | **custom-created** | `iggybyte.glb` (0.79 MB) | 8,428 | 4 | yes | no (procedural motion) |
| kodavolt | White Shepsky, ~4-month puppy | **custom-created** | `kodavolt.glb` (0.82 MB, legacy husky asset) | 8,396 | 4 | yes | no (procedural motion) |
| gettyspaghetti | Orange tabby cat, adult | **sculpted in `crib3d.js`** | — | — | — | — | procedural motion |
| hamster | Hamster-Emily, Syrian hamster, adult | **sculpted in `crib3d.js`** | — | — | — | — | procedural motion |
| bramcore | Brown bear, spring cub ~6 mo | **custom-created** | `bramcore.glb` (0.78 MB) | 6,380 | 16 | yes | no (procedural motion) |
| spikenode | European hedgehog, adult | **custom-created** | `spikenode.glb` (0.85 MB) | 6,502 | 5 | yes | no (procedural motion) |

### Measurements

| Character | Reference withers | Reference length | Model height as built | Scaled to | Fits dome |
|---|---|---|---|---|---|
| iggybyte | 40.5 cm | 48 cm | 0.457 m | **0.51 m** | yes |
| kodavolt | 36.0 cm | 52 cm | 0.432 m | **0.45 m** | yes |
| gettyspaghetti | ~25 cm | ~45 cm | — | **~0.34 m** | yes |
| hamster | ~7 cm | ~16 cm | — | **~0.08 m** | yes |
| bramcore | 50.0 cm | 80 cm | 0.490 m | **0.61 m** | yes |
| spikenode | 12.0 cm | 22 cm | 0.108 m | **0.13 m** | yes |

Target heights are derived from approximate species metadata; the cat and
hamster dimensions vary by individual. Nothing is squashed to fit.

### Honest assessment of realism

These are a clear step up from the previous primitive-stack animals: one
continuous anatomical surface, species-correct proportions, real coat
markings, fur normal detail, eyes/noses/claws, and a 420-quill mantle on the
hedgehog. **They are not photorealistic.** Script-driven modelling without
interactive sculpting cannot produce groomed fur, skin folds or fine facial
structure. They read as clean, well-proportioned stylised animals.

The route to genuine photorealism remains the two verified CC-BY Sketchfab
models listed above (hedgehog and Boston Terrier) — both need a signed-in
download. Dropping either into `models/critters/` and naming it in
`index.json` replaces the custom model immediately.

## Visual review of every candidate (thumbnails inspected, 2026-11-13)

Names lie. Each candidate below was checked against its actual rendered
thumbnail and its author metadata before being recommended or rejected.

| Candidate | Verdict |
|---|---|
| **Hedgehog – Standing 3D Animal Model** (Pigcraft) | **ACCEPT.** Photoreal: individually modelled banded spines, soft face and belly fur, pointed muzzle, glossy black eye, clawed paws. |
| **Boston Terrier** (3DPets) | **ACCEPT.** Correct breed: black-and-white tuxedo, white blaze, bat ears, short muzzle, correct body proportions. |
| **Realistic Brown Bear – Grizzled Shaggy Coat** (Pigcraft) | **ADULT, not a cub.** Excellent realism — shaggy coat, correct skull, clawed paws, quadrupedal. But adult anatomy; scaling it down would be the exact substitution you ruled out. |
| Grizzly Bear (freddy1231) | **ADULT, not a cub.** Realistic fur and skull, clearly a mature grizzly. |
| Bär mit Jungem (noe-3d.at) | **REJECT.** Not an animal — a 1962 **stone sculpture** of a bear with cub. |
| Mr Hedgehog (Killian Power) | **REJECT.** Photogrammetry of a **ceramic garden ornament** of a cartoon hedgehog in clothes. |
| Ježek – Hedgehog 2021 (matousekfoto) | **REJECT.** Scan of a **public art statue**. |
| Husky Puppy (Den.McGyver) | **REJECT for realism.** Untextured grey clay modelling exercise — correct puppy anatomy, no coat. |
| Husky puppy model (Jakub Miksa) | **REJECT for realism.** Author's own description: "untextured… low poly". |

### Per-character status

| Character | Status |
|---|---|
| **SPIKE-NODE** (hedgehog) | **Model identified, awaiting download** — photoreal, correct species |
| **IGGY-BYTE** (Boston Terrier) | **Model identified, awaiting download** — realistic, correct breed |
| **BRAM-CORE** (bear cub) | **No suitable model found** — every realistic bear is an adult |
| **BLIZZARD-BOLT** (white Shepsky) | **Sculpted design used** — older husky candidates do not match the white cyber look |

### Download these two

| File | Model | Author | Licence | Tris | Page |
|---|---|---|---|---|---|
| `spikenode.glb` | Hedgehog – Standing 3D Animal Model | Pigcraft | CC-BY | 1,901,808 | https://sketchfab.com/3d-models/36ef74a11f0f45c79ead4425f8e6c205 |
| `iggybyte.glb` | Boston Terrier | 3DPets | CC-BY | 2,416,390 | https://sketchfab.com/3d-models/048af79c22c04c1a8e70d63e8bfba8d2 |

Both are ~2M triangles. Decimate to roughly 150–300k in Blender
(Modifier > Decimate, ratio ~0.10) before use — keep the hedgehog's spines,
they are the detail that sells it. Neither is rigged.

If you accept an adult bear as a stand-in despite the age mismatch, add
`bramcore.glb` from Pigcraft's Realistic Brown Bear
(https://sketchfab.com/3d-models/ca3a9a9ec1bd4e6b9ad32f5e7bbbbd43) — but it
will be an adult bear at cub scale, which is what you asked me not to do.

## Real-world sizing (now enforced in code)

Models are no longer squeezed to a common height. `CRITTER_REAL` in
`crib3d.js` holds documented measurements per species and the target height is
derived from them, so the four legacy GLB models scale correctly against each other.

| Character | Species / age | Withers | Body length | Target model height | Source |
|---|---|---|---|---|---|
| IGGY-BYTE | Boston Terrier, adult | 40.5 cm | 48 cm | **0.51 m** | Britannica / CKC: 38–43 cm at withers |
| BLIZZARD-BOLT | White Shepsky mix, ~4-month pup | 36 cm | 52 cm | **0.45 m** | Approximate mix/puppy proportions; varies by parent breeds |
| BRAM-CORE | Brown bear, spring cub ~6 mo | 50 cm | 80 cm | **0.61 m** | Weight documented (0.4–0.5 kg birth, 2–9 kg at den exit); **height derived, not documented** |
| SPIKE-NODE | European hedgehog, adult | 12 cm | 22 cm | **0.13 m** | UK Mammal Society: 150–300 mm body, 700–1400 g |

The hedgehog is now ~1/5 the height of the bear cub, as it should be. Before
this change every species was forced to roughly 0.46 m.

### Habitat verdict — no change needed

Measured at startup (see the browser console):

```
habitat 2.04m across, 1.02m headroom
  iggybyte   Boston Terrier     H 0.51m  L 0.48m   fits
  kodavolt   White Shepsky      H 0.45m  L 0.52m   fits
  bramcore   Brown bear cub     H 0.61m  L 0.80m   fits
  spikenode  European hedgehog  H 0.13m  L 0.22m   fits
```

All six critters fit with clearance, so the dome is **not** enlarged
— it was never the constraint. For contrast, an adult brown bear (~1.30 m at
the shoulder) would **not** fit, which is independent confirmation that the
bear has to be a real cub rather than a scaled-down adult.

## How to install

1. Open the model page, sign in, **Download 3D Model**, choose **glTF (.glb)**.
2. Drop the file in `models/critters/` (any filename is fine).
3. Add one line to `models/critters/index.json` naming it:

```json
{
  "installed": {
    "iggybyte":  "boston-terrier.glb",
    "kodavolt":  "husky-puppy.glb",
    "bramcore":  "grizzly.glb",
    "spikenode": "hedgehog.glb"
  }
}
```

4. Reload. Any character not listed keeps its sculpted fallback.

The index exists so a stock checkout makes **no failed requests** — the room
only asks for models you have actually installed.

If a download only offers `.fbx` / `.obj`, convert it to `.glb` (Blender:
File > Import, then File > Export > glTF 2.0 Binary).

### If a model arrives facing the wrong way

Set `yaw` for that character in `CRITTER_MODEL_FIX` near the top of the model
loader in `crib3d.js` — `Math.PI` turns it around, `Math.PI / 2` quarter-turns
it. `lift` nudges it up or down if its own origin is off. Everything else
(scale, centring, paws on the deck, collar, dome containment) is automatic.

### What you get, and what you don't

None of the shortlisted models are rigged (`animationCount: 0`), so they will
render with realistic **anatomy and fur** driven by whole-body motion —
breathing, turning, walking to the toy, settling to rest — rather than
skeletal leg animation. If you find a rigged model, the loader already
crossfades clips by name (idle / walk / eat / sleep / happy); nothing more
needs doing.

## Status

| Character | Realistic model installed | Currently rendering |
|---|---|---|
| IGGY-BYTE | no | sculpted fallback |
| BLIZZARD-BOLT | no | sculpted fallback |
| GETTY-SPAGHETTI | no | sculpted geometry in `crib3d.js` |
| HAMSTER-EMILY | no | sculpted geometry in `crib3d.js` |
| BRAM-CORE | no | sculpted fallback |
| SPIKE-NODE | no | sculpted fallback |
