// Joins src/*.js into one self-contained page: node build.mjs
import fs from 'node:fs';
const js = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort().map(f => `// ===== ${f} =====\n` + fs.readFileSync('src/' + f, 'utf8')).join('\n');
const page = fs.readFileSync('src/index.html', 'utf8').replace('/*__GAME__*/', () => js);
fs.writeFileSync('index.html', page);      // the website
fs.writeFileSync('fat-stacks.html', page); // the same game as a file you can send
console.log('built fat-stacks.html', (js.length / 1024).toFixed(0) + ' KB of script');
