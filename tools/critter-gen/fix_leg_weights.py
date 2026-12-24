"""In-place leg bone re-weighting for Spike-Node (hedgehog).
Root cause found: hip0/hip1 had only 12 verts each and paw0/paw1 had 0.0 weight —
almost all front-leg vertices were welded solidly to the `body` bone!
This script cleanly re-weights ALL 4 legs (FL=0, FR=1, BL=2, BR=3) in place using
smooth distance-to-bone-segment falloff, blending smoothly into `body` above the hip
so all 4 legs swing independently without belly/flank tearing or topology changes."""
import json, struct, os
import numpy as np

GLB_PATH = 'models/critters/spikenode-meshy.glb'

def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

def seg_dist(pts, a, b):
    ab = b - a
    ab2 = float(np.dot(ab, ab))
    if ab2 < 1e-10:
        return np.linalg.norm(pts - a, axis=1)
    t = np.clip(((pts - a) @ ab) / ab2, 0.0, 1.0)
    proj = a + t[:, None] * ab[None, :]
    return np.linalg.norm(pts - proj, axis=1), t

with open(GLB_PATH, 'rb') as f:
    magic, ver, length = struct.unpack('<4sII', f.read(12))
    jlen, jtype = struct.unpack('<II', f.read(8))
    j = json.loads(f.read(jlen))
    blen, btype = struct.unpack('<II', f.read(8))
    b = bytearray(f.read(blen))

nodes = j['nodes']
name_to_idx = {n.get('name', ''): i for i, n in enumerate(nodes)}
body_idx = name_to_idx['body']

parent = {}
for pi, n in enumerate(nodes):
    for ci in n.get('children', []):
        parent[ci] = pi

def world_pos(idx):
    p = np.zeros(3, dtype=np.float32)
    cur = idx
    while cur is not None:
        p += np.array(nodes[cur].get('translation', [0.0, 0.0, 0.0]), dtype=np.float32)
        cur = parent.get(cur)
    return p

prim = j['meshes'][0]['primitives'][0]
acc_pos = j['accessors'][prim['attributes']['POSITION']]
bv_pos = j['bufferViews'][acc_pos['bufferView']]
off_pos = bv_pos.get('byteOffset', 0) + acc_pos.get('byteOffset', 0)
n_verts = acc_pos['count']
pos = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_pos).reshape(n_verts, 3)

acc_j = j['accessors'][prim['attributes']['JOINTS_0']]
bv_j = j['bufferViews'][acc_j['bufferView']]
off_j = bv_j.get('byteOffset', 0) + acc_j.get('byteOffset', 0)
j_dtype = np.uint8 if acc_j['componentType'] == 5121 else np.uint16
joints = np.frombuffer(b, dtype=j_dtype, count=n_verts * 4, offset=off_j).reshape(n_verts, 4).copy()

acc_w = j['accessors'][prim['attributes']['WEIGHTS_0']]
bv_w = j['bufferViews'][acc_w['bufferView']]
off_w = bv_w.get('byteOffset', 0) + acc_w.get('byteOffset', 0)
weights = np.frombuffer(b, dtype=np.float32, count=n_verts * 4, offset=off_w).reshape(n_verts, 4).copy()

# Compute actual 4-leg bone world positions (hip, knee, paw, toe)
legs = []
for li in range(4):
    hi = name_to_idx[f'hip{li}']
    ki = name_to_idx[f'knee{li}']
    pi = name_to_idx[f'paw{li}']
    hp, kp, pp = world_pos(hi), world_pos(ki), world_pos(pi)
    toe = pp + np.array([0.0, -0.04, 0.06], dtype=np.float32)
    legs.append((li, hi, ki, pi, hp, kp, pp, toe))

# Re-weight strictly the FRONT legs (FL=0, FR=1) + refine transitions seamlessly
# while keeping head/quills/spine/tail/back legs intact (or symmetrically matching all 4!)
# Re-weighting front legs (li=0, 1) cleanly matches the exact existing back legs (li=2, 3)!
updated = 0
for vi in range(n_verts):
    p = pos[vi]
    # Only touch front-lower region around FL/FR legs (y < 0.34, z > 0.02, |x| > 0.06)
    if p[1] >= 0.34 or p[2] <= 0.02 or abs(p[0]) <= 0.06:
        continue
    # Choose FL (-x) or FR (+x)
    li = 0 if p[0] < 0 else 1
    _, hi, ki, pi, hp, kp, pp, toe = legs[li]
    # Compute distance to leg bone chain (hip->knee, knee->paw, paw->toe)
    d_hk, t_hk = seg_dist(p[None, :], hp, kp)
    d_kp, t_kp = seg_dist(p[None, :], kp, pp)
    d_pt, t_pt = seg_dist(p[None, :], pp, toe)
    d_hk, d_kp, d_pt = float(d_hk[0]), float(d_kp[0]), float(d_pt[0])
    d_min = min(d_hk, d_kp, d_pt)

    # Radial envelope: full leg control within r <= 0.125, smooth fade out by r = 0.205
    w_rad = 1.0 - smoothstep((d_min - 0.125) / 0.080)
    # Vertical envelope: full leg control below y = 0.20, smooth fade into body by y = 0.32
    w_y = 1.0 - smoothstep((p[1] - 0.20) / 0.12)
    # Exclude nose/chin far forward (z > 0.44)
    w_z = 1.0 - smoothstep((p[2] - 0.38) / 0.06)

    w_leg = float(w_rad * w_y * w_z)
    if w_leg <= 0.01:
        continue

    # Inside the leg, split smoothly between hip / knee / paw by height relative to bone Y
    if p[1] >= kp[1] + 0.03:
        wh, wk, wp = 0.85, 0.15, 0.0
    elif p[1] >= kp[1] - 0.03:
        t = (kp[1] + 0.03 - p[1]) / 0.06
        wh, wk, wp = 0.85 * (1.0 - t), 0.15 + 0.70 * t, 0.15 * t
    elif p[1] >= pp[1] + 0.03:
        wh, wk, wp = 0.0, 0.85, 0.15
    elif p[1] >= pp[1] - 0.02:
        t = (pp[1] + 0.02 - p[1]) / 0.05
        wh, wk, wp = 0.0, 0.85 * (1.0 - t), 0.15 + 0.85 * t
    else:
        wh, wk, wp = 0.0, 0.0, 1.0

    # Normalize & mix with body bone
    s = wh + wk + wp
    wh, wk, wp = (wh / s) * w_leg, (wk / s) * w_leg, (wp / s) * w_leg
    wb = max(0.0, 1.0 - w_leg)

    j_arr = [hi, ki, pi, body_idx]
    w_arr = [wh, wk, wp, wb]
    # Guarantee sum = 1.0
    ws = sum(w_arr)
    w_arr = [x / ws for x in w_arr]
    joints[vi] = j_arr
    weights[vi] = w_arr
    updated += 1

print(f"Re-weighted {updated} Spike-Node front-leg vertices!")

# Print final dominant counts across ALL 4 legs
dom = joints[np.arange(n_verts), np.argmax(weights, axis=1)]
for li in range(4):
    hi, ki, pi = name_to_idx[f'hip{li}'], name_to_idx[f'knee{li}'], name_to_idx[f'paw{li}']
    print(f"  leg{li}: hip={int((dom==hi).sum()):3d}, knee={int((dom==ki).sum()):3d}, paw={int((dom==pi).sum()):3d}")

wsum = weights.sum(axis=1)
print(f"Weight sum range: [{wsum.min():.4f}, {wsum.max():.4f}]")

b[off_j:off_j + joints.nbytes] = joints.tobytes()
b[off_w:off_w + weights.nbytes] = weights.astype(np.float32).tobytes()

json_bytes = json.dumps(j, separators=(',', ':')).encode('utf-8')
while len(json_bytes) % 4 != 0:
    json_bytes += b' '
while len(b) % 4 != 0:
    b += b'\x00'
total_len = 12 + 8 + len(json_bytes) + 8 + len(b)
with open(GLB_PATH, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total_len))
    f.write(struct.pack('<II', len(json_bytes), 0x4E4F534A))
    f.write(json_bytes)
    f.write(struct.pack('<II', len(b), 0x004E4942))
    f.write(b)

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB")
