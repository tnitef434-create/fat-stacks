// ---------- multiplayer transport ----------
// One player's browser hosts each server; everyone else talks to it directly (WebRTC).
// The public server is called P1: the first visitor opens it, everyone after that joins it.
// Each link has a reliable lane for things that must arrive (JSON text) and a fast lane
// for positions (small binary packets, where only the newest matters).
//   p2p   - WebRTC between players, introduced by the free PeerJS service
//   local - BroadcastChannel, for testing in tabs of one browser (?local=CODE)
const NETV = 'v14', SERVERS = 4, wait = ms => new Promise(f => setTimeout(f, ms));
const Net = {
  kind: 'solo', room: '', k: 0, host: true, links: new Map(), up: null, T: null, gen: 0, busy: false,
  onLink() {}, onText() {}, onBin() {}, onGone() {}, onLost() {},
  addr(k) { return `fatstacks-${this.room ? 'r-' + this.room.toLowerCase() : 'p1'}-${NETV}-${k}`; },
  label() { return this.kind === 'solo' ? 'Offline' : (this.room ? 'Room ' + this.room : 'P' + (this.k + 1)); },
  // host: accept players
  async claim(k) { await this.T.claim(this.addr(k), L => { this.links.set(L.id, L); L.seen = now(); L.text = s => { L.seen = now(); let m; try { m = JSON.parse(s); } catch { return; } if (Array.isArray(m)) this.onText(L, m); }; L.bin = b => { L.seen = now(); this.onBin(L, b); }; L.gone = () => { if (this.links.delete(L.id)) this.onGone(L); }; this.onLink(L); }); this.k = k; this.host = true; this.up = null; },
  // player: reach a host. resolves to the welcome message, 'full', or null when nobody answers
  async dial(k, hello, ms = 9000) {
    const L = await this.T.dial(this.addr(k), ms).catch(() => null); if (!L) return null;
    return new Promise(ok => { let done = false; const fin = v => { if (done) return; done = true; clearTimeout(t); if (!Array.isArray(v)) L.close(); ok(v); }, t = setTimeout(() => fin(null), 5000); L.seen = now();
      L.text = s => { L.seen = now(); let m; try { m = JSON.parse(s); } catch { return; } if (!Array.isArray(m)) return; if (!done) { if (m[0] === 'wel') { this.up = L; this.host = false; this.k = k; fin(m); } else if (m[0] === 'full') fin('full'); return; } if (this.up === L) { if (m[0] === 'over') L.gone(); else this.onText(L, m); } };
      L.bin = b => { L.seen = now(); if (this.up === L) this.onBin(L, b); }; L.gone = () => { if (!done) return fin(null); if (this.up === L) { this.up = null; this.onLost(); } }; L.send(JSON.stringify(hello)); });
  },
  all(m, not) { const s = JSON.stringify(m); for (const L of this.links.values()) if (L !== not && L.seat != null) L.send(s); },
  allBin(b) { for (const L of this.links.values()) if (L.seat != null) L.fast(b); },
  close() { this.gen++; try { if (this.host) for (const L of this.links.values()) L.send('["over"]'); } catch {} const T = this.T, up = this.up; this.up = null; this.links.clear(); up?.close(); T?.stop(); this.T = null; this.kind = 'solo'; this.host = true; this.busy = false; }
};

const P2P = { // PeerJS lends the first handshake only; game traffic never touches it
  peer: null, dialer: null,
  lib() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load the connection library.')); document.head.append(s); }); },
  open(id) { return new Promise((ok, no) => { const p = new Peer(id, { debug: 0 }), t = setTimeout(() => { p.destroy(); no(new Error('The matchmaking service did not answer.')); }, 9000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); if (!p.open) p.destroy(); no(new Error(e.type === 'unavailable-id' ? 'taken' : 'Connection problem: ' + e.type)); }); }); },
  wrap(c) { // one PeerJS connection, plus our own unordered lane beside it
    const L = { id: c.peer + '/' + c.connectionId, text() {}, bin() {}, gone() {}, dead: false, u: null, send(s) { if (c.open) c.send(s); }, fast(b) { const u = L.u; if (u?.readyState === 'open') { if (u.bufferedAmount < 24000) u.send(b); } else if (c.open && (c.dataChannel?.bufferedAmount || 0) < 24000) c.send(b); }, close() { L.dead = true; setTimeout(() => c.close(), 250); } };
    const got = d => { if (typeof d === 'string') L.text(d); else if (d instanceof ArrayBuffer) L.bin(d); else if (ArrayBuffer.isView(d)) L.bin(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); }, bye = () => { if (!L.dead) { L.dead = true; L.gone(); } };
    L.lane = () => { try { const u = L.u = c.peerConnection.createDataChannel('fast', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); u.binaryType = 'arraybuffer'; u.onmessage = e => got(e.data); } catch {} };
    c.on('data', got); c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); return L;
  },
  async claim(id, add) { await this.lib(); this.peer?.destroy(); const p = this.peer = await this.open(id); p.on('connection', c => { const L = this.wrap(c); c.on('open', () => { L.lane(); add(L); }); }); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { try { if (!p.destroyed && p.disconnected) p.reconnect(); } catch {} }, 1500); }); },
  async dial(id, ms) {
    await this.lib(); if (!this.dialer || this.dialer.destroyed || this.dialer.disconnected) { this.dialer?.destroy(); this.dialer = await this.open(undefined); } const p = this.dialer, c = p.connect(id, { reliable: true, serialization: 'raw' }), L = this.wrap(c);
    return new Promise((ok, no) => { const f = e => { if (e.type === 'peer-unavailable') { clearTimeout(t); no(new Error('nobody')); } }, t = setTimeout(() => { c.close(); no(new Error('no answer')); }, ms); p.on('error', f); c.on('open', () => { clearTimeout(t); p.off?.('error', f); L.lane(); ok(L); }); });
  },
  stop() { const a = this.peer, b = this.dialer; this.peer = this.dialer = null; setTimeout(() => { a?.destroy(); b?.destroy(); }, 300); }
};
const LOCAL = { // the same thing between tabs
  bc: null, me: Math.random().toString(36).slice(2, 10), id: null, add: null, L: new Map(), dials: new Map(),
  start(room) { this.bc = new BroadcastChannel('fatstacks-' + room); this.bc.onmessage = ({ data: d }) => this.got(d); },
  mk(to, id) { const L = { to, id: to + '/' + id, text() {}, bin() {}, gone() {}, send: s => this.bc?.postMessage({ to: L.to, f: this.me, l: id, s }), fast: s => this.bc?.postMessage({ to: L.to, f: this.me, l: id, s }), close: () => { this.bc?.postMessage({ to: L.to, f: this.me, l: id, bye: 1 }); this.L.delete(L.id); } }; this.L.set(L.id, L); return L; },
  got(d) { if (d.who && d.who === this.id) this.bc.postMessage({ to: d.f, here: d.who }); if (d.to !== undefined && d.to !== this.me) return; if (d.here) this.taken = d.here; if (d.dial && d.dial === this.id) { const L = this.mk(d.f, d.l); this.bc.postMessage({ to: d.f, f: this.me, ok: d.l }); this.add(L); } if (d.ok) this.dials.get(d.ok)?.(d.f); if (d.l && !d.dial) { const L = this.L.get(d.f + '/' + d.l) || [...this.L.values()].find(x => x.id.endsWith('/' + d.l)); if (!L) return; if (d.bye) { this.L.delete(L.id); L.gone(); } else if (typeof d.s === 'string') L.text(d.s); else if (d.s) L.bin(d.s); } },
  async claim(id, add) { this.taken = null; this.bc.postMessage({ who: id, f: this.me }); await wait(260 + Math.random() * 160); if (this.taken === id) throw new Error('taken'); this.id = id; this.add = add; },
  async dial(id, ms) { const l = Math.random().toString(36).slice(2, 10); return new Promise((ok, no) => { const t = setTimeout(() => { this.dials.delete(l); no(new Error('no answer')); }, 900); this.dials.set(l, to => { clearTimeout(t); this.dials.delete(l); L.to = to; ok(L); }); const L = this.mk('?', l); this.bc.postMessage({ dial: id, f: this.me, l }); }); },
  stop() { const b = this.bc; this.bc = null; this.id = null; this.L.clear(); setTimeout(() => b?.close(), 200); }
};
