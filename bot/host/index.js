// Запуск бота на обычном Node-хостинге (FPS.MS и похожие): тот же worker.js, база в файле, команды — опросом Telegram
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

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
sql.exec('PRAGMA busy_timeout = 3000'); sql.exec('PRAGMA secure_delete = ON'); sql.exec('PRAGMA journal_mode = DELETE'); sql.exec(readFileSync(join(here, 'schema.sql'), 'utf8'));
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
const TYPES = { html: 'text/html; charset=utf-8', json: 'application/json', mp4: 'video/mp4', webp: 'image/webp', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg' };
const files = new Map();
const ASSETS = { async fetch(u) {
  const f = new URL(u).pathname.slice(1), gift = f.startsWith('gifts/'); if (!/^(gifts\/)?\w[\w.-]*$/.test(f)) return new Response('', { status: 404 });
  let b = files.get(f); if (!b) { try { b = await readFile(join(here, 'site', f)); } catch (e) { return new Response('', { status: 404 }); } if (!gift) files.set(f, b); } // подарков много: в памяти их не держим
  return new Response(b, { headers: { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' } });
} };
/* ---------- склад: подарки и всё, что бот скачал сам, лежит файлами в data ---------- */
const spot = k => { if (!/^\w[\w-]*(\/\w[\w.-]*)*$/.test(k)) throw new Error('нет такого места: ' + k); return join(data, k); }, gone = none => e => { if (e.code === 'ENOENT') return none; throw e; };
const STORE = {
  get: async k => readFile(spot(k)).then(b => new Uint8Array(b), gone(null)),
  async put(k, b) { const f = spot(k), t = `${f}.${randomBytes(4).toString('hex')}.tmp`; await mkdir(dirname(f), { recursive: true }); try { await writeFile(t, b); await rename(t, f); } catch (e) { await rm(t, { force: true }); throw e; } }, // сначала рядом, потом на место: оборванной записи не бывает
  del: k => rm(spot(k), { force: true }),
  async list(dir) { const d = dir.replace(/\/$/, ''), a = []; for (const n of await readdir(spot(d)).catch(gone([]))) { const x = await stat(join(spot(d), n)).catch(gone(null)); if (x && x.isFile() && !n.endsWith('.tmp')) a.push({ key: d + '/' + n, at: x.mtimeMs / 1000, size: x.size }); } return a; }
};
const env = { DB, ASSETS, STORE, LOG: [], NFT_API: E.NFT_API, BOT_TOKEN: token, HOOK_SECRET: HOOK, SIGN_KEY: E.SIGN_KEY || st.sign, TG_API: E.TG_API, CB_API: E.CB_API, XR_API: E.XR_API, get CRYPTOBOT() { return E.CRYPTOBOT || st.cb; }, get XROCKET() { return E.XROCKET || st.xr; }, get PUBLIC_URL() { return base(); }, get ADMIN_ID() { return E.ADMIN_ID || String(st.admin || 0); } };
globalThis.FixedLengthStream ||= class extends TransformStream { constructor() { super(); } }; // длину задаёт заголовок content-length
const { default: worker, settle, deliver, PAY } = await import('./worker.js'), { oops, tell, span, clock, short, dayOf } = await import('./base.js'), { news } = await import('./gifts.js'), { ABOUT } = await import('./menu.js'), base = () => E.PUBLIC_URL || st.url;

/* ---------- сайт ---------- */
const zip = promisify(gzip), hits = new Map(); let busy = 0;
// адрес посетителя за прокси хостинга; без такого заголовка все выглядят одним человеком, поэтому личный лимит тогда не применяем
const ipOf = q => { const h = q.headers['cf-connecting-ip'] || q.headers['x-real-ip'] || (q.headers['x-forwarded-for'] || '').split(',').pop().trim(); return h || ''; };
function tooMany(key, max) { // не больше max запросов в минуту
  const m = Math.floor(Date.now() / 60000), h = hits.get(key); if (hits.size > 5000) hits.clear();
  if (!h || h.m !== m) { hits.set(key, { m, n: 1 }); return false; } return ++h.n > max;
}
const BIG = 50 * 1024 * 1024;
const port = +(E.SERVER_PORT || E.PORT || 3000);
const web = createServer(async (q, s) => {
  try {
    if (q.url === '/health') { s.end(probe); return; }
    const ip = ipOf(q), api = q.url.startsWith('/api/'), send = q.url.startsWith('/studio/send'), gift = q.url.startsWith('/studio/gifts/'), len = +q.headers['content-length'] || 0;
    // витрина открывает десятки картинок разом, а за одним адресом мобильного оператора сидит много людей: у подарков свой счёт
    if (gift ? tooMany('gifts', 20000) || (ip && tooMany('g' + ip, 1500)) : tooMany('all', 3000) || (api && tooMany('api', 600)) || (ip && (tooMany(ip, 180) || (api && tooMany('a' + ip, 30))))) { s.writeHead(429, { 'content-type': 'application/json; charset=utf-8', 'retry-after': '60', connection: 'close' }); s.end('{"error":"Слишком много запросов, подождите минуту"}'); return; }
    if (len > (send ? BIG : 16384) || (!send && q.headers['transfer-encoding'])) { s.writeHead(413, { connection: 'close' }); s.end(); return; }
    if (send) { if (busy >= 6) { s.writeHead(503, { 'content-type': 'application/json; charset=utf-8', connection: 'close' }); s.end('{"error":"Сейчас много отправок, попробуйте через минуту"}'); return; } busy++; s.on('close', () => busy--); }
    const has = !['GET', 'HEAD'].includes(q.method), h = new Headers(); for (const [k, v] of Object.entries(q.headers)) if (typeof v === 'string') h.set(k, v);
    const origin = base() || 'http://localhost', path = q.url.startsWith('/') ? q.url : '/';
    if (E.TEST && path.startsWith('/__')) { if (path.startsWith('/__scheduled')) await worker.scheduled({}, env); if (path === '/__gifts') await gifts(true); if (path === '/__deliver') mail(); if (path === '/__log') { s.end(JSON.stringify(env.LOG)); return; } s.end('ok'); return; } // только в проверках
    if (has) { let n = -1, still = 0; const at = Date.now(), tm = setInterval(() => { if (q.complete || q.destroyed) return clearInterval(tm); const b = q.socket.bytesRead; still = b === n ? still + 5 : 0; n = b; if (still >= 60 || (!send && Date.now() - at > 30000)) { clearInterval(tm); q.destroy(); } }, 5000); tm.unref(); } // видео может идти долго, но не стоять на месте
    const r = await worker.fetch(new Request(origin + path, { method: q.method, headers: h, ...(has ? { body: Readable.toWeb(q), duplex: 'half' } : {}) }), env);
    const out = Object.fromEntries(r.headers); // cookie тут один, поэтому обычного объекта хватает
    if (r.body && r.status === 200 && !out['content-encoding'] && /text\/|javascript|json/.test(out['content-type'] || '') && /gzip/.test(q.headers['accept-encoding'] || '')) { const b = await zip(Buffer.from(await r.arrayBuffer())); s.writeHead(200, { ...out, 'content-encoding': 'gzip', 'content-length': b.length, vary: 'accept-encoding' }); s.end(b); return; }
    s.writeHead(r.status, out);
    if (r.body) Readable.fromWeb(r.body).on('error', () => s.destroy()).pipe(s); else s.end();
  } catch (e) { oops(env, 'сайт', e); if (!s.headersSent) s.writeHead(500); s.end(); }
});
web.headersTimeout = 15000; web.requestTimeout = 900000; web.keepAliveTimeout = 10000; web.maxConnections = 500;
web.listen(port, '0.0.0.0', () => console.log('Сайт слушает порт ' + port));

/* ---------- Telegram ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function tg(m, p) {
  const r = await (await fetch(`${E.TG_API || 'https://api.telegram.org'}/bot${token}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p || {}), signal: AbortSignal.timeout(60000) })).json();
  if (!r.ok) throw new Error(m + ': ' + r.description); return r.result;
}
async function publish() {
  await tg('setMyCommands', { commands: ABOUT.cmds });
  if (+env.ADMIN_ID) await tg('setMyCommands', { commands: [ABOUT.boss, ...ABOUT.cmds], scope: { type: 'chat', chat_id: +env.ADMIN_ID } }).catch(() => { });
  await tg('setMyDescription', { description: ABOUT.text }).catch(() => { }); await tg('setMyShortDescription', { short_description: ABOUT.short }).catch(() => { });
  await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'Студия', web_app: { url: base() + '/' } } });
}
// копия базы без присланных людьми переписок: мы обещаем, что их никто не видит
function copyDb() {
  const f = join(data, `copy-${randomBytes(4).toString('hex')}.db`), S = sql.constructor; try { sql.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`); const c = new S(f); try { c.exec('DROP TABLE IF EXISTS drafts; VACUUM'); } finally { c.close(); } return readFileSync(f); } finally { try { unlinkSync(f); } catch (e) { } }
}
env.backup = async () => { // копию базы хозяин просит командой /backup или кнопкой в пульте
  const f = new FormData(); f.set('chat_id', String(env.ADMIN_ID)); f.set('caption', 'Копия базы: люди и оплаты'); f.set('document', new Blob([copyDb()]), 'bot.db');
  const r = await (await fetch(`${E.TG_API || 'https://api.telegram.org'}/bot${token}/sendDocument`, { method: 'POST', body: f, signal: AbortSignal.timeout(60000) })).json(); if (!r.ok) throw new Error('sendDocument: ' + r.description);
};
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
    st.url = u; keep(); await publish(); await say('Готово, студия открыта: ' + u + '\n\nНажмите /start, чтобы увидеть бота как покупатель. Панель хозяина: /admin'); return true;
  }
  if (boss && (c === '/cryptobot' || c === '/xrocket')) {
    const k = c === '/cryptobot' ? 'cb' : 'xr', old = st[k];
    await tg('deleteMessage', { chat_id: id, message_id: m.message_id }).catch(() => { }); // ключ в переписке не оставляем
    if (!a) { await say(old ? 'Ключ уже подключён. Чтобы заменить, пришлите: ' + c + ' НОВЫЙ_КЛЮЧ\nОтключить: ' + c + ' off' : 'Пришлите ключ так: ' + c + ' КЛЮЧ'); return true; }
    if (a === 'off') { st[k] = ''; keep(); await say(PAY[k].name + ' отключён'); return true; }
    st[k] = a; try { const n = await PAY[k].check(env); keep(); await say('Готово, ' + PAY[k].name + ' подключён' + (n ? ': ' + n : '')); } catch (e) { st[k] = old; oops(env, 'ключ ' + PAY[k].name, String(e.message).replaceAll(a, '***')); await say(PAY[k].name + ' не принял ключ. Проверьте, что скопировали его целиком.'); }
    return true;
  }
  if (boss && c === '/backup') { try { await env.backup(); } catch (e) { oops(env, 'копия базы', e); await say('Не получилось отправить копию. Попробуйте ещё раз.'); } return true; }
  if (!base()) { await say(boss ? 'Сначала пришлите адрес сайта: /url https://…' : 'Студия скоро откроется, загляните чуть позже.'); return true; }
  return false;
}
async function handle(up) {
  const who = ((up.message || up.callback_query || {}).from || {}).id; if (who !== +env.ADMIN_ID && tooMany('u' + who, 25)) return; // спам одного человека не мешает остальным
  if (up.message && up.message.from && up.message.chat.type === 'private' && await own(up.message)) return;
  await worker.fetch(new Request((base() || 'http://localhost') + '/tg', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': HOOK }, body: JSON.stringify(up) }), env);
}
const line = new Map();
async function poll() {
  let off = 0, me = null;
  for (;;) {
    try {
      if (!me) { me = await tg('getMe'); await tg('deleteWebhook'); if (base()) await publish(); console.log('Бот @' + me.username + ' работает' + (base() ? '. Студия: ' + base() : '. Ждёт команды /owner и /url')); }
      const list = await tg('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message', 'callback_query', 'my_chat_member'] });
      // один человек — по очереди, разные — разом: пока одному качается NFT, остальные не ждут
      const L = list.map(u => { off = u.update_id + 1; const k = ((u.message || u.callback_query || {}).from || {}).id || 0, p = (line.get(k) || Promise.resolve()).then(() => handle(u)).catch(e => oops(env, 'бот', e)).finally(() => { if (line.get(k) === p) line.delete(k); }); line.set(k, p); return p; });
      if (L.length) await Promise.race([Promise.all(L), wait(1500)]);
    } catch (e) { oops(env, 'связь с Телеграмом', e); await wait(4000); }
  }
}
if (!E.NO_POLL) poll();
setInterval(() => worker.scheduled({}, env).catch(e => oops(env, 'раз в час', e)), 3600e3);

/* ---------- пульс: раз в полминуты метка времени на диск. Разрыв больше трёх минут — бот не работал, хозяин об этом узнает ---------- */
const pf = join(data, 'pulse'); let beat = 0; try { beat = +readFileSync(pf, 'utf8') || 0; } catch (e) { }
async function pulse() {
  const t = Math.floor(Date.now() / 1000), was = beat; beat = t;
  try { writeFileSync(pf, String(t)); } catch (e) { oops(env, 'пульс', e); }
  if (!was || t - was <= 180) return; // короткий перезапуск — не простой
  await DB.prepare('INSERT INTO outages (at, till) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(was, t).run();
  const day = dayOf(was) === dayOf(t) ? () => '' : s => short(s) + ' '; await tell(env, `Бот не работал ${span(t - was)}: с ${day(was)}${clock(was)} до ${day(t)}${clock(t)}.`);
}
const tick = () => pulse().catch(e => oops(env, 'пульс', e)); tick(); setInterval(tick, 30000);

// рассылка из пульта: отправляем в фоне, после перезапуска продолжаем сами
const mail = () => { if (base()) deliver(env, base()).catch(e => oops(env, 'рассылка', e)); };
if (!E.NO_POLL) setInterval(mail, 5000);

// неоплаченные счета: свежие проверяем часто, старые реже
let round = 0, checking = false;
if (!E.NO_POLL) setInterval(async () => { if (checking || !base()) return; checking = true; try { await settle(env, base(), round++ % 6 ? 900 : 7200); } catch (e) { oops(env, 'оплата', e); } checking = false; }, 10000);

// новые подарки в Телеграме: при запуске и раз в 6 часов
const gifts = force => news(env, force).catch(e => oops(env, 'подарки', e));
if (!E.NO_POLL) { setTimeout(gifts, 5000, true); setInterval(gifts, 600e3, false); }
