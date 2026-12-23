// ---------- where the street cash machines stand: against the walls of closed shops, spread over the whole city ----------
SIZE.atm = [.5, .36]; const ATMS = [], ATMN = 18; {
  const L = []; for (const f of FRONTS) { const ry = Math.atan2(f.nx, f.nz), tx = f.nz, tz = -f.nx, E = Math.max(0, f.w / 2 - .7), O = f.shut ? [0, .8, -.8, 1.5, -1.5] : [E + 1, -E - 1]; let ok = null; // in front of a shutter, or beside a shop's window
    for (const o of O) for (let d = .38; d < .72 && !ok; d += .04) { const x = f.x + f.nx * d + tx * o, z = f.z + f.nz * d + tz * o; if (Math.abs(x) < 142 && Math.abs(z) < 142 && blockedAt(f.x - f.nx * .5 + tx * o, 1.5, f.z - f.nz * .5 + tz * o, .1) && roomFor('atm', x, z, ry) && [.3, .62, 1.2].every(y => !blockedAt(x + f.nx * .95, y, z + f.nz * .95, .42))) ok = { x, z, ry, nx: f.nx, nz: f.nz, sh: f.shut ? 1 : 0 }; }
    if (ok) L.push(ok); }
  const far = q => ATMS.length ? Math.min(...ATMS.map(a => Math.hypot(a.x - q.x, a.z - q.z))) : 99 - Math.hypot(q.x - 35, q.z + 11) * .3; while (ATMS.length < ATMN) { let b = null, s = 24; for (const q of L) { const v = far(q) * (q.sh ? 1.5 : 1); if (v > s) { s = v; b = q; } } if (!b) break; ATMS.push(b); }
  for (const a of ATMS) { claim('atm', a.x, a.z, a.ry); const q = Math.abs(a.nx) > .7; solid(a.x, 0, a.z, q ? .64 : .9, 2.28, q ? .9 : .64, { k: 'metal' }); lamp3(a.x + a.nx * .75, 1.75, a.z + a.nz * .75, 0xa8d4ff, .7, 6); }
}
