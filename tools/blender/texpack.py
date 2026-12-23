
import sys, io, json, struct, os
from PIL import Image # python texpack.py out.bin dir name:roughness ...
H = {}; B = b''
for a in sys.argv[3:]:
    n, r = a.split(':'); d = open(f'{sys.argv[2]}/m_{n}_d.webp', 'rb').read(); im = Image.open(f'{sys.argv[2]}/m_{n}_n.webp').convert('RGB'); R, G, _ = im.split(); b = Image.new('L', im.size, int(float(r) * .47 * 255)); o = io.BytesIO(); Image.merge('RGB', (R, G, b)).save(o, 'WEBP', quality=88, method=6)
    for k, v in (('d', d), ('n', o.getvalue())): H[f'm_{n}_{k}'] = [len(B), len(v)]; B += v
h = json.dumps(H, separators=(',', ':')).encode(); open(sys.argv[1], 'wb').write(struct.pack('<I', len(h)) + h + B); print(sys.argv[1], len(B) // 1024, 'KB', list(H))
