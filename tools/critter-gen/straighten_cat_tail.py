#!/usr/bin/env python3
"""
In-place targeted edit for models/critters/gettyspaghetti-meshy.glb:
Straightens the existing ringed tabby tail straight up vertically in the air
while preserving 100% of vertices, triangles, UVs, skeleton, weights, and textures.
"""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from enhance_existing_quad import (
    read_glb_raw, get_accessor_array, write_glb_inplace, recompute_normals_keep_quills
)


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-12), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def straighten_tail(path='models/critters/gettyspaghetti-meshy.glb'):
    gltf, bin_buf = read_glb_raw(path)
    prim = gltf['meshes'][0]['primitives'][0]
    P = get_accessor_array(gltf, bin_buf, prim['attributes']['POSITION'], writable=False)
    N = get_accessor_array(gltf, bin_buf, prim['attributes']['NORMAL'], writable=False)
    F = get_accessor_array(gltf, bin_buf, prim['indices'], writable=False).reshape(-1, 3)

    P2 = P.copy()
    x, y, z = P2[:, 0], P2[:, 1], P2[:, 2]

    # Measure original tail centerline curve z_old(y) strictly on rear tail vertices
    tail_mask = (z < -0.49) & (y > 0.86)
    ys_sample = np.linspace(0.90, 1.72, 24)
    z_curve = []
    for y0 in ys_sample:
        s = tail_mask & (np.abs(y - y0) < 0.055)
        if np.sum(s) >= 6:
            z_curve.append(float(np.mean(z[s])))
        else:
            z_curve.append(z_curve[-1] if z_curve else -0.58)
    z_curve = np.array(z_curve, dtype=np.float32)

    # Target straight vertical tail shaft at z_target = -0.59 (tiny graceful 0.02 tip curve)
    z_base = -0.59
    t_h = np.clip((y - 0.90) / (1.74 - 0.90), 0.0, 1.0)
    z_old = np.interp(y, ys_sample, z_curve).astype(np.float32)
    z_target = z_base - 0.015 * (t_h ** 2)  # straight up with whisper-soft tip poise

    # Smooth blend weight over the rump-to-tail transition (zero kink or pinch!)
    w = smoothstep(-0.48, -0.60, z) * smoothstep(0.84, 1.04, y)
    # Apply gentle extra upright extension so the proud tail reads clearly straight & tall
    dz = (z_target - z_old) * w
    dy = (0.14 * (t_h ** 1.15)) * w

    P2[:, 2] += dz
    P2[:, 1] += dy

    N2 = recompute_normals_keep_quills(P2, F, N)

    # Keep all embedded images untouched
    sz = write_glb_inplace(path, gltf, bin_buf, P2, N2, {})
    t2 = P2[(P2[:, 2] < -0.49) & (P2[:, 1] > 0.86)]
    print(f"STRAIGHTENED {path}: {sz/1024:.1f} KB | verts={len(P2)} tris={len(F)}")
    print(f"  New tail height: Y=[{t2[:,1].min():.3f}, {t2[:,1].max():.3f}]")
    for y0 in [0.95, 1.15, 1.35, 1.55, 1.75]:
        s = t2[np.abs(t2[:, 1] - y0) < 0.06]
        if len(s):
            print(f"    y≈{y0:.2f}: z_mean={s[:,2].mean():+.3f} (n={len(s)})")


if __name__ == '__main__':
    straighten_tail()
