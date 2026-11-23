"""
Shared rig/mesh builder for the CyberCritters animals.

Technique: an anatomical SKELETON of connected vertices, each carrying a
radius, is turned into ONE continuous quad surface by Blender's Skin modifier,
then smoothed with Subdivision Surface. That is the key difference from the
previous procedural animals -- there are no overlapping primitives, the body
is a single skin whose cross-section follows real anatomy.

Units are METRES and match the documented real-world sizes in crib3d.js.
"""
import bpy, bmesh, math, os
from mathutils import Vector


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def skeleton_mesh(name, joints, bones):
    """joints: {key: (x, y, z, radius)}   bones: [(keyA, keyB), ...]"""
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)

    keys = list(joints.keys())
    idx = {k: i for i, k in enumerate(keys)}
    verts = [(joints[k][0], joints[k][1], joints[k][2]) for k in keys]
    edges = [(idx[a], idx[b]) for a, b in bones]
    me.from_pydata(verts, edges, [])
    me.update()

    # Skin modifier: per-vertex radius is what sculpts the silhouette
    mod = ob.modifiers.new('Skin', 'SKIN')
    mod.use_smooth_shade = True
    me.skin_vertices[0].data  # ensure layer exists
    for k, i in idx.items():
        r = joints[k][3]
        sv = me.skin_vertices[0].data[i]
        sv.radius = (r, r)
    return ob, idx


def mark_root(ob, idx, key):
    me = ob.data
    for i, sv in enumerate(me.skin_vertices[0].data):
        sv.use_root = (i == idx[key])


def set_radius(ob, idx, key, rx, ry=None):
    sv = ob.data.skin_vertices[0].data[idx[key]]
    sv.radius = (rx, ry if ry is not None else rx)


def finish(ob, subsurf=2, smooth=True, voxel=None, target_tris=None):
    """Apply skin, then VOXEL REMESH into a clean watertight surface.

    The Skin modifier alone leaves flat 'flag' faces wherever a limb branches
    off the spine - visible as rectangular shards on the flank, and merging
    verts does not remove them because they are real faces of a bad fan. A
    voxel remesh rebuilds the whole thing as one uniform shell, which both
    kills the artifacts and gives an even surface to shade and unwrap.
    Decimate afterwards to a web-friendly triangle budget.
    """
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for m in list(ob.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=m.name)
        except RuntimeError as e:
            print('  modifier apply failed:', m.name, e)

    if voxel:   # NOTE: measured worse than plain subsurf - left off by default
        rm = ob.modifiers.new('Remesh', 'REMESH')
        rm.mode = 'VOXEL'
        rm.voxel_size = voxel
        rm.adaptivity = 0.0
        bpy.ops.object.modifier_apply(modifier=rm.name)
        # smooth away voxel stair-stepping
        # Gentle: 6 full-strength passes erased the ears and muzzle entirely.
        sm = ob.modifiers.new('Smooth', 'SMOOTH')
        sm.factor = 0.35; sm.iterations = 2
        bpy.ops.object.modifier_apply(modifier=sm.name)

    if subsurf:
        sub = ob.modifiers.new('Subsurf', 'SUBSURF')
        sub.levels = sub.render_levels = subsurf
        bpy.ops.object.modifier_apply(modifier=sub.name)

    if target_tris:
        ob.data.calc_loop_triangles()
        cur = len(ob.data.loop_triangles)
        if cur > target_tris:
            dec = ob.modifiers.new('Decimate', 'DECIMATE')
            dec.ratio = max(0.02, target_tris / float(cur))
            bpy.ops.object.modifier_apply(modifier=dec.name)

    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    ob.data.update()
    if smooth:
        bpy.ops.object.shade_smooth()
    return ob


def taper_region(ob, axis, lo, hi, scale_xy, pivot=None):
    """Squeeze or widen everything between two coordinates on `axis`.
    Used for muzzle taper, chest depth and haunch mass -- shaping the skin
    rather than bolting another primitive onto it."""
    me = ob.data
    ai = {'x': 0, 'y': 1, 'z': 2}[axis]
    others = [i for i in (0, 1, 2) if i != ai]
    for v in me.vertices:
        c = v.co[ai]
        if lo <= c <= hi:
            t = (c - lo) / max(1e-6, (hi - lo))
            s = scale_xy(t)
            for o in others:
                base = pivot[o] if pivot else 0.0
                v.co[o] = base + (v.co[o] - base) * s


def smooth_mesh(ob, iterations=2, factor=0.5):
    bpy.context.view_layer.objects.active = ob
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=factor,
                          use_axis_x=True, use_axis_y=True, use_axis_z=True)
    for _ in range(iterations - 1):
        bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=factor,
                              use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(ob.data); bm.free()


def uv_unwrap(ob):
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')


def fur_material(name, base_rgb, rough=0.85, normal_strength=0.8,
                 fur_tex=None, variation=0.12):
    """PBR coat that SURVIVES glTF EXPORT.

    glTF carries image textures and material factors only - Blender's
    procedural noise nodes are dropped silently, which is why the first bear
    exported pure white. So: a flat base colour factor, an IMAGE normal map
    for fur micro-relief, and coat variation carried in VERTEX COLOURS
    (glTF COLOR_0), which do export.
    """
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*base_rgb, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = 0.0
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.22

    # Vertex colours carry the FINAL colour and drive Base Color directly.
    # Routing them through a Mix node proved unreliable across Blender
    # versions (socket indices moved) and rendered the bear pale tan; a
    # direct link behaves identically in Blender and in glTF, where COLOR_0
    # multiplies a white baseColorFactor.
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Coat'
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Base Color'].default_value = (1.0, 1.0, 1.0, 1.0)

    if fur_tex and os.path.exists(fur_tex):
        img = nt.nodes.new('ShaderNodeTexImage')
        img.image = bpy.data.images.load(fur_tex)
        img.image.colorspace_settings.name = 'Non-Color'
        coord = nt.nodes.new('ShaderNodeTexCoord')
        mapn = nt.nodes.new('ShaderNodeMapping')
        mapn.inputs['Scale'].default_value = (8.0, 8.0, 8.0)
        nt.links.new(coord.outputs['UV'], mapn.inputs['Vector'])
        nt.links.new(mapn.outputs['Vector'], img.inputs['Vector'])
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = normal_strength
        nt.links.new(img.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


# ---------------------------------------------------------------------------
# CYBER ACCENTS
#
# The brief: real animals carrying a subtle futuristic design language, not
# robots. So the tech is a SECOND MATERIAL on a small share of the body's own
# faces - never a part bolted on top. Because those faces belong to the same
# skinned mesh, they deform with the armature for free, which is what keeps a
# glowing seam from drifting off the shoulder the way the old floating nose
# did.
#
# glTF carries emissiveFactor and KHR_materials_emissive_strength, so unlike
# Blender's procedural nodes this arrives intact in three.js.
# ---------------------------------------------------------------------------

def tech_material(name, rgb, strength=2.2, metallic=0.30, rough=0.28):
    """A glowing cyber trim: dark composite base, emissive accent colour."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    b = mat.node_tree.nodes['Principled BSDF']
    # a dark polymer underneath, so the trim still reads as a surface when the
    # glow is dimmed by the room's lighting rather than as a flat light patch
    b.inputs['Base Color'].default_value = (rgb[0] * 0.10, rgb[1] * 0.10, rgb[2] * 0.10, 1.0)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    if 'Emission Color' in b.inputs:
        b.inputs['Emission Color'].default_value = (*rgb, 1.0)
        b.inputs['Emission Strength'].default_value = strength
    elif 'Emission' in b.inputs:                       # older socket name
        b.inputs['Emission'].default_value = (*rgb, 1.0)
        b.inputs['Emission Strength'].default_value = strength
    return mat


def paint_tech(ob, mat, predicate, max_share=0.30):
    """Move the faces matching predicate(x, y, z, b) onto `mat`.

    `b` is (minx, maxx, miny, maxy, minz, maxz) of the mesh, so a predicate
    can be written in normalised terms and still work if a species is
    rescaled. Returns the share of faces converted.

    Refuses to go past `max_share` of the body: the animal has to stay an
    animal, and a runaway predicate is the easy way to end up with a robot.
    """
    me = ob.data
    names = [m.name for m in me.materials]
    if mat.name in names:
        slot = names.index(mat.name)
    else:
        me.materials.append(mat)
        slot = len(me.materials) - 1

    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    if not xs:
        return 0.0
    bounds = (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))

    hits = []
    for poly in me.polygons:
        c = poly.center
        if predicate(c.x, c.y, c.z, bounds):
            hits.append(poly.index)
    share = len(hits) / max(1, len(me.polygons))
    if share > max_share:
        raise ValueError(
            '%s: cyber accents would cover %.0f%% of the body (cap %.0f%%). '
            'Tighten the predicate - the animal must stay the animal.'
            % (ob.name, share * 100, max_share * 100))
    for i in hits:
        me.polygons[i].material_index = slot
    return share


def tech_report(ob):
    """Share of the body's faces carrying each material, for the build log."""
    me = ob.data
    total = max(1, len(me.polygons))
    counts = {}
    for poly in me.polygons:
        counts[poly.material_index] = counts.get(poly.material_index, 0) + 1
    out = []
    for i, m in enumerate(me.materials):
        out.append('%s %.1f%%' % (m.name, 100.0 * counts.get(i, 0) / total))
    return '  '.join(out)


def paint_coat(ob, fn):
    """Write per-vertex coat colour. fn(x, y, z, bounds) -> (r,g,b).
    Used for the terrier's tuxedo markings, the husky's mask, the bear's
    darker legs and the hedgehog's pale face - real markings, not a flat dye."""
    me = ob.data
    if 'Coat' not in me.color_attributes:
        me.color_attributes.new(name='Coat', type='FLOAT_COLOR', domain='POINT')
    lay = me.color_attributes['Coat']
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    bounds = (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))
    for i, v in enumerate(me.vertices):
        r, g, b = fn(v.co.x, v.co.y, v.co.z, bounds)
        lay.data[i].color = (r, g, b, 1.0)


def add_eye(parent_name, loc, radius, iris=(0.05, 0.03, 0.02)):
    """A real eyeball: dark glossy sphere set into the skull."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, segments=20, ring_count=14,
                                         location=loc)
    e = bpy.context.active_object
    e.name = parent_name + '_eye'
    m = bpy.data.materials.new(parent_name + '_eyeMat')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*iris, 1.0)
    b.inputs['Roughness'].default_value = 0.08
    e.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return e


def add_nose(parent_name, loc, size, rgb=(0.035, 0.030, 0.032)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=size, segments=18, ring_count=12,
                                         location=loc)
    n = bpy.context.active_object
    n.name = parent_name + '_nose'
    n.scale = (1.35, 0.85, 0.75)
    m = bpy.data.materials.new(parent_name + '_noseMat')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1.0)
    b.inputs['Roughness'].default_value = 0.22
    n.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return n


def add_claws(parent_name, paw_locs, length, radius, rgb=(0.10, 0.09, 0.08)):
    """Bear and dog claws: small tapered cones at the front of each paw."""
    m = bpy.data.materials.new(parent_name + '_clawMat')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1.0)
    b.inputs['Roughness'].default_value = 0.35
    out = []
    for (px, py, pz), fwd, bone in paw_locs:
        for k in (-1, 0, 1):
            bpy.ops.mesh.primitive_cone_add(radius1=radius, radius2=radius*0.12,
                                            depth=length, vertices=8,
                                            location=(px + k*radius*2.1, py + fwd*length*0.45, pz))
            c = bpy.context.active_object
            c.rotation_euler = (math.radians(90) * (1 if fwd > 0 else -1), 0, 0)
            c.name = parent_name + '_claw'
            c.data.materials.append(m)
            tag_rigid(c, bone)
            out.append(c)
    return out


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


def export_glb(ob_list, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in ob_list:
        o.select_set(True)
    bpy.context.view_layer.objects.active = ob_list[0]
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True,
        export_apply=True, export_yup=True,
        export_animations=True, export_skins=True,
        export_animation_mode='ACTIONS',   # one glTF clip per Blender action
        export_bake_animation=True)
    return path


def tri_count(ob):
    ob.data.calc_loop_triangles()
    return len(ob.data.loop_triangles)


def dims(ob):
    bpy.context.view_layer.update()
    d = ob.dimensions
    return (round(d.x, 3), round(d.y, 3), round(d.z, 3))


# ---------------------------------------------------------------------------
# RIGGING + SKELETAL ANIMATION
#
# The first pass exported meshes with zero animation clips, so the loader had
# nothing to play and the animals were static. Each critter now gets a real
# armature built from the SAME joint dictionary that shaped the skin, bound
# with automatic weights, plus a set of actions that glTF exports as clips.
# ---------------------------------------------------------------------------

def build_armature(name, joints, bones, root_key):
    """One bone per skeleton edge, named after its CHILD joint, so rotating
    'fshoL' swings the whole front-left leg."""
    arm_data = bpy.data.armatures.new(name + '_arm')
    arm = bpy.data.objects.new(name + '_arm', arm_data)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')

    made = {}
    # build parents first so children can attach
    ordered = sorted(bones, key=lambda e: 0 if e[0] == root_key else 1)
    for a, b in ordered:
        eb = arm_data.edit_bones.new(b)
        eb.head = joints[a][:3]
        eb.tail = joints[b][:3]
        if (eb.tail - eb.head).length < 1e-4:
            eb.tail = eb.head + Vector((0, 0.001, 0))
        made[b] = (eb, a)
    for b, (eb, a) in made.items():
        if a in made:
            eb.parent = made[a][0]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm


def bind(mesh_ob, arm):
    bpy.ops.object.select_all(action='DESELECT')
    mesh_ob.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    return arm


def make_action(arm, name, tracks, length, fps=24):
    """tracks: {bone: [(frame, (rx,ry,rz)), ...]} in radians.
    Every action is cyclic: frame 0 and `length` carry the same pose so clips
    loop without a snap."""
    if arm.animation_data is None:
        arm.animation_data_create()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = (0, 0, 0)
    for bone, keys in tracks.items():
        pb = arm.pose.bones.get(bone)
        if not pb:
            continue
        for fr, rot in keys:
            pb.rotation_euler = rot
            pb.keyframe_insert('rotation_euler', frame=fr)
    # make every curve loop smoothly
    for fc in act.fcurves:
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'
    act.frame_range  # touch
    arm.animation_data.action = None
    return act


def walk_tracks(limbs, length=24, swing=0.5, knee=0.35, lift=0.0, spine=None):
    """A diagonal-pair gait: front-left moves with back-right. Knees only bend
    on the swing half so the planted paw does not slide."""
    import math as _m
    t = {}
    pairs = {'fshoL': 0.0, 'hhipR': 0.0, 'fshoR': 0.5, 'hhipL': 0.5}
    for bone, phase in pairs.items():
        if bone not in limbs:
            continue
        keys = []
        for i in range(5):
            f = i * length / 4.0
            a = (i / 4.0 + phase) % 1.0
            keys.append((f, (_m.sin(a * 2 * _m.pi) * swing, 0, 0)))
        t[bone] = keys
    for child, parent in limbs.items():
        if child in pairs or parent not in pairs:
            continue
        phase = pairs[parent]
        keys = []
        for i in range(5):
            f = i * length / 4.0
            a = (i / 4.0 + phase) % 1.0
            bend = max(0.0, _m.sin(a * 2 * _m.pi + 1.0)) * knee
            keys.append((f, (bend, 0, 0)))
        t[child] = keys
    if spine:
        t[spine] = [(0, (0, 0, 0)), (length / 2.0, (0, 0.035, 0)), (length, (0, 0, 0))]
    return t


# Per-species motion profile. These differ deliberately: a bear cub does not
# move like a terrier, and a hedgehog does not move like either.
PROFILES = {
    'iggybyte':  dict(walk_len=16, swing=0.55, knee=0.40, head='skullb', neck='neck1',
                      sit_back=-0.85, sit_front=0.18, sleep_drop=0.30, eat_dip=0.55,
                      tail=None),
    'kodavolt':  dict(walk_len=20, swing=0.60, knee=0.42, head='skullb', neck='neck1',
                      sit_back=-0.80, sit_front=0.16, sleep_drop=0.28, eat_dip=0.52,
                      tail='tailbas'),
    'bramcore':  dict(walk_len=34, swing=0.38, knee=0.26, head='skullb', neck='neck1',
                      sit_back=-0.70, sit_front=0.10, sleep_drop=0.26, eat_dip=0.46,
                      tail=None),
    'spikenode': dict(walk_len=12, swing=0.30, knee=0.20, head='skullb', neck='neck',
                      sit_back=-0.25, sit_front=0.06, sleep_drop=0.16, eat_dip=0.40,
                      tail=None),
}


def rig_and_animate(ob, joints, bones, root, species):
    """Build the armature, bind the mesh, and author the clips glTF will carry.
    Returns the armature object (export it alongside the mesh)."""
    P = PROFILES[species]
    arm = build_armature(ob.name, joints, bones, root)
    bind(ob, arm)
    rep = enforce_rigid_weights(ob, arm)
    for bone, how, n in rep:
        print(f'    rigid part -> bone {bone}: {how} ({n} verts)')

    child_of = {b: a for a, b in bones}
    limbs = {b: a for b, a in child_of.items()
             if b[:4] in ('felb', 'fwri', 'fpaw', 'hkne', 'hhoc', 'hpaw')}
    tops = [b for b in child_of if b[:4] in ('fsho', 'hhip')]
    for tb in tops:
        limbs.setdefault(tb, child_of[tb])

    head, neck = P['head'], P['neck']
    L = P['walk_len']

    # ---- WALK: real leg swing, body carried level ----
    make_action(arm, 'walk', walk_tracks(limbs, length=L, swing=P['swing'],
                                         knee=P['knee'], spine=neck), L)

    # ---- IDLE: breathing through the spine, slow head drift ----
    make_action(arm, 'idle', {
        neck: [(0,(0,0,0)), (L*1.5,(0.035,0,0)), (L*3,(0,0,0))],
        head: [(0,(0,0,0)), (L*1.0,(0,0.22,0)), (L*2.0,(0,-0.20,0)), (L*3,(0,0,0))],
    }, L*3)

    # ---- LOOK AROUND: bigger head turns, species-neutral ----
    make_action(arm, 'look', {
        head: [(0,(0,0,0)), (L*0.6,(0,0.55,0.08)), (L*1.2,(0.10,0,0)),
               (L*1.8,(0,-0.52,-0.08)), (L*2.4,(0,0,0))],
    }, L*2.4)

    # ---- SIT ----
    # MEASURED BUG: authored as neutral->posed over L and played on
    # LoopRepeat, this snapped 65.9 degrees back to neutral every cycle -
    # the visible twitch. A pose clip must END where it BEGAN or HOLD its
    # pose; this one settles over the first third and then holds, so looping
    # is seamless and a one-shot clamp also looks right.
    SIT_IN, SIT_HOLD = L * 1.1, L * 3.0
    sit = {}
    for b in tops:
        pose = (P['sit_front'] if b[0] == 'f' else P['sit_back'], 0, 0)
        sit[b] = [(0,(0,0,0)), (SIT_IN, pose), (SIT_HOLD, pose)]
    for b, par in limbs.items():
        if b[:4] in ('hkne','hhoc'):
            sit[b] = [(0,(0,0,0)), (SIT_IN,(1.15,0,0)), (SIT_HOLD,(1.15,0,0))]
    sit[neck] = [(0,(0,0,0)), (SIT_IN,(-0.22,0,0)), (SIT_HOLD,(-0.22,0,0))]
    sit[head] = [(0,(0,0,0)), (SIT_IN,(0,0.10,0)), (SIT_HOLD*0.7,(0,-0.12,0)),
                 (SIT_HOLD,(0,0.06,0))]
    make_action(arm, 'sit', sit, SIT_HOLD)

    # ---- SLEEP ---- same defect as SIT: it snapped 57.3 degrees on loop.
    # Settles down, then holds with a slow breathing drift so it reads as
    # asleep rather than frozen.
    SL_IN, SL_HOLD = L * 1.4, L * 4.0
    slp = {}
    for b in tops:
        pose = (0.95 if b[0] == 'f' else -0.75, 0, 0)
        slp[b] = [(0,(0,0,0)), (SL_IN, pose), (SL_HOLD, pose)]
    for b in limbs:
        if b[:4] in ('felb','hkne'):
            slp[b] = [(0,(0,0,0)), (SL_IN,(1.0,0,0)), (SL_HOLD,(1.0,0,0))]
    d = P['sleep_drop']
    slp[neck] = [(0,(0,0,0)), (SL_IN,(d,0,0)), (SL_HOLD*0.6,(d+0.03,0,0)), (SL_HOLD,(d,0,0))]
    slp[head] = [(0,(0,0,0)), (SL_IN,(0.30,0.40,0)), (SL_HOLD,(0.30,0.40,0))]
    make_action(arm, 'sleep', slp, SL_HOLD)

    # ---- EAT: head to the floor, rhythmic chew ----
    make_action(arm, 'eat', {
        neck: [(0,(0,0,0)), (L*0.5,(P['eat_dip'],0,0)), (L*2.5,(P['eat_dip'],0,0)), (L*3,(0,0,0))],
        head: [(0,(0,0,0)), (L*0.8,(0.12,0,0)), (L*1.2,(-0.06,0,0)),
               (L*1.6,(0.12,0,0)), (L*2.0,(-0.06,0,0)), (L*3,(0,0,0))],
    }, L*3)

    # ---- REACT: head up and a happy wiggle ----
    rc = {
        neck: [(0,(0,0,0)), (L*0.4,(-0.30,0,0)), (L*1.6,(-0.26,0,0)), (L*2,(0,0,0))],
        head: [(0,(0,0,0)), (L*0.5,(0,0.26,0.18)), (L*1.0,(0,-0.24,-0.16)),
               (L*1.5,(0,0.18,0.12)), (L*2,(0,0,0))],
    }
    if P['tail']:
        rc[P['tail']] = [(0,(0,0,0)), (L*0.25,(0,0.5,0)), (L*0.5,(0,-0.5,0)),
                         (L*0.75,(0,0.5,0)), (L*1.0,(0,-0.5,0)), (L*2,(0,0,0))]
    make_action(arm, 'react', rc, L*2)

    # ---- SNIFF: nose down, small quick dips (all four species do this) ----
    make_action(arm, 'sniff', {
        neck: [(0,(0,0,0)), (L*0.4,(0.42,0,0)), (L*1.6,(0.40,0,0)), (L*2,(0,0,0))],
        head: [(0,(0,0,0)), (L*0.6,(0.10,0.12,0)), (L*0.9,(0.02,-0.10,0)),
               (L*1.2,(0.10,0.10,0)), (L*2,(0,0,0))],
    }, L*2)
    return arm


# ---------------------------------------------------------------------------
# RIGID FACIAL / CLAW ATTACHMENT
#
# The first rigged export skinned ONLY the body. Eyes, nose, claws and the
# hedgehog's spine mantle stayed separate unskinned objects in world space, so
# when the head bone rotated the muzzle deformed but the nose sphere did not
# move with it -- the "floating nose". The fix is to JOIN those pieces into the
# body before binding, then pin the rigid ones 100% to the bone they belong to,
# so they travel with the skull instead of being left behind.
# ---------------------------------------------------------------------------

RIGID_PREFIX = '__rigid__'


def tag_rigid(ob, bone):
    """Mark every vertex of a rigid part with the bone it must follow."""
    vg = ob.vertex_groups.new(name=RIGID_PREFIX + bone)
    vg.add([v.index for v in ob.data.vertices], 1.0, 'REPLACE')
    return ob


def join_into(body, parts):
    """Merge parts into the body mesh so a single skinned mesh carries them.
    Material slots and vertex groups survive the join."""
    parts = [p for p in parts if p and p.type == 'MESH']
    if not parts:
        return body
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    return body


def enforce_rigid_weights(body, arm):
    """After automatic weights, force each tagged part onto exactly one bone.
    Automatic weights would smear a nose across skull AND neck, which makes it
    stretch when the head turns; a rigid part should ride one bone cleanly."""
    bone_names = {b.name for b in arm.pose.bones}
    tagged = [vg for vg in body.vertex_groups if vg.name.startswith(RIGID_PREFIX)]
    report = []
    for vg in tagged:
        bone = vg.name[len(RIGID_PREFIX):]
        if bone not in bone_names:
            report.append((bone, 'NO SUCH BONE', 0))
            continue
        idxs = [v.index for v in body.data.vertices
                if any(g.group == vg.index for g in v.groups)]
        if not idxs:
            continue
        # Grow the rigid set into the surrounding skin. A rigid nose butted
        # against skin that deforms leaves a few millimetres of relative
        # slide at the seam; pinning the immediate collar of body vertices
        # to the same bone makes the junction move as one piece.
        import mathutils
        co = [body.data.vertices[i].co for i in idxs]
        ctr = sum(co, mathutils.Vector()) / len(co)
        rad = max((c - ctr).length for c in co)
        grow = rad * 1.45
        extra = [v.index for v in body.data.vertices
                 if v.index not in idxs and (v.co - ctr).length <= grow]
        idxs = idxs + extra
        target = body.vertex_groups.get(bone) or body.vertex_groups.new(name=bone)
        for other in body.vertex_groups:
            if other.name in bone_names and other.name != bone:
                try:
                    other.remove(idxs)
                except RuntimeError:
                    pass
        target.add(idxs, 1.0, 'REPLACE')
        report.append((bone, 'pinned', len(idxs)))
    for vg in tagged:
        body.vertex_groups.remove(vg)
    return report


def pin_snout(body, arm, bone, y_from):
    """Pin the whole snout forward of y_from to ONE bone.

    Measured cause of the bear's 8mm nose slide: the muzzle seam was a 2-bone
    blend (91.6% 'nose' / 8.4% 'skullm'). Linear blend skinning across two
    bones is NOT a rigid transform, so the seam shears slightly whenever the
    head swings. A muzzle is solid skull in life, so one bone is both the fix
    and the anatomically correct answer - and it leaves head movement intact,
    since the whole head still rotates on the neck and skull bones.
    """
    bone_names = {b.name for b in arm.pose.bones}
    if bone not in bone_names:
        print(f'    pin_snout: no bone {bone}')
        return 0
    idxs = [v.index for v in body.data.vertices if v.co.y > y_from]
    if not idxs:
        return 0
    target = body.vertex_groups.get(bone) or body.vertex_groups.new(name=bone)
    for other in body.vertex_groups:
        if other.name in bone_names and other.name != bone:
            try:
                other.remove(idxs)
            except RuntimeError:
                pass
    target.add(idxs, 1.0, 'REPLACE')
    print(f'    snout pinned to {bone}: {len(idxs)} verts forward of y={y_from}')
    return len(idxs)


# ---------------------------------------------------------------------------
# BAKING A 3D FIELD INTO AN EMISSIVE TEXTURE
#
# Swapping whole faces onto a glow material is too coarse here: at roughly 5mm
# per face a "fine circuit trace" stair-steps into a zigzag, which reads as
# damage rather than design.
#
# So the accent pattern is written as a smooth function of POSITION ON THE
# ANIMAL and rasterised into the UV layout the mesh already has. Each pixel of
# the texture is mapped back to its 3D point by barycentric interpolation, the
# field is evaluated there, and the result is anti-aliased for free because the
# field is continuous.
#
# This is the same idea the README warned about - glTF drops Blender's
# procedural nodes - except the procedural is evaluated here and baked, so what
# ships is a plain image texture that every loader understands.
# ---------------------------------------------------------------------------

def band(v, centre, half, soft=0.004):
    """1 inside a band, feathering to 0 across `soft`. Fields built from these
    are continuous, so the bake anti-aliases them instead of stair-stepping."""
    d = abs(v - centre)
    if d <= half:
        return 1.0
    if d >= half + soft:
        return 0.0
    return 1.0 - (d - half) / soft


def box_field(v, lo, hi, soft=0.004):
    """1 between lo and hi with feathered ends."""
    return band(v, (lo + hi) * 0.5, (hi - lo) * 0.5, soft)


def bake_emissive(ob, field, size=1024, uv_name=None, pad=2):
    """field(x, y, z, bounds) -> (r, g, b) with 0,0,0 meaning "no accent".

    Returns a Blender image holding the baked emission, or None if the mesh
    has no UVs. Triangles are rasterised directly; `pad` dilates the result so
    bilinear sampling cannot bleed background in at island edges.
    """
    import numpy as np
    me = ob.data
    if not me.uv_layers:
        return None
    uv_layer = me.uv_layers[uv_name] if uv_name else me.uv_layers.active
    me.calc_loop_triangles()

    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    bounds = (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))

    buf = np.zeros((size, size, 3), dtype=np.float32)
    hit = np.zeros((size, size), dtype=bool)

    co = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices], dtype=np.float64)
    uvs = np.array([uv_layer.data[i].uv[:] for i in range(len(uv_layer.data))],
                   dtype=np.float64)

    for tri in me.loop_triangles:
        li = tri.loops
        vi = tri.vertices
        t_uv = uvs[list(li)] * (size - 1)
        p3 = co[list(vi)]
        minx = max(0, int(np.floor(t_uv[:, 0].min())) - 1)
        maxx = min(size - 1, int(np.ceil(t_uv[:, 0].max())) + 1)
        miny = max(0, int(np.floor(t_uv[:, 1].min())) - 1)
        maxy = min(size - 1, int(np.ceil(t_uv[:, 1].max())) + 1)
        if maxx < minx or maxy < miny:
            continue
        gx, gy = np.meshgrid(np.arange(minx, maxx + 1), np.arange(miny, maxy + 1))
        px = gx + 0.5
        py = gy + 0.5
        ax, ay = t_uv[0]; bx, by = t_uv[1]; cx, cy = t_uv[2]
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-12:
            continue
        w0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den
        w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -0.002) & (w1 >= -0.002) & (w2 >= -0.002)
        if not inside.any():
            continue
        P = (w0[..., None] * p3[0] + w1[..., None] * p3[1] + w2[..., None] * p3[2])
        sel = np.argwhere(inside)
        for sy, sx in sel:
            X, Y, Z = P[sy, sx]
            r, g, bl = field(float(X), float(Y), float(Z), bounds)
            if r or g or bl:
                buf[gy[sy, sx], gx[sy, sx]] = (r, g, bl)
            hit[gy[sy, sx], gx[sy, sx]] = True

    # dilate so bilinear sampling at island borders cannot pull in black
    for _ in range(max(0, pad)):
        lit = buf.max(axis=2) > 0.0
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            shifted = np.roll(np.roll(buf, dy, axis=0), dx, axis=1)
            s_lit = np.roll(np.roll(lit, dy, axis=0), dx, axis=1)
            take = (~lit) & s_lit & hit
            buf[take] = shifted[take]

    img = bpy.data.images.new(ob.name + '_Emissive', size, size, alpha=True,
                              float_buffer=False)
    img.colorspace_settings.name = 'sRGB'
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(buf, 0.0, 1.0)
    # Alpha carries the accent's own coverage. The glow ships on a separate
    # decal shell (see glow_shell) whose transparency comes from here, which
    # is what keeps the edges smooth instead of face-shaped.
    lum = rgba[:, :, 0] * 0.33 + rgba[:, :, 1] * 0.5 + rgba[:, :, 2] * 0.17
    rgba[:, :, 3] = np.clip(lum * 2.4, 0.0, 1.0)
    img.pixels.foreach_set(rgba.reshape(-1))
    img.pack()
    return img


def glow_shell(ob, img, field, colour=(1.0, 1.0, 1.0), strength=1.0,
               threshold=0.10, offset=0.0012, name=None):
    """A thin transparent copy of just the accent areas, carrying the glow.

    Why a separate object at all: the room tone-maps with ACES, which
    desaturates a bright emissive into grey - a pure green glow measured as
    ZERO green pixels on screen. Turning tone mapping off fixes the colour but
    bleaches the fur with it, because one material cannot have a tone-mapped
    diffuse and an untone-mapped emission.

    So the glow lives on its own material, which the room renders with
    toneMapped = false while the coat keeps its natural tone-mapped look. The
    shell is a duplicate of the body's own faces, so it deforms with the rig;
    its shape within those faces comes from the texture's alpha, which is what
    keeps the edges smooth rather than stair-stepped.
    """
    me = ob.data
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    bounds = (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))

    keep = []
    for poly in me.polygons:
        best = 0.0
        for vi in poly.vertices:
            v = me.vertices[vi].co
            r, g, b = field(v.x, v.y, v.z, bounds)
            best = max(best, r, g, b)
        c = poly.center
        r, g, b = field(c.x, c.y, c.z, bounds)
        best = max(best, r, g, b)
        if best >= threshold:
            keep.append(poly.index)
    if not keep:
        return None

    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.duplicate()
    shell = bpy.context.view_layer.objects.active
    shell.name = (name or ob.name) + '_Glow'

    keep_set = set(keep)
    bm = bmesh.new()
    bm.from_mesh(shell.data)
    bm.faces.ensure_lookup_table()
    doomed = [f for f in bm.faces if f.index not in keep_set]
    bmesh.ops.delete(bm, geom=doomed, context='FACES')
    # lift it clear of the coat so it never z-fights
    for v in bm.verts:
        n = v.normal
        v.co.x += n.x * offset
        v.co.y += n.y * offset
        v.co.z += n.z * offset
    bm.to_mesh(shell.data)
    bm.free()
    shell.data.update()
    if not shell.data.polygons:
        bpy.data.objects.remove(shell, do_unlink=True)
        return None

    mat = bpy.data.materials.new((name or ob.name) + 'Glow')
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (0.0, 0.0, 0.0, 1.0)
    bsdf.inputs['Roughness'].default_value = 0.35
    bsdf.inputs['Metallic'].default_value = 0.0
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Linear'
    if 'Emission Color' in bsdf.inputs:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = strength
    nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    mat.blend_method = 'BLEND'
    mat.use_backface_culling = True
    shell.data.materials.clear()
    shell.data.materials.append(mat)
    return shell


def attach_emissive(mat, img, strength=1.0):
    """Wire a baked image into the material's emission. glTF exports this as
    emissiveTexture + emissiveFactor, which three.js reads directly."""
    nt = mat.node_tree
    bsdf = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    tex.interpolation = 'Linear'
    if 'Emission Color' in bsdf.inputs:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = strength
    else:
        nt.links.new(tex.outputs['Color'], bsdf.inputs['Emission'])
        bsdf.inputs['Emission Strength'].default_value = strength
    return tex


# ---------------------------------------------------------------------------
# ANATOMY-ANCHORED ACCENT FIELDS
#
# Writing accents in normalised bounding-box coordinates meant guessing where
# the chest was on each species, and the guesses were wrong - the bear's core
# landed on its elbow. These place a marking relative to the SAME named joints
# that shaped the animal, so "a ring around the neck" means the neck on every
# species regardless of its proportions.
# ---------------------------------------------------------------------------

def seg_param(p, a, b):
    """Where p projects onto segment a->b, as 0..1, plus its distance to the
    segment axis. Returns (t, radial_distance)."""
    ax, ay, az = a
    bx, by, bz = b
    dx, dy, dz = bx - ax, by - ay, bz - az
    L2 = dx * dx + dy * dy + dz * dz
    if L2 < 1e-12:
        d = ((p[0] - ax) ** 2 + (p[1] - ay) ** 2 + (p[2] - az) ** 2) ** 0.5
        return 0.0, d
    t = ((p[0] - ax) * dx + (p[1] - ay) * dy + (p[2] - az) * dz) / L2
    tc = max(0.0, min(1.0, t))
    cx, cy, cz = ax + dx * tc, ay + dy * tc, az + dz * tc
    d = ((p[0] - cx) ** 2 + (p[1] - cy) ** 2 + (p[2] - cz) ** 2) ** 0.5
    return t, d


def ring(p, a, b, t_centre, t_half, soft=0.05):
    """A band wrapped around the limb/neck segment a->b at position t."""
    t, _ = seg_param(p, a, b)
    return band(t, t_centre, t_half, soft)


def blob(p, c, radius, soft=None):
    """A smooth sphere of influence around a point - a core, a node dot."""
    d = ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) ** 0.5
    soft = radius * 0.35 if soft is None else soft
    return band(d, 0.0, radius, soft)


def shell(p, c, radius, thick, soft=None):
    """A hollow ring around a point - the containment ring of a core."""
    d = ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) ** 0.5
    soft = thick * 0.6 if soft is None else soft
    return band(d, radius, thick, soft)


def along(p, a, b, t0, t1, radial_lo, radial_hi, soft=0.004):
    """A stripe running along a segment between two parameters, restricted to
    a radial shell so it sits on the surface rather than through the body."""
    t, d = seg_param(p, a, b)
    if t < t0 or t > t1:
        return 0.0
    return band(d, (radial_lo + radial_hi) * 0.5, (radial_hi - radial_lo) * 0.5, soft)


def seg_frame(p, a, b):
    """(t, radial distance, angle) for p about the axis a->b.

    The angle is measured around the body axis from "up" (+z), so a marking
    can be pinned to the flank, the spine or the belly and then allowed to run
    the LENGTH of the animal. Using radial distance alone - as the first pass
    did - only ever produces rings around the body, which is why the husky
    came out looking like a ribcage.
    """
    import math
    ax, ay, az = a
    bx, by, bz = b
    dx, dy, dz = bx - ax, by - ay, bz - az
    L2 = dx * dx + dy * dy + dz * dz
    if L2 < 1e-12:
        return 0.0, 0.0, 0.0
    t = ((p[0] - ax) * dx + (p[1] - ay) * dy + (p[2] - az) * dz) / L2
    tc = max(0.0, min(1.0, t))
    cx, cy, cz = ax + dx * tc, ay + dy * tc, az + dz * tc
    rx, ry, rz = p[0] - cx, p[1] - cy, p[2] - cz
    d = (rx * rx + ry * ry + rz * rz) ** 0.5
    # project the radial vector onto a plane whose "up" is +z and "side" is +x
    L = L2 ** 0.5
    ux, uy, uz = dx / L, dy / L, dz / L
    # up reference, orthogonalised against the axis
    upx, upy, upz = 0.0, 0.0, 1.0
    dot = upx * ux + upy * uy + upz * uz
    upx, upy, upz = upx - ux * dot, upy - uy * dot, upz - uz * dot
    n = (upx * upx + upy * upy + upz * upz) ** 0.5
    if n < 1e-9:
        return t, d, 0.0
    upx, upy, upz = upx / n, upy / n, upz / n
    sx = uy * upz - uz * upy
    sy = uz * upx - ux * upz
    sz = ux * upy - uy * upx
    cu = rx * upx + ry * upy + rz * upz
    cs = rx * sx + ry * sy + rz * sz
    ang = math.degrees(math.atan2(cs, cu))     # 0 = spine, +/-90 = flank
    return t, d, ang
