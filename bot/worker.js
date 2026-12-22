// Бот + вход в студию. Секреты: BOT_TOKEN, HOOK_SECRET, SIGN_KEY, ADMIN_ID (ставит setup.mjs)
const DAY = 86400, SESSION = DAY, MAX = 49 * 1024 * 1024, DEF = { stars: 40, days: 7 };
const OPEN = new Set(['index.html', 'bridge.js', 'app.js', 'art.js', 'flags.js', 'music.js', 'mux.js', 'render.js', 'sfx.js', 'studio.css', 'covesms.jpg', 'flags.png']);
const enc = new TextEncoder(), now = () => Math.floor(Date.now() / 1000);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/* ---------- подписи ---------- */
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
function same(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function makeSession(env, uid, until) {
  const body = uid + '-' + Math.min(until, now() + SESSION);
  return body + '-' + hex(await hmac(env.SIGN_KEY, body)).slice(0, 40);
}
async function readSession(env, s) {
  const m = /^(\d+)-(\d+)-([0-9a-f]{40})$/.exec(s || ''); if (!m) return null;
  if (!same(m[3], hex(await hmac(env.SIGN_KEY, m[1] + '-' + m[2])).slice(0, 40)) || +m[2] < now()) return null;
  return +m[1];
}
// проверка, что данные мини-приложения подписал Telegram
async function readInit(env, raw) {
  const q = new URLSearchParams(raw), h = q.get('hash'); if (!h) return null;
  q.delete('hash');
  const str = [...q].map(([k, v]) => k + '=' + v).sort().join('\n');
  if (!same(h, hex(await hmac(await hmac('WebAppData', env.BOT_TOKEN), str)))) return null;
  if (now() - +q.get('auth_date') > DAY) return null;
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
  return { stars: s.stars || DEF.stars, days: s.days || DEF.days };
}
const invoice = p => ({ title: 'Доступ к студии', description: `Cove chat studio на ${p.days} дн.: сценарии, номера стран, темы, экспорт 1080p. Без автосписания.`, payload: 'access:' + p.days, provider_token: '', currency: 'XTR', prices: [{ label: `Доступ на ${p.days} дн.`, amount: p.stars }] });
const date = s => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (МСК)';
const nameOf = u => (u.username ? '@' + u.username : [u.first_name, u.last_name].filter(Boolean).join(' ')).slice(0, 80);

async function home(env, origin, id) {
  const u = await getUser(env, id), p = await plan(env);
  if (u && u.until > now()) return say(env, id, `Доступ активен до ${date(u.until)}.\n\nГотовое видео студия пришлёт сюда файлом. На компьютере удобнее открыть в браузере.`, [
    [{ text: '🎬 Открыть студию', web_app: { url: origin + '/' } }],
    [{ text: '🌐 Открыть в браузере', callback_data: 'web' }], [{ text: `Продлить на ${p.days} дн. · ${p.stars} ⭐`, callback_data: 'buy' }]]);
  return say(env, id, `Студия чат-видео для TikTok.\n\n• готовые сценарии и редактор переписки\n• номера стран с флагами, 7 дизайнов\n• темы, музыка и звуки\n• экспорт в 1080p без водяных знаков\n\nДоступ на ${p.days} дн. — ${p.stars} ⭐. Списывается один раз, сам не продлевается.`, [
    [{ text: `Купить доступ · ${p.stars} ⭐`, callback_data: 'buy' }]]);
}
async function webLink(env, origin, id) {
  const u = await getUser(env, id);
  if (!u || u.until <= now()) return home(env, origin, id);
  return say(env, id, 'Личная ссылка на студию, работает до 24 часов. Не пересылайте её: по ней откроется ваш доступ.', [[{ text: '🌐 Открыть в браузере', url: `${origin}/s/${await makeSession(env, id, u.until)}/` }]]);
}
const TERMS = 'Условия\n\n1. Вы покупаете доступ к студии на указанный срок. Оплата разовая, в Telegram Stars.\n2. Ролики постановочные. Нельзя выдавать их за настоящую переписку, чтобы обмануть людей, продавать несуществующее или выдавать себя за других.\n3. Доступ личный: передавать и перепродавать его нельзя.\n4. Если студия не работает, напишите /paysupport и опишите проблему: починим или вернём звёзды.\n5. Проекты хранятся на вашем устройстве. Бот хранит ваш ID, имя, срок доступа и список оплат.';

async function onPaid(env, origin, msg) {
  const p = msg.successful_payment, id = msg.from.id, days = +(/^access:(\d+)$/.exec(p.invoice_payload) || [])[1] || DEF.days, t = now(), c = p.telegram_payment_charge_id;
  // одна транзакция; если Telegram пришлёт оплату повторно, срок второй раз не прибавится
  const r = await env.DB.batch([
    addUser(env, id, nameOf(msg.from)),
    env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE id = ?3 AND NOT EXISTS (SELECT 1 FROM payments WHERE charge = ?4)').bind(t, days * DAY, id, c),
    env.DB.prepare('INSERT OR IGNORE INTO payments (charge, uid, stars, days, at) VALUES (?, ?, ?, ?, ?)').bind(c, id, p.total_amount, days, t)]);
  if (!r[2].meta.changes) return;
  await home(env, origin, id).catch(() => { });
  if (+env.ADMIN_ID && +env.ADMIN_ID !== id) await say(env, +env.ADMIN_ID, `💫 Оплата: ${p.total_amount} ⭐ от ${nameOf(msg.from)} (${id})`).catch(() => { });
}

async function admin(env, id, cmd, a) {
  const num = i => (/^\d+$/.test(a[i] || '') ? +a[i] : 0);
  if (cmd === '/admin') {
    const p = await plan(env), t = now(), q = await env.DB.prepare('SELECT (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM users WHERE until > ?1) a, (SELECT COUNT(*) FROM payments WHERE refunded = 0) n, (SELECT COALESCE(SUM(stars), 0) FROM payments WHERE refunded = 0) s, (SELECT COALESCE(SUM(stars), 0) FROM payments WHERE refunded = 0 AND at > ?2) w').bind(t, t - 7 * DAY).first();
    return say(env, id, `Людей в боте: ${q.u}\nС доступом сейчас: ${q.a}\nОплат: ${q.n} на ${q.s} ⭐\nЗа 7 дней: ${q.w} ⭐\n\nЦена: ${p.stars} ⭐ за ${p.days} дн.\n\n/price 40 — сменить цену\n/days 7 — сменить срок\n/give ID дни — выдать доступ\n/take ID — забрать доступ\n/refund ID — вернуть последнюю оплату\n/last — последние оплаты`);
  }
  if (cmd === '/price' || cmd === '/days') {
    const v = num(0), k = cmd === '/price' ? 'stars' : 'days', top = k === 'stars' ? 10000 : 365;
    if (!v || v > top) return say(env, id, `Напишите число от 1 до ${top}, например: ${cmd} ${DEF[k]}`);
    await env.DB.prepare('INSERT INTO settings (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2').bind(k, String(v)).run();
    const p = await plan(env); return say(env, id, `Готово: ${p.stars} ⭐ за ${p.days} дн.`);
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
    const p = await env.DB.prepare('SELECT * FROM payments WHERE uid = ? AND refunded = 0 ORDER BY at DESC LIMIT 1').bind(uid).first();
    if (!p) return say(env, id, 'Оплат для возврата нет');
    try { await tg(env, 'refundStarPayment', { user_id: uid, telegram_payment_charge_id: p.charge }); } catch (e) { if (!/ALREADY_REFUNDED/.test(e.message)) return say(env, id, 'Telegram не вернул оплату: ' + e.message); }
    await env.DB.batch([env.DB.prepare('UPDATE users SET until = MAX(0, until - ?1) WHERE id = ?2 AND EXISTS (SELECT 1 FROM payments WHERE charge = ?3 AND refunded = 0)').bind(p.days * DAY, uid, p.charge), env.DB.prepare('UPDATE payments SET refunded = 1 WHERE charge = ?').bind(p.charge)]);
    await say(env, uid, `Вернули вам ${p.stars} ⭐`).catch(() => { });
    return say(env, id, `Возвращено ${p.stars} ⭐, доступ сокращён на ${p.days} дн.`);
  }
  if (cmd === '/last') {
    const { results } = await env.DB.prepare('SELECT p.*, u.name FROM payments p LEFT JOIN users u ON u.id = p.uid ORDER BY at DESC LIMIT 15').all();
    return say(env, id, results.map(p => `${date(p.at)} · ${p.stars} ⭐ · ${p.name || ''} ${p.uid}${p.refunded ? ' · возврат' : ''}`).join('\n') || 'Оплат пока нет');
  }
  return false;
}

async function onUpdate(env, origin, up) {
  if (up.pre_checkout_query) {
    const q = up.pre_checkout_query, ok = q.currency === 'XTR' && /^access:\d+$/.test(q.invoice_payload);
    return tg(env, 'answerPreCheckoutQuery', { pre_checkout_query_id: q.id, ok, ...(ok ? {} : { error_message: 'Счёт устарел, откройте новый через /buy' }) });
  }
  if (up.callback_query) {
    const q = up.callback_query, id = q.from.id;
    await tg(env, 'answerCallbackQuery', { callback_query_id: q.id }).catch(() => { });
    if (q.data === 'buy') return tg(env, 'sendInvoice', { chat_id: id, ...invoice(await plan(env)) });
    if (q.data === 'web') return webLink(env, origin, id);
    return;
  }
  const m = up.message; if (!m || !m.from || m.chat.type !== 'private') return;
  if (m.successful_payment) return onPaid(env, origin, m);
  const id = m.from.id, [c0, ...a] = (m.text || '').trim().split(/\s+/), cmd = c0.split('@')[0].toLowerCase(), boss = id === +env.ADMIN_ID;
  await addUser(env, id, nameOf(m.from)).run();
  if (boss && ['/admin', '/price', '/days', '/give', '/take', '/refund', '/last'].includes(cmd)) return admin(env, id, cmd, a);
  if (cmd === '/buy') return tg(env, 'sendInvoice', { chat_id: id, ...invoice(await plan(env)) });
  if (cmd === '/web') return webLink(env, origin, id);
  if (cmd === '/id') return say(env, id, 'Ваш ID: ' + id);
  if (cmd === '/terms') return say(env, id, TERMS);
  if (cmd === '/paysupport' || cmd === '/support') {
    const text = a.join(' '); if (!text) return say(env, id, `Опишите проблему одним сообщением вместе с командой, например:\n${cmd} оплатил, но студия не открывается`);
    await say(env, +env.ADMIN_ID, `Вопрос от ${nameOf(m.from)} (${id}):\n\n${text.slice(0, 3000)}\n\nОтветить: напишите этому человеку. Вернуть звёзды: /refund ${id}`);
    return say(env, id, 'Передали. Вам ответят в личных сообщениях.');
  }
  return home(env, origin, id);
}

/* ---------- видео в чат: поток идёт насквозь, в память целиком не читается ---------- */
async function sendVideo(req, env, uid, url) {
  const size = +(req.headers.get('content-length') || req.headers.get('x-file-size'));
  if (!size || !req.body) return json({ error: 'Пустой файл' }, 400);
  if (size > MAX) return json({ error: 'Файл больше 49 МБ. Откройте студию в браузере или выберите 720p' }, 413);
  const t = now(), r = await env.DB.prepare('UPDATE users SET sent = ?1 WHERE id = ?2 AND until > ?1 AND sent < ?1 - 5').bind(t, uid).run();
  if (!r.meta.changes) return json({ error: 'Подождите пару секунд и попробуйте снова' }, 429);
  const name = (url.searchParams.get('name') || 'video.mp4').replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(-80), b = 'cove' + crypto.randomUUID().replace(/-/g, '');
  const f = (k, v) => `--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`;
  const head = enc.encode(f('chat_id', uid) + f('disable_content_type_detection', 'true') + f('caption', 'Готово! Сохраните файл и загрузите в TikTok.') + `--${b}\r\nContent-Disposition: form-data; name="document"; filename="${name}"\r\nContent-Type: ${/\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4'}\r\n\r\n`), tail = enc.encode(`\r\n--${b}--\r\n`);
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
      try { await onUpdate(env, url.origin, up); } catch (e) { console.error('update', e.message); if (up.message && up.message.successful_payment) return new Response('retry', { status: 500 }); } // оплату Telegram пришлёт ещё раз
      return new Response('ok');
    }
    if (path === '/' && req.method === 'GET') { const r = new Response((await asset('enter.html')).body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }); return r; }
    if (path === '/api/enter' && req.method === 'POST') {
      const user = await readInit(env, await req.text());
      if (!user) return json({ bot: (await tg(env, 'getMe')).username });
      const u = await getUser(env, user.id);
      if (u && u.until > now()) return json({ url: `/s/${await makeSession(env, user.id, u.until)}/` });
      const p = await plan(env); return json({ ...p, had: !!(u && u.until), invoice: await tg(env, 'createInvoiceLink', invoice(p)) });
    }
    const m = /^\/s\/([^/]+)\/([^/]*)$/.exec(path);
    if (m) {
      const uid = await readSession(env, m[1]), f = m[2] || 'index.html';
      if (!uid) return f === 'index.html' ? Response.redirect(url.origin + '/', 302) : json({ error: 'Доступ истёк. Откройте студию заново из бота' }, 403);
      if (f === 'send' && req.method === 'POST') return sendVideo(req, env, uid, url);
      if (req.method !== 'GET' || !OPEN.has(f)) return new Response('Не найдено', { status: 404 });
      // доступ могли забрать или вернуть за него звёзды — сверяемся с базой при каждом открытии
      if (f === 'index.html') { const u = await getUser(env, uid); if (!u || u.until <= now()) return Response.redirect(url.origin + '/', 302); }
      const r = await asset(f), h = new Headers(r.headers);
      h.set('cache-control', f === 'index.html' ? 'no-store' : 'private, max-age=600'); h.set('referrer-policy', 'no-referrer'); h.set('x-robots-tag', 'noindex');
      return new Response(r.body, { status: r.status, headers: h });
    }
    return new Response('Не найдено', { status: 404 });
  },
  // раз в час: напоминание за сутки до конца, один раз
  async scheduled(ev, env) {
    const t = now(), p = await plan(env);
    const { results } = await env.DB.prepare('SELECT id, until FROM users WHERE reminded = 0 AND until > ?1 AND until <= ?2 LIMIT 40').bind(t, t + DAY).all();
    for (const u of results) {
      await env.DB.prepare('UPDATE users SET reminded = 1 WHERE id = ?').bind(u.id).run();
      await say(env, u.id, `Доступ к студии закончится ${date(u.until)}. Продлите сейчас: дни добавятся к текущим.`, [[{ text: `Продлить на ${p.days} дн. · ${p.stars} ⭐`, callback_data: 'buy' }]]).catch(() => { });
    }
  }
};
