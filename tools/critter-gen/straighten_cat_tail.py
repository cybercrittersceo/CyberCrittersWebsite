"""Surgical straighten + rigid smooth circular taper for Getty-Spaghetti's tail.
Projects every tail slice strictly onto (x=0.0, z=z_base) with zero wave, bend,
kink, or wobble from rump blend to rounded tip dome. Preserves topology, UVs,
textures, skeleton, weights, ears, head, body, and legs."""
import json, struct, os
import numpy as np

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'
Z_AXIS = -0.598      # dead-straight vertical tail axis Z
Y_BLEND_LO = 0.99    # bottom of rump-to-tail smooth blend
Y_BLEND_HI = 1.13    # top of blend (100% rigid dead-straight cylinder above here)
R_BASE = 0.059       # clean base shaft radius at Y_BLEND_HI
R_TIP_BASE = 0.047   # gently tapered radius entering rounded tip dome
DOME_H = 0.058       # rounded tip dome height

def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

with open(GLB_PATH, 'rb') as f:
    magic, ver, length = struct.unpack('<4sII', f.read(12))
    jlen, jtype = struct.unpack('<II', f.read(8))
    j = json.loads(f.read(jlen))
    blen, btype = struct.unpack('<II', f.read(8))
    b = bytearray(f.read(blen))

prim = j['meshes'][0]['primitives'][0]
acc_pos = j['accessors'][prim['attributes']['POSITION']]
bv_pos = j['bufferViews'][acc_pos['bufferView']]
off_pos = bv_pos.get('byteOffset', 0) + acc_pos.get('byteOffset', 0)
n_verts = acc_pos['count']
pos = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_pos).reshape(n_verts, 3).copy()

# Isolate strictly ALL tail vertices (behind torso/neck, above rump start)
# Note: includes any tip verts regardless of tiny skin weights!
tail_mask = (pos[:, 1] > Y_BLEND_LO) & (pos[:, 2] < -0.35) & (np.abs(pos[:, 0]) < 0.25)
y_max = float(pos[tail_mask, 1].max())
y_dome_start = y_max - DOME_H
print(f"Tail vertices matched: {tail_mask.sum()}, Y=[{pos[tail_mask,1].min():.3f}, {y_max:.3f}]")

# Compute smooth empirical slice centroids (cx(y), cz(y)) using fine bins + Gaussian smooth
idx_t = np.where(tail_mask)[0]
yt = pos[idx_t, 1]
xt = pos[idx_t, 0]
zt = pos[idx_t, 2]

# Bin centers for centroid estimation
bins = np.linspace(Y_BLEND_LO, y_max + 1e-4, 42)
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

# Fill any sparse bins by linear interpolation
cx_bin = np.interp(bin_c, bin_c[valid], cx_bin[valid])
cz_bin = np.interp(bin_c, bin_c[valid], cz_bin[valid])

# Evaluate local centroid at each vertex's Y
cx_v = np.interp(yt, bin_c, cx_bin)
cz_v = np.interp(yt, bin_c, cz_bin)

# Compute target rigid circular radius r_target(y) with smooth taper & rounded dome
r_target = np.empty_like(yt)
shaft = yt <= y_dome_start
t_shaft = np.clip((yt[shaft] - Y_BLEND_HI) / max(1e-6, y_dome_start - Y_BLEND_HI), 0.0, 1.0)
r_target[shaft] = R_BASE + (R_TIP_BASE - R_BASE) * t_shaft

t_dome = np.clip((yt[~shaft] - y_dome_start) / max(1e-6, DOME_H), 0.0, 1.0)
r_target[~shaft] = R_TIP_BASE * np.sqrt(np.maximum(0.0, 1.0 - t_dome ** 2))

# Blend factor: 0 at Y_BLEND_LO -> 1 at Y_BLEND_HI (100% rigid dead-straight above Y_BLEND_HI)
w = smoothstep((yt - Y_BLEND_LO) / (Y_BLEND_HI - Y_BLEND_LO))

# Radial offset from local centroid
dx = xt - cx_v
dz = zt - cz_v
r_old = np.hypot(dx, dz)

# Direction angle (guard tip pole vertices with r_old ~ 0)
safe_r = np.maximum(r_old, 1e-6)
ux = dx / safe_r
uz = dz / safe_r

# Dead-straight target position on vertical axis (0.0, y, Z_AXIS)
x_straight = np.where(r_old > 1e-5, ux * r_target, 0.0)
z_straight = Z_AXIS + np.where(r_old > 1e-5, uz * r_target, 0.0)

# Apply smooth blend into exact dead-straight rigid cylinder
pos[idx_t, 0] = xt * (1.0 - w) + x_straight * w
pos[idx_t, 2] = zt * (1.0 - w) + z_straight * w

# Verify resulting slices numerically
print("Post-straighten tail slices (above rump blend):")
max_cx_err, max_cz_err = 0.0, 0.0
for y0 in np.linspace(Y_BLEND_HI, y_max - 0.06, 12):
    sm = tail_mask & (pos[:, 1] >= y0) & (pos[:, 1] < y0 + 0.06)
    if sm.sum() >= 3:
        sub = pos[sm]
        cx, cz = float(sub[:, 0].mean()), float(sub[:, 2].mean())
        r_vals = np.hypot(sub[:, 0], sub[:, 2] - Z_AXIS)
        max_cx_err = max(max_cx_err, abs(cx))
        max_cz_err = max(max_cz_err, abs(cz - Z_AXIS))
        print(f"  y=[{y0:.2f},{y0+0.06:.2f}] (n={sm.sum():3d}): cx={cx:+.5f} cz={cz:+.5f} r_mean={r_vals.mean():.4f} r_std={r_vals.std():.5f}")
print(f"Max centroid drift above blend: |cx|={max_cx_err:.5f}, |cz-Z_AXIS|={max_cz_err:.5f}")

# Recompute clean smooth vertex normals on tail + rump transition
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
    # Also set pure analytic radial normals on the rigid cylinder above Y_BLEND_HI
    # for mirror-smooth specular shading with zero facet shading noise
    nrm[tail_mask] = new_nrm[tail_mask]
    cyl_mask = tail_mask & (pos[:, 1] >= Y_BLEND_HI) & (pos[:, 1] <= y_dome_start)
    dx_c = pos[cyl_mask, 0]
    dz_c = pos[cyl_mask, 2] - Z_AXIS
    l_c = np.maximum(np.hypot(dx_c, dz_c), 1e-6)
    slope = (R_BASE - R_TIP_BASE) / max(1e-6, y_dome_start - Y_BLEND_HI)
    an = np.stack([dx_c / l_c, np.full_like(dx_c, slope), dz_c / l_c], axis=1)
    an /= np.linalg.norm(an, axis=1, keepdims=True)
    nrm[cyl_mask] = an
    b[off_n:off_n + nrm.nbytes] = nrm.astype(np.float32).tobytes()

# Write updated positions & bounds
b[off_pos:off_pos + pos.nbytes] = pos.astype(np.float32).tobytes()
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

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB | verts={n_verts} tris={len(tris)}")
