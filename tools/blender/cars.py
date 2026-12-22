import sys, os; sys.path.insert(0, sys.argv[sys.argv.index('--') + 1]); from kit import *
A = sys.argv[sys.argv.index('--') + 2:]; OUT = A[0]; WHICH = A[1].split(','); LOOK = 'look' in A
CARS = {
 'sedan': dict(L=4.76, W=1.85, y0=.20, wb=2.80, r=.345, nf=4.6, nr=5.2, bow=.09, crown=.075, D=[(-2.4,.93),(-2.25,1.035),(-1.9,1.075),(-1.3,1.05),(0,1.0),(1.0,1.0),(1.5,.965),(1.95,.885),(2.2,.80),(2.4,.70)],
   gh=dict(yb=.93, yr=1.385, w0=.815, w1=.60, zr0=-1.95, zf0=1.17, zr1=-1.10, zf1=.24, arch=.055), sw=(.335,.50), pil=[(-.24,.085)], belt=1.005, doors=[(1.02,.12),(-.22,.0),(-1.12,.3)], hand=[(-.06,.86),(-1.0,.875)], hl=[(.36,.665),(.43,.735),(.80,.795),(.90,.775),(.88,.70),(.60,.65)], tl=[(.34,.865),(.40,.955),(.93,.985),(.93,.84),(.62,.83)], gr=[(-.36,.53),(-.42,.70),(.42,.70),(.36,.53)], low=[(-.62,.27),(-.50,.43),(.50,.43),(.62,.27)], fog=[(.66,.30),(.70,.47),(.86,.50),(.84,.34)], pf=.47, pr=.70, boot=(-1.72,.70)),
 'suv': dict(L=4.78, W=1.94, y0=.27, wb=2.84, r=.385, nf=5.0, nr=6.5, bow=.08, crown=.06, D=[(-2.4,1.10),(-2.2,1.17),(-1.2,1.17),(0,1.14),(1.1,1.15),(1.6,1.12),(2.0,1.05),(2.22,.98),(2.4,.86)],
   gh=dict(yb=1.06, yr=1.685, w0=.87, w1=.70, zr0=-2.32, zf0=1.22, zr1=-1.98, zf1=.36, arch=.05), sw=(.34,.40), pil=[(-.24,.085),(-1.26,.10)], belt=1.15, doors=[(1.02,.12),(-.22,.0),(-1.2,.32)], hand=[(-.06,1.0),(-1.06,1.02)], hl=[(.44,.83),(.44,.93),(.86,.985),(.93,.95),(.90,.86)], tl=[(.66,.90),(.60,1.10),(.96,1.14),(.96,.88)], gr=[(-.40,.60),(-.43,.90),(.43,.90),(.40,.60)], low=[(-.66,.35),(-.56,.50),(.56,.50),(.66,.35)], fog=[(.70,.40),(.72,.60),(.88,.62),(.86,.42)], pf=.52, pr=.80, boot=(-2.6,.62), rail=1, clad=1),
 'hatch': dict(L=4.12, W=1.78, y0=.20, wb=2.58, r=.33, nf=4.4, nr=5.6, bow=.09, crown=.07, D=[(-2.1,.98),(-1.9,1.05),(-1.0,1.04),(0,1.0),(.95,1.01),(1.4,.97),(1.75,.88),(1.95,.79),(2.1,.70)],
   gh=dict(yb=.93, yr=1.43, w0=.79, w1=.61, zr0=-1.98, zf0=1.10, zr1=-1.52, zf1=.26, arch=.055), sw=(.33,.44), pil=[(-.26,.085)], belt=1.01, doors=[(.95,.12),(-.24,.0),(-1.0,.34)], hand=[(-.08,.87),(-.92,.885)], hl=[(.42,.67),(.44,.77),(.76,.85),(.86,.82),(.84,.71),(.64,.66)], tl=[(.62,.84),(.58,1.0),(.92,1.05),(.92,.82)], gr=[(-.40,.60),(-.42,.70),(.42,.70),(.40,.60)], low=[(-.60,.26),(-.52,.47),(.52,.47),(.60,.26)], fog=[(.64,.30),(.66,.44),(.81,.46),(.79,.33)], pf=.50, pr=.76, boot=(-2.3,.60)),
 'coupe': dict(L=4.52, W=1.92, y0=.15, wb=2.68, r=.35, nf=4.0, nr=4.6, bow=.12, crown=.085, D=[(-2.26,.93),(-2.1,.99),(-1.6,1.0),(-.8,.95),(0,.90),(.9,.90),(1.4,.87),(1.85,.785),(2.1,.70),(2.26,.61)],
   gh=dict(yb=.83, yr=1.225, w0=.81, w1=.60, zr0=-2.0, zf0=1.10, zr1=-1.0, zf1=.12, arch=.05), sw=(.35,.62), pil=[], belt=.915, doors=[(.92,.12),(-.46,.02)], hand=[(-.32,.80)], hl=[(.48,.59),(.50,.655),(.82,.725),(.93,.71),(.92,.65),(.68,.60)], tl=[(.16,.79),(.16,.845),(.90,.88),(.93,.80),(.6,.775)], gr=[(-.30,.42),(-.46,.55),(.46,.55),(.30,.42)], low=[(-.66,.20),(-.58,.34),(.58,.34),(.66,.20)], fog=[(.68,.25),(.72,.44),(.88,.47),(.86,.28)], pf=.38, pr=.58, boot=(-1.8,.70)),
 'pickup': dict(L=5.55, W=2.02, y0=.36, wb=3.55, r=.41, nf=5.2, nr=9, bow=.05, crown=.045, D=[(-2.8,1.16),(-2.6,1.18),(-.9,1.18),(0,1.17),(1.35,1.17),(1.9,1.14),(2.35,1.08),(2.6,1.02),(2.8,.94)],
   gh=dict(yb=1.10, yr=1.75, w0=.90, w1=.72, zr0=-.98, zf0=1.62, zr1=-.78, zf1=.72, arch=.035), sw=(.33,.26), pil=[(.22,.09)], belt=1.18, doors=[(1.42,.10),(.24,.0),(-.76,.0)], hand=[(.40,1.03),(-.60,1.04)], hl=[(.58,.84),(.58,.99),(.94,1.02),(.94,.86)], lr=.24, lf=.34, tl=[(.80,.80),(.80,1.08),(1.02,1.08),(1.02,.80)], gr=[(-.50,.70),(-.52,1.02),(.52,1.02),(.50,.70)], low=[(-.60,.42),(-.56,.56),(.56,.56),(.60,.42)], fog=[(.70,.46),(.70,.58),(.84,.59),(.84,.48)], pf=.60, pr=.62, boot=None, bed=1, clad=1),
 'van': dict(L=5.35, W=2.02, y0=.27, wb=3.25, r=.36, nf=5.2, nr=11, bow=.10, crown=.05, D=[(-2.7,1.2),(-2.5,1.2),(0,1.2),(1.5,1.22),(1.95,1.19),(2.3,1.08),(2.5,.97),(2.7,.84)],
   gh=dict(yb=1.10, yr=2.24, w0=.955, w1=.86, zr0=-2.66, zf0=2.02, zr1=-2.60, zf1=.92, arch=.035, nr=11), sw=(.40,None), pil=[], belt=1.24, doors=[(1.60,.10),(.42,.0)], hand=[(.56,1.08)], lr=.30, lf=.46, hl=[(.56,.80),(.57,.93),(.90,1.0),(.98,.96),(.94,.82)], tl=[(.84,.72),(.84,1.10),(1.02,1.10),(1.02,.72)], gr=[(-.46,.68),(-.48,.84),(.48,.84),(.46,.68)], low=[(-.66,.34),(-.60,.54),(.60,.54),(.66,.34)], fog=[(.72,.40),(.74,.54),(.90,.56),(.88,.43)], pf=.55, pr=.72, boot=None, van=1, clad=1),
}
def outline(w, zc, Lf, Lr, nf, nr, bow, N, k=2.2):
    f = np.linspace(-np.pi / 2, np.pi / 2, 4001); c, s = np.cos(f).clip(0), np.sin(f); n = np.where(s > 0, nf, nr); x = w * c ** (2 / n); z = np.where(s > 0, Lf, Lr) * np.abs(s) ** (2 / n) * np.sign(s); L = np.where(s > 0, Lf, Lr); z -= np.sign(s) * bow * (x / w) ** 2 * sm(L - .5, L, np.abs(z)); z += zc; d = np.hypot(np.gradient(x), np.gradient(z)); A = np.unwrap(np.arctan2(np.gradient(z), np.gradient(x))); m = d + k * .12 * np.abs(np.gradient(A)); m[0] = 0; C = np.cumsum(m); C /= C[-1]; i = np.interp(np.linspace(0, 1, N), C, np.arange(4001)); P = np.stack([np.interp(i, np.arange(4001), x), np.interp(i, np.arange(4001), z)], 1); P[0, 0] = P[-1, 0] = 0; T = np.stack([np.gradient(x), np.gradient(z)], 1); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; nx = np.stack([T[:, 1], -T[:, 0]], 1); Q = np.stack([np.interp(i, np.arange(4001), nx[:, 0]), np.interp(i, np.arange(4001), nx[:, 1])], 1); Q[0] = (0, -1); Q[-1] = (0, 1); return P, Q / np.linalg.norm(Q, axis=1)[:, None]
def skin(rows, name): # rows[j][s] = point; mirrored and closed
    R = len(rows); N = len(rows[0]); V = [p for r in rows for p in r]; m = len(V); V += [(-p[0], p[1], p[2]) for p in V]; F = []
    for j in range(R - 1):
        for s in range(N - 1): a, b, c, d = j * N + s, j * N + s + 1, (j + 1) * N + s + 1, (j + 1) * N + s; F += [[a, b, c, d], [m + d, m + c, m + b, m + a]]
    return fix(obj(name, V, F), 2e-4)
SIDE = pchip([(0,.085),(.07,.045),(.16,.022),(.4,0),(.55,.001),(.70,.010),(.735,.012),(.76,.026),(.88,.034),(1,.052)]); FRONT = pchip([(0,.17),(.08,.075),(.2,.018),(.34,0),(.52,.006),(.60,.03),(.8,.055),(1,.11)]); REAR = pchip([(0,.15),(.1,.06),(.2,.012),(.4,0),(.47,.004),(.52,.045),(.75,.05),(1,.075)])
def tub(K, N, T, nk, name):
    F = K['L'] / 2; hw = K['W'] / 2; P, n = outline(hw, 0, F, F, K['nf'], K['nr'], K['bow'], N); prof = pchip(K['D']); D = lambda x, z: prof(z) - K['crown'] * (np.abs(x) / hw) ** 2.3 + (.007 * np.exp(-((np.abs(x) - .52) / .05) ** 2) * sm(.9, 1.5, z)); fw = sm(.3, .95, n[:, 1]); rw = sm(.3, .95, -n[:, 1]); sw = 1 - fw - rw; van = K.get('van'); r = .06 if not van else .05
    off = lambda t: sw * SIDE(t) * (.7 if van else 1) + fw * FRONT(t) + rw * REAR(t) * (.45 if van or K.get('bed') else 1); dt = off(1); Q = P - n * (dt + r)[:, None]; ye = D(Q[:, 0], Q[:, 1]) - r; yb = K['y0'] + .05 * fw + .07 * rw; rows = []; C = np.stack([np.zeros(N), np.clip(P[:, 1], -F + .5, F - .62)], 1); rows.append(np.stack([C[:, 0], yb, C[:, 1]], 1)); lo = P - n * (off(0) + .03)[:, None]; rows.append(np.stack([lo[:, 0], yb, lo[:, 1]], 1))
    for t in T:
        y = yb + t * (ye - yb); o = off(t)
        for zc in (-K['wb'] / 2, K['wb'] / 2): d = np.hypot(P[:, 1] - zc, y - K['r']) - K['r'] - .055; o = o - sw * .026 * np.exp(-np.maximum(d, 0) ** 2 / .008) * np.where(y < K['r'] * 2.6, 1, 0)
        q = P - n * o[:, None]; rows.append(np.stack([q[:, 0], y, q[:, 1]], 1))
    for a in np.radians([22, 45, 68, 90]): q = P - n * (dt + r * (1 - np.cos(a)))[:, None]; rows.append(np.stack([q[:, 0], ye + r * np.sin(a), q[:, 1]], 1))
    for k in np.linspace(0, 1, nk + 1)[1:]: q = Q + (C - Q) * k; rows.append(np.stack([q[:, 0], D(q[:, 0], q[:, 1]), q[:, 1]], 1))
    for r_ in rows: r_[0, 0] = r_[-1, 0] = 0
    return skin(rows, name)
def roofline(K): g = K['gh']; c = (g['zf1'] + g['zr1']) / 2; L = (g['zf1'] - g['zr1']) / 2; return lambda z: g['arch'] * (1 - np.clip((np.asarray(z) - c) / (L * 1.12), -1, 1) ** 2)
def house(K, N, H, nk, name, ins=0): # the glasshouse
    g = K['gh']; rows = []; top = roofline(K)
    def ring(h, d=0): p = h - .16 * h * (1 - h); w = g['w0'] + (g['w1'] - g['w0']) * p - ins - d; zf = g['zf0'] + (g['zf1'] - g['zf0']) * p - ins * 1.2 - d; zr = g['zr0'] + (g['zr1'] - g['zr0']) * p + ins * 1.2 + d; c = (zf + zr) / 2; return outline(w, c, zf - c, c - zr, 5.2, g.get('nr', 5.6), .05, N, 3)[0], c, (zf - zr) / 2, w
    yt = g['yr'] - ins; y0 = g['yb'] - (.3 if ins else 0); P1, c, L, w = ring(1); tp = top(P1[:, 1])
    P, c, L, w = ring(0); S = np.stack([np.zeros(N), np.clip(P[:, 1], c - L + .5, c + L - .5)], 1); rows.append(np.stack([S[:, 0], np.full(N, y0), S[:, 1]], 1))
    for h in ([-.0001] if ins else []) + list(H): P = ring(max(h, 0))[0]; rows.append(np.stack([P[:, 0], np.full(N, y0) if h < 0 else g['yb'] + (yt + tp - g['yb']) * h, P[:, 1]], 1))
    P9 = ring(.94)[0]; gr = (P1 - P9) / ((yt + tp - g['yb']) * .06)[:, None]; rise = .042; ct = P1 + gr * rise; inn = ring(1, .085)[0] - P1; Q = ct + inn; cr = lambda q: .026 * (1 - np.clip(np.abs(q[:, 0]) / w, 0, 1) ** 2)
    for t in (.2, .4, .6, .8, 1): q = (1 - t) ** 2 * P1 + 2 * t * (1 - t) * ct + t * t * Q; y = (1 - t) ** 2 * (yt + tp) + 2 * t * (1 - t) * (yt + tp + rise) + t * t * (yt + top(Q[:, 1]) + rise) + cr(Q) * t * t; rows.append(np.stack([q[:, 0], y, q[:, 1]], 1))
    S = np.stack([np.zeros(N), np.clip(Q[:, 1], g['zr1'] + .40, g['zf1'] - .40)], 1)
    for k in np.linspace(0, 1, nk + 1)[1:]: q = Q + (S - Q) * k; rows.append(np.stack([q[:, 0], yt + rise + top(q[:, 1]) + cr(q), q[:, 1]], 1))
    for r_ in rows: r_[0, 0] = r_[-1, 0] = 0
    return skin(rows, name)
def wheel(r, lod=0, style=0): # axis x, outer face +x
    s = r / .345; L = []; seg = 44 if not lod else 18; T = [(.222,-.098),(.232,-.106),(.262,-.113),(.30,-.116),(.325,-.108),(.338,-.094),(.345,-.075),(.345,-.045),(.337,-.043),(.337,-.036),(.345,-.034),(.345,-.004),(.337,-.002),(.337,.005),(.345,.007),(.345,.037),(.337,.039),(.337,.046),(.345,.048),(.345,.075),(.338,.094),(.325,.108),(.30,.116),(.285,.1165),(.283,.114),(.262,.113),(.232,.106),(.222,.098)] if not lod else [(.222,-.1),(.3,-.115),(.345,-.08),(.345,.08),(.3,.115),(.222,.1)]
    R3 = (0, 0, -math.pi / 2); L.append(lathe(T, seg, rot=R3, mat='rubber')); L.append(lathe([(.226,-.1),(.228,.098),(.236,.106),(.226,.112),(.214,.104),(.205,.06),(.20,-.08)], seg, rot=R3, mat='rim'))
    if not lod:
        for i in range(56): # shoulder blocks
            a = i / 56 * math.tau
            for sd in (-1, 1): L.append(rbox(.03, .007, .022, 0, at=(sd * .094, math.cos(a) * .3405, math.sin(a) * .3405), rot=(a, 0, sd * -.35), mat='rubber'))
    n = [5, 10, 7][style]; L.append(lathe([(0,.066),(.018,.072),(.03,.074),(.042,.068),(.05,.055),(.05,.03)], 20 if not lod else 8, rot=R3, mat='rim'))
    for i in range(n):
        for o in ((-.13, .13) if n == 5 else (0,)):
            a = i / n * math.tau + o; b = i / n * math.tau + o * 1.7; P = [((.060), .035, a), ((.068), .09, a + (b - a) * .3), ((.076), .15, a + (b - a) * .7), ((.082), .213, b)]; Q = [(x, math.cos(t) * q, math.sin(t) * q) for x, q, t in P]; L.append(tube(Q, [.017, .0135, .0125, .016] if n < 8 else [.012, .0095, .009, .012], 'rim', seg=6 if not lod else 4, flat=.75, up=(1, .01, 0)))
    if not lod:
        L.append(cyl(.150, .022, at=(.018, 0, 0), rot=R3, mat='disc', seg=36, bev=.002)); L.append(rbox(.05, .16, .07, .012, at=(.022, .075, -.115), rot=(.95, 0, 0), mat='red')); 
        for i in range(5): a = i / 5 * math.tau + .3; L.append(cyl(.0075, .012, at=(.071, math.cos(a) * .033, math.sin(a) * .033), rot=R3, mat='steel', seg=6))
        L.append(cyl(.004, .03, at=(.095, .195, 0), rot=(0, 0, -math.pi / 2), mat='dark', seg=6))
    L.append(cyl(.20, .02, at=(-.02, 0, 0), rot=R3, mat='dark', seg=20 if not lod else 10)); o = join(L, 'wheel'); o.scale = (s, s, s); bpy.context.view_layer.update(); o.data.transform(o.matrix_world); o.scale = (1, 1, 1); bpy.context.view_layer.update(); return o
def car(kind, lod=0):
    K = CARS[kind]; g = K['gh']; F = K['L'] / 2; hw = K['W'] / 2; T1 = [.02,.045,.07,.11,.16,.24,.34,.44,.54,.63,.70,.735,.76,.82,.90,1] if not lod else [.03,.08,.2,.45,.735,.76,1]; TH = np.r_[.015,.03,.05,.07,.09,np.linspace(.12,1,46)]
    hi = tub(K, 260, TH, 40, 'hi'); T = tree(hi); bpy.data.objects.remove(hi); hh = house(K, 220, np.linspace(0, 1, 40), 24, 'hh'); G = tree(hh); body = tub(K, 74 if not lod else 26, T1, 8 if not lod else 4, 'body'); hou = house(K, 60 if not lod else 26, np.linspace(0, 1, 9 if not lod else 4), 6 if not lod else 3, 'house'); parts = []; add = parts.append
    low = K['y0'] + (.13 if K.get('clad') else .055); setmat(body, lambda c, n: c.y < low or n.y < -.8, 'trim')
    # openings
    LF, LR = K.get('lf', .52), K.get('lr', .36); zs = lambda P, sd, d=.10: np.array([(h.z if (h := ray(T, 'z', p, sd)) else sd * F * .8) - sd * d for p in P]); mir = lambda P: [(-x, y) for x, y in P]; C = []
    for sx in (1, -1):
        for z in (-K['wb'] / 2, K['wb'] / 2): C.append(cyl(K['r'] + .055, .5, at=(sx * (hw - .10), K['r'] + .012, z), rot=(0, 0, math.pi / 2), mat='dark', seg=44 if not lod else 20))
    yw0 = K['belt']; yr = g['yr']; cab = (g['zr0'] + (.30 if not K.get('bed') else .12), g['zf0'] - .34) if not K.get('van') else (.30, g['zf0'] - .5); cavity = rbox(2 * hw - .26, .80, cab[1] - cab[0], .05, at=(0, K['y0'] + .16 + .40 + (.10 if K.get('van') or K.get('bed') else 0), (cab[0] + cab[1]) / 2), mat='cabin'); C.append(cavity)
    if K.get('bed'): C.append(rbox(2 * hw - .26, .60, F - .30 + g['zr0'] - .06, .02, at=(0, .88 + .30, (-F + .30 + g['zr0'] - .06) / 2), mat='trim'))
    H1, H2 = rpoly(K['hl'], .03), rpoly(mir(K['hl']), .03); gr = rpoly(K['gr'], .04); lw = rpoly(K['low'], .05)
    if not lod or True:
        for P in (H1, H2): P = dense(P, .05, True); C.append(prism(P, 'z', np.maximum(zs(P, 1, .11), F - LF), F + .3, 'trim'))
        for P, d in ((gr, .07), (lw, .10)): P = dense(P, .08, True); C.append(prism(P, 'z', zs(P, 1, d), F + .3, 'dark'))
        for m in (0, 1): P = dense(rpoly(mir(K['fog']) if m else K['fog'], .03), .05, True); C.append(prism(P, 'z', zs(P, 1, .05), F + .3, 'trim'))
    for c in C: cut(body, c)
    tl = []
    for m in (0, 1):
        P = dense(rpoly(mir(K['tl']) if m else K['tl'], .025), .05, True); a = np.minimum(zs(P, -1, .05), -F + LR); q = body.copy(); q.data = body.data.copy(); bpy.context.collection.objects.link(q); ok = cut(q, prism(P, 'z', a, -F - .3, 'tail'), 'INTERSECT'); setmat(q, lambda c, n: True, 'tail'); q['src'] = 0; tl.append(q) if ok else bpy.data.objects.remove(q)
        cut(body, prism(grow(P, .004 if not lod else .001), 'z', a, -F - .3, 'dark'))
    parts += tl
    if not lod: # shut lines
        L = []; yd = lambda z: float(pchip(K['D'])(z)) - K['crown'] * .75
        for sx in (1, -1):
            for i, (z, k) in enumerate(K['doors']): zb = z; L.append(ribbon([(z + (.0 if i else -.01), yd(z) + .05), (z - .01, .80 * yd(z)), (z - (.03 if i == 0 else 0) + k * .9 * (i > 1), K['y0'] + .30), (z + k * (.9 if i > 1 else -.6), K['y0'] + .17)], .0065, 'x', T, sx))
            zz = [K['doors'][0][0] - .06, K['doors'][-1][0] + K['doors'][-1][1] * .8]; L.append(ribbon([(zz[0], K['y0'] + .17), (zz[1], K['y0'] + .17)], .0065, 'x', T, sx)); 
            if not K.get('van'): zf = -K['wb'] / 2 - .10; yf = yd(zf) - .10; fp = rpoly([(zf - .08, yf - .08), (zf + .08, yf - .08), (zf + .08, yf + .07), (zf - .08, yf + .07)], .03); L.append(ribbon(list(fp) + [fp[0], fp[1]], .005, 'x', T, sx)) if sx < 0 else None
            if K.get('van') and sx > 0: L.append(ribbon([(-1.0, 1.10), (-1.0, .45)], .0065, 'x', T, sx)); L.append(ribbon([(-2.45, 1.0), (.40, 1.0)], .02, 'x', T, sx, .02))
            hx = min(K['gr'][2][0] + .10, hw - .5) if not K.get('van') else hw - .42; L.append(ribbon([(sx * (hw - .165), g['zf0'] - .12), (sx * (hw - .185), F * .62), (sx * (hx + .16), F - .42), (sx * hx, F - .22)] if not K.get('van') else [(sx * (hw - .2), F - .75), (sx * (hw - .26), F - .44), (sx * hx, F - .30)], .0065, 'y', T))
            by = K['y0'] + .32; L.append(ribbon([(F - .62, by + .16), (F - .22, by + .10)], .005, 'x', T, sx)); L.append(ribbon([(-F + .62, by + .16), (-F + .25, by + .14)], .005, 'x', T, sx))
        zz = (.22, .16) if not K.get('van') else (.30, .24); L.append(ribbon([(-hx, F - zz[0]), (0, F - zz[1]), (hx, F - zz[0])], .0065, 'y', T))
        bt = K['boot']; ry = K['pr'] - .17
        if bt: bw = bt[1]; L += [ribbon([(-bw, ry), (bw, ry)], .0065, 'z', T, -1)] + [ribbon([(sx * bw, ry), (sx * bw, 1.2)], .0065, 'z', T, -1) for sx in (1, -1)]
        if bt and bt[0] > -2: L += [ribbon([(sx * (bt[1] + .04), -F + .14), (sx * (bt[1] + .04), bt[0])], .0065, 'y', T) for sx in (1, -1)]
        if K.get('van'): L += [ribbon([(0, .48), (0, 1.25)], .008, 'z', T, -1)]
        if K.get('bed'): L += [ribbon([(sx * .80, .62), (sx * .80, 1.2)], .008, 'z', T, -1) for sx in (1, -1)] + [ribbon([(-.8, .62), (.8, .62)], .008, 'z', T, -1)] + [ribbon([(g['zr0'] - .02, 1.2), (g['zr0'] - .02, .45)], .012, 'x', T, sx) for sx in (1, -1)]
        for c in [x for x in L if x]: cut(body, c)
    body['src'] = 0; add(body)
    # glasshouse: hollow, windows cut, panes set in
    fr = lambda y: (y - g['yb']) / (yr - g['yb']); pp = lambda h: h - .16 * h * (1 - h); W = lambda y: g['w0'] + (g['w1'] - g['w0']) * pp(fr(y)); ZF = lambda y: g['zf0'] + (g['zf1'] - g['zf0']) * pp(fr(y)); ZR = lambda y: g['zr0'] + (g['zr1'] - g['zr0']) * pp(fr(y)); y1, y2 = yw0 + .012, yr - .035; ys = np.linspace(y1, y2, 5); front = [(ZF(y) - K['sw'][0], y) for y in ys]
    if K['sw'][1]: back = [(ZR(y) + K['sw'][1] * (1 if y < (y1 + y2) / 2 else 1.05), y) for y in ys]
    else: back = [(.46, y) for y in ys]
    RL = roofline(K); up = [(z, y2 + float(RL(z))) for z in np.linspace(front[-1][0], back[-1][0], 9)]; side = rpoly(front[:-1] + up + back[::-1][1:], [.03] + [0] * 3 + [.045] + [0] * 7 + [.06] + [0] * 3 + [.05]); wins = [side]
    for z, w in K['pil']:
        nw = []
        for P in wins:
            l = [p for p in P]; xs = [p[0] for p in l]
            if min(xs) < z < max(xs):
                def clip(P, z0, keep): 
                    O = []; n = len(P)
                    for i in range(n):
                        a, b = P[i], P[(i + 1) % n]; ia, ib = (a[0] - z0) * keep > 0, (b[0] - z0) * keep > 0
                        if ia: O.append(a)
                        if ia != ib: t = (z0 - a[0]) / (b[0] - a[0]); O.append(a + (b - a) * t)
                    return np.array(O)
                nw += [clip(P, z + w / 2, 1), clip(P, z - w / 2, -1)]
            else: nw.append(P)
        wins = nw
    m = .075; ws = rpoly([(s * (W(y) - m), y) for s, y in [(-1, yw0 - .02), (1, yw0 - .02), (1, yr - .024), (-1, yr - .024)]], .05); rwin = None
    if K.get('van'): rw = [rpoly([(s * .07, 1.42), (s * .72, 1.42), (s * .69, 2.02), (s * .07, 2.02)], .04) for s in (1, -1)]
    elif K.get('bed'): rw = [rpoly([(-.62, y1 + .06), (.62, y1 + .06), (.54, y2 - .06), (-.54, y2 - .06)], .05)]
    else: rw = [rpoly([(s * (W(y) - .11), y) for s, y in [(-1, y1 + .05), (1, y1 + .05), (1, y2 - .01), (-1, y2 - .01)]], .06)]
    zm = (g['zf0'] + g['zr0']) / 2
    if lod < 1: cut(hou, house(K, 60, np.linspace(0, 1, 9), 6, 'in', .038)); setmat(hou, lambda c, n: False, 'cabin')
    if lod < 1:
        IN = G # inner faces look like headlining
        for P in hou.data.polygons:
            q = G.find_nearest(P.center)
            if q[3] > .02: P.material_index = MI['cabin']
        for P in wins: cut(hou, prism(P, 'x', -2, 2, 'trim'))
        cut(hou, prism(ws, 'z', zm + .3, 4, 'trim')); [cut(hou, prism(P, 'z', -4, zm - .2, 'trim')) for P in rw]
        gm = lambda c: (abs(c.x) > .3 and any(inside(grow(P, .042), c.z, c.y) for P in wins)) or (c.z > zm + .3 and inside(grow(ws, .03), c.x, c.y)) or (c.z < zm - .2 and any(inside(grow(P, .042), c.x, c.y) for P in rw)); hg = house(K, 84, np.linspace(0, 1, 18), 3, 'hg'); add(patchOf(hg, gm, -.007, 'glass')); bpy.data.objects.remove(hg)
    else: # far away the glass is simply dark
        pass
    if lod: 
        o = hou; hou = house(K, 44, np.linspace(0, 1, 9), 2, 'h2'); bpy.data.objects.remove(o); setmat(hou, lambda c, n: (abs(n.x) > .6 and any(inside(P, c.z, c.y) for P in wins)) or (c.z > zm + .3 and inside(ws, c.x, c.y)) or (c.z < zm - .2 and any(inside(P, c.x, c.y) for P in rw)), 'pane')
    hou['src'] = 1; add(hou)
    # lamps
    for sx in (1, -1):
        P = K['hl'] if sx > 0 else mir(K['hl']); X = [abs(p[0]) for p in P]; x0, x1 = min(X), max(X); ym = np.mean([p[1] for p in P]); 
        lens = tub(K, 150 if not lod else 40, np.linspace(.3, 1, 30 if not lod else 10), 4, 'ln'); add(patchOf(lens, lambda c: c.z > F - LF - .012 and inside(grow(P, .02 if not lod else .0), c.x, c.y), -.005, 'lens')); bpy.data.objects.remove(lens)
        for i, u in enumerate((.32, .66)):
            x = sx * (x0 + (x1 - x0) * u); h = ray(T, 'z', (x, ym), 1); z = h.z if h else F - .3
            if not lod: add(lathe([(.042,.0),(.040,.05),(.034,.055),(.030,.012),(0,.010)], 20, at=(x, ym, z - .085), rot=(math.pi / 2, 0, 0), mat='silver')); add(ball(.028, .028, .014, at=(x, ym, z - .062), mat='glow', seg=12))
            else: add(rbox(.10, .05, .02, 0, at=(x, ym, z - .03), mat='glow'))
        if not lod: # running light along the lower edge
            Q = [p for p in dense([P[-1], P[0], P[1]] if kind not in ('sedan', 'hatch') else [P[-2], P[-1], P[0]], .05)]; Z = [ray(T, 'z', p, 1) for p in Q]; cx, cy = np.mean([p[0] for p in P]), ym; add(tube([((q[0] * .93 + cx * .07), q[1] * .86 + cy * .14, (z.z if z else F - .3) - .022) for q, z in zip(Q, Z)], .006, 'glow'))
        P = K['fog'] if sx > 0 else mir(K['fog']); c = np.mean(P, 0); h = ray(T, 'z', c, 1); add(lathe([(.034,0),(.034,.02),(.028,.022),(0,.016)], 16 if not lod else 8, at=(c[0], c[1], h.z - .045), rot=(math.pi / 2, 0, 0), mat='glow'))
        if not lod: h = ray(T, 'x', (F - .55, K['y0'] + .42), sx); add(rbox(.008, .025, .09, .003, at=(h.x, K['y0'] + .42, F - .55), mat='amber'))
    # grille
    if not lod:
        def onF(P, d): return [(p[0], p[1], (ray(T, 'z', p, 1) or Vector((0, 0, F - .2))).z - d) for p in P]
        ya, yb_ = K['gr'][0][1], K['gr'][1][1]; n = max(3, int((yb_ - ya) / .034)); wx = lambda y: np.interp(y, [ya, yb_], [K['gr'][3][0], K['gr'][2][0]]) - .008
        if kind in ('sedan', 'suv', 'pickup'):
            for i in range(n): y = ya + (i + .5) / n * (yb_ - ya); add(tube(onF([(x, y) for x in np.linspace(-wx(y), wx(y), 13)], .022), .0065, 'chrome' if kind != 'pickup' else 'trim', seg=6, flat=.6))
            for x in np.linspace(-.3, .3, 7 if kind != 'suv' else 3): add(tube(onF([(x, ya), (x, yb_)], .034), .005, 'trim', up=(1, 0, 0)))
        add(tube(onF(dense(gr, .05, True), .002), .009, 'chrome', closed=True, up=(0, 0, 1))); y0, y1_ = K['low'][0][1], K['low'][1][1]
        for i in range(4): y = y0 + (i + .5) / 4 * (y1_ - y0); w = np.interp(y, [y0, y1_], [K['low'][3][0], K['low'][2][0]]) - .02; add(tube(onF([(x, y) for x in np.linspace(-w, w, 13)], .05), .008, 'trim', seg=4, flat=.6))
        for x in np.linspace(-.5, .5, 9): add(tube(onF([(x, y0 + .01), (x, y1_ - .01)], .058), .006, 'trim', seg=4, up=(1, 0, 0)))
        h = ray(T, 'z', (0, yb_ + .035), 1); add(cyl(.034, .012, at=(0, yb_ - (yb_ - ya) * .5 if kind != 'hatch' else yb_ + .045, (ray(T, 'z', (0, (ya + yb_) / 2 if kind != 'hatch' else yb_ + .045), 1)).z + (.0)), rot=(math.pi / 2, 0, 0), mat='chrome', seg=24, bev=.003))
        # window seals, belt strip, handles, wipers
        for sx in (1, -1):
            onS = lambda P, d: [((ray(G, 'x', p, sx) or Vector((sx * .7, 0, 0))).x + sx * d, p[1], p[0]) for p in P]
            for P in wins: add(tube(onS(dense(P, .05, True), -.001), .0075, 'trim', closed=True, up=(sx, 0, 0), flat=.6))
            a, b = min(p[0] for p in side), max(p[0] for p in side); add(tube(onS([(z, y1 - .012) for z in np.linspace(a, b, 24)], .004), .008, 'chrome' if kind in ('sedan', 'suv') else 'trim', up=(sx, 0, 0), flat=.6))
            for z, y in K['hand']: h = ray(T, 'x', (z, y), sx); add(rbox(.024, .024, .17, .010, at=(h.x + sx * .020, y, z), mat='paint' if kind != 'sedan' else 'chrome')); add(rbox(.012, .05, .12, .005, at=(h.x + sx * .0, y, z - .01), mat='dark')); [add(rbox(.03, .018, .02, .006, at=(h.x + sx * .008, y, z + e), mat='trim')) for e in (-.07, .07)]
            # door mirror
            zm_ = side[:, 0].max() - .13; ym_ = y1 + .075; hx = (ray(G, 'x', (zm_, y1 + .02), sx) or Vector((sx * .8, 0, 0))).x; add(ball(.105, .072, .062, at=(hx + sx * .165, ym_, zm_ + .02), rot=(0, sx * -.12, 0), mat='paint', seg=18, e=.62)); add(ball(.092, .060, .006, at=(hx + sx * .165, ym_, zm_ - .040), rot=(0, sx * -.12, 0), mat='silver', seg=14, e=.55)); add(rbox(.13, .026, .06, .01, at=(hx + sx * .045, ym_ - .055, zm_ + .02), rot=(0, 0, sx * .2), mat='trim')); add(rbox(.02, .012, .012, .004, at=(hx + sx * .262, ym_ + .0, zm_ + .05), mat='amber'))
        onW = lambda P, d: [(p[0], p[1] + d * .7, (ray(G, 'z', p, 1) or Vector((0, 0, g['zf0'] - .2))).z + d) for p in P]
        for x0 in ((-.62, .08) if not K.get('van') else (-.7, .05)): add(tube(onW([(x0 + .0 + t * .58, yw0 + .012 + t * .055) for t in np.linspace(0, 1, 9)], .014), .007, 'trim', seg=5)); add(tube(onW([(x0 + .03, yw0 - .02), (x0 + .26, yw0 + .034)], .024), .006, 'trim', seg=5))
        # exhaust, towing cap, shark fin, plates
        if kind != 'pickup': [add(lathe([(.030,0),(.036,.0),(.038,.09),(.031,.09),(.029,.02)], 18, at=(sx * (hw - .38), K['y0'] + .085, -F + .20 - .13), rot=(math.pi / 2, 0, 0), mat='chrome')) for sx in ((1, -1) if kind in ('sedan', 'suv', 'coupe') else (1,))]
        if kind != 'van': add(rbox(.034, .055, .15, .008, at=(0, yr + .055 + float(RL(g['zr1'] + .22)) + .03, g['zr1'] + .22), rot=(-.06, 0, 0), mat='paint', taper=(.3, .4)))
        # cabin
        yf = K['y0'] + (.17 if kind != 'coupe' else .06) + (.10 if K.get('van') or K.get('bed') else 0); s0 = yw0 - 1.005 + (yf - .37) * .4
        def seat(x, z, w, back=1): add(rbox(w, .16, .50, .05, at=(x, yf + .20 + s0 * .5, z), rot=(-.10, 0, 0), mat='leather', seg=3)); add(rbox(w, .62, .14, .05, at=(x, yf + .52 + s0 * .5, z - .27), rot=(-.24, 0, 0), mat='leather', seg=3)); [add(rbox(.26, .16, .09, .035, at=(x + e, yf + .92 + s0 * .5, z - .37), rot=(-.2, 0, 0), mat='leather', seg=2)) for e in ((0,) if w < .8 else (-.42, 0, .42))]
        zd = side[:, 0].max() - .12; seat(.36, zd - .84, .50); seat(-.36, zd - .84, .50)
        if not K.get('van') and kind != 'coupe': zb = max(zd - 1.62, ZR(yr - .12) + .56); add(rbox(1.24, .16, .46, .05, at=(0, yf + .22 + s0 * .5, zb), mat='leather', seg=3)); add(rbox(1.24, .52, .13, .05, at=(0, yf + .48 + s0 * .5, zb - .26), rot=(-.26, 0, 0), mat='leather', seg=3)); [add(rbox(.24, .13, .08, .03, at=(e, yf + .80 + s0 * .5, zb - .34), rot=(-.2, 0, 0), mat='leather')) for e in (-.38, .38)]
        add(rbox(2 * g['w0'] - .24, .24, .40, .07, at=(0, yw0 - .13, zd + .10), mat='trim', seg=3)); add(rbox(.24, .30, .80, .04, at=(0, yf + .14, zd - .55), mat='trim')); add(rbox(.30, .12, .02, .008, at=(0, yw0 - .05, zd - .125), rot=(-.2, 0, 0), mat='dark'))
        W_ = [(.36 + math.cos(a) * .18, yw0 - .10 + math.sin(a) * .165, zd - .28 - math.sin(a) * .08) for a in np.linspace(0, math.tau, 25)[:-1]]; add(tube(W_, .014, 'trim', closed=True, up=(0, .4, 1))); [add(tube([(.36, yw0 - .105, zd - .27), (.36 + math.cos(a) * .17, yw0 - .10 + math.sin(a) * .155, zd - .28 - math.sin(a) * .075)], .016, 'trim', flat=.5, up=(0, .4, 1))) for a in (.0, math.pi, -math.pi / 2)]; add(tube([(.36, yw0 - .14, zd + .02), (.36, yw0 - .105, zd - .26)], .03, 'trim')); add(rbox(.24, .06, .02, .01, at=(0, yr - .06, ZF(yr - .06) - .16), mat='trim'))
        if K.get('van'): add(rbox(2 * hw - .3, 1.9, .03, 0, at=(0, 1.25, .28), mat='cabin'))
        if K.get('rail'):
            for sx in (1, -1): q = [(sx * (g['w1'] - .09), yr + .085 + float(RL(z)), z) for z in np.linspace(g['zr1'] + .15, g['zf1'] - .2, 12)]; q[0] = (q[0][0], yr + .05, q[0][2] - .05); q[-1] = (q[-1][0], yr + .05, q[-1][2] + .06); add(tube(q, .016, 'silver', seg=8))
        if K.get('bed'): [add(rbox(.05, .03, 1.5, .008, at=(sx * (hw - .125), 1.145, -F / 2 + g['zr0'] / 2 + .05), mat='trim')) for sx in (1, -1)]
        # underside
        add(rbox(2 * hw - .62, .06, K['L'] - 1.0, .01, at=(0, K['y0'] + .0, 0), mat='dark')); [add(cyl(.03, 2 * hw - .4, at=(0, K['r'], z), rot=(0, 0, math.pi / 2), mat='steel', seg=8)) for z in (-K['wb'] / 2, K['wb'] / 2)]
    for sd, y in ((1, K['pf']), (-1, K['pr'])): # number plates
        h = ray(T, 'z', (0, y), sd); z = h.z + sd * .012; n = [(-.26, y - .058, z), (.26, y - .058, z), (.26, y + .058, z), (-.26, y + .058, z)]
        o = obj('pl', n, [[0, 1, 2, 3] if sd > 0 else [3, 2, 1, 0]], 'plate'); u = o.data.uv_layers.new(name='u'); uv = {0: (0, 0), 1: (1, 0), 2: (1, 1), 3: (0, 1)}
        for l in o.data.loops: a, b = uv[l.vertex_index]; u.data[l.index].uv = (a if sd > 0 else 1 - a, b)
        add(o)
        if not lod: add(rbox(.54, .135, .014, .004, at=(0, y, z - sd * .009), mat='trim'))
    bpy.data.objects.remove(hh); return parts, [T, G], K
pack = Pack()
for kind in (WHICH if A[1] != 'w' else []):
    reset(); parts, src, K = car(kind)
    if LOOK:
        for sx in (1, -1):
            for z in (-K['wb'] / 2, K['wb'] / 2): w = wheel(K['r'], 0, {'sedan': 0, 'suv': 2, 'hatch': 1, 'pickup': 2, 'van': 1, 'coupe': 1}[kind]); w.location = (sx * (K['W'] / 2 - .135), K['r'], z); w.rotation_euler = (0, 0 if sx > 0 else math.pi, 0)
        for o in bpy.data.objects:
            if o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); o.data.set_sharp_from_angle(angle=math.radians(38))
            if o.get('src') is not None:
                t = src[o['src']]; me = o.data; N = [tuple(n.vector) for n in me.corner_normals]
                for p in me.polygons:
                    if MATS[p.material_index][0] in ('paint', 'tail', 'trim'):
                        for li in p.loop_indices: q = srcN(t, me.vertices[me.loops[li].vertex_index].co); N[li] = tuple(q) if q.dot(p.normal) > .55 else N[li]
                me.normals_split_custom_set(N)
        L = K['L']; shot(f'{OUT}/{kind}', [((3.2, 1.5, 4.6), (0, K['L'] * .15 + (.35 if kind == 'van' else 0), .3), 46), ((-3.4, 1.7, -4.4), (0, .75 + (.3 if kind == 'van' else 0), -.3), 46), ((5.6, 1.1, .0), (0, .75 + (.3 if kind == 'van' else 0), 0), 56), ((1.5, 1.1, 3.5), (.45, .7, 1.8), 40)], 800, 450); continue
    pack.add(kind, export(parts, src), dict(wb=K['wb'], r=K['r'], W=K['W'], L=K['L'], pf=K['pf']))
    reset(); parts, src, K = car(kind, 1); pack.add(kind + '1', export(parts, src, rays=24))
if not LOOK and 'wheels' in A:
    for s in range(3): reset(); pack.add('wheel%d' % s, export([wheel(.345, 0, s)], ground=False)); reset(); pack.add('wheel%d1' % s, export([wheel(.345, 1, s)], ground=False, rays=20))


if not LOOK: pack.save(f'{OUT}/part_{A[1]}.bin')
