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
    bramcore: 'models/critters/bramcore-meshy.glb?v=148f992ef8e0'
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
        bone.tail.rotation.set(part.tailBase.rotation.x - R.tail + (R.sit.tail || 0) * sit, wag * R.wag[0], wag * R.wag[1]);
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
    const lidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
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
            p.setXYZ(r * (COLS + 1) + c, s * (E.x + E.w * u) - pivot.x, E.y + E.h * y - pivot.y, surface(u, y) + 0.012 - pivot.z);
        }
        p.needsUpdate = true;
        lid.geometry.computeVertexNormals();
    };

    return { eyes, blink };
}

/* A dark band with two glowing rims, measured off the neck so it sits snug all
   the way round. Returns it with its front reach, for hanging a medal. */
function snugCollar({ THREE, bone, add, at, metal }, mid, up, trim, snug = 0.008) {
    const fwd = new THREE.Vector3(0, -up.z, up.y);
    const v = new THREE.Vector3();
    let rx = 0, lo = 0, hi = 0;
    for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i).sub(mid);
        if (Math.abs(v.dot(up)) > 0.02) continue;
        rx = Math.max(rx, Math.abs(v.x)); lo = Math.min(lo, v.dot(fwd)); hi = Math.max(hi, v.dot(fwd));
    }
    const rz = (hi - lo) / 2 + snug, wide = rx + snug;
    const collar = new THREE.Group();
    collar.position.copy(mid).addScaledVector(fwd, (hi + lo) / 2).sub(new THREE.Vector3(0, 0.98, 0.36));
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
    add(medal, new THREE.CircleGeometry(0.054, 28), new THREE.MeshBasicMaterial({ map: tag() }), 0, 0, 0.013);
    return { nose: new THREE.Object3D(), eyes, blink };
}

/* Blizzard-Bolt: white lids, and an ice-blue collar with a glowing core. */
function dressBolt(kit) {
    const { THREE, skin, add, metal, glow, look } = kit;
    skin.material.emissiveIntensity = 1.5;
    const { eyes, blink } = paintedLids(kit, new THREE.Vector3(0, 1.2, 0.5), [0.80, 0.80, 0.82], [0.05, 0.05, 0.07], 3);
    const ice = glow(look.accent, 1.9);
    const { collar, reach } = snugCollar(kit, new THREE.Vector3(0, 1.06, 0.46), new THREE.Vector3(0, 0.88, 0.475), ice, 0);
    const medal = new THREE.Group();
    medal.position.set(0, -0.035, reach + 0.034);
    medal.rotation.x = -0.3;
    collar.add(medal);
    add(medal, new THREE.CylinderGeometry(0.052, 0.052, 0.022, 28), metal, 0, 0, 0).rotation.x = Math.PI / 2;
    add(medal, new THREE.CylinderGeometry(0.034, 0.034, 0.03, 28), ice, 0, 0, 0).rotation.x = Math.PI / 2;
    return { nose: new THREE.Object3D(), eyes, blink };
}

function dressBram({ THREE, bone, skin, add, look, iris, fur, metal, glow, eyeR }) {
    skin.material.normalMap = fur();
    skin.material.normalScale = new THREE.Vector2(0.8, 0.8);
    skin.material.emissiveIntensity = 1.35;
    const ball = (r, seg = 18) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
    const black = new THREE.MeshStandardMaterial({ color: 0x0b0a10, roughness: 0.22 });
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lidFur = new THREE.MeshStandardMaterial({ color: 0x4a2d18, roughness: 0.9 });

    // ---- face, in head-bone space (the bone sits at 0, 1.06, 0.24) ----
    const head = bone.head, eyes = [], lids = [];
    const irisMat = new THREE.MeshStandardMaterial({ map: iris(), roughness: 0.08, metalness: 0.12 });
    [-1, 1].forEach(s => {
        const e = new THREE.Group();
        e.position.set(0.2 * s, 0.245, 0.462);
        e.rotation.y = 0.2 * s;
        head.add(e);
        add(e, ball(eyeR * 1.1), black, 0, 0, -eyeR * 0.16);
        add(e, ball(eyeR, 22), irisMat, 0, 0, 0).rotation.y = -Math.PI / 2;
        add(e, ball(eyeR * 0.27, 10), white, eyeR * 0.32, eyeR * 0.36, eyeR * 0.84);
        add(e, ball(eyeR * 0.13, 8), white, -eyeR * 0.28, -eyeR * 0.28, eyeR * 0.86);
        const lid = add(e, ball(eyeR * 1.26, 16), lidFur, 0, eyeR * 1.72, -eyeR * 0.08);
        lid.scale.set(1.08, 0.94, 1);
        eyes.push(e); lids.push(lid);
    });
    const nose = add(head, ball(0.062), new THREE.MeshStandardMaterial({
        color: look.nose, roughness: 0.18, metalness: 0.12 }), 0, 0.105, 0.7);

    // Signature neon-lime monocle over one eye
    const mono = new THREE.Group();
    mono.position.set(0.215, 0.245, 0.575);
    mono.rotation.y = 0.2;
    head.add(mono);
    add(mono, new THREE.CircleGeometry(0.115, 28), new THREE.MeshBasicMaterial({
        color: 0x39ff14, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0);
    add(mono, new THREE.TorusGeometry(0.118, 0.012, 8, 32), glow(0x39ff14, 2.2), 0, 0, 0);
    const arm = add(mono, new THREE.BoxGeometry(0.2, 0.018, 0.018), metal, 0.19, 0, -0.1);
    arm.rotation.y = 0.95;

    // ---- collar and honey-core medallion ----
    const amber = glow(look.accent, 1.9);
    const collar = new THREE.Group();
    collar.position.set(0, -0.02, 0.1);
    collar.rotation.x = -1.02;
    bone.neck.add(collar);
    add(collar, new THREE.TorusGeometry(1, 0.1, 8, 48), metal, 0, 0, 0).scale.set(0.41, 0.325, 0.42);
    add(collar, new THREE.TorusGeometry(1.03, 0.045, 8, 48), amber, 0, 0, 0).scale.set(0.42, 0.335, 0.5);
    const tag = add(bone.body, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 6), metal, 0, 0.73, 0.56);
    const core = add(bone.body, new THREE.CylinderGeometry(0.072, 0.072, 0.05, 6), amber, 0, 0.73, 0.565);
    tag.rotation.x = core.rotation.x = Math.PI / 2 + 0.25;
    return { nose, eyes, blink: (i, k) => { lids[i].position.y = eyeR * (1.72 - 1.7 * k); } };
}
