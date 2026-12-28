// Хозяин: команды в чате и пульт на сайте (/admin/)
import { DAY, json, dayOf, mark, apiBase, tg, say, getUser, addUser, plan, usd, date, now, botName, span } from './base.js';
import { addSub, delSub, setSub } from './sub.js';
import { empty, stats, about, mins } from './bonus.js';
import { PAY, ways } from './pay.js';

const H3 = 3 * 3600, LIVE = 130, KEEP = 60; // KEEP — столько дней посещения хранились раньше, теперь дольше (см. scheduled); старше этого пустой день может значить «стёрто»; сутки считаем по Москве; студия отмечается раз в минуту, 130 с тишины — человек ушёл
const all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results, one = (env, q, ...a) => env.DB.prepare(q).bind(...a).first(), run = (env, q, ...a) => env.DB.prepare(q).bind(...a).run();
const set = (env, k, v) => run(env, 'INSERT INTO settings (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2', k, String(v));
const daysOf = n => { const x = n % 100, y = n % 10; return n + ' ' + (x > 10 && x < 20 ? 'дней' : y === 1 ? 'день' : y > 1 && y < 5 ? 'дня' : 'дней'); };

// названия сценариев кладёт сборка. Здесь и те, которых в студии уже нет: старые ролики и лента на них ссылаются
let NAMES = null;
async function names(env) {
  if (NAMES) return NAMES;
  let o = {}; try { const r = await env.ASSETS.fetch(new URL('https://studio/was.json')); if (r.ok) o = await r.json(); } catch (e) { console.error('names', e.message); }
  if (Object.keys(o).length) NAMES = o; return o;
}

/* ---------- действия, общие для чата и пульта ---------- */
const LIMIT = 1440, OPEN = [10, 25, 50, 0]; // минут за раз не больше суток; сколько NFT можно открыть без доступа, 0 — все
const UNIT = { m: [60, 5256000], h: [3600, 87600], d: [DAY, 3650] }; // минуты, часы, дни: сколько это секунд и сколько можно за раз
const unitOf = s => /^(м|m|мин.*)$/i.test(s) ? 'm' : /^(ч|h|час.*)$/i.test(s) ? 'h' : /^(|д|d|дн.*|день)$/i.test(s) ? 'd' : '';
async function give(env, uid, secs) { // напоминание «закончится завтра» нужно только тем, у кого больше суток
  await env.DB.batch([addUser(env, uid), env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = (MAX(until, ?1) + ?2 - ?1 <= 86400) WHERE id = ?3').bind(now(), secs, uid)]);
  await say(env, uid, `Вам выдали доступ на ${span(secs)}. Нажмите /start`).catch(() => { });
}
async function refund(env, uid) { // отменяет последнюю оплату и срезает срок; деньги бот не отправляет
  const o = await one(env, 'SELECT * FROM orders WHERE uid = ? AND done = 1 ORDER BY paid DESC LIMIT 1', uid); if (!o) return null;
  await env.DB.batch([env.DB.prepare('UPDATE users SET until = MAX(0, until - ?1) WHERE id = ?2').bind(o.days * DAY, uid), env.DB.prepare('UPDATE orders SET done = 2 WHERE id = ?').bind(o.id)]);
  return `Оплата отменена, доступ сокращён на ${daysOf(o.days)}. Сами деньги (${usd(o.cents)}) переведите человеку вручную в ${PAY[o.prov].name}: бот деньги не отправляет.`;
}
async function leak(env, m) { for (const u of await all(env, 'SELECT id, name FROM users')) if (await mark(env, u.id) === m) return u; return null; }

export async function admin(env, origin, id, cmd, a) {
  const num = i => (/^\d+$/.test(a[i] || '') ? +a[i] : 0);
  if (cmd === '/admin') {
    const p = await plan(env), t = now(), q = await one(env, 'SELECT (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM users WHERE until > ?1) a, (SELECT COUNT(*) FROM orders WHERE done = 1) n, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1) s, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1 AND paid > ?2) w', t, t - 7 * DAY);
    return say(env, id, `Людей в боте: ${q.u}\nС доступом сейчас: ${q.a}\nОплат: ${q.n} на ${usd(q.s)}\nЗа 7 дней: ${usd(q.w)}\n\nРежим: ${p.free ? 'бесплатно для всех' : 'платно'}\nЦена: ${usd(p.cents)} за ${p.days} дн.\nОплата: ${ways(env).map(x => x.name).join(', ') || 'не подключена'}\n\n/paid — сделать платной\n/free — сделать бесплатной\n/price 0.5 — сменить цену в долларах\n/cryptobot КЛЮЧ — подключить CryptoBot\n/xrocket КЛЮЧ — подключить xRocket\n/days 7 — сменить срок\n/give ID 30м — выдать доступ: 30м, 2ч или 7д\n/sub @канал — обязательная подписка\n/take ID — забрать доступ\n/refund ID — отменить последнюю оплату\n/last — последние оплаты\n/online — кто сейчас в студии и с чего\n/who — у кого много входов\n/leak метка — чья копия студии`, [[{ text: 'Открыть админку', web_app: { url: origin + '/?to=admin' }, style: 'primary' }]]);
  }
  if (cmd === '/free' || cmd === '/paid') {
    await set(env, 'free', cmd === '/free' ? 1 : 0);
    const p = await plan(env); return say(env, id, p.free ? 'Студия бесплатная для всех.' : `${ways(env).length ? `Студия платная: ${usd(p.cents)} за ${p.days} дн. Войти теперь могут только те, кто купил или кому вы выдали доступ.` : 'Войти теперь могут только те, кому вы выдали доступ: /give ID 30м. Чтобы люди покупали его сами, подключите оплату:\n/cryptobot КЛЮЧ\n/xrocket КЛЮЧ'}${p.trial ? `\n\nНовичкам — ${mins(p.trial)} на пробу, потом студия закроется. Выключить: /trial 0` : ''}\n\nВернуть бесплатный режим: /free`);
  }
  if (cmd === '/price' || cmd === '/days') {
    const price = cmd === '/price', v = price ? Math.round(+(a[0] || '').replace(',', '.').replace('$', '') * 100) : num(0);
    if (!(v >= (price ? 10 : 1) && v <= (price ? 100000 : 365))) return say(env, id, price ? 'Напишите цену в долларах от 0.1 до 1000, например: /price 0.5' : 'Напишите число от 1 до 365, например: /days 7');
    await set(env, price ? 'cents' : 'days', v);
    const p = await plan(env); return say(env, id, `Готово: ${usd(p.cents)} за ${p.days} дн.`);
  }
  if (cmd === '/give') {
    const uid = num(0), m = /^(\d{1,8})\s*(\p{L}*)\.?$/u.exec(a.slice(1).join(' ').trim()), u = m && unitOf(m[2]), n = m ? +m[1] : 0; if (!uid || !u || !n || n > UNIT[u][1]) return say(env, id, 'Напишите ID и срок:\n/give 123456789 30м\n/give 123456789 2ч\n/give 123456789 7д\n\nСвой ID человек узнаёт командой /id');
    await give(env, uid, n * UNIT[u][0]); return say(env, id, `Доступ выдан на ${span(n * UNIT[u][0])}, до ${date((await getUser(env, uid)).until)}${(await plan(env)).free ? '\n\nСейчас студия бесплатная для всех, поэтому срок пока ни на что не влияет. Пускать только с доступом: /paid' : ''}`);
  }
  if (cmd === '/sub') {
    const p = await plan(env), q = a.join(' '); if (/^(off|выкл)/i.test(q)) { await setSub(env, false); return say(env, id, 'Подписка больше не обязательна: студия пускает всех.'); }
    if (q) { const c = await addSub(env, p, q); return say(env, id, c.error || `Готово. Без подписки на «${c.title}» студия не откроется. Вас это не касается.\n\nВыключить: /sub off`); }
    return say(env, id, `${p.sub && p.subs.length ? 'Студия пускает только подписчиков:\n' + p.subs.map(c => `• ${c.title}, ${c.url}`).join('\n') + '\n\nВыключить: /sub off' : 'Подписка сейчас не обязательна.'}\n\nДобавить канал:\n1. Сделайте бота админом канала\n2. Напишите /sub @канал`);
  }
  if (cmd === '/trial' || cmd === '/friend') { // минуты новичку и за друга
    const k = cmd.slice(1), n = /^\d{1,4}$/.test(a[0] || '') ? +a[0] : -1; if (n < 0 || n > LIMIT) return say(env, id, `${k === 'trial' ? 'Сколько минут бесплатно получает новичок' : 'Сколько минут получают друг и тот, кто его позвал'}. Пример: ${cmd} 30. Не больше ${LIMIT} за раз. Выключить: ${cmd} 0`);
    await set(env, k, n); return say(env, id, `${k === 'trial' ? 'Новичку' : 'За друга'}: ${n ? mins(n) : 'минут не даём'}${(await plan(env)).free ? '\n\nСейчас студия бесплатная для всех. Минуты понадобятся, когда вы включите «Только с доступом».' : ''}`);
  }
  if (cmd === '/bring') { // дни доступа тому, чей друг купил
    const n = /^\d{1,2}$/.test(a[0] || '') ? +a[0] : -1; if (n < 0 || n > 30) return say(env, id, 'Сколько дней доступа получает тот, чей друг впервые купил доступ. Пример: /bring 1. Не больше 30. Выключить: /bring 0');
    await set(env, 'bring', n); return say(env, id, `За покупку друга: ${n ? days(n) + ' доступа' : 'ничего не даём'}`);
  }
  if (cmd === '/take') {
    const uid = num(0); if (!uid) return say(env, id, 'Пример: /take 123456789');
    const r = await run(env, 'UPDATE users SET until = 0 WHERE id = ?', uid); if (r.meta.changes) await empty(env, uid);
    return say(env, id, r.meta.changes ? 'Доступ закрыт' : 'Такого человека нет в боте');
  }
  if (cmd === '/refund') { const uid = num(0); return say(env, id, uid ? await refund(env, uid) || 'Оплат для возврата нет' : 'Пример: /refund 123456789'); }
  if (cmd === '/online') {
    const t = now(), L = await seen(env, t - DAY), N = await names(env), on = L.filter(x => x.live && x.seen > t - LIVE), day = new Map(); for (const x of L) if (!day.has(x.uid)) day.set(x.uid, (x.dev || 'Другое').split(',')[0]);
    const kinds = {}; for (const k of day.values()) kinds[k] = (kinds[k] || 0) + 1;
    return say(env, id, `Сейчас в студии: ${on.length}\n${on.slice(0, 30).map(x => `• ${x.name || x.uid} — ${x.dev || 'Другое'}${N[x.tpl] ? ` — «${N[x.tpl]}»` : ''}`).join('\n')}${on.length > 30 ? `\n…и ещё ${on.length - 30}` : ''}\n\nЗа сутки: ${day.size}\n${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `• ${k}: ${n}`).join('\n')}`);
  }
  if (cmd === '/who') {
    const L = await all(env, 'SELECT s.uid, u.name, COUNT(*) n FROM sessions s LEFT JOIN users u ON u.id = s.uid WHERE s.at > ? GROUP BY s.uid ORDER BY n DESC LIMIT 10', now() - DAY);
    return say(env, id, 'Входы за сутки:\n' + (L.map(x => `${x.n} · ${x.name || ''} ${x.uid}`).join('\n') || 'пока нет'));
  }
  if (cmd === '/leak') {
    const u = await leak(env, a[0]);
    return say(env, id, u ? `Это копия ${u.name || ''} (${u.id})\nЗакрыть доступ: /take ${u.id}` : 'Метка не найдена. Она выглядит как cv и 16 знаков, искать её надо в файле s.js');
  }
  if (cmd === '/last') {
    const L = await all(env, 'SELECT p.*, u.name FROM orders p LEFT JOIN users u ON u.id = p.uid WHERE p.done > 0 ORDER BY p.paid DESC LIMIT 15');
    return say(env, id, L.map(p => `${date(p.paid)} · ${usd(p.cents)} · ${PAY[p.prov].name} · ${p.name || ''} ${p.uid}${p.done === 2 ? ' · отменена' : ''}`).join('\n') || 'Оплат пока нет');
  }
  return false;
}

/* ---------- пульт: что показать ---------- */
const seen = (env, from) => all(env, 'SELECT s.uid, s.dev, s.at, s.seen, s.live, u.name, g.tpl FROM sessions s LEFT JOIN users u ON u.id = s.uid LEFT JOIN doing g ON g.uid = s.uid WHERE s.seen > ? ORDER BY s.seen DESC LIMIT 5000', from);
const VID = "SELECT v.id, v.uid, v.name, v.size, v.at, v.open, v.open = 1 AND v.file IS NOT NULL has, u.name who, m.tpl, m.gifts, v.open = 1 AND v.file IS NOT NULL AND m.thumb IS NOT NULL pic FROM videos v LEFT JOIN users u ON u.id = v.uid LEFT JOIN made m ON m.id = v.id";
const gifts = s => [...new Set(String(s || '').match(/[a-z0-9]+(?:-[a-z0-9]+)*/gi) || [])]; // «a,b» или JSON — всё равно
const vid = v => ({ ...v, gifts: gifts(v.gifts).slice(0, 6) });
const REACH = 'SELECT COUNT(*) n FROM users u WHERE u.id <> ?1 AND NOT EXISTS (SELECT 1 FROM bans b WHERE b.uid = u.id)'; // кому уйдёт рассылка
const texts = async env => Object.fromEntries((await all(env, "SELECT k, v FROM settings WHERE k IN ('pause', 'pauseText', 'hello', 'quick')")).map(r => [r.k, r.v]));

// то, что меняется на глазах: страница спрашивает раз в 10 секунд
async function live(env) {
  const t = now(), d = dayOf(t), d0 = d * DAY - H3, ago = t - DAY, [n, before, list, post, vid1] = await Promise.all([
    one(env, `SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM videos) videos, (SELECT COUNT(*) FROM visits WHERE d = ?1) today, (SELECT COUNT(*) FROM visits WHERE d = ?1 - 1) todayY,
      (SELECT COUNT(*) FROM videos WHERE at >= ?2) made, (SELECT COUNT(*) FROM videos WHERE at >= ?2 - 86400 AND at < ?2) madeY, (SELECT COUNT(*) FROM videos WHERE at >= ?2 - 86400 AND at <= ?3) madeT,
      (SELECT COUNT(*) FROM asks WHERE answered = 0) asks, (SELECT COALESCE(MAX(id), 0) FROM asks) lastAsk, (SELECT MAX(seen) FROM sessions) seen, (SELECT v FROM settings WHERE k = 'pause') pause, (SELECT COALESCE(MAX(id), 0) FROM acts) lastAct, (SELECT COALESCE(AVG(s), 0) FROM times WHERE d = ?1 AND s > 30) mean`, d, d0, ago),
    // у посещений нет времени, но строки лежат по порядку прихода: последний, чей вход точно был до этого часа, — граница
    one(env, `SELECT (SELECT COUNT(*) FROM visits WHERE d = ?1 AND rowid <= (SELECT MAX(v.rowid) FROM visits v JOIN sessions s ON s.uid = v.uid AND s.at BETWEEN ?2 AND ?3 WHERE v.d = ?1)) today,
      (SELECT COUNT(*) FROM users WHERE created >= ?2 + 86400) fresh, (SELECT COUNT(*) FROM users WHERE created >= ?2 AND created < ?2 + 86400) freshY, (SELECT COUNT(*) FROM users WHERE created >= ?2 AND created <= ?3) freshT`, d - 1, d0 - DAY, ago),
    all(env, 'SELECT s.uid, s.dev, u.name, g.tpl, g.uid IS NOT NULL busy, (SELECT json_array(a.k, a.v, a.n, a.at) FROM acts a WHERE a.uid = s.uid ORDER BY a.id DESC LIMIT 1) act FROM sessions s LEFT JOIN users u ON u.id = s.uid LEFT JOIN doing g ON g.uid = s.uid WHERE s.live = 1 AND s.seen > ?1 AND s.uid <> ?2 ORDER BY s.at DESC LIMIT 200', t - LIVE, +env.ADMIN_ID),
    one(env, 'SELECT id, at, text, btn, total, sent, failed, state FROM posts WHERE state = 1 ORDER BY id DESC LIMIT 1'),
    one(env, 'SELECT id FROM videos ORDER BY at DESC, id DESC LIMIT 1')]);
  const who = list.length ? null : await one(env, 'SELECT s.uid, s.seen, u.name FROM sessions s LEFT JOIN users u ON u.id = s.uid WHERE s.uid <> ? ORDER BY s.seen DESC LIMIT 1', +env.ADMIN_ID);
  return { t, day: d, me: +env.ADMIN_ID, on: list.length, online: list.slice(0, 60).map(x => ({ ...x, act: x.act ? JSON.parse(x.act) : null })), lastAct: n.lastAct, mean: Math.round(n.mean), recent: who, users: n.users, videos: n.videos, today: n.today, made: n.made, fresh: before.fresh, was: { today: [before.today, n.todayY], fresh: [before.freshT, before.freshY], made: [n.madeT, n.madeY] }, asks: n.asks, lastAsk: n.lastAsk, lastVid: vid1 ? vid1.id : '', pause: +n.pause === 1, post };
}

export async function board(env, span) {
  const N = [14, 30, 90].includes(span) ? span : 14, L = await live(env), t = L.t, d = L.day, d1 = d - N + 1, from = d1 * DAY - H3, [first, vd, md, hv, hu, hs, who, whoWas, made, path, ses, last, money, p] = await Promise.all([
    one(env, 'SELECT (SELECT MIN(created) FROM users) born, (SELECT MIN(d) FROM visits) kept'),
    all(env, 'SELECT d, COUNT(*) n FROM visits WHERE d > ? GROUP BY d', d - N), all(env, 'SELECT (at + 10800) / 86400 d, COUNT(*) n FROM videos WHERE at >= ? GROUP BY 1', from - N * DAY),
    all(env, 'SELECT (at + 10800) / 3600 % 24 h, COUNT(*) n FROM videos WHERE at > ? GROUP BY 1', t - N * DAY), all(env, 'SELECT (created + 10800) / 3600 % 24 h, COUNT(*) n FROM users WHERE created > ? GROUP BY 1', t - N * DAY), all(env, 'SELECT (at + 10800) / 3600 % 24 h, COUNT(*) n FROM sessions WHERE at > ? GROUP BY 1', t - 2 * DAY),
    one(env, 'SELECT COUNT(DISTINCT uid) n FROM visits WHERE d > ?', d - N), one(env, 'SELECT COUNT(DISTINCT uid) n FROM visits WHERE d > ?1 - ?2 AND d <= ?1', d - N, N),
    all(env, 'SELECT m.tpl, m.gifts FROM videos v JOIN made m ON m.id = v.id WHERE v.at >= ? LIMIT 50000', from),
    one(env, `SELECT COUNT(*) came, COALESCE(SUM(u.id IN (SELECT uid FROM visits WHERE d >= ?2) OR EXISTS (SELECT 1 FROM videos v WHERE v.uid = u.id)), 0) saw, COALESCE(SUM(EXISTS (SELECT 1 FROM videos v WHERE v.uid = u.id)), 0) did FROM users u WHERE u.created >= ?1`, from, d1),
    seen(env, t - 2 * DAY), all(env, VID + ' ORDER BY v.at DESC, v.id DESC LIMIT 8'),
    one(env, 'SELECT COALESCE(SUM(cents), 0) money, COALESCE(SUM(CASE WHEN paid > ? THEN cents END), 0) week FROM orders WHERE done = 1', t - 7 * DAY), plan(env)]);
  const by = (l, i) => +(l.find(x => Math.floor(x.d) === i) || { n: 0 }).n, sum = a => a.reduce((x, y) => x + y, 0), born = first.born ? dayOf(first.born) : d, kept = first.kept ?? d, lost = i => i >= born && i < kept && i < d - KEEP; // день, записи о котором уже стёрты, — это не ноль
  const len = Math.max(14, Math.min(N, d - born + 1)), hours = Array.from({ length: 24 }, (_, h) => sum([hv, hu, hs].map(l => +(l.find(x => Math.floor(x.h) === h) || { n: 0 }).n))), full = d - 2 * N + 1; // full — с этого дня нужны данные, чтобы сравнить с прошлым сроком
  const devs = new Map(), kinds = {}, models = {}; for (const x of ses) if (!devs.has(x.uid)) devs.set(x.uid, x.dev || 'Другое'); for (const k of devs.values()) { const a = k.split(',')[0]; kinds[a] = (kinds[a] || 0) + 1; models[k] = (models[k] || 0) + 1; }
  const T = {}, G = {}, top = o => Object.entries(o).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)); for (const m of made) { T[m.tpl || ''] = (T[m.tpl || ''] || 0) + 1; for (const g of gifts(m.gifts)) G[g] = (G[g] || 0) + 1; }
  const row = i => ({ d: i, videos: by(md, i), people: lost(i) ? null : by(vd, i) }), list = Array.from({ length: len }, (_, i) => row(d - len + 1 + i)), vids = sum(md.filter(x => Math.floor(x.d) >= d1).map(x => +x.n));
  return { ...L, span: N, born, days: list, sum: { people: who.n, videos: vids, peopleWas: born <= full && !lost(full) ? whoWas.n : null, videosWas: born <= full ? sum(md.map(x => +x.n)) - vids : null }, hours, tpls: top(T).slice(0, 20), gifts: top(G).slice(0, 12), known: made.length, path, kinds, models: top(models).slice(0, 12), vids: last.map(vid), plan: p, ...money, names: await names(env) };
}

const page = q => Math.min(1e6, Math.max(0, parseInt(q.get('from'), 10) || 0)), idOf = v => { const n = +v; return Number.isSafeInteger(n) && n > 0 ? n : 0; };
// кириллицу LIKE без учёта регистра не ищет, поэтому имена сверяем сами
async function find(env, s) {
  s = s.trim().toLowerCase().slice(0, 60); if (!s) return null; const b = s.replace(/^@/, '');
  return JSON.stringify((await all(env, 'SELECT id, name FROM users LIMIT 100000')).filter(u => { const x = ((u.name || '') + ' ' + u.id).toLowerCase(); return x.includes(s) || (b && x.includes(b)); }).map(u => u.id));
}
const SORT = { last: 'last DESC, u.created DESC, u.id', fresh: 'u.created DESC, u.id', made: 'made DESC, last DESC, u.id' };
async function people(env, q) {
  const t = now(), from = page(q), f = q.get('f') || '', ids = await find(env, q.get('q') || ''), w = [], a = [];
  if (ids) { w.push('u.id IN (SELECT value FROM json_each(?))'); a.push(ids); }
  if (f === 'on') { w.push('u.id <> ? AND EXISTS (SELECT 1 FROM sessions s WHERE s.uid = u.id AND s.live = 1 AND s.seen > ?)'); a.push(+env.ADMIN_ID, t - LIVE); }
  if (f === 'made') w.push('m.n > 0');
  if (f === 'fresh') { w.push('u.created > ?'); a.push(t - 7 * DAY); }
  if (f === 'paid') { w.push('u.until > ?'); a.push(t); }
  if (f === 'shut') w.push('b.uid IS NOT NULL');
  if (f === 'many') { w.push('(SELECT COUNT(*) FROM sessions s WHERE s.uid = u.id AND s.at > ?) >= 10'); a.push(t - DAY); }
  const L = await all(env, `SELECT u.id, u.name, u.until, u.created, COALESCE(x.d, 0) last, COALESCE(m.n, 0) made, b.uid IS NOT NULL shut FROM users u LEFT JOIN (SELECT uid, MAX(d) d FROM visits GROUP BY uid) x ON x.uid = u.id LEFT JOIN (SELECT uid, COUNT(*) n FROM videos GROUP BY uid) m ON m.uid = u.id LEFT JOIN bans b ON b.uid = u.id${w.length ? ' WHERE ' + w.join(' AND ') : ''} ORDER BY ${SORT[Object.hasOwn(SORT, q.get('s')) ? q.get('s') : 'last']} LIMIT 41 OFFSET ?`, ...a, from), rows = L.slice(0, 40), dev = new Map();
  for (const s of await all(env, 'SELECT s.uid, s.dev, s.seen, s.live, g.tpl FROM sessions s LEFT JOIN doing g ON g.uid = s.uid WHERE s.uid IN (SELECT value FROM json_each(?)) ORDER BY s.seen DESC LIMIT 2000', JSON.stringify(rows.map(u => u.id)))) if (!dev.has(s.uid)) dev.set(s.uid, s);
  const out = { t, day: dayOf(t), me: +env.ADMIN_ID, more: L.length > 40, rows: rows.map(u => { const s = dev.get(u.id), on = !!(s && s.live && s.seen > t - LIVE); return { ...u, on, dev: s ? s.dev : '', seen: s ? s.seen : 0, ...(on ? { tpl: s.tpl } : {}) }; }) };
  if (!from) out.n = await one(env, 'SELECT (SELECT COUNT(*) FROM users) "all", (SELECT COUNT(DISTINCT uid) FROM sessions WHERE live = 1 AND seen > ?1 AND uid <> ?5) "on", (SELECT COUNT(DISTINCT uid) FROM videos) made, (SELECT COUNT(*) FROM users WHERE created > ?2) fresh, (SELECT COUNT(*) FROM users WHERE until > ?3) paid, (SELECT COUNT(*) FROM bans) shut, (SELECT COUNT(*) FROM (SELECT uid FROM sessions WHERE at > ?4 GROUP BY uid HAVING COUNT(*) >= 10)) many', t - LIVE, t - 7 * DAY, t, t - DAY, +env.ADMIN_ID);
  return out;
}
async function videos(env, q) {
  const from = page(q), uid = idOf(q.get('uid')), tpl = q.get('tpl'), ids = uid ? null : await find(env, q.get('q') || ''), w = [], a = [];
  if (uid) { w.push('v.uid = ?'); a.push(uid); }
  if (ids) { w.push('v.uid IN (SELECT value FROM json_each(?))'); a.push(ids); }
  if (tpl === '-') w.push("m.id IS NOT NULL AND COALESCE(m.tpl, '') = ''"); else if (tpl) { w.push('m.tpl = ?'); a.push(tpl.slice(0, 40)); }
  const L = await all(env, `${VID}${w.length ? ' WHERE ' + w.join(' AND ') : ''} ORDER BY v.at DESC, v.id DESC LIMIT 31 OFFSET ?`, ...a, from), out = { t: now(), me: +env.ADMIN_ID, more: L.length > 30, rows: L.slice(0, 30).map(vid) };
  if (!from) { out.tpls = await all(env, "SELECT COALESCE(tpl, '') tpl, COUNT(*) n FROM made GROUP BY 1 ORDER BY n DESC LIMIT 80"); if (uid) out.who = await one(env, 'SELECT id, name FROM users WHERE id = ?', uid); }
  return out;
}
async function person(env, id) {
  const t = now(), u = await one(env, 'SELECT u.id, u.name, u.until, u.created, b.at shut FROM users u LEFT JOIN bans b ON b.uid = u.id WHERE u.id = ?', id); if (!u) return null;
  const bonus = await about(env, id), [spent, feed, vis, ses, tpl, n, vids, asks, pays] = await Promise.all([one(env, 'SELECT COALESCE(SUM(s), 0) "all", COALESCE(SUM(CASE WHEN d = ? THEN s END), 0) day FROM times WHERE uid = ?', dayOf(t), id), acts(env, new URLSearchParams({ uid: id }), 40),
    one(env, 'SELECT COUNT(*) days, MAX(d) last FROM visits WHERE uid = ?', id), all(env, 'SELECT dev, at, seen, live FROM sessions WHERE uid = ? ORDER BY seen DESC LIMIT 60', id), one(env, 'SELECT tpl, at FROM doing WHERE uid = ?', id), one(env, 'SELECT COUNT(*) n FROM videos WHERE uid = ?', id),
    all(env, VID + ' WHERE v.uid = ? ORDER BY v.at DESC, v.id DESC LIMIT 12', id), all(env, `${ASK} WHERE a.uid = ? ORDER BY a.at DESC, a.id DESC LIMIT 30`, id), all(env, 'SELECT id, cents, days, paid, prov, done FROM orders WHERE uid = ? AND done > 0 ORDER BY paid DESC LIMIT 20', id)]);
  const devs = []; for (const s of ses) if (!devs.some(x => x.dev === s.dev)) devs.push({ dev: s.dev || 'Другое', seen: s.seen });
  return { t, day: dayOf(t), me: id === +env.ADMIN_ID, ...u, days: vis.days, last: vis.last || 0, bonus, seen: ses.length ? ses[0].seen : 0, on: ses.some(s => s.live && s.seen > t - LIVE), tpl: tpl ? tpl.tpl || '' : null, spent, feed, logins: ses.filter(s => s.at > t - DAY).length, devs, made: n.n, vids: vids.map(vid), asks, pays: pays.map(o => ({ ...o, prov: PAY[o.prov] ? PAY[o.prov].name : o.prov })) };
}
/* ---------- лента: кто что делает. from — старше этой записи, after — новее ---------- */
const SORTS = { video: ['make', 'made', 'sent', 'stop', 'fail', 'save', 'share', 'tiktok'], err: ['err', 'fail'], copy: ['copy', 'leak'], bot: ['bot', 'pay', 'paid', 'bonus'] };
export async function acts(env, q, lim = 200) {
  const uid = idOf(q.get('uid')), from = idOf(q.get('from')), after = parseInt(q.get('after'), 10), f = q.get('f') || '', w = [], a = [], t = now(), fresh = Number.isSafeInteger(after) && after >= 0;
  if (uid) { w.push('a.uid = ?'); a.push(uid); } if (from) { w.push('a.id < ?'); a.push(from); } if (fresh) { w.push('a.id > ?'); a.push(after); }
  if (Object.hasOwn(SORTS, f)) { w.push('a.k IN (SELECT value FROM json_each(?))'); a.push(JSON.stringify(SORTS[f])); }
  const L = await all(env, `SELECT a.id, a.uid, a.at, a.k, a.v, a.n${uid ? '' : ', u.name who'} FROM acts a${uid ? '' : ' LEFT JOIN users u ON u.id = a.uid'}${w.length ? ' WHERE ' + w.join(' AND ') : ''} ORDER BY a.id DESC LIMIT ?`, ...a, lim + 1), rows = L.slice(0, lim), ids = rows.filter(x => x.k === 'sent').map(x => x.v);
  const out = { t, rows, more: L.length > lim, vids: ids.length ? (await all(env, VID + ' WHERE v.id IN (SELECT value FROM json_each(?))', JSON.stringify(ids))).map(vid) : [] };
  if (!uid && !from && !fresh) { const n = Object.fromEntries((await all(env, 'SELECT k, COUNT(*) n FROM acts WHERE at > ? GROUP BY k', t - DAY)).map(x => [x.k, x.n])); out.n = Object.fromEntries(Object.entries(SORTS).map(([k, l]) => [k, l.reduce((s, x) => s + (n[x] || 0), 0)])); }
  return out;
}
// kind = 'out' — хозяин написал первым: в списке вопросов таких нет, в карточке человека они видны
const ASK = 'SELECT a.id, a.uid, a.at, a.text, a.kind, a.file IS NOT NULL file, a.answer, a.answered, u.name who, EXISTS (SELECT 1 FROM bans b WHERE b.uid = a.uid) shut FROM asks a LEFT JOIN users u ON u.id = a.uid';
async function asks(env, q) {
  const from = page(q), old = q.get('of') === 'old', L = await all(env, `${ASK} WHERE ${old ? "a.answered > 0 AND COALESCE(a.kind, '') <> 'out' ORDER BY a.answered DESC, a.id DESC" : 'a.answered = 0 ORDER BY a.at DESC, a.id DESC'} LIMIT 31 OFFSET ?`, from), s = await texts(env);
  return { t: now(), more: L.length > 30, rows: L.slice(0, 30), quick: quick(s.quick), n: await one(env, "SELECT SUM(answered = 0) wait, SUM(answered > 0 AND COALESCE(kind, '') <> 'out') old FROM asks") };
}
const QUICK = ['Закройте студию и откройте снова: должно помочь.', 'Пришлите, пожалуйста, скриншот. Посмотрим, что случилось.', 'Спасибо, увидели. Уже исправляем.', 'Готово, исправили. Проверьте ещё раз.'];
const quick = v => { try { const l = JSON.parse(v); if (Array.isArray(l)) return l.filter(x => typeof x === 'string' && x).slice(0, 6); } catch (e) { } return QUICK; };
async function more(env) {
  const t = now(), [copies, s, p, posts, outs, pays, n, reach, size] = await Promise.all([all(env, 'SELECT c.host, c.uid, c.at, c.n, u.name who FROM copies c LEFT JOIN users u ON u.id = c.uid ORDER BY c.at DESC LIMIT 30'), texts(env), plan(env), all(env, 'SELECT id, at, text, btn, total, sent, failed, state FROM posts ORDER BY id DESC LIMIT 20'), all(env, 'SELECT at, till FROM outages ORDER BY at DESC LIMIT 20'),
    all(env, 'SELECT o.uid, o.cents, o.days, o.paid, o.prov, o.done, u.name FROM orders o LEFT JOIN users u ON u.id = o.uid WHERE o.done > 0 ORDER BY o.paid DESC LIMIT 50'),
    one(env, 'SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM videos) videos, (SELECT COUNT(*) FROM users WHERE until > ?1) paid, (SELECT COUNT(*) FROM orders WHERE done = 1) pays, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1) money, (SELECT COALESCE(SUM(cents), 0) FROM orders WHERE done = 1 AND paid > ?2) week, (SELECT COALESCE(SUM(till - at), 0) FROM outages WHERE at > ?3) down', t, t - 7 * DAY, t - 30 * DAY),
    one(env, REACH, +env.ADMIN_ID), one(env, 'SELECT page_count * page_size n FROM pragma_page_count(), pragma_page_size()').catch(() => null)]);
  const log = (Array.isArray(env.LOG) ? env.LOG : []).slice(-50).reverse().map(x => ({ at: +x.at || 0, where: String(x.where || '').slice(0, 60), text: String(x.text || '').replaceAll(env.BOT_TOKEN, '***').slice(0, 400) }));
  return { t, copies, plan: p, bonus: await stats(env), ways: ways(env).map(w => w.name), pause: +s.pause === 1, pauseText: s.pauseText || '', hello: s.hello || '', posts, outs, pays: pays.map(o => ({ ...o, prov: PAY[o.prov] ? PAY[o.prov].name : o.prov })), n, reach: reach.n, bot: await botName(env).catch(() => ''), size: size ? size.n : 0, log, backup: typeof env.backup === 'function' };
}

/* ---------- пульт: что сделать ---------- */
const why = e => /blocked|deactivated|chat not found|initiate|PEER_ID/i.test(e.message) ? 'Не дошло: человек закрыл бота' : /too many/i.test(e.message) ? 'Телеграм просит подождать минуту' : 'Телеграм не принял сообщение, попробуйте ещё раз';
const card = (env, origin, text, btn) => ({ chat_id: +env.ADMIN_ID, text, link_preview_options: { is_disabled: true }, ...(btn ? { reply_markup: { inline_keyboard: [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }]] } } : {}) });
const SEND = { photo: 'Photo', video: 'Video', animation: 'Animation', voice: 'Voice', audio: 'Audio', video_note: 'VideoNote', sticker: 'Sticker' };
export async function command(env, b, origin = env.PUBLIC_URL || '') {
  if (b.act === 'give' && !b.uid && b.who) { // выдать по нику или ID, не открывая карточку человека
    const q = String(b.who).trim().toLowerCase().replace(/^(https?:\/\/)?t\.me\//, '').replace(/^@/, ''), u = !q ? null : /^\d+$/.test(q) ? await one(env, 'SELECT id FROM users WHERE id = ?', +q) : (await all(env, 'SELECT id, name FROM users LIMIT 100000')).find(x => String(x.name || '').toLowerCase().replace(/^@/, '') === q);
    if (!u) return json({ error: 'Такого человека нет в боте. Пусть сначала нажмёт «Старт», или проверьте ник' }, 400); b = { ...b, uid: u.id };
  }
  const uid = idOf(b.uid), v = +b.v, bad = (t, s = 400) => json({ error: t }, s), text = typeof b.text === 'string' ? b.text.trim() : '', ok = o => json({ ok: true, ...o });
  if (b.act === 'sub') { if (b.v && !(await plan(env)).subs.length) return bad('Сначала добавьте канал'); await setSub(env, !!b.v); return ok(); }
  if (b.act === 'subadd') { const c = await addSub(env, await plan(env), text); return c.error ? bad(c.error) : ok({ title: c.title }); }
  if (b.act === 'subdel') return await delSub(env, await plan(env), v) ? ok() : bad('Этого канала уже нет в списке');
  if (b.act === 'free') { await set(env, 'free', b.v ? 1 : 0); return ok(); }
  if (b.act === 'price') { const c = Math.round(v * 100); if (!(c >= 10 && c <= 100000)) return bad('Цена от 0.1 до 1000 долларов'); await set(env, 'cents', c); return ok(); }
  if (b.act === 'days') { if (!(Number.isInteger(v) && v >= 1 && v <= 365)) return bad('Срок от 1 до 365 дней'); await set(env, 'days', v); return ok(); }
  if (b.act === 'bonus') { // минуты и замки: меняем только то, что прислали
    const S = { trial: x => Number.isInteger(x) && x >= 0 && x <= LIMIT, friend: x => Number.isInteger(x) && x >= 0 && x <= LIMIT, bring: x => Number.isInteger(x) && x >= 0 && x <= 30, streak: x => x === 0 || x === 1, open: x => OPEN.includes(x) }, L = Object.keys(S).filter(k => k in b); if (!L.length || L.some(k => !(typeof b[k] === 'number' || (typeof b[k] === 'string' && /^\d+$/.test(b[k].trim()))) || !S[k](+b[k]))) return bad('Впишите числа: минут не больше 1440, дней не больше 30. Ноль выключает');
    for (const k of L) await set(env, k, +b[k]); return ok();
  }
  if (b.act === 'copy') { if (![0, 1, 2].includes(v)) return bad('Нет такого варианта'); await set(env, 'copy', v); return ok(); }
  if (b.act === 'pause') { if (text.length > 300) return bad('Слишком длинно: до 300 знаков'); if ('text' in b) await set(env, 'pauseText', text); await set(env, 'pause', b.v ? 1 : 0); return ok(); }
  if (b.act === 'hello') { if (text.length > 600) return bad('Слишком длинно: до 600 знаков'); await set(env, 'hello', text); return ok(); }
  if (b.act === 'quick') { const l = (Array.isArray(b.list) ? b.list : []).map(x => String(x).trim().slice(0, 500)).filter(Boolean).slice(0, 6); await set(env, 'quick', JSON.stringify(l)); return ok({ quick: l }); }

  if (b.act === 'give' && uid) { const u = 'u' in b ? UNIT[Object.hasOwn(UNIT, b.u) ? b.u : ''] : UNIT.d; if (!u || !(Number.isInteger(v) && v >= 1 && v <= u[1])) return bad('Впишите срок числом, не больше десяти лет'); await give(env, uid, v * u[0]); return ok({ said: span(v * u[0]), free: (await plan(env)).free }); }
  if (b.act === 'take' && uid) { await run(env, 'UPDATE users SET until = 0 WHERE id = ?', uid); await empty(env, uid); return ok(); }
  if (b.act === 'refund' && uid) { const r = await refund(env, uid); return r ? ok({ said: r }) : bad('Оплат для возврата нет'); }
  if (b.act === 'shut' && uid) { if (uid === +env.ADMIN_ID) return bad('Себя закрыть нельзя'); await run(env, 'INSERT INTO bans (uid, at) VALUES (?1, ?2) ON CONFLICT DO NOTHING', uid, now()); return ok(); }
  if (b.act === 'open' && uid) { await run(env, 'DELETE FROM bans WHERE uid = ?', uid); return ok(); }
  if (b.act === 'leak') { const u = /^cv[0-9a-f]{16}$/.test(String(b.v || '').trim()) ? await leak(env, String(b.v).trim()) : null; return u ? ok({ uid: u.id, name: u.name }) : bad('Метка не найдена. Она выглядит как cv и 16 знаков, искать её надо в файле s.js'); }
  if (b.act === 'write' && uid) {
    if (!text) return bad('Напишите сообщение'); if (text.length > 3500) return bad('Слишком длинно: до 3500 знаков');
    try { await say(env, uid, 'Сообщение от студии:\n\n' + text); } catch (e) { return bad(why(e)); }
    await run(env, "INSERT INTO asks (uid, at, text, kind, answer, answered) VALUES (?1, ?2, NULL, 'out', ?3, ?2)", uid, now(), text); return ok();
  }

  if (b.act === 'answer') {
    const a = await one(env, 'SELECT id, uid FROM asks WHERE id = ?', idOf(b.id)); if (!a) return bad('Этого вопроса уже нет'); if (!text) return bad('Напишите ответ'); if (text.length > 3500) return bad('Слишком длинно: до 3500 знаков');
    try { await say(env, a.uid, 'Ответ от студии:\n\n' + text); } catch (e) { return bad(why(e)); }
    await run(env, "UPDATE asks SET answer = COALESCE(answer || char(10) || char(10), '') || ?1, answered = ?2 WHERE id = ?3", text, now(), a.id); return ok();
  }
  if (b.act === 'skip') { await run(env, 'UPDATE asks SET answered = ?1 WHERE id = ?2 AND answered = 0', now(), idOf(b.id)); return ok(); }
  if (b.act === 'file') {
    const a = await one(env, 'SELECT a.file, a.kind, a.uid, u.name FROM asks a LEFT JOIN users u ON u.id = a.uid WHERE a.id = ? AND a.file IS NOT NULL', idOf(b.id)); if (!a) return bad('Вложения уже нет');
    const m = Object.hasOwn(SEND, a.kind || '') ? SEND[a.kind] : 'Document'; try { await tg(env, 'send' + m, { chat_id: +env.ADMIN_ID, [m === 'VideoNote' ? 'video_note' : m.toLowerCase()]: a.file, ...(/Note|Sticker/.test(m) ? {} : { caption: `${a.name || 'Без имени'} · ID ${a.uid}` }) }); } catch (e) { return bad(why(e)); } return ok();
  }
  if (b.act === 'send') { const x = await clip(env, b.id); if (!x) return bad('Ролик уже удалён'); try { await tg(env, 'sendDocument', { chat_id: +env.ADMIN_ID, document: x.file, caption: `${x.who || 'Без имени'} · ID ${x.uid}` }); } catch (e) { return bad(why(e)); } return ok(); }

  if (b.act === 'try' || b.act === 'post') { // сама отправка — в deliver(): сервер шлёт в фоне и продолжает после перезапуска
    if (!text) return bad('Напишите текст'); if (text.length > 4000) return bad('Слишком длинно: до 4000 знаков');
    if (b.act === 'try') { try { await tg(env, 'sendMessage', card(env, origin, text, b.btn)); } catch (e) { return bad(why(e)); } return ok(); }
    const n = (await one(env, REACH, +env.ADMIN_ID)).n; if (!n) return bad('Пока некому отправлять');
    const r = await run(env, 'INSERT INTO posts (at, text, btn, total, state) SELECT ?1, ?2, ?3, ?4, 1 WHERE NOT EXISTS (SELECT 1 FROM posts WHERE state = 1)', now(), text, b.btn ? 'Открыть студию' : null, n);
    return r.meta.changes ? ok({ total: n }) : bad('Прошлая рассылка ещё идёт. Остановите её или подождите');
  }
  if (b.act === 'stop') { await run(env, 'UPDATE posts SET state = 3 WHERE id = ? AND state = 1', idOf(b.id)); return ok(); }
  if (b.act === 'go') { const r = await run(env, 'UPDATE posts SET state = 1 WHERE id = ? AND state = 3 AND NOT EXISTS (SELECT 1 FROM posts WHERE state = 1)', idOf(b.id)); return r.meta.changes ? ok() : bad('Сейчас не получится: идёт другая рассылка'); }
  if (b.act === 'backup') { if (typeof env.backup !== 'function') return bad('Здесь копия базы недоступна'); await env.backup(); return ok(); }
  return bad('Неизвестная команда');
}
// связь оборвалась, страница повторила запрос — второй раз не выполняем: письмо и рассылка не задвоятся
const did = new Map();
async function once(env, b, origin) {
  const k = typeof b.key === 'string' && /^[\w-]{8,40}$/.test(b.key) ? b.key : '', go = async () => { try { const r = await command(env, b, origin); return [r.status, await r.text()]; } catch (e) { console.error('admin', String(b.act).slice(0, 20), e.message); return [500, '{"error":"Не получилось, попробуйте ещё раз"}']; } };
  if (k && !did.has(k)) { if (did.size > 200) did.delete(did.keys().next().value); did.set(k, go()); }
  const [status, body] = await (k ? did.get(k) : go()); if (status > 400) did.delete(k); return new Response(body, { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

/* ---------- файлы из Telegram: адрес с токеном наружу не отдаём ---------- */
const TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', oga: 'audio/ogg', ogg: 'audio/ogg', mp3: 'audio/mpeg', m4a: 'audio/mp4' };
async function relay(env, file, type, cache = 'no-store') {
  let f; try { f = await tg(env, 'getFile', { file_id: file }); } catch (e) { return /too big/i.test(e.message) ? json({ error: 'Больше 20 МБ: посмотрите в чате' }, 413) : json({ error: 'Телеграм не отдал файл' }, 502); }
  const r = await fetch(apiBase(env).replace('/bot' + env.BOT_TOKEN + '/', '/file/bot' + env.BOT_TOKEN + '/') + f.file_path); if (!r.ok) return json({ error: 'Телеграм не отдал файл' }, 502);
  type ||= TYPE[(/\.(\w+)$/.exec(f.file_path) || [])[1]?.toLowerCase()]; // незнакомое только скачать: чужая страница не должна открыться на нашем адресе
  return new Response(r.body, { headers: { 'content-type': type || 'application/octet-stream', 'cache-control': cache, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", ...(type ? {} : { 'content-disposition': 'attachment' }) } });
}
const clip = (env, id) => one(env, 'SELECT v.file, v.size, v.uid, u.name who FROM videos v LEFT JOIN users u ON u.id = v.uid WHERE v.id = ? AND v.open = 1 AND v.file IS NOT NULL', String(id));
export async function watch(env, id) { // бот может забрать у Telegram файл до 20 МБ
  const x = await clip(env, id); if (!x) return json({ error: 'Ролик уже удалён' }, 404); if (x.size > 20e6) return json({ error: 'Больше 20 МБ: посмотрите в чате' }, 413);
  return relay(env, x.file, 'video/mp4');
}
async function thumb(env, id) {
  const x = await one(env, 'SELECT m.thumb FROM made m JOIN videos v ON v.id = m.id WHERE m.id = ? AND m.thumb IS NOT NULL AND v.open = 1 AND v.file IS NOT NULL', id);
  return x ? relay(env, x.thumb, 'image/jpeg', 'private, max-age=86400') : json({ error: 'Картинки нет' }, 404);
}
async function attach(env, id) { const x = await one(env, 'SELECT file FROM asks WHERE id = ? AND file IS NOT NULL', id); return x ? relay(env, x.file, '', 'private, max-age=3600') : json({ error: 'Вложения уже нет' }, 404); }

async function html(env) { // свои скрипты помечены одноразовым ключом: чужая разметка из имени или вопроса не выполнится, даже если где-то проскочит
  const n = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  return new Response((await (await env.ASSETS.fetch(new URL('https://studio/admin.html'))).text()).replaceAll('<script>', `<script nonce="${n}">`), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': `default-src 'none'; script-src 'nonce-${n}' https://telegram.org; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' blob: data:; media-src blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://web.telegram.org https://*.telegram.org` } });
}

// всё внутри /admin/…; что это хозяин, проверено до вызова. f — остаток адреса после /admin/
export async function desk(env, req, url, f) {
  const none = () => json({ error: 'Не найдено' }, 404), q = url.searchParams;
  try {
    if (req.method === 'POST') {
      if (req.headers.get('origin') !== url.origin) return json({ error: 'Нельзя' }, 403); if (f !== 'do') return none();
      const b = await req.json().catch(() => null); return b && typeof b === 'object' ? await once(env, b, url.origin) : json({ error: 'Пустой запрос' }, 400);
    }
    if (req.method !== 'GET') return none();
    if (f === '') return await html(env);
    if (f === 'data') return json(await board(env, +q.get('days')));
    if (f === 'live') return json(await live(env));
    if (f === 'list') return json(await (q.get('of') === 'videos' ? videos : people)(env, q));
    if (f === 'user') { const u = await person(env, idOf(q.get('id'))); return u ? json(u) : json({ error: 'Такого человека нет в боте' }, 404); }
    if (f === 'asks') return json(await asks(env, q));
    if (f === 'acts') return json(await acts(env, q));
    if (f === 'more') return json(await more(env));
    let m; if ((m = /^([vt])\/([0-9a-f]{16})$/.exec(f))) return await (m[1] === 'v' ? watch : thumb)(env, m[2]); if ((m = /^a\/(\d{1,12})$/.exec(f))) return await attach(env, +m[1]);
    return none();
  } catch (e) { console.error('admin', f.slice(0, 20), e.message); return json({ error: 'Не получилось, попробуйте ещё раз' }, 500); }
}
