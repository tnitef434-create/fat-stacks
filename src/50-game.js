// ---------- shared state ----------
const G = { phase: 'menu', t: 0, round: 1, seed: 7, truckHp: 10, truckT: 0, drops: new Map(), dropId: 1, assign: {}, botsOn: save.bots };
slots.forEach((s, i) => { s.gen = 0; s.alive = s.tier < 3; s.resp = 0; s.got = -1; }); safes.forEach(s => { s.hp = 3; s.resp = 0; });
const players = new Map(), input = { x: 0, z: 0, jump: false, sprint: false, slide: false, fire: false };
let me = null; const gotDrops = new Set(), out = []; let seq = 1;
const isHost = () => Net.isHost;
function newPlayer(id, name, bot) {
  const P = { id, name, bot, slot: -1, hat: 0, skin: 0, p: V(0, .15, 0), v: V(0, 0, 0), yaw: 0, pitch: 0, vp: V(0, .15, 0), vyaw: 0, vpitch: 0, vspd: 0, snaps: [], flags: 0, carry: 0, bank: 0, hp: 100, up: [0, 0, 0, 0, 0, 0], stolen: 0, bigBank: 0, busts: 0, combo: 0, comboT: 0, gr: true, coyote: 0, jumps: 0, dead: 0, safeT: 0, dashT: 0, dashCd: 0, shotAt: -9, hurtAt: -9, dep: 0, launch: null, last: 0, slideT: 0, seen: now(), roundStart: 0 };
  players.set(id, P); return P;
}
function spawn(P) { const s = P.slot < 0 ? 0 : P.slot, a = s / 5 * 6.283 + .32, r = 17.5; let x = Math.sin(a) * r, z = Math.cos(a) * r; for (let k = 0; k < 20 && blockedAt(x, 1, z, .6); k++) { x += rnd(-1.5, 1.5); z += rnd(-1.5, 1.5); } P.p.set(x, .2, z); P.v.set(0, 0, 0); P.yaw = a; P.pitch = 0; P.dead = 0; P.hp = 100; P.safeT = now() + 2.5; P.launch = null; P.snaps.length = 0; P.path = null; P.goal = null; }
function resetFor(P) { Object.assign(P, { carry: 0, bank: 0, up: [0, 0, 0, 0, 0, 0], stolen: 0, bigBank: 0, busts: 0, combo: 0, dep: 0, incT: 0 }); spawn(P); if (P === me) { Goals.start(); G.rewarded = false; } }
const mine = P => P === me || (P.bot && isHost());
const ranked = () => [...players.values()].filter(P => P.slot >= 0).sort((a, b) => b.bank - a.bank || b.carry - a.carry || a.slot - b.slot);

// ---------- loot ----------
const lootType = i => { const s = slots[i], h = hash(G.seed, i, s.gen), o = TIERS[s.tier]; let t = h < o[0] ? 0 : h < o[1] ? 1 : h < o[2] ? 2 : 3; if (t < 2 && s.tier === 0 && rushAt(G.t)) t = 2; return t; };
const luck = P => (1 + P.up[4] * .12) * (P.bot ? .75 : 1); // bots earn a little less
const comboMul = P => 1 + Math.min(P.combo, 25) * .04;
function gain(P, v, type, x, y, z, plain) {
  P.combo = now() < P.comboT ? P.combo + 1 : 1; P.comboT = now() + 3.6; const amt = Math.round(plain ? v : v * luck(P) * comboMul(P) * nightMul(G.t)); P.carry += amt;
  if (P === me) { Snd.pickup(P.combo, type); UI.pop('+' + money(amt), type >= 2 && type < 4 ? '#ffd34d' : type === 3 ? '#9ff0ff' : '#d8ffe2'); flyers.push({ x, y, z, t: 0, type }); spark(x, y + .4, z, type >= 2 ? 10 : 4, GCOL[type], 3, .35); Goals.on(type === 3 ? 'gem' : 'grab', 1); Goals.on('combo', P.combo, true); }
}
function takeSlot(P, i) { const s = slots[i]; const ty = lootType(i); s.got = s.gen; gain(P, LOOT[ty].v, ty, s.x, s.y + .4, s.z); emit(P, ['c', i, s.gen]); }
function takeDrop(P, d) { gotDrops.add(d.id); gain(P, d.v, 4, d.x, d.y + .4, d.z, true); emit(P, ['cd', d.id]); }
const upgradeCost = (P, i) => P.up[i] < COST.length ? COST[P.up[i]] : Infinity;
function buy(P, i) { const c = upgradeCost(P, i); if (P.bank < c) return false; P.bank -= c; P.up[i]++; return true; }
const reachOf = P => 1.5 + P.up[2] * .8;
const speedOf = P => (7.6 + P.up[0] * .75) * (1 - .34 * Math.min(1, P.carry / (9000 * (1 + P.up[1] * 1.1))));
const bonusOf = c => { for (const [m, b] of BONUS) if (c >= m) return b; return 0; };
function pickupScan(P) {
  if (P.dead || G.phase !== 'play') return; const r = reachOf(P), r2 = r * r, x = P.p.x, y = P.p.y, z = P.p.z;
  for (let i = 0; i < slots.length; i++) { const s = slots[i]; if (!s.alive || s.got === s.gen) continue; const dx = s.x - x, dz = s.z - z; if (dx * dx + dz * dz < r2 && Math.abs(s.y + .3 - y - .6) < 1.5) takeSlot(P, i); }
  for (const d of G.drops.values()) { if (gotDrops.has(d.id) || now() - d.seen < .35) continue; const dx = d.x - x, dz = d.z - z; if (dx * dx + dz * dz < r2 && Math.abs(d.y - y) < 1.7) takeDrop(P, d); }
}
function floorAt(x, z, top) { let y = 0; for (const b of near(x, z)) if (b.on && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= top + .3 && b.y1 > y) y = b.y1; return y; }
function hostDrop(x, y, z, total, n, r0 = 1.4, r1 = 4) { // scatter money that anyone can grab
  if (total < 1) return; n = Math.max(1, Math.min(n, Math.ceil(total / 20))); for (let i = 0; i < n; i++) { let px = x, pz = z; for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, r = rnd(r0, r1), qx = clamp(x + Math.sin(a) * r, -77, 77), qz = clamp(z + Math.cos(a) * r, -77, 77); if (!blockedAt(qx, y + .7, qz, .3)) { px = qx; pz = qz; break; } } const id = G.dropId++; G.drops.set(id, { id, x: px, y: floorAt(px, pz, y + .3), z: pz, v: Math.round(total / n), born: now(), seen: now() }); }
  while (G.drops.size > 58) { const [a, b] = G.drops.values(); G.drops.delete(a.id); b.v += a.v; }
}

// ---------- events: each happens once everywhere ----------
function emit(P, ev) { const e = [seq++, P.id, ...ev]; out.push({ e, t: now() }); onEvent(P.id, ev, true); }
function onEvent(src, [k, ...a], local) {
  const S = players.get(src), T = a[0] !== undefined ? players.get(a[0]) : null, H = isHost();
  switch (k) {
    case 'c': { const s = slots[a[0]]; if (s && s.gen === a[1]) { s.got = s.gen; if (H && s.alive) { s.alive = false; s.resp = G.t + (s.tier === 3 ? 1e9 : rnd(9, 20) * [1, 1.5, 2.2][s.tier]); } } break; }
    case 'cd': gotDrops.add(a[0]); if (H) G.drops.delete(a[0]); break;
    case 'd': if (H) hostDrop(a[0] / 10, a[1] / 10, a[2] / 10, a[3], a[4]); bills(a[0] / 10, a[1] / 10 + 1.2, a[2] / 10, 6 + a[4] * 3, 5, 6); break;
    case 'sh': if (!local && S) { const o = V(S.vp.x, S.vp.y + 1.35, S.vp.z), e = V(a[0] / 10, a[1] / 10, a[2] / 10); tracer(o, e); spark(e.x, e.y, e.z, 4, [1, .7, .3], 3, .25); const d = o.distanceTo(cam.position); if (d < 50) Snd.shoot(.6 * (1 - d / 50)); S.shotAt = now(); } break;
    case 'h': if (T && mine(T)) hurt(T, a[1], src, a[2] / 100, a[3] / 100); if (T && T !== me) { spark(T.vp.x, T.vp.y + 1.2, T.vp.z, 9, [1, .5, .3], 5, .3); } break;
    case 'pp': if (T && mine(T) && !T.dead && now() > T.safeT && T.carry > 0) { const amt = Math.max(Math.min(T.carry, 60), Math.round(T.carry * .18)); T.carry -= amt; emit(T, ['gv', src, amt]); if (T === me) { Snd.hurt(); me.hurtAt = now(); UI.pop('-' + money(amt), '#ff8a7a'); } } break;
    case 'gv': if (T && mine(T)) { T.carry += a[1]; T.stolen += a[1]; if (T === me) { Snd.kill(); UI.pop('Pickpocketed ' + money(a[1]), '#ffd34d'); Goals.on('steal', 1); } } if (T && S) UI.feed([T, 'picked', S, 'for ' + money(a[1])]); if (S) bills(S.vp.x, S.vp.y + 1.2, S.vp.z, 6, 3, 4); break;
    case 'bs': if (T && S) { UI.feed([T, 'busted', S, 'for ' + money(a[1])]); if (mine(T)) { T.busts++; T.stolen += a[1]; } if (T === me) { Snd.kill(); UI.cross('kill'); Goals.on('bust', 1); } } break;
    case 'bk': if (S && a[0] >= 5000) UI.feed([S, 'banked ' + money(a[0])]); break;
    case 'jp': if (S) UI.feed([S, 'hit the slots for ' + money(a[0])]); break;
    case 'sf': { const s = safes[a[0]], v = safeV[a[0]]; if (!s) break; if (v) { v.sh = 1; spark(s.x, s.y + .7, s.z, 6, [1, .8, .4], 4, .3); } if (H && s.hp > 0) { s.hp -= a[1]; if (s.hp <= 0) { s.resp = G.t + 38; hostDrop(s.x, s.y, s.z, Math.round(rnd(9, 20)) * 100 * nightMul(G.t), 7, 1.3, 3.2); } } break; }
    case 'tk': if (H && G.truckHp > 0) { G.truckHp -= a[0]; if (G.truckHp <= 0) { G.truckHp = 0; G.truckT = G.t + 34; const t = truckAt(G.t); hostDrop(t.x, .1, t.z, 5200 * nightMul(G.t), 13, 1.5, 6.5); } else if (Math.random() < .8) { const t = truckAt(G.t); hostDrop(t.x, .1, t.z, 160 * nightMul(G.t), 1, 2, 4); } } break;
    case 'ch': if (S) UI.feed([S, String(a[0]).slice(0, 80)], 9); break;
  }
}
function hurt(P, dmg, from, dx, dz) {
  if (P.dead || now() < P.safeT || G.phase !== 'play') return; P.hp -= dmg; P.hurtAt = now(); P.v.x += dx * 5; P.v.z += dz * 5; if (P.gr) P.v.y = 3.2; P.lastBy = from; P.dep = 0;
  const F = players.get(from); if (P.bot && F) P.grudge = from; const boss = P.leader ? .12 : 0; let loss = Math.round(P.carry * (P.hp <= 0 ? .6 : .12 + boss));
  if (P === me) { Snd.hurt(); shake = Math.min(1, shake + .5); if (loss) UI.pop('-' + money(loss), '#ff8a7a'); }
  if (loss > 0) { P.carry -= loss; emit(P, ['d', Math.round(P.p.x * 10), Math.round(P.p.y * 10), Math.round(P.p.z * 10), loss, P.hp <= 0 ? 8 : 3]); }
  if (P.hp <= 0) { P.dead = now() + 2.6; P.combo = 0; emit(P, ['bs', from, loss]); if (P === me) { Snd.boom(); UI.deadBy(F?.name, loss); } }
}

// ---------- movement, shared by you and the bots ----------
const grid = new Map(), CELL = 8; cols.forEach(b => { if (b.x1 - b.x0 > 150) { (grid.big ||= []).push(b); return; } for (let x = Math.floor((b.x0 - .6) / CELL); x <= Math.floor((b.x1 + .6) / CELL); x++) for (let z = Math.floor((b.z0 - .6) / CELL); z <= Math.floor((b.z1 + .6) / CELL); z++) { const k = x * 1000 + z; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); } });
for (const l of grid.values()) l.push(...grid.big);
const near = (x, z) => grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || grid.big;
const RAD = .38, TALL = 1.75, GRAV = 25;
function collide(P, ax, step) {
  const p = P.p; for (const b of near(p.x, p.z)) { if (!b.on || p.x + RAD <= b.x0 || p.x - RAD >= b.x1 || p.z + RAD <= b.z0 || p.z - RAD >= b.z1 || p.y + TALL <= b.y0 || p.y >= b.y1 - .001) continue;
    if (b.y1 - p.y <= step) { p.y = b.y1; if (P.v.y < 0) P.v.y = 0; P.gr = true; continue; }
    if (ax === 'x') { p.x = p.x > (b.x0 + b.x1) / 2 ? b.x1 + RAD : b.x0 - RAD; P.v.x = 0; } else { p.z = p.z > (b.z0 + b.z1) / 2 ? b.z1 + RAD : b.z0 - RAD; P.v.z = 0; } P.bump = now(); }
}
function move(P, I, dt) {
  if (P.dead) { I = { x: 0, z: 0 }; }
  const n = Math.max(1, Math.ceil(dt / .012)); dt /= n; for (let q = 0; q < n; q++) {
    const T = now(), dash = P.dashT > T, sl = I.slide && P.gr && Math.hypot(P.v.x, P.v.z) > 5 && T < P.slideT; let sp = speedOf(P) * (I.sprint ? 1.28 : 1), ac = P.gr ? 62 : 24; const l = Math.hypot(I.x, I.z) || 1, wx = I.x / l, wz = I.z / l, any = I.x || I.z;
    if (P.launch) { const L = P.launch; if (T > L.end || (P.gr && T > L.t0 + .25)) P.launch = null; else { P.v.x = L.vx; P.v.z = L.vz; } }
    else if (!dash) { if (sl) { P.v.x *= 1 - .75 * dt; P.v.z *= 1 - .75 * dt; } else { const tx = any ? wx * sp : 0, tz = any ? wz * sp : 0; if (!P.gr && !any) ac = 5; const dx = tx - P.v.x, dz = tz - P.v.z, d = Math.hypot(dx, dz), m = Math.min(d, ac * dt); if (d > 0) { P.v.x += dx / d * m; P.v.z += dz / d * m; } } }
    P.v.y -= (dash ? 6 : GRAV) * dt; P.coyote = P.gr ? .11 : P.coyote - dt; if (P.gr) P.jumps = 0;
    if (I.jump && !P.dead) { if (P.coyote > 0) { P.v.y = 9.2; P.coyote = 0; P.gr = false; I.jump = false; P.jumps = 1; if (P === me) Snd.jump(); } else if (P.jumps < 2) { P.v.y = 8.8; P.jumps = 2; I.jump = false; P.launch = null; if (any) { const s = Math.max(sp, Math.hypot(P.v.x, P.v.z) * .9); P.v.x = wx * s; P.v.z = wz * s; } if (P === me) { Snd.jump(); spark(P.p.x, P.p.y, P.p.z, 6, [.6, .8, 1], 2.5, .3); } } }
    const fall = P.v.y, wasG = P.gr; P.gr = false; const st = P.launch ? .1 : .55; P.p.x += P.v.x * dt; collide(P, 'x', wasG || P.v.y <= 0 ? st : .3); P.p.z += P.v.z * dt; collide(P, 'z', wasG || P.v.y <= 0 ? st : .3);
    P.p.y += P.v.y * dt; for (const b of near(P.p.x, P.p.z)) { if (!b.on || P.p.x + RAD <= b.x0 || P.p.x - RAD >= b.x1 || P.p.z + RAD <= b.z0 || P.p.z - RAD >= b.z1) continue; if (P.v.y <= 0 && P.p.y <= b.y1 && P.p.y > b.y1 - .6) { P.p.y = b.y1; P.gr = true; P.v.y = 0; } else if (P.v.y > 0 && P.p.y + TALL > b.y0 && P.p.y < b.y0) { P.p.y = b.y0 - TALL; P.v.y = 0; } }
    if (wasG && !P.gr && P.v.y <= 0 && !dash) { let y = -9; for (const b of near(P.p.x, P.p.z)) if (b.on && P.p.x + RAD > b.x0 && P.p.x - RAD < b.x1 && P.p.z + RAD > b.z0 && P.p.z - RAD < b.z1 && b.y1 <= P.p.y + .01 && b.y1 > y) y = b.y1; if (P.p.y - y < .35) { P.p.y = y; P.gr = true; P.v.y = 0; } }
    if (P.gr && !wasG && P === me && fall < -7) { Snd.land(); land = Math.min(1, -fall / 24); }
    if (P.p.y < -3) spawn(P);
  }
  P.p.x = clamp(P.p.x, -78.4, 78.4); P.p.z = clamp(P.p.z, -78.4, 78.4);
  for (let i = 0; i < pads.length; i++) { const d = pads[i]; if (P.gr && Math.abs(P.p.x - d.x) < 1.1 && Math.abs(P.p.z - d.z) < 1.1 && Math.abs(P.p.y - d.y) < .5 && !P.dead && !(P.bot && !P.wantPad)) { const h = d.ty - d.y + 2.1, vy = Math.sqrt(2 * GRAV * h), T = vy / GRAV + Math.sqrt(2 * 2.1 / GRAV), up = Math.sqrt(2 * GRAV * h) / GRAV * .62; P.v.y = vy; P.gr = false; P.jumps = 1; P.launch = { vx: (d.tx - P.p.x) / T, vz: (d.tz - P.p.z) / T, t0: now(), end: now() + T, up }; P.dashT = 0; padV[i].pop = 1; if (P === me) Snd.pad(); } }
  // the truck does not brake
  if (G.truckHp > 0 && G.phase === 'play' && !P.dead) { const t = truckAt(G.t), rx = P.p.x - t.x, rz = P.p.z - t.z, f = rx * t.dx + rz * t.dz, s = rx * t.dz - rz * t.dx; if (Math.abs(f) < 3.6 && Math.abs(s) < 1.7 && P.p.y < 2.8) { P.v.x = t.dx * 13 + Math.sign(s) * t.dz * 7; P.v.z = t.dz * 13 - Math.sign(s) * t.dx * 7; P.v.y = 9; P.gr = false; P.p.y += .1; P.launch = { vx: P.v.x, vz: P.v.z, t0: now(), end: now() + .5 }; if (P === me) { Snd.boom(); shake = 1; } } }
}
function dash(P, dx, dz) { if (P.dashCd > now() || P.dead) return false; const l = Math.hypot(dx, dz) || 1; P.dashT = now() + .2; P.dashCd = now() + 2.4; P.launch = null; P.v.set(dx / l * 25, Math.max(P.v.y, 1.6), dz / l * 25); P.picked = new Set(); if (P === me) { Snd.dash(); fovKick = 1; } return true; }
function dashPick(P) { if (P.dashT < now() || !P.picked) return; for (const O of players.values()) if (O !== P && O.slot >= 0 && !O.dead && !P.picked.has(O.id)) { const q = O === me || O.bot && isHost() ? O.p : O.vp; if (Math.hypot(q.x - P.p.x, q.z - P.p.z) < 1.7 && Math.abs(q.y - P.p.y) < 1.7) { P.picked.add(O.id); if (O.carry > 0) emit(P, ['pp', O.id]); } } }

// ---------- shooting ----------
function rayBox(o, d, b) { let a = 0, z = 1e9; for (const [k, l, h] of [['x', b.x0, b.x1], ['y', b.y0, b.y1], ['z', b.z0, b.z1]]) { const i = 1 / (d[k] || 1e-9); let t0 = (l - o[k]) * i, t1 = (h - o[k]) * i; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); z = Math.min(z, t1); if (a > z) return 1e9; } return a; }
const wallDist = (o, d, max) => { let t = max; for (const b of cols) if (b.on && !b.wall) { const k = rayBox(o, d, b); if (k < t) t = k; } return t; };
const rate = P => .36 - P.up[3] * .045, power = P => 26 + P.up[3] * 6;
function shoot(P, o, d) {
  P.shotAt = now(); let t = wallDist(o, d, 90), hit = null, si = -1;
  safes.forEach((s, i) => { if (s.hp > 0) { const k = rayBox(o, d, { x0: s.x - .62, x1: s.x + .62, y0: s.y, y1: s.y + 1.35, z0: s.z - .62, z1: s.z + .62 }); if (k <= t + .15) { t = Math.min(t, k); si = i; } } });
  let tk = false; if (G.truckHp > 0) { const q = truckAt(G.t), al = Math.abs(q.dx) > .7, k = rayBox(o, d, { x0: q.x - (al ? 3.2 : 1.35), x1: q.x + (al ? 3.2 : 1.35), y0: .2, y1: 3, z0: q.z - (al ? 1.35 : 3.2), z1: q.z + (al ? 1.35 : 3.2) }); if (k < t) { t = k; tk = true; si = -1; } }
  for (const O of players.values()) { if (O === P || O.slot < 0 || O.dead) continue; const q = mine(O) ? O.p : O.vp, k = rayBox(o, d, { x0: q.x - .5, x1: q.x + .5, y0: q.y - .05, y1: q.y + 2, z0: q.z - .5, z1: q.z + .5 }); if (k < t) { t = k; hit = O; tk = false; si = -1; } }
  const e = o.clone().addScaledVector(d, t); emit(P, ['sh', Math.round(e.x * 10), Math.round(e.y * 10), Math.round(e.z * 10)]);
  if (hit) emit(P, ['h', hit.id, power(P), Math.round(d.x * 100), Math.round(d.z * 100)]); else if (tk) emit(P, ['tk', 1 + P.up[3] * .4]); else if (si >= 0) emit(P, ['sf', si, 1 + P.up[3] * .4]);
  return { e, hit, tk, si };
}

// ---------- banking, health, income: run by each player's owner ----------
function upkeep(P, dt) {
  const T = now(); if (P.dead) { if (T > P.dead) { spawn(P); if (P === me) UI.dead(false); } return; } if (G.phase !== 'play') return;
  if (T - P.hurtAt > 4 && P.hp < 100) P.hp = Math.min(100, P.hp + 28 * dt); if (P.combo && T > P.comboT) P.combo = 0;
  if (P.up[5]) { P.incT = (P.incT || 0) + dt; if (P.incT > 1) { P.incT -= 1; P.bank += INCOME[P.up[5]]; } }
  const bi = banks.findIndex(b => Math.hypot(b.x - P.p.x, b.z - P.p.z) < 3.5); if (bi >= 0 && P.carry > 0 && P.p.y < 2.5) {
    P.dep += dt / 1.15; if (P === me && (P.depT = (P.depT || 0) + dt) > .055) { P.depT = 0; Snd.bankTick(P.dep); bills(banks[bi].x, 2, banks[bi].z, 1, 2, 4); }
    if (P.dep >= 1) { const c = P.carry, hot = bi === hotBank(G.t) ? .5 : 0, amt = Math.round(c * (1 + bonusOf(c) + hot)); P.carry = 0; P.dep = 0; P.combo = 0; P.bank += amt; P.bigBank = Math.max(P.bigBank, amt); emit(P, ['bk', amt]); if (P === me) { Snd.bank(amt >= 4000); UI.pop('+' + money(amt) + ' banked', '#5fe3a1'); UI.bump(); bills(banks[bi].x, 2.5, banks[bi].z, Math.min(70, 12 + amt / 200 | 0), 7, 8); Goals.on('bank', amt, true); if (hot) Goals.on('hot', 1); shake = Math.max(shake, .25); } }
  } else P.dep = Math.max(0, P.dep - dt * 2);
  if (!vaultOpenAt(G.t) && Math.abs(P.p.x) < 5.9 && Math.abs(P.p.z) < 5.9 && P.p.y < 5) { const k = Math.abs(P.p.x) > Math.abs(P.p.z); P.p.set(k ? Math.sign(P.p.x) * 9 : clamp(P.p.x, -2, 2), .3, k ? clamp(P.p.z, -2, 2) : (Math.sign(P.p.z) || 1) * 9); P.v.set(0, 6, 0); P.path = null; if (P === me) { UI.banner('Locked out', 'The Vault spat you out just in time'); Snd.pad(); } }
}

// ---------- bots ----------
const AN = 80, AC = 2, walk = new Uint8Array(AN * AN), vcell = new Uint8Array(AN * AN);
for (let i = 0; i < AN; i++) for (let j = 0; j < AN; j++) { const x = i * AC - 79, z = j * AC - 79; let ok = 1; for (const b of cols) if (!b.door && b.y0 < 1.4 && b.y1 > .62 && x > b.x0 - .62 && x < b.x1 + .62 && z > b.z0 - .62 && z < b.z1 + .62) { ok = 0; break; } walk[i * AN + j] = ok; vcell[i * AN + j] = Math.abs(x) < 6.6 && Math.abs(z) < 6.6 ? 1 : 0; }
const cellOf = (x, z) => clamp(Math.round((x + 79) / AC), 0, AN - 1) * AN + clamp(Math.round((z + 79) / AC), 0, AN - 1);
function openCell(c) { if (walk[c]) return c; const i = c / AN | 0, j = c % AN; for (let r = 1; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < AN && z < AN && walk[x * AN + z]) return x * AN + z; } return c; }
const reach = new Uint8Array(AN * AN); { const q = [cellOf(27, 27)]; reach[q[0]] = 1; while (q.length) { const c = q.pop(), i = c / AN | 0, j = c % AN; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b, n = x * AN + z; if (x >= 0 && z >= 0 && x < AN && z < AN && walk[n] && !reach[n]) { reach[n] = 1; q.push(n); } } } }
const canReach = (x, z) => reach[openCell(cellOf(x, z))]; slots.forEach(s => { s.bot = s.y < 1 && !!canReach(s.x, s.z); });
const gS = new Float32Array(AN * AN), from = new Int32Array(AN * AN);
function route(sx, sz, tx, tz) { // A* over 2 m cells
  const s = openCell(cellOf(sx, sz)), e = openCell(cellOf(tx, tz)), vo = vaultOpenAt(G.t); if (s === e) return [[tx, tz]]; gS.fill(1e9); gS[s] = 0; from[s] = -1; const ei = e / AN | 0, ej = e % AN, heap = [[0, s]]; let it = 0;
  const push = n => { heap.push(n); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let m = i, a = 2 * i + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (a + 1 < heap.length && heap[a + 1][0] < heap[m][0]) m = a + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
  while (heap.length && it++ < 5000) { const c = pop()[1]; if (c === e) break; const i = c / AN | 0, j = c % AN; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= AN || z >= AN) continue; const n = x * AN + z; if (!walk[n] || (vcell[n] && !vo) || (a && b && (!walk[i * AN + z] || !walk[x * AN + j]))) continue; const g = gS[c] + (a && b ? 1.414 : 1); if (g < gS[n]) { gS[n] = g; from[n] = c; push([g + Math.hypot(x - ei, z - ej), n]); } } }
  if (gS[e] > 1e8) return null; const path = []; for (let c = e; c !== s && c >= 0; c = from[c]) path.push([(c / AN | 0) * AC - 79, c % AN * AC - 79]); path.reverse(); path.push([tx, tz]); return path;
}
function botThink(P) {
  const x = P.p.x, z = P.p.z, left = ROUND - G.t; P.nerve ||= rnd(1500, 5200); P.aim ||= rnd(.24, .5); const D = b => Math.hypot(b.x - x, b.z - z);
  if (P.carry > P.nerve || (left < 28 && P.carry > 250) || (P.dep > 0 && P.carry > 0)) { const hot = banks[hotBank(G.t)], c = banks.map(b => ({ b, d: D(b) * (b === hot ? .6 : 1) })).sort((a, b) => a.d - b.d)[0].b, a = Math.atan2(x - c.x, z - c.z); P.goal = { k: 'bank', x: c.x + Math.sin(a) * 2, z: c.z + Math.cos(a) * 2 }; P.nerve2 = 1; }
  else { if (P.nerve2) { P.nerve = rnd(1500, 7000); P.nerve2 = 0; }
    let best = null, bs = 0; const vo = vaultOpenAt(G.t + 1), far = P.p.y > 2; slots.forEach((s, i) => { if (!s.alive || s.got === s.gen || !s.bot || (s.tier === 3 && !vo)) return; const v = LOOT[lootType(i)].v, d = Math.hypot(s.x - x, s.z - z), k = Math.pow(v, .75) / (d + 5) * (1 + hash(P.slot, i, s.gen) * .5); if (k > bs) { bs = k; best = { k: 'loot', x: s.x, z: s.z, i }; } });
    for (const d of G.drops.values()) if (d.y < 1.2 && !gotDrops.has(d.id) && canReach(d.x, d.z)) { const k = Math.pow(d.v, .75) / (D(d) + 5) * 1.3; if (k > bs) { bs = k; best = { k: 'drop', x: d.x, z: d.z, d: d.id }; } } P.goal = best; }
  if (P.goal) { P.path = route(x, z, P.goal.x, P.goal.z); P.pi = 0; } P.thinkT = now() + rnd(.7, 1.3);
  // spend like a gambler
  if (left > 60 && Math.random() < .35) { const i = pick([0, 2, 3, 4, 5]); if (P.bank > upgradeCost(P, i) * 1.7) buy(P, i); }
}
function botStep(P, dt) {
  const T = now(), I = { x: 0, z: 0, sprint: P.flags2, jump: false }; if (!P.dead && G.phase === 'play') {
    if (T > (P.thinkT || 0) || !P.goal || (P.goal.k === 'loot' && (!slots[P.goal.i].alive || slots[P.goal.i].got === slots[P.goal.i].gen)) || (P.goal.k === 'drop' && !G.drops.has(P.goal.d))) { if (T > (P.minT || 0)) { botThink(P); P.minT = T + .25; } }
    if (P.path && P.pi < P.path.length) { let [tx, tz] = P.path[P.pi]; while (P.pi < P.path.length - 1 && Math.hypot(tx - P.p.x, tz - P.p.z) < 1.25) [tx, tz] = P.path[++P.pi]; const dx = tx - P.p.x, dz = tz - P.p.z, d = Math.hypot(dx, dz); if (d > .35) { I.x = dx / d; I.z = dz / d; } }
    if (P.dep > 0) { I.x *= .2; I.z *= .2; } if (P.bump > T - .1 && P.gr && Math.random() < dt * 5) I.jump = true;
    P.flags2 = P.carry > 1200 || Math.sin(T * .3 + P.slot * 2) > .2;
    // pick a mark: someone close, loaded or on the grudge list
    if (T > (P.tgtT || 0)) { P.tgtT = T + .4; let b = null, bs = .9; for (const O of players.values()) { if (O === P || O.slot < 0 || O.dead) continue; const q = mine(O) ? O.p : O.vp, d = Math.hypot(q.x - P.p.x, q.z - P.p.z); if (d > 26 || Math.abs(q.y - P.p.y) > 7) continue; const s = (O.carry / 1400 + (P.grudge === O.id ? 1.6 : 0) + (O.leader ? .5 : 0)) * (1.3 - d / 26); if (s > bs) { bs = s; b = O; } } if (b) { const q = mine(b) ? b.p : b.vp, o = V(P.p.x, P.p.y + 1.4, P.p.z), e = V(q.x, q.y + 1, q.z).sub(o), L = e.length(); if (wallDist(o, e.normalize(), L) < L - .6) b = null; } P.tgt = b; if (Math.random() < .1) P.grudge = null; }
    let yaw = Math.atan2(-P.v.x, -P.v.z); if (P.tgt && !P.tgt.dead) { const O = P.tgt, q = mine(O) ? O.p : O.vp, dx = q.x - P.p.x, dz = q.z - P.p.z, d = Math.hypot(dx, dz); yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(q.y + 1 - P.p.y - 1.4, d); if (d < 5 && O.carry > 500 && P.dashCd < T && Math.random() < dt * 2.2) dash(P, dx, dz); else if (T - P.shotAt > rate(P) * 1.9 + .25 * P.aim && Math.abs(angDiff(P.yaw, yaw)) < .3) { const miss = Math.random() > P.aim ? rnd(.05, .13) * pick([-1, 1]) : 0, dir = V(dx, q.y + 1 - P.p.y - 1.4, dz).normalize(); dir.x += miss * dir.z; dir.z -= miss * dir.x; shoot(P, V(P.p.x, P.p.y + 1.4, P.p.z), dir.normalize()); } } else P.pitch = damp(P.pitch, 0, 5, dt);
    if (P.tgt || Math.hypot(P.v.x, P.v.z) > 1) P.yaw = angLerp(P.yaw, yaw, 1 - Math.exp(-9 * dt));
  }
  move(P, I, dt); dashPick(P); pickupScan(P); upkeep(P, dt); setFlags(P);
}
const angDiff = (a, b) => { let d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return d; };
const setFlags = P => { P.flags = (P.gr ? 0 : 2) | (P === me && input.slide && P.slideT > now() && P.gr ? 4 : 0) | (P.dashT > now() ? 8 : 0) | (P.dead ? 16 : 0) | (P.dep > 0 ? 32 : 0) | (P.safeT > now() ? 64 : 0); };

// ---------- the host runs the world ----------
function startRound() { G.round++; G.seed = Math.random() * 1e6 | 0; G.t = 0; G.phase = 'play'; G.drops.clear(); G.truckHp = 10; slots.forEach(s => { s.gen = 0; s.got = -1; s.done = false; s.alive = s.tier < 3; s.resp = 0; }); safes.forEach(s => { s.hp = 3; s.resp = 0; }); G.rained = 0; gotDrops.clear(); for (const P of players.values()) if (P.bot || P === me) resetFor(P); }
function seats() { // give humans a colour, fill the rest with bots
  const hum = [...players.values()].filter(P => !P.bot).map(P => P.id), used = new Set(); for (const id in G.assign) if (!hum.includes(id)) delete G.assign[id]; else used.add(G.assign[id]);
  for (const id of hum) if (!(id in G.assign)) for (let s = 0; s < MAXP; s++) if (!used.has(s)) { G.assign[id] = s; used.add(s); break; }
  for (const id of hum) players.get(id).slot = G.assign[id] ?? -1;
  for (let s = 0; s < MAXP; s++) { const id = 'bot' + s, has = players.has(id), want = G.botsOn && !used.has(s); if (want && !has) { const P = newPlayer(id, BOTNAMES[s], true); P.slot = s; P.hat = [4, 3, 5, 2, 1][s]; P.skin = s % 4; resetFor(P); if (G.phase === 'play' && G.t > 20) P.bank = Math.round(G.t * rnd(18, 45)); } if (!want && has) dropPlayer(id); }
}
function dropPlayer(id) { const P = players.get(id); if (!P || P === me) return; if (!P.bot) UI.feed([P, 'left']); P.av?.kill(); players.delete(id); }
function hostStep(dt) {
  G.t += dt; if (G.phase === 'end') { if (G.t > ENDTIME) startRound(); return; } if (G.phase !== 'play') return;
  if (G.t >= ROUND) { G.phase = 'end'; G.t = 0; return; }
  const vo = vaultOpenAt(G.t); for (const s of slots) { if (s.tier === 3) { if (vo && !s.done) { s.gen = (s.gen + 1) % 26; s.alive = true; s.done = true; } if (!vo) { s.alive = false; s.done = false; } } else if (!s.alive && G.t > s.resp) { s.gen = (s.gen + 1) % 26; s.alive = true; } }
  safes.forEach(s => { if (s.hp <= 0 && G.t > s.resp) s.hp = 3; }); if (G.truckHp <= 0 && G.t > G.truckT) G.truckHp = 10;
  for (const d of G.drops.values()) if (now() - d.born > 26) G.drops.delete(d.id);
  const ev = EVENTS.filter(e => e.k === 'rain'); for (const e of ev) if (G.t > e.t && G.t < e.t + 9 && now() > (G.rained || 0)) { G.rained = now() + .55; const a = Math.random() * 6.28, r = rnd(9, 20); hostDrop(Math.sin(a) * r, 1, Math.cos(a) * r, rnd(3, 9) * 100, 2, 0, 3); }
  for (const P of players.values()) if (P.bot) botStep(P, dt);
}

// ---------- packets ----------
const A36 = 'abcdefghijklmnopqrstuvwxyz', r2 = v => Math.round(v * 100);
const packP = P => [P.name, P.slot, P.hat, P.skin, r2(P.p.x), r2(P.p.y), r2(P.p.z), r2(P.yaw % 6.2832), r2(P.pitch), P.flags, Math.round(P.carry), Math.round(P.bank), Math.round(P.hp), P.stolen, P.bigBank, P.busts];
function unpackP(P, a) {
  if (!Array.isArray(a) || a.length < 16) return; for (let i = 1; i < 16; i++) if (!Number.isFinite(a[i])) return;
  P.name = String(a[0]).slice(0, 14) || 'Player'; if (P.bot || !isHost()) P.slot = clamp(a[1] | 0, -1, 4); P.hat = clamp(a[2] | 0, 0, HATS.length - 1); P.skin = clamp(a[3] | 0, 0, SKINS.length - 1); P.flags = a[9]; P.carry = a[10]; P.bank = a[11]; P.hp = a[12]; P.stolen = a[13]; P.bigBank = a[14]; P.busts = a[15]; P.dead = a[9] & 16 ? 1e12 : 0; P.dep = a[9] & 32 ? .5 : 0; P.dashT = 0; P.safeT = a[9] & 64 ? 1e12 : 0; P.seen = now();
  P.snaps.push({ t: now(), x: a[4] / 100, y: a[5] / 100, z: a[6] / 100, yaw: a[7] / 100, pitch: a[8] / 100 }); if (P.snaps.length > 12) P.snaps.shift(); P.p.set(a[4] / 100, a[5] / 100, a[6] / 100); P.yaw = a[7] / 100;
}
function packet() {
  const T = now(); while (out.length && T - out[0].t > 1.3) out.shift(); let e = out.map(o => o.e); let bytes = 0, k = e.length; while (k > 0 && (bytes += JSON.stringify(e[k - 1]).length + 1) < 1050) k--; e = e.slice(k);
  const pk = { q: seq - 1, r: G.round, P: packP(me), e }; if (isHost()) pk.w = { h: G.phase === 'play' ? 1 : 2, t: r2(G.t), r: G.round, s: G.seed, L: slots.map(s => s.alive ? A36[s.gen] : A36[s.gen].toUpperCase()).join(''), S: safes.map(s => s.hp > 0 ? 1 : 0).join(''), T: Math.round(G.truckHp * 10), D: [...G.drops.values()].flatMap(d => [d.id, Math.round(d.x * 10), Math.round(d.y * 10), Math.round(d.z * 10), d.v]), A: G.assign, B: [...players.values()].filter(P => P.bot).map(packP) };
  return pk;
}
let hostId = null;
Net.onPacket = (id, k) => {
  if (!k || !me || id === me.id || typeof k !== 'object') return; let P = players.get(id);
  if (!P) { if (players.size > 24) return; P = newPlayer(id, 'Player', false); P.last = k.q || 0; if (Array.isArray(k.P)) P.name = String(k.P[0]).slice(0, 14); if (G.phase !== 'menu') UI.feed([P, 'joined']); }
  unpackP(P, k.P);
  if (k.w && Net.elect && Net.isHost) { if (id < Net.id) Net.isHost = false; else k.w = null; } // two hosts met: lowest id keeps the job
  if (k.w && !isHost()) { hostId = id; applyWorld(k.w); }
  if (Array.isArray(k.e)) for (const e of k.e) if (Array.isArray(e) && e[0] > P.last) { P.last = e[0]; const src = players.get(e[1]); if (src && (src === P || src.bot)) try { onEvent(e[1], e.slice(2), false); } catch (x) { console.warn(x); } }
};
function applyWorld(w) {
  if (w.r !== G.round || G.seed !== w.s) { G.round = w.r; G.seed = w.s; slots.forEach(s => s.got = -1); gotDrops.clear(); G.drops.clear(); if (w.h === 1) resetFor(me); } const ph = w.h === 1 ? 'play' : 'end'; if (G.phase !== ph) { G.phase = ph; G.t = w.t / 100; }
  const t = w.t / 100; if (Math.abs(t - G.t) > .6) G.t = t; else G.t += (t - G.t) * .12;
  if (typeof w.L === 'string') for (let i = 0; i < slots.length && i < w.L.length; i++) { const c = w.L[i], l = c.toLowerCase(); slots[i].alive = c === l; slots[i].gen = A36.indexOf(l); }
  for (let i = 0; i < safes.length; i++) safes[i].hp = w.S?.[i] === '1' ? 3 : 0; G.truckHp = w.T / 10; G.assign = w.A || {}; me.slot = G.assign[me.id] ?? -1;
  const keep = new Set(); for (let i = 0; i + 4 < (w.D?.length || 0); i += 5) { const id = w.D[i]; keep.add(id); if (!G.drops.has(id)) G.drops.set(id, { id, x: w.D[i + 1] / 10, y: w.D[i + 2] / 10, z: w.D[i + 3] / 10, v: w.D[i + 4], born: now(), seen: now() }); else G.drops.get(id).v = w.D[i + 4]; } for (const id of G.drops.keys()) if (!keep.has(id)) G.drops.delete(id); G.dropId = Math.max(G.dropId, ...keep, 0) + 1;
  const bs = new Set(); for (const b of w.B || []) { const id = 'bot' + (b[1] | 0); bs.add(id); let P = players.get(id); if (!P) P = newPlayer(id, b[0], true); unpackP(P, b); } for (const P of [...players.values()]) if (P.bot && !bs.has(P.id)) dropPlayer(P.id);
}
function becomeHost(why) { Net.isHost = true; hostId = null; for (const P of players.values()) if (P.bot) { P.dead = P.flags & 16 ? now() + 1 : 0; P.safeT = 0; P.path = null; P.goal = null; } slots.forEach(s => { if (!s.alive) s.resp = G.t + rnd(4, 20); if (s.tier === 3) s.done = vaultOpenAt(G.t); }); if (why) UI.banner(why, 'You are running the game now'); }
Net.onLeave = id => { dropPlayer(id); if (id === hostId && Net.elect) { const ids = [...players.values()].filter(P => !P.bot).map(P => P.id).sort(); hostId = null; if (ids[0] === me.id) becomeHost(); } };
Net.onLost = () => { const k = Net.kind; Net.leave(); for (const P of [...players.values()]) if (!P.bot && P !== me) dropPlayer(P.id); players.delete(me.id); me.id = 'me'; players.set('me', me); G.assign = {}; becomeHost(k === 'p2p' ? 'The host left' : 'Connection lost'); };

// ---------- small goals each round, for bonus cash and rank ----------
const Goals = {
  list: [], pool: [['grab', 30, 'Grab 30 pickups', 600], ['grab', 60, 'Grab 60 pickups', 1500], ['gem', 3, 'Find 3 diamonds', 1500], ['steal', 2, 'Pickpocket 2 rivals', 1000], ['bust', 2, 'Bust 2 rivals', 1200], ['bust', 5, 'Bust 5 rivals', 3000], ['bank', 5000, 'Bank $5,000 in one go', 1000, 1], ['bank', 12000, 'Bank $12,000 in one go', 3000, 1], ['combo', 15, 'Reach a 15 combo', 900], ['combo', 25, 'Reach a 25 combo', 2000], ['hot', 2, 'Use the hot bank twice', 1200], ['safe', 3, 'Crack 3 safes', 1000], ['truck', 1, 'Take down the truck', 1500], ['slot', 1, 'Win on the slots', 500]],
  start() { const p = [...this.pool].sort(() => Math.random() - .5), k = new Set(); this.list = p.filter(g => !k.has(g[0]) && k.add(g[0])).slice(0, 3).map(g => ({ k: g[0], n: g[1], d: g[2], r: g[3], m: g[4], v: 0 })); },
  on(k, n, max) { for (const g of this.list) if (g.k === k && !g.done) { g.v = max ? Math.max(g.v, n) : g.v + n; if (g.v >= g.n) { g.done = true; me.bank += g.r; Snd.buy(); UI.pop('Goal: +' + money(g.r), '#5fe3a1'); UI.bump(); } } }
};
