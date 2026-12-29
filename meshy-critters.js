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
    bramcore: 'models/critters/bramcore-meshy.glb?v=c092869d4030',
    gettyspaghetti: 'models/critters/gettyspaghetti-meshy.glb?v=99de59c15b90',
    hamster: 'models/critters/hamster-meshy.glb?v=52c66934264b',
    spikenode: 'models/critters/spikenode-meshy.glb?v=60b81c1248a6'
};

/* Leg poses are [hip, knee, paw] turns. `pitch`, `y` and `z` place the body in
   a sit; `legL` sets how far animateRig() lowers it to rest.
   Each species walk solver receives (front, hip, knee, paw, swing) where
   swing in [0..1] is the foot-lift phase so planted paws stay flat on the deck
   and lifted paws tuck gracefully with realistic wrist/ankle roll. */
const dogWalk = (front, hip, knee, paw = 0, swing = 0) => {
    if (front) {
        const h = hip * 0.96;
        const k = -0.46 * knee;
        // Keep paw flat during stance; softly flex wrist backward during peak swing
        const p = -(h + k) * (1 - swing * 0.45) + 0.52 * knee * swing;
        return [h, k, p];
    }
    const h = hip * 0.86;
    const k = knee * 0.78;
    const p = -(h + k) * (1 - swing * 0.55) - 0.36 * knee * swing;
    return [h, k, p];
};
const catWalk = (front, hip, knee, paw = 0, swing = 0) => {
    if (front) {
        // Graceful feline reach: delicate wrist tuck on lift revealing pink toe beans
        const h = hip * 1.02;
        const k = -0.58 * knee;
        const p = -(h + k) * (1 - swing * 0.65) + 0.76 * knee * swing;
        return [h, k, p];
    }
    const h = hip * 0.90;
    const k = knee * 0.84;
    const p = -(h + k) * (1 - swing * 0.60) - 0.48 * knee * swing;
    return [h, k, p];
};
const bearWalk = (front, hip, knee, paw = 0, swing = 0) => {
    // Plantigrade bear amble: heavy sole stays level through stance, rolling heel-to-toe on swing
    if (front) {
        const h = hip * 0.88;
        const k = -0.44 * knee;
        const p = -(h + k) * (1 - swing * 0.38) + 0.38 * knee * swing;
        return [h, k, p];
    }
    const h = hip * 0.84;
    const k = knee * 0.72;
    const p = -(h + k) * (1 - swing * 0.42) - 0.28 * knee * swing;
    return [h, k, p];
};
const smallWalk = (mul, kneeMul, backCurl) => (front, hip, knee, paw = 0, swing = 0) => {
    const h = hip * mul;
    const k = (front ? -0.42 : 1.0) * knee * kneeMul;
    const p = -(h + k) * (1 - swing * 0.45) + (front ? 1 : -1) * knee * backCurl * swing;
    return [h, k, p];
};
const RIG = {
    iggybyte: {
        mesh: 'IggyByte', height: 0.62, tall: 1.735, legL: 1.12, eyeR: 0.055, hipY: 0.79, tail: -0.55,
        pick: [['body', 0, 0.85, 0.02, 0.42], ['head', 0, 0.15, 0.1, 0.36]],
        rest: { front: [0.76, -2.26, 1.50], back: [-1.52, 2.34, -0.82], pitch: 0.04, y: -0.34, neck: 0.36, head: 0.22, headYaw: -0.28, headRoll: 0.32, bodyRoll: 0.08, bodyYaw: 0.06, earDroop: 0.24, tail: 0.12, muzzleZ: 0.34, muzzleY: -0.02 },
        sit: { front: [0.68, 0, 0.02], back: [-1.10, 2.05, -0.75], pitch: -0.70, y: -0.10, z: 0.42, neck: 0.52 },
        eat: { neck: 0.62, head: 0.12, pitch: 0.16 }, watch: 0.4, wag: [0.7, 0.3], jaw: 0.92,
        walk: dogWalk, earRest: 0.22, dress: dressIggy, muzzleZ: 0.365, muzzleY: -0.162
    },
    kodavolt: {
        mesh: 'BlizzardBolt', height: 0.66, tall: 1.73, legL: 1.10, eyeR: 0.055, hipY: 0.79, tail: -0.68,
        pick: [['body', 0, 0.82, 0, 0.44], ['head', 0, 0.12, 0.08, 0.34], ['tail', 0, 0.18, -0.4, 0.24]],
        rest: { front: [0.72, -2.20, 1.48], back: [-1.46, 2.18, -0.72], pitch: 0.06, y: -0.32, neck: 0.42, head: 0.26, headYaw: -0.58, headRoll: 0.26, bodyRoll: 0.16, bodyYaw: 0.28, earDroop: 0.26, tail: 1.18, tailYaw: 1.05, frontZ: 0.12 },
        sit: { front: [0.68, 0, 0.02], back: [-1.10, 1.86, -0.60], pitch: -0.70, y: -0.10, z: 0.42, neck: 0.52, tail: 0.75 },
        eat: { neck: 0.62, head: 0.12, pitch: 0.16 }, watch: 0.4, wag: [0.55, 0.12], jaw: 0.96,
        walk: dogWalk, earRest: 0.22, dress: dressBolt, muzzleZ: 0.345, muzzleY: -0.104
    },
    bramcore: {
        mesh: 'BramCore', height: 0.61, tall: 1.8, legL: 0.8, eyeR: 0.074, hipY: 0.62, tail: -0.40,
        pick: [['body', 0, 0.72, -0.22, 0.56], ['head', 0, 0.24, 0.14, 0.52]],
        rest: { front: [-1.26, 0.16, 1.02], back: [-1.24, 1.48, -0.26], pitch: 0.14, y: -0.26, neck: 0.34, head: 0.22, headYaw: 0.24, headRoll: 0.24, bodyRoll: 0.08, bodyYaw: 0.08, frontZ: -0.16 },
        sit: { front: [0.34, 0, -0.02], back: [-1.08, 1.32, 0.08], pitch: -0.34, y: -0.144, z: -0.06, neck: 0.24 },
        eat: { neck: 0.34, head: 0.16, pitch: 0.1 }, watch: 0.42, wag: [0.5, 0.35], jaw: 0.75,
        walk: bearWalk,
        dress: dressBram
    },
    gettyspaghetti: {
        mesh: 'GettySpaghetti', height: 0.42, tall: 1.72, legL: 0.82, eyeR: 0.048, hipY: 0.72, tail: 0.0,
        pick: [['body', 0, 0.80, 0.0, 0.40], ['head', 0, 0.14, 0.10, 0.30], ['tail', 0, 0.30, -0.18, 0.20]],
        rest: { front: [1.44, -2.58, 1.06], back: [-2.18, 2.94, -0.72], pitch: 0.08, y: -0.34, neck: 0.78, head: 0.24, headYaw: -0.34, headRoll: 0.22, bodyRoll: 0.04, bodyYaw: 0.12, earDroop: 0.26, tail: 0.42, tailYaw: -1.10, tailRoll: -1.66, frontZ: -0.10, backZ: -0.22 },
        sit: { front: [0.46, 0, 0], back: [-1.15, 2.15, -0.54], pitch: -0.46, y: -0.08, z: 0.26, neck: 0.42, tail: 0.0 },
        eat: { neck: 0.56, head: 0.14, pitch: 0.14 }, watch: 0.38, wag: [0.34, 0.10], jaw: 0.55,
        walk: catWalk, earRest: 0.06, dress: dressCat
    },
    hamster: {
        mesh: 'HamsterEmily', height: 0.22, tall: 1.122, legL: 0.42, eyeR: 0.048, hipY: 0.35, tail: -0.10,
        pick: [['body', 0, 0.54, 0.0, 0.40], ['head', 0, 0.04, 0.12, 0.34]],
        rest: { front: [-1.12, 0.28, 0.84], back: [-1.08, 0.85, 0.24], pitch: 0.08, y: -0.10, neck: 0.16, head: 0.12, headYaw: 0.08, headRoll: 0.08, bodyRoll: 0.03 },
        sit: { front: [0.22, 0, 0.0], back: [-0.65, 0.30, 0.55], pitch: -0.22, y: -0.06, z: 0.06, neck: 0.14 },
        eat: { neck: 0.28, head: 0.12, pitch: 0.08 }, watch: 0.30, wag: [0.35, 0.10], jaw: 0.65,
        walk: smallWalk(1.08, 0.90, 0.45),
        dress: dressHamster
    },
    spikenode: {
        mesh: 'SpikeNode', height: 0.22, tall: 1.03, legL: 0.34, eyeR: 0.038, hipY: 0.29, tail: -0.08,
        pick: [['body', 0, 0.48, -0.04, 0.48], ['head', 0, 0.04, 0.20, 0.32]],
        rest: { front: [-1.08, 0.24, 0.82], back: [-1.05, 0.78, 0.26], pitch: 0.14, y: -0.10, neck: 0.28, head: 0.22, headYaw: 0.10, headRoll: 0.10, bodyRoll: 0.05 },
        sit: { front: [0.18, 0, 0.0], back: [-0.55, 0.25, 0.45], pitch: -0.18, y: -0.04, z: 0.04, neck: 0.10 },
        eat: { neck: 0.24, head: 0.10, pitch: 0.06 }, watch: 0.28, wag: [0.25, 0.08], jaw: 0.50,
        walk: smallWalk(1.08, 0.88, 0.42),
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
    const { nose, eyes, blink, onJaw, pawContacts } = R.dress({ ...kit, bone, skin, add, at, eyeR: R.eyeR });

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

    /* Paw and belly points the floor clamp watches, posed exactly as drawn.
       When sculpted anatomical paw assemblies are attached, their exact sole-pad
       contact points drive lowest() down to sub-millimeter precision. */
    const feet = [], v = new THREE.Vector3();
    let rad = 0, top = 0;
    for (let i = 0; i < at.count; i++) {
        rad = Math.max(rad, Math.hypot(at.getX(i), at.getZ(i)));
        top = Math.max(top, at.getY(i));
        if (at.getY(i) < R.watch && i % 19 === 0) feet.push(i);
    }
    const lowest = () => {
        let y = Infinity;
        if (pawContacts && pawContacts.length) {
            for (let k = 0; k < pawContacts.length; k++) {
                const pc = pawContacts[k];
                v.copy(pc.local).applyMatrix4(pc.bone.matrixWorld);
                if (v.y < y) y = v.y;
            }
        }
        for (const i of feet) {
            v.fromBufferAttribute(at, i);
            const vy = skin.applyBoneTransform(i, v).applyMatrix4(skin.matrixWorld).y;
            if (vy < y) y = vy;
        }
        return y;
    };

    // ---- stand-ins -> bones ----
    const mix = (a, b, k) => a + (b - a) * k;
    let rest = 0, sit = 0, eat = 0;
    const pawBlend = [0, 0];
    const pawPose = [[0, 0, 0, 0], [0, 0, 0, 0]];
    const inwardSign = [
        (bone.hip0 && bone.hip0.position.x >= 0) ? -1 : 1,
        (bone.hip1 && bone.hip1.position.x >= 0) ? -1 : 1,
        (bone.hip2 && bone.hip2.position.x >= 0) ? -1 : 1,
        (bone.hip3 && bone.hip3.position.x >= 0) ? -1 : 1
    ];
    const getPawWorld = (idx, out) => {
        const pb = bone['paw' + idx] || bone['knee' + idx] || bone['hip' + idx];
        const target = out || new THREE.Vector3();
        if (!pb) return target.set(0, 0, 0);
        return pb.getWorldPosition(target);
    };
    const _muzLocal = new THREE.Vector3(0, R.muzzleY || -0.02, R.muzzleZ || 0.34);
    const getMuzzleWorld = (out, quatOut) => {
        const target = out || new THREE.Vector3();
        if (!bone.head) return target.set(0, 0, 0);
        if (quatOut) bone.head.getWorldQuaternion(quatOut);
        return target.copy(_muzLocal).applyMatrix4(bone.head.matrixWorld);
    };
    const sync = (state, dt, guiding) => {
        const a = state.action;
        const calm = state.reducedMotion ? 0.35 : 1.0;
        const k = 1 - Math.exp(-6.2 * dt);
        const kRest = 1 - Math.exp(-6.5 * dt);
        const eating = a === 'feed' && state.treat && !state.treat.eaten && (state.gaitSmooth || 0) < 0.3;
        const sitting = guiding ? state.sit && !state.quiet
            : a === 'idle' && state.idleMode === 'sit' && state.react <= 0.05;
        const hasSleepBlend = typeof state.sleepBlend === 'number' && !state.quiet;
        const wantRest = hasSleepBlend
            ? Math.max(0, Math.min(1, state.sleepBlend))
            : (((a === 'rest' || a === 'sleep') && !state.walkingToBed) ? 1 : 0);
        rest += (wantRest - rest) * kRest;
        sit += ((sitting ? 1 : 0) - sit) * k;
        eat += ((eating ? 1 : 0) - eat) * k;

        const breath = rest * (state.sleepBreath || 0);
        const dream = rest * (state.sleepDream || 0);
        const shift = rest * (state.sleepShift || 0);
        const liveBreath = (state.liveBreath || 0) * (1 - rest) * calm;
        const gSmooth = state.gaitSmooth || 0;

        const b = bone.body, p = part.body;
        const ryBase = mix(p.position.y, R.sit.y, sit);
        b.position.set(0, ryBase + (R.rest.y || 0) * rest + breath * 0.008 + liveBreath * 0.004, R.sit.z * sit);
        b.rotation.copy(p.rotation);
        b.rotation.x = mix(p.rotation.x + R.eat.pitch * eat + R.rest.pitch * rest, R.sit.pitch, sit) + liveBreath * 0.012;
        b.rotation.y += (R.rest.bodyYaw || 0) * rest;
        b.rotation.z += ((R.rest.bodyRoll || 0) + shift * 0.09) * rest;
        b.scale.set(
            part.torso.scale.x * (1 + breath * 0.022),
            part.torso.scale.y * (1 + breath * 0.026),
            part.torso.scale.z
        );
        // Breathing gently couples up through neck & head for living organic posture
        bone.neck.rotation.copy(part.neck.rotation);
        bone.neck.rotation.x += R.eat.neck * eat + R.rest.neck * rest + R.sit.neck * sit + breath * 0.035 - liveBreath * 0.024;
        bone.head.rotation.copy(part.head.rotation);
        bone.head.rotation.x += R.eat.head * eat + (R.rest.head || 0) * rest - breath * 0.025 + Math.abs(dream) * 0.035 + liveBreath * 0.018;
        bone.head.rotation.y += ((R.rest.headYaw || 0) + shift * 0.16) * rest;
        bone.head.rotation.z += ((R.rest.headRoll || 0) + dream * 0.04) * rest;
        bone.jaw.rotation.x = part.jaw.rotation.x * R.jaw;
        if (onJaw) onJaw(bone.jaw.rotation.x);
        const earDrp = (R.rest.earDroop || 0) * rest;
        const gaitEarBob = gSmooth * 0.055 * Math.sin((state.walkT || 0) * 2.0) * calm;
        part.ears.forEach((e, i) => {
            const earFlutter = dream * (i === 0 ? 0.18 : -0.09);
            const asymPhase = i === 0 ? 0.0 : 0.7;
            const earLag = gSmooth * 0.035 * Math.sin((state.walkT || 0) + asymPhase) * calm;
            bone['ear' + i].rotation.set(
                e.rotation.x + earDrp * 0.4 + Math.abs(earFlutter) * 0.45 + gaitEarBob,
                0,
                e.rotation.z + ((R.earRest || 0) + earDrp) * (i ? -1 : 1) + earFlutter + earLag * (i ? -1 : 1)
            );
        });
        const wag = part.tailBase.rotation.y;
        const wagMid = part.tailMid ? part.tailMid.rotation.y : wag;
        const catSway = R.mesh === 'GettySpaghetti'
            ? (Math.sin((state.simTime || 0) * 1.65) * 0.06 * calm * (1 - rest * 0.6))
            : 0;
        bone.tail.rotation.set(
            R.mesh === 'GettySpaghetti'
                ? (part.tailBase.rotation.x * 0.16 + catSway + (R.rest.tail || 0) * rest)
                : (part.tailBase.rotation.x - R.tail + (R.sit.tail || 0) * sit + (R.rest.tail || 0) * rest),
            (wag * 0.7 + wagMid * 0.3) * R.wag[0] + ((R.rest.tailYaw || 0) + dream * 0.24) * rest,
            (wagMid * R.wag[1]) + (R.rest.tailRoll || 0) * rest
        );
        // animateRig() slides a brow between 1.15 (open) and -0.16 (shut) eye radii
        brows.forEach((brow, i) => blink(i, Math.max(0, Math.min(1, (1.15 - brow.position.y / R.eyeR) / 1.31))));
        const free = Math.max(0, 1 - Math.min(1, rest + sit));
        const ovr = (!guiding && state.frontPawOverride) ? state.frontPawOverride : null;
        const kp = 1 - Math.exp(-16 * dt);
        const kpb = 1 - Math.exp(-12 * dt);
        legs.forEach((L, i) => {
            const sw = (L.hip.userData && typeof L.hip.userData.swing === 'number') ? L.hip.userData.swing : 0;
            const step = R.walk(L.front, L.hip.rotation.x, L.knee.rotation.x, L.paw.rotation.x, sw);
            const r = L.front ? R.rest.front : R.rest.back, s = L.front ? R.sit.front : R.sit.back;
            const tgt = (ovr && i < 2 && ovr[i]) ? ovr[i] : null;
            if (i < 2) {
                pawBlend[i] += ((tgt ? 1 : 0) - pawBlend[i]) * kpb;
                if (tgt) {
                    for (let j = 0; j < 4; j++) pawPose[i][j] += ((tgt[j] || 0) - pawPose[i][j]) * kp;
                }
            }
            const pb = (i < 2) ? pawBlend[i] : 0;
            ['hip', 'knee', 'paw'].forEach((n, j) => {
                const dreamKick = (j === 2 && rest > 0.85) ? dream * 0.14 * (i % 2 ? -1 : 1) : 0;
                const base = step[j] * free + r[j] * rest + s[j] * sit + dreamKick;
                bone[n + i].rotation.x = pb > 0.001 ? mix(base, pawPose[i][j], pb) : base;
            });
            if (bone['hip' + i]) {
                if (i < 2) {
                    const restZ = (R.rest.frontZ || 0) * rest * inwardSign[i];
                    bone['hip' + i].rotation.z = pb > 0.001 ? (inwardSign[i] * pawPose[i][3] * pb) : restZ;
                } else {
                    bone['hip' + i].rotation.z = (R.rest.backZ || 0) * rest * inwardSign[i];
                }
            }
        });
    };

    return { id, group: g, ...part, muz: bone.head, eyes, brows, legs, nose, fluff: [], spines: null,
             look, plan: { ...plan, legL: R.legL, eyeR: R.eyeR }, species: look.species,
             hipY: R.hipY * scale, scale, rad: rad * scale, top: top * scale,
             sync, lowest, getPawWorld, getMuzzleWorld, settled: () => rest > 0.02 || sit > 0.02 };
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

/* Sculpted ivory canines, incisors & inner tongue tucked cleanly inside the muzzle when closed,
   and revealed naturally whenever the dog opens its jaw to pant, eat, or grip a tennis ball. */
function addDogMouthDetails({ THREE, bone, add }, cfg) {
    if (!bone.head || !bone.jaw) return () => {};
    const enamel = new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.28, metalness: 0.04 });
    const gumMat = new THREE.MeshStandardMaterial({ color: 0x9b3e4c, roughness: 0.72 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe26d7a, roughness: 0.68 });
    const upGrp = new THREE.Group();
    const loGrp = new THREE.Group();
    upGrp.visible = false;
    loGrp.visible = false;
    bone.head.add(upGrp);
    bone.jaw.add(loGrp);

    const sc = cfg.toothScale || 1.0;
    const gSc = cfg.gumScale || 1.0;
    const canineGeo = new THREE.ConeGeometry(0.0105 * sc, 0.028 * sc, 8);
    const incGeo = new THREE.BoxGeometry(0.010 * sc, 0.014 * sc, 0.0085 * sc);
    const loCanineGeo = new THREE.ConeGeometry(0.009 * sc, 0.024 * sc, 8);
    const loIncGeo = new THREE.BoxGeometry(0.009 * sc, 0.012 * sc, 0.008 * sc);

    // Subtle upper gumline (recessed strictly inside mouth arch) + canines + 4 front incisors anchored to palate
    const uGum = add(upGrp, new THREE.SphereGeometry(0.036 * gSc, 12, 8), gumMat, 0, cfg.upY + 0.012, cfg.canineZ - 0.018);
    uGum.scale.set(1.08, 0.24, 1.12);
    [-1, 1].forEach(s => {
        const c = add(upGrp, canineGeo, enamel, s * cfg.canineX, cfg.upY - 0.010 * sc, cfg.canineZ);
        c.rotation.x = Math.PI;
        c.rotation.z = s * 0.12;
    });
    const incStep = cfg.incStep || 0.012;
    [-1.5, -0.5, 0.5, 1.5].forEach(i => {
        add(upGrp, incGeo, enamel, i * incStep, cfg.upY - 0.004 * sc, cfg.incZ);
    });

    // Lower jaw canines + incisors + curved pink tongue anchored to bone.jaw
    [-1, 1].forEach(s => {
        const c = add(loGrp, loCanineGeo, enamel, s * (cfg.canineX * 0.82), cfg.loY + 0.009 * sc, cfg.loCanineZ);
        c.rotation.z = -s * 0.10;
    });
    [-1.5, -0.5, 0.5, 1.5].forEach(i => {
        add(loGrp, loIncGeo, enamel, i * (incStep * 0.82), cfg.loY + 0.004 * sc, cfg.loIncZ);
    });
    const tongue = add(loGrp, new THREE.SphereGeometry(0.034 * gSc, 14, 10), tongueMat, 0, cfg.loY - 0.003, cfg.tongueZ);
    tongue.scale.set(0.90, 0.26, 1.28);
    tongue.rotation.x = 0.08;

    return (jawRad) => {
        const open = jawRad > 0.09;
        upGrp.visible = open;
        loGrp.visible = open;
    };
}

/* Iggy keeps Meshy's face and gains the logo's collar with its X medallion. */
function dressIggy(kit) {
    const { THREE, skin, add, metal, glow, tag } = kit;
    skin.material.emissiveIntensity = 1.55;
    const { eyes, blink } = paintedLids(kit, new THREE.Vector3(0, 1.15, 0.52), [0.016, 0.015, 0.018], [0.34, 0.24, 0.24]);
    const onJaw = addDogMouthDetails(kit, {
        upY: -0.094, canineX: 0.040, canineZ: 0.312, incZ: 0.336, incStep: 0.0115,
        toothScale: 0.92, gumScale: 0.78,
        loY: -0.064, loCanineZ: 0.204, loIncZ: 0.224, tongueZ: 0.152
    });
    const { collar, reach } = snugCollar(kit, new THREE.Vector3(0, 1.035, 0.405), new THREE.Vector3(0, 0.92, 0.39), glow(0x62f2e4, 1.8));
    const medal = new THREE.Group();
    medal.position.set(0, -0.045, reach + 0.012);
    medal.rotation.x = -0.12;
    collar.add(medal);
    add(medal, new THREE.CylinderGeometry(0.056, 0.056, 0.022, 28), metal, 0, 0, 0).rotation.x = Math.PI / 2;
    add(medal, new THREE.CircleGeometry(0.054, 28), new THREE.MeshBasicMaterial({
        map: tag(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }), 0, 0, 0.015);
    return { nose: new THREE.Object3D(), eyes, blink, onJaw };
}

/* Blizzard-Bolt: white lids, and a high-craft cyber husky collar with glowing lightning-bolt hex tag. */
function dressBolt(kit) {
    const { THREE, bone, skin, add, glow } = kit;
    skin.material.emissiveIntensity = 1.5;
    const { eyes, blink } = paintedLids(kit, new THREE.Vector3(0, 1.2, 0.5), [0.80, 0.80, 0.82], [0.05, 0.05, 0.07], 3);
    const onJaw = addDogMouthDetails(kit, {
        upY: -0.020, canineX: 0.026, canineZ: 0.288, incZ: 0.308, incStep: 0.0085,
        toothScale: 0.80, gumScale: 0.62,
        loY: -0.012, loCanineZ: 0.108, loIncZ: 0.126, tongueZ: 0.078
    });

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
    return { nose: new THREE.Object3D(), eyes, blink, onJaw };
}

function dressBram({ THREE, bone, skin, add, look, iris, metal, glow, eyeR }) {
    // Use GLB's own clean silky directional fur + embossed cyber-circuit normal map (matches Iggy & Blizzard!)
    skin.material.normalScale = new THREE.Vector2(0.75, 0.75);
    skin.material.roughness = 0.80;
    skin.material.emissiveIntensity = 1.55;
    const ball = (r, seg = 18) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lidFurLow = new THREE.MeshStandardMaterial({
        color: 0x3b2313, roughness: 0.90,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });
    const lidFurUp = new THREE.MeshStandardMaterial({
        color: 0x452815, roughness: 0.88,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    });

    // ---- face, in head-bone space (bone sits at 0, 1.058, 0.24) ----
    const head = bone.head, eyes = [], blinkLids = [];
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
    const OPEN_LID_X = -1.06;
    const SHUT_LID_X = 0.34;
    [-1, 1].forEach(s => {
        const e = new THREE.Group();
        e.position.set(0.195 * s, 0.255, 0.382);
        e.rotation.y = 0.20 * s;
        head.add(e);
        add(e, ball(eyeR, 24), irisMat, 0, 0, 0).rotation.y = -Math.PI / 2;
        add(e, ball(eyeR * 0.11, 10), white, eyeR * 0.20, eyeR * 0.22, eyeR * 0.93);
        // Subtle lower socket lid rim hugging bottom of iris cleanly (no lower black crescent!)
        const lHoodGeo = new THREE.SphereGeometry(eyeR * 1.045, 20, 10, 0, Math.PI * 2, Math.PI * 0.75, Math.PI * 0.25);
        const lLid = add(e, lHoodGeo, lidFurLow, 0, -eyeR * 0.12, 0);
        lLid.rotation.x = 0.12;
        // Hinged anatomical upper eyelid shell pivoting cleanly around eyeball center (zero protruding brow lump!)
        const lidPivot = new THREE.Group();
        lidPivot.rotation.x = OPEN_LID_X;
        e.add(lidPivot);
        const uHoodGeo = new THREE.SphereGeometry(eyeR * 1.08, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.54);
        add(lidPivot, uHoodGeo, lidFurUp, 0, 0, 0);
        const lash = add(lidPivot, new THREE.TorusGeometry(eyeR * 1.055, eyeR * 0.042, 8, 24, Math.PI * 0.86), lashMat, 0, -eyeR * 0.06, eyeR * 0.04);
        lash.rotation.x = Math.PI * 0.44;
        lash.rotation.z = -Math.PI * 0.43;
        eyes.push(e);
        blinkLids.push(lidPivot);
    });

    // Broad sculpted wet-black grizzly nose leather + nostril slits + tucked philtrum + subtle bear whiskers
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.26, metalness: 0.09 });
    const nostMat = new THREE.MeshStandardMaterial({ color: 0x050404, roughness: 0.92 });
    const nose = add(head, ball(0.064, 22), noseMat, 0, 0.118, 0.722);
    nose.scale.set(1.24, 0.86, 0.88);
    [-1, 1].forEach(s => {
        const nSlit = add(nose, ball(0.013, 10), nostMat, s * 0.025, -0.008, 0.051);
        nSlit.scale.set(0.68, 1.15, 0.55);
        nSlit.rotation.z = -s * 0.38;
    });
    const philtrumMat = new THREE.MeshStandardMaterial({ color: 0x1e130c, roughness: 0.72 });
    const philtrum = add(head, new THREE.CylinderGeometry(0.0030, 0.0026, 0.028, 8), philtrumMat, 0, 0.075, 0.694);
    philtrum.rotation.x = 0.24;
    addCurvedWhiskers(THREE, head, 0x261a12,
        [[0.092, 0.082, 0.678], [0.096, 0.062, 0.682], [0.088, 0.044, 0.672]],
        0.16, 0.048, 0.072, 0.0019);

    // Signature neon-lime cyber-reticle monocle with curved temple arm seated flush into temple fur
    const mono = new THREE.Group();
    mono.position.set(0.198, 0.255, 0.522);
    mono.rotation.y = 0.20;
    head.add(mono);
    const monoBrass = new THREE.MeshStandardMaterial({ color: 0xd8a441, roughness: 0.22, metalness: 0.92 });
    const gunmetal = new THREE.MeshStandardMaterial({ color: 0x4e5968, roughness: 0.26, metalness: 0.88 });
    const limeGlow = glow(0x39ff14, 2.25);
    const limeSoft = glow(0xb6ff9e, 1.65);
    add(mono, new THREE.CircleGeometry(0.109, 32), new THREE.MeshBasicMaterial({
        color: 0xeaffdf, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false
    }), 0, 0, 0);
    add(mono, new THREE.TorusGeometry(0.118, 0.0085, 8, 36), monoBrass, 0, 0, -0.006);
    add(mono, new THREE.TorusGeometry(0.109, 0.010, 8, 36), limeGlow, 0, 0, 0.003);
    add(mono, new THREE.TorusGeometry(0.094, 0.003, 6, 32), limeSoft, 0, 0, 0.007);
    // Subtle holographic reticle crosshair ticks around rim
    for (let t = 0; t < 4; t++) {
        const a = t * (Math.PI / 2);
        const tick = add(mono, new THREE.BoxGeometry(0.016, 0.0045, 0.006), limeSoft, Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.008);
        tick.rotation.z = a;
    }
    add(mono, new THREE.CylinderGeometry(0.012, 0.012, 0.022, 10), monoBrass, 0.119, 0, -0.012).rotation.x = Math.PI / 2;
    const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.120, 0.0, -0.016),
        new THREE.Vector3(0.168, 0.004, -0.115),
        new THREE.Vector3(0.148, 0.008, -0.228)
    ]);
    mono.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.0082, 8, false), gunmetal));
    const armGlow = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.124, 0.0, -0.014),
        new THREE.Vector3(0.173, 0.004, -0.115),
        new THREE.Vector3(0.153, 0.008, -0.205)
    ]);
    mono.add(new THREE.Mesh(new THREE.TubeGeometry(armGlow, 12, 0.0030, 6, false), limeGlow));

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

    // ---- anatomically tailored cyber collar fitted 360° around cleaned neck ----
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.44, metalness: 0.48 });
    const brass = monoBrass;
    const limePipe = glow(0x39ff14, 1.85);
    const amber = glow(look.accent, 2.0);
    const amberCore = glow(0xffe69c, 2.3);

    const collar = new THREE.Group();
    collar.name = 'bramCyberCollar';
    collar.position.set(0, 0.228, 0.088);
    collar.rotation.x = 0.56;
    bone.neck.add(collar);

    const rx = 0.378, rz = 0.398;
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
    bail.rotation.x = -0.56;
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

    // Sleek cyber forearm wrist-guards on front legs (verified FL/FR wrist radii 0.144 x 0.148)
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

    const pawContacts = buildBearPaws({ THREE, bone, skin, add });
    return { nose, eyes, blink: (i, k) => { blinkLids[i].rotation.x = OPEN_LID_X + (SHUT_LID_X - OPEN_LID_X) * k; }, pawContacts };
}

/* Soft pebbled matte leather / plush velvet bump texture for paw pads. */
function makePadBumpTex(THREE, strength = 1) {
    if (typeof document === 'undefined') return null;
    const S = 128, cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const ctx = cv.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    let seed = 0x45D9F3B;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967295; };
    const n = strength > 0.8 ? 420 : 260;
    for (let i = 0; i < n; i++) {
        const x = rnd() * S, y = rnd() * S, r = 1.8 + rnd() * 3.4;
        const v = Math.round(92 + rnd() * 120);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

/* Decode normalized / integer quantized GLB attribute values to plain floats. */
function denormAttrVal(arr, idx, normalized) {
    const v = arr[idx];
    if (!normalized) return v;
    if (arr instanceof Int8Array) return Math.max(-1, v / 127);
    if (arr instanceof Uint8Array) return v / 255;
    if (arr instanceof Int16Array) return Math.max(-1, v / 32767);
    if (arr instanceof Uint16Array) return v / 65535;
    return v;
}

/* Convert quantized Int8/Uint8/Uint16 BufferAttribute to Float32BufferAttribute before editing.
   Required for KHR_mesh_quantization GLBs (e.g. bramcore-meshy.glb has Int8 normals,
   Uint16 UVs, and Uint8 skinWeights) so computeVertexNormals() and weight edits never truncate to 0! */
function ensureFloatAttr(THREE, geom, name) {
    const attr = geom.attributes[name];
    if (!attr) return null;
    if (!attr.normalized && attr.array instanceof Float32Array) return attr;
    const itemSize = attr.itemSize;
    const out = new Float32Array(attr.count * itemSize);
    const src = attr.array;
    const norm = !!attr.normalized;
    for (let i = 0; i < attr.count; i++) {
        const base = i * itemSize;
        for (let k = 0; k < itemSize; k++) {
            out[base + k] = denormAttrVal(src, base + k, norm);
        }
    }
    const fa = new THREE.Float32BufferAttribute(out, itemSize);
    geom.setAttribute(name, fa);
    return fa;
}

/* Watertight 1-to-4 edge-midpoint subdivision strictly for triangles touching the paw region.
   Boundary triangles with 1 or 2 split edges are cleanly fanned with zero T-junctions.
   UV seams split identical XYZ midpoints independently so zero cracks open. */
function subdividePawRegion(THREE, geom, isPawVert) {
    const index = geom.index;
    if (!index) return;
    ensureFloatAttr(THREE, geom, 'position');
    ensureFloatAttr(THREE, geom, 'normal');
    ensureFloatAttr(THREE, geom, 'uv');
    ensureFloatAttr(THREE, geom, 'skinWeight');

    const pos = geom.attributes.position;
    const nrm = geom.attributes.normal;
    const uv = geom.attributes.uv;
    const si = geom.attributes.skinIndex;
    const sw = geom.attributes.skinWeight;

    const oldCount = pos.count;
    const edgeMid = new Map();
    const pairList = [];
    const getMid = (u, v) => {
        const a = u < v ? u : v, b = u < v ? v : u;
        const key = a * 131072 + b;
        let mid = edgeMid.get(key);
        if (mid !== undefined) return mid;
        mid = oldCount + (pairList.length >> 1);
        edgeMid.set(key, mid);
        pairList.push(a, b);
        return mid;
    };

    const idxArr = index.array;
    const triCount = idxArr.length / 3;
    const pawFlags = new Uint8Array(pos.count);
    for (let i = 0; i < pos.count; i++) pawFlags[i] = isPawVert(pos.getX(i), pos.getY(i), pos.getZ(i)) ? 1 : 0;

    for (let t = 0; t < triCount; t++) {
        const a = idxArr[t * 3], b = idxArr[t * 3 + 1], c = idxArr[t * 3 + 2];
        if (pawFlags[a] || pawFlags[b] || pawFlags[c]) {
            getMid(a, b); getMid(b, c); getMid(c, a);
        }
    }
    const added = pairList.length / 2;
    if (!added) return;

    const newCount = oldCount + added;
    const newPos = new Float32Array(newCount * 3);
    newPos.set(pos.array);
    const newNrm = nrm ? new Float32Array(newCount * 3) : null;
    if (newNrm) newNrm.set(nrm.array);
    const newUv = uv ? new Float32Array(newCount * 2) : null;
    if (newUv) newUv.set(uv.array);
    const siCtor = si ? si.array.constructor : null;
    const newSi = si ? new siCtor(newCount * 4) : null;
    if (newSi) newSi.set(si.array);
    const newSw = sw ? new Float32Array(newCount * 4) : null;
    if (newSw) newSw.set(sw.array);

    for (let m = 0; m < added; m++) {
        const a = pairList[m * 2], b = pairList[m * 2 + 1];
        const v = oldCount + m;
        newPos[v * 3]     = (pos.array[a * 3]     + pos.array[b * 3])     * 0.5;
        newPos[v * 3 + 1] = (pos.array[a * 3 + 1] + pos.array[b * 3 + 1]) * 0.5;
        newPos[v * 3 + 2] = (pos.array[a * 3 + 2] + pos.array[b * 3 + 2]) * 0.5;
        if (newNrm) {
            const nx = nrm.array[a * 3]     + nrm.array[b * 3];
            const ny = nrm.array[a * 3 + 1] + nrm.array[b * 3 + 1];
            const nz = nrm.array[a * 3 + 2] + nrm.array[b * 3 + 2];
            const l = Math.hypot(nx, ny, nz) || 1;
            newNrm[v * 3] = nx / l; newNrm[v * 3 + 1] = ny / l; newNrm[v * 3 + 2] = nz / l;
        }
        if (newUv) {
            newUv[v * 2]     = (uv.array[a * 2]     + uv.array[b * 2])     * 0.5;
            newUv[v * 2 + 1] = (uv.array[a * 2 + 1] + uv.array[b * 2 + 1]) * 0.5;
        }
        if (newSi && newSw) {
            const pick = pos.array[a * 3 + 1] >= pos.array[b * 3 + 1] ? a : b;
            for (let k = 0; k < 4; k++) {
                newSi[v * 4 + k] = si.array[pick * 4 + k];
                newSw[v * 4 + k] = sw.array[pick * 4 + k];
            }
        }
    }

    const outIdx = [];
    const lookup = (u, v) => {
        const a = u < v ? u : v, b = u < v ? v : u;
        return edgeMid.get(a * 131072 + b);
    };
    for (let t = 0; t < triCount; t++) {
        const a = idxArr[t * 3], b = idxArr[t * 3 + 1], c = idxArr[t * 3 + 2];
        const m0 = lookup(a, b), m1 = lookup(b, c), m2 = lookup(c, a);
        const s0 = m0 !== undefined, s1 = m1 !== undefined, s2 = m2 !== undefined;
        const n = (s0 ? 1 : 0) + (s1 ? 1 : 0) + (s2 ? 1 : 0);
        if (n === 0) {
            outIdx.push(a, b, c);
        } else if (n === 3) {
            outIdx.push(a, m0, m2, m0, b, m1, m2, m1, c, m0, m1, m2);
        } else if (n === 1) {
            if (s0) outIdx.push(a, m0, c, m0, b, c);
            else if (s1) outIdx.push(b, m1, a, m1, c, a);
            else outIdx.push(c, m2, b, m2, a, b);
        } else {
            if (!s2) outIdx.push(m0, b, m1, a, m0, m1, a, m1, c);
            else if (!s0) outIdx.push(m1, c, m2, b, m1, m2, b, m2, a);
            else outIdx.push(m2, a, m0, c, m2, m0, c, m0, b);
        }
    }

    geom.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
    if (newNrm) geom.setAttribute('normal', new THREE.Float32BufferAttribute(newNrm, 3));
    if (newUv) geom.setAttribute('uv', new THREE.Float32BufferAttribute(newUv, 2));
    if (newSi) geom.setAttribute('skinIndex', new THREE.BufferAttribute(newSi, 4, false));
    if (newSw) geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(newSw, 4));
    geom.setIndex(new THREE.BufferAttribute(new Uint32Array(outIdx), 1));
}

/* Smooth vertex normals across coinciding UV-seam positions inside the sculpted paw band
   so carved toe ridges and clefts shade continuously with zero seam lines. */
function weldRegionNormals(geom, yLimit) {
    const pos = geom.attributes.position;
    const nrm = geom.attributes.normal;
    if (!pos || !nrm) return;
    const buckets = new Map();
    for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y >= yLimit) continue;
        const key = `${Math.round(pos.getX(i) * 4000)},${Math.round(y * 4000)},${Math.round(pos.getZ(i) * 4000)}`;
        let b = buckets.get(key);
        if (!b) { b = [0, 0, 0, []]; buckets.set(key, b); }
        b[0] += nrm.getX(i); b[1] += nrm.getY(i); b[2] += nrm.getZ(i);
        b[3].push(i);
    }
    for (const b of buckets.values()) {
        if (b[3].length < 2) continue;
        const l = Math.hypot(b[0], b[1], b[2]);
        if (l < 1e-5) continue;
        const nx = b[0] / l, ny = b[1] / l, nz = b[2] / l;
        for (const i of b[3]) nrm.setXYZ(i, nx, ny, nz);
    }
    nrm.needsUpdate = true;
}

/* Eliminate lower-leg body/cross-leg weight bleed strictly into each leg's hip->knee->paw chain. */
function cleanLowerLegWeights(skin, ankles, cfg) {
    const geom = skin.geometry;
    const pos = geom.attributes.position;
    const si = geom.attributes.skinIndex;
    const sw = geom.attributes.skinWeight;
    const bones = skin.skeleton && skin.skeleton.bones;
    if (!si || !sw || !bones) return;
    const bIdx = (n) => bones.findIndex(b => b && b.name === n);
    const hipIdx = [0, 1, 2, 3].map(k => bIdx('hip' + k));
    const kneeIdx = [0, 1, 2, 3].map(k => bIdx('knee' + k));
    const pawIdx = [0, 1, 2, 3].map(k => bIdx('paw' + k));
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y >= cfg.weightCleanY) continue;
        const x = pos.getX(i), z = pos.getZ(i);
        let leg = 0, bestD = Infinity;
        for (let k = 0; k < 4; k++) {
            const ak = ankles[k];
            const d = Math.hypot(x - ak.cx, z - ak.cz);
            if (d < bestD) { bestD = d; leg = k; }
        }
        const pw = ss(cfg.pawBlendHi, cfg.pawBlendLo, y);
        const kw = ss(cfg.kneeBlendHi, cfg.kneeBlendLo, y) * (1 - pw);
        const hw = Math.max(0, 1 - pw - kw);
        if (hipIdx[leg] >= 0 && kneeIdx[leg] >= 0 && pawIdx[leg] >= 0) {
            si.setXYZW(i, hipIdx[leg], kneeIdx[leg], pawIdx[leg], 0);
            sw.setXYZW(i, hw, kw, pw, 0);
        }
    }
    si.needsUpdate = true;
    sw.needsUpdate = true;
}

/* Helper to build a short curved tapered horn claw (bear cub digging claw). */
function makeCurvedClawGeo(THREE, len, rBase, drop) {
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.004, -0.012),
        new THREE.Vector3(0, 0.006 - drop * 0.14, len * 0.36),
        new THREE.Vector3(0, -drop * 0.56, len * 0.78),
        new THREE.Vector3(0, -drop, len)
    ]);
    const geo = new THREE.TubeGeometry(curve, 8, rBase, 8, false);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i);
        const t = Math.max(0, Math.min(1, (z + 0.012) / Math.max(0.001, len + 0.012)));
        const taper = Math.pow(1 - t * 0.90, 0.72);
        const center = curve.getPoint(t);
        p.setXYZ(i,
            center.x + (p.getX(i) - center.x) * taper * 0.80,
            center.y + (p.getY(i) - center.y) * taper * 1.15,
            p.getZ(i)
        );
    }
    geo.computeVertexNormals();
    return geo;
}

/* Bram-Core continuous-mesh anatomically accurate plantigrade bear cub paws:
   - Converts quantized Int8 normals / Uint16 UVs / Uint8 skinWeights to Float32 first (critical!)
   - Watertight 1-to-4 subdivision strictly on the paws for crisp silky toe curvature
   - Pulls back oversized hind-foot overhang so front/hind proportions match a real bear cub
   - Sculpts 5 arched, cleanly separated bear toes + deep clefts directly into the furry GLB mesh
   - Adds vertex-color interdigital AO + sole contact darkening (seamless fur texture preserved!)
   - Seats 5 short curved dark-keratin digging claws straight into the actual deformed toe tips
   - Adds thin flush dark-leather underside pads (bean main pad, 5 toe pads, hind heel / front carpal pad) */
function buildBearPaws(kit) {
    const { THREE, bone, skin, add } = kit;
    const geom = skin.geometry;
    if (!geom || !skin.skeleton || geom.userData._bearPawsSculpted) return [];
    geom.userData._bearPawsSculpted = true;

    const ankles = [
        { cx: -0.278, cz:  0.262, fx: -0.278, fz:  0.345, hw: 0.133, zToeStart:  0.375, zMax:  0.520, front: true,  inner:  1 },
        { cx:  0.272, cz:  0.261, fx:  0.272, fz:  0.345, hw: 0.133, zToeStart:  0.375, zMax:  0.520, front: true,  inner: -1 },
        { cx: -0.315, cz: -0.338, fx: -0.311, fz: -0.240, hw: 0.136, zToeStart: -0.220, zMax: -0.095, front: false, inner:  1 },
        { cx:  0.312, cz: -0.336, fx:  0.311, fz: -0.240, hw: 0.136, zToeStart: -0.220, zMax: -0.095, front: false, inner: -1 }
    ];

    // 1. Subdivide paw triangles + decode quantized normals/UVs/weights to Float32
    subdividePawRegion(THREE, geom, (_x, y) => y < 0.155);
    ensureFloatAttr(THREE, geom, 'normal');
    ensureFloatAttr(THREE, geom, 'skinWeight');
    cleanLowerLegWeights(skin, ankles, {
        weightCleanY: 0.25,
        pawBlendHi: 0.22,
        pawBlendLo: 0.14,
        kneeBlendHi: 0.42,
        kneeBlendLo: 0.25
    });

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count * 3; i++) colors[i] = 1.0;

    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // 5 naturally fanned bear toes (digit 1 inner thumb slightly shorter, digit 3 center longest)
    const toeUs = [0.76, 0.39, 0.00, -0.39, -0.76];
    const toeLens = [0.78, 0.96, 1.05, 0.97, 0.82];
    const cleftUs = [0.575, 0.195, -0.195, -0.575];

    // Track actual deformed toe tips, flat sole bounds & wrist back surface per leg
    const tipStats = ankles.map(() => toeUs.map(() => ({ maxZ: -9, sumX: 0, sumY: 0, cnt: 0, tipX: 0, tipY: 0.036 })));
    const soleStats = ankles.map(() => ({ minX: 9, maxX: -9, minZ: 9, maxZ: -9, wristBackZ: 9 }));

    for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (y >= 0.165) continue;

        let leg = 0, bestD = Infinity;
        for (let k = 0; k < 4; k++) {
            const d = Math.hypot(x - ankles[k].cx, z - ankles[k].cz);
            if (d < bestD) { bestD = d; leg = k; }
        }
        const ak = ankles[leg];
        const yFade = ss(0.155, 0.095, y);

        // Trim oversized forward overhang on rear paws (keeps sturdy plantigrade bear silhouette)
        if (!ak.front && z > ak.cz + 0.11) {
            const over = z - (ak.cz + 0.11);
            z = ak.cz + 0.11 + over * (1.0 - 0.28 * yFade);
        }

        // Broaden toe arc slightly so 5 arched digits fan out cleanly instead of looking pinched
        const uRaw = (x - ak.fx) / ak.hw;
        const arcMask = ss(ak.zToeStart - 0.08, ak.zToeStart + 0.06, z) * ss(0.135, 0.025, y);
        const widen = 1.0 + 0.09 * arcMask;
        x = ak.fx + uRaw * ak.hw * widen;

        // Evaluate 5 toe lobes & 4 interdigital clefts along normalized width u
        const u = (x - ak.fx) / (ak.hw * widen);
        const frontW = ss(ak.zToeStart - 0.055, ak.zToeStart + 0.055, z) * ss(0.125, 0.020, y);
        const dorsalW = ss(ak.zToeStart - 0.075, ak.zToeStart + 0.025, z) * ss(0.125, 0.045, y) * ss(0.002, 0.018, y);

        let maxLobe = 0, lobeLen = 1, bestToe = 0, minToeD = 9;
        for (let t = 0; t < 5; t++) {
            const tu = ak.inner * toeUs[t];
            const d = Math.abs(u - tu);
            if (d < minToeD) { minToeD = d; bestToe = t; }
            const g = Math.exp(-(d * d) / (0.114 * 0.114));
            if (g > maxLobe) { maxLobe = g; lobeLen = toeLens[t]; }
        }
        let maxCleft = 0;
        for (let c = 0; c < 4; c++) {
            const cu = ak.inner * cleftUs[c];
            const d = Math.abs(u - cu);
            const g = Math.exp(-(d * d) / (0.072 * 0.072));
            if (g > maxCleft) maxCleft = g;
        }

        // Displace continuous mesh: forward arched toes + smooth carved interdigital valleys
        if (frontW > 0.001) {
            const targetTu = ak.inner * toeUs[bestToe];
            const dz = (0.044 * lobeLen * maxLobe - 0.058 * maxCleft) * frontW;
            const dy = (0.016 * maxLobe - 0.016 * maxCleft) * dorsalW;
            const dxPinch = (targetTu - u) * ak.hw * 0.18 * maxLobe * frontW * (1 - maxCleft);
            x += dxPinch;
            z += dz;
            y += dy;
        }

        // Crisp flat plantigrade sole resting solidly at model y = 0.000
        if (y < 0.016) {
            const sf = ss(0.016, 0.000, y);
            y = y * (1 - 0.72 * sf);
        }
        y = Math.max(0.0, y);
        pos.setXYZ(i, x, y, z);

        // Vertex-color AO: warm chocolate shadow in carved toe clefts + subtle grounded sole AO
        const cleftAO = maxCleft * ss(ak.zToeStart - 0.045, ak.zToeStart + 0.045, z) * ss(0.115, 0.018, y);
        const soleAO = ss(0.022, 0.000, y) * 0.34;
        const ao = Math.max(0.34, 1.0 - 0.62 * cleftAO - soleAO);
        colors[i * 3]     = ao;
        colors[i * 3 + 1] = ao * (1.0 - 0.08 * cleftAO);
        colors[i * 3 + 2] = ao * (1.0 - 0.12 * cleftAO);

        // Measure actual flat sole footprint & wrist back surface for flush pad placement
        if (y < 0.011) {
            const ss0 = soleStats[leg];
            if (x < ss0.minX) ss0.minX = x;
            if (x > ss0.maxX) ss0.maxX = x;
            if (z < ss0.minZ) ss0.minZ = z;
            if (z > ss0.maxZ) ss0.maxZ = z;
        }
        if (y >= 0.042 && y <= 0.068 && Math.abs(x - ak.cx) < 0.075 && z < soleStats[leg].wristBackZ) {
            soleStats[leg].wristBackZ = z;
        }
        // Measure actual deformed tip location per toe for sub-millimeter claw alignment
        if (y >= 0.016 && y <= 0.072 && z > ak.zToeStart + 0.03) {
            const ts = tipStats[leg][bestToe];
            if (z > ts.maxZ - 0.016) {
                if (z > ts.maxZ) ts.maxZ = z;
                ts.sumX += x; ts.sumY += y; ts.cnt++;
                ts.tipX = ts.sumX / ts.cnt;
                ts.tipY = Math.max(0.028, Math.min(0.048, ts.sumY / ts.cnt));
            }
        }
    }

    pos.needsUpdate = true;
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    weldRegionNormals(geom, 0.175);
    skin.material.vertexColors = true;
    skin.material.needsUpdate = true;

    const padBump = makePadBumpTex(THREE, 1.0);
    const padMat = new THREE.MeshStandardMaterial({
        color: 0x221713,
        bumpMap: padBump || null,
        bumpScale: 0.006,
        roughness: 0.68,
        metalness: 0.02
    });
    // Matte weathered horn keratin (zero metallic ring glare!)
    const clawMat = new THREE.MeshStandardMaterial({ color: 0x1a130f, roughness: 0.60, metalness: 0.02 });
    const ball = (r, s = 12) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
    const pawContacts = [];
    const tmp = new THREE.Vector3();

    ankles.forEach((ak, i) => {
        const pb = bone['paw' + i];
        if (!pb) return;
        pb.updateWorldMatrix(true, false);
        tmp.setFromMatrixPosition(pb.matrixWorld);

        const pawGrp = new THREE.Group();
        pawGrp.name = 'bramAnatomicalPaw' + i;
        pawGrp.position.set(ak.fx - tmp.x, -tmp.y, ak.fz - tmp.z);
        pb.add(pawGrp);

        const sB = soleStats[i];
        const hasSole = sB.maxX > sB.minX;
        const soleCX = hasSole ? (sB.minX + sB.maxX) * 0.5 - ak.fx : 0;
        const soleHW = hasSole ? (sB.maxX - sB.minX) * 0.5 : 0.082;
        const soleMinZ = hasSole ? (sB.minZ - ak.fz) : -0.11;
        const soleMaxZ = hasSole ? (sB.maxZ - ak.fz) : 0.08;
        const soleLen = Math.max(0.10, soleMaxZ - soleMinZ);

        // 5 short blunt curved matte-keratin digging claws seated deep inside toe knuckles + flush toe pads
        toeUs.forEach((tu, ti) => {
            const ts = tipStats[i][ti];
            const tx = ts.cnt ? (ts.tipX - ak.fx) : (ak.inner * tu * ak.hw);
            const tz = ts.cnt ? (ts.maxZ - ak.fz) : (ak.zMax - ak.fz);
            const yaw = ak.inner * (-tu * 0.22);
            const cLen = (ak.front ? 0.036 : 0.030) * toeLens[ti];
            const cDrop = Math.min(Math.max(0.008, ts.tipY - 0.024), 0.012);

            const claw = add(pawGrp, makeCurvedClawGeo(THREE, cLen, 0.0128, cDrop), clawMat, tx, ts.tipY + 0.004, tz - 0.020);
            claw.rotation.y = yaw;
            claw.castShadow = true;

            // Thin digital toe pad strictly tucked INSIDE the measured flat sole footprint (never peeking past toes!)
            const pX = soleCX + (ak.inner * tu) * soleHW * 0.62;
            const pZ = soleMaxZ - 0.036 - (1 - Math.min(1, toeLens[ti])) * 0.018;
            const tPad = add(pawGrp, ball(1, 10), padMat, pX, 0.0018, pZ);
            tPad.scale.set(0.0135, 0.0022, 0.0160);
            tPad.rotation.y = yaw;

            if (ti === 0 || ti === 2 || ti === 4) {
                pawContacts.push({
                    bone: pb,
                    local: new THREE.Vector3(pawGrp.position.x + pX, pawGrp.position.y - 0.0004, pawGrp.position.z + pZ)
                });
            }
        });

        // Broad curved bean/kidney main metacarpal/metatarsal pad fitted cleanly inside sole bounds
        const mZ = soleMinZ + soleLen * (ak.front ? 0.44 : 0.56);
        const mCenter = add(pawGrp, ball(1, 14), padMat, soleCX, 0.0020, mZ);
        mCenter.scale.set(soleHW * 0.58, 0.0024, soleLen * 0.22);
        [-1, 1].forEach(s => {
            const lobe = add(pawGrp, ball(1, 10), padMat, soleCX + s * soleHW * 0.36, 0.0020, mZ - 0.012);
            lobe.scale.set(soleHW * 0.28, 0.0024, soleLen * 0.16);
        });
        if (ak.front) {
            // Subtle front wrist carpal stopper pad embedded flush into the actual back of the wrist
            if (sB.wristBackZ < 5) {
                const carpal = add(pawGrp, ball(1, 10), padMat, soleCX, 0.052, (sB.wristBackZ - ak.fz) + 0.012);
                carpal.scale.set(0.024, 0.018, 0.014);
            }
        } else {
            // Elongated plantigrade bear heel pad inside the hind sole
            const heelPad = add(pawGrp, ball(1, 12), padMat, soleCX, 0.0020, soleMinZ + 0.044);
            heelPad.scale.set(soleHW * 0.48, 0.0024, soleLen * 0.18);
            pawContacts.push({
                bone: pb,
                local: new THREE.Vector3(pawGrp.position.x + soleCX, pawGrp.position.y - 0.0004, pawGrp.position.z + soleMinZ + 0.036)
            });
        }
        pawContacts.push({
            bone: pb,
            local: new THREE.Vector3(pawGrp.position.x + soleCX, pawGrp.position.y - 0.0004, pawGrp.position.z + mZ)
        });
    });

    return pawContacts;
}

/* Geddy-Spaghetti continuous-mesh anatomically accurate digitigrade feline paws:
   - Eliminates ALL 213 body-weight bleed vertices on lower legs
   - Watertight 1-to-4 paw subdivision for plush rounded feline toes with zero faceting
   - Sculpts 4 symmetrical pillowy arched "cat biscuit" toes directly into the tabby GLB mesh
   - Retracted claws (zero protruding dog/bear spikes!)
   - Subtle vertex-color cleft AO + soft creamy-apricot feline toe-tip brightening
   - Plush rosy-pink trilobed heart central pad + 4 oval toe beans tucked strictly inside the flat sole */
function buildCatPaws(kit) {
    const { THREE, bone, skin, add } = kit;
    const geom = skin.geometry;
    if (!geom || !skin.skeleton || geom.userData._catPawsSculpted) return [];
    geom.userData._catPawsSculpted = true;

    const ankles = [
        { cx: -0.147, cz:  0.372, fx: -0.145, fz:  0.429, hw: 0.064, zToeStart:  0.435, zMax:  0.515, front: true,  inner:  1 },
        { cx:  0.145, cz:  0.372, fx:  0.145, fz:  0.429, hw: 0.064, zToeStart:  0.435, zMax:  0.515, front: true,  inner: -1 },
        { cx: -0.155, cz: -0.389, fx: -0.155, fz: -0.312, hw: 0.064, zToeStart: -0.305, zMax: -0.223, front: false, inner:  1 },
        { cx:  0.155, cz: -0.386, fx:  0.155, fz: -0.312, hw: 0.064, zToeStart: -0.305, zMax: -0.223, front: false, inner: -1 }
    ];

    subdividePawRegion(THREE, geom, (_x, y) => y < 0.125);
    ensureFloatAttr(THREE, geom, 'normal');
    ensureFloatAttr(THREE, geom, 'skinWeight');
    cleanLowerLegWeights(skin, ankles, {
        weightCleanY: 0.25,
        pawBlendHi: 0.18,
        pawBlendLo: 0.11,
        kneeBlendHi: 0.38,
        kneeBlendLo: 0.20
    });

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count * 3; i++) colors[i] = 1.0;

    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // 4 gracefully arched symmetrical feline toes (middle two slightly longer & fuller)
    const toeUs = [-0.66, -0.22, 0.22, 0.66];
    const toeLens = [0.82, 1.06, 1.06, 0.82];
    const cleftUs = [-0.44, 0.0, 0.44];

    const soleStats = ankles.map(() => ({ minX: 9, maxX: -9, minZ: 9, maxZ: -9, wristBackZ: 9 }));

    for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        if (y >= 0.122) continue;

        let leg = 0, bestD = Infinity;
        for (let k = 0; k < 4; k++) {
            const d = Math.hypot(x - ankles[k].cx, z - ankles[k].cz);
            if (d < bestD) { bestD = d; leg = k; }
        }
        const ak = ankles[leg];

        // Gentle feline fan width near the toes + sleek wrist contour
        const uRaw = (x - ak.fx) / ak.hw;
        const arcMask = ss(ak.zToeStart - 0.04, ak.zToeStart + 0.04, z) * ss(0.095, 0.015, y);
        const widen = 1.0 + 0.08 * arcMask;
        x = ak.fx + uRaw * ak.hw * widen;

        const u = (x - ak.fx) / (ak.hw * widen);
        const frontW = ss(ak.zToeStart - 0.032, ak.zToeStart + 0.038, z) * ss(0.096, 0.014, y);
        const dorsalW = ss(ak.zToeStart - 0.045, ak.zToeStart + 0.020, z) * ss(0.094, 0.030, y) * ss(0.002, 0.014, y);

        let maxLobe = 0, lobeLen = 1, bestToe = 0, minToeD = 9;
        for (let t = 0; t < 4; t++) {
            const d = Math.abs(u - toeUs[t]);
            if (d < minToeD) { minToeD = d; bestToe = t; }
            const g = Math.exp(-(d * d) / (0.148 * 0.148));
            if (g > maxLobe) { maxLobe = g; lobeLen = toeLens[t]; }
        }
        let maxCleft = 0;
        for (let c = 0; c < 3; c++) {
            const d = Math.abs(u - cleftUs[c]);
            const g = Math.exp(-(d * d) / (0.098 * 0.098));
            if (g > maxCleft) maxCleft = g;
        }

        // Displace continuous tabby mesh into 4 velvety pillowy feline digits (retracted claws!)
        if (frontW > 0.001) {
            const dz = (0.028 * lobeLen * maxLobe - 0.026 * maxCleft) * frontW;
            const dy = (0.011 * maxLobe - 0.008 * maxCleft) * dorsalW;
            const dxPinch = (toeUs[bestToe] - u) * ak.hw * 0.18 * maxLobe * frontW * (1 - maxCleft);
            x += dxPinch;
            z += dz;
            y += dy;
        }

        // Flat plush sole contact at model y = 0.000
        if (y < 0.012) {
            const sf = ss(0.012, 0.000, y);
            y = y * (1 - 0.72 * sf);
        }
        y = Math.max(0.0, y);
        pos.setXYZ(i, x, y, z);

        // Soft warm chestnut cleft AO + delicate cream toe-tip highlight
        const cleftAO = maxCleft * ss(ak.zToeStart - 0.030, ak.zToeStart + 0.030, z) * ss(0.086, 0.014, y);
        const creamTip = maxLobe * ss(ak.zToeStart + 0.018, ak.zToeStart + 0.068, z) * ss(0.072, 0.018, y);
        const soleAO = ss(0.015, 0.000, y) * 0.22;
        const base = Math.max(0.50, 1.0 - 0.40 * cleftAO - soleAO);
        colors[i * 3]     = Math.min(1.08, base + 0.06 * creamTip);
        colors[i * 3 + 1] = Math.min(1.06, base * (1.0 - 0.13 * cleftAO) + 0.05 * creamTip);
        colors[i * 3 + 2] = Math.min(1.03, base * (1.0 - 0.20 * cleftAO) + 0.04 * creamTip);

        // Measure actual flat sole footprint & wrist back surface for flush toe beans
        if (y < 0.011) {
            const sB = soleStats[leg];
            if (x < sB.minX) sB.minX = x;
            if (x > sB.maxX) sB.maxX = x;
            if (z < sB.minZ) sB.minZ = z;
            if (z > sB.maxZ) sB.maxZ = z;
        }
        if (y >= 0.056 && y <= 0.082 && Math.abs(x - ak.cx) < 0.040 && z < soleStats[leg].wristBackZ) {
            soleStats[leg].wristBackZ = z;
        }
    }

    pos.needsUpdate = true;
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    weldRegionNormals(geom, 0.130);
    skin.material.vertexColors = true;
    skin.material.needsUpdate = true;

    const padBump = makePadBumpTex(THREE, 0.45);
    const beanMat = new THREE.MeshStandardMaterial({
        color: 0xdf878b,
        bumpMap: padBump || null,
        bumpScale: 0.002,
        roughness: 0.56,
        metalness: 0.02
    });
    const ball = (r, s = 12) => new THREE.SphereGeometry(r, s, Math.round(s * 0.72));
    const pawContacts = [];
    const tmp = new THREE.Vector3();

    ankles.forEach((ak, i) => {
        const pb = bone['paw' + i];
        if (!pb) return;
        pb.updateWorldMatrix(true, false);
        tmp.setFromMatrixPosition(pb.matrixWorld);

        const pawGrp = new THREE.Group();
        pawGrp.name = 'gettyAnatomicalPaw' + i;
        pawGrp.position.set(ak.fx - tmp.x, -tmp.y, ak.fz - tmp.z);
        pb.add(pawGrp);

        const sB = soleStats[i];
        const hasSole = sB.maxX > sB.minX;
        const soleCX = hasSole ? (sB.minX + sB.maxX) * 0.5 - ak.fx : 0;
        const soleHW = hasSole ? (sB.maxX - sB.minX) * 0.5 : 0.032;
        const soleMinZ = hasSole ? (sB.minZ - ak.fz) : -0.055;
        const soleMaxZ = hasSole ? (sB.maxZ - ak.fz) : 0.042;
        const soleLen = Math.max(0.06, soleMaxZ - soleMinZ);

        // 4 plush rosy-pink digital toe beans strictly tucked INSIDE the measured flat sole footprint
        toeUs.forEach((tu, ti) => {
            const pX = soleCX + tu * soleHW * 0.56;
            const pZ = soleMaxZ - 0.023 - (1 - Math.min(1, toeLens[ti])) * 0.014;
            const bean = add(pawGrp, ball(1, 10), beanMat, pX, 0.0016, pZ);
            bean.scale.set(0.0072, 0.0020, 0.0088);
            bean.rotation.y = tu * 0.22;

            pawContacts.push({
                bone: pb,
                local: new THREE.Vector3(pawGrp.position.x + pX, pawGrp.position.y - 0.0004, pawGrp.position.z + pZ)
            });
        });

        // Iconic soft rosy-pink trilobed heart central metacarpal/metatarsal pad inside flat sole
        const cZ = soleMinZ + soleLen * 0.42;
        const pPeak = add(pawGrp, ball(1, 12), beanMat, soleCX, 0.0018, cZ + 0.009);
        pPeak.scale.set(soleHW * 0.46, 0.0022, soleLen * 0.16);
        [-1, 1].forEach(s => {
            const pLobe = add(pawGrp, ball(1, 10), beanMat, soleCX + s * soleHW * 0.30, 0.0018, cZ - 0.004);
            pLobe.scale.set(soleHW * 0.32, 0.0022, soleLen * 0.15);
        });
        // Delicate tiny pink carpal stopper pad embedded flush into the actual back of front wrists
        if (ak.front && sB.wristBackZ < 5) {
            const carpal = add(pawGrp, ball(1, 8), beanMat, soleCX, 0.068, (sB.wristBackZ - ak.fz) + 0.008);
            carpal.scale.set(0.010, 0.009, 0.006);
        }
        pawContacts.push({
            bone: pb,
            local: new THREE.Vector3(pawGrp.position.x + soleCX, pawGrp.position.y - 0.0004, pawGrp.position.z + cZ)
        });
    });

    return pawContacts;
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
    const { THREE, bone, skin, add, at, look, metal, glow, eyeR } = kit;
    skin.material.normalScale = new THREE.Vector2(0.82, 0.82);
    skin.material.emissiveIntensity = 1.55;
    skin.material.roughness = 0.64;
    const pawContacts = buildCatPaws(kit);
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
    return { nose, eyes, blink, pawContacts };
}

/* Hamster-Emily: glossy amber-hazel eyes, cyber glasses, black "Meat" trucker hat, neon-lime collar. */
function dressHamster(kit) {
    const { THREE, bone, skin, add, glow, eyeR } = kit;
    skin.material.normalScale = new THREE.Vector2(0.68, 0.68);
    skin.material.emissiveIntensity = 1.55;
    skin.material.roughness = 0.62;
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

    // No green chest medallion or neon-lime collar dot on Hamster-Emily.
    return { nose, eyes, blink };
}

/* Spike-Node: dark-framed almond eyes, button nose, and flagship contoured cyber-node collar. */
function dressSpike(kit) {
    const { THREE, bone, skin, add, look, glow, eyeR } = kit;
    skin.material.normalScale = new THREE.Vector2(0.85, 0.85);
    skin.material.emissiveIntensity = 1.55;
    skin.material.roughness = 0.64;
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
    return { nose, eyes, blink };
}
