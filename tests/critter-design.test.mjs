import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("Hamster-Emily's portrait icon has cyber glasses and natural fur, not clothes", () => {
  const source = read("crib.js");
  const start = source.indexOf("id: 'hamster'");
  const end = source.indexOf("\n        ];", start);
  assert.ok(start !== -1 && end > start, "Hamster-Emily roster entry exists");

  const entry = source.slice(start, end);
  assert.match(entry, /name: 'HAMSTER-EMILY'/);
  assert.match(entry, /icon: '🐹'/);
  assert.match(entry, /stroke="#161923"/);
  assert.match(entry, /fill="#c89262"/);
  assert.match(entry, /circle cx="45" cy="36" r="34"/);
  assert.match(entry, /ellipse cx="45" cy="58" rx="18" ry="10\.5"/);
  assert.match(entry, /ellipse cx="34" cy="66" rx="4\.5" ry="2\.5"/);
  assert.doesNotMatch(entry, /denim|overalls|suspenders|MEAT/i);
});

test("the 3D hamster keeps its glasses but has no overalls geometry", () => {
  const source = read("crib3d.js");
  assert.match(source, /if \(sp === 'hamster'\) \{\s*const frames/);
  assert.doesNotMatch(source, /denim|overalls|hamster's outfit/i);
  assert.match(source, /hamster:\s*\{\s*species: 'hamster'[\s\S]*?pace: 0\.85/);
  assert.match(source, /hamster:\s*\{\s*freq: 14\.0[\s\S]*?speed: 0\.95/);
  assert.match(source, /hamster:\s*\{[^}]*speed: 0\.62[^}]*clipRate: 1\.95/s);
});

test("Blizzard-Bolt has a black 3D nose and no pup label", () => {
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
  assert.match(source, /id === 'kodavolt' && material\.name === 'Koda_noseMat'[\s\S]*?material\.color\.setHex\(0x000000\)/);

  const glb = readFileSync(new URL("../models/critters/kodavolt.glb", import.meta.url));
  const jsonLength = glb.readUInt32LE(12);
  const model = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength));
  assert.ok(model.materials.some(material => material.name === "Koda_noseMat"));
});
