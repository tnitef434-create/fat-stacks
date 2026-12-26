// ---------- the owner's velvet rope barriers: the prize car, the cashier queue, the pits and the doors of the casino ----------
const Barrier = (() => {
  const LEN = 1.6, LINES = [], c18 = Math.sin(Math.PI / 10), R = LEN / 2 / c18, ring = []; // LINES: {p: points one rope apart, out: outdoors}
  for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; ring.push([50 + Math.sin(a) * R, CAS.CZ + Math.cos(a) * R]); } LINES.push({ p: ring, loop: 1 });
  const line = (x, z, dx, dz, n, out) => { const p = []; for (let i = 0; i <= n; i++) p.push([x + dx * LEN * i, z + dz * LEN * i]); LINES.push({ p, out }); const X = x + dx * LEN * n, Z = z + dz * LEN * n; solid((x + X) / 2, 0, (z + Z) / 2, Math.abs(X - x) + .16, 1.1, Math.abs(Z - z) + .16, { see: 1 }); };
  for (const x of [48.5, 51.5]) line(x, -60.9, 0, 1, 2); // lanes to the cashier's windows
  for (const x of [38.8, 61.2]) line(x, -59, 0, 1, 2); // the outer sides of the card tables
  line(48.4, -52.45, 1, 0, 2); // behind the roulette dealer
  for (const x of [46.9, 53.1]) line(x, -36.35, 0, -1, 1); // the way in, with the doorman behind the rope
  for (const s of [-1, 1]) { line(50 + s * 3.75, -32.95, s, 0, 2, 1); line(32.95, -50 + s * (s > 0 ? 3.6 : 3.75), 0, s, s > 0 ? 1 : 2, 1); } // the queue along the front, clear of the pavement's walking line and a litter bin
  const groups = [], q = new THREE.Object3D();
  track(get('barrier').then(async z => {
    const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), f = await new GLTFLoader().parseAsync(buf, ''), post = [], rope = [], IN = new Map(), OUT = new Map();
    f.scene.traverse(o => { if (!o.isMesh) return; const top = o.parent.isScene || o.parent === f.scene ? o : o.parent, n = top.name; if (/^Stanchion_R/.test(n)) return; (/^Stanchion/.test(n) ? post : rope).push(o); const m = o.material; if (IN.has(m)) return; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[k]) m[k].anisotropy = 8; const a = patch(m.clone(), inRoom); roomMats.push(a); a.envMap = RM.gold.envMap; a.envMapIntensity = 1; IN.set(m, a); OUT.set(m, patch(m.clone())); });
    for (const L of LINES) { const g = new THREE.Group(), y = L.out ? .152 : .162, P = L.p, n = P.length - 1, ry = i => Math.atan2(-(P[i + 1][1] - P[i][1]), P[i + 1][0] - P[i][0]), put1 = (o, M) => { const m = new THREE.InstancedMesh(o.geometry, (L.out ? OUT : IN).get(o.material), M.length); M.forEach((v, i) => m.setMatrixAt(i, v)); m.computeBoundingSphere(); m.castShadow = !!L.out; m.receiveShadow = true; g.add(m); }, at = (x, z, r) => { q.position.set(x, y, z); q.rotation.set(0, r, 0); q.updateMatrix(); return q.matrix.clone(); };
      const A = [], B = []; for (let i = 0; i < n; i++) B.push(at((P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2, ry(i))); for (let i = 0; i < (L.loop ? n : n + 1); i++) A.push(at(P[i][0], P[i][1], L.loop ? ry(i) + Math.PI / 10 : ry(Math.min(i, n - 1))));
      for (const o of post) put1(o, A); for (const o of rope) put1(o, B); scene.add(g); groups.push({ g, x: P[n >> 1][0], z: P[n >> 1][1], far: L.out ? 60 : 34 }); }
  }).catch(e => console.warn('barriers', e)));
  return { LINES, groups, step() { for (const o of groups) o.g.visible = Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < o.far; } };
})();
