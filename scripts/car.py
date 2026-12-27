"""Prepare a supplied car model for the viewer.

Blender -b --python-exit-code 1 -P scripts/car.py -- /path/to/car.fbx working.glb
gltf-transform optimize working.glb public/car.glb --compress meshopt --simplify false --texture-compress webp

Expects the nose at +Y and up at +Z. The design itself is left as supplied.
"""
import bpy, bmesh, sys
from mathutils import Matrix, Vector
from math import pi
source, output = sys.argv[-2:]
LENGTH = 4.65
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']

lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for o in meshes:
    world = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = Matrix.Identity(4)
    o.data = o.data.copy()
    o.data.transform(world)
    # The supplied interior has a few corrupted vertices far outside the car.
    bm = bmesh.new(); bm.from_mesh(o.data)
    bad = [v for v in bm.verts if not all(abs(c) < 10 for c in v.co)]
    if bad:
        print('Removed', len(bad), 'corrupted vertices from', o.name)
        bmesh.ops.delete(bm, geom=bad, context='VERTS'); bm.to_mesh(o.data)
    bm.free()
    for v in o.data.vertices:
        lo = Vector(map(min, lo, v.co)); hi = Vector(map(max, hi, v.co))
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)

centre = (lo + hi) / 2
fit = Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Scale(LENGTH / (hi.y - lo.y), 4) @ Matrix.Translation((-centre.x, -centre.y, -lo.z))
for o in meshes: o.data.transform(fit)

# name: metallic, roughness, clear coat
FINISH = {'primary': (.35, .34, 1), 'boot_ok.5': (0, .4, .6), 'wheel.0': (.3, .45, 0), 'wheel.1': (.3, .45, 0),
          'wheel.2': (0, .9, 0), 'wheel.3': (.6, .4, 0), 'peredfar.0': (.1, .15, 1), 'chassis.9': (.1, .15, 1)}
# Only these textures have real transparency. Blending solid panels breaks their draw order.
CUTOUT = {'chassis.2', 'wheel.3', '$hm!TT.0'}
for m in bpy.data.materials:
    if not m.node_tree: continue
    s = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not s: continue
    metal, rough, coat = FINISH.get(m.name, (0, .6, 0))
    drop = ['Metallic', 'Roughness', 'Specular IOR Level', 'Normal'] + ([] if m.name in CUTOUT else ['Alpha'])
    for key in drop:
        for link in list(s.inputs[key].links): m.node_tree.links.remove(link)
    if m.name not in CUTOUT: s.inputs['Alpha'].default_value = 1
    s.inputs['Metallic'].default_value = metal
    s.inputs['Roughness'].default_value = rough
    s.inputs['Coat Weight'].default_value = coat
    s.inputs['Coat Roughness'].default_value = .05
    if m.name == 'Car windshield glass':
        s.inputs['Base Color'].default_value = (.01, .012, .014, 1)
        s.inputs['Alpha'].default_value = .72
        s.inputs['Roughness'].default_value = .05
bpy.ops.export_scene.gltf(filepath=output, export_apply=True, export_yup=True)
