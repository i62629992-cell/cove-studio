// Собирает папку site: файлы студии + вход + мостик к боту
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(here, 'site');
export const FILES = ['app.js', 'art.js', 'flags.js', 'music.js', 'mux.js', 'render.js', 'sfx.js', 'studio.css', 'covesms.jpg', 'flags.png'];
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of FILES) cpSync(join(root, f), join(out, f));
cpSync(join(here, 'bridge.js'), join(out, 'bridge.js'));
cpSync(join(here, 'enter.html'), join(out, 'enter.html'));
const html = readFileSync(join(root, 'index.html'), 'utf8'), tags = '<script src="bridge.js"></script>\n';
if (!html.includes('</head>')) throw new Error('В index.html нет </head>');
writeFileSync(join(out, 'index.html'), html.replace(/<meta name="claude:search"[^>]*>\n?/, '').replace('</head>', tags + '</head>'));
console.log('Студия собрана');
