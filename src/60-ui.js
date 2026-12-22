// ---------- HUD ----------
let shake = 0, land = 0, fovKick = 0;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const put1 = (n, v) => { if (n._v !== v) { n._v = v; n.textContent = v; } };
const UI = {
  rows: [], marks: [], shown: 0, shownC: 0,
  init() {
    for (let i = 0; i < 5; i++) { const r = el('div', 'r'), a = el('i'), b = el('b'), c = el('span', 'num'); r.append(a, b, c); $('board').append(r); this.rows.push({ r, a, b, c }); }
    this.ups = UPS.map((u, i) => { const d = el('div'), k = el('kbd', '', i + 1), b = el('b', '', u.n), c = el('span', 'num'), bar = el('u'); for (let k = 0; k < 4; k++) bar.append(el('i')); d.title = u.d; d.append(k, b, c, bar); $('shop').append(d); return { d, c, bar }; });
    this.goalEls = [0, 1, 2].map(() => { const d = el('div'); $('goals').append(d); return d; });
    const mk = (c) => { const d = el('div'), b = el('b'), s = el('span'); d.style.setProperty('--c', c); d.append(b, s); $('marks').append(d); return { d, s, b, sh: null }; };
    this.mBank = banks.map(() => mk('#4dffa8')); this.mTruck = mk('#ff5a4e'); this.mVault = mk('#ffc83d');
  },
  pop(t, c = '#fff') { const d = el('div', '', t); d.style.color = c; d.style.setProperty('--x', (rnd(20, 70) * pick([1, -1.9])) + 'px'); $('pops').append(d); setTimeout(() => d.remove(), 900); while ($('pops').childElementCount > 7) $('pops').firstChild.remove(); },
  feed(parts, dur = 5) { const d = el('div'); for (const p of parts) { const s = el('span', '', typeof p === 'object' ? p.name : ' ' + p + ' '); if (typeof p === 'object') { s.style.color = CSSCOL[p.slot] || '#fff'; s.style.fontWeight = 800; } d.append(s); } $('feed').append(d); setTimeout(() => d.remove(), dur * 1000); while ($('feed').childElementCount > 6) $('feed').firstChild.remove(); },
  cross(k) { const c = $('cross'); c.classList.remove('hit', 'kill'); void c.offsetWidth; c.classList.add(k); clearTimeout(this.ct); this.ct = setTimeout(() => c.classList.remove('hit', 'kill'), k === 'kill' ? 320 : 130); },
  banner(a, b) { const n = $('banner'); n.children[0].textContent = a; n.children[1].textContent = b || ''; n.classList.add('on'); clearTimeout(this.bt); this.bt = setTimeout(() => n.classList.remove('on'), 3000); },
  bump() { const b = $('banked'); b.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' }); },
  deadBy(n, loss) { $('dead').hidden = false; $('dead').children[1].textContent = (n ? n + ' knocked ' : 'You dropped ') + money(loss) + (n ? ' out of your bag' : ''); }, dead(v) { $('dead').hidden = !v; },
  mark(m, x, y, z, txt, show, up = 0) { if (m.sh !== show) { m.sh = show; m.d.style.display = show ? '' : 'none'; } if (!show) return; const v = this.tv ||= V(0, 0, 0); v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const back = v.z > 0; v.applyMatrix4(cam.projectionMatrix); let px = v.x, py = v.y; if (back) { px = -px; py = -.9; const k = Math.max(Math.abs(px), .001); px = px / k * .93; } px = clamp(px, -1 + 240 / innerWidth, 1 - 240 / innerWidth); py = clamp(py, -1 + (400 + up) / innerHeight, .74 - up / innerHeight); m.d.style.transform = `translate(${((px + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - py) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; put1(m.s, txt); },
  tick(dt) {
    const left = Math.max(0, Math.ceil(ROUND - G.t)), T = now(), rk = ranked(); put1($('time'), (left / 60 | 0) + ':' + String(left % 60).padStart(2, '0')); $('time').classList.toggle('low', left <= 30);
    const nx = EVENTS.find(e => e.t > G.t), hot = hotBank(G.t), cur = vaultOpenAt(G.t) ? 'Vault open now' : rushAt(G.t) ? 'Gold rush now' : null; put1($('next'), (cur ? cur + '. ' : '') + (nx ? nx.n + ' in ' + Math.ceil(nx.t - G.t) + 's' : left < 40 ? 'Bank everything now' : 'Night rush: double pay'));
    this.rows.forEach((r, i) => { const P = rk[i]; if (!P) { r.r.style.display = 'none'; return; } r.r.style.display = ''; r.r.classList.toggle('me', P === me); r.a.style.background = CSSCOL[P.slot]; put1(r.b, P.name + (P.bot ? ' (bot)' : '')); put1(r.c, money(P.bank)); });
    this.shown = Math.abs(this.shown - me.bank) < 2 ? me.bank : damp(this.shown, me.bank, 9, dt); put1($('banked'), money(this.shown)); this.shownC = Math.abs(this.shownC - me.carry) < 2 ? me.carry : damp(this.shownC, me.carry, 14, dt); put1($('carry'), money(this.shownC));
    $('carry').style.fontSize = (52 + Math.min(44, Math.sqrt(me.carry) * .42)) * Math.min(1, innerWidth / 1100) + 'px'; const b = bonusOf(me.carry), nb = [...BONUS].reverse().find(q => q[0] > me.carry); put1($('bonus'), me.carry ? (b ? `Big bag bonus +${b * 100}%` : '') + (nb && me.carry > nb[0] * .4 ? (b ? ', ' : '') + `+${nb[1] * 100}% at ${money(nb[0])}` : '') : ''); put1($('risk'), me.dep > 0 ? 'Depositing ' + Math.round(me.dep * 100) + '%' : me.carry ? 'In your bag. Bank it to keep it.' : 'Your bag is empty');
    $('hp').firstChild.style.width = me.hp + '%'; $('hp').firstChild.style.background = me.hp < 40 ? '#ff5a4e' : ''; $('dash').firstChild.style.width = clamp(1 - (me.dashCd - T) / 2.4, 0, 1) * 100 + '%';
    const cb = $('combo'); if (me.combo > 2) { cb.style.opacity = 1; const s = 'x' + comboMul(me).toFixed(2) + ' combo ' + me.combo; if (cb._s !== s) { cb._s = s; cb.textContent = s; this.ci = el('i'); cb.append(this.ci); } this.ci.style.width = clamp((me.comboT - T) / 3.6, 0, 1) * 100 + '%'; } else cb.style.opacity = 0;
    this.ups.forEach((u, i) => { const c = upgradeCost(me, i), k = me.up[i] + '/' + c; if (u.k !== k) { u.k = k; u.c.textContent = c === Infinity ? 'Maxed' : money(c); [...u.bar.children].forEach((x, j) => x.classList.toggle('on', j < me.up[i])); } u.d.classList.toggle('can', me.bank >= c); });
    this.goalEls.forEach((d, i) => { const g = Goals.list[i]; put1(d, g ? g.d + (g.done ? '' : g.n > 1 && !g.m ? `, ${Math.min(g.v, g.n)}/${g.n}` : '') + ', ' + money(g.r) : ''); d.classList.toggle('done', !!g?.done); });
    $('hurt').style.opacity = clamp(.85 - (T - me.hurtAt) * 1.6, 0, 1) + (me.hp < 40 ? .25 : 0);
    const D = (x, z) => Math.round(Math.hypot(x - me.p.x, z - me.p.z)); const nb0 = banks.reduce((a, b, i) => D(b.x, b.z) < D(banks[a].x, banks[a].z) ? i : a, 0); banks.forEach((b, i) => { const d = D(b.x, b.z); this.mBank[i].d.style.setProperty('--c', i === hot ? '#ffc83d' : '#4dffa8'); this.mark(this.mBank[i], b.x, 5.6, b.z, (i === hot ? 'Hot bank +50%, ' : 'Bank, ') + d + ' m', d > 5 && (i === hot || (i === nb0 && me.carry > 0))); }); const t = truckAt(G.t); this.mark(this.mTruck, t.x, 4.2, t.z, 'Money truck, ' + D(t.x, t.z) + ' m', G.truckHp > 0, 90); const vo = EVENTS.find(e => e.k === 'vault' && G.t > e.t - 12 && G.t < e.t + 22); this.mark(this.mVault, 0, 9, 0, vo ? (G.t < vo.t ? 'Vault opens in ' + Math.ceil(vo.t - G.t) : 'Vault closes in ' + Math.ceil(vo.t + 22 - G.t)) : '', !!vo);
    if (!this.tip && me.bank >= 800 && me.up.every(u => !u)) { this.tip = true; setTimeout(() => started && this.banner('You can afford an upgrade', 'Press 1 to 6. Buy early and it pays for itself.'), 1200); }
    let pr = ''; if (nearSlot() >= 0) pr = me.carry >= 100 ? 'Spin for ' + money(betOf()) : ''; const p = $('prompt'); if (p._v !== pr) { p._v = pr; p.hidden = !pr; if (pr) { p.replaceChildren(el('kbd', '', 'E'), pr); } }
  },
  end() {
    const rk = ranked(), i = rk.indexOf(me), best = (f) => rk.reduce((a, b) => f(b) > f(a) ? b : a, rk[0]); if (i < 0) return; $('ranks').replaceChildren(); const aw = new Map(), give = (P, s) => aw.set(P, [...(aw.get(P) || []), s]); let q = best(P => P.bigBank); if (q.bigBank) give(q, 'Biggest deposit ' + money(q.bigBank)); q = best(P => P.stolen); if (q.stolen) give(q, 'Best thief ' + money(q.stolen)); q = best(P => P.busts); if (q.busts) give(q, 'Most busts, ' + q.busts); q = best(P => P.carry); if (q.carry > 200) give(q, 'Left ' + money(q.carry) + ' unbanked');
    rk.forEach((P, n) => { const r = el('div', 'r' + (P === me ? ' me' : '')), c = el('i'); c.style.background = CSSCOL[P.slot]; r.append(el('b', '', n + 1), c, el('b', '', P.name), el('em', '', (aw.get(P) || []).join('. ')), el('span', 'num', money(P.bank))); $('ranks').append(r); });
    put1($('endT'), i === 0 ? 'You got rich' : rk[0].name + ' got rich'); const l0 = levelOf(save.xp), gain = Math.round(me.bank / 100 + [250, 140, 80, 40, 20][i] + Goals.list.filter(g => g.done).length * 60);
    if (!G.rewarded) { G.rewarded = true; save.xp += gain; save.life += me.bank; save.rounds++; if (!i) save.wins++; const nb = me.bank > save.best; if (nb) save.best = me.bank; persist(); const l1 = levelOf(save.xp), un = [...HATS.filter(h => h[1] > l0 && h[1] <= l1), ...SKINS.filter(h => h[1] > l0 && h[1] <= l1)].map(h => h[0]); $('endXp').textContent = `Level ${l1} ${rankName(l1)}, +${gain} rank points` + (nb ? '. New personal best' : `. Your best is ${money(save.best)}`) + (un.length ? '. Unlocked: ' + un.join(', ') : ''); const f = (x, l) => (x - xpAt(l)) / (xpAt(l + 1) - xpAt(l)) * 100; const bar = $('endBar'); bar.style.transition = 'none'; bar.style.width = (l1 > l0 ? 0 : f(save.xp - gain, l0)) + '%'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = f(save.xp, l1) + '%'; i ? Snd.event() : (Snd.kill(), setTimeout(() => Snd.bank(true), 250)); }
    $('end').hidden = false;
  }
};

// ---------- slot machines ----------
const betOf = () => Math.max(100, Math.round(me.carry * .25 / 50) * 50);
function nearSlot() { return slotM.findIndex(s => Math.hypot(s.x + Math.sin(s.ry) * 1.2 - me.p.x, s.z + Math.cos(s.ry) * 1.2 - me.p.z) < 1.5 && Math.abs(me.p.y - .15) < 1); }
function spinSlot() {
  const i = nearSlot(), v = slotV[i]; if (i < 0 || v.busy || me.carry < 100 || me.dead || G.phase !== 'play') return; const bet = Math.min(me.carry, betOf()); me.carry -= bet; v.busy = true; v.armT = 1; const r = Math.random(), m = r < .005 ? 20 : r < .04 ? 6 : r < .13 ? 3 : r < .38 ? 2 : 0, f = m === 20 ? [0, 0, 0] : m === 6 ? [2, 2, 2] : m === 3 ? [3, 3, 3] : m === 2 ? [1, 1, 1] : (() => { const a = Math.random() * 4 | 0, b = Math.random() * 4 | 0; return [a, b, a === b ? (b + 1) % 4 : Math.random() * 4 | 0]; })(); v.spin = now(); v.res = f;
  let k = 0; const iv = setInterval(() => { Snd.reel(); if (++k > 15) clearInterval(iv); }, 90); setTimeout(() => { v.busy = false; if (m) { const w = bet * m; if (G.phase === 'play' && !me.dead) me.carry += w; UI.pop('Slots pay x' + m + ': ' + money(w), '#ffd34d'); bills(slotM[i].x, 1.8, slotM[i].z, 14 + m * 6, 4, 6); m >= 6 ? Snd.bank(true) : Snd.kill(); Goals.on('slot', 1); if (w >= 2500) emit(me, ['jp', w]); } else { UI.pop('No luck', '#ffb0a6'); Snd.nope(); } }, 1650);
}

// ---------- menu ----------
let started = false, busy = false;
const online = location.protocol.startsWith('http'), invite = () => online ? location.origin + location.pathname + '#' + Net.code : Net.code; // a hosted copy shares a link, a file shares the code
const linkCode = () => (/^#([a-z]{4})$/i.exec(location.hash) || [])[1]?.toUpperCase();
function useLink() { const c = linkCode(); if (!c || started) return; $('code').value = c; $('msg').textContent = `You're invited to room ${c}. Press Join a room.`; $('bJoin').classList.replace('ghost', 'hot'); $('bSolo').classList.remove('hot'); }
function refreshMenu() {
  const l = levelOf(save.xp); $('name').value = save.name; $('rank').textContent = `Level ${l} ${rankName(l)}. ` + (save.rounds ? `Best round ${money(save.best)}, lifetime ${money(save.life)}, ${save.wins} ${save.wins === 1 ? 'win' : 'wins'}` : 'Finish a round to rank up and unlock hats'); $('xp').style.width = (save.xp - xpAt(l)) / (xpAt(l + 1) - xpAt(l)) * 100 + '%';
  const picks = (id, list, key) => { $(id).replaceChildren(...list.map(([n, lv], i) => { const b = el('button', save[key] === i ? 'on' : '', lv > l ? `${n}, level ${lv}` : n); b.disabled = lv > l; b.onclick = () => { save[key] = i; persist(); if (me) me[key] = i; refreshMenu(); Snd.init(); Snd.tick(); }; return b; })); }; picks('hats', HATS, 'hat'); picks('skins', SKINS, 'skin');
}
const seg = (id, opts, get, set) => { const d = () => $(id).replaceChildren(...opts.map(([n, v]) => { const b = el('button', get() === v ? 'on' : '', n); b.onclick = () => { set(v); persist(); d(); }; return b; })); d(); };
async function play(mode, code) {
  if (busy) return; busy = true; Snd.init(); save.name = ($('name').value.trim() || save.name).slice(0, 14); persist(); $('msg').textContent = mode === 'solo' ? '' : mode === 'join' ? 'Knocking on the door...' : 'Opening the island...';
  for (const P of [...players.values()]) { P.av?.kill(); players.delete(P.id); } G.assign = {}; G.phase = 'menu'; hostId = null; me = newPlayer('me', save.name, false); me.hat = save.hat; me.skin = save.skin; out.length = 0;
  try { if (mode === 'host') await Net.host(); if (mode === 'join') await Net.join(code); if (mode === 'local') await Net.local(code); } catch (e) { $('msg').textContent = e.message; Net.leave(); busy = false; attract(); return; }
  players.delete('me'); me.id = Net.id; players.set(me.id, me);
  if (Net.elect && !hostId) { Net.isHost = true; } if (Net.isHost) { G.phase = 'play'; seats(); startRound(); }
  started = true; busy = false; $('msg').textContent = ''; $('menu').hidden = true; $('hud').hidden = false; $('end').hidden = true; canvas.focus(); lock();
  if (!Net.isHost && me.slot < 0) setTimeout(() => { if (me.slot < 0 && started && !Net.isHost) UI.banner('This island is full', 'Five players at a time. You get the next free seat.'); }, 2500);
  if (Net.kind === 'p2p' && Net.isHost) UI.banner('Room ' + Net.code, online ? 'Press Esc to copy an invite link for your friends' : 'Give this code to your friends. Press Esc to see it again.'); else UI.banner('Get rich', 'Grab cash, then stand at a bank to keep it'); roomInfo();
}
function attract() { if (me) { players.get(me.id)?.av?.kill(); players.delete(me.id); } me = newPlayer('me', save.name, false); me.hat = save.hat; me.skin = save.skin; me.slot = -1; me.spectate = true; Net.isHost = true; G.assign = { me: 9 }; G.phase = 'play'; seats(); startRound(); me.slot = -1; G.t = 62; }
function quit() { Net.leave(); for (const P of [...players.values()]) { P.av?.kill(); players.delete(P.id); } me = null; started = false; $('pause').hidden = $('hud').hidden = $('end').hidden = true; $('menu').hidden = false; document.exitPointerLock?.(); refreshMenu(); attract(); }
function roomInfo() { $('roominfo').textContent = Net.kind === 'p2p' ? `Room code ${Net.code}. ` + (Net.isHost ? (online ? 'Copy the invite and send it to your friends.' : 'Friends open the same game and type it in.') : 'You joined a friend.') : Net.kind === 'local' ? 'Test room ' + Net.code : 'Solo with bots.'; $('bCopy').hidden = Net.kind !== 'p2p'; $('bRestart').hidden = !isHost(); }
function pause(v) { if (!started || !$('chat').hidden) return; $('pause').hidden = !v; if (v) { roomInfo(); input.x = input.z = 0; keys.clear(); input.fire = false; } else lock(); }

// ---------- input ----------
const canvas = $('c'), keys = new Set(); let locked = false, drag = false, lockFailed = false;
function lock() { if (document.pointerLockElement === canvas) return; try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { lockFailed = true; }); } catch { lockFailed = true; } }
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (locked && !l && started && G.phase === 'play') pause(true); locked = l; if (l) lockFailed = false; });
document.addEventListener('pointerlockerror', () => lockFailed = true);
const inPlay = () => started && $('pause').hidden && $('menu').hidden;
addEventListener('mousemove', e => { if (!inPlay() || !(locked || (lockFailed && drag))) return; let mx = e.movementX, my = e.movementY; if (Math.abs(mx) > 400 || Math.abs(my) > 400) return; const s = .0021 * save.sens; me.yaw -= mx * s; me.pitch = clamp(me.pitch - my * s, -1.5, 1.5); hands.sx = clamp(hands.sx - mx * .00022, -.05, .05); hands.sy = clamp(hands.sy + my * .00022, -.04, .04); });
canvas.addEventListener('mousedown', e => { if (!inPlay()) return; Snd.init(); if (!locked && !lockFailed) { lock(); if (e.button === 0) return; } drag = true; if (e.button === 0) input.fire = true; if (e.button === 2) tryDash(); });
addEventListener('mouseup', e => { if (e.button === 0) input.fire = false; drag = false; }); addEventListener('contextmenu', e => { if (started) e.preventDefault(); });
function tryDash() { const f = -(+keys.has('KeyS')) + +keys.has('KeyW'), r = -(+keys.has('KeyA')) + +keys.has('KeyD'), ff = f || r ? f : 1, s = Math.sin(me.yaw), c = Math.cos(me.yaw); dash(me, -s * ff + c * r, -c * ff - s * r); }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.target.id === 'chat' && (e.key === 'Enter' || e.key === 'Escape')) { const t = e.target.value.trim(); if (e.key === 'Enter' && t) emit(me, ['ch', t.slice(0, 80)]); e.target.value = ''; e.target.hidden = true; canvas.focus(); } if (e.target.id === 'code' && e.key === 'Enter') $('bJoin').click(); e.stopPropagation(); return; }
  if (!started) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat && !locked) pause($('pause').hidden); return; } if (!inPlay()) return; if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys.add(e.code);
  if (e.code === 'Space') { input.jump = true; input.jumpT = now(); } if (e.code === 'KeyC' || e.code === 'ControlLeft') { input.slide = true; if (now() > (me.slideCd || 0) && me.gr) { me.slideT = now() + .85; me.slideCd = now() + 1.1; const l = Math.hypot(me.v.x, me.v.z); if (l > 5) { const b = Math.min(15, l * 1.35) / l; me.v.x *= b; me.v.z *= b; Snd.dash(); } } }
  if (e.code === 'KeyQ') tryDash(); if (e.code === 'KeyE') spinSlot(); if (e.code === 'KeyF') input.fire = true; if (e.code === 'Enter' && Net.kind !== 'solo') { $('chat').hidden = false; $('chat').focus(); keys.clear(); e.preventDefault(); }
  const n = /^(Digit|Numpad)([1-6])$/.exec(e.code); if (n && G.phase === 'play') { const i = n[2] - 1; if (buy(me, i)) { Snd.buy(); UI.pop(UPS[i].n + ' level ' + me.up[i] + ': ' + UPS[i].d.toLowerCase(), '#ffd34d'); } else { Snd.nope(); UI.pop(upgradeCost(me, i) === Infinity ? UPS[i].n + ' is maxed' : 'Need ' + money(upgradeCost(me, i) - me.bank) + ' more in the bank', '#ffb0a6'); } }
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyC' || e.code === 'ControlLeft') input.slide = false; if (e.code === 'KeyF') input.fire = false; if (e.code === 'Space') input.jump = false; }); addEventListener('blur', () => { keys.clear(); input.fire = false; });

function wireMenu() {
  UI.init(); refreshMenu(); useLink(); addEventListener('hashchange', useLink); $('bSolo').onclick = () => play('solo'); $('bHost').onclick = () => play('host'); $('bJoin').onclick = () => { const c = $('code').value.trim(); if (c.length < 4) { $('msg').textContent = 'Type the 4-letter code your friend has on screen.'; return; } play('join', c); };
  $('bResume').onclick = () => pause(false); $('bQuit').onclick = quit; $('bRestart').onclick = () => { if (isHost()) { startRound(); $('end').hidden = true; pause(false); } }; $('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(invite()); $('bCopy').textContent = 'Copied'; } catch { $('bCopy').textContent = Net.code; } setTimeout(() => $('bCopy').textContent = 'Copy invite', 1500); };
  for (const [id, k] of [['sSens', 'sens'], ['sFov', 'fov'], ['sVol', 'vol'], ['sMus', 'mus']]) { $(id).value = save[k]; $(id).oninput = e => { save[k] = +e.target.value; persist(); Snd.vol(); }; }
  seg('sQual', [['Auto', 'auto'], ['Low', 'low'], ['High', 'high'], ['Ultra', 'ultra']], () => save.qual, v => { save.qual = v; applyQuality(); }); seg('sBots', [['On', true], ['Off', false]], () => G.botsOn, v => { save.bots = G.botsOn = v; });
}
