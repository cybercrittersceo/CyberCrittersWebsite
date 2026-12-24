"""Single clean root-cause normalization of Getty-Spaghetti's back -> rump -> tail root:
1. Removes the bumpy +11% tail-base bulge and blends the lower tail rings into a
   smooth, normal, natural cat-tail taper emerging cleanly from her rump.
2. Applies 20-pass non-shrinking Taubin smoothing across ring0 + ring1 + ring2
   simultaneously with continuous area-weighted smooth normals across ring0..ring3.
3. Color-matches & softly feathers the dorsal UV tile border against her exact
   sampled mid-back fur RGB so zero seam, tint step, or stripe cutoff shows."""
import json, struct, io, math, os
from collections import defaultdict
import numpy as np
from PIL import Image

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'
TAIL_START = 14125
CAP_START = 15517
PU0, PU1 = 0.645, 0.975
PV0, PV1 = 0.015, 0.110

def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

def append_bv(b, data, target=None, align=4):
    while len(b) % align != 0:
        b += b'\x00'
    off = len(b)
    b += data
    bv = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
    if target is not None:
        bv['target'] = target
    return bv

with open(GLB_PATH, 'rb') as f:
    magic, ver, length = struct.unpack('<4sII', f.read(12))
    jlen, jtype = struct.unpack('<II', f.read(8))
    j = json.loads(f.read(jlen))
    blen, btype = struct.unpack('<II', f.read(8))
    b = bytearray(f.read(blen))

prim = j['meshes'][0]['primitives'][0]
attrs = prim['attributes']
n_verts = j['accessors'][attrs['POSITION']]['count']

def read_attr(name, dtype, cols):
    acc = j['accessors'][attrs[name]]
    bv = j['bufferViews'][acc['bufferView']]
    off = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    return np.frombuffer(b, dtype=dtype, count=acc['count'] * cols, offset=off).reshape(acc['count'], cols).copy(), acc

pos, _ = read_attr('POSITION', np.float32, 3)
nrm, _ = read_attr('NORMAL', np.float32, 3)
uv, _ = read_attr('TEXCOORD_0', np.float32, 2)
j_acc = j['accessors'][attrs['JOINTS_0']]
j_dtype = np.uint8 if j_acc['componentType'] == 5121 else np.uint16
joints, _ = read_attr('JOINTS_0', j_dtype, 4)
weights, _ = read_attr('WEIGHTS_0', np.float32, 4)

ind_acc = j['accessors'][prim['indices']]
ind_bv = j['bufferViews'][ind_acc['bufferView']]
i_dtype = np.uint16 if ind_acc['componentType'] == 5123 else np.uint32
tris = np.frombuffer(b, dtype=i_dtype, count=ind_acc['count'], offset=ind_bv.get('byteOffset', 0) + ind_acc.get('byteOffset', 0)).reshape(-1, 3).copy()

# 1. Remove the +11% radial bulge on lower tail rings -> smooth normal organic taper!
n_rings, n_col = 48, 29
# Measure ring centroids and current radii
tail_c = np.zeros((n_rings, 3), dtype=np.float32)
tail_r = np.zeros(n_rings, dtype=np.float32)
for r_idx in range(n_rings):
    s_i = TAIL_START + r_idx * n_col
    pts = pos[s_i:s_i + n_col]
    tail_c[r_idx] = pts.mean(axis=0)
    tail_r[r_idx] = np.mean(np.linalg.norm(pts - tail_c[r_idx], axis=1))

# Desired smooth, bump-free normal cat tail radius profile (no puff/bulge at base!)
for r_idx in range(14):
    t = r_idx / 47.0
    # Smooth gentle natural taper: 0.088 buried inside rump -> 0.075 at shaft -> joins upper tail seamlessly
    target_r = 0.088 - 0.014 * smoothstep(t / 0.28)
    s_i = TAIL_START + r_idx * n_col
    c = tail_c[r_idx]
    cur_r = max(float(tail_r[r_idx]), 1e-5)
    scale = (target_r / cur_r)
    # Blend smoothly into untouched upper rings around r_idx 10..13
    blend = 1.0 - smoothstep((r_idx - 9) / 4.5)
    fac = 1.0 + (scale - 1.0) * blend
    pos[s_i:s_i + n_col] = c + (pos[s_i:s_i + n_col] - c) * fac

# 2. Smooth the ENTIRE unified back/rump/cap region (ring0 + ring1 + ring2) with zero dents/bumps
is_bc = ~(((tris[:, 0] >= TAIL_START) & (tris[:, 0] < CAP_START)) |
          ((tris[:, 1] >= TAIL_START) & (tris[:, 1] < CAP_START)) |
          ((tris[:, 2] >= TAIL_START) & (tris[:, 2] < CAP_START)))
bc_tris = tris[is_bc]
adj = defaultdict(set)
for a, b1, c in bc_tris:
    a, b1, c = int(a), int(b1), int(c)
    adj[a].update([b1, c]); adj[b1].update([a, c]); adj[c].update([a, b1])

ring0 = set(range(CAP_START, n_verts))
ring1 = {nb for vi in ring0 for nb in adj[vi] if nb < CAP_START}
ring2 = {nb for vi in ring1 for nb in adj[vi] if nb < CAP_START and nb not in ring1}
ring3 = {nb for vi in ring2 for nb in adj[vi] if nb < CAP_START and nb not in ring1 and nb not in ring2}
active = ring0 | ring1 | ring2
norm_zone = ring0 | ring1 | ring2 | ring3
print(f"Unified back/rump zone: ring0={len(ring0)}, ring1={len(ring1)}, ring2={len(ring2)}, ring3={len(ring3)}")

# 20 passes of gentle non-shrinking Taubin smoothing (lambda=+0.42, mu=-0.44)
for _ in range(20):
    for fac in (0.42, -0.44):
        p_next = pos.copy()
        for vi in active:
            nbs = list(adj[vi])
            if not nbs:
                continue
            avg = pos[nbs].mean(axis=0)
            w = 1.0 if vi in ring0 else (0.72 if vi in ring1 else 0.35)
            p_next[vi] = pos[vi] + (fac * w) * (avg - pos[vi])
        pos = p_next

# 3. Recompute continuous area-weighted smooth normals across BOTH back/rump AND lower tail
v0, v1, v2 = pos[bc_tris[:, 0]], pos[bc_tris[:, 1]], pos[bc_tris[:, 2]]
fn = np.cross(v1 - v0, v2 - v0)
acc = np.zeros_like(nrm)
for k in range(3):
    np.add.at(acc, bc_tris[:, k], fn)
for vi in norm_zone:
    ln = float(np.linalg.norm(acc[vi]))
    if ln > 1e-8:
        cand = acc[vi] / ln
        if vi in ring0 and cand[1] < 0.0:
            cand = -cand
        if vi in ring0 | ring1 | ring2:
            nrm[vi] = cand
        else:
            bl = nrm[vi] * 0.30 + cand * 0.70
            nrm[vi] = bl / max(float(np.linalg.norm(bl)), 1e-8)

# Recompute smooth normals on the tail mesh too so the base taper shines smoothly
is_tail_tri = ((tris[:, 0] >= TAIL_START) & (tris[:, 0] < CAP_START) &
               (tris[:, 1] >= TAIL_START) & (tris[:, 1] < CAP_START) &
               (tris[:, 2] >= TAIL_START) & (tris[:, 2] < CAP_START))
t_tris = tris[is_tail_tri]
tv0, tv1, tv2 = pos[t_tris[:, 0]], pos[t_tris[:, 1]], pos[t_tris[:, 2]]
tfn = np.cross(tv1 - tv0, tv2 - tv0)
tacc = np.zeros_like(nrm)
for k in range(3):
    np.add.at(tacc, t_tris[:, k], tfn)
for vi in range(TAIL_START, CAP_START):
    ln = float(np.linalg.norm(tacc[vi]))
    if ln > 1e-8:
        nrm[vi] = tacc[vi] / ln

# 4. Feather & exact-color-match the dorsal UV tile so zero border step shows!
imgs_raw = []
for ii in range(3):
    bv = j['bufferViews'][j['images'][ii]['bufferView']]
    data = bytes(b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
    imgs_raw.append(np.asarray(Image.open(io.BytesIO(data)).convert('RGB')).copy())

base_arr, em_arr, nrm_arr = imgs_raw
H, W, _ = base_arr.shape

# Sample exact surrounding RGB coat color right on ring1/ring2 vertices!
sample_cols = []
for vi in ring1 | ring2:
    u_v, v_v = float(uv[vi, 0]), float(uv[vi, 1])
    if 0.0 <= u_v <= 1.0 and 0.0 <= v_v <= 1.0:
        px = min(W - 1, max(0, int(round(u_v * W))))
        py = min(H - 1, max(0, int(round(v_v * H))))
        c = base_arr[py, px].astype(np.float32)
        if c[0] > 140 and c[1] > 80:
            sample_cols.append(c)
c_match = np.median(sample_cols, axis=0) if sample_cols else np.array([239.0, 156.0, 16.0], np.float32)
c_stripe = c_match * np.array([0.74, 0.56, 0.42], dtype=np.float32)  # soft warm tabby tone, no harsh edge!
print(f"Exact matched surrounding fur RGB: {c_match.round(1).tolist()}")

px0, px1 = max(0, int(round(PU0 * W)) - 8), min(W, int(round(PU1 * W)) + 8)
py0, py1 = max(0, int(round(PV0 * H)) - 8), min(H, int(round(PV1 * H)) + 8)
uu = np.linspace(0.0, 1.0, px1 - px0)[None, :]
vv = np.linspace(0.0, 1.0, py1 - py0)[:, None]

# Edge feather: 1.0 in interior, smoothly 0.0 at tile perimeter so border matches c_match EXACTLY
edge_u = smoothstep(np.minimum(uu, 1.0 - uu) / 0.22)
edge_v = smoothstep(np.minimum(vv, 1.0 - vv) / 0.22)
interior = edge_u * edge_v

fur1 = np.sin(uu * math.tau * 56.0 + 0.8 * np.sin(vv * 16.0))
fur2 = np.sin(uu * math.tau * 112.0 + vv * 22.0)
fur = 0.55 * fur1 + 0.45 * fur2

d_spine = np.abs(uu - 0.5)
spine_stripe = np.exp(-(d_spine / 0.11) ** 2) * 0.42 * interior
mackerel_phase = (vv * 2.2 + 0.45 * (d_spine ** 1.3)) * math.tau
mackerel = smoothstep(np.clip((np.sin(mackerel_phase) - 0.30) / 0.60, 0.0, 1.0)) * 0.28 * interior

stripe_amt = np.clip(np.maximum(spine_stripe, mackerel), 0.0, 0.48)
col = c_match[None, None, :] * (1.0 - stripe_amt[..., None]) + c_stripe[None, None, :] * stripe_amt[..., None]
col = np.clip(col + fur[..., None] * (6.5 * interior[..., None]), 0, 255).astype(np.uint8)
base_arr[py0:py1, px0:px1] = col

# Subtle feathered amber-gold spine trace (gentle, fades cleanly into surrounding fur)
em = np.zeros((py1 - py0, px1 - px0, 3), dtype=np.float32)
amber_glow = np.array([255.0, 192.0, 74.0], dtype=np.float32)
pcb_main = np.exp(-(d_spine / 0.011) ** 2) * 0.62 * smoothstep(np.minimum(vv, 1.0 - vv) / 0.15)
em += pcb_main[..., None] * amber_glow[None, None, :]
em_arr[py0:py1, px0:px1] = np.clip(em, 0, 255).astype(np.uint8)

# Gentle feathered normal relief (flat neutral normal at border so zero lighting seam!)
du = np.gradient(fur, axis=1) * 1.1 * interior
dv = np.gradient(fur, axis=0) * 0.35 * interior
nx = np.clip(-du * 0.14 + 0.5, 0.0, 1.0)
ny = np.clip(-dv * 0.14 + 0.5, 0.0, 1.0)
nz = np.sqrt(np.maximum(0.0, 1.0 - ((nx - 0.5) * 2) ** 2 - ((ny - 0.5) * 2) ** 2)) * 0.5 + 0.5
nrm_arr[py0:py1, px0:px1] = np.clip(np.stack([nx, ny, nz], axis=2) * 255.0, 0, 255).astype(np.uint8)

# Re-pack tight GLB cleanly
new_b = bytearray()
new_bvs, new_accs = [], []

def push_acc(arr_bytes, ctype, count, atype, target=None, mn=None, mx=None):
    bv = append_bv(new_b, arr_bytes, target=target, align=4)
    bv_idx = len(new_bvs); new_bvs.append(bv)
    acc = {'bufferView': bv_idx, 'componentType': ctype, 'count': int(count), 'type': atype}
    if mn is not None: acc['min'] = mn
    if mx is not None: acc['max'] = mx
    acc_idx = len(new_accs); new_accs.append(acc)
    return acc_idx

pos_id = push_acc(pos.tobytes(), 5126, pos.shape[0], 'VEC3', target=34962,
                  mn=pos.min(axis=0).tolist(), mx=pos.max(axis=0).tolist())
nrm_id = push_acc(nrm.tobytes(), 5126, nrm.shape[0], 'VEC3', target=34962)
uv_id  = push_acc(uv.tobytes(), 5126, uv.shape[0], 'VEC2', target=34962)
j_ctype = 5121 if j_dtype == np.uint8 else 5123
j_id   = push_acc(joints.tobytes(), j_ctype, joints.shape[0], 'VEC4', target=34962)
w_id   = push_acc(weights.tobytes(), 5126, weights.shape[0], 'VEC4', target=34962)
ind_ctype = 5123 if pos.shape[0] < 65535 else 5125
i_id   = push_acc(tris.astype(np.uint16 if ind_ctype == 5123 else np.uint32).tobytes(), ind_ctype, tris.size, 'SCALAR', target=34963)

skin = j['skins'][0]
ibm_old_acc = j['accessors'][skin['inverseBindMatrices']]
ibm_old_bv = j['bufferViews'][ibm_old_acc['bufferView']]
ibm_bytes = bytes(b[ibm_old_bv.get('byteOffset', 0) + ibm_old_acc.get('byteOffset', 0):
                    ibm_old_bv.get('byteOffset', 0) + ibm_old_acc.get('byteOffset', 0) + ibm_old_acc['count'] * 64])
ibm_id = push_acc(ibm_bytes, 5126, ibm_old_acc['count'], 'MAT4')

new_images = []
for arr, qual in [(base_arr, 90), (em_arr, 88), (nrm_arr, 86)]:
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format='JPEG', quality=qual, optimize=True)
    bv = append_bv(new_b, buf.getvalue(), align=4)
    bv_idx = len(new_bvs); new_bvs.append(bv)
    new_images.append({'bufferView': bv_idx, 'mimeType': 'image/jpeg'})

j['bufferViews'] = new_bvs
j['accessors'] = new_accs
j['images'] = new_images
j['skins'][0]['inverseBindMatrices'] = ibm_id
prim['attributes'] = {'POSITION': pos_id, 'NORMAL': nrm_id, 'TEXCOORD_0': uv_id, 'JOINTS_0': j_id, 'WEIGHTS_0': w_id}
prim['indices'] = i_id
j['buffers'][0]['byteLength'] = len(new_b)

json_bytes = json.dumps(j, separators=(',', ':')).encode('utf-8')
while len(json_bytes) % 4 != 0: json_bytes += b' '
while len(new_b) % 4 != 0: new_b += b'\x00'
total_len = 12 + 8 + len(json_bytes) + 8 + len(new_b)
with open(GLB_PATH, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total_len))
    f.write(struct.pack('<II', len(json_bytes), 0x4E4F534A))
    f.write(json_bytes)
    f.write(struct.pack('<II', len(new_b), 0x004E4942))
    f.write(new_b)

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB | verts={n_verts} tris={len(tris)}")
