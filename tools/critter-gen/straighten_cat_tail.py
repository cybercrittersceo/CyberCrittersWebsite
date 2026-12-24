"""Surgical fix for Getty-Spaghetti's tail:
1. Eliminates the backward rump-join spike (z=-0.729 at y=0.98..1.04) completely.
2. Centers the straight vertical tail directly over the rump root (x=0.0, z=-0.525).
3. Enforces a smooth flared rump-to-shaft base transitioning into a ruler-straight
   rigid tapered cylinder + smooth rounded tip dome with clean analytic normals.
4. Re-weights all tail shaft vertices cleanly to the `tail` bone and updates the
   `tail` bone translation + inverse bind matrix so runtime animation stays rigid."""
import json, struct, os
import numpy as np

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'
Z_AXIS = -0.525       # directly centered on the top of Getty's rump!
Y_ROOT = 0.92         # rump join start
Y_SHAFT = 1.08        # dead-straight rigid cylinder starts here
R_BASE = 0.058        # shaft radius at Y_SHAFT
R_TIP_BASE = 0.046    # gentle linear taper entering rounded dome
DOME_H = 0.056        # rounded dome cap height

def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

with open(GLB_PATH, 'rb') as f:
    magic, ver, length = struct.unpack('<4sII', f.read(12))
    jlen, jtype = struct.unpack('<II', f.read(8))
    j = json.loads(f.read(jlen))
    blen, btype = struct.unpack('<II', f.read(8))
    b = bytearray(f.read(blen))

nodes = j['nodes']
name_to_idx = {n.get('name', ''): i for i, n in enumerate(nodes)}
body_idx = name_to_idx['body']
tail_idx = name_to_idx['tail']

prim = j['meshes'][0]['primitives'][0]
acc_pos = j['accessors'][prim['attributes']['POSITION']]
bv_pos = j['bufferViews'][acc_pos['bufferView']]
off_pos = bv_pos.get('byteOffset', 0) + acc_pos.get('byteOffset', 0)
n_verts = acc_pos['count']
pos = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_pos).reshape(n_verts, 3).copy()

# Read joints & weights
acc_j = j['accessors'][prim['attributes']['JOINTS_0']]
bv_j = j['bufferViews'][acc_j['bufferView']]
off_j = bv_j.get('byteOffset', 0) + acc_j.get('byteOffset', 0)
j_dtype = np.uint8 if acc_j['componentType'] == 5121 else np.uint16
joints = np.frombuffer(b, dtype=j_dtype, count=n_verts * 4, offset=off_j).reshape(n_verts, 4).copy()

acc_w = j['accessors'][prim['attributes']['WEIGHTS_0']]
bv_w = j['bufferViews'][acc_w['bufferView']]
off_w = bv_w.get('byteOffset', 0) + acc_w.get('byteOffset', 0)
weights = np.frombuffer(b, dtype=np.float32, count=n_verts * 4, offset=off_w).reshape(n_verts, 4).copy()

# Step 1: Identify ALL tail shaft + backward spike vertices
# Everything above Y_ROOT behind z < -0.35 (and within |x| < 0.25)
tail_all = (pos[:, 1] > Y_ROOT) & (pos[:, 2] < -0.35) & (np.abs(pos[:, 0]) < 0.25)
# Plus any backward spike vertices protruding behind the rump curve at y in [0.85, 1.06]
spike_mask = (pos[:, 1] > 0.85) & (pos[:, 1] < 1.06) & (pos[:, 2] < -0.585) & (np.abs(pos[:, 0]) < 0.16)
# Pull protruding rump spike smoothly forward onto the rump/tail envelope (max back z = -0.595 at y=0.92..0.98)
if spike_mask.sum() > 0:
    sp_idx = np.where(spike_mask)[0]
    ys = pos[sp_idx, 1]
    zs = pos[sp_idx, 2]
    # Smooth rump curve ceiling in Z
    t_sp = np.clip((ys - 0.85) / (1.06 - 0.85), 0.0, 1.0)
    z_floor = -0.583 + 0.002 * t_sp  # flush with cylinder back (-0.583) with zero fin
    excess = np.maximum(0.0, z_floor - zs)
    pos[sp_idx, 2] += excess * smoothstep((ys - 0.85) / 0.06)
    print(f"Tucked {spike_mask.sum()} backward rump-spike verts cleanly forward.")

y_max = float(pos[tail_all, 1].max())
y_dome_start = y_max - DOME_H

# Step 2: Estimate local slice centroids of the shaft
shaft_cand = (pos[:, 1] > Y_ROOT) & (pos[:, 2] < -0.38) & (np.abs(pos[:, 0]) < 0.14)
idx_t = np.where(shaft_cand)[0]
yt, xt, zt = pos[idx_t, 1], pos[idx_t, 0], pos[idx_t, 2]

bins = np.linspace(Y_ROOT, y_max + 1e-4, 42)
bin_c = 0.5 * (bins[:-1] + bins[1:])
cx_bin = np.zeros(len(bin_c), dtype=np.float64)
cz_bin = np.full(len(bin_c), Z_AXIS, dtype=np.float64)
valid = np.zeros(len(bin_c), dtype=bool)
for i in range(len(bin_c)):
    m = (yt >= bins[i]) & (yt < bins[i + 1])
    if m.sum() >= 3:
        cx_bin[i] = np.mean(xt[m])
        cz_bin[i] = np.mean(zt[m])
        valid[i] = True
cx_bin = np.interp(bin_c, bin_c[valid], cx_bin[valid])
cz_bin = np.interp(bin_c, bin_c[valid], cz_bin[valid])

cx_v = np.interp(yt, bin_c, cx_bin)
cz_v = np.interp(yt, bin_c, cz_bin)

# Target circular radius with gentle smooth rump flare at base (NO step/kink!)
r_target = np.empty_like(yt)
in_flare = yt < Y_SHAFT
in_shaft = (yt >= Y_SHAFT) & (yt <= y_dome_start)
in_dome = yt > y_dome_start

t_fl = np.clip((yt[in_flare] - Y_ROOT) / max(1e-6, Y_SHAFT - Y_ROOT), 0.0, 1.0)
r_target[in_flare] = R_BASE + 0.010 * (1.0 - smoothstep(t_fl))

t_sh = np.clip((yt[in_shaft] - Y_SHAFT) / max(1e-6, y_dome_start - Y_SHAFT), 0.0, 1.0)
r_target[in_shaft] = R_BASE + (R_TIP_BASE - R_BASE) * t_sh

t_dm = np.clip((yt[in_dome] - y_dome_start) / max(1e-6, DOME_H), 0.0, 1.0)
r_target[in_dome] = R_TIP_BASE * np.sqrt(np.maximum(0.0, 1.0 - t_dm ** 2))

# Blend factor into dead-straight axis (100% rigid above Y_SHAFT, very smooth from Y_ROOT)
# Exclude low flank/hip verts far from the centerline
d_from_axis = np.hypot(xt - cx_v, zt - cz_v)
core_w = 1.0 - smoothstep((d_from_axis - 0.16) / 0.06)
y_w = smoothstep((yt - Y_ROOT) / (Y_SHAFT - Y_ROOT))
# Above Y_SHAFT, lock 100% of vertices strictly onto the straight tapered cylinder
w = np.where(yt >= Y_SHAFT, 1.0, y_w * core_w)

dx = xt - cx_v
dz = zt - cz_v
r_old = np.hypot(dx, dz)
safe_r = np.maximum(r_old, 1e-6)
ux, uz = dx / safe_r, dz / safe_r

x_straight = np.where(r_old > 1e-5, ux * r_target, 0.0)
z_straight = Z_AXIS + np.where(r_old > 1e-5, uz * r_target, 0.0)

pos[idx_t, 0] = xt * (1.0 - w) + x_straight * w
pos[idx_t, 2] = zt * (1.0 - w) + z_straight * w

# Step 3: Cleanly re-weight ALL tail shaft verts to `tail` bone (rigid upright tail!)
# Only touch vertices with y > Y_ROOT and near the tail column
reweight_mask = (pos[:, 1] > Y_ROOT) & (np.hypot(pos[:, 0], pos[:, 2] - Z_AXIS) < 0.12)
rw_idx = np.where(reweight_mask)[0]
tw_new = smoothstep((pos[rw_idx, 1] - (Y_ROOT + 0.04)) / (Y_SHAFT - (Y_ROOT + 0.04)))
# Above Y_SHAFT -> 100% tail bone; below -> smooth blend with body bone
for li, vi in enumerate(rw_idx):
    tw = float(tw_new[li])
    if tw >= 0.999:
        joints[vi] = [tail_idx, body_idx, 0, 0]
        weights[vi] = [1.0, 0.0, 0.0, 0.0]
    elif tw > 0.01:
        joints[vi] = [tail_idx, body_idx, 0, 0]
        weights[vi] = [tw, 1.0 - tw, 0.0, 0.0]

# Update tail bone translation to (0.0, 0.95, Z_AXIS) and matching inverse bind matrix
new_tail_pos = np.array([0.0, 0.95, Z_AXIS], dtype=np.float32)
nodes[tail_idx]['translation'] = new_tail_pos.tolist()
skin = j['skins'][0]
skin_joints = skin['joints']
if tail_idx in skin_joints:
    j_slot = skin_joints.index(tail_idx)
    ibm_acc = j['accessors'][skin['inverseBindMatrices']]
    ibm_bv = j['bufferViews'][ibm_acc['bufferView']]
    ibm_off = ibm_bv.get('byteOffset', 0) + ibm_acc.get('byteOffset', 0) + j_slot * 64
    ibm = np.eye(4, dtype=np.float32)
    ibm[3, 0] = -new_tail_pos[0]
    ibm[3, 1] = -new_tail_pos[1]
    ibm[3, 2] = -new_tail_pos[2]
    b[ibm_off:ibm_off + 64] = ibm.tobytes()
print(f"Updated tail bone translation to {new_tail_pos.tolist()} and re-weighted {len(rw_idx)} tail verts.")

# Step 4: Recompute smooth normals (analytic radial on cylinder above Y_SHAFT)
acc_nrm = j['accessors'][prim['attributes']['NORMAL']]
bv_n = j['bufferViews'][acc_nrm['bufferView']]
off_n = bv_n.get('byteOffset', 0) + acc_nrm.get('byteOffset', 0)
nrm = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_n).reshape(n_verts, 3).copy()

acc_ind = j['accessors'][prim['indices']]
bv_ind = j['bufferViews'][acc_ind['bufferView']]
off_ind = bv_ind.get('byteOffset', 0) + acc_ind.get('byteOffset', 0)
i_dtype = np.uint16 if acc_ind['componentType'] == 5123 else np.uint32
tris = np.frombuffer(b, dtype=i_dtype, count=acc_ind['count'], offset=off_ind).reshape(-1, 3)

v0, v1, v2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
fn = np.cross(v1 - v0, v2 - v0)
new_nrm = np.zeros_like(nrm)
for k in range(3):
    np.add.at(new_nrm, tris[:, k], fn)
lens = np.linalg.norm(new_nrm, axis=1, keepdims=True)
new_nrm = np.where(lens > 1e-8, new_nrm / np.maximum(lens, 1e-8), nrm)

update_n = tail_all | spike_mask | reweight_mask
nrm[update_n] = new_nrm[update_n]

cyl_mask = (pos[:, 1] >= Y_SHAFT) & (pos[:, 1] <= y_dome_start) & (pos[:, 2] < -0.35) & (np.abs(pos[:, 0]) < 0.14)
dx_c = pos[cyl_mask, 0]
dz_c = pos[cyl_mask, 2] - Z_AXIS
l_c = np.maximum(np.hypot(dx_c, dz_c), 1e-6)
slope = (R_BASE - R_TIP_BASE) / max(1e-6, y_dome_start - Y_SHAFT)
an = np.stack([dx_c / l_c, np.full_like(dx_c, slope), dz_c / l_c], axis=1)
an /= np.linalg.norm(an, axis=1, keepdims=True)
nrm[cyl_mask] = an

# Write updated buffers & bounds
b[off_pos:off_pos + pos.nbytes] = pos.astype(np.float32).tobytes()
b[off_n:off_n + nrm.nbytes] = nrm.astype(np.float32).tobytes()
b[off_j:off_j + joints.nbytes] = joints.tobytes()
b[off_w:off_w + weights.nbytes] = weights.astype(np.float32).tobytes()
acc_pos['min'] = pos.min(axis=0).tolist()
acc_pos['max'] = pos.max(axis=0).tolist()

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

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB | Y=[{pos[tail_all,1].min():.3f}, {y_max:.3f}] | Z_AXIS={Z_AXIS}")
