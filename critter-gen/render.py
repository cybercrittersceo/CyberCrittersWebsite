"""Studio turntable render of a generated GLB: front, side, three-quarter."""
import sys, os, math, bpy
from mathutils import Vector

glb = sys.argv[sys.argv.index('--glb')+1]
outdir = sys.argv[sys.argv.index('--outdir')+1]
tag = sys.argv[sys.argv.index('--tag')+1]
os.makedirs(outdir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
# combined bounds
mn = Vector(( 1e9, 1e9, 1e9)); mx = Vector((-1e9,-1e9,-1e9))
for o in obs:
    for c in o.bound_box:
        w = o.matrix_world @ Vector(c)
        mn = Vector((min(mn[i], w[i]) for i in range(3)))
        mx = Vector((max(mx[i], w[i]) for i in range(3)))
ctr = (mn+mx)/2; size = (mx-mn); rad = max(size)*0.5

# neutral studio: soft key + fill + rim, mid-grey backdrop
world = bpy.data.worlds.new('W'); bpy.context.scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.26,0.26,0.28,1)
world.node_tree.nodes['Background'].inputs[1].default_value = 1.1
def lamp(name, loc, energy, size=3.0):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size
    o = bpy.data.objects.new(name, d); o.location = loc
    bpy.context.collection.objects.link(o)
    dirv = (ctr - Vector(loc)).normalized()
    o.rotation_euler = dirv.to_track_quat('-Z','Y').to_euler()
    return o
lamp('key',  (ctr.x+rad*2.4, ctr.y-rad*2.0, ctr.z+rad*2.2), 420)
lamp('fill', (ctr.x-rad*2.6, ctr.y-rad*1.4, ctr.z+rad*1.0), 150)
lamp('rim',  (ctr.x-rad*0.6, ctr.y+rad*2.8, ctr.z+rad*1.8), 260)

cam_d = bpy.data.cameras.new('C'); cam_d.lens = 50
cam = bpy.data.objects.new('C', cam_d); bpy.context.collection.objects.link(cam)
bpy.context.scene.camera = cam

sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in \
    [i.identifier for i in sc.render.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
sc.render.resolution_x = 900; sc.render.resolution_y = 760
sc.render.film_transparent = False
try: sc.eevee.taa_render_samples = 48
except Exception: pass

VIEWS = {'front': (0, -1, 0.18), 'side': (1, 0, 0.14), 'threequarter': (0.85, -0.85, 0.30)}
dist = rad * 4.2
for name, d in VIEWS.items():
    v = Vector(d); v.normalize()
    cam.location = ctr + v*dist + Vector((0,0,rad*0.10))
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath = os.path.join(outdir, f'{tag}-{name}.png')
    bpy.ops.render.render(write_still=True)
    print('  rendered', sc.render.filepath)
print('bounds m:', tuple(round(x,3) for x in size))
