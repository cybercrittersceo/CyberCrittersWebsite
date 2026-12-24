"""Replaces Getty-Spaghetti's skinny candy-cane dowel tail with a thick, plush,
seamlessly filled, realistically CURVED happy cat tail (graceful S-curve /
question-mark curl at the upper third) with clean perpendicular horizontal
golden-orange & amber-brown tabby rings, directional fur normal relief, and
subtle amber-gold/cyan glowing cyber ring accents.

Keeps Getty's head, shorter ears, body, legs, UVs, and all other critters intact."""
import json, struct, io, math, os
import numpy as np
from PIL import Image

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'

# Dedicated unused UV rectangle (confirmed 0 verts in 8x8 occupancy check!)
U0, U1 = 0.025, 0.355
V0, V1 = 0.015, 0.110

def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)

def build_curvy_tail_mesh(n_rings=48, n_seg=28):
    """Build a lush, thick, filled, S-curved happy cat tail spine in YZ plane."""
    # Spine cubic/multi-point Bezier curve:
    # Starts deeply buried inside rump -> emerges seamlessly -> graceful S-curve -> question-mark curl tip
    ctrl = np.array([
        [0.0, 0.855, -0.370],  # P0: buried deeply inside rump (zero gap/ledge!)
        [0.0, 0.960, -0.530],  # P1: emerges plush & full from rear-top of rump
        [0.0, 1.150, -0.680],  # P2: graceful backward sweep at lower third
        [0.0, 1.410, -0.625],  # P3: rises gracefully forward-upright through mid
        [0.0, 1.660, -0.515],  # P4: subtle forward S-curve toward upper third
        [0.0, 1.825, -0.640],  # P5: charming question-mark curl backward at tip
    ], dtype=np.float64)

    # Evaluate smooth Bernstein curve of degree 5
    def bezier5(t):
        n = 5
        out = np.zeros(3, dtype=np.float64)
        for i in range(n + 1):
            c = math.comb(n, i) * ((1.0 - t) ** (n - i)) * (t ** i)
            out += c * ctrl[i]
        return out

    def bezier5_d(t):
        n = 5
        out = np.zeros(3, dtype=np.float64)
        for i in range(n):
            c = n * math.comb(n - 1, i) * ((1.0 - t) ** (n - 1 - i)) * (t ** i)
            out += c * (ctrl[i + 1] - ctrl[i])
        return out

    ts = np.linspace(0.0, 1.0, n_rings)
    centers = np.array([bezier5(t) for t in ts], dtype=np.float32)
    tangents = np.array([bezier5_d(t) for t in ts], dtype=np.float32)
    tangents /= np.maximum(np.linalg.norm(tangents, axis=1, keepdims=True), 1e-8)

    # Plush, thick, organic radius profile along the tail
    radii = np.empty(n_rings, dtype=np.float32)
    for i, t in enumerate(ts):
        if t < 0.14:
            # Thick flared plush base buried smoothly into rump
            s = smoothstep(t / 0.14)
            radii[i] = 0.132 + (0.094 - 0.132) * s
        elif t < 0.87:
            # Full, lush, gently tapering tail shaft with subtle plush fullness near tip
            s = (t - 0.14) / (0.87 - 0.14)
            radii[i] = 0.094 - 0.020 * s + 0.008 * math.sin(s * math.pi)
        else:
            # Smooth rounded fluffy dome tip
            s = np.clip((t - 0.87) / (1.0 - 0.87), 0.0, 1.0)
            radii[i] = 0.074 * math.sqrt(max(0.0, 1.0 - s * s))

    # Keep the very tip vertex cleanly closed (tiny non-zero pole radius avoids degenerate normals)
    radii[-1] = 0.002

    # Build orthonormal frame along the YZ-plane spine:
    # right = (+1, 0, 0), normal_yz = right x tangent
    right = np.array([1.0, 0.0, 0.0], dtype=np.float32)

    verts, norms, uvs, ring_t = [], [], [], []
    # Duplicate seam column (n_seg + 1) so UV wraps cleanly with zero seam stretch!
    n_col = n_seg + 1
    for i in range(n_rings):
        c = centers[i]
        T = tangents[i]
        N = np.cross(right, T)
        N /= max(float(np.linalg.norm(N)), 1e-8)
        r = float(radii[i])
        t = float(ts[i])
        # Slight horizontal plush ovalness (slightly fuller side-to-side near base)
        oval_x = 1.0 + 0.12 * max(0.0, 1.0 - t / 0.28)
        for j in range(n_col):
            u_frac = j / float(n_seg)
            ang = u_frac * math.tau
            dir_v = right * (math.cos(ang) * oval_x) + N * math.sin(ang)
            p = c + dir_v * r
            n_dir = right * math.cos(ang) + N * math.sin(ang)
            if i == n_rings - 1:
                n_dir = T  # tip pole normal points along spine tangent
            n_dir /= max(float(np.linalg.norm(n_dir)), 1e-8)
            verts.append(p)
            norms.append(n_dir)
            # Map u cleanly around circumference, v cleanly along base -> tip
            uv_u = U0 + (U1 - U0) * u_frac
            uv_v = V0 + (V1 - V0) * t
            uvs.append([uv_u, uv_v])
            ring_t.append(t)

    tris = []
    for i in range(n_rings - 1):
        for j in range(n_seg):
            a = i * n_col + j
            b = a + 1
            c_idx = (i + 1) * n_col + j
            d = c_idx + 1
            # Outward winding
            tris.append([a, c_idx, b])
            tris.append([b, c_idx, d])

    return (
        np.array(verts, dtype=np.float32),
        np.array(norms, dtype=np.float32),
        np.array(uvs, dtype=np.float32),
        np.array(tris, dtype=np.uint32),
        np.array(ring_t, dtype=np.float32),
    )

def paint_tail_atlas_tile(base_arr, em_arr, nrm_arr):
    """Paint crisp horizontal tabby tail rings, subtle directional fur micro-relief,
    and tasteful amber-gold/cyan cyber ring accents onto the reserved UV tile."""
    H, W, _ = base_arr.shape
    x0, x1 = int(round(U0 * W)), int(round(U1 * W))
    y0, y1 = int(round(V0 * H)), int(round(V1 * H))
    tw, th = x1 - x0, y1 - y0
    # Margin pad of 6px around tile to prevent bilinear bleed
    px0, px1 = max(0, x0 - 6), min(W, x1 + 6)
    py0, py1 = max(0, y0 - 6), min(H, y1 + 6)

    uu = np.linspace(0.0, 1.0, px1 - px0)[None, :]  # circumference
    vv = np.linspace(0.0, 1.0, py1 - py0)[:, None]  # base (0) -> tip (1)

    # Golden orange-yellow base coat matching Getty's exact sampled RGB [239, 156, 16]
    c_base = np.array([239.0, 156.0, 16.0], dtype=np.float32)
    c_gold = np.array([248.0, 184.0, 44.0], dtype=np.float32)
    c_stripe = np.array([152.0, 56.0, 8.0], dtype=np.float32)
    c_tip = np.array([138.0, 48.0, 6.0], dtype=np.float32)

    # Fine vertical fur micro-strands (seamless around u circumference!)
    strand1 = np.sin(uu * math.tau * 68.0 + 0.6 * np.sin(vv * 30.0))
    strand2 = np.sin(uu * math.tau * 136.0 + vv * 18.0)
    fur = 0.55 * strand1 + 0.45 * strand2

    # Crisp natural horizontal tabby rings wrapping cleanly perpendicular to the shaft
    # Slight organic wiggle so rings feel like real tabby fur, NOT painted stripes
    ring_phase = vv * 7.2 * math.tau + 0.14 * np.sin(uu * math.tau * 2.0 + vv * 4.0)
    ring_wave = np.clip((np.sin(ring_phase) - 0.18) / 0.55, 0.0, 1.0)
    ring_mask = smoothstep(ring_wave) * (0.85 + 0.15 * (0.5 + 0.5 * fur))
    # Darker fluffy tip cap (authentic orange tabby cat tail!)
    tip_mask = smoothstep((vv - 0.80) / 0.14)
    # Soft warm-gold belly/underside lift
    under_mask = 0.25 * (0.5 - 0.5 * np.cos(uu * math.tau))

    col = c_base[None, None, :] * (1.0 - under_mask[..., None]) + c_gold[None, None, :] * under_mask[..., None]
    col = col * (1.0 - 0.78 * ring_mask[..., None]) + c_stripe[None, None, :] * (0.78 * ring_mask[..., None])
    col = col * (1.0 - 0.68 * tip_mask[..., None]) + c_tip[None, None, :] * (0.68 * tip_mask[..., None])
    # Subtle fur strand tonal variation
    col = np.clip(col + fur[..., None] * 11.0, 0, 255).astype(np.uint8)
    base_arr[py0:py1, px0:px1] = col

    # Tasteful emissive cyber accents:
    # 1. Soft glowing amber-gold ring near base & upper third
    # 2. Crisp thin cyan cyber ring near tip
    # 3. Delicate hairline amber trace running cleanly down each side (u=0.25, u=0.75)
    em = np.zeros((py1 - py0, px1 - px0, 3), dtype=np.float32)
    amber_glow = np.array([255.0, 178.0, 52.0], dtype=np.float32)
    cyan_glow = np.array([40.0, 238.0, 255.0], dtype=np.float32)

    r_amber1 = np.exp(-((vv - 0.26) / 0.014) ** 2) * 0.70
    r_amber2 = np.exp(-((vv - 0.58) / 0.014) ** 2) * 0.78
    r_cyan = np.exp(-((vv - 0.82) / 0.013) ** 2) * 0.92
    # Hairline flank traces
    d_side = np.minimum(np.abs(uu - 0.25), np.abs(uu - 0.75))
    trace = np.exp(-(d_side / 0.008) ** 2) * smoothstep((vv - 0.14) / 0.08) * (1.0 - smoothstep((vv - 0.80) / 0.04)) * 0.55

    em += (r_amber1 + r_amber2 + trace)[..., None] * amber_glow[None, None, :]
    em += r_cyan[..., None] * cyan_glow[None, None, :]
    em_arr[py0:py1, px0:px1] = np.clip(em, 0, 255).astype(np.uint8)

    # Normal map: crisp subtle vertical directional fur relief
    du = np.gradient(fur, axis=1) * 1.4
    dv = np.gradient(fur, axis=0) * 0.5
    nx = np.clip(-du * 0.18 + 0.5, 0.0, 1.0)
    ny = np.clip(-dv * 0.18 + 0.5, 0.0, 1.0)
    nz = np.sqrt(np.maximum(0.0, 1.0 - ((nx - 0.5) * 2) ** 2 - ((ny - 0.5) * 2) ** 2)) * 0.5 + 0.5
    nrm_tile = np.stack([nx, ny, nz], axis=2)
    nrm_arr[py0:py1, px0:px1] = np.clip(nrm_tile * 255.0, 0, 255).astype(np.uint8)

    return base_arr, em_arr, nrm_arr

def append_buffer_view(b, data_bytes, target=None, align=4):
    while len(b) % align != 0:
        b += b'\x00'
    offset = len(b)
    b += data_bytes
    bv = {'buffer': 0, 'byteOffset': offset, 'byteLength': len(data_bytes)}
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
tail_idx = name_to_idx['tail']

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

# 1. Remove ONLY the old skinny dowel tail triangles (y > 1.00, z < -0.35, |x| < 0.14)
old_dowel = (pos[:, 1] > 1.00) & (pos[:, 2] < -0.35) & (np.abs(pos[:, 0]) < 0.14)
drop_tri = old_dowel[tris[:, 0]] | old_dowel[tris[:, 1]] | old_dowel[tris[:, 2]]
kept_tris = tris[~drop_tri].astype(np.uint32)
print(f"Removed {int(drop_tri.sum())} old skinny dowel triangles; kept {len(kept_tris)} body/head/ear/leg triangles.")

# 2. Generate brand-new plush curvy cat tail mesh
tv, tn, tuv, tt, trt = build_curvy_tail_mesh(n_rings=48, n_seg=28)
n_orig = pos.shape[0]
print(f"Added plush curvy tail mesh: {tv.shape[0]} verts, {tt.shape[0]} tris.")

# Bone weights for new tail: blend smoothly from body (deep in rump) -> tail bone (1.0 on visible tail)
tj = np.zeros((tv.shape[0], 4), dtype=j_dtype)
tw = np.zeros((tv.shape[0], 4), dtype=np.float32)
for i in range(tv.shape[0]):
    t = float(trt[i])
    w_tail = float(smoothstep((t - 0.04) / 0.18))
    tj[i] = [tail_idx, body_idx, 0, 0]
    tw[i] = [w_tail, 1.0 - w_tail, 0.0, 0.0]

# Combine original mesh + new plush curvy tail inside the single GettySpaghetti primitive
pos_all = np.vstack([pos, tv]).astype(np.float32)
nrm_all = np.vstack([nrm, tn]).astype(np.float32)
uv_all = np.vstack([uv, tuv]).astype(np.float32)
joints_all = np.vstack([joints, tj]).astype(j_dtype)
weights_all = np.vstack([weights, tw]).astype(np.float32)
tris_all = np.vstack([kept_tris, tt + n_orig]).astype(np.uint32)

# Use uint16 indices if fits, else uint32
if pos_all.shape[0] < 65535:
    ind_bytes = tris_all.astype(np.uint16).tobytes()
    ind_ctype = 5123
else:
    ind_bytes = tris_all.astype(np.uint32).tobytes()
    ind_ctype = 5125

# 3. Paint horizontal tabby rings, fur normal relief & subtle cyber accents onto reserved tile
imgs_raw = []
for ii in range(3):
    bv = j['bufferViews'][j['images'][ii]['bufferView']]
    data = bytes(b[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
    imgs_raw.append(np.asarray(Image.open(io.BytesIO(data)).convert('RGB')).copy())

b_arr, e_arr, n_arr = paint_tail_atlas_tile(imgs_raw[0], imgs_raw[1], imgs_raw[2])

# Re-pack cleanly into a fresh tight GLB binary buffer (preserves zero stale junk!)
new_b = bytearray()
new_bvs = []
new_accs = []

def push_acc(arr_bytes, ctype, count, atype, target=None, mn=None, mx=None):
    bv = append_buffer_view(new_b, arr_bytes, target=target, align=4)
    bv_idx = len(new_bvs)
    new_bvs.append(bv)
    acc = {'bufferView': bv_idx, 'componentType': ctype, 'count': int(count), 'type': atype}
    if mn is not None: acc['min'] = mn
    if mx is not None: acc['max'] = mx
    acc_idx = len(new_accs)
    new_accs.append(acc)
    return acc_idx

pos_id = push_acc(pos_all.tobytes(), 5126, pos_all.shape[0], 'VEC3', target=34962,
                  mn=pos_all.min(axis=0).tolist(), mx=pos_all.max(axis=0).tolist())
nrm_id = push_acc(nrm_all.tobytes(), 5126, nrm_all.shape[0], 'VEC3', target=34962)
uv_id  = push_acc(uv_all.tobytes(), 5126, uv_all.shape[0], 'VEC2', target=34962)
j_ctype = 5121 if j_dtype == np.uint8 else 5123
j_id   = push_acc(joints_all.tobytes(), j_ctype, joints_all.shape[0], 'VEC4', target=34962)
w_id   = push_acc(weights_all.tobytes(), 5126, weights_all.shape[0], 'VEC4', target=34962)
i_id   = push_acc(ind_bytes, ind_ctype, tris_all.size, 'SCALAR', target=34963)

# Update tail bone translation + copy/update inverseBindMatrices
new_tail_pivot = np.array([0.0, 0.955, -0.515], dtype=np.float32)
nodes[tail_idx]['translation'] = new_tail_pivot.tolist()
skin = j['skins'][0]
ibm_old_acc = j['accessors'][skin['inverseBindMatrices']]
ibm_old_bv = j['bufferViews'][ibm_old_acc['bufferView']]
ibm_all = np.frombuffer(b, dtype=np.float32, count=ibm_old_acc['count'] * 16,
                        offset=ibm_old_bv.get('byteOffset', 0) + ibm_old_acc.get('byteOffset', 0)).reshape(-1, 4, 4).copy()
if tail_idx in skin['joints']:
    slot = skin['joints'].index(tail_idx)
    ibm_all[slot] = np.eye(4, dtype=np.float32)
    ibm_all[slot, 3, :3] = -new_tail_pivot
ibm_id = push_acc(ibm_all.tobytes(), 5126, ibm_all.shape[0], 'MAT4')

# Re-encode the 3 updated 2048x2048 JPEGs cleanly
new_images = []
for arr, qual in [(b_arr, 90), (e_arr, 88), (n_arr, 86)]:
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format='JPEG', quality=qual, optimize=True)
    bv = append_buffer_view(new_b, buf.getvalue(), align=4)
    bv_idx = len(new_bvs)
    new_bvs.append(bv)
    new_images.append({'bufferView': bv_idx, 'mimeType': 'image/jpeg'})

j['bufferViews'] = new_bvs
j['accessors'] = new_accs
j['images'] = new_images
j['skins'][0]['inverseBindMatrices'] = ibm_id
prim['attributes'] = {
    'POSITION': pos_id, 'NORMAL': nrm_id, 'TEXCOORD_0': uv_id,
    'JOINTS_0': j_id, 'WEIGHTS_0': w_id,
}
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
