
import bpy, bmesh, math, random, sys, numpy as np
from mathutils import Vector, noise
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; T = 1.6; random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; s.cycles.device = 'GPU'
def mat(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); l.new(e.outputs[0], o.inputs[0])
    if kind == 'n': g = n.new('ShaderNodeNewGeometry'); v = n.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; v.inputs[1].default_value = (.5, .5, .5); v.inputs[2].default_value = (.5, .5, .5); l.new(g.outputs['Normal'], v.inputs[0]); l.new(v.outputs[0], e.inputs[0])
    else:
        a = n.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .10; a.samples = 16; r = n.new('ShaderNodeObjectInfo'); c = n.new('ShaderNodeValToRGB'); q = c.color_ramp; q.elements[0].color = (.115, .098, .085, 1); q.elements[1].color = (.30, .285, .27, 1); k = q.elements.new(.35); k.color = (.19, .175, .165, 1); k = q.elements.new(.62); k.color = (.165, .115, .085, 1); k = q.elements.new(.7); k.color = (.22, .21, .205, 1); l.new(r.outputs['Random'], c.inputs[0]); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 90; t.inputs['Detail'].default_value = 8; g = n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Position'], t.inputs['Vector']); mr = n.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .62; mr.inputs[4].default_value = 1.35; l.new(t.outputs[0], mr.inputs[0]); pw = n.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.35; l.new(a.outputs['AO'], pw.inputs[0]); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(pw.outputs[0], mu.inputs[0]); l.new(mr.outputs[0], mu.inputs[1]); x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; l.new(c.outputs[0], x.inputs[0]); l.new(mu.outputs[0], x.inputs['Scale']); l.new(x.outputs[0], e.inputs[0])
    return m
MC, MN = mat('c'), mat('n'); R = []
for i in range(26):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=1); sd = Vector((i * 7.1, i * 3.3, 0)); pl = [(Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(), random.uniform(.55, .85)) for _ in range(17)]
    for v in b.verts:
        c = v.co.copy()
        for d, h in pl:
            k = c.dot(d)
            if k > h: c -= d * (k - h) * .985
        v.co = c * (1 + .06 * noise.noise(c * 2.6 + sd) + .025 * noise.noise(c * 9 + sd))
    me = bpy.data.meshes.new('r%d' % i); b.to_mesh(me); b.free(); me.materials.append(MC); [setattr(f, 'use_smooth', True) for f in me.polygons]; me.set_sharp_from_angle(angle=.42); R.append(me)
def put(me, x, y, z, r, sc):
    for dx in (-T, 0, T):
        for dy in (-T, 0, T):
            if abs(x + dx) < T / 2 + .1 and abs(y + dy) < T / 2 + .1: o = bpy.data.objects.new('o', me); o.location = (x + dx, y + dy, z); o.rotation_euler = r; o.scale = sc; bpy.context.collection.objects.link(o); L.append(o)
L = []; bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, -.045)); bpy.context.object.data.materials.append(MC)
for k in range(8600): lay = k / 8600; g = random.uniform(.017, .034) * (1.0 if lay > .3 else .8); put(random.choice(R), random.uniform(-T / 2, T / 2), random.uniform(-T / 2, T / 2), -.03 + lay * .035 + random.uniform(-.006, .006), [random.uniform(0, 6.28) for _ in range(3)], (g, g * random.uniform(.7, 1), g * random.uniform(.55, .9)))
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = T; co = bpy.data.objects.new('c', c); co.location = (0, 0, 2); bpy.context.collection.objects.link(co); s.camera = co; s.render.resolution_x = s.render.resolution_y = 1024; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.quality = 86; w = bpy.data.worlds.new('w'); s.world = w
s.view_settings.view_transform = 'Standard'; s.render.filepath = OUT + '/m_ballast_d.webp'; bpy.ops.render.render(write_still=True)
s.view_settings.view_transform = 'Raw'; s.cycles.samples = 24
for me in R: me.materials[0] = MN
bpy.data.meshes[-1]; [o.data.materials.__setitem__(0, MN) for o in bpy.context.collection.objects if o.type == 'MESH' and o.data.name.startswith('Plane')]
s.render.filepath = OUT + '/m_ballast_n.webp'; bpy.ops.render.render(write_still=True)
