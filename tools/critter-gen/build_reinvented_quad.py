#!/usr/bin/env python3
"""
Ground-up reinvention and rebuild of ALL FOUR CyberCritters sculpts:
  - models/critters/gettyspaghetti-meshy.glb  (Getty-Spaghetti — orange-yellow tabby cat)
  - models/critters/bramcore-meshy.glb        (Bram-Core       — brown bear cub)
  - models/critters/hamster-meshy.glb         (Hamster-Emily   — Syrian golden hamster)
  - models/critters/spikenode-meshy.glb       (Spike-Node      — African pygmy hedgehog)

Benchmarks Iggy-Byte (22k tris) & Blizzard-Bolt (26k tris) for proportions,
articulated paws/toes, clean heroic silhouettes, 2048x2048 directional painted fur
albedo + AO + multi-scale normal maps + dual-tone PCB emissive bloom maps.
"""

import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import uniform_filter1d, gaussian_filter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_remaining_meshy import (
    smin, smax, sd_ellipsoid, sd_capsule, sd_round_cone, sd_sphere, smoothstep,
    surface_nets, shift_feet_to_zero, ensure_outward_winding, compute_normals,
    compute_body_uvs, pack_weights, split_uv_seam, make_fur_normal,
    img_to_jpeg_bytes, write_glb, draw_hex_node, draw_pcb_trace, draw_via_pad,
    finalize_emissive,
)

# ---------------------------------------------------------------------------
# High-craft 2048x2048 painterly fur & 3D-to-UV mask rasterizer helpers
# ---------------------------------------------------------------------------
def apply_painterly_fur(r, g, b, seed=42, strength=15.0, streak_px=18):
    """Multi-scale directional hand-painted fur strands + tuft variation."""
    rng = np.random.default_rng(seed)
    H, W = r.shape
    nf = rng.normal(0.0, 1.0, (H, W)).astype(np.float32)
    nc = np.repeat(np.repeat(rng.normal(0.0, 1.0, (H // 4, W // 4)).astype(np.float32), 4, 0), 4, 1)
    strands = uniform_filter1d(nf, size=streak_px, axis=0) * 2.5
    tufts = uniform_filter1d(nc, size=streak_px * 2, axis=0) * 1.4
    micro = nf * 0.16
    delta = (strands * 0.62 + tufts * 0.30 + micro * 0.08) * strength
    return (
        np.clip(r + delta * 1.04, 0, 255),
        np.clip(g + delta * 0.92, 0, 255),
        np.clip(b + delta * 0.78, 0, 255),
    )

def make_hq_fur_normal(SZ=2048, streak_len=24, strength=2.6, seed=7):
    """Higher-craft multi-scale fur-direction normal map."""
    rng = np.random.default_rng(seed)
    base = rng.normal(0.0, 1.0, (SZ, SZ)).astype(np.float32)
    fine = uniform_filter1d(base, size=streak_len, axis=0)
    coarse = gaussian_filter(np.repeat(np.repeat(rng.normal(0.0, 1.0, (SZ // 4, SZ // 4)).astype(np.float32), 4, 0), 4, 1), sigma=(6.0, 2.0))
    h = fine * 0.70 + coarse * 0.30
    gx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * strength
    gy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * (strength * 0.45)
    gz = np.ones_like(h)
    ln = np.sqrt(gx * gx + gy * gy + gz * gz + 1e-12)
    nx = np.clip((-gx / ln) * 0.5 + 0.5, 0, 1) * 255.0
    ny = np.clip((-gy / ln) * 0.5 + 0.5, 0, 1) * 255.0
    nz = np.clip((gz / ln) * 0.5 + 0.5, 0, 1) * 255.0
    return Image.fromarray(np.stack([nx, ny, nz], axis=-1).astype(np.uint8), mode='RGB')

def add_paw_toes(sdf_body, X, Y, Z, cx, cy, cz, scale=1.0, count=4):
    """Carve crisp individual rounded toes onto a paw pad."""
    spread = np.linspace(-0.036 * scale, 0.036 * scale, count)
    d = sdf_body
    for i, ox in enumerate(spread):
        fwd = (1.0 - abs(ox) / (0.045 * scale)) * 0.020 * scale
        toe = sd_ellipsoid(X, Y, Z, cx + ox, cy, cz + fwd, 0.020 * scale, 0.022 * scale, 0.036 * scale)
        d = smin(d, toe, 0.012 * scale)
    return d

def build_3d_uv_grid(P, UV, F, res=128):
    """Fast vertex-splatted 3D->UV coordinate field for exact 3D-accurate markings."""
    # Map each vertex's (u,v) into a coarse grid storing avg 3D position (x,y,z)
    pos_sum = np.zeros((res, res, 3), dtype=np.float32)
    cnt = np.zeros((res, res), dtype=np.float32)
    u = np.clip((UV[:, 0] * (res - 1)).astype(np.int32), 0, res - 1)
    v = np.clip(((1.0 - UV[:, 1]) * (res - 1)).astype(np.int32), 0, res - 1)
    np.add.at(pos_sum, (v, u), P)
    np.add.at(cnt, (v, u), 1.0)
    # Smooth-fill empty texels using normalized Gaussian blur
    w = gaussian_filter(cnt, sigma=1.6)
    out = np.zeros_like(pos_sum)
    for k in range(3):
        out[..., k] = gaussian_filter(pos_sum[..., k], sigma=1.6) / np.maximum(w, 1e-4)
    # Second pass for any far corners
    empty = w < 1e-3
    if np.any(empty):
        w2 = gaussian_filter(cnt, sigma=10.0)
        for k in range(3):
            fill = gaussian_filter(pos_sum[..., k], sigma=10.0) / np.maximum(w2, 1e-4)
            out[..., k] = np.where(empty, fill, out[..., k])
    return out

def upsample_3d_field(grid, SZ=2048):
    """Upsample a (res, res, 3) float32 3D position grid to (SZ, SZ, 3)."""
    out = np.empty((SZ, SZ, 3), dtype=np.float32)
    for k in range(3):
        im = Image.fromarray(grid[..., k], mode='F')
        out[..., k] = np.array(im.resize((SZ, SZ), Image.BILINEAR), dtype=np.float32)
    return out

# ===========================================================================
# 1. GETTY-SPAGHETTI (Sleek Heroic Golden Orange-Yellow Tabby Cyber-Cat)
# ===========================================================================
def build_cat(out_path):
    def sdf(X, Y, Z):
        # Graceful arched feline torso with defined shoulder blades & haunches
        chest = sd_ellipsoid(X, Y, Z, 0.0, 0.79, 0.30, 0.225, 0.228, 0.265)
        waist = sd_ellipsoid(X, Y, Z, 0.0, 0.835, -0.02, 0.195, 0.200, 0.295)
        rump  = sd_ellipsoid(X, Y, Z, 0.0, 0.86, -0.35, 0.232, 0.235, 0.255)
        body  = smin(smin(chest, waist, 0.14), rump, 0.14)

        # Proud slightly arched neck
        neck = sd_round_cone(X, Y, Z, (0.0, 0.90, 0.36), (0.0, 1.20, 0.48), 0.175, 0.142)
        body = smin(body, neck, 0.12)

        # Sculpted feline cranium, cheek ruffs, brow stop & tapered wedge muzzle
        skull   = sd_ellipsoid(X, Y, Z, 0.0, 1.325, 0.56, 0.244, 0.208, 0.226)
        cheek_l = sd_ellipsoid(X, Y, Z, -0.182, 1.246, 0.585, 0.114, 0.094, 0.110)
        cheek_r = sd_ellipsoid(X, Y, Z,  0.182, 1.246, 0.585, 0.114, 0.094, 0.110)
        brow    = sd_ellipsoid(X, Y, Z, 0.0, 1.408, 0.658, 0.180, 0.082, 0.112)
        head = smin(smin(skull, cheek_l, 0.062), cheek_r, 0.062)
        head = smin(head, brow, 0.062)

        # Cute tapered wedge muzzle + puffy whisker pads + smiling chin
        snout  = sd_round_cone(X, Y, Z, (0.0, 1.266, 0.64), (0.0, 1.242, 0.785), 0.126, 0.062)
        wpad_l = sd_ellipsoid(X, Y, Z, -0.056, 1.216, 0.768, 0.056, 0.044, 0.048)
        wpad_r = sd_ellipsoid(X, Y, Z,  0.056, 1.216, 0.768, 0.056, 0.044, 0.048)
        chin   = sd_ellipsoid(X, Y, Z, 0.0, 1.168, 0.728, 0.058, 0.036, 0.062)
        head = smin(head, snout, 0.052)
        head = smin(smin(head, wpad_l, 0.022), wpad_r, 0.022)
        head = smin(head, chin, 0.026)

        # Gentle recessed eye sockets
        for s in (-1.0, 1.0):
            sock = sd_sphere(X, Y, Z, s * 0.104, 1.326, 0.742, 0.058)
            head = smax(head, -sock, 0.024)

        # Shorter (~26%) cupped rounded-triangular feline ears angled forward
        for s in (-1.0, 1.0):
            ear_out = sd_round_cone(X, Y, Z, (s * 0.168, 1.445, 0.53), (s * 0.228, 1.702, 0.54), 0.114, 0.022)
            ear_in  = sd_round_cone(X, Y, Z, (s * 0.172, 1.465, 0.598), (s * 0.220, 1.658, 0.59), 0.074, 0.014)
            ear = smax(ear_out, -ear_in, 0.020)
            notch = sd_sphere(X, Y, Z, s * 0.246, 1.545, 0.51, 0.034)
            ear = smax(ear, -notch, 0.014)
            head = smin(head, ear, 0.044)

        body = smin(body, head, 0.075)

        # Athletic sculpted legs + articulated paws with individual rounded toes
        for s in (-1.0, 1.0):
            f_up  = sd_round_cone(X, Y, Z, (s * 0.146, 0.76, 0.34), (s * 0.146, 0.39, 0.33), 0.098, 0.066)
            f_lo  = sd_round_cone(X, Y, Z, (s * 0.146, 0.39, 0.33), (s * 0.146, 0.10, 0.385), 0.066, 0.050)
            f_paw = sd_ellipsoid(X, Y, Z, s * 0.146, 0.064, 0.425, 0.066, 0.056, 0.090)
            fl = smin(smin(f_up, f_lo, 0.045), f_paw, 0.038)
            fl = add_paw_toes(fl, X, Y, Z, s * 0.146, 0.052, 0.482, scale=0.82, count=3)
            body = smin(body, fl, 0.065)

            h_up  = sd_ellipsoid(X, Y, Z, s * 0.172, 0.75, -0.35, 0.118, 0.180, 0.150)
            h_mid = sd_round_cone(X, Y, Z, (s * 0.168, 0.69, -0.35), (s * 0.162, 0.36, -0.46), 0.094, 0.058)
            h_lo  = sd_round_cone(X, Y, Z, (s * 0.162, 0.36, -0.46), (s * 0.156, 0.10, -0.36), 0.058, 0.048)
            h_paw = sd_ellipsoid(X, Y, Z, s * 0.156, 0.064, -0.315, 0.066, 0.056, 0.090)
            hl = smin(smin(smin(h_up, h_mid, 0.06), h_lo, 0.045), h_paw, 0.038)
            hl = add_paw_toes(hl, X, Y, Z, s * 0.156, 0.052, -0.258, scale=0.82, count=3)
            body = smin(body, hl, 0.07)

        # Thick, plush, seamlessly blended curvy S-curve cat tail (unified SDF smin)
        tpts = [
            (0.0, 0.90, -0.46, 0.092),
            (0.0, 1.00, -0.62, 0.078),
            (0.0, 1.18, -0.72, 0.068),
            (0.0, 1.38, -0.75, 0.062),
            (0.0, 1.58, -0.71, 0.056),
            (0.0, 1.75, -0.62, 0.049),
            (0.0, 1.83, -0.51, 0.040),
        ]
        tail = sd_round_cone(X, Y, Z, tpts[0][:3], tpts[1][:3], tpts[0][3], tpts[1][3])
        for i in range(1, len(tpts) - 1):
            tail = smin(tail, sd_round_cone(X, Y, Z, tpts[i][:3], tpts[i+1][:3], tpts[i][3], tpts[i+1][3]), 0.055)
        body = smin(body, tail, 0.095)
        return body

    P, F = surface_nets(sdf, ((-0.38, 0.38), (0.0, 1.96), (-0.92, 0.96)), res=(60, 74, 88))
    P, lo = shift_feet_to_zero(P)
    F = ensure_outward_winding(P, F, lambda x, y, z: sdf(x, y + lo, z))
    N = compute_normals(P, F)

    Jdef = [
        ('body', -1, 0.0, 0.0, 0.0),
        ('neck',  0, 0.0, 0.92 - lo, 0.36),
        ('head',  1, 0.0, 1.22 - lo, 0.52),
        ('jaw',   2, 0.0, 1.18 - lo, 0.68),
        ('ear0',  2, -0.17, 1.48 - lo, 0.53),
        ('ear1',  2,  0.17, 1.48 - lo, 0.53),
        ('hip0',  0, -0.146, 0.72 - lo, 0.33),
        ('knee0', 6, -0.146, 0.39 - lo, 0.33),
        ('paw0',  7, -0.146, 0.12 - lo, 0.38),
        ('hip1',  0,  0.146, 0.72 - lo, 0.33),
        ('knee1', 9,  0.146, 0.39 - lo, 0.33),
        ('paw1', 10,  0.146, 0.12 - lo, 0.38),
        ('hip2',  0, -0.168, 0.72 - lo, -0.35),
        ('knee2',12, -0.168, 0.38 - lo, -0.45),
        ('paw2', 13, -0.156, 0.12 - lo, -0.36),
        ('hip3',  0,  0.168, 0.72 - lo, -0.35),
        ('knee3',15,  0.168, 0.38 - lo, -0.45),
        ('paw3', 16,  0.156, 0.12 - lo, -0.36),
        ('tail',  0,  0.0, 0.91 - lo, -0.50),
    ]
    idmap = {j[0]: i for i, j in enumerate(Jdef)}
    x, y, z = P[:, 0], P[:, 1] + lo, P[:, 2]
    ax = np.abs(x)
    W = np.zeros((len(P), 19), dtype=np.float32)
    hd = smoothstep(-0.08, 0.08, (z - 0.50) * 0.72 + (y - 1.18) * 0.69)
    nk = smoothstep(-0.14, 0.08, (z - 0.34) * 0.48 + (y - 0.95) * 0.87) * (1.0 - hd)
    rest = 1.0 - hd - nk
    er = hd * smoothstep(1.38, 1.48, y) * smoothstep(0.08, 0.15, ax)
    jw = (hd - er) * smoothstep(1.22, 1.17, y) * smoothstep(0.67, 0.77, z) * smoothstep(0.11, 0.06, ax)
    W[:, idmap['ear0']] = np.where(x < 0, er, 0.0)
    W[:, idmap['ear1']] = np.where(x >= 0, er, 0.0)
    W[:, idmap['jaw']] = jw
    W[:, idmap['head']] = np.maximum(0.0, hd - er - jw)
    W[:, idmap['neck']] = nk
    tl = rest * smoothstep(-0.46, -0.60, z) * smoothstep(0.84, 0.94, y)
    W[:, idmap['tail']] = tl
    rest -= tl
    lg = rest * smoothstep(0.80, 0.52, y) * smoothstep(0.04, 0.11, ax)
    fr = smoothstep(0.06, 0.22, z)
    bk = smoothstep(-0.06, -0.22, z)
    for mask, base_i in [(fr, 0), (bk, 2)]:
        l = lg * mask
        kn = smoothstep(0.50, 0.34, y)
        pw = smoothstep(0.20, 0.11, y)
        for side_i in (0, 1):
            ls = np.where((x < 0) if side_i == 0 else (x >= 0), l, 0.0)
            k = base_i + side_i
            W[:, idmap[f'hip{k}']]  = ls * (1.0 - kn)
            W[:, idmap[f'knee{k}']] = ls * kn * (1.0 - pw)
            W[:, idmap[f'paw{k}']]  = ls * kn * pw
        rest -= l
    W[:, idmap['body']] = np.maximum(0.0, rest)

    UV = compute_body_uvs(P, (0.0, 1.92), (-0.88, 0.92))
    J, WT = pack_weights(W)
    P, N, UV, J, WT, F = split_uv_seam(P, N, UV, J, WT, F)

    # 2048x2048 golden orange-yellow tabby albedo driven by exact 3D position!
    SZ = 2048
    p3 = upsample_3d_field(build_3d_uv_grid(P, UV, F, res=128), SZ)
    px, py, pz = p3[..., 0], p3[..., 1] + lo, p3[..., 2]
    apx = np.abs(px)

    # Golden orange-yellow tabby base ALL over (no big white patches!)
    base_r = np.full((SZ, SZ), 244.0, dtype=np.float32)
    base_g = np.full((SZ, SZ), 178.0, dtype=np.float32)
    base_b = np.full((SZ, SZ), 52.0, dtype=np.float32)

    # Layered mackerel tiger stripes + bold ringed tail + spine stripe + forehead "M"
    stripe_wave = np.sin(pz * 18.5 + py * 4.5 + np.sin(apx * 16.0) * 1.1)
    mackerel = smoothstep(0.28, 0.72, stripe_wave) * (1.0 - 0.16 * smoothstep(0.45, 0.18, py))
    tail_m = smoothstep(-0.51, -0.59, pz) * smoothstep(0.92, 1.02, py)
    tail_rings = tail_m * smoothstep(0.10, 0.65, np.sin(py * 26.0))
    spine = (1.0 - smoothstep(0.0, 0.09, apx)) * smoothstep(0.65, 1.38, py) * (1.0 - smoothstep(0.70, 0.80, pz))
    # Forehead "M" directly in 3D head coordinates!
    fh = smoothstep(1.36, 1.41, py) * (1.0 - smoothstep(1.50, 1.54, py)) * smoothstep(0.55, 0.65, pz) * (1.0 - smoothstep(0.08, 0.13, apx))
    fh_m = fh * smoothstep(0.15, 0.70, np.cos(px * 78.0))
    # Subtle darker amber nose-bridge shading
    nb = smoothstep(1.24, 1.29, py) * (1.0 - smoothstep(1.36, 1.40, py)) * smoothstep(0.68, 0.76, pz) * (1.0 - smoothstep(0.025, 0.055, apx))

    dark_k = np.clip(mackerel * 0.60 + tail_rings * 0.82 + spine * 0.44 + fh_m * 0.76 + nb * 0.46, 0.0, 1.0)
    base_r = base_r * (1 - dark_k) + 180.0 * dark_k
    base_g = base_g * (1 - dark_k) + 88.0 * dark_k
    base_b = base_b * (1 - dark_k) + 16.0 * dark_k

    # Soft pink inner-ear fluff (3D front of ear cavities!)
    ear_in = smoothstep(1.48, 1.55, py) * smoothstep(0.12, 0.18, apx) * smoothstep(0.52, 0.57, pz)
    base_r = base_r * (1 - ear_in * 0.60) + 240.0 * (ear_in * 0.60)
    base_g = base_g * (1 - ear_in * 0.60) + 162.0 * (ear_in * 0.60)
    base_b = base_b * (1 - ear_in * 0.60) + 168.0 * (ear_in * 0.60)

    # Rich directional painterly fur brushwork + soft crevice AO
    base_r, base_g, base_b = apply_painterly_fur(base_r, base_g, base_b, seed=101, strength=15.0, streak_px=20)
    ao = 0.84 + 0.16 * smoothstep(0.05, 0.55, py)
    base_r *= ao; base_g *= ao; base_b *= ao
    alb_img = Image.fromarray(np.stack([np.clip(base_r,0,255), np.clip(base_g,0,255), np.clip(base_b,0,255)], -1).astype(np.uint8), 'RGB')

    # Dual-tone Amber-Gold & Cyan PCB circuits (matching Iggy/Blizzard line craft)
    em_img = Image.new('RGB', (SZ, SZ), (0, 0, 0))
    ed = ImageDraw.Draw(em_img)
    AMBER = (255, 174, 30)
    CYAN  = (0, 244, 255)
    draw_pcb_trace(ed, [(SZ // 2, int(SZ * 0.06)), (SZ // 2, int(SZ * 0.78))], AMBER, width=10)
    for vy in [0.14, 0.28, 0.42, 0.56, 0.70]:
        draw_hex_node(ed, SZ // 2, int(SZ * vy), 24, CYAN)
    for sign in (-1, 1):
        cx = int(SZ * (0.5 + sign * 0.13))
        b1 = [(cx, int(SZ * 0.16)), (cx + sign * 84, int(SZ * 0.24)), (cx + sign * 84, int(SZ * 0.52)),
              (cx + sign * 36, int(SZ * 0.62)), (cx + sign * 36, int(SZ * 0.76))]
        b2 = [(cx + sign * 44, int(SZ * 0.26)), (cx + sign * 124, int(SZ * 0.32)), (cx + sign * 124, int(SZ * 0.60)),
              (cx + sign * 76, int(SZ * 0.68))]
        b3 = [(cx + sign * 84, int(SZ * 0.38)), (cx + sign * 192, int(SZ * 0.44)), (cx + sign * 192, int(SZ * 0.58)),
              (cx + sign * 232, int(SZ * 0.64))]
        b4 = [(cx + sign * 84, int(SZ * 0.24)), (cx + sign * 172, int(SZ * 0.19)), (cx + sign * 220, int(SZ * 0.25))]
        draw_pcb_trace(ed, b1, CYAN, width=9)
        draw_pcb_trace(ed, b2, AMBER, width=7)
        draw_pcb_trace(ed, b3, AMBER, width=7)
        draw_pcb_trace(ed, b4, CYAN, width=7)
        draw_hex_node(ed, b1[2][0], b1[2][1], 24, AMBER)
        draw_hex_node(ed, b3[1][0], b3[1][1], 20, CYAN)
        for px_i, py_i in [b1[0], b1[-1], b2[-1], b3[-1], b4[-1]]:
            draw_via_pad(ed, px_i, py_i, 16, CYAN if (px_i % 2 == 0) else AMBER)
    for ry in [0.05, 0.09, 0.13]:
        yy = int(SZ * ry)
        draw_pcb_trace(ed, [(int(SZ * 0.36), yy), (int(SZ * 0.64), yy)], AMBER if ry != 0.09 else CYAN, width=8)
    em_img = finalize_emissive(em_img)
    nrm_img = make_hq_fur_normal(SZ, streak_len=24, strength=2.6, seed=101)

    write_glb(
        out_path, 'GettySpaghetti', 'GettyCoat',
        P, N, UV, J, WT, F, Jdef,
        img_to_jpeg_bytes(alb_img, 84),
        img_to_jpeg_bytes(em_img, 78),
        img_to_jpeg_bytes(nrm_img, 78),
        roughness=0.58
    )


# ===========================================================================
# 2. BRAM-CORE (Brand-New Ground-Up Sculpted Brown Bear Cub — RW6844-2_web.jpg)
# ===========================================================================
def build_bear(out_path):
    def sdf(X, Y, Z):
        # Warm sturdy stocky bear cub torso with gentle shoulder hump
        chest = sd_ellipsoid(X, Y, Z, 0.0, 0.72, 0.16, 0.42, 0.40, 0.38)
        belly = sd_ellipsoid(X, Y, Z, 0.0, 0.70, -0.14, 0.46, 0.41, 0.42)
        rump  = sd_ellipsoid(X, Y, Z, 0.0, 0.74, -0.44, 0.44, 0.40, 0.34)
        body  = smin(smin(chest, belly, 0.16), rump, 0.16)

        # Thick plush bear neck flowing smoothly into round cub skull
        neck = sd_round_cone(X, Y, Z, (0.0, 0.86, 0.22), (0.0, 1.12, 0.28), 0.35, 0.31)
        body = smin(body, neck, 0.14)

        # Expressive rounded bear-cub head + soft brow ridges + full cheeks (RW6844-2_web.jpg!)
        skull   = sd_ellipsoid(X, Y, Z, 0.0, 1.30, 0.34, 0.39, 0.35, 0.36)
        cheek_l = sd_ellipsoid(X, Y, Z, -0.26, 1.22, 0.42, 0.17, 0.15, 0.17)
        cheek_r = sd_ellipsoid(X, Y, Z,  0.26, 1.22, 0.42, 0.17, 0.15, 0.17)
        brow    = sd_ellipsoid(X, Y, Z, 0.0, 1.44, 0.50, 0.26, 0.10, 0.14)
        head = smin(smin(skull, cheek_l, 0.09), cheek_r, 0.09)
        head = smin(head, brow, 0.08)

        # Tapered bear-cub muzzle + smiling lower jaw
        snout = sd_round_cone(X, Y, Z, (0.0, 1.22, 0.54), (0.0, 1.18, 0.86), 0.185, 0.112)
        jaw   = sd_ellipsoid(X, Y, Z, 0.0, 1.09, 0.72, 0.115, 0.068, 0.135)
        head = smin(head, snout, 0.08)
        head = smin(head, jaw, 0.05)

        # Soft recessed eye sockets so light-brown eyes sit cleanly inside
        for s in (-1.0, 1.0):
            sock = sd_sphere(X, Y, Z, s * 0.195, 1.315, 0.680, 0.084)
            head = smax(head, -sock, 0.032)

        # Adorable rounded cupped bear cub ears
        for s in (-1.0, 1.0):
            ear_out = sd_ellipsoid(X, Y, Z, s * 0.34, 1.62, 0.26, 0.150, 0.158, 0.085)
            ear_in  = sd_sphere(X, Y, Z, s * 0.34, 1.62, 0.335, 0.095)
            ear = smax(ear_out, -ear_in, 0.025)
            head = smin(head, ear, 0.065)

        body = smin(body, head, 0.14)

        # Sturdy thick cub legs + articulated paws with individual rounded toes
        for s in (-1.0, 1.0):
            f_up  = sd_round_cone(X, Y, Z, (s * 0.28, 0.66, 0.24), (s * 0.28, 0.30, 0.26), 0.175, 0.135)
            f_lo  = sd_round_cone(X, Y, Z, (s * 0.28, 0.30, 0.26), (s * 0.28, 0.11, 0.30), 0.135, 0.118)
            f_paw = sd_ellipsoid(X, Y, Z, s * 0.28, 0.085, 0.355, 0.132, 0.085, 0.155)
            fl = smin(smin(f_up, f_lo, 0.055), f_paw, 0.05)
            fl = add_paw_toes(fl, X, Y, Z, s * 0.28, 0.068, 0.465, scale=1.35, count=4)
            body = smin(body, fl, 0.09)

            h_up  = sd_round_cone(X, Y, Z, (s * 0.31, 0.68, -0.34), (s * 0.31, 0.32, -0.36), 0.195, 0.145)
            h_lo  = sd_round_cone(X, Y, Z, (s * 0.31, 0.32, -0.36), (s * 0.31, 0.11, -0.28), 0.145, 0.122)
            h_paw = sd_ellipsoid(X, Y, Z, s * 0.31, 0.085, -0.225, 0.136, 0.085, 0.165)
            hl = smin(smin(h_up, h_lo, 0.055), h_paw, 0.05)
            hl = add_paw_toes(hl, X, Y, Z, s * 0.31, 0.068, -0.105, scale=1.35, count=4)
            body = smin(body, hl, 0.09)

        # Cute stubby fluffy bear tail
        tail = sd_sphere(X, Y, Z, 0.0, 0.68, -0.76, 0.125)
        body = smin(body, tail, 0.06)
        return body

    P, F = surface_nets(sdf, ((-0.62, 0.62), (0.0, 1.84), (-0.96, 1.00)), res=(56, 60, 68))
    P, lo = shift_feet_to_zero(P)
    F = ensure_outward_winding(P, F, lambda x, y, z: sdf(x, y + lo, z))
    N = compute_normals(P, F)

    Jdef = [
        ('body', -1, 0.0, 0.0, 0.0),
        ('neck',  0, 0.0, 0.88 - lo, 0.20),
        ('head',  1, 0.0, 1.06 - lo, 0.24),
        ('jaw',   2, 0.0, 1.10 - lo, 0.62),
        ('ear0',  2, -0.34, 1.60 - lo, 0.26),
        ('ear1',  2,  0.34, 1.60 - lo, 0.26),
        ('hip0',  0, -0.28, 0.64 - lo, 0.24),
        ('knee0', 6, -0.28, 0.30 - lo, 0.26),
        ('paw0',  7, -0.28, 0.11 - lo, 0.30),
        ('hip1',  0,  0.28, 0.64 - lo, 0.24),
        ('knee1', 9,  0.28, 0.30 - lo, 0.26),
        ('paw1', 10,  0.28, 0.11 - lo, 0.30),
        ('hip2',  0, -0.31, 0.64 - lo, -0.34),
        ('knee2',12, -0.31, 0.32 - lo, -0.36),
        ('paw2', 13, -0.31, 0.11 - lo, -0.28),
        ('hip3',  0,  0.31, 0.64 - lo, -0.34),
        ('knee3',15,  0.31, 0.32 - lo, -0.36),
        ('paw3', 16,  0.31, 0.11 - lo, -0.28),
        ('tail',  0,  0.0, 0.68 - lo, -0.74),
    ]
    idmap = {j[0]: i for i, j in enumerate(Jdef)}
    x, y, z = P[:, 0], P[:, 1] + lo, P[:, 2]
    ax = np.abs(x)
    W = np.zeros((len(P), 19), dtype=np.float32)
    hd = smoothstep(-0.10, 0.14, (z - 0.20) * 0.65 + (y - 1.05) * 0.76)
    nk = smoothstep(-0.16, 0.10, (z - 0.14) * 0.50 + (y - 0.88) * 0.86) * (1.0 - hd)
    rest = 1.0 - hd - nk
    er = hd * smoothstep(1.48, 1.60, y) * smoothstep(0.22, 0.32, ax)
    jw = (hd - er) * smoothstep(1.16, 1.09, y) * smoothstep(0.54, 0.68, z) * smoothstep(0.18, 0.08, ax)
    W[:, idmap['ear0']] = np.where(x < 0, er, 0.0)
    W[:, idmap['ear1']] = np.where(x >= 0, er, 0.0)
    W[:, idmap['jaw']] = jw
    W[:, idmap['head']] = np.maximum(0.0, hd - er - jw)
    W[:, idmap['neck']] = nk
    tl = rest * smoothstep(-0.62, -0.74, z)
    W[:, idmap['tail']] = tl
    rest -= tl
    lg = rest * smoothstep(0.68, 0.34, y) * smoothstep(0.12, 0.24, ax)
    fr = smoothstep(-0.02, 0.18, z)
    bk = smoothstep(-0.08, -0.26, z)
    for mask, base_i in [(fr, 0), (bk, 2)]:
        l = lg * mask
        kn = smoothstep(0.42, 0.24, y)
        pw = smoothstep(0.18, 0.10, y)
        for side_i in (0, 1):
            ls = np.where((x < 0) if side_i == 0 else (x >= 0), l, 0.0)
            k = base_i + side_i
            W[:, idmap[f'hip{k}']]  = ls * (1.0 - kn)
            W[:, idmap[f'knee{k}']] = ls * kn * (1.0 - pw)
            W[:, idmap[f'paw{k}']]  = ls * kn * pw
        rest -= l
    W[:, idmap['body']] = np.maximum(0.0, rest)

    UV = compute_body_uvs(P, (0.0, 1.78), (-0.90, 0.96))
    J, WT = pack_weights(W)
    P, N, UV, J, WT, F = split_uv_seam(P, N, UV, J, WT, F)

    # 2048x2048 warm milk-chocolate / taupe-brown fur (RW6844-2_web.jpg!)
    SZ = 2048
    p3 = upsample_3d_field(build_3d_uv_grid(P, UV, F, res=128), SZ)
    px, py, pz = p3[..., 0], p3[..., 1] + lo, p3[..., 2]
    apx = np.abs(px)

    r = np.full((SZ, SZ), 126.0, dtype=np.float32)
    g = np.full((SZ, SZ), 92.0, dtype=np.float32)
    b = np.full((SZ, SZ), 62.0, dtype=np.float32)

    # Soft lighter sandy-tan muzzle bridge & cheek warmth (RW6844-2_web.jpg!)
    muzzle = smoothstep(0.54, 0.72, pz) * smoothstep(1.02, 1.18, py) * (1.0 - smoothstep(1.30, 1.40, py)) * (1.0 - smoothstep(0.14, 0.24, apx))
    r = r * (1 - muzzle * 0.85) + 196.0 * (muzzle * 0.85)
    g = g * (1 - muzzle * 0.85) + 162.0 * (muzzle * 0.85)
    b = b * (1 - muzzle * 0.85) + 122.0 * (muzzle * 0.85)

    # Darker espresso ear rims & soft eye-mask shading
    ear_rim = smoothstep(1.50, 1.62, py) * smoothstep(0.24, 0.34, apx)
    eye_sh = np.exp(-((apx - 0.195) / 0.09) ** 2 - ((py - 1.315) / 0.075) ** 2) * smoothstep(0.45, 0.62, pz)
    dk = np.clip(ear_rim * 0.62 + eye_sh * 0.45, 0.0, 1.0)
    r = r * (1 - dk) + 58.0 * dk
    g = g * (1 - dk) + 40.0 * dk
    b = b * (1 - dk) + 26.0 * dk

    # Directional painterly fur brushwork + soft crevice AO
    r, g, b = apply_painterly_fur(r, g, b, seed=404, strength=17.5, streak_px=22)
    ao = 0.80 + 0.20 * smoothstep(0.05, 0.55, py)
    r *= ao; g *= ao; b *= ao
    alb_img = Image.fromarray(np.stack([np.clip(r,0,255), np.clip(g,0,255), np.clip(b,0,255)], -1).astype(np.uint8), 'RGB')

    # Emerald-lime & warm amber-gold PCB circuits wrapping forehead, shoulders, back & chunky legs
    em_img = Image.new('RGB', (SZ, SZ), (0, 0, 0))
    ed = ImageDraw.Draw(em_img)
    LIME  = (62, 255, 86)
    AMBER = (255, 194, 52)
    # Forehead chevron trace
    mx, my = SZ // 2, int(SZ * 0.16)
    draw_pcb_trace(ed, [(mx, my + 80), (mx, my), (mx - 120, my - 90)], AMBER, width=11)
    draw_pcb_trace(ed, [(mx, my), (mx + 120, my - 90)], LIME, width=11)
    draw_hex_node(ed, mx, my, 26, AMBER)
    for sign in (-1, 1):
        cx = int(SZ * (0.5 + sign * 0.16))
        t1 = [(cx, int(SZ * 0.28)), (cx + sign * 90, int(SZ * 0.36)), (cx + sign * 90, int(SZ * 0.62)), (cx + sign * 42, int(SZ * 0.72))]
        t2 = [(cx + sign * 90, int(SZ * 0.48)), (cx + sign * 190, int(SZ * 0.52)), (cx + sign * 220, int(SZ * 0.66))]
        draw_pcb_trace(ed, t1, LIME, width=10)
        draw_pcb_trace(ed, t2, AMBER, width=8)
        draw_hex_node(ed, t1[1][0], t1[1][1], 24, AMBER)
        draw_hex_node(ed, t2[1][0], t2[1][1], 20, LIME)
        for px_i, py_i in [t1[0], t1[-1], t2[-1]]:
            draw_via_pad(ed, px_i, py_i, 16, LIME if py_i > SZ * 0.55 else AMBER)
    em_img = finalize_emissive(em_img)
    nrm_img = make_hq_fur_normal(SZ, streak_len=24, strength=2.8, seed=404)

    write_glb(
        out_path, 'BramCore', 'BramCoat',
        P, N, UV, J, WT, F, Jdef,
        img_to_jpeg_bytes(alb_img, 84),
        img_to_jpeg_bytes(em_img, 78),
        img_to_jpeg_bytes(nrm_img, 78),
        roughness=0.72
    )


# ===========================================================================
# 3. HAMSTER-EMILY (Syrian Golden Hamster — images.jpg)
# ===========================================================================
def build_hamster(out_path):
    def sdf(X, Y, Z):
        # Plush rounded pear-shaped adorable gamer hamster body
        belly = sd_ellipsoid(X, Y, Z, 0.0, 0.58, -0.05, 0.425, 0.375, 0.485)
        rump  = sd_ellipsoid(X, Y, Z, 0.0, 0.62, -0.26, 0.445, 0.385, 0.345)
        chest = sd_ellipsoid(X, Y, Z, 0.0, 0.56, 0.24, 0.365, 0.335, 0.305)
        body  = smin(smin(belly, rump, 0.14), chest, 0.14)

        # Big expressive round head + plush chubby cheek pouches + cute whisker pads
        skull   = sd_ellipsoid(X, Y, Z, 0.0, 0.80, 0.38, 0.355, 0.305, 0.32)
        cheek_l = sd_ellipsoid(X, Y, Z, -0.305, 0.705, 0.435, 0.218, 0.188, 0.198)
        cheek_r = sd_ellipsoid(X, Y, Z,  0.305, 0.705, 0.435, 0.218, 0.188, 0.198)
        snout   = sd_ellipsoid(X, Y, Z, 0.0, 0.725, 0.645, 0.162, 0.122, 0.138)
        wpad_l  = sd_ellipsoid(X, Y, Z, -0.052, 0.706, 0.742, 0.048, 0.040, 0.042)
        wpad_r  = sd_ellipsoid(X, Y, Z,  0.052, 0.706, 0.742, 0.048, 0.040, 0.042)
        head = smin(smin(skull, cheek_l, 0.10), cheek_r, 0.10)
        head = smin(head, snout, 0.065)
        head = smin(smin(head, wpad_l, 0.020), wpad_r, 0.020)

        # Soft recessed eye sockets
        for s in (-1.0, 1.0):
            sock = sd_sphere(X, Y, Z, s * 0.152, 0.870, 0.665, 0.062)
            head = smax(head, -sock, 0.028)

        # Refined rounded fuzzy cupped ears beside the "Meat" trucker hat
        for s in (-1.0, 1.0):
            ear_out = sd_ellipsoid(X, Y, Z, s * 0.258, 1.045, 0.285, 0.120, 0.128, 0.066)
            ear_in  = sd_sphere(X, Y, Z, s * 0.258, 1.045, 0.345, 0.074)
            ear = smax(ear_out, -ear_in, 0.022)
            head = smin(head, ear, 0.045)

        body = smin(body, head, 0.12)

        # Tiny articulated paws with rounded toes
        for s in (-1.0, 1.0):
            fleg = sd_round_cone(X, Y, Z, (s * 0.22, 0.36, 0.25), (s * 0.23, 0.11, 0.30), 0.115, 0.074)
            fpaw = sd_ellipsoid(X, Y, Z, s * 0.23, 0.078, 0.35, 0.085, 0.064, 0.112)
            fl = add_paw_toes(smin(fleg, fpaw, 0.038), X, Y, Z, s * 0.23, 0.062, 0.435, scale=0.92, count=3)
            body = smin(body, fl, 0.065)

            hleg = sd_round_cone(X, Y, Z, (s * 0.26, 0.38, -0.26), (s * 0.26, 0.11, -0.24), 0.135, 0.082)
            hpaw = sd_ellipsoid(X, Y, Z, s * 0.26, 0.078, -0.18, 0.092, 0.064, 0.122)
            hl = add_paw_toes(smin(hleg, hpaw, 0.038), X, Y, Z, s * 0.26, 0.062, -0.090, scale=0.96, count=3)
            body = smin(body, hl, 0.065)

        tail = sd_sphere(X, Y, Z, 0.0, 0.44, -0.58, 0.095)
        body = smin(body, tail, 0.05)
        return body

    P, F = surface_nets(sdf, ((-0.58, 0.58), (0.0, 1.24), (-0.74, 0.88)), res=(56, 58, 70))
    P, lo = shift_feet_to_zero(P)
    F = ensure_outward_winding(P, F, lambda x, y, z: sdf(x, y + lo, z))
    N = compute_normals(P, F)

    Jdef = [
        ('body', -1, 0.0, 0.0, 0.0),
        ('neck',  0, 0.0, 0.68 - lo, 0.24),
        ('head',  1, 0.0, 0.78 - lo, 0.38),
        ('jaw',   2, 0.0, 0.68 - lo, 0.56),
        ('ear0',  2, -0.258, 1.04 - lo, 0.285),
        ('ear1',  2,  0.258, 1.04 - lo, 0.285),
        ('hip0',  0, -0.22, 0.36 - lo, 0.25),
        ('knee0', 6, -0.23, 0.22 - lo, 0.28),
        ('paw0',  7, -0.23, 0.10 - lo, 0.33),
        ('hip1',  0,  0.22, 0.36 - lo, 0.25),
        ('knee1', 9,  0.23, 0.22 - lo, 0.28),
        ('paw1', 10,  0.23, 0.10 - lo, 0.33),
        ('hip2',  0, -0.26, 0.38 - lo, -0.26),
        ('knee2',12, -0.26, 0.22 - lo, -0.25),
        ('paw2', 13, -0.26, 0.10 - lo, -0.20),
        ('hip3',  0,  0.26, 0.38 - lo, -0.26),
        ('knee3',15,  0.26, 0.22 - lo, -0.25),
        ('paw3', 16,  0.26, 0.10 - lo, -0.20),
        ('tail',  0,  0.0, 0.44 - lo, -0.56),
    ]
    idmap = {j[0]: i for i, j in enumerate(Jdef)}
    x, y, z = P[:, 0], P[:, 1] + lo, P[:, 2]
    ax = np.abs(x)
    W = np.zeros((len(P), 19), dtype=np.float32)
    hd = smoothstep(-0.08, 0.12, (z - 0.32) * 0.78 + (y - 0.74) * 0.62)
    nk = smoothstep(-0.14, 0.08, (z - 0.20) * 0.55 + (y - 0.64) * 0.80) * (1.0 - hd)
    rest = 1.0 - hd - nk
    er = hd * smoothstep(0.95, 1.04, y) * smoothstep(0.14, 0.22, ax)
    jw = (hd - er) * smoothstep(0.72, 0.66, y) * smoothstep(0.54, 0.64, z) * smoothstep(0.18, 0.08, ax)
    W[:, idmap['ear0']] = np.where(x < 0, er, 0.0)
    W[:, idmap['ear1']] = np.where(x >= 0, er, 0.0)
    W[:, idmap['jaw']] = jw
    W[:, idmap['head']] = np.maximum(0.0, hd - er - jw)
    W[:, idmap['neck']] = nk
    tl = rest * smoothstep(-0.46, -0.56, z)
    W[:, idmap['tail']] = tl
    rest -= tl
    lg = rest * smoothstep(0.42, 0.20, y) * smoothstep(0.08, 0.18, ax)
    fr = smoothstep(0.0, 0.16, z)
    bk = smoothstep(-0.04, -0.18, z)
    for mask, base_i in [(fr, 0), (bk, 2)]:
        l = lg * mask
        kn = smoothstep(0.28, 0.18, y)
        pw = smoothstep(0.15, 0.08, y)
        for side_i in (0, 1):
            ls = np.where((x < 0) if side_i == 0 else (x >= 0), l, 0.0)
            k = base_i + side_i
            W[:, idmap[f'hip{k}']]  = ls * (1.0 - kn)
            W[:, idmap[f'knee{k}']] = ls * kn * (1.0 - pw)
            W[:, idmap[f'paw{k}']]  = ls * kn * pw
        rest -= l
    W[:, idmap['body']] = np.maximum(0.0, rest)

    UV = compute_body_uvs(P, (0.0, 1.18), (-0.70, 0.84))
    J, WT = pack_weights(W)
    P, N, UV, J, WT, F = split_uv_seam(P, N, UV, J, WT, F)

    # 2048x2048 EXACT 3D-projected Syrian golden hamster markings (images.jpg!)
    SZ = 2048
    p3 = upsample_3d_field(build_3d_uv_grid(P, UV, F, res=128), SZ)
    px, py, pz = p3[..., 0], p3[..., 1] + lo, p3[..., 2]
    apx = np.abs(px)

    # Warm golden-cinnamon/ginger coat
    r = np.full((SZ, SZ), 214.0, dtype=np.float32)
    g = np.full((SZ, SZ), 138.0, dtype=np.float32)
    b = np.full((SZ, SZ), 66.0, dtype=np.float32)
    dorsal = smoothstep(0.60, 0.92, py) * (1.0 - smoothstep(0.16, 0.34, apx))
    r = r * (1 - dorsal * 0.36) + 172.0 * (dorsal * 0.36)
    g = g * (1 - dorsal * 0.36) + 92.0 * (dorsal * 0.36)
    b = b * (1 - dorsal * 0.36) + 32.0 * (dorsal * 0.36)

    # White belly + crisp white collar band + white muzzle/chin/paws (exact 3D coords!)
    belly_w  = smoothstep(0.42, 0.24, py)
    collar_w = np.exp(-((pz - 0.24) / 0.065) ** 2) * smoothstep(0.18, 0.28, apx) * (1.0 - smoothstep(0.76, 0.92, py))
    muzzle_w = smoothstep(0.62, 0.72, pz) * smoothstep(0.76, 0.62, py)
    white_m = np.clip(np.maximum(belly_w, np.maximum(collar_w * 0.92, muzzle_w * 0.92)), 0.0, 1.0)
    r = r * (1 - white_m) + 250.0 * white_m
    g = g * (1 - white_m) + 244.0 * white_m
    b = b * (1 - white_m) + 234.0 * white_m

    # Iconic DARK ESPRESSO cheek-flash stripes sweeping behind cheeks/below ears (images.jpg!)
    stripe_m = np.exp(-((pz - 0.31) / 0.058) ** 2) * smoothstep(0.20, 0.30, apx) * smoothstep(0.40, 0.54, py) * (1.0 - smoothstep(0.88, 0.96, py))
    r = r * (1 - stripe_m * 0.88) + 36.0 * (stripe_m * 0.88)
    g = g * (1 - stripe_m * 0.88) + 24.0 * (stripe_m * 0.88)
    b = b * (1 - stripe_m * 0.88) + 18.0 * (stripe_m * 0.88)

    # DARK CHARCOAL-BROWN rounded fuzzy cupped ears (lighter inner rim!)
    ear_m = smoothstep(0.88, 0.96, py) * smoothstep(0.15, 0.21, apx)
    ear_in = ear_m * smoothstep(0.29, 0.34, pz) * 0.35
    r = r * (1 - ear_m * 0.88) + 54.0 * (ear_m * 0.88) + ear_in * 72.0
    g = g * (1 - ear_m * 0.88) + 46.0 * (ear_m * 0.88) + ear_in * 62.0
    b = b * (1 - ear_m * 0.88) + 42.0 * (ear_m * 0.88) + ear_in * 58.0

    # Cute tiny pink-tinted paws
    paw_m = smoothstep(0.14, 0.06, py)
    r = r * (1 - paw_m * 0.55) + 238.0 * (paw_m * 0.55)
    g = g * (1 - paw_m * 0.55) + 194.0 * (paw_m * 0.55)
    b = b * (1 - paw_m * 0.55) + 186.0 * (paw_m * 0.55)

    r, g, b = apply_painterly_fur(r, g, b, seed=202, strength=14.5, streak_px=16)
    ao = 0.86 + 0.14 * smoothstep(0.05, 0.45, py)
    r *= ao; g *= ao; b *= ao
    alb_img = Image.fromarray(np.stack([np.clip(r,0,255), np.clip(g,0,255), np.clip(b,0,255)], -1).astype(np.uint8), 'RGB')

    # Crisp cyan/magenta/lime flank PCB traces (chest & face kept 100% clean!)
    em_img = Image.new('RGB', (SZ, SZ), (0, 0, 0))
    ed = ImageDraw.Draw(em_img)
    CYAN = (0, 244, 255)
    MAG  = (255, 62, 202)
    LIME = (64, 255, 118)
    for sign in (-1, 1):
        cx = int(SZ * (0.5 + sign * 0.18))
        h1 = [(cx, int(SZ * 0.22)), (cx + sign * 88, int(SZ * 0.30)), (cx + sign * 88, int(SZ * 0.50)), (cx + sign * 48, int(SZ * 0.58))]
        h2 = [(cx + sign * 88, int(SZ * 0.38)), (cx + sign * 176, int(SZ * 0.42)), (cx + sign * 176, int(SZ * 0.56))]
        h3 = [(cx + sign * 36, int(SZ * 0.32)), (cx + sign * 124, int(SZ * 0.24)), (cx + sign * 184, int(SZ * 0.28))]
        draw_pcb_trace(ed, h1, CYAN, width=9)
        draw_pcb_trace(ed, h2, LIME, width=8)
        draw_pcb_trace(ed, h3, MAG, width=7)
        draw_hex_node(ed, h1[1][0], h1[1][1], 24, LIME)
        draw_hex_node(ed, h2[1][0], h2[1][1], 20, CYAN)
        for px_i, py_i in [h1[0], h1[-1], h2[-1], h3[-1]]:
            draw_via_pad(ed, px_i, py_i, 16, MAG if py_i < SZ * 0.35 else CYAN)
    em_img = finalize_emissive(em_img)
    nrm_img = make_hq_fur_normal(SZ, streak_len=16, strength=1.8, seed=202)

    write_glb(
        out_path, 'HamsterEmily', 'HamsterCoat',
        P, N, UV, J, WT, F, Jdef,
        img_to_jpeg_bytes(alb_img, 84),
        img_to_jpeg_bytes(em_img, 78),
        img_to_jpeg_bytes(nrm_img, 78),
        roughness=0.62
    )


# ===========================================================================
# 4. SPIKE-NODE (African Pygmy Hedgehog — DSC_6835-scaled.jpg, 520 Quills!)
# ===========================================================================
def add_dense_quills(P_body, N_body, UV_body, J_body, W_body, F_body, body_lo, count=520):
    rng = np.random.default_rng(303)
    v_off = len(P_body)
    cx, cy, cz = 0.0, 0.56 - body_lo, -0.06
    rx, ry, rz = 0.395, 0.335, 0.445
    n_sides = 5
    q_verts, q_norms, q_uvs, q_j, q_w, q_f = [], [], [], [], [], []
    made = 0
    for i in range(count * 3):
        if made >= count:
            break
        t = (i + 0.5) / (count * 3)
        phi = math.acos(max(-1.0, 1.0 - 1.48 * t))
        theta = i * 2.39996323
        nx = math.sin(phi) * math.cos(theta)
        ny = math.cos(phi)
        nz = math.sin(phi) * math.sin(theta)
        if nz > 0.34 or ny < -0.10:
            continue
        bx = cx + nx * rx * 0.91
        by = cy + ny * ry * 0.91
        bz = cz + nz * rz * 0.91
        dx = nx * 0.64 + rng.uniform(-0.08, 0.08)
        dy = ny * 0.54 + 0.12 + rng.uniform(-0.06, 0.06)
        dz = nz * 0.26 - 0.80 + rng.uniform(-0.08, 0.08)
        dl = math.sqrt(dx * dx + dy * dy + dz * dz)
        dirv = np.array([dx / dl, dy / dl, dz / dl], dtype=np.float32)
        ref = np.array([0.0, 1.0, 0.0]) if abs(dirv[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
        u_ax = np.cross(dirv, ref); u_ax /= np.linalg.norm(u_ax) + 1e-8
        v_ax = np.cross(dirv, u_ax)
        q_len = float(rng.uniform(0.18, 0.28))
        q_rad = float(rng.uniform(0.020, 0.034))
        base = np.array([bx, by, bz], dtype=np.float32)
        tip = base + dirv * q_len
        base_idx = v_off
        for k in range(n_sides):
            ang = 2.0 * math.pi * k / n_sides
            off = (math.cos(ang) * u_ax + math.sin(ang) * v_ax) * q_rad
            q_verts.append(base + off)
            q_norms.append(off / (np.linalg.norm(off) + 1e-8))
            q_uvs.append([0.10 + 0.80 * (k / n_sides), 0.02])
            q_j.append([0, 0, 0, 0]); q_w.append([1.0, 0.0, 0.0, 0.0])
        q_verts.append(tip); q_norms.append(dirv)
        # ~33% glowing neon-green/cyan fiber-optic quill tips!
        u_tip = 0.94 if (made % 6 == 0) else (0.84 if (made % 6 == 3) else 0.50)
        q_uvs.append([u_tip, 0.115])
        q_j.append([0, 0, 0, 0]); q_w.append([1.0, 0.0, 0.0, 0.0])
        tip_idx = base_idx + n_sides
        for k in range(n_sides):
            q_f.append([base_idx + k, base_idx + ((k + 1) % n_sides), tip_idx])
        v_off += n_sides + 1
        made += 1
    print(f"  Added {made} dense sculpted quills ({len(q_f)} tris)")
    return (
        np.vstack([P_body, np.array(q_verts, np.float32)]),
        np.vstack([N_body, np.array(q_norms, np.float32)]),
        np.vstack([UV_body, np.array(q_uvs, np.float32)]),
        np.vstack([J_body, np.array(q_j, np.uint8)]),
        np.vstack([W_body, np.array(q_w, np.float32)]),
        np.vstack([F_body, np.array(q_f, np.uint32)]),
    )

def build_hedgehog(out_path):
    def sdf(X, Y, Z):
        body_main = sd_ellipsoid(X, Y, Z, 0.0, 0.50, -0.06, 0.395, 0.335, 0.445)
        rump      = sd_ellipsoid(X, Y, Z, 0.0, 0.52, -0.26, 0.385, 0.315, 0.305)
        body      = smin(body_main, rump, 0.12)

        # Cute compact African pygmy hedgehog head + short soft snout
        head    = sd_ellipsoid(X, Y, Z, 0.0, 0.525, 0.30, 0.295, 0.245, 0.275)
        snout   = sd_round_cone(X, Y, Z, (0.0, 0.485, 0.42), (0.0, 0.452, 0.675), 0.178, 0.062)
        cheek_l = sd_ellipsoid(X, Y, Z, -0.178, 0.48, 0.38, 0.118, 0.098, 0.118)
        cheek_r = sd_ellipsoid(X, Y, Z,  0.178, 0.48, 0.38, 0.118, 0.098, 0.118)
        head = smin(head, snout, 0.075)
        head = smin(smin(head, cheek_l, 0.05), cheek_r, 0.05)

        for s in (-1.0, 1.0):
            sock = sd_sphere(X, Y, Z, s * 0.118, 0.572, 0.535, 0.048)
            head = smax(head, -sock, 0.022)

        for s in (-1.0, 1.0):
            ear_out = sd_ellipsoid(X, Y, Z, s * 0.232, 0.715, 0.275, 0.098, 0.110, 0.052)
            ear_in  = sd_sphere(X, Y, Z, s * 0.232, 0.715, 0.325, 0.058)
            ear = smax(ear_out, -ear_in, 0.018)
            head = smin(head, ear, 0.04)

        body = smin(body, head, 0.12)

        # Tiny sculpted taupe-grey paws with toes
        for s in (-1.0, 1.0):
            fleg = sd_round_cone(X, Y, Z, (s * 0.21, 0.30, 0.22), (s * 0.22, 0.09, 0.26), 0.088, 0.058)
            fpaw = sd_ellipsoid(X, Y, Z, s * 0.22, 0.064, 0.31, 0.068, 0.050, 0.096)
            fl = add_paw_toes(smin(fleg, fpaw, 0.03), X, Y, Z, s * 0.22, 0.050, 0.382, scale=0.72, count=3)
            body = smin(body, fl, 0.055)

            hleg = sd_round_cone(X, Y, Z, (s * 0.23, 0.31, -0.24), (s * 0.23, 0.09, -0.22), 0.096, 0.062)
            hpaw = sd_ellipsoid(X, Y, Z, s * 0.23, 0.064, -0.17, 0.072, 0.050, 0.102)
            hl = add_paw_toes(smin(hleg, hpaw, 0.03), X, Y, Z, s * 0.23, 0.050, -0.092, scale=0.75, count=3)
            body = smin(body, hl, 0.055)

        tail = sd_sphere(X, Y, Z, 0.0, 0.34, -0.52, 0.065)
        body = smin(body, tail, 0.04)
        return body

    P, F = surface_nets(sdf, ((-0.52, 0.52), (0.0, 0.94), (-0.66, 0.88)), res=(54, 52, 70))
    P, lo = shift_feet_to_zero(P)
    F = ensure_outward_winding(P, F, lambda x, y, z: sdf(x, y + lo, z))
    N = compute_normals(P, F)

    Jdef = [
        ('body', -1, 0.0, 0.0, 0.0),
        ('neck',  0, 0.0, 0.49 - lo, 0.18),
        ('head',  1, 0.0, 0.51 - lo, 0.30),
        ('jaw',   2, 0.0, 0.43 - lo, 0.52),
        ('ear0',  2, -0.232, 0.715 - lo, 0.275),
        ('ear1',  2,  0.232, 0.715 - lo, 0.275),
        ('hip0',  0, -0.21, 0.30 - lo, 0.22),
        ('knee0', 6, -0.22, 0.18 - lo, 0.24),
        ('paw0',  7, -0.22, 0.08 - lo, 0.29),
        ('hip1',  0,  0.21, 0.30 - lo, 0.22),
        ('knee1', 9,  0.22, 0.18 - lo, 0.24),
        ('paw1', 10,  0.22, 0.08 - lo, 0.29),
        ('hip2',  0, -0.23, 0.31 - lo, -0.24),
        ('knee2',12, -0.23, 0.18 - lo, -0.23),
        ('paw2', 13, -0.23, 0.08 - lo, -0.19),
        ('hip3',  0,  0.23, 0.31 - lo, -0.24),
        ('knee3',15,  0.23, 0.18 - lo, -0.23),
        ('paw3', 16,  0.23, 0.08 - lo, -0.19),
        ('tail',  0,  0.0, 0.34 - lo, -0.50),
    ]
    idmap = {j[0]: i for i, j in enumerate(Jdef)}
    x, y, z = P[:, 0], P[:, 1] + lo, P[:, 2]
    ax = np.abs(x)
    W = np.zeros((len(P), 19), dtype=np.float32)
    hd = smoothstep(0.18, 0.34, z)
    nk = smoothstep(0.08, 0.20, z) * (1.0 - hd)
    rest = 1.0 - hd - nk
    er = hd * smoothstep(0.64, 0.72, y) * smoothstep(0.14, 0.20, ax)
    jw = (hd - er) * smoothstep(0.47, 0.41, y) * smoothstep(0.46, 0.62, z) * smoothstep(0.14, 0.06, ax)
    W[:, idmap['ear0']] = np.where(x < 0, er, 0.0)
    W[:, idmap['ear1']] = np.where(x >= 0, er, 0.0)
    W[:, idmap['jaw']] = jw
    W[:, idmap['head']] = np.maximum(0.0, hd - er - jw)
    W[:, idmap['neck']] = nk
    tl = rest * smoothstep(-0.44, -0.54, z)
    W[:, idmap['tail']] = tl
    rest -= tl
    lg = rest * smoothstep(0.34, 0.16, y) * smoothstep(0.08, 0.16, ax)
    fr = smoothstep(0.0, 0.14, z)
    bk = smoothstep(-0.04, -0.16, z)
    for mask, base_i in [(fr, 0), (bk, 2)]:
        l = lg * mask
        kn = smoothstep(0.24, 0.15, y)
        pw = smoothstep(0.13, 0.07, y)
        for side_i in (0, 1):
            ls = np.where((x < 0) if side_i == 0 else (x >= 0), l, 0.0)
            k = base_i + side_i
            W[:, idmap[f'hip{k}']]  = ls * (1.0 - kn)
            W[:, idmap[f'knee{k}']] = ls * kn * (1.0 - pw)
            W[:, idmap[f'paw{k}']]  = ls * kn * pw
        rest -= l
    W[:, idmap['body']] = np.maximum(0.0, rest)

    UV = compute_body_uvs(P, (0.0, 0.90), (-0.64, 0.84), uv_v_max=0.98)
    UV[:, 1] = 0.16 + UV[:, 1] * 0.82
    J, WT = pack_weights(W)
    P, N, UV, J, WT, F = split_uv_seam(P, N, UV, J, WT, F)

    # Save body-only 3D field before attaching quills so face mask paints ONLY body!
    SZ = 2048
    p3 = upsample_3d_field(build_3d_uv_grid(P, UV, F, res=128), SZ)
    px, py, pz = p3[..., 0], p3[..., 1] + lo, p3[..., 2]
    apx = np.abs(px)

    # Attach 520 dense salt-and-pepper banded quills!
    P, N, UV, J, WT, F = add_dense_quills(P, N, UV, J, WT, F, lo, count=520)

    vv = np.linspace(0.0, 1.0, SZ, dtype=np.float32)[:, None]

    # Espresso under-mantle
    r = np.full((SZ, SZ), 78.0, dtype=np.float32)
    g = np.full((SZ, SZ), 64.0, dtype=np.float32)
    b = np.full((SZ, SZ), 52.0, dtype=np.float32)

    # Crisp snowy-white forehead brow halo, fluffy white cheeks & white belly (DSC_6835-scaled.jpg!)
    belly_w  = smoothstep(0.36, 0.22, py)
    cheeks_w = smoothstep(0.26, 0.36, pz) * smoothstep(0.68, 0.58, py)
    brow_w   = smoothstep(0.30, 0.40, pz) * smoothstep(0.46, 0.58, py) * (1.0 - smoothstep(0.66, 0.72, py))
    white_m = np.clip(np.maximum(belly_w, np.maximum(cheeks_w, brow_w)), 0.0, 1.0)
    r = r * (1 - white_m) + 244.0 * white_m
    g = g * (1 - white_m) + 240.0 * white_m
    b = b * (1 - white_m) + 232.0 * white_m

    # Crisp dark charcoal-brown mask strictly on nose bridge & tight eye rims (keeping white halo bright!)
    bridge_m = smoothstep(0.54, 0.60, pz) * (1.0 - smoothstep(0.055, 0.095, apx)) * smoothstep(0.58, 0.48, py)
    eye_m = np.exp(-((apx - 0.118) / 0.042) ** 2 - ((py - 0.562) / 0.038) ** 2) * smoothstep(0.42, 0.48, pz)
    mask_dk = np.clip(np.maximum(bridge_m, eye_m * 0.85), 0.0, 1.0)
    r = r * (1 - mask_dk * 0.88) + 52.0 * (mask_dk * 0.88)
    g = g * (1 - mask_dk * 0.88) + 44.0 * (mask_dk * 0.88)
    b = b * (1 - mask_dk * 0.88) + 40.0 * (mask_dk * 0.88)

    # Dark charcoal-grey velvety rounded ears!
    ear_m = smoothstep(0.60, 0.67, py) * smoothstep(0.15, 0.21, apx) * smoothstep(0.14, 0.22, pz)
    r = r * (1 - ear_m * 0.88) + 58.0 * (ear_m * 0.88)
    g = g * (1 - ear_m * 0.88) + 54.0 * (ear_m * 0.88)
    b = b * (1 - ear_m * 0.88) + 52.0 * (ear_m * 0.88)

    # Subtle taupe-grey paws
    paw_m = smoothstep(0.14, 0.06, py)
    r = r * (1 - paw_m * 0.70) + 128.0 * (paw_m * 0.70)
    g = g * (1 - paw_m * 0.70) + 114.0 * (paw_m * 0.70)
    b = b * (1 - paw_m * 0.70) + 104.0 * (paw_m * 0.70)

    # Salt-and-pepper banded quill strip (glTF top-down V in [0.0, 0.14])
    q_zone = vv < 0.14
    qt = np.clip(vv / 0.12, 0.0, 1.0)
    qr = 46.0 * (1 - smoothstep(0.56, 0.90, qt)) + 246.0 * smoothstep(0.56, 0.90, qt)
    qg = 38.0 * (1 - smoothstep(0.56, 0.90, qt)) + 240.0 * smoothstep(0.56, 0.90, qt)
    qb = 32.0 * (1 - smoothstep(0.56, 0.90, qt)) + 228.0 * smoothstep(0.56, 0.90, qt)
    mid = np.exp(-((qt - 0.48) / 0.14) ** 2)
    qr *= (1.0 - 0.58 * mid); qg *= (1.0 - 0.58 * mid); qb *= (1.0 - 0.58 * mid)
    r_fur, g_fur, b_fur = apply_painterly_fur(r, g, b, seed=303, strength=14.0, streak_px=15)
    r = np.where(q_zone, qr, r_fur)
    g = np.where(q_zone, qg, g_fur)
    b = np.where(q_zone, qb, b_fur)
    alb_img = Image.fromarray(np.stack([np.clip(r,0,255), np.clip(g,0,255), np.clip(b,0,255)], -1).astype(np.uint8), 'RGB')

    # Dual-tone neon-green & cyan fiber-optic PCB circuits + glowing quill tips
    em_img = Image.new('RGB', (SZ, SZ), (0, 0, 0))
    ed = ImageDraw.Draw(em_img)
    LIME = (62, 255, 118)
    CYAN = (0, 245, 255)
    for sign in (-1, 1):
        cx = int(SZ * (0.5 + sign * 0.19))
        s1 = [(cx, int(SZ * 0.18)), (cx + sign * 84, int(SZ * 0.30)), (cx + sign * 84, int(SZ * 0.56)), (cx, int(SZ * 0.66))]
        s2 = [(cx + sign * 84, int(SZ * 0.42)), (cx + sign * 172, int(SZ * 0.46)), (cx + sign * 204, int(SZ * 0.54))]
        s3 = [(cx + sign * 84, int(SZ * 0.30)), (cx + sign * 160, int(SZ * 0.24)), (cx + sign * 208, int(SZ * 0.30))]
        draw_pcb_trace(ed, s1, LIME, width=9)
        draw_pcb_trace(ed, s2, CYAN, width=8)
        draw_pcb_trace(ed, s3, CYAN, width=7)
        draw_hex_node(ed, s1[1][0], s1[1][1], 24, CYAN)
        draw_hex_node(ed, s1[2][0], s1[2][1], 22, LIME)
        for px_i, py_i in [s1[0], s1[-1], s2[-1], s3[-1]]:
            draw_via_pad(ed, px_i, py_i, 16, CYAN if py_i < SZ * 0.45 else LIME)
    gy_tip = int(0.115 * SZ)
    ed.rectangle([int(0.89 * SZ), gy_tip - 40, int(0.995 * SZ), gy_tip + 40], fill=(78, 255, 138))
    ed.rectangle([int(0.79 * SZ), gy_tip - 40, int(0.885 * SZ), gy_tip + 40], fill=(0, 245, 255))
    em_img = finalize_emissive(em_img)
    nrm_img = make_hq_fur_normal(SZ, streak_len=18, strength=2.2, seed=303)

    write_glb(
        out_path, 'SpikeNode', 'SpikeCoat',
        P, N, UV, J, WT, F, Jdef,
        img_to_jpeg_bytes(alb_img, 84),
        img_to_jpeg_bytes(em_img, 78),
        img_to_jpeg_bytes(nrm_img, 78),
        roughness=0.64
    )


if __name__ == '__main__':
    print("Reinventing Getty-Spaghetti (2048x2048 PBR)...")
    build_cat('models/critters/gettyspaghetti-meshy.glb')
    print("Reinventing Bram-Core (brand-new ground-up bear cub, 2048x2048 PBR)...")
    build_bear('models/critters/bramcore-meshy.glb')
    print("Reinventing Hamster-Emily (Syrian golden hamster, 2048x2048 PBR)...")
    build_hamster('models/critters/hamster-meshy.glb')
    print("Reinventing Spike-Node (African pygmy hedgehog, 520 quills, 2048x2048 PBR)...")
    build_hedgehog('models/critters/spikenode-meshy.glb')
    print("ALL FOUR REINVENTED!")
