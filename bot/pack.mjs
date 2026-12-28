// Готовит папку fps для загрузки на Node-хостинг: node pack.mjs  (токен берётся из config.json рядом, в git он не попадает)
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import './build.mjs';
const h = dirname(fileURLToPath(import.meta.url)), o = join(h, 'fps');
rmSync(o, { recursive: true, force: true }); mkdirSync(o);
for (const f of ['host/index.js', 'host/package.json', 'worker.js', 'base.js', 'sub.js', 'pay.js', 'boss.js', 'gifts.js', 'menu.js', 'acts.js', 'bonus.js', 'schema.sql']) cpSync(join(h, f), join(o, f.split('/').pop()));
cpSync(join(h, 'site'), join(o, 'site'), { recursive: true });
if (existsSync(join(h, 'config.json'))) cpSync(join(h, 'config.json'), join(o, 'config.json'));
console.log('Папка fps готова');
