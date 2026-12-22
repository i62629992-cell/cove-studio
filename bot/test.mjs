// Проверка бота на локальном сервере с поддельным Telegram. Запуск: npm test
import { createServer } from 'node:http';
import { createHmac, randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const bin = process.env.WRANGLER || 'node_modules/wrangler/bin/wrangler.js', TOKEN = '1:TEST', calls = [];
const fake = createServer((q, s) => { const b = []; q.on('data', d => b.push(d)).on('end', () => {
  const method = q.url.split('/').pop(), body = Buffer.concat(b), ct = q.headers['content-type'] || '';
  calls.push({ method, body: /json/.test(ct) ? JSON.parse(body) : body, ct });
  if (method === 'sendDocument' && !q.headers['content-length']) console.log('! без content-length'); s.setHeader('content-type', 'application/json'); s.end(JSON.stringify({ ok: true, result: method === 'getMe' ? { username: 'test_bot' } : method === 'createInvoiceLink' ? 'https://t.me/$inv' : true }));
}); }).listen(8911);
const NODE = process.argv[2] === 'node'; // node test.mjs node — проверка версии для обычного хостинга
spawnSync(process.execPath, [NODE ? 'pack.mjs' : 'build.mjs'], { stdio: 'inherit' });
const dir = mkdtempSync(join(tmpdir(), 'cove-')), O = 'http://127.0.0.1:8912';
const sql = (...a) => { const r = spawnSync(process.execPath, [bin, 'd1', 'execute', 'cove-studio-db', '--local', '--persist-to', dir, '--yes', ...a], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr + r.stdout); };
if (!NODE) sql('--file', 'schema.sql');
const vars = { BOT_TOKEN: TOKEN, HOOK_SECRET: 'hs', SIGN_KEY: 'sk', ADMIN_ID: '1', TG_API: 'http://127.0.0.1:8911' };
const w = NODE ? spawn(process.execPath, ['fps/index.js'], { stdio: 'pipe', env: { ...process.env, ...vars, SERVER_PORT: '8912', PUBLIC_URL: O, DATA_DIR: dir, NO_POLL: '1', TEST: '1' } }) : spawn(process.execPath, [bin, 'dev', '--port', '8912', '--ip', '127.0.0.1', '--test-scheduled', '--persist-to', dir, ...Object.entries(vars).flatMap(([k, v]) => ['--var', k + ':' + v])], { stdio: 'pipe' });
let out = ''; w.stdout.on('data', d => out += d); w.stderr.on('data', d => out += d);
let n = 0; const ok = s => console.log('ok', ++n, s);
const hook = (u, secret = 'hs') => fetch(O + '/tg', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(u) });
const msg = (id, text, x) => hook({ message: { from: { id, first_name: 'T' + id }, chat: { id, type: 'private' }, text, ...x } });
const last = m => calls.filter(c => c.method === m).pop();
const init = (id, token = TOKEN, age = 0) => { const p = { auth_date: String(Math.floor(Date.now() / 1000) - age), query_id: 'q', user: JSON.stringify({ id, first_name: 'Т' }) }; const s = Object.entries(p).map(([k, v]) => k + '=' + v).sort().join('\n'); p.hash = createHmac('sha256', createHmac('sha256', 'WebAppData').update(token).digest()).update(s).digest('hex'); return new URLSearchParams(p).toString(); };
const enter = async raw => (await fetch(O + '/api/enter', { method: 'POST', body: raw })).json();
const pay = (id, charge, stars = 40) => msg(id, undefined, { successful_payment: { currency: 'XTR', total_amount: stars, invoice_payload: 'access:7', telegram_payment_charge_id: charge } });
let code = 0;
try {
  for (let i = 0; ; i++) { try { await fetch(O + '/'); break; } catch (e) { if (i > 120) throw new Error('сервер не запустился\n' + out); await new Promise(r => setTimeout(r, 250)); } }
  assert.equal((await hook({}, 'bad')).status, 403); ok('чужой вебхук отклонён');
  for (const p of ['/app.js', '/render.js', '/index.html', '/s/1-9999999999-' + '0'.repeat(40) + '/app.js']) assert.notEqual((await fetch(O + p, { redirect: 'manual' })).status, 200, p); ok('студию без оплаты не скачать');
  assert.equal((await enter('')).bot, 'test_bot'); assert.equal((await enter(init(5, '2:BAD'))).bot, 'test_bot'); assert.equal((await enter(init(5, TOKEN, 90000))).bot, 'test_bot'); ok('поддельный и старый вход отклонены');
  let e = await enter(init(5)); assert.equal(e.invoice, 'https://t.me/$inv'); assert.equal(e.stars, 40); assert.equal(e.days, 7); const inv = last('createInvoiceLink').body; assert.equal(inv.currency, 'XTR'); assert.equal(inv.prices[0].amount, 40); ok('без доступа показан счёт на 40 звёзд');
  await hook({ pre_checkout_query: { id: 'p', from: { id: 5 }, currency: 'XTR', total_amount: 40, invoice_payload: 'access:7' } }); assert.equal(last('answerPreCheckoutQuery').body.ok, true); ok('оплата подтверждается');
  assert.equal((await pay(5, 'c1')).status, 200); assert.equal((await pay(5, 'c1')).status, 200);
  e = await enter(init(5)); assert.match(e.url, /^\/s\/5-/); ok('после оплаты есть вход');
  await msg(1, '/admin'); assert.match(last('sendMessage').body.text, /Оплат: 1 на 40/); ok('повтор оплаты не засчитан дважды');
  const page = await fetch(O + e.url), html = await page.text(); assert.equal(page.status, 200); assert.match(html, /bridge\.js/); assert.doesNotMatch(html, /claude:search/);
  for (const f of ['app.js', 'render.js', 'flags.png', 'studio.css']) assert.equal((await fetch(O + e.url + f)).status, 200, f); assert.equal((await fetch(O + e.url + 'enter.html')).status, 404); ok('студия открывается');
  const file = randomBytes(22 * 1024 * 1024), r = await fetch(O + e.url + 'send?name=' + encodeURIComponent('Мой "ролик".mp4'), { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file });
  assert.equal(r.status, 200, await r.clone().text()); const d = last('sendDocument'), i0 = d.body.indexOf(file.subarray(0, 64)); assert.ok(i0 > 0 && d.body.subarray(i0, i0 + file.length).equals(file)); assert.match(d.body.subarray(0, i0).toString(), /name="chat_id"\r\n\r\n5\r\n/); assert.match(d.body.subarray(0, i0).toString(), /filename="Мой _ролик_\.mp4"/); ok('видео 22 МБ дошло в чат байт в байт');
  assert.equal((await fetch(O + e.url + 'send', { method: 'POST', body: 'x' })).status, 429); ok('частая отправка ограничена');
  await msg(5, '/web'); assert.match(last('sendMessage').body.reply_markup.inline_keyboard[0][0].url, /\/s\/5-/); ok('ссылка для браузера');
  await msg(5, '/give 5 100'); await msg(5, '/price 1'); assert.equal((await enter(init(6))).stars, 40); ok('чужой не управляет ботом');
  await msg(1, '/price 50'); assert.equal((await enter(init(6))).stars, 50); await msg(1, '/price 0'); assert.equal((await enter(init(6))).stars, 50); ok('хозяин меняет цену');
  await msg(1, '/give 6 1'); assert.ok((await enter(init(6))).url); await fetch(O + '/__scheduled?cron=17+*+*+*+*'); await fetch(O + '/__scheduled?cron=17+*+*+*+*'); assert.equal(calls.filter(c => c.method === 'sendMessage' && c.body.chat_id === 6 && /закончится/.test(c.body.text)).length, 1); ok('доступ вручную и одно напоминание');
  await msg(5, '/paysupport не работает'); assert.ok(calls.some(c => c.method === 'sendMessage' && c.body.chat_id === 1 && /не работает/.test(c.body.text))); ok('жалоба доходит хозяину');
  await msg(1, '/refund 5'); assert.equal(last('refundStarPayment').body.telegram_payment_charge_id, 'c1'); assert.ok((await enter(init(5))).invoice); assert.equal((await fetch(O + e.url, { redirect: 'manual' })).status, 302); ok('возврат закрывает доступ и старую ссылку');
  console.log('Все проверки прошли: ' + n);
} catch (e) { code = 1; console.error('ОШИБКА', e.message, '\n', out.slice(-1500)); }
if (process.env.HOLD) { console.log('HOLD', (await enter(init(6))).url); await new Promise(r => setTimeout(r, +process.env.HOLD * 1000)); }
w.kill(); fake.close(); await new Promise(r => setTimeout(r, 500)); rmSync(dir, { recursive: true, force: true }); process.exit(code);
