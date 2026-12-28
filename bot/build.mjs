// Собирает папку site: файлы студии + вход + мостик к боту
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { minify } from 'terser';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'site');
let html = readFileSync(join(root, 'index.html'), 'utf8').replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<!-- own -->[\s\S]*?<!-- \/own -->\n?/g, ''); // что нужно только хозяину, в студию для всех не идёт
// что входит в студию, решает index.html: новый файл в нём попадёт в сборку сам, а чего ещё нет на диске — пропускаем с предупреждением
const has = f => existsSync(join(root, f)) || (console.warn('! В index.html есть ' + f + ', а файла нет: пропускаю'), false);
const tags = [...html.matchAll(/<script src="([\w-]+\.js)"><\/script>\n?/g)], JS = tags.map(m => m[1]).filter(has), CSS = [...html.matchAll(/<link rel="stylesheet" href="([\w-]+\.css)">/g)].map(m => m[1]).filter(has);
if (JS.at(-1) !== 'app.js') throw new Error('В index.html последним должен быть app.js');
for (const f of ['gifts.js', 'catalog.js', 'catalog.css']) if (existsSync(join(root, f)) && ![...JS, ...CSS].includes(f)) console.warn('! Файл ' + f + ' лежит рядом, но в index.html его нет');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of [...CSS, 'covesms.jpg', 'flags.png', 'lot.js']) if (existsSync(join(root, f))) cpSync(join(root, f), join(out, f));
// картинки бота: обычная лежит рядом, остальное (видео, шаги) — в gifts/_bot, в git этого нет. Отпечаток нужен, чтобы Telegram увидел замену
const pics = {}; for (const d of [here, join(root, 'gifts', '_bot')]) for (const f of existsSync(d) ? readdirSync(d) : []) if (/^(hello|how\d)\.(jpg|mp4)$/.test(f)) { const b = readFileSync(join(d, f)); pics[f] = createHash('sha1').update(b).digest('hex').slice(0, 10); writeFileSync(join(out, f), b); }
writeFileSync(join(out, 'pics.json'), JSON.stringify(pics));
// подарки: в git их нет, поэтому берём, только если папка лежит рядом; анимации сразу сжимаем
const G = join(root, 'gifts'), D = join(out, 'gifts'), hold = new Set(JSON.parse(readFileSync(join(here, 'hold.json'), 'utf8'))); let list = []; // hold — NFT, которые хозяин оставил только себе
if (existsSync(join(G, 'list.json'))) {
  mkdirSync(D); list = JSON.parse(readFileSync(join(G, 'list.json'), 'utf8')).filter(x => !hold.has(x.id)).filter(x => { const ok = existsSync(join(G, x.id + '.json')) && existsSync(join(G, x.id + '.webp')); if (!ok) console.warn('! У подарка нет файлов: ' + x.id); return ok; });
  for (const x of list) { writeFileSync(join(D, x.id + '.json.gz'), gzipSync(readFileSync(join(G, x.id + '.json')), { level: 9 })); cpSync(join(G, x.id + '.webp'), join(D, x.id + '.webp')); }
  writeFileSync(join(D, 'list.json'), JSON.stringify(list)); if (existsSync(join(G, 'mammoth.webp'))) cpSync(join(G, 'mammoth.webp'), join(D, 'mammoth.webp'));
}
const ny = (await minify(readFileSync(join(root, 'ny.js'), 'utf8'))).code.replace(/<\//g, '<\\/');
for (const f of ['enter.html', 'admin.html']) writeFileSync(join(out, f), readFileSync(join(here, f), 'utf8').replace('/*ny*/', () => ny)); // гирлянда вшита в страницу
// темы и сценарии хозяина в студию для всех не идут: всё между метками own вырезаем до сборки
const own = s => s.replace(/\/\* own \*\/[\s\S]*?\/\* \/own \*\//g, '');
const code = [join(here, 'bridge.js'), ...JS.map(f => join(root, f))].map(f => own(readFileSync(f, 'utf8'))).join('\n;\n');
const min = await minify(`(function () {\n${code}\n})();`, { // общая обёртка: сборщик видит, чем никто не пользуется, и выбрасывает — в том числе заготовки сценариев
  compress: { passes: 2 }, mangle: true, format: { comments: false } });
for (const x of ['cv0000000000000000', 'cvhost.invalid']) if (!min.code.includes(x)) throw new Error('Пропала метка ' + x);
if (/Зелёный чат|Солнечный|#d3c6f7|Маджента|Ультра|#c914d6/.test(min.code)) throw new Error('Темы хозяина не вырезались');
if (/Не ошибись с выбором"|Ты приснился|Last Christmas|КИРПИЧ|1001 мишка|ты же подписан на меня|хочу сделать тебе подарок/.test(min.code)) throw new Error('Сценарии хозяина не вырезались');
if (/Повтор по кругу|Пост в канал|Лучшие /.test(min.code) || /best\.(js|css)/.test(html)) throw new Error('В сборку попало то, что нужно только хозяину');
const LAW = '© 2026 Cove (@covesms). Все права защищены. Код, дизайн и тексты студии нельзя копировать, переделывать и использовать для обучения нейросетей без письменного разрешения автора. All rights reserved: no copying, derivative works or AI training without written permission.';
writeFileSync(join(out, 's.js'), `/*! ${LAW} */\n` + min.code);
// из стилей и страницы убираем пояснения и переносы: по ним легче разобраться, как всё устроено
const thin = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, ' ').trim();
for (const f of CSS) writeFileSync(join(out, f), `/*! ${LAW} */\n` + thin(readFileSync(join(out, f), 'utf8')) + '\n');
for (const [t, f] of tags) html = html.replace(t, f === 'app.js' ? '<script src="s.js" onerror="try{if(!sessionStorage.again){sessionStorage.again=1;location.reload()}}catch(e){}"></script>\n' : '');
const [first] = html.match(/<!-- ©[\s\S]*?-->/) || ['']; html = html.replace(/<!--[\s\S]*?-->\n?/g, x => x.startsWith(first) && first ? x : '');
writeFileSync(join(out, 'index.html'), html);
// названия сценариев: бот показывает их в чате
const tpls = s => Object.fromEntries([...s.matchAll(/\{ id: '([\w-]{2,40})', (?:\w+: [\w.]+, )*name: '((?:[^'\\]|\\.)*)'/g)].map(m => [m[1], m[2].replace(/\\(.)/g, '$1')])), src = readFileSync(join(root, 'app.js'), 'utf8'), tpl = tpls(own(src));
writeFileSync(join(out, 'was.json'), JSON.stringify(tpls(src))); // для админки: как назывались сценарии в старых роликах
writeFileSync(join(out, 'tpl.json'), JSON.stringify(tpl));
console.log(`Студия собрана: сценариев ${Object.keys(tpl).length}, подарков ${list.length || 'нет, папки gifts рядом нет'}`);
