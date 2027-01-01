# 3D asset credits and licences

Every third-party 3D asset this site ships, where it came from, and its licence.
All of it is **CC0 1.0 (public domain)** from [Poly Haven](https://polyhaven.com),
which requires no attribution — this file exists so the provenance is auditable,
not because any of these demand credit.

Nothing here needed an account, an API key, or a payment. Total shipped: **39.6 MB**.

## Models (`models/`)

Downloaded at **1k** texture resolution (the smallest Poly Haven publishes) to
keep the page loadable on phones. Each folder holds a `.gltf`, its `.bin`
geometry, and the diffuse / normal / ARM texture maps.

| Asset | Local path | Source | Res | Size |
|---|---|---|---|---|
| ArmChair_01 | models/ArmChair_01/ArmChair_01_1k.gltf | https://polyhaven.com/a/ArmChair_01 | 1k | 0.77 MB |
| WoodenTable_03 | models/WoodenTable_03/WoodenTable_03_1k.gltf | https://polyhaven.com/a/WoodenTable_03 | 1k | 0.64 MB |
| boombox | models/boombox/boombox_1k.gltf | https://polyhaven.com/a/boombox | 1k | 3.07 MB |
| Television_01 | models/Television_01/Television_01_1k.gltf | https://polyhaven.com/a/Television_01 | 1k | 0.53 MB |
| gamepad | models/gamepad/gamepad_1k.gltf | https://polyhaven.com/a/gamepad | 1k | 1.32 MB |
| desk_lamp_arm_01 | models/desk_lamp_arm_01/desk_lamp_arm_01_1k.gltf | https://polyhaven.com/a/desk_lamp_arm_01 | 1k | 2.88 MB |
| calathea_orbifolia_01 | models/calathea_orbifolia_01/calathea_orbifolia_01_1k.gltf | https://polyhaven.com/a/calathea_orbifolia_01 | 1k | 1.88 MB |
| gaming_console | models/gaming_console/gaming_console_1k.gltf | https://polyhaven.com/a/gaming_console | 1k | 2.98 MB |
| modern_wooden_cabinet | models/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf | https://polyhaven.com/a/modern_wooden_cabinet | 1k | 2.86 MB |
| Ottoman_01 | models/Ottoman_01/Ottoman_01_1k.gltf | https://polyhaven.com/a/Ottoman_01 | 1k | 0.65 MB |
| CoffeeTable_01 | models/CoffeeTable_01/CoffeeTable_01_1k.gltf | https://polyhaven.com/a/CoffeeTable_01 | 1k | 0.96 MB |
| wooden_bookshelf_worn | models/wooden_bookshelf_worn/wooden_bookshelf_worn_1k.gltf | https://polyhaven.com/a/wooden_bookshelf_worn | 1k | 2.78 MB |
| modified_thermos | models/modified_thermos/modified_thermos_1k.gltf | https://polyhaven.com/a/modified_thermos | 1k | 2.33 MB |

## Environment lighting (`hdri/`)

| Asset | Local path | Source | Res | Size |
|---|---|---|---|---|
| small_empty_room_2 | hdri/small_empty_room_2_1k.hdr | https://polyhaven.com/a/small_empty_room_2 | 1k | 1.48 MB |

Used as an image-based light through `PMREMGenerator`, at 0.30 intensity so the
neon fixtures stay dominant. It is not drawn as a visible backdrop.

## PBR surface textures (`textures/`)

| Asset | Local path | Source | Res | Size |
|---|---|---|---|---|
| wood_floor_deck | textures/wood_floor_deck/ | https://polyhaven.com/a/wood_floor_deck | 1k | 2.86 MB |
| dark_wood | textures/dark_wood/ | https://polyhaven.com/a/dark_wood | 1k | 2.10 MB |
| fabric_pattern_07 | textures/fabric_pattern_07/ | https://polyhaven.com/a/fabric_pattern_07 | 1k | 1.32 MB |
| metal_plate | textures/metal_plate/ | https://polyhaven.com/a/metal_plate | 1k | 3.12 MB |

## Licence

Poly Haven publishes all of the above under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/):
free for commercial use, no attribution required, no restrictions.

No Sketchfab asset is used. Sketchfab's free tier mixes CC-BY, non-commercial
and editorial-only licences, and the per-model terms could not be verified
automatically, so nothing was taken from it.

## Objects built as geometry instead of downloaded

No free photorealistic model exists for these, so they are modelled in code in
`crib3d.js` with real geometry and PBR materials — not sprites or billboards:

- Curved ultrawide monitor (13 angled panel segments forming the curve)
- Vertical secondary monitor
- Tempered-glass PC tower: AIO pump, RGB RAM, GPU shroud, 3 spinning fans
- Mechanical keyboard with individual keycaps, gaming mouse, mousepad
- Headset on stand, condenser mic on a boom arm, stream deck, coffee mug
- Gaming desk (butcher block on steel legs) with RGB underglow
- Arcade cabinet: marquee, bezel, glass, joystick, 6 individual buttons, coin door
- Mini-fridge with stocked cans, 3D printer with a moving gantry
- Server rack with 7 blades, blinking LEDs and Wi-Fi antennas
- Teleporter pod with rising energy rings, habitat orb with glass dome
- Skyline window, neon social sign, owner plaque, LED matrix ticker
- Pegboard with VR visor, holographic globe, hovering drone with 4 rotors
- Lava lamp, treat feeder, tennis-byte ball
- Room shell: floor, walls with thickness, skirting, dado rail, ceiling rafters,
  string fairy lights

## The six CyberCritter mascots

Iggy-Byte, Blizzard-Bolt, Getty-Spaghetti, Hamster-Emily, Bram-Core and Spike-Node
are bespoke brand characters. The site builds them from geometry in
`buildCritter()` using individual species palettes and procedural animation.
Hamster-Emily has sculpted fur, cyber glasses and neon circuit details.

A commissioned or Blender-authored rigged GLB would look better; the hook is
already there — drop a `.glb` in `models/critters/` and load it in
`setCritter3D()` in place of `buildCritter()`.

## Licence verification

Poly Haven's `/info/<asset>` API returns `license: null` for every asset, so the
CC0 claim was checked against <https://polyhaven.com/license> directly, which
states: *"Our assets are all licensed as CC0 ... You can use our assets for any
purpose, including commercial work."* Verified 2026-11-12.

## Animal models: what was searched, and why none were used

The mascots are still built from geometry. This was not a shortcut -- these
sources were searched first, on 2026-11-13:

| Source | Result |
|---|---|
| Poly Haven (521 CC0 models) | **No animals of any kind.** The only creature is `street_rat`; the rest are furniture, props and statues. |
| Khronos glTF Sample Assets | One CC0 animal, `Fox` -- a stylised low-poly fox with Survey/Walk/Run clips. Wrong species for the six current mascots, and not realistic. |
| Sketchfab | **Suitable CC-BY models do exist** (e.g. "Boston terrier dog." 15k tris, "Husky Puppy" 8.6k tris, "Beary cub" 10.7k tris). Downloading needs an authenticated account: `GET /v3/models/{uid}/download` returns **HTTP 401** without OAuth. |
| Poly Pizza | API requires a key (`HTTP 401`). |
| Quaternius / KayKit CC0 packs | No auth-free direct download endpoint found. |

The existing search covered a Boston terrier, husky, bear cub and hedgehog;
those legacy characters use sculpted geometry in `crib3d.js`. Getty-Spaghetti
and the Hamster are also sculpted in code, not downloaded as external models.

**These are stylised animals, not photoreal ones.** The honest route to
photorealism is the Sketchfab CC-BY models listed above, which need the account
holder to download them (attribution would then be required in this file).

## Realistic animal models — pending manual download

`models/critters/MANIFEST.md` lists verified CC0 / CC-BY realistic candidates
for the legacy dog, bear and hedgehog models, with author, licence, triangle
count and page URL.
Sketchfab gates downloads behind a signed-in account, so those files must be
fetched manually; `crib3d.js` picks them up automatically once present and
falls back to the sculpted critters until then. **CC-BY models require the
author to be credited here once installed.**

## Built, not downloaded

No free model exists for these, so they are built from geometry in `crib3d.js`
with PBR materials:

- **The six CyberCritters** (IGGY-BYTE, BLIZZARD-BOLT, GETTY-SPAGHETTI,
  HAMSTER-EMILY, BRAM-CORE, SPIKE-NODE) -
  bespoke brand characters, procedurally rigged.
- **Personality toys** - tennis-byte ball, cyber chew-bone, plush rest pad,
  holo puzzle cube.
- **Habitat dome**, **teleporter pod** and the pod-to-dome beam effect.
- **Electric fireplace** - slate surround, steel firebox, animated flame sheets.
- **Bookshelf contents** - books, lit manual spines, collectibles and the
  accent strips (the shelf carcass itself is the Poly Haven model above).
- **Arcade cabinet**, **battlestation desk**, monitors, per-key RGB keyboard.

## Coat textures (`textures/`)

| Asset | Local path | Source | Res | Size |
|---|---|---|---|---|
| curly_teddy_natural | textures/curly_teddy_natural/ | https://polyhaven.com/a/curly_teddy_natural | 1k | 2.42 MB |
| polar_fleece | textures/polar_fleece/ | https://polyhaven.com/a/polar_fleece | 1k | 2.72 MB |

## Audio credits (`audio/`)

| Asset | Local path | Source | Licence |
|---|---|---|---|
| Bear growl (trimmed) | audio/bram-growl.mp3 | Wikimedia Commons `File:Bear_growl.ogg` | CC BY 3.0 |
| Dog bark (Shepsky) | audio/blizzard-bark.mp3 | Mixkit (*Dog barking twice*) | Mixkit Free License |
| Cat meow | audio/getty-meow.mp3 | Mixkit (*Sweet kitty meow*) | Mixkit Free License |
| Garden dormouse squeak (trimmed) | audio/hamster-squeak.mp3 | BigSoundBank `#1073` | CC0 |
| Hedgehog cry (trimmed) | audio/spike-hedgehog.mp3 | BigSoundBank `#941` | CC0 |
| Dub Techno Groove | audio/music/dub-techno-groove.mp3 | Mixkit `#133` | Mixkit Free License |
| Goa Trance Mantra | audio/music/goa-trance-mantra.mp3 | Mixkit `#137` | Mixkit Free License |
| Digital Clouds | audio/music/digital-clouds.mp3 | Mixkit `#175` | Mixkit Free License |
| Cyberpunk City | audio/music/cyberpunk-city.mp3 | Mixkit `#140` | Mixkit Free License |
| Sweet September | audio/music/sweet-september.mp3 | Mixkit `#282` | Mixkit Free License |
| Trap Electro Vibes | audio/music/trap-electro-vibes.mp3 | Mixkit `#126` | Mixkit Free License |
| One More Dance | audio/music/one-more-dance.mp3 | Mixkit `#288` | Mixkit Free License |
| Let's Move | audio/music/lets-move.mp3 | Mixkit `#836` | Mixkit Free License |
| Infected Vibes | audio/music/infected-vibes.mp3 | Mixkit `#157` | Mixkit Free License |
| Rising Forest | audio/music/rising-forest.mp3 | Mixkit `#471` | Mixkit Free License |
| Aerobic Fashion | audio/music/aerobic-fashion.mp3 | Mixkit `#327` | Mixkit Free License |
| Sci-Fi Score | audio/music/sci-fi-score.mp3 | Mixkit `#464` | Mixkit Free License |
| Stylz | audio/music/stylz.mp3 | Mixkit `#102` | Mixkit Free License |
| New York Lo-Fi | audio/music/new-york-lofi.mp3 | Mixkit `#427` | Mixkit Free License |
| The Hamptons | audio/music/the-hamptons.mp3 | Mixkit `#331` | Mixkit Free License |
| Need for Speed | audio/music/need-for-speed.mp3 | Mixkit `#369` | Mixkit Free License |
| Golden Freezer | audio/music/golden-freezer.mp3 | Mixkit `#505` | Mixkit Free License |
| Gimme that Groove! | audio/music/gimme-that-groove.mp3 | Mixkit `#872` | Mixkit Free License |
| Dirty Thinkin' | audio/music/dirty-thinkin.mp3 | Mixkit `#989` | Mixkit Free License |
| C.B.P.D | audio/music/cbpd.mp3 | Mixkit `#400` | Mixkit Free License |
| Korobeiniki (1861 folk melody) | audio/music/korobeiniki-folk.mp3 | Wikimedia Commons `File:Nikolaj_Alekseevič_Nekrasov_-_Korobeiniki.ogg` | Public Domain |
