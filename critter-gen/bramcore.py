"""BRAM-CORE - brown bear cub (Ursus arctos), spring cub ~6 months.

Cub anatomy vs adult, which is what the proportions below encode:
  * cranium LARGE relative to the body; muzzle SHORT and broad (an adult's
    muzzle is long and the profile flatter) - the main cub tell
  * ears large, rounded, set wide and high
  * shoulder hump present but modest
  * short thick plantigrade limbs, broad paws, visible claws
  * stocky barrel, tiny tail
Reference: shoulder height 0.50 m, head-and-body 0.80 m.
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from critterlib import (reset_scene, skeleton_mesh, mark_root, finish, smooth_mesh,
                        uv_unwrap, fur_material, assign, export_glb, tri_count, dims,
                        paint_coat, add_eye, add_nose, add_claws, rig_and_animate,
                        tag_rigid, join_into, pin_snout,
                        tech_material, paint_tech, tech_report,
                        bake_emissive, attach_emissive, glow_shell, band, box_field, seg_frame,
                        ring, blob, shell, along, seg_param)

def build(fur_normal=None):
    reset_scene()
    J = {
        'rump':   (0.000,-0.205,0.368,0.136),
        'loin':    (0.000,-0.095,0.360,0.128), 'mid':    (0.000, 0.015,0.362,0.140),
        'withers': (0.000, 0.130,0.365,0.142), 'neck1':  (0.000, 0.205,0.378,0.112),
        'neck2':   (0.000, 0.262,0.398,0.098), 'skullb': (0.000, 0.318,0.420,0.098),
        'skullm':  (0.000, 0.368,0.412,0.088), 'muzzle': (0.000, 0.408,0.388,0.056),
        'nose':    (0.000, 0.438,0.380,0.038),
    }
    B=[('rump','loin'),('loin','mid'),('mid','withers'),
       ('withers','neck1'),('neck1','neck2'),('neck2','skullb'),('skullb','skullm'),
       ('skullm','muzzle'),('muzzle','nose')]
    for s in (-1,1):
        t='L' if s<0 else 'R'
        J[f'fsho{t}']=(s*0.098, 0.125,0.318,0.068); J[f'felb{t}']=(s*0.102, 0.125,0.215,0.058)
        J[f'fwri{t}']=(s*0.102, 0.135,0.098,0.048); J[f'fpaw{t}']=(s*0.102, 0.168,0.032,0.058)
        B+=[('withers',f'fsho{t}'),(f'fsho{t}',f'felb{t}'),(f'felb{t}',f'fwri{t}'),(f'fwri{t}',f'fpaw{t}')]
        J[f'hhip{t}']=(s*0.112,-0.182,0.318,0.082); J[f'hkne{t}']=(s*0.116,-0.175,0.215,0.064)
        J[f'hhoc{t}']=(s*0.116,-0.190,0.098,0.050); J[f'hpaw{t}']=(s*0.116,-0.148,0.032,0.062)
        B+=[('loin',f'hhip{t}'),(f'hhip{t}',f'hkne{t}'),(f'hkne{t}',f'hhoc{t}'),(f'hhoc{t}',f'hpaw{t}')]
        J[f'earb{t}']=(s*0.062, 0.312,0.478,0.018); J[f'eart{t}']=(s*0.085, 0.306,0.518,0.040)
        B+=[('skullb',f'earb{t}'),(f'earb{t}',f'eart{t}')]

    ob, idx = skeleton_mesh('BramCore', J, B); mark_root(ob, idx, 'mid')
    me = ob.data
    def ell(k,rx,rz): me.skin_vertices[0].data[idx[k]].radius=(rx,rz)
    ell('mid',0.142,0.132); ell('withers',0.140,0.146); ell('rump',0.138,0.128)
    ell('skullb',0.102,0.092); ell('skullm',0.090,0.080)
    ell('muzzle',0.058,0.050); ell('nose',0.040,0.034)
    for t in 'LR':
        ell(f'fpaw{t}',0.060,0.038); ell(f'hpaw{t}',0.064,0.038)
        ell(f'eart{t}',0.042,0.040)

    finish(ob, subsurf=2); smooth_mesh(ob,1,0.22); uv_unwrap(ob)

    # coat: dark legs and back, warmer flanks, pale muzzle - real bear variation
    def coat(x,y,z,b):
        # ABSOLUTE colour now, not a multiplier. Real brown bear cub: very
        # dark legs and underside, warm mid-brown flanks, lighter grizzled
        # back, pale tan muzzle.
        lo_z, hi_z = b[4], b[5]
        tz = (z-lo_z)/max(1e-6,(hi_z-lo_z))
        base = (0.045, 0.024, 0.012)                 # dark legs / belly
        mid  = (0.092, 0.048, 0.022)                 # flank
        top  = (0.155, 0.090, 0.044)                 # grizzled back
        if tz < 0.55:
            k = tz/0.55; a,bb = base, mid
        else:
            k = (tz-0.55)/0.45; a,bb = mid, top
        c = tuple(a[i] + (bb[i]-a[i])*k for i in range(3))
        if y > 0.36:                                  # muzzle is paler
            c = tuple(min(1.0, c[i]*2.1 + 0.02) for i in range(3))
        if y > 0.29 and z > 0.46:                     # ear backs darker
            c = tuple(c[i]*0.6 for i in range(3))
        return c
    paint_coat(ob, coat)
    assign(ob, fur_material('BearCoat',(0.128,0.068,0.034),rough=0.90,
                            normal_strength=1.0, fur_tex=fur_normal))

    # ---- cyber identity: powerful, secure, grounded ---------------------
    # A guardian core on the chest plus armour seams - heavier than the
    # others, but still seams on fur rather than plating.
    CORE, SEAM = (0.26, 1.00, 0.38), (0.05, 0.30, 0.11)
    P = lambda k: (J[k][0], J[k][1], J[k][2])

    def tech_field(x, y, z, b):
        p = (x, y, z); g = 0.0
        # The core rides BETWEEN THE SHOULDERS, on top of the withers. On a
        # quadruped the chest sits under the chin and is barely visible from
        # the room's camera - there the glow read as a necklace. The brief
        # allows chest or shoulders; shoulders is the one you can actually see.
        core = (0.0, J['withers'][1] - 0.010, J['withers'][2] + J['withers'][3] * 0.92)
        g = max(g, blob(p, core, 0.030) * 1.0)
        g = max(g, shell(p, core, 0.052, 0.009) * 0.60)
        # one clean seam per side, running the length of the body on the
        # upper flank - short arcs over the shoulder read as taped-on patches
        t, d, ang = seg_frame(p, P('rump'), P('neck1'))
        if 0.10 < t < 0.94:
            g = max(g, band(abs(ang), 66.0, 2.6, 2.4) * 0.45)
        # spine seam, lifted: the dome is seen from above, so this is the
        # part of the bear a visitor is actually looking at
        if 0.12 < t < 0.92:
            node = 1.0 if int(t * 8.0) % 3 == 0 else 0.45
            g = max(g, band(ang, 0.0, 3.0, 2.6) * 0.70 * node)
        if g <= 0.01: return (0.0, 0.0, 0.0)
        h = CORE if g > 0.5 else SEAM
        return (h[0]*g, h[1]*g, h[2]*g)
    emap = bake_emissive(ob, tech_field, size=1024)
    glow = glow_shell(ob, emap, tech_field, strength=3.0) if emap else None
    print('  cyber accents: %s' % ('glow shell %d faces' % len(glow.data.polygons)
                                   if glow else 'NONE'))


    # Rigid facial parts are TAGGED with the bone they ride and JOINED
    # into the body before binding, so the skin carries them. Leaving
    # them as separate objects is what made the nose float.
    rigid=[]
    deform=[glow] if glow else []
    for s in (-1,1):
        rigid.append(tag_rigid(add_eye('Bram',(s*0.050,0.372,0.432),0.0135), 'skullm'))
    rigid.append(tag_rigid(add_nose('Bram',(0.0,0.452,0.381),0.026), 'nose'))
    paws=[((0.102,0.168,0.034),1,'fpawR'),((-0.102,0.168,0.034),1,'fpawL'),
          ((0.116,-0.148,0.034),1,'hpawR'),((-0.116,-0.148,0.034),1,'hpawL')]
    rigid += add_claws('Bram', paws, length=0.026, radius=0.0055)
    join_into(ob, rigid + deform)
    arm = rig_and_animate(ob, J, B, 'mid', 'bramcore')
    pin_snout(ob, arm, 'nose', 0.395)
    return ob, [arm]

if __name__=='__main__':
    out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else 'bramcore.glb'
    furn=sys.argv[sys.argv.index('--fur')+1] if '--fur' in sys.argv else None
    ob,extras=build(furn)
    print('BRAM-CORE  body tris:',tri_count(ob),' dims:',dims(ob),' parts:',1+len(extras))
    export_glb([ob]+extras,out); print('exported ->',out,os.path.getsize(out),'bytes')
