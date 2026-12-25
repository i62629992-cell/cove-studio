// Оплата доступа: CryptoBot и xRocket
import { DAY, json, rnd, tg, say, getUser, plan, usd, date, now } from './base.js';
const BACK = [{ text: '‹ Назад', callback_data: 'home' }];

/* ---------- оплата: счёт в CryptoBot или xRocket, бот сам спрашивает, оплачен ли он ---------- */
async function call(url, headers, body) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => null); if (!r.ok || !j || j.ok === false) throw new Error(new URL(url).pathname + ' ' + r.status + ' ' + JSON.stringify(j && (j.error || j.title || j.detail || j.message) || '').slice(0, 200)); return j;
}
export const PAY = {
  cb: {
    name: 'CryptoBot', key: env => env.CRYPTOBOT, hosts: /^https:\/\/(t\.me|app\.send\.tg|app\.cr\.bot)\//,
    req: (env, m, b) => call((env.CB_API || 'https://pay.crypt.bot') + '/api/' + m, { 'Crypto-Pay-API-Token': env.CRYPTOBOT }, b),
    check: async env => (await PAY.cb.req(env, 'getMe')).result.name,
    async create(env, o, text, back) {
      const i = (await PAY.cb.req(env, 'createInvoice', { currency_type: 'fiat', fiat: 'USD', amount: (o.cents / 100).toFixed(2), description: text, payload: o.id, expires_in: 3600, allow_comments: false, ...(back ? { paid_btn_name: 'openBot', paid_btn_url: back } : {}) })).result;
      return { ext: String(i.invoice_id), url: i.bot_invoice_url || i.pay_url };
    },
    async paid(env, list) {
      const r = (await PAY.cb.req(env, 'getInvoices?count=1000&invoice_ids=' + list.map(o => o.ext).join(','))).result, a = r.items || r;
      return list.filter(o => a.some(i => String(i.invoice_id) === o.ext && i.status === 'paid' && i.payload === o.id));
    }
  },
  xr: {
    name: 'xRocket', key: env => env.XROCKET, hosts: /^https:\/\/t\.me\//,
    req: (env, m, b) => call((env.XR_API || 'https://pay.api.xrocket.exchange') + '/api/v1/' + m, { authorization: 'Bearer ' + env.XROCKET }, b),
    check: async env => (await PAY.xr.req(env, 'app-info')).name,
    async create(env, o, text, back) {
      const i = await PAY.xr.req(env, 'invoices', { priceCurrency: 'USDT', priceAmount: (o.cents / 100).toFixed(2), numPayments: 1, clientInvoiceId: o.id, description: text, expiresIn: 3600e3, ...(back ? { url: { successUrl: back } } : {}) });
      return { ext: String(i.id), url: i.links.telegramBotLink || i.links.telegramMiniAppLink };
    },
    async paid(env, list) {
      const ok = [];
      for (const o of list) { try { const i = await PAY.xr.req(env, 'invoice?invoiceId=' + encodeURIComponent(o.ext)); if (i.status === 'paid' && i.clientInvoiceId === o.id) ok.push(o); } catch (e) { console.error('xrocket', e.message); } }
      return ok;
    }
  }
};
export const ways = env => Object.keys(PAY).filter(k => PAY[k].key(env)).map(id => ({ id, name: PAY[id].name }));
let botName = '';
export async function order(env, uid, prov) {
  const P = PAY[prov], p = await plan(env), t = now(); if (!P || !P.key(env)) throw new Error('способ оплаты выключен');
  const old = await env.DB.prepare('SELECT * FROM orders WHERE uid = ? AND prov = ? AND done = 0 AND at > ? AND cents = ? AND days = ? ORDER BY at DESC LIMIT 1').bind(uid, prov, t - 2400, p.cents, p.days).first();
  if (old) return old; // открытый счёт не плодим
  botName ||= (await tg(env, 'getMe')).username;
  const o = { id: 'o' + rnd().slice(0, 24), uid, prov, cents: p.cents, days: p.days, at: t }, x = await P.create(env, o, `Доступ к студии на ${p.days} дн.`, 'https://t.me/' + botName);
  if (!P.hosts.test(x.url || '')) throw new Error('странная ссылка на оплату');
  await env.DB.prepare('INSERT INTO orders (id, uid, prov, ext, url, cents, days, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(o.id, uid, prov, x.ext, x.url, o.cents, o.days, t).run();
  return { ...o, ...x };
}
async function grant(env, origin, o) {
  // одна транзакция: сколько бы раз ни пришла оплата, срок прибавится один раз
  const t = now(), r = await env.DB.batch([
    env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE id = ?3 AND EXISTS (SELECT 1 FROM orders WHERE id = ?4 AND done = 0)').bind(t, o.days * DAY, o.uid, o.id),
    env.DB.prepare('UPDATE orders SET done = 1, paid = ?1 WHERE id = ?2 AND done = 0').bind(t, o.id)]);
  if (!r[1].meta.changes) return;
  const u = await getUser(env, o.uid);
  await say(env, o.uid, `Оплата получена. Доступ открыт до ${date(u.until)}.`, [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }]]).catch(() => { });
  if (+env.ADMIN_ID && +env.ADMIN_ID !== o.uid) await say(env, +env.ADMIN_ID, `💫 Оплата: ${usd(o.cents)} через ${PAY[o.prov].name} от ${u.name || ''} (${o.uid})`).catch(() => { });
}
// проверяет неоплаченные счета не старше age секунд
export async function settle(env, origin, age, uid = 0) {
  const { results } = await env.DB.prepare('SELECT * FROM orders WHERE done = 0 AND at > ?1 AND (?2 = 0 OR uid = ?2) ORDER BY at DESC LIMIT 100').bind(now() - age, uid).all(); let n = 0;
  for (const k of Object.keys(PAY)) {
    const list = results.filter(o => o.prov === k); if (!list.length || !PAY[k].key(env)) continue;
    try { for (const o of await PAY[k].paid(env, list)) { await grant(env, origin, o); n++; } } catch (e) { console.error('pay', k, e.message); }
  }
  return n;
}
export async function buy(env, id) {
  const w = ways(env), p = await plan(env);
  if (p.free) return say(env, id, 'Сейчас студия бесплатная, платить не нужно. Нажмите /start');
  if (!w.length) return say(env, id, id === +env.ADMIN_ID ? 'Оплата ещё не подключена. Пришлите ключи:\n/cryptobot КЛЮЧ\n/xrocket КЛЮЧ' : 'Оплата временно недоступна, загляните чуть позже.');
  return say(env, id, `Доступ на ${p.days} дн. — ${usd(p.cents)}. Как оплатить?`, [...w.map(x => [{ text: x.name, callback_data: 'pay:' + x.id }]), BACK]);
}
