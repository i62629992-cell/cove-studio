// Запуск бота на обычном Node-хостинге (FPS.MS и похожие): тот же worker.js, база в файле, команды — опросом Telegram
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), E = process.env, data = E.DATA_DIR || join(here, 'data');
mkdirSync(data, { recursive: true });
const conf = existsSync(join(here, 'config.json')) ? JSON.parse(readFileSync(join(here, 'config.json'), 'utf8')) : {};
const token = E.BOT_TOKEN || conf.token; if (!token) { console.error('Нет токена: впишите его в config.json'); process.exit(1); }

/* ---------- база: SQLite из Node 22+, на старом Node — пакет better-sqlite3 ---------- */
let sql;
try { const { DatabaseSync } = await import('node:sqlite'); sql = new DatabaseSync(join(data, 'bot.db')); }
catch (e) {
  try { sql = new (await import('better-sqlite3')).default(join(data, 'bot.db')); }
  catch (e2) { console.error('Нужен Node.js 22 или новее. Сейчас ' + process.version + '. Поменяйте версию на вкладке Startup.'); process.exit(1); }
}
sql.exec('PRAGMA journal_mode = DELETE'); sql.exec(readFileSync(join(here, 'schema.sql'), 'utf8'));
// тот же вид, что у базы Cloudflare: ?1, ?2 раскрываем в обычные ?
function stmt(q, args = []) {
  const run = () => { const v = []; let n = 0; const s = q.replace(/\?(\d*)/g, (m, d) => { v.push(d ? args[+d - 1] : args[n++]); return '?'; }); return [sql.prepare(s), v]; };
  return {
    bind: (...a) => stmt(q, a),
    first: async () => { const [s, v] = run(); return s.get(...v) || null; },
    all: async () => { const [s, v] = run(); return { results: s.all(...v) }; },
    exec() { const [s, v] = run(); return { meta: { changes: Number(s.run(...v).changes) } }; },
    async run() { return this.exec(); }
  };
}
const DB = { prepare: q => stmt(q), async batch(list) { sql.exec('BEGIN IMMEDIATE'); try { const r = list.map(s => s.exec()); sql.exec('COMMIT'); return r; } catch (e) { sql.exec('ROLLBACK'); throw e; } } };

/* ---------- настройки, которые бот помнит сам ---------- */
const kf = join(data, 'state.json'), st = existsSync(kf) ? JSON.parse(readFileSync(kf, 'utf8')) : { sign: randomBytes(32).toString('hex'), admin: 0, url: '' };
const keep = () => writeFileSync(kf, JSON.stringify(st), { mode: 0o600 }); keep();
const HOOK = E.HOOK_SECRET || randomBytes(24).toString('hex'), probe = randomBytes(12).toString('hex');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg' };
const files = new Map();
const ASSETS = { async fetch(u) {
  const f = new URL(u).pathname.slice(1); if (!/^[\w.-]+$/.test(f)) return new Response('', { status: 404 });
  if (!files.has(f)) { try { files.set(f, await readFile(join(here, 'site', f))); } catch (e) { return new Response('', { status: 404 }); } }
  return new Response(files.get(f), { headers: { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' } });
} };
const env = { DB, ASSETS, BOT_TOKEN: token, HOOK_SECRET: HOOK, SIGN_KEY: E.SIGN_KEY || st.sign, TG_API: E.TG_API, get ADMIN_ID() { return E.ADMIN_ID || String(st.admin || 0); } };
globalThis.FixedLengthStream ||= class extends TransformStream { constructor() { super(); } }; // длину задаёт заголовок content-length
const worker = (await import('./worker.js')).default, base = () => E.PUBLIC_URL || st.url;

/* ---------- сайт ---------- */
const port = +(E.SERVER_PORT || E.PORT || 3000);
createServer(async (q, s) => {
  try {
    if (q.url === '/health') { s.end(probe); return; }
    const has = !['GET', 'HEAD'].includes(q.method), h = new Headers(); for (const [k, v] of Object.entries(q.headers)) if (typeof v === 'string') h.set(k, v);
    const origin = base() || 'http://localhost', path = q.url.startsWith('/') ? q.url : '/';
    if (E.TEST && path.startsWith('/__scheduled')) { await worker.scheduled({}, env); s.end('ok'); return; }
    const r = await worker.fetch(new Request(origin + path, { method: q.method, headers: h, ...(has ? { body: Readable.toWeb(q), duplex: 'half' } : {}) }), env);
    s.writeHead(r.status, Object.fromEntries(r.headers));
    if (r.body) Readable.fromWeb(r.body).on('error', () => s.destroy()).pipe(s); else s.end();
  } catch (e) { console.error('http', e.message); if (!s.headersSent) s.writeHead(500); s.end(); }
}).listen(port, '0.0.0.0', () => console.log('Сайт слушает порт ' + port));

/* ---------- Telegram ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms)), clean = e => String(e && e.message || e).replaceAll(token, '***');
async function tg(m, p) {
  const r = await (await fetch(`${E.TG_API || 'https://api.telegram.org'}/bot${token}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p || {}), signal: AbortSignal.timeout(60000) })).json();
  if (!r.ok) throw new Error(m + ': ' + r.description); return r.result;
}
const CMDS = [['start', 'Главная'], ['buy', 'Купить или продлить доступ'], ['web', 'Открыть в браузере'], ['id', 'Мой ID'], ['terms', 'Условия'], ['paysupport', 'Помощь с оплатой']].map(([command, description]) => ({ command, description }));
async function publish() {
  await tg('setMyCommands', { commands: CMDS });
  await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Студия', web_app: { url: base() + '/' } } });
}
// команды первого запуска: /owner код — кто хозяин, /url адрес — где открыт сайт
async function own(m) {
  const id = m.from.id, [c, a] = (m.text || '').trim().split(/\s+/), say = text => tg('sendMessage', { chat_id: id, text }), boss = id === +env.ADMIN_ID;
  if (c === '/owner' && !+env.ADMIN_ID) {
    st.tries = (st.tries || 0) + 1; keep(); if (st.tries > 20 || !conf.code || a !== String(conf.code)) return true;
    st.admin = id; keep(); await say('Вы хозяин бота.\n\nТеперь пришлите адрес сайта из панели хостинга (Public URL), например:\n/url https://swift-heron.hostedbyfps.com'); return true;
  }
  if (boss && c === '/url') {
    let u = ''; try { const x = new URL(/^https?:/.test(a) ? a : 'https://' + a); if (x.protocol === 'https:') u = x.origin; } catch (e) { }
    if (!u) { await say('Пришлите адрес с https, например:\n/url https://swift-heron.hostedbyfps.com'); return true; }
    let ok = false; try { ok = (await (await fetch(u + '/health', { signal: AbortSignal.timeout(15000) })).text()) === probe; } catch (e) { }
    if (!ok) { await say('По этому адресу бот не отвечает. Проверьте, что скопировали Public URL своего сервера целиком.'); return true; }
    st.url = u; keep(); await publish(); await say('Готово, студия открыта: ' + u + '\n\nНажмите /start, чтобы увидеть бота как покупатель. Панель хозяина: /admin. Себе доступ: /give ' + id + ' 365'); return true;
  }
  if (boss && c === '/backup') { const f = new FormData(); f.set('chat_id', String(id)); f.set('caption', 'Копия базы: люди и оплаты'); f.set('document', new Blob([readFileSync(join(data, 'bot.db'))]), 'bot.db'); await fetch(`${E.TG_API || 'https://api.telegram.org'}/bot${token}/sendDocument`, { method: 'POST', body: f }); return true; }
  if (!base()) { await say(boss ? 'Сначала пришлите адрес сайта: /url https://…' : 'Студия скоро откроется, загляните чуть позже.'); return true; }
  return false;
}
async function handle(up) {
  if (up.message && up.message.from && up.message.chat.type === 'private' && !up.message.successful_payment && await own(up.message)) return true;
  const r = await worker.fetch(new Request((base() || 'http://localhost') + '/tg', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': HOOK }, body: JSON.stringify(up) }), env);
  return r.status !== 500; // 500 — оплата не записалась, повторяем
}
async function poll() {
  let off = 0, me = null;
  for (;;) {
    try {
      if (!me) { me = await tg('getMe'); await tg('deleteWebhook'); if (base()) await publish(); console.log('Бот @' + me.username + ' работает' + (base() ? '. Студия: ' + base() : '. Ждёт команды /owner и /url')); }
      const list = await tg('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'] });
      for (const u of list) { let ok = false; for (let i = 0; i < 5 && !ok; i++) { try { ok = await handle(u); } catch (e) { console.error('update', clean(e)); ok = !(u.message && u.message.successful_payment); } if (!ok) await wait(1500); } if (!ok) throw new Error('оплата не записалась, повторим'); off = u.update_id + 1; }
    } catch (e) { console.error('telegram', clean(e)); await wait(4000); }
  }
}
if (!E.NO_POLL) poll();
setInterval(() => worker.scheduled({}, env).catch(e => console.error('cron', clean(e))), 3600e3);
