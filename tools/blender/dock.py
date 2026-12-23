
import bpy, random, sys
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; T = 2.1; N = 14; random.seed(9); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = True
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; s.cycles.device = 'GPU'
def mat(kind, nail=False):
    m = bpy.data.materials.new(kind); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); l.new(e.outputs[0], o.inputs[0]); M = lambda op, a, b: (lambda q: ([l.new(x, q.inputs[i]) if hasattr(x, 'links') else setattr(q.inputs[i], 'default_value', x) for i, x in enumerate((a, b))], q.outputs[0])[1])((lambda q: (setattr(q, 'operation', op), q)[1])(n.new('ShaderNodeMath')))
    tc = n.new('ShaderNodeTexCoord'); oi = n.new('ShaderNodeObjectInfo'); add = n.new('ShaderNodeVectorMath'); add.operation = 'ADD'; l.new(tc.outputs['Object'], add.inputs[0]); cb = n.new('ShaderNodeCombineXYZ'); l.new(M('MULTIPLY', oi.outputs['Random'], 37.0), cb.inputs[0]); l.new(M('MULTIPLY', oi.outputs['Random'], 91.0), cb.inputs[1]); l.new(cb.outputs[0], add.inputs[1])
    def nz(sx, sy, det, dist=0): mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sx, sy, 1); l.new(add.outputs[0], mp.inputs[0]); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1; t.inputs['Detail'].default_value = det; t.inputs['Distortion'].default_value = dist; l.new(mp.outputs[0], t.inputs['Vector']); return t.outputs[0]
    g1 = nz(55, 2.2, 6, .8); g2 = nz(170, 4, 5, .3); g3 = nz(6, 3, 5); cr = n.new('ShaderNodeMapRange'); cr.inputs[1].default_value = .60; cr.inputs[2].default_value = .68; l.new(nz(48, .9, 3, 1.2), cr.inputs[0]); H = M('SUBTRACT', M('ADD', M('MULTIPLY', g1, .5), M('MULTIPLY', g2, .35)), M('MULTIPLY', cr.outputs[0], .5))
    if kind == 'n':
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .0 if nail else .9; b.inputs['Distance'].default_value = .006; l.new(H, b.inputs['Height']); v = n.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; v.inputs[1].default_value = (.5, .5, .5); v.inputs[2].default_value = (.5, .5, .5); l.new(b.outputs[0], v.inputs[0]); l.new(v.outputs[0], e.inputs[0])
    else:
        c = n.new('ShaderNodeValToRGB'); q = c.color_ramp; cs = [(.0, (.10, .072, .05, 1)), (.35, (.19, .155, .12, 1)), (.6, (.27, .235, .195, 1)), (1, (.36, .33, .29, 1))] if not nail else [(0, (.07, .045, .035, 1)), (1, (.12, .08, .06, 1))]; q.elements[0].position = cs[0][0]; q.elements[0].color = cs[0][1]; q.elements[1].position = 1; q.elements[1].color = cs[-1][1]
        for pp, cc in cs[1:-1]: k = q.elements.new(pp); k.color = cc
        l.new(M('ADD', M('MULTIPLY', H, .75), M('ADD', M('MULTIPLY', g3, .35), M('MULTIPLY', oi.outputs['Random'], .26))), c.inputs[0]); a = n.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .05; x = n.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; l.new(c.outputs[0], x.inputs[0]); l.new(M('MULTIPLY', M('POWER', a.outputs['AO'], 1.5), M('SUBTRACT', 1.0, M('MULTIPLY', cr.outputs[0], .55))), x.inputs['Scale']); l.new(x.outputs[0], e.inputs[0])
    return m
W = T / N; O = []; mc = (mat('c'), mat('c', True)); mn = (mat('n'), mat('n', True))
for i in range(N):
    j0 = random.uniform(.2, T - .2); h = random.uniform(-.004, .004); r = random.uniform(-.012, .012); bw = W - random.uniform(.007, .013)
    for a, b in ((j0 - T, j0), (j0, j0 + T)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(-T / 2 + (i + .5) * W, -T / 2 + (a + b) / 2, h - .02)); o = bpy.context.object; o.scale = (bw, b - a - .006, .04); o.rotation_euler = (0, r, 0); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); m = o.modifiers.new('b', 'BEVEL'); m.width = .005; m.segments = 3; o.data.materials.append(None); O.append((o, 0))
        for y in (a + .035, b - .035, *(k * .525 for k in range(4))):
            if y < 0 or y > T: continue
            for q in (-.28, .28): bpy.ops.mesh.primitive_cylinder_add(radius=.0062, depth=.004, vertices=16, location=(-T / 2 + (i + .5 + q) * W, -T / 2 + y, h + .0008)); o = bpy.context.object; o.data.materials.append(None); O.append((o, 1))
bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, -.06)); o = bpy.context.object; o.data.materials.append(None); O.append((o, 1)); random.seed(2)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = T; co = bpy.data.objects.new('c', c); co.location = (0, 0, 2); bpy.context.collection.objects.link(co); s.camera = co; s.render.resolution_x = s.render.resolution_y = 1024; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.quality = 88; s.world = bpy.data.worlds.new('w')
for M_, vt, f in ((mc, 'Standard', 'd'), (mn, 'Raw', 'n')):
    for o, k in O: o.data.materials[0] = M_[k]
    s.view_settings.view_transform = vt; s.render.filepath = OUT + f'/m_dock_{f}.webp'; bpy.ops.render.render(write_still=True)
