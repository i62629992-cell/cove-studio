// Оплата доступа: CryptoBot и xRocket. Экраны оплаты — в menu.js
import { log } from './acts.js';
import { DAY, rnd, say, tell, oops, botName, getUser, plan, usd, days, date, now } from './base.js';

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
      for (const o of list) { try { const i = await PAY.xr.req(env, 'invoice?invoiceId=' + encodeURIComponent(o.ext)); if (i.status === 'paid' && i.clientInvoiceId === o.id) ok.push(o); } catch (e) { oops(env, 'xRocket', e); } }
      return ok;
    }
  }
};
export const ways = env => Object.keys(PAY).filter(k => PAY[k].key(env)).map(id => ({ id, name: PAY[id].name }));
export async function order(env, uid, prov) {
  const P = PAY[prov], p = await plan(env), t = now(); if (!P || !P.key(env)) throw new Error('способ оплаты выключен');
  const old = await env.DB.prepare('SELECT * FROM orders WHERE uid = ? AND prov = ? AND done = 0 AND at > ? AND cents = ? AND days = ? ORDER BY at DESC LIMIT 1').bind(uid, prov, t - 2400, p.cents, p.days).first();
  if (old) return old; // открытый счёт не плодим
  const o = { id: 'o' + rnd().slice(0, 24), uid, prov, cents: p.cents, days: p.days, at: t }, x = await P.create(env, o, `Доступ к студии на ${days(p.days)}`, 'https://t.me/' + await botName(env));
  if (!P.hosts.test(x.url || '')) throw new Error('странная ссылка на оплату');
  await env.DB.prepare('INSERT INTO orders (id, uid, prov, ext, url, cents, days, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(o.id, uid, prov, x.ext, x.url, o.cents, o.days, t).run();
  return { ...o, ...x };
}
async function grant(env, origin, o) {
  const p = await plan(env), host = 'SELECT inviter FROM bonus WHERE uid = ?3 AND inviter > 0 AND inviter <> ?3 AND inviter NOT IN (SELECT uid FROM bans)';
  // одна транзакция: сколько бы раз ни пришла оплата, срок прибавится один раз
  const t = now(), r = await env.DB.batch([
    env.DB.prepare('UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE id = ?3 AND EXISTS (SELECT 1 FROM orders WHERE id = ?4 AND done = 0)').bind(t, o.days * DAY, o.uid, o.id),
    // друг купил впервые: тому, кто его позвал, дни доступа. Выданное хозяином вручную покупкой не считается
    env.DB.prepare(`UPDATE users SET until = MAX(until, ?1) + ?2, reminded = 0 WHERE ?2 > 0 AND id = (${host}) AND EXISTS (SELECT 1 FROM orders WHERE id = ?4 AND done = 0) AND NOT EXISTS (SELECT 1 FROM orders WHERE uid = ?3 AND done = 1)`).bind(t, p.bring * DAY, o.uid, o.id),
    env.DB.prepare('UPDATE orders SET done = 1, paid = ?1 WHERE id = ?2 AND done = 0').bind(t, o.id)]);
  if (!r[2].meta.changes) return; let came = '';
  if (r[1].meta.changes) try {
    const b = await env.DB.prepare('SELECT b.inviter id, u.name, u.until FROM bonus b JOIN users u ON u.id = b.inviter WHERE b.uid = ?').bind(o.uid).first(); came = `\nПозвал: ${b.name || 'ID ' + b.id}, за это ${days(p.bring)} доступа`; await log(env, b.id, 'bonus', `+${days(p.bring)}, друг купил доступ`);
    say(env, b.id, `Друг купил доступ. Вам ${days(p.bring)} полного доступа, до ${date(b.until)}.`, [[{ text: 'Мои бонусы', callback_data: 'bonus' }]]).catch(() => { });
  } catch (e) { oops(env, 'награда за друга', e); }
  const u = await getUser(env, o.uid); await log(env, o.uid, 'paid', usd(o.cents));
  await say(env, o.uid, `Оплата получена. Доступ открыт до ${date(u.until)}.`, [[{ text: 'Открыть студию', web_app: { url: origin + '/' }, style: 'danger' }]]).catch(() => { });
  if (+env.ADMIN_ID !== o.uid) await tell(env, `Оплата: ${usd(o.cents)} через ${PAY[o.prov].name}\n${u.name || 'Без имени'} · ID ${o.uid}${came}`);
}
// проверяет неоплаченные счета не старше age секунд
export async function settle(env, origin, age, uid = 0) {
  const { results } = await env.DB.prepare('SELECT * FROM orders WHERE done = 0 AND at > ?1 AND (?2 = 0 OR uid = ?2) ORDER BY at DESC LIMIT 100').bind(now() - age, uid).all(); let n = 0;
  for (const k of Object.keys(PAY)) {
    const list = results.filter(o => o.prov === k); if (!list.length || !PAY[k].key(env)) continue;
    try { for (const o of await PAY[k].paid(env, list)) { await grant(env, origin, o); n++; } } catch (e) { oops(env, 'оплата ' + PAY[k].name, e); }
  }
  return n;
}
