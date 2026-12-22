// Установка бота. Запуск: npm install && npm run setup
// Токен вводится здесь, на вашем компьютере, и уходит только в Telegram и в секреты вашего Cloudflare.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const here = dirname(fileURLToPath(import.meta.url)); process.chdir(here);
const bin = join(here, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
if (!existsSync(bin)) { console.error('Сначала выполните: npm install'); process.exit(1); }
const wr = (args, o = {}) => spawnSync(process.execPath, [bin, ...args], { stdio: 'inherit', encoding: 'utf8', ...o });
const must = (r, what) => { if (r.status !== 0) { if (r.stderr) console.error(r.stderr); console.error('\nНе получилось: ' + what); process.exit(1); } return r; };
function ask(q, hide) {
  return new Promise(ok => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hide) { const w = rl._writeToOutput.bind(rl); let shown = false; rl._writeToOutput = s => { if (!shown) { w(q); shown = true; } else if (/[\r\n]/.test(s)) w('\n'); }; }
    rl.question(q, a => { rl.close(); ok(a.trim()); });
  });
}
const step = s => console.log('\n— ' + s);

step('1/5. Вход в Cloudflare');
const who = wr(['whoami'], { stdio: 'pipe' });
if (who.status !== 0 || /not authenticated/i.test(who.stdout + who.stderr)) must(wr(['login']), 'войти в Cloudflare');
console.log('Вход выполнен');

step('2/5. Токен бота из @BotFather');
let token, me;
const tg = async (m, p) => { const r = await (await fetch(`https://api.telegram.org/bot${token}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p || {}) })).json(); if (!r.ok) throw new Error(r.description); return r.result; };
for (;;) {
  token = await ask('Вставьте токен (на экране его не будет видно) и нажмите Enter: ', true);
  try { me = await tg('getMe'); break; } catch (e) { console.log('Токен не подошёл: ' + e.message.replaceAll(token, '***')); }
}
console.log('Бот: @' + me.username);

step('3/5. Кто хозяин');
await tg('deleteWebhook', {});
console.log(`Откройте https://t.me/${me.username} и нажмите «Старт»`);
let admin = 0, off = 0;
while (!admin) {
  for (const u of await tg('getUpdates', { offset: off, timeout: 20, allowed_updates: ['message'] })) {
    off = u.update_id + 1; const f = u.message && u.message.from; if (!f || admin) continue;
    const a = await ask(`Это вы: ${f.first_name}${f.username ? ' @' + f.username : ''}, ID ${f.id}? (да/нет) `);
    if (/^(д|y)/i.test(a)) admin = f.id;
  }
}

step('4/5. База и загрузка студии');
must(spawnSync(process.execPath, ['build.mjs'], { stdio: 'inherit' }), 'собрать студию');
const cfg = JSON.parse(readFileSync('wrangler.json', 'utf8')), db = cfg.d1_databases[0];
const find = () => { const r = must(wr(['d1', 'list', '--json'], { stdio: 'pipe' }), 'прочитать список баз'); return JSON.parse(r.stdout.slice(r.stdout.indexOf('['))).find(x => x.name === db.database_name); };
let row = find();
if (!row) { must(wr(['d1', 'create', db.database_name], { stdio: 'pipe' }), 'создать базу'); row = find(); }
db.database_id = row.uuid; writeFileSync('wrangler.json', JSON.stringify(cfg, null, 2) + '\n');
must(wr(['d1', 'execute', db.database_name, '--remote', '--yes', '--file', 'schema.sql'], { stdio: 'pipe' }), 'подготовить базу');
const log = join(tmpdir(), 'cove-deploy-' + randomBytes(6).toString('hex') + '.json');
must(wr(['deploy'], { env: { ...process.env, WRANGLER_OUTPUT_FILE_PATH: log } }), 'загрузить бота в Cloudflare');
let url = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.type === 'deploy').flatMap(x => x.targets || []).find(t => /^https:/.test(t)) : '';
rmSync(log, { force: true });
if (!url) url = await ask('Вставьте адрес https://….workers.dev из текста выше: ');
url = url.replace(/\/+$/, '');
const hook = randomBytes(24).toString('hex');
must(wr(['secret', 'bulk'], { stdio: ['pipe', 'pipe', 'pipe'], input: JSON.stringify({ BOT_TOKEN: token, HOOK_SECRET: hook, SIGN_KEY: randomBytes(32).toString('hex'), ADMIN_ID: String(admin) }) }), 'сохранить секреты');

step('5/5. Настройка бота');
await tg('setWebhook', { url: url + '/tg', secret_token: hook, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'], drop_pending_updates: true });
const cmds = [['start', 'Главная'], ['buy', 'Купить или продлить доступ'], ['web', 'Открыть в браузере'], ['id', 'Мой ID'], ['terms', 'Условия'], ['paysupport', 'Помощь с оплатой']].map(([command, description]) => ({ command, description }));
await tg('setMyCommands', { commands: cmds });
await tg('setMyCommands', { commands: [...cmds, { command: 'admin', description: 'Панель хозяина' }], scope: { type: 'chat', chat_id: admin } });
await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Студия', web_app: { url: url + '/' } } });
await tg('setMyShortDescription', { short_description: 'Студия чат-видео для TikTok: сценарии, номера стран, экспорт 1080p' });
console.log(`\nГотово. Откройте https://t.me/${me.username} и нажмите /start, затем /admin`);
process.exit(0);
