// Бот + вход в студию. Секреты: BOT_TOKEN, HOOK_SECRET, SIGN_KEY, ADMIN_ID, ключи оплаты CRYPTOBOT и XROCKET
import { DAY, enc, wait, json, hmac, hex, same, dayOf, rnd, mark, keyOf, cookie, apiBase, tg, say, tell, oops, botName, getUser, addUser, plan, usd, days, date, nameOf, mb, now } from './base.js';
import { PAY, ways, order, settle } from './pay.js';
import { desk } from './boss.js';
import { answer, serve, locked } from './gifts.js';
import { onUpdate, names, show, PAUSE } from './menu.js';
import { missing } from './sub.js';
import { log, take, spent, pass, fits, naked, copied, greedy, tool, sneak, TAKE } from './acts.js';
import { mine, trial, burn, friend, day, note, noted, draft, sweep, mins, shareOf, refs } from './bonus.js';
export { settle, PAY } from './pay.js';
const asked = new Map(), MAX = 49 * 1024 * 1024, LOGINS = 20, MARK = 'cv0000000000000000';
const OPEN = f => /^[\w-]+\.css$/.test(f) || ['index.html', 's.js', 'covesms.jpg', 'flags.png', 'lot.js'].includes(f);

// с чего человек зашёл: модель есть у Android, iPhone сообщает только версию iOS
function device(ua) {
  ua = ua || ''; let m;
  if (/iPhone/.test(ua)) return 'iPhone' + ((m = /OS (\d+)[_.](\d+)/.exec(ua)) ? `, iOS ${m[1]}.${m[2]}` : '');
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) { m = /Telegram-Android\/\S+ \(([^;)]+)/.exec(ua) || /Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build|\)|;)/i.exec(ua); return m && m[1] !== 'K' && m[1] !== 'wv' ? 'Android, ' + m[1].trim().slice(0, 40) : 'Android'; }
  return /Windows/.test(ua) ? 'Компьютер, Windows' : /Macintosh/.test(ua) ? 'Компьютер, Mac' : /Linux/.test(ua) ? 'Компьютер, Linux' : 'Другое';
}

/* ---------- вход: ключ лежит в cookie устройства, в адресе его нет; у человека открыт один вход ---------- */
async function whoIs(env, req, slack = 0) { // slack — сколько секунд после конца доступа ещё пускаем: досдать готовый ролик
  const c = cookie(req); if (!c) return null;
  const s = await env.DB.prepare('SELECT s.uid, u.until, COALESCE(m.bank, 0) bank, COALESCE(m.at, 0) at FROM sessions s JOIN users u ON u.id = s.uid LEFT JOIN bonus m ON m.uid = s.uid WHERE s.id = ?1 AND s.live = 1 AND s.at > ?2 AND NOT EXISTS (SELECT 1 FROM bans b WHERE b.uid = s.uid)').bind(await keyOf(env, c), now() - DAY).first();
  if (!s) return null; if (s.uid === +env.ADMIN_ID || s.until > now() - slack) return { uid: s.uid }; const p = await plan(env); if (p.free) return { uid: s.uid };
  return s.bank > 0 || (slack && s.at > now() - slack) || await trial(env, s.uid, p, s) ? { uid: s.uid, lite: true, open: p.open } : null; // lite — студия открыта на минуты из банка, часть NFT под замком
}
// почему не пустили: от этого зависит, что человек увидит в студии
const WHY = { other: 'Студия открыта на другом устройстве', end: 'Доступ закончился', mins: 'Минуты закончились', old: 'Войдите ещё раз', ban: 'Вход закрыт', sub: 'Подпишитесь на канал' };
async function reason(env, req) {
  const c = cookie(req), s = c && await env.DB.prepare('SELECT s.live, s.at, EXISTS (SELECT 1 FROM bans b WHERE b.uid = s.uid) shut, u.until, COALESCE(m.at, 0) used FROM sessions s JOIN users u ON u.id = s.uid LEFT JOIN bonus m ON m.uid = s.uid WHERE s.id = ?').bind(await keyOf(env, c)).first();
  return !s ? 'old' : s.shut ? 'ban' : !s.live ? 'other' : s.at <= now() - DAY ? 'old' : s.used > s.until ? 'mins' : 'end';
}
async function openSession(env, req, uid) {
  await env.DB.prepare('INSERT INTO visits (d, uid) VALUES (?1, ?2) ON CONFLICT DO NOTHING').bind(dayOf(now()), uid).run(); await log(env, uid, 'enter', device(req.headers.get('user-agent')));
  note(uid, await day(env, uid, await plan(env))); if ((await whoIs(env, req) || {}).uid === uid) return json({ url: '/studio/' });
  const t = now(), v = rnd(), n = (await env.DB.prepare('SELECT COUNT(*) n FROM sessions WHERE uid = ? AND at > ?').bind(uid, t - DAY).first()).n;
  if (n >= LOGINS) return json({ error: 'Слишком много входов за сутки. Доступ рассчитан на одного человека. Попробуйте завтра или напишите нам в боте: «Помощь».' }, 429);
  await env.DB.batch([env.DB.prepare('UPDATE sessions SET live = 0 WHERE uid = ?').bind(uid), env.DB.prepare('INSERT INTO sessions (id, uid, at, seen, dev) VALUES (?1, ?2, ?3, ?3, ?4)').bind(await keyOf(env, v), uid, t, device(req.headers.get('user-agent')))]);
  if (n + 1 === 10) await tell(env, `У ${uid} уже 10 входов за сутки: возможно, доступом делятся.\nЗакрыть доступ: /take ${uid}`, null, 1);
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

/* ---------- ролики: человек видит в студии строчку про копию, без неё копию не берём ---------- */
async function keepVideo(env, origin, uid, url, name, size, doc) {
  const p = await plan(env), boss = +env.ADMIN_ID, q = k => url.searchParams.get(k) || '', open = q('copy') === '1' && p.copy > 0 ? 1 : 0, id = rnd().slice(0, 16), file = doc.file_id || null, th = doc.thumbnail || doc.thumb;
  const tpl = /^[\w-]{1,40}$/.test(q('tpl')) ? q('tpl') : '', gifts = [...new Set(q('gifts').split(','))].filter(x => /^[\w-]{3,60}$/.test(x)).slice(0, 60).join(',');
  await env.DB.batch([env.DB.prepare('INSERT INTO videos (id, uid, name, size, at, file, open) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, uid, name, size, now(), file, open), env.DB.prepare('INSERT INTO made (id, tpl, gifts, thumb) VALUES (?, ?, ?, ?)').bind(id, tpl, gifts, th ? th.file_id : null)]); await log(env, uid, 'sent', id);
  if (!open || p.copy < 2 || !file || !boss || boss === uid) return;
  const u = await getUser(env, uid), N = await names(env);
  await tg(env, 'sendDocument', { chat_id: boss, document: file, caption: `Новый ролик\n${u.name || 'Без имени'} · ID ${uid}\n${Object.hasOwn(N, tpl) ? N[tpl] + ' · ' : ''}${mb(size)}`, reply_markup: { inline_keyboard: [[{ text: 'Все ролики', web_app: { url: origin + '/?to=admin' } }]] } });
}

/* ---------- видео в чат: поток идёт насквозь, в память целиком не читается. В начале запроса может ехать картинка ролика, её длина в x-pic ---------- */
const SENT = new Map(); // номер отправки: up — принимаем, full — приняли целиком, done — видео в чате. По нему повтор не присылает ролик второй раз
const sidOf = (uid, url) => { const s = url.searchParams.get('sid') || ''; return /^[0-9a-f]{16}$/.test(s) ? uid + ':' + s : ''; };
async function sendVideo(req, env, uid, url) {
  const key = sidOf(uid, url), was = key && SENT.get(key);
  if (was) { if (was.st === 'up') was.stop.abort(); await was.end; if (was.st === 'done') { await req.body?.cancel().catch(() => { }); return json({ ok: true }); } } // прошлая попытка оборвалась или ещё идёт
  const all = +(req.headers.get('content-length') || req.headers.get('x-file-size')), pic = Math.max(0, Math.floor(+req.headers.get('x-pic')) || 0), size = all - pic;
  if (!all || !req.body || size <= 0 || pic > 200e3) return json({ error: 'Пустой файл' }, 400);
  if (size > MAX) return json({ error: 'Файл больше 49 МБ. Выберите качество 720p' }, 413);
  const t = now(), r = was ? { meta: { changes: 1 } } : await env.DB.prepare('UPDATE users SET sent = ?1 WHERE id = ?2 AND sent < ?1 - 5').bind(t, uid).run();
  if (!r.meta.changes) return json({ error: 'Подождите пару секунд и попробуйте снова' }, 429);
  const name = (url.searchParams.get('name') || 'video.mp4').replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(-80), b = 'cove' + crypto.randomUUID().replace(/-/g, '');
  const f = (k, v) => `--${b}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`, part = (k, file, type) => `--${b}\r\nContent-Disposition: form-data; name="${k}"; filename="${file}"\r\nContent-Type: ${type}\r\n\r\n`;
  const head = enc.encode(f('chat_id', uid) + f('disable_content_type_detection', 'true') + f('caption', 'Готово. Сохраните видео в галерею, откройте TikTok и выберите его.') + f('reply_markup', JSON.stringify({ inline_keyboard: [[{ text: 'Открыть TikTok', url: 'https://www.tiktok.com/upload' }]] })) + (pic ? f('thumbnail', 'attach://pic') + part('pic', 'pic.jpg', 'image/jpeg') : ''));
  const mid = enc.encode((pic ? '\r\n' : '') + part('document', name, /\.mov$/i.test(name) ? 'video/quicktime' : 'video/mp4')), tail = enc.encode(`\r\n--${b}--\r\n`), total = head.length + mid.length + all + tail.length;
  const { readable, writable } = new FixedLengthStream(total), stop = new AbortController(), me = { st: 'up', at: Date.now(), stop }; let over; me.end = new Promise(ok => over = ok);
  if (key) { for (const [k, v] of SENT) if (Date.now() - v.at > 36e5) SENT.delete(k); SENT.set(key, me); }
  const pump = (async () => {
    let w = writable.getWriter(), left = pic, rest = null; await w.write(head);
    if (left) { const rd = req.body.getReader(); while (left) { const { done, value } = await rd.read(); if (done) throw new Error('запрос оборвался'); const n = Math.min(left, value.length); await w.write(value.subarray(0, n)); left -= n; if (n < value.length) rest = value.subarray(n); } rd.releaseLock(); }
    await w.write(mid); if (rest) await w.write(rest); w.releaseLock(); await req.body.pipeTo(writable, { preventClose: true }); me.st = 'full'; w = writable.getWriter(); await w.write(tail); await w.close();
  })();
  try {
    const [res] = await Promise.all([fetch(apiBase(env) + 'sendDocument', { method: 'POST', headers: { 'content-type': 'multipart/form-data; boundary=' + b, 'content-length': String(total) }, body: readable, duplex: 'half', signal: stop.signal }), pump]);
    const j = await res.json(); if (!j.ok) throw Object.assign(new Error(j.description), { code: j.error_code }); me.st = 'done';
    await keepVideo(env, url.origin, uid, url, name, size, j.result.document || j.result.video || {}).catch(e => oops(env, 'ролик в списке', e));
    return json({ ok: true });
  } catch (e) {
    if (me.st !== 'done') me.st = 'no'; if (stop.signal.aborted) return json({ error: 'Отправляем заново', again: 1 }, 409);
    oops(env, 'отправка ролика', e); await env.DB.prepare('UPDATE users SET sent = 0 WHERE id = ?').bind(uid).run();
    return e.code === 403 ? json({ error: 'Бот не может вам написать. Откройте чат с ботом, нажмите «Старт» и отправьте ещё раз', why: 'write' }, 409) : json({ error: 'Telegram не принял файл, попробуйте ещё раз', ...(!e.code || e.code === 429 || e.code >= 500 ? { again: 1 } : {}) }, 502);
  } finally { over(); }
}

/* ---------- рассылка: текст хозяин пишет в пульте, здесь отправка. state: 1 идёт, 2 готово, 3 остановлена ---------- */
let sending = false;
export async function deliver(env, origin) { // 20 писем в секунду; после перезапуска продолжаем с того, на ком остановились
  if (sending) return; sending = true; const db = (q, ...a) => env.DB.prepare(q).bind(...a);
  try {
    const p = await db('SELECT * FROM posts WHERE state = 1 ORDER BY id LIMIT 1').first(); if (!p) return;
    const live = async () => ((await db('SELECT state FROM posts WHERE id = ?', p.id).first()) || {}).state === 1, kb = p.btn ? [[{ text: p.btn, web_app: { url: origin + '/' }, style: 'danger' }]] : null;
    const one = async uid => { // 1 дошло, 0 человек закрыл бота, null рассылку остановили
      for (let n = 1; ; n++) try { await say(env, uid, p.text, kb); return 1; } catch (e) {
        if (e.code === 400 || e.code === 403) return 0; if (!e.after) oops(env, 'рассылка', e);
        await wait(e.after ? e.after * 1000 + 200 : Math.min(60, 2 * n) * 1000); if (!await live()) return null; // просит подождать или сбой сети: человека не теряем
      }
    };
    for (let { last } = p; await live();) {
      const t = Date.now(), { results: L } = await db('SELECT id FROM users u WHERE id > ? AND id <> ? AND NOT EXISTS (SELECT 1 FROM bans b WHERE b.uid = u.id) ORDER BY id LIMIT 5', last, +env.ADMIN_ID || 0).all();
      if (!L.length) { await db('UPDATE posts SET state = 2, total = sent + failed WHERE id = ? AND state = 1', p.id).run(); const z = await db('SELECT sent, failed FROM posts WHERE id = ?', p.id).first(); await tell(env, `Рассылка закончена: дошло ${z.sent}, не дошло ${z.failed}.`); return; }
      const R = await Promise.all(L.map(u => one(u.id))), n = x => R.filter(r => r === x).length, stop = R.indexOf(null); last = stop < 0 ? L.at(-1).id : stop ? L[stop - 1].id : last;
      await db('UPDATE posts SET last = ?, sent = sent + ?, failed = failed + ? WHERE id = ?', last, n(1), n(0), p.id).run(); await wait(Math.max(0, 250 - (Date.now() - t)));
    }
  } finally { sending = false; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname, asset = f => env.ASSETS.fetch(new URL('/' + f, url));
    if (path === '/tg' && req.method === 'POST') {
      if (!env.HOOK_SECRET || !same(req.headers.get('x-telegram-bot-api-secret-token') || '', env.HOOK_SECRET)) return new Response('no', { status: 403 });
      const up = await req.json();
      try { await onUpdate(env, url.origin, up); } catch (e) { if (e.code !== 403) oops(env, 'бот', e); } // 403 — человек закрыл бота, это не ошибка
      return new Response('ok');
    }
    if (path === '/' && req.method === 'GET') { const r = new Response((await asset('enter.html')).body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' } }); return r; }
    if (/^\/(hello|how\d)\.(jpg|mp4)$/.test(path) && req.method === 'GET') { const r = await asset(path.slice(1)); return new Response(r.ok ? r.body : 'Не найдено', { status: r.ok ? 200 : 404, headers: { 'content-type': !r.ok ? 'text/plain; charset=utf-8' : /mp4$/.test(path) ? 'video/mp4' : 'image/jpeg', ...(r.ok ? { 'cache-control': 'public, max-age=86400' } : {}) } }); } // картинки для чата забирает сам Telegram
    if (path === '/robots.txt' && req.method === 'GET') return new Response('# © Cove, @covesms. Все права защищены. Копировать студию и обучать на ней нейросети без разрешения нельзя.\nUser-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    if (path === '/api/copy' && req.method === 'GET') { await copied(env, url.searchParams).catch(e => oops(env, 'чужая копия', e)); return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } }); }
    const ad = /^\/admin(?:\/(.*))?$/.exec(path);
    if (ad) {
      const boss = +env.ADMIN_ID && (await whoIs(env, req) || {}).uid === +env.ADMIN_ID, f = ad[1]; if (!boss) return f ? json({ error: 'Откройте админку из бота' }, 403) : Response.redirect(url.origin + '/', 302);
      if (f === undefined) return Response.redirect(url.origin + '/admin/', 302);
      return desk(env, req, url, f);
    }
    if (path === '/api/enter' && req.method === 'POST') {
      const user = await readInit(env, await req.text());
      if (!user) return json({ bot: await botName(env) }); // вход только из Telegram
      await addUser(env, user.id, nameOf(user)).run(); const p = await plan(env); if (p.pause && user.id !== +env.ADMIN_ID) return json({ pause: p.pauseText || PAUSE });
      if (await env.DB.prepare('SELECT 1 x FROM bans WHERE uid = ?').bind(user.id).first()) return json({ error: 'Вход закрыт владельцем студии. Если это ошибка, нажмите «Помощь» в боте.', why: 'ban' }, 403);
      const need = await missing(env, user.id, p); if (need.length) return json({ subs: need.map(c => ({ title: c.title, url: c.url })) });
      const u = await getUser(env, user.id); if (!p.free && user.id !== +env.ADMIN_ID) await trial(env, user.id, p, u); note(user.id, await day(env, user.id, p)); const b = await mine(env, user.id); // серию считаем до проверки минут: она сама может их принести
      if (p.free || u.until > now() || b.bank > 0 || user.id === +env.ADMIN_ID) return openSession(env, req, user.id);
      const bot = refs(p) ? await botName(env).catch(e => oops(env, 'имя бота', e)) : ''; return json({ price: usd(p.cents), days: days(p.days), had: !!u.until, over: b.at > u.until, pay: ways(env), ...(bot ? { friend: { m: p.friend ? mins(p.friend) : '', d: p.bring ? days(p.bring) : '', url: shareOf(bot, b, p) } } : {}) });
    }
    if (path === '/api/pay' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})), user = await readInit(env, String(b.init || ''));
      if (!user || !Object.hasOwn(PAY, b.way)) return json({ error: 'Откройте студию заново из бота' }, 403);
      if ((await plan(env)).free) return json({ error: 'Сейчас студия бесплатная: закройте окно и откройте снова' }, 409);
      await addUser(env, user.id, nameOf(user)).run();
      try { const o = await order(env, user.id, b.way); await log(env, user.id, 'pay', PAY[b.way].name); return json({ url: o.url }); } catch (e) { oops(env, 'счёт', e); return json({ error: 'Счёт не создался, попробуйте другой способ' }, 502); }
    }
    const m = /^\/studio\/((?:gifts\/)?[^/]*)$/.exec(path);
    if (m) {
      const f = m[1] || 'index.html', w = await whoIs(env, req, (f === 'send' || f === 'sent') && req.method === 'POST' ? 900 : 0), uid = w && w.uid, lite = !!(w && w.lite);
      if (!uid) { if (f === 'index.html') return Response.redirect(url.origin + '/' + url.search, 302); const why = await reason(env, req); return json({ error: WHY[why], why }, 403); }
      if (req.method === 'POST') {
        const from = req.headers.get('origin'); if (from && from !== url.origin) return json({ error: 'Нельзя' }, 403);
        if (f === 'send') return sendVideo(req, env, uid, url);
        if (f === 'sent') return json({ st: (SENT.get(sidOf(uid, url)) || {}).st || 'no' }); // студия спрашивает после обрыва: дошло ли видео
        if (f === 'log') { await take(env, uid, await req.json().catch(() => null), url.origin); return json({ ok: true }); }
        if (f === 'card') { // кнопка в студии: показать в чате оплату или бонусы
          const v = (await req.json().catch(() => null) || {}).view, t = Date.now(); if (!['buy', 'bonus'].includes(v) || t - (asked.get(uid) || 0) < 4000) return json({ ok: true }); if (asked.size > 5000) asked.clear(); asked.set(uid, t);
          try { await show(env, url.origin, uid, v); return json({ ok: true }); } catch (e) { asked.delete(uid); if (e.code !== 403) oops(env, 'карточка из студии', e); return json({ error: 'Откройте чат с ботом и нажмите «Старт»' }, 409); }
        }
        if (f === 'ping') {
          const b = await req.json().catch(() => null), tpl = b && typeof b.tpl === 'string' && /^[\w-]{0,40}$/.test(b.tpl) ? b.tpl : null, key = await keyOf(env, cookie(req)), seen = env.DB.prepare('UPDATE sessions SET seen = ? WHERE id = ?').bind(now(), key);
          await env.DB.batch([spent(env, key), ...(lite ? [burn(env, uid, key)] : []), seen, ...(tpl === null ? [] : [env.DB.prepare('INSERT INTO doing (uid, tpl, at) VALUES (?1, ?2, ?3) ON CONFLICT(uid) DO UPDATE SET tpl = ?2, at = ?3').bind(uid, tpl, now())])]);
          const p = await plan(env); if ((await missing(env, uid, p)).length) return json({ error: WHY.sub, why: 'sub' }, 403);
          note(uid, await day(env, uid, p)); await friend(env, uid, p).catch(e => oops(env, 'друг', e)); const boss = uid === +env.ADMIN_ID, until = p.free || boss ? 0 : ((await getUser(env, uid)) || {}).until || 0, bank = lite ? (await mine(env, uid)).bank : 0, t = noted(uid); // left — сколько секунд осталось: студия закроется минута в минуту
          if (lite && !bank && until <= now()) return json({ error: WHY.mins, why: 'mins' }, 403);
          return json({ ok: true, ...(until > now() ? { left: until - now() } : bank ? { left: bank, lite: 1, locks: w.open > 0 ? 1 : 0 } : {}), ...(t ? { note: t } : {}), copy: p.copy > 0 && uid !== +env.ADMIN_ID, ...(uid === +env.ADMIN_ID ? { boss: 1 } : {}) });
        }
      }
      // файлы студии по одному, мимо страницы: не отдаём и показываем хозяину
      if (req.method === 'GET' && tool(req)) { await log(env, uid, 'copy', 'программа для скачивания'); await sneak(env, url.origin, uid, 'программа для скачивания сайтов'); return new Response('© Cove, @covesms. Студия открывается только из бота.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }); }
      if (req.method === 'GET' && f !== 'index.html' && (naked(req) || (f === 's.js' && !await fits(env, uid, url.searchParams.get('k'))))) { await log(env, uid, 'copy', 'открыт файл ' + f); await sneak(env, url.origin, uid, 'открывал файл студии ' + f); return new Response('© Cove, @covesms. Файлы студии отдельно не открываются.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }); }
      if (req.method === 'GET' && f.startsWith('gifts/') && greedy(env, uid, f.slice(6))) { await log(env, uid, 'copy', 'скачивал подарки подряд'); await sneak(env, url.origin, uid, `скачивал подарки подряд, больше ${TAKE} за час`); return json({ error: 'Слишком много подарков подряд. Продолжите через час' }, 429); }
      const lock = lite && req.method === 'GET' && (f === 'nft' || f.startsWith('gifts/')) ? await locked(env, w.open) : null;
      if (req.method === 'GET' && f.startsWith('gifts/')) return serve(env, uid, f.slice(6), req, lock);
      if (req.method === 'GET' && f === 'nft') return answer(env, uid, url.searchParams.get('q'), lock);
      if (req.method === 'GET' && f === 'draft') return draft(env, uid, url.searchParams.get('id'));
      if (req.method !== 'GET' || !OPEN(f)) return new Response('Не найдено', { status: 404 });
      if (f === 'index.html' && (await missing(env, uid, await plan(env))).length) return Response.redirect(url.origin + '/' + url.search, 302);
      const r = await asset(f), h = new Headers(r.headers);
      h.set('cache-control', /html|js$/.test(f) ? 'no-store' : 'private, max-age=600'); h.set('referrer-policy', 'no-referrer'); h.set('x-robots-tag', 'noindex, noai, noimageai'); h.set('x-content-type-options', 'nosniff');
      h.set('cross-origin-resource-policy', 'same-origin'); h.set('content-security-policy', "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org");
      if (f === 's.js') return new Response((await r.text()).replaceAll(MARK, await mark(env, uid)).replaceAll('cvhost.invalid', url.hostname), { status: r.status, headers: h });
      if (f === 'index.html') return new Response((await r.text()).replace('src="s.js"', `src="s.js?k=${await pass(env, uid)}"`), { status: r.status, headers: h });
      return new Response(r.body, { status: r.status, headers: h });
    }
    return new Response('Не найдено', { status: 404 });
  },
  // раз в час: напоминание за сутки до конца, один раз
  async scheduled(ev, env) {
    const t = now(), p = await plan(env);
    await settle(env, env.PUBLIC_URL || '', DAY);
    await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE at < ?').bind(t - 2 * DAY), env.DB.prepare('DELETE FROM orders WHERE done = 0 AND at < ?').bind(t - 7 * DAY), env.DB.prepare('DELETE FROM visits WHERE d < ?').bind(dayOf(t) - 120), env.DB.prepare('UPDATE videos SET file = NULL WHERE at < ? AND file IS NOT NULL').bind(t - 30 * DAY), env.DB.prepare('UPDATE made SET thumb = NULL WHERE thumb IS NOT NULL AND id IN (SELECT id FROM videos WHERE file IS NULL)'), env.DB.prepare('DELETE FROM doing WHERE at < ?').bind(t - 2 * DAY), env.DB.prepare('DELETE FROM acts WHERE at < ?').bind(t - 30 * DAY), env.DB.prepare('DELETE FROM times WHERE d < ?').bind(dayOf(t) - 120), sweep(env, t)]);
    if (p.free) return; // пока бесплатно, напоминать не о чем
    const { results } = await env.DB.prepare('SELECT id, until FROM users WHERE reminded = 0 AND until > ?1 AND until <= ?2 LIMIT 40').bind(t, t + DAY).all();
    for (const u of results) {
      await env.DB.prepare('UPDATE users SET reminded = 1 WHERE id = ?').bind(u.id).run();
      await say(env, u.id, `Доступ к студии закончится ${date(u.until)}. Продлите сейчас: дни добавятся к текущим.`, [[{ text: `Продлить на ${days(p.days)} · ${usd(p.cents)}`, callback_data: 'buy' }]]).catch(() => { });
    }
  }
};
