// ---------- the owner's Meridian cigarette machine in the casino, its sign flickering as animated ----------
const Meridian = (() => {
  const S = 1.39, X = 57.6, Z = -35.95, g = new THREE.Group(); g.position.set(X, .165, Z); g.rotation.y = Math.PI; g.scale.setScalar(S); g.visible = false; scene.add(g); solid(X, 0, -35.73, .92, 1.75, .62); let mix = null;
  track(get('meridian').then(async z => {
    const buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), f = await new GLTFLoader().parseAsync(buf, ''), seen = new Set();
    f.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; o.receiveShadow = true; if (seen.has(m)) return; seen.add(m); patch(m, inRoom); roomMats.push(m); m.envMap = RM.gold.envMap; m.envMapIntensity = 1; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 8; });
    g.add(f.scene); mix = new THREE.AnimationMixer(f.scene); for (const a of f.animations) mix.clipAction(a).play();
  }).catch(e => console.warn('cigarette machine', e)));
  return { x: X, z: Z, g, step(dt) { g.visible = Math.hypot(X - cam.position.x, Z - cam.position.z) < 36; if (g.visible && mix) mix.update(dt); } };
})();
