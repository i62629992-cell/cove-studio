// Обязательная подписка: пока человек не подписан на каналы хозяина, студия не открывается. Проверить может только бот-админ канала
import { DAY, now, tg, tell, oops } from './base.js';
const GOOD = 600, MAX = 5, passed = new Map(), told = new Map();
export const parseSubs = v => { try { const l = JSON.parse(v || '[]'); return Array.isArray(l) ? l.filter(c => c && Number.isSafeInteger(c.id) && /^https:\/\/t\.me\//.test(c.url)).slice(0, MAX) : []; } catch (e) { return []; } };
const inside = m => ['creator', 'administrator', 'member'].includes(m.status) || (m.status === 'restricted' && !!m.is_member);
const boss = m => ['creator', 'administrator'].includes(m.status);

// каких каналов не хватает; пусто — можно входить. Подписку помним десять минут, её отсутствие не запоминаем: человек подпишется и сразу войдёт
export async function missing(env, uid, p, again) {
  if (!p.sub || !p.subs.length || uid === +env.ADMIN_ID) return []; const t = now(), key = p.subs.map(c => c.id).join(), was = passed.get(uid);
  if (!again && was && was.key === key && was.till > t) return []; let sure = true;
  const L = (await Promise.all(p.subs.map(async c => {
    try { return inside(await tg(env, 'getChatMember', { chat_id: c.id, user_id: uid })) ? null : c; }
    catch (e) { if (e.code === 400 && /user not found|participant/i.test(e.text)) return c; sure = false; await broken(env, c, e); return null; } // проверить нечем — людей у закрытой двери не держим
  }))).filter(Boolean);
  if (L.length) passed.delete(uid); else { if (passed.size > 20000) passed.clear(); passed.set(uid, { key, till: t + (sure ? GOOD : 60) }); } return L;
}
async function broken(env, c, e) { // бота убрали из админов: хозяину пишем раз в сутки. Сбой сети пройдёт сам
  oops(env, 'подписка', e); const t = now(); if (!(e.code === 400 || e.code === 403) || t - (told.get(c.id) || 0) < DAY) return; told.set(c.id, t);
  await tell(env, `Не могу проверить подписку на «${c.title}»: бота нет в админах этого канала.\n\nПока это так, студия пускает всех. Верните бота в админы, и проверка заработает сама.`);
}

// канал по @имени, ссылке или номеру. Ошибки словами: их видит хозяин
export async function channel(env, q) {
  const s = String(q || '').trim(); if (/(?:t|telegram)\.me\/(\+|joinchat)/i.test(s)) return { error: 'Это закрытый канал. Добавьте бота в его админы, и бот сам пришлёт вам кнопку «Включить».' };
  const m = /^(?:(?:https?:\/\/)?(?:t|telegram)\.me\/|@)?([a-z]\w{3,31})\/?$/i.exec(s), id = m ? '@' + m[1] : /^-100\d{5,15}$/.test(s) ? +s : null; if (!id) return { error: 'Впишите канал так: @канал или ссылкой t.me/канал' };
  let c, me; try { [c, me] = await Promise.all([tg(env, 'getChat', { chat_id: id }), tg(env, 'getMe')]); } catch (e) { if (e.code !== 400 && e.code !== 403) throw e; return { error: 'Бот не видит такой канал. Проверьте имя и добавьте бота в админы канала.' }; }
  if (c.type !== 'channel' && c.type !== 'supergroup') return { error: 'Это не канал и не группа' }; const title = String(c.title || c.username || 'Канал').slice(0, 60);
  let ok = false; try { ok = boss(await tg(env, 'getChatMember', { chat_id: c.id, user_id: me.id })); } catch (e) { if (e.code !== 400 && e.code !== 403) throw e; } if (!ok) return { error: `Сначала добавьте бота @${me.username} в админы канала «${title}»: иначе он не увидит, кто подписан` };
  let url = c.username ? 'https://t.me/' + c.username : ''; if (!url) try { url = (await tg(env, 'createChatInviteLink', { chat_id: c.id, name: 'Студия' })).invite_link; } catch (e) { if (e.code !== 400 && e.code !== 403) throw e; return { error: 'Канал закрытый. Разрешите боту «Приглашать подписчиков» в правах админа и попробуйте ещё раз.' }; }
  return { id: c.id, title, url };
}
const save = (env, k, v) => env.DB.prepare('INSERT INTO settings (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v = ?2').bind(k, v).run();
export async function addSub(env, p, q) { // сразу включает проверку; тот же канал второй раз обновляет название и ссылку
  const c = await channel(env, q); if (c.error) return c; const L = p.subs.filter(x => x.id !== c.id); if (L.length >= MAX) return { error: `Можно не больше ${MAX} каналов` };
  await save(env, 'subs', JSON.stringify([...L, c])); await save(env, 'sub', '1'); told.delete(c.id); return c;
}
export async function delSub(env, p, id) { const L = p.subs.filter(c => c.id !== +id); await save(env, 'subs', JSON.stringify(L)); if (!L.length) await save(env, 'sub', '0'); return L.length < p.subs.length; }
export const setSub = (env, on) => save(env, 'sub', on ? '1' : '0');
