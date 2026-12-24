#!/usr/bin/env python3
"""
Strictly in-place enhancement of the 4 existing CyberCritters .glb models:
  - models/critters/hamster-meshy.glb
  - models/critters/bramcore-meshy.glb
  - models/critters/gettyspaghetti-meshy.glb
  - models/critters/spikenode-meshy.glb

Preserves 100% of existing topology, vertex counts, triangle counts, UV layout,
skeletons, joint hierarchies, and skin weights. Never rebuilds from SDF.
"""

import io
import json
import os
import struct
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from scipy.ndimage import gaussian_filter


# ---------------------------------------------------------------------------
# Minimal lossless GLB reader / in-place writer
# ---------------------------------------------------------------------------
def read_glb_raw(path):
    with open(path, 'rb') as f:
        data = f.read()
    magic, version, length = struct.unpack_from('<III', data, 0)
    assert magic == 0x46546C67 and version == 2, f"Not a valid GLB v2: {path}"
    j_len, j_type = struct.unpack_from('<II', data, 12)
    assert j_type == 0x4E4F534A
    gltf = json.loads(data[20:20 + j_len].decode('utf-8'))
    b_off = 20 + j_len
    b_len, b_type = struct.unpack_from('<II', data, b_off)
    assert b_type == 0x004E4942
    bin_buf = bytearray(data[b_off + 8:b_off + 8 + b_len])
    return gltf, bin_buf


def get_accessor_array(gltf, bin_buf, acc_idx, writable=False):
    acc = gltf['accessors'][acc_idx]
    bv = gltf['bufferViews'][acc['bufferView']]
    offset = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    ctype = acc['componentType']
    dtype = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[ctype]
    ncomp = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[acc['type']]
    count = acc['count']
    arr = np.frombuffer(bin_buf, dtype=dtype, count=count * ncomp, offset=offset)
    arr = arr.reshape((count, ncomp)) if ncomp > 1 else arr
    return arr.copy() if not writable else arr


def get_node_world_pos(gltf, name):
    nodes = gltf['nodes']
    parent = {}
    for i, nd in enumerate(nodes):
        for ch in nd.get('children', []):
            parent[ch] = i
    idx = next(i for i, nd in enumerate(nodes) if nd.get('name') == name)
    p = np.zeros(3, dtype=np.float32)
    cur = idx
    while cur is not None:
        t = nodes[cur].get('translation', [0.0, 0.0, 0.0])
        p += np.array(t, dtype=np.float32)
        cur = parent.get(cur)
    return p


def read_image(gltf, bin_buf, img_idx):
    bv = gltf['bufferViews'][gltf['images'][img_idx]['bufferView']]
    raw = bytes(bin_buf[bv['byteOffset']:bv['byteOffset'] + bv['byteLength']])
    return Image.open(io.BytesIO(raw)).convert('RGB')


def img_to_jpeg(img, quality=85):
    bio = io.BytesIO()
    img.save(bio, format='JPEG', quality=quality, optimize=True)
    return bio.getvalue()


def write_glb_inplace(path, gltf, bin_buf, new_pos, new_nrm, img_bytes_map):
    prim = gltf['meshes'][0]['primitives'][0]
    pos_acc = gltf['accessors'][prim['attributes']['POSITION']]
    nrm_acc = gltf['accessors'][prim['attributes']['NORMAL']]

    # Overwrite POSITION and NORMAL buffers in place (exact same byte length!)
    bv_p = gltf['bufferViews'][pos_acc['bufferView']]
    p_bytes = new_pos.astype('<f4').tobytes()
    assert len(p_bytes) == bv_p['byteLength']
    bin_buf[bv_p['byteOffset']:bv_p['byteOffset'] + len(p_bytes)] = p_bytes
    pos_acc['min'] = new_pos.min(axis=0).astype(float).tolist()
    pos_acc['max'] = new_pos.max(axis=0).astype(float).tolist()

    bv_n = gltf['bufferViews'][nrm_acc['bufferView']]
    n_bytes = new_nrm.astype('<f4').tobytes()
    assert len(n_bytes) == bv_n['byteLength']
    bin_buf[bv_n['byteOffset']:bv_n['byteOffset'] + len(n_bytes)] = n_bytes

    # Rebuild bufferViews cleanly with updated embedded JPEG images
    new_buf = bytearray()
    new_bvs = []
    # Map old image bufferViews to replacement bytes
    img_bv_map = {}
    for img_idx, bts in img_bytes_map.items():
        img_bv_map[gltf['images'][img_idx]['bufferView']] = bts

    for bv_i, bv in enumerate(gltf['bufferViews']):
        while len(new_buf) % 4 != 0:
            new_buf.append(0)
        off = len(new_buf)
        if bv_i in img_bv_map:
            chunk = img_bv_map[bv_i]
        else:
            s = bv.get('byteOffset', 0)
            chunk = bytes(bin_buf[s:s + bv['byteLength']])
        new_buf.extend(chunk)
        nbv = {'buffer': 0, 'byteOffset': off, 'byteLength': len(chunk)}
        if 'target' in bv:
            nbv['target'] = bv['target']
        new_bvs.append(nbv)

    gltf['bufferViews'] = new_bvs
    gltf['buffers'] = [{'byteLength': len(new_buf)}]

    j_bytes = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
    while len(j_bytes) % 4 != 0:
        j_bytes += b' '
    while len(new_buf) % 4 != 0:
        new_buf.append(0)
    total = 12 + 8 + len(j_bytes) + 8 + len(new_buf)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(j_bytes), 0x4E4F534A))
        f.write(j_bytes)
        f.write(struct.pack('<II', len(new_buf), 0x004E4942))
        f.write(new_buf)
    return total


def recompute_normals_keep_quills(pos, tris, old_nrm, quill_start_v=None):
    """Smooth area-weighted vertex normals (preserving flat quill normals if provided)."""
    v0, v1, v2 = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    vn = np.zeros_like(pos, dtype=np.float32)
    np.add.at(vn, tris[:, 0], fn)
    np.add.at(vn, tris[:, 1], fn)
    np.add.at(vn, tris[:, 2], fn)
    lens = np.linalg.norm(vn, axis=1, keepdims=True)
    vn = np.where(lens > 1e-10, vn / np.maximum(lens, 1e-10), old_nrm)
    if quill_start_v is not None:
        vn[quill_start_v:] = old_nrm[quill_start_v:]
    return vn.astype(np.float32)


def sharpen_rgb(img, radius=1.6, percent=135, contrast=1.08, sat=1.06):
    out = img.filter(ImageFilter.UnsharpMask(radius=radius, percent=percent, threshold=2))
    out = ImageEnhance.Contrast(out).enhance(contrast)
    out = ImageEnhance.Color(out).enhance(sat)
    return out


def boost_normal_map(img, gain=1.35):
    arr = np.array(img, dtype=np.float32) / 255.0
    nx = (arr[..., 0] * 2.0 - 1.0) * gain
    ny = (arr[..., 1] * 2.0 - 1.0) * gain
    nz = np.maximum(0.05, arr[..., 2] * 2.0 - 1.0)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz + 1e-12)
    out = np.stack([(nx / ln) * 0.5 + 0.5, (ny / ln) * 0.5 + 0.5, (nz / ln) * 0.5 + 0.5], axis=-1)
    return Image.fromarray(np.clip(out * 255.0, 0, 255).astype(np.uint8), 'RGB')


def apply_3d_ao_mask(alb_img, P, UV, ao_fn, strength=1.0, res=192):
    """Project a smooth 3D darkening/AO factor (0..1, 1=unchanged) into albedo UV space."""
    w, h = alb_img.size
    ao_v = np.clip(ao_fn(P), 0.0, 1.0).astype(np.float32)
    s = np.zeros((res, res), dtype=np.float32)
    c = np.zeros((res, res), dtype=np.float32)
    ui = np.clip((UV[:, 0] * (res - 1)).astype(np.int32), 0, res - 1)
    vi = np.clip(((1.0 - UV[:, 1]) * (res - 1)).astype(np.int32), 0, res - 1)
    np.add.at(s, (vi, ui), ao_v)
    np.add.at(c, (vi, ui), 1.0)
    cw = gaussian_filter(c, sigma=2.2)
    grid = np.where(cw > 1e-4, gaussian_filter(s, sigma=2.2) / np.maximum(cw, 1e-4), 1.0)
    grid = np.clip(1.0 - (1.0 - grid) * strength, 0.45, 1.0)
    ao_full = np.array(Image.fromarray(grid, mode='F').resize((w, h), Image.BILINEAR), dtype=np.float32)
    arr = np.array(alb_img, dtype=np.float32) * ao_full[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')


# ---------------------------------------------------------------------------
# 1. HAMSTER-EMILY — Slightly slimmer & less chubby + sharper details
# ---------------------------------------------------------------------------
def enhance_hamster(path='models/critters/hamster-meshy.glb'):
    gltf, bin_buf = read_glb_raw(path)
    prim = gltf['meshes'][0]['primitives'][0]
    P = get_accessor_array(gltf, bin_buf, prim['attributes']['POSITION'], writable=False)
    N = get_accessor_array(gltf, bin_buf, prim['attributes']['NORMAL'], writable=False)
    UV = get_accessor_array(gltf, bin_buf, prim['attributes']['TEXCOORD_0'], writable=False)
    F = get_accessor_array(gltf, bin_buf, prim['indices'], writable=False).reshape(-1, 3)
    head = get_node_world_pos(gltf, 'head')

    P2 = P.copy()
    x, y, z = P2[:, 0], P2[:, 1], P2[:, 2]
    ax = np.abs(x)

    # Keep feet anchored smoothly on ground (y = 0)
    foot_guard = np.clip((y - 0.14) / 0.16, 0.0, 1.0)

    # Slim mid-torso / belly / flanks horizontally (~13% narrower on X)
    torso_w = np.exp(-((z + 0.04) / 0.42) ** 2) * np.exp(-((y - 0.54) / 0.30) ** 2) * foot_guard
    P2[:, 0] *= (1.0 - 0.13 * torso_w)

    # Very subtle ~4.5% trim on belly sag (keeping bottom smooth)
    belly_w = np.exp(-((z + 0.05) / 0.36) ** 2) * np.exp(-((y - 0.32) / 0.14) ** 2) * np.exp(-(ax / 0.34) ** 2) * foot_guard
    P2[:, 1] += 0.022 * belly_w

    # Gently tuck outer chubby cheek pouches (~14% inward pinch on outer X, preserving eyes/glasses!)
    rx, ry, rz = x - head[0], y - head[1], z - head[2]
    cheek_w = np.exp(-((np.abs(rx) - 0.34) / 0.15) ** 2) * np.exp(-((ry + 0.06) / 0.14) ** 2) * np.exp(-((rz - 0.05) / 0.18) ** 2)
    P2[:, 0] *= (1.0 - 0.14 * cheek_w)
    # Softly lift bottom jowl slightly for a trimmer jawline
    P2[:, 1] += 0.012 * cheek_w

    N2 = recompute_normals_keep_quills(P2, F, N)

    alb = sharpen_rgb(read_image(gltf, bin_buf, 0), radius=1.8, percent=155, contrast=1.10, sat=1.08)
    # Subtle micro-AO under cheeks, neck & ears
    alb = apply_3d_ao_mask(alb, P2, UV, lambda Q: (
        1.0
        - 0.14 * np.exp(-((Q[:, 1] - (head[1] - 0.16)) / 0.08) ** 2) * np.exp(-((Q[:, 2] - (head[2] + 0.05)) / 0.22) ** 2)
    ), strength=1.0)
    em = sharpen_rgb(read_image(gltf, bin_buf, 1), radius=1.2, percent=135, contrast=1.12, sat=1.12)
    nrm = boost_normal_map(read_image(gltf, bin_buf, 2), gain=1.40)

    sz = write_glb_inplace(path, gltf, bin_buf, P2, N2, {
        0: img_to_jpeg(alb, 86),
        1: img_to_jpeg(em, 82),
        2: img_to_jpeg(nrm, 82),
    })
    print(f"ENHANCED {path}: {sz/1024:.1f} KB | verts={len(P2)} tris={len(F)} (exact topology preserved!)")


# ---------------------------------------------------------------------------
# 2. BRAM-CORE — Significantly enhanced facial features & definition
# ---------------------------------------------------------------------------
def enhance_bear(path='models/critters/bramcore-meshy.glb'):
    gltf, bin_buf = read_glb_raw(path)
    prim = gltf['meshes'][0]['primitives'][0]
    P = get_accessor_array(gltf, bin_buf, prim['attributes']['POSITION'], writable=False)
    N = get_accessor_array(gltf, bin_buf, prim['attributes']['NORMAL'], writable=False)
    UV = get_accessor_array(gltf, bin_buf, prim['attributes']['TEXCOORD_0'], writable=False)
    F = get_accessor_array(gltf, bin_buf, prim['indices'], writable=False).reshape(-1, 3)
    head = get_node_world_pos(gltf, 'head')

    P2 = P.copy()
    rx, ry, rz = P2[:, 0] - head[0], P2[:, 1] - head[1], P2[:, 2] - head[2]
    arx = np.abs(rx)

    # 1. Stronger, sharper brow ridge above both eyes
    brow = np.exp(-((arx - 0.175) / 0.115) ** 2) * np.exp(-((ry - 0.365) / 0.055) ** 2) * np.exp(-((rz - 0.35) / 0.13) ** 2)
    P2[:, 2] += 0.032 * brow
    P2[:, 1] += 0.016 * brow

    # 2. Deeper eye-socket recess framing both eyes cleanly
    eye_s = np.exp(-((arx - 0.195) / 0.068) ** 2) * np.exp(-((ry - 0.255) / 0.062) ** 2) * np.clip((rz - 0.26) / 0.12, 0.0, 1.0)
    P2[:, 2] -= 0.024 * eye_s

    # 3. Sharper sculpted nose bridge (lateral pinch + crisp forward ridge)
    bridge = np.exp(-(arx / 0.085) ** 2) * np.exp(-((ry - 0.24) / 0.085) ** 2) * np.exp(-((rz - 0.50) / 0.14) ** 2)
    P2[:, 0] *= (1.0 - 0.16 * bridge)
    P2[:, 2] += 0.020 * bridge

    # 4. Defined cheekbones under outer eyes
    cheek = np.exp(-((arx - 0.275) / 0.095) ** 2) * np.exp(-((ry - 0.155) / 0.075) ** 2) * np.exp(-((rz - 0.34) / 0.13) ** 2)
    P2[:, 0] += np.sign(rx) * 0.024 * cheek
    P2[:, 2] += 0.018 * cheek

    # 5. Subtle jaw/chin taper + recessed smile crease & philtrum under nose
    philtrum = np.exp(-(arx / 0.022) ** 2) * np.exp(-((ry - 0.065) / 0.045) ** 2) * np.clip((rz - 0.58) / 0.10, 0.0, 1.0)
    smile_y = 0.035 + 0.032 * (arx / 0.11) ** 2
    smile = np.exp(-((ry - smile_y) / 0.016) ** 2) * np.exp(-(arx / 0.105) ** 2) * np.clip((rz - 0.56) / 0.10, 0.0, 1.0)
    P2[:, 2] -= (0.014 * philtrum + 0.018 * smile)

    # Chin pop for distinct muzzle structure
    chin = np.exp(-(arx / 0.085) ** 2) * np.exp(-((ry + 0.015) / 0.048) ** 2) * np.clip((rz - 0.54) / 0.12, 0.0, 1.0)
    P2[:, 2] += 0.014 * chin

    # 6. Subtly cupped ears with crisper bowl relief
    ear_bowl = np.exp(-((arx - 0.34) / 0.072) ** 2) * np.exp(-((ry - 0.56) / 0.078) ** 2) * np.clip((rz - 0.01) / 0.08, 0.0, 1.0)
    P2[:, 2] -= 0.022 * ear_bowl

    N2 = recompute_normals_keep_quills(P2, F, N)

    # Dramatically sharpen face & fur textures + paint crisp facial micro-AO!
    alb = sharpen_rgb(read_image(gltf, bin_buf, 0), radius=2.0, percent=175, contrast=1.14, sat=1.10)
    def bear_ao(Q):
        lx, ly, lz = np.abs(Q[:, 0] - head[0]), Q[:, 1] - head[1], Q[:, 2] - head[2]
        front = np.clip((lz - 0.24) / 0.14, 0.0, 1.0)
        e_ao = 0.28 * np.exp(-((lx - 0.195) / 0.068) ** 2) * np.exp(-((ly - 0.255) / 0.058) ** 2) * front
        b_ao = 0.20 * np.exp(-((lx - 0.16) / 0.10) ** 2) * np.exp(-((ly - 0.325) / 0.026) ** 2) * front
        n_ao = 0.18 * np.exp(-((lx - 0.075) / 0.032) ** 2) * np.exp(-((ly - 0.22) / 0.09) ** 2) * np.clip((lz - 0.38) / 0.14, 0.0, 1.0)
        sm_y = 0.035 + 0.032 * (lx / 0.11) ** 2
        m_ao = 0.30 * np.exp(-((ly - sm_y) / 0.015) ** 2) * np.exp(-(lx / 0.10) ** 2) * np.clip((lz - 0.54) / 0.12, 0.0, 1.0)
        ph_ao = 0.26 * np.exp(-(lx / 0.018) ** 2) * np.exp(-((ly - 0.068) / 0.045) ** 2) * np.clip((lz - 0.58) / 0.10, 0.0, 1.0)
        ear_ao = 0.26 * np.exp(-((lx - 0.34) / 0.075) ** 2) * np.exp(-((ly - 0.56) / 0.078) ** 2) * np.clip((lz - 0.0) / 0.08, 0.0, 1.0)
        return 1.0 - np.clip(e_ao + b_ao + n_ao + m_ao + ph_ao + ear_ao, 0.0, 0.52)

    alb = apply_3d_ao_mask(alb, P2, UV, bear_ao, strength=1.0)
    em = sharpen_rgb(read_image(gltf, bin_buf, 1), radius=1.2, percent=140, contrast=1.14, sat=1.14)
    nrm = boost_normal_map(read_image(gltf, bin_buf, 2), gain=1.50)

    sz = write_glb_inplace(path, gltf, bin_buf, P2, N2, {
        0: img_to_jpeg(alb, 86),
        1: img_to_jpeg(em, 82),
        2: img_to_jpeg(nrm, 82),
    })
    print(f"ENHANCED {path}: {sz/1024:.1f} KB | verts={len(P2)} tris={len(F)} (exact topology preserved!)")


# ---------------------------------------------------------------------------
# 3. GETTY-SPAGHETTI — Sharper features & richer tabby contrast
# ---------------------------------------------------------------------------
def enhance_cat(path='models/critters/gettyspaghetti-meshy.glb'):
    gltf, bin_buf = read_glb_raw(path)
    prim = gltf['meshes'][0]['primitives'][0]
    P = get_accessor_array(gltf, bin_buf, prim['attributes']['POSITION'], writable=False)
    N = get_accessor_array(gltf, bin_buf, prim['attributes']['NORMAL'], writable=False)
    UV = get_accessor_array(gltf, bin_buf, prim['attributes']['TEXCOORD_0'], writable=False)
    F = get_accessor_array(gltf, bin_buf, prim['indices'], writable=False).reshape(-1, 3)
    head = get_node_world_pos(gltf, 'head')

    P2 = P.copy()
    rx, ry, rz = P2[:, 0] - head[0], P2[:, 1] - head[1], P2[:, 2] - head[2]
    arx = np.abs(rx)

    # Subtle brow ridge & whisker-pad fullness + nose bridge crispness + ear bowl cup
    brow = np.exp(-((arx - 0.095) / 0.065) ** 2) * np.exp(-((ry - 0.175) / 0.036) ** 2) * np.exp(-((rz - 0.17) / 0.08) ** 2)
    P2[:, 2] += 0.012 * brow
    wpad = np.exp(-((arx - 0.056) / 0.038) ** 2) * np.exp(-((ry - 0.006) / 0.032) ** 2) * np.exp(-((rz - 0.25) / 0.055) ** 2)
    P2[:, 2] += 0.008 * wpad
    bridge = np.exp(-(arx / 0.042) ** 2) * np.exp(-((ry - 0.09) / 0.048) ** 2) * np.exp(-((rz - 0.23) / 0.07) ** 2)
    P2[:, 0] *= (1.0 - 0.10 * bridge)
    ear_cup = np.exp(-((arx - 0.205) / 0.048) ** 2) * np.exp(-((ry - 0.36) / 0.085) ** 2) * np.clip((rz - 0.02) / 0.06, 0.0, 1.0)
    P2[:, 2] -= 0.010 * ear_cup

    N2 = recompute_normals_keep_quills(P2, F, N)

    alb = sharpen_rgb(read_image(gltf, bin_buf, 0), radius=1.8, percent=165, contrast=1.12, sat=1.10)
    alb = apply_3d_ao_mask(alb, P2, UV, lambda Q: (
        1.0
        - 0.18 * np.exp(-((np.abs(Q[:, 0] - head[0]) - 0.104) / 0.048) ** 2) * np.exp(-((Q[:, 1] - (head[1] + 0.106)) / 0.040) ** 2) * np.clip((Q[:, 2] - (head[2] + 0.12)) / 0.08, 0.0, 1.0)
        - 0.20 * np.exp(-((np.abs(Q[:, 0] - head[0]) - 0.205) / 0.045) ** 2) * np.exp(-((Q[:, 1] - (head[1] + 0.36)) / 0.08) ** 2) * np.clip((Q[:, 2] - head[2]) / 0.06, 0.0, 1.0)
    ), strength=1.0)
    em = sharpen_rgb(read_image(gltf, bin_buf, 1), radius=1.2, percent=140, contrast=1.12, sat=1.12)
    nrm = boost_normal_map(read_image(gltf, bin_buf, 2), gain=1.42)

    sz = write_glb_inplace(path, gltf, bin_buf, P2, N2, {
        0: img_to_jpeg(alb, 86),
        1: img_to_jpeg(em, 82),
        2: img_to_jpeg(nrm, 82),
    })
    print(f"ENHANCED {path}: {sz/1024:.1f} KB | verts={len(P2)} tris={len(F)} (exact topology preserved!)")


# ---------------------------------------------------------------------------
# 4. SPIKE-NODE — Sharper snout/brow/ear polish + crisper quills & mask
# ---------------------------------------------------------------------------
def enhance_spike(path='models/critters/spikenode-meshy.glb'):
    gltf, bin_buf = read_glb_raw(path)
    prim = gltf['meshes'][0]['primitives'][0]
    P = get_accessor_array(gltf, bin_buf, prim['attributes']['POSITION'], writable=False)
    N = get_accessor_array(gltf, bin_buf, prim['attributes']['NORMAL'], writable=False)
    UV = get_accessor_array(gltf, bin_buf, prim['attributes']['TEXCOORD_0'], writable=False)
    F = get_accessor_array(gltf, bin_buf, prim['indices'], writable=False).reshape(-1, 3)
    head = get_node_world_pos(gltf, 'head')

    # Preserve exact flat quill cone normals (last 520 * 6 = 3120 verts)
    quill_start_v = len(P) - 520 * 6
    P2 = P.copy()
    rx, ry, rz = P2[:quill_start_v, 0] - head[0], P2[:quill_start_v, 1] - head[1], P2[:quill_start_v, 2] - head[2]
    arx = np.abs(rx)

    brow = np.exp(-((arx - 0.105) / 0.068) ** 2) * np.exp(-((ry - 0.118) / 0.036) ** 2) * np.exp(-((rz - 0.19) / 0.08) ** 2)
    P2[:quill_start_v, 2] += 0.011 * brow
    bridge = np.exp(-(arx / 0.055) ** 2) * np.exp(-((ry - 0.035) / 0.048) ** 2) * np.exp(-((rz - 0.30) / 0.09) ** 2)
    P2[:quill_start_v, 0] *= (1.0 - 0.09 * bridge)
    ear_cup = np.exp(-((arx - 0.232) / 0.048) ** 2) * np.exp(-((ry - 0.220) / 0.055) ** 2) * np.clip((rz + 0.02) / 0.06, 0.0, 1.0)
    P2[:quill_start_v, 2] -= 0.011 * ear_cup

    N2 = recompute_normals_keep_quills(P2, F, N, quill_start_v=quill_start_v)

    alb = sharpen_rgb(read_image(gltf, bin_buf, 0), radius=1.8, percent=170, contrast=1.14, sat=1.08)
    em = sharpen_rgb(read_image(gltf, bin_buf, 1), radius=1.2, percent=145, contrast=1.16, sat=1.15)
    nrm = boost_normal_map(read_image(gltf, bin_buf, 2), gain=1.44)

    sz = write_glb_inplace(path, gltf, bin_buf, P2, N2, {
        0: img_to_jpeg(alb, 86),
        1: img_to_jpeg(em, 82),
        2: img_to_jpeg(nrm, 82),
    })
    print(f"ENHANCED {path}: {sz/1024:.1f} KB | verts={len(P2)} tris={len(F)} (exact topology preserved!)")


if __name__ == '__main__':
    enhance_hamster()
    enhance_bear()
    enhance_cat()
    enhance_spike()
    print("IN-PLACE ENHANCEMENTS COMPLETE!")
