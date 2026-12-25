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
    const f = decodeURIComponent(q.url.split('/').pop()), m = /^T([\w-]*)-(\d)/.exec(f), l = m ? pics.filter(x => x.startsWith(m[1] + '-')) : [];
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
await stop(0);
