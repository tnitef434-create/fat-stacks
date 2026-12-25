// ---------- renderer and shared helpers ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(save.fov, 1, .06, 1600); cam.rotation.order = 'YXZ';
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
const onResize = [];
renderer.debug.checkShaderErrors = location.hostname === 'localhost'; // asking for the log makes the browser wait for the graphics driver
// what is hidden does not need its bones and wheels put in place
scene.updateMatrixWorld = function (f) { for (const c of this.children) if (c.visible && (c.matrixAutoUpdate || c.matrixWorldNeedsUpdate || f || c.children.length)) c.updateMatrixWorld(f); };
// pieces that share a material are drawn in one go
function packGroups(g) { if (!g.groups?.length) return g; const ix = g.index?.array, by = new Map(), out = []; for (const r of g.groups) { let a = by.get(r.materialIndex); if (!a) by.set(r.materialIndex, a = []); const n = Math.min(r.start + r.count, ix ? ix.length : g.attributes.position.count); for (let i = r.start; i < n; i++) a.push(ix ? ix[i] : i); } if (by.size === g.groups.length) return g; g.clearGroups(); for (const [m, a] of by) { g.addGroup(out.length, a.length, m); for (const i of a) out.push(i); } g.setIndex(out); return g; }
// things on layer 1 are only seen by the sun: light stand-ins that throw the shadows of the detailed models
{ const S = renderer.shadowMap, r = S.render; S.render = (a, s, c) => { c.layers.enable(1); r.call(S, a, s, c); c.layers.disable(1); }; }
// which graphics chip did the browser give us? A laptop with two often hands out the slow one; that gets a lighter city, and the menu says how to switch
const CHIP = (() => { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { return ''; } })();
const WEAK = !/nvidia|geforce|quadro|\brtx|\bgtx|radeon(\(tm\))? (rx|pro)|\brx ?\d{3,4}|80[56]0s|apple|arc(\(tm\))? [ab]\d{3}/i.test(CHIP) && /intel|radeon|vega|\bamd\b|adreno|mali|powervr|videocore|swiftshader|llvmpipe|basic render/i.test(CHIP);
const LOWQ = save.qual === 'low' || WEAK && save.qual === 'auto', TAU = Math.PI * 2;
const ASSET = location.protocol === 'file:' ? 'https://tnitef434-create.github.io/fat-stacks/assets/' : 'assets/'; // a saved copy borrows the art from the site

// ---------- loading: everything waits on this list ----------
const PACKS = /*__PACKS__*/{}, CDN = 'https://cdn.jsdelivr.net/gh/tnitef434-create/fat-stacks@main/assets/'; // name: [version, bytes]
const loads = [], track = p => { loads.push(p); return p; }, loadAll = Object.values(PACKS).reduce((a, p) => a + p[1], 0); let loadGot = 0;
async function get(n) { // a file, however shaky the line: four tries at the site, then a mirror
  const [v, size] = PACKS[n]; let err; for (let k = 0; k < 6; k++) { let mine = 0; if (k) await new Promise(r => setTimeout(r, 350 * 2 ** Math.min(k, 4))); try {
    const r = await fetch((k < 4 ? ASSET : CDN) + n + '.bin?' + v, k ? { cache: 'reload' } : {}); if (!r.ok) throw new Error(r.status); const out = new Uint8Array(size), rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; out.set(value, mine); mine += value.length; loadGot += value.length; $('loadBar').style.width = 6 + loadGot / loadAll * 72 + '%'; } if (mine !== size) throw new Error('cut short'); return out;
  } catch (e) { err = e; loadGot -= mine; } } throw new Error(`Could not load ${n} (${err?.message}). Check your connection and reload.`);
}
async function bin(n) { // gzip: u32 header size, JSON header, then raw arrays
  const b = await new Response(new Blob([await get(n)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h = new DataView(b).getUint32(0, true);
  return { meta: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), b, o: 4 + h };
}
function unpack(f, m, flipV) { // 16-bit positions and uvs, 8-bit normals back to a geometry
  const g = new THREE.BufferGeometry(), n = m.n, p = new Uint16Array(f.b, f.o + m.p, n * 3), P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = m.mn[i % 3] + p[i] / 65535 * m.s[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const q = new Int8Array(f.b, f.o + m.q, n * 4), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 3 + k] = q[i * 4 + k] / 127; g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  const U = new Float32Array(n * 2); if (m.u !== undefined) { const u = new Uint16Array(f.b, f.o + m.u, n * 2); for (let i = 0; i < n; i++) { U[i * 2] = m.um[0] + u[i * 2] / 65535 * m.us[0]; const v = m.um[1] + u[i * 2 + 1] / 65535 * m.us[1]; U[i * 2 + 1] = flipV ? 1 - v : v; } } g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (m.c !== undefined) { const c = new Uint8Array(f.b, f.o + m.c, n * 4), K = new Float32Array(n * 3), t = C(0); for (let i = 0; i < n; i++) { t.setRGB(c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255, THREE.SRGBColorSpace); t.toArray(K, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(K, 3)); }
  if (m.si !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + m.si, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(f.b, f.o + m.sw, n * 4), 4, true)); }
  g.setIndex(new THREE.BufferAttribute(m.w ? new Uint32Array(f.b, f.o + m.i, m.ic) : new Uint16Array(f.b, f.o + m.i, m.ic), 1)); return g;
}
const peopleP = track(bin('people')), animP = track(bin('anims'));
const texCache = {}, pics = {}, picsP = Promise.all(Object.keys(PACKS).filter(n => n.startsWith('tex')).map(async n => { const b = await get(n), h = new DataView(b.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + h))); for (const k in H) pics[k] = b.subarray(4 + h + H[k][0], 4 + h + H[k][0] + H[k][1]); })); track(picsP);
function photo(name, { srgb = true, flip = false } = {}) { // a texture that fills itself in when its file arrives
  if (texCache[name]) return texCache[name]; const t = texCache[name] = new THREE.Texture(); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = LOWQ ? 2 : 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  track(picsP.then(async () => { if (!pics[name]) throw new Error('No picture called ' + name); const b = new Blob([pics[name]], { type: 'image/webp' }); pics[name].used = 1; let o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flip ? 'flipY' : 'none' }; let im = await createImageBitmap(b, o); if (LOWQ && im.width > 512) im = await createImageBitmap(b, { ...o, resizeWidth: im.width / 2, resizeHeight: im.height / 2, resizeQuality: 'high' }); t.image = im; t.needsUpdate = true; })); return t;
}
function tex(w, h, draw, { srgb = true, repeat = true } = {}) { // a texture drawn in code
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const noiseT = tex(256, 256, (g, w, h) => { // tiling cloud noise: R broad, G fine, B grain
  const im = g.createImageData(w, h), R = rng(9), oct = (n, seed) => { const Q = rng(seed), a = Float32Array.from({ length: n * n }, () => Q()); return (x, y) => { const u = x / w * n, v = y / h * n, i = Math.floor(u), j = Math.floor(v), f = u - i, k = v - j, s = f * f * (3 - 2 * f), t = k * k * (3 - 2 * k), at = (p, q) => a[(q % n) * n + p % n]; return lerp(lerp(at(i, j), at(i + 1, j), s), lerp(at(i, j + 1), at(i + 1, j + 1), s), t); }; };
  const A = [4, 8, 16, 32, 64].map((n, i) => oct(n, 3 + i)), B = [16, 32, 64, 128].map((n, i) => oct(n, 40 + i)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; let s = 0, m = .5, t = 0; for (const f of A) { s += f(x, y) * m; m *= .5; } m = .5; for (const f of B) { t += f(x, y) * m; m *= .5; } im.data[i] = clamp((s - .28) * 2.2, 0, 1) * 255; im.data[i + 1] = clamp((t - .25) * 2, 0, 1) * 255; im.data[i + 2] = R() * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
}, { srgb: false });
// street dirt, one tile: R spills and soot, G chewing gum and specks, B cracks
const dirtT = tex(LOWQ ? 512 : 1024, LOWQ ? 512 : 1024, (g, w, h) => {
  const ch = f => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, w, h); f(q); return q.getImageData(0, 0, w, h).data; }, k = w / 1024, R = rng(71), r = (a, b) => a + R() * (b - a);
  const wrap = (q, x, y, m, f) => { for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = x + i * 1024, Y = y + j * 1024; if (X < -m || Y < -m || X > 1024 + m || Y > 1024 + m) continue; q.save(); q.scale(k, k); q.translate(X, Y); f(q); q.restore(); } };
  const blob = (R0, n, wob) => { const a = Array.from({ length: n }, () => R0 * (1 + (R() - .5) * wob)); return q => { q.beginPath(); for (let i = 0; i <= n; i++) { const p = a[i % n], p1 = a[(i + 1) % n], t = i / n * TAU, t1 = (i + 1) / n * TAU, mx = (Math.cos(t) * p + Math.cos(t1) * p1) / 2, my = (Math.sin(t) * p + Math.sin(t1) * p1) / 2; i ? q.quadraticCurveTo(Math.cos(t) * p, Math.sin(t) * p, mx, my) : q.moveTo(mx, my); } }; };
  const A = ch(q => { q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const x = r(0, 1024), y = r(0, 1024), z = r(60, 190), a = r(.10, .30); wrap(q, x, y, z, q => { const gr = q.createRadialGradient(0, 0, 0, 0, 0, z); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(-z, -z, z * 2, z * 2); }); }
    for (let i = 0; i < 34; i++) { const x = r(0, 1024), y = r(0, 1024), z = r(9, 46), b = blob(z, 11, .7), a = r(.25, .7), ring = R() < .4, dr = Array.from({ length: 9 }, () => [r(-1, 1) * z * 2.1, r(-1, 1) * z * 2.1, r(1, z * .16)]); wrap(q, x, y, z * 2.4, q => { b(q); q.fillStyle = `rgba(255,255,255,${ring ? a * .35 : a})`; q.fill(); if (ring) { q.strokeStyle = `rgba(255,255,255,${a})`; q.lineWidth = 3; q.stroke(); } for (const d of dr) { q.beginPath(); q.arc(d[0], d[1], d[2], 0, TAU); q.fillStyle = `rgba(255,255,255,${a})`; q.fill(); } }); }
    for (let i = 0; i < 12; i++) { const x = r(0, 1024), y = r(0, 1024), P = [[0, 0]]; let t = r(0, TAU); for (let j = 0; j < 9; j++) { t += r(-.5, .5); P.push([P[j][0] + Math.cos(t) * 22, P[j][1] + Math.sin(t) * 22]); } const lw = r(3, 9), a = r(.25, .5); wrap(q, x, y, 210, q => { q.beginPath(); P.forEach(p => q.lineTo(...p)); q.lineWidth = lw; q.lineCap = q.lineJoin = 'round'; q.strokeStyle = `rgba(255,255,255,${a})`; q.stroke(); }); } });
  const B = ch(q => { for (let i = 0; i < 95; i++) { const x = r(0, 1024), y = r(0, 1024), z = r(2.2, 6.2), b = blob(z, 8, .5), a = r(.45, 1); wrap(q, x, y, 9, q => { b(q); q.fillStyle = `rgba(255,255,255,${a})`; q.fill(); }); } for (let i = 0; i < 1500; i++) { const x = r(0, 1024), y = r(0, 1024), z = r(.5, 1.5); wrap(q, x, y, 2, q => { q.fillStyle = `rgba(255,255,255,${r(.2, .7)})`; q.fillRect(0, 0, z, z); }); } });
  const D = ch(q => { const go = (x, y, t, n, lw) => { const P = [[0, 0]]; for (let j = 0; j < n; j++) { t += r(-.62, .62); const l = r(9, 22); P.push([P[j][0] + Math.cos(t) * l, P[j][1] + Math.sin(t) * l]); if (n > 9 && R() < .17) go(x + P[j][0], y + P[j][1], t + (R() < .5 ? 1 : -1) * r(.6, 1.3), n * .4 | 0, lw * .6); } wrap(q, x, y, n * 22, q => { for (const [m, a] of [[4.5, .16], [1, .95]]) { q.beginPath(); P.forEach(p => q.lineTo(...p)); q.lineWidth = lw * m; q.lineJoin = 'round'; q.strokeStyle = `rgba(255,255,255,${a})`; q.stroke(); } }); }; for (let i = 0; i < 9; i++) go(r(0, 1024), r(0, 1024), r(0, TAU), r(14, 36) | 0, r(1.6, 3)); });
  const im = g.createImageData(w, h); for (let i = 0; i < w * h * 4; i += 4) { im.data[i] = A[i]; im.data[i + 1] = B[i]; im.data[i + 2] = D[i]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
}, { srgb: false });
// o.dirt: 1 road, 2 paving, 3 kerbstone
const DIRTGL = 'uniform sampler2D uDirt;\nfloat laneD(float v){v=abs(v);return min(min(min(abs(v-28.55),abs(v-25.45)),min(abs(v-77.1),abs(v-72.9))),min(abs(v-144.1),abs(v-139.9)));}\nfloat dOil;\n';
const DIRTC = k => `{vec2 q=vWP.xz;${k === 3 ? 'q+=vec2(vWP.y*1.7,vWP.y*2.3);' : ''}vec3 d1=texture2D(uDirt,q/6.1,uMB).rgb,d2=texture2D(uDirt,vec2(q.y,-q.x)/9.3+.37,uMB).rgb;float m=texture2D(uNoise,q*.0131+.2).r,m2=texture2D(uNoise,q*.057+.6).r,gr=texture2D(uNoise,q*.71).g;
      float soil=smoothstep(.10,.68,m*.55+m2*.55)*(.55+.70*gr),st=clamp((d1.r+d2.r*.8)*(.55+1.*m2),0.,1.);
      ${k === 1 ? `float ld=min(laneD(q.x),laneD(q.y)),ty=smoothstep(.34,.08,abs(ld-.70))*(.45+.55*m2),ol=smoothstep(.55,.05,ld)*(.35+.65*gr)*smoothstep(.2,.6,m2+.12),cr=d1.b*smoothstep(.30,.52,m)+d2.b*smoothstep(.62,.44,m);dOil=clamp(ol*.7+st,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.46,.40),min(1.,soil*.8));diffuseColor.rgb*=1.-.26*ty;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.016,.015),clamp(ol*.55+st*.62,0.,.82));diffuseColor.rgb*=1.-.80*clamp(cr,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.185,.16),d1.g*d2.r*.4+smoothstep(.62,.95,gr*soil+.1)*.22);`
  : `float gm=max(d1.g*smoothstep(.15,.35,m2),d2.g*smoothstep(.75,.5,m2)),cr=max(d1.b*smoothstep(.42,.52,m),d2.b*smoothstep(.40,.30,m));dOil=max(st,gm)*.8;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.41,.35),min(1.,soil*${k === 3 ? '1.25' : '1.1'}));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.20,.17,.14),clamp(st*1.1,0.,.92));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.033,.031),gm*.80);diffuseColor.rgb*=1.-.78*cr;`}}`;
const glowTex = tex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(.2, 'rgba(255,255,255,.5)'); r.addColorStop(.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, { repeat: false });

// ---------- one lighting patch for every surface ----------
// uVol is a 3D texture of the whole district: rgb = light from lamps, signs and shop fronts, a = how much sky a spot can see.
const HALF = 160, VN = [200, 20, 200], VS = [320, 30, 320], RLN = 14;
const U = { vol: { value: null }, night: { value: 0 }, time: { value: 0 }, wet: { value: 1 }, noise: { value: noiseT }, rl: { value: Array.from({ length: RLN }, () => new THREE.Vector4(0, -99, 0, 1)) }, rc: { value: Array.from({ length: RLN }, () => V(0, 0, 0)) }, kl: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 0)) }, kc: { value: Array.from({ length: 4 }, () => V(0, 0, 0)) }, kd: { value: .3 }, fr: { value: 0 }, gi: { value: null }, gk: { value: 1 }, rain: { value: 0 }, flash: { value: 0 }, mb: { value: -.5 }, sr: { value: 0 } };
const VOLGL = `uniform highp sampler3D uVol;uniform sampler2D uNoise;uniform float uNight,uTime,uWet,uRain;
vec4 volAt(vec3 p){vec4 v=texture(uVol,vec3((p.x+160.)/320.,p.y/30.,(p.z+160.)/320.));v.rgb=v.rgb*v.rgb*9.;v.rgb=mix(v.rgb,vec3(dot(v.rgb,vec3(.3,.55,.15))),.3);return v;}
float puddle(vec2 p){float a=texture2D(uNoise,p*.021).r*.7+texture2D(uNoise,p*.083+.37).r*.3;return smoothstep(.56,.66,a)*uWet;}
// how wet a piece of ground is: x = standing water, y = how much of its shine the reflection pass takes over. Dry under a roof
vec2 wetAt(vec3 w){float k=smoothstep(.02,.09,volAt(w+vec3(0.,1.1,0.)).a);float f=length(w.xz-vec2(-50.,50.)),p=puddle(w.xz)*k;if(f<5.6&&f>3.)p=max(p,smoothstep(5.4,4.1,f+.9*(texture2D(uNoise,w.xz*.17).r-.5))*.85);vec2 g=abs(w.xz-vec2(-50.,50.));float br=step(5.8,f)*step(min(g.x,g.y),1.7)*step(max(g.x,g.y),15.5);p*=mix(1.,.7*smoothstep(.40,.62,texture2D(uNoise,w.xz*.31+.2).r),br);return vec2(p,max(p,uWet*mix(.62,.42,br)*k)*step(w.y,.21));}
vec2 rip(vec2 p){vec2 g=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.7:4.3)+float(k)*7.31,i=floor(q),f=fract(q)-.5;vec3 h=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(419.2,371.9))))*43758.5453);vec2 e=f-(h.xy-.5)*.5;float a=fract(uTime*1.25+h.z),d=length(e),r=d-a*.42;g+=e/max(d,.01)*sin(r*62.)*smoothstep(.10,0.,abs(r))*(1.-a)*step(h.x*.9,uRain);}return g;}`;
// Sunlight: a fine shadow map around you, a wide one over the whole city, both softer the further the shadow falls.
const SHQ = LOWQ ? [4, 6, 3, 4] : [5, 9, 4, 6], NEARW = 58, FARW = 430, SUNGL = `uniform float uFr;uniform highp sampler3D uGI;uniform float uGK;
#ifndef LEAFT
#define LEAFT vec3(.92,.98,.34)
#endif
float ign_(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>1
vec2 vog_(int i,float n,float a){float t=float(i)*2.39996+a;return sqrt((float(i)+.5)/n)*vec2(cos(t),sin(t));}
float soft_(sampler2D m,vec3 p,float a,float W,float Z,float R,float lo,int B,int N){float b=0.,n=0.,z=p.z-.06/Z;for(int i=0;i<B;i++){float d=unpackRGBAToDepth(texture2D(m,p.xy+vog_(i,float(B),a)*R/W));if(d<z-R*.25/Z){b+=d;n++;}}if(n<.5)b=z-.3/Z;else b/=n;float r=clamp((p.z-b)*Z*.026,lo,R);z-=r*.75/Z;float s=0.;for(int i=0;i<N;i++)s+=step(z,unpackRGBAToDepth(texture2D(m,p.xy+vog_(i,float(N),a+1.7)*r/W)));return s/float(N);}
#ifdef LEAF
#define NB_ 3
#define NS_ 4
#else
#define NB_ ${SHQ[0]}
#define NS_ ${SHQ[1]}
#endif
float sunShade(){float a=ign_(gl_FragCoord.xy+uFr*5.588)*6.2832;vec3 p=vDirectionalShadowCoord[0].xyz;vec2 e=abs(p.xy-.5);float k=smoothstep(.5,.44,max(e.x,e.y))*step(p.z,1.),s=1.;if(k>0.)s=soft_(directionalShadowMap[0],p,a,${NEARW}.,259.,.9,.022,NB_,NS_);if(k<1.){vec3 q=vDirectionalShadowCoord[1].xyz;vec2 g=abs(q.xy-.5);float f=max(g.x,g.y)<.499&&q.z<1.?soft_(directionalShadowMap[1],q,a,${FARW}.,699.,1.6,.14,${SHQ[2]},${SHQ[3]}):1.;s=mix(f,s,k);}return s;}
#else
float sunShade(){return 1.;}
#endif
vec3 giAt(vec3 p){return texture(uGI,vec3((p.x+160.)/320.,clamp(p.y/30.,.03,.98),(p.z+160.)/320.)).rgb;}`;
const LFB = (() => { const s = THREE.ShaderChunk.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); return s.slice(0, a) + `#if (NUM_DIR_LIGHTS>0)&&defined(RE_Direct)
{DirectionalLight dl=directionalLights[0];getDirectionalLightInfo(dl,directLight);if(receiveShadow&&dot(geometryNormal,directLight.direction)>-.4)directLight.color*=sunShade();RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#ifdef LEAF
reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*LEAFT*(.05+.26*max(dot(-geometryNormal,directLight.direction),0.)+.20*pow(max(dot(-geometryViewDir,directLight.direction),0.),4.));
#endif
}
#endif
` + s.slice(b); })();
const SKYUV = 'vec2 skyUV(vec3 d){return vec2(atan(d.z,d.x)/6.2831853+.5,sqrt(clamp(d.y,0.,1.)));}';
const SKYPARS = `uniform sampler2D uSkA,uSkB;uniform float uSkM;${SKYUV}vec3 skyAt(vec3 d){vec2 u=skyUV(d);u.y=clamp(u.y,.002,.996);return mix(textureLod(uSkA,u,0.).rgb,textureLod(uSkB,u,0.).rgb,uSkM);}`;
// what a pane of glass shows: walk along the reflected ray until it meets a building or the ground, else the real sky
const MIRROR = SKYPARS + `vec3 giAt(vec3 p);
vec3 mirror(vec3 p,vec3 r){float t=1.4,h=0.;vec3 q=p;for(int i=0;i<${LOWQ ? 5 : 13};i++){q=p+r*t;if(q.y>46.||abs(q.x)>158.||abs(q.z)>158.)break;if(q.y<.1){h=2.;break;}if(volAt(vec3(q.x,min(q.y,28.),q.z)).a<.013){h=1.;break;}t*=1.38;}
 vec3 c=min(skyAt(normalize(vec3(r.x,abs(r.y)+.015,r.z))),vec3(9.));if(h>.5){vec3 b=p+r*t*.78;b.y=clamp(b.y,.8,28.);vec4 v=volAt(b);vec3 up=skyAt(vec3(.2,.97,.1));vec3 e=(giAt(b)*1.6+v.rgb*3.14*uNight+up*v.a*2.6)/3.14;float a=texture2D(uNoise,vec2(q.x+q.z,q.y*1.6)*.021).r,w=step(.42,fract((q.x+q.z)*.42))*step(.4,fract(q.y*.303));c=e*(h>1.5?vec3(.16,.16,.17):mix(vec3(.34,.29,.25)*(.6+.7*a),vec3(.10,.12,.14),w*.8));}return c;}`;
function patch(m, o = {}) { // o: ground, room, macro, glsl hooks
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uVol: U.vol, uNight: U.night, uTime: U.time, uWet: U.wet, uRain: U.rain, uNoise: U.noise, uFr: U.fr, uGI: U.gi, uGK: U.gk, uMB: U.mb, ...(o.ground ? { uSR: U.sr } : {}), ...(o.room ? { uRL: U.rl, uRC: U.rc } : {}), ...(o.dirt ? { uDirt: { value: dirtT } } : {}), ...(o.dyn ? { uKL: U.kl, uKC: U.kc, uKD: U.kd } : {}), ...(typeof o.uniforms === 'function' ? o.uniforms() : o.uniforms || {}) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;uniform float uTime;' + (o.vpars || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 w_=vec4(transformed,1.);vec3 n_=objectNormal;
      #ifdef USE_INSTANCING
      w_=instanceMatrix*w_;n_=mat3(instanceMatrix)*n_;
      #endif
      vWP=(modelMatrix*w_).xyz;vWN=mat3(modelMatrix)*n_;}`);
    if (m.vertexColors && !o.col1) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR_ALPHA\nvColor=vec4(color.rgb*2.,1.);\n#endif');
    let f = s.fragmentShader; const ch = THREE.ShaderChunk;
    f = f.replace('#include <common>', `#include <common>\nvarying vec3 vWP,vWN;uniform float uMB${o.ground ? ',uSR' : ''};${VOLGL}${o.room ? `uniform vec4 uRL[${RLN}];uniform vec3 uRC[${RLN}];` : ''}${o.dyn ? 'uniform vec4 uKL[4];uniform vec3 uKC[4];uniform float uKD;' : ''}${o.dirt ? DIRTGL : ''}${o.fpars || ''}`)
      .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n').replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + SUNGL).replace('#include <lights_fragment_begin>', LFB)
      .replace('#include <map_fragment>', ch.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, uMB )') + '\n' + (o.macro ? `{vec2 q=abs(vWN.y)>.6?vWP.xz:vec2(vWP.x+vWP.z,vWP.y);float a=texture2D(uNoise,q*vec2(.037,.029)).r,b=texture2D(uNoise,q*vec2(.21,.043)).g;diffuseColor.rgb*=mix(1.,(.62+.76*a)*(.8+.4*b),${o.macro.toFixed(2)});if(abs(vWN.y)<.4){float s=texture2D(uNoise,q*vec2(.31,.011)+.2).g,s2=texture2D(uNoise,q*vec2(.055,.017)).r,g=smoothstep(.5,.78,s*.55+s2*.5)*.42+(1.-smoothstep(.1,1.5+s*1.4,vWP.y))*.34;diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.46,.41),g*${Math.min(1, o.macro * 1.3).toFixed(2)});}}` : '') + (o.dirt ? DIRTC(o.dirt) : '') + (o.color || ''))
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;float isM=0.;
      #ifdef USE_NORMALMAP
      vec4 tN=texture2D(normalMap,vNormalMapUv,uMB);isM=step(.5,tN.b);roughnessFactor*=clamp(isM>.5?(tN.b-.53)/.47:tN.b/.47,0.,1.);
      #endif
      ${o.ground ? 'vec2 wt_=wetAt(vWP)*smoothstep(.7,.95,vWN.y);float pud=wt_.x;diffuseColor.rgb*=mix(1.,.5,max(pud,.35*uWet));roughnessFactor=mix(roughnessFactor*mix(1.,.8,uWet),.045,pud);' : ''}${o.rough || ''}`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=max(metalness,isM);')
      .replace('#include <normal_fragment_maps>', ch.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `vec3 mapN=vec3(tN.xy*2.-1.,0.);mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));${o.ground ? 'mapN.xy*=1.-pud*.97;' : ''}`) + '\n' + (o.ground ? 'if(uRain>.01&&vWN.y>.7){float rd=length(vViewPosition);if(rd<30.){vec2 rg=rip(vWP.xz)*(.18+.5*pud)*smoothstep(30.,8.,rd)*smoothstep(.10,.3,volAt(vWP+vec3(0.,1.2,0.)).a);normal=normalize(normal+(viewMatrix*vec4(rg.x,0.,rg.y,0.)).xyz);}}' : '') + (o.norm || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.emis || ''))
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + (o.dirt ? 'material.specularColor*=1.-.85*dOil;' : '') + (o.phys || ''))
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (o.end || ''))
      .replace('#include <lights_fragment_maps>', ch.lights_fragment_maps + `
      {vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);vec4 v_=volAt(vWP+normalize(vWN)*.7+wn*.8);float in_=1.-smoothstep(.0,.05,v_.a);
      ${o.room ? `iblIrradiance*=.35;
      for(int i=0;i<${RLN};i++){vec3 L=uRL[i].xyz-vWP;float d2=dot(L,L);L*=inversesqrt(d2);float nl=max(dot(wn,L),0.)*.8+.2*max(dot(normalize(vWN),L),0.);float at=uRL[i].w/(d2+.6);irradiance+=uRC[i]*nl*at*3.14;vec3 H=normalize(L+normalize(cameraPosition-vWP));float sp=pow(max(dot(wn,H),0.),mix(280.,6.,sqrt(material.roughness)));reflectedLight.directSpecular+=uRC[i]*at*sp*nl*mix(1.2,.06,sqrt(material.roughness))*(material.specularColor*4.+.05);}`
        : `float sv=clamp(v_.a*1.25+.03,0.,1.);iblIrradiance*=sv*mix(1.75,1.2,uNight);irradiance+=v_.rgb*3.14*mix(uNight,.20,in_)+giAt(vWP+wn*2.4+vec3(0.,.6,0.))*uGK*(1.-in_);radiance=mix(v_.rgb*mix(.55,.13,in_),radiance*mix(.25,1.,sv),clamp(sv*4.,0.,1.));${o.ground ? 'radiance*=1.-uSR*wt_.y*smoothstep(90.,72.,length(vViewPosition));' : ''}
      #ifdef USE_CLEARCOAT
      clearcoatRadiance=mix(v_.rgb*mix(.55,.13,in_),clearcoatRadiance*mix(.4,1.,sv),clamp(sv*4.,0.,1.));
      #endif`}
      ${o.refl || ''}
      ${o.dyn ? `{vec3 ve=normalize(cameraPosition-vWP);float ro=max(material.roughness,.06),a2=ro*ro*ro*ro;for(int i=0;i<4;i++){if(uKL[i].w<=0.)continue;vec3 L=uKL[i].xyz-vWP;float d2=dot(L,L);L*=inversesqrt(d2);float nl=max(dot(wn,L),0.),at=uKL[i].w/(d2+.5);irradiance+=uKC[i]*nl*at*3.14*uKD;vec3 H=normalize(L+ve);float nh=max(dot(wn,H),0.),q=nh*nh*(a2-1.)+1.,D=min(a2/(3.14*q*q),40.),fr=pow(1.-max(dot(H,ve),0.),5.);reflectedLight.directSpecular+=uKC[i]*at*nl*D*.8*(material.specularColor+(1.-material.specularColor)*fr*.6);}}` : ''}
      }`);
    s.fragmentShader = f;
  };
  m.shadowSide = THREE.DoubleSide; m.customProgramCacheKey = () => JSON.stringify([o.ground, o.room, o.macro, o.key, o.dirt]); return m;
}
const roomMats = []; const std = (o, p) => { const m = patch(new THREE.MeshStandardMaterial(Object.assign({ roughness: .75, metalness: 0 }, o)), p); if (p?.room) roomMats.push(m); return m; };
const glowM = (c, k = 3) => new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k) });
// scanned surface: s = metres covered by one repeat of the photo
function surf(name, s, o = {}, p = {}) { const m = std({ map: photo('m_' + name + '_d', { flip: true }), normalMap: photo('m_' + name + '_n', { srgb: false, flip: true }), roughness: 1, vertexColors: true, ...o }, { macro: .55, ...p }); m.userData.s = s; return m; }

// ---------- static geometry goes into a few big buffers, split by quarter of the map ----------
const bufs = new Map(), cols = []; let zone = 0; // cols = collision boxes
class Buf { // growing typed arrays: position, normal, uv, colour, extra, index
  constructor() { this.nv = 0; this.ni = 0; this.cap = 256; this.p = new Float32Array(768); this.n = new Int8Array(1024); this.u = new Float32Array(512); this.c = new Uint16Array(1024); this.x = null; this.i = new Uint32Array(1024); }
  need(v, i) { if (this.nv + v > this.cap) { while (this.nv + v > this.cap) this.cap = this.cap * 1.8 | 0; const G2 = (a, k) => { const b = new a.constructor(this.cap * k); b.set(a.subarray(0, this.nv * k)); return b; }; this.p = G2(this.p, 3); this.n = G2(this.n, 4); this.u = G2(this.u, 2); this.c = G2(this.c, 4); if (this.x) this.x = G2(this.x, 4); } if (this.ni + i > this.i.length) { const b = new Uint32Array(Math.max(this.ni + i, this.i.length * 1.8 | 0)); b.set(this.i.subarray(0, this.ni)); this.i = b; } }
  v(x, y, z, nx, ny, nz, u, w, r, g, b) { const k = this.nv++, q = k * 4, p = k * 3; this.p[p] = x; this.p[p + 1] = y; this.p[p + 2] = z; this.n[q] = nx * 127; this.n[q + 1] = ny * 127; this.n[q + 2] = nz * 127; this.u[k * 2] = u; this.u[k * 2 + 1] = w; this.c[q] = Math.min(65535, r * 32767); this.c[q + 1] = Math.min(65535, g * 32767); this.c[q + 2] = Math.min(65535, b * 32767); return k; }
}
// the map is cut into 64 m tiles; "fine" parts of a tile are only drawn when you are near it
const TILE = 64, TN = 5, FAR = 25; let fz = 0; const fine = v => { fz = v ? 32 : 0; }, zoneOf = (x, z) => clamp(Math.floor((x + HALF) / TILE), 0, TN - 1) + clamp(Math.floor((z + HALF) / TILE), 0, TN - 1) * TN;
function buf(mat) { let k = bufs.get(mat); if (!k) bufs.set(mat, k = []); return k[zone + fz] ||= new Buf(); }
const _c = new THREE.Color();
const TRI = [0, 1, 2, 0, 2, 3];
function quad(mat, a, b, c, d, n, uv, col = 0xffffff, ao, extra) { // corners counter-clockwise seen from the front
  const B = buf(mat); _c.set(col); B.need(4, 6); const P = [a, b, c, d], s = B.nv; for (let i = 0; i < 4; i++) { const q = P[i], k = ao ? ao[i] : 1, t = uv[i]; B.v(q[0], q[1], q[2], n[0], n[1], n[2], t[0], t[1], _c.r * k, _c.g * k, _c.b * k); } if (extra) { B.x ||= new Float32Array(B.cap * 4); for (let i = 0; i < 4; i++) B.x.set(extra, (s + i) * 4); } const I = B.i; let q = B.ni; I[q++] = s; I[q++] = s + 1; I[q++] = s + 2; I[q++] = s; I[q++] = s + 2; I[q++] = s + 3; B.ni = q;
}
function put(mat, g, col = 0xffffff, m4) { // any three.js geometry
  if (m4) g.applyMatrix4(m4); const B = buf(mat), P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, K = g.attributes.color, n = P.count, s = B.nv, ix = g.index; _c.set(col); B.need(n, ix ? ix.count : n); for (let i = 0; i < n; i++) B.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), T ? T.getX(i) : 0, T ? T.getY(i) : 0, K ? K.getX(i) : _c.r, K ? K.getY(i) : _c.g, K ? K.getZ(i) : _c.b); const m = ix ? ix.count : n; for (let i = 0; i < m; i++) B.i[B.ni++] = s + (ix ? ix.array[i] : i);
}
const UVS = [[0, 0], [1, 0], [1, 1], [0, 1]];
function box(mat, x0, y0, z0, x1, y1, z1, col = 0xffffff, faces = 63) { // world-scaled uvs; faces bits: +x -x +y -y +z -z
  const s = mat.userData.s || 1, q = (a, b, c, d, n, f) => quad(mat, a, b, c, d, n, [a, b, c, d].map(f), col);
  if (faces & 1) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], p => [-p[2] / s, p[1] / s]);
  if (faces & 2) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], p => [p[2] / s, p[1] / s]);
  if (faces & 4) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], p => [p[0] / s, -p[2] / s]);
  if (faces & 8) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], p => [p[0] / s, p[2] / s]);
  if (faces & 16) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], p => [p[0] / s, p[1] / s]);
  if (faces & 32) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], p => [-p[0] / s, p[1] / s]);
}
const cbox = (mat, x, y, z, w, h, d, col, f) => box(mat, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, col, f); // centred on x and z, standing on y
const cyl = (mat, x, y, z, r0, r1, h, col, s = 16) => { const g = new THREE.CylinderGeometry(r1, r0, h, s).translate(x, y + h / 2, z), u = g.attributes.uv, k = mat.userData.s || 1; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.max(r0, r1) * TAU / k, u.getY(i) * h / k); put(mat, g, col); };
const solid = (x, y, z, w, h, d, o) => { const b = Object.assign({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2, on: true }, o); cols.push(b); return b; };
const tiled = []; // {m, x0, x1, z0, z1, far}: things that switch off with distance
function tileOf(m, z, far) { const i = z % TN, j = z / TN | 0; tiled.push({ m, x0: i * TILE - HALF, x1: (i + 1) * TILE - HALF, z0: j * TILE - HALF, z1: (j + 1) * TILE - HALF, far }); }
function cullTiles(x, z, k = 1) { for (const t of tiled) { const dx = Math.max(t.x0 - x, 0, x - t.x1), dz = Math.max(t.z0 - z, 0, z - t.z1), f = t.far * k; t.m.visible = dx * dx + dz * dz < f * f; } for (const q of distant) { const dx = q[2] - x, dz = q[3] - z, f = q[1] * k; q[0].visible = dx * dx + dz * dz < f * f; } }
// tiles that hold only a few triangles are cheaper to draw together than one by one
function joinTiles(zs) { for (const [lo, hi, few] of [[0, 32, 4500], [32, 64, 1500]]) { const Q = []; for (let z = lo; z < Math.min(hi, zs.length); z++) if (zs[z]?.ni && zs[z].ni < few) Q.push(z); if (Q.length < 2) continue; const R = new Buf(); let ex = false; for (const z of Q) ex ||= !!zs[z].x; if (ex) R.x = new Float32Array(R.cap * 4); for (const z of Q) { const B = zs[z]; R.need(B.nv, B.ni); R.p.set(B.p.subarray(0, B.nv * 3), R.nv * 3); R.n.set(B.n.subarray(0, B.nv * 4), R.nv * 4); R.u.set(B.u.subarray(0, B.nv * 2), R.nv * 2); R.c.set(B.c.subarray(0, B.nv * 4), R.nv * 4); if (B.x) R.x.set(B.x.subarray(0, B.nv * 4), R.nv * 4); for (let i = 0; i < B.ni; i++) R.i[R.ni + i] = B.i[i] + R.nv; R.nv += B.nv; R.ni += B.ni; zs[z] = null; } R.all = true; zs[Q[0]] = R; } }
function flush() { for (const [mat, zs] of bufs) { joinTiles(zs); zs.forEach((B, z) => { if (!B || !B.ni) return; const g = new THREE.BufferGeometry(), n = B.nv, A = (a, k, norm) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm); g.setAttribute('position', A(B.p, 3)); g.setAttribute('normal', A(B.n, 4, true)); g.setAttribute('uv', A(B.u, 2)); g.setAttribute('color', A(B.c, 4, true)); if (B.x) g.setAttribute('aR', A(B.x, 4)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? B.i.slice(0, B.ni) : Uint16Array.from(B.i.subarray(0, B.ni)), 1)); const m = new THREE.Mesh(g, mat); m.castShadow = !mat.userData.noCast; m.receiveShadow = true; if (mat.userData.order) m.renderOrder = mat.userData.order; m.matrixAutoUpdate = false; scene.add(m); if (z >= 32) { m.castShadow &&= !!mat.userData.fineCast; tileOf(m, z - 32, mat.userData.fineFar || 62); if (B.all) Object.assign(tiled[tiled.length - 1], { x0: -HALF, x1: HALF, z0: -HALF, z1: HALF }); } }); } bufs.clear(); }

// ---------- scanned props, drawn as instances ----------
let propFile = null; const propsReady = track(bin('props').then(f => { propFile = f; })), propGeo = {}, propInst = {}; let carFile = null; const carsReady = track(bin('cars').then(f => { carFile = f; })), kitReady = track(bin('kit'));
function propMat(P, room) {
  const k = (P.mat || P.name) + (room ? 'r' : ''); if (propMats[k]) return propMats[k]; const bulb = /bulb/i.test(P.name), gl = /glass/i.test(P.name), o = room ? { room: true } : {};
  if (bulb) return propMats[k] = glowM(0xffd9a0, 5); if (gl || !P.mat) return propMats[k] = std({ color: gl ? 0xaab4b8 : P.col ?? 0x888888, roughness: .08, metalness: gl ? 0 : .3, transparent: gl, opacity: gl ? .28 : 1, depthWrite: !gl }, o);
  return propMats[k] = std({ map: photo(P.mat + '_d'), normalMap: photo(P.mat + '_n', { srgb: false }), normalScale: new THREE.Vector2(1, -1), roughness: 1, alphaTest: P.at ? .4 : 0, side: P.at || P.ds ? THREE.DoubleSide : THREE.FrontSide }, { ...o, glsl: 1 });
}
const propMats = {};
const propParts = id => propGeo[id] ||= (() => { // most scans are off-centre, so stand them on their own middle
  const L = propFile.meta[id].map(P => ({ ...P, geo: unpack(propFile, P.geo) })); if (/^(pistol|rifle|cagelight|chandelier|cctv)$/.test(id)) return L; let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const P of L) for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], P.geo.attributes.position.array.reduce((m, v, k) => k % 3 === i && v < m ? v : m, 1e9)); b[i] = Math.max(b[i], P.geo.attributes.position.array.reduce((m, v, k) => k % 3 === i && v > m ? v : m, -1e9)); }
  const k = id === 'phone' ? 2.15 / (b[1] - a[1]) : 1; for (const P of L) P.geo.translate(-(a[0] + b[0]) / 2, -a[1], -(a[2] + b[2]) / 2).scale(k, k, k); return L; })();
const prop = (id, x, y, z, ry = 0, s = 1, o = {}) => { (propInst[id + (o.room ? '|r' : '')] ||= []).push({ x, y, z, ry, s, rx: o.rx || 0, rz: o.rz || 0 }); if (o.w) { const q = Math.abs(Math.sin(ry)) > .7; solid(x, y, z, q ? o.d || o.w : o.w, o.h || 1, q ? o.w : o.d || o.w); } };
const PSH = new Set(['lamp', 'bench', 'cart', 'tableset', 'phone', 'dumpster', 'hydrant', 'can', 'ccar', 'barrier', 'ubox1', 'ubox2', 'bag', 'barrel', 'wcrate', 'pcrate']); const PFAR = { lamp: 130, bench: 60, manhole: 40, bag: 45, can: 60, hydrant: 50, ac: 75, wallvent: 80, ccar: 170, dumpster: 90, cart: 90, barrier: 80, plamp: 45, pbox: 40, bottles: 34, tv: 34, boombox: 34, plant: 40, planter: 40, stool: 34, barstool: 34, lounge: 36, armchair: 36, frame: 34, toolchest: 34, shutter: 90, shutterg: 90, cctv: 40, gcrate: 34, pcrate: 40 };
function lodGeo(g, cell) { // lighter copy for a distance: vertices in the same small cell that face the same way become one
  const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, K = g.attributes.color, ix = g.index?.array, n = ix ? ix.length : P.count, id = new Map(), rm = new Int32Array(P.count).fill(-1), acc = []; for (let i = 0; i < P.count; i++) { const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), f = ax > ay && ax > az ? (nx > 0 ? 0 : 1) : ay > az ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5, k = ((Math.round(P.getX(i) / cell) + 1024) * 2048 + Math.round(P.getY(i) / cell) + 1024) * 2048 + Math.round(P.getZ(i) / cell) + 1024, q = k * 6 + f; let j = id.get(q); if (j === undefined) { j = acc.length; id.set(q, j); const a0 = [0, 0, 0, 0, 0, 0, T ? T.getX(i) : 0, T ? T.getY(i) : 0, 0, 0, 0, 0]; a0.i = i; acc.push(a0); } const a = acc[j]; a[0] += P.getX(i); a[1] += P.getY(i); a[2] += P.getZ(i); a[3] += nx; a[4] += ny; a[5] += nz; if (K) { a[8] += K.getX(i); a[9] += K.getY(i); a[10] += K.getZ(i); } a[11]++; rm[i] = j; }
  const I = [], G2 = new THREE.BufferGeometry(), grp = g.groups?.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]; for (const r of grp) { const s = I.length; for (let i = r.start; i < Math.min(n, r.start + r.count); i += 3) { const a = rm[ix ? ix[i] : i], b = rm[ix ? ix[i + 1] : i + 1], c = rm[ix ? ix[i + 2] : i + 2]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } if (g.groups?.length) G2.addGroup(s, I.length - s, r.materialIndex); }
  const m = acc.length, p = new Float32Array(m * 3), q = new Float32Array(m * 3), u = new Float32Array(m * 2), c = K && new Float32Array(m * 3); acc.forEach((a, i) => { const k = a[11], l = Math.hypot(a[3], a[4], a[5]) || 1; for (let j = 0; j < 3; j++) { p[i * 3 + j] = a[j] / k; q[i * 3 + j] = a[3 + j] / l; if (c) c[i * 3 + j] = a[8 + j] / k; } u[i * 2] = a[6]; u[i * 2 + 1] = a[7]; }); G2.setAttribute('position', new THREE.BufferAttribute(p, 3)); G2.setAttribute('normal', new THREE.BufferAttribute(q, 3)); G2.setAttribute('uv', new THREE.BufferAttribute(u, 2)); if (c) G2.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const k of ['aC', 'aM']) { const A = g.attributes[k]; if (!A) continue; const d = new Uint8Array(m * 4); acc.forEach((a, i) => { for (let j = 0; j < 4; j++) d[i * 4 + j] = A.array[a.i * 4 + j]; }); G2.setAttribute(k, new THREE.BufferAttribute(d, 4, true)); } G2.setIndex(I); return G2;
}
const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3, lodC = new Map(), lodOf = (g, c) => { if (tris(g) < 160) return g; let m = lodC.get(g); if (!m) lodC.set(g, m = {}); if (!m[c]) { const l = lodGeo(g, c); m[c] = tris(l) < tris(g) * .85 ? l : g; } return m[c]; };
// flocks: repeated objects, sorted every few steps into near, middle and far copies, leaving out what you cannot see
const flocks = new Map(), LODD = [17, 48]; let flockN = 0;
function drawInst(geo, mt, L, far, o = {}) {
  if (o.br) { const g0 = geo; geo = new THREE.BufferGeometry(); for (const k in g0.attributes) geo.setAttribute(k, g0.attributes[k]); geo.setIndex(g0.index); g0.computeBoundingSphere(); geo.boundingSphere = g0.boundingSphere; geo.setAttribute('aBr', new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1)); o = { ...o, lods: [geo] }; }
  let F = flocks.get(L); if (!F) { const q = new THREE.Object3D(), n = L.length, a = new Float32Array(n * 16), c = L[0]?.c !== undefined ? new Float32Array(n * 3) : null; L.forEach((p, i) => { q.position.set(p.x, p.y, p.z); q.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); q.scale.setScalar(p.s ?? 1); q.updateMatrix(); q.matrix.toArray(a, i * 16); if (c) C(p.c).toArray(c, i * 3); }); flocks.set(L, F = { L, a, c, parts: [], far: 0, r: 0, lk: o.lk || 1, ix: [[], [], []] }); }
  if (!geo.boundingSphere) geo.computeBoundingSphere(); F.far = Math.max(F.far, far); F.r = Math.max(F.r, geo.boundingSphere.center.length() + geo.boundingSphere.radius); const g = o.lods || [geo, lodOf(geo, o.cell || .055), lodOf(geo, (o.cell || .055) * 2.8)], ms = []; let last = null; g.forEach((q, i) => { if (!q) return; if (q === last) { ms[ms.length - 1].to = i; return; } last = q; const m = new THREE.InstancedMesh(q, mt, L.length); if (F.c && o.col !== false) m.setColorAt(0, C(0xffffff)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = !!o.br && (o.cast ?? true) && i < (o.sh ?? 2); m.receiveShadow = true; m.matrixAutoUpdate = false; if (o.order) m.renderOrder = o.order; scene.add(m); ms.push({ m, from: i, to: i }); }); let sm = null; if (!o.br && (o.cast ?? true)) { sm = new THREE.InstancedMesh(tris(geo) > 1500 && g[1] ? g[1] : geo, mt, L.length); sm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sm.count = 0; sm.visible = false; sm.frustumCulled = false; sm.castShadow = true; sm.matrixAutoUpdate = false; sm.layers.set(1); scene.add(sm); } F.parts.push({ ms, far, tag: o.tag, sm, sn: o.sh ?? 2 }); return F;
}
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), fk = { x: 1e9, z: 0, y: 0, d: V(0, 0, 0), f: 0, s: V(0, 1, 0) }, _d = V(0, 0, 0), _wr = V(0, 0, 0), _wu = V(0, 0, 0);
function flockStep(cm, k = 1, force) { // only when the camera has moved or turned enough
  cm.getWorldDirection(_d); const p = cm.position; if (!force && Math.hypot(p.x - fk.x, p.z - fk.z) + Math.abs(p.y - fk.y) < .5 && fk.d.dot(_d) > .9994 && Math.abs(fk.f - cm.fov) < 1 && fk.s.dot(sun.userData.dir) > .9998) return; fk.x = p.x; fk.y = p.y; fk.z = p.z; fk.d.copy(_d); fk.f = cm.fov; fk.s.copy(sun.userData.dir); flockN++;
  _wr.set(0, 1, 0).cross(fk.s).normalize(); _wu.crossVectors(fk.s, _wr); const hl = Math.hypot(_d.x, _d.z) || 1, wx = p.x + _d.x / hl * 24, wz = p.z + _d.z / hl * 24;
  _pm.multiplyMatrices(cm.projectionMatrix, cm.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm); const z = 75 / Math.max(20, cm.fov); for (const F of flocks.values()) { const [A, B, D] = F.ix, S0 = F.s0 ||= [], S1 = F.s1 ||= []; A.length = B.length = D.length = S0.length = S1.length = 0; const far = F.far * k * z, L = F.L; for (let i = 0; i < L.length; i++) { if (F.hid && F.hid[i] & 1) continue; const q = L[i], dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 > far * far) continue; const d = Math.sqrt(d2), s = q.s ?? 1, e = d / z / Math.max(1, F.r * s * .3) / F.lk; q.d = d;
    if (e < LODD[1] * k && d < 78 + F.r * s) { const X = q.x - wx, Z = q.z - wz, R = NEARW / 2 + F.r * s + 2.5; if (Math.abs(X * _wr.x + q.y * _wr.y + Z * _wr.z) < R && Math.abs(X * _wu.x + q.y * _wu.y + Z * _wu.z) < R) (e < LODD[0] * k ? S0 : S1).push(i); }
    _sp.center.set(q.x, q.y, q.z); _sp.radius = F.r * s + d * .04 + 1; if (!_fr.intersectsSphere(_sp)) continue; (e < LODD[0] * k ? A : e < LODD[1] * k ? B : D).push(i); }
    if (A.length > 1 && A.length < 600) A.sort((a, b) => L[a].d - L[b].d);
    for (const P of F.parts) if (P.sm) { const m = P.sm, M4 = m.instanceMatrix.array, lim = P.far * k * z, hide = P.tag && F.hid; let n = 0; for (let l = 0; l < Math.min(2, P.sn); l++) for (const i of l ? S1 : S0) { if (L[i].d > lim || hide && F.hid[i] & 2) continue; for (let j = 0, o = n * 16, s = i * 16; j < 16; j++) M4[o + j] = F.a[s + j]; n++; } m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; } }
    for (const P of F.parts) for (const { m, from, to } of P.ms) { let n = 0; const M4 = m.instanceMatrix.array, lim = P.far * k * z, K = m.instanceColor?.array, br = m.geometry.attributes.aBr, hide = P.tag && F.hid; for (let l = from; l <= to; l++) for (const i of F.ix[l]) { if (L[i].d > lim || hide && F.hid[i] & 2) continue; if (br) br.array[n] = F.br ? F.br[i] : 0; for (let j = 0, o = n * 16, s = i * 16; j < 16; j++) M4[o + j] = F.a[s + j]; if (K) { K[n * 3] = F.c[i * 3]; K[n * 3 + 1] = F.c[i * 3 + 1]; K[n * 3 + 2] = F.c[i * 3 + 2]; } n++; } m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; if (br) br.needsUpdate = true; if (K) { m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; } } } }
}
// single copies can vanish (1), lose their tagged parts such as a bulb (2) or have broken panes (br)
function flockSet(L, i, o) { const F = flocks.get(L); if (!F) return; if (o.hid !== undefined) (F.hid ||= new Uint8Array(L.length))[i] = o.hid; if (o.br !== undefined) (F.br ||= new Float32Array(L.length))[i] = o.br; if (o.c !== undefined && F.c) { C(o.c).toArray(F.c, i * 3); } fk.x = 1e9; }
const distant = []; // single objects that switch off with distance: [object, metres, x, z]
const hideFar = (o, far, x = o.position.x, z = o.position.z) => { distant.push([o, far, x, z]); return o; };
function weld(g) { // merge a finished group's meshes by material, keeping sub-groups (hinges, wheels) apart
  const by = new Map(); for (const m of [...g.children]) { if (m.isMesh && !m.isInstancedMesh && !Array.isArray(m.material) && !m.keep) { m.updateMatrix(); (by.get(m.material) || by.set(m.material, []).get(m.material)).push(m); } } for (const [mt, L] of by) { if (L.length < 2) continue; const gs = L.map(m => { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.clearGroups?.(); return q; }), hc = gs.every(q => q.attributes.color); if (!hc) gs.forEach(q => q.deleteAttribute('color')); const w = new THREE.Mesh(mergeGeometries(gs), mt); w.castShadow = L.some(m => m.castShadow); w.receiveShadow = true; w.renderOrder = L[0].renderOrder; L.forEach(m => g.remove(m)); g.add(w); } return g;
}
function flushProps() { for (const key in propInst) { const [id, r] = key.split('|'); for (const P of propParts(id)) { const mt = propMat(P, !!r); drawInst(P.geo, mt, propInst[key], r ? 34 : PFAR[id] || 70, { cast: !mt.transparent && !mt.isMeshBasicMaterial && (!!r || PSH.has(id)), order: mt.transparent ? 3 : 0, tag: id === 'lamp' && /bulb/i.test(P.name), cell: id === 'wallvent' ? .022 : 0 }); } } }
function propMesh(id, group, room) { const g = new THREE.Group(); for (const P of propParts(id)) if (group === undefined || P.g === group) { const m = new THREE.Mesh(P.geo, propMat(P, room)); m.castShadow = !m.material.transparent; m.receiveShadow = true; g.add(m); } return g; }

// ---------- baking the light volume ----------
const lights = [], rooms = []; // lights: {x,y,z,c,k,r}. rooms: {x0..z1, lights}
const lamp3 = (x, y, z, c, k = 1, r = 13) => lights.push({ x, y, z, c: C(c), k, r });
let dimLight = () => {}; // switches one baked lamp off (-1) or back on (1)
function bakeVolume() {
  const [nx, ny, nz] = VN, [sx, sy, sz] = VS, dx = sx / nx, dy = sy / ny, dz = sz / nz, N = nx * ny * nz, occ = new Uint8Array(N), L = new Float32Array(N * 3), A = new Float32Array(N), id = (i, j, k) => (k * ny + j) * nx + i;
  for (const b of cols) { if (b.wall || b.x1 - b.x0 > 250 || b.y1 - b.y0 < .8 || b.low) continue; const e = .3, i0 = Math.max(0, Math.ceil((b.x0 + HALF - e) / dx - .5)), i1 = Math.min(nx - 1, Math.floor((b.x1 + HALF + e) / dx - .5)), j0 = Math.max(0, Math.ceil(b.y0 / dy - .5)), j1 = Math.min(ny - 1, Math.floor(b.y1 / dy - .5)), k0 = Math.max(0, Math.ceil((b.z0 + HALF - e) / dz - .5)), k1 = Math.min(nz - 1, Math.floor((b.z1 + HALF + e) / dz - .5)); for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) occ[id(i, j, k)] = 1; }
  const roomOf = new Int8Array(N).fill(-1); rooms.forEach((r, q) => { for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * dx - HALF, y = (j + .5) * dy, z = (k + .5) * dz - HALF; if (x > r.x0 && x < r.x1 && y < r.y1 + .4 && z > r.z0 && z < r.z1) { roomOf[id(i, j, k)] = q; occ[id(i, j, k)] = 0; } } });
  const dirs = []; for (let a = 0; a < 6; a++) { const t = a / 6 * TAU + .3; dirs.push([Math.sin(t) * .55, .84, Math.cos(t) * .55, .16]); } for (let a = 0; a < 6; a++) { const t = a / 6 * TAU; dirs.push([Math.sin(t) * .92, .38, Math.cos(t) * .92, .1]); } dirs.push([0, 1, 0, .2]); const tw = dirs.reduce((a, d) => a + d[3], 0);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = id(i, j, k); if (occ[c] || roomOf[c] >= 0) continue; let v = 0; for (const d of dirs) { let x = i + .5, y = j + .5, z = k + .5, hit = 0; const m = 1 / Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])), a = d[0] * m, b = d[1] * m * dx / dy, e = d[2] * m; for (let s = 0; s < 26; s++) { x += a; y += b; z += e; if (x < 0 || z < 0 || x >= nx || z >= nz || y >= ny) break; if (occ[id(x | 0, y | 0, z | 0)]) { hit = 1; break; } } if (!hit) v += d[3]; } A[c] = Math.max(.07, v / tw); }
  const shine = (l, q) => { const r = l.r, i0 = Math.max(0, (l.x - r + HALF) / dx | 0), i1 = Math.min(nx - 1, (l.x + r + HALF) / dx | 0), j1 = Math.min(ny - 1, (l.y + r) / dy | 0), j0 = Math.max(0, (l.y - r) / dy | 0), k0 = Math.max(0, (l.z - r + HALF) / dz | 0), k1 = Math.min(nz - 1, (l.z + r + HALF) / dz | 0);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = id(i, j, k); if (occ[c] || roomOf[c] !== q) continue; const x = (i + .5) * dx - HALF, y = (j + .5) * dy, z = (k + .5) * dz - HALF, X = l.x - x, Y = l.y - y, Z = l.z - z, d2 = X * X + Y * Y + Z * Z; if (d2 > r * r) continue; if (q < 0 && d2 > 6) { const n = Math.ceil(Math.sqrt(d2) / dx); let h = 0; for (let s = 1; s < n; s++) { const t = s / n; if (occ[id(clamp((x + X * t + HALF) / dx | 0, 0, nx - 1), clamp((y + Y * t) / dy | 0, 0, ny - 1), clamp((z + Z * t + HALF) / dz | 0, 0, nz - 1))]) { h = 1; break; } } if (h) continue; } const w = 1 - d2 / (r * r), f = l.k * w * w / (d2 * .22 + 1.4); L[c * 3] += l.c.r * f; L[c * 3 + 1] += l.c.g * f; L[c * 3 + 2] += l.c.b * f; } };
  for (const l of lights) shine(l, -1); rooms.forEach((r, q) => r.lights.forEach(l => shine({ ...l, r: l.r || 16, k: l.k * 1.5 }, q)));
  const occ0 = occ.slice(); for (let p = 0; p < 2; p++) { const add = []; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = id(i, j, k); if (!occ[c]) continue; let n = 0, a = 0, r = 0, g = 0, b = 0; for (const [u, v, w] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = i + u, y = j + v, z = k + w; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const q = id(x, y, z); if (occ[q] || roomOf[q] >= 0) continue; n++; a += A[q]; r += L[q * 3]; g += L[q * 3 + 1]; b += L[q * 3 + 2]; } if (n) add.push([c, a / n, r / n, g / n, b / n]); } for (const [c, a, r, g, b] of add) { occ[c] = 0; A[c] = a; L[c * 3] = r; L[c * 3 + 1] = g; L[c * 3 + 2] = b; } }
  const D = new Uint8Array(N * 4); for (let c = 0; c < N; c++) { for (let q = 0; q < 3; q++) D[c * 4 + q] = Math.sqrt(Math.min(1, L[c * 3 + q] / 9)) * 255; D[c * 4 + 3] = roomOf[c] >= 0 ? 0 : A[c] * 255; }
  const t = new THREE.Data3DTexture(D, nx, ny, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; U.vol.value = t;
  dimLight = (l, sg) => { const r = l.r, B = [Math.max(1, (l.x - r + HALF) / dx | 0), Math.min(nx - 2, (l.x + r + HALF) / dx | 0), Math.max(0, (l.y - r) / dy | 0), Math.min(ny - 1, (l.y + r) / dy | 0), Math.max(1, (l.z - r + HALF) / dz | 0), Math.min(nz - 2, (l.z + r + HALF) / dz | 0)], each = f => { for (let k = B[4]; k <= B[5]; k++) for (let j = B[2]; j <= B[3]; j++) for (let i = B[0]; i <= B[1]; i++) f(i, j, k, id(i, j, k)); };
    each((i, j, k, c) => { if (occ0[c] || roomOf[c] >= 0) return; const x = (i + .5) * dx - HALF, y = (j + .5) * dy, z = (k + .5) * dz - HALF, X = l.x - x, Y = l.y - y, Z = l.z - z, d2 = X * X + Y * Y + Z * Z; if (d2 > r * r) return; if (d2 > 6) { const n = Math.ceil(Math.sqrt(d2) / dx); for (let s = 1; s < n; s++) { const t = s / n; if (occ0[id(clamp((x + X * t + HALF) / dx | 0, 0, nx - 1), clamp((y + Y * t) / dy | 0, 0, ny - 1), clamp((z + Z * t + HALF) / dz | 0, 0, nz - 1))]) return; } } const w = 1 - d2 / (r * r), f = sg * l.k * w * w / (d2 * .22 + 1.4); L[c * 3] = Math.max(0, L[c * 3] + l.c.r * f); L[c * 3 + 1] = Math.max(0, L[c * 3 + 1] + l.c.g * f); L[c * 3 + 2] = Math.max(0, L[c * 3 + 2] + l.c.b * f); });
    const ring = new Map(); for (let p = 0; p < 2; p++) { const add = []; each((i, j, k, c) => { if (!occ0[c] || ring.has(c)) return; let n = 0, r = 0, g = 0, b = 0; for (const [u, v, w] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const y = j + v; if (y < 0 || y >= ny) continue; const q = id(i + u, y, k + w); if (occ0[q] && !ring.has(q) || roomOf[q] >= 0) continue; n++; r += L[q * 3]; g += L[q * 3 + 1]; b += L[q * 3 + 2]; } if (n) add.push([c, r / n, g / n, b / n]); }); for (const [c, r, g, b] of add) { ring.set(c, 1); L[c * 3] = r; L[c * 3 + 1] = g; L[c * 3 + 2] = b; } }
    each((i, j, k, c) => { if (roomOf[c] < 0) for (let q = 0; q < 3; q++) D[c * 4 + q] = Math.sqrt(Math.min(1, L[c * 3 + q] / 9)) * 255; }); t.needsUpdate = true; };
}
