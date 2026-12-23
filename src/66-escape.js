// ---------- the way out, filmed: you run for it, get on board, the police come too late, and the city falls behind ----------
const FILM = (() => {
  const WAIT = [1.6, .4, 1.4], END = 12.6, YELL = V(0, 0, 0), L = V(0, 0, 0), D = V(0, 0, 0), Q0 = new THREE.Quaternion(), YQ = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);
  const cops = [0, 1].map(() => { const c = movingCar('police', 0x0f1216, 'police'); c.visible = false; mover(c); return c; });
  // where the police come from and where they stop: x, z, x, z, start, time it takes
  const ROAD = [[[70, -115.5, 96, -114, 1.9, 2.5], [68, -104.5, 97.5, -104.8, 2.5, 2.5]], [[-141, -140.6, -106.2, -140.8, 3.4, 2.5], [-146, -144.8, -108.8, -144.6, 3.7, 2.8]], [[-36, 140.5, -4.8, 152.6, 1.9, 2.5], [40, 139.5, 5.6, 153.2, 2.4, 2.5]]];
  const at = (o, x, y, z) => o.localToWorld(D.set(x, y, z)), run = (a, b, k) => lerp(a, b, clamp(k, 0, 1)), hand = (T, a) => { cp.x += Math.sin(T * 1.7) * a + Math.sin(T * 3.1 + 1) * a * .4; cp.y += Math.sin(T * 2.3 + 2) * a * .7; };
  // cameras: from second a to b, where to stand (cp), what to look at (L), lens; the last number moves the subject right of the figures on the left
  const SHOT = [[
    [2.45, (k, u, R, T) => { const p = body(0, k); cp.set(p.x - 3.9 + u * .5, 1.0 + u * .12, p.z + 2.6 - u * .25); L.set(R.x * .45 + p.x * .55, 1.75, R.z * .45 + p.z * .55); hand(T, .035); return [50, 0]; }],
    [5.3, (k, u, R, T) => { cp.set(117.6 - u * .3, .75 + u * .05, -99.4); L.set(lerp(R.x, 105, .35), lerp(R.y + 1.5, 2.2, .3), lerp(R.z, -109, .3)); hand(T, .05 * Math.exp(-u * .5)); return [50 + u * 1.5, .16]; }],
    [9, (k, u, R, T) => { const a = 2.27 - .42 - u * .2, r = 13.5 - u * .75; cp.set(R.x + Math.sin(a) * r, R.y + .6 + u * .75, R.z + Math.cos(a) * r); L.set(R.x, R.y + 1.6, R.z); hand(T, .05); return [44, .24]; }],
    [99, (k, u, R, T) => { const a = 2.27 + .55 - u * .05, r = 20 + u * 3; cp.set(R.x + Math.sin(a) * r, R.y + 3.2 + u * 1.3, R.z + Math.cos(a) * r); L.set(R.x, R.y + .6, R.z); hand(T, .06); return [48, .46]; }]
  ], [
    [2.5, (k, u, R, T) => { const p = body(1, k); cp.set(p.x - 3.4 - u * .1, 1.15, p.z + 2.5 + u * .2); L.set(p.x * .5 - 49, 1.75, p.z * .5 + (R.z) * .5); hand(T, .035); return [52, 0]; }],
    [4.2, (k, u, R, T) => { cp.set(-102.3 - u * .1, .62, -134.2); L.set(-97.4, 1.9, R.z - 20.4); hand(T, .02 + .03 * u); return [50, .16]; }],
    [7.8, (k, u, R, T) => { cp.set(-113.5 + u * .25, 1.15 + u * .1, -152.4 + u * .2); L.set(-100.2, 2.1, lerp(-139.5, R.z, .18)); hand(T, .03); return [46, .17]; }],
    [10.4, (k, u, R, T) => { cp.set(R.x - 7.6 + u * .35, 2.5 + u * .12, R.z - 2.6 + u * 1.3); L.set(R.x - .6, 2.35, R.z); hand(T, .03); return [44, .24]; }],
    [99, (k, u, R, T) => { cp.set(R.x - 15 - u * 1.2, 13 + u * 2.2, R.z - 38 - u * 1.4); L.set(R.x, 2.0, R.z - 8); hand(T, .05); return [44, .40]; }]
  ], [
    [2.65, (k, u, R, T) => { cp.set(10.6 - u * .5, .75 - u * .12, 175.2 - u * .7); const p = body(2, k); L.set(lerp(p.x, R.x, .3), 1.05 - u * .3, lerp(p.z, R.z, .25)); hand(T, .04); return [lerp(27, 46, smooth(1.35, 2.3, k)), 0]; }],
    [5.5, (k, u, R, T) => { cp.set(13.4, -1.15, 190); L.set(lerp(R.x, 3, .3), .1, R.z); hand(T, .06); return [42 + u, .34]; }],
    [9, (k, u, R, T) => { at(boat, 7.6 - u * .5, 0, 5.2 - u * 1.9); cp.set(D.x, R.y + 2.5 + u * .12, D.z); L.set(R.x, R.y + 1.35, R.z); hand(T, .06); return [50, .30]; }],
    [99, (k, u, R, T) => { at(boat, 6 + u * .5, 0, 13 + u * 1.7); cp.set(D.x, 2.2 + u * 1.3, D.z); L.set(R.x, R.y + 1.5, R.z); hand(T, .05); return [48, .46]; }]
  ]];
  const O = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, gr: true, aim: false, carry: 6000, on: true };
  function body(i, k) { // where you are at second k
    const o = O, u = k - .25; o.vx = o.vz = 0; o.gr = true; o.on = true; o.pitch = 0; o.ride = null;
    if (i === 0) { const t = u / 1.95, q = clamp(t, 0, 1), s = 1 - q; o.x = 109 + run(-10.4, -1.05, q); o.z = -109 + run(6.6, 1.25, q); o.y = .2 + (q > .9 ? (q - .9) * 5 : 0); if (t < 1) { o.vx = 4.8; o.vz = -2.75; } o.yaw = Math.atan2(-9.35, 5.35); o.pitch = -.25; o.on = k < 2.45; }
    else if (i === 1) { const R = freight.position, q = clamp(u / 1.5, 0, 1), j = clamp((u - 1.5) / .5, 0, 1); if (j < 1) { o.x = run(-109.6, -100.1, q) + j * 2; o.z = lerp(-102.6, R.z, Math.max(q * .8, j)); o.y = .12 + (o.x > -105.2 && o.x < -104.4 ? .5 : 0) + .5 * Math.max(0, 1 - Math.abs(o.x + 104.8) / 1.2) * (o.x > -105.2 && o.x < -104.4 ? 0 : 1) + (j ? 1.37 * Math.sin(j * Math.PI / 2) + .25 * Math.sin(j * Math.PI) : 0); o.gr = !j; o.vx = 6.3; o.vz = -2.2; o.yaw = Math.atan2(-6.3, 2.2); } else { o.x = R.x - 1.02; o.z = R.z + .95; o.y = 1.49; o.yaw = 1.35; o.ride = 'door'; } }
    else { const q = clamp(u / 1.55, 0, 1), j = clamp((u - 1.55) / .55, 0, 1), y0 = 0; if (j < 1) { at(boat, -.3, .3, -1.6); const X = D.x, Y = D.y, Z = D.z; o.x = lerp(run(-1.6, 4.5, q), X, j); o.z = lerp(run(158.6, 166.4, q), Z, j); o.y = lerp(o.dock ??= floorAt(4, 165, 3), Y, j * j) + .75 * Math.sin(j * Math.PI) * (1 - j * .4); o.gr = !j; o.vx = 3.9; o.vz = 5; o.yaw = Math.atan2(-3.9, -5); } else { o.ride = 'helm'; at(boat, .32, .3, -1.35); o.x = D.x; o.y = D.y; o.z = D.z; o.yaw = boat.rotation.y + Math.PI; } }
    return o;
  }
  function actor(av, T, dt) { // your own character, drawn from outside
    const A = Away, k = T - A.t, o = body(A.i, k); if (!o.on) { av.g.visible = false; return; } const R = av.rig; av.g.visible = true; av.arm(null); av.sp.visible = false; av.step(o, dt, 2); av.sp.visible = false;
    if (o.ride === 'helm') { const w = Math.sin(T * 1.3) * 3; R.ik('L', v3(17, 104 + w, 38), v3(.5, -1, -.2), v3(-.1, .2, 1), v3(0, -1, .2)); R.ik('R', v3(-17, 104 - w, 38), v3(-.5, -1, -.2), v3(.1, .2, 1), v3(0, -1, .2)); R.curl.L = R.curl.R = [.8, 1.1, 1.1, 1.1, 1.1]; R.fingers(); R.put(); av.g.quaternion.copy(boat.quaternion); }
    else if (o.ride === 'door') { const s = smooth(6.2, 6.7, k) * (1 - smooth(8.9, 9.5, k)); R.ik('L', v3(47, 128, 2), v3(.5, -1, -.3), v3(.5, .85, .1), v3(1, -.2, .1)); if (s > .01) { const wv = Math.sin(T * 9) * 9 * s; R.ik('R', v3(-30 - wv, lerp(96, 176, s), lerp(12, 24, s)), v3(-.9, -.5, -.2), v3(-wv * .02, 1, .1), v3(0, .1, 1)); } R.curl.L = [.6, .8, .8, .8, .8]; R.curl.R = [.15, .1, .1, .12, .15]; R.fingers(); R.put(); }
    else if (o.gr) { const v = Math.hypot(o.vx, o.vz); A.st9 = (A.st9 || 0) + v * dt; if (A.st9 > 1.75) { A.st9 = 0; Snd.stepAt(A.i === 2 ? 'wood' : 'street', 1.1, [o.x, o.y, o.z]); } }
  }
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function police(i, k, T, dt) { cops.forEach((c, n) => { const [x0, z0, x1, z1, t0, d] = ROAD[i][n], u = clamp((k - t0) / d, 0, 1); c.visible = k > t0; if (!c.visible) return; const q = 1 - (1 - u) * (1 - u), x = lerp(x0, x1, q), z = lerp(z0, z1, q), sk = sstep(.62, 1, u) * (n ? -.5 : .42), y = c.fy ??= {}, f = y[i] ??= floorAt(x1, z1, 2), kf = Math.min(f, f * clamp((q - .35) * 8, 0, 1)); c.position.set(x, kf, z); c.rotation.set(u < 1 ? (u > .5 ? .025 : -.012) : 0, Math.atan2(x1 - x0, z1 - z0) + sk, 0); const v = 2 * Math.hypot(x1 - x0, z1 - z0) / d * (1 - u); for (const w of c.wheels) w.rotation.x += v * dt / c.wr; c.lod(Math.hypot(x - cam.position.x, z - cam.position.z));
    const s = Math.sin(c.rotation.y), e = Math.cos(c.rotation.y), b = (T * 7 + n * .5) % 2 < 1; for (const m of [-1, 1]) { const on = m > 0 === b; if (on) glow(x + e * m * .45, kf + 1.62, z - s * m * .45, m > 0 ? [1, .05, .03] : [.05, .16, 1], 3.2, 1.6); glow(x + s * (c.half - .05) + e * m * .66, kf + .68, z + e * (c.half - .05) - s * m * .66, [1, .94, .84], 1.6, 1.2); } if (u > .55 && u < 1 && Math.random() < dt * 40) puff(x - s * 1.4 + rnd(-.8, .8), kf + .1, z - e * 1.4 + rnd(-.8, .8), { vx: s * 1.5, vz: e * 1.5, vy: .4, l: 1.2, s0: .3, s1: 1.7, a: .3 }); }); }
  function dress(i, k, T, dt) { const R = ride(i).position; // smoke, sparks, dust, spray
    if (i === 0) { const h = R.y; if (h < 14 && Math.random() < dt * 70 * (1 - h / 14)) { const a = Math.random() * TAU, r = rnd(2.5, 6), s = 8 + k; puff(R.x + Math.sin(a) * r, .35, R.z + Math.cos(a) * r, { vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: .5, l: 1.5, s0: .4, s1: 3.4, a: .26 }); } const f = (T % 1.1) < .09; if (f) glow(R.x, R.y + 3.9, R.z, [1, .08, .04], 3, 2.2); at(heli, 0, .9, 3.4); glow(D.x, D.y, D.z, [1, .96, .88], .7, .8); }
    if (i === 1) { const z = R.z - 13.6, d = -106 - R.z; if (Math.random() < dt * 34) puff(R.x + rnd(-.2, .2), 4.9, z + rnd(-1, 1), { vy: 2.6, vx: rnd(-.3, .3), vz: -Math.min(5, d * .1), l: 2.6, s0: .4, s1: 3.2, a: .5, dk: 1 }); if (d > .3 && Math.random() < dt * 9) spark(R.x + (Math.random() < .5 ? -.76 : .76), .42, R.z - rnd(4, 20), 7, [1, .72, .3], 2.6, .34); }
  }
  let lastK = 0, seen = 0;
  const once = (A, n, k, t, f) => { if (k >= t && !A[n]) { A[n] = 1; f(); } };
  function step(T, dt) {
    const A = Away, i = A.i, k = T - A.t, R = ride(i).position; if (k > END) { quit(); return; } if (!A.on) { A.on = true; A.n = -1; seen = 0; document.body.classList.add('film'); }
    const S = SHOT[i]; let n = 0; while (k > S[n][0]) n++; if (n !== A.n) { A.n = n; firstExp = true; A.cut = k; if (n === 1) { show($('hud'), false); UI.away(A.amt, A.c, A.st); put1($('endN'), 'Click to skip'); } }
    const a = n ? S[n - 1][0] : 0, [fov, sh] = S[n][1](k, k - a, R, T); police(i, k, T, dt); dress(i, k, T, dt);
    cam.fov = fov; cam.position.copy(cp); const dx = L.x - cp.x, dz = L.z - cp.z; L.x += dz * sh; L.z -= dx * sh; cam.up.set(0, 1, 0); cam.lookAt(L); if (i === 0 && n < 2) cam.rotateZ(Math.sin(T * 31) * .0022 * Math.max(0, 1 - R.y / 20));
    $('fade').style.opacity = clamp((k - END + .75) / .7, 0, 1);
    if (i === 0) once(A, 'a', k, 2.3, () => Snd.shut([R.x, 1.4, R.z]));
    if (i === 1) { once(A, 'a', k, 1.75, () => Snd.mantle()); once(A, 'b', k, 2.7, () => Snd.thorn([R.x, 4, R.z - 20])); once(A, 'c', k, 6.1, () => Snd.thorn([R.x, 4, R.z - 20])); once(A, 'd', k, .9, () => Snd.shut([R.x, 1, R.z + 7])); }
    if (i === 2) { once(A, 'a', k, 1.8, () => Snd.dash()); once(A, 'b', k, 2.35, () => { const p = [R.x, -1, R.z]; Snd.landAt(p); Snd.splash(p); for (let q = 0; q < 14; q++) puff(R.x + (Math.random() < .5 ? -1.8 : 1.8), -2.2, R.z + rnd(-4, 3), { vy: rnd(.6, 1.6), vx: rnd(-1, 1), vz: rnd(-.6, .6), l: .9, s0: .15, s1: .9, a: .4 }); }); once(A, 'c', k, 5.2, () => Snd.splash([R.x + 2, -2, R.z + 3])); }
  }
  function stop() { document.body.classList.remove('film'); $('fade').style.opacity = 0; for (const c of cops) c.visible = false; }
  return { step, stop, actor, cops, wait: WAIT, END };
})();
