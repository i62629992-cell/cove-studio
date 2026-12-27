// Лента действий: что люди делают в студии и в боте. Хозяина не записываем. Тексты сообщений и фото сюда не попадают, об этом написано в студии и в «Условиях»
import { DAY, dayOf, hex, hmac, mark, now, oops, same, tell } from './base.js';
// что может прислать студия; остальное (вход, отправка, оплата, бот) пишет сам сервер
const FROM = new Set('page see song new open pane add del swap tune text theme set size nick face music play make made stop fail save share tiktok err copy out'.split(' '));
const CAP = 4000, count = new Map(); // не больше стольких записей на человека за сутки: ленту нельзя забить
const tidy = v => String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 120);
const room = (uid, n) => { const d = dayOf(now()); let c = count.get(uid); if (!c || c.d !== d) { if (count.size > 20000) count.clear(); count.set(uid, c = { d, n: 0 }); } if (c.n + n > CAP) return false; c.n += n; return true; };
export async function log(env, uid, k, v = '') {
  if (!uid || uid === +env.ADMIN_ID || !room(uid, 1)) return;
  await env.DB.prepare('INSERT INTO acts (uid, at, k, v) VALUES (?, ?, ?, ?)').bind(uid, now(), k, tidy(v)).run().catch(e => oops(env, 'лента', e)); // лента не должна мешать остальному
}
export async function take(env, uid, b) { // пачка из студии: [что, подробность, сколько раз, секунд назад]
  if (uid === +env.ADMIN_ID) return; const t = now(), l = (b && Array.isArray(b.l) ? b.l : []).slice(0, 50).filter(x => Array.isArray(x) && FROM.has(x[0])); if (!l.length || !room(uid, l.length)) return;
  const int = (x, a, z) => Math.min(z, Math.max(a, Math.floor(+x) || a));
  await env.DB.batch(l.map(([k, v, n, ago]) => env.DB.prepare('INSERT INTO acts (uid, at, k, v, n) VALUES (?, ?, ?, ?, ?)').bind(uid, t - int(ago, 0, 900), k, tidy(v), int(n, 1, 999))));
}
// студия отмечается раз в минуту: разница с прошлой отметкой и есть время в студии
export const spent = (env, key) => env.DB.prepare('INSERT INTO times (d, uid, s) SELECT ?1, uid, MIN(70, ?2 - seen) FROM sessions WHERE id = ?3 AND ?2 - seen BETWEEN 1 AND 130 ON CONFLICT (d, uid) DO UPDATE SET s = s + excluded.s').bind(dayOf(now()), now(), key);

/* ---------- код студии отдаём только своей странице: ключ в адресе живёт сутки и подходит одному человеку ---------- */
const sig = async (env, uid, e) => hex(await hmac(env.SIGN_KEY, `code:${uid}:${e}`)).slice(0, 24);
export const pass = async (env, uid) => { const e = (now() + DAY).toString(36); return e + '.' + await sig(env, uid, e); };
export async function fits(env, uid, k) { const [e, s] = String(k || '').split('.'); return /^[0-9a-z]{4,9}$/.test(e) && parseInt(e, 36) > now() && same(s || '', await sig(env, uid, e)); }
// открывают ли файл сам по себе, а не со страницы студии; старые телефоны этот заголовок не шлют — их не трогаем
export const naked = req => ['document', 'iframe', 'embed', 'object'].includes(req.headers.get('sec-fetch-dest') || '') || req.headers.get('sec-fetch-site') === 'cross-site';

/* ---------- скачанная копия студии сама говорит, на каком сайте её открыли; кто её скачал, видно по метке ---------- */
let marks = new Map(), made = 0;
async function whose(env, m) {
  if (!/^cv[0-9a-f]{16}$/.test(m)) return 0; if (!marks.has(m) && now() - made > 600) { made = now(); const M = new Map(); for (const u of (await env.DB.prepare('SELECT id FROM users').all()).results) M.set(await mark(env, u.id), u.id); marks = M; } // список меток пересчитываем не чаще раза в десять минут
  return marks.get(m) || 0;
}
export async function copied(env, q) {
  const uid = await whose(env, q.get('m') || ''), host = tidy(q.get('h')).toLowerCase().slice(0, 80); if (!uid || !host) return;
  const old = await env.DB.prepare('SELECT 1 x FROM copies WHERE host = ? AND uid = ?').bind(host, uid).first(), day = (await env.DB.prepare('SELECT COUNT(*) n FROM copies WHERE uid = ? AND at > ?').bind(uid, now() - DAY).first()).n; if (!old && day >= 5) return;
  await env.DB.prepare('INSERT INTO copies (host, uid, at) VALUES (?1, ?2, ?3) ON CONFLICT (host, uid) DO UPDATE SET n = n + 1').bind(host, uid, now()).run(); if (old) return;
  await log(env, uid, 'leak', host); const u = await env.DB.prepare('SELECT name FROM users WHERE id = ?').bind(uid).first();
  await tell(env, `Нашлась копия студии: ${host}\nЕё скачали со входа: ${(u && u.name) || 'Без имени'} · ID ${uid}\n\nНа чужом адресе она не запускается. Закрыть этому человеку вход можно в админке.`);
}
