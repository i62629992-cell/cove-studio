// Общее для бота: подписи, база, Telegram, даты
import { parseSubs } from './sub.js';
export const DAY = 86400, DEF = { cents: 50, days: 7 };
export const enc = new TextEncoder(), now = () => Math.floor(Date.now() / 1000), wait = ms => new Promise(r => setTimeout(r, ms));
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/* ---------- подписи ---------- */
export async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(data)));
}
export const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
export function same(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export const dayOf = t => Math.floor((t + 3 * 3600) / DAY); // сутки по Москве
export const rnd = () => hex(crypto.getRandomValues(new Uint8Array(24)));
export const mark = async (env, uid) => 'cv' + hex(await hmac(env.SIGN_KEY, 'mark:' + uid)).slice(0, 16); // метка покупателя внутри кода студии
export const keyOf = async (env, v) => hex(await hmac(env.SIGN_KEY, 'key:' + v));
export const cookie = req => (/(?:^|;\s*)cs=([0-9a-f]{48})(?:;|$)/.exec(req.headers.get('cookie') || '') || [])[1];

/* ---------- журнал: последние 100 ошибок в памяти (env.LOG), токен и ключи вырезаны ---------- */
export function clean(env, e) {
  let s = String((e && e.message) || e) + (e && e.cause && e.cause.code ? ` (${e.cause.code})` : '');
  for (const k of ['BOT_TOKEN', 'HOOK_SECRET', 'SIGN_KEY', 'CRYPTOBOT', 'XROCKET']) if (env[k] && env[k].length > 3) s = s.replaceAll(env[k], '***');
  return s.replace(/\d{6,12}:[\w-]{30,}/g, '***').slice(0, 400);
}
export function oops(env, where, e) {
  const text = clean(env, e), L = env.LOG, z = L && L[L.length - 1]; console.error(where, text); if (!L) return;
  if (z && z.where === where && z.text === text) { z.at = now(); z.n = (z.n || 1) + 1; return; } // одно и то же подряд не вытесняет остальное
  L.push({ at: now(), where, text }); if (L.length > 100) L.splice(0, L.length - 100);
}

/* ---------- Telegram и база ---------- */
export const apiBase = env => (env.TG_API || 'https://api.telegram.org') + '/bot' + env.BOT_TOKEN + '/';
export async function tg(env, method, params, files) { // files: { поле: { data, name, type } } — тогда запрос уходит формой
  let body = JSON.stringify(params || {}), headers = { 'content-type': 'application/json' };
  if (files) { // форму собираем сами: FormData меняет переносы строк, и подпись приходит с лишними пустыми строками
    const b = 'cove' + rnd().slice(0, 24), at = (k, x, v) => [`--${b}\r\nContent-Disposition: form-data; name="${k}"${x}\r\n\r\n`, v, '\r\n']; headers = { 'content-type': 'multipart/form-data; boundary=' + b };
    body = new Blob([...Object.entries(params || {}).flatMap(([k, v]) => at(k, '', typeof v === 'object' ? JSON.stringify(v) : String(v))), ...Object.entries(files).flatMap(([k, f]) => at(k, `; filename="${f.name}"\r\nContent-Type: ${f.type}`, f.data)), `--${b}--\r\n`]);
  }
  const r = await fetch(apiBase(env) + method, { method: 'POST', headers, body, signal: AbortSignal.timeout(files ? 60000 : 20000) }), j = await r.json().catch(() => null);
  if (!j || !j.ok) throw Object.assign(new Error(method + ': ' + (j ? j.description : 'ответ ' + r.status)), { text: (j && j.description) || '', code: j ? j.error_code : 0, after: (j && j.parameters && j.parameters.retry_after) || 0 }); // code и after нужны рассылке
  return j.result;
}
export const say = (env, chat_id, text, kb) => tg(env, 'sendMessage', { chat_id, text, link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) });
// хозяину: сеть моргнула или Telegram просит подождать — пробуем ещё, такие письма терять нельзя
export async function tell(env, text, kb, n = 4) {
  if (+env.ADMIN_ID) for (;;) try { return await say(env, +env.ADMIN_ID, text, kb); } catch (e) { if (!--n || e.code === 400 || e.code === 403) return oops(env, 'письмо хозяину', e); await wait((e.after || 5) * 1000); }
}
// ответ сервера целиком, но не больше max байт
export async function bytes(r, max) {
  if (+(r.headers.get('content-length') || 0) > max) throw new Error('файл больше ' + mb(max));
  const rd = r.body.getReader(), a = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { rd.cancel().catch(() => { }); throw new Error('файл больше ' + mb(max)); } a.push(value); }
  const o = new Uint8Array(n); n = 0; for (const c of a) { o.set(c, n); n += c.length; } return o;
}
export async function tgFile(env, file_id, max) {
  const f = await tg(env, 'getFile', { file_id }), r = await fetch(apiBase(env).replace('/bot' + env.BOT_TOKEN + '/', '/file/bot' + env.BOT_TOKEN + '/') + f.file_path, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('файл Telegram: ответ ' + r.status); return bytes(r, max);
}
// склад файлов: на своём сервере это диск, на Cloudflare его нет и всё работает без запаса
export const read = async (env, key, none = null) => { try { const b = env.STORE && await env.STORE.get(key); return b ? JSON.parse(new TextDecoder().decode(b)) : none; } catch (e) { oops(env, 'склад ' + key, e); return none; } };
export const save = (env, key, o) => env.STORE ? env.STORE.put(key, enc.encode(JSON.stringify(o))).catch(e => oops(env, 'склад ' + key, e)) : undefined;
let myName = ''; export const botName = async env => myName ||= (await tg(env, 'getMe')).username;
export const getUser = (env, id) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
export const addUser = (env, id, name) => env.DB.prepare('INSERT INTO users (id, name, created) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET name = COALESCE(?2, name)').bind(id, name || null, now());
export async function plan(env) {
  const { results } = await env.DB.prepare('SELECT k, v FROM settings').all(), s = Object.fromEntries(results.map(r => [r.k, r.v])), num = (k, d) => s[k] === undefined || isNaN(+s[k]) ? d : +s[k];
  return {
    cents: num('cents', 0) || DEF.cents, days: num('days', 0) || DEF.days, free: num('free', 1) !== 0, copy: num('copy', 2), // copy: копии роликов хозяину — 2 в чат и админку, 1 только в админку, 0 не нужны
    trial: num('trial', 15), friend: num('friend', 30), bring: num('bring', 1), streak: num('streak', 1) === 1, open: num('open', 25), // минуты новичку и за друга, дни доступа за покупку друга, бонусы за серию дней, сколько NFT открыто без доступа: 0 — все
    sub: num('sub', 0) === 1, subs: parseSubs(s.subs), // обязательная подписка: включена ли и на какие каналы
    pause: num('pause', 0) === 1, pauseText: (s.pauseText || '').trim(), hello: (s.hello || '').trim() // на обновлении; приветствие бота, пусто — обычное
  };
}

/* ---------- слова и числа ---------- */
export const usd = c => '$' + (c / 100).toFixed(2).replace(/\.00$/, '');
export const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
export const days = n => n + ' ' + plural(n, 'день', 'дня', 'дней');
export const span = s => { const m = Math.max(1, Math.round(s / 60)), h = Math.floor(m / 60), d = Math.floor(h / 24), H = n => n + ' ' + plural(n, 'час', 'часа', 'часов'), M = n => n + ' ' + plural(n, 'минуту', 'минуты', 'минут'); return d ? days(d) + (h % 24 ? ' ' + H(h % 24) : '') : h ? H(h) + (m % 60 ? ' ' + M(m % 60) : '') : M(m); }; // не работал… 42 минуты
const ru = (s, o) => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', ...o });
export const date = s => ru(s, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (МСК)';
export const short = s => ru(s, { day: 'numeric', month: 'short' });
export const clock = s => ru(s, { hour: '2-digit', minute: '2-digit' });
export const nameOf = u => (u.username ? '@' + u.username : [u.first_name, u.last_name].filter(Boolean).join(' ')).slice(0, 80);
export const mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' МБ';
