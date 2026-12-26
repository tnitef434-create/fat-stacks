// ---------- the owner's CLOSED sign, on the cashier's counter by every register with nobody behind it ----------
const Closed = (() => {
  const S = 1.4, AT = [47, 50, 53].filter(x => !npcs.some(n => Math.abs(n.x - x) < 1 && n.z < -62.7 && n.z > -64.5)).map(x => [x + .55, 1.281, -62.10]), g = new THREE.Group(); g.visible = false; scene.add(g); // the registers of 24-interiors
  track(get('closed').then(async z => {
    const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), f = await new GLTFLoader().parseAsync(buf, '');
    f.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; patch(m, inRoom); roomMats.push(m); m.envMap = RM.gold.envMap; m.envMapIntensity = 1; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[k]) m[k].anisotropy = 8; });
    for (const p of AT) { const c = f.scene.clone(); c.position.set(...p); c.scale.setScalar(S); g.add(c); }
  }).catch(e => console.warn('closed sign', e)));
  return { AT, g, step() { g.visible = Math.hypot(50 - cam.position.x, -62 - cam.position.z) < 28; } };
})();
