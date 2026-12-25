// Собирает папку site: файлы студии + вход + мостик к боту
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { minify } from 'terser';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'site');
const JS = ['flags.js', 'art.js', 'bear.js', 'music.js', 'sfx.js', 'numfx.js', 'phonefx.js', 'gifts.js', 'render.js', 'mux.js', 'ny.js', 'catalog.js', 'tour.js', 'app.js']; // порядок как в index.html
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ['studio.css', 'catalog.css', 'covesms.jpg', 'flags.png', 'lot.js']) if (existsSync(join(root, f))) cpSync(join(root, f), join(out, f));
// картинки бота: обычная лежит рядом, остальное (видео, шаги) — в gifts/_bot, в git этого нет. Отпечаток нужен, чтобы Telegram увидел замену
const pics = {}; for (const d of [here, join(root, 'gifts', '_bot')]) for (const f of existsSync(d) ? readdirSync(d) : []) if (/^(hello|how\d)\.(jpg|mp4)$/.test(f)) { const b = readFileSync(join(d, f)); pics[f] = createHash('sha1').update(b).digest('hex').slice(0, 10); writeFileSync(join(out, f), b); }
writeFileSync(join(out, 'pics.json'), JSON.stringify(pics));
// подарки: в git их нет, поэтому берём, только если папка лежит рядом; анимации сразу сжимаем
const G = join(root, 'gifts'), D = join(out, 'gifts'); let list = [];
if (existsSync(join(G, 'list.json'))) {
  mkdirSync(D); list = JSON.parse(readFileSync(join(G, 'list.json'), 'utf8')).filter(x => { const ok = existsSync(join(G, x.id + '.json')) && existsSync(join(G, x.id + '.webp')); if (!ok) console.warn('! У подарка нет файлов: ' + x.id); return ok; });
  for (const x of list) { writeFileSync(join(D, x.id + '.json.gz'), gzipSync(readFileSync(join(G, x.id + '.json')), { level: 9 })); cpSync(join(G, x.id + '.webp'), join(D, x.id + '.webp')); }
  writeFileSync(join(D, 'list.json'), JSON.stringify(list));
}
const ny = (await minify(readFileSync(join(root, 'ny.js'), 'utf8'))).code.replace(/<\//g, '<\\/');
for (const f of ['enter.html', 'admin.html']) writeFileSync(join(out, f), readFileSync(join(here, f), 'utf8').replace('/*ny*/', () => ny)); // гирлянда вшита в страницу
const code = [join(here, 'bridge.js'), ...JS.map(f => join(root, f))].map(f => readFileSync(f, 'utf8')).join('\n;\n');
const min = await minify(code, { compress: { passes: 2 }, mangle: true, format: { comments: false } });
if (!min.code.includes('cv0000000000000000')) throw new Error('Пропала метка');
writeFileSync(join(out, 's.js'), min.code);
let html = readFileSync(join(root, 'index.html'), 'utf8').replace(/<meta name="claude:search"[^>]*>\n?/, '');
for (const f of JS) { const t = `<script src="${f}"></script>`; if (!html.includes(t)) throw new Error('В index.html нет ' + f); html = html.replace(t, f === 'app.js' ? '<script src="s.js"></script>' : ''); }
writeFileSync(join(out, 'index.html'), html);
// названия сценариев: бот показывает их в чате
const tpl = Object.fromEntries([...readFileSync(join(root, 'app.js'), 'utf8').matchAll(/\{ id: '([\w-]{2,40})', (?:\w+: [\w.]+, )*name: '((?:[^'\\]|\\.)*)'/g)].map(m => [m[1], m[2].replace(/\\(.)/g, '$1')])); if (!Object.keys(tpl).length) console.warn('! В app.js не нашлись названия сценариев');
writeFileSync(join(out, 'tpl.json'), JSON.stringify(tpl));
console.log(`Студия собрана: сценариев ${Object.keys(tpl).length}, подарков ${list.length || 'нет, папки gifts рядом нет'}`);
