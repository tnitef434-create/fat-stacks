// ---------- shared state ----------
const TRUCKHP = 420, SAFEHP = 90;
const G = { phase: 'menu', t: 0, round: 1, seed: 7, truckHp: TRUCKHP, truckT: 0, drops: new Map(), dropId: 1, ex: EXITS.map(() => ({ st: 0, t: 0 })) };
slots.forEach((s, i) => { s.gen = 0; s.alive = s.tier < 3; s.resp = 0; s.got = -1; s.i = i; }); safes.forEach(s => { s.hp = SAFEHP; s.resp = 0; });
const players = new Map(), input = { x: 0, z: 0, jump: false, sprint: false, slide: false, fire: false, ads: false };
let me = null; const gotDrops = new Set();
const isHost = () => Net.host;
const F = { AIR: 1, SLIDE: 2, DASH: 4, DEAD: 8, AIM: 16, CLIMB: 32, SAFE: 64, RELOAD: 128, OUT: 256, SPRINT: 512, ROOM: 1024, JOB: 2048, CUFF: 32768 }, COP0 = 100; // bits 12 to 14 carry the wanted level; officers have ids from 100
const who = id => players.get(id) || Police.by(id);
function newPlayer(id, name, bot) { // id is the seat, 0 to 19
  return { id, name, bot: !!bot, look: 0, skin: 0, lvl: 1, p: V(0, .15, 0), v: V(0, 0, 0), yaw: 0, pitch: 0, vp: V(0, .15, 0), vyaw: 0, vpitch: 0, vv: V(0, 0, 0), snaps: [], flags: 0, carry: 0, bank: 0, score: 0, hp: 100, up: [0, 0, 0, 0, 0, 0], guns: 1, gun: 0, ammo: GUNS.map(g => GUN[g].mag), spare: GUNS.map(g => GUN[g].mag * SPARE), rl: 0, rlD: 1, sc: 0, seenSc: 0, stolen: 0, bigBag: 0, busts: 0, outs: 0, combo: 0, comboT: 0, cr: false, sil: 0, gr: true, coyote: 0, dead: 0, safeT: 0, dashT: 0, dashCd: 0, shotAt: -9, hurtAt: -9, slideT: 0, seen: now(), heat: 0, ads: 0, climb: null, mant: null, car: 0, out: 0, t0: now() };
}
const add = P => { players.set(P.id, P); return P; };
const mine = P => P === me || (P.bot && isHost());
const at = P => mine(P) ? P.p : P.vp;
const gone = P => P.dead || P.flags & F.OUT; // cannot be hit, robbed or counted
const ranked = () => [...players.values()].filter(P => !(P.flags & F.OUT)).sort((a, b) => b.carry - a.carry || a.id - b.id); // the fattest bags still in the city
G.hall = []; const hallAdd = (n, l, v) => { const h = G.hall.find(q => q.n === n) || (G.hall.push({ n, l, v: 0, k: 0 }), G.hall[G.hall.length - 1]); h.v += v; h.k++; h.l = l; G.hall.sort((a, b) => b.v - a.v); G.hall.length = Math.min(G.hall.length, 12); }; // who got out this round, and with how much
const gunOfP = P => GUN[GUNS[P.gun]], owns = (P, i) => P.guns >> i & 1;
const keep = () => { save.bank = Math.floor(me.bank); save.guns = me.guns; save.gun = me.gun; save.up = [...me.up]; save.sup = me.sup ? 1 : 0; save.sil = me.sil ? 1 : 0; persist(); }; // your bank, guns and upgrades survive closing the page
function refill(P) { P.ammo = GUNS.map(g => GUN[g].mag); P.spare = GUNS.map(g => GUN[g].mag * SPARE); P.rl = 0; }

// ---------- where people appear ----------
let spawnCells = [];
function streetSpawn(P) { let best = null, bs = -1; for (let k = 0; k < 16; k++) { const c = pick(spawnCells), d = Math.min(60, ...[...players.values()].filter(O => O !== P && !O.dead).map(O => Math.hypot(O.p.x - c[0], O.p.z - c[1]))) + Math.random() * 12; if (d > bs) { bs = d; best = c; } } return { x: best[0], y: .3, z: best[1], yaw: Math.atan2(best[0], best[1]) + rnd(-.6, .6) }; }
function safeSpawn(P) { const L = [...shell.safe].sort((a, b) => Math.hypot(a.x - P.p.x, a.z - P.p.z) - Math.hypot(b.x - P.p.x, b.z - P.p.z)), s = L[Math.random() < .7 ? 0 : 1]; return { x: s.x + rnd(-1.3, 1.1), y: .2, z: s.z + rnd(-1.4, 1.2), yaw: s.s < 0 ? Math.PI : 0 }; }
function spawn(P, home) { const s = home ? safeSpawn(P) : streetSpawn(P); P.p.set(s.x, s.y, s.z); P.v.set(0, 0, 0); P.yaw = s.yaw; P.pitch = 0; P.dead = 0; P.cuff = 0; P.cr = false; P.grab = null; P.hp = 100; P.safeT = now() + 3; P.climb = P.mant = null; P.snaps.length = 0; P.path = null; P.goal = null; P.gr = true; P.rl = 0; P.vp.copy(P.p); P.camY = undefined; if (P.bot || P === me) refill(P); }
function resetFor(P) { Object.assign(P, { carry: 0, score: 0, stolen: 0, bigBag: 0, busts: 0, outs: 0, combo: 0, incT: 0, out: 0, job: null, ck: null, star: 0, ntc: 0, t0: now() }); Police.clean(P); spawn(P); if (P === me) { Goals.start(); G.rewarded = false; G.bonus = false; } }

// ---------- loot ----------
const lootType = i => { const s = slots[i], h = hash(G.seed, i, s.gen), o = TIERS[s.tier]; let t = h < o[0] ? 0 : h < o[1] ? 1 : h < o[2] ? 2 : 3; return t; };
const luck = P => 1 + P.up[4] * .12;
const comboMul = P => 1 + Math.min(P.combo, 25) * .04;
function gain(P, v, type, x, y, z, plain) {
  P.combo = now() < P.comboT ? P.combo + 1 : 1; P.comboT = now() + 5; const amt = Math.round(plain ? v : v * luck(P) * comboMul(P) * nightMul(G.t) * (1 + starsOf(P) * HOT)); P.carry += amt;
  if (P === me) { Snd.pickup(P.combo, type); UI.pop('+' + money(amt), type === 3 ? '#9ff0ff' : type === 2 ? '#ffd34d' : '#d8ffe2'); flyers.push({ x, y, z, t: 0, type }); if (type >= 2) spark(x, y + .3, z, 7, GCOL[type], 2.5, .3); Goals.on(type === 3 ? 'gem' : 'grab', 1); Goals.on('combo', P.combo, true); Goals.on('bag', P.carry, true); }
}
function takeSlot(P, i) { const s = slots[i], ty = lootType(i); s.got = s.gen; gain(P, LOOT[ty].v, ty, s.x, s.y + .3, s.z); emit(P, ['c', i, s.gen]); }
function takeDrop(P, d) { gotDrops.add(d.id); gain(P, d.v, 4, d.x, d.y + .3, d.z, true); emit(P, ['cd', d.id]); }
const upgradeCost = (P, i) => P.up[i] < COST.length ? COST[P.up[i]] : Infinity;
const wallet = P => P.carry + P.bank;
function pay(P, c) { if (wallet(P) < c) return false; const a = Math.min(P.bank, c); P.bank -= a; P.carry -= c - a; if (P === me) keep(); return true; } // shops take saved money first
function buyUp(P, i) { const c = upgradeCost(P, i); if (c === Infinity || !pay(P, c)) return false; P.up[i]++; if (P === me) keep(); return true; }
function buyGun(P, i) { const g = GUN[GUNS[i]]; if (!owns(P, i)) { if (!pay(P, g.cost)) return false; P.guns |= 1 << i; } P.gun = i; P.rl = 0; P.ammo[i] = g.mag; P.spare[i] = g.mag * SPARE; if (P === me) keep(); return true; }
const speedOf = P => P.cop ? P.spd : (P.grab ? .1 : P.stun > now() ? .28 : 1) * 5.3 * (1 + P.up[0] * .055) * (1 - .24 * Math.min(1, P.carry / (30000 * (1 + P.up[1]))));
const SGRID = new Map(); slots.forEach((s, i) => { const k = Math.floor(s.x / 8) * 1000 + Math.floor(s.z / 8); (SGRID.get(k) || SGRID.set(k, []).get(k)).push(i); });
function pickupScan(P) {
  if (P.dead || P.out || G.phase !== 'play') return; const r2 = P === me ? 2.9 : 2.4, x = P.p.x, y = P.p.y, z = P.p.z, cx = Math.floor(x / 8), cz = Math.floor(z / 8);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = SGRID.get((cx + a) * 1000 + cz + b); if (L) for (const i of L) { const s = slots[i]; if (!s.alive || s.got === s.gen) continue; const dx = s.x - x, dz = s.z - z; if (dx * dx + dz * dz < r2 && Math.abs(s.y + .3 - y - .6) < 1.5) takeSlot(P, i); } }
  for (const d of G.drops.values()) { if (gotDrops.has(d.id) || now() - d.seen < .35 || P.spT > now() && d.seen > P.spT - 1.7) continue; const dx = d.x - x, dz = d.z - z; if (dx * dx + dz * dz < r2 && Math.abs(d.y - y) < 1.7) takeDrop(P, d); }
}
function floorAt(x, z, top) { let y = 0; for (const b of near(x, z)) if (b.on && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y1 <= top + .3 && b.y1 > y) y = b.y1; return y; }
function hostDrop(x, y, z, total, n, r0 = 1, r1 = 3.4) { // scatter money that anyone can grab
  if (!(total >= 1)) return; n = Math.max(1, Math.min(n, 14, Math.ceil(total / 20))); for (let i = 0; i < n; i++) { let px = x, pz = z; for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, r = rnd(r0, r1), qx = clamp(x + Math.sin(a) * r, -158, 158), qz = clamp(z + Math.cos(a) * r, -158, 158); if (!blockedAt(qx, y + .7, qz, .3)) { px = qx; pz = qz; break; } } const id = G.dropId++; G.drops.set(id, { id, x: px, y: floorAt(px, pz, y + .3), z: pz, v: Math.round(total / n), born: now(), seen: now() }); }
  while (G.drops.size > 130) { const [a, b] = G.drops.values(); G.drops.delete(a.id); b.v += a.v; }
}

// ---------- events: each happens once everywhere ----------
function emit(P, ev) { if (!P.cop) Police.saw(P, ev); onEvent(P.id, ev, true); if (Net.kind === 'solo') return; const m = ['e', P.id, ...ev]; if (Net.host) Net.all(m); else Net.up?.send(JSON.stringify(m)); }
const R10 = v => Math.round(v * 10), HOW = ['pistol', 'SMG', 'shotgun', 'rifle', 'sniper', 'a car', 'a long fall', 'the train', 'an explosion', 'a choke hold'];
function onEvent(src, [k, ...a], local) {
  const S = who(src), T = k === 'bs' ? who(a[0]) : players.get(a[0]), H = isHost();
  switch (k) {
    case 'c': { const s = slots[a[0]]; if (s && s.gen === a[1]) { s.got = s.gen; if (H && s.alive) { s.alive = false; s.resp = G.t + (s.tier === 3 ? 1e9 : rnd(28, 60) * [1, 1.4, 2][s.tier]); } } break; }
    case 'cd': gotDrops.add(a[0]); if (H) G.drops.delete(a[0]); break;
    case 'd': { const x = clamp(+a[0] || 0, -1600, 1600) / 10, y = clamp(+a[1] || 0, 0, 1600) / 10, z = clamp(+a[2] || 0, -1600, 1600) / 10; if (H) hostDrop(x, y, z, clamp(+a[3] || 0, 0, 5e6), a[4] | 0); if (Math.hypot(x - cam.position.x, z - cam.position.z) < 70) bills(x, y + 1.2, z, clamp(6 + (a[4] | 0) * 3, 0, 50), 4, 5); break; }
    case 'h': if (T && mine(T)) hurt(T, clamp(+a[1] || 0, 0, 160), src, (+a[2] || 0) / 100, (+a[3] || 0) / 100, S ? S.gun : 0); if (T && T !== me) { const q = at(T); for (let i = 0; i < 3; i++) puff(q.x, q.y + (a[4] ? 1.62 : 1.2), q.z, { l: .4, s0: .05, s1: .35, a: .3, vx: rnd(-.6, .6), vz: rnd(-.6, .6) }); } break;
    case 'pq': case 'pp': if (T && mine(T) && !T.dead && now() > T.safeT && T.carry > 0 && !T.room) { const qt = k === 'pq', amt = Math.max(Math.min(T.carry, qt ? 120 : 60), Math.round(T.carry * (qt ? .25 : .15))); T.carry -= amt; emit(T, ['gv', src, amt, qt ? 1 : 0]); if (T === me && qt) setTimeout(() => { if (me && !me.dead) UI.pop('Your bag feels lighter, -' + money(amt), '#ff8a7a'); }, 5000); else if (T === me) { Snd.hurt(); me.hurtAt = now(); UI.pop('-' + money(amt), '#ff8a7a'); } } break;
    case 'gv': if (T && mine(T)) { const v = clamp(+a[1] || 0, 0, 5e6); T.carry += v; T.stolen += v; if (T === me) { Snd.cash(); UI.pop('Pickpocketed ' + money(v), '#ffd34d'); Goals.on('steal', 1); } } if (S && !a[2]) { const q = at(S); bills(q.x, q.y + 1.2, q.z, 6, 3, 4); } break;
    case 'bs': { const v = clamp(+a[1] || 0, 0, 1e9); if (S) { S.lastBust = now(); if (T && T !== S) UI.feed([T, 'busted', S, 'with ' + ((HOW[a[2] | 0] || 'gun').startsWith('a ') ? '' : 'a ') + (HOW[a[2] | 0] || 'gun') + (v > 0 ? ', ' + money(v) + ' on the street' : '')], 'kill'); else UI.feed([S, 'was taken out by ' + (HOW[a[2] | 0] || 'bad luck')]); } if (T && S && T !== S && mine(T)) { T.busts++; T.stolen += v; Stealth.act(T, 'kill', { add: .7, min: 2, noise: 0, sight: 1 }); if (T === me) { Snd.kill(); UI.cross('kill'); UI.pop('Busted ' + S.name, '#ffffff'); Goals.on('bust', 1); } } break; }
    case 'bk': if (S) { const v = clamp(+a[0] || 0, 0, 1e9); hallAdd(S.name, S.look, v); S.flags |= F.OUT; S.gotOut = true; if (S !== me) UI.feed([S, 'got out with ' + money(v)], 'out'); } break;
    case 'jp': if (S) UI.feed([S, 'won ' + money(+a[0] || 0) + ' at the casino'], 'out'); break;
    case 'sf': { const s = safes[a[0]], v = safeV[a[0]]; if (!s) break; if (v) { v.sh = 1; spark(s.x, s.y + .7, s.z, 5, [1, .8, .4], 4, .3); } if (H && s.hp > 0) { s.hp -= clamp(+a[1] || 0, 0, 160); if (s.hp <= 0) { s.resp = G.t + 70; hostDrop(s.x, s.y, s.z, Math.round(rnd(12, 28)) * 100 * nightMul(G.t), 8, 1.1, 2.8); } } break; }
    case 'so': { const s = safes[a[0]]; if (s && s.hp > 0) { s.hp = 0; s.q = now(); if (H) s.resp = G.t + 70; } break; }
    case 'tq': Stealth.took(a[0], a[1]); break;
    case 'kq': if (T && mine(T)) hurt(T, 900, src, 0, 0, 9); break;
    case 'tk': if (H && G.truckHp > 0) { G.truckHp -= clamp(+a[0] || 0, 0, 160); const t = truckAt(G.t); if (G.truckHp <= 0) { G.truckHp = 0; G.truckT = G.t + 60; hostDrop(t.x, .1, t.z, 9000 * nightMul(G.t), 14, 1.5, 6); } else if (Math.random() < .25) hostDrop(t.x, .1, t.z, 160 * nightMul(G.t), 1, 2, 4); } break;
    case 'bd': Hit.took(src, a); break;
    case 'ao': case 'at': case 'ph': case 'jd': Earn.event(k, S, a, H); break;
    case 'kh': case 'kc': case 'kd': case 'tz': case 'ar': case 'rp': case 'fr': Police.event(k, src, a, H); break;
    case 'ch': if (S && save.chat) UI.feed([S, String(a[0]).replace(/[\u0000-\u001f]/g, '').slice(0, 80)], 'chat', 9); break;
  }
}
function hurt(P, dmg, from, dx, dz, how) {
  if (P.cop) { if (isHost()) Police.harm(P, dmg, from, dx, dz); return; }
  if (P.dead || P.out || now() < P.safeT || G.phase !== 'play' || P.room) return; dmg *= 1 - P.up[2] * .1; P.hp -= dmg; P.hurtAt = now(); P.v.x += dx * 1.6; P.v.z += dz * 1.6; P.lastBy = from;
  const O = who(from); if (P.bot && O && O !== P) { P.grudge = from; P.grudgeT = now() + 14; P.tgtT = 0; } const bust = P.hp <= 0; let loss = bust ? P.carry + Earn.lost(P) : /* a case bursts open: half of what it was worth is on the street */ Math.round(P.carry * Math.min(.12, dmg / 400));
  if (P === me) { Snd.hurt(dmg); shake = Math.min(1, shake + dmg / 55); if (O && O !== P) UI.hitFrom(at(O)); if (loss > 0 && !bust) UI.pop('-' + money(loss), '#ff8a7a'); }
  if (loss > 0) { P.carry = Math.max(0, P.carry - loss); P.spT = now() + 1.6; emit(P, ['d', R10(P.p.x), R10(P.p.y), R10(P.p.z), loss, bust ? 12 : 2]); }
  if (bust) { P.hp = 0; P.dead = now() + 4; Police.clean(P); P.combo = 0; P.climb = P.mant = null; emit(P, ['bs', from, loss, how | 0]); if (P === me) { Snd.down(); UI.deadBy(O && O !== P ? O : null, loss, HOW[how | 0]); } }
}

// ---------- movement, shared by you and the bots ----------
const grid = new Map(), CELL = 8; grid.big = []; cols.forEach((b, bi) => { b.id = bi; if (b.x1 - b.x0 > 200 || b.z1 - b.z0 > 200) { grid.big.push(b); return; } for (let x = Math.floor((b.x0 - .6) / CELL); x <= Math.floor((b.x1 + .6) / CELL); x++) for (let z = Math.floor((b.z0 - .6) / CELL); z <= Math.floor((b.z1 + .6) / CELL); z++) { const k = x * 1000 + z; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); } });
for (const l of grid.values()) l.push(...grid.big);
const near = (x, z) => grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || grid.big;
const RAD = .34, TALL = 1.78, GRAV = 21, EDGE = 159.2;
const inside = (p, b, r = RAD) => p.x + r > b.x0 && p.x - r < b.x1 && p.z + r > b.z0 && p.z - r < b.z1;
const freeAt = (x, y, z) => { for (const b of near(x, z)) if (b.on && x + .3 > b.x0 && x - .3 < b.x1 && z + .3 > b.z0 && z - .3 < b.z1 && y + TALL > b.y0 && y + .02 < b.y1) return false; return true; };
function collide(P, ax, step) {
  const p = P.p; for (const b of near(p.x, p.z)) { if (!b.on || !inside(p, b) || p.y + TALL <= b.y0 || p.y >= b.y1 - .001) continue;
    if (b.y1 - p.y <= step && freeAt(p.x, b.y1, p.z)) { p.y = b.y1; if (P.v.y < 0) P.v.y = 0; P.gr = true; continue; }
    if (ax === 'x') { p.x = p.x > (b.x0 + b.x1) / 2 ? b.x1 + RAD : b.x0 - RAD; P.v.x = 0; } else { p.z = p.z > (b.z0 + b.z1) / 2 ? b.z1 + RAD : b.z0 - RAD; P.v.z = 0; } P.bump = now(); }
}
function ledge(P, wx, wz) { // something to pull yourself up onto?
  const x = P.p.x + wx * .8, z = P.p.z + wz * .8, y = P.p.y; let top = -1; for (const b of near(x, z)) if (b.on && !b.wall && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.y0 < y + 1.2 && b.y1 > top) top = b.y1; if (top < y + .5 || top > y + 2.35 || !freeAt(x, top, z) || !freeAt(P.p.x, top - .4, P.p.z)) return false;
  P.mant = { t: 0, d: .26 + (top - y) * .17, x0: P.p.x, y0: y, z0: P.p.z, x1: x, y1: top, z1: z }; P.v.set(0, 0, 0); if (P === me) { Snd.mantle(); } return true;
}
function move(P, I, dt) {
  if (P.dead || P.out) I = { x: 0, z: 0 };
  if (P.mant) { const m = P.mant; m.t += dt / m.d; const k = Math.min(1, m.t), u = smooth(0, .75, k), f = smooth(.45, 1, k); P.p.set(lerp(m.x0, m.x1, f), lerp(m.y0, m.y1, u), lerp(m.z0, m.z1, f)); P.gr = false; if (k >= 1 || P.dead) { P.mant = null; P.gr = true; P.v.set(I.x * 3, 0, I.z * 3); } return; }
  if (P.climb) { const L = P.climb, up = -(I.x * L.nx + I.z * L.nz), v = up > .3 ? 3.1 : up < -.3 ? -3.6 : 0; P.p.x = damp(P.p.x, L.x + L.nx * .42, 14, dt); P.p.z = damp(P.p.z, L.z + L.nz * .42, 14, dt); P.p.y += v * dt; P.v.set(0, v, 0); P.gr = false; if (v && P === me && (P.lad = (P.lad || 0) + Math.abs(v) * dt) > .42) { P.lad = 0; Snd.step('metal', .8); } if (P.p.y >= L.top - .05) { P.p.set(L.rx, L.top + .05, L.rz); P.climb = null; P.gr = true; P.ladT = now() + .5; } else if (I.jump || (v < 0 && P.p.y <= floorAt(P.p.x, P.p.z, P.p.y) + .02) || P.dead) { if (I.jump) { P.v.set(L.nx * 4, 3, L.nz * 4); I.jump = false; } P.climb = null; P.ladT = now() + .6; } return; }
  const n = Math.max(1, Math.ceil(dt / .012)); dt /= n; for (let q = 0; q < n; q++) {
    const T = now(), dash = P.dashT > T, hs = Math.hypot(P.v.x, P.v.z), sl = I.slide && P.gr && hs > 4 && T < P.slideT; let sp = speedOf(P) * (P.cr && !P.cop ? I.ads ? .36 : .46 : I.sprint ? 1.56 : I.ads ? .6 : 1); const l = Math.hypot(I.x, I.z) || 1, wx = I.x / l, wz = I.z / l, any = I.x || I.z, ac = P.gr ? (any ? 44 : 34) : 9;
    if (!dash) { if (sl) { P.v.x *= 1 - .7 * dt; P.v.z *= 1 - .7 * dt; } else if (P.gr || any) { const dx = (any ? wx * sp : 0) - P.v.x, dz = (any ? wz * sp : 0) - P.v.z, d = Math.hypot(dx, dz), m = Math.min(d, ac * dt); if (d > 0) { P.v.x += dx / d * m; P.v.z += dz / d * m; } } }
    P.v.y -= (dash ? 6 : GRAV) * dt; P.coyote = P.gr ? .1 : P.coyote - dt;
    if (I.jump && !P.dead) { if (any && ledge(P, wx, wz)) { I.jump = false; return; } if (P.coyote > 0) { P.v.y = 6.9; P.coyote = 0; P.gr = false; I.jump = false; if (P === me) Snd.jump(); } }
    else if (!P.gr && any && P.v.y < 1.5 && I.hold && ledge(P, wx, wz)) return;
    const fall = P.v.y, wasG = P.gr; P.gr = false; P.p.x += P.v.x * dt; collide(P, 'x', wasG || P.v.y <= 0 ? .5 : .25); P.p.z += P.v.z * dt; collide(P, 'z', wasG || P.v.y <= 0 ? .5 : .25);
    P.p.y += P.v.y * dt; for (const b of near(P.p.x, P.p.z)) { if (!b.on || !inside(P.p, b)) continue; if (P.v.y <= 0 && P.p.y <= b.y1 && P.p.y > b.y1 - .6) { P.p.y = b.y1; P.gr = true; P.v.y = 0; } else if (P.v.y > 0 && P.p.y + TALL > b.y0 && P.p.y < b.y0) { P.p.y = b.y0 - TALL; P.v.y = 0; } }
    if (P.p.y <= 0) { P.p.y = 0; P.gr = true; P.v.y = 0; }
    if (wasG && !P.gr && P.v.y <= 0 && !dash) { let y = 0; for (const b of near(P.p.x, P.p.z)) if (b.on && inside(P.p, b) && b.y1 <= P.p.y + .01 && b.y1 > y) y = b.y1; if (P.p.y - y < .35) { P.p.y = y; P.gr = true; P.v.y = 0; } }
    if (P.gr && !wasG) { if (P === me && fall < -3.5) { Snd.land(-fall / 14); land = Math.min(1, -fall / 17); } if (fall < -14.5) hurt(P, Math.min(80, (-fall - 14.5) * 9), P.id, 0, 0, 6); }
  }
  P.p.x = clamp(P.p.x, -EDGE, EDGE); P.p.z = clamp(P.p.z, -EDGE, EDGE);
  if ((I.x || I.z) && !P.bot && now() > (P.ladT || 0)) for (const L of ladders) { const dx = P.p.x - L.x, dz = P.p.z - L.z; if (dx * dx + dz * dz < .85 && P.p.y < L.top - .3 && -(I.x * L.nx + I.z * L.nz) > .55) { P.climb = L; P.v.set(0, 0, 0); if (P === me) Snd.step('metal', 1); break; } }
  roadkill(P);
}
const traf = RIGS.map(() => ({ x: 0, z: 999, dx: 0, dz: 1 })); let trafT = -1;
function trafficNow() { if (trafT === G.t) return; trafT = G.t; TRAFFIC.forEach((c, i) => { traf[i] = trafficAt(c, G.t); if (!c.l) c.v = lane0(G.t).v; }); PCARS.forEach((c, i) => { traf[TRAFFIC.length + i] = c; }); }
function bumped(P, t, half, wide, v, dmg, how = 5) { const rx = P.p.x - t.x, rz = P.p.z - t.z, f = rx * t.dx + rz * t.dz, s = rx * t.dz - rz * t.dx; if (Math.abs(f) > half + .4 || Math.abs(s) > wide + .36) return false; const front = f > half * .55 && Math.abs(s) < wide + .1, sd = Math.sign(s) || 1; if (v < 2.5) { const o = half + .4 - Math.abs(f), w = wide + .37 - Math.abs(s); if (o < w) { const q = Math.sign(f) || 1; P.p.x += t.dx * q * o; P.p.z += t.dz * q * o; } else { P.p.x += sd * t.dz * w; P.p.z -= sd * t.dx * w; } return true; } if (front && now() > P.car) { P.car = now() + 1.1; P.v.set(t.dx * v * 1.1 + sd * t.dz * 3, 4.6, t.dz * v * 1.1 - sd * t.dx * 3); P.p.y += .1; P.gr = false; if (P === me) { Snd.thud(); shake = 1; } hurt(P, dmg, P.id, 0, 0, how); } const out = wide + .37 - Math.abs(s); if (!front) { P.p.x += sd * t.dz * out; P.p.z -= sd * t.dx * out; } return true; }
function roadkill(P) { // traffic does not brake
  if (G.phase !== 'play' || P.dead || P.out) return; Ride.bump(P); trafficNow(); if (P.p.y < 1.4) for (let i = 0; i < traf.length; i++) { const t = traf[i]; if (Math.abs(t.x - P.p.x) < 4 && Math.abs(t.z - P.p.z) < 4 && bumped(P, t, RIGS[i].half, .95, RIGS[i].v, RIGS[i].pol ? Math.min(30, RIGS[i].v * 2) : 34)) return; }
  if (G.truckHp > 0 && P.p.y < 2.8) { const t = truckAt(G.t); if (Math.abs(t.x - P.p.x) < 5 && Math.abs(t.z - P.p.z) < 5) bumped(P, t, 3.1, 1.2, lane0(G.t).v, 40); }
  if (Math.abs(P.p.x - ELX) < 1.7 && P.p.y > ELY - .6 && P.p.y < ELY + 3 && Math.abs(P.p.z - metro.z) < 24 && metro.v > .12) hurt(P, 200, P.id, 0, 0, 7);
}
function dash(P, dx, dz) { if (P.dashCd > now() || P.dead || P.climb || P.mant) return false; const l = Math.hypot(dx, dz) || 1; P.dashT = now() + .17; P.dashCd = now() + 3; P.v.set(dx / l * 17, Math.max(P.v.y, 1.2), dz / l * 17); P.picked = new Set(); if (P === me) { Snd.dash(); fovKick = 1; } return true; }
function dashPick(P) { if (P.dashT < now() || !P.picked) return; for (const O of players.values()) if (O !== P && !gone(O) && !P.picked.has(O.id)) { const q = at(O); if (Math.hypot(q.x - P.p.x, q.z - P.p.z) < 1.5 && Math.abs(q.y - P.p.y) < 1.7) { P.picked.add(O.id); if (O.carry > 0) emit(P, ['pp', O.id]); } } }

// ---------- shooting ----------
const NRM = V(0, 0, 0);
function rayBox(o, d, b, n) { let a = 0, z = 1e9, ax = 0, sg = 1; for (let i = 0; i < 3; i++) { const k = i ? i > 1 ? 'z' : 'y' : 'x', l = i ? i > 1 ? b.z0 : b.y0 : b.x0, h = i ? i > 1 ? b.z1 : b.y1 : b.x1, v = 1 / (d[k] || 1e-9); let t0 = (l - o[k]) * v, t1 = (h - o[k]) * v, s = -1; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; s = 1; } if (t0 > a) { a = t0; ax = i; sg = s; } if (t1 < z) z = t1; if (a > z) return 1e9; } if (n) { n.set(ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0); } return a; }
// the rides are not in the grid: they move, so a bullet is tested against the model itself, wherever it is at that moment
const Ride = (() => {
  const cut = gs => { // triangles sorted into one-metre slices, so a shot only looks at the few it can touch
    const S = new Map(); gs.forEach((g, gl) => { if (!g) return; const P = g.attributes.position, ix = g.index?.array, n = ix ? ix.length : P.count; for (let i = 0; i < n; i += 3) { const v = []; for (let k = 0; k < 3; k++) { const j = ix ? ix[i + k] : i + k; v.push(P.getX(j), P.getY(j), P.getZ(j)); } const k = Math.floor((v[2] + v[5] + v[8]) / 3) * 2 + gl; let q = S.get(k); if (!q) S.set(k, q = { gl, v: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }); for (let c = 0; c < 9; c++) q.v.push(v[c]); for (let c = 0; c < 9; c += 3) { q.x0 = Math.min(q.x0, v[c]); q.x1 = Math.max(q.x1, v[c]); q.y0 = Math.min(q.y0, v[c + 1]); q.y1 = Math.max(q.y1, v[c + 1]); q.z0 = Math.min(q.z0, v[c + 2]); q.z1 = Math.max(q.z1, v[c + 2]); } } });
    return [...S.values()].map(q => (q.v = new Float32Array(q.v), q)); }, C_ = {}, model = n => C_[n] ||= cut([carGeo(n), carGeo(n, 'glass')]);
  // [model, place along the ride, turned round]
  const R = [[['helibody', 0, 1]], [['boxcar', 0, 1], ['boxcar', 12.9, 1], ['loco', -13.6, -1]], [['boat', 0, 1]], [-22.5, -7.5, 7.5, 22.5].map(z => ['coach', z, 1])].map((L, i) => { const r = { ride: i, low: 1, parts: L.map(([n, z, f]) => ({ S: model(n), z, f })), x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, M: new THREE.Matrix4(), I: new THREE.Matrix4(), t: -1 }; for (const p of r.parts) for (const q of p.S) { r.x0 = Math.min(r.x0, -q.x1, q.x0); r.x1 = Math.max(r.x1, -q.x0, q.x1); r.y0 = Math.min(r.y0, q.y0); r.y1 = Math.max(r.y1, q.y1); r.z0 = Math.min(r.z0, p.z + (p.f > 0 ? q.z0 : -q.z1)); r.z1 = Math.max(r.z1, p.z + (p.f > 0 ? q.z1 : -q.z0)); } return r; });
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), lo = V(0, 0, 0), ld = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), N = V(0, 0, 0);
  function pose(r) { // where it is now, from the shared clock
    const i = r.ride, e = G.ex[i]; if (r.t === G.t && (!e || r.st === e.st)) return r; r.t = G.t; r.st = e?.st; let q; if (i === 3) q = { x: ELX, y: ELY + .24, z: metroZ(G.t), rx: 0, ry: Math.PI }; else { const { ph, k } = exPh(i); r.ph = ph; r.k = k; q = [heliAt, trainAt, boatAt][i](ph, k); } r.q = q; r.M.makeRotationFromEuler(E.set(q.rx || 0, q.ry || 0, 0, 'YXZ')).setPosition(q.x, q.y, q.z); r.I.copy(r.M).invert(); return r; }
  function tri(S, o, d, max) { let bt = max, hit = 0; for (const s of S) { if (rayBox(o, d, s) > bt) continue; const A = s.v; for (let i = 0; i < A.length; i += 9) { const ax = A[i], ay = A[i + 1], az = A[i + 2], e1 = A[i + 3] - ax, e2 = A[i + 4] - ay, e3 = A[i + 5] - az, f1 = A[i + 6] - ax, f2 = A[i + 7] - ay, f3 = A[i + 8] - az, px = d.y * f3 - d.z * f2, py = d.z * f1 - d.x * f3, pz = d.x * f2 - d.y * f1, det = e1 * px + e2 * py + e3 * pz; if (det < 1e-9 && det > -1e-9) continue; const iv = 1 / det, tx = o.x - ax, ty = o.y - ay, tz = o.z - az, u = (tx * px + ty * py + tz * pz) * iv; if (u < 0 || u > 1) continue; const qx = ty * e3 - tz * e2, qy = tz * e1 - tx * e3, qz = tx * e2 - ty * e1, v = (d.x * qx + d.y * qy + d.z * qz) * iv; if (v < 0 || u + v > 1) continue; const k = (f1 * qx + f2 * qy + f3 * qz) * iv; if (k > .001 && k < bt) { bt = k; hit = 1; tri.gl = s.gl; N.set(e2 * f3 - e3 * f2, e3 * f1 - e1 * f3, e1 * f2 - e2 * f1); } } } return hit ? bt : 1e9; }
  function ray(o, d, max, n) { // -> the ride that stops it (with .d how far and .gl glass), or null
    let best = null, bt = max; for (const r of R) { pose(r); if (r.q.d > 420 || r.q.h > 170) continue; lo.copy(o).applyMatrix4(r.I); ld.copy(d).transformDirection(r.I); if (rayBox(lo, ld, r) >= bt) continue; for (const p of r.parts) { a.set(lo.x * p.f, lo.y, (lo.z - p.z) * p.f); b.set(ld.x * p.f, ld.y, ld.z * p.f); const k = tri(p.S, a, b, bt); if (k >= bt) continue; bt = k; best = r; r.gl = tri.gl; if (N.dot(b) > 0) N.negate(); n.set(N.x * p.f, N.y, N.z * p.f).transformDirection(r.M); } } if (best) best.d = bt; return best; }
  // walking into them. the helicopter stands at an angle, so its cabin and tail are turned boxes: [half width, z0, z1, y0, y1]
  const HB = [[1.06, -2.3, 3.35, 0, 3.4], [.2, -7, -2.3, 1.5, 3.6]], inHeli = (x, z, y, m) => { const q = pose(R[0]).q, c = Math.cos(q.ry), s = Math.sin(q.ry), X = x - q.x, Z = z - q.z, lx = X * c - Z * s, lz = X * s + Z * c, ly = y - q.y; for (const b of HB) if (Math.abs(lx) < b[0] + m && lz > b[1] - m && lz < b[2] + m && ly + TALL > b[3] && ly < b[4]) return { b, lx, lz, c, s }; return null; };
  let was = true; function step() { // the train's boxes go when it pulls out, and so do the bullet holes
    for (let i = 0; i < 3; i++) { const r = pose(R[i]), away = r.ph > 1; if (away && !r.off) Bits.unmark('ride' + i); r.off = away; } const t = R[1], on = t.ph < 2 || (t.ph === 2 && t.k < .8); if (on !== was) { was = on; for (const b of trainSolid) b.on = on; } }
  function bump(P) { step(); const h = Math.abs(P.p.x - EXO[0].x) < 60 && Math.abs(P.p.z - EXO[0].z) < 60 && inHeli(P.p.x, P.p.z, P.p.y, RAD); if (h) { const { b, lx, lz, c, s } = h, w = b[0] + RAD, sx = Math.sign(lx) || 1, ox = w - Math.abs(lx), o0 = lz - b[1] + RAD, o1 = b[2] + RAD - lz; let nx = 0, nz = 0, o; if (ox <= o0 && ox <= o1) { nx = sx; o = ox; } else if (o1 < o0) { nz = 1; o = o1; } else { nz = -1; o = o0; } const X = nx * c + nz * s, Z = nz * c - nx * s, v = P.v.x * X + P.v.z * Z; P.p.x += X * o; P.p.z += Z * o; if (v < 0) { P.v.x -= X * v; P.v.z -= Z * v; } P.bump = now(); }
    const t = R[1]; if (!was && P.p.y < 1.45 && Math.abs(P.p.x - t.q.x) < 2.2 && Math.abs(P.p.z - t.q.z + .8) < 21) { const v = Math.abs(t.q.v); bumped(P, { x: t.q.x, z: t.q.z - .8, dx: 0, dz: Math.sign(t.q.v) || -1 }, 20.2, 1.5, Math.min(13, v), Math.min(200, v * 9), 7); } }
  return { R, ray, pose, step, bump, under: (x, z) => !!inHeli(x, z, .2, .75) };
})();
let rayId = 0; const hitB = { b: null };
function wallDist(o, d, max, see) { // walk the grid so long shots stay cheap
  rayId++; let t = max; hitB.b = null; if (d.y < -.0001) { let g = -o.y / d.y; if (Math.abs(o.x + d.x * g) > 161 || Math.abs(o.z + d.z * g) > 160.5) g = (-2.35 - o.y) / d.y; if (g < t) { t = g; NRM.set(0, 1, 0); } } const n = V(0, 0, 0); let cx = Math.floor(o.x / CELL), cz = Math.floor(o.z / CELL); const sx = d.x > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1, ix = 1 / (Math.abs(d.x) || 1e-9), iz = 1 / (Math.abs(d.z) || 1e-9); let tx = (d.x > 0 ? (cx + 1) * CELL - o.x : o.x - cx * CELL) * ix, tz = (d.z > 0 ? (cz + 1) * CELL - o.z : o.z - cz * CELL) * iz, e = 0;
  for (let q = 0; q < 90 && e <= t; q++) { const L = grid.get(cx * 1000 + cz) || grid.big; for (const b of L) { if (b.ray === rayId || !b.on || b.wall || b.see) continue; b.ray = rayId; const k = rayBox(o, d, b, n); if (k < t) { t = k; NRM.copy(n); hitB.b = b; } } if (tx < tz) { e = tx; tx += CELL * ix; cx += sx; } else { e = tz; tz += CELL * iz; cz += sz; } } const r = Ride.ray(o, d, t, n); if (r) { t = r.d; NRM.copy(n); hitB.b = r; } return t;
}
const power = P => 1 + P.up[3] * .08, reloadT = P => gunOfP(P).rl * (1 - P.up[3] * .08);
const isLow = P => P.flags & F.SLIDE || P.cr && !P.dead, eyeY = P => isLow(P) ? 1.08 : 1.62; // sliding or crouched: a smaller target
const spread = P => { const g = gunOfP(P), v = Math.hypot(P.v.x, P.v.z); return lerp(g.hip * (1 + v * .07 + (P.gr ? 0 : .8)), g.ads * (1 + v * .1), P.ads) * (1 + P.heat * .8); };
function shotDir(yaw, pitch, s) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * s; return V(0, 0, -1).applyEuler(new THREE.Euler(pitch + Math.sin(a) * r, yaw + Math.cos(a) * r, 0, 'YXZ')); }
function fireGun(P, yaw, pitch) { // returns where each pellet ended, for effects
  const g = gunOfP(P), o = V(P.p.x, P.p.y + eyeY(P), P.p.z), n = g.pel || 1, s = spread(P), ends = [], dmg = new Map(), broke = new Map(); let sf = -1, tk = false; P.shotAt = now(); P.sc = P.sc + 1 & 255; P.heat = Math.min(1, P.heat + g.rec * 7); P.ammo[P.gun]--; P.safeT = Math.min(P.safeT, now());
  const q0 = G.truckHp > 0 ? truckAt(G.t) : null, al = q0 && Math.abs(q0.dx) > .7;
  for (let i = 0; i < n; i++) { const d = shotDir(yaw, pitch, s); let t = wallDist(o, d, g.far), nr = NRM.clone(), hit = null, head = 0, si = -1, tr = false; const wb = hitB.b;
    for (let k = 0; k < safes.length; k++) { const f = safes[k]; if (f.hp > 0 && Math.abs(f.x - o.x) < g.far && Math.abs(f.z - o.z) < g.far) { const w = rayBox(o, d, { x0: f.x - .55, x1: f.x + .55, y0: f.y, y1: f.y + 1.35, z0: f.z - .55, z1: f.z + .55 }); if (w <= t + .15) { t = Math.min(t, w); si = k; } } }
    if (q0) { const w = rayBox(o, d, { x0: q0.x - (al ? 3.1 : 1.22), x1: q0.x + (al ? 3.1 : 1.22), y0: .3, y1: 2.8, z0: q0.z - (al ? 1.22 : 3.1), z1: q0.z + (al ? 1.22 : 3.1) }); if (w < t) { t = w; tr = true; si = -1; } }
    const cr = Hit.carRay(o, d, t); if (cr) { t = cr.t; nr = cr.n; si = -1; tr = false; }
    for (const O of P.cop ? players.values() : [...players.values(), ...Police.live()]) { if (O === P || gone(O)) continue; const q = at(O), sl = isLow(O); if (Math.hypot(q.x - o.x, q.z - o.z) > g.far + 2) continue; const hb = rayBox(o, d, { x0: q.x - .17, x1: q.x + .17, y0: q.y + (sl ? .95 : 1.5), y1: q.y + (sl ? 1.35 : 1.86), z0: q.z - .17, z1: q.z + .17 }), bb = rayBox(o, d, { x0: q.x - .34, x1: q.x + .34, y0: q.y, y1: q.y + (sl ? 1 : 1.52), z0: q.z - .34, z1: q.z + .34 }), w = Math.min(hb, bb); if (w < t) { t = w; hit = O; head = hb <= bb + .05 ? 1 : 0; tr = false; si = -1; } }
    const e = o.clone().addScaledVector(d, t), L = Hit.trace(o, d, t, !!hit); if (cr && !hit) L.push(cr); if (!hit || L.length) Hit.tally(broke, L, g.dmg * power(P) * (P.bot ? .6 : 1)); ends.push({ e, n: nr, hit, sky: t >= g.far - .01, metal: tr || si >= 0, b: wb, t, d, o, L }); const fall = g.pel ? clamp(1.25 - t / g.far, .15, 1) : clamp(1.35 - t / g.far * .8, .5, 1), dm = g.dmg * power(P) * fall * (head ? 1.7 : 1) * (P.cop ? .36 : P.bot ? .62 : 1) * (P.sil ? .9 : 1);
    if (hit) { const h = dmg.get(hit) || dmg.set(hit, { d: 0, head: 0, dir: d }).get(hit); h.d += dm; h.head |= head; } else if (si >= 0) { sf = si; dmg.set('sf', (dmg.get('sf') || 0) + g.dmg * power(P)); } else if (tr) { tk = true; dmg.set('tk', (dmg.get('tk') || 0) + g.dmg * power(P)); } }
  let hits = null; for (const [O, h] of dmg) { if (O === 'sf') emit(P, ['sf', sf, Math.round(h)]); else if (O === 'tk') emit(P, ['tk', Math.round(h)]); else if (O.cop) { emit(P, ['kh', O.slot, Math.round(h.d), Math.round(h.dir.x * 100), Math.round(h.dir.z * 100), h.head]); hits = h; } else { emit(P, ['h', O.id, Math.round(h.d), Math.round(h.dir.x * 100), Math.round(h.dir.z * 100), h.head]); hits = h; } }
  Hit.tell(P, broke); if (!P.cop) Stealth.shot(P); return { ends, hits, sf, tk };
}
function gunTick(P, dt) { P.heat = Math.max(0, P.heat - dt * 2.4); if (P.rl > 0) { P.rl -= dt / P.rlD; if (P.rl <= 0) { P.rl = 0; const g = gunOfP(P), i = P.gun, n = i ? Math.min(g.mag - P.ammo[i], P.spare[i]) : g.mag - P.ammo[i]; P.ammo[i] += n; if (i) P.spare[i] -= n; } } }
function reload(P) { const g = gunOfP(P), i = P.gun; if (P.rl > 0 || P.ammo[i] >= g.mag || (i && P.spare[i] <= 0) || P.dead) return false; P.rlD = reloadT(P); P.rl = 1; if (P === me) Snd.reload(GUNS[i], P.rlD); return true; }
function wield(P, i) { if (!owns(P, i) || P.gun === i) return false; P.gun = i; P.rl = 0; P.drawT = now() + .32; if (P === me) { Snd.draw(); keep(); } return true; }

// ---------- getting the money out ----------
const inExit = (P, i) => { const e = EXITS[i], q = at(P); return Math.hypot(q.x - e.x, q.z - e.z) < e.r && q.y < 3; };
const shutFor = t0 => ROUND - t0 < LAST + 12 ? 24 : SHUT;
function exPh(i) { const e = G.ex[i], d = G.t - e.t; if (e.st === 1) return { ph: 1, k: clamp(d / callT(e), 0, 1) }; if (e.st === 2) { const s = shutFor(e.t); return d < s - RETURN ? { ph: 2, k: d } : { ph: 3, k: Math.max(0, s - d) }; } return { ph: 0, k: 0 }; }
const QUIET = 30, callT = e => e.q ? QUIET : ALARM; // a quiet pick-up takes longer, but nobody hears it
const exLeft = i => { const e = G.ex[i], d = G.t - e.t; return e.st === 1 ? callT(e) - d : e.st === 2 ? shutFor(e.t) - d : 0; };
function setEx(i, st, t, by, q = 0) { const e = G.ex[i], old = e.st, oq = e.q; if (old === st && Math.abs(e.t - t) < .01 && !oq === !q) return; e.st = st; e.t = t; e.q = q; if (by !== undefined) e.by = by; if (st !== old) exChange(i, old, st, e.by, oq); else if (st === 1 && oq && !q) alarmAt(i, e.by); }
function alarmAt(i, by) { if (!started) return; const E = EXITS[i], S = players.get(by); UI.feed([...(S ? [S] : []), 'set off the alarm at the ' + E.t], 'alarm'); Snd.siren(i, true); if (S && mine(S)) Stealth.alarm(S, E.x, E.z, 7, { add: .4, min: 1 }); if (S !== me) UI.note('Alarm at the ' + E.t, 'Someone is leaving with a bag of cash'); else UI.note('Alarm triggered', `Hold the ${E.t} for ${Math.ceil(exLeft(i))} seconds`); }
function exChange(i, old, st, by, oq) { // runs on every machine
  const E = EXITS[i], qt = G.ex[i].q; if (st === 1) { if (!qt) alarmAt(i, by); else if (started && by === me?.id) UI.note('Quiet pick-up', `Stay low for ${QUIET} seconds and nobody will know`); }
  if (old === 1 && st !== 1) Snd.siren(i, false); if (old === 1 && st === 0 && started && !oq) UI.feed(['Extraction called off at the ' + E.t]);
  if (old === 1 && st === 2) for (const P of players.values()) if (mine(P) && !gone(P) && P.carry > 0 && inExit(P, i)) cashOut(P, i);
}
function cashOut(P, i) { // extracting means leaving the city: the money is yours and your seat is free
  const c = P.carry, amt = Math.round(c * (1 + bonusFor(P))); P.bagC = c; P.carry = 0; P.combo = 0; P.bank += amt; P.score += amt; P.outs++; P.out = now(); P.goal = null; emit(P, ['bk', amt, i]);
  if (P === me) { save.life += amt; save.outs = (save.outs || 0) + 1; if (amt > (save.haul || 0)) save.haul = amt; keep(); Snd.bank(amt >= 5000); UI.out(amt, c); bills(P.p.x, 2.4, P.p.z, Math.min(80, 16 + amt / 200 | 0), 6, 7); shake = Math.max(shake, .25); Goals.on('out', 1); Goals.on('haul', amt, true); getaway(i, amt, c); }
}
const GHOST = .15, bonusFor = P => bonusOf(P.carry) + (P.star || !P.carry ? 0 : GHOST); // never wanted: a bit extra
function exHost(dt) { for (let i = 0; i < EXITS.length; i++) { const e = G.ex[i]; if (e.st === 2) { if (G.t - e.t >= shutFor(e.t)) setEx(i, 0, G.t); continue; } let any = null; for (const P of players.values()) if (!gone(P) && P.carry > 0 && inExit(P, i)) { any = P; break; }
  if (e.st === 0) { e.w = any ? (e.w || 0) + dt : 0; if (any && e.w > .7 && G.t < ROUND - 2) { e.w = 0; e.empty = 0; let q = 1; for (const P of players.values()) if (!gone(P) && inExit(P, i) && !P.cr) q = 0; setEx(i, 1, G.t, any.id, q); } } else if (e.st === 1) { e.empty = any ? 0 : (e.empty || 0) + dt; if (e.empty > GIVEUP) { e.empty = 0; e.w = -2; setEx(i, 0, G.t); } else if (G.t - e.t >= callT(e)) setEx(i, 2, G.t); else if (e.q) for (const P of players.values()) { const lo = P.exSc; P.exSc = P.sc; if (gone(P) || !inExit(P, i)) continue; const v = mine(P) ? P.v : P.vv; if (!P.cr && Math.hypot(v.x, v.z) > 3.4 || lo !== undefined && lo !== P.sc && !P.sil) { setEx(i, 1, G.t - (ALARM - Math.min(ALARM, exLeft(i))), P.id, 0); break; } } } } }

// ---------- health, income, doors: run by each player's owner ----------
function upkeep(P, dt) {
  Police.track(P, dt); const T = now(); if (P.out) return; if (P.dead) { if (T > P.dead) { spawn(P, true); if (P === me) UI.dead(false); } return; } if (G.phase !== 'play') return; const r = roomAt(P.p.x, P.p.y, P.p.z); if (r !== P.room) { P.room = r; if (P === me) UI.room(r); }
  if ((T - P.hurtAt > 5 || r?.k === 'safe') && P.hp < 100) P.hp = Math.min(100, P.hp + (r?.k === 'safe' ? 45 : 14) * dt); if (P.combo && T > P.comboT) P.combo = 0;
  if (P.up[5]) { P.incT = (P.incT || 0) + dt; if (P.incT > 1) { P.incT -= 1; P.bank += INCOME[P.up[5]]; } }
  if (!vaultOpenAt(G.t) && Math.abs(P.p.x) < 5.9 && Math.abs(P.p.z) < 5.9 && P.p.y < 5) { const k = Math.abs(P.p.x) > Math.abs(P.p.z); P.p.set(k ? Math.sign(P.p.x) * 9 : clamp(P.p.x, -2, 2), .3, k ? clamp(P.p.z, -2, 2) : (Math.sign(P.p.z) || 1) * 9); P.v.set(0, 3, 0); P.path = null; if (P === me) UI.note('Locked out', 'Security threw you out of the Vault'); }
  gunTick(P, dt);
}
const setFlags = P => { P.flags = (P.gr ? 0 : F.AIR) | (P.sliding ? F.SLIDE : 0) | (P.dashT > now() ? F.DASH : 0) | (P.dead ? F.DEAD : 0) | (P.aiming ? F.AIM : 0) | (P.climb ? F.CLIMB : 0) | (P.safeT > now() ? F.SAFE : 0) | (P.rl > 0 ? F.RELOAD : 0) | (P.sprinting ? F.SPRINT : 0) | (P.room ? F.ROOM : 0) | (P.out ? F.OUT : 0) | (P.job ? F.JOB : 0) | starsOf(P) << 12 | (P.cuff ? F.CUFF : 0); };
