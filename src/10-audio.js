// All sound is synthesised, so the page has no audio files to load.
const Snd = {
  ctx: null,
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = c.createDynamicsCompressor(); comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.connect(comp);
      this.mus = c.createGain(); this.mus.connect(comp);
      const n = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.vol(); this.next = c.currentTime + .1; this.beat = 0;
      setInterval(() => this.music(), 60);
    } catch { this.ctx = null; }
  },
  vol() { if (this.ctx) { this.sfx.gain.value = save.vol * .7; this.mus.gain.value = save.mus * .3; } },
  tone(f, dur, { type = 'sine', v = .2, to = f, at = 0, out = this.sfx, a = .004 } = {}) {
    if (!this.ctx) return; const c = this.ctx, t = Math.max(at, c.currentTime), o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, { v = .2, f = 2000, to = f, q = 1, type = 'bandpass', at = 0, out = this.sfx } = {}) {
    if (!this.ctx) return; const c = this.ctx, t = Math.max(at, c.currentTime), s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter();
    s.buffer = this.nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5, dur + .02);
  },
  pickup(combo, type) {
    const sc = [0, 2, 4, 7, 9], n = Math.min(combo, 14), f = 392 * 2 ** ((sc[n % 5] + 12 * (n / 5 | 0)) / 12), t = this.ctx?.currentTime || 0;
    this.tone(f, .16, { type: 'triangle', v: .2 }); this.tone(f * 2, .22, { v: .1, at: t + .045 });
    if (type >= 2) { this.tone(f * 1.5, .4, { v: .12, at: t + .05 }); this.noise(.12, { v: .1, f: 7000 }); }
    if (type === 3) [1, 1.25, 1.5, 2, 2.5].forEach((m, i) => this.tone(880 * m, .5, { v: .09, at: t + i * .06 }));
  },
  bankTick(p) { this.tone(500 + p * 900, .06, { type: 'square', v: .05 }); this.noise(.03, { v: .09, f: 5000 }); },
  bank(big) { const t = this.ctx?.currentTime || 0; this.noise(.08, { v: .3, f: 3000 }); [1319, 1760, big ? 2217 : 1760, big ? 2637 : 1760].forEach((f, i) => this.tone(f, .6, { v: .14, at: t + .05 + i * .07 })); },
  shoot(v = 1) { this.tone(760, .13, { type: 'square', v: .11 * v, to: 130 }); this.noise(.1, { v: .22 * v, f: 2600, to: 500 }); },
  hit() { this.tone(1300, .07, { type: 'square', v: .13, to: 1700 }); },
  kill() { const t = this.ctx?.currentTime || 0; [660, 880, 1320].forEach((f, i) => this.tone(f, .2, { type: 'square', v: .09, at: t + i * .06 })); },
  hurt() { this.tone(190, .22, { type: 'sawtooth', v: .25, to: 60 }); this.noise(.16, { v: .3, f: 900 }); },
  jump() { this.tone(240, .14, { v: .11, to: 430 }); },
  land() { this.noise(.09, { v: .14, f: 260 }); },
  step(v = 1) { this.noise(.045, { v: .05 * v, f: 500 + Math.random() * 250 }); },
  dash() { this.noise(.26, { v: .3, f: 500, to: 3600, q: .7 }); },
  pad() { this.tone(180, .42, { type: 'triangle', v: .3, to: 1000 }); },
  buy() { const t = this.ctx?.currentTime || 0;[523, 659, 784, 1047].forEach((f, i) => this.tone(f, .22, { type: 'triangle', v: .17, at: t + i * .055 })); },
  nope() { this.tone(170, .16, { type: 'square', v: .09, to: 120 }); },
  boom() { this.tone(120, .6, { v: .6, to: 30 }); this.noise(.5, { v: .45, f: 1400, to: 120, q: .5 }); },
  event() { const t = this.ctx?.currentTime || 0;[392, 523, 659, 784].forEach((f, i) => { this.tone(f, .5, { type: 'sawtooth', v: .07, at: t + i * .09 }); this.tone(f * 1.5, .5, { type: 'triangle', v: .07, at: t + i * .09 }); }); },
  reel() { this.tone(900 + Math.random() * 300, .035, { type: 'square', v: .04 }); },
  tick() { this.tone(1000, .06, { type: 'square', v: .1 }); },
  // A small disco groove: kick, hats, bass and electric piano, faster at night.
  music() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    const hot = G.phase === 'play' && G.t > 240, sx = 60 / (hot ? 127 : 111) / 4, o = this.mus;
    while (this.next < c.currentTime + .22) {
      const s = this.beat++, t = this.next + (s % 2 ? sx * .12 : 0), b = s % 16, bar = (s / 16 | 0) % 8;
      this.next += sx;
      const root = [41, 41, 46, 46, 39, 39, 44, 43][bar], ch = [[0, 3, 7, 10], [0, 3, 7, 10], [0, 3, 7, 10], [0, 3, 7, 10], [0, 4, 7, 10], [0, 4, 7, 10], [0, 4, 7, 11], [0, 4, 7, 10]][bar];
      const F = n => 440 * 2 ** ((n - 69) / 12);
      if (b % 4 === 0) this.tone(130, .2, { v: .75, to: 42, at: t, out: o });
      if (b % 8 === 4) { this.noise(.13, { v: .3, f: 1900, q: .6, at: t, out: o }); }
      if (b % 4 === 2) this.noise(.07, { v: .2, f: 9000, type: 'highpass', at: t, out: o });
      else if (hot || b % 2) this.noise(.025, { v: .07, f: 10000, type: 'highpass', at: t, out: o });
      const bl = [0, , , 0, , , 12, , 0, , 10, , , 7, , 12][b];
      if (bl !== undefined) this.tone(F(root - 12 + bl), .19, { type: 'sawtooth', v: .17, at: t, out: o }), this.tone(F(root - 12 + bl), .22, { v: .4, at: t, out: o });
      if (b === 3 || b === 6 || b === 11 || (hot && b === 14)) ch.forEach(n => { this.tone(F(root + 24 + n), .34, { type: 'triangle', v: .085, at: t, out: o }); });
      if (bar % 4 === 3 && [0, 3, 6, 8, 11].includes(b)) this.tone(F(root + 36 + ch[(b + bar) % 4]), .26, { v: .13, at: t, out: o });
    }
  }
};
