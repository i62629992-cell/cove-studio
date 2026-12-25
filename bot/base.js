// Общее для бота: подписи, база, Telegram, даты
export const DAY = 86400, DEF = { cents: 50, days: 7 };
export const enc = new TextEncoder(), now = () => Math.floor(Date.now() / 1000);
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

/* ---------- Telegram и база ---------- */
export const apiBase = env => (env.TG_API || 'https://api.telegram.org') + '/bot' + env.BOT_TOKEN + '/';
export async function tg(env, method, params) {
  const r = await fetch(apiBase(env) + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params || {}) });
  const j = await r.json(); if (!j.ok) throw new Error(method + ': ' + j.description); return j.result;
}
export const say = (env, chat_id, text, kb) => tg(env, 'sendMessage', { chat_id, text, link_preview_options: { is_disabled: true }, ...(kb ? { reply_markup: { inline_keyboard: kb } } : {}) });
export const getUser = (env, id) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
export const addUser = (env, id, name) => env.DB.prepare('INSERT INTO users (id, name, created) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET name = COALESCE(?2, name)').bind(id, name || null, now());
export async function plan(env) {
  const { results } = await env.DB.prepare('SELECT k, v FROM settings').all(), s = Object.fromEntries(results.map(r => [r.k, +r.v]));
  return { cents: s.cents || DEF.cents, days: s.days || DEF.days, free: s.free !== 0, copy: s.copy ?? 2 }; // copy: копии роликов хозяину — 2 в чат и админку, 1 только в админку, 0 не нужны
}
export const usd = c => '$' + (c / 100).toFixed(2).replace(/\.00$/, '');
export const date = s => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ' (МСК)';
export const nameOf = u => (u.username ? '@' + u.username : [u.first_name, u.last_name].filter(Boolean).join(' ')).slice(0, 80);
export const short = s => new Date(s * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: 'numeric', month: 'short' });
export const mb = n => (n / 1048576).toFixed(1).replace('.', ',') + ' МБ';
