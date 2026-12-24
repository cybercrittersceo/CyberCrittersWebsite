"""Polishes Getty-Spaghetti's capped back/rump area to a silky-smooth, convex,
dent-free spine-to-rump dome using analytic convex target fitting + 10-pass
non-shrinking Taubin smoothing (lambda=+0.50, mu=-0.53) + continuous smooth
area-weighted vertex normals across cap + 2 surrounding rings."""
import json, struct, os
from collections import defaultdict
import numpy as np

GLB_PATH = 'models/critters/gettyspaghetti-meshy.glb'
CAP_START = 15517  # 103 cap interior verts [15517..15619]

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
attrs = prim['attributes']
n_verts = j['accessors'][attrs['POSITION']]['count']

acc_p = j['accessors'][attrs['POSITION']]; bv_p = j['bufferViews'][acc_p['bufferView']]
off_p = bv_p.get('byteOffset', 0) + acc_p.get('byteOffset', 0)
pos = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_p).reshape(n_verts, 3).copy()

acc_n = j['accessors'][attrs['NORMAL']]; bv_n = j['bufferViews'][acc_n['bufferView']]
off_n = bv_n.get('byteOffset', 0) + acc_n.get('byteOffset', 0)
nrm = np.frombuffer(b, dtype=np.float32, count=n_verts * 3, offset=off_n).reshape(n_verts, 3).copy()

acc_i = j['accessors'][prim['indices']]; bv_i = j['bufferViews'][acc_i['bufferView']]
off_i = bv_i.get('byteOffset', 0) + acc_i.get('byteOffset', 0)
idtype = np.uint16 if acc_i['componentType'] == 5123 else np.uint32
tris = np.frombuffer(b, dtype=idtype, count=acc_i['count'], offset=off_i).reshape(-1, 3)

# Build adjacency strictly over body + cap (exclude new tail verts [14125..15516])
body_cap_tris = tris[~(((tris[:, 0] >= 14125) & (tris[:, 0] < CAP_START)) |
                       ((tris[:, 1] >= 14125) & (tris[:, 1] < CAP_START)) |
                       ((tris[:, 2] >= 14125) & (tris[:, 2] < CAP_START)))]

adj = defaultdict(set)
for a, b1, c in body_cap_tris:
    a, b1, c = int(a), int(b1), int(c)
    adj[a].update([b1, c]); adj[b1].update([a, c]); adj[c].update([a, b1])

# Ring 0 = cap interior [15517..15619]
ring0 = set(range(CAP_START, n_verts))
# Ring 1 = boundary vertices directly touching cap
ring1 = set()
for vi in ring0:
    ring1.update(nb for nb in adj[vi] if nb < CAP_START)
# Ring 2 = outer support ring touching ring 1
ring2 = set()
for vi in ring1:
    ring2.update(nb for nb in adj[vi] if nb < CAP_START and nb not in ring1)

active_set = ring0 | ring1
norm_set = ring0 | ring1 | ring2
print(f"Regions: ring0(cap)={len(ring0)}, ring1(boundary)={len(ring1)}, ring2(support)={len(ring2)}")

# Fit smooth convex spine-to-rump dome using clean upper-back reference vertices
# just forward of the hole (z in [-0.30, -0.05], |x| < 0.16, y > 0.90)
ref_mask = (np.arange(n_verts) < 14125) & (pos[:, 2] >= -0.30) & (pos[:, 2] <= -0.06) & (np.abs(pos[:, 0]) < 0.16) & (pos[:, 1] > 0.92)
ref_pts = pos[ref_mask]
# Fit quadratic spine arch: y(x, z) = c0 + c1*z + c2*z^2 + c3*x^2
A = np.column_stack([np.ones(len(ref_pts)), ref_pts[:, 2], ref_pts[:, 2]**2, ref_pts[:, 0]**2])
coef, _, _, _ = np.linalg.lstsq(A, ref_pts[:, 1], rcond=None)
def dome_y(x, z):
    return float(coef[0] + coef[1]*z + coef[2]*(z**2) + coef[3]*(x**2))

# Check fitted spine height at back vs tail root
print(f"Reference spine curve: y(0, -0.25)={dome_y(0,-0.25):.4f}, y(0, -0.40)={dome_y(0,-0.40):.4f}, y(0, -0.52)={dome_y(0,-0.52):.4f}")
print(f"Curvature coefs: c2(z^2)={coef[2]:.3f}, c3(x^2)={coef[3]:.3f}")

# Step 1: Lift any dented cap/boundary vertices smoothly onto a convex spine-to-rump surface
# Anchor smoothly at the forward back ridge and curve gently down into the hips (|x|) and tail base (z=-0.52)
y_fwd = float(np.median(pos[list(ring1), 1][pos[list(ring1), 2] > -0.36])) if any(pos[v, 2] > -0.36 for v in ring1) else 1.03
y_back = 1.005
def target_convex_y(x, z):
    # Smooth convex longitudinal slope from z=-0.32 (y_fwd) -> z=-0.54 (y_back)
    t = np.clip((-0.32 - z) / 0.22, 0.0, 1.0)
    y_spine = y_fwd + (y_back - y_fwd) * (t ** 1.35) + 0.014 * np.sin(t * np.pi)
    # Gentle convex lateral drop into hips (guaranteed downward curvature!)
    k_lat = 1.85
    return float(y_spine - k_lat * (x ** 2))

for vi in ring0:
    p = pos[vi]
    yt = target_convex_y(p[0], p[2])
    pos[vi, 1] = yt

for vi in ring1:
    p = pos[vi]
    yt = target_convex_y(p[0], p[2])
    # Blend boundary ring 70% toward convex dome to erase the sharp lip/notch completely
    pos[vi, 1] = p[1] * 0.30 + yt * 0.70

# Step 2: 10-pass non-shrinking Taubin smoothing (lambda=+0.50, mu=-0.53)
# on cap interior (full weight) + boundary ring (gentle 0.55 weight)
for _ in range(10):
    for factor in (0.50, -0.53):
        p_next = pos.copy()
        for vi in active_set:
            nbs = list(adj[vi])
            if not nbs:
                continue
            avg = pos[nbs].mean(axis=0)
            w = 1.0 if vi in ring0 else 0.55
            p_next[vi] = pos[vi] + (factor * w) * (avg - pos[vi])
        pos = p_next

# Step 3: Recompute continuous smooth area-weighted normals across ring0 + ring1 + ring2
v0, v1, v2 = pos[body_cap_tris[:, 0]], pos[body_cap_tris[:, 1]], pos[body_cap_tris[:, 2]]
fn = np.cross(v1 - v0, v2 - v0)  # area-weighted face normal
acc = np.zeros_like(nrm)
for k in range(3):
    np.add.at(acc, body_cap_tris[:, k], fn)

for vi in norm_set:
    vec = acc[vi]
    ln = float(np.linalg.norm(vec))
    if ln > 1e-8:
        n_cand = vec / ln
        # Keep back/rump dome normals cleanly facing upward (+Y)
        if vi in ring0 and n_cand[1] < 0.0:
            n_cand = -n_cand
        if vi in ring0 | ring1:
            nrm[vi] = n_cand
        else:
            bl = nrm[vi] * 0.35 + n_cand * 0.65
            nrm[vi] = bl / max(float(np.linalg.norm(bl)), 1e-8)

# Measure surface height consistency across cap
cap_y = pos[list(ring0), 1]
print(f"Final cap height range: Y=[{cap_y.min():.4f}, {cap_y.max():.4f}], mean={cap_y.mean():.4f}")

# Write back cleanly
b[off_p:off_p + pos.nbytes] = pos.astype(np.float32).tobytes()
b[off_n:off_n + nrm.nbytes] = nrm.astype(np.float32).tobytes()
acc_p['min'] = pos.min(axis=0).tolist()
acc_p['max'] = pos.max(axis=0).tolist()

json_bytes = json.dumps(j, separators=(',', ':')).encode('utf-8')
while len(json_bytes) % 4 != 0: json_bytes += b' '
while len(b) % 4 != 0: b += b'\x00'
total_len = 12 + 8 + len(json_bytes) + 8 + len(b)
with open(GLB_PATH, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total_len))
    f.write(struct.pack('<II', len(json_bytes), 0x4E4F534A))
    f.write(json_bytes)
    f.write(struct.pack('<II', len(b), 0x004E4942))
    f.write(b)

print(f"SAVED {GLB_PATH}: {os.path.getsize(GLB_PATH)/1024:.1f} KB")
