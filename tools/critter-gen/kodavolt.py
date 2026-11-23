"""KODA-VOLT - Siberian Husky puppy, ~4 months.
Anatomy: wedge head with a medium tapering muzzle (longer than the terrier,
shorter than an adult husky), thick erect triangular ears set close, dense
double coat so the silhouette is fuller than the frame, plume tail carried
over the back, straight legs. Withers 0.36 m, head-and-body 0.52 m."""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from critterlib import (reset_scene, skeleton_mesh, mark_root, finish, smooth_mesh,
                        uv_unwrap, fur_material, assign, export_glb, tri_count, dims,
                        paint_coat, add_eye, add_nose, rig_and_animate,
                        tag_rigid, join_into, pin_snout,
                        tech_material, paint_tech, tech_report,
                        bake_emissive, attach_emissive, glow_shell, band, box_field, seg_frame,
                        ring, blob, shell, along, seg_param)

def build(fur_normal=None):
    reset_scene()
    J = {
        'tailtip': (0.000,-0.300,0.330,0.022), 'tailmid': (0.000,-0.265,0.368,0.030),
        'tailbas': (0.000,-0.215,0.330,0.030), 'rump':    (0.000,-0.170,0.300,0.086),
        'loin':    (0.000,-0.070,0.292,0.078), 'mid':     (0.000, 0.030,0.296,0.088),
        'withers': (0.000, 0.125,0.300,0.092), 'neck1':   (0.000, 0.190,0.318,0.072),
        'neck2':   (0.000, 0.240,0.340,0.062), 'skullb':  (0.000, 0.288,0.358,0.060),
        'skullm':  (0.000, 0.330,0.350,0.048), 'muzzle':  (0.000, 0.378,0.330,0.032),
        'nose':    (0.000, 0.408,0.322,0.021),
    }
    B=[('tailtip','tailmid'),('tailmid','tailbas'),('tailbas','rump'),('rump','loin'),
       ('loin','mid'),('mid','withers'),('withers','neck1'),('neck1','neck2'),
       ('neck2','skullb'),('skullb','skullm'),('skullm','muzzle'),('muzzle','nose')]
    for s in (-1,1):
        t='L' if s<0 else 'R'
        J[f'fsho{t}']=(s*0.058, 0.120,0.268,0.032); J[f'felb{t}']=(s*0.060, 0.120,0.176,0.026)
        J[f'fwri{t}']=(s*0.060, 0.126,0.070,0.020); J[f'fpaw{t}']=(s*0.060, 0.146,0.020,0.026)
        B+=[('withers',f'fsho{t}'),(f'fsho{t}',f'felb{t}'),(f'felb{t}',f'fwri{t}'),(f'fwri{t}',f'fpaw{t}')]
        J[f'hhip{t}']=(s*0.064,-0.155,0.268,0.042); J[f'hkne{t}']=(s*0.066,-0.146,0.172,0.030)
        J[f'hhoc{t}']=(s*0.066,-0.166,0.066,0.021); J[f'hpaw{t}']=(s*0.066,-0.128,0.020,0.027)
        B+=[('rump',f'hhip{t}'),(f'hhip{t}',f'hkne{t}'),(f'hkne{t}',f'hhoc{t}'),(f'hhoc{t}',f'hpaw{t}')]
        J[f'earb{t}']=(s*0.040, 0.282,0.396,0.019); J[f'eart{t}']=(s*0.048, 0.276,0.448,0.006)
        B+=[('skullb',f'earb{t}'),(f'earb{t}',f'eart{t}')]
    ob, idx = skeleton_mesh('KodaVolt', J, B); mark_root(ob, idx, 'mid')
    me=ob.data
    def ell(k,rx,rz): me.skin_vertices[0].data[idx[k]].radius=(rx,rz)
    # double coat: ruff at the neck and a fuller barrel
    ell('mid',0.090,0.086); ell('withers',0.094,0.090); ell('rump',0.086,0.082)
    ell('neck1',0.080,0.074)
    ell('skullb',0.062,0.056); ell('skullm',0.050,0.044)
    ell('muzzle',0.034,0.029); ell('nose',0.022,0.018)
    ell('tailmid',0.034,0.030)
    for t in 'LR':
        ell(f'fpaw{t}',0.027,0.019); ell(f'hpaw{t}',0.028,0.019)
        ell(f'earb{t}',0.021,0.011); ell(f'eart{t}',0.008,0.004)
    finish(ob, subsurf=2); smooth_mesh(ob,1,0.25); uv_unwrap(ob)
    # Husky agouti: dark saddle over the back, white facial mask, white
    # chest, belly and legs.
    def coat(x,y,z,b):
        dark=(0.085,0.092,0.105); grey=(0.185,0.195,0.215); white=(0.88,0.89,0.90)
        if y > 0.345:                       return white      # muzzle
        if y > 0.265 and abs(x) < 0.022:    return white      # blaze
        if y > 0.255 and z < 0.345:         return white      # cheeks / throat
        if z < 0.215:                       return white      # legs
        if 0.10 < y < 0.26 and z < 0.280:   return white      # chest + belly
        if z > 0.335:                       return dark       # saddle
        return grey
    paint_coat(ob, coat)
    assign(ob, fur_material('HuskyCoat',(1,1,1),rough=0.90,
                            normal_strength=0.95, fur_tex=fur_normal))

    # ---- cyber identity: energetic, electric, fast ----------------------
    # A charge running the length of the pup, anchored to its own joints.
    ICE, DEEP = (0.30, 0.88, 1.00), (0.04, 0.26, 0.60)
    P = lambda k: (J[k][0], J[k][1], J[k][2])

    def tech_field(x, y, z, b):
        p = (x, y, z); g = 0.0
        # A bolt that RUNS THE LENGTH of the flank: angle pinned to the side,
        # zigzagging as it travels. Keyed off the angle rather than the radius,
        # which is what turned the first attempt into a ribcage.
        t, d, ang = seg_frame(p, P('rump'), P('neck1'))
        if 0.06 < t < 0.96:
            for s in (1.0, -1.0):
                centre = s * (62.0 + 26.0 * (abs(((t * 2.6) % 1.0) - 0.5) * 4.0 - 1.0))
                g = max(g, band(ang, centre, 4.0, 3.5) * 0.95)
        # dorsal pulse line with brighter nodes, right on the spine
        if 0.05 < t < 0.98:
            node = 1.0 if int(t * 11.0) % 3 == 0 else 0.30
            g = max(g, band(ang, 0.0, 3.0, 2.5) * 0.85 * node)
        # a lit tip on each ear
        for s in 'LR':
            if ('eart' + s) in J:
                g = max(g, blob(p, P('eart' + s), 0.015) * 0.95)
        if g <= 0.01: return (0.0, 0.0, 0.0)
        h = ICE if g > 0.5 else DEEP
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
        rigid.append(tag_rigid(add_eye('Koda',(s*0.031,0.330,0.360),0.0098,iris=(0.08,0.22,0.38)), 'skullm'))
    rigid.append(tag_rigid(add_nose('Koda',(0.0,0.418,0.323),0.0125), 'nose'))
    join_into(ob, rigid + deform)
    arm = rig_and_animate(ob, J, B, 'mid', 'kodavolt')
    pin_snout(ob, arm, 'nose', 0.37)
    return ob, [arm]

if __name__=='__main__':
    out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else 'kodavolt.glb'
    furn=sys.argv[sys.argv.index('--fur')+1] if '--fur' in sys.argv else None
    ob,extras=build(furn); print('KODA-VOLT  tris:',tri_count(ob),' dims:',dims(ob),' parts:',1+len(extras))
    export_glb([ob]+extras,out); print('exported ->',out,os.path.getsize(out),'bytes')
