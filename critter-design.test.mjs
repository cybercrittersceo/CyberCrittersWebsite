import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("Hamster-Plumber's portrait icon fits inside the ring with bold cyber glasses, Meat hat, and natural fur", () => {
  const source = read("crib.js");
  const start = source.indexOf("id: 'hamster'");
  const end = source.indexOf("\n        ];", start);
  assert.ok(start !== -1 && end > start, "Hamster-Plumber roster entry exists");

  const entry = source.slice(start, end);
  assert.match(entry, /name: 'HAMSTER-PLUMBER'/);
  assert.match(entry, /icon: '🐹'/);
  assert.match(entry, /stroke="#090b10"/);
  assert.match(entry, /fill="#c89262"/);
  assert.match(entry, />Meat</);
  assert.match(entry, /circle cx="45" cy="36" r="34"/);
  assert.doesNotMatch(entry, /denim|overalls|suspenders/i);
});

test("the 3D hamster keeps its defined glasses and Meat trucker hat with no overalls or hair", () => {
  const source = read("crib3d.js");
  assert.match(source, /if \(sp === 'hamster'\) \{\s*const frames/);
  assert.match(source, /hamsterCyberGlasses/);
  assert.match(source, /hamsterMeatHat/);
  assert.match(source, /function makeMeatHatLogoTex/);
  assert.doesNotMatch(source, /hamsterDenimOveralls|makeDenimTex|hamsterStrawberryHair/i);
  assert.match(source, /hamster:\s*\{\s*species: 'hamster'[\s\S]*?pace: 1\.25/);
  assert.match(source, /hamster:\s*\{\s*freq: 15\.5[\s\S]*?speed: 1\.15/);
  assert.match(source, /hamster:\s*\{[^}]*speed: 1\.0[^}]*clipRate: 2\.25/s);
  assert.match(source, /sp === 'hamster' \? 0\.85 : 0\.58/);
  assert.match(source, /const wanderCutoff = quick \? 0\.82 : 0\.36/);
});

test("Geddy-Spaghetti cat display name is updated across crib, 3D scene, and lounge", () => {
  assert.match(read("crib.js"), /name: 'GEDDY-SPAGHETTI'/);
  assert.match(read("crib3d.js"), /gettyspaghetti: 'GEDDY-SPAGHETTI'/);
  assert.match(read("lounge.js"), /GEDDY-SPAGHETTI/);
  assert.doesNotMatch(read("crib.js"), /GETTY-SPAGHETTI/);
  assert.doesNotMatch(read("crib3d.js"), /GETTY-SPAGHETTI/);
  assert.doesNotMatch(read("lounge.js"), /GETTY-SPAGHETTI/);
});

test("Blizzard-Bolt has a prominent black 3D nose and no pup label", () => {
  const roster = read("crib.js");
  const start = roster.indexOf("id: 'kodavolt'");
  const end = roster.indexOf("\n            },", start);
  assert.ok(start !== -1 && end > start, "Blizzard-Bolt roster entry exists");
  const entry = roster.slice(start, end);
  assert.match(entry, /name: 'BLIZZARD-BOLT'/);
  assert.match(entry, /type: 'WHITE CYBER SHEPSKY'/);
  assert.doesNotMatch(entry, /\bPUP\b/i);

  const source = read("crib3d.js");
  assert.match(source, /kodavolt:\s*\{\s*species: 'husky'[\s\S]*?nose: 0x000000/);
  assert.match(source, /const noseMat\s*=\s*sp === 'husky'\s*\?\s*new THREE\.MeshBasicMaterial\(\{\s*color: look\.nose\s*\}\)/);
  assert.match(source, /const noseZ = sp === 'terrier' \? R \* 0\.42 : sp === 'husky' \? R \* 0\.98/);
  assert.match(source, /const PREFER_HIGHCRAFT_CRITTERS = true/);
  assert.match(source, /id === 'kodavolt' && material\.name === 'Koda_noseMat'[\s\S]*?material\.color\.setHex\(0x000000\)/);

  const glb = readFileSync(new URL("../models/critters/kodavolt.glb", import.meta.url));
  const jsonLength = glb.readUInt32LE(12);
  const model = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength));
  assert.ok(model.materials.some(material => material.name === "Koda_noseMat"));
});
