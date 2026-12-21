"""Dump the real bone influences around the muzzle/nose seam."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector

mod = sys.argv[sys.argv.index('--species')+1]
fur = sys.argv[sys.argv.index('--fur')+1] if '--fur' in sys.argv else None
m = __import__(mod)
ob, extras = m.build(fur)
arm = extras[0]

me = ob.data
gi = {vg.index: vg.name for vg in ob.vertex_groups}
bone_names = {b.name for b in arm.pose.bones}

# forward-most vertices = nose tip; the band behind it = muzzle seam
ys = [v.co.y for v in me.vertices]
ymax = max(ys)
nose = [v for v in me.vertices if v.co.y > ymax - 0.012]
seam = [v for v in me.vertices if ymax - 0.055 < v.co.y <= ymax - 0.020]

def profile(verts, label):
    tally = {}
    for v in verts:
        tot = sum(g.weight for g in v.groups if gi.get(g.group) in bone_names) or 1.0
        for g in v.groups:
            n = gi.get(g.group)
            if n in bone_names and g.weight > 0.001:
                tally[n] = tally.get(n, 0.0) + g.weight / tot
    n = len(verts) or 1
    print(f"  {label} ({len(verts)} verts)")
    for k, w in sorted(tally.items(), key=lambda kv: -kv[1]):
        print(f"      {k:10s} mean weight {w/n:.3f}")

print(f"=== {mod} muzzle/nose seam ===")
profile(nose, 'NOSE TIP')
profile(seam, 'MUZZLE SEAM')

# are the two driven by DIFFERENT bones? that is what creates relative slide
def dom(verts):
    t = {}
    for v in verts:
        best, bw = None, 0
        for g in v.groups:
            n = gi.get(g.group)
            if n in bone_names and g.weight > bw: best, bw = n, g.weight
        if best: t[best] = t.get(best, 0) + 1
    return t
dn, ds = dom(nose), dom(seam)
print(f"  dominant bone - nose: {dn}")
print(f"  dominant bone - seam: {ds}")
shared = set(dn) & set(ds)
print(f"  -> {'SHARED dominant bone: ' + ','.join(shared) if shared else 'DIFFERENT dominant bones - this is the slide'}")

# is the chain rigid? check which bones the clips actually keyframe
for act in bpy.data.actions:
    moved = sorted({fc.data_path.split('"')[1] for fc in act.fcurves if '"' in fc.data_path})
    if act.name in ('sniff','walk'):
        print(f"  clip '{act.name}' keyframes bones: {moved}")
