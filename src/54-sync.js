// ---------- keeping every browser in step ----------
const REC = 23, clean = (s, n = 14) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, n);
const metaOf = P => [P.id, P.name, P.look, P.skin, P.bot ? 1 : 0, P.lvl];
function setMeta(m) { if (!Array.isArray(m) || !(m[0] >= 0 && m[0] < MAXP)) return null; const id = m[0] | 0; let P = players.get(id); if (P === me) return P; if (P && P.bot !== !!m[4]) { dropPlayer(id); P = null; } P ||= add(newPlayer(id, '', !!m[4])); P.name = clean(m[1]) || 'Player'; P.look = clamp(m[2] | 0, 0, LOOKS.length - 1); P.skin = clamp(m[3] | 0, 0, SKINS.length - 1); P.lvl = clamp(m[5] | 0, 1, 999); P.seen = now(); return P; }
function writeP(d, o, P) { d.setUint8(o, P.id); d.setInt16(o + 1, Math.round(P.p.x * 200)); d.setInt16(o + 3, Math.round(P.p.y * 200)); d.setInt16(o + 5, Math.round(P.p.z * 200)); d.setInt16(o + 7, Math.round(angDiff(0, P.yaw) * 10000)); d.setInt8(o + 9, Math.round(clamp(P.pitch, -1.55, 1.55) * 80)); d.setUint8(o + 10, clamp(Math.round(P.hp), 0, 255)); d.setUint16(o + 11, P.flags); d.setUint8(o + 13, P.gun | P.skin << 3 | (P.cr ? 64 : 0) | (P.sil ? 128 : 0)); d.setUint8(o + 14, P.sc); d.setUint32(o + 15, clamp(Math.round(P.carry), 0, 4e9)); d.setUint32(o + 19, clamp(Math.round(P.score), 0, 4e9)); }
function readP(d, o, P) {
  const T = now(), f = d.getUint16(o + 11), was = P.flags & F.DEAD, x = d.getInt16(o + 1) / 200, y = d.getInt16(o + 3) / 200, z = d.getInt16(o + 5) / 200, yaw = d.getInt16(o + 7) / 10000, pitch = d.getInt8(o + 9) / 80; if (was && !(f & F.DEAD)) P.snaps.length = 0; P.hp = d.getUint8(o + 10); P.flags = f; P.gun = Math.min(4, d.getUint8(o + 13) & 7); P.skin = Math.min(SKINS.length - 1, d.getUint8(o + 13) >> 3 & 7); P.cr = !!(d.getUint8(o + 13) & 64); P.sil = d.getUint8(o + 13) >> 7; const sc = d.getUint8(o + 14), n = sc - P.sc & 255; if (P.synced && n < 40) P.shots = Math.min(4, (P.shots || 0) + n); P.sc = sc; P.synced = true; P.carry = d.getUint32(o + 15); P.score = d.getUint32(o + 19); P.dead = f & F.DEAD ? 1e12 : 0; P.seen = T;
  P.snaps.push({ t: T, x, y, z, yaw, pitch }); if (P.snaps.length > 14) P.snaps.shift(); P.p.set(x, y, z); P.yaw = yaw; P.pitch = pitch;
}
const binOne = () => { const b = new ArrayBuffer(1 + REC), d = new DataView(b); d.setUint8(0, 1); writeP(d, 1, me); return b; };
function binAll() { const L = [...players.values()], b = new ArrayBuffer(6 + REC * L.length + Police.size()), d = new DataView(b); d.setUint8(0, 2); d.setUint8(1, L.length); d.setUint32(2, Math.round(G.t * 1000)); L.forEach((P, i) => writeP(d, 6 + i * REC, P)); Police.write(d, 6 + REC * L.length); return b; }

// world: sent whole when someone joins, then only what changed
const shL = new Int16Array(slots.length), shD = new Set(); let shE = '', shS = '', shT = -1, shX = '', shH = -9;
const code = s => s.alive ? s.gen : -1 - s.gen, sStr = () => safes.map(s => s.hp > 0 ? 1 : 0).join(''), exArr = () => G.ex.map(e => [e.st, Math.round(e.t * 100), e.by ?? -1, e.q ? 1 : 0]), dArr = d => [d.id, R10(d.x), R10(d.y), R10(d.z), d.v];
const worldFull = () => ({ f: 1, h: G.phase === 'end' ? 2 : 1, t: Math.round(G.t * 1000), r: G.round, s: G.seed, L: slots.map(s => String.fromCharCode((s.alive ? 97 : 65) + s.gen)).join(''), S: sStr(), E: Earn.str(), T: Math.round(G.truckHp), D: [...G.drops.values()].flatMap(dArr), X: exArr(), H: me?.id ?? -1, K: G.hall.map(h => [h.n, h.l, h.v, h.k]), B: Hit.full() });
function worldDelta() { const w = {}; let any = false; const l = []; slots.forEach((s, i) => { const c = code(s); if (c !== shL[i]) { shL[i] = c; l.push(i, c); } }); if (l.length) w.l = l; const D = [], R = []; for (const d of G.drops.values()) if (!shD.has(d.id)) { shD.add(d.id); D.push(...dArr(d)); } for (const id of shD) if (!G.drops.has(id)) { shD.delete(id); R.push(id); } if (D.length) w.D = D; if (R.length) w.R = R; const S = sStr(), T = Math.round(G.truckHp), X = JSON.stringify(exArr()); if (S !== shS) w.S = shS = S; const E = Earn.str(); if (E !== shE) w.E = shE = E; if (T !== shT) w.T = shT = T; if (X !== shX) { shX = X; w.X = exArr(); } const bk = Hit.delta(); if (bk) w.B = bk; const hs = me?.id ?? -1; if (hs !== shH) w.H = shH = hs; for (const k in w) any = true; return any ? w : null; }
function applyWorld(w) {
  if (!w || typeof w !== 'object') return; if (Number.isFinite(w.H)) Net.hostSeat = w.H; if (w.f) { const fresh = w.r !== G.round || w.s !== G.seed, ph = w.h === 2 ? 'end' : 'play'; if (fresh) { clearWorld(); G.round = w.r; G.seed = w.s; } if (G.phase !== ph) G.phase = ph; G.t = w.t / 1000; if (Array.isArray(w.K)) G.hall = w.K.slice(0, 12).map(h => ({ n: clean(h[0]) || 'Player', l: clamp(h[1] | 0, 0, LOOKS.length - 1), v: +h[2] || 0, k: h[3] | 0 })); if (typeof w.L === 'string') slots.forEach((s, i) => { const c = w.L.charCodeAt(i); if (!(c >= 65)) return; s.alive = c >= 97; s.gen = c - (c >= 97 ? 97 : 65); }); if (fresh && ph === 'play' && me) resetFor(me); for (const id of [...G.drops.keys()]) G.drops.delete(id); }
  if (w.B) Hit.apply(w.B, !!w.f); if (Array.isArray(w.l)) for (let i = 0; i + 1 < w.l.length; i += 2) { const s = slots[w.l[i]], c = w.l[i + 1]; if (s) { s.alive = c >= 0; s.gen = c >= 0 ? c : -1 - c; } }
  if (Array.isArray(w.D)) for (let i = 0; i + 4 < w.D.length; i += 5) { const id = w.D[i]; G.drops.set(id, { id, x: w.D[i + 1] / 10, y: w.D[i + 2] / 10, z: w.D[i + 3] / 10, v: w.D[i + 4], born: now(), seen: now() }); G.dropId = Math.max(G.dropId, id + 1); } if (Array.isArray(w.R)) for (const id of w.R) G.drops.delete(id);
  if (typeof w.S === 'string') safes.forEach((s, i) => { const up = w.S[i] === '1'; if (up !== s.hp > 0) s.hp = up ? SAFEHP : 0; }); if (typeof w.E === 'string') Earn.apply(w.E, !!w.f); if (Number.isFinite(w.T)) G.truckHp = w.T; if (Array.isArray(w.X)) w.X.forEach((e, i) => { if (G.ex[i]) setEx(i, e[0], e[1] / 100, e[2] < 0 ? undefined : e[2], e[3] ? 1 : 0); });
}

// ---------- host side ----------
const freeSeat = want => { if (want >= 0 && want < HUMANS && !players.has(want)) return want; for (let s = 0; s < HUMANS; s++) if (!players.has(s)) return s; return -1; };
const humans = () => [...players.values()].filter(P => !P.bot);
Net.onLink = () => {};
Net.onText = (L, m) => {
  if (Net.host) {
    if (m[0] === 'ask') { L.send(JSON.stringify(['room', HUMANS - humans().length])); return; }
    if (m[0] === 'hi') { if (L.seat != null) return; if (m[1] !== NETV) { L.send('["full"]'); return; } const want = m[3] | 0, old = players.get(want); if (old && !old.bot && old !== me && old.link !== L && now() - old.seen > 1.5 && old.name === clean(m[2]?.[1])) dropPlayer(want); const s = freeSeat(m[3] ?? -1); if (s < 0) { L.send('["full"]'); setTimeout(() => L.close(), 800); return; }
      const mt = Array.isArray(m[2]) ? [...m[2]] : []; mt[0] = s; mt[4] = 0; const P = setMeta(mt); if (!P) return; P.link = L; L.seat = s; L.ct = 0; L.send(JSON.stringify(['wel', s, [...players.values()].map(metaOf), worldFull()])); Net.all(['p', metaOf(P)], L); if (started) UI.feed([P, 'joined']); return; }
    const S = players.get(L.seat); if (!S) return;
    if (m[0] === 'e' && typeof m[2] === 'string') { const T = now(); if (T > (L.wT || 0)) { L.wT = T + 1; L.wN = 0; } if (++L.wN > 90) return; if (m[2] === 'ch') { if (T < L.ct) return; L.ct = T + .8; m[3] = clean(m[3], 80); } m[1] = L.seat; try { onEvent(L.seat, m.slice(2), false); } catch (x) { console.warn(x); } Net.all(m, L); }
    else if (m[0] === 'm' && Array.isArray(m[1])) { m[1][0] = L.seat; m[1][4] = 0; const P = setMeta(m[1]); if (P) Net.all(['p', metaOf(P)], L); }
  } else if (m[0] === 'e') { if (m[1] === me?.id && m[2] !== 'x') return; try { onEvent(m[1], m.slice(2), false); } catch (x) { console.warn(x); } }
  else if (m[0] === 'w') applyWorld(m[1]); else if (m[0] === 'p') { const n = !players.has(m[1]?.[0]), P = setMeta(m[1]); if (n && P && !P.bot && started) UI.feed([P, 'joined']); }
  else if (m[0] === 'x') { const P = players.get(m[1]); if (P && P !== me) { if (!P.bot && !P.gotOut) UI.feed([P, 'left']); dropPlayer(m[1]); } } else if (m[0] === 'go') connect(Net.room, m[1] | 0, true);
};
Net.onBin = (L, b) => {
  const d = new DataView(b); if (b.byteLength < 1 + REC) return;
  if (Net.host) { if (d.getUint8(0) !== 1 || L.seat == null) return; const P = players.get(L.seat); if (P && P !== me) readP(d, 1, P); return; }
  if (d.getUint8(0) !== 2) return; const n = d.getUint8(1), t = d.getUint32(2) / 1000; if (b.byteLength < 6 + n * REC) return; const e = t - G.t; if (Math.abs(e) > .6) G.t = t; else G.t += e * .1;
  for (let i = 0; i < n; i++) { const o = 6 + i * REC, id = d.getUint8(o); if (id === me?.id) continue; const P = players.get(id); if (P) readP(d, o, P); }
  Police.read(d, 6 + n * REC);
};
Net.onGone = L => { const P = players.get(L.seat); if (!P || P.link !== L) return; if (!P.gotOut) UI.feed([P, 'left']); dropPlayer(P.id); Net.all(['x', L.seat]); };
Net.onLost = () => { heal(); };
let netT = 0, wldT = 0;
function netStep(T) { // called from the simulation, also while the tab is hidden
  if (Net.kind === 'solo') return; if (Net.host) { if (T > netT) { netT = T + 1 / 15; if (Net.links.size) Net.allBin(binAll()); } if (T > wldT) { wldT = T + .2; const w = worldDelta(); if (w && Net.links.size) Net.all(['w', w]); for (const L of [...Net.links.values()]) if (T - L.seen > 10) { L.close(); L.dead = true; L.gone(); } } }
  else if (Net.up) { if (T > netT) { netT = T + 1 / 15; Net.up.fast(binOne()); } if (T - Net.up.seen > 7) { const L = Net.up; L.close(); L.dead = true; L.gone(); } }
}

// ---------- finding a seat ----------
const hello = want => ['hi', NETV, metaOf(me), want, G.round];
function becomeHost() { Net.host = true; Net.hostSeat = me.id; for (const P of players.values()) if (P.bot) { P.dead = P.flags & F.DEAD ? now() + 2 : 0; P.safeT = 0; P.path = P.goal = null; P.out = P.flags & F.OUT ? now() : 0; P.bank = rnd(500, 9000) | 0; P.guns |= 1 << P.gun; refill(P); } slots.forEach(s => { if (!s.alive) s.resp = G.t + rnd(4, 45); if (s.tier === 3) s.done = vaultOpenAt(G.t); }); safes.forEach(s => { if (s.hp <= 0) s.resp = G.t + rnd(10, 60); }); if (G.truckHp <= 0) G.truckT = G.t + 30; Earn.takeOver(); Police.takeOver(); shL.fill(-999); shD.clear(); }
function hostFresh() { for (const id of [...players.keys()]) dropPlayer(id); players.clear(); me.id = 0; add(me); becomeHost(); G.phase = 'play'; startRound(); botSeats(); }
function joined(m, keepMe) { const old = new Set(players.keys()); const carry = me.carry, score = me.score; players.delete(me.id); me.id = m[1]; const ids = new Set((m[2] || []).map(q => q[0])); for (const id of old) if (id !== me.id && !ids.has(id)) dropPlayer(id); if (players.get(me.id) !== me) { const P = players.get(me.id); if (P) { P.av?.drop(); players.delete(me.id); } add(me); } for (const q of m[2] || []) if (q[0] !== me.id) setMeta(q); const same = m[3]?.r === G.round && m[3]?.s === G.seed; applyWorld(m[3]); if (!same || !keepMe) { if (G.phase === 'play' && same) resetFor(me); } else { me.carry = carry; me.score = score; } }
async function connect(room, first = 0, keepMe = false) { // true once we are on a server
  Net.close(); const gen = Net.gen; Net.busy = true; Net.room = room || ''; const L = new URLSearchParams(location.search).get('local'); if (L) { LOCAL.start(L); Net.T = LOCAL; } else Net.T = P2P; const kind = L ? 'local' : 'p2p', n = room ? 1 : SERVERS, ok = () => gen === Net.gen; let full = 0;
  try { for (let i = 0; i < n; i++) { const k = (first + i) % n; UI.status(room ? 'Opening room ' + room : 'Looking for a seat on P' + (k + 1)); try { await Net.claim(k); if (!ok()) return false; Net.kind = kind; Net.busy = false; keepMe && G.phase === 'play' && players.has(me.id) ? becomeHost() : hostFresh(); return true; } catch (e) { if (e.message !== 'taken') throw e; } if (!ok()) return false; const m = await Net.dial(k, hello(keepMe ? me.id : -1)); if (!ok()) return false; if (Array.isArray(m)) { Net.kind = kind; Net.busy = false; joined(m, keepMe); return true; } if (m === 'full') full++; } } catch (e) { if (ok()) { Net.busy = false; Net.err = e.message; } return false; }
  Net.busy = false; Net.err = full ? (room ? 'That room is full.' : 'Every server is full right now. Try again in a minute.') : 'No server answered. Try again.'; return false;
}
let healing = false;
async function heal() { // the host left: the lowest seat takes over, everyone else follows
  if (healing || !started) return; healing = true; const gen = Net.gen, k = Net.k; dropPlayer(Net.hostSeat); const r = humans().map(P => P.id).sort((a, b) => a - b).indexOf(me.id); UI.status('The host left. Moving everyone over'); let ok = false;
  for (let i = 0; i < 9 && !ok && gen === Net.gen; i++) { if (r === 0 ? i < 5 : i > 2 + r) { try { await Net.claim(k); becomeHost(); ok = true; break; } catch {} if (r === 0 && i < 3) { await wait(700); continue; } } else await wait(i ? 500 : 700 + r * 90); if (gen !== Net.gen) break; const m = await Net.dial(k, hello(me.id), 4000); if (Array.isArray(m)) { joined(m, true); ok = true; } }
  if (!ok && gen === Net.gen) { ok = await connect(Net.room, 0, true); if (!ok) offline(); } healing = false; UI.status('');
}
function offline() { Net.close(); if (!players.has(me.id)) add(me); for (const P of [...players.values()]) if (!P.bot && P !== me) dropPlayer(P.id); becomeHost(); UI.note('Offline', 'Playing with bots. The game looks for a server again after this round.'); }
async function mergeUp() { // two half-empty servers become one between rounds
  if (Net.kind === 'solo') { if (started && !new URLSearchParams(location.search).get('solo')) connect(Net.room, 0, false).then(ok => { if (!ok && started) { if (!players.has(me.id)) add(me); becomeHost(); } }); return; } if (!Net.k || Net.room) return; for (let j = 0; j < Net.k; j++) { const L = await Net.T.dial(Net.addr(j), 5000).catch(() => null); if (!L) continue; const free = await new Promise(ok => { const t = setTimeout(() => ok(0), 3000); L.text = s => { try { const m = JSON.parse(s); if (m[0] === 'room') { clearTimeout(t); ok(m[1]); } } catch {} }; L.send('["ask"]'); }); L.close(); if (free >= humans().length) { Net.all(['go', j]); await wait(400); me ? connect('', j, true) : Net.close(); return; } }
}
