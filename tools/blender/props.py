import sys; sys.path.insert(0, sys.argv[sys.argv.index('--') + 1]); from kit import *
A = sys.argv[sys.argv.index('--') + 2:]; OUT = A[0]; WHICH = A[1].split(','); LOOK = 'look' in A; RX = (0, 0, math.pi / 2); RZ = (math.pi / 2, 0, 0); pi = math.pi
B = lambda sx, sy, sz, x, y, z, m, r=.01, rot=(0, 0, 0), seg=1: rbox(sx, sy, sz, r, at=(x, y, z), rot=rot, mat=m, seg=seg)
def container():
    L, W, H = 6.06, 2.44, 2.59; P = [wave(L - .3, .15, H - .11, .278, .036, 'x', s * (W / 2 - .02), s) for s in (1, -1)] + [wave(W - .3, .15, H - .11, .278, .036, 'z', -L / 2 + .03, -1)] + [wave(L - .16, -W / 2 + .06, W / 2 - .06, .22, .018, 'y', H - .03, 1)]
    for a in (1, -1):
        for b in (1, -1):
            P.append(B(.16, H - .2, .15, a * (L / 2 - .08), H / 2, b * (W / 2 - .075), 'paint'))
            for y in (.06, H - .06): P += [B(.18, .12, .165, a * (L / 2 - .09), y, b * (W / 2 - .082), 'gun', .008), B(.182, .05, .06, a * (L / 2 - .09), y, b * (W / 2 - .082), 'dark', 0), B(.08, .05, .168, a * (L / 2 - .09), y, b * (W / 2 - .082), 'dark', 0)]
        P += [B(L - .3, .07, .07, 0, H - .075, a * (W / 2 - .035), 'paint'), B(L - .3, .155, .05, 0, .078, a * (W / 2 - .025), 'paint'), B(.09, .10, W - .3, a * (L / 2 - .045), H - .07, 0, 'paint'), B(.09, .13, W - .3, a * (L / 2 - .045), .075, 0, 'paint')]
        for x in (-1.05, 1.05): P.append(B(.36, .11, .054, x, .08, a * (W / 2 - .025), 'dark', 0))
    X = L / 2 - .05
    for s in (1, -1): # doors: recessed panels, four lock rods with cams and handles, hinges, rubber seal
        P.append(B(.05, H - .30, W / 2 - .17, X, H / 2, s * (W / 4 - .075), 'paint', .006)); P.append(B(.056, H - .26, .012, X, H / 2, s * .004, 'rubber', 0))
        for k in range(4): P.append(B(.03, .40, W / 2 - .30, X + .018, .46 + k * .56, s * (W / 4 - .075), 'paint', .014))
        for z in (.26, .82):
            P.append(cyl(.017, H - .16, at=(X + .062, H / 2, s * z), mat='steel', seg=10)); [P.append(B(.05, .05, .07, X + .05, y, s * z, 'steel', .008)) for y in (.10, .55, 1.35, 1.95, H - .10)]; P.append(B(.018, .045, .40, X + .085, 1.12, s * (z + .15), 'steel', .006)); P.append(B(.04, .09, .05, X + .07, 1.12, s * (z + .33), 'gun', .008))
        for k in range(4): P.append(B(.06, .10, .05, X + .02, .42 + k * .58, s * (W / 2 - .15), 'gun', .01))
    P += [decal((X + .036, H - .42, .60), (0, 0, -.36), (0, .13, 0), 1), decal((X + .036, .95, -.55), (0, 0, -.20), (0, .15, 0), 2)]
    for s in (1, -1): P += [decal((s * 2.05, H - .40, s * (W / 2 - .013)), (s * .52, 0, 0), (0, .176, 0), 1)]
    return P
def bogie(z, axles=2, w=.95):
    P = []; A = [(-w, w), (-w * 1.35, 0, w * 1.35)][axles - 2]
    for a in A:
        P.append(cyl(.075, 1.9, at=(0, .44, z + a), rot=RX, mat='iron', seg=10))
        for s in (1, -1): P.append(lathe([(.10,-.06),(.12,-.055),(.40,-.03),(.455,-.045),(.475,-.05),(.475,-.028),(.445,-.018),(.44,.075),(.40,.075),(.385,.02),(.13,.035),(.10,.05)], 30, at=(s * .72, .44, z + a), rot=(0, 0, -s * pi / 2), mat='iron', closed=True)); P.append(B(.20, .26, .30, s * .99, .46, z + a, 'iron', .04)); P.append(cyl(.085, .06, at=(s * 1.10, .44, z + a), rot=RX, mat='gun', seg=14, bev=.008))
    e = A[-1]
    for s in (1, -1):
        Q = rpoly([(-e - .24, .52), (-e - .24, .64), (-.42, .82), (.42, .82), (e + .24, .64), (e + .24, .52), (.40, .30), (-.40, .30)], .05); P.append(prism([(z + a, b) for a, b in Q], 'x', s * .93, s * 1.03, 'iron')); P.append(prism([(z + a * .55, .30 + (b - .30) * .55 + .13) for a, b in Q], 'x', s * 1.02, s * 1.045, 'dark')) if axles == 2 else None
        for q in (-.13, 0, .13): P.append(tube([(s * 1.0 + math.cos(t * 5 * math.tau) * .05, .42 + t * .26, z + q + math.sin(t * 5 * math.tau) * .05) for t in np.linspace(0, 1, 40)], .012, 'rust', seg=4))
        for a in A: P.append(B(.05, .18, .07, s * .72, .46, z + a - .53, 'rust', .01))
    P.append(B(2.0, .22, .42, 0, .70, z, 'iron', .03)); return P
def coupler(z, s): return [B(.16, .18, .55, 0, .86, z - s * .1, 'iron', .03), B(.30, .26, .20, 0, .86, z + s * .22, 'iron', .06, seg=2), B(.10, .24, .16, .11, .86, z + s * .36, 'iron', .04)] + [tube([(q * .5, .80, z - s * .1), (q * .48, .52, z + s * .12), (q * .40, .50, z + s * .34)], .022, 'rubber', seg=6) for q in (1, -1)]
def flat():
    P = bogie(-4.4) + bogie(4.4) + coupler(6.3, 1) + coupler(-6.3, -1)
    P.append(B(2.62, .06, 12.4, 0, 1.02, 0, 'plank', .0))
    for s in (1, -1):
        Q = rpoly([(-6.2, .98), (6.2, .98), (6.2, .80), (3.2, .80), (2.4, .62), (-2.4, .62), (-3.2, .80), (-6.2, .80)], .03); P += [prism(Q, 'x', s * 1.26, s * 1.30, 'rust'), B(.12, .035, 12.4, s * 1.30, .985, 0, 'rust', .004), B(.10, .03, 5.0, s * 1.30, .625, 0, 'rust', .004)]
        for z in np.linspace(-5.7, 5.7, 13): P.append(B(.07, .16, .05, s * 1.33, .90, z, 'rust', .006))
        P += [B(.02, .14, .9, s * 1.335, .90, .2, 'gun', 0), decal((s * 1.347, .90, .2), (0, 0, -s * .44), (0, .065, 0), 3)]
        P.append(B(2.62, .22, .10, 0, .91, s * 6.2, 'rust', .01)); [P.append(B(.03, .36, .03, x, .72, s * 6.24, 'hazy', .006)) for x in (-1.15, -.8)]; [P.append(B(.38, .025, .03, -.975, y, s * 6.24, 'hazy', .006)) for y in (.58, .74, .88)]
    return P + [B(.35, .40, 9.4, 0, .80, 0, 'rust', .01), cyl(.20, 1.0, at=(.75, .68, 1.2), rot=RZ, mat='iron', seg=16, bev=.03)]
def boxcar():
    P = bogie(-4.2) + bogie(4.2) + coupler(6.05, 1) + coupler(-6.05, -1); H0, H1 = 1.16, 4.02; X = 1.36
    P += [B(2.66, .10, 11.9, 0, H0 - .02, 0, 'plank', 0), B(.4, .4, 11.6, 0, .88, 0, 'iron', .01), B(2.6, .26, .12, 0, 1.0, 5.94, 'iron', .01), B(2.6, .26, .12, 0, 1.0, -5.94, 'iron', .01)]
    def wall(s, a, b):
        o = [B(.03, H1 - H0, b - a, s * (X - .03), (H0 + H1) / 2, (a + b) / 2, 'paint', 0), B(.012, H1 - H0 - .1, b - a - .05, s * (X - .056), (H0 + H1) / 2, (a + b) / 2, 'plank', 0)]; n = max(2, int(round((b - a) / .74)))
        for k in range(n + 1): o.append(B(.075, H1 - H0, .075, s * (X + .012), (H0 + H1) / 2, a + .04 + k * (b - a - .08) / n, 'paint', .008))
        for k in range(5): o.append(B(.012, .012, b - a, s * (X - .012), H0 + .45 + k * .52, (a + b) / 2, 'paint', 0))
        return o
    P += wall(1, -5.92, -1.5) + wall(1, 1.5, 5.92) + wall(-1, -5.92, -1.5) + wall(-1, 1.5, 5.92)
    def door(s, z): o = [B(.05, H1 - H0 - .12, 3.05, s * (X + .085), (H0 + H1) / 2, z, 'paint', .008)]; o += [B(.03, .34, 2.75, s * (X + .108), H0 + .42 + k * .62, z, 'paint', .012) for k in range(4)]; o += [cyl(.022, H1 - H0 - .2, at=(s * (X + .14), (H0 + H1) / 2, z + q), mat='steel', seg=8) for q in (-1.2, 1.2)]; o += [B(.05, .06, .5, s * (X + .15), 2.2, z + 1.0, 'steel', .01)]; return o
    P += door(1, 0) + door(-1, 3.1)
    for s in (1, -1): P += [B(.10, .07, 8.6, s * (X + .07), H1 + .02, s * 0 + (1.0 if s < 0 else 0), 'iron', .01), B(.10, .05, 8.6, s * (X + .07), H0 - .02, (1.0 if s < 0 else 0), 'iron', .01), B(.10, .13, 11.9, s * (X - .02), H1 + .06, 0, 'paint', .015), B(.09, .15, 11.9, s * (X - .02), H0 - .03, 0, 'paint', .01)]
    for s in (1, -1):
        P += [B(2.66, H1 - H0, .03, 0, (H0 + H1) / 2, s * 5.93, 'paint', 0)] + [B(2.6, .07, .06, 0, H0 + .3 + k * .48, s * 5.96, 'paint', .012) for k in range(6)]
        for x0, sd in ((-1.12, s), (1.12, s)): P += [cyl(.014, 2.75, at=(x0 + q, 2.6, sd * 6.06), mat='iron', seg=6) for q in (-.19, .19)] + [cyl(.012, .38, at=(x0, 1.35 + k * .38, sd * 6.06), rot=RX, mat='iron', seg=6) for k in range(8)]
        P += [tube([(math.cos(t) * .24, 3.3 + math.sin(t) * .24, s * 6.10) for t in np.linspace(0, math.tau, 21)[:-1]], .016, 'gun', closed=True, up=(0, 0, 1))] + [B(.46, .018, .018, 0, 3.3, s * 6.10, 'gun', 0, (0, 0, t)) for t in (0, 1.05, 2.1)]
    R = [[(x, H1 + .10 + .20 * (1 - (x / 1.40) ** 2), z) for x in np.linspace(-1.40, 1.40, 13)] for z in (-5.98, 5.98)]; V = R[0] + R[1]; P.append(fix(obj('roof', V, [[i, i + 1, 14 + i, 13 + i] for i in range(12)], 'stain'))); m = P[-1].modifiers.new('s', 'SOLIDIFY'); m.thickness = .02; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(P[-1].evaluated_get(dg)); P[-1].modifiers.clear(); P[-1].data = me; P += [B(2.7, .12, .04, 0, H1 + .10, s * 5.93, 'paint', 0) for s in (1, -1)]
    P += [tube([(x, H1 + .115 + .20 * (1 - (x / 1.40) ** 2), z) for x in np.linspace(-1.40, 1.40, 11)], .022, 'stain', seg=5) for z in np.linspace(-5.9, 5.9, 17)] + [B(.55, .03, 11.6, 0, H1 + .39, 0, 'gun', 0)]
    for s in (1, -1): P += [decal((s * (X + .052), 3.25, -3.7), (0, 0, -s * 1.45), (0, .48, 0), 4), decal((s * (X + .052), 1.75, 3.9 if s > 0 else -3.9), (0, 0, -s * .75), (0, .25, 0), 3)]
    for x, z, w, h, d in ((.6, -3.6, 1.2, 1, 1.6), (.5, 3.8, 1.4, .8, 1.4), (.7, 4.4, .8, 1.5, .8), (.5, -4.8, 1.2, 1.4, .8)): P += [B(w, h, d, x, H0 + .03 + h / 2, z, 'plank', .01)] + [B(w + .03, .09, d + .03, x, H0 + .03 + y, z, 'slat', .006) for y in (.05, h / 2, h - .05)]
    P.append(B(.5, .05, .1, 0, H1 - .02, 0, 'glow', .01)); return P
def loco():
    P = bogie(-4.3, 3, .98) + bogie(4.3, 3, .98) + coupler(6.95, 1) + coupler(-6.95, -1); Y = 1.42
    P += [B(2.86, .16, 13.5, 0, Y - .08, 0, 'iron', .02), B(2.5, .22, 12.6, 0, Y - .26, 0, 'iron', .02)]
    q = rpoly([(-1.15, .42), (1.15, .42), (1.32, .60), (1.32, 1.12), (-1.32, 1.12), (-1.32, .60)], .08); P.append(prism(q, 'z', -1.75, 1.75, 'iron')); P += [B(.02, .16, .5, s * 1.33, .85, .9, 'hazy', .004) for s in (1, -1)]
    P += [rbox(1.86, 1.95, 7.4, .10, at=(0, Y + .975, -2.75), mat='paint', seg=3), rbox(1.90, .10, 7.44, .04, at=(0, Y + .30, -2.75), mat='yellow'), rbox(1.90, .16, 7.44, .04, at=(0, Y + 1.72, -2.75), mat='yellow')]
    for s in (1, -1): # hood doors, louvres, grab irons
        for k in range(11): z = -6.1 + k * .64; P += [B(.02, 1.22, .58, s * .935, Y + 1.0, z, 'paint', .006), B(.02, .05, .03, s * .950, Y + 1.0, z + .22, 'steel', .004)]
        for k in range(11):
            if k in (0, 1, 2, 7, 8): P += [B(.03, .028, .46, s * .948, Y + .62 + j * .075, -6.1 + k * .64, 'dark', 0, (0, 0, s * .5)) for j in range(9)]
        P += [B(.03, .44, 1.75, s * .95, Y + 1.42, -5.1, 'dark', .006)] + [B(.035, .42, .02, s * .965, Y + 1.42, -5.94 + j * .07, 'gun', 0) for j in range(25)]
    for z in (-5.6, -4.4): P += [lathe([(.52,0),(.56,.0),(.56,.12),(.50,.12),(.50,.04)], 28, at=(0, Y + 1.95, z), mat='gun'), cyl(.49, .02, at=(0, Y + 1.99, z), mat='dark', seg=24)] + [B(1.0, .012, .012, 0, Y + 2.07, z, 'gun', 0, (0, t, 0)) for t in np.linspace(0, pi, 9)[:-1]] + [B(.44, .015, .12, math.cos(t) * .24, Y + 2.03, z + math.sin(t) * .24, 'steel', 0, (.4, -t, 0)) for t in np.linspace(0, math.tau, 8)[:-1]]
    P += [rbox(.36, .26, .8, .05, at=(0, Y + 2.05, -1.9), mat='iron'), B(.22, .02, .6, 0, Y + 2.19, -1.9, 'dark', 0), rbox(.7, .22, .9, .05, at=(0, Y + 2.0, -3.2), mat='paint')]
    P += [tube([(x, Y + 2.42 + .02 * i, 1.35 + z) for x, z in ((0, 0), (0, .34))], .035, 'brass', seg=8) for i, x in enumerate((0,))] + [lathe([(.02,0),(.03,.2),(.07,.32),(.065,.32),(.02,.2)], 14, at=(x, Y + 2.62, 2.2), rot=(pi / 2, 0, 0), mat='brass') for x in (-.16, 0, .16)] + [B(.5, .05, .06, 0, Y + 2.58, 2.22, 'gun', .01)]
    # cab: hollow, glazed
    c = rbox(2.78, 2.42, 2.25, .10, at=(0, Y + 1.21, 2.15), mat='paint', seg=3); cut(c, rbox(2.60, 2.2, 2.08, .05, at=(0, Y + 1.21, 2.15), mat='cabin')); W = [('x', rpoly([(z0, Y + 1.28), (z1, Y + 1.28), (z1, Y + 2.02), (z0, Y + 2.02)], .06)) for z0, z1 in ((1.22, 2.08), (2.20, 3.06))]
    for ax, p in W: cut(c, prism(p, 'x', -2, 2, 'rubber'))
    F = [rpoly([(s * .50, Y + 1.32), (s * 1.24, Y + 1.32), (s * 1.24, Y + 2.02), (s * .50, Y + 2.02)], .06) for s in (1, -1)]; [cut(c, prism(p, 'z', .5, 4, 'rubber')) for p in F]; P.append(c)
    for s in (1, -1): P += [prism(grow(p, .02), 'x', s * 1.355, s * 1.362, 'glass') for _, p in W]; P += [B(.05, .05, 2.0, s * 1.42, Y + 2.10, 2.15, 'paint', .01), B(.16, .10, 1.0, s * 1.42, Y + 1.24, 2.6, 'rubber', .03), B(.03, .5, .03, s * 1.5, Y + 1.6, 3.2, 'gun', .008), B(.05, .30, .20, s * 1.56, Y + 1.75, 3.2, 'gun', .02)]
    for p in F: P += [prism(grow(p, .02), 'z', 3.235, 3.242, 'glass'), prism(grow(p, .02), 'z', 1.06, 1.067, 'glass')]
    P += [rbox(2.86, .10, 2.34, .045, at=(0, Y + 2.44, 2.15), mat='paint', seg=2), rbox(2.80, .10, 2.27, .03, at=(0, Y + .30, 2.15), mat='yellow')]
    P += [rbox(.5, .5, .5, .06, at=(-.7, Y + .55, 2.0), mat='leather', seg=2), rbox(.5, .7, .14, .05, at=(-.7, Y + 1.05, 1.75), mat='leather', seg=2), rbox(.5, 1.0, .7, .05, at=(-.5, Y + .6, 2.85), mat='gun')]
    P += [rbox(1.86, 1.40, 2.35, .16, at=(0, Y + .70, 4.40), mat='paint', seg=3), rbox(1.90, .10, 2.39, .04, at=(0, Y + .30, 4.40), mat='yellow'), B(.62, 1.05, .03, 0, Y + .62, 5.585, 'paint', .01), B(.03, .05, .04, .22, Y + .6, 5.61, 'steel', .008)]
    for s in (1, -1): P += [rbox(.42, .26, .20, .04, at=(s * .66, Y + 1.24, 5.52), mat='paint'), decal((s * .66, Y + 1.24, 5.625), (.19, 0, 0), (0, .10, 0), 5)]
    P += [rbox(.62, .30, .16, .05, at=(0, Y + 2.24, 3.30), mat='gun')] + [lathe([(.12,0),(.12,.05),(.10,.06),(.09,.02),(0,.0)], 20, at=(x, Y + 2.24, 3.36), rot=RZ, mat='silver') for x in (-.15, .15)] + [ball(.085, .085, .03, at=(x, Y + 2.24, 3.39), mat='glow', seg=14) for x in (-.15, .15)] + [ball(.07, .07, .03, at=(x, 1.10, 6.90), mat='glow', seg=12) for x in (-.95, .95)] + [lathe([(.09,0),(.09,.07),(.075,.07)], 16, at=(x, 1.10, 6.84), rot=RZ, mat='gun') for x in (-.95, .95)]
    # walkway rails, steps, plough
    for s in (1, -1):
        for y in (.55, 1.02): P.append(tube([(s * 1.38, Y + y, -6.5), (s * 1.38, Y + y, .95)], .018, 'yellow', seg=6)); P.append(tube([(s * 1.38, Y + y, 3.4), (s * 1.38, Y + y, 6.5)], .018, 'yellow', seg=6))
        for z in list(np.linspace(-6.5, .95, 7)) + [3.4, 4.45, 5.5, 6.5]: P.append(cyl(.018, 1.02, at=(s * 1.38, Y + .51, z), mat='yellow', seg=6))
        for e in (1, -1):
            for k in range(4): P.append(B(.42, .03, .26, s * 1.18, .38 + k * .30, e * 6.62, 'gun', .004))
            P += [B(.02, 1.2, .30, s * (1.40), .86, e * 6.62, 'iron', .004), B(.02, 1.2, .30, s * .96, .86, e * 6.62, 'iron', .004), tube([(s * .5, Y + 1.0, e * 6.72), (s * 1.36, Y + 1.0, e * 6.72)], .018, 'yellow', seg=6)] + [cyl(.018, 1.0, at=(s * x, Y + .5, e * 6.72), mat='yellow', seg=6) for x in (.5, 1.36)]
    q = [(-1.4, .22), (1.4, .22), (1.4, .82), (-1.4, .82)]; o = prism(q, 'z', 6.74, 6.80, 'iron'); P.append(o); P += [B(.17, .60, .012, x, .52, 6.806, 'hazy' if i % 2 else 'trim', 0, (0, 0, .5)) for i, x in enumerate(np.linspace(-1.2, 1.2, 9))]
    for s in (1, -1): P += [decal((s * .952 + s * .012, Y + 1.30, -1.4), (0, 0, -s * 1.05), (0, .22, 0), 4), decal((s * 1.402, Y + .78, 2.15), (0, 0, -s * .55), (0, .27, 0), 5)]
    return P
def beacon(): # extraction alarm post
    P = [B(.42, .03, .42, 0, .015, 0, 'gun', .005), cyl(.062, 3.62, at=(0, 1.82, 0), mat='gun', seg=16)] + [cyl(.016, .04, at=(a * .16, .045, b * .16), mat='steel', seg=6) for a in (1, -1) for b in (1, -1)] + [B(.012, .22, .16, a * .11, .13, 0, 'gun', 0) if i < 2 else B(.16, .22, .012, 0, .13, a * .11, 'gun', 0) for i, a in enumerate((1, -1, 1, -1))]
    P += [cyl(.0665, .16, at=(0, .55 + k * .32, 0), mat='hazy' if k % 2 == 0 else 'trim', seg=18) for k in range(5)] + [cyl(.0665, .16, at=(0, .71 + k * .32, 0), mat='trim' if k % 2 == 0 else 'hazy', seg=18) for k in range(5)]
    P += [rbox(.24, .34, .13, .015, at=(0, 2.35, .125), mat='grey', seg=2), B(.18, .27, .01, 0, 2.35, .193, 'grey', .004), B(.02, .05, .015, .075, 2.35, .20, 'steel', .004), decal((0, 2.41, .1995), (.07, 0, 0), (0, .055, 0), 6), ball(.014, .014, .01, at=(-.05, 2.25, .20), mat='sig', seg=8), tube([(.05, 2.18, .12), (.05, 1.9, .08), (.05, .2, .075)], .012, 'steel', seg=6), tube([(0, 2.52, .1), (.0, 2.8, .078), (0, 3.5, .078)], .012, 'steel', seg=6)]
    P += [lathe([(.03,0),(.035,.08),(.05,.16),(.085,.24),(.145,.30),(.155,.31),(.148,.312),(.08,.25),(.04,.16),(.02,.10)], 26, at=(-.05, 3.18, 0), rot=(0, 0, pi / 2), mat='red'), cyl(.055, .12, at=(-.02, 3.18, 0), rot=RX, mat='gun', seg=14, bev=.01), B(.05, .12, .04, 0, 3.10, 0, 'gun', .006)]
    P += [cyl(.13, .05, at=(0, 3.66, 0), mat='gun', seg=20, bev=.008), cyl(.17, .025, at=(0, 3.70, 0), mat='gun', seg=20)] + [tube([(math.cos(t) * .185, 3.71, math.sin(t) * .185), (math.cos(t) * .195, 3.86, math.sin(t) * .195), (math.cos(t) * .13, 4.02, math.sin(t) * .13), (0, 4.09, 0)], .007, 'steel', seg=5) for t in np.linspace(0, math.tau, 7)[:-1]] + [tube([(math.cos(t) * .195, 3.86, math.sin(t) * .195) for t in np.linspace(0, math.tau, 21)[:-1]], .006, 'steel', closed=True, seg=5)]; return P
def vault(): # round strong-room door set in a riveted steel slab; both faces the same
    P = [B(6.8, 5.3, .26, 0, 2.65, 0, 'gun', .02)]
    for s in (1, -1):
        Z = lambda z: s * z; rot = (s * pi / 2, 0, 0); P += [B(6.8, .34, .10, 0, y, Z(.16), 'steel', .02) for y in (.17, 5.13)] + [B(.34, 4.62, .10, x, 2.65, Z(.16), 'steel', .02) for x in (-3.23, 3.23)]
        P += [ball(.032, .032, .022, at=(x, y, Z(.212)), mat='silver', seg=8) for y in (.17, 5.13) for x in np.linspace(-3.2, 3.2, 21)] + [ball(.032, .032, .022, at=(x, y, Z(.212)), mat='silver', seg=8) for x in (-3.23, 3.23) for y in np.linspace(.5, 4.8, 14)]
        for x in (-2.72, 2.72): P += [B(.52, 4.3, .03, x, 2.65, Z(.145), 'gun', .01), B(.40, 4.1, .012, x, 2.65, Z(.165), 'steel', .004)]
        P.append(lathe([(2.36,0),(2.36,.10),(2.30,.13),(2.18,.13),(2.14,.09),(2.12,.0)], 72, at=(0, 2.65, Z(.12)), rot=rot, mat='silver')); P.append(lathe([(2.10,.0),(2.10,.17),(2.05,.20),(1.90,.20),(1.87,.17),(1.58,.17),(1.55,.20),(1.50,.215),(1.42,.215),(1.39,.18),(.62,.20),(.60,.25),(.50,.27),(.0,.27)], 72, at=(0, 2.65, Z(.12)), rot=rot, mat='steel')); P.append(lathe([(1.40,.182),(1.42,.222),(1.50,.222),(1.52,.20)], 72, at=(0, 2.65, Z(.122)), rot=rot, mat='brass'))
        for t in np.linspace(0, math.tau, 25)[:-1]: c, d = math.cos(t), math.sin(t); P.append(cyl(.052, .05, at=(c * 1.985, 2.65 + d * 1.985, Z(.335)), rot=RZ, mat='silver', seg=12, bev=.01))
        for t in np.linspace(0, math.tau, 13)[:-1]: # radial bolts
            c, d = math.cos(t), math.sin(t); P += [cyl(.055, .62, at=(c * 1.02, 2.65 + d * 1.02, Z(.345)), rot=(0, 0, t - pi / 2), mat='silver', seg=14, bev=.012), B(.15, .17, .09, c * 1.18, 2.65 + d * 1.18, Z(.325), 'gun', .015, (0, 0, t - pi / 2))]
        P += [lathe([(.40,.0),(.40,.05),(.34,.08),(.0,.08)], 40, at=(0, 2.65, Z(.38)), rot=rot, mat='gun'), cyl(.07, .26, at=(0, 2.65, Z(.52)), rot=RZ, mat='silver', seg=20), lathe([(.13,0),(.13,.06),(.10,.09),(0,.10)], 28, at=(0, 2.65, Z(.60)), rot=rot, mat='brass')]
        P.append(tube([(math.cos(t) * .50, 2.65 + math.sin(t) * .50, Z(.62)) for t in np.linspace(0, math.tau, 41)[:-1]], .030, 'silver', closed=True, seg=10, up=(0, 0, 1)))
        for t in np.linspace(0, math.tau, 6)[:-1]: c, d = math.cos(t + .3), math.sin(t + .3); P += [tube([(c * .08, 2.65 + d * .08, Z(.62)), (c * .50, 2.65 + d * .50, Z(.62)), (c * .60, 2.65 + d * .60, Z(.62))], [.024, .020, .018], 'silver', seg=8, up=(0, 0, 1)), ball(.032, .032, .032, at=(c * .63, 2.65 + d * .63, Z(.62)), mat='brass', seg=10)]
        for y in (1.35, 3.95): P += [B(1.05, .34, .16, s * 2.30, y, Z(.24), 'gun', .03), cyl(.12, .56, at=(s * 2.78, y, Z(.27)), mat='silver', seg=20, bev=.015)] + [ball(.03, .03, .02, at=(s * (2.0 + k * .2), y + q, Z(.325)), mat='silver', seg=8) for k in range(3) for q in (-.1, .1)]
        P += [lathe([(.17,0),(.17,.05),(.145,.06),(.14,.03),(0,.03)], 28, at=(-s * .95, 2.65 - 1.75 + 1.02, Z(.32)), rot=rot, mat='brass') if False else B(.5, .22, .02, 0, 4.98 - .22, Z(.17), 'brass', .006), decal((0, 4.76, Z(.1815)), (s * .24, 0, 0), (0, .10, 0), 7)]
    return P
def bench(): # park bench with cast-iron ends
    P = []
    for i, (z, y) in enumerate(((-.20, .455), (-.115, .465), (-.03, .465), (.055, .462), (.14, .45))): P.append(B(1.76, .028, .072, 0, y, z + .02, 'slat', .008))
    for k in range(5): P.append(B(1.76, .072, .026, 0, .56 + k * .085, -.245 - .018 * k, 'slat', .008, (-.20, 0, 0)))
    for x in (-.80, 0, .80):
        P += [tube([(x, 0, .22), (x, .14, .19), (x, .30, .20), (x, .44, .17)], .021, 'iron', flat=1.4, up=(1, 0, 0)), tube([(x, 0, -.30), (x, .18, -.24), (x, .42, -.22), (x, .70, -.28), (x, .98, -.35)], .021, 'iron', flat=1.4, up=(1, 0, 0)), tube([(x, .435, -.24), (x, .43, .19)], .019, 'iron', up=(1, 0, 0)), B(.09, .02, .12, x, .01, .22, 'iron', .006), B(.09, .02, .12, x, .01, -.30, 'iron', .006)]
        if x: P += [tube([(x, .72, -.27), (x, .70, -.08), (x, .685, .10), (x, .66, .20), (x, .60, .235), (x, .52, .215), (x, .44, .18)], .019, 'iron', flat=1.5, up=(1, 0, 0)), tube([(x + .0, .56 + math.sin(t) * .07, .02 + math.cos(t) * .07) for t in np.linspace(0, math.tau, 15)[:-1]], .010, 'iron', closed=True, seg=5, up=(1, 0, 0))]
    return P
def meter():
    P = [cyl(.034, 1.02, at=(0, .51, 0), mat='steel', seg=14), lathe([(.09,0),(.09,.02),(.05,.05),(.036,.09)], 18, mat='steel'), B(.10, .07, .09, 0, 1.03, 0, 'gun', .012)]; b = prism(rpoly([(-.085, 1.06), (.085, 1.06), (.105, 1.16), (.105, 1.28), (.075, 1.37), (-.075, 1.37), (-.105, 1.28), (-.105, 1.16)], .03), 'z', -.055, .055, 'gun'); P.append(b)
    P += [ball(.088, .088, .052, at=(0, 1.345, 0), mat='gun', seg=18), B(.13, .072, .014, 0, 1.30, .052, 'pane', .004), decal((0, 1.30, .0605), (.055, 0, 0), (0, .028, 0), 8), B(.012, .035, .012, .035, 1.19, .058, 'dark', .002), lathe([(.018,0),(.018,.012),(0,.014)], 12, at=(-.03, 1.19, .054), rot=RZ, mat='silver'), B(.055, .03, .02, -.03, 1.115, .055, 'steel', .006), decal((0, 1.24, .0565), (.05, 0, 0), (0, .016, 0), 9)]; return P
def newsbox():
    c = prism(rpoly([(-.21, .30), (.21, .30), (.21, .98), (.12, 1.06), (-.21, 1.06)], .02), 'x', -.25, .25, 'paint'); P = [c]
    cut(c, prism(rpoly([(-.18, .58), (.18, .58), (.18, .92), (-.18, .92)], .02), 'z', .17, .4, 'cabin')); P += [prism(rpoly([(-.19, .57), (.19, .57), (.19, .93), (-.19, .93)], .02), 'z', .204, .207, 'glass'), decal((0, .75, .176), (.165, 0, 0), (0, .155, 0), 10), B(.40, .028, .02, 0, .545, .218, 'silver', .006), B(.20, .025, .03, 0, .515, .225, 'silver', .008), B(.10, .13, .10, .17, 1.10, .06, 'gun', .014), B(.012, .03, .01, .17, 1.12, .113, 'silver', .002), decal((0, .43, .2115), (.19, 0, 0), (0, .06, 0), 11), B(.44, .06, .36, 0, .27, 0, 'gun', .01), B(.30, .02, .30, 0, .01, 0, 'gun', .004)] + [B(.05, .26, .05, a * .13, .14, b * .11, 'gun', .006) for a in (1, -1) for b in (1, -1)]; return P
def mailbox():
    Q = [(-.26, .16), (.26, .16), (.26, .98)] + [(math.cos(t) * .26, .98 + math.sin(t) * .26) for t in np.linspace(0, pi, 15)[1:-1]] + [(-.26, .98)]; P = [prism(Q, 'x', -.255, .255, 'navy'), B(.54, .05, .56, 0, .20, 0, 'navy', .01), B(.42, .16, .03, 0, 1.03, .245, 'navy', .012, (-.35, 0, 0)), B(.30, .022, .03, 0, 1.06, .275, 'silver', .008), B(.44, .50, .012, 0, .55, .262, 'navy', .008), decal((0, .72, .2695), (.17, 0, 0), (0, .10, 0), 12), decal((0, .45, .2695), (.12, 0, 0), (0, .08, 0), 9), cyl(.014, .02, at=(.17, .60, .27), rot=RZ, mat='brass', seg=12)] + [B(.05, .18, .05, a * .21, .09, b * .21, 'gun', .006) for a in (1, -1) for b in (1, -1)]
    for s in (1, -1): P.append(tube([(s * .258, y, z) for z, y in Q], .010, 'navy', closed=True, seg=5, up=(1, 0, 0)))
    return P
def safebody():
    c = rbox(1.0, 1.32, .84, .035, at=(0, .70, .02), mat='gun', seg=3); cut(c, rbox(.78, .98, .72, .02, at=(0, .66, .16), mat='cabin')); P = [c, B(.76, .02, .56, 0, .70, .04, 'steel', .004), B(1.04, .06, .88, 0, 1.33, .02, 'gun', .012), B(1.04, .08, .88, 0, .08, .02, 'gun', .012)] + [cyl(.05, .05, at=(a * .4, .02, .02 + b * .32), mat='iron', seg=12) for a in (1, -1) for b in (1, -1)]
    P += [tube([(s * .47, 1.27, .448), (s * .47, .14, .448)], .006, 'brass', seg=4) for s in (1, -1)] + [tube([(-.47, y, .448), (.47, y, .448)], .006, 'brass', seg=4) for y in (.14, 1.27)] + [cyl(.03, .16, at=(-.44, y, .47), mat='silver', seg=14, bev=.005) for y in (.36, 1.0)]; return P
def safedoor(): # pivot on the left edge
    P = [rbox(.86, 1.02, .09, .012, at=(.42, 0, 0), mat='gun', seg=2), rbox(.74, .90, .03, .008, at=(.42, 0, .052), mat='steel', seg=2), rbox(.66, .82, .02, .006, at=(.42, 0, .068), mat='gun', seg=2), rbox(.72, .88, .05, .01, at=(.42, 0, -.06), mat='steel', seg=1)] + [cyl(.022, .10, at=(.84, y, -.06), rot=RX, mat='silver', seg=12, bev=.004) for y in (-.3, -.1, .1, .3)]
    P += [lathe([(.085,0),(.085,.018),(.075,.024),(.05,.024),(.048,.05),(.038,.055),(0,.055)], 32, at=(.42, .22, .075), rot=RZ, mat='silver'), decal((.42, -.27, .0795), (.16, 0, 0), (0, .055, 0), 13)] + [B(.003, .012, .003, .42 + math.sin(t) * .066, .22 + math.cos(t) * .066, .1, 'dark', 0, (0, 0, -t)) for t in np.linspace(0, math.tau, 25)[:-1]] + [cyl(.045, .02, at=(.74, .30, .075), rot=RZ, mat='brass', seg=16, bev=.003), B(.006, .03, .006, .74, .30, .087, 'dark', 0)]; return P
def safewheel():
    P = [lathe([(.035,0),(.035,.05),(.028,.06),(0,.062)], 20, rot=RZ, mat='silver')]
    for t in np.linspace(0, math.tau, 6)[:-1]: c, d = math.cos(t), math.sin(t); P += [tube([(c * .02, d * .02, .035), (c * .115, d * .115, .035)], [.010, .008], 'silver', seg=8, up=(0, 0, 1)), ball(.016, .016, .016, at=(c * .12, d * .12, .035), mat='brass', seg=10)]
    return P
def crane(): # ship-to-shore gantry, origin between the legs at the quay edge
    P = []; H = 30
    for a in (-7, 7):
        for b in (-1.8, 1.8): P += [B(1.0, H + 2.2, 1.1, a, H / 2 - 1.6, b, 'paint', .06), B(1.7, .7, 1.6, a, -2.2, b, 'gun', .05)]; P += [cyl(.32, .3, at=(a + q, -2.65, b), rot=RZ, mat='iron', seg=16) for q in (-.5, .5)]
        for y in (4, 12, 20): P += [B(.6, .6, 2.6, a, y, 0, 'paint', .03)]
        for y0, y1, s in ((4, 12, 1), (12, 20, -1), (20, 28.5, 1)): P.append(tube([(a, y0, -1.7 * s), (a, y1, 1.7 * s)], .16, 'paint', seg=8))
    for b in (-1.8, 1.8): P += [B(15, 1.3, 1.0, 0, 12, b, 'paint', .05), B(15, 1.5, 1.1, 0, H - 1, b, 'paint', .05)]; P += [tube([(-6.6, 13, b), (0, H - 2, b)], .22, 'paint', seg=8), tube([(6.6, 13, b), (0, H - 2, b)], .22, 'paint', seg=8)]
    for x in (-1.7, 1.7): P += [B(.55, .28, 46, x, 30.9, 11, 'paint', .02), B(.55, .28, 46, x, 29.2, 11, 'paint', .02)] + [B(.12, 1.5, .12, x, 30.05, z, 'paint', 0) for z in np.arange(-11.8, 34.1, 2.3)] + [B(.10, 2.6, .10, x, 30.05, z + 1.15, 'paint', 0, (.99 if i % 2 else -.99, 0, 0)) for i, z in enumerate(np.arange(-11.8, 33, 2.3))]
    P += [B(3.4, .16, .2, 0, 30.9, z, 'paint', 0) for z in np.arange(-11.8, 34.1, 4.6)] + [B(.9, .06, 45, 2.5, 29.4, 11, 'gun', 0)] + [tube([(2.95, 30.4, -11), (2.95, 30.4, 33)], .035, 'yellow', seg=5)] + [cyl(.03, 1.0, at=(2.95, 29.9, z), mat='yellow', seg=5) for z in np.arange(-11, 33.1, 2.2)]
    for x in (-1.4, 1.4): P += [B(.8, 13, .8, x, 36.5, -.6, 'paint', .04)] + [tube([(x, 42.6, -.6), (x, 31, z)], .10, 'iron', seg=6) for z in (12, 31, -11)]
    P += [B(4, .7, 1, 0, 42.6, -.6, 'paint', .04), B(4.4, 3.0, 6.0, 0, 32.8, -8, 'ivory', .08), B(4.5, .3, 6.2, 0, 34.4, -8, 'paint', .05)] + [B(.03, .7, 1.0, s * 2.21, 33.2, -9.5 + k * 1.5, 'pane', 0) for s in (1, -1) for k in range(3)]
    P += [B(3.6, .8, 3.0, 0, 28.6, 13, 'gun', .05), B(2.2, 2.0, 2.2, 1.6, 27.0, 14.6, 'ivory', .08), B(2.24, 1.1, 1.8, 1.6, 27.2, 14.9, 'pane', .02), B(6.2, .5, 1.2, 0, 14.6, 13, 'yellow', .05)] + [tube([(a, 28.3, 13 + b), (a * 1.2, 14.9, 13 + b)], .035, 'iron', seg=5) for a in (-1.2, 1.2) for b in (-.5, .5)]
    for i in range(9): y = -1.5 + i * 3.2; s = 1 if i % 2 else -1; P += [B(1.0, .10, 3.4, 8.2, y + 1.6, 0, 'gun', 0, (s * .72, 0, 0)), B(1.0, .06, 1.0, 8.2, y + 3.2, s * -1.6 * 1, 'gun', 0)] + [tube([(8.7, y + .9 + (1 - s) * 1.45 * .55, -1.4), (8.7, y + .9 + (1 + s) * 1.45 * .55, 1.4)], .03, 'yellow', seg=5)]
    P += [decal((s * 0, 12, s * 2.312), (s * 3.2, 0, 0), (0, .50, 0), 14) for s in (1, -1)]; return P
def coach(): # stainless metro car
    L = 14.6; P = bogie(-5) + bogie(5); S = [(-1.42, .95), (1.42, .95), (1.45, 1.2), (1.45, 2.9), (1.36, 3.35), (1.05, 3.62), (.5, 3.74), (-.5, 3.74), (-1.05, 3.62), (-1.36, 3.35), (-1.45, 2.9), (-1.45, 1.2)]; c = prism(rpoly(S, .06), 'z', -L / 2, L / 2, 'stain')
    D = [-4.75, 0, 4.75]; win = [(-6.55, 1.1), (-3.0, 1.45), (-1.75 + .0, .0), (1.75, 0), (3.0, 1.45), (6.55, 1.1)]
    for s in (1, -1):
        for z in D: cut(c, B(.12, 2.12, 1.5, s * 1.45, 2.06, z, 'trim', 0))
    P.append(c)
    for s in (1, -1):
        for z in D: P += [B(.04, 2.06, .70, s * 1.415, 2.05, z + q, 'stain', .01) for q in (-.365, .365)] + [B(.05, .95, .46, s * 1.418, 2.45, z + q, 'pane', .02) for q in (-.365, .365)] + [B(.05, 2.06, .02, s * 1.42, 2.05, z, 'rubber', 0), B(.10, .05, 1.6, s * 1.45, .98, z, 'yellow', .01)]
        ed = [(-7.1, -5.6), (-3.9, -.85), (.85, 3.9), (5.6, 7.1)]
        for a, b in ed:
            for k in range(7): P.append(B(.022, .055, b - a, s * 1.455, 1.12 + k * .085, (a + b) / 2, 'stain', .010))
            n = 1 if b - a < 2 else 2
            for k in range(n): w = (b - a) / n; z = a + w * (k + .5); P += [B(.03, .98, w - .22, s * 1.452, 2.50, z, 'rubber', .05), B(.036, .90, w - .30, s * 1.454, 2.50, z, 'pane', .05)]
            P.append(B(.02, .13, b - a, s * 1.458, 1.83, (a + b) / 2, 'red', .004))
        P.append(B(.05, .05, L - .3, s * 1.40, 3.30, 0, 'stain', .01))
    for z in (-4.4, 0, 4.4): P += [rbox(1.9, .30, 2.6, .06, at=(0, 3.86, z), mat='grey', seg=2)] + [B(1.6, .02, .05, 0, 4.015, z - 1.0 + k * .2, 'dark', 0) for k in range(11)]
    for k in range(4): P.append(B(1.6 - k % 2 * .5, .34, 1.7, (k % 2 - .5) * .5, .74, -2.6 + k * 1.75, 'gun', .03))
    for s in (1, -1): P += [B(.80, 2.0, .05, 0, 2.05, s * (L / 2 + .015), 'stain', .02), B(.50, .85, .06, 0, 2.45, s * (L / 2 + .02), 'pane', .04)] + [B(.80, .85, .05, x, 2.50, s * (L / 2 + .012), 'pane', .06) for x in (-.93, .93)] + [B(1.1, .26, .05, 0, 3.32, s * (L / 2 + .01), 'dark', .02), decal((0, 3.32, s * (L / 2 + .037)), (s * .45, 0, 0), (0, .10, 0), 15)] + [lathe([(.11,0),(.11,.04),(.09,.04)], 16, at=(x, 1.35, s * (L / 2)), rot=(s * pi / 2, 0, 0), mat='gun') for x in (-.95, .95)] + coupler(s * (L / 2 + .05), s) + [tube([(q * .42, 1.2, s * (L / 2 + .04)), (q * .42, 1.2, s * (L / 2 + .20))], .02, 'gun', seg=5) for q in (1, -1)]
    return P
def helibody():
    S = [(-6.9, 2.16, .05, .06, 2), (-6.75, 2.16, .10, .13, 2), (-5.0, 2.06, .17, .19, 2), (-3.4, 1.98, .27, .30, 2.1), (-2.5, 1.90, .46, .50, 2.2), (-1.7, 1.72, .80, .82, 2.5), (-.6, 1.55, 1.04, 1.02, 2.8), (.6, 1.48, 1.10, 1.08, 2.9), (1.6, 1.42, 1.06, 1.02, 2.7), (2.4, 1.30, .90, .84, 2.5), (2.95, 1.17, .68, .60, 2.3), (3.3, 1.08, .40, .34, 2.1), (3.48, 1.04, .10, .08, 2)]
    hi = loft(smooth_sec(S, 220), 96); hi.name = 'hi'; T = tree(hi); bpy.data.objects.remove(hi); f = loft(smooth_sec(S, 62), 48); P = []
    ins = loft([(z, y, max(.02, w - .05), max(.02, h - .05), p) for z, y, w, h, p in smooth_sec(S, 80) if -1.45 < z < 3.36], 40); setmat(ins, lambda c, n: True, 'cabin'); cut(f, ins)
    front = rpoly([(-.92, 1.18), (-.97, 1.70), (-.76, 2.16), (-.05, 2.20), (-.05, 1.02), (-.55, .94)], .10); fl = [front, front * np.array([-1, 1])]
    side = [rpoly([(1.32, 1.36), (2.42, 1.22), (2.34, 1.62), (1.88, 2.06), (1.32, 2.16)], .08), rpoly([(.22, 1.40), (1.20, 1.38), (1.20, 2.16), (.22, 2.18)], .08), rpoly([(-.98, 1.44), (.08, 1.40), (.08, 2.18), (-.80, 2.12)], .10)]; chin = [rpoly([(2.35, .74), (2.95, .86), (2.80, 1.08), (2.30, 1.02)], .06)]
    for p in fl: cut(f, prism(p, 'z', 1.95, 5, 'rubber'))
    for p in side + chin: cut(f, prism(p, 'x', -2, 2, 'rubber'))
    gm = lambda c: (c.z > 1.8 and any(inside(grow(p, .035), c.x, c.y) for p in fl)) or (abs(c.x) > .3 and any(inside(grow(p, .035), c.z, c.y) for p in side + chin)); hg = loft(smooth_sec(S, 150), 84); P.append(patchOf(hg, gm, -.008, 'glass')); bpy.data.objects.remove(hg)
    for s in (1, -1): # doors, livery line, vents
        for q in ([(1.26, .68), (1.26, 2.26)], [(.15, .60), (.15, 2.28)], [(-1.08, .74), (-1.08, 2.2)], [(-1.08, .74), (.15, .60), (1.26, .68)], [(-1.08, 2.2), (.15, 2.28), (1.26, 2.26)]):
            r = ribbon(q, .009, 'x', T, s, .02); 
            if r: cut(f, r)
        P += [B(.03, .03, .15, s * (ray(T, 'x', (z, 1.24), s).x + .012), 1.24, z, 'chrome', .01) for z in (.98, -.12)]
    f['src'] = 0; P.append(f)
    P += [loft(smooth_sec([(-2.5, 2.42, .10, .10), (-1.8, 2.52, .36, .26), (-.8, 2.66, .52, .36), (.4, 2.70, .54, .36), (1.1, 2.62, .44, .24), (1.45, 2.54, .12, .08)], 26), 28)] + [B(.40, .16, .06, s * .24, 2.70, 1.16, 'dark', .03) for s in (1, -1)] + [B(.02, .16, .7, s * .545, 2.68, -.1, 'dark', .02) for s in (1, -1)] + [lathe([(.12,0),(.135,.45),(.125,.45),(.10,.05)], 20, at=(s * .30, 2.62, -1.75), rot=(-pi / 2 - .12, s * .15, 0), mat='gun') for s in (1, -1)]
    P += [cyl(.075, .62, at=(0, 3.2, -.05), mat='steel', seg=16), cyl(.17, .07, at=(0, 3.05, -.05), mat='gun', seg=20, bev=.01)] + [tube([(math.cos(t) * .15, 3.06, -.05 + math.sin(t) * .15), (math.cos(t) * .13, 3.42, -.05 + math.sin(t) * .13)], .010, 'steel', seg=5) for t in np.linspace(0, math.tau, 5)[:-1]]
    fin = prism(rpoly([(-6.95, 3.55), (-6.55, 3.55), (-5.9, 2.28), (-6.35, 1.95), (-6.55, 1.35), (-6.85, 1.35), (-6.95, 2.0)], .08), 'x', -.045, .045, 'burg'); P += [fin, rbox(2.2, .05, .46, .02, at=(0, 2.12, -5.1), mat='paint', seg=2)] + [prism(rpoly([(-5.42, 2.58), (-5.08, 2.58), (-4.86, 1.80), (-5.36, 1.80)], .05), 'x', s * 1.09, s * 1.125, 'burg') for s in (1, -1)] + [tube([(0, 1.38, -6.75), (0, 1.20, -6.55), (0, 1.55, -5.9)], .02, 'gun', seg=6)]
    for s in (1, -1):
        P += [tube([(s * 1.18, .08, -1.75), (s * 1.18, .05, -1.4), (s * 1.18, .05, 2.1), (s * 1.18, .10, 2.5), (s * 1.17, .26, 2.82), (s * 1.16, .42, 2.95)], .047, 'gun', seg=10)] + [tube([(s * 1.18, .06, z), (s * 1.05, .42, z), (s * .72, .66, z), (0, .70, z)], .040, 'gun', seg=8, flat=.7) for z in (-.85, 1.35)] + [rbox(.22, .03, 1.9, .012, at=(s * 1.24, .36, .3), mat='gun', seg=1), B(.06, .06, .11, s * 1.10, 1.30, -.85, 'gun', .02)]
    P += [ball(.035, .03, .05, at=(1.14, 1.30, -.85), mat='green', seg=8), ball(.035, .03, .05, at=(-1.14, 1.30, -.85), mat='sig', seg=8), ball(.04, .05, .04, at=(0, 3.60, -6.75), mat='sig', seg=8), lathe([(.12,0),(.12,.05),(.10,.05),(.08,.01),(0,0)], 18, at=(0, .585, 2.0), rot=(pi * .86, 0, 0), mat='silver'), ball(.075, .02, .075, at=(0, .565, 2.02), mat='glow', seg=12)]
    for x in (-.42, .42): P += [rbox(.5, .14, .5, .05, at=(x, .98, 1.55), mat='leather', seg=2), rbox(.5, .72, .13, .05, at=(x, 1.32, 1.27), rot=(-.15, 0, 0), mat='leather', seg=2), rbox(.26, .15, .09, .03, at=(x, 1.76, 1.19), mat='leather', seg=2), tube([(x, .72, 2.0), (x, .95, 2.05), (x, 1.12, 1.92)], .014, 'trim', seg=6)]
    P += [rbox(1.5, .14, .5, .05, at=(0, .98, -.35), mat='leather', seg=2), rbox(1.5, .74, .13, .05, at=(0, 1.32, -.62), rot=(-.15, 0, 0), mat='leather', seg=2), rbox(1.2, .5, .32, .08, at=(0, 1.02, 2.45), mat='trim', seg=2), rbox(.9, .18, .06, .02, at=(0, 1.30, 2.36), rot=(-.4, 0, 0), mat='pane', seg=1), B(1.9, .05, 3.6, 0, .66, .6, 'cabin', 0)]; P += [decal((s * (ray(T, 'x', (-3.6, 2.02), s).x + .006), 2.03, -3.7), (0, 0, -s * .62), (0, .12, 0), 5) for s in (1, -1)]
    P.append(T); return P
def rotor():
    P = [cyl(.17, .12, mat='gun', seg=20, bev=.015), cyl(.08, .12, at=(0, .11, 0), mat='steel', seg=14, bev=.01), cyl(.24, .025, at=(0, -.10, 0), mat='steel', seg=20)]
    for k in range(4):
        t = k * pi / 2; af = np.array([(-.17, -.004), (-.11, .012), (.03, .022), (.11, .020), (.155, .008), (.165, -.002), (.13, -.012), (0, -.012)]); V = []; X = [.62, .75, 1.0, 3, 4.9, 5.15, 5.30]; C = [.45, .9, 1, 1, 1, .95, .55]; TW = [.16, .15, .14, .10, .06, .055, .05]; DR = [0, 0, 0, -.02, -.07, -.08, -.09]
        for x, c, w, d in zip(X, C, TW, DR):
            for z, y in af: z, y = z * c, y * c; V.append((x, y * math.cos(w) + z * math.sin(w) + .03 + d, z * math.cos(w) - y * math.sin(w)))
        n = len(af); F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(X) - 1) for j in range(n)] + [list(range(n)), list(range(len(V) - 1, len(V) - 1 - n, -1))]; q = fix(obj('b', V, F, 'trim')); setmat(q, lambda c, nn: c.x > 4.9, 'yellow'); p = [q, B(.56, .07, .11, .40, .03, 0, 'steel', .012), B(.16, .12, .16, .60, .03, 0, 'gun', .02), tube([(.62, -.02, .12), (.40, -.10, .16), (.20, -.10, .10)], .012, 'steel', seg=5)]
        for o in p: o.rotation_euler = (0, t, 0)
        bpy.context.view_layer.update(); P += p
    return P
def tailrotor(): return [cyl(.09, .14, rot=RX, mat='gun', seg=16, bev=.01)] + [B(.022, .80, .13, 0, s * .47, 0, 'trim', .009, (0, s * .22, 0)) for s in (1, -1)] + [B(.024, .10, .13, 0, s * .82, 0, 'yellow', .009, (0, s * .22, 0)) for s in (1, -1)]
def boat():
    Z0, L = -5.2, 11.0; ts = np.r_[np.linspace(0, .8, 22), np.linspace(.82, 1, 14)]; V = []; F = []; wd = lambda t: 1.74 * max(0, 1 - max(0, (t - .28) / .72) ** 2.35) ** .8 + .012; dk = lambda t: 1.0 + t * t * .55; kl = lambda t: -.34 + .75 * max(0, (t - .72) / .28) ** 2.2
    prof = [(1, 1), (.995, .82), (.97, .60), (.90, .36), (.86, .33), (.50, .14), (.0, 0)]
    for t in ts:
        w, d, k = wd(t), dk(t), kl(t); z = Z0 + t * L + .55 * 0
        for a, b in prof: V.append((a * w, k + b * (d - k), z + (b - .5) * .9 * max(0, t - .7)))
    n = len(prof); m = len(V); V += [(-x, y, z) for x, y, z in V]
    for i in range(len(ts) - 1):
        for j in range(n - 1): a, b, c, d = i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j; F += [[a, b, c, d], [m + d, m + c, m + b, m + a]]
    rail = [(wd(t), dk(t), Z0 + t * L + .45 * max(0, t - .7)) for t in ts]; dv = len(V)
    for i, (x, y, z) in enumerate(rail): V += [(x, y, z), (x * .5, y + .05 * min(1, x), z), (0, y + .065 * min(1, x), z), (-x * .5, y + .05 * min(1, x), z), (-x, y, z)]
    dF = []
    for i in range(len(ts) - 1): dF += [[dv + 5 * i + j, dv + 5 * i + j + 1, dv + 5 * (i + 1) + j + 1, dv + 5 * (i + 1) + j] for j in range(4)]
    for i in (0, len(ts) - 1): q = [i * n + j for j in range(n)] + [m + i * n + j for j in range(n - 2, -1, -1)] + [dv + 5 * i + j for j in (3, 2, 1)]; F.append(q if i else q[::-1])
    o = obj('hull', V, F + dF, mats=[MI['burg']] * len(F) + [MI['deck']] * len(dF)); fix(o, .002); setmat(o, lambda c, nn: c.y < .10, 'ivory', 'burg'); cut(o, prism(rpoly([(-1.22, -3.75), (1.22, -3.75), (1.28, -.5), (1.10, .55), (-1.10, .55), (-1.28, -.5)], .22), 'y', .28, 3, 'ivory')); P = [o]
    for s in (1, -1): P += [tube([(s * (x + .005), y + .005, z) for x, y, z in rail], .036, 'chrome', seg=8), tube([(s * (wd(t) * .985 + .012), kl(t) + .78 * (dk(t) - kl(t)), Z0 + t * L + .3 * max(0, t - .7)) for t in ts[:-3]], .018, 'chrome', seg=6)]
    q = rpoly([(-1.22, -3.75), (1.22, -3.75), (1.28, -.5), (1.10, .55), (-1.10, .55), (-1.28, -.5)], .22); P.append(tube([(x, 1.075 + .02 * (z > 0), z) for x, z in dense(q, .2, True)], .045, 'ivory', closed=True, seg=8))
    P.append(B(2.3, .04, 4.0, 0, .31, -1.6, 'deck', 0))
    for z in (-2.95, -1.30): P += [rbox(2.1, .26, .72, .09, at=(0, .62, z), mat='ivory', seg=3), rbox(2.1, .62, .20, .09, at=(0, .98, z - .42), rot=(-.16, 0, 0), mat='ivory', seg=3), B(2.0, .28, .66, 0, .42, z, 'burg', .02)] + [B(.012, .50, .02, x, 1.0, z - .315, 'burg', 0, (-.16, 0, 0)) for x in (-.7, -.35, 0, .35, .7)]
    P += [rbox(2.05, .42, .22, .07, at=(0, .98, .36), mat='slat', seg=2)] + [lathe([(.055,0),(.055,.02),(.045,.022),(0,.018)], 16, at=(-.62 + k * .15, 1.02, .245), rot=(-pi / 2, 0, 0), mat='chrome') for k in range(6)] + [tube([(-.5 + math.cos(t) * .19, 1.08 + math.sin(t) * .17, .02 - math.sin(t) * .08) for t in np.linspace(0, math.tau, 25)[:-1]], .015, 'ivory', closed=True, up=(0, .4, 1)), tube([(-.5, 1.0, .30), (-.5, 1.08, .03)], .02, 'chrome')] + [tube([(-.5, 1.08, .03), (-.5 + math.cos(t) * .18, 1.08 + math.sin(t) * .16, .02 - math.sin(t) * .075)], .010, 'chrome', seg=5) for t in (.5, 2.6, -pi / 2)]
    ws = [[(x, 1.12 + (.46 if k else 0), .98 - .42 * (abs(x) / 1.2) ** 2.2 - (.30 if k else 0)) for x in np.linspace(-1.16, 1.16, 21)] for k in (0, 1)]; g = fix(obj('ws', ws[0] + ws[1], [[i, i + 1, 22 + i, 21 + i] for i in range(20)], 'glass')); P += [g, tube(ws[1], .014, 'chrome', seg=6), tube(ws[0], .016, 'chrome', seg=6), tube([ws[0][10], ws[1][10]], .012, 'chrome'), tube([ws[0][0], ws[1][0]], .014, 'chrome'), tube([ws[0][-1], ws[1][-1]], .014, 'chrome')]
    P += [rbox(1.75, .12, .95, .05, at=(0, 1.13, -4.40), mat='deck', seg=2)] + [rbox(.34, .13, .5, .05, at=(s * .5, 1.22, -4.4), mat='chrome', seg=2) for s in (1, -1)] + [B(.30, .012, .03, s * .5, 1.25 + j * .02 - .03, -4.145, 'dark', 0) for s in (1, -1) for j in range(4)] + [tube([(0, 1.1, -4.98), (0, 2.02, -5.02)], .02, 'chrome', seg=8), ball(.05, .06, .05, at=(0, 2.06, -5.02), mat='glow', seg=10), lathe([(.09,0),(.10,.12),(.06,.2),(0,.22)], 18, at=(0, 1.56, 4.62), rot=(pi / 2, 0, 0), mat='chrome'), ball(.05, .045, .08, at=(.10, 1.60, 4.55), mat='green', seg=8), ball(.05, .045, .08, at=(-.10, 1.60, 4.55), mat='sig', seg=8)] + [tube([(s * .55, 1.40, 3.2), (s * .55, 1.47, 3.3), (s * .55, 1.47, 3.6), (s * .55, 1.40, 3.7)], .016, 'chrome', seg=6) for s in (1, -1)]
    for s in (1, -1): P += [tube([(s * 1.55, 1.12, z - .12), (s * 1.55, 1.16, z - .07), (s * 1.55, 1.16, z + .07), (s * 1.55, 1.12, z + .12)], .015, 'chrome', seg=6) for z in (-4.6, -.2)] + [ball(.12, .30, .12, at=(s * 1.88, .62, z), mat='white', seg=14, e=.8) for z in (-3.6, -.6)] + [tube([(s * 1.88, .90, z), (s * 1.70, 1.10, z)], .012, 'white', seg=5) for z in (-3.6, -.6)]
    P += [decal((s * 0, .62, Z0 - .004), (-.62, 0, 0), (0, .15, 0), 16) for s in (1,)]; return P
def ship(): # feeder container ship, bow towards +z, waterline at y = 0
    P = []; Z0, Z1 = -47, 51; N = 60; V = []; F = []; pr = [(1.0, 1.0), (1.0, .86), (.995, .55), (.985, .30), (.93, .10), (.72, .0)]
    def wd(z, h): b = 7.5; t = max(0, (z - 22) / (Z1 - 22)); fl = (1 - t ** 2.1) ** .75 if t < 1 else 0; low = (1 - min(1, t * 1.22) ** 1.7) ** .9; a = max(0, (-38 - z) / 9); st = 1 - .10 * a * a; q = h ** 1.6; return b * ((fl * q + low * (1 - q))) * st + .04
    dk = lambda z: 5.2 + 2.6 * float(sm(30, 37, z)) + .8 * max(0, (z - 34) / 17) ** 2
    zs = np.r_[np.linspace(Z0, 20, 24), np.linspace(21.5, Z1, N - 24)]
    for z in zs:
        d = dk(z)
        for a, b in pr: V.append((wd(z, b) * a, -3 + b * (d + 3), z + (b - .4) * 3.6 * max(0, (z - 34) / 17) ** 2))
    n = len(pr); m = len(V); V += [(-x, y, z) for x, y, z in V]
    for i in range(N - 1):
        for j in range(n - 1): a, b, c, d = i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j; F += [[a, b, c, d], [m + d, m + c, m + b, m + a]]
        F += [[i * n, (i + 1) * n, m + (i + 1) * n, m + i * n], [i * n + n - 1, m + i * n + n - 1, m + (i + 1) * n + n - 1, (i + 1) * n + n - 1]]
    for i in (0, N - 1): q = [i * n + j for j in range(n)] + [m + i * n + j for j in range(n - 1, -1, -1)]; F.append(q if i else q[::-1])
    o = fix(obj('sh', V, F, 'paint'), .002); setmat(o, lambda c, nn: nn.y > .8, 'rust', 'paint'); P.append(o)
    for s in (1, -1): # bulwark rails, fenders, bollards, draught marks
        r = [(s * (wd(z, 1) - .12), dk(z), z + .6 * 3.6 * max(0, (z - 34) / 17) ** 2) for z in np.linspace(-46, 49, 58)]
        for h in (.5, 1.05): P.append(tube([(x, y + h, z) for x, y, z in r], .035, 'white', seg=4))
        P += [cyl(.03, 1.05, at=(x, y + .52, z), mat='white', seg=4) for x, y, z in r] + [tube([(s * (wd(z, .8) + .03), dk(z) - 1.3, z) for z in np.linspace(-46, 36, 40)], .14, 'iron', seg=6)] + [cyl(.16, .5, at=(s * 6.6, 5.4, z), mat='iron', seg=10) for z in (-45.2, -44.4, 31, 31.8)]
        P += [decal((s * (wd(-14, .62) + .02), 2.9, -12), (0, 0, -s * 13), (0, 1.35, 0), 17), decal((s * (wd(40, .9) + .25), 6.4, 38.5), (s * -1.4, 0, -s * 3.4), (0, .55, 0), 18)]
    for k in range(5): P += [B(14.6, .5, .5, 0, 6.2, -26.4 + k * 13.4, 'iron', .02), B(14.6, .16, .9, 0, 11.7, -26.4 + k * 13.4, 'iron', 0)] + [B(.35, 6.5, .5, x, 8.4, -26.4 + k * 13.4, 'iron', .02) for x in (-7.1, 0, 7.1)] + ([B(13.6, .9, 12.7, 0, 5.65, -26.4 + k * 13.4 + 6.7, 'rust', .05)] if k < 4 else [])
    for f in range(5): # accommodation block
        w = 14.2 - (f > 2) * 1.4; y = 5.2 + f * 2.75; P += [B(w, 2.62, 8.6, 0, y + 1.31, -36.6, 'ivory', .06), B(w + .9, .13, 9.8, 0, y + 2.70, -36.6, 'ivory', .02)]
        for s in (1, -1): P += [B(.62, .78, .06, -w / 2 + 1.1 + k * (w - 2.2) / 6, y + 1.55, -36.6 + s * 4.3, 'pane', .02) for k in range(7)] + [B(.06, .78, .62, s * w / 2, y + 1.55, -39.6 + k * 1.5, 'pane', .02) for k in range(5)] + [tube([(-w / 2 - .4, y + 2.76 + h, -36.6 + s * 4.85), (w / 2 + .4, y + 2.76 + h, -36.6 + s * 4.85)], .025, 'white', seg=4) for h in (.5, 1.0)] + [tube([(s * (w / 2 + .4), y + 2.76 + h, -41.4), (s * (w / 2 + .4), y + 2.76 + h, -31.8)], .025, 'white', seg=4) for h in (.5, 1.0)]
    y = 19; P += [B(17.4, .3, 4.4, 0, y, -34.6, 'ivory', .03), B(12.6, 2.7, 6.6, 0, y + 1.5, -35.6, 'ivory', .06), B(12.7, 1.05, 6.7, 0, y + 1.85, -35.6, 'pane', .02), B(13.4, .2, 7.4, 0, y + 2.95, -35.6, 'ivory', .03)] + [B(.12, 1.1, .12, x, y + 1.85, -32.24, 'ivory', 0) for x in np.linspace(-6.2, 6.2, 11)] + [cyl(.10, 5.5, at=(0, y + 5.7, -35.6), mat='white', seg=8), B(3.4, .16, .3, 0, y + 6.4, -35.4, 'white', .02), B(2.0, .12, .2, 0, y + 7.4, -35.4, 'white', .02), ball(.55, .55, .55, at=(2.0, y + 3.7, -36.6), mat='white', seg=14)]
    P += [rbox(3.6, 6.2, 3.8, .5, at=(0, 21.0, -42.6), mat='navy', seg=3), rbox(3.66, 1.3, 3.86, .4, at=(0, 22.0, -42.6), mat='white', seg=3)] + [cyl(.28, 1.2, at=(x, 24.5, -42.6), mat='iron', seg=10) for x in (-.8, 0, .8)] + [rbox(1.9, 1.5, 5.4, .5, at=(s * 7.1, 12.4, -37), mat='sig', seg=2) for s in (1, -1)] + [B(13.6, 1.2, 4.8, 0, 5.7, -44.2, 'iron', .05)]
    P += [cyl(.22, 9, at=(0, 12.2, 41), mat='white', seg=8), B(2.6, .12, .12, 0, 15.6, 41, 'white', 0)] + [rbox(1.4, 1.1, 1.8, .2, at=(s * 1.8, 8.6, 42.5), mat='iron', seg=2) for s in (1, -1)]; return P
M = dict(ship=(ship, .5), container=(container, .16), flat=(flat, .22), boxcar=(boxcar, .25), loco=(loco, .22), beacon=(beacon, .2), vault=(vault, .15), bench=(bench, .25), meter=(meter, .25), newsbox=(newsbox, .4), mailbox=(mailbox, .4), safebody=(safebody, .4), safedoor=(safedoor, .3), safewheel=(safewheel, .4), crane=(crane, .5), coach=(coach, .3), helibody=(helibody, .16), rotor=(rotor, .4), tailrotor=(tailrotor, .5), boat=(boat, .2)); GROUND = {'ship', 'safedoor', 'safewheel', 'rotor', 'tailrotor', 'vault', 'crane', 'boat'}
VIEW = dict(ship=[((60, 16, 80), (0, 6, 0), 44)], container=[((5.6, 2.2, 4.2), (0, 1.2, 0), 50)], flat=[((5, 2.4, 9), (0, .8, 2), 46)], boxcar=[((-6.5, 2.6, 9.5), (0, 2.2, 1), 50)], loco=[((6, 3.0, 11), (0, 2.1, 1), 50)], beacon=[((1.2, 3.6, 1.9), (0, 3.2, 0), 46)], vault=[((2.4, 2.4, 6.4), (0, 2.6, 0), 56)], bench=[((1.6, 1.2, 1.9), (0, .5, 0), 44)], meter=[((.25, 1.35, .6), (0, 1.2, 0), 40)], newsbox=[((.8, 1.3, 1.3), (0, .65, 0), 44)], mailbox=[((.8, 1.3, 1.4), (0, .65, 0), 46)], safebody=[((1.0, 1.4, 1.9), (0, .7, 0), 46)], safedoor=[((.8, .3, 1.3), (.42, 0, 0), 46)], safewheel=[((.2, .1, .4), (0, 0, 0), 46)], crane=[((36, 8, -40), (0, 16, 6), 56)], coach=[((7, 2.6, 11), (0, 2.1, 1), 50)], helibody=[((5.4, 2.4, 6.4), (0, 1.6, .4), 50), ((-6, 2.6, -7), (0, 1.8, -1.6), 50)], rotor=[((2.4, 1.2, 2.4), (.8, 0, 0), 60)], tailrotor=[((1.4, .5, 1.2), (0, 0, 0), 60)], boat=[((5, 3.4, 7), (0, .8, 0), 50), ((-3.6, 3, -6.5), (0, .9, -1.6), 50)])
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
