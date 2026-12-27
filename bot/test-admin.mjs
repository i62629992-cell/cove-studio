// Проверка пульта хозяина: настоящий сервер, поддельный Telegram. Запуск: TPORT=9121 node test-admin.mjs
// STAND=600 — ничего не проверять, а заполнить базу выдуманными людьми и подержать сервер столько секунд (для снимков)
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const E = process.env, TP = +E.TPORT || 8921, TOKEN = '1:TEST', O = 'http://127.0.0.1:' + (TP + 1), DAY = 86400, H3 = 10800, T = () => Math.floor(Date.now() / 1000), dayOf = t => Math.floor((t + H3) / DAY);
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- поддельный Telegram ---------- */
const calls = [], shut = new Set(), PIX = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z', 'base64');
const pics = E.PICS && existsSync(E.PICS) ? readdirSync(E.PICS).filter(f => f.endsWith('.jpg')) : [], CLIP = E.CLIP && existsSync(E.CLIP) ? readFileSync(E.CLIP) : Buffer.from('VIDEO');
const fake = createServer((q, s) => { const b = []; q.on('data', d => b.push(d)).on('end', () => {
  const end = (o, c = 200) => { s.statusCode = c; s.setHeader('content-type', 'application/json'); s.end(JSON.stringify(o)); };
  if (q.url.startsWith('/file/')) { // файлы: картинка ролика — по имени сценария, если для снимков дали папку с кадрами
    const f = decodeURIComponent(q.url.split('/').pop()), m = /^T(\w+)-(\d)-/.exec(f), l = m ? pics.filter(x => x.startsWith(m[1] + '-')) : [];
    if (/\.mp4$/.test(f)) { s.setHeader('content-type', 'application/octet-stream'); return s.end(CLIP); }
    return s.end(l.length ? readFileSync(join(E.PICS, l[+m[2] % l.length])) : pics.length && /^P/.test(f) ? readFileSync(join(E.PICS, 'pink-58.jpg')) : PIX);
  }
  const method = q.url.split('/').pop(), raw = Buffer.concat(b), body = /json/.test(q.headers['content-type'] || '') ? JSON.parse(raw.toString() || '{}') : raw; calls.push({ method, body });
  if (shut.has(+body.chat_id)) return end({ ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' }, 403);
  if (method === 'getFile') return body.file_id === 'BIG' ? end({ ok: false, error_code: 400, description: 'Bad Request: file is too big' }, 400) : end({ ok: true, result: { file_path: /^F/.test(body.file_id) ? 'videos/' + body.file_id + '.mp4' : /^HTML/.test(body.file_id) ? 'documents/page.html' : 'photos/' + body.file_id + '.jpg' } });
  end({ ok: true, result: method === 'getMe' ? { username: 'test_bot' } : { message_id: calls.length, document: { file_id: 'F' + calls.length, thumbnail: { file_id: 'T' + calls.length } } } });
}); }).listen(TP);

/* ---------- база: выдуманные люди ---------- */
const FIRST = 'Лера Тимур Соня Артём Даша Кирилл Аня Матвей Ника Глеб Вика Егор Полина Рома Алиса Марк Катя Илья Мила Денис Ева Стас Юля Арсен Настя Лёша Карина Миша Варя Саша'.split(' '), NICK = 'snegopad mandarin tihiy_chat okno_v_nebo plombir zimavgorode lunnaya kotvsvitere severnoe vechernii pautinka fonarik kaplya_leto ryzhiy_les tochka_net pyatnica oblako_9 vtoroy_etazh klubnika marshrut_7'.split(' ');
const DEV = [['iPhone, iOS 26.1', 30], ['iPhone, iOS 18.6', 14], ['iPhone, iOS 26.0', 9], ['iPhone, iOS 17.5', 4], ['Android, Samsung SM-A556B', 9], ['Android, Samsung SM-S918B', 7], ['Android, Xiaomi 23021RAAEG', 7], ['Android, Redmi 2312DRA50G', 5], ['Android, HONOR REA-NX9', 4], ['Android, realme RMX3834', 3], ['Компьютер, Windows', 6], ['Компьютер, Mac', 2]];
const TPL = [['nftnum', 26], ['bear', 17], ['solo', 14], ['ice', 11], ['', 9], ['xmas', 9], ['pink', 7], ['spamwar', 6], ['dream', 5], ['code', 5], ['toast', 4], ['bearsun', 3], ['cash', 3], ['love', 2], ['tree', 2], ['five', 1]];
const GIFT = [['g5868290979907241513', 30], ['plushpepe-22', 24], ['g5170145012310081615', 15], ['swisswatch-88', 13], ['heartlocket-88', 12], ['g5168103777563050263', 10], ['toybear-2', 9], ['astralshard-88', 8], ['g5170521118301225164', 7], ['eternalrose-22', 6], ['lootbag-22', 5], ['scaredcat-88', 4]];
const HOUR = [6, 3, 2, 1, 1, 1, 2, 5, 8, 9, 9, 10, 12, 14, 17, 21, 23, 25, 28, 33, 36, 32, 24, 13];
function fill(db, { people = 460, videos = 980, days = 90, seed = 11, busy = 5, plain = false } = {}) {
  let s = seed; const R = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, any = a => a[Math.floor(R() * a.length)], hex = n => Array.from({ length: n }, () => Math.floor(R() * 16).toString(16)).join(''), pick = l => { let x = R() * l.reduce((a, b) => a + b[1], 0); for (const [v, w] of l) if ((x -= w) < 0) return v; return l[0][0]; };
  const t = T(), d = dayOf(t), d0 = i => (d - days + 1 + i) * DAY - H3, hour = () => pick(HOUR.map((w, h) => [h, w])) * 3600 + Math.floor(R() * 3600), at = i => { const x = d0(i) + hour(); return x < t - 60 ? x : null; };
  const W = Array.from({ length: days }, (_, i) => { const wd = (d - days + 1 + i + 4) % 7; return (0.25 + 0.75 * (i / days) ** 1.4) * (wd === 0 || wd === 6 ? 1.3 : 1) * (0.8 + R() * 0.4); }), WS = W.reduce((a, b) => a + b);
  const P = q => db.prepare(q), U = P('INSERT OR IGNORE INTO users (id, name, until, created) VALUES (?, ?, ?, ?)'), V = P('INSERT OR IGNORE INTO visits (d, uid) VALUES (?, ?)'), S = P('INSERT INTO sessions (id, uid, at, live, seen, dev) VALUES (?, ?, ?, ?, ?, ?)'), M = P('INSERT INTO videos (id, uid, name, size, at, file, open) VALUES (?, ?, ?, ?, ?, ?, ?)'), K = P('INSERT INTO made (id, tpl, gifts, thumb) VALUES (?, ?, ?, ?)'), G = P('INSERT OR REPLACE INTO doing (uid, tpl, at) VALUES (?, ?, ?)');
  const L = [], list = P('SELECT COUNT(*) n FROM users').get().n; db.exec('BEGIN');
  for (let i = 0; i < days; i++) {
    const act = new Map(), come = i === days - 1 ? W[i] * ((t - d0(i)) / DAY) : W[i];
    for (let k = Math.round(people * come / WS); k > 0; k--) { const c = at(i); if (!c) continue; const n = L.length + list, name = plain ? 'Человек ' + n : R() < .55 ? '@' + any(NICK) + (R() < .6 ? '_' + Math.floor(R() * 90 + 10) : '') : any(FIRST) + (R() < .4 ? ' ' + any([...'АБВГДКЛМНПРС']) + '.' : ''), u = { id: 510000000 + n * 7919 + Math.floor(R() * 7000), dev: pick(DEV) }; L.push(u); U.run(u.id, name, 0, c); if (R() < .74) act.set(u, c + 40); }
    for (let k = Math.round(L.length * .085); k > 0; k--) { const u = L[Math.floor(L.length * (1 - R() ** 2))], c = at(i); if (u && c && !act.has(u)) act.set(u, c); }
    const A = [...act].sort((a, b) => a[1] - b[1]); for (const [u, c] of A) { V.run(d - days + 1 + i, u.id); if (c > t - 2 * DAY) S.run(hex(64), u.id, c, 1, Math.min(t - 300, c + 200 + Math.floor(R() * 2400)), u.dev); }
    for (let k = Math.round(videos * come / WS); k > 0 && A.length; k--) { const [u, c] = any(A), id = hex(16), tpl = pick(TPL), open = R() < .93 ? 1 : 0, v = c + 200 + Math.floor(R() * 1500); if (v > t - 30) continue; M.run(id, u.id, (R() < .5 ? 'ролик' : 'Мой ролик ' + k) + '.mp4', 4.2e6 + Math.floor(R() * 9e6), v, v > t - 30 * DAY ? 'F' + id : null, open); if (i > days - 60) K.run(id, tpl, [...new Set(Array.from({ length: Math.floor(R() * 4) }, () => pick(GIFT)))].join(','), R() < .94 ? `T${tpl || 'love'}-${Math.floor(R() * 3)}-${id}` : null); }
  }
  const on = L.slice(-60).filter((u, i) => i % 7 === 3).slice(0, busy); for (const [i, u] of on.entries()) { V.run(d, u.id); S.run(hex(64), u.id, t - 900 + i * 150, 1, t + 3600, u.dev); G.run(u.id, ['nftnum', 'pink', '', 'solo', 'bear', 'ice'][i % 6], t - 20); }
  db.exec('COMMIT'); return { people: L, on };
}
function stand(db) { // то, чего не даёт счётчик: вопросы, оплаты, рассылки, простои
  const { people: L, on } = fill(db), t = T(), Q = db.prepare('INSERT INTO asks (uid, at, text, file, kind, answer, answered) VALUES (?, ?, ?, ?, ?, ?, ?)'), who = i => L[L.length - 4 - i * 9].id;
  [[2, 'не могу поменять фото у второго человека, где это нажать', 'P1', 'photo'], [26, 'Здравствуйте, а можно сделать чтобы мишка появлялся два раза подряд и номер не показывался', '', ''], [74, 'видео скачалось без звука', 'Fask', 'video'], [190, 'спасибо очень круто получилось', '', '']].forEach(([m, x, f, k], i) => Q.run(who(i), t - m * 60, x, f || null, k || null, null, 0));
  [[300, 'как добавить свой нфт по ссылке', 'Нажмите «Подарки», потом «По ссылке», и вставьте адрес подарка.', 12], [1500, 'студия не открывается пишет подождите', 'Закройте студию и откройте снова: должно помочь.', 34], [2900, 'а бесплатно надолго?', 'Пока да. Если что-то поменяется, предупредим заранее.', 7], [4400, 'сделайте тёмный фон с сердцами', null, 60]].forEach(([m, x, a, k], i) => Q.run(who(i + 4), t - m * 60, x, null, null, a, t - m * 60 + k * 60));
  const N = db.prepare('INSERT INTO posts (at, text, btn, total, sent, failed, last, state) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'); N.run(t - 9 * DAY, 'Новые сценарии уже в студии: мишки-ангелы и номера во льду.', 'Открыть студию', 301, 288, 13, 1, 2); N.run(t - 2 * DAY - 7000, 'В студии появились коллекционные номера с узором. Откройте сценарий «NFT-номера» и поменяйте страны.', 'Открыть студию', 412, 391, 21, 1, 2);
  const X = db.prepare('INSERT INTO orders (id, uid, prov, ext, url, cents, days, at, done, paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'); [3, 20, 47, 71].forEach((h, i) => X.run('o' + i, who(i * 2), i % 2 ? 'xr' : 'cb', 'x', 'x', 50, 7, t - h * 3600, i === 3 ? 2 : 1, t - h * 3600)); db.prepare('UPDATE users SET until = ? WHERE id IN (?, ?, ?)').run(t + 5 * DAY, who(0), who(2), who(4));
  db.prepare('INSERT INTO outages (at, till) VALUES (?, ?), (?, ?)').run(t - 3 * DAY - 4000, t - 3 * DAY - 1480, t - 11 * DAY, t - 11 * DAY + 420); db.prepare('INSERT INTO bans (uid, at) VALUES (?, ?), (?, ?)').run(who(7), t - DAY, who(11), t - 5 * DAY);
  // лента: заходы сегодняшних людей
  const A = db.prepare('INSERT INTO acts (uid, at, k, v, n) VALUES (?, ?, ?, ?, ?)'), S = db.prepare('INSERT OR REPLACE INTO times (d, uid, s) VALUES (?, ?, ?)'), D = Math.floor((t + 3 * 3600) / DAY), W = [
    [['page', 'songs'], ['song', 'nftnum'], ['new', 'nftnum'], ['theme', 'Чёрный'], ['nick'], ['face'], ['play', '', 4], ['add', 'Номер: Япония'], ['make', '1080p, 60 к/с, 14 с'], ['made', 'за 31 с, 9.4 МБ'], ['save'], ['tiktok']],
    [['page', 'shop:nft'], ['see', 'Plush Pepe #22'], ['add', 'Подарок: Plush Pepe'], ['add', 'Подарок: Мишка', 5], ['text', '', 3], ['play'], ['del', 'Подарок: Мишка', 2], ['size', '3:4'], ['out']],
    [['song', 'bear'], ['new', 'bear'], ['copy', 'правая кнопка мыши', 2], ['copy', 'код страницы'], ['copy', 'открыт файл s.js']], [['new', ''], ['add', 'Сообщение', 3], ['play', '', 2], ['make', '720p, 30 к/с, 22 с'], ['fail', 'студию свернули: запись остановилась'], ['bot', 'help'], ['bot', 'ask']]];
  const go = [...on.map((u, i) => [u.id, 60 + i * 20]), ...[3, 6, 9, 14, 21].map((k, i) => [L[L.length - k].id, 2400 + i * 5200])], rows = []; go.forEach(([uid, back], i) => { const w = W[i % W.length], p = db.prepare('SELECT dev FROM sessions WHERE uid = ? ORDER BY at DESC').get(uid); rows.push([uid, t - back - w.length * 37 - 40, 'enter', p?.dev || 'iPhone, iOS 26.1', 1]); w.forEach(([k, v = '', n = 1], j) => rows.push([uid, t - back - (w.length - j) * 37, k, v, n])); S.run(D, uid, 300 + i * 170); S.run(D - 2, uid, 900); });
  for (const r of rows.sort((a, b) => a[1] - b[1])) A.run(...r); db.prepare('INSERT INTO copies (host, uid, at, n) VALUES (?, ?, ?, ?)').run('studio-copy.example', go[2][0], t - 7000, 6);
  return { on: on.map(u => u.id), who: who(0) };
}

/* ---------- сервер ---------- */
spawnSync(process.execPath, ['pack.mjs'], { stdio: 'inherit' });
const dir = mkdtempSync(join(tmpdir(), 'cove-adm-')), w = spawn(process.execPath, ['--no-warnings', 'fps/index.js'], { stdio: 'pipe', env: { ...E, BOT_TOKEN: TOKEN, HOOK_SECRET: 'hs', SIGN_KEY: 'sk', ADMIN_ID: '1', TG_API: 'http://127.0.0.1:' + TP, CB_API: 'http://127.0.0.1:' + TP + '/cb', CRYPTOBOT: 'K', SERVER_PORT: String(TP + 1), PUBLIC_URL: O, DATA_DIR: dir, NO_POLL: '1', TEST: '1' } });
let out = ''; w.stdout.on('data', x => out += x); w.stderr.on('data', x => out += x);
const init = id => { const p = { auth_date: String(T()), query_id: 'q', user: JSON.stringify({ id, first_name: 'Т' + id }) }, s = Object.entries(p).map(([k, v]) => k + '=' + v).sort().join('\n'); p.hash = createHmac('sha256', createHmac('sha256', 'WebAppData').update(TOKEN).digest()).update(s).digest('hex'); return new URLSearchParams(p).toString(); };
const enter = async id => { const x = await fetch(O + '/api/enter', { method: 'POST', body: init(id), headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)' } }); return (x.headers.get('set-cookie') || '').split(';')[0]; };
for (let i = 0; ; i++) { try { await fetch(O + '/health'); break; } catch (e) { if (i > 80) { console.error('сервер не запустился\n' + out); process.exit(1); } await wait(150); } }
const db = new DatabaseSync(join(dir, 'bot.db')), sql = (q, ...a) => db.prepare(q).all(...a), boss = await enter(1);
const stop = async code => { w.kill(); fake.close(); db.close(); await wait(200); rmSync(dir, { recursive: true, force: true }); process.exit(code); };
process.on('SIGTERM', () => stop(0));

if (E.STAND) { const x = E.EMPTY ? {} : stand(db); console.log('STAND', JSON.stringify({ O, boss, ...x, dir })); await wait(+E.STAND * 1000); await stop(0); }

/* ---------- проверки ---------- */
let n = 0; const ok = s => console.log('ok', ++n, s), eq = assert.equal, HACK = '<img src=x onerror=alert(1)>', j = r => r.json();
const get = (p, c = boss) => fetch(O + '/admin/' + p, { headers: { cookie: c }, redirect: 'manual' }), act = async (b, c = boss, from = O) => { const r = await fetch(O + '/admin/do', { method: 'POST', headers: { cookie: c, origin: from, 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { s: r.status, ...(await j(r)) }; };
const sent = (m = 'sendMessage') => calls.filter(c => c.method === m), hush = () => { calls.length = 0; }, ask = (uid, text, file = null, kind = null, at = T()) => sql('INSERT INTO asks (uid, at, text, file, kind) VALUES (?, ?, ?, ?, ?) RETURNING id', uid, at, text, file, kind)[0].id, user = (id, name, at = T()) => sql('INSERT INTO users (id, name, created) VALUES (?, ?, ?)', id, name, at), film = (id, uid, o = {}) => { sql('INSERT INTO videos (id, uid, name, size, at, file, open) VALUES (?, ?, ?, ?, ?, ?, ?)', id, uid, o.name || 'ролик.mp4', o.size || 5e6, o.at || T(), 'file' in o ? o.file : 'F' + id, o.open ?? 1); sql('INSERT INTO made (id, tpl, gifts, thumb) VALUES (?, ?, ?, ?)', id, o.tpl ?? 'nftnum', o.gifts || '', 'thumb' in o ? o.thumb : 'T' + id); };
try {
  { // пустая база: в ней только сам хозяин
    const d = await j(await get('data')), p = await j(await get('list?of=people')), v = await j(await get('list?of=videos')), a = await j(await get('asks')), m = await j(await get('more'));
    eq(d.on, 0); eq(d.videos, 0); eq(d.asks, 0); eq(d.days.length, 14); eq(d.hours.length, 24); eq(d.sum.peopleWas, null); eq(d.post, null); eq(p.rows.length, 1); eq(p.me, 1); eq(v.rows.length, 0); eq(a.rows.length, 0); eq(a.quick.length, 4); eq(m.posts.length, 0); eq(m.reach, 0); eq(m.plan.free, true); assert(!('LOG' in m));
    eq((await act({ act: 'post', text: 'раз' })).s, 400); ok('пустая база: все разделы отвечают, рассылать некому');
  }
  const guest = await enter(77);
  { // доступ
    for (const p of ['data', 'live', 'list?of=people', 'list?of=videos', 'user?id=1', 'asks', 'acts', 'acts?uid=1', 'more', 'a/1', 'v/' + 'a'.repeat(16), 't/' + 'a'.repeat(16)]) for (const c of [guest, '', 'cs=' + 'a'.repeat(48)]) { const r = await get(p, c), t = await r.text(); eq(r.status, 403, p); assert(!/users|rows|plan/.test(t)); }
    for (const c of [guest, '']) { eq((await act({ act: 'paid', v: 0 }, c)).s, 403); const r = await get('', c); eq(r.status, 302); assert(!r.headers.get('location').includes('admin')); }
    eq((await act({ act: 'free', v: 1 }, boss, 'https://evil.example')).s, 403); eq((await act({ act: 'free', v: 1 }, boss, 'null')).s, 403); eq((await get('nothing')).status, 404); eq((await fetch(O + '/admin/do', { method: 'POST', headers: { cookie: boss, origin: O }, body: 'не json' })).status, 400); eq((await act({ act: 'constructor' })).s, 400);
    ok('чужому, без входа и с чужого сайта — закрыто: страница, данные, файлы и команды');
  }
  { // страница
    const r = await get(''), t = await r.text(), csp = r.headers.get('content-security-policy'), k = /nonce-(\w+)/.exec(csp)[1], k2 = /nonce-(\w+)/.exec((await get('')).headers.get('content-security-policy'))[1];
    eq(r.status, 200); assert(k !== k2); for (const m of t.matchAll(/<script nonce="\w+">([\s\S]*?)<\/script>/g)) new Function(m[1]); // не разобралась бы — хозяин увидел бы пустой экран
     eq(t.split(`<script nonce="${k}">`).length, 3); assert(!t.includes('<script>')); assert(!/\son(click|error|load)=/.test(t.split('<script')[0])); assert(!t.includes(TOKEN) && !t.includes('/*ny*/')); eq(r.headers.get('cache-control'), 'no-store'); ok('страница: одноразовый ключ у скриптов, токена нет, не запоминается');
  }
  const X = 9001, Y = 9002, Z = 9003; user(X, HACK); user(Y, '@Снежный_Кот'); user(Z, null, T() - 40 * DAY); film('a'.repeat(16), X, { name: HACK, gifts: '["plushpepe-22","g5868290979907241513"]' }); film('b'.repeat(16), X, { open: 0 }); film('c'.repeat(16), Y, { size: 25e6, tpl: '' }); film('d'.repeat(16), Y, { file: null });
  { // люди и ролики
    const f = async q => (await j(await get('list?of=people&' + q))).rows.map(u => u.id); assert.deepEqual(await f('q=' + encodeURIComponent('сНЕЖНый')), [Y]); assert.deepEqual(await f('q=' + encodeURIComponent('@снежный')), [Y]); assert.deepEqual(await f('q=9003'), [Z]); assert.deepEqual(await f('q=' + encodeURIComponent("' OR 1=1 --")), []); assert.deepEqual(await f('q=%25'), []); assert.deepEqual((await f('f=made')).sort(), [X, Y]); assert(!(await f('f=fresh')).includes(Z)); assert.deepEqual(await f('f=on'), [77]); eq((await f('s=constructor')).length, 5);
    const v = async q => (await j(await get('list?of=videos&' + q))).rows; eq((await v('')).length, 4); eq((await v('uid=' + X)).length, 2); eq((await v('tpl=-')).length, 1); eq((await v('tpl=nftnum')).length, 3); eq((await v('q=' + encodeURIComponent('кот'))).length, 2); const a = (await v('uid=' + X)).find(x => x.id[0] === 'a'); assert.deepEqual(a.gifts, ['plushpepe-22', 'g5868290979907241513']); eq(a.name, HACK); ok('люди и ролики: поиск по-русски и по ID, отборы, хитрые запросы ничего не ломают');
    const u = await j(await get('user?id=' + X)); eq(u.name, HACK); eq(u.made, 2); eq(u.vids.length, 2); eq((await get('user?id=555')).status, 404); eq((await get('user?id=1e99')).status, 404); eq((await j(await get('user?id=1'))).me, true); ok('карточка человека');
  }
  { // файлы
    const A = 'a'.repeat(16), r = await get('v/' + A); eq(r.status, 200); eq(r.headers.get('content-type'), 'video/mp4'); eq(await r.text(), 'VIDEO'); const t = await get('t/' + A); eq(t.status, 200); eq(t.headers.get('content-type'), 'image/jpeg'); assert(/private/.test(t.headers.get('cache-control')));
    for (const [p, s] of [['v/' + 'b'.repeat(16), 404], ['t/' + 'b'.repeat(16), 404], ['v/' + 'c'.repeat(16), 413], ['v/' + 'd'.repeat(16), 404], ['t/' + 'd'.repeat(16), 404], ['v/../../config.json', 404], ['a/999', 404]]) eq((await get(p)).status, s, p);
    const bad = await get('a/' + ask(X, null, 'HTML1', 'document')); eq(bad.headers.get('content-type'), 'application/octet-stream'); eq(bad.headers.get('content-disposition'), 'attachment'); assert(/sandbox/.test(bad.headers.get('content-security-policy'))); eq((await get('a/' + ask(X, null, 'BIG', 'video'))).status, 413); ok('файлы: ролик, картинка, вложение; без разрешения на копию не отдаём; чужая страница только скачивается'); sql('DELETE FROM asks');
  }
  { // вопросы
    hush(); const q = ask(X, HACK), w = ask(Y, 'второй', null, null, T() - 60); let a = await j(await get('asks')); assert.deepEqual(a.rows.map(x => x.id), [q, w]); eq(a.rows[0].text, HACK); eq((await j(await get('live'))).asks, 2);
    eq((await act({ act: 'answer', id: q, text: '  ' })).s, 400); eq((await act({ act: 'answer', id: 999, text: 'а' })).s, 400); eq((await act({ act: 'answer', id: q, text: 'я'.repeat(3501) })).s, 400); eq(sent().length, 0);
    const key = 'povtor-12345'; eq((await act({ act: 'answer', id: q, text: HACK, key })).ok, true); eq((await act({ act: 'answer', id: q, text: HACK, key })).ok, true); eq(sent().length, 1); eq(sent()[0].body.chat_id, X); eq(sent()[0].body.text, 'Ответ от студии:\n\n' + HACK); assert(!sent()[0].body.parse_mode); ok('ответ уходит человеку один раз, даже если связь оборвалась и страница повторила');
    eq((await act({ act: 'answer', id: q, text: 'ещё' })).ok, true); a = await j(await get('asks?of=old')); eq(a.rows.length, 1); eq(a.rows[0].answer, HACK + '\n\nещё'); shut.add(Y); const no = await act({ act: 'answer', id: w, text: 'привет' }); eq(no.s, 400); assert(/закрыл бота/.test(no.error)); eq((await j(await get('asks'))).rows.length, 1); shut.delete(Y); eq((await act({ act: 'skip', id: w })).ok, true); eq((await j(await get('live'))).asks, 0); ok('второй ответ дописывается, закрытый бот виден, вопрос можно закрыть без ответа');
    hush(); const f = ask(X, 'смотрите', 'PHOTO', 'photo'); eq((await act({ act: 'file', id: f })).ok, true); eq(sent('sendPhoto')[0].body.photo, 'PHOTO'); eq(sent('sendPhoto')[0].body.chat_id, 1); eq((await act({ act: 'quick', list: ['  раз ', '', HACK, 5] })).quick.join('|'), 'раз|' + HACK + '|5'); eq((await j(await get('asks'))).quick.length, 3); ok('вложение к вам в чат, свои готовые ответы');
  }
  { // человек: команды
    hush(); const until = () => sql('SELECT until FROM users WHERE id = ?', X)[0].until; eq((await act({ act: 'give', uid: X, v: 7 })).ok, true); assert(Math.abs(until() - T() - 7 * DAY) < 5); eq((await act({ act: 'give', uid: X, v: 0 })).s, 400); eq((await act({ act: 'give', uid: X, v: 1.5 })).s, 400); eq((await act({ act: 'give', uid: '1 OR 1=1', v: 3 })).s, 400); eq((await act({ act: 'take', uid: X })).ok, true); eq(until(), 0);
    eq((await act({ act: 'refund', uid: X })).s, 400); sql("INSERT INTO orders (id, uid, prov, ext, url, cents, days, at, done, paid) VALUES ('p1', ?, 'cb', 'x', 'x', 50, 7, ?, 1, ?)", X, T(), T()); await act({ act: 'give', uid: X, v: 10 }); const r = await act({ act: 'refund', uid: X }); assert(/вручную/.test(r.said)); assert(Math.abs(until() - T() - 3 * DAY) < 5); eq((await j(await get('user?id=' + X))).pays[0].done, 2);
    eq((await act({ act: 'shut', uid: 1 })).s, 400); eq((await act({ act: 'shut', uid: X })).ok, true); eq((await act({ act: 'shut', uid: X })).ok, true); assert((await j(await get('user?id=' + X))).shut > 0); eq((await j(await get('list?of=people&f=shut'))).rows[0].id, X); eq((await act({ act: 'open', uid: X })).ok, true); eq((await j(await get('user?id=' + X))).shut, null);
    hush(); eq((await act({ act: 'write', uid: X, text: 'привет' })).ok, true); eq(sent()[0].body.text, 'Сообщение от студии:\n\nпривет'); eq((await j(await get('user?id=' + X))).asks[0].kind, 'out'); assert(!(await j(await get('asks?of=old'))).rows.some(x => x.kind === 'out')); ok('выдать, забрать, отменить оплату, закрыть и открыть вход, написать');
    hush(); eq((await act({ act: 'send', id: 'a'.repeat(16) })).ok, true); eq(sent('sendDocument')[0].body.chat_id, 1); eq((await act({ act: 'send', id: 'b'.repeat(16) })).s, 400); eq((await act({ act: 'leak', v: 'cv' + '0'.repeat(16) })).s, 400); const m = 'cv' + createHmac('sha256', 'sk').update('mark:' + Y).digest('hex').slice(0, 16); eq((await act({ act: 'leak', v: ' ' + m + ' ' })).uid, Y); ok('ролик к вам в чат, поиск хозяина копии по метке');
  }
  { // настройки
    const m = async () => j(await get('more')); for (const [b, k, v] of [[{ act: 'price', v: '0.75' }, 'cents', 75], [{ act: 'days', v: 14 }, 'days', 14], [{ act: 'copy', v: 1 }, 'copy', 1], [{ act: 'free', v: 0 }, 'free', false], [{ act: 'free', v: 1 }, 'free', true]]) { eq((await act(b)).ok, true); eq((await m()).plan[k], v); } for (const b of [{ act: 'price', v: 0 }, { act: 'price', v: 'x' }, { act: 'days', v: 366 }, { act: 'copy', v: 3 }, { act: 'pause', v: 1, text: 'я'.repeat(301) }, { act: 'hello', text: 'я'.repeat(601) }]) eq((await act(b)).s, 400);
    await act({ act: 'pause', v: 1, text: HACK }); let x = await m(); eq(x.pause, true); eq(x.pauseText, HACK); eq((await j(await get('live'))).pause, true); await act({ act: 'pause', v: 0 }); x = await m(); eq(x.pause, false); eq(x.pauseText, HACK); await act({ act: 'hello', text: 'Привет' }); eq((await m()).hello, 'Привет'); await act({ act: 'hello', text: '' }); eq((await m()).hello, ''); const s = JSON.stringify(x); assert(!s.includes(TOKEN) && !s.includes('"K"')); ok('цена, срок, копии, доступ, обновление и приветствие; ключей в ответе нет');
  }
  { // лента: что прислала студия, что записал сам сервер, время в студии
    const V = 700100, ck = await enter(V), post = (f, b, c = ck) => fetch(O + '/studio/' + f, { method: 'POST', headers: { cookie: c, origin: O, 'content-type': 'application/json' }, body: JSON.stringify(b) }), of = async q => j(await get('acts?' + q)), rows = async (q = '') => (await of('uid=' + V + q)).rows;
    eq((await rows()).map(x => x.k).join(), 'enter'); assert(/iPhone/.test((await rows())[0].v)); eq((await post('log', { l: [['add', 'Подарок: Мишка', 3, 5], ['theme', HACK, 1, 2], ['sent', 'x', 1, 0], ['paid', '$99', 1, 0], ['err', 'я'.repeat(500), 1e9, -5], 'мусор', null, ['add']] })).status, 200);
    let r = await rows(); eq(r.map(x => x.k).join(), 'add,err,theme,add,enter'); eq(r[3].n, 3); eq(r[1].v.length, 120); eq(r[1].n, 999); eq(r[2].v, HACK); assert(Math.abs(r[3].at - T() + 5) < 4); for (const b of [null, 5, { l: 'x' }, {}]) eq((await post('log', b)).status, 200); eq((await rows()).length, 5);
    eq((await post('log', { l: [['add', 'x']] }, 'cs=' + 'a'.repeat(48))).status, 403); await post('log', { l: [['add', 'x']] }, boss); eq((await of('uid=1')).rows.length, 0); // без входа нельзя, хозяина не записываем
    eq((await rows('&after=' + r[2].id)).length, 2); eq((await rows('&from=' + r[2].id)).length, 2); eq((await rows('&f=err')).length, 1); const a = await of(''); assert(a.n.err >= 1 && a.rows.some(x => x.uid === V && x.who)); assert((await j(await get('live'))).lastAct >= r[0].id);
    sql('UPDATE sessions SET seen = seen - 60 WHERE uid = ?', V); await post('ping', { tpl: '' }); await post('ping', { tpl: '' }); let u = await j(await get('user?id=' + V)); assert(u.spent.day >= 60 && u.spent.day <= 63, 'время ' + u.spent.day); eq(u.spent.all, u.spent.day); eq(u.feed.rows.length, 5); sql('UPDATE sessions SET seen = seen - 900 WHERE uid = ?', V); await post('ping', { tpl: '' }); u = await j(await get('user?id=' + V)); assert(u.spent.day <= 63); ok('лента: только разрешённое, без хозяина; время в студии без перерывов');
    for (let i = 0; i < 90; i++) await post('log', { l: Array.from({ length: 50 }, () => ['add', 'x', 1, 0]) }); eq(sql('SELECT COUNT(*) n FROM acts WHERE uid = ?', V)[0].n <= 4000, true); ok('ленту не забить: не больше 4000 записей на человека за сутки'); sql('DELETE FROM acts WHERE uid = ?', V); sql('DELETE FROM sessions WHERE uid = ?', V); sql('DELETE FROM users WHERE id = ?', V); sql('DELETE FROM visits WHERE uid = ?', V); sql('DELETE FROM doing WHERE uid = ?', V);
  }
  { // рассылка: здесь только очередь, шлёт её сервер бота
    hush(); eq((await act({ act: 'try', text: 'Новость', btn: 1 })).ok, true); eq(sent().length, 1); eq(sent()[0].body.chat_id, 1); assert(sent()[0].body.reply_markup); await act({ act: 'shut', uid: Z }); const reach = (await j(await get('more'))).reach; eq(reach, 3); eq((await act({ act: 'post', text: '' })).s, 400); eq((await act({ act: 'post', text: 'я'.repeat(4001) })).s, 400);
    const r = await act({ act: 'post', text: HACK, btn: 1 }); eq(r.total, 3); eq((await act({ act: 'post', text: 'вторая' })).s, 400); let p = sql('SELECT * FROM posts'); eq(p.length, 1); eq(p[0].btn, 'Открыть студию'); eq((await j(await get('live'))).post?.id ?? p[0].id, p[0].id); await act({ act: 'stop', id: p[0].id }); p = sql('SELECT * FROM posts'); assert([2, 3].includes(p[0].state));
    if (p[0].state === 3) { eq((await act({ act: 'go', id: p[0].id })).ok, true); eq(sql('SELECT state FROM posts')[0].state, 1); await act({ act: 'stop', id: p[0].id }); } eq((await act({ act: 'post', text: 'без кнопки' })).ok, true); eq(sql('SELECT btn FROM posts ORDER BY id DESC')[0].btn, null); ok('рассылка: проба себе, очередь одна, остановить и продолжить; закрытым не идёт');
  }
  { // большая база
    for (const t of ['users', 'videos', 'made', 'visits', 'sessions', 'asks', 'posts', 'orders', 'doing', 'bans']) sql('DELETE FROM ' + t + (t === 'sessions' || t === 'users' ? (t === 'users' ? ' WHERE id <> 1' : ' WHERE uid <> 1') : '')); fill(db, { people: 5000, videos: 20000, busy: 5, plain: true }); const c = sql('SELECT (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM videos) v')[0]; assert(c.u > 4500 && c.v > 18000, JSON.stringify(c));
    const ms = async p => { const l = []; for (let i = 0; i < 7; i++) { const b = performance.now(), r = await get(p); await r.text(); eq(r.status, 200); l.push(performance.now() - b); } return Math.round(l.sort((a, b) => a - b)[3]); }, R = {}; for (const p of ['data?days=14', 'data?days=90', 'live', 'list?of=people', 'list?of=people&q=' + encodeURIComponent('век 77'), 'list?of=videos', 'list?of=videos&tpl=five', 'acts', 'acts?f=copy', 'more']) R[decodeURIComponent(p)] = await ms(p);
    console.log(`   людей ${c.u}, роликов ${c.v}; середина из семи, мс:`, JSON.stringify(R)); assert(R['data?days=14'] < 150, 'обзор медленнее 150 мс'); assert(Math.max(...Object.values(R)) < 400); const d = await j(await get('data?days=90')); eq(d.on, 5); eq(d.days.length, 90); eq(d.sum.videos, d.days.reduce((a, x) => a + x.videos, 0)); const ids = new Set(); let from = 0, m; do { m = await j(await get('list?of=people&from=' + from)); for (const u of m.rows) ids.add(u.id); from += m.rows.length; } while (m.more && from < 400); eq(ids.size, from); ok('5 000 людей и 20 000 роликов: обзор быстрее 150 мс, листается без повторов');
  }
  console.log(`Готово: ${n}`); await stop(0);
} catch (e) { console.error(e.stack.slice(0, 1500), '\n' + out.slice(-800)); await stop(1); }
