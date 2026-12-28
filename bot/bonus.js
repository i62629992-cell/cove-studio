// Минуты в подарок: проба новичку, приглашённые друзья, серия дней. Здесь же черновики «Ролика из текста»
import { DAY, dayOf, now, rnd, say, oops, days, json, plural } from './base.js';
import { log } from './acts.js';
export const FRIENDS = 10; const TRIED = 180, TURN = 14; // друзей за сутки не больше; столько секунд друг должен пробыть в студии; серия после двух недель начинается заново
export const STREAK = [[3, 15], [7, 45], [14, 90]]; // дней подряд → минут
export const mins = n => n + ' ' + plural(n, 'минута', 'минуты', 'минут');
const db = (env, q, ...a) => env.DB.prepare(q).bind(...a);

/* ---------- строка человека: bank — сколько секунд он ещё может провести в студии без доступа ---------- */
export async function mine(env, uid) {
  for (let i = 0; i < 4; i++) { // код приглашения случайный и о человеке ничего не говорит; совпал с чужим — возьмём другой
    const b = await db(env, 'SELECT * FROM bonus WHERE uid = ?', uid).first(); if (b) return b;
    await db(env, 'INSERT INTO bonus (uid, code) VALUES (?1, ?2) ON CONFLICT DO NOTHING', uid, rnd().slice(0, 10)).run();
  }
  throw new Error('нет строки бонусов');
}
async function add(env, uid, m, why) { // есть доступ — продлеваем его, нет — кладём в банк
  await mine(env, uid); const r = await db(env, 'UPDATE users SET until = until + ?1 WHERE id = ?2 AND until > ?3', m * 60, uid, now()).run();
  if (!r.meta.changes) await db(env, 'UPDATE bonus SET bank = bank + ?1 WHERE uid = ?2', m * 60, uid).run(); await log(env, uid, 'bonus', `+${m} мин, ${why}`);
}
// положена ли проба: один раз и только тому, у кого доступа ещё не было
export const fresh = (p, b, u) => !p.free && p.trial > 0 && !!b && !b.trial && !(u && u.until);
export async function trial(env, uid, p, u) {
  if (!fresh(p, await mine(env, uid), u)) return false;
  const r = await db(env, 'UPDATE bonus SET bank = bank + ?1, trial = ?2 WHERE uid = ?3 AND trial = 0', p.trial * 60, now(), uid).run(); if (r.meta.changes) await log(env, uid, 'bonus', `+${p.trial} мин, проба`); return !!r.meta.changes;
}
// время идёт, только пока студия открыта: она отмечается раз в минуту, берём разницу с прошлой отметкой
export const burn = (env, uid, key) => db(env, 'UPDATE bonus SET at = ?1, bank = MAX(0, bank - COALESCE((SELECT MIN(70, ?1 - s.seen) FROM sessions s WHERE s.id = ?2 AND ?1 - s.seen BETWEEN 1 AND 130), 0)) WHERE uid = ?3 AND bank > 0', now(), key, uid);
// хозяин забрал доступ: минуты и проба уходят вместе с ним
export const empty = async (env, uid) => { await mine(env, uid); await db(env, 'UPDATE bonus SET bank = 0, trial = MAX(trial, 1) WHERE uid = ?', uid).run(); };

/* ---------- друзья: минуты обоим за приход, дни доступа пригласившему за первую покупку друга (её считает pay.js) ---------- */
export const refs = p => p.friend > 0 || p.bring > 0;
export const linkOf = (bot, b) => `https://t.me/${bot}?start=r_${b.code}`;
export const shareOf = (bot, b, p) => 'https://t.me/share/url?url=' + encodeURIComponent(linkOf(bot, b)) + '&text=' + encodeURIComponent(p.free || !p.friend ? 'Студия роликов с подарками, NFT и номерами стран' : `Студия роликов с подарками, NFT и номерами стран. По этой ссылке новичку ${mins(p.friend)} в подарок`);
const later = p => p.free ? ' Сейчас студия бесплатная, минуты останутся на потом.' : '';
// человек пришёл по ссылке. first — раньше его в боте не было. Отдаёт строку, которую ему стоит сказать
export async function invited(env, uid, code, first, p) {
  const h = await db(env, 'SELECT uid FROM bonus WHERE code = ? AND uid NOT IN (SELECT uid FROM bans)', code).first(); if (!h || !refs(p)) return '';
  if (h.uid === uid) return 'Это ваша ссылка. Отправьте её другу' + (p.friend ? ': минуты получите вы оба.' : '.');
  if (!first && !p.friend) return '';
  if (!first && (await mine(env, uid)).inviter) return 'Минуты за приглашение вы уже получили. Теперь можете позвать своих друзей: кнопка «Бонусы».';
  if (!first) return 'Минуты за приглашение получают те, кто пришёл в первый раз. Зато вы можете позвать своих друзей: кнопка «Бонусы».';
  await mine(env, uid); const r = await db(env, 'UPDATE bonus SET inviter = ?1 WHERE uid = ?2 AND inviter = 0', h.uid, uid).run(); if (!r.meta.changes) return '';
  if (!p.friend) return ''; await add(env, uid, p.friend, 'пришёл по приглашению'); return `Вас пригласил друг: ${mins(p.friend)} в подарок.${later(p)}`;
}
// друг пожил в студии три минуты — платим тому, кто позвал. Пустые аккаунты так не проходят
export async function friend(env, uid, p) {
  if (!p.friend) return; const b = await db(env, 'SELECT inviter, (SELECT COALESCE(SUM(s), 0) FROM times WHERE uid = ?1) s FROM bonus WHERE uid = ?1 AND inviter > 0 AND paid = 0', uid).first();
  if (!b || b.s < TRIED) return; const r = await db(env, 'UPDATE bonus SET paid = ?1 WHERE uid = ?2 AND paid = 0 AND (SELECT COUNT(*) FROM bonus x WHERE x.inviter = ?3 AND x.paid > ?4) < ?5', now(), uid, b.inviter, now() - DAY, FRIENDS).run(); if (!r.meta.changes) return;
  await add(env, b.inviter, p.friend, 'пришёл друг'); say(env, b.inviter, `Друг по вашей ссылке попробовал студию. Вам ${mins(p.friend)} в подарок.${later(p)}`, [[{ text: 'Мои бонусы', callback_data: 'bonus' }]]).catch(() => { });
}

/* ---------- серия дней ---------- */
const met = new Map(), notes = new Map(); // кого сегодня уже отметили; что студия покажет при следующей отметке
export async function day(env, uid, p) { // отдаёт строку, если за серию пришли минуты
  const d = dayOf(now()); if (!p.streak || uid === +env.ADMIN_ID || met.get(uid) === d) return ''; const b = await mine(env, uid); if (met.size > 20000) met.clear(); met.set(uid, d); if (b.sday >= d) return '';
  const n = b.sday === d - 1 ? b.sn % TURN + 1 : 1, r = await db(env, 'UPDATE bonus SET sday = ?1, sn = ?2 WHERE uid = ?3 AND sday < ?1', d, n, uid).run(), g = STREAK.find(x => x[0] === n); if (!r.meta.changes || !g) return '';
  await add(env, uid, g[1], `серия ${days(n)}`); return `${days(n)} подряд: ${mins(g[1])} в подарок`;
}
export const row = b => b.sday >= dayOf(now()) - 1 ? b.sn : 0; // сколько дней подряд сейчас: вчерашняя серия ещё жива
export const note = (uid, t) => { if (!t) return; if (notes.size > 5000) notes.clear(); notes.set(uid, t); };
export const noted = uid => { const t = notes.get(uid); notes.delete(uid); return t; };

/* ---------- «Ролик из текста»: переписку храним сутки, хозяину её не показываем ---------- */
const HEAD = /^>?\s*[^\n[\]]{1,40}?,?\s*\[[^\]\n]*\d[^\]\n]*\]\s*:?/u, WHO = /^\s*>?\s*(@?[\p{L}\p{N}_][\p{L}\p{N}_ .]{0,23}?)\s*(?::|\s[—–-]\s)\s*\S/u, ME = /^(я|вы|ты|me|i|он|она|оно|они|друг|подруга)$/i, NOT = /^(https?|tg|\d+)$/i; // ссылка и время — не имя
export function isTalk(s, hot) { // похоже ли на переписку: хотя бы две строки «кто: что», и видно, что это разговор, а не список. hot — человек сам открыл «Ролик из текста», хватит и одной
  const L = String(s || '').split('\n').map(x => x.trim().slice(0, 120)).filter(Boolean); if (L.length < (hot ? 1 : 2) || L.length > 200) return false; if (L.filter(x => HEAD.test(x)).length > 1) return true;
  const N = L.map(x => (WHO.exec(x) || [])[1]).filter(x => x && !NOT.test(x)).map(x => x.toLowerCase()), all = new Set(N); return hot ? N.length > 0 : N.length > 1 && (N.some(x => ME.test(x)) || (all.size < 4 && all.size < N.length));
}
export async function keepText(env, uid, text) {
  const id = rnd().slice(0, 16); await db(env, 'INSERT INTO drafts (id, uid, at, text) VALUES (?, ?, ?, ?)', id, uid, now(), text.slice(0, 4096)).run();
  await db(env, 'DELETE FROM drafts WHERE uid = ?1 AND id NOT IN (SELECT id FROM drafts WHERE uid = ?1 ORDER BY at DESC, rowid DESC LIMIT 5)', uid).run(); return id;
}
export async function draft(env, uid, id) {
  const x = /^[0-9a-f]{16}$/.test(id || '') ? await db(env, 'SELECT text FROM drafts WHERE id = ? AND uid = ? AND at > ?', id, uid, now() - DAY).first() : null; return x ? json({ text: x.text }) : json({ error: 'Этого текста уже нет: он хранится сутки. Пришлите его боту ещё раз' }, 404);
}
export const sweep = (env, t) => db(env, 'DELETE FROM drafts WHERE at < ?', t - DAY);

/* ---------- для пульта ---------- */
export async function stats(env) {
  try {
    const t = now(), [n, top] = await Promise.all([db(env, 'SELECT COALESCE(SUM(inviter > 0), 0) came, COALESCE(SUM(paid > 0), 0) done, COALESCE(SUM(trial > 1), 0) tried, COALESCE(SUM(bank > 0), 0) rich, COALESCE(SUM(sday >= ? AND sn > 1), 0) row, (SELECT COUNT(*) FROM bonus x WHERE x.inviter > 0 AND EXISTS (SELECT 1 FROM orders o WHERE o.uid = x.uid AND o.done = 1)) bought FROM bonus', dayOf(t) - 1).first(),
      db(env, 'SELECT b.inviter uid, u.name, COUNT(*) n, SUM(b.paid > 0) done FROM bonus b LEFT JOIN users u ON u.id = b.inviter WHERE b.inviter > 0 GROUP BY b.inviter ORDER BY n DESC, done DESC LIMIT 10').all()]); return { ...n, top: top.results };
  } catch (e) { oops(env, 'бонусы', e); return { came: 0, done: 0, tried: 0, rich: 0, row: 0, bought: 0, top: [] }; }
}
export const about = async (env, uid) => { // карточка человека: минуты, серия, кого привёл и кто привёл его
  const b = await db(env, 'SELECT b.bank, b.trial, b.sday, b.sn, b.inviter, u.name host, (SELECT COUNT(*) FROM bonus x WHERE x.inviter = b.uid) came, (SELECT COUNT(*) FROM bonus x WHERE x.inviter = b.uid AND x.paid > 0) done, (SELECT COUNT(*) FROM bonus x WHERE x.inviter = b.uid AND EXISTS (SELECT 1 FROM orders o WHERE o.uid = x.uid AND o.done = 1)) bought FROM bonus b LEFT JOIN users u ON u.id = b.inviter WHERE b.uid = ?', uid).first();
  return b ? { bank: b.bank, tried: b.trial > 0, row: row(b), came: b.came, done: b.done, bought: b.bought, ...(b.inviter ? { inviter: b.inviter, host: b.host } : {}) } : null;
};
