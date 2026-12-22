// Joins src/*.js into one self-contained page and packs the pictures: node build.mjs
import fs from 'node:fs'; import crypto from 'node:crypto';
const hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8), T = 'assets/t/', list = fs.readdirSync(T).filter(f => f.endsWith('.webp')).sort(), PACK = 4;
// 230 small pictures become four files, so one failed download can be retried and nothing else has to wait
const all = list.map(f => [f.slice(0, -5), fs.readFileSync(T + f)]).sort((a, b) => b[1].length - a[1].length), bins = Array.from({ length: PACK }, () => ({ L: [], n: 0 }));
for (const e of all) { const b = bins.reduce((m, q) => q.n < m.n ? q : m); b.L.push(e); b.n += e[1].length; }
const info = {}; bins.forEach((b, i) => { let o = 0; const H = {}; for (const [n, d] of b.L) { H[n] = [o, d.length]; o += d.length; } const h = Buffer.from(JSON.stringify(H)), u = Buffer.alloc(4); u.writeUInt32LE(h.length); const out = Buffer.concat([u, h, ...b.L.map(e => e[1])]), f = `assets/tex${i}.bin`; if (!fs.existsSync(f) || hash(fs.readFileSync(f)) !== hash(out)) fs.writeFileSync(f, out); });
for (const f of fs.readdirSync('assets').filter(f => f.endsWith('.bin'))) { const d = fs.readFileSync('assets/' + f); info[f.slice(0, -4)] = [hash(d), d.length]; }
const js = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort().map(f => `// ===== ${f} =====\n` + fs.readFileSync('src/' + f, 'utf8')).join('\n').replace('/*__PACKS__*/{}', () => JSON.stringify(info));
const page = fs.readFileSync('src/index.html', 'utf8').replace('/*__GAME__*/', () => js);
fs.writeFileSync('index.html', page);      // the website
fs.writeFileSync('fat-stacks.html', page); // the same game as a file you can send
console.log('built fat-stacks.html', (js.length / 1024).toFixed(0) + ' KB of script');
