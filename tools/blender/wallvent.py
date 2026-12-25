# Alley wall vent: blender -b --factory-startup --python wallvent.py -- Vent.glb OUTDIR
# Takes the supplied model, drops what the wall hides, thins the rest and bakes its materials onto one sheet. wallvent_pack.py then puts it into the game's files.
import bpy, bmesh, sys, math, json, numpy as np
from mathutils import Vector
SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; SIZE = 1024
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC); D = bpy.data
objs = [o for o in D.objects if o.type == 'MESH']; keep = []; screen = None
def apply(o):
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
def strip(o, bad): # delete the faces for which bad(normal, centre) holds
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if bad(f.normal, f.calc_center_median())], context='FACES'); b.to_mesh(o.data); b.free()
def thin(o, ratio): # one welded shell, then fewer triangles
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(o.data); b.free()
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
for o in objs:
    apply(o); n = o.name; print(n, [round(v, 3) for v in o.bound_box[0]], [round(v, 3) for v in o.bound_box[6]]) # Blender axes: x across, z up, the wall is at y = 0 and the vent looks to -y
    if n.startswith('Intake'): strip(o, lambda N, c: N.y > -.9); screen = o; continue
    if n.startswith('Wall gasket'): D.objects.remove(o); continue
    if n.startswith('Back pan'): strip(o, lambda N, c: N.y > .7); thin(o, .4)
    elif n.startswith('Louver'): thin(o, .2)
    elif n.startswith('Socket'): strip(o, lambda N, c: N.y > .5); thin(o, .09)
    elif n.startswith('Pressed'): strip(o, lambda N, c: N.y > .9); thin(o, .55)
    else: strip(o, lambda N, c: N.y > .9); thin(o, .3)
    keep.append(o)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in keep]; bpy.context.view_layer.objects.active = keep[0]; bpy.ops.object.join(); V = bpy.context.object
V.data.polygons.foreach_set('use_smooth', np.ones(len(V.data.polygons), bool))
if V.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
V.data.set_sharp_from_angle(angle=math.radians(40)); w = V.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='w')
for m in D.materials: # the model's own layout must stay in use while the new one is filled
    if m.node_tree:
        for t in [n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE']:
            if not t.inputs['Vector'].is_linked: q = m.node_tree.nodes.new('ShaderNodeUVMap'); q.uv_map = V.data.uv_layers[0].name; m.node_tree.links.new(q.outputs[0], t.inputs['Vector'])
old = V.data.uv_layers[0].name; new = V.data.uv_layers.new(name='bake'); V.data.uv_layers.active = new
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.004, area_weight=.3); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
new = V.data.uv_layers['bake']; new.active_render = True
for m in D.materials: # normals are measured against the new layout
    for t in ([n for n in m.node_tree.nodes if n.type == 'NORMAL_MAP'] if m.node_tree else []): t.uv_map = old
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 64; S.cycles.device = 'CPU'; S.render.bake.margin = 6
S.world = D.worlds.new('w')
def bake(kind, name, noncolor=True):
    im = D.images.new(name, SIZE, SIZE, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color' if noncolor else 'sRGB'
    for s in V.material_slots: t = s.material.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; t.name = 'B'; s.material.node_tree.nodes.active = t
    S.cycles.samples = 96 if kind == 'AO' else 4; bpy.ops.object.select_all(action='DESELECT'); V.select_set(True); bpy.context.view_layer.objects.active = V; bpy.ops.object.bake(type=kind, use_clear=True, margin=6)
    a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a)
    for s in V.material_slots: s.material.node_tree.nodes.remove(s.material.node_tree.nodes['B'])
    return a.reshape(SIZE, SIZE, 4)[::-1, :, :3].copy()
def emit(sock): # shows one input of every material as plain light
    for s in V.material_slots:
        T = s.material.node_tree; b = next(n for n in T.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in T.nodes if n.type == 'OUTPUT_MATERIAL'); e = T.nodes.get('EM') or T.nodes.new('ShaderNodeEmission'); e.name = 'EM'; i = b.inputs[sock]
        for l in list(e.inputs[0].links): T.links.remove(l)
        if i.is_linked: T.links.new(i.links[0].from_socket, e.inputs[0])
        else: v = i.default_value; e.inputs[0].default_value = tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
        T.links.new(e.outputs[0], out.inputs[0])
nrm = bake('NORMAL', 'n'); ao = bake('AO', 'ao'); R = {}
for k, s in (('col', 'Base Color'), ('rough', 'Roughness'), ('metal', 'Metallic')): emit(s); R[k] = bake('EMIT', k)
def mesh(o, uv): # one vertex per distinct corner, in game axes: x across, y up, z out of the wall
    me = o.data; me.calc_loop_triangles(); U = me.uv_layers[uv].data; M = {}; P = []; N = []; T = []; I = []
    for t in me.loop_triangles:
        for l in t.loops:
            p = me.vertices[me.loops[l].vertex_index].co; n = me.corner_normals[l].vector; u = U[l].uv; k = (round(p.x, 5), round(p.y, 5), round(p.z, 5), round(n.x, 2), round(n.y, 2), round(n.z, 2), round(u.x, 4), round(u.y, 4))
            if k not in M: M[k] = len(P); P.append((p.x, p.z, -p.y)); N.append((n.x, n.z, -n.y)); T.append((u.x, 1 - u.y))
            I.append(M[k])
    print(o.name, len(P), 'corners', len(I) // 3, 'triangles'); return dict(P=P, N=N, T=T, I=I)
json.dump(dict(body=mesh(V, 'bake'), screen=mesh(screen, screen.data.uv_layers[0].name)), open(OUT + '/mesh.json', 'w')); np.savez_compressed(OUT + '/maps.npz', nrm=nrm, ao=ao, **R)
