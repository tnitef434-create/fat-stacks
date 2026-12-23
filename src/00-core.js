import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % 6.283185; if (d > 3.141593) d -= 6.283185; if (d < -3.141593) d += 6.283185; return d; };
const angLerp = (a, b, t) => a + angDiff(a, b) * t;
const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const short = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'M' : n >= 1e4 ? '$' + (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'k' : money(n);
const now = () => performance.now() / 1000;
const pick = a => a[Math.random() * a.length | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (a, b, c) => rng(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791))();

// most of the city never moves: only work out an object's place again when it, or something it hangs on, has changed
THREE.Object3D.prototype.updateMatrixWorld = function (force) {
  if (!this.visible && this.isGroup) { if (force) this.matrixWorldNeedsUpdate = true; return; } // hidden things catch up when they are shown again
  if (this.matrixAutoUpdate) { const p = this.position, q = this.quaternion, s = this.scale, c = this._mc ||= new Float64Array(10).fill(NaN); if (this.matrixWorldNeedsUpdate || c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q._x || c[4] !== q._y || c[5] !== q._z || c[6] !== q._w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z || this._mp !== this.parent) { c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z; this._mp = this.parent; this.updateMatrix(); } }
  if (this.matrixWorldNeedsUpdate || force) { if (this.matrixWorldAutoUpdate) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); } this.matrixWorldNeedsUpdate = false; force = true; }
  const L = this.children; for (let i = 0, n = L.length; i < n; i++) L[i].updateMatrixWorld(force);
};

// ---- rules of the game, all tunable here ----
const ROUND = 600, ENDTIME = 14, MAXP = 20, NBOT = 2, HUMANS = MAXP - NBOT; // bots always hold 10% of the seats
const COLORS = Array.from({ length: MAXP }, (_, i) => new THREE.Color().setHSL((i * .381966 + .02) % 1, .78, .62).getHex());
const CSSCOL = COLORS.map(c => '#' + c.toString(16).padStart(6, '0'));
const BOTNAMES = ['Slick Rick', 'Big Tony', 'Goldie', 'Duchess', 'Nickels', 'Ricochet', 'Velvet', 'Two-Tone', 'Marlowe', 'Dice', 'Penny', 'Sal the Safe'];
const LOOT = [{ n: 'coins', v: 25 }, { n: 'cash', v: 100 }, { n: 'gold', v: 400 }, { n: 'diamond', v: 1500 }];
const TIERS = [[.44, .87, .98], [.05, .5, .88], [0, .05, .4], [0, .0, .74]]; // cumulative odds per spawn tier
// getting your money out
const ALARM = 20, LEAVE = 18, RETURN = 12, SHUT = 45, GIVEUP = 3.5; // seconds: alarm, vehicle leaving, coming back, whole pause, empty zone before it calls off
const BONUS = [[60000, .6], [30000, .4], [15000, .25], [5000, .1]]; // bigger bags pay better
const bonusOf = c => { for (const [m, b] of BONUS) if (c >= m) return b; return 0; };
// guns
const GUN = {
  pistol: { n: 'Pistol', cost: 0, dmg: 25, rate: .17, mag: 12, rl: 1.45, hip: .016, ads: .003, rec: .012, far: 110, z: 1.25, d: 'Always with you. Never runs dry.' },
  smg: { n: 'SMG', cost: 2500, dmg: 15, rate: .072, mag: 32, rl: 1.9, hip: .034, ads: .013, rec: .0068, far: 80, auto: 1, z: 1.3, d: 'Shreds up close' },
  shotgun: { n: 'Shotgun', cost: 4000, dmg: 12, rate: .82, mag: 6, rl: 2.7, hip: .062, ads: .046, rec: .05, far: 42, pel: 9, z: 1.2, d: 'One blast indoors' },
  rifle: { n: 'Rifle', cost: 8000, dmg: 23, rate: .098, mag: 30, rl: 2.2, hip: .026, ads: .0042, rec: .0085, far: 170, auto: 1, z: 1.6, d: 'Good at everything' },
  sniper: { n: 'Sniper', cost: 10000, dmg: 88, rate: 1.25, mag: 5, rl: 2.9, hip: .07, ads: .0003, rec: .055, far: 330, z: 4.2, d: 'Rooftops love it' }
};
const SPARE = 5; // spare magazines
// upgrades, kept between visits
const UPS = [
  { n: 'Sneakers', d: 'Run faster' }, { n: 'Duffel', d: 'Heavy bag, light feet' }, { n: 'Armor', d: 'Hits hurt less' },
  { n: 'Gunsmith', d: 'More damage, quicker reload' }, { n: 'Luck', d: 'Pickups pay more' }, { n: 'Business', d: 'Cash in the bank every second' }];
const COST = [1500, 5000, 14000, 35000];
const INCOME = [0, 3, 8, 20, 45];
const EVENTS = [
  { t: 50, n: 'Money rain', d: 'Get to the plaza', k: 'rain' },
  { t: 110, n: 'The Vault is open', s: 'Vault opens', d: 'Gold in the middle. 25 seconds.', k: 'vault' },
  { t: 190, n: 'Gold rush', d: 'Cash machines pay out in gold for 45 seconds', k: 'rush' },
  { t: 250, n: 'The Vault is open', s: 'Vault opens', d: 'Gold in the middle. 25 seconds.', k: 'vault' },
  { t: 320, n: 'Money rain', d: 'Get to the plaza', k: 'rain' },
  { t: 390, n: 'The Vault is open', s: 'Vault opens', d: 'Gold in the middle. 25 seconds.', k: 'vault' },
  { t: 465, n: 'Night rush', d: 'Everything you grab pays double', k: 'night' },
  { t: 505, n: 'Last Vault', s: 'Vault opens for the last time', d: 'Grab it, then run for an extraction', k: 'vault' }];
const VOPEN = 25, vaultOpenAt = t => EVENTS.some(e => e.k === 'vault' && t >= e.t && t < e.t + VOPEN);
const rushAt = t => t >= 190 && t < 235;
const nightMul = t => t >= 465 ? 2 : 1;
const LAST = 75; // the final minute or so: exits reopen fast
const SKINS = [['Factory', 1, 0xf4efe2, 0xff5a4e], ['Rosso', 2, 0xb02a34, 0x2a2c30], ['Midnight', 4, 0x26305e, 0x15181f], ['Chrome', 7, 0xdfe6ee, 0x9aa2ac], ['Solid gold', 11, 0xffc23a, 0xe8b04a]];
const LOOKS = [['Vic', 0], ['Dex', 1], ['Boone', 2], ['Mara', 3], ['Hank', 4], ['Sterling', 5], ['Ivy', 7], ['Marcus', 8], ['Roxy', 9]];

// ---- saved progress (this browser only) ----
const save = Object.assign({ name: '', look: 0, skin: 0, xp: 0, life: 0, best: 0, rounds: 0, wins: 0, sens: 1, fov: 80, vol: .8, mus: .35, qual: 'auto', chat: true, bank: 0, guns: 1, gun: 0, up: [0, 0, 0, 0, 0, 0], sup: 0, sil: 1 }, (() => { try { return JSON.parse(localStorage.getItem('fatstacks') || '{}'); } catch { return {}; } })());
{ const n = (v, a, b, d) => Number.isFinite(v) ? clamp(v, a, b) : d; save.bank = Math.floor(n(save.bank, 0, 1e12, 0)); save.guns = n(save.guns, 1, 31, 1) | 1; save.gun = n(save.gun, 0, 4, 0) | 0; save.look = n(save.look, 0, LOOKS.length - 1, 0) | 0; save.skin = n(save.skin, 0, SKINS.length - 1, 0) | 0; save.up = Array.from({ length: 6 }, (_, i) => n(save.up?.[i], 0, 4, 0) | 0); save.name = String(save.name || '').slice(0, 14); }
const persist = () => { try { localStorage.setItem('fatstacks', JSON.stringify(save)); } catch {} };
const levelOf = xp => 1 + Math.floor(Math.sqrt(xp / 400));
const xpAt = l => (l - 1) ** 2 * 400;
const RANKS = ['Pickpocket', 'Hustler', 'Grifter', 'Card shark', 'High roller', 'Fixer', 'Kingpin', 'Tycoon', 'Mogul', 'Legend'];
const rankName = l => RANKS[Math.min(RANKS.length - 1, (l - 1) / 2 | 0)];
if (!save.name) save.name = pick(['Lucky', 'Ace', 'Dice', 'Chips', 'Bandit', 'Jackpot']) + (10 + Math.random() * 89 | 0);
