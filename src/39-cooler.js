// ---------- the owner's own water cooler: safehouses and the casino, with its bubbles moving ----------
const Cooler = (() => {
  const S = 1.1, SPOTS = shell.safe.map(sh => { const f = sh.s < 0 ? 1 : -1; return { x: sh.x + f * 5.66, z: sh.z + f * 3.7, ry: f > 0 ? -Math.PI / 2 : Math.PI / 2 }; }); SPOTS.push({ x: 59.6, z: -35.62, ry: Math.PI });
  for (const c of SPOTS) { const nx = Math.sin(c.ry), nz = Math.cos(c.ry); solid(c.x, 0, c.z, .38, 1.6, .38); spots.push({ k: 'water', c, x: c.x + nx * .75, z: c.z + nz * .75, y: .15, r: 1.05, tx: c.x, ty: 1.1, tz: c.z }); c.g = new THREE.Group(); c.g.position.set(c.x, .155, c.z); c.g.rotation.y = c.ry; c.g.scale.setScalar(S); c.g.visible = false; scene.add(c.g); }
  const C = (r, g, b) => new THREE.Color(r, g, b), M = (color, roughness, metalness = 0, o = {}) => std({ color, roughness, metalness, ...o }, inRoom), clear = (c, opacity, r) => M(c, r, 0, { transparent: true, opacity, depthWrite: false });
  const MAT = { 'Porcelain white ABS': M(C(.78, .745, .68), .28), 'Air pockets': M(C(.62, .84, 1), .085, .35), Rubber: M(C(.007, .009, .012), .52), 'Satin stainless': M(C(.63, .62, .58), .24, .94), 'Charcoal PC': M(C(.032, .035, .041), .36), Cold: M(C(.018, .122, .49), .25), Hot: M(C(.58, .026, .023), .25), 'Polished chrome': M(C(.79, .81, .82), .12, 1), 'Blue polycarbonate': clear(C(.57, .84, .97), .28, .065), 'Filled vessel': clear(C(.2, .58, .86), .42, .048), Meniscus: clear(C(.78, .93, 1), .45, .05), 'Pilot light': M(C(.12, .8, .025), .16, 0, { emissive: C(.15, 1, .03), emissiveIntensity: 1.6 }), 'Pilot light.001': M(C(.95, .09, .015), .16, 0, { emissive: C(1, .09, .016), emissiveIntensity: 1.9 }) };
  let mix = null, root = null, air = [], fast = 0, next = 0; const inst = [];
  track(get('cooler').then(async z => {
    const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); for (const m of Object.values(MAT)) if (!m.envMap) { m.envMap = RM.gold.envMap; m.envMapIntensity = 1; }
   
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), g = await new GLTFLoader().parseAsync(buf, ''), by = {}; root = g.scene; root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isMesh) return; const m = o.material.name; if (m === 'Air pockets') { air.push(o); return; } const q = o.geometry.clone(); for (const k in q.attributes) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); (by[m] ||= []).push(q.applyMatrix4(o.matrixWorld)); });
    const ball = new THREE.SphereGeometry(.001, 12, 8); ball.deleteAttribute('uv');
    for (const m in by) by[m] = mergeGeometries(by[m]);
    for (const c of SPOTS) { for (const m in by) { const o = new THREE.Mesh(by[m], MAT[m]); o.receiveShadow = !MAT[m].transparent; if (MAT[m].transparent) o.renderOrder = m === 'Filled vessel' ? 2 : 3; c.g.add(o); } const b = new THREE.InstancedMesh(ball, MAT['Air pockets'], air.length); b.frustumCulled = false; b.instanceMatrix.setUsage(THREE.DynamicDrawUsage); c.g.add(b); c.b = b; }
    mix = new THREE.AnimationMixer(root); for (const a of g.animations) mix.clipAction(a).play();
  }).catch(e => console.warn('water cooler', e)));
  return { SPOTS, air,
    step(T, dt) { let on = null; for (const c of SPOTS) { c.g.visible = Math.hypot(c.x - cam.position.x, c.z - cam.position.z) < (c.ry === Math.PI ? 26 : 14); if (c.g.visible) on = c; } if (!on || !mix) return; mix.update(dt * (T < fast ? 2.6 : 1)); root.updateMatrixWorld(true); for (const c of SPOTS) if (c.g.visible) { air.forEach((o, i) => c.b.setMatrixAt(i, o.matrixWorld)); c.b.instanceMatrix.needsUpdate = true; } },
    prompt() { const w = Math.ceil(next - now()); return { t: 'Water cooler', s: 'Cold water, gives back some health', rows: [['E', w > 0 ? 'Drink again in ' + w + ' s' : 'Drink', '', w <= 0]] }; },
    use() { const T = now(); if (T < next) { Snd.nope(); return; } next = T + 20; fast = T + 3; me.hp = Math.min(100, me.hp + 35); Snd.ui(); UI.note('Refreshing', 'Health topped up'); } };
})();
