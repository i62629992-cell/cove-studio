// Проверка бота на локальном сервере с поддельным Telegram. Запуск: npm test
import { createServer } from 'node:http';
import { createHmac, randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const bin = process.env.WRANGLER || 'node_modules/wrangler/bin/wrangler.js', TOKEN = '1:TEST', calls = [], inv = new Map();
const fake = createServer((q, s) => { const b = []; q.on('data', d => b.push(d)).on('end', () => {
  if (/^\/(cb|xr)\//.test(q.url)) { // поддельные CryptoBot и xRocket
    const u = new URL(q.url, 'http://x'), p = b.length ? JSON.parse(Buffer.concat(b)) : {}, end = (o, c = 200) => { s.statusCode = c; s.setHeader('content-type', 'application/json'); s.end(JSON.stringify(o)); };
    if (u.pathname.startsWith('/cb/')) {
      if (q.headers['crypto-pay-api-token'] !== 'CBKEY') return end({ ok: false, error: { code: 401, name: 'UNAUTHORIZED' } }, 401);
      if (u.pathname.endsWith('createInvoice')) { const i = { invoice_id: 100 + inv.size, status: 'active', payload: p.payload, amount: p.amount, fiat: p.fiat, bot_invoice_url: 'https://t.me/CryptoBot?start=IV' }; inv.set(String(i.invoice_id), i); return end({ ok: true, result: i }); }
      const ids = u.searchParams.get('invoice_ids').split(','); return end({ ok: true, result: { items: ids.map(x => inv.get(x)).filter(Boolean) } });
    }
    if (q.headers.authorization !== 'Bearer XRKEY') return end({ title: 'Unauthorized' }, 401);
    if (q.method === 'POST') { const i = { id: 'x' + inv.size, status: 'active', clientInvoiceId: p.clientInvoiceId, priceAmount: p.priceAmount, priceCurrency: p.priceCurrency, links: { telegramBotLink: 'https://t.me/xrocket?start=inv' } }; inv.set(i.id, i); return end(i, 201); }
    return end(inv.get(u.searchParams.get('invoiceId')) || {});
  }
  const method = q.url.split('/').pop(), body = Buffer.concat(b), ct = q.headers['content-type'] || '';
  calls.push({ method, body: /json/.test(ct) ? JSON.parse(body) : body, ct });
  if (method === 'sendDocument' && !q.headers['content-length']) console.log('! без content-length'); s.setHeader('content-type', 'application/json'); s.end(JSON.stringify({ ok: true, result: method === 'getMe' ? { username: 'test_bot' } : true }));
}); }).listen(8911);
const NODE = process.argv[2] === 'node'; // node test.mjs node — проверка версии для обычного хостинга
spawnSync(process.execPath, [NODE ? 'pack.mjs' : 'build.mjs'], { stdio: 'inherit' });
const dir = mkdtempSync(join(tmpdir(), 'cove-')), O = 'http://127.0.0.1:8912';
const sql = (...a) => { const r = spawnSync(process.execPath, [bin, 'd1', 'execute', 'cove-studio-db', '--local', '--persist-to', dir, '--yes', ...a], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr + r.stdout); };
if (!NODE) sql('--file', 'schema.sql');
const vars = { BOT_TOKEN: TOKEN, HOOK_SECRET: 'hs', SIGN_KEY: 'sk', ADMIN_ID: '1', TG_API: 'http://127.0.0.1:8911', CB_API: 'http://127.0.0.1:8911/cb', XR_API: 'http://127.0.0.1:8911/xr', CRYPTOBOT: 'CBKEY', XROCKET: 'XRKEY' };
const w = NODE ? spawn(process.execPath, ['fps/index.js'], { stdio: 'pipe', env: { ...process.env, ...vars, SERVER_PORT: '8912', PUBLIC_URL: O, DATA_DIR: dir, NO_POLL: '1', TEST: '1' } }) : spawn(process.execPath, [bin, 'dev', '--port', '8912', '--ip', '127.0.0.1', '--test-scheduled', '--persist-to', dir, ...Object.entries(vars).flatMap(([k, v]) => ['--var', k + ':' + v])], { stdio: 'pipe' });
let out = ''; w.stdout.on('data', d => out += d); w.stderr.on('data', d => out += d);
let n = 0; const ok = s => console.log('ok', ++n, s);
const hook = (u, secret = 'hs') => fetch(O + '/tg', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(u) });
const msg = (id, text, x) => hook({ message: { from: { id, first_name: 'T' + id }, chat: { id, type: 'private' }, text, ...x } });
const last = m => calls.filter(c => c.method === m).pop();
const init = (id, token = TOKEN, age = 0) => { const p = { auth_date: String(Math.floor(Date.now() / 1000) - age), query_id: 'q', user: JSON.stringify({ id, first_name: 'Т' }) }; const s = Object.entries(p).map(([k, v]) => k + '=' + v).sort().join('\n'); p.hash = createHmac('sha256', createHmac('sha256', 'WebAppData').update(token).digest()).update(s).digest('hex'); return new URLSearchParams(p).toString(); };
const IPH = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15', AND = 'Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A; wv) AppleWebKit/537.36 Telegram-Android/11.2 (Samsung SM-S918B; Android 14; SDK 34; HIGH)';
// вход как у устройства: ключ живёт только в cookie
const enter = async (raw, ck, ua = IPH) => { const x = await fetch(O + '/api/enter', { method: 'POST', body: raw, headers: { 'user-agent': ua, ...(ck ? { cookie: ck } : {}) } }), j = await x.json(), c = x.headers.get('set-cookie'); return { ...j, status: x.status, full: c, ck: c ? c.split(';')[0] : ck }; };
const get = (p, ck, o = {}) => fetch(O + p, { redirect: 'manual', ...o, headers: { ...(ck ? { cookie: ck } : {}), ...o.headers } });
const cron = () => fetch(O + '/__scheduled?cron=17+*+*+*+*'), press = (id, data) => hook({ callback_query: { id: 'q', from: { id, first_name: 'T' + id }, data } }), text = () => last('sendMessage').body.text;
let code = 0;
try {
  for (let i = 0; ; i++) { try { await fetch(O + '/'); break; } catch (e) { if (i > 120) throw new Error('сервер не запустился\n' + out); await new Promise(r => setTimeout(r, 250)); } }
  assert.equal((await hook({}, 'bad')).status, 403); ok('чужой вебхук отклонён');
  for (const p of ['/s.js', '/app.js', '/index.html', '/studio/s.js', '/studio/index.html', '/studio/', '/go/' + '0'.repeat(48)]) assert.notEqual((await get(p, 'cs=' + '0'.repeat(48))).status, 200, p); ok('код студии без входа не скачать');
  assert.equal((await enter('')).bot, 'test_bot'); assert.equal((await enter(init(5, '2:BAD'))).bot, 'test_bot'); assert.equal((await enter(init(5, TOKEN, 11000))).bot, 'test_bot'); ok('вход только из Telegram: поддельный и старый отклонены');
  let e = await enter(init(5)); assert.equal(e.url, '/studio/'); assert.match(e.full, /HttpOnly; Secure/); ok('сейчас бесплатно: вошёл без оплаты');
  await press(5, 'pay:cb'); assert.match(text(), /бесплатн/); assert.equal(inv.size, 0); ok('в бесплатном режиме счёт не выставляется');
  const page = await get('/studio/', e.ck), html = await page.text(); assert.equal(page.status, 200); assert.match(html, /src="s\.js"/); assert.doesNotMatch(html, /claude:search|app\.js/);
  for (const f of ['s.js', 'flags.png', 'studio.css', 'covesms.jpg']) assert.equal((await get('/studio/' + f, e.ck)).status, 200, f); assert.equal((await get('/studio/enter.html', e.ck)).status, 404); ok('студия открывается');
  const js = await (await get('/studio/s.js', e.ck)).text(), mk = /cv[0-9a-f]{16}/.exec(js)[0]; assert.notEqual(mk, 'cv0000000000000000'); await msg(1, '/leak ' + mk); assert.match(text(), /\(5\)/); ok('по метке в коде видно, чья копия');
  const e2 = await enter(init(5), undefined, AND); assert.equal(e2.url, '/studio/'); assert.equal((await get('/studio/ping', e.ck, { method: 'POST' })).status, 403); assert.equal((await get('/studio/ping', e2.ck, { method: 'POST' })).status, 200); assert.equal((await enter(init(5), e2.ck)).full, null); ok('новый вход закрывает прежний, повторный на том же устройстве — нет');
  assert.equal((await get('/studio/ping', e2.ck, { method: 'POST', headers: { origin: 'https://evil.example' } })).status, 403); ok('чужой сайт не действует от имени человека');
  await enter(init(7)); await msg(1, '/online'); assert.match(text(), /Сейчас в студии: 2/); assert.match(text(), /iPhone, iOS 18\.3/); assert.match(text(), /Android, Samsung SM-S918B/); assert.match(text(), /За сутки: 2/); ok('/online показывает людей и устройства');
  const file = randomBytes(22 * 1024 * 1024), x = await get('/studio/send?name=' + encodeURIComponent('Мой "ролик".mp4'), e2.ck, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file });
  assert.equal(x.status, 200, await x.clone().text()); const d = last('sendDocument'), i0 = d.body.indexOf(file.subarray(0, 64)); assert.ok(i0 > 0 && d.body.subarray(i0, i0 + file.length).equals(file)); assert.match(d.body.subarray(0, i0).toString(), /name="chat_id"\r\n\r\n5\r\n/); assert.match(d.body.subarray(0, i0).toString(), /filename="Мой _ролик_\.mp4"/); assert.match(d.body.subarray(0, i0).toString(), /name="reply_markup"\r\n\r\n\{"inline_keyboard".*tiktok\.com\/upload/); ok('видео 22 МБ дошло в чат байт в байт, под ним кнопка TikTok');
  assert.equal((await get('/studio/send', e2.ck, { method: 'POST', body: 'x' })).status, 429); ok('частая отправка ограничена');
  await msg(5, '/give 5 100'); await msg(5, '/paid'); await msg(5, '/price 1'); assert.equal((await enter(init(7))).url, '/studio/'); ok('чужой не управляет ботом');

  await msg(1, '/paid'); assert.match(text(), /платная: \$0\.50 за 7/); assert.equal((await get('/studio/', e2.ck)).status, 302); assert.equal((await get('/studio/s.js', e2.ck)).status, 403); let z = await enter(init(5)); assert.equal(z.price, '$0.50'); assert.deepEqual(z.pay.map(w => w.id), ['cb', 'xr']); ok('/paid: бесплатный вход закрыт, показана цена');
  await press(5, 'pay:cb'); let o = [...inv.values()].pop(); assert.equal(o.amount, '0.50'); assert.equal(o.fiat, 'USD'); assert.equal(last('sendMessage').body.reply_markup.inline_keyboard[0][0].url, 'https://t.me/CryptoBot?start=IV'); await press(5, 'pay:cb'); assert.equal(inv.size, 1); ok('счёт CryptoBot на $0.50, второй не плодится');
  await press(5, 'chk:cb'); assert.match(text(), /пока не видно/); assert.equal((await enter(init(5))).url, undefined); ok('«Я оплатил» без оплаты не открывает доступ');
  o.status = 'paid'; await Promise.all([press(5, 'chk:cb'), cron(), press(5, 'chk:cb')]); await cron(); z = await enter(init(5)); assert.equal(z.url, '/studio/'); await msg(1, '/admin'); assert.match(text(), /Оплат: 1 на \$0\.50/); assert.equal(calls.filter(c => c.method === 'sendMessage' && c.body.chat_id === 5 && /Оплата получена/.test(c.body.text)).length, 1); ok('оплата открывает доступ и считается один раз');
  const p = await (await fetch(O + '/api/pay', { method: 'POST', body: JSON.stringify({ way: 'xr', init: init(8) }) })).json(); assert.equal(p.url, 'https://t.me/xrocket?start=inv'); o = [...inv.values()].pop(); assert.equal(o.priceAmount, '0.50'); assert.equal(o.priceCurrency, 'USDT'); o.status = 'paid'; await cron(); assert.equal((await enter(init(8))).url, '/studio/'); assert.equal((await fetch(O + '/api/pay', { method: 'POST', body: JSON.stringify({ way: 'xr', init: init(8, '2:BAD') }) })).status, 403); ok('xRocket: счёт из студии, доступ сам открылся');
  await msg(1, '/price 0,7'); assert.equal((await enter(init(9))).price, '$0.70'); await msg(1, '/price 0'); assert.equal((await enter(init(9))).price, '$0.70'); ok('хозяин меняет цену');
  await msg(1, '/give 6 1'); assert.ok((await enter(init(6))).url); await cron(); await cron(); assert.equal(calls.filter(c => c.method === 'sendMessage' && c.body.chat_id === 6 && /закончится/.test(c.body.text)).length, 1); ok('доступ вручную и одно напоминание');
  await msg(5, '/paysupport не работает'); assert.ok(calls.some(c => c.method === 'sendMessage' && c.body.chat_id === 1 && /не работает/.test(c.body.text))); ok('жалоба доходит хозяину');
  await msg(1, '/refund 5'); assert.equal((await get('/studio/', z.ck)).status, 302); ok('отмена оплаты закрывает доступ');
  let lim = 0; for (let i = 0; i < 25; i++) if ((await enter(init(6))).status === 429) lim++; assert.ok(lim >= 4 && lim <= 6, 'lim ' + lim); assert.ok(calls.some(c => c.method === 'sendMessage' && c.body.chat_id === 1 && /10 входов/.test(c.body.text))); ok('больше 20 входов за сутки нельзя, хозяин предупреждён');
  await msg(1, '/free'); assert.equal((await enter(init(9))).url, '/studio/'); ok('/free снова открывает всем');
  if (NODE) {
    const ip = { headers: { 'x-forwarded-for': '9.9.9.9' } }, st = []; for (let i = 0; i < 200; i++) st.push((await get('/', '', ip)).status); assert.equal(st[0], 200); assert.equal(st[199], 429); assert.equal((await get('/', '', { headers: { 'x-forwarded-for': '9.9.9.8' } })).status, 200); ok('поток с одного адреса отбит, остальные заходят');
    assert.equal((await get('/api/enter', '', { method: 'POST', body: 'x'.repeat(20000) })).status, 413); const gz = await get('/studio/s.js', (await enter(init(9))).ck, { headers: { 'accept-encoding': 'gzip' } }); assert.equal(gz.headers.get('content-encoding'), 'gzip'); assert.match(await gz.text(), /cv[0-9a-f]{16}/); ok('большие запросы отбиты, код сжат');
  }
  console.log('Все проверки прошли: ' + n);
} catch (e) { code = 1; console.error('ОШИБКА', e.message, '\n', out.slice(-1500)); }
if (process.env.HOLD) { console.log('HOLD', JSON.stringify(await enter(init(77)))); await new Promise(r => setTimeout(r, +process.env.HOLD * 1000)); }
w.kill(); fake.close(); await new Promise(r => setTimeout(r, 500)); rmSync(dir, { recursive: true, force: true }); process.exit(code);
