"""In-place shortening of Getty-Spaghetti's ears (~25% shorter vertically from ear base)
preserving exact topology, UVs, skeleton, weights, textures, and smooth skull blend."""
import json, struct, math, os
import numpy as np

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'
EAR_SCALE_Y = 0.74  # ~26% shorter vertically from ear base
BASE_Y_REL = 0.22   # start of smooth ear blend above head bone
FULL_Y_REL = 0.29   # where full shortening slope applies

with open(GLB_PATH, 'rb') as f:
    magic, ver, length = struct.unpack('<4sII', f.read(12))
    jlen, jtype = struct.unpack('<II', f.read(8))
    j = json.loads(f.read(jlen))
    blen, btype = struct.unpack('<II', f.read(8))
    b = bytearray(f.read(blen))

nodes = j['nodes']
name_to_idx = {n.get('name', ''): i for i, n in enumerate(nodes)}
head_idx = name_to_idx['head']
ear0_idx = name_to_idx['ear0']
ear1_idx = name_to_idx['ear1']

# Compute world position of head/ear bones by walking parent chain
def get_world_pos(node_idx):
    # build parent map
    parent = {}
    for pi, n in enumerate(nodes):
        for ci in n.get('children', []):
            parent[ci] = pi
    p = np.zeros(3, dtype=np.float32)
    cur = node_idx
    while cur is not None:
        t = nodes[cur].get('translation', [0.0, 0.0, 0.0])
        p += np.array(t, dtype=np.float32)
        cur = parent.get(cur)
    return p

head_pos = get_world_pos(head_idx)
ear0_pos = get_world_pos(ear0_idx)
ear1_pos = get_world_pos(ear1_idx)
print(f"Head: {head_pos.round(4)}, ear0: {ear0_pos.round(4)}, ear1: {ear1_pos.round(4)}")

prim = j['meshes'][0]['primitives'][0]
acc_pos = j['accessors'][prim['attributes']['POSITION']]
bv_pos = j['bufferViews'][acc_pos['bufferView']]
off_pos = bv_pos.get('byteOffset', 0) + acc_pos.get('byteOffset', 0)
n_verts = acc_pos['count']
pos = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_pos).reshape(n_verts, 3).copy()

# Read joints & weights to isolate ear vertices strictly (never touches tail/head/body!)
acc_j = j['accessors'][prim['attributes']['JOINTS_0']]
bv_j = j['bufferViews'][acc_j['bufferView']]
off_j = bv_j.get('byteOffset', 0) + acc_j.get('byteOffset', 0)
j_dtype = np.uint8 if acc_j['componentType'] == 5121 else np.uint16
joints = np.frombuffer(b, dtype=j_dtype, count=n_verts * 4, offset=off_j).reshape(n_verts, 4)

acc_w = j['accessors'][prim['attributes']['WEIGHTS_0']]
bv_w = j['bufferViews'][acc_w['bufferView']]
off_w = bv_w.get('byteOffset', 0) + acc_w.get('byteOffset', 0)
weights = np.frombuffer(b, dtype=np.float32, count=n_verts * 4, offset=off_w).reshape(n_verts, 4)

# Compute ear influence per vertex
ear_w = np.zeros(n_verts, dtype=np.float32)
for k in range(4):
    is_ear = (joints[:, k] == ear0_idx) | (joints[:, k] == ear1_idx)
    ear_w[is_ear] += weights[is_ear, k]

# Also require in front of back-of-head (z_rel > -0.25) and above head base
rel = pos - head_pos
y_rel = rel[:, 1]
mask = (ear_w > 0.01) & (y_rel > BASE_Y_REL) & (rel[:, 2] > -0.25)
print(f"Matched ear vertices: {mask.sum()} (old Y_rel range: [{y_rel[mask].min():.3f}, {y_rel[mask].max():.3f}])")

# Smooth C1 vertical compression from ear base outward
def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

# Integrate a smooth scale factor derivative:
# dy_new = dy_old * (1 - (1 - EAR_SCALE_Y) * s(t))
# Simple smooth displacement: shift downward by (1 - EAR_SCALE_Y) * max(0, y_rel - base) * smooth_blend
dy_raw = y_rel - BASE_Y_REL
t_blend = smoothstep((y_rel - BASE_Y_REL) / (FULL_Y_REL - BASE_Y_REL))
# Compute exact shift for each masked vertex, weighted smoothly by ear_w
shift_y = -(1.0 - EAR_SCALE_Y) * dy_raw * (0.35 + 0.65 * t_blend) * np.clip(ear_w, 0.0, 1.0)
# Slight inward X tuck only near very base transition? No, keep natural rounded-triangular width!
pos[mask, 1] += shift_y[mask]

# Check new heights and outer rim for cyan stud placement
rel_new = pos - head_pos
y_new = rel_new[:, 1]
print(f"New ear Y_rel range: [{y_new[mask].min():.3f}, {y_new[mask].max():.3f}]")
old_span = y_rel[mask].max() - BASE_Y_REL
new_span = y_new[mask].max() - BASE_Y_REL
print(f"Ear span reduction: {old_span:.3f} -> {new_span:.3f} ({(1.0 - new_span/old_span)*100:.1f}% shorter)")

left_mask = mask & (rel_new[:, 0] < -0.05)
pts_l = rel_new[left_mask]
for yq in [0.28, 0.31, 0.33, 0.35, 0.38]:
    ym = np.abs(pts_l[:, 1] - yq) < 0.015
    if ym.sum():
        sub = pts_l[ym]
        idx_out = np.argmax(-sub[:, 0])
        print(f"  Left rim y≈{yq:.2f}: outer=({sub[idx_out,0]:+.3f}, {sub[idx_out,1]:+.3f}, {sub[idx_out,2]:+.3f})")

# Recompute smooth vertex normals for updated ear vertices (and neighbors)
acc_nrm = j['accessors'][prim['attributes'].get('NORMAL')] if 'NORMAL' in prim['attributes'] else None
acc_ind = j['accessors'][prim['indices']]
bv_ind = j['bufferViews'][acc_ind['bufferView']]
off_ind = bv_ind.get('byteOffset', 0) + acc_ind.get('byteOffset', 0)
i_dtype = np.uint16 if acc_ind['componentType'] == 5123 else np.uint32
tris = np.frombuffer(b, dtype=i_dtype, count=acc_ind['count'], offset=off_ind).reshape(-1, 3)

if acc_nrm is not None:
    bv_n = j['bufferViews'][acc_nrm['bufferView']]
    off_n = bv_n.get('byteOffset', 0) + acc_nrm.get('byteOffset', 0)
    nrm = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_n).reshape(n_verts, 3).copy()
    v0, v1, v2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    new_nrm = np.zeros_like(nrm)
    for k in range(3):
        np.add.at(new_nrm, tris[:, k], fn)
    lens = np.linalg.norm(new_nrm, axis=1, keepdims=True)
    new_nrm = np.where(lens > 1e-8, new_nrm / np.maximum(lens, 1e-8), nrm)
    nrm[mask] = new_nrm[mask]
    b[off_n:off_n + nrm.nbytes] = nrm.astype(np.float32).tobytes()

# Write updated positions and accessor min/max
b[off_pos:off_pos + pos.nbytes] = pos.astype(np.float32).tobytes()
acc_pos['min'] = pos.min(axis=0).tolist()
acc_pos['max'] = pos.max(axis=0).tolist()

# Re-pack GLB cleanly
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

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB | verts={n_verts} tris={len(tris)}")
