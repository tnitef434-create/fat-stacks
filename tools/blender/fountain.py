import sys; sys.path.insert(0, sys.argv[sys.argv.index('--') + 1]); from kit import *
# the fountain in the park: panelled basin with a rim to sit on, two gadrooned bowls with scalloped lips, four bronze dolphins, a pine-cone finial
A = sys.argv[sys.argv.index('--') + 2:]; OUT = A[0]; WHICH = A[1].split(','); LOOK = 'look' in A; pi = math.pi; tau = math.tau
def sweep(P, seg, f=None, mat='stone', closed=False, a0=0): # like lathe, but f(angle, i, r, y) may bend every point
    n = len(P); V = []; F = []
    for k in range(seg):
        a = a0 + k / seg * tau
        for i, (r, y) in enumerate(P):
            if f: r, y = f(a, i, r, y)
            V.append((r * math.cos(a), y, r * math.sin(a)))
    for k in range(seg):
        for i in range(n if closed else n - 1): F.append([k * n + i, k * n + (i + 1) % n, (k + 1) % seg * n + (i + 1) % n, (k + 1) % seg * n + i])
    return fix(obj('s', V, F, mat))
def spline(P, step=.02): # smooth outline through the points
    P = np.array(P, float); O = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; n = max(1, int(np.linalg.norm(c - b) / step))
        for j in range(n): t = j / n; O.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    O.append(P[-1]); return [tuple(p) for p in O]
def arc(cx, cy, r, a, b, n=8): return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def turned(L, a): # copy placed at an angle round the middle
    from mathutils import Matrix
    for o in L: o.data.transform(Matrix.Rotation(-a, 4, 'Y'))
    return L
def basin():
    N = 16; L = []
    L.append(sweep([(3.2, 0), (3.93, 0)] + arc(3.93, .02, .02, -90, 0, 2) + [(3.95, .11)] + arc(3.925, .115, .025, 0, 90, 3) + [(3.3, .14)], 96)) # step
    prof = [(3.3, .13), (3.60, .13), (3.62, .15), (3.62, .19), (3.60, .205), (3.555, .21), (3.525, .225), (3.51, .245), (3.51, .25), (3.51, .26), (3.51, .43), (3.51, .44), (3.515, .445)] + arc(3.515, .475, .03, -90, 40, 5) + [(3.55, .50)] + arc(3.60, .535, .035, -90, 90, 7) + [(3.55, .574), (3.13, .574)] + arc(3.13, .544, .03, 90, 180, 4) + [(3.10, .50), (3.05, .48), (3.05, .02), (2.9, .0), (.5, .0)]
    def pan(a, i, r, y): # pilasters between sunk panels on the outside
        if 8 <= i <= 11 or i == 7 or i == 12:
            u = abs((a / tau * N) % 1 - .5) * 2; k = 0 if 7 < i < 12 and u > .2 else 1; return (r + (.030 if k else 0), y)
        return (r, y)
    L.append(sweep(prof, 256, pan))
    for k in range(N): # carved rosettes on the pilasters, raised ovals in the panels
        a = (k + .5) / N * tau; q = [ball(.022, .022, .012, at=(0, .345, 3.548), mat='stone', seg=10)] + [ball(.030, .016, .009, at=(math.cos(j * tau / 6) * .034, .345 + math.sin(j * tau / 6) * .034, 3.545), rot=(0, 0, j * tau / 6), mat='stone', seg=8) for j in range(6)]; L += turned(q, a)
        a = k / N * tau; E = [(math.cos(t / 28 * tau) * .40, .345 + math.sin(t / 28 * tau) * .055) for t in range(28)]; q = [tube([(x, y, math.sqrt(3.515 ** 2 - x * x)) for x, y in E], .011, 'stone', closed=True, seg=6)]; L += turned(q, a)
    return L
def bowl(R, y0, dep, stem, n, sc): # R lip radius, y0 lip height
    U = spline([(stem, y0 - dep), (stem * 1.25, y0 - dep * .97), (R * .55, y0 - dep * .72), (R * .82, y0 - dep * .40), (R * .93, y0 - dep * .17)], .03); g0 = len(U)
    P = U + [(R * .925, y0 - dep * .14), (R * .95, y0 - dep * .125)] + arc(R * .955, y0 - dep * .075, dep * .045, -80, 80, 5) + [(R * .955, y0 - dep * .02), (R * .985, y0 - .012), (R, y0 + .002), (R * .985, y0 + .014), (R * .95, y0 + .006), (R * .90, y0 - .05), (R * .6, y0 - .12), (stem * .8, y0 - .15)]
    def f(a, i, r, y):
        if i < g0: # gadroons: fat ribs that swell and die out
            t = i / (g0 - 1); w = math.sin(pi * min(1, t * 1.02)) ** .6; s = abs(math.sin(a * n / 2)); return (r + (s ** .55 - .55) * .062 * R * w * (.35 + t * .75), y - (s ** .55 - .5) * .035 * R * w)
        if g0 + 9 <= i <= g0 + 13: c = math.cos(a * sc); return (r * (1 + .012 * c), y - .014 * (1 if c > 0 else 0) * c)
        return (r, y)
    return sweep(P, n * 10, f)
def leaf(w, h, curl, thick=.012, mat='stone'): # an acanthus leaf standing at z=0, leaning out at the tip
    m = 14; q = 8; V = []; F = []
    for i in range(m + 1):
        t = i / m; W = w * (math.sin(pi * (t * .86 + .10)) ** .7) * (1 + .22 * math.cos(t * 26)) * (1 - t ** 6 * .7); y = h * (t - .22 * max(0, t - .72) ** 1.2 * 3); z = curl * t ** 3 + .015 * math.sin(t * 8)
        for j in range(q + 1): u = j / q * 2 - 1; V.append((u * W / 2, y - abs(u) * .06 * h, z - u * u * w * .18 + (.012 * (1 - abs(u) * 7) if abs(u) < .14 else 0) - .006 * math.cos(u * 14)))
    B0 = len(V); V += [(x * .96, y, z - thick) for x, y, z in V]
    for i in range(m):
        for j in range(q): a = i * (q + 1) + j; F += [[a, a + 1, a + q + 2, a + q + 1], [B0 + a, B0 + a + q + 1, B0 + a + q + 2, B0 + a + 1]]
    for i in range(m):
        for j in (0, q): a = i * (q + 1) + j; F.append([a, a + q + 1, B0 + a + q + 1, B0 + a])
    for j in range(q): F += [[j, j + 1, B0 + j + 1, B0 + j], [m * (q + 1) + j, m * (q + 1) + j + 1, B0 + m * (q + 1) + j + 1, B0 + m * (q + 1) + j]]
    return fix(obj('leaf', V, F, mat))
def ringof(n, r, y, mk, tilt=0, a0=0):
    from mathutils import Matrix; O = []
    for k in range(n):
        o = mk(); o.data.transform(Matrix.Rotation(-(a0 + k / n * tau), 4, 'Y') @ Matrix.Translation((0, y, r)) @ Matrix.Rotation(tilt, 4, 'X')); O.append(o)
    return O
def dolphin():
    C = spline([(1.32, 1.055), (1.22, 1.075), (1.08, 1.145), (.90, 1.24), (.72, 1.35), (.60, 1.49), (.575, 1.62)], .022); n = len(C); t = np.linspace(0, 1, n); R = pchip([(0, .030), (.05, .046), (.11, .062), (.18, .118), (.30, .140), (.45, .125), (.65, .085), (.85, .048), (1, .034)])(t)
    L = []; seg = 22; V = []; F = []; P = np.array(C); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    for i in range(n):
        nz, ny = -T[i][1], T[i][0]
        for j in range(seg):
            a = j / seg * tau; c, s = math.cos(a), math.sin(a); rr = R[i] * (1 + .06 * max(0, -s) * (t[i] < .5)); groove = 1 - .07 * (abs(math.sin(a * 5)) < .22) * (.35 < t[i] < .95) * (s < -.1)
            V.append((c * rr * .92 * groove, P[i][1] - s * rr * groove * (1 if ny < 0 else -1) * abs(ny), P[i][0] - s * rr * groove * nz * (1 if ny < 0 else -1)))
    for i in range(n - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; F.append([a, b, b + seg, a + seg])
    F += [list(range(seg)), list(range(n * seg - 1, (n - 1) * seg - 1, -1))]; L.append(fix(obj('d', V, F, 'patina')))
    def fin(pts, th, at, rot): # flat fin from an outline in the x-y plane
        o = prism(pts, 'z', -th, th, 'patina'); from mathutils import Euler, Matrix; o.data.transform(Matrix.Translation(Vector(at)) @ Euler(rot).to_matrix().to_4x4()); return o
    fk = [(0, 0), (.05, .06), (.13, .11), (.20, .12), (.17, .15), (.08, .16), (0, .115), (-.08, .16), (-.17, .15), (-.20, .12), (-.13, .11), (-.05, .06)]; L.append(fin(fk, .012, (0, 1.58, .575), (.35, 0, 0)))
    for s in (-1, 1): L.append(fin([(0, .05), (s * .10, .035), (s * .19, -.05), (s * .20, -.085), (s * .11, -.05), (0, -.05)][::s], .010, (s * .10, 1.10, 1.02), (1.2, 0, 0))); L.append(ball(.016, .018, .020, at=(s * .084, 1.142, 1.135), mat='patina', seg=10)); L.append(tube([(s * .086, 1.142 + .023 * math.sin(k / 10 * tau), 1.135 + .025 * math.cos(k / 10 * tau)) for k in range(10)], .006, 'patina', closed=True, seg=5))
    L.append(prism([(1.02, 1.29), (.93, 1.345), (.80, 1.47), (.76, 1.485), (.78, 1.40), (.84, 1.315)], 'x', -.010, .010, 'patina')); L.append(cyl(.026, .07, at=(0, 1.052, 1.325), rot=(pi / 2 + .1, 0, 0), mat='patina', seg=14, bev=.004)); L.append(ball(.045, .016, .06, at=(0, 1.03, 1.235), rot=(.15, 0, 0), mat='patina', seg=12)); return L
def fountain():
    L = basin()
    # pedestal: eight sides with sunk panels and a heavy moulded cap
    def octo(a, i, r, y): u = (a % (tau / 8)) - tau / 16; k = 1 / math.cos(u) * .965; return (r * (k * .8 + .2), y)
    L.append(sweep([(.4, 0), (1.22, 0), (1.22, .10), (1.19, .13), (1.12, .16), (1.10, .20), (1.03, .23), (1.0, .27), (1.0, .72), (1.03, .75), (1.03, .77), (1.10, .81), (1.17, .84), (1.19, .86), (1.19, .93), (1.16, .955), (.4, .96)], 128, octo))
    for k in range(8): L += turned([rbox(.50, .30, .03, .010, at=(0, .495, 1.0 * .985), mat='stone', seg=2), ball(.085, .085, .03, at=(0, .495, 1.005), mat='stone', seg=16)] + [ball(.035, .018, .012, at=(math.cos(j * tau / 10) * .098, .495 + math.sin(j * tau / 10) * .098, 1.002), rot=(0, 0, j * tau / 10), mat='stone', seg=8) for j in range(10)], (k + .5) * tau / 8)
    # stem under the big bowl, wrapped in leaves
    L.append(sweep(spline([(.52, .95), (.50, 1.0), (.44, 1.04), (.36, 1.10), (.33, 1.22), (.31, 1.36), (.35, 1.47), (.43, 1.53)], .025) + [(.46, 1.545), (.46, 1.575), (.40, 1.59), (.40, 1.68)], 48)); L += ringof(8, .40, 1.0, lambda: leaf(.26, .44, .13), -.10, tau / 16)
    for k in range(4): L += turned(dolphin(), (k + .5) * tau / 4)
    L.append(bowl(1.72, 2.02, .42, .40, 28, 16))
    L.append(sweep(spline([(.36, 1.86), (.34, 1.95), (.26, 2.0), (.21, 2.06), (.24, 2.16), (.28, 2.24), (.26, 2.33), (.17, 2.43), (.135, 2.52), (.15, 2.60), (.22, 2.66)], .022) + [(.245, 2.675), (.245, 2.70), (.20, 2.71), (.20, 2.78)], 48, lambda a, i, r, y: (r * (1 + (.05 * abs(math.sin(a * 6)) if 2.08 < y < 2.36 else 0)), y))); L += ringof(6, .235, 2.03, lambda: leaf(.19, .22, .07), -.12)
    L.append(bowl(.96, 3.0, .29, .20, 20, 10))
    # finial: a pine cone in a cup of leaves, with the nozzle on top
    L.append(sweep(spline([(.17, 2.90), (.15, 2.98), (.10, 3.03), (.075, 3.10), (.10, 3.16), (.15, 3.20), (.165, 3.26), (.155, 3.36), (.125, 3.47), (.08, 3.56), (.04, 3.60)], .02), 40)); L += ringof(8, .115, 3.12, lambda: leaf(.105, .15, .055, .007), -.35)
    for i in range(9):
        y = 3.215 + i * .040; r = float(pchip([(3.2, .150), (3.26, .165), (3.36, .155), (3.47, .125), (3.56, .08), (3.62, .04)])(y)); m = max(5, int(r * 72))
        for k in range(m): a = (k + (i % 2) * .5) / m * tau; L.append(ball(.026 * (.5 + r * 3.2), .024, .016, at=(math.sin(a) * r, y, math.cos(a) * r), rot=(-.55, a, 0), mat='stone', seg=8))
    L.append(cyl(.026, .09, at=(0, 3.625, 0), mat='patina', seg=14, bev=.004)); L.append(cyl(.040, .018, at=(0, 3.60, 0), mat='patina', seg=16, bev=.004)); return L
M = dict(fountain=(fountain, .22)); GROUND = set()
VIEW = dict(fountain=[((5.2, 2.7, 6.2), (0, 1.55, 0), 50), ((1.6, 1.9, 3.1), (0, 1.25, .3), 50), ((3.6, .9, 4.4), (1.3, .3, 1.9), 50)])
pack = Pack()
for k in WHICH:
    reset(); parts = M[k][0](); src = [q for q in parts if isinstance(q, Tree)]; parts = [q for q in parts if q is not None and not isinstance(q, Tree)]
    if LOOK:
        for o in bpy.data.objects:
            if o.type == 'MESH': o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); o.data.set_sharp_from_angle(angle=math.radians(38))
        shot(f'{OUT}/{k}', VIEW[k], 800, 450); continue
    g = k not in GROUND; pack.add(k, export(parts, src, ground=g, rays=32, dist=1.6)); reset(); parts = M[k][0](); parts = [q for q in parts if q is not None and not isinstance(q, Tree)]; gl = [o for o in parts if any(MATS[p.material_index][0] in ('glass', 'lens') for p in list(o.data.polygons)[:1])]
    for o in gl: [setattr(p, 'material_index', MI['pane']) for p in o.data.polygons]
    pack.add(k + '1', export(lighter(parts, M[k][1]), ground=g, rays=16, dist=1.6))
if not LOOK: pack.save(f'{OUT}/kit_{WHICH[0]}.bin')
