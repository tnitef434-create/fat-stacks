import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angLerp = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const now = () => performance.now() / 1000;
const pick = a => a[Math.random() * a.length | 0];
const rnd = (a, b) => a + Math.random() * (b - a);
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (a, b, c) => rng(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791))();

// ---- rules of the game, all tunable here ----
const ROUND = 300, ENDTIME = 18, MAXP = 5;
const COLORS = [0xff5a4e, 0x19c2b4, 0xffc02e, 0x9a78ff, 0x86d93b];
const CSSCOL = COLORS.map(c => '#' + c.toString(16).padStart(6, '0'));
const BOTNAMES = ['Slick Rick', 'Penny', 'Big Tony', 'Goldie', 'Duchess'];
const LOOT = [{ n: 'coins', v: 25 }, { n: 'cash', v: 100 }, { n: 'gold', v: 400 }, { n: 'diamond', v: 1500 }];
const TIERS = [[.44, .87, .98], [.05, .5, .88], [0, .05, .4], [0, .0, .74]]; // cumulative odds per spawn tier
const COST = [800, 2200, 5000, 11000];
const UPS = [
  { n: 'Sneakers', d: 'Run faster' }, { n: 'Duffel', d: 'Heavy bag, light feet' }, { n: 'Magnet', d: 'Longer reach' },
  { n: 'Blaster', d: 'Faster, harder' }, { n: 'Luck', d: 'Pickups pay more' }, { n: 'Invest', d: 'Cash every second' }];
const INCOME = [0, 8, 24, 60, 140];
const BONUS = [[20000, .75], [10000, .4], [5000, .2], [2500, .1]];
const EVENTS = [
  { t: 40, n: 'Money rain', d: 'Get to the plaza', k: 'rain' },
  { t: 80, n: 'The Vault is open', d: 'Gold in the middle. 22 seconds.', k: 'vault' },
  { t: 125, n: 'Gold rush', d: 'Street cash turns to gold for 20 seconds', k: 'rush' },
  { t: 165, n: 'The Vault is open', d: 'Gold in the middle. 22 seconds.', k: 'vault' },
  { t: 205, n: 'Money rain', d: 'Get to the plaza', k: 'rain' },
  { t: 240, n: 'Night rush', d: 'Everything pays double until the end', k: 'night' },
  { t: 262, n: 'Last Vault', d: 'Double gold. Then get to a bank.', k: 'vault' }];
const vaultOpenAt = t => EVENTS.some(e => e.k === 'vault' && t >= e.t && t < e.t + 22);
const rushAt = t => t >= 125 && t < 145;
const nightMul = t => t >= 240 ? 2 : 1;
const hotBank = t => Math.floor(t / 45) % 4;
const HATS = [['None', 1], ['Cap', 1], ['Beanie', 2], ['Party', 3], ['Cowboy', 4], ['Top hat', 6], ['Halo', 9], ['Gold crown', 13]];
const SKINS = [['Classic', 1, 0xf4efe2, 0xff5a4e], ['Flamingo', 2, 0xff8fae, 0xffffff], ['Midnight', 4, 0x20264a, 0x35e0d0], ['Chrome', 7, 0xdfe6ee, 0x2b2f3c], ['Solid gold', 11, 0xffc23a, 0xfff2c0]];

// ---- saved progress (this browser only) ----
const save = Object.assign({ name: '', hat: 1, skin: 0, xp: 0, life: 0, best: 0, rounds: 0, wins: 0, sens: 1, fov: 80, vol: .8, mus: .45, qual: 'auto', bots: true }, (() => { try { return JSON.parse(localStorage.getItem('fatstacks') || '{}'); } catch { return {}; } })());
const persist = () => { try { localStorage.setItem('fatstacks', JSON.stringify(save)); } catch {} };
const levelOf = xp => 1 + Math.floor(Math.sqrt(xp / 400));
const xpAt = l => (l - 1) ** 2 * 400;
const RANKS = ['Pickpocket', 'Hustler', 'Grifter', 'Card shark', 'High roller', 'Fixer', 'Kingpin', 'Tycoon', 'Mogul', 'Legend'];
const rankName = l => RANKS[Math.min(RANKS.length - 1, (l - 1) / 2 | 0)];
if (!save.name) save.name = pick(['Lucky', 'Ace', 'Dice', 'Chips', 'Bandit', 'Jackpot']) + (10 + Math.random() * 89 | 0);
