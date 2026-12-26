/* Iggy-Byte, Blizzard-Bolt and Bram-Core's own models: the team's Meshy sculpts,
   rigged and painted by tools/critter-gen/meshy-dog.mjs and meshy-bear.mjs.

   They answer to the same joints as the hand-built critters (hips, knees,
   neck, head, jaw, ears, tail), so animateRig() in crib3d.js walks, feeds,
   plays, patrols, rests, pets and presents the tour with them unchanged.
   animateRig() poses plain stand-in groups; sync() copies those onto the
   bones, easing the angles to suit each animal's real legs. */
export const MESHY_MODELS = {
    iggybyte: 'models/critters/iggybyte-meshy.glb?v=68d4fa958ae7',
    kodavolt: 'models/critters/kodavolt-meshy.glb?v=1c9609d8526f',
    bramcore: 'models/critters/bramcore-meshy.glb?v=115191f8ec90',
    gettyspaghetti: 'models/critters/gettyspaghetti-meshy.glb?v=0538e178d47c',
    hamster: 'models/critters/hamster-meshy.glb?v=da19325a4a37',
    spikenode: 'models/critters/spikenode-meshy.glb?v=ee7345ae62d3'
};

/* Leg poses are [hip, knee, paw] turns. `pitch`, `y` and `z` place the body in
   a sit; `legL` sets how far animateRig() lowers it to rest. */
// A dog folds its elbow forward and lets the paw hang; its hind leg bends back
const dogWalk = (front, hip, knee) => front ? [hip, -0.45 * knee, 0.9 * knee] : [hip * 0.85, knee * 0.8, -knee * 0.5];
const RIG = {
    iggybyte: {
        mesh: 'IggyByte', height: 0.62, tall: 1.735, legL: 1.12, eyeR: 0.055, hipY: 0.79, tail: -0.55,
        pick: [['body', 0, 0.85, 0.02, 0.42], ['head', 0, 0.15, 0.1, 0.36]],
        rest: { front: [0.50, -1.68, 1.16], back: [-1.25, 1.90, -1.20], pitch: 0, neck: -0.10 },
        sit: { front: [0.68, 0, 0.02], back: [-1.10, 2.05, -0.75], pitch: -0.70, y: -0.10, z: 0.42, neck: 0.52 },
        eat: { neck: 0.62, head: 0.12, pitch: 0.16 }, watch: 0.4, wag: [0.7, 0.3], jaw: 0.6,
        walk: dogWalk, earRest: 0.22, dress: dressIggy
    },
    kodavolt: {
        mesh: 'BlizzardBolt', height: 0.66, tall: 1.73, legL: 1.10, eyeR: 0.055, hipY: 0.79, tail: -0.68,
        pick: [['body', 0, 0.82, 0, 0.44], ['head', 0, 0.12, 0.08, 0.34], ['tail', 0, 0.18, -0.4, 0.24]],
        rest: { front: [0.50, -1.68, 1.16], back: [-1.25, 1.42, -0.90], pitch: 0, neck: -0.10 },
        sit: { front: [0.68, 0, 0.02], back: [-1.10, 1.86, -0.60], pitch: -0.70, y: -0.10, z: 0.42, neck: 0.52, tail: 0.75 },
        eat: { neck: 0.62, head: 0.12, pitch: 0.16 }, watch: 0.4, wag: [0.55, 0.12], jaw: 0.6,
        walk: dogWalk, earRest: 0.22, dress: dressBolt
    },
    bramcore: {
        mesh: 'BramCore', height: 0.61, tall: 1.8, legL: 0.8, eyeR: 0.074, hipY: 0.62, tail: -0.40,
        pick: [['body', 0, 0.72, -0.22, 0.56], ['head', 0, 0.24, 0.14, 0.52]],
        rest: { front: [-1.18, 0.04, 0.92], back: [-1.05, 0.55, 0.45], pitch: 0.11, neck: 0.05 },
        sit: { front: [0.40, 0, -0.06], back: [-0.95, 0.35, 0.95], pitch: -0.42, y: -0.144, z: -0.1, neck: 0.22 },
        eat: { neck: 0.34, head: 0.16, pitch: 0.1 }, watch: 0.42, wag: [0.5, 0.35], jaw: 0.75,
        walk: (front, hip, knee) => [hip * 0.9, knee * 0.85, -(hip * 0.9 + knee * 0.68) * 0.85],
        dress: dressBram
    },
    gettyspaghetti: {
        mesh: 'GettySpaghetti', height: 0.42, tall: 1.72, legL: 0.82, eyeR: 0.048, hipY: 0.72, tail: 0.0,
        pick: [['body', 0, 0.80, 0.0, 0.40], ['head', 0, 0.14, 0.10, 0.30], ['tail', 0, 0.30, -0.18, 0.20]],
        rest: { front: [0.46, -1.52, 1.04], back: [-1.12, 1.70, -1.04], pitch: 0.04, neck: -0.12 },
        sit: { front: [0.58, 0, 0.04], back: [-1.04, 1.82, -0.68], pitch: -0.58, y: -0.08, z: 0.30, neck: 0.42, tail: 0.0 },
        eat: { neck: 0.56, head: 0.14, pitch: 0.14 }, watch: 0.38, wag: [0.34, 0.10], jaw: 0.55,
        walk: dogWalk, earRest: 0.06, dress: dressCat
    },
    hamster: {
        mesh: 'HamsterEmily', height: 0.22, tall: 1.17, legL: 0.42, eyeR: 0.048, hipY: 0.35, tail: -0.10,
        pick: [['body', 0, 0.54, 0.0, 0.40], ['head', 0, 0.04, 0.12, 0.34]],
        rest: { front: [-0.85, 0.10, 0.65], back: [-0.82, 0.45, 0.40], pitch: 0.08, neck: 0.02 },
        sit: { front: [0.22, 0, 0.0], back: [-0.65, 0.30, 0.55], pitch: -0.22, y: -0.06, z: 0.06, neck: 0.14 },
        eat: { neck: 0.28, head: 0.12, pitch: 0.08 }, watch: 0.30, wag: [0.35, 0.10], jaw: 0.65,
        walk: (front, hip, knee) => [hip * 1.15, knee * 0.95, -knee * 0.55],
        dress: dressHamster
    },
    spikenode: {
        mesh: 'SpikeNode', height: 0.22, tall: 1.03, legL: 0.34, eyeR: 0.038, hipY: 0.29, tail: -0.08,
        pick: [['body', 0, 0.48, -0.04, 0.48], ['head', 0, 0.04, 0.20, 0.32]],
        rest: { front: [-0.75, 0.10, 0.55], back: [-0.72, 0.40, 0.35], pitch: 0.06, neck: 0.02 },
        sit: { front: [0.18, 0, 0.0], back: [-0.55, 0.25, 0.45], pitch: -0.18, y: -0.04, z: 0.04, neck: 0.10 },
        eat: { neck: 0.24, head: 0.10, pitch: 0.06 }, watch: 0.28, wag: [0.25, 0.08], jaw: 0.50,
        walk: (front, hip, knee) => [hip * 1.15, knee * 0.92, -knee * 0.52],
        dress: dressSpike
    }
};

/* A second copy shares the geometry and pictures but owns its bones, so the
   tour guide and the pet in the dome never move each other. */
function ownCopy(THREE, gltf, name) {
    const rig = gltf.scene.clone(true), bone = {};
    rig.traverse(o => { bone[o.name] = o; });
    const skin = bone[name], was = gltf.scene.getObjectByName(name).skeleton;
    skin.bind(new THREE.Skeleton(was.bones.map(b => bone[b.name]), was.boneInverses), skin.bindMatrix);
    skin.material = skin.material.clone();
    return { rig, bone, skin };
}

export function buildMeshyCritter(id, kit) {
    const { THREE, gltf, look, plan } = kit, R = RIG[id];
    const g = new THREE.Group(), { rig, bone, skin } = ownCopy(THREE, gltf, R.mesh);
    g.add(rig);
    skin.castShadow = skin.receiveShadow = true;
    skin.frustumCulled = false;          // its resting bounds do not follow the pose

    /* Picking a skinned mesh re-poses every triangle on each pointer move. Two
       spheres that follow the bones are plenty for "is the pointer on the pet". */
    const ball = new THREE.Sphere(), hit = new THREE.Vector3(), size = new THREE.Vector3();
    skin.raycast = function (raycaster, hits) {
        for (const [name, x, y, z, r] of R.pick) {
            const m = bone[name].matrixWorld;
            ball.center.set(x, y, z).applyMatrix4(m);
            ball.radius = r * size.setFromMatrixScale(m).x;
            if (!raycaster.ray.intersectSphere(ball, hit)) continue;
            const distance = raycaster.ray.origin.distanceTo(hit);
            if (distance < raycaster.near || distance > raycaster.far) continue;
            hits.push({ distance, point: hit.clone(), object: skin });
        }
    };

    const add = (parent, geo, material, x, y, z) => {
        const m = new THREE.Mesh(geo, material);
        m.position.set(x, y, z);
        m.castShadow = false;
        parent.add(m);
        return m;
    };
    const at = skin.geometry.attributes.position;
    const { nose, eyes, blink } = R.dress({ ...kit, bone, skin, add, at, eyeR: R.eyeR });

    // Anti-flicker mipmapped anisotropy & balanced PBR sheen across all critter sculpts.
    const aniso = Math.max(1, kit.maxAniso || 4);
    ['map', 'normalMap', 'emissiveMap'].forEach(k => {
        const tex = skin.material[k];
        if (!tex) return;
        tex.anisotropy = Math.max(tex.anisotropy || 1, aniso);
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
    });
    skin.material.depthWrite = true;
    skin.material.envMapIntensity = 0.85;

    // ---- stand-ins that animateRig() poses ----
    const joint = (x = 0) => { const o = new THREE.Object3D(); o.rotation.x = x; return o; };
    const part = { body: joint(), neck: joint(), head: joint(), jaw: joint(),
                   ears: [joint(), joint()], tailBase: joint(R.tail), tailMid: joint(), torso: joint() };
    const brows = [joint(), joint()];
    brows.forEach(b => { b.position.y = R.eyeR * 1.15; });
    const legs = [0, 1, 2, 3].map(i => ({ hip: joint(), knee: joint(), paw: joint(), front: i < 2 }));

    const scale = R.height / R.tall;
    g.scale.setScalar(scale);

    /* Paw and belly points the floor clamp watches, posed exactly as drawn. */
    const feet = [], v = new THREE.Vector3();
    let rad = 0, top = 0;
    for (let i = 0; i < at.count; i++) {
        rad = Math.max(rad, Math.hypot(at.getX(i), at.getZ(i)));
        top = Math.max(top, at.getY(i));
        if (at.getY(i) < R.watch && i % 19 === 0) feet.push(i);
    }
    const lowest = () => {
        let y = Infinity;
        for (const i of feet) {
            v.fromBufferAttribute(at, i);
            y = Math.min(y, skin.applyBoneTransform(i, v).applyMatrix4(skin.matrixWorld).y);
        }
        return y;
    };

    // ---- stand-ins -> bones ----
    const mix = (a, b, k) => a + (b - a) * k;
    let rest = 0, sit = 0, eat = 0;
    const sync = (state, dt, guiding) => {
        const a = state.action, k = 1 - Math.exp(-6 * dt);
        const eating = a === 'feed' && state.treat && !state.treat.eaten && (state.gaitSmooth || 0) < 0.3;
        const sitting = guiding ? state.sit && !state.quiet
            : a === 'idle' && state.idleMode === 'sit' && state.react <= 0.05;
        rest += ((a === 'rest' || a === 'sleep' ? 1 : 0) - rest) * k;
        sit += ((sitting ? 1 : 0) - sit) * k;
        eat += ((eating ? 1 : 0) - eat) * k;

        const b = bone.body, p = part.body;
        b.position.set(0, mix(p.position.y, R.sit.y, sit), R.sit.z * sit);
        b.rotation.copy(p.rotation);
        b.rotation.x = mix(p.rotation.x + R.eat.pitch * eat + R.rest.pitch * rest, R.sit.pitch, sit);
        b.scale.y = part.torso.scale.y;
        bone.neck.rotation.copy(part.neck.rotation);
        bone.neck.rotation.x += R.eat.neck * eat + R.rest.neck * rest + R.sit.neck * sit;
        bone.head.rotation.copy(part.head.rotation);
        bone.head.rotation.x += R.eat.head * eat;
        bone.jaw.rotation.x = part.jaw.rotation.x * R.jaw;
        part.ears.forEach((e, i) => bone['ear' + i].rotation.set(e.rotation.x, 0, e.rotation.z + (R.earRest || 0) * (i ? -1 : 1)));
        const wag = part.tailBase.rotation.y;
        bone.tail.rotation.set(R.mesh === 'GettySpaghetti' ? (part.tailBase.rotation.x * 0.12) : (part.tailBase.rotation.x - R.tail + (R.sit.tail || 0) * sit), wag * R.wag[0], wag * R.wag[1]);
        // animateRig() slides a brow between 1.15 (open) and -0.16 (shut) eye radii
        brows.forEach((brow, i) => blink(i, Math.max(0, Math.min(1, (1.15 - brow.position.y / R.eyeR) / 1.31))));
        const free = 1 - Math.min(1, rest + sit);
        legs.forEach((L, i) => {
            const step = R.walk(L.front, L.hip.rotation.x, L.knee.rotation.x);
            const r = L.front ? R.rest.front : R.rest.back, s = L.front ? R.sit.front : R.sit.back;
            ['hip', 'knee', 'paw'].forEach((n, j) => {
                bone[n + i].rotation.x = step[j] * free + r[j] * rest + s[j] * sit;
            });
        });
    };

    return { id, group: g, ...part, muz: bone.head, eyes, brows, legs, nose, fluff: [], spines: null,
             look, plan: { ...plan, legL: R.legL, eyeR: R.eyeR }, species: look.species,
             hipY: R.hipY * scale, scale, rad: rad * scale, top: top * scale,
             sync, lowest, settled: () => rest > 0.02 || sit > 0.02 };
}

/* Meshy painted the dogs' eyes, so their lids are patches that follow the face
   and really close. `pivot` is where the head bone sits. */
function paintedLids({ THREE, bone, add }, pivot, fur, lash, lashRows = 1) {
    const E = bone.head.userData.eye, n = E.n;
    const surface = (x, y) => {                  // height of the face over the eye
        const c = Math.min(n - 1.001, Math.max(0, (x + 1) / 2 * (n - 1))), r = Math.min(n - 1.001, Math.max(0, (1 - y) / 2 * (n - 1)));
        const i = Math.floor(c), j = Math.floor(r), a = c - i, b = r - j, z = (p, q) => E.z[q * n + p];
        return (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b;
    };
    const lidMat = new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.95, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    const COLS = 12, ROWS = 14, eyes = [], shut = [-1, -1];
    [-1, 1].forEach(s => {
        const geo = new THREE.PlaneGeometry(1, 1, COLS, ROWS), tint = [];
        for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) tint.push(...(r > ROWS - lashRows ? lash : fur));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
        const lid = add(bone.head, geo, lidMat, 0, 0, 0);
        lid.userData.side = s;
        lid.frustumCulled = false;
        eyes.push(lid);
    });
    const blink = (i, k) => {
        if (Math.abs(k - shut[i]) < 0.01) return;
        shut[i] = k;
        const lid = eyes[i], p = lid.geometry.attributes.position, s = lid.userData.side;
        lid.visible = k > 0.03;
        for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
            const u = c / COLS * 2 - 1, edge = Math.pow(1 - Math.pow(Math.abs(u), 3), 0.5), y = edge * (1 - 1.86 * k * r / ROWS);
            p.setXYZ(r * (COLS + 1) + c, s * (E.x + E.w * u) - pivot.x, E.y + E.h * y - pivot.y, surface(u, y) + 0.018 - pivot.z);
        }
        p.needsUpdate = true;
        lid.geometry.computeVertexNormals();
    };

    return { eyes, blink };
}

/* A dark band with two glowing rims, measured off the neck so it sits snug all
   the way round. Returns it with its front reach, for hanging a medal. */
function snugCollar({ THREE, bone, add, at, metal }, mid, up, trim, snug = 0.008, neckOrigin = null) {
    const fwd = new THREE.Vector3(0, -up.z, up.y);
    const v = new THREE.Vector3();
    let rx = 0, lo = 0, hi = 0;
    for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i).sub(mid);
        if (Math.abs(v.dot(up)) > 0.02 || Math.abs(v.dot(fwd)) > 0.22) continue;
        rx = Math.max(rx, Math.abs(v.x)); lo = Math.min(lo, v.dot(fwd)); hi = Math.max(hi, v.dot(fwd));
    }
    const rz = (hi - lo) / 2 + snug, wide = rx + snug;
    const collar = new THREE.Group();
    collar.position.copy(mid).addScaledVector(fwd, (hi + lo) / 2).sub(neckOrigin || new THREE.Vector3(0, 0.98, 0.36));
    collar.rotation.x = Math.atan2(up.z, up.y);
    bone.neck.add(collar);
    add(collar, new THREE.CylinderGeometry(1, 1, 0.07, 40, 1, true), metal, 0, 0, 0).scale.set(wide, 1, rz);
    [-0.035, 0.035].forEach(y => {
        const pts = Array.from({ length: 48 }, (_, i) => new THREE.Vector3(Math.sin(i * Math.PI / 24) * wide, y, Math.cos(i * Math.PI / 24) * rz));
        add(collar, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 72, 0.0075, 6, true), trim, 0, 0, 0);
    });
    return { collar, reach: rz };
}

/* Iggy keeps Meshy's face and gains the logo's collar with its X medallion. */
function dressIggy(kit) {
    const { THREE, skin, add, metal, glow, tag } = kit;
    skin.material.emissiveIntensity = 1.55;
    const { eyes, blink } = paintedLids(kit, new THREE.Vector3(0, 1.15, 0.52), [0.016, 0.015, 0.018], [0.34, 0.24, 0.24]);
    const { collar, reach } = snugCollar(kit, new THREE.Vector3(0, 1.035, 0.405), new THREE.Vector3(0, 0.92, 0.39), glow(0x62f2e4, 1.8));
    const medal = new THREE.Group();
    medal.position.set(0, -0.045, reach + 0.012);
    medal.rotation.x = -0.12;
    collar.add(medal);
    add(medal, new THREE.CylinderGeometry(0.056, 0.056, 0.022, 28), metal, 0, 0, 0).rotation.x = Math.PI / 2;
    add(medal, new THREE.CircleGeometry(0.054, 28), new THREE.MeshBasicMaterial({
        map: tag(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }), 0, 0, 0.015);
    return { nose: new THREE.Object3D(), eyes, blink };
}

/* Blizzard-Bolt: white lids, and a high-craft cyber husky collar with glowing lightning-bolt hex tag. */
function dressBolt(kit) {
    const { THREE, bone, skin, add, glow } = kit;
    skin.material.emissiveIntensity = 1.5;
    const { eyes, blink } = paintedLids(kit, new THREE.Vector3(0, 1.2, 0.5), [0.80, 0.80, 0.82], [0.05, 0.05, 0.07], 3);

    const obsidian = new THREE.MeshStandardMaterial({ color: 0x11161e, roughness: 0.40, metalness: 0.52 });
    const silver = new THREE.MeshStandardMaterial({ color: 0xa8b6c8, roughness: 0.22, metalness: 0.92 });
    const cyan = glow(0x00f3ff, 2.15);
    const iceBlue = glow(0x5ad8ff, 1.85);
    const boltCore = glow(0xd8fbff, 2.45);

    // Flush around Blizzard's exact neck plane (mid [0, 1.06, 0.46] -> rel neck [0, 0.08, 0.10])
    const collar = new THREE.Group();
    collar.position.set(0, 0.08, 0.10);
    collar.rotation.x = 0.495;
    bone.neck.add(collar);

    const rx = 0.252, rz = 0.270;
    const makeEllipRing = (rOff, yOff, tube, radSeg = 10, tubSeg = 64) => {
        const g = new THREE.TorusGeometry(1, tube, radSeg, tubSeg);
        g.rotateX(Math.PI / 2);
        g.scale(rx + rOff, 1, rz + rOff);
        g.translate(0, yOff, 0);
        return g;
    };

    // Contoured beveled matte-obsidian/slate cyber band
    const bandMesh = add(collar, new THREE.CylinderGeometry(1, 1.025, 0.062, 64, 1, true), obsidian, 0, 0, 0);
    bandMesh.scale.set(rx + 0.012, 1, rz + 0.012);
    add(collar, makeEllipRing(0.011, 0, 0.026, 10, 64), obsidian, 0, 0, 0);
    // Chamfered brushed-silver upper & lower rim rails
    add(collar, makeEllipRing(0.015, 0.030, 0.0095, 10, 64), silver, 0, 0, 0);
    add(collar, makeEllipRing(0.018, -0.030, 0.0095, 10, 64), silver, 0, 0, 0);
    // Electric-cyan (upper) & ice-blue (lower) glowing fiber-optic edge piping
    add(collar, makeEllipRing(0.023, 0.018, 0.0042, 8, 64), cyan, 0, 0, 0);
    add(collar, makeEllipRing(0.025, -0.018, 0.0042, 8, 64), iceBlue, 0, 0, 0);

    // Tactile brushed-silver micro-rivets evenly spaced around the collar
    const rivetGeo = new THREE.SphereGeometry(0.0068, 10, 8);
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
        add(collar, rivetGeo, silver, Math.sin(a) * (rx + 0.034), 0, Math.cos(a) * (rz + 0.034));
    }

    // Rear brushed-silver buckle clasp housing with obsidian plate & cyan latch bar
    const clasp = new THREE.Group();
    clasp.position.set(0, 0, -(rz + 0.026));
    clasp.rotation.y = Math.PI;
    collar.add(clasp);
    add(clasp, new THREE.BoxGeometry(0.072, 0.070, 0.026), silver, 0, 0, 0);
    add(clasp, new THREE.BoxGeometry(0.048, 0.046, 0.032), obsidian, 0, 0, 0.003);
    add(clasp, new THREE.BoxGeometry(0.012, 0.056, 0.038), cyan, 0, 0, 0.006);

    // Sleek small silver bail + beveled hex/shield front tag with glowing lightning-bolt emblem
    const bail = new THREE.Group();
    bail.position.set(0, -0.042, rz + 0.032);
    bail.rotation.x = -0.26;
    collar.add(bail);
    add(bail, new THREE.TorusGeometry(0.018, 0.0052, 8, 20), silver, 0, 0.010, 0);
    add(bail, new THREE.BoxGeometry(0.024, 0.022, 0.014), silver, 0, -0.008, 0.003);

    const tag = new THREE.Group();
    tag.position.set(0, -0.072, 0.010);
    tag.rotation.x = -0.06;
    bail.add(tag);
    // Outer chamfered brushed-silver hex bezel
    add(tag, new THREE.CylinderGeometry(0.068, 0.074, 0.020, 6), silver, 0, 0, 0).rotation.x = Math.PI / 2;
    // Recessed matte-obsidian backing plate
    add(tag, new THREE.CylinderGeometry(0.057, 0.057, 0.023, 6), obsidian, 0, 0, 0.004).rotation.x = Math.PI / 2;
    // Glowing electric-cyan inner hex rim ring
    const hexRim = add(tag, new THREE.TorusGeometry(0.052, 0.0032, 6, 6), iceBlue, 0, 0, 0.016);
    hexRim.rotation.z = Math.PI / 6;
    // Crisp 3D glowing lightning-bolt emblem (two angled shard segments)
    const boltShape = new THREE.Shape();
    boltShape.moveTo(0.008, 0.038);
    boltShape.lineTo(-0.022, 0.002);
    boltShape.lineTo(0.002, 0.002);
    boltShape.lineTo(-0.010, -0.038);
    boltShape.lineTo(0.022, -0.002);
    boltShape.lineTo(-0.002, -0.002);
    boltShape.closePath();
    const boltGeo = new THREE.ExtrudeGeometry(boltShape, { depth: 0.006, bevelEnabled: false });
    boltGeo.center();
    add(tag, boltGeo, boltCore, 0, 0, 0.021);
    return { nose: new THREE.Object3D(), eyes, blink };
}

function dressBram({ THREE, bone, skin, add, look, iris, fur, metal, glow, eyeR }) {
    skin.material.normalMap = fur();
    skin.material.normalScale = new THREE.Vector2(0.86, 0.86);
    skin.material.roughness = 0.74;
    skin.material.emissiveIntensity = 1.65;
    const ball = (r, seg = 18) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lidFurLow = new THREE.MeshStandardMaterial({
        color: 0x3b2313, roughness: 0.90,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const lidFurUp = new THREE.MeshStandardMaterial({
        color: 0x3b2313, roughness: 0.90,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    const lidFurBlink = new THREE.MeshStandardMaterial({
        color: 0x3b2313, roughness: 0.90,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
    });

    // ---- face, in head-bone space (bone sits at 0, 1.058, 0.24) ----
    const head = bone.head, eyes = [], lids = [];
    const bramTex = makeSculptIrisTex(THREE, 0xc28a4f, 0.43, false, 0.41);
    const irisMat = new THREE.MeshStandardMaterial({
        map: bramTex || iris(), color: bramTex ? 0xffffff : 0xc28a4f,
        emissive: 0xffffff, emissiveMap: bramTex || iris(), emissiveIntensity: 0.30,
        roughness: 0.06, metalness: 0.02
    });
    const lashMat = new THREE.MeshStandardMaterial({
        color: 0x120d0a, roughness: 0.45,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
    });
    [-1, 1].forEach(s => {
        const e = new THREE.Group();
        e.position.set(0.195 * s, 0.255, 0.382);
        e.rotation.y = 0.20 * s;
        head.add(e);
        add(e, ball(eyeR, 24), irisMat, 0, 0, 0).rotation.y = -Math.PI / 2;
        add(e, ball(eyeR * 0.11, 10), white, eyeR * 0.20, eyeR * 0.22, eyeR * 0.93);
        // Cleanly separated eyelid shell radii eliminate zoom-out Z-fighting on mobile!
        const uHoodGeo = new THREE.SphereGeometry(eyeR * 1.11, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.32);
        const uLid = add(e, uHoodGeo, lidFurUp, 0, eyeR * 0.26, eyeR * 0.02);
        uLid.rotation.x = -0.18;
        const lHoodGeo = new THREE.SphereGeometry(eyeR * 1.055, 20, 10, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28);
        const lLid = add(e, lHoodGeo, lidFurLow, 0, -eyeR * 0.22, eyeR * 0.01);
        lLid.rotation.x = 0.16;
        const lash = add(e, new THREE.TorusGeometry(eyeR * 0.93, eyeR * 0.056, 8, 22, Math.PI * 0.86), lashMat, 0, eyeR * 0.22, eyeR * 0.38);
        lash.rotation.z = Math.PI * 0.07;
        const lid = add(e, new THREE.SphereGeometry(eyeR * 1.16, 18, 12), lidFurBlink, 0, eyeR * 1.66, eyeR * 0.03);
        lid.scale.set(1.06, 0.92, 1.0);
        eyes.push(e); lids.push(lid);
    });

    // Broad sculpted wet-black grizzly nose leather + nostril slits + philtrum + subtle bear whiskers
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.28, metalness: 0.09 });
    const nostMat = new THREE.MeshStandardMaterial({ color: 0x050404, roughness: 0.92 });
    const nose = add(head, ball(0.064, 22), noseMat, 0, 0.118, 0.726);
    nose.scale.set(1.24, 0.86, 0.88);
    [-1, 1].forEach(s => {
        const nSlit = add(nose, ball(0.013, 10), nostMat, s * 0.025, -0.008, 0.051);
        nSlit.scale.set(0.68, 1.15, 0.55);
        nSlit.rotation.z = -s * 0.38;
    });
    const philtrum = add(head, new THREE.BoxGeometry(0.010, 0.052, 0.014), nostMat, 0, 0.064, 0.716);
    philtrum.rotation.x = 0.22;
    addCurvedWhiskers(THREE, head, 0x261a12,
        [[0.092, 0.082, 0.678], [0.096, 0.062, 0.682], [0.088, 0.044, 0.672]],
        0.16, 0.048, 0.072, 0.0019);

    // Signature neon-lime cyber-reticle monocle with curved temple arm hugging cheekbone (zero boxy stick!)
    const mono = new THREE.Group();
    mono.position.set(0.205, 0.255, 0.548);
    mono.rotation.y = 0.20;
    head.add(mono);
    const monoBrass = new THREE.MeshStandardMaterial({ color: 0xd8a441, roughness: 0.22, metalness: 0.92 });
    const gunmetal = new THREE.MeshStandardMaterial({ color: 0x4e5968, roughness: 0.26, metalness: 0.88 });
    const limeGlow = glow(0x39ff14, 2.25);
    const limeSoft = glow(0xb6ff9e, 1.65);
    add(mono, new THREE.CircleGeometry(0.114, 32), new THREE.MeshBasicMaterial({
        color: 0xeaffdf, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false
    }), 0, 0, 0);
    add(mono, new THREE.TorusGeometry(0.123, 0.009, 8, 36), monoBrass, 0, 0, -0.006);
    add(mono, new THREE.TorusGeometry(0.114, 0.011, 8, 36), limeGlow, 0, 0, 0.003);
    add(mono, new THREE.TorusGeometry(0.098, 0.0032, 6, 32), limeSoft, 0, 0, 0.007);
    // Subtle holographic reticle crosshair ticks around rim
    for (let t = 0; t < 4; t++) {
        const a = t * (Math.PI / 2);
        const tick = add(mono, new THREE.BoxGeometry(0.018, 0.005, 0.006), limeSoft, Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.008);
        tick.rotation.z = a;
    }
    add(mono, new THREE.CylinderGeometry(0.013, 0.013, 0.024, 10), monoBrass, 0.125, 0, -0.012).rotation.x = Math.PI / 2;
    const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.128, 0.0, -0.016),
        new THREE.Vector3(0.228, 0.006, -0.140),
        new THREE.Vector3(0.236, 0.014, -0.278)
    ]);
    mono.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.009, 8, false), gunmetal));
    const armGlow = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.132, 0.0, -0.014),
        new THREE.Vector3(0.234, 0.006, -0.140),
        new THREE.Vector3(0.240, 0.014, -0.248)
    ]);
    mono.add(new THREE.Mesh(new THREE.TubeGeometry(armGlow, 12, 0.0032, 6, false), limeGlow));

    // Sleek cyber grizzly ear-tag notch clipped on his left outer ear edge (wiggles with ear0!)
    if (bone.ear0) {
        const earTag = new THREE.Group();
        earTag.position.set(-0.118, 0.072, 0.048);
        earTag.rotation.set(0.06, -0.35, 0.42);
        bone.ear0.add(earTag);
        add(earTag, new THREE.BoxGeometry(0.062, 0.036, 0.042), gunmetal, 0, 0, 0);
        add(earTag, new THREE.BoxGeometry(0.048, 0.022, 0.048), monoBrass, 0.004, 0, 0);
        add(earTag, new THREE.BoxGeometry(0.030, 0.010, 0.054), limeGlow, 0.006, 0, 0);
    }

    // ---- anatomically tailored cyber collar (exact neck slice cy=1.120, cz=0.280, rotX=34°) ----
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.44, metalness: 0.48 });
    const brass = monoBrass;
    const limePipe = glow(0x39ff14, 1.85);
    const amber = glow(look.accent, 2.0);
    const amberCore = glow(0xffe69c, 2.3);

    const collar = new THREE.Group();
    collar.name = 'bramCyberCollar';
    // Measured directly from bramcore-meshy.glb: neck bone (0, 0.878, 0.200), fit error 0.021m across 360°!
    collar.position.set(0, 0.242, 0.080);
    collar.rotation.x = 0.593;
    bone.neck.add(collar);

    const rx = 0.391, rz = 0.388;
    const makeEllipRing = (rOff, yOff, tube, radSeg = 10, tubSeg = 64) => {
        const g = new THREE.TorusGeometry(1, tube, radSeg, tubSeg);
        g.rotateX(Math.PI / 2);
        g.scale(rx + rOff, 1, rz + rOff);
        g.translate(0, yOff, 0);
        return g;
    };

    const bandMesh = add(collar, new THREE.CylinderGeometry(1, 1.02, 0.062, 64, 1, true), bandMat, 0, 0, 0);
    bandMesh.scale.set(rx + 0.015, 1, rz + 0.015);
    add(collar, makeEllipRing(0.014, 0, 0.025, 10, 64), bandMat, 0, 0, 0);
    add(collar, makeEllipRing(0.019, 0.030, 0.009, 10, 64), gunmetal, 0, 0, 0);
    add(collar, makeEllipRing(0.021, -0.030, 0.009, 10, 64), gunmetal, 0, 0, 0);
    add(collar, makeEllipRing(0.026, 0.018, 0.0044, 8, 64), limePipe, 0, 0, 0);
    add(collar, makeEllipRing(0.027, -0.018, 0.0044, 8, 64), limePipe, 0, 0, 0);

    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
        add(collar, ball(0.0078, 10), brass, Math.sin(a) * (rx + 0.036), 0, Math.cos(a) * (rz + 0.036));
    }

    // Flush low-profile side buckle clasp on right neck side (+X, zero protrusion behind skull!)
    const ca = 1.57;
    const clasp = new THREE.Group();
    clasp.position.set(Math.sin(ca) * (rx + 0.024), 0, Math.cos(ca) * (rz + 0.024));
    clasp.rotation.y = ca;
    collar.add(clasp);
    add(clasp, new THREE.BoxGeometry(0.064, 0.060, 0.018), gunmetal, 0, 0, 0);
    add(clasp, new THREE.BoxGeometry(0.042, 0.040, 0.024), bandMat, 0, 0, 0.003);
    add(clasp, new THREE.BoxGeometry(0.012, 0.048, 0.028), brass, 0, 0, 0.006);

    // Gravity-aligned front bail & multi-layered honey-core hex reactor pendant hanging flush on chest
    const bail = new THREE.Group();
    bail.position.set(0, -0.036, rz + 0.032);
    bail.rotation.x = -0.593; // counter collar tilt so pendant hangs naturally straight down by gravity!
    collar.add(bail);
    add(bail, new THREE.TorusGeometry(0.020, 0.006, 8, 20), gunmetal, 0, 0.004, 0);
    add(bail, new THREE.BoxGeometry(0.028, 0.024, 0.016), brass, 0, -0.014, 0.004);

    const medal = new THREE.Group();
    medal.position.set(0, -0.088, 0.012);
    medal.rotation.x = -0.06;
    bail.add(medal);
    add(medal, new THREE.CylinderGeometry(0.080, 0.086, 0.022, 6), gunmetal, 0, 0, 0).rotation.x = Math.PI / 2;
    add(medal, new THREE.CylinderGeometry(0.066, 0.069, 0.026, 6), brass, 0, 0, 0.006).rotation.x = Math.PI / 2;
    add(medal, new THREE.CylinderGeometry(0.052, 0.052, 0.030, 6), amber, 0, 0, 0.012).rotation.x = Math.PI / 2;
    add(medal, new THREE.CylinderGeometry(0.027, 0.027, 0.034, 6), amberCore, 0, 0, 0.018).rotation.x = Math.PI / 2;

    // Sleek cyber forearm wrist-guards on front legs (verified FL/FR wrist radii rx=0.145, rz=0.151)
    ['knee0', 'knee1'].forEach((kn) => {
        const kb = bone[kn];
        if (!kb) return;
        const cuff = new THREE.Group();
        cuff.position.set(0, -0.052, 0.006);
        kb.add(cuff);
        const mkW = (ro, yo, tube) => {
            const tg = new THREE.TorusGeometry(1, tube, 8, 32);
            tg.rotateX(Math.PI / 2);
            tg.scale(0.148 + ro, 1, 0.154 + ro);
            tg.translate(0, yo, 0);
            return tg;
        };
        add(cuff, mkW(0.0, 0.0, 0.020), bandMat, 0, 0, 0);
        add(cuff, mkW(0.008, 0.018, 0.006), brass, 0, 0, 0);
        add(cuff, mkW(0.010, -0.018, 0.006), gunmetal, 0, 0, 0);
        add(cuff, mkW(0.018, 0.0, 0.0042), limePipe, 0, 0, 0);
        add(cuff, new THREE.BoxGeometry(0.044, 0.048, 0.020), gunmetal, 0, 0, 0.165);
        add(cuff, new THREE.CylinderGeometry(0.011, 0.011, 0.024, 6), amber, 0, 0, 0.171).rotation.x = Math.PI / 2;
    });

    // Realistic plantigrade grizzly cub paws: 5 rounded toes, dark leathery pads & stout curved digging claws!
    addSpeciesPaws(THREE, bone, {
        toeColor: 0x2c1c12, toeRough: 0.86,
        padColor: 0x1c1715, padRough: 0.78,
        clawColor: 0x261f19, clawTipColor: 0x8f7c64, clawRough: 0.24, clawMetal: 0.14,
        front: {
            yaw: 0, cx: 0, padY: -0.097, padZ: 0.068, padRx: 0.096, padRz: 0.068,
            toes: [
                { x: -0.088, y: -0.058, z: 0.172, rx: 0.026, ry: 0.028, rz: 0.044, splay: -0.16, clawLen: 0.066, clawR: 0.0125, droop: 0.030 },
                { x: -0.045, y: -0.054, z: 0.192, rx: 0.028, ry: 0.030, rz: 0.048, splay: -0.07, clawLen: 0.074, clawR: 0.0135, droop: 0.032 },
                { x:  0.000, y: -0.052, z: 0.200, rx: 0.029, ry: 0.031, rz: 0.050, splay:  0.00, clawLen: 0.078, clawR: 0.014,  droop: 0.033 },
                { x:  0.045, y: -0.054, z: 0.192, rx: 0.028, ry: 0.030, rz: 0.048, splay:  0.07, clawLen: 0.074, clawR: 0.0135, droop: 0.032 },
                { x:  0.088, y: -0.058, z: 0.172, rx: 0.026, ry: 0.028, rz: 0.044, splay:  0.16, clawLen: 0.066, clawR: 0.0125, droop: 0.030 }
            ]
        },
        hind: {
            yaw: 0, cx: 0, padY: -0.097, padZ: 0.072, padRx: 0.098, padRz: 0.080,
            toes: [
                { x: -0.088, y: -0.060, z: 0.184, rx: 0.025, ry: 0.027, rz: 0.044, splay: -0.14, clawLen: 0.054, clawR: 0.0115, droop: 0.024 },
                { x: -0.045, y: -0.056, z: 0.206, rx: 0.027, ry: 0.029, rz: 0.048, splay: -0.06, clawLen: 0.060, clawR: 0.0125, droop: 0.026 },
                { x:  0.000, y: -0.054, z: 0.214, rx: 0.028, ry: 0.030, rz: 0.050, splay:  0.00, clawLen: 0.064, clawR: 0.013,  droop: 0.027 },
                { x:  0.045, y: -0.056, z: 0.206, rx: 0.027, ry: 0.029, rz: 0.048, splay:  0.06, clawLen: 0.060, clawR: 0.0125, droop: 0.026 },
                { x:  0.088, y: -0.060, z: 0.184, rx: 0.025, ry: 0.027, rz: 0.044, splay:  0.14, clawLen: 0.054, clawR: 0.0115, droop: 0.024 }
            ]
        }
    });

    return { nose, eyes, blink: (i, k) => { lids[i].position.y = eyeR * (1.66 - 1.64 * k); } };
}

/* Self-contained radial iris CanvasTexture so custom sculpts match Iggy/Bolt/Bram eyes. */
function makeSculptIrisTex(THREE, hex, pupilFrac = 0.46, catSlit = false, irisFrac = 0.29) {
    if (typeof document === 'undefined') return null;
    const S = 2048, cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    const cx = S / 2, cy = S / 2, r = S * irisFrac;
    const c = new THREE.Color(hex);
    const bright = '#' + c.clone().offsetHSL(0.012, 0.16, 0.24).getHexString();
    const mid = '#' + c.getHexString();
    const rich = '#' + c.clone().offsetHSL(-0.01, 0.12, -0.09).getHexString();
    const dark = '#' + c.clone().multiplyScalar(0.26).getHexString();
    const limbal = '#' + c.clone().multiplyScalar(0.10).getHexString();

    // 1. Pure crisp bright WHITE sclera (#ffffff) with zero grey vignette or veins
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, S, S);

    // 2. Iris base gradient (clipped circle)
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    const ig = ctx.createRadialGradient(cx, cy + r * 0.14, r * 0.16, cx, cy, r);
    ig.addColorStop(0, bright);
    ig.addColorStop(0.40, mid);
    ig.addColorStop(0.74, rich);
    ig.addColorStop(0.91, dark);
    ig.addColorStop(1, limbal);
    ctx.fillStyle = ig; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // 3. 288 ultra-fine layered starburst radial iris fibers & organic crypts
    ctx.save(); ctx.translate(cx, cy);
    for (let i = 0; i < 288; i++) {
        const a = (i / 288) * Math.PI * 2;
        const w = 0.6 + ((i * 41) % 10) / 10;
        const r0 = r * (0.24 + ((i * 17) % 14) * 0.013);
        const r1 = r * (0.85 + ((i * 23) % 9) * 0.012);
        ctx.save();
        ctx.rotate(a);
        ctx.strokeStyle = i % 4 === 0 ? 'rgba(255,255,248,0.24)'
            : i % 3 === 0 ? 'rgba(255,244,200,0.14)'
            : i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(18,10,6,0.12)';
        ctx.lineWidth = (S / 2048) * (2.6 + w * 2.8);
        ctx.beginPath();
        ctx.moveTo(r0, 0);
        ctx.quadraticCurveTo((r0 + r1) * 0.52, (i % 2 ? 1 : -1) * w * 5.2, r1, 0);
        ctx.stroke();
        ctx.restore();
    }
    ctx.restore();

    // 4. Inner pupillary collarette starburst halo + subtle pigment flecks
    const colR = r * (catSlit ? 0.48 : pupilFrac + 0.14);
    ctx.strokeStyle = 'rgba(255,252,226,0.34)';
    ctx.lineWidth = r * 0.042;
    ctx.beginPath(); ctx.arc(cx, cy, colR, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 64; i++) {
        const a = (i * 2.39996);
        const d = r * (0.48 + ((i * 19) % 36) / 100);
        const pr = r * (0.010 + ((i * 7) % 6) * 0.004);
        ctx.fillStyle = i % 2 ? 'rgba(255,250,215,0.26)' : 'rgba(16,10,6,0.30)';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, pr, 0, Math.PI * 2); ctx.fill();
    }

    // 5. Lower luminous caustic crescent & soft rim bounce light
    const caust = ctx.createRadialGradient(cx, cy + r * 0.44, r * 0.04, cx, cy + r * 0.44, r * 0.64);
    caust.addColorStop(0, 'rgba(255,255,245,0.48)');
    caust.addColorStop(0.50, bright + '77');
    caust.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = caust;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.36, r * 0.66, 0, Math.PI * 2); ctx.fill();

    // 6. Top-half deep shadow under upper eyelid
    const topSh = ctx.createLinearGradient(0, cy - r, 0, cy + r * 0.14);
    topSh.addColorStop(0, 'rgba(6,6,12,0.68)');
    topSh.addColorStop(0.55, 'rgba(6,6,12,0.20)');
    topSh.addColorStop(1, 'rgba(6,6,12,0)');
    ctx.fillStyle = topSh; ctx.fillRect(cx - r, cy - r, r * 2, r * 1.15);

    // 7. Feathered dark outer limbal ring & outer iris shadow ring
    const lr = ctx.createRadialGradient(cx, cy, r * 0.76, cx, cy, r);
    lr.addColorStop(0, 'rgba(8,8,14,0)');
    lr.addColorStop(0.62, 'rgba(8,8,14,0.48)');
    lr.addColorStop(1, 'rgba(4,4,8,0.98)');
    ctx.fillStyle = lr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 8. Crisp velvet-black pupil (narrow vertical feline slit for cat)
    ctx.fillStyle = '#040407';
    ctx.beginPath();
    if (catSlit) ctx.ellipse(cx, cy, r * 0.21, r * 0.74, 0, 0, Math.PI * 2);
    else ctx.arc(cx, cy, r * pupilFrac, 0, Math.PI * 2);
    ctx.fill();

    // 9. Photographic 2-layer studio softbox window reflection + secondary crescent + faint lower sky bounce arc
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.28, cy - r * 0.34, r * 0.23, r * 0.145, -0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(235,248,255,0.82)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.04, cy - r * 0.45, r * 0.09, r * 0.055, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.beginPath();
    ctx.arc(cx + r * 0.31, cy + r * 0.28, r * 0.088, 0, Math.PI * 2);
    ctx.fill();
    // Subtle horizontal room skyline reflection strip inside corneal dome
    ctx.fillStyle = 'rgba(210,238,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + r * 0.06, cy - r * 0.12, r * 0.48, r * 0.036, -0.16, 0, Math.PI * 2);
    ctx.fill();
    // Faint lower sky bounce arc
    ctx.strokeStyle = 'rgba(220,245,255,0.34)';
    ctx.lineWidth = r * 0.048;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
    ctx.restore();

    // 10. Clean thin dark upper lash line at very top edge (sclera stays pure white!)
    ctx.strokeStyle = 'rgba(16,16,22,0.88)';
    ctx.lineWidth = S * 0.032;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + S * 0.06, S * Math.min(0.47, irisFrac + 0.08), Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

/* Embroidered white italic "Meat" + lightning-bolt logo texture for Hamster-Emily's trucker hat. */
function makeMeatHatTex(THREE) {
    if (typeof document === 'undefined') return null;
    const W = 1024, H = 512, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W * 0.50, H * 0.62);
    ctx.transform(1, -0.05, -0.30, 1, 0, 0);
    ctx.fillStyle = '#f4f6fa'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
    ctx.font = 'italic 900 216px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.strokeText('Meat', 0, 0); ctx.fillText('Meat', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#f4f6fa'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.16, H * 0.85); ctx.lineTo(W * 0.42, H * 0.66); ctx.lineTo(W * 0.37, H * 0.75);
    ctx.lineTo(W * 0.56, H * 0.66); ctx.lineTo(W * 0.50, H * 0.74); ctx.lineTo(W * 0.84, H * 0.68);
    ctx.lineTo(W * 0.48, H * 0.81); ctx.lineTo(W * 0.52, H * 0.73); ctx.lineTo(W * 0.34, H * 0.82);
    ctx.lineTo(W * 0.38, H * 0.74); ctx.closePath(); ctx.fill(); ctx.stroke();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/* Shared recessed multi-layered glossy 3D eyes with sculpted almond eyelid hoods & dark lash rim. */
function makeSculptEyes({ THREE, bone, add }, eyeR, pos, rotY, irisHex, lidHex, catSlit = false, irisFrac = 0.43, opts = {}) {
    const ball = (r, seg = 22) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
    const pupilFrac = opts.pupilFrac ?? (catSlit ? 0.38 : 0.46);
    const lidTilt = opts.lidTilt ?? 0.0;
    const upperDrop = opts.upperDrop ?? 0.24;
    const lowerRise = opts.lowerRise ?? 0.22;
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const irisTex = makeSculptIrisTex(THREE, irisHex, pupilFrac, catSlit, irisFrac);
    const irisMat = new THREE.MeshStandardMaterial({
        map: irisTex || null, color: irisTex ? 0xffffff : irisHex,
        emissive: 0xffffff, emissiveMap: irisTex || null, emissiveIntensity: 0.30,
        roughness: 0.06, metalness: 0.02
    });
    const lidMatLow = new THREE.MeshStandardMaterial({
        color: lidHex, roughness: 0.88,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const lidMatUp = new THREE.MeshStandardMaterial({
        color: lidHex, roughness: 0.88,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });
    const lidMatBlink = new THREE.MeshStandardMaterial({
        color: lidHex, roughness: 0.88,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
    });
    const linerMat = new THREE.MeshStandardMaterial({
        color: 0x111014, roughness: 0.42,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
    });
    const head = bone.head, eyes = [], lids = [];
    [-1, 1].forEach(s => {
        const e = new THREE.Group();
        e.position.set(pos[0] * s, pos[1], pos[2]);
        e.rotation.y = rotY * s;
        head.add(e);
        // Multi-tone radial iris sphere facing +Z (recessed inside socket!)
        const ir = add(e, ball(eyeR, 26), irisMat, 0, 0, 0);
        ir.rotation.y = -Math.PI / 2;
        // Single clean studio catchlight
        add(e, ball(eyeR * 0.12, 10), white, eyeR * 0.20, eyeR * 0.22, eyeR * 0.93);
        // Sculpted almond eyelid group (cleanly separated shell radii prevent mobile Z-fighting!)
        const lidGrp = new THREE.Group();
        lidGrp.rotation.z = lidTilt * s;
        e.add(lidGrp);
        const uHood = new THREE.SphereGeometry(eyeR * 1.11, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.32);
        const uLid = add(lidGrp, uHood, lidMatUp, 0, eyeR * upperDrop, eyeR * 0.02);
        uLid.rotation.x = -0.18;
        const lHood = new THREE.SphereGeometry(eyeR * 1.055, 22, 10, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28);
        const lLid = add(lidGrp, lHood, lidMatLow, 0, -eyeR * lowerRise, eyeR * 0.01);
        lLid.rotation.x = 0.16;
        // Crisp dark eyeliner / lash contour framing the almond opening
        const lash = add(lidGrp, new THREE.TorusGeometry(eyeR * 0.93, eyeR * (catSlit ? 0.072 : 0.056), 8, 24, Math.PI * 0.88),
            linerMat, 0, eyeR * 0.20, eyeR * 0.38);
        lash.rotation.z = Math.PI * 0.06;
        // Subtle lower lash contour
        const lowLash = add(lidGrp, new THREE.TorusGeometry(eyeR * 0.90, eyeR * (catSlit ? 0.052 : 0.034), 6, 22, Math.PI * (catSlit ? 0.84 : 0.72)),
            linerMat, 0, -eyeR * 0.22, eyeR * 0.37);
        lowLash.rotation.z = Math.PI * 1.14;
        // Animated blink upper lid tucked above hood
        const lid = add(lidGrp, new THREE.SphereGeometry(eyeR * 1.16, 18, 12), lidMatBlink, 0, eyeR * 1.66, eyeR * 0.03);
        lid.scale.set(1.06, 0.92, 1.0);
        eyes.push(e); lids.push(lid);
    });
    return { eyes, blink: (i, k) => { lids[i].position.y = eyeR * (1.66 - 1.64 * k); } };
}

/* Shared curved-claw + sculpted-toe + leathery-pad builder attached directly to paw0..3 bones.
   All claws use smoothly tapered curved splines (zero flat cones!) and stay safely >= locMinY. */
function makeCurvedClawGeo(THREE, len, rBase, droop) {
    const segs = 10, radSeg = 8;
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, -len * 0.18),
        new THREE.Vector3(0, droop * 0.24, len * 0.34),
        new THREE.Vector3(0, -droop * 0.28, len * 0.78),
        new THREE.Vector3(0, -droop * 0.98, len * 1.05)
    ]);
    const frames = curve.computeFrenetFrames(segs, false);
    const pos = [], uvs = [], idx = [];
    for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = curve.getPointAt(t);
        const r = Math.max(rBase * 0.09, rBase * Math.pow(1 - t, 0.78));
        // Slight lateral flattening like real mammalian claws (taller than wide!)
        const rx = r * 0.72, ry = r * 1.24;
        const N = frames.normals[i], B = frames.binormals[i];
        for (let j = 0; j <= radSeg; j++) {
            const a = (j / radSeg) * Math.PI * 2;
            const ca = Math.cos(a), sa = Math.sin(a);
            pos.push(
                p.x + N.x * ca * rx + B.x * sa * ry,
                p.y + N.y * ca * rx + B.y * sa * ry,
                p.z + N.z * ca * rx + B.z * sa * ry
            );
            uvs.push(j / radSeg, t);
        }
    }
    const stride = radSeg + 1;
    for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radSeg; j++) {
            const a = i * stride + j, b = a + stride, c = b + 1, d = a + 1;
            idx.push(a, b, d, b, c, d);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
}

function addSpeciesPaws(THREE, bone, cfg) {
    const toeMat = new THREE.MeshStandardMaterial({ color: cfg.toeColor, roughness: cfg.toeRough ?? 0.80, metalness: 0.02 });
    const padMat = new THREE.MeshStandardMaterial({
        color: cfg.padColor, roughness: cfg.padRough ?? 0.70, metalness: 0.02,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const clawMat = new THREE.MeshStandardMaterial({
        color: cfg.clawColor, roughness: cfg.clawRough ?? 0.25, metalness: cfg.clawMetal ?? 0.14
    });
    const tipMat = cfg.clawTipColor != null
        ? new THREE.MeshStandardMaterial({ color: cfg.clawTipColor, roughness: 0.30, metalness: 0.08 })
        : clawMat;
    const toeGeo = new THREE.SphereGeometry(1, 14, 11);
    const padGeo = new THREE.SphereGeometry(1, 16, 10);

    [0, 1, 2, 3].forEach(pi => {
        const pb = bone['paw' + pi];
        if (!pb) return;
        const isFront = pi < 2;
        const side = (pi % 2 === 0) ? -1 : 1; // -1 = left paw (-X), +1 = right paw (+X)
        const set = isFront ? cfg.front : cfg.hind;
        const grp = new THREE.Group();
        grp.name = 'sculptPaw' + pi;
        grp.position.set(side * (set.cx || 0), 0, 0);
        // Outward natural toe splay (positive rotation.y on left turns +Z toward +X; negate for outward!)
        grp.rotation.y = side * (set.yaw || 0);
        pb.add(grp);

        // Central metacarpal/metatarsal plush paw pad on the sole (slightly flattened)
        const mainPad = new THREE.Mesh(padGeo, padMat);
        mainPad.scale.set(set.padRx, set.padRy || 0.011, set.padRz);
        mainPad.position.set(0, set.padY, set.padZ);
        grp.add(mainPad);

        set.toes.forEach(t => {
            const tx = -side * t.x; // mirror left/right symmetrically
            // Sculpted rounded toe knuckle
            const toe = new THREE.Mesh(toeGeo, toeMat);
            toe.scale.set(t.rx, t.ry, t.rz);
            toe.position.set(tx, t.y, t.z);
            toe.rotation.y = -side * (t.splay || 0);
            grp.add(toe);

            // Soft individual digital "toe-bean" pad tucked underneath each toe
            const bean = new THREE.Mesh(padGeo, padMat);
            bean.scale.set(t.rx * 0.72, Math.max(0.006, (set.padRy || 0.011) * 0.85), t.rz * 0.62);
            bean.position.set(tx, Math.min(t.y - t.ry * 0.64, set.padY + 0.002), t.z + t.rz * 0.14);
            grp.add(bean);

            // Tapered curved mammalian claw emerging naturally from toe tip
            const clawG = new THREE.Group();
            clawG.position.set(tx, t.y + t.ry * 0.04, t.z + t.rz * 0.62);
            clawG.rotation.y = -side * (t.splay || 0);
            grp.add(clawG);
            const cMesh = new THREE.Mesh(makeCurvedClawGeo(THREE, t.clawLen, t.clawR, t.droop), clawMat);
            clawG.add(cMesh);
            if (cfg.clawTipColor != null) {
                const tip = new THREE.Mesh(makeCurvedClawGeo(THREE, t.clawLen * 0.42, t.clawR * 0.56, t.droop * 0.52), tipMat);
                tip.position.set(0, -t.droop * 0.24, t.clawLen * 0.56);
                clawG.add(tip);
            }
        });
    });
}

/* Helper: small inverted rounded triangular animal nose (cat & hamster). */
function makeTriNose(THREE, width, height, depth) {
    const sh = new THREE.Shape();
    sh.moveTo(0, -height * 0.56);
    sh.quadraticCurveTo(width * 0.58, height * 0.18, width * 0.42, height * 0.44);
    sh.quadraticCurveTo(0, height * 0.56, -width * 0.42, height * 0.44);
    sh.quadraticCurveTo(-width * 0.58, height * 0.18, 0, -height * 0.56);
    const geo = new THREE.ExtrudeGeometry(sh, {
        depth: depth * 0.65, bevelEnabled: true,
        bevelThickness: depth * 0.35, bevelSize: width * 0.12, bevelSegments: 4, curveSegments: 10
    });
    geo.center();
    return geo;
}

/* Helper: delicate curved tapered whiskers drooping naturally from whisker pads. */
function addCurvedWhiskers(THREE, parent, colorHex, origins, reach, droop, backZ, rStart) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    [-1, 1].forEach(s => {
        origins.forEach(([ox, oy, oz], idx) => {
            const spread = (idx - (origins.length - 1) / 2);
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(s * ox, oy, oz),
                new THREE.Vector3(s * (ox + reach * 0.46), oy + spread * 0.010 - droop * 0.24, oz - backZ * 0.35),
                new THREE.Vector3(s * (ox + reach), oy + spread * 0.018 - droop, oz - backZ)
            ]);
            const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, rStart * (1 - idx * 0.08), 5, false), mat);
            parent.add(mesh);
        });
    });
}

/* Getty-Spaghetti: detailed emerald-gold slit eyes, pink nose, whiskers, snug amber/cyan cyber collar. */
function dressCat(kit) {
    const { THREE, bone, skin, add, look, metal, glow, eyeR } = kit;
    skin.material.emissiveIntensity = 1.95;
    skin.material.roughness = 0.56;
    const { eyes, blink } = makeSculptEyes(kit, eyeR, [0.104, 0.106, 0.194], 0.24, 0xc8dc68, 0xd98e26, true, 0.43,
        { lidTilt: 0.20, upperDrop: 0.22, lowerRise: 0.21 });
    // Small accurate triangular pink cat nose (satin-matte nose leather)
    const nose = add(bone.head, makeTriNose(THREE, 0.052, 0.038, 0.026),
        new THREE.MeshStandardMaterial({ color: 0xc46b5e, roughness: 0.58, metalness: 0.04 }), 0, 0.026, 0.326);
    const nostMat = new THREE.MeshStandardMaterial({ color: 0x5c261f, roughness: 0.85 });
    [-1, 1].forEach(s => add(nose, new THREE.SphereGeometry(0.0046, 8, 6), nostMat, s * 0.011, -0.003, 0.013));
    // Fine curved tapered feline whiskers drooping naturally from whisker pads
    addCurvedWhiskers(THREE, bone.head, 0xf2ece0,
        [[0.056, 0.014, 0.295], [0.060, 0.003, 0.298], [0.054, -0.009, 0.293]],
        0.19, 0.046, 0.068, 0.0017);
    // Upgraded contoured matte-obsidian cyber collar matching Bram-Core / Blizzard-Bolt craft
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x171a22, roughness: 0.42, metalness: 0.25 });
    const gunmetal = new THREE.MeshStandardMaterial({ color: 0x5c6472, roughness: 0.28, metalness: 0.85 });
    const goldRail = new THREE.MeshStandardMaterial({ color: 0xd4a448, roughness: 0.26, metalness: 0.86 });
    const cyanPipe = glow(0x00f3ff, 2.1);
    const amberPipe = glow(0xffb830, 1.9);
    const cyanCore = glow(0xaafbff, 2.4);

    // Seated snug & flush around Getty's fused SDF neck plane (rel neck bone [0, 0.911, 0.36])
    const collar = new THREE.Group();
    collar.name = 'gettyCyberCollar';
    collar.position.set(0, 0.140, 0.064);
    collar.rotation.x = 0.38;
    bone.neck.add(collar);

    const rx = 0.172, rz = 0.176;
    const makeEllipRing = (rOff, yOff, tube, radSeg = 10, tubSeg = 64) => {
        const g = new THREE.TorusGeometry(1, tube, radSeg, tubSeg);
        g.rotateX(Math.PI / 2);
        g.scale(rx + rOff, 1, rz + rOff);
        g.translate(0, yOff, 0);
        return g;
    };

    // Main beveled matte-obsidian/charcoal cyber collar band
    const bandMesh = add(collar, new THREE.CylinderGeometry(1, 1.03, 0.044, 64, 1, true), bandMat, 0, 0, 0);
    bandMesh.scale.set(rx + 0.008, 1, rz + 0.008);
    add(collar, makeEllipRing(0.007, 0, 0.019, 10, 64), bandMat, 0, 0, 0);
    // Chamfered brushed-gold / gunmetal upper & lower trim rails
    add(collar, makeEllipRing(0.010, 0.022, 0.0068, 10, 64), goldRail, 0, 0, 0);
    add(collar, makeEllipRing(0.013, -0.022, 0.0068, 10, 64), gunmetal, 0, 0, 0);
    // Crisp glowing cyan (upper) & amber-gold (lower) fiber-optic edge piping
    add(collar, makeEllipRing(0.016, 0.013, 0.0032, 8, 64), cyanPipe, 0, 0, 0);
    add(collar, makeEllipRing(0.018, -0.013, 0.0032, 8, 64), amberPipe, 0, 0, 0);

    // 10 tactile brushed-gold micro-rivets evenly spaced around the band
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
        const px = Math.sin(a) * (rx + 0.024);
        const pz = Math.cos(a) * (rz + 0.024);
        add(collar, new THREE.SphereGeometry(0.0052, 10, 8), goldRail, px, 0, pz);
    }

    // Sleek rear buckle clasp housing
    const ca = Math.PI;
    const clasp = new THREE.Group();
    clasp.position.set(Math.sin(ca) * (rx + 0.018), 0, Math.cos(ca) * (rz + 0.018));
    clasp.rotation.y = ca;
    collar.add(clasp);
    add(clasp, new THREE.BoxGeometry(0.056, 0.052, 0.020), gunmetal, 0, 0, 0);
    add(clasp, new THREE.BoxGeometry(0.036, 0.034, 0.025), bandMat, 0, 0, 0.003);
    add(clasp, new THREE.BoxGeometry(0.011, 0.042, 0.029), goldRail, 0, 0, 0.006);

    // Refined front metal bail & multi-layered glowing cyan hex/cat-bell energy charm
    const bail = new THREE.Group();
    bail.position.set(0, -0.032, rz + 0.024);
    bail.rotation.x = -0.18;
    collar.add(bail);
    add(bail, new THREE.TorusGeometry(0.014, 0.0042, 8, 20), gunmetal, 0, 0.008, 0);
    add(bail, new THREE.BoxGeometry(0.020, 0.017, 0.012), goldRail, 0, -0.005, 0.003);

    const medal = new THREE.Group();
    medal.position.set(0, -0.058, 0.008);
    medal.rotation.x = -0.08;
    bail.add(medal);
    // Outer chamfered gunmetal hex bezel
    add(medal, new THREE.CylinderGeometry(0.054, 0.058, 0.018, 6), gunmetal, 0, 0, 0).rotation.x = Math.PI / 2;
    // Inner brushed-gold hex rim
    add(medal, new THREE.CylinderGeometry(0.044, 0.046, 0.022, 6), goldRail, 0, 0, 0.004).rotation.x = Math.PI / 2;
    // Radiant glowing cyan hex core
    add(medal, new THREE.CylinderGeometry(0.035, 0.035, 0.026, 6), cyanPipe, 0, 0, 0.008).rotation.x = Math.PI / 2;
    // Crisp ice-cyan inner facet + subtle horizontal cat-bell slit accent
    add(medal, new THREE.CylinderGeometry(0.018, 0.018, 0.030, 6), cyanCore, 0, 0, 0.012).rotation.x = Math.PI / 2;
    add(medal, new THREE.BoxGeometry(0.046, 0.006, 0.031), bandMat, 0, -0.010, 0.013);
    add(medal, new THREE.SphereGeometry(0.0055, 8, 8), cyanCore, 0, -0.010, 0.030);
    // Sleek dual brushed-gold & glowing cyan cyber-cuff ear studs on left outer ear
    const stud = add(bone.head, new THREE.CylinderGeometry(0.018, 0.018, 0.011, 16), goldRail, -0.270, 0.332, 0.032);
    stud.rotation.z = Math.PI / 2;
    const studCore = add(bone.head, new THREE.CylinderGeometry(0.011, 0.011, 0.015, 16), glow(0x00f3ff, 2.35), -0.270, 0.332, 0.032);
    studCore.rotation.z = Math.PI / 2;
    const stud2 = add(bone.head, new THREE.CylinderGeometry(0.012, 0.012, 0.010, 12), gunmetal, -0.256, 0.368, 0.030);
    stud2.rotation.z = Math.PI / 2;
    const stud2Core = add(bone.head, new THREE.CylinderGeometry(0.007, 0.007, 0.014, 12), glow(0xffb830, 2.2), -0.256, 0.368, 0.030);
    stud2Core.rotation.z = Math.PI / 2;

    // Realistic feline paws: 4 rounded mitten toes, plush dusty-rose toe-beans & delicate curved ivory claws!
    addSpeciesPaws(THREE, bone, {
        toeColor: 0xe38c34, toeRough: 0.72,
        padColor: 0xd9848c, padRough: 0.62,
        clawColor: 0xf1eadb, clawRough: 0.22, clawMetal: 0.04,
        front: {
            yaw: 0, cx: 0, padY: -0.101, padZ: 0.048, padRx: 0.046, padRy: 0.009, padRz: 0.036,
            toes: [
                { x: -0.042, y: -0.070, z: 0.112, rx: 0.017, ry: 0.020, rz: 0.028, splay: -0.20, clawLen: 0.021, clawR: 0.0046, droop: 0.012 },
                { x: -0.014, y: -0.066, z: 0.125, rx: 0.018, ry: 0.021, rz: 0.030, splay: -0.05, clawLen: 0.024, clawR: 0.0050, droop: 0.014 },
                { x:  0.014, y: -0.066, z: 0.125, rx: 0.018, ry: 0.021, rz: 0.030, splay:  0.05, clawLen: 0.024, clawR: 0.0050, droop: 0.014 },
                { x:  0.042, y: -0.070, z: 0.112, rx: 0.017, ry: 0.020, rz: 0.028, splay:  0.20, clawLen: 0.021, clawR: 0.0046, droop: 0.012 }
            ]
        },
        hind: {
            yaw: 0, cx: 0, padY: -0.101, padZ: 0.046, padRx: 0.046, padRy: 0.009, padRz: 0.040,
            toes: [
                { x: -0.042, y: -0.072, z: 0.114, rx: 0.017, ry: 0.019, rz: 0.028, splay: -0.18, clawLen: 0.020, clawR: 0.0045, droop: 0.011 },
                { x: -0.014, y: -0.068, z: 0.127, rx: 0.018, ry: 0.020, rz: 0.030, splay: -0.04, clawLen: 0.022, clawR: 0.0048, droop: 0.013 },
                { x:  0.014, y: -0.068, z: 0.127, rx: 0.018, ry: 0.020, rz: 0.030, splay:  0.04, clawLen: 0.022, clawR: 0.0048, droop: 0.013 },
                { x:  0.042, y: -0.072, z: 0.114, rx: 0.017, ry: 0.019, rz: 0.028, splay:  0.18, clawLen: 0.020, clawR: 0.0045, droop: 0.011 }
            ]
        }
    });
    return { nose, eyes, blink };
}

/* Hamster-Emily: glossy amber-hazel eyes, cyber glasses, black "Meat" trucker hat, neon-lime collar. */
function dressHamster(kit) {
    const { THREE, bone, skin, add, glow, eyeR } = kit;
    skin.material.emissiveIntensity = 1.95;
    skin.material.roughness = 0.60;
    // Recessed cute large round-almond blue hamster eyes (head bone @ 0, 0.768, 0.38)
    const eyeX = 0.152, eyeY = 0.090, eyeZ = 0.252;
    const { eyes, blink } = makeSculptEyes(kit, eyeR, [eyeX, eyeY, eyeZ], 0.24, 0x4ea3eb, 0xd4a472, false, 0.43,
        { pupilFrac: 0.48, upperDrop: 0.22, lowerRise: 0.20 });
    // Small cute triangular pink hamster nose (satin-matte)
    const nose = add(bone.head, makeTriNose(THREE, 0.046, 0.034, 0.024),
        new THREE.MeshStandardMaterial({ color: 0xe695a2, roughness: 0.58, metalness: 0.03 }), 0, -0.028, 0.404);
    // Tiny delicate curved whiskers
    addCurvedWhiskers(THREE, bone.head, 0xf0e8dc,
        [[0.056, -0.034, 0.380], [0.058, -0.044, 0.376]],
        0.135, 0.036, 0.052, 0.0014);

    // ---- Signature Cyber Glasses (jet-black rims + cyan accent rings + tinted lenses + temples) ----
    const frames = new THREE.Group();
    frames.name = 'hamsterCyberGlasses';
    bone.head.add(frames);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.24, metalness: 0.55 });
    const glassTitanium = new THREE.MeshStandardMaterial({ color: 0x8ea0b6, roughness: 0.24, metalness: 0.90 });
    const rimGlow = glow(0x00e5ff, 1.85);
    const magAccent = glow(0xff2da6, 1.75);
    const lensMat = new THREE.MeshStandardMaterial({
        color: 0xbef5ff, transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0.18,
        side: THREE.DoubleSide, depthWrite: false
    });
    const glassZ = 0.326;
    const gR = 0.058;
    [-1, 1].forEach(s => {
        const x = eyeX * s;
        add(frames, new THREE.CircleGeometry(gR * 1.42, 28), lensMat, x, eyeY, glassZ);
        add(frames, new THREE.TorusGeometry(gR * 1.50, gR * 0.22, 10, 32), frameMat, x, eyeY, glassZ);
        add(frames, new THREE.TorusGeometry(gR * 1.68, gR * 0.06, 6, 28), rimGlow, x, eyeY, glassZ + gR * 0.04);
        add(frames, new THREE.TorusGeometry(gR * 1.50, gR * 0.05, 6, 28), glassTitanium, x, eyeY, glassZ - gR * 0.09);
        const hingeX = s * (eyeX + gR * 1.58);
        add(frames, new THREE.BoxGeometry(gR * 0.24, gR * 0.26, gR * 0.24), rimGlow, hingeX, eyeY + gR * 0.08, glassZ - gR * 0.04);
        add(frames, new THREE.BoxGeometry(gR * 0.14, gR * 0.14, gR * 0.14), magAccent, hingeX + s * gR * 0.12, eyeY + gR * 0.08, glassZ - gR * 0.04);
        add(frames, new THREE.SphereGeometry(gR * 0.11, 8, 8), glassTitanium, s * (eyeX - gR * 1.15), eyeY - gR * 0.25, glassZ - gR * 0.10);
        const armCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(hingeX, eyeY + gR * 0.08, glassZ - gR * 0.04),
            new THREE.Vector3(s * 0.305, eyeY + gR * 0.12, 0.10),
            new THREE.Vector3(s * 0.295, eyeY + gR * 0.16, -0.14)
        ]);
        frames.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, gR * 0.12, 8, false), frameMat));
        const glowArmCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(hingeX + s * 0.008, eyeY + gR * 0.08, glassZ - gR * 0.06),
            new THREE.Vector3(s * 0.313, eyeY + gR * 0.12, 0.10),
            new THREE.Vector3(s * 0.303, eyeY + gR * 0.16, -0.02)
        ]);
        frames.add(new THREE.Mesh(new THREE.TubeGeometry(glowArmCurve, 10, gR * 0.032, 6, false), rimGlow));
    });
    add(frames, new THREE.TorusGeometry(eyeX * 0.46, gR * 0.18, 8, 16, Math.PI), frameMat, 0, eyeY + gR * 0.10, glassZ + gR * 0.04);

    // ---- Signature Black "Meat" Trucker Hat seated between her rounded ears ----
    const hatGroup = new THREE.Group();
    hatGroup.name = 'hamsterMeatHat';
    hatGroup.position.set(0, 0.24, -0.02);
    hatGroup.rotation.x = -0.12;
    bone.head.add(hatGroup);
    const capBlack = new THREE.MeshStandardMaterial({ color: 0x131418, roughness: 0.88, metalness: 0.05, side: THREE.DoubleSide });
    const capBand = new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.92, metalness: 0.04 });
    const crownR = 0.235, crownH = 0.21;
    const crownGeo = new THREE.SphereGeometry(crownR, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
    crownGeo.scale(1.04, crownH / crownR, 1.08);
    hatGroup.add(new THREE.Mesh(crownGeo, capBlack));
    const btn = add(hatGroup, new THREE.SphereGeometry(0.028, 12, 10), capBlack, 0, crownH * 1.01, 0);
    btn.scale.set(1, 0.55, 1);
    const rim = add(hatGroup, new THREE.TorusGeometry(crownR * 1.01, 0.012, 8, 32), capBand, 0, 0.01, 0);
    rim.rotation.x = Math.PI / 2; rim.scale.set(1.04, 1.08, 1);
    add(hatGroup, new THREE.BoxGeometry(crownR * 0.56, 0.035, 0.018), capBand, 0, 0.025, -crownR * 1.06);
    [-0.038, -0.019, 0, 0.019, 0.038].forEach(ox => {
        add(hatGroup, new THREE.SphereGeometry(0.006, 6, 6), glassTitanium, ox, 0.025, -crownR * 1.095);
    });
    // Curved front visor brim
    const brimW = crownR * 1.98, brimD = 0.25, brimT = 0.016;
    const brimGeo = new THREE.BoxGeometry(brimW, brimT, brimD, 16, 1, 8);
    brimGeo.translate(0, 0, brimD * 0.5);
    const bp = brimGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
        const vx = bp.getX(i), vy = bp.getY(i), vz = bp.getZ(i);
        const nx = vx / (brimW * 0.5), nz = vz / brimD;
        bp.setXYZ(i, vx, vy - 0.10 * brimW * nx * nx * (0.3 + 0.7 * nz) - 0.055 * brimD * nz, vz * (1 - 0.34 * nx * nx));
    }
    brimGeo.computeVertexNormals();
    add(hatGroup, brimGeo, capBlack, 0, 0.015, crownR * 0.78);
    const logoTex = makeMeatHatTex(THREE);
    if (logoTex) {
        const lgGeo = new THREE.CylinderGeometry(crownR * 0.76, crownR * 1.02, crownH * 0.72, 24, 1, true, -0.70, 1.40);
        lgGeo.scale(1.06, 1.0, 1.11);
        add(hatGroup, lgGeo, new THREE.MeshStandardMaterial({
            map: logoTex, transparent: true, alphaTest: 0.05, roughness: 0.55,
            polygonOffset: true, polygonOffsetFactor: -2
        }), 0, crownH * 0.44, 0.01);
    }

    // Realistic dainty Syrian hamster paws: soft dusty-pink hairless toes, pink pads & micro ivory claws!
    // Front paws angle gently outward (verified paw0 cx=-0.013), hind paws have 5 slender toes.
    addSpeciesPaws(THREE, bone, {
        toeColor: 0xe6a6ac, toeRough: 0.56,
        padColor: 0xd48b94, padRough: 0.58,
        clawColor: 0xf4eadc, clawRough: 0.24, clawMetal: 0.03,
        front: {
            yaw: 0.28, cx: 0.013, padY: -0.077, padZ: 0.046, padRx: 0.042, padRy: 0.008, padRz: 0.034,
            toes: [
                { x: -0.034, y: -0.054, z: 0.112, rx: 0.012, ry: 0.012, rz: 0.025, splay: -0.24, clawLen: 0.022, clawR: 0.0034, droop: 0.010 },
                { x: -0.011, y: -0.052, z: 0.123, rx: 0.013, ry: 0.013, rz: 0.028, splay: -0.07, clawLen: 0.025, clawR: 0.0036, droop: 0.011 },
                { x:  0.012, y: -0.052, z: 0.120, rx: 0.013, ry: 0.013, rz: 0.028, splay:  0.08, clawLen: 0.024, clawR: 0.0036, droop: 0.011 },
                { x:  0.034, y: -0.054, z: 0.105, rx: 0.012, ry: 0.012, rz: 0.024, splay:  0.24, clawLen: 0.020, clawR: 0.0033, droop: 0.009 }
            ]
        },
        hind: {
            yaw: 0, cx: 0, padY: -0.078, padZ: 0.046, padRx: 0.048, padRy: 0.008, padRz: 0.044,
            toes: [
                { x: -0.048, y: -0.060, z: 0.124, rx: 0.012, ry: 0.012, rz: 0.028, splay: -0.26, clawLen: 0.024, clawR: 0.0036, droop: 0.011 },
                { x: -0.024, y: -0.058, z: 0.136, rx: 0.0125, ry: 0.0125, rz: 0.031, splay: -0.10, clawLen: 0.028, clawR: 0.0038, droop: 0.012 },
                { x:  0.000, y: -0.057, z: 0.140, rx: 0.013, ry: 0.013, rz: 0.032, splay:  0.00, clawLen: 0.030, clawR: 0.0039, droop: 0.013 },
                { x:  0.024, y: -0.058, z: 0.136, rx: 0.0125, ry: 0.0125, rz: 0.031, splay:  0.10, clawLen: 0.028, clawR: 0.0038, droop: 0.012 },
                { x:  0.048, y: -0.060, z: 0.124, rx: 0.012, ry: 0.012, rz: 0.028, splay:  0.26, clawLen: 0.024, clawR: 0.0036, droop: 0.011 }
            ]
        }
    });

    // No green chest medallion or neon-lime collar dot on Hamster-Emily.
    return { nose, eyes, blink };
}

/* Spike-Node: dark-framed almond eyes, button nose, and flagship contoured cyber-node collar. */
function dressSpike(kit) {
    const { THREE, bone, skin, add, look, glow, eyeR } = kit;
    skin.material.emissiveIntensity = 1.95;
    skin.material.roughness = 0.62;
    // Recessed cute dark-framed almond hedgehog eyes (head bone @ 0, 0.496, 0.30)
    const { eyes, blink } = makeSculptEyes(kit, eyeR, [0.118, 0.062, 0.218], 0.26, 0x6d4728, 0x3a302b, false, 0.44,
        { pupilFrac: 0.50, upperDrop: 0.22, lowerRise: 0.20 });
    // Smaller slightly flattened dark button nose (satin-damp roughness + nostril slits)
    const nose = add(bone.head, new THREE.SphereGeometry(0.034, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0x281e18, roughness: 0.38, metalness: 0.10 }), 0, -0.044, 0.436);
    nose.scale.set(1.18, 0.84, 0.78);
    const nostMat = new THREE.MeshStandardMaterial({ color: 0x050404, roughness: 0.90 });
    [-1, 1].forEach(s => add(nose, new THREE.SphereGeometry(0.0055, 8, 6), nostMat, s * 0.014, -0.004, 0.028));

    // Upgraded flagship contoured matte-obsidian cyber collar matching Blizzard-Bolt / Bram-Core craft
    const obsidian = new THREE.MeshStandardMaterial({ color: 0x11161e, roughness: 0.40, metalness: 0.52 });
    const titanium = new THREE.MeshStandardMaterial({ color: 0x9aa9be, roughness: 0.24, metalness: 0.92 });
    const lime = glow(look.accent, 2.2);
    const cyan = glow(0x00f3ff, 2.15);
    const nodeCore = glow(0xd8ffff, 2.45);

    const collar = new THREE.Group();
    collar.name = 'spikeCyberCollar';
    collar.position.set(0, 0.44, 0.25);
    collar.rotation.x = 1.24;
    bone.body.add(collar);

    const rx = 0.296, ry = 0.256;
    const makeBand = (rOff, zOff, tube, radSeg = 10, tubSeg = 56) => {
        const g = new THREE.TorusGeometry(1, tube, radSeg, tubSeg);
        g.scale(rx + rOff, ry + rOff, 1);
        g.translate(0, 0, zOff);
        return g;
    };
    // Matte-obsidian main band + chamfered brushed-titanium upper/lower rails
    add(collar, makeBand(0, 0, 0.024, 10, 56), obsidian, 0, 0, 0);
    add(collar, makeBand(0.006, 0.022, 0.0085, 8, 56), titanium, 0, 0, 0);
    add(collar, makeBand(0.006, -0.022, 0.0085, 8, 56), titanium, 0, 0, 0);
    // Dual electric-cyan & neon-lime fiber-optic edge piping
    add(collar, makeBand(0.017, 0.013, 0.0044, 8, 56), cyan, 0, 0, 0);
    add(collar, makeBand(0.017, -0.013, 0.0044, 8, 56), lime, 0, 0, 0);
    // 10 brushed-titanium micro-rivets evenly spaced around the collar
    const rivetGeo = new THREE.SphereGeometry(0.0072, 8, 8);
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
        add(collar, rivetGeo, titanium, Math.cos(a) * (rx + 0.023), Math.sin(a) * (ry + 0.023), 0);
    }
    // Rear buckle clasp housing
    const clasp = new THREE.Group();
    clasp.position.set(0, -(ry + 0.016), 0);
    collar.add(clasp);
    add(clasp, new THREE.BoxGeometry(0.068, 0.026, 0.062), titanium, 0, 0, 0);
    add(clasp, new THREE.BoxGeometry(0.044, 0.032, 0.044), obsidian, 0, 0, 0);
    add(clasp, new THREE.BoxGeometry(0.014, 0.038, 0.052), cyan, 0, 0, 0);

    // Front brushed-titanium bail + multi-layered beveled hexagonal cyber-node pendant
    const medal = new THREE.Group();
    medal.position.set(0, 0.32, 0.478);
    bone.body.add(medal);
    add(medal, new THREE.TorusGeometry(0.016, 0.0048, 8, 18), titanium, 0, 0.058, -0.004);
    add(medal, new THREE.CylinderGeometry(0.062, 0.068, 0.020, 6), titanium, 0, 0, 0).rotation.x = Math.PI / 2;
    add(medal, new THREE.CylinderGeometry(0.051, 0.051, 0.024, 6), obsidian, 0, 0, 0.005).rotation.x = Math.PI / 2;
    const hexRim = add(medal, new THREE.TorusGeometry(0.046, 0.0034, 6, 6), cyan, 0, 0, 0.018);
    hexRim.rotation.z = Math.PI / 6;
    add(medal, new THREE.CylinderGeometry(0.034, 0.034, 0.028, 6), lime, 0, 0, 0.011).rotation.x = Math.PI / 2;
    add(medal, new THREE.CylinderGeometry(0.018, 0.018, 0.032, 6), nodeCore, 0, 0, 0.016).rotation.x = Math.PI / 2;

    // Realistic European hedgehog paws: 5 splayed dark-taupe toes, dusky pads & slim curved digging claws!
    addSpeciesPaws(THREE, bone, {
        toeColor: 0x5c4a3e, toeRough: 0.72,
        padColor: 0x4b3b34, padRough: 0.74,
        clawColor: 0x8f7a61, clawTipColor: 0xd8cab2, clawRough: 0.28, clawMetal: 0.06,
        front: {
            yaw: 0, cx: 0, padY: -0.058, padZ: 0.032, padRx: 0.050, padRy: 0.007, padRz: 0.042,
            toes: [
                { x: -0.045, y: -0.042, z: 0.097, rx: 0.012, ry: 0.012, rz: 0.025, splay: -0.28, clawLen: 0.026, clawR: 0.0038, droop: 0.013 },
                { x: -0.023, y: -0.040, z: 0.112, rx: 0.013, ry: 0.013, rz: 0.028, splay: -0.12, clawLen: 0.032, clawR: 0.0042, droop: 0.015 },
                { x:  0.000, y: -0.039, z: 0.117, rx: 0.0135, ry: 0.0135, rz: 0.029, splay:  0.00, clawLen: 0.034, clawR: 0.0044, droop: 0.016 },
                { x:  0.023, y: -0.040, z: 0.111, rx: 0.013, ry: 0.013, rz: 0.028, splay:  0.12, clawLen: 0.032, clawR: 0.0042, droop: 0.015 },
                { x:  0.045, y: -0.042, z: 0.097, rx: 0.012, ry: 0.012, rz: 0.025, splay:  0.28, clawLen: 0.026, clawR: 0.0038, droop: 0.013 }
            ]
        },
        hind: {
            yaw: 0, cx: 0, padY: -0.058, padZ: 0.036, padRx: 0.052, padRy: 0.007, padRz: 0.046,
            toes: [
                { x: -0.046, y: -0.042, z: 0.104, rx: 0.012, ry: 0.012, rz: 0.025, splay: -0.25, clawLen: 0.024, clawR: 0.0038, droop: 0.012 },
                { x: -0.023, y: -0.040, z: 0.116, rx: 0.013, ry: 0.013, rz: 0.028, splay: -0.10, clawLen: 0.029, clawR: 0.0041, droop: 0.014 },
                { x:  0.000, y: -0.039, z: 0.124, rx: 0.0135, ry: 0.0135, rz: 0.029, splay:  0.00, clawLen: 0.031, clawR: 0.0042, droop: 0.015 },
                { x:  0.023, y: -0.040, z: 0.116, rx: 0.013, ry: 0.013, rz: 0.028, splay:  0.10, clawLen: 0.029, clawR: 0.0041, droop: 0.014 },
                { x:  0.046, y: -0.042, z: 0.104, rx: 0.012, ry: 0.012, rz: 0.025, splay:  0.25, clawLen: 0.024, clawR: 0.0038, droop: 0.012 }
            ]
        }
    });
    return { nose, eyes, blink };
}
