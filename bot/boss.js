// Команды хозяина в чате и данные для админки на сайте
import { DAY, json, dayOf, mark, apiBase, tg, say, getUser, addUser, plan, usd, date, now } from './base.js';
import { PAY, ways } from './pay.js';

export async function admin(env, origin, id, cmd, a) {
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

/* ---------- админка на сайте: только для хозяина ---------- */
export async function board(env) {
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
export async function command(env, b) {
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
export async function watch(env, id) { // бот может забрать у Telegram файл до 20 МБ; адрес с токеном наружу не отдаём
  const x = await clip(env, id); if (!x) return json({ error: 'Ролик уже удалён' }, 404); if (x.size > 20e6) return json({ error: 'Больше 20 МБ: посмотрите в чате' }, 413);
  const f = await tg(env, 'getFile', { file_id: x.file }), r = await fetch(apiBase(env).replace('/bot' + env.BOT_TOKEN + '/', '/file/bot' + env.BOT_TOKEN + '/') + f.file_path); if (!r.ok) return json({ error: 'Telegram не отдал файл' }, 502);
  return new Response(r.body, { headers: { 'content-type': 'video/mp4', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
