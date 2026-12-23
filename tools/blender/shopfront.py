import sys; sys.path.insert(0, sys.argv[sys.argv.index('--') + 1]); from kit import *
A = sys.argv[sys.argv.index('--') + 2:]; OUT = A[0]; WHICH = A[1].split(','); LOOK = 'look' in A; RX = (0, 0, math.pi / 2); RZ = (math.pi / 2, 0, 0); pi = math.pi
B = lambda sx, sy, sz, x, y, z, m, r=.01, rot=(0, 0, 0), seg=1: rbox(sx, sy, sz, r, at=(x, y, z), rot=rot, mat=m, seg=seg)
def bolt(x, y, z, r=.014, ax='z', m='steel'): return cyl(r, r * 1.1, at=(x, y, z), rot={'y': (0, 0, 0), 'x': RX, 'z': RZ}[ax], mat=m, seg=6)
def arc(c, r, a0, a1, n=9, z=True): return [(0, c[0] + r * math.sin(a), c[1] + r * math.cos(a)) for a in np.linspace(a0, a1, n)] # in the y-z plane
def curve(P, n=22): # smooth line through points
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; T = np.linspace(0, t[-1], n); out = []
    for q in T:
        i = min(len(P) - 2, max(0, np.searchsorted(t, q) - 1)); u = (q - t[i]) / (t[i + 1] - t[i]); a, b = P[i], P[i + 1]; m0 = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]) / 2; m1 = (P[min(i + 2, len(P) - 1)] - P[i]) / 2; out.append((2*u**3-3*u**2+1)*a + (u**3-2*u**2+u)*m0 + (-2*u**3+3*u**2)*b + (u**3-u**2)*m1)
    return np.array(out)
_tube = tube
def tube(P, r, m='trim', **k): # bars that bend in the y-z plane get a steady side direction
    q = np.array(P, float)
    if np.ptp(q[:, 0]) < 1e-6 and 'up' not in k: k['up'] = (1, .003, .002)
    return _tube(P, r, m, **k)
def goose(): # barn lamp on a swan neck over a shop sign; origin on the wall, shining down and back at the board
    P = [lathe([(0, 0), (.062, 0), (.062, .010), (.050, .020), (.026, .026), (.022, .05), (0, .05)], 20, rot=RZ, mat='gun')] + [bolt(math.cos(a) * .046, math.sin(a) * .046, .014, .007) for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
    L = curve([(0, 0, .03), (0, .03, .10), (0, .13, .20), (0, .22, .33), (0, .262, .46), (0, .235, .575), (0, .165, .618), (0, .085, .584)], 34); P.append(tube(L, .0125, 'gun', seg=9)); t = .42 # head leans back towards the sign
    H = [lathe([(0, .10), (.030, .10), (.034, .06), (.034, .03), (.050, .015), (.056, -.02), (.085, -.045), (.140, -.085), (.172, -.135), (.177, -.150), (.177, -.158), (.170, -.158), (.166, -.140), (.134, -.092), (.080, -.054), (.045, -.03), (0, -.03)], 28, mat='paint'), lathe([(.0, -.036), (.030, -.036), (.078, -.060), (.131, -.098), (.163, -.142), (.160, -.142), (.128, -.102), (.075, -.066), (.026, -.042), (0, -.042)], 24, mat='white'), lathe([(0, -.04), (.018, -.045), (.022, -.06), (.040, -.088), (.043, -.108), (.032, -.130), (0, -.142)], 16, mat='glow')]
    H += [tube([(math.cos(a) * .178, -.154, math.sin(a) * .178) for a in np.linspace(0, math.tau, 24, endpoint=False)], .0045, 'gun', closed=True, seg=6)]
    for o in H: o.data.transform(__import__('mathutils').Matrix.Translation(Vector((0, .00, .545))) @ __import__('mathutils').Matrix.Rotation(t, 4, 'X'))
    return P + H
def wlamp(): # wall lantern: scroll bracket, glazed case, warm bulb
    P = [B(.085, .30, .014, 0, -.02, .007, 'gun', .005, seg=2)] + [bolt(0, y, .016, .007) for y in (-.13, .09)]
    P += [tube(curve([(0, -.10, .012), (0, -.12, .07), (0, -.05, .13), (0, .06, .145), (0, .15, .10), (0, .19, .13), (0, .175, .16)], 30), .009, 'gun', seg=8), tube(curve([(0, .05, .012), (0, .02, .05), (0, .06, .085), (0, .10, .05), (0, .07, .035)], 20), .006, 'gun', seg=6)]
    z = .16; w = .072; y0, y1 = -.17, .10
    P += [lathe([(0, .20), (.006, .20), (.010, .185), (.006, .172), (.022, .165), (.050, .145), (.112, .108), (.114, .100), (.0, .100)], 6, at=(0, 0, z), rot=(0, pi / 6, 0), mat='gun'), lathe([(0, y0), (.078, y0), (.080, y0 + .012), (.066, y0 + .02), (0, y0 + .02)], 6, at=(0, 0, z), rot=(0, pi / 6, 0), mat='gun'), lathe([(0, y0 - .06), (.008, y0 - .055), (.013, y0 - .035), (.008, y0 - .018), (.03, y0), (0, y0)], 12, at=(0, 0, z), mat='gun')]
    for k in range(6): a = k / 6 * math.tau; P += [tube([(math.cos(a) * .070, y0 + .012, z + math.sin(a) * .070), (math.cos(a) * .098, y1 + .004, z + math.sin(a) * .098)], .0055, 'gun', seg=5)]
    V = []
    for y, r in ((y0 + .02, .066), (y1, .092)): V += [(math.cos(k / 6 * math.tau) * r, y, z + math.sin(k / 6 * math.tau) * r) for k in range(6)]
    P.append(obj('g', V, [[k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k] for k in range(6)], 'glass')); P += [cyl(.014, .05, at=(0, y1 - .02, z), mat='white', seg=10), lathe([(0, y1 - .04), (.012, y1 - .045), (.018, y1 - .07), (.032, y1 - .11), (.034, y1 - .135), (.022, y1 - .162), (0, y1 - .172)], 14, at=(0, 0, z), mat='glow')]
    return P
def panel(x, y, w, h, z, m='paint', r=.018): # raised and fielded panel with a bolection frame
    f = .022; P = [B(w - .05, h - .05, .014, x, y, z + .004, m, .006)]
    for s in (1, -1): P += [B(f, h, .020, x + s * (w - f) / 2, y, z + .006, m, .008, seg=2), B(w - f * 1.9, f, .020, x, y + s * (h - f) / 2, z + .006, m, .008, seg=2)]
    return P
def bar(x, y0, y1, z, off=.055, r=.013, m='brass'): # pull handle
    return [cyl(r, y1 - y0, at=(x, (y0 + y1) / 2, z + off), mat=m, seg=14, bev=.004)] + [q for y in (y0 + .05, y1 - .05) for q in (cyl(r * .75, off, at=(x, y, z + off / 2), rot=RZ, mat=m, seg=10), cyl(r * 1.7, .008, at=(x, y, z + .004), rot=RZ, mat=m, seg=14))]
def leaf(x0, x1, y0, y1, z, st=.105, low=.50, hinge=-1, handle=True): # glazed shop door leaf; the pane itself is the game's own window
    w = x1 - x0; c = (x0 + x1) / 2; d = .045; P = [B(st, y1 - y0, d, x0 + st / 2, (y0 + y1) / 2, z, 'paint', .006), B(st, y1 - y0, d, x1 - st / 2, (y0 + y1) / 2, z, 'paint', .006), B(w - 2 * st, .11, d, c, y1 - .055, z, 'paint', .004), B(w - 2 * st, .16, d, c, y0 + .08, z, 'paint', .004), B(w - 2 * st, .10, d, c, y0 + low, z, 'paint', .004), B(w - 2 * st + .01, low - .19, .022, c, y0 + .16 + (low - .21) / 2, z, 'paint', .002)]
    P += panel(c, y0 + .16 + (low - .21) / 2, w - 2 * st - .06, low - .27, z + .011); gx0, gx1, gy0, gy1 = x0 + st, x1 - st, y0 + low + .05, y1 - .11 # glazing beads
    P += [B(.014, gy1 - gy0, .018, x, (gy0 + gy1) / 2, z + .018, 'paint', .005) for x in (gx0 + .006, gx1 - .006)] + [B(gx1 - gx0, .014, .018, c, y, z + .018, 'paint', .005) for y in (gy0 + .006, gy1 - .006)]
    P += [B(w - .05, .15, .004, c, y0 + .095, z + d / 2 + .002, 'brass', .002)] + [bolt(c + s * (w / 2 - .045), y0 + .095 + t * .055, z + d / 2 + .005, .004, m='brass') for s in (1, -1) for t in (1, -1)]
    P += [cyl(.010, .11, at=(x0 - .002 if hinge < 0 else x1 + .002, y, z + d / 2), mat='brass', seg=10) for y in (y0 + .22, (y0 + y1) / 2, y1 - .22)]
    if handle: hx = x1 - st / 2 if hinge < 0 else x0 + st / 2; P += bar(hx, y0 + .82, y0 + 1.22, z + d / 2) + [cyl(.021, .010, at=(hx, y0 + .70, z + d / 2 + .004), rot=RZ, mat='brass', seg=16), B(.005, .016, .002, hx, y0 + .698, z + d / 2 + .010, 'dark', 0)]
    return P
def casing(w, h, d, z0, f=.075): # moulded door case round an opening of outer width w and height h
    P = []
    for s in (1, -1): P += [B(f, h, d, s * (w - f) / 2, h / 2, z0 + d / 2, 'paint', .008, seg=2), B(.022, h - .02, .018, s * (w / 2 - .018), h / 2, z0 + d + .004, 'paint', .007, seg=2), B(f + .02, .20, d + .03, s * (w - f) / 2, .10, z0 + (d + .03) / 2, 'paint', .008)]
    return P + [B(w - 2 * f, f, d, 0, h - f / 2, z0 + d / 2, 'paint', .006), B(w - .03, .022, .018, 0, h - .018, z0 + d + .004, 'paint', .007, seg=2)]
def sdoor(): # shop door with a transom light, 1.10 x 2.83 m, origin bottom centre on the wall line
    W, H = 1.10, 2.83; P = casing(W, H, .11, -.02) + leaf(-.455, .455, .03, 2.21, .045); P += [B(W - .15, .085, .10, 0, 2.27, .03, 'paint', .008, seg=2), B(W - .15, .02, .03, 0, 2.315, .085, 'paint', .006)]
    P += [B(.95, .03, .26, 0, .015, .06, 'steel', .008)] + [B(.93, .006, .012, 0, .033, .06 + k * .03, 'gun', .002) for k in range(4)] # threshold
    P += [B(.24, .055, .045, -.24, 2.155, .092, 'gun', .008, seg=2), tube([(-.16, 2.165, .118), (.10, 2.215, .16), (.12, 2.235, .10)], .008, 'gun', seg=6)] # closer
    P += [B(.20, .055, .006, .0, .62 + .0, .070, 'brass', .003), B(.15, .012, .004, .0, .62, .074, 'dark', 0)] # letter plate
    return P
def edoor(): # apartment entrance: a pair of panelled doors with glass, 1.40 x 2.85 m
    W, H = 1.40, 2.85; P = casing(W, H, .12, -.02); P += leaf(-.62, -.004, .03, 2.30, .045, .095, .86, -1) + leaf(.004, .62, .03, 2.30, .045, .095, .86, 1); P += [B(.045, 2.25, .022, 0, 1.17, .078, 'paint', .008, seg=2), B(W - .15, .10, .11, 0, 2.37, .035, 'paint', .010, seg=2), B(W - .10, .025, .05, 0, 2.425, .095, 'paint', .008)]
    return P + [B(1.30, .035, .30, 0, .017, .08, 'steel', .008)]
def volute(x, y0, y1, d, w, m='paint'): # scrolled bracket: an S profile carried across its width
    h = y1 - y0; S = curve([(.0, 0, .080), (0, .05 * h, .118), (0, .15 * h, .132), (0, .28 * h, .112), (0, .45 * h, .110), (0, .64 * h, .145), (0, .80 * h, .200), (0, .93 * h, d), (0, h, d)], 30); Q = [(0, y0)] + [(max(.02, q[2]), y0 + q[1]) for q in S] + [(0, y1)]
    P = [prism([(z, y) for z, y in Q], 'x', x - w / 2, x + w / 2, m)]
    for s in (1, -1): P += [cyl(.052, .012, at=(x + s * (w / 2 + .004), y1 - .09, d - .07), rot=RX, mat=m, seg=22, bev=.004), cyl(.026, .020, at=(x + s * (w / 2 + .006), y1 - .09, d - .07), rot=RX, mat=m, seg=16, bev=.004), cyl(.030, .010, at=(x + s * (w / 2 + .003), y0 + .11, .098), rot=RX, mat=m, seg=18, bev=.003)]
    F = [(q[2] + .006, y0 + q[1]) for q in S[2:-2]]; P.append(tube([(x, y, z) for z, y in F], .012, m, seg=6)); return P
def pilas(): # shopfront pilaster with plinth, fluted panel, necking and a scrolled bracket; .27 wide, 3.95 m tall
    w = .25; P = [B(w + .03, .34, .125, 0, .17, .0625, 'paint', .010, seg=2), B(w + .01, .035, .118, 0, .357, .059, 'paint', .012, seg=2), B(w - .02, 2.62, .085, 0, 1.68, .0425, 'paint', .006)]
    for x in np.linspace(-.066, .066, 4): P += [tube([(x, .50, .086), (x, 2.80, .086)], .0125, 'paint', seg=8)]
    P += [B(w - .03, .028, .100, 0, 2.90, .05, 'paint', .010, seg=2), B(w + .01, .040, .115, 0, 2.985, .0575, 'paint', .014, seg=2), B(w + .035, .035, .130, 0, 3.02, .065, 'paint', .008)]
    P += [B(w - .01, .80, .075, 0, 3.43, .0375, 'paint', .005)] + volute(0, 3.06, 3.86, .235, .165) + [B(w + .03, .05, .285, 0, 3.885, .1425, 'paint', .010, seg=2), B(w + .06, .04, .31, 0, 3.93, .155, 'paint', .012, seg=2)]
    return P
def blade(): # iron bracket for a round hanging sign; the painted disc (radius .36, centre y -.52, z .56) is the game's
    P = [B(.075, .40, .012, 0, -.09, .006, 'gun', .004)] + [bolt(0, y, .014, .009) for y in (-.25, .07)] + [tube([(0, 0, .01), (0, 0, 1.0)], .014, 'gun', seg=10), ball(.024, .024, .024, at=(0, 0, 1.01), mat='brass', seg=12)]
    P += [tube(curve([(0, -.24, .012), (0, -.20, .10), (0, -.10, .22), (0, -.02, .40)], 20), .009, 'gun', seg=7), tube(curve([(0, -.012, .06), (0, -.09, .05), (0, -.13, .10), (0, -.09, .15), (0, -.055, .11), (0, -.08, .09)], 26), .0065, 'gun', seg=6)]
    c = (-.52, .56); P += [tube([(0, c[0] + math.sin(a) * .375, c[1] + math.cos(a) * .375) for a in np.linspace(0, math.tau, 40, endpoint=False)], .017, 'gun', closed=True, seg=8, up=(1, 0, .01)), cyl(.366, .034, at=(0, c[0], c[1]), rot=RX, mat='trim', seg=40)]
    for z in (.36, .76): y = c[0] + math.sqrt(.375 ** 2 - (z - c[1]) ** 2); P += [tube([(0, 0, z), (0, y, z)], .0055, 'gun', seg=6), tube([(0, .015 + math.sin(a) * .02, z + math.cos(a) * .02) for a in np.linspace(0, math.tau, 12, endpoint=False)], .005, 'gun', closed=True, seg=5, up=(1, 0, .01))]
    return P
def hook(): # wall bracket with a porcelain insulator that carries a cable .2 m off the wall
    P = [B(.07, .20, .010, 0, -.02, .005, 'steel', .003)] + [bolt(0, y, .012, .009) for y in (-.095, .055)] + [tube(curve([(0, -.02, .01), (0, -.03, .10), (0, -.03, .17), (0, .0, .20), (0, .03, .20)], 16), .010, 'steel', seg=8), tube([(0, -.09, .01), (0, -.033, .13)], .007, 'steel', seg=6)]
    return P + [lathe([(0, .008), (.030, .008), (.034, .020), (.024, .030), (.020, .038), (.024, .046), (.036, .054), (.036, .066), (.022, .080), (0, .082)], 16, at=(0, 0, .20), mat='white'), cyl(.024, .012, at=(0, .055, .20), mat='rubber', seg=12)]
def bulb(): # festoon lamp: clip, black holder, round glass; hangs from y = 0
    return [cyl(.012, .030, at=(0, -.004, 0), mat='rubber', seg=8), lathe([(0, -.012), (.018, -.012), (.022, -.03), (.024, -.062), (0, -.062)], 12, mat='rubber'), lathe([(0, -.060), (.020, -.062), (.026, -.078), (.044, -.102), (.047, -.122), (.036, -.148), (.016, -.160), (0, -.162)], 14, mat='glow')]
M = dict(goose=(goose, .35), wlamp=(wlamp, .4), sdoor=(sdoor, .4), edoor=(edoor, .4), pilas=(pilas, .3), blade=(blade, .35), hook=(hook, .4), bulb=(bulb, .5))
VIEW = dict(goose=[((.95, -.12, .95), (0, .04, .28), 44)], wlamp=[((.5, .1, .85), (0, 0, .1), 46)], sdoor=[((1.0, 1.75, 2.9), (0, 1.35, 0), 56)], edoor=[((1.2, 1.75, 2.9), (0, 1.35, 0), 58)], pilas=[((.95, 3.5, 1.5), (0, 3.4, .08), 46), ((.7, 1.0, 1.7), (0, .8, 0), 56)], blade=[((1.6, -.1, 1.9), (0, -.42, .5), 46)], hook=[((.38, .16, .42), (0, 0, .1), 44)], bulb=[((.3, .0, .42), (0, -.08, 0), 36)])
GROUND = {'goose', 'wlamp', 'blade', 'hook', 'bulb'}
if LOOK: # hang the wall pieces a metre up so the floor does not hide them
    def up(f):
        def g():
            P = f()
            for o in P: o.data.transform(__import__('mathutils').Matrix.Translation((0, 1, 0)))
            return P
        return g
    for k in GROUND: M[k] = (up(M[k][0]), M[k][1]); VIEW[k] = [((a[0], a[1] + 1, a[2]), (b[0], b[1] + 1, b[2]), c) for a, b, c in VIEW[k]]
exec(open(sys.argv[sys.argv.index('--') + 1] + '/tail.py').read())
