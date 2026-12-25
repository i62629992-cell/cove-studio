// Собирает папку site: файлы студии + вход + мостик к боту
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { minify } from 'terser';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'site');
const JS = ['flags.js', 'art.js', 'bear.js', 'music.js', 'sfx.js', 'numfx.js', 'phonefx.js', 'gifts.js', 'render.js', 'mux.js', 'ny.js', 'catalog.js', 'tour.js', 'app.js']; // порядок как в index.html
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ['studio.css', 'catalog.css', 'covesms.jpg', 'flags.png', 'lot.js']) if (existsSync(join(root, f))) cpSync(join(root, f), join(out, f));
cpSync(join(here, 'hello.jpg'), join(out, 'hello.jpg'));
const ny = (await minify(readFileSync(join(root, 'ny.js'), 'utf8'))).code.replace(/<\//g, '<\\/');
for (const f of ['enter.html', 'admin.html']) writeFileSync(join(out, f), readFileSync(join(here, f), 'utf8').replace('/*ny*/', () => ny)); // гирлянда вшита в страницу
const code = [join(here, 'bridge.js'), ...JS.map(f => join(root, f))].map(f => readFileSync(f, 'utf8')).join('\n;\n');
const min = await minify(code, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
if (!min.code.includes('cv0000000000000000')) throw new Error('Пропала метка');
writeFileSync(join(out, 's.js'), min.code);
let html = readFileSync(join(root, 'index.html'), 'utf8').replace(/<meta name="claude:search"[^>]*>\n?/, '');
for (const f of JS) { const t = `<script src="${f}"></script>`; if (!html.includes(t)) throw new Error('В index.html нет ' + f); html = html.replace(t, f === 'app.js' ? '<script src="s.js"></script>' : ''); }
writeFileSync(join(out, 'index.html'), html);
console.log('Студия собрана');
