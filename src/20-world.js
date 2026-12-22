// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(save.fov, 1, .08, 900);
cam.rotation.order = 'YXZ';
scene.fog = new THREE.FogExp2(0xffc090, .0042);
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);

// ---------- canvas textures ----------
function tex(w, h, draw, { srgb = true, repeat = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function speckle(g, w, h, n, cols, s0, s1, a = 1) { g.globalAlpha = a; for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); const s = rnd(s0, s1); g.fillRect(Math.random() * w, Math.random() * h, s, s); } g.globalAlpha = 1; }

// Facades: colour, lit windows and gloss are painted together so they line up.
function facade(style, seed) {
  const R = rng(seed), S = 1024, u = S / 4, layers = [[], [], []];
  const win = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const X = x * u, Y = y * u;
    if (style === 0) win.push([X, Y + u * .28, u, u * .46, 'band']);
    if (style === 1) win.push([X + u * .2, Y + u * .16, u * .6, u * .62, 'sq']);
    if (style === 2) win.push(x % 2 ? [X + u * .1, Y + u * .1, u * .8, u * .76, 'balc'] : [X + u * .25, Y + u * .24, u * .5, u * .5, 'round']);
    if (style === 3) win.push([X + u * .12, Y, u * .3, u, 'tall'], [X + u * .58, Y, u * .3, u, 'tall']);
  }
  win.forEach(w => { w.lit = R() < .5; w.col = ['#ffcf87', '#ffdfae', '#ffb765', '#ffe9c9', '#9fe8ff'][R() * 5 | 0]; w.cur = R(); });
  const shape = (g, w, i = 0) => { g.beginPath(); if (w[4] === 'round') g.arc(w[0] + w[2] / 2, w[1] + w[3] / 2, w[2] / 2 - i, 0, 7); else g.rect(w[0] + i, w[1] + i, w[2] - i * 2, w[3] - i * 2); };
  const map = tex(S, S, g => {
    g.fillStyle = '#f6f1ea'; g.fillRect(0, 0, S, S); speckle(g, S, S, 5000, ['#fff', '#d9d0c6', '#e6ddd2'], 1, 5, .35);
    for (let y = 0; y < 4; y++) { const gr = g.createLinearGradient(0, y * u, 0, y * u + u); gr.addColorStop(0, 'rgba(60,40,50,.16)'); gr.addColorStop(.2, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(70,50,50,.07)'); g.fillStyle = gr; g.fillRect(0, y * u, S, u); g.fillStyle = 'rgba(80,60,60,.25)'; g.fillRect(0, y * u, S, 3); }
    for (const w of win) {
      if (w[4] !== 'tall') { g.fillStyle = 'rgba(50,35,50,.3)'; shape(g, [w[0], w[1] + 7, w[2], w[3], w[4]], -5); g.fill(); }
      g.fillStyle = '#fffdf8'; if (w[4] !== 'band') { shape(g, w, -9); g.fill(); }
      const gr = g.createLinearGradient(0, w[1], 0, w[1] + w[3]); gr.addColorStop(0, '#8497a8'); gr.addColorStop(1, '#4b5c70'); g.fillStyle = gr; shape(g, w); g.fill();
      g.save(); shape(g, w); g.clip();
      if (w.cur < .4) { g.fillStyle = 'rgba(240,225,205,.6)'; g.fillRect(w[0], w[1], w[2] * .24, w[3]); g.fillRect(w[0] + w[2] * .76, w[1], w[2] * .24, w[3]); }
      g.fillStyle = '#efe7dc'; const bars = w[4] === 'band' ? 3 : w[4] === 'balc' ? 3 : 2;
      for (let i = 1; i < bars; i++) g.fillRect(w[0] + w[2] * i / bars - 3, w[1], 6, w[3]);
      if (w[4] === 'band') g.fillRect(w[0] - 3, w[1], 6, w[3]); if (w[4] === 'tall') for (let i = 0; i < 2; i++) g.fillRect(w[0], w[1] + u * (.5 * i), w[2], 7);
      if (w[4] === 'sq') g.fillRect(w[0], w[1] + w[3] * .42, w[2], 6);
      g.restore();
      if (w[4] === 'balc') { g.fillStyle = 'rgba(40,30,50,.35)'; g.fillRect(w[0] - 12, w[1] + w[3] - 4, w[2] + 24, 20); g.fillStyle = '#fff'; g.fillRect(w[0] - 14, w[1] + w[3] * .68, w[2] + 28, 7); for (let i = 0; i < 14; i++) g.fillRect(w[0] - 12 + i * (w[2] + 22) / 13.5, w[1] + w[3] * .68, 4, w[3] * .32); g.fillRect(w[0] - 16, w[1] + w[3] - 6, w[2] + 32, 12); }
      if (w[4] === 'sq') { g.fillStyle = '#fff'; g.fillRect(w[0] - 16, w[1] + w[3] + 6, w[2] + 32, 12); }
    }
    if (style === 0) for (let y = 0; y < 4; y++) for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#fff' : 'rgba(120,90,90,.28)'; g.fillRect(0, y * u + u * .84 + i * 11, S, 6); }
    if (style === 3) { g.fillStyle = 'rgba(90,60,70,.2)'; for (let x = 0; x < 4; x++) g.fillRect(x * u + u * .48, 0, 8, S); }
  });
  const em = tex(S, S, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    for (const w of win) if (w.lit) { g.save(); shape(g, w); g.clip(); const gr = g.createLinearGradient(0, w[1], 0, w[1] + w[3]); gr.addColorStop(0, w.col); gr.addColorStop(1, '#7a4a22'); g.fillStyle = gr; g.fillRect(w[0], w[1], w[2], w[3]); if (w.cur < .4) { g.fillStyle = 'rgba(70,30,10,.5)'; g.fillRect(w[0], w[1], w[2] * .24, w[3]); g.fillRect(w[0] + w[2] * .76, w[1], w[2] * .24, w[3]); } g.restore(); }
  });
  const orm = tex(S, S, g => { g.fillStyle = 'rgb(0,205,0)'; g.fillRect(0, 0, S, S); g.fillStyle = 'rgb(0,22,235)'; for (const w of win) { shape(g, w); g.fill(); } }, { srgb: false });
  return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, vertexColors: true });
}
function shopfront() {
  const W = 2048, H = 512, n = 4, u = W / n, defs = [['#c8323c', 'LOANS'], ['#1b7d78', 'DINER'], ['#e0a324', 'PAWN'], ['#5a4bb0', 'CIGARS']];
  const base = (g, lit) => {
    g.fillStyle = lit ? '#000' : '#efe6da'; g.fillRect(0, 0, W, H);
    defs.forEach(([c, s], i) => {
      const x = i * u;
      if (!lit) { g.fillStyle = c; g.fillRect(x + 14, 40, u - 28, H - 40); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 14, H - 70, u - 28, 70); }
      g.fillStyle = lit ? '#1a0a05' : '#fff3da'; g.fillRect(x + 40, 56, u - 80, 84);
      g.fillStyle = lit ? '#ffd489' : c; g.font = '400 74px Limelight, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + u / 2, 102, u - 110);
      const gr = g.createLinearGradient(0, 165, 0, 440); lit ? (gr.addColorStop(0, '#ffd69a'), gr.addColorStop(1, '#8a4a1c')) : (gr.addColorStop(0, '#7f93a2'), gr.addColorStop(1, '#3f4d5e')); g.fillStyle = gr;
      g.fillRect(x + 40, 165, 250, 272); g.fillRect(x + 330, 165, 130, H - 185);
      if (!lit) { g.strokeStyle = '#fff3da'; g.lineWidth = 9; g.strokeRect(x + 40, 165, 250, 272); g.strokeRect(x + 330, 165, 130, H - 180); g.fillStyle = '#e9c057'; g.fillRect(x + 345, 330, 10, 52); }
      g.fillStyle = lit ? 'rgba(40,12,5,.8)' : 'rgba(40,30,45,.55)'; for (let k = 0; k < 5; k++) { const h = 30 + (k * 37 % 60); g.fillRect(x + 58 + k * 46, 432 - h, 30, h); }
    });
  };
  const map = tex(W, H, g => base(g, false)), em = tex(W, H, g => base(g, true));
  const orm = tex(W / 4, H / 4, g => { g.scale(.25, .25); g.fillStyle = 'rgb(0,150,0)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgb(0,18,220)'; for (let i = 0; i < n; i++) { g.fillRect(i * u + 40, 165, 250, 272); g.fillRect(i * u + 330, 165, 130, H); } }, { srgb: false });
  return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
}
const noiseN = tex(256, 256, (g, w, h) => { // tiling normal map for water and asphalt
  const f = new Float32Array(w * h), R = rng(5), wv = Array.from({ length: 26 }, () => [(R() * 9 | 0) - 4, (R() * 9 | 0) - 4, R() * 6.28, .4 + R()]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (const [a, b, p, m] of wv) s += Math.sin((a * x / w + b * y / h) * 6.283 + p) * m / (1 + Math.hypot(a, b) * .4); f[y * w + x] = s; }
  const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, dx = f[y * w + (x + 1) % w] - f[y * w + x], dy = f[((y + 1) % h) * w + x] - f[y * w + x]; im.data[i] = 128 - dx * 260; im.data[i + 1] = 128 - dy * 260; im.data[i + 2] = 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
}, { srgb: false });

const std = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .75, metalness: 0 }, o));
const M = {
  fac: [0, 1, 2, 3].map(i => facade(i, 11 + i * 7)), shop: shopfront(),
  paint: std({ vertexColors: true, roughness: .62 }), gloss: std({ vertexColors: true, roughness: .16, metalness: .25 }),
  gold: std({ color: 0xffb52e, roughness: .2, metalness: 1 }), chrome: std({ color: 0xcfd6df, roughness: .14, metalness: 1 }),
  glass: std({ color: 0x2a3646, roughness: .06, metalness: .9 }),
  neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
  roof: std({ vertexColors: true, roughness: .9, map: tex(256, 256, (g, w, h) => { g.fillStyle = '#ddd5cb'; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, ['#fff', '#b9aea4', '#cfc5ba'], 1, 4, .5); g.strokeStyle = 'rgba(90,70,70,.25)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }) }),
  road: std({ color: 0xffffff, roughness: .62, map: tex(512, 512, (g, w, h) => { g.fillStyle = '#4c4a55'; g.fillRect(0, 0, w, h); speckle(g, w, h, 26000, ['#3b3a45', '#5c5a66', '#444250', '#6a6672'], 1, 3.5, .7); g.strokeStyle = 'rgba(25,24,32,.45)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += rnd(-40, 40), y += rnd(-10, 45)); g.stroke(); } }), normalMap: noiseN, normalScale: new THREE.Vector2(.06, .06) }),
  walk: std({ vertexColors: true, roughness: .7, map: tex(512, 512, (g, w, h) => { const n = 4, u = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? '#e9c3b4' : '#f0d5c4'; g.fillRect(x * u, y * u, u, u); g.strokeStyle = 'rgba(110,70,70,.35)'; g.lineWidth = 3; g.strokeRect(x * u, y * u, u, u); } speckle(g, w, h, 6000, ['#fff', '#b98f84'], 1, 3, .28); }) }),
  plaza: std({ roughness: .38, metalness: 0, envMapIntensity: .6, map: tex(1024, 1024, (g, w, h) => { // terrazzo with fan inlay
    const u = w / 4; g.fillStyle = '#f7e9dc'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 5; y++) for (let x = -1; x < 5; x++) { const X = x * u + (y % 2 ? u / 2 : 0), Y = y * u; [['#e7705f', .5], ['#f7e9dc', .41], ['#2a9c94', .32], ['#f7e9dc', .23], ['#eab54b', .14]].forEach(([c, r]) => { g.fillStyle = c; g.beginPath(); g.arc(X + u / 2, Y, u * r, Math.PI, 0); g.fill(); }); }
    speckle(g, w, h, 9000, ['#fff', '#7a5560', '#e9b9a4', '#b7d6cf'], 1, 4, .35);
  }) }),
  sand: std({ color: 0xffffff, roughness: .95, map: tex(256, 256, (g, w, h) => { g.fillStyle = '#f3d6a4'; g.fillRect(0, 0, w, h); speckle(g, w, h, 9000, ['#fff0cb', '#dcb883', '#e8c892'], 1, 3, .6); }) }),
  water: std({ color: 0x35c8d6, roughness: .05, metalness: .2, normalMap: noiseN, normalScale: new THREE.Vector2(.35, .35) }),
  leaf: std({ side: THREE.DoubleSide, roughness: .7, alphaTest: .45, map: tex(256, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const y = h * .02 + i / 46 * h * .93, l = w * .49 * Math.min(1, .35 + Math.sin(i / 46 * Math.PI) * .95); g.strokeStyle = ['#3f9a4c', '#4fae55', '#2f8246', '#69bf5e'][i % 4]; g.lineWidth = 9; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * l * .5, y - 8, w / 2 + s * l, y - 34); g.stroke(); } } g.strokeStyle = '#a8bb5c'; g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); }, { repeat: false }) })
};
const glowTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, { repeat: false });

// ---------- geometry batching: everything static becomes a handful of draw calls ----------
const batch = new Map(), cols = []; // cols = collision boxes
function put(mat, geo, color = 0xffffff, k = 1) {
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count, c = C(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const key of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(key)) geo.deleteAttribute(key);
  geo.morphAttributes = {}; geo.clearGroups();
  if (!batch.has(mat)) batch.set(mat, []); batch.get(mat).push(geo); return geo;
}
function worldUV(g, s) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); ay >= ax && ay >= az ? u.setXY(i, p.getX(i) / s, p.getZ(i) / s) : ax > az ? u.setXY(i, p.getZ(i) / s, p.getY(i) / s) : u.setXY(i, p.getX(i) / s, p.getY(i) / s); } return g; }
const boxG = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const cylG = (x, y, z, r0, r1, h, s = 20) => new THREE.CylinderGeometry(r1, r0, h, s).translate(x, y + h / 2, z);
const solid = (x, y, z, w, h, d, o) => { const b = Object.assign({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, on: true }, o); cols.push(b); return b; };
function ring(w, d, r, seg = 6) { // rounded rectangle outline, with distance along it
  const p = []; r = Math.min(r, w / 2, d / 2);
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => { for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a); p.push({ x: sx * (w / 2 - r) + nx * r, z: sz * (d / 2 - r) + nz * r, nx, nz }); } });
  let L = 0; p[0].l = 0; for (let i = 1; i < p.length; i++) p[i].l = L += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); p.len = L + Math.hypot(p[0].x - p.at(-1).x, p[0].z - p.at(-1).z); return p;
}
function prism(cx, cz, w, d, r, y0, y1, { us = 1, v0 = 0, vs = 1, cap = true, side = true, bot = false } = {}) {
  const R = ring(w, d, r), P = [], N = [], U = [], n = R.length;
  for (let i = 0; i < n; i++) {
    const a = R[i], b = R[(i + 1) % n], la = a.l * us, lb = (i + 1 === n ? R.len : b.l) * us, va = (y0 - v0) * vs, vb = (y1 - v0) * vs;
    if (side) { P.push(cx + a.x, y0, cz + a.z, cx + a.x, y1, cz + a.z, cx + b.x, y1, cz + b.z, cx + a.x, y0, cz + a.z, cx + b.x, y1, cz + b.z, cx + b.x, y0, cz + b.z); N.push(a.nx, 0, a.nz, a.nx, 0, a.nz, b.nx, 0, b.nz, a.nx, 0, a.nz, b.nx, 0, b.nz, b.nx, 0, b.nz); U.push(-la, va, -la, vb, -lb, vb, -la, va, -lb, vb, -lb, va); }
    if (bot) { P.push(cx, y0, cz, cx + a.x, y0, cz + a.z, cx + b.x, y0, cz + b.z); N.push(0, -1, 0, 0, -1, 0, 0, -1, 0); U.push(0, 0, 0, 0, 0, 0); }
    if (cap) { P.push(cx, y1, cz, cx + b.x, y1, cz + b.z, cx + a.x, y1, cz + a.z); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); U.push(cx / 4, cz / 4, (cx + b.x) / 4, (cz + b.z) / 4, (cx + a.x) / 4, (cz + a.z) / 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
const trim = (cx, cz, w, d, r, y, h, out, color, mat = M.paint) => put(mat, prism(cx, cz, w + out * 2, d + out * 2, r + out, y, y + h, { bot: true }), color);

// ---------- the island ----------
const PASTEL = [0xffb8a3, 0xfff0d8, 0x9fe0d2, 0xffd58a, 0xf7a0ae, 0xbfe3f2, 0xfffaf0, 0xf5c3d8, 0xc9e6b6], NEON = [0xff3f8e, 0x20e0ff, 0xffb020, 0x57ff9a, 0xff5a30, 0xa070ff];
const pads = [], slots = [], safes = [], slotM = [], lamps = [], palms = [], spots = [], signs = [], roofs = [];
const banks = [[0, 61], [61, 0], [0, -61], [-61, 0]].map(([x, z]) => ({ x, z }));
const slot = (x, y, z, tier) => slots.push({ x, y, z, tier });
const Wd = rng(77), wr = (a, b) => a + Wd() * (b - a), wp = a => a[Wd() * a.length | 0];

function signTex(text, color, vert) {
  const n = text.length, w = vert ? 160 : 90 + n * 88, h = vert ? 60 + n * 122 : 190;
  const t = tex(w, h, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${vert ? 116 : 132}px Limelight, Georgia, serif`; g.lineJoin = 'round';
    const D = f => vert ? [...text].forEach((c, i) => f(c, w / 2, 88 + i * 122)) : f(text, w / 2, h / 2 + 8);
    g.shadowColor = color; g.shadowBlur = 24; g.strokeStyle = color; g.lineWidth = 9; D((s, x, y) => g.strokeText(s, x, y, w - 30)); g.shadowBlur = 0; g.fillStyle = '#fff6ea'; D((s, x, y) => g.fillText(s, x, y, w - 30));
    g.strokeStyle = color; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16);
  }, { repeat: false });
  return { t, a: w / h };
}
function sign(text, color, x, y, z, ry, size, vert) {
  const { t, a } = signTex(text, color, vert), h = vert ? size : size / a, w = h * a;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .02, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); signs.push(m);
  const back = new THREE.BoxGeometry(w * .98, h * .96, .22).rotateY(ry).translate(x - Math.sin(ry) * .16, y, z - Math.cos(ry) * .16); put(M.paint, back, 0x2b2742);
  return m;
}
function building(cx, cz, h, faceX, faceZ) {
  const w = 13.4, d = 13.4, r = wp([.25, .25, 2.4, 3.8]), col = wp(PASTEL), nc = wp(NEON), fac = Wd() * 4 | 0, y0 = .15, base = 4.15, top = h + .15;
  const R = ring(w, d, r), bays = Math.round(R.len / 3.4), us = bays / R.len / 4;
  put(M.shop, prism(cx, cz, w - .3, d - .3, r, y0, base, { us: 3 / R.len, vs: 1 / 4, v0: y0, cap: false }));
  put(M.fac[fac], prism(cx, cz, w, d, r, base, top, { us, vs: 1 / 16, v0: base, cap: false }), col);
  put(M.roof, prism(cx, cz, w - .02, d - .02, r, top - .05, top, { side: false }), 0xe9d9cc);
  put(M.paint, prism(cx, cz, w - .1, d - .1, r, base - .02, base, { side: false }), 0x554455);
  solid(cx, 0, cz, w, top, d, { roof: true });
  trim(cx, cz, w, d, r, base - .28, .3, .95, 0xfff6e8); trim(cx, cz, w, d, r, base - .16, .07, 1.0, nc, M.neon);
  for (let y = 8; y < h; y += 4) trim(cx, cz, w, d, r, y + .0, .14, .34, 0xfffaf0);
  // parapet: visual lip you can hop over
  const lip = prism(cx, cz, w + .3, d + .3, r + .15, top - .3, top + .32, { cap: false }); put(M.paint, lip, 0xfffaf0);
  const inn = prism(cx, cz, w - .5, d - .5, r, top + .32, top - .02, { cap: false }); put(M.paint, inn, 0xf3e6da);
  { const A = ring(w + .3, d + .3, r + .15), B = ring(w - .5, d - .5, r), P = []; for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, q = (p) => P.push(cx + p.x, top + .32, cz + p.z); q(A[i]); q(B[i]); q(B[j]); q(A[i]); q(B[j]); q(A[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); } put(M.paint, g, 0xfffaf0); }
  put(M.neon, prism(cx, cz, w + .42, d + .42, r + .2, top + .02, top + .1, { cap: false }), nc);
  spots.push({ x: cx, z: cz, s: 25, c: nc, y: .19 });
  // street-facing fin and awnings
  const fx = faceX, fz = faceZ, ex = cx + fx * w / 2, ez = cz + fz * d / 2;
  if (Wd() < .6 && h >= 12) { const fh = h - 4 + 2.6, g = fx ? boxG(ex + fx * .35, base, cz, .9, fh, 1.5) : boxG(cx, base, ez + fz * .35, 1.5, fh, .9); put(M.paint, g, 0xfffaf0); for (const s of [-.45, 0, .45]) put(M.neon, fx ? boxG(ex + fx * .83, base + .3, cz + s, .08, fh - .5, .1) : boxG(cx + s, base + .3, ez + fz * .83, .1, fh - .5, .08), nc); }
  // rooftop life
  if (h <= 12) {
    roofs.push({ x: cx, z: cz, y: top }); const ax = cx - fx * 3.4 + (fx ? 0 : 3.2), az = cz - fz * 3.4 + (fz ? 0 : 3.2);
    put(M.paint, boxG(ax, top, az, 2.4, 1.3, 2), 0xd8d2cc); put(M.paint, cylG(ax, top + 1.3, az, .7, .7, .12), 0x8b8790); solid(ax, top, az, 2.4, 1.3, 2);
    for (const [ox, oz] of [[-4.2, -4.2], [4.2, 4.2], [-4.2, 4.2], [4.2, -4.2], [0, 0], [0, 4.6]]) if (Math.abs(cx + ox - ax) > 1.8 || Math.abs(cz + oz - az) > 1.6) slot(cx + ox, top, cz + oz, 1);
    // bounce pad at street level that lobs you onto this roof
    const px = fx ? ex + fx * 2.1 : cx + 3.6, pz = fz ? ez + fz * 2.1 : cz + 3.6; pads.push({ x: px, y: .15, z: pz, tx: cx + fx * 2.2, ty: top, tz: cz + fz * 2.2 });
  } else {
    const t2 = top + 2.2; put(M.fac[fac], prism(cx, cz, 8, 8, Math.min(r, 2), top, t2, { us: 1 / 16, vs: 1 / 16 }), col); put(M.roof, prism(cx, cz, 8, 8, Math.min(r, 2), t2, t2, { side: false }), 0xe9d9cc); trim(cx, cz, 8, 8, Math.min(r, 2), t2 - .1, .3, .25, 0xfffaf0); solid(cx, top, cz, 8, 2.35, 8);
    put(M.chrome, cylG(cx, t2, cz, .12, .03, 5, 8)); put(M.neon, new THREE.SphereGeometry(.2, 10, 8).translate(cx, t2 + 5, cz), 0xff4040);
    for (const [ox, oz] of [[5.4, 0], [-5.4, 0], [0, 5.4], [0, -5.4]]) slot(cx + ox, top, cz + oz, 2);
  }
  return { cx, cz, h, w, top, ex, ez, fx, fz, nc };
}
const car = (() => { // one car body, reused with different paint
  const side = new THREE.Shape(); side.moveTo(-2.3, .35); side.lineTo(-2.35, .85); side.quadraticCurveTo(-2.2, 1.02, -1.5, 1.04); side.lineTo(1.1, 1.06); side.quadraticCurveTo(2.2, 1.0, 2.3, .75); side.lineTo(2.3, .35); side.closePath();
  const body = new THREE.ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: true, bevelSize: .12, bevelThickness: .14, bevelSegments: 3 }).translate(0, 0, -.75);
  const cb = new THREE.Shape(); cb.moveTo(-1.35, 1.05); cb.lineTo(-.95, 1.52); cb.quadraticCurveTo(-.2, 1.62, .3, 1.5); cb.lineTo(.95, 1.05); cb.closePath();
  const cab = new THREE.ExtrudeGeometry(cb, { depth: 1.25, bevelEnabled: true, bevelSize: .05, bevelThickness: .08, bevelSegments: 2 }).translate(0, 0, -.625);
  const roof = new RoundedBoxGeometry(1.25, .09, 1.35, 2, .04).translate(-.33, 1.6, 0);
  return (x, z, ry, color) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, .02, z), p = (mat, g, c, k) => put(mat, g.clone().applyMatrix4(m), c, k);
    p(M.gloss, body, color); p(M.glass, cab, 0xffffff); p(M.gloss, roof, 0xfff6ea);
    for (const wx of [-1.4, 1.4]) for (const s of [-1, 1]) { p(M.paint, new THREE.CylinderGeometry(.38, .38, .26, 16).rotateX(Math.PI / 2).translate(wx, .38, s * .82), 0x25232c); p(M.chrome, new THREE.CylinderGeometry(.21, .21, .28, 12).rotateX(Math.PI / 2).translate(wx, .38, s * .83)); }
    p(M.chrome, new RoundedBoxGeometry(.14, .16, 1.75, 2, .05).translate(2.42, .5, 0)); p(M.chrome, new RoundedBoxGeometry(.14, .16, 1.75, 2, .05).translate(-2.46, .5, 0));
    for (const s of [-1, 1]) { p(M.neon, new THREE.SphereGeometry(.13, 10, 8).translate(2.38, .78, s * .6), 0xfff0c0); p(M.neon, boxG(-2.44, .75, s * .62, .06, .14, .26), 0xff3020); }
    const a = Math.abs(Math.sin(ry)) > .5; solid(x, 0, z, a ? 1.9 : 4.9, 1.1, a ? 4.9 : 1.9); solid(x, 1.1, z, a ? 1.5 : 1.9, .55, a ? 1.9 : 1.5);
  };
})();
function bench(x, z, ry) { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, .15, z); for (let i = 0; i < 4; i++) put(M.paint, boxG(0, .45, -.24 + i * .15, 2, .06, .12).applyMatrix4(m), 0x2fa79c); for (let i = 0; i < 3; i++) put(M.paint, boxG(0, .62 + i * .15, -.34, 2, .11, .05).applyMatrix4(m), 0x2fa79c); for (const s of [-.8, .8]) put(M.gold, boxG(s, 0, -.05, .08, .48, .6).applyMatrix4(m)); const a = Math.abs(Math.sin(ry)) > .5; solid(x, 0, z, a ? .7 : 2, .65, a ? 2 : .7); }
function planter(x, z, w, d) { put(M.paint, prism(x, z, w, d, .5, .15, .8), 0xfffaf0); trim(x, z, w, d, .5, .72, .12, .1, 0xe7705f); put(M.paint, prism(x, z, w - .3, d - .3, .4, .8, .86), 0x6b4a3a); solid(x, 0, z, w, .85, d); for (let i = 0; i < w * d * 2.4; i++) { const g = new THREE.IcosahedronGeometry(wr(.22, .45), 1).translate(x + wr(-.5, .5) * (w - .7), .95 + wr(0, .2), z + wr(-.5, .5) * (d - .7)); put(M.paint, g, wp([0x3f8f4a, 0x57a653, 0x2f7a45, 0xf0668a, 0xffa23a])); } }
function umbrella(x, z, c) { put(M.paint, cylG(x, .15, z, .05, .05, 2.4, 8), 0xffffff); for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(1.7, .6, 8, 1, true, i * Math.PI / 4, Math.PI / 4).translate(x, 2.6, z); put(M.paint, g, i % 2 ? 0xffffff : c); } for (const s of [-1, 1]) { put(M.paint, boxG(x + s * 1.1, .42, z, .75, .08, 1.9), 0xffffff); put(M.paint, new THREE.BoxGeometry(.75, .08, .8).rotateX(-.7).translate(x + s * 1.1, .72, z - 1.1), c); } }
function lamp(x, z) { put(M.paint, cylG(x, .15, z, .16, .07, 4.4, 10), 0x24505a); put(M.gold, cylG(x, .15, z, .28, .2, .35, 12)); put(M.gold, cylG(x, 4.5, z, .1, .34, .16, 14)); put(M.neon, new THREE.SphereGeometry(.3, 14, 10).translate(x, 4.92, z), 0xffe0a8); solid(x, 0, z, .3, 4.5, .3); lamps.push({ x, z }); spots.push({ x, z, s: 11, c: 0xffb35a, y: .2 }); }
const palm = (x, z, s = 1, y = .15) => { palms.push({ x, z, y, s: s * wr(.85, 1.25), r: wr(0, 6.28) }); solid(x, 0, z, .5, 6, .5); };

function buildIsland() {
  // base, roads and sand
  put(M.road, worldUV(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), 7));
  solid(0, -2, 0, 400, 2, 400);
  const bands = [[-68, -32], [-22, -6], [6, 22], [32, 68]], mid = b => (b[0] + b[1]) / 2;
  // promenade frame
  for (const [x, z, w, d] of [[0, 74, 160, 12], [0, -74, 160, 12], [74, 0, 12, 136], [-74, 0, 12, 136]]) { put(M.walk, worldUV(boxG(x, 0, z, w, .15, d), 3.2), 0xfff2e6); solid(x, 0, z, w, .15, d); }
  { const S = [], U = [], I = []; const R0 = 79.5, rings = [[79.5, .1], [82, -.5], [90, -.9], [104, -1.7], [130, -4]]; rings.forEach(([r, y]) => { const q = ring(r * 2, r * 2, 8 + (r - R0), 8); q.push(q[0]); q.forEach(p => { S.push(p.x, y, p.z); U.push(p.x / 5, p.z / 5); }); }); const n = 37; for (let a = 0; a < rings.length - 1; a++) for (let i = 0; i < n - 1; i++) { const p = a * n + i; I.push(p, p + 1, p + n, p + 1, p + n + 1, p + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(20) < 0) { g.setIndex(I.reverse()); g.computeVertexNormals(); } put(M.sand, g); }
  for (const s of [-1, 1]) for (let i = -78; i <= 78; i += 2) for (const v of [0, 1]) { put(M.paint, v ? cylG(i, .15, s * 79, .1, .1, .7, 8) : cylG(s * 79, .15, i, .1, .1, .7, 8), 0xfffaf0); } // balustrade
  for (const s of [-1, 1]) { put(M.paint, boxG(0, .85, s * 79, 158.4, .14, .36), 0xfffaf0); put(M.paint, boxG(s * 79, .85, 0, .36, .14, 158.4), 0xfffaf0); solid(0, 0, s * 80, 170, 40, 1.8, { wall: true }); solid(s * 80, 0, 0, 1.8, 40, 170, { wall: true }); }

  // blocks
  const special = { '0,0,1': 'pool', '3,3,2': 'pool', '3,0,0': 'lot', '0,3,3': 'lot' }, names = [['HOTEL', 1], ['FLAMINGO', 0], ['CASINO', 0], ['MOTEL', 1], ['JAZZ', 1], ['LUCKY 7', 0], ['RIVIERA', 0], ['PALMS', 1], ['CASH', 1], ['TROPICANA', 0], ['CLUB', 1], ['NEPTUNE', 0]]; let ni = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if ((i === 1 || i === 2) && (j === 1 || j === 2)) continue;
    const bx = bands[i], bz = bands[j], w = bx[1] - bx[0], d = bz[1] - bz[0], cx = mid(bx), cz = mid(bz);
    put(M.walk, prism(cx, cz, w, d, 1.6, 0, .15), 0xffe4d4); trim(cx, cz, w, d, 1.6, .02, .1, .12, 0xd9cfc8); solid(cx, 0, cz, w, .15, d);
    const lx = w > 20 ? [cx - 10, cx + 10] : [cx], lz = d > 20 ? [cz - 10, cz + 10] : [cz]; let n = 0;
    for (const x of lx) for (const z of lz) {
      const sp = special[`${i},${j},${n++}`];
      const inner = Math.max(Math.abs(x), Math.abs(z)) < 45, fx = w > 20 && d <= 20 ? -Math.sign(x) * (Math.abs(x) < 50 ? 1 : -1) : 0, fz = fx ? 0 : (w <= 20 ? -Math.sign(z) * (Math.abs(z) < 50 ? 1 : -1) : -Math.sign(z) * (Math.abs(z) < 50 ? 1 : -1));
      if (sp === 'pool') {
        put(M.paint, prism(x, z, 11, 8, 3, .15, .32), 0xffffff); put(M.water, worldUV(prism(x, z, 10.2, 7.2, 2.7, .33, .35, { side: false }), 4)); spots.push({ x, z, s: 16, c: 0x30e0ff, y: .4 });
        for (const [ox, oz, c] of [[-5, 6, 0xe7705f], [0, 6, 0x2fa79c], [5, 6, 0xeab54b], [-5, -6.2, 0x2fa79c], [5, -6.2, 0xe7705f]]) umbrella(x + ox, z + oz, c);
        palm(x + 7, z - 7); palm(x - 7, z - 7); palm(x + 7.2, z + 3); for (const [ox, oz] of [[0, 0], [3, 1], [-3, -1], [0, -6], [-7, 0]]) slot(x + ox, .35, z + oz, 1); continue;
      }
      if (sp === 'lot') { for (let k = 0; k < 4; k++) { put(M.paint, boxG(x - 6 + k * 4, .151, z, .14, .01, 11), 0xffffff); } car(x - 4, z + 2, Math.PI / 2, 0xff5a4e); car(x + 4, z - 1, -Math.PI / 2, 0x2fb5ad); slot(x, .15, z, 1); slot(x - 7, .15, z - 6, 0); slot(x + 6, .15, z + 6, 0); slot(x, .15, z - 6, 0); palm(x + 7, z + 7); palm(x - 7, z + 7); continue; }
      const h = inner ? wp([8, 8, 12, 12]) : wp([8, 12, 12, 16, 20, 24]), b = building(x, z, h, fx, fz);
      if (ni < names.length && Wd() < .62) {
        const [t, v] = names[ni++], nc = '#' + C(wp(NEON)).getHexString(), ry = fx ? fx * Math.PI / 2 : fz > 0 ? 0 : Math.PI;
        if (v) { const off = 4.6, X = fx ? b.ex + fx * .9 : x + off, Z = fz ? b.ez + fz * .9 : z + off; sign(t, nc, X, Math.max(4.6 + 2.6, h - 1.4), Z, ry + Math.PI / 2, Math.min(6.4, h - 3), true); }
        else { sign(t, nc, fx ? b.ex - fx * .6 : x, b.top + 2.2, fz ? b.ez - fz * .6 : z, ry, 10, false); for (const s of [-3.6, 3.6]) put(M.paint, boxG(fx ? b.ex - fx * .8 : x + s, b.top, fz ? b.ez - fz * .8 : z + s, .16, 1.6, .16), 0x2b2742); }
      }
    }
    // alleys: loot, safes
    if (w > 20) for (let k = -2; k <= 2; k++) slot(cx, .15, cz + k * (d / 5.2), Wd() < .25 ? 1 : 0);
    if (d > 20) for (let k = -2; k <= 2; k++) if (k || w <= 20) slot(cx + k * (w / 5.2), .15, cz, Wd() < .25 ? 1 : 0);
    if (w > 20 && d > 20) safes.push({ x: cx + 2.4, y: .15, z: cz + 2.4 }); else safes.push(w > 20 ? { x: cx + 1.8, y: .15, z: cz + 4 } : { x: cx + 4, y: .15, z: cz + 1.8 });
  }
  // street furniture
  for (const a of [-27, 27]) for (const b of [-60, -44, 44, 60]) { slot(a, .02, b, 0); slot(b, .02, a, 0); }
  for (let k = 0; k < 28; k++) { const t = k / 28 * 4, s = t | 0, f = (t - s) * 54 - 27, p = [[f, -27], [27, f], [-f, 27], [-27, -f]][s]; slot(p[0], .02, p[1], 0); }
  for (const s of [-1, 1]) for (const b of [30, 38, 46, 54]) for (const o of [-2.6, 2.6]) { slot(o, .02, s * b, 0); slot(s * b, .02, o, 0); }
  for (let k = -70; k <= 70; k += 10) { if (Math.abs(k) < 5) continue; for (const s of [-1, 1]) { slot(k, .15, s * 74, 0); slot(s * 74, .15, k, 0); } }
  for (let k = -72; k <= 72; k += 12) for (const s of [-1, 1]) { palm(k, s * 77, 1.15); palm(s * 77, k, 1.15); if (Math.abs(k) > 9 && k % 24) { lamp(k + 5, s * 70.5); lamp(s * 70.5, k + 5); } else if (Math.abs(k) > 9) { bench(k + 4, s * 76.6, s > 0 ? Math.PI : 0); bench(s * 76.6, k + 4, s > 0 ? -Math.PI / 2 : Math.PI / 2); } }
  const carC = [0xff6a5a, 0x2fb5ad, 0xffd15c, 0xf7a0ae, 0x6cc3e8, 0xfff2dc, 0x7a68c9];
  for (const [x, z, r] of [[-23.6, 59, 1], [23.6, 58, 1], [-30.6, -59, 1], [30.6, -40, 1], [59, 30.6, 0], [58, -23.6, 0], [-60, 23.6, 0], [-42, -30.6, 0], [4.4, 42, 1], [-4.4, -42, 1], [44, -4.4, 0], [-59, 4.4, 0], [-30.6, 62, 1], [23.6, -62, 1], [62, 23.6, 0], [-62, -23.6, 0]]) car(x, z, r ? Math.PI / 2 * wp([1, -1]) : wp([0, Math.PI]), wp(carC));
  // markings
  const line = (x, z, w, d, c = 0xfff4e0) => put(M.paint, boxG(x, .006, z, w, .012, d), c);
  for (let k = -66; k <= 66; k += 4) { if (Math.abs(k) < 22 || Math.abs(k) > 33) for (const a of [-27, 27]) { line(a, k, .16, 1.9); line(k, a, 1.9, .16); } if (Math.abs(k) > 34) { line(0, k, .16, 1.9, 0xffcf5a); line(k, 0, 1.9, .16, 0xffcf5a); } }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const o = -4.6 + k * 1.85; line(o, s * 33, .9, 2.2); line(s * 33, o, 2.2, .9); line(o, s * 21.2 + s * 1.9, .9, 1.9); line(s * 23.1, o, 1.9, .9); }

  // plaza
  put(M.plaza, worldUV(prism(0, 0, 43.6, 43.6, 6, 0, .15), 6.5)); solid(0, 0, 0, 43.6, .15, 43.6); trim(0, 0, 43.6, 43.6, 6, .02, .1, .12, 0xd9cfc8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { planter(sx * 12.5, sz * 16.6, 5, 1.6); planter(sx * 16.6, sz * 12.5, 1.6, 5); palm(sx * 12.5, sz * 16.6, .9, .8); palm(sx * 16.6, sz * 12.5, .9, .8); lamp(sx * 18.4, sz * 18.4); lamp(sx * 7.4, sz * 20.4); bench(sx * 9.6, sz * 12.4, sz > 0 ? 0 : Math.PI); }
  for (const [x, z] of [[-19.6, -7], [19.6, 7], [-7, 18.6], [7, -18.6]]) slotM.push({ x, z, ry: Math.abs(x) > 15 ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? Math.PI : 0) });
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283 + .26; slot(Math.sin(a) * 10.6, .15, Math.cos(a) * 10.6, k % 3 ? 0 : 1); }

  // the Vault: four doors on a gold pavilion
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { put(M.paint, prism(sx * 5.2, sz * 5.2, 3.8, 3.8, 1.2, .15, 5.6), 0xfff3e2); for (let k = 0; k < 4; k++) trim(sx * 5.2, sz * 5.2, 3.8, 3.8, 1.2, .5 + k * 1.35, .16, .07, 0xffffff, M.gold); put(M.neon, prism(sx * 5.2, sz * 5.2, 3.95, 3.95, 1.25, 5.1, 5.2), 0xffb020); solid(sx * 5.2, 0, sz * 5.2, 3.8, 5.6, 3.8); }
  put(M.paint, prism(0, 0, 15.6, 15.6, 3, 5.5, 6.3, { bot: true }), 0xfff3e2); trim(0, 0, 15.6, 15.6, 3, 5.75, .3, .1, 0xffffff, M.gold); put(M.neon, prism(0, 0, 15.9, 15.9, 3.1, 5.55, 5.62), 0xff3f8e); solid(0, 5.5, 0, 15.6, .8, 15.6);
  { const g = prism(0, 0, 13.6, 13.6, 2.5, 5.48, 5.48, { side: false }), p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + k]; p[i + k] = p[i + 3 + k]; p[i + 3 + k] = t; } g.computeVertexNormals(); put(M.gold, g); }
  put(M.gold, prism(0, 0, 14, 14, 2, .15, .17, { side: false }));
  put(M.paint, cylG(0, 6.3, 0, 5, 4.7, .8, 40), 0xfff3e2); put(M.neon, cylG(0, 6.95, 0, 4.8, 4.8, .08, 40), 0xffb020); put(M.gold, new THREE.SphereGeometry(4.2, 40, 20, 0, 6.283, 0, Math.PI / 2).translate(0, 7.1, 0)); for (let k = 0; k < 12; k++) put(M.paint, new THREE.TorusGeometry(4.22, .09, 6, 20, Math.PI / 2).rotateY(k * Math.PI / 6).translate(0, 7.1, 0), 0xfff3e2); put(M.gold, cylG(0, 11.2, 0, .4, .2, 1, 12)); solid(0, 6.3, 0, 7, 4.4, 7);
  for (const [x, z] of [[6.2, 0], [-6.2, 0], [0, 6.2], [0, -6.2]]) slot(x, 6.3, z, 2); pads.push({ x: 13.4, y: .15, z: 0, tx: 6.2, ty: 6.3, tz: 0 }, { x: -13.4, y: .15, z: 0, tx: -6.2, ty: 6.3, tz: 0 });
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) slot(x * 2, .17, z * 2, 3); for (const [x, z] of [[4.6, 0], [-4.6, 0], [0, 4.6], [0, -4.6]]) slot(x, .17, z, 3);
  // winners' podium
  [[0, 1.3, 0], [-2.4, .85, 1], [2.4, .5, 2]].forEach(([x, h, i]) => { put(M.paint, prism(x, 15.4, 2.3, 2, .35, .15, .15 + h), [0xffd15c, 0xe9eef2, 0xe79a6a][i]); trim(x, 15.4, 2.3, 2, .35, .15 + h - .14, .1, .04, 0xffffff, M.gold); solid(x, 0, 15.4, 2.3, .15 + h, 2); });

  // banks
  for (const b of banks) { const { x, z } = b; put(M.paint, prism(x, z, 1.9, 1.9, .5, 0, 3.2), 0xfff3e2); for (let k = 0; k < 3; k++) trim(x, z, 1.9, 1.9, .5, 2.3 + k * .3, .1, .08, 0xffffff, M.gold); for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { put(M.neon, boxG(x + sx * .97, 1.1, z + sz * .97, sz ? 1 : .05, .7, sx ? 1 : .05), 0x4dffa8, .7); put(M.chrome, boxG(x + sx * 1.02, .8, z + sz * 1.02, sz ? 1 : .2, .12, sx ? 1 : .2)); } put(M.gold, new THREE.SphereGeometry(.62, 20, 14).translate(x, 3.7, z)); solid(x, 0, z, 1.9, 3.6, 1.9); }
  // towers reachable by a second bounce: pads on 12 m roofs next to taller neighbours
  // distant hills, yachts
  for (let k = 0; k < 16; k++) { const a = wr(0, 6.28), r = wr(420, 560); put(M.paint, new THREE.SphereGeometry(1, 16, 8).scale(wr(40, 110), wr(16, 52), wr(40, 90)).translate(Math.sin(a) * r, -4, Math.cos(a) * r), 0x6a6f9a); }
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + wr(0, .4), r = wr(125, 210), m = new THREE.Matrix4().makeRotationY(wr(0, 6.28)).setPosition(Math.sin(a) * r, -1.35, Math.cos(a) * r), p = (mt, g, c) => put(mt, g.applyMatrix4(m), c); const s = new THREE.Shape(); s.moveTo(-6, 0); s.lineTo(4, 0); s.quadraticCurveTo(7, .6, 9, 2.2); s.lineTo(-6.4, 2); s.closePath(); p(M.gloss, new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelSize: .2, bevelThickness: .5 }).translate(0, 0, -1.5), 0xffffff); p(M.gloss, new RoundedBoxGeometry(6, 1.4, 2.6, 2, .4).translate(-1, 2.9, 0), 0xffffff); p(M.glass, new THREE.BoxGeometry(5, .5, 2.8).translate(-.6, 3, 0)); p(M.neon, new THREE.BoxGeometry(8, .1, 3.6).translate(-1, 1.9, 0), wp(NEON)); if (k % 2) { p(M.paint, new THREE.CylinderGeometry(.1, .1, 13, 6).translate(0, 8, 0), 0xffffff); const q = new THREE.Shape(); q.moveTo(.3, 0); q.lineTo(5.4, 0); q.lineTo(.3, 10.6); q.closePath(); p(M.paint, new THREE.ExtrudeGeometry(q, { depth: .06, bevelEnabled: false }).translate(0, 3.6, 0), 0xfff0dc); } }
  // drop loot spawns that ended up inside something
  for (let i = slots.length - 1; i >= 0; i--) { const s = slots[i]; if (s.tier < 3 && blockedAt(s.x, s.y + .3, s.z, .35)) slots.splice(i, 1); }
}
function blockedAt(x, y, z, r) { for (const b of cols) if (b.on && y > b.y0 && y < b.y1 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return b; return null; }

buildIsland();
for (const s of safes) solid(s.x, s.y, s.z, 1.1, 1.3, 1.1);
for (const s of slotM) solid(s.x, 0, s.z, 1.3, 2.3, 1.3);
for (const [mat, list] of batch) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = mat !== M.neon && mat !== M.road && mat !== M.sand && mat !== M.water; m.receiveShadow = mat !== M.neon; scene.add(m); list.forEach(g => g.dispose()); }

// vault doors, the only colliders that move
const doors = [[0, 5.6, 6.8, .5], [0, -5.6, 6.8, .5], [5.6, 0, .5, 6.8], [-5.6, 0, .5, 6.8]].map(([x, z, w, d]) => {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, 5.35, d).translate(0, 2.68, 0), M.gold); m.castShadow = true; g.add(m);
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.15, .13, 10, 28), M.chrome); t.position.set(w < 1 ? s * .3 : 0, 2.6, w < 1 ? 0 : s * .3); if (w < 1) t.rotation.y = Math.PI / 2; g.add(t); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 2.7, 8), M.chrome); b.position.copy(t.position); w < 1 ? b.rotation.x = k * Math.PI / 3 : b.rotation.z = k * Math.PI / 3; g.add(b); } }
  g.position.set(x, .15, z); scene.add(g); return { g, col: solid(x, 0, z, w, 5.6, d, { door: true }), y: 0 };
});
const coinG = (() => { const f = tex(256, 256, (g, w) => { g.fillStyle = '#e8a824'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff0b0'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, w / 2, 104, 0, 7); g.stroke(); g.fillStyle = '#fff3bd'; g.font = '800 190px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', w / 2, w / 2 + 8); }, { repeat: false }); return new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, .4, 44).rotateX(Math.PI / 2), [M.gold, std({ map: f, metalness: 1, roughness: .22 }), std({ map: f, metalness: 1, roughness: .22 })]); })();
coinG.position.y = 14; coinG.castShadow = true; scene.add(coinG);

// instanced palms with wind
const wind = { value: 0 };
{ const n = palms.length, o = new THREE.Object3D(), pts = [V(0, 0, 0), V(.12, 2, 0), V(.45, 4, 0), V(1, 6, 0)], cv = new THREE.CatmullRomCurve3(pts);
  const tg = new THREE.TubeGeometry(cv, 14, .2, 8); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i), c = cv.getPoint(clamp(y / 6, 0, 1)), k = 1.35 - y * .1 + (Math.sin(y * 9) > 0 ? .07 : 0); tp.setX(i, c.x + (tp.getX(i) - c.x) * k); tp.setZ(i, tp.getZ(i) * k); } tg.computeVertexNormals();
  const fr = []; for (let k = 0; k < 11; k++) { const g = new THREE.PlaneGeometry(1.35, 3.6, 2, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + 1.8) / 3.6, x = p.getX(i), up = k % 2 ? .75 : .35; p.setXYZ(i, x * (1 - t * .3), Math.sin(t * 2.2) * up - t * t * (k % 2 ? 1.5 : 2.2) - Math.abs(x) * .4, t * 3.2); } g.rotateY(k / 11 * 6.283 + (k % 3) * .1).translate(1, 6, 0); fr.push(g); }
  for (let k = 0; k < 4; k++) fr.push(new THREE.SphereGeometry(.17, 8, 6).translate(1 + Math.sin(k * 1.6) * .22, 5.8, Math.cos(k * 1.6) * .22));
  const lg = mergeGeometries(fr); lg.computeVertexNormals();
  M.leaf.onBeforeCompile = s => { s.uniforms.uW = wind; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat wd=length(position.xz-vec2(1.,0.));vec4 wp0=instanceMatrix*vec4(0.,0.,0.,1.);transformed.y+=sin(uW*1.7+wp0.x*.3+wp0.z*.2+position.x*1.3)*.07*wd*wd*.5;transformed.x+=sin(uW*1.1+wp0.z*.3)*.045*wd;`); };
  const T = new THREE.InstancedMesh(tg, std({ color: 0xb08f72, roughness: .9 }), n), L = new THREE.InstancedMesh(lg, M.leaf, n);
  palms.forEach((p, i) => { o.position.set(p.x, p.y - .1, p.z); o.rotation.y = p.r; o.scale.setScalar(p.s); o.updateMatrix(); T.setMatrixAt(i, o.matrix); L.setMatrixAt(i, o.matrix); });
  T.castShadow = L.castShadow = T.receiveShadow = L.receiveShadow = true; T.frustumCulled = L.frustumCulled = false; scene.add(T, L); }

// night-time pools of light on the ground
const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
{ const gs = spots.map(s => { const g = new THREE.PlaneGeometry(s.s, s.s).rotateX(-Math.PI / 2).translate(s.x, s.y, s.z), c = C(s.c), a = new Float32Array(12); for (let i = 0; i < 4; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }); const m = new THREE.Mesh(mergeGeometries(gs), poolMat); m.renderOrder = 2; scene.add(m); }

// ---------- sky, sea and the setting sun ----------
const sky = { uSun: { value: V(0, .2, 1) }, uZen: { value: C(0) }, uHor: { value: C(0) }, uOpp: { value: C(0) }, uGlow: { value: C(0) }, uNight: { value: 0 }, uTime: { value: 0 } };
const SKYGL = `uniform vec3 uSun,uZen,uHor,uOpp,uGlow;uniform float uNight,uTime;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 skyBase(vec3 d){float y=max(d.y,0.);vec2 sa=normalize(uSun.xz+1e-4),da=normalize(d.xz+1e-4);float az=dot(sa,da)*.5+.5;
 vec3 hor=mix(uOpp,uHor,smoothstep(.1,.95,az));vec3 c=mix(hor,uZen,pow(smoothstep(0.,.75,y),.55));
 float s=max(dot(d,uSun),0.);c+=uGlow*(pow(s,6.)*.35+pow(s,48.)*.8)*(1.-uNight*.8);return c;}`;
const skyMat = new THREE.ShaderMaterial({ uniforms: sky, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;${SKYGL}
void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
 if(d.y>.0){vec2 p=d.xz/(d.y+.16)*1.3+uTime*.006;float n=fbm(p),n2=fbm(p+uSun.xz*.18);float cl=smoothstep(.47,.78,n)*smoothstep(.02,.2,d.y);float lit=clamp((n-n2)*3.5+.55,0.,1.);
  vec3 cc=mix(mix(uZen,uOpp,.55)*.85,uGlow*.85+uHor*.55,lit);c=mix(c,cc,cl*.8*(1.-uNight*.55));
  vec2 g=d.xz/(d.y+.35)*90.;vec2 id=floor(g);float st=h2(id);float tw=.6+.4*sin(uTime*2.+st*90.);c+=vec3(.9,.95,1.)*smoothstep(.991,1.,st)*smoothstep(.45,.05,length(fract(g)-.5))*uNight*tw*(1.-cl)*2.;}
 float s=dot(d,uSun);c+=mix(uGlow*14.,vec3(1.7,1.8,2.1),uNight)*smoothstep(mix(.9988,.9992,uNight),mix(.9993,.9994,uNight),s);
 gl_FragColor=vec4(c,1.);#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace(';#include <tone', ';\n#include <tone') });
const dome = new THREE.Mesh(new THREE.SphereGeometry(800, 40, 24), skyMat); dome.frustumCulled = false; scene.add(dome);
const envScene = new THREE.Scene(); { const g = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyMat); envScene.add(g); const f = new THREE.Mesh(new THREE.CircleGeometry(49, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: 0x8a6a60 })); f.name = 'floor'; envScene.add(f); }
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null, envAt = -99;
const seaMat = new THREE.ShaderMaterial({ uniforms: Object.assign({ uN: { value: noiseN }, uDeep: { value: C(0x0b5c78) } }, sky), vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vW;uniform sampler2D uN;uniform vec3 uDeep;${SKYGL}
void main(){vec2 p=vW.xz;float dist=length(cameraPosition-vW);vec3 n=texture2D(uN,p*.035+uTime*vec2(.012,.008)).xyz+texture2D(uN,p*.011-uTime*vec2(.006,.009)).xyz+texture2D(uN,p*.12+uTime*vec2(-.03,.02)).xyz*.6-vec3(1.3,1.3,1.3);
 float fl=1./(1.+dist*.006);vec3 N=normalize(vec3(n.x*.42*fl,1.,n.y*.42*fl)),v=normalize(vW-cameraPosition);vec3 r=reflect(v,N);r.y=abs(r.y);float f=.03+.97*pow(1.-max(dot(-v,N),0.),5.);
 float R=max(max(abs(p.x),abs(p.y))-80.,0.);float sh=exp(-R*.05);vec3 deep=mix(uDeep,vec3(.15,.75,.72),sh*.8)*(mix(1.,.12,uNight))*(uHor*.35+.4);
 vec3 c=mix(deep,skyBase(r),f);c+=mix(uGlow*9.,vec3(1.2,1.3,1.6)*2.5,uNight)*pow(max(dot(r,uSun),0.),420.);
 float foam=smoothstep(.0,1.,sin(R*.55-uTime*.7+n.x*5.)*.5+.5);foam*=smoothstep(15.,8.5,R)*smoothstep(7.,8.5,R);c=mix(c,uHor*.8+.25*(1.-uNight),foam*.55);
 c=mix(c,skyBase(normalize(vec3(v.x,.02,v.z))),smoothstep(250.,780.,dist));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
{ const m = new THREE.Mesh(new THREE.CircleGeometry(790, 48).rotateX(-Math.PI / 2), seaMat); m.position.y = -.95; scene.add(m); }

const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 260 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0x886655, .6); scene.add(hemi);
const pts = [[0, 3.4, 0, 0xffb347, 60, 16], ...banks.map(b => [b.x, 3, b.z, 0x4dffa8, 40, 15])].map(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, 0, d, 1.6); l.position.set(x, y, z); l.max = i; scene.add(l); return l; });
// sky keyframes: [round progress, zenith, sun horizon, far horizon, glow, sun light, sun strength, elevation]
const KEY = [
  [0, 0x3b8fd0, 0xffdca0, 0xbfd9e2, 0xffb85c, 0xffdfae, 4.3, .36],
  [.3, 0x3f7fc4, 0xffbc74, 0xd9c3cf, 0xff9640, 0xffc27c, 4.2, .22],
  [.55, 0x46509e, 0xff8a4c, 0xc98fb0, 0xff6126, 0xff9150, 3.6, .1],
  [.7, 0x2b2f74, 0xf0563f, 0x7a5a9c, 0xff4320, 0xff8258, 1.5, .02],
  [.8, 0x12184a, 0x8f3f72, 0x33336f, 0x9a2f50, 0x7f8fd8, .5, -.05],
  [1, 0x060b28, 0x33265e, 0x151a44, 0x3a2360, 0x86a0ff, .9, -.1]];
let nightK = 0;
function setSky(p, force) {
  let i = 0; while (i < KEY.length - 2 && p > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((p - a[0]) / (b[0] - a[0]), 0, 1), mixc = (u, k, m = 1) => u.copy(C(a[k])).lerp(C(b[k]), t).multiplyScalar(m);
  mixc(sky.uZen.value, 1); mixc(sky.uHor.value, 2); mixc(sky.uOpp.value, 3); mixc(sky.uGlow.value, 4); mixc(sun.color, 5);
  nightK = smooth(.6, .82, p); const el = lerp(a[7], b[7], t), moon = p > .77, az = .62; sky.uNight.value = nightK;
  if (moon) sky.uSun.value.set(-.5, .55, -.67).normalize(); else sky.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  sun.intensity = lerp(a[6], b[6], t) * (moon ? smooth(.77, .86, p) : 1 - smooth(.72, .77, p));
  scene.fog.color.copy(sky.uOpp.value).lerp(sky.uHor.value, .45).multiplyScalar(.9); scene.fog.density = lerp(.0036, .0052, nightK);
  hemi.color.copy(sky.uZen.value).lerp(C(0xffffff), .3); hemi.groundColor.copy(sky.uHor.value).multiplyScalar(.5); hemi.intensity = lerp(.75, .9, nightK);
  M.fac.forEach(m => m.emissiveIntensity = nightK * 1.25 + smooth(.4, .6, p) * .25); M.shop.emissiveIntensity = .12 + nightK * 1.25; M.neon.color.setScalar(lerp(.95, 3.4, nightK)); poolMat.opacity = nightK * .42;
  signs.forEach((s, k) => s.material.color.setScalar(lerp(.95, 2.3, nightK) * (s.flick || 1))); pts.forEach((l, k) => l.intensity = l.max * lerp(.12, 1, nightK) * (k ? 1 : doors[0].y > 1 ? 2.2 : .5));
  envScene.getObjectByName('floor').material.color.copy(sky.uHor.value).multiplyScalar(.35);
  scene.environmentIntensity = lerp(.62, .8, nightK);
  if (force || now() - envAt > 7) { envAt = now(); const r = pmrem.fromScene(envScene, .02, .1, 100); scene.environment = r.texture; envRT?.dispose(); envRT = r; }
}
function aimSun(x, z) { const s = 116 / 2048, d = sky.uSun.value.y < .06 ? V(sky.uSun.value.x, .06, sky.uSun.value.z).normalize() : sky.uSun.value; x = Math.round(x / s / 8) * s * 8; z = Math.round(z / s / 8) * s * 8; sun.target.position.set(x, 0, z); sun.position.set(x, 0, z).addScaledVector(d, 130); }
