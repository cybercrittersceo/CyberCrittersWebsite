import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import bramcore
ob, extras = bramcore.build(sys.argv[sys.argv.index('--fur')+1] if '--fur' in sys.argv else None)
me = ob.data
print('color_attributes:', [(a.name, a.domain, a.data_type) for a in me.color_attributes])
if 'Coat' in me.color_attributes:
    d = me.color_attributes['Coat'].data
    vals = [tuple(round(c,3) for c in d[i].color[:3]) for i in (0, len(d)//3, len(d)//2, len(d)-1)]
    print('sample coat colours:', vals)
    rs=[d[i].color[0] for i in range(len(d))]
    print('red channel range: %.3f .. %.3f' % (min(rs), max(rs)))
mat = ob.data.materials[0]
print('body material:', mat.name)
for n in mat.node_tree.nodes:
    print('   node', n.bl_idname, getattr(n,'layer_name',''), getattr(n,'attribute_name',''))
for l in mat.node_tree.links:
    print('   link', l.from_node.bl_idname, '->', l.to_node.bl_idname, l.to_socket.name)
print('claw sample material:', extras[-1].data.materials[0].name if extras[-1].data.materials else 'NONE')
cb = extras[-1].data.materials[0].node_tree.nodes['Principled BSDF']
print('claw base color:', tuple(round(c,3) for c in cb.inputs['Base Color'].default_value))
