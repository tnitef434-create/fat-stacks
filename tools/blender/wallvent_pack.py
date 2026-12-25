# blender -b --factory-startup --python wallvent_pack.py -- Vent.glb OUTDIR ROOT : after wallvent.py, writes the pictures to assets/t and the model into assets/props.bin
import bpy, sys, json, gzip, struct, os, numpy as np
SRC, OUT, ROOT = sys.argv[sys.argv.index('--') + 1:][:3]; Z = np.load(OUT + '/maps.npz'); J = json.load(open(OUT + '/mesh.json'))
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
def save(a, path, size=None, q=88): # a: rows from the top, 0..1, written exactly as given
    h, w, _ = a.shape; im = bpy.data.images.new('o', w, h, alpha=False); im.colorspace_settings.name = 'sRGB'; b = np.ones((h, w, 4), np.float32); b[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(b[::-1].ravel()); im.update()
    if size: im.scale(size, size)
    im.file_format = 'WEBP'; im.filepath_raw = path; im.save(quality=q); print(path, os.path.getsize(path) // 1024, 'KB')
def surface(n, rough, metal): return np.dstack([n[..., 0], n[..., 1], np.where(metal > .5, .53 + .47 * rough, .47 * np.minimum(rough, .98))]) # red and green: bumps. blue: roughness, upper half for bare metal
ao = Z['ao'][..., :1].copy(); Z = {k: Z[k].copy() for k in Z.files}; gap = Z['rough'][..., 0] < .01
for a in (ao, *(Z[k] for k in ('col', 'nrm', 'rough', 'metal'))): a[gap] = a[~gap].mean(0) # empty parts of the sheet get the average, so nothing dark or shiny creeps in from a distance
print('colour', Z['col'].mean((0, 1)), 'rough', Z['rough'].mean(), 'metal', Z['metal'].mean(), 'ao', ao.mean())
save(srgb(Z['col'] * (.25 + .75 * ao)), ROOT + '/assets/t/p_wall_vent_d.webp'); save(surface(Z['nrm'], Z['rough'][..., 0], Z['metal'][..., 0]), ROOT + '/assets/t/p_wall_vent_n.webp', q=90)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC); mt = bpy.data.materials['Punched liner']
def px(word):
    im = next(i for i in bpy.data.images if i.name.startswith('Punched liner') and i.name.endswith(word)); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]
c, n, r = px('Color'), px('Normal'), px('RM'); save(c * .8, ROOT + '/assets/t/p_wall_vent_mesh_d.webp', 512); save(surface(n, r[..., 1], r[..., 2]), ROOT + '/assets/t/p_wall_vent_mesh_n.webp', 512) # the punched screen sits in the shade of the slats
raw = gzip.decompress(open(ROOT + '/assets/props.bin', 'rb').read()); k = struct.unpack('<I', raw[:4])[0]; H = json.loads(raw[4:4 + k]); B = raw[4 + k:]
if 'wallvent' in H: B = B[:H['wallvent'][0]['geo']['p']]; H.pop('wallvent')
L = []
def put(a):
    global B
    B += b'\0' * (-len(B) % 4); o = len(B); B += a.tobytes(); return o
for part, mat in (('body', 'p_wall_vent'), ('screen', 'p_wall_vent_mesh')):
    m = J[part]; P, N, T = (np.array(m[q], np.float64) for q in 'PNT'); I = np.array(m['I'], np.uint16); g = dict(n=len(P))
    if part == 'screen': T -= np.floor(T.min(0))
    mn, s = P.min(0), np.maximum(np.ptp(P, 0), 1e-6); um, us = T.min(0), np.maximum(np.ptp(T, 0), 1e-6); g.update(mn=[round(float(v), 6) for v in mn], s=[round(float(v), 6) for v in s])
    g['p'] = put(np.round((P - mn) / s * 65535).astype(np.uint16)); g['q'] = put(np.hstack([np.round(N * 127), np.zeros((len(N), 1))]).astype(np.int8)); g.update(um=[round(float(v), 6) for v in um], us=[round(float(v), 6) for v in us]); g['u'] = put(np.round((T - um) / us * 65535).astype(np.uint16)); g['i'] = put(I); g['ic'] = len(I); g['w'] = 0
    L.append(dict(g='', geo=g, t=len(I) // 3, see=0, at=0, name=mat[2:], ds=0, mat=mat))
H['wallvent'] = L; h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); z = gzip.compress(struct.pack('<I', len(h)) + h + B, 9, mtime=0); open(ROOT + '/assets/props.bin', 'wb').write(z); print('props.bin', len(z) // 1024, 'KB', L)
