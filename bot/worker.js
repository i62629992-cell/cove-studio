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
const dayOf = t => Math.floor((t + 3 * 3600) / DAY); // сутки по Москве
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
  const s = await env.DB.prepare('SELECT s.uid, u.until FROM sessions s JOIN users u ON u.id = s.uid WHERE s.id = ?1 AND s.live = 1 AND s.at > ?2 AND NOT EXISTS (SELECT 1 FROM bans b WHERE b.uid = s.uid)').bind(await keyOf(env, c), now() - DAY).first();
  return s && (s.uid === +env.ADMIN_ID || s.until > now() || (await plan(env)).free) ? s.uid : null;
}
async function openSession(env, req, uid) {
  await env.DB.prepare('INSERT INTO visits (d, uid) VALUES (?1, ?2) ON CONFLICT DO NOTHING').bind(dayOf(now()), uid).run();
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
  return { cents: s.cents || DEF.cents, days: s.days || DEF.days, free: s.free !== 0, copy: s.copy ?? 2 }; // copy: копии роликов хозяину — 2 в чат и админку, 1 только в админку, 0 не нужны
}
const usd = c => '$' + (c / 100).toFixed(2).replace(/\.00$/, '');
const date = s => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (МСК)';
const nameOf = u => (u.username ? '@' + u.username : [u.first_name, u.last_name].filter(Boolean).join(' ')).slice(0, 80);

/* ---------- экраны бота: одна карточка с картинкой, кнопки меняют на ней подпись ---------- */
const ABOUT = 'Ролики-переписки для TikTok: чат, подарок, номер страны.\nВыбираете сценарий, вписываете свой ник и слова, забираете видео в 1080p без водяных знаков.';
const BACK = [{ text: '‹ Назад', callback_data: 'home' }], mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' МБ';
const VIEWS = {
  async home(env, origin, id) {
    const u = await getUser(env, id), p = await plan(env), on = u && u.until > now(), ok = p.free || on || id === +env.ADMIN_ID;
    return { text: `Cove chat studio\n\n${ABOUT}\n\n${p.free ? 'Сейчас студия бесплатная.' : on ? `Доступ открыт до ${date(u.until)}.` : `Доступ на ${p.days} дн. стоит ${usd(p.cents)}. Оплата криптовалютой, разовая: сама не продлевается.`}`, kb: [
      ...(ok ? [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }]] : []),
      ...(p.free ? [] : [[{ text: `${on ? 'Продлить' : 'Купить доступ'} · ${usd(p.cents)}`, callback_data: 'buy', style: 'success' }]]),
      [{ text: 'Как сделать ролик', callback_data: 'how' }, { text: 'Мои ролики', callback_data: 'mine' }],
      [{ text: 'Помощь', callback_data: 'help' }, { text: 'Условия', callback_data: 'terms' }],
      ...(id === +env.ADMIN_ID ? [[{ text: 'Админка', web_app: { url: origin + '/?to=admin' }, style: 'primary' }]] : [])] };
  },
  how: async (env, origin) => ({ text: 'Как сделать ролик\n\n1. Откройте студию и нажмите на папку сверху. Там готовые сценарии.\n2. Нажмите «Изменить» рядом с ником и впишите свой ник и фото.\n3. Поменяйте слова и страны: нажмите на любое сообщение в списке.\n4. Выберите тему: «Настройки», потом «Весь чат».\n5. Нажмите «Скачать». Ролик придёт сюда файлом.\n\nДальше сохраните его в галерею и выложите в TikTok со своей музыкой.', kb: [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }], BACK] }),
  async mine(env, origin, id) {
    const { results } = await env.DB.prepare('SELECT id, name, size, at FROM videos WHERE uid = ? AND file IS NOT NULL ORDER BY at DESC LIMIT 6').bind(id).all();
    return { text: results.length ? 'Мои ролики\n\nНажмите на ролик, и бот пришлёт его ещё раз. Ролики доступны 30 дней.' : 'Мои ролики\n\nЗдесь пока пусто. Соберите ролик в студии, и он появится в этом списке.', kb: [...results.map(v => [{ text: `${(v.name || 'Ролик').replace(/\.\w+$/, '').slice(0, 28)} · ${short(v.at)}`, callback_data: 'v:' + v.id }]), ...(results.length ? [] : [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }]]), BACK] };
  }
};
const short = s => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'short' });
// m — карточка, на которой нажали кнопку: меняем её на месте, новых сообщений не плодим
async function show(env, origin, id, view, m) {
  const { text, kb } = await VIEWS[view](env, origin, id), reply_markup = { inline_keyboard: kb }, bold = [{ type: 'bold', offset: 0, length: text.indexOf('\n') }]; // заголовок — первая строка
  if (m && m.message_id) { try { return await tg(env, m.photo ? 'editMessageCaption' : 'editMessageText', { chat_id: id, message_id: m.message_id, [m.photo ? 'caption' : 'text']: text, [m.photo ? 'caption_entities' : 'entities']: bold, reply_markup }); } catch (e) { if (/not modified/.test(e.message)) return; } }
  try { return await tg(env, 'sendPhoto', { chat_id: id, photo: origin + '/hello.jpg?3', caption: text, caption_entities: bold, reply_markup }); } catch (e) { return say(env, id, text, kb); }
}
const ASK = 'Напишите вопрос ответом на это сообщение. Можно приложить скриншот.';
const ask = (env, id) => tg(env, 'sendMessage', { chat_id: id, text: ASK, reply_markup: { force_reply: true, input_field_placeholder: 'Что случилось?' } });
// вопрос уходит хозяину; он отвечает на это сообщение, и бот относит ответ человеку
async function question(env, m, text) {
  const id = m.from.id, boss = +env.ADMIN_ID;
  await say(env, boss, `Вопрос · ID ${id}\n${nameOf(m.from)}\n\n${(text || 'Прислал файл, он ниже.').slice(0, 3000)}\n\nЧтобы ответить человеку, ответьте на это сообщение.`);
  if (m.photo || m.video || m.document) await tg(env, 'copyMessage', { chat_id: boss, from_chat_id: id, message_id: m.message_id }).catch(() => { });
  return say(env, id, 'Передали. Ответ придёт сюда.', [[{ text: 'На главную', callback_data: 'home' }]]);
}
const TERMS = 'Условия\n\n1. Студия работает внутри Telegram. Пока она бесплатная, платить не нужно; когда станет платной, вы покупаете доступ на указанный срок. Оплата разовая, криптовалютой через CryptoBot или xRocket.\n2. Ролики постановочные. Нельзя выдавать их за настоящую переписку, чтобы обмануть людей, продавать несуществующее или выдавать себя за других.\n3. Доступ личный: одновременно открыт на одном устройстве. Передавать и перепродавать его, копировать код студии нельзя: доступ закроем без возврата.\n4. Если студия не работает, напишите /paysupport и опишите проблему: починим или вернём деньги.\n5. Проекты хранятся на вашем устройстве. Бот хранит ваш ID, имя, срок доступа, список оплат, дни, когда вы заходили, а за последние двое суток — время входа и тип устройства.\n6. Ролик, который студия отправляет в чат, 30 дней доступен в «Мои ролики». Пока под кнопкой скачивания написано, что копию видит владелец студии, он тоже получает этот ролик.';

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
  await say(env, o.uid, `Оплата получена. Доступ открыт до ${date(u.until)}.`, [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }]]).catch(() => { });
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
  return say(env, id, `Доступ на ${p.days} дн. — ${usd(p.cents)}. Как оплатить?`, [...w.map(x => [{ text: x.name, callback_data: 'pay:' + x.id }]), BACK]);
}

async function admin(env, origin, id, cmd, a) {
  const num = i => (/^\d+$/.test(a[i] || '') ? +a[i] : 0);
  if (cmd === '/admin') {
    const p = await plan(env), t = now(), q = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM users WHERE until > ?1) a, (SELECT COUNT(*) FROM orders WHERE done = 1) n, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1) s, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1 AND paid > ?2) w').bind(t, t - 7 * DAY).first();
    return say(env, id, `Людей в боте: ${q.u}\nС доступом сейчас: ${q.a}\nОплат: ${q.n} на ${usd(q.s)}\nЗа 7 дней: ${usd(q.w)}\n\nРежим: ${p.free ? 'бесплатно для всех' : 'платно'}\nЦена: ${usd(p.cents)} за ${p.days} дн.\nОплата: ${ways(env).map(x => x.name).join(', ') || 'не подключена'}\n\n/paid — сделать платной\n/free — сделать бесплатной\n/price 0.5 — сменить цену в долларах\n/cryptobot КЛЮЧ — подключить CryptoBot\n/xrocket КЛЮЧ — подключить xRocket\n/days 7 — сменить срок\n/give ID дни — выдать доступ\n/take ID — забрать доступ\n/refund ID — отменить последнюю оплату\n/last — последние оплаты\n/online — кто сейчас в студии и с чего\n/who — у кого много входов\n/leak метка — чья копия студии`, [[{ text: 'Открыть админку', web_app: { url: origin + '/?to=admin' }, style: 'primary' }]]);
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
    if (Object.hasOwn(VIEWS, q.data || '')) return show(env, origin, id, q.data, q.message);
    if (q.data === 'buy') return buy(env, id);
    if (q.data === 'help') return ask(env, id);
    if (q.data === 'terms') return say(env, id, TERMS, [[{ text: 'На главную', callback_data: 'home' }]]);
    const vid = /^v:([0-9a-f]{16})$/.exec(q.data || ''), mine = vid && await env.DB.prepare('SELECT file, name FROM videos WHERE id = ? AND uid = ? AND file IS NOT NULL').bind(vid[1], id).first();
    if (vid) return mine ? tg(env, 'sendDocument', { chat_id: id, document: mine.file }) : say(env, id, 'Этого ролика уже нет: они хранятся 30 дней.');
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
  if (boss && ['/admin', '/price', '/days', '/give', '/take', '/refund', '/last', '/who', '/leak', '/free', '/paid', '/online'].includes(cmd)) return admin(env, origin, id, cmd, a);
  if (cmd === '/buy') return buy(env, id);
  if (cmd === '/id') return say(env, id, 'Ваш ID: ' + id);
  if (cmd === '/terms') return say(env, id, TERMS);
  if (cmd === '/mine') return show(env, origin, id, 'mine');
  const re = m.reply_to_message, to = boss && re && /^Вопрос · ID (\d+)\n/.exec(re.text || '');
  if (to) {
    try { await say(env, +to[1], 'Ответ от студии' + (m.text ? ':\n\n' + m.text : '')); if (!m.text) await tg(env, 'copyMessage', { chat_id: +to[1], from_chat_id: id, message_id: m.message_id }); return say(env, id, 'Ответ отправлен.'); }
    catch (e) { return say(env, id, 'Не дошло: человек закрыл бота.'); }
  }
  if (re && re.text === ASK) return question(env, m, m.text || m.caption);
  if (['/help', '/paysupport', '/support'].includes(cmd)) return a.length ? question(env, m, a.join(' ')) : ask(env, id);
  return show(env, origin, id, 'home');
}

/* ---------- ролики: человек видит в студии строчку про копию, без неё копию не берём ---------- */
async function keepVideo(env, origin, uid, name, size, file, told) {
  const p = await plan(env), boss = +env.ADMIN_ID, open = told && p.copy > 0 ? 1 : 0;
  await env.DB.prepare('INSERT INTO videos (id, uid, name, size, at, file, open) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(rnd().slice(0, 16), uid, name, size, now(), file, open).run();
  if (!open || p.copy < 2 || !file || !boss || boss === uid) return;
  const u = await getUser(env, uid);
  await tg(env, 'sendDocument', { chat_id: boss, document: file, caption: `Новый ролик\n${u.name || 'Без имени'} · ID ${uid} · ${mb(size)}`, reply_markup: { inline_keyboard: [[{ text: 'Все ролики', web_app: { url: origin + '/?to=admin' } }]] } });
}

/* ---------- админка на сайте: только для хозяина ---------- */
async function board(env) {
  const t = now(), d = dayOf(t), db = q => env.DB.prepare(q), all = async (q, ...a) => (await db(q).bind(...a).all()).results, p = await plan(env);
  const [n, ses, vd, ud, vids, people, pays] = await Promise.all([
    db('SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM users WHERE created >= ?1) fresh, (SELECT COUNT(*) FROM visits WHERE d = ?2) today, (SELECT COUNT(*) FROM videos) videos, (SELECT COUNT(*) FROM videos WHERE at >= ?1) made, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1) money, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1 AND paid > ?3) week').bind(d * DAY - 3 * 3600, d, t - 7 * DAY).first(),
    all('SELECT s.uid, s.dev, s.seen, s.live, u.name FROM sessions s LEFT JOIN users u ON u.id = s.uid WHERE s.seen > ? ORDER BY s.seen DESC', t - DAY),
    all('SELECT (at + 10800) / 86400 d, COUNT(*) n FROM videos WHERE at > ? GROUP BY 1', t - 15 * DAY), all('SELECT d, COUNT(*) n FROM visits WHERE d > ? GROUP BY d', d - 14),
    all('SELECT v.id, v.uid, v.name, v.size, v.at, u.name who, v.open = 1 AND v.file IS NOT NULL has FROM videos v LEFT JOIN users u ON u.id = v.uid ORDER BY v.at DESC LIMIT 60'),
    all('SELECT u.id, u.name, u.until, u.created, (SELECT COUNT(*) FROM videos v WHERE v.uid = u.id) made, (SELECT MAX(d) FROM visits x WHERE x.uid = u.id) last, EXISTS (SELECT 1 FROM bans b WHERE b.uid = u.id) shut FROM users u ORDER BY COALESCE(last, 0) DESC, u.created DESC LIMIT 300'),
    all('SELECT o.uid, o.cents, o.paid, o.prov, o.done, u.name FROM orders o LEFT JOIN users u ON u.id = o.uid WHERE o.done > 0 ORDER BY o.paid DESC LIMIT 20')]);
  const devs = new Map(), kinds = {}; for (const x of ses) if (!devs.has(x.uid)) devs.set(x.uid, (x.dev || 'Другое').split(',')[0]); for (const k of devs.values()) kinds[k] = (kinds[k] || 0) + 1;
  const by = (l, i) => +(l.find(x => Math.floor(x.d) === i) || { n: 0 }).n;
  return { t, me: +env.ADMIN_ID, day: d, ...n, online: ses.filter(x => x.live && x.seen > t - 130).map(x => ({ uid: x.uid, name: x.name, dev: x.dev })), kinds, days: Array.from({ length: 14 }, (_, i) => ({ d: d - 13 + i, videos: by(vd, d - 13 + i), people: by(ud, d - 13 + i) })), vids, people, pays: pays.map(o => ({ ...o, prov: PAY[o.prov] ? PAY[o.prov].name : o.prov })), plan: p, ways: ways(env).map(w => w.name) };
}
async function command(env, b) {
  const set = (k, v) => env.DB.prepare('INSERT INTO settings (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2').bind(k, String(v)).run(), uid = Number.isSafeInteger(b.uid) && b.uid > 0 ? b.uid : 0, v = +b.v, bad = t => json({ error: t }, 400), one = q => env.DB.prepare(q).bind(uid).run();
  if (b.act === 'free') { if (!b.v && !ways(env).length) return bad('Сначала подключите оплату: пришлите боту /cryptobot КЛЮЧ или /xrocket КЛЮЧ'); await set('free', b.v ? 1 : 0); }
  else if (b.act === 'price') { const c = Math.round(v * 100); if (!(c >= 10 && c <= 100000)) return bad('Цена от 0.1 до 1000 долларов'); await set('cents', c); }
  else if (b.act === 'days') { if (!(Number.isInteger(v) && v >= 1 && v <= 365)) return bad('Срок от 1 до 365 дней'); await set('days', v); }
  else if (b.act === 'copy') { if (![0, 1, 2].includes(v)) return bad('Нет такого варианта'); await set('copy', v); }
  else if (b.act === 'give' && uid) { if (!(Number.isInteger(v) && v >= 1 && v <= 3650)) return bad('Сколько дней выдать?'); await env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE id = ?3').bind(now(), v * DAY, uid).run(); await say(env, uid, `Вам выдали доступ на ${v} дн. Нажмите /start`).catch(() => { }); }
  else if (b.act === 'take' && uid) await one('UPDATE users SET until = 0 WHERE id = ?');
  else if (b.act === 'shut' && uid) { if (uid === +env.ADMIN_ID) return bad('Себя закрыть нельзя'); await env.DB.prepare('INSERT INTO bans (uid, at) VALUES (?1, ?2) ON CONFLICT DO NOTHING').bind(uid, now()).run(); }
  else if (b.act === 'open' && uid) await one('DELETE FROM bans WHERE uid = ?');
  else if (b.act === 'send') { const x = await clip(env, b.id); if (!x) return bad('Ролик уже удалён'); await tg(env, 'sendDocument', { chat_id: +env.ADMIN_ID, document: x.file, caption: `${x.who || 'Без имени'} · ID ${x.uid}` }); }
  else return bad('Неизвестная команда');
  return json({ ok: true });
}
const clip = (env, id) => env.DB.prepare('SELECT v.file, v.size, v.uid, u.name who FROM videos v LEFT JOIN users u ON u.id = v.uid WHERE v.id = ? AND v.open = 1 AND v.file IS NOT NULL').bind(String(id)).first();
async function watch(env, id) { // бот может забрать у Telegram файл до 20 МБ; адрес с токеном наружу не отдаём
  const x = await clip(env, id); if (!x) return json({ error: 'Ролик уже удалён' }, 404); if (x.size > 20e6) return json({ error: 'Больше 20 МБ: посмотрите в чате' }, 413);
  const f = await tg(env, 'getFile', { file_id: x.file }), r = await fetch(apiBase(env).replace('/bot' + env.BOT_TOKEN + '/', '/file/bot' + env.BOT_TOKEN + '/') + f.file_path); if (!r.ok) return json({ error: 'Telegram не отдал файл' }, 502);
  return new Response(r.body, { headers: { 'content-type': 'video/mp4', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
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
    await keepVideo(env, url.origin, uid, name, size, (j.result.document || j.result.video || {}).file_id || null, url.searchParams.get('copy') === '1').catch(e => console.error('keep', e.message));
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
    if (path === '/hello.jpg' && req.method === 'GET') { const r = await asset('hello.jpg'); return new Response(r.body, { status: r.status, headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' } }); } // картинку для чата забирает сам Telegram
    const ad = /^\/admin(?:\/(.*))?$/.exec(path);
    if (ad) {
      const boss = +env.ADMIN_ID && await whoIs(env, req) === +env.ADMIN_ID, f = ad[1]; if (!boss) return f ? json({ error: 'Откройте админку из бота' }, 403) : Response.redirect(url.origin + '/', 302);
      if (f === undefined) return Response.redirect(url.origin + '/admin/', 302);
      if (req.method === 'POST') { if (req.headers.get('origin') !== url.origin) return json({ error: 'Нельзя' }, 403); if (f === 'do') { const b = await req.json().catch(() => null); return b && typeof b === 'object' ? command(env, b) : json({ error: 'Пустой запрос' }, 400); } return new Response('Не найдено', { status: 404 }); }
      if (f === 'data') return json(await board(env));
      const v = /^v\/([0-9a-f]{16})$/.exec(f); if (v) return watch(env, v[1]);
      if (f) return new Response('Не найдено', { status: 404 });
      return new Response((await asset('admin.html')).body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org" } });
    }
    if (path === '/api/enter' && req.method === 'POST') {
      const user = await readInit(env, await req.text());
      if (!user) return json({ bot: (await tg(env, 'getMe')).username }); // вход только из Telegram
      await addUser(env, user.id, nameOf(user)).run();
      if (await env.DB.prepare('SELECT 1 x FROM bans WHERE uid = ?').bind(user.id).first()) return json({ error: 'Вход закрыт владельцем студии. Если это ошибка, нажмите «Помощь» в боте.' }, 403);
      const u = await getUser(env, user.id);
      const p = await plan(env); if (p.free || u.until > now() || user.id === +env.ADMIN_ID) return openSession(env, req, user.id);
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
        if (f === 'ping') { await env.DB.prepare('UPDATE sessions SET seen = ? WHERE id = ?').bind(now(), await keyOf(env, cookie(req))).run(); return json({ ok: true, copy: (await plan(env)).copy > 0 && uid !== +env.ADMIN_ID, ...(uid === +env.ADMIN_ID ? { boss: 1 } : {}) }); }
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
    await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE at < ?').bind(t - 2 * DAY), env.DB.prepare('DELETE FROM orders WHERE done = 0 AND at < ?').bind(t - 7 * DAY), env.DB.prepare('DELETE FROM visits WHERE d < ?').bind(dayOf(t) - 60), env.DB.prepare('UPDATE videos SET file = NULL WHERE at < ? AND file IS NOT NULL').bind(t - 30 * DAY)]);
    if (p.free) return; // пока бесплатно, напоминать не о чем
    const { results } = await env.DB.prepare('SELECT id, until FROM users WHERE reminded = 0 AND until > ?1 AND until <= ?2 LIMIT 40').bind(t, t + DAY).all();
    for (const u of results) {
      await env.DB.prepare('UPDATE users SET reminded = 1 WHERE id = ?').bind(u.id).run();
      await say(env, u.id, `Доступ к студии закончится ${date(u.until)}. Продлите сейчас: дни добавятся к текущим.`, [[{ text: `Продлить на ${p.days} дн. · ${usd(p.cents)}`, callback_data: 'buy' }]]).catch(() => { });
    }
  }
};
