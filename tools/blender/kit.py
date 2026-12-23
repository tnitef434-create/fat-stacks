# small modelling kit on top of Blender: everything in game axes (x side, y up, z forward), metres
import bpy, bmesh, math, json, gzip, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
MATS = [ # name, colour, roughness, metalness, kind (0 plain 1 paint 2 head 3 tail 4 amber 5 plate 6 glow)
 ('paint',(1,1,1),.36,.0,1),('trim',(.018,.019,.021),.5,0,0),('dark',(.006,.006,.007),.9,0,0),('chrome',(.78,.8,.83),.12,1,0),('rubber',(.022,.022,.024),.85,0,0),
 ('cabin',(.035,.034,.036),.75,0,0),('silver',(.62,.65,.69),.22,1,0),('tail',(.30,.008,.006),.12,0,3),('glass',(.02,.025,.028),.04,0,0),('lens',(.8,.86,.9),.05,0,2),
 ('plate',(1,1,1),.4,0,5),('rim',(.50,.52,.55),.3,1,0),('disc',(.33,.33,.34),.35,1,0),('amber',(.55,.16,.01),.2,0,4),('leather',(.09,.065,.045),.6,0,0),('red',(.35,.02,.015),.4,0,0),('white',(.8,.8,.78),.45,0,0),('steel',(.22,.23,.25),.45,.8,0),('wood',(.22,.11,.05),.5,0,0),('yellow',(.75,.42,.03),.45,0,0),('glow',(1,.95,.85),.4,0,6),('hull',(.05,.09,.16),.35,0,0),('brass',(.62,.42,.16),.25,1,0),('grey',(.30,.31,.32),.6,0,0),('green',(.03,.12,.07),.5,0,0),('pane',(.006,.008,.010),.04,0,7),('slat',(.175,.088,.042),.5,0,8),('deck',(.24,.105,.036),.2,0,9),('navy',(.018,.045,.10),.36,0,0),('ivory',(.72,.66,.54),.45,0,0),('burg',(.17,.018,.02),.28,0,0),('rust',(.12,.055,.03),.8,.2,0),('iron',(.045,.042,.040),.6,.5,0),('stain',(.56,.58,.60),.26,1,0),('gun',(.10,.105,.11),.4,.85,0),('plank',(.20,.13,.08),.8,0,9),('decal',(1,1,1),.5,0,5),('sig',(.9,.02,.01),.3,0,3),('hazy',(.60,.34,.015),.45,0,0),('bronze',(.23,.135,.055),.38,1,0),('sack',(.42,.37,.29),.85,0,0),('concr',(.36,.35,.33),.85,0,0),('gred',(.16,.008,.008),.25,0,0),('gamb',(.22,.09,.005),.25,0,0),('ggrn',(.01,.12,.06),.25,0,0),('stone',(.60,.55,.47),.78,0,0),('patina',(.115,.105,.062),.42,1,0)]
MI = {m[0]: i for i, m in enumerate(MATS)}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n, c, r, m, k in MATS:
        q = bpy.data.materials.new(n); q.use_nodes = True; b = q.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1) if n != 'paint' else (.02, .09, .22, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
        if n == 'paint': b.inputs['Coat Weight'].default_value = 1
        if n in ('glass', 'lens'): b.inputs['Alpha'].default_value = .45 if n == 'glass' else .25
def obj(name, V, F, mat='paint', mats=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(f) for f in F]); [me.materials.append(bpy.data.materials[m[0]]) for m in MATS]
    me.polygons.foreach_set('material_index', np.full(len(me.polygons), MI[mat], np.int32) if mats is None else np.array(mats, np.int32)); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def fix(o, dist=1e-5):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=dist); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); o.data.update(); return o
def area(me): return sum(p.area for p in me.polygons)
def cut(o, c, op='DIFFERENCE', keep=False): # tries each solver until the result is believable
    A0 = area(o.data); done = False
    for solver, tol in (('MANIFOLD', 0), ('EXACT', 0), ('EXACT', 1), ('FLOAT', 0)):
        m = o.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = c; m.solver = solver
        if solver == 'EXACT': m.use_self = bool(tol); m.use_hole_tolerant = bool(tol)
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); A1 = area(me); b = bmesh.new(); b.from_mesh(me); op_ = sum(1 for e in b.edges if len(e.link_faces) != 2); b.free()
        if (op == 'DIFFERENCE' and .55 * A0 < A1 < A0 * 2.2 and len(me.polygons) != len(o.data.polygons) and op_ < 12) or (op == 'INTERSECT' and 1e-4 < A1 < A0 * .6): o.data = me; done = True; break
    if not done: print('CUT FAILED', o.name, c.name, op, round(A0, 2), flush=True)
    if not keep: bpy.data.objects.remove(c)
    return o if done or op == 'DIFFERENCE' else None
def join(L, name='j'):
    b = bmesh.new()
    for o in L: o.data.transform(o.matrix_world); b.from_mesh(o.data)
    me = bpy.data.meshes.new(name); b.to_mesh(me); b.free(); [me.materials.append(bpy.data.materials[m[0]]) for m in MATS]; r = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(r); [bpy.data.objects.remove(o) for o in L]; return r
class Tree:
    def __init__(s, t): s.t = t
    def find_nearest(s, p): return s.t.find_nearest(p)
    def ray_cast(s, *a): return s.t.ray_cast(*a)
def tree(o):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces); b.verts.ensure_lookup_table(); b.normal_update(); t = Tree(BVHTree.FromBMesh(b)); t.vn = [v.normal.copy() for v in b.verts]; t.vs = [v.co.copy() for v in b.verts]; t.fs = [[v.index for v in f.verts] for f in b.faces]; b.free(); return t
def srcN(t, p): # smooth normal of the uncut surface
    q, n, i, d = t.find_nearest(p); a, b, c = t.fs[i]; from mathutils.geometry import barycentric_transform as bt
    r = bt(q, t.vs[a], t.vs[b], t.vs[c], t.vn[a], t.vn[b], t.vn[c]); return r.normalized() if r.length > .2 else n
def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pchip(P):
    P = np.array(sorted(map(tuple, P)), float); X, Y = P[:, 0], P[:, 1]; h = np.diff(X); d = np.diff(Y) / h; m = np.zeros(len(X)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(X) - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else (h[i - 1] + h[i]) * 3 / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    def f(x):
        x = np.clip(np.asarray(x, float), X[0], X[-1]); i = np.clip(np.searchsorted(X, x) - 1, 0, len(X) - 2); t = (x - X[i]) / h[i]
        return (1 + 2 * t) * (1 - t) ** 2 * Y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * Y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1]
    return f
def rpoly(P, r=.03, seg=4):
    O = []; n = len(P); r = [r] * n if np.isscalar(r) else r
    for i in range(n):
        p, a, b = np.array(P[i], float), np.array(P[i - 1], float), np.array(P[(i + 1) % n], float); u, v = a - p, b - p; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv; k = min(r[i], lu * .45, lv * .45)
        if k < 1e-4: O.append(p); continue
        s, e = p + u * k, p + v * k
        for j in range(seg + 1): t = j / seg; O.append((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e)
    return np.array(O)
def grow(P, d):
    P = np.array(P, float); n = len(P); A = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); s = 1 if A > 0 else -1; O = []
    for i in range(n):
        a, p, b = P[i - 1], P[i], P[(i + 1) % n]; u, v = p - a, b - p; u /= np.linalg.norm(u) + 1e-9; v /= np.linalg.norm(v) + 1e-9; n1, n2 = np.array([u[1], -u[0]]) * s, np.array([v[1], -v[0]]) * s; m = n1 + n2; m /= max(.35, m @ m / 2 + 1e-9) * 2 / 1 if False else 1; k = n1 + n2; O.append(p + k * d / max(.4, 1 + n1 @ n2))
    return np.array(O)
AX = {'x': lambda p, d: (d, p[1], p[0]), 'z': lambda p, d: (p[0], p[1], d), 'y': lambda p, d: (p[0], d, p[1])}
def prism(P, ax, a, b, mat='dark', name='p'):
    n = len(P); a = np.broadcast_to(a, n); b = np.broadcast_to(b, n); V = [AX[ax](P[i], a[i]) for i in range(n)] + [AX[ax](P[i], b[i]) for i in range(n)]; F = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]; return fix(obj(name, V, F, mat))
def dense(P, step=.05, closed=False):
    P = [np.array(p, float) for p in P]; P = P + [P[0]] if closed else P; O = [P[0]]
    for a, b in zip(P, P[1:]): k = max(1, int(np.ceil(np.linalg.norm(b - a) / step))); O += [a + (b - a) * j / k for j in range(1, k + 1)]
    return np.array(O[:-1] if closed else O)
def ray(t, ax, p, side=1, lim=6):
    if ax == 'x': o, d = Vector((side * lim, p[1], p[0])), Vector((-side, 0, 0))
    elif ax == 'z': o, d = Vector((p[0], p[1], side * lim)), Vector((0, 0, -side))
    else: o, d = Vector((p[0], lim, p[1])), Vector((0, -1, 0))
    h = t.ray_cast(o, d); return h[0]
def ribbon(P, w, ax, t, side=1, depth=.03, mat='dark'): # a groove cutter that follows the surface
    P = dense(P, .06); D = []; Q = []
    for p in P:
        h = ray(t, ax, p, side)
        if h: Q.append(p); D.append(h['xyz'.index(ax)])
    if len(Q) < 2: return None
    Q = np.array(Q); D = np.array(D); T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1) * w / 2; n = len(Q); s = side if ax != 'y' else 1; V = []
    for i in range(n): V += [AX[ax](Q[i] - N[i], D[i] - s * depth), AX[ax](Q[i] + N[i], D[i] - s * depth), AX[ax](Q[i] + N[i], D[i] + s * .03), AX[ax](Q[i] - N[i], D[i] + s * .03)]
    F = [[0, 1, 2, 3], [4 * n - 1, 4 * n - 2, 4 * n - 3, 4 * n - 4]]
    for i in range(n - 1):
        for j in range(4): a, b = 4 * i + j, 4 * i + (j + 1) % 4; F.append([a, a + 4, b + 4, b])
    return fix(obj('r', V, F, mat))
def tube(P, r, mat='trim', closed=False, seg=6, flat=1.0, up=None): # swept bar, radius r (flat squeezes it along up)
    P = np.array(P, float); n = len(P); T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; V = []; F = []; u = np.array(up if up is not None else (0, 1, 0.013), float); R = np.broadcast_to(r, n)
    for i in range(n):
        s = np.cross(T[i], u); s /= np.linalg.norm(s) + 1e-9; q = np.cross(s, T[i])
        for j in range(seg): a = (j + .5) / seg * math.tau; V.append(P[i] + s * math.cos(a) * R[i] + q * math.sin(a) * R[i] * flat)
    for i in range(n if closed else n - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; c, d = (i + 1) % n * seg + j, (i + 1) % n * seg + (j + 1) % seg; F.append([a, b, d, c])
    if not closed: F += [list(range(seg)), list(range(n * seg - 1, (n - 1) * seg - 1, -1))]
    return fix(obj('t', V, F, mat))
def rbox(sx, sy, sz, r=.02, at=(0, 0, 0), rot=(0, 0, 0), mat='trim', seg=2, taper=None):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
        if taper and v.co.y > 0: v.co.x *= taper[0]; v.co.z *= taper[1]
    if r > 0: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(r, .49 * min(sx, sy, sz)), segments=seg, profile=.5, affect='EDGES')
    return place(b, at, rot, mat)
def place(b, at, rot, mat):
    from mathutils import Euler, Matrix
    bmesh.ops.transform(b, matrix=Matrix.Translation(Vector(at)) @ Euler(rot).to_matrix().to_4x4(), verts=b.verts); me = bpy.data.meshes.new('m'); b.to_mesh(me); b.free(); [me.materials.append(bpy.data.materials[m[0]]) for m in MATS]; me.polygons.foreach_set('material_index', np.full(len(me.polygons), MI[mat], np.int32)); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o); return o
def cyl(r, h, at=(0, 0, 0), rot=(0, 0, 0), mat='trim', seg=20, r2=None, bev=0): # axis = y
    b = bmesh.new(); from mathutils import Matrix
    bmesh.ops.create_cone(b, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, matrix=Matrix.Rotation(-math.pi / 2, 4, 'X'))
    if bev: bmesh.ops.bevel(b, geom=[e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .8], offset=bev, segments=2, profile=.5, affect='EDGES')
    return place(b, at, rot, mat)
def lathe(P, seg=32, at=(0, 0, 0), rot=(0, 0, 0), mat='trim', closed=False): # (radius, height) round the y axis
    n = len(P); V = [(r * math.cos(k / seg * math.tau), y, r * math.sin(k / seg * math.tau)) for k in range(seg) for r, y in P]; F = [[k * n + i, k * n + (i + 1) % n, (k + 1) % seg * n + (i + 1) % n, (k + 1) % seg * n + i] for k in range(seg) for i in range(n if closed else n - 1)]; o = fix(obj('l', V, F, mat)); b = bmesh.new(); b.from_mesh(o.data); bpy.data.objects.remove(o); return place(b, at, rot, mat)
def ball(sx, sy, sz, at=(0, 0, 0), rot=(0, 0, 0), mat='paint', seg=16, e=1): # e<1 squarer
    b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=max(6, seg // 2 + 2), radius=1)
    for v in b.verts: v.co = Vector([math.copysign(abs(c) ** e, c) * s for c, s in zip(v.co, (sx, sy, sz))])
    return place(b, at, rot, mat)
def setmat(o, f, mat, only=None):
    for p in o.data.polygons:
        if (only is None or p.material_index == MI[only]) and f(p.center, p.normal): p.material_index = MI[mat]
def inside(P, x, y):
    c = False; n = len(P); j = n - 1
    for i in range(n):
        if (P[i][1] > y) != (P[j][1] > y) and x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1] + 1e-12) + P[i][0]: c = not c
        j = i
    return c
def patchOf(o, f, off, mat, name='g'): # an open piece of a surface, moved in along its normal
    b = bmesh.new(); b.from_mesh(o.data); b.normal_update(); N = {v.index: v.normal.copy() for v in b.verts}
    for v in b.verts: v.co += N[v.index] * off
    bmesh.ops.delete(b, geom=[q for q in b.faces if not f(q.calc_center_median())], context='FACES'); return place(b, (0, 0, 0), (0, 0, 0), mat)
def export(parts, src=(), ao=True, ground=True, rays=40, dist=1.3, seed=1): # parts: objects; returns {solid:{p,n,c,m,i}, glass:{...}}
    R = np.random.default_rng(seed); pos, nor, mat, uv, cel = [], [], [], [], []
    for o in parts:
        me = o.data; b = bmesh.new(); b.from_mesh(me); b.transform(o.matrix_world); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(me); b.free(); me.set_sharp_from_angle(angle=math.radians(38)); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.update(); cn = me.corner_normals; S = o.get('src'); T = src[S] if S is not None else None; U = me.uv_layers.active; vs = me.vertices; ce = o.get('cell', 0)
        for p in me.polygons:
            if p.area < 1e-9: continue
            for li in p.loop_indices:
                c = vs[me.loops[li].vertex_index].co; n = cn[li].vector
                if T is not None and MATS[p.material_index][0] in ('paint', 'tail', 'trim', 'white', 'yellow', 'red', 'hull') : 
                    q = srcN(T, c)
                    if q.dot(p.normal) > .55: n = q
                pos.append(tuple(c)); nor.append(tuple(n)); mat.append(p.material_index); uv.append((*U.data[li].uv, ce / 255) if U else (0, 0, 0))
    pos, nor, mat, uv = np.array(pos, np.float32), np.array(nor, np.float32), np.array(mat), np.array(uv, np.float32); isg = np.isin(mat, [MI['glass'], MI['lens']]); out = {}
    if ao:
        s = np.where(~isg)[0].reshape(-1, 3); V = [Vector(map(float, p)) for p in pos]; F = [tuple(map(int, t)) for t in s]
        if ground: k = len(V); V += [Vector((-9, 0, -9)), Vector((9, 0, -9)), Vector((9, 0, 9)), Vector((-9, 0, 9))]; F += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
        T = BVHTree.FromPolygons(V, F, all_triangles=True)
    for name, sel in (('solid', ~isg), ('glass', isg)):
        ix = np.where(sel)[0]
        if not len(ix): continue
        key = np.concatenate([np.round(pos[ix] * 2000), np.round(nor[ix] * 40), mat[ix, None], np.round(uv[ix] * 500)], 1).astype(np.int32); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); f = ix[first]; P, N, M = pos[f], nor[f], mat[f]; a = np.ones(len(f))
        if ao and name == 'solid':
            for i in range(len(f)):
                n = Vector(map(float, N[i])); o = Vector(map(float, P[i])) + n * .004; s = 0
                D = R.normal(size=(rays, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
                for d in D:
                    v = n + Vector(d); v.normalize(); h = T.ray_cast(o, v, dist); s += 1 if h[0] is None else (h[3] / dist) ** .7
                a[i] = s / rays
        out[name] = dict(p=P, n=N, m=M, uv=uv[f], a=a, i=inv.reshape(-1))
    return out
class Pack:
    def __init__(s): s.H = {}; s.B = []; s.o = 0
    def put(s, a): a = np.ascontiguousarray(a); b = a.tobytes(); b += b'\0' * (-len(b) % 4); r = [s.o, int(a.size)]; s.B.append(b); s.o += len(b); return r
    def add(s, name, E, meta=None):
        q = dict(meta or {})
        for k, e in E.items():
            p = e['p']; lo, hi = p.min(0), p.max(0); sc = float(max(1e-4, np.abs(p).max())) ; A = np.array([m[1] for m in MATS])[e['m']]; kd = np.array([m[4] for m in MATS])[e['m']]; col = np.where((kd == 5)[:, None], e['uv'], A ** (1 / 2.2)); c = np.c_[col, e['a']]; m = np.c_[(kd == 1), np.array([m[2] for m in MATS])[e['m']], np.array([m[3] for m in MATS])[e['m']], kd / 10]
            q[k] = dict(s=sc, n=len(p), p=s.put(np.c_[np.round(p / sc * 32767), np.zeros(len(p))].astype(np.int16)), q=s.put(np.c_[np.round(e['n'] * 127), np.zeros(len(p))].clip(-127, 127).astype(np.int8)), c=s.put(np.round(c * 255).clip(0, 255).astype(np.uint8)), m=s.put(np.round(m * 255).clip(0, 255).astype(np.uint8)), i=s.put(e['i'].astype(np.uint16 if len(p) < 65536 else np.uint32)), w=len(p) >= 65536)
        s.H[name] = q; print('PACK', name, {k: (len(e['p']), len(e['i']) // 3) for k, e in E.items()}, flush=True)
    def save(s, f): h = json.dumps(s.H, separators=(',', ':')).encode(); h += b' ' * (-len(h) - 4 & 3); raw = struct.pack('<I', len(h)) + h + b''.join(s.B); open(f, 'wb').write(gzip.compress(raw, 9)); print('SAVED', f, len(raw) // 1024, 'KB raw', flush=True)
def shot(path, views, w=960, h=540, sun=(.5, .8, .45)): # quick look, ray traced on the graphics card
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.view_settings.view_transform = 'AgX'
    W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; nt = W.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); cr = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0]); E = cr.color_ramp.elements; E[0].position = 0; E[0].color = (.35, .33, .31, 1); E[1].position = .9; E[1].color = (.18, .35, .75, 1); e = E.new(.06); e.color = (.9, .92, .95, 1); bg.inputs[1].default_value = .9
    L = bpy.data.lights.new('s', 'SUN'); L.energy = 4; L.angle = .02; lo = bpy.data.objects.new('s', L); bpy.context.collection.objects.link(lo); lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = Vector(sun).to_track_quat('Z', 'Y'); g = obj('ground', [(-40, 0, -40), (-40, 0, 40), (40, 0, 40), (40, 0, -40)], [[0, 1, 2, 3]], 'grey'); cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(cam); sc.camera = cam
    from mathutils import Matrix
    for i, (c, l, fov) in enumerate(views): f = (Vector(c) - Vector(l)).normalized(); r = Vector((0, 1, 0)).cross(f).normalized(); u = f.cross(r); cam.matrix_world = Matrix(((r.x, u.x, f.x, c[0]), (r.y, u.y, f.y, c[1]), (r.z, u.z, f.z, c[2]), (0, 0, 0, 1))); cd.sensor_width = 36; cd.lens = 18 / math.tan(math.radians(fov) / 2); cd.clip_start = .02; sc.render.filepath = f'{path}{i}.jpg'; sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
    for o in (g, lo, cam): bpy.data.objects.remove(o)

def loft(sec, n=48, pw=2.4, name='h'): # closed skin over superellipse sections (z, y centre, half width, half height[, power])
    V = []; F = []
    for q in sec:
        z, y, w, h = q[:4]; p = q[4] if len(q) > 4 else pw
        for k in range(n): t = k / n * math.tau; c, s = math.cos(t), math.sin(t); V.append((math.copysign(abs(c) ** (2 / p), c) * w, y + math.copysign(abs(s) ** (2 / p), s) * h, z))
    for i in range(len(sec) - 1):
        for k in range(n): a, b = i * n + k, i * n + (k + 1) % n; F.append([a, b, b + n, a + n])
    F += [list(range(n)), list(range(len(sec) * n - 1, (len(sec) - 1) * n - 1, -1))]; return fix(obj(name, V, F))
def smooth_sec(S, N): # resample sections along z with monotone curves
    S = np.array([list(q) + [2.4] * (5 - len(q)) for q in S], float); z = np.linspace(S[0, 0], S[-1, 0], N); return np.c_[z, *[pchip(np.c_[S[:, 0], S[:, i]])(z) for i in range(1, 5)]]
def wave(L, y0, y1, pitch, depth, axis, at, out, mat='paint'): # corrugated sheet standing up; axis = run direction, out = +-1
    n = int(round(L / pitch)); P = []
    for i in range(n): a = -L / 2 + (i + .0) * L / n; w = L / n; P += [(a + w * .06, 0), (a + w * .36, 0), (a + w * .50, 1), (a + w * .92, 1)]
    P.append((L / 2, 0)); V = []
    for u, d in P:
        for y in (y0, y1): q = at - out * depth * d; V.append((u, y, q) if axis == 'x' else (q, y, u) if axis == 'z' else (u, q, y))
    F = [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(len(P) - 1)]; o = obj('w', V, F, mat); b = bmesh.new(); b.from_mesh(o.data); b.normal_update(); t = {'x': (0, 0, out), 'z': (out, 0, 0), 'y': (0, out, 0)}[axis]; s = sum(f.normal.dot(Vector(t)) for f in b.faces)
    if s < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
    b.to_mesh(o.data); b.free(); return o
def decal(c, r, u, cell, mat='decal'): # quad: centre, half-right vector, half-up vector
    c, r, u = map(np.array, (c, r, u)); o = obj('dc', [c - r - u, c + r - u, c + r + u, c - r + u], [[0, 1, 2, 3]], mat); l = o.data.uv_layers.new(name='u')
    for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[i].uv = q
    o['cell'] = cell; return o
def lighter(parts, ratio): # weld and thin out for distance
    dc = [o for o in parts if o.data.uv_layers]; q = join([o for o in parts if not o.data.uv_layers]); fix(q, .002); m = q.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); q.modifiers.clear(); q.data = me; return [q] + dc
