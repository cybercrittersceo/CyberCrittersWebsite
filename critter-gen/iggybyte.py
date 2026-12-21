"""IGGY-BYTE - Boston Terrier, adult small breed.
Anatomy: brachycephalic (very short broad muzzle), domed cranium, large erect
POINTED bat ears, square compact body, fine short coat, docked/natural short
tail. Withers 0.405 m, head-and-body 0.48 m."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from critterlib import (reset_scene, skeleton_mesh, mark_root, finish, smooth_mesh,
                        uv_unwrap, fur_material, assign, export_glb, tri_count, dims,
                        paint_coat, add_eye, add_nose, rig_and_animate,
                        tag_rigid, join_into, pin_snout,
                        tech_material, paint_tech, tech_report,
                        bake_emissive, attach_emissive, glow_shell, band, box_field,
                        ring, blob, shell, along, seg_param, seg_frame)

def build(fur_normal=None):
    reset_scene()
    J = {
        'tailtip': (0.000,-0.212,0.292,0.011), 'tailbas': (0.000,-0.186,0.306,0.021),
        'rump':    (0.000,-0.150,0.306,0.082), 'loin':    (0.000,-0.060,0.298,0.074),
        'mid':     (0.000, 0.030,0.304,0.084), 'withers': (0.000, 0.115,0.312,0.086),
        'neck1':   (0.000, 0.166,0.332,0.061), 'neck2':   (0.000, 0.206,0.354,0.055),
        'skullb':  (0.000, 0.246,0.374,0.060), 'skullm':  (0.000, 0.281,0.369,0.050),
        'muzzle':  (0.000, 0.304,0.351,0.033), 'nose':    (0.000, 0.320,0.346,0.021),
    }
    B=[('tailtip','tailbas'),('tailbas','rump'),('rump','loin'),('loin','mid'),
       ('mid','withers'),('withers','neck1'),('neck1','neck2'),('neck2','skullb'),
       ('skullb','skullm'),('skullm','muzzle'),('muzzle','nose')]
    for s in (-1,1):
        t='L' if s<0 else 'R'
        J[f'fsho{t}']=(s*0.055, 0.110,0.286,0.030); J[f'felb{t}']=(s*0.058, 0.110,0.192,0.025)
        J[f'fwri{t}']=(s*0.058, 0.116,0.076,0.019); J[f'fpaw{t}']=(s*0.058, 0.136,0.021,0.025)
        B+=[('withers',f'fsho{t}'),(f'fsho{t}',f'felb{t}'),(f'felb{t}',f'fwri{t}'),(f'fwri{t}',f'fpaw{t}')]
        J[f'hhip{t}']=(s*0.060,-0.136,0.286,0.038); J[f'hkne{t}']=(s*0.063,-0.128,0.186,0.028)
        J[f'hhoc{t}']=(s*0.063,-0.146,0.070,0.020); J[f'hpaw{t}']=(s*0.063,-0.112,0.021,0.026)
        B+=[('rump',f'hhip{t}'),(f'hhip{t}',f'hkne{t}'),(f'hkne{t}',f'hhoc{t}'),(f'hhoc{t}',f'hpaw{t}')]
        # tall erect pointed ear - the breed's signature
        J[f'earb{t}']=(s*0.041, 0.240,0.414,0.013); J[f'eart{t}']=(s*0.053, 0.233,0.476,0.005)
        B+=[('skullb',f'earb{t}'),(f'earb{t}',f'eart{t}')]
    ob, idx = skeleton_mesh('IggyByte', J, B); mark_root(ob, idx, 'mid')
    me=ob.data
    def ell(k,rx,rz): me.skin_vertices[0].data[idx[k]].radius=(rx,rz)
    ell('mid',0.082,0.088); ell('withers',0.086,0.090); ell('rump',0.080,0.082)
    ell('skullb',0.063,0.058); ell('skullm',0.054,0.046)
    ell('muzzle',0.036,0.030); ell('nose',0.023,0.018)
    for t in 'LR':
        ell(f'fpaw{t}',0.026,0.018); ell(f'hpaw{t}',0.027,0.018)
        ell(f'earb{t}',0.016,0.008)      # flat paddle ear, not a cone
        ell(f'eart{t}',0.007,0.004)
    finish(ob, subsurf=2); smooth_mesh(ob,1,0.22); uv_unwrap(ob)
    # Boston Terrier tuxedo: near-black coat, white blaze up the muzzle and
    # between the eyes, white chest bib, white forepaws.
    def coat(x,y,z,b):
        black=(0.030,0.028,0.033); white=(0.86,0.85,0.84)
        if y > 0.295:                       return white      # muzzle
        if y > 0.262 and abs(x) < 0.030:    return white      # facial blaze
        if 0.14 < y < 0.26 and z < 0.330 and abs(x) < 0.058: return white  # bib
        if z < 0.055:                       return white      # paws
        return black
    paint_coat(ob, coat)
    assign(ob, fur_material('TerrierCoat',(1,1,1),rough=0.58,
                            normal_strength=0.40, fur_tex=fur_normal))

    # ---- cyber identity: compact, alert, friendly companion -------------
    # Anchored to the SAME joints that shaped the dog, so a "collar" sits on
    # the neck whatever the proportions. Baked into the UV layout: as face
    # swaps these shapes stair-stepped into zigzags at this mesh density.
    CYAN, DIM = (0.00, 0.80, 1.00), (0.00, 0.30, 0.42)
    P = lambda k: (J[k][0], J[k][1], J[k][2])

    def tech_field(x, y, z, b):
        p = (x, y, z); g = 0.0
        # tracker collar around the neck
        g = max(g, ring(p, P('neck1'), P('neck2'), 0.45, 0.16, 0.10) * 0.95)
        # a fine trace along each cheek, behind and below the eye
        if abs(x) > 0.028:
            g = max(g, along(p, P('skullb'), P('skullm'), 0.10, 0.95,
                             0.040, 0.049, 0.004) * 0.85)
        # chest plate between the forelegs, with a brighter core
        chest = (0.0, J['withers'][1] - 0.012, J['withers'][2] - 0.072)
        g = max(g, blob(p, chest, 0.030) * 0.60)
        g = max(g, blob(p, chest, 0.013) * 1.0)
        # Dorsal seam with nodes. The room looks down on the dome, so the
        # back is the surface a visitor actually sees - a 0.28 whisper there
        # was invisible at room distance.
        t, d, ang = seg_frame(p, P('loin'), P('neck1'))
        if 0.04 < t < 0.96:
            node = 1.0 if int(t * 9.0) % 3 == 0 else 0.42
            g = max(g, band(ang, 0.0, 3.2, 2.6) * 0.80 * node)
        if g <= 0.01: return (0.0, 0.0, 0.0)
        h = CYAN if g > 0.5 else DIM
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
        rigid.append(tag_rigid(add_eye('Iggy',(s*0.034,0.286,0.378),0.0105), 'skullm'))
    rigid.append(tag_rigid(add_nose('Iggy',(0.0,0.330,0.347),0.0135), 'nose'))
    join_into(ob, rigid + deform)
    arm = rig_and_animate(ob, J, B, 'mid', 'iggybyte')
    pin_snout(ob, arm, 'nose', 0.296)
    return ob, [arm]

if __name__=='__main__':
    out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else 'iggybyte.glb'
    furn=sys.argv[sys.argv.index('--fur')+1] if '--fur' in sys.argv else None
    ob,extras=build(furn); print('IGGY-BYTE  tris:',tri_count(ob),' dims:',dims(ob),' parts:',1+len(extras))
    export_glb([ob]+extras,out); print('exported ->',out,os.path.getsize(out),'bytes')
