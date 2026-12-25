// Бот + вход в студию. Секреты: BOT_TOKEN, HOOK_SECRET, SIGN_KEY, ADMIN_ID, ключи оплаты CRYPTOBOT и XROCKET
import { DAY, enc, json, hmac, hex, same, dayOf, rnd, mark, keyOf, cookie, apiBase, tg, say, getUser, addUser, plan, usd, date, nameOf, short, mb, now } from './base.js';
import { PAY, ways, order, settle, buy } from './pay.js';
import { admin, board, command, watch } from './boss.js';
import { answer, serve } from './gifts.js';
export { settle, PAY } from './pay.js';
const MAX = 49 * 1024 * 1024, LOGINS = 20, MARK = 'cv0000000000000000';
const OPEN = new Set(['index.html', 's.js', 'studio.css', 'catalog.css', 'covesms.jpg', 'flags.png', 'lot.js']);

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

/* ---------- экраны бота: одна карточка с картинкой, кнопки меняют на ней подпись ---------- */
const ABOUT = 'Ролики-переписки для TikTok: чат, подарок, номер страны.\nВыбираете сценарий, вписываете свой ник и слова, забираете видео в 1080p без водяных знаков.';
const BACK = [{ text: '‹ Назад', callback_data: 'home' }];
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
    const m = /^\/studio\/((?:gifts\/)?[^/]*)$/.exec(path);
    if (m) {
      const uid = await whoIs(env, req), f = m[1] || 'index.html';
      if (!uid) return f === 'index.html' ? Response.redirect(url.origin + '/', 302) : json({ error: 'Студия открыта на другом устройстве или доступ закончился' }, 403);
      if (req.method === 'POST') {
        const from = req.headers.get('origin'); if (from && from !== url.origin) return json({ error: 'Нельзя' }, 403);
        if (f === 'send') return sendVideo(req, env, uid, url);
        if (f === 'ping') { await env.DB.prepare('UPDATE sessions SET seen = ? WHERE id = ?').bind(now(), await keyOf(env, cookie(req))).run(); return json({ ok: true, copy: (await plan(env)).copy > 0 && uid !== +env.ADMIN_ID, ...(uid === +env.ADMIN_ID ? { boss: 1 } : {}) }); }
      }
      if (req.method === 'GET' && f.startsWith('gifts/')) return serve(env, uid, f.slice(6), req);
      if (req.method === 'GET' && f === 'nft') return answer(env, uid, url.searchParams.get('q'));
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
    await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE at < ?').bind(t - 2 * DAY), env.DB.prepare('DELETE FROM orders WHERE done = 0 AND at < ?').bind(t - 7 * DAY), env.DB.prepare('DELETE FROM visits WHERE d < ?').bind(dayOf(t) - 120), env.DB.prepare('UPDATE videos SET file = NULL WHERE at < ? AND file IS NOT NULL').bind(t - 30 * DAY)]);
    if (p.free) return; // пока бесплатно, напоминать не о чем
    const { results } = await env.DB.prepare('SELECT id, until FROM users WHERE reminded = 0 AND until > ?1 AND until <= ?2 LIMIT 40').bind(t, t + DAY).all();
    for (const u of results) {
      await env.DB.prepare('UPDATE users SET reminded = 1 WHERE id = ?').bind(u.id).run();
      await say(env, u.id, `Доступ к студии закончится ${date(u.until)}. Продлите сейчас: дни добавятся к текущим.`, [[{ text: `Продлить на ${p.days} дн. · ${usd(p.cents)}`, callback_data: 'buy' }]]).catch(() => { });
    }
  }
};
