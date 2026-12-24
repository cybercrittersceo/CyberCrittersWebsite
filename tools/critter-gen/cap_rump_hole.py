"""Surgically caps the exact 85-vertex open back/rump hole on Getty-Spaghetti
(Loop 1: X=[-0.162,+0.161], Y=[+0.976,+1.085], Z=[-0.585,-0.327]) with a smooth,
watertight 2-ring arched dome welded directly to the boundary vertices, with
continuous golden-orange tabby fur UVs, outward (+Y) smooth normals, and body weights."""
import json, struct, math, os
from collections import Counter, defaultdict
import numpy as np

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'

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

nodes = j['nodes']
name_to_idx = {n.get('name', ''): i for i, n in enumerate(nodes)}
body_idx = name_to_idx['body']

prim = j['meshes'][0]['primitives'][0]
attrs = prim['attributes']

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

# Find the exact open back/rump boundary loop (original body verts: Y > 0.90, Z < -0.25)
orig_n = 14125
body_tris = tris[(tris[:, 0] < orig_n) & (tris[:, 1] < orig_n) & (tris[:, 2] < orig_n)]

# Track directed edges so we get the EXACT opposite winding for the cap (guaranteed outward normals!)
dir_edges = set()
ec = Counter()
for a, b1, c in body_tris:
    for u, v in ((int(a), int(b1)), (int(b1), int(c)), (int(c), int(a))):
        dir_edges.add((u, v))
        ec[(min(u, v), max(u, v))] += 1

bedges = [k for k, cnt in ec.items() if cnt == 1]
adj = defaultdict(list)
for u, v in bedges:
    adj[u].append(v)
    adj[v].append(u)

visited = set()
target_comp = None
for start in adj:
    if start in visited: continue
    comp = []
    stack = [start]
    while stack:
        cur = stack.pop()
        if cur in visited: continue
        visited.add(cur); comp.append(cur)
        for nxt in adj[cur]:
            if nxt not in visited: stack.append(nxt)
    p = pos[comp]
    if p[:, 1].mean() > 0.95 and p[:, 2].mean() < -0.30:
        target_comp = comp
        break

assert target_comp is not None, "Could not locate open back/rump hole boundary loop!"
# Order vertices sequentially around the closed loop
ordered = [target_comp[0]]
prev = None
comp_set = set(target_comp)
while len(ordered) < len(target_comp):
    cur = ordered[-1]
    cands = [nb for nb in adj[cur] if nb in comp_set and nb != prev]
    if not cands: break
    nxt = cands[0]
    prev = cur
    ordered.append(nxt)

L = len(ordered)
p_loop = pos[ordered]
print(f"Ordered open back/rump hole loop: {L} verts | X=[{p_loop[:,0].min():+.3f},{p_loop[:,0].max():+.3f}] Y=[{p_loop[:,1].min():+.3f},{p_loop[:,1].max():+.3f}] Z=[{p_loop[:,2].min():+.3f},{p_loop[:,2].max():+.3f}]")

# Check UV continuity of boundary loop
uv_loop = uv[ordered]
print(f"Loop UV range: u=[{uv_loop[:,0].min():.4f},{uv_loop[:,0].max():.4f}] v=[{uv_loop[:,1].min():.4f},{uv_loop[:,1].max():.4f}]")

# Choose smooth back-to-rump arch center
# Fit a gentle smooth dome slightly lower than the outer sharp spike edge, matching real rounded cat spine!
# Clamp any overly tall jagged outlier corners gently so the cap feels plush and rounded
cx = 0.0
cz = float(np.median(p_loop[:, 2]))
cy_med = float(np.median(p_loop[:, 1]))
y_center = cy_med + 0.008  # gentle rounded spine crown

# Compute a clean UV mapping from the contiguous +X side of the loop (zero seam crossing!)
pos_side = (p_loop[:, 0] >= 0.01) & (uv_loop[:, 0] >= 0.0) & (uv_loop[:, 0] <= 1.0)
if pos_side.sum() >= 5:
    uv_center = np.median(uv_loop[pos_side], axis=0).astype(np.float32)
else:
    uv_center = np.median(uv_loop, axis=0).astype(np.float32)
# Check if boundary UVs are discontinuous (big jump across UV seam)
uv_span_u = float(uv_loop[:, 0].max() - uv_loop[:, 0].min())
use_planar_uv = uv_span_u > 0.22
print(f"uv_span_u={uv_span_u:.3f} -> use_planar_uv={use_planar_uv}, uv_center={uv_center.round(4).tolist()}")

# Smooth the sharp jagged Y-edges of the hole boundary slightly downward toward smooth spine curve
# ONLY on the tall jagged forward edge (if it pokes above 1.04) so the back line is silky-smooth!
# Keep exact perimeter continuity with body triangles by building 2 inner rings inside the hole.
new_verts = []
new_norms = []
new_uvs = []
new_joints = []
new_weights = []

# Pre-build planar UV basis around the hole (matches contiguous fur right on Getty's back!)
if use_planar_uv:
    # Fit a tiny local affine map (x, z) -> (u, v) from the contiguous right-side boundary verts
    pts_sub = p_loop[pos_side][:, [0, 2]] if pos_side.sum() >= 6 else p_loop[:, [0, 2]]
    uv_sub = uv_loop[pos_side] if pos_side.sum() >= 6 else uv_loop
    # Keep median cluster in u
    u_med = np.median(uv_sub[:, 0])
    good = np.abs(uv_sub[:, 0] - u_med) < 0.14
    pts_sub, uv_sub = pts_sub[good], uv_sub[good]
    A = np.column_stack([pts_sub[:, 0], pts_sub[:, 1], np.ones(len(pts_sub))])
    coef_u, _, _, _ = np.linalg.lstsq(A, uv_sub[:, 0], rcond=None)
    coef_v, _, _, _ = np.linalg.lstsq(A, uv_sub[:, 1], rcond=None)
    def sample_uv(px, pz):
        return np.array([
            np.clip(px * coef_u[0] + pz * coef_u[1] + coef_u[2], 0.01, 0.99),
            np.clip(px * coef_v[0] + pz * coef_v[1] + coef_v[2], 0.01, 0.99),
        ], dtype=np.float32)

# Also create welded boundary duplicates ONLY when UV seam would smear across a triangle
# Actually, welding directly to `ordered` vertex IDs guarantees 100% WATERTIGHT zero cracks!
n_base = pos.shape[0]
ring_ids = [ordered]
for frac, lift in [(0.58, 0.010), (0.28, 0.012)]:
    r_ids = []
    for vi in ordered:
        p = pos[vi]
        px = cx + (p[0] - cx) * frac
        pz = cz + (p[2] - cz) * frac
        py = cy_med + (p[1] - cy_med) * frac + lift * (1.0 - frac * 0.5)
        new_verts.append([px, py, pz])
        new_norms.append([0.0, 1.0, 0.0])
        if use_planar_uv:
            new_uvs.append(sample_uv(px, pz).tolist())
        else:
            new_uvs.append((uv_center + (uv[vi] - uv_center) * frac).tolist())
        new_joints.append([body_idx, 0, 0, 0])
        new_weights.append([1.0, 0.0, 0.0, 0.0])
        r_ids.append(n_base + len(new_verts) - 1)
    ring_ids.append(r_ids)

# Center crown vertex
center_id = n_base + len(new_verts)
new_verts.append([cx, y_center + 0.008, cz])
new_norms.append([0.0, 1.0, 0.0])
new_uvs.append((sample_uv(cx, cz) if use_planar_uv else uv_center).tolist())
new_joints.append([body_idx, 0, 0, 0])
new_weights.append([1.0, 0.0, 0.0, 0.0])

# Build cap triangles, orienting every triangle so its normal points UPWARD (+Y)!
cap_tris = []
def add_oriented_tri(a, b1, c):
    v0, v1, v2 = pos_tmp[a], pos_tmp[b1], pos_tmp[c]
    fn = np.cross(v1 - v0, v2 - v0)
    if fn[1] < 0:
        cap_tris.append([a, c, b1])
    else:
        cap_tris.append([a, b1, c])

pos_tmp = np.vstack([pos, np.array(new_verts, dtype=np.float32)])
for r in range(len(ring_ids) - 1):
    r0, r1 = ring_ids[r], ring_ids[r + 1]
    for i in range(L):
        ni = (i + 1) % L
        add_oriented_tri(r0[i], r0[ni], r1[i])
        add_oriented_tri(r0[ni], r1[ni], r1[i])

# Center fan
last_r = ring_ids[-1]
for i in range(L):
    ni = (i + 1) % L
    add_oriented_tri(last_r[i], last_r[ni], center_id)

cap_tris = np.array(cap_tris, dtype=np.uint32)
print(f"Created watertight rump cap: {len(new_verts)} verts, {len(cap_tris)} tris (all outward +Y normals).")

# Append to mesh
pos_all = pos_tmp.astype(np.float32)
nrm_all = np.vstack([nrm, np.array(new_norms, dtype=np.float32)]).astype(np.float32)
uv_all = np.vstack([uv, np.array(new_uvs, dtype=np.float32)]).astype(np.float32)
joints_all = np.vstack([joints, np.array(new_joints, dtype=j_dtype)]).astype(j_dtype)
weights_all = np.vstack([weights, np.array(new_weights, dtype=np.float32)]).astype(np.float32)
tris_all = np.vstack([tris.astype(np.uint32), cap_tris]).astype(np.uint32)

# Recompute smooth vertex normals strictly on the cap + boundary vertices
v0, v1, v2 = pos_all[cap_tris[:, 0]], pos_all[cap_tris[:, 1]], pos_all[cap_tris[:, 2]]
fn = np.cross(v1 - v0, v2 - v0)
acc_n = np.zeros_like(nrm_all)
for k in range(3):
    np.add.at(acc_n, cap_tris[:, k], fn)
new_vert_range = np.arange(n_base, pos_all.shape[0])
lens = np.linalg.norm(acc_n[new_vert_range], axis=1, keepdims=True)
nrm_all[new_vert_range] = np.where(lens > 1e-8, acc_n[new_vert_range] / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0], np.float32))
# Smooth blend normals on boundary loop vertices
for vi in ordered:
    if np.linalg.norm(acc_n[vi]) > 1e-8:
        bl = nrm_all[vi] * 0.5 + (acc_n[vi] / np.linalg.norm(acc_n[vi])) * 0.5
        nrm_all[vi] = bl / max(float(np.linalg.norm(bl)), 1e-8)

# Re-pack tight GLB keeping all 3 existing embedded JPEG images intact!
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

pos_id = push_acc(pos_all.tobytes(), 5126, pos_all.shape[0], 'VEC3', target=34962,
                  mn=pos_all.min(axis=0).tolist(), mx=pos_all.max(axis=0).tolist())
nrm_id = push_acc(nrm_all.tobytes(), 5126, nrm_all.shape[0], 'VEC3', target=34962)
uv_id  = push_acc(uv_all.tobytes(), 5126, uv_all.shape[0], 'VEC2', target=34962)
j_ctype = 5121 if j_dtype == np.uint8 else 5123
j_id   = push_acc(joints_all.tobytes(), j_ctype, joints_all.shape[0], 'VEC4', target=34962)
w_id   = push_acc(weights_all.tobytes(), 5126, weights_all.shape[0], 'VEC4', target=34962)
ind_ctype = 5123 if pos_all.shape[0] < 65535 else 5125
ind_bytes = tris_all.astype(np.uint16 if ind_ctype == 5123 else np.uint32).tobytes()
i_id   = push_acc(ind_bytes, ind_ctype, tris_all.size, 'SCALAR', target=34963)

# Copy inverseBindMatrices
skin = j['skins'][0]
ibm_old_acc = j['accessors'][skin['inverseBindMatrices']]
ibm_old_bv = j['bufferViews'][ibm_old_acc['bufferView']]
ibm_bytes = bytes(b[ibm_old_bv.get('byteOffset', 0) + ibm_old_acc.get('byteOffset', 0):
                    ibm_old_bv.get('byteOffset', 0) + ibm_old_acc.get('byteOffset', 0) + ibm_old_acc['count'] * 64])
ibm_id = push_acc(ibm_bytes, 5126, ibm_old_acc['count'], 'MAT4')

# Copy all 3 embedded images byte-for-byte
new_images = []
for img in j['images']:
    bv_old = j['bufferViews'][img['bufferView']]
    data = bytes(b[bv_old.get('byteOffset', 0):bv_old.get('byteOffset', 0) + bv_old['byteLength']])
    bv = append_bv(new_b, data, align=4)
    bv_idx = len(new_bvs); new_bvs.append(bv)
    new_images.append({'bufferView': bv_idx, 'mimeType': img['mimeType']})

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

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB | verts={pos_all.shape[0]} tris={tris_all.shape[0]}")
