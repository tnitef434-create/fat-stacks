// ---------- multiplayer transport ----------
// Every player repeats their latest state ~15 times a second and tucks recent events
// (with sequence numbers) into the same packet, so a lost packet costs nothing.
// Two carriers share that one format:
//   p2p   - WebRTC straight between players, joined with a 4-letter code
//   local - BroadcastChannel, for testing in tabs of one browser (?local=CODE)
const Net = {
  kind: 'solo', id: 'me', code: '', isHost: true, conns: new Map(), onPacket() {}, onLeave() {}, onLost() {},
  loadPeer() { return window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load the connection library. Check your internet.')); document.head.append(s); }); },
  open(id) { return new Promise((ok, no) => { const p = new Peer(id, { debug: 0 }), t = setTimeout(() => { p.destroy(); no(new Error('The matchmaking server did not answer. Try again.')); }, 12000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no(Object.assign(new Error(e.type === 'unavailable-id' ? 'taken' : 'Connection problem: ' + e.type), { type: e.type })); }); }); },
  async host() {
    await this.loadPeer(); let p; for (let i = 0; i < 4 && !p; i++) { this.code = Array.from({ length: 4 }, () => pick('ABCDEFGHJKMNPQRSTUVWXYZ')).join(''); try { p = await this.open('fatstacks-1-' + this.code.toLowerCase()); } catch (e) { if (e.message !== 'taken') throw e; } }
    if (!p) throw new Error('No free room code. Try again.');
    this.peer = p; this.kind = 'p2p'; this.id = 'h'; this.isHost = true;
    p.on('connection', c => { c.on('open', () => { this.conns.set(c.peer, c); }); c.on('data', d => { if (!d || typeof d !== 'object') return; this.onPacket(c.peer, d); for (const [k, o] of this.conns) if (k !== c.peer && o.open) o.send({ f: c.peer, s: d }); }); const bye = () => { if (this.conns.delete(c.peer)) { this.onLeave(c.peer); for (const o of this.conns.values()) if (o.open) o.send({ bye: c.peer }); } }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
    p.on('disconnected', () => { if (!p.destroyed) try { p.reconnect(); } catch {} });
  },
  async join(code) {
    await this.loadPeer(); const p = await this.open(undefined); this.peer = p;
    const c = p.connect('fatstacks-1-' + code.toLowerCase(), { reliable: false, serialization: 'json' });
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('That room did not answer. Check the code, or try another network.')), 15000); c.on('open', () => { clearTimeout(t); ok(); }); p.on('error', e => { clearTimeout(t); no(new Error(e.type === 'peer-unavailable' ? 'No room with that code. Is the host still playing?' : 'Connection problem: ' + e.type)); }); }).catch(e => { p.destroy(); throw e; });
    this.kind = 'p2p'; this.id = p.id; this.isHost = false; this.code = code.toUpperCase(); this.conns.set('h', c);
    c.on('data', d => { if (!d || typeof d !== 'object') return; if (d.over) lost(); else if (d.bye) this.onLeave(d.bye); else if (d.f) this.onPacket(d.f, d.s); else this.onPacket('h', d); });
    const lost = () => { if (this.conns.delete('h')) this.onLost(); }; c.on('close', lost); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') lost(); });
  },
  async local(code) {
    this.kind = 'local'; this.id = 'p' + Math.random().toString(36).slice(2, 8); this.code = code; this.isHost = false; this.elect = true;
    this.bc = new BroadcastChannel('fatstacks-' + code); this.bc.onmessage = ({ data: d }) => d.bye ? this.onLeave(d.id) : this.onPacket(d.id, d.s); await new Promise(f => setTimeout(f, 900));
  },
  send(pkt) {
    if (this.kind === 'local') this.bc.postMessage({ id: this.id, s: pkt });
    else for (const c of this.conns.values()) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 60000) c.send(pkt);
  },
  leave() { try { this.bc?.postMessage({ id: this.id, bye: 1 }); this.bc?.close(); this.peer?.destroy(); } catch {} this.conns.clear(); Object.assign(this, { kind: 'solo', id: 'me', code: '', isHost: true, elect: false, bc: null, peer: null }); }
};
