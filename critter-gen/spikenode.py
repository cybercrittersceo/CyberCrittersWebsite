"""SPIKE-NODE - European hedgehog (Erinaceus europaeus), adult.
Anatomy: low rounded body carried close to the ground, long POINTED snout,
small rounded ears barely clearing the spine mantle, tiny five-toed paws,
soft pale fur on face/belly, and a dense mantle of banded spines over the
back and flanks. Reference: head-and-body 22 cm, back height ~12 cm."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
from critterlib import (reset_scene, skeleton_mesh, mark_root, finish, smooth_mesh,
                        uv_unwrap, fur_material, assign, export_glb, tri_count, dims,
                        paint_coat, add_eye, add_nose, rig_and_animate,
                        tag_rigid, join_into, pin_snout,
                        tech_material, paint_tech, tech_report,
                        bake_emissive, attach_emissive, glow_shell, band, box_field, seg_frame,
                        ring, blob, shell, along, seg_param)

def build(fur_normal=None):
    reset_scene()
    random.seed(7)
    J = {
        'rump':   (0.000,-0.082,0.062,0.062), 'mid':    (0.000,-0.010,0.064,0.068),
        'shldr':  (0.000, 0.052,0.060,0.060), 'neck':   (0.000, 0.082,0.052,0.040),
        'skullb': (0.000, 0.104,0.048,0.032), 'skullm': (0.000, 0.124,0.044,0.024),
        'snout':  (0.000, 0.146,0.036,0.013), 'nosetip':(0.000, 0.160,0.032,0.007),
    }
    B=[('rump','mid'),('mid','shldr'),('shldr','neck'),('neck','skullb'),
       ('skullb','skullm'),('skullm','snout'),('snout','nosetip')]
    for s in (-1,1):
        t='L' if s<0 else 'R'
        J[f'fsho{t}']=(s*0.034, 0.040,0.034,0.013); J[f'fpaw{t}']=(s*0.036, 0.050,0.008,0.011)
        B+=[('shldr',f'fsho{t}'),(f'fsho{t}',f'fpaw{t}')]
        J[f'hhip{t}']=(s*0.036,-0.064,0.034,0.015); J[f'hpaw{t}']=(s*0.038,-0.054,0.008,0.012)
        B+=[('mid',f'hhip{t}'),(f'hhip{t}',f'hpaw{t}')]
        J[f'ear{t}']=(s*0.024, 0.100,0.070,0.010)
        B+=[('skullb',f'ear{t}')]
    ob, idx = skeleton_mesh('SpikeNode', J, B); mark_root(ob, idx, 'mid')
    me=ob.data
    def ell(k,rx,rz): me.skin_vertices[0].data[idx[k]].radius=(rx,rz)
    ell('mid',0.072,0.062); ell('rump',0.066,0.058); ell('shldr',0.062,0.056)
    ell('skullb',0.032,0.028); ell('snout',0.014,0.012); ell('nosetip',0.008,0.007)
    for t in 'LR': ell(f'ear{t}',0.011,0.010)
    finish(ob, subsurf=2); smooth_mesh(ob,1,0.20); uv_unwrap(ob)

    def coat(x,y,z,b):
        if y > 0.085:  return (0.46,0.40,0.34)       # pale face fur
        if z < 0.040:  return (0.40,0.34,0.29)       # pale belly
        return (0.26,0.21,0.17)
    paint_coat(ob, coat)
    assign(ob, fur_material('HogFur',(1,1,1),rough=0.92,
                            normal_strength=0.7, fur_tex=fur_normal))

    # ---- cyber identity: small, clever, encrypted -----------------------
    # Signal language: node dots, a dotted transmission line, a lit brow.
    SIG, LOW = (1.00, 0.20, 0.64), (0.30, 0.04, 0.18)
    P = lambda k: (J[k][0], J[k][1], J[k][2])

    def tech_field(x, y, z, b):
        p = (x, y, z); g = 0.0
        # a node dot on each cheek
        for s in (-1, 1):
            g = max(g, blob(p, (s*0.020, J['skullb'][1] - 0.002,
                                J['skullb'][2] + 0.002), 0.010) * 1.0)
        # FOUR node dots along each flank - a signal, not a barcode. The
        # first pass dotted this every few millimetres and read as stripes.
        t, d, ang = seg_frame(p, P('rump'), P('skullb'))
        for k in range(4):
            tc = 0.18 + k * 0.20
            if abs(t - tc) < 0.055:
                dot = band(t, tc, 0.012, 0.014) * band(abs(ang), 88.0, 5.0, 4.0)
                g = max(g, dot * 0.90)
        # a faint connecting line between those dots, low on the flank
        if 0.14 < t < 0.84:
            g = max(g, band(abs(ang), 88.0, 1.6, 1.4) * 0.30)
        # lit brow: kept to the TOP of the snout. Taken all the way round it
        # banded the muzzle like a muzzle-strap instead of reading as a brow.
        tb, db, angb = seg_frame(p, P('skullm'), P('nosetip'))
        if 0.02 < tb < 0.42:
            g = max(g, band(angb, 0.0, 34.0, 16.0) * band(db, 0.017, 0.005, 0.004) * 0.70)
        if g <= 0.01: return (0.0, 0.0, 0.0)
        h = SIG if g > 0.5 else LOW
        return (h[0]*g, h[1]*g, h[2]*g)
    emap = bake_emissive(ob, tech_field, size=1024)
    glow = glow_shell(ob, emap, tech_field, strength=3.0) if emap else None
    print('  cyber accents: %s' % ('glow shell %d faces' % len(glow.data.polygons)
                                   if glow else 'NONE'))


    # ---- spine mantle: real geometry, banded cream/dark, laid back ----
    spine_mat = bpy.data.materials.new('HogSpines'); spine_mat.use_nodes=True
    sb = spine_mat.node_tree.nodes['Principled BSDF']
    sb.inputs['Roughness'].default_value = 0.42
    vc = spine_mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Coat'
    spine_mat.node_tree.links.new(vc.outputs['Color'], sb.inputs['Base Color'])

    # A scatter of quills is lit instead of the fur beneath: the mantle hides
    # the back completely, and the back is what the room's camera sees.
    quill_glow = bpy.data.materials.new('HogSpineNode')
    quill_glow.use_nodes = True
    qg = quill_glow.node_tree.nodes['Principled BSDF']
    qg.inputs['Base Color'].default_value = (0.10, 0.01, 0.06, 1.0)
    qg.inputs['Roughness'].default_value = 0.30
    qg.inputs['Metallic'].default_value = 0.20
    if 'Emission Color' in qg.inputs:
        qg.inputs['Emission Color'].default_value = (1.00, 0.20, 0.64, 1.0)
        qg.inputs['Emission Strength'].default_value = 1.6

    lit_quills = []          # face ranges to move onto the glow material
    face_cursor = 0

    bm = bmesh.new()
    N = 420
    for i in range(N):
        yy = -0.098 + random.random()*0.188
        if yy > 0.072: continue                      # mantle stops behind the ears
        # body surface radius at this y (tapered barrel)
        ty = (yy + 0.098)/0.186
        rad = 0.038 + 0.032*math.sin(math.pi*min(1.0,max(0.0,ty)))
        th = (random.random()-0.5)*2*(math.pi*0.78)  # top + flanks only
        nx, nz = math.sin(th), math.cos(th)
        px, pz = nx*rad, 0.060 + nz*rad*0.92
        if pz < 0.034: continue
        ln = 0.016 + random.random()*0.010
        tip = (px + nx*ln*0.80, yy - ln*0.55, pz + nz*ln*0.80)
        v0 = bm.verts.new((px, yy, pz)); v1 = bm.verts.new(tip)
        # a 4-sided tapered quill
        ring=[]
        for k in range(4):
            a = k*math.pi/2
            ring.append(bm.verts.new((px + math.cos(a)*0.0016 + nx*0.0,
                                      yy + math.sin(a)*0.0016,
                                      pz + math.cos(a)*0.0012)))
        for k in range(4):
            bm.faces.new((ring[k], ring[(k+1)%4], v1))
        bm.faces.new((ring[0],ring[1],ring[2],ring[3]))
        bm.verts.remove(v0)
        # roughly one quill in nine carries a node light
        if random.random() < 0.11:
            lit_quills.append((face_cursor, face_cursor + 5))
        face_cursor += 5
    bm.normal_update()
    spm = bpy.data.meshes.new('SpikeMantle'); bm.to_mesh(spm); bm.free()
    sp = bpy.data.objects.new('SpikeMantle', spm)
    bpy.context.collection.objects.link(sp)
    ca = spm.color_attributes.new(name='Coat', type='FLOAT_COLOR', domain='POINT')
    for i,v in enumerate(spm.vertices):
        t = random.random()
        c = (0.72,0.64,0.48) if t<0.40 else ((0.34,0.26,0.17) if t<0.75 else (0.16,0.12,0.08))
        ca.data[i].color = (*c,1.0)
    spm.materials.append(spine_mat)
    spm.materials.append(quill_glow)
    glow_slot = len(spm.materials) - 1
    spm.calc_loop_triangles()
    lit = 0
    for lo, hi in lit_quills:
        for fi in range(lo, hi):
            if fi < len(spm.polygons):
                spm.polygons[fi].material_index = glow_slot
                lit += 1
    print('  lit quills: %d of %d faces on the mantle' % (lit, len(spm.polygons)))

    # Rigid facial parts are TAGGED with the bone they ride and JOINED
    # into the body before binding, so the skin carries them. Leaving
    # them as separate objects is what made the nose float.
    rigid=[]
    deform=[sp] + ([glow] if glow else [])        # the quill mantle deforms with the back, so auto-weights
    for s in (-1,1):
        rigid.append(tag_rigid(add_eye('Spike',(s*0.019,0.118,0.052),0.0052), 'skullm'))
    rigid.append(tag_rigid(add_nose('Spike',(0.0,0.166,0.032),0.0048), 'nosetip'))
    join_into(ob, rigid + deform)
    arm = rig_and_animate(ob, J, B, 'mid', 'spikenode')
    pin_snout(ob, arm, 'nosetip', 0.138)
    return ob, [arm]

if __name__=='__main__':
    out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else 'spikenode.glb'
    furn=sys.argv[sys.argv.index('--fur')+1] if '--fur' in sys.argv else None
    ob,extras=build(furn)
    print('SPIKE-NODE body tris:',tri_count(ob),' dims:',dims(ob),' parts:',1+len(extras))
    export_glb([ob]+extras,out); print('exported ->',out,os.path.getsize(out),'bytes')
