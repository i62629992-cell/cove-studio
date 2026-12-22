// Бот + вход в студию. Секреты: BOT_TOKEN, HOOK_SECRET, SIGN_KEY, ADMIN_ID, ключи оплаты CRYPTOBOT и XROCKET
const DAY = 86400, MAX = 49 * 1024 * 1024, DEF = { cents: 50, days: 7 }, LOGINS = 20, MARK = 'cv0000000000000000';
const OPEN = new Set(['index.html', 's.js', 'studio.css', 'covesms.jpg', 'flags.png']);
const enc = new TextEncoder(), now = () => Math.floor(Date.now() / 1000);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/* ---------- подписи ---------- */
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
function same(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const rnd = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const mark = async (env, uid) => 'cv' + hex(await hmac(env.SIGN_KEY, 'mark:' + uid)).slice(0, 16); // метка покупателя внутри кода студии
const keyOf = async (env, v) => hex(await hmac(env.SIGN_KEY, 'key:' + v));
const cookie = req => (/(?:^|;\s*)cs=([0-9a-f]{48})(?:;|$)/.exec(req.headers.get('cookie') || '') || [])[1];

// с чего человек зашёл: модель есть у Android, iPhone сообщает только версию iOS
function device(ua) {
  ua = ua || ''; let m;
  if (/iPhone/.test(ua)) return 'iPhone' + ((m = /OS (\d+)[_.](\d+)/.exec(ua)) ? `, iOS ${m[1]}.${m[2]}` : '');
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) { m = /Telegram-Android\/\S+ \(([^;)]+)/.exec(ua) || /Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build|\)|;)/i.exec(ua); return m && m[1] !== 'K' && m[1] !== 'wv' ? 'Android, ' + m[1].trim().slice(0, 40) : 'Android'; }
  return /Windows/.test(ua) ? 'Компьютер, Windows' : /Macintosh/.test(ua) ? 'Компьютер, Mac' : /Linux/.test(ua) ? 'Компьютер, Linux' : 'Другое';
}

/* ---------- вход: ключ лежит в cookie устройства, в адресе его нет; у человека открыт один вход ---------- */
async function whoIs(env, req) {
  const c = cookie(req); if (!c) return null;
  const s = await env.DB.prepare('SELECT s.uid, u.until FROM sessions s JOIN users u ON u.id = s.uid WHERE s.id = ?1 AND s.live = 1 AND s.at > ?2').bind(await keyOf(env, c), now() - DAY).first();
  return s && (s.until > now() || (await plan(env)).free) ? s.uid : null;
}
async function openSession(env, req, uid) {
  if (await whoIs(env, req) === uid) return json({ url: '/studio/' });
  const t = now(), v = rnd(), n = (await env.DB.prepare('SELECT COUNT(*) n FROM sessions WHERE uid = ? AND at > ?').bind(uid, t - DAY).first()).n;
  if (n >= LOGINS) return json({ error: 'Слишком много входов за сутки. Доступ рассчитан на одного человека. Попробуйте завтра или напишите в боте /paysupport' }, 429);
  await env.DB.batch([env.DB.prepare('UPDATE sessions SET live = 0 WHERE uid = ?').bind(uid), env.DB.prepare('INSERT INTO sessions (id, uid, at, seen, dev) VALUES (?1, ?2, ?3, ?3, ?4)').bind(await keyOf(env, v), uid, t, device(req.headers.get('user-agent')))]);
  if (n + 1 === 10 && +env.ADMIN_ID) await say(env, +env.ADMIN_ID, `⚠️ У ${uid} уже 10 входов за сутки: возможно, доступом делятся.\nЗакрыть доступ: /take ${uid}`).catch(() => { });
  const r = json({ url: '/studio/' }); r.headers.append('set-cookie', `cs=${v}; Path=/; Max-Age=${DAY}; HttpOnly; Secure; SameSite=None; Partitioned`); return r;
}
// проверка, что данные мини-приложения подписал Telegram
async function readInit(env, raw) {
  const q = new URLSearchParams(raw), h = q.get('hash'); if (!h) return null;
  q.delete('hash');
  const str = [...q].map(([k, v]) => k + '=' + v).sort().join('\n');
  if (!same(h, hex(await hmac(await hmac('WebAppData', env.BOT_TOKEN), str)))) return null;
  if (now() - +q.get('auth_date') > 3 * 3600) return null;
  try { return JSON.parse(q.get('user')); } catch (e) { return null; }
}

/* ---------- Telegram и база ---------- */
const apiBase = env => (env.TG_API || 'https://api.telegram.org') + '/bot' + env.BOT_TOKEN + '/';
async function tg(env, method, params) {
  const r = await fetch(apiBase(env) + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params || {}) });
  const j = await r.json(); if (!j.ok) throw new Error(method + ': ' + j.description); return j.result;
}
const say = (env, chat_id, text, kb) => tg(env, 'sendMessage', { chat_id, text, link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) });
const getUser = (env, id) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
const addUser = (env, id, name) => env.DB.prepare('INSERT INTO users (id, name, created) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET name = COALESCE(?2, name)').bind(id, name || null, now());
async function plan(env) {
  const { results } = await env.DB.prepare('SELECT k, v FROM settings').all(), s = Object.fromEntries(results.map(r => [r.k, +r.v]));
  return { cents: s.cents || DEF.cents, days: s.days || DEF.days, free: s.free !== 0 };
}
const usd = c => '$' + (c / 100).toFixed(2).replace(/\.00$/, '');
const date = s => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (МСК)';
const nameOf = u => (u.username ? '@' + u.username : [u.first_name, u.last_name].filter(Boolean).join(' ')).slice(0, 80);

async function home(env, origin, id) {
  const u = await getUser(env, id), p = await plan(env);
  const open = [{ text: '🎬 Открыть студию', web_app: { url: origin + '/' } }];
  if (p.free) return say(env, id, 'Студия чат-видео для TikTok. Сейчас бесплатно.\n\n• готовые сценарии и редактор переписки\n• номера стран с флагами, 7 дизайнов\n• темы, музыка и звуки\n• экспорт в 1080p без водяных знаков\n\nГотовое видео придёт сюда файлом.', [open]);
  if (u && u.until > now()) return say(env, id, `Доступ активен до ${date(u.until)}.\n\nГотовое видео студия пришлёт сюда файлом.`, [open, [{ text: `Продлить на ${p.days} дн. · ${usd(p.cents)}`, callback_data: 'buy' }]]);
  return say(env, id, `Студия чат-видео для TikTok.\n\n• готовые сценарии и редактор переписки\n• номера стран с флагами, 7 дизайнов\n• темы, музыка и звуки\n• экспорт в 1080p без водяных знаков\n\nДоступ на ${p.days} дн. — ${usd(p.cents)}. Оплата криптовалютой через @CryptoBot или @xRocket. Списывается один раз, сам не продлевается.`, [
    [{ text: `Купить доступ · ${usd(p.cents)}`, callback_data: 'buy' }]]);
}
const TERMS = 'Условия\n\n1. Студия работает внутри Telegram. Пока она бесплатная, платить не нужно; когда станет платной, вы покупаете доступ на указанный срок. Оплата разовая, криптовалютой через CryptoBot или xRocket.\n2. Ролики постановочные. Нельзя выдавать их за настоящую переписку, чтобы обмануть людей, продавать несуществующее или выдавать себя за других.\n3. Доступ личный: одновременно открыт на одном устройстве. Передавать и перепродавать его, копировать код студии нельзя: доступ закроем без возврата.\n4. Если студия не работает, напишите /paysupport и опишите проблему: починим или вернём деньги.\n5. Проекты хранятся на вашем устройстве. Бот хранит ваш ID, имя, срок доступа, список оплат, а за последние двое суток — время входа и тип устройства.';

/* ---------- оплата: счёт в CryptoBot или xRocket, бот сам спрашивает, оплачен ли он ---------- */
async function call(url, headers, body) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => null); if (!r.ok || !j || j.ok === false) throw new Error(new URL(url).pathname + ' ' + r.status + ' ' + JSON.stringify(j && (j.error || j.title || j.detail || j.message) || '').slice(0, 200)); return j;
}
export const PAY = {
  cb: {
    name: 'CryptoBot', key: env => env.CRYPTOBOT, hosts: /^https:\/\/(t\.me|app\.send\.tg|app\.cr\.bot)\//,
    req: (env, m, b) => call((env.CB_API || 'https://pay.crypt.bot') + '/api/' + m, { 'Crypto-Pay-API-Token': env.CRYPTOBOT }, b),
    check: async env => (await PAY.cb.req(env, 'getMe')).result.name,
    async create(env, o, text, back) {
      const i = (await PAY.cb.req(env, 'createInvoice', { currency_type: 'fiat', fiat: 'USD', amount: (o.cents / 100).toFixed(2), description: text, payload: o.id, expires_in: 3600, allow_comments: false, ...(back ? { paid_btn_name: 'openBot', paid_btn_url: back } : {}) })).result;
      return { ext: String(i.invoice_id), url: i.bot_invoice_url || i.pay_url };
    },
    async paid(env, list) {
      const r = (await PAY.cb.req(env, 'getInvoices?count=1000&invoice_ids=' + list.map(o => o.ext).join(','))).result, a = r.items || r;
      return list.filter(o => a.some(i => String(i.invoice_id) === o.ext && i.status === 'paid' && i.payload === o.id));
    }
  },
  xr: {
    name: 'xRocket', key: env => env.XROCKET, hosts: /^https:\/\/t\.me\//,
    req: (env, m, b) => call((env.XR_API || 'https://pay.api.xrocket.exchange') + '/api/v1/' + m, { authorization: 'Bearer ' + env.XROCKET }, b),
    check: async env => (await PAY.xr.req(env, 'app-info')).name,
    async create(env, o, text, back) {
      const i = await PAY.xr.req(env, 'invoices', { priceCurrency: 'USDT', priceAmount: (o.cents / 100).toFixed(2), numPayments: 1, clientInvoiceId: o.id, description: text, expiresIn: 3600e3, ...(back ? { url: { successUrl: back } } : {}) });
      return { ext: String(i.id), url: i.links.telegramBotLink || i.links.telegramMiniAppLink };
    },
    async paid(env, list) {
      const ok = [];
      for (const o of list) { try { const i = await PAY.xr.req(env, 'invoice?invoiceId=' + encodeURIComponent(o.ext)); if (i.status === 'paid' && i.clientInvoiceId === o.id) ok.push(o); } catch (e) { console.error('xrocket', e.message); } }
      return ok;
    }
  }
};
const ways = env => Object.keys(PAY).filter(k => PAY[k].key(env)).map(id => ({ id, name: PAY[id].name }));
let botName = '';
async function order(env, uid, prov) {
  const P = PAY[prov], p = await plan(env), t = now(); if (!P || !P.key(env)) throw new Error('способ оплаты выключен');
  const old = await env.DB.prepare('SELECT * FROM orders WHERE uid = ? AND prov = ? AND done = 0 AND at > ? AND cents = ? AND days = ? ORDER BY at DESC LIMIT 1').bind(uid, prov, t - 2400, p.cents, p.days).first();
  if (old) return old; // открытый счёт не плодим
  botName ||= (await tg(env, 'getMe')).username;
  const o = { id: 'o' + rnd().slice(0, 24), uid, prov, cents: p.cents, days: p.days, at: t }, x = await P.create(env, o, `Доступ к студии на ${p.days} дн.`, 'https://t.me/' + botName);
  if (!P.hosts.test(x.url || '')) throw new Error('странная ссылка на оплату');
  await env.DB.prepare('INSERT INTO orders (id, uid, prov, ext, url, cents, days, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(o.id, uid, prov, x.ext, x.url, o.cents, o.days, t).run();
  return { ...o, ...x };
}
async function grant(env, origin, o) {
  // одна транзакция: сколько бы раз ни пришла оплата, срок прибавится один раз
  const t = now(), r = await env.DB.batch([
    env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE id = ?3 AND EXISTS (SELECT 1 FROM orders WHERE id = ?4 AND done = 0)').bind(t, o.days * DAY, o.uid, o.id),
    env.DB.prepare('UPDATE orders SET done = 1, paid = ?1 WHERE id = ?2 AND done = 0').bind(t, o.id)]);
  if (!r[1].meta.changes) return;
  const u = await getUser(env, o.uid);
  await say(env, o.uid, `Оплата получена. Доступ открыт до ${date(u.until)}.`, [[{ text: '🎬 Открыть студию', web_app: { url: origin + '/' } }]]).catch(() => { });
  if (+env.ADMIN_ID && +env.ADMIN_ID !== o.uid) await say(env, +env.ADMIN_ID, `💫 Оплата: ${usd(o.cents)} через ${PAY[o.prov].name} от ${u.name || ''} (${o.uid})`).catch(() => { });
}
// проверяет неоплаченные счета не старше age секунд
export async function settle(env, origin, age, uid = 0) {
  const { results } = await env.DB.prepare('SELECT * FROM orders WHERE done = 0 AND at > ?1 AND (?2 = 0 OR uid = ?2) ORDER BY at DESC LIMIT 100').bind(now() - age, uid).all(); let n = 0;
  for (const k of Object.keys(PAY)) {
    const list = results.filter(o => o.prov === k); if (!list.length || !PAY[k].key(env)) continue;
    try { for (const o of await PAY[k].paid(env, list)) { await grant(env, origin, o); n++; } } catch (e) { console.error('pay', k, e.message); }
  }
  return n;
}
async function buy(env, id) {
  const w = ways(env), p = await plan(env);
  if (p.free) return say(env, id, 'Сейчас студия бесплатная, платить не нужно. Нажмите /start');
  if (!w.length) return say(env, id, id === +env.ADMIN_ID ? 'Оплата ещё не подключена. Пришлите ключи:\n/cryptobot КЛЮЧ\n/xrocket КЛЮЧ' : 'Оплата временно недоступна, загляните чуть позже.');
  return say(env, id, `Доступ на ${p.days} дн. — ${usd(p.cents)}. Как оплатить?`, w.map(x => [{ text: x.name, callback_data: 'pay:' + x.id }]));
}

async function admin(env, id, cmd, a) {
  const num = i => (/^\d+$/.test(a[i] || '') ? +a[i] : 0);
  if (cmd === '/admin') {
    const p = await plan(env), t = now(), q = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM users WHERE until > ?1) a, (SELECT COUNT(*) FROM orders WHERE done = 1) n, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1) s, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1 AND paid > ?2) w').bind(t, t - 7 * DAY).first();
    return say(env, id, `Людей в боте: ${q.u}\nС доступом сейчас: ${q.a}\nОплат: ${q.n} на ${usd(q.s)}\nЗа 7 дней: ${usd(q.w)}\n\nРежим: ${p.free ? 'бесплатно для всех' : 'платно'}\nЦена: ${usd(p.cents)} за ${p.days} дн.\nОплата: ${ways(env).map(x => x.name).join(', ') || 'не подключена'}\n\n/paid — сделать платной\n/free — сделать бесплатной\n/price 0.5 — сменить цену в долларах\n/cryptobot КЛЮЧ — подключить CryptoBot\n/xrocket КЛЮЧ — подключить xRocket\n/days 7 — сменить срок\n/give ID дни — выдать доступ\n/take ID — забрать доступ\n/refund ID — отменить последнюю оплату\n/last — последние оплаты\n/online — кто сейчас в студии и с чего\n/who — у кого много входов\n/leak метка — чья копия студии`);
  }
  if (cmd === '/free' || cmd === '/paid') {
    if (cmd === '/paid' && !ways(env).length) return say(env, id, 'Сначала подключите оплату, иначе никто не сможет купить доступ:\n/cryptobot КЛЮЧ\n/xrocket КЛЮЧ');
    await env.DB.prepare("INSERT INTO settings (k, v) VALUES ('free', ?1) ON CONFLICT(k) DO UPDATE SET v = ?1").bind(cmd === '/free' ? '1' : '0').run();
    const p = await plan(env); return say(env, id, p.free ? 'Студия бесплатная для всех.' : `Студия платная: ${usd(p.cents)} за ${p.days} дн. Войти теперь могут только те, кто купил или кому вы выдали доступ.\n\nВернуть бесплатный режим: /free`);
  }
  if (cmd === '/price' || cmd === '/days') {
    const price = cmd === '/price', v = price ? Math.round(+(a[0] || '').replace(',', '.').replace('$', '') * 100) : num(0);
    if (!(v >= (price ? 10 : 1) && v <= (price ? 100000 : 365))) return say(env, id, price ? 'Напишите цену в долларах от 0.1 до 1000, например: /price 0.5' : 'Напишите число от 1 до 365, например: /days 7');
    await env.DB.prepare('INSERT INTO settings (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2').bind(price ? 'cents' : 'days', String(v)).run();
    const p = await plan(env); return say(env, id, `Готово: ${usd(p.cents)} за ${p.days} дн.`);
  }
  if (cmd === '/give') {
    const uid = num(0), d = num(1); if (!uid || !d || d > 3650) return say(env, id, 'Пример: /give 123456789 7\nСвой ID человек узнаёт командой /id');
    await env.DB.batch([addUser(env, uid), env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE id = ?3').bind(now(), d * DAY, uid)]);
    await say(env, uid, `Вам выдали доступ на ${d} дн. Нажмите /start`).catch(() => { });
    return say(env, id, `Доступ выдан до ${date((await getUser(env, uid)).until)}`);
  }
  if (cmd === '/take') {
    const uid = num(0); if (!uid) return say(env, id, 'Пример: /take 123456789');
    const r = await env.DB.prepare('UPDATE users SET until = 0 WHERE id = ?').bind(uid).run();
    return say(env, id, r.meta.changes ? 'Доступ закрыт' : 'Такого человека нет в боте');
  }
  if (cmd === '/refund') {
    const uid = num(0); if (!uid) return say(env, id, 'Пример: /refund 123456789');
    const o = await env.DB.prepare('SELECT * FROM orders WHERE uid = ? AND done = 1 ORDER BY paid DESC LIMIT 1').bind(uid).first();
    if (!o) return say(env, id, 'Оплат для возврата нет');
    await env.DB.batch([env.DB.prepare('UPDATE users SET until = MAX(0, until - ?1) WHERE id = ?2').bind(o.days * DAY, uid), env.DB.prepare('UPDATE orders SET done = 2 WHERE id = ?').bind(o.id)]);
    return say(env, id, `Оплата отменена, доступ сокращён на ${o.days} дн. Сами деньги (${usd(o.cents)}) переведите человеку вручную в ${PAY[o.prov].name}: бот деньги не отправляет.`);
  }
  if (cmd === '/online') {
    const t = now(), { results } = await env.DB.prepare('SELECT s.uid, s.dev, s.seen, s.live, u.name FROM sessions s LEFT JOIN users u ON u.id = s.uid WHERE s.seen > ? ORDER BY s.seen DESC').bind(t - DAY).all();
    const on = results.filter(x => x.live && x.seen > t - 130), day = new Map(); for (const x of results) if (!day.has(x.uid)) day.set(x.uid, (x.dev || 'Другое').split(',')[0]);
    const kinds = {}; for (const k of day.values()) kinds[k] = (kinds[k] || 0) + 1;
    return say(env, id, `Сейчас в студии: ${on.length}\n${on.slice(0, 30).map(x => `• ${x.name || x.uid} — ${x.dev || 'Другое'}`).join('\n')}${on.length > 30 ? `\n…и ещё ${on.length - 30}` : ''}\n\nЗа сутки: ${day.size}\n${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `• ${k}: ${n}`).join('\n')}`);
  }
  if (cmd === '/who') {
    const { results } = await env.DB.prepare('SELECT s.uid, u.name, COUNT(*) n FROM sessions s LEFT JOIN users u ON u.id = s.uid WHERE s.at > ? GROUP BY s.uid ORDER BY n DESC LIMIT 10').bind(now() - DAY).all();
    return say(env, id, 'Входы за сутки:\n' + (results.map(x => `${x.n} · ${x.name || ''} ${x.uid}`).join('\n') || 'пока нет'));
  }
  if (cmd === '/leak') {
    const { results } = await env.DB.prepare('SELECT id, name FROM users').all();
    for (const u of results) if (await mark(env, u.id) === a[0]) return say(env, id, `Это копия ${u.name || ''} (${u.id})\nЗакрыть доступ: /take ${u.id}`);
    return say(env, id, 'Метка не найдена. Она выглядит как cv и 16 знаков, искать её надо в файле s.js');
  }
  if (cmd === '/last') {
    const { results } = await env.DB.prepare('SELECT p.*, u.name FROM orders p LEFT JOIN users u ON u.id = p.uid WHERE p.done > 0 ORDER BY p.paid DESC LIMIT 15').all();
    return say(env, id, results.map(p => `${date(p.paid)} · ${usd(p.cents)} · ${PAY[p.prov].name} · ${p.name || ''} ${p.uid}${p.done === 2 ? ' · отменена' : ''}`).join('\n') || 'Оплат пока нет');
  }
  return false;
}

async function onUpdate(env, origin, up) {
  if (up.callback_query) {
    const q = up.callback_query, id = q.from.id;
    await tg(env, 'answerCallbackQuery', { callback_query_id: q.id }).catch(() => { });
    await addUser(env, id, nameOf(q.from)).run();
    if (q.data === 'buy') return buy(env, id);
    const k = /^(pay|chk):(cb|xr)$/.exec(q.data || '');
    if (k && k[1] === 'pay') {
      if ((await plan(env)).free) return buy(env, id);
      let o; try { o = await order(env, id, k[2]); } catch (e) { console.error('order', e.message); return say(env, id, 'Счёт не создался. Попробуйте ещё раз или выберите другой способ: /buy'); }
      return say(env, id, `Счёт на ${usd(o.cents)} в ${PAY[k[2]].name}, действует час. Доступ откроется сам в течение минуты после оплаты.`, [[{ text: `Оплатить ${usd(o.cents)}`, url: o.url }], [{ text: 'Я оплатил', callback_data: 'chk:' + k[2] }]]);
    }
    if (k) return await settle(env, origin, DAY, id) ? undefined : say(env, id, 'Оплату пока не видно. Если вы только что заплатили, подождите минуту: доступ откроется сам.');
    return;
  }
  const m = up.message; if (!m || !m.from || m.chat.type !== 'private') return;
  const id = m.from.id, [c0, ...a] = (m.text || '').trim().split(/\s+/), cmd = c0.split('@')[0].toLowerCase(), boss = id === +env.ADMIN_ID;
  await addUser(env, id, nameOf(m.from)).run();
  if (boss && ['/admin', '/price', '/days', '/give', '/take', '/refund', '/last', '/who', '/leak', '/free', '/paid', '/online'].includes(cmd)) return admin(env, id, cmd, a);
  if (cmd === '/buy') return buy(env, id);
  if (cmd === '/id') return say(env, id, 'Ваш ID: ' + id);
  if (cmd === '/terms') return say(env, id, TERMS);
  if (cmd === '/paysupport' || cmd === '/support') {
    const text = a.join(' '); if (!text) return say(env, id, `Опишите проблему одним сообщением вместе с командой, например:\n${cmd} оплатил, но студия не открывается`);
    await say(env, +env.ADMIN_ID, `Вопрос от ${nameOf(m.from)} (${id}):\n\n${text.slice(0, 3000)}\n\nОтветить: напишите этому человеку. Отменить оплату: /refund ${id}`);
    return say(env, id, 'Передали. Вам ответят в личных сообщениях.');
  }
  return home(env, origin, id);
}

/* ---------- видео в чат: поток идёт насквозь, в память целиком не читается ---------- */
async function sendVideo(req, env, uid, url) {
  const size = +(req.headers.get('content-length') || req.headers.get('x-file-size'));
  if (!size || !req.body) return json({ error: 'Пустой файл' }, 400);
  if (size > MAX) return json({ error: 'Файл больше 49 МБ. Выберите качество 720p' }, 413);
  const t = now(), r = await env.DB.prepare('UPDATE users SET sent = ?1 WHERE id = ?2 AND sent < ?1 - 5').bind(t, uid).run();
  if (!r.meta.changes) return json({ error: 'Подождите пару секунд и попробуйте снова' }, 429);
  const name = (url.searchParams.get('name') || 'video.mp4').replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(-80), b = 'cove' + crypto.randomUUID().replace(/-/g, '');
  const f = (k, v) => `--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
  const head = enc.encode(f('chat_id', uid) + f('disable_content_type_detection', 'true') + f('caption', 'Готово! Чтобы опубликовать: сохраните видео в галерею, откройте TikTok и выберите его.') + f('reply_markup', JSON.stringify({ inline_keyboard: [[{ text: 'Открыть TikTok', url: 'https://www.tiktok.com/upload' }]] })) + `--${b}\r\nContent-Disposition: form-data; name="document"; filename="${name}"\r\nContent-Type: ${/\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4'}\r\n\r\n`), tail = enc.encode(`\r\n--${b}--\r\n`);
  const { readable, writable } = new FixedLengthStream(head.length + size + tail.length);
  const pump = (async () => { let w = writable.getWriter(); await w.write(head); w.releaseLock(); await req.body.pipeTo(writable, { preventClose: true }); w = writable.getWriter(); await w.write(tail); await w.close(); })();
  try {
    const [res] = await Promise.all([fetch(apiBase(env) + 'sendDocument', { method: 'POST', headers: { 'content-type': 'multipart/form-data; boundary=' + b, 'content-length': String(head.length + size + tail.length) }, body: readable, duplex: 'half' }), pump]);
    const j = await res.json(); if (!j.ok) throw new Error(j.description);
    return json({ ok: true });
  } catch (e) { console.error('send', e.message); return json({ error: 'Telegram не принял файл, попробуйте ещё раз' }, 502); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname, asset = f => env.ASSETS.fetch(new URL('/' + f, url));
    if (path === '/tg' && req.method === 'POST') {
      if (!env.HOOK_SECRET || !same(req.headers.get('x-telegram-bot-api-secret-token') || '', env.HOOK_SECRET)) return new Response('no', { status: 403 });
      const up = await req.json();
      try { await onUpdate(env, url.origin, up); } catch (e) { console.error('update', e.message); }
      return new Response('ok');
    }
    if (path === '/' && req.method === 'GET') { const r = new Response((await asset('enter.html')).body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' } }); return r; }
    if (path === '/api/enter' && req.method === 'POST') {
      const user = await readInit(env, await req.text());
      if (!user) return json({ bot: (await tg(env, 'getMe')).username }); // вход только из Telegram
      await addUser(env, user.id, nameOf(user)).run();
      const u = await getUser(env, user.id);
      const p = await plan(env); if (p.free || u.until > now()) return openSession(env, req, user.id);
      return json({ price: usd(p.cents), days: p.days, had: !!(u && u.until), pay: ways(env) });
    }
    if (path === '/api/pay' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})), user = await readInit(env, String(b.init || ''));
      if (!user || !Object.hasOwn(PAY, b.way)) return json({ error: 'Откройте студию заново из бота' }, 403);
      if ((await plan(env)).free) return json({ error: 'Сейчас студия бесплатная: закройте окно и откройте снова' }, 409);
      await addUser(env, user.id, nameOf(user)).run();
      try { return json({ url: (await order(env, user.id, b.way)).url }); } catch (e) { console.error('order', e.message); return json({ error: 'Счёт не создался, попробуйте другой способ' }, 502); }
    }
    const m = /^\/studio\/([^/]*)$/.exec(path);
    if (m) {
      const uid = await whoIs(env, req), f = m[1] || 'index.html';
      if (!uid) return f === 'index.html' ? Response.redirect(url.origin + '/', 302) : json({ error: 'Студия открыта на другом устройстве или доступ закончился' }, 403);
      if (req.method === 'POST') {
        const from = req.headers.get('origin'); if (from && from !== url.origin) return json({ error: 'Нельзя' }, 403);
        if (f === 'send') return sendVideo(req, env, uid, url);
        if (f === 'ping') { await env.DB.prepare('UPDATE sessions SET seen = ? WHERE id = ?').bind(now(), await keyOf(env, cookie(req))).run(); return json({ ok: true }); }
      }
      if (req.method !== 'GET' || !OPEN.has(f)) return new Response('Не найдено', { status: 404 });
      const r = await asset(f), h = new Headers(r.headers);
      h.set('cache-control', /html|js$/.test(f) ? 'no-store' : 'private, max-age=600'); h.set('referrer-policy', 'no-referrer'); h.set('x-robots-tag', 'noindex, noai, noimageai'); h.set('x-content-type-options', 'nosniff');
      h.set('cross-origin-resource-policy', 'same-origin'); h.set('content-security-policy', "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org");
      if (f === 's.js') return new Response((await r.text()).replaceAll(MARK, await mark(env, uid)), { status: r.status, headers: h });
      return new Response(r.body, { status: r.status, headers: h });
    }
    return new Response('Не найдено', { status: 404 });
  },
  // раз в час: напоминание за сутки до конца, один раз
  async scheduled(ev, env) {
    const t = now(), p = await plan(env);
    await settle(env, env.PUBLIC_URL || '', DAY);
    await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE at < ?').bind(t - 2 * DAY), env.DB.prepare('DELETE FROM orders WHERE done = 0 AND at < ?').bind(t - 7 * DAY)]);
    if (p.free) return; // пока бесплатно, напоминать не о чем
    const { results } = await env.DB.prepare('SELECT id, until FROM users WHERE reminded = 0 AND until > ?1 AND until <= ?2 LIMIT 40').bind(t, t + DAY).all();
    for (const u of results) {
      await env.DB.prepare('UPDATE users SET reminded = 1 WHERE id = ?').bind(u.id).run();
      await say(env, u.id, `Доступ к студии закончится ${date(u.until)}. Продлите сейчас: дни добавятся к текущим.`, [[{ text: `Продлить на ${p.days} дн. · ${usd(p.cents)}`, callback_data: 'buy' }]]).catch(() => { });
    }
  }
};
