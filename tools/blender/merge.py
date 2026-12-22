import sys, gzip, json, struct
H = {}; B = b''
for f in sys.argv[2:]:
    raw = gzip.decompress(open(f, 'rb').read()); n = struct.unpack('<I', raw[:4])[0]; h = json.loads(raw[4:4 + n]); b = raw[4 + n:]
    for k, q in h.items():
        for part in ('solid', 'glass'):
            if part in q:
                for a in 'pqcmi': q[part][a][0] += len(B)
        H[k] = q
    B += b
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * ((-len(h) - 4) & 3); raw = struct.pack('<I', len(h)) + h + B; z = gzip.compress(raw, 9); open(sys.argv[1], 'wb').write(z); print(sys.argv[1], len(raw) // 1024, 'KB raw', len(z) // 1024, 'KB', list(H))
