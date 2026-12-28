// Подарки для студии: файлы из сборки, новые подарки из Телеграма и NFT по ссылке.
// Анимации лежат сжатыми (.json.gz): в девять раз меньше места и не надо сжимать на каждый запрос
import { json, now, wait, tg, tell, read, save, oops, bytes, tgFile, plural } from './base.js';
const KEEP = 400, HOUR = 40, SIZE = 3 * 1024 * 1024, EVERY = 6 * 3600;
const NONE = 'Такого NFT нет. Проверьте ссылку.', LATER = 'Не получилось загрузить NFT, попробуйте позже.', MANY = `За час можно добавить ${HOUR} новых NFT. Попробуйте чуть позже.`;
const fail = (text, status) => Object.assign(new Error(text), { status });
const isNft = id => /^[a-z0-9]{3,40}-\d{1,7}$/.test(id), isStar = id => /^g\d{5,25}$/.test(id);
const pipe = (b, T, max) => bytes(new Response(new Blob([b]).stream().pipeThrough(T)), max), zip = b => pipe(b, new CompressionStream('gzip'), 1e8), unzip = (b, max = 8e6) => pipe(b, new DecompressionStream('gzip'), max);

/* ---------- список: что в сборке и что бот нашёл сам ---------- */
let built = null, found = null, shop = null;
const base = async env => { if (!built) { const r = await env.ASSETS.fetch('https://site/gifts/list.json'); built = r.ok ? await r.json() : []; } return built; };
const added = async env => env.STORE ? found ||= await read(env, 'gifts/new.json', []) : (await store(env)).map(card);
export async function list(env) { const a = await base(env), ids = new Set(a.map(x => x.id)); return [...(await added(env)).filter(x => !ids.has(x.id)), ...a]; }
// без полного доступа открыта только часть NFT, остальные видны с замком. Открытые берём из разных коллекций, новинки — в последнюю очередь
let door = {};
export async function locked(env, n) { // n — сколько открыто, 0 — все. Отдаёт запертые
  if (!n) return new Set(); const L = await list(env); if (door.n === n && door.k === L.length) return door.set;
  const by = new Map([['Toy Bear', []]]), Q = []; for (const g of [...L.filter(x => x.kind === 'nft' && !x.fresh), ...L.filter(x => x.kind === 'nft' && x.fresh)]) by.has(g.name) ? by.get(g.name).push(g.id) : by.set(g.name, [g.id]);
  for (let i = 0; [...by.values()].some(a => a.length > i); i++) for (const a of by.values()) if (a[i]) Q.push(a[i]);
  door = { n, k: L.length, set: new Set(Q.slice(n)) }; return door.set;
}
export const LOCK = 'Этот NFT откроется с полным доступом';
export const find = async (env, id) => (await list(env)).find(x => x.id === id) || null;

/* ---------- новые подарки: раз в 6 часов спрашиваем магазин Телеграма ---------- */
const NAMES = new Map('🧸 Мишка,🐻 Мишка,💝 Сердце,❤ Сердце,💖 Сердце,💗 Сердце,💘 Сердце со стрелой,🎁 Коробка,🌹 Роза,🎂 Торт,🍰 Пирожное,🧁 Кекс,💐 Букет,🚀 Ракета,🏆 Кубок,💍 Кольцо,💎 Кристалл,🍾 Шампанское,🥂 Бокалы,🍷 Вино,🍸 Коктейль,🍹 Коктейль,☕ Кофе,🍵 Чай,🎄 Ёлка,⛄ Снеговик,☃ Снеговик,❄ Снежинка,🎅 Дед Мороз,🤶 Снегурочка,🧦 Носок,🧣 Шарф,🧤 Варежки,🔔 Колокольчик,🕯 Свеча,🎆 Салют,🎇 Бенгальский огонь,🎉 Хлопушка,🎊 Конфетти,🎈 Шарик,🍬 Конфета,🍭 Леденец,🍫 Шоколад,🍩 Пончик,🍪 Печенье,🍦 Мороженое,🍓 Клубника,🍒 Вишня,🍑 Персик,🍋 Лимон,🍉 Арбуз,🍊 Мандарин,🍕 Пицца,🌷 Тюльпан,🌸 Сакура,🌺 Цветок,🌻 Подсолнух,🪷 Лотос,🌵 Кактус,🍀 Клевер,💌 Письмо,💋 Поцелуй,💄 Помада,👑 Корона,🎩 Шляпа,👒 Шляпка,👛 Сумочка,👜 Сумка,👠 Туфелька,🕶 Очки,⌚ Часы,💰 Мешок денег,🪙 Монета,⭐ Звезда,🌟 Звезда,✨ Искры,🌙 Луна,☀ Солнце,🌈 Радуга,⚡ Молния,🔥 Огонь,🦄 Единорог,🐱 Котик,🐈 Котик,🐶 Щенок,🐰 Зайчик,🐇 Зайчик,🐼 Панда,🦊 Лисёнок,🐸 Лягушка,🐥 Цыплёнок,🐣 Цыплёнок,🦋 Бабочка,🐝 Пчёлка,🐴 Лошадка,🐎 Лошадка,🐐 Козочка,🐑 Овечка,🐏 Барашек,🐍 Змейка,🐉 Дракон,🦌 Олень,🐧 Пингвин,👻 Привидение,🎃 Тыква,💀 Череп,🤖 Робот,👽 Пришелец,🚗 Машина,🏎 Гоночная машина,🏍 Мотоцикл,✈ Самолёт,⛵ Яхта,🎸 Гитара,🎧 Наушники,🎤 Микрофон,🎮 Геймпад,📱 Телефон,📷 Фотоаппарат,🎲 Кубик,⚽ Мяч,🏀 Мяч,🥇 Медаль,🏅 Медаль,🎖 Медаль,🔑 Ключ,🗝 Ключ,🔒 Замок,🔮 Хрустальный шар,🧪 Зелье,🪄 Волшебная палочка,🎀 Бантик,💡 Лампочка,📖 Книга,🎓 Шапка выпускника,🗽 Статуя Свободы,🪩 Диско-шар,🥚 Яйцо,🧿 Амулет'.split(',').map(x => x.split(/ (.*)/)));
const nameBy = e => NAMES.get(String(e || '').replace(/\ufe0f/g, '')) || 'Подарок';
const back = n => ({ 15: 13, 25: 21, 50: 43, 100: 85 })[n] ?? Math.floor(n * 0.85);
const card = g => ({ id: 'g' + g.id, kind: 'star', name: nameBy(g.sticker.emoji), emoji: g.sticker.emoji || '', stars: g.star_count, back: back(g.star_count) });
const market = async env => ((await tg(env, 'getAvailableGifts')).gifts || []).filter(g => isStar('g' + g.id) && g.sticker);
async function store(env) { // нет диска — магазин помним в памяти
  if (!shop || now() - shop.at > EVERY) try { shop = { at: now(), L: await market(env) }; } catch (e) { oops(env, 'магазин подарков', e); shop = { at: now() - EVERY + 600, L: shop ? shop.L : [] }; } return shop.L;
}
async function fetchStar(env, g, ext) { // .tgs — это и есть сжатая анимация: храним и отдаём как есть
  const s = g.sticker, f = ext === 'webp' ? s.thumbnail || s.thumb : s.is_video || s.is_animated === false ? null : s; if (!f) return null;
  const b = await tgFile(env, f.file_id, SIZE); if (ext !== 'webp' && !Array.isArray(JSON.parse(new TextDecoder().decode(await unzip(b))).layers)) throw new Error('не анимация'); return b;
}
export async function refresh(env, force) { // отдаёт то, о чём стоит рассказать хозяину
  const st = await read(env, 'gifts/state.json'), t = now(); if (!env.STORE || (!force && st && t - st.at < EVERY)) return [];
  const have = new Set((await list(env)).map(x => x.id)), add = []; let miss = 0;
  for (const g of await market(env)) {
    if (have.has('g' + g.id)) continue;
    try { for (const x of ['json.gz', 'webp']) { const b = await fetchStar(env, g, x); if (b) await env.STORE.put(`gifts/g${g.id}.${x}`, b); } add.push(card(g)); } catch (e) { miss++; oops(env, 'новый подарок', e); }
  }
  if (add.length) { found = [...add, ...await added(env)]; await save(env, 'gifts/new.json', found); }
  const quiet = !st || st.first; // самый первый раз молчим: это не новинки, а весь магазин
  await save(env, 'gifts/state.json', { at: miss ? t - EVERY + 1800 : t, ...(quiet && miss ? { first: 1 } : {}) }); // что-то не скачалось — попробуем через полчаса, а не через шесть
  return quiet ? [] : add;
}
export async function news(env, force) {
  const a = await refresh(env, force), L = a.map(x => `${x.name}, ${x.stars} ${plural(x.stars, 'звезда', 'звезды', 'звёзд')}`);
  if (a.length) await tell(env, a.length > 1 ? `В Телеграме новые подарки:\n${L.join('\n')}\n\nОни уже в студии.` : `В Телеграме новый подарок: ${L[0]}. Он уже в студии.`); return a.length;
}

/* ---------- NFT по ссылке ---------- */
const LINK = /(?<![\w.@=/-])(?:(?:https?:\/\/)?(?:www\.)?(?:(?:t|telegram)\.me\/nft|(?:nft\.)?fragment\.com\/gift)\/|tg:\/\/nft\?slug=)([a-z0-9]{3,40})-(\d{1,7})(?![\w-])/i;
const slug = (a, n) => { const id = a.toLowerCase() + '-' + Number(n); return isNft(id) && /[a-z]/.test(a.toLowerCase()) && +n > 0 ? id : null; };
export const linkIn = s => { const m = LINK.exec(String(s || '')); return m && slug(m[1], m[2]); }; // ссылка внутри любого текста
// t.me/nft/PlushPepe-22, «Plush Pepe #22», plushpepe-22 → plushpepe-22; всё остальное — null
export function parse(q) {
  q = String(q || '').trim(); if (!q || q.length > 200) return null; const l = linkIn(q); if (l) return l; q = q.replace(/^[«"“„']+|[»"”']+$/g, ''); if (/[/\\:?&%]|\.\./.test(q)) return null;
  const m = /^([\p{L}\p{N}][\p{L}\p{N} .'’`-]{2,60}?)(?:\s*[#№-]\s*|\s+)(\d{1,7})$/u.exec(q); return m && slug(m[1].replace(/[ .'’`-]/g, ''), m[2]);
}
const hx = a => '#' + a.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
export function tint(d) { // середина фона, край фона, цвет узора
  const c = [], nums = a => Array.isArray(a) && typeof a[0] === 'number', walk = (o, f) => { if (o && typeof o === 'object') { f(o); Object.values(o).forEach(v => walk(v, f)); } }, layer = n => d.layers.find(l => l.nm === n);
  walk(layer('Background'), o => { if (o.ty === 'gf' && c.length < 2 && nums(o.g.k.k)) { const k = o.g.k.k, n = o.g.p; c.push(hx(k.slice(1, 4)), hx(k.slice(4 * n - 3, 4 * n))); } });
  walk(layer('Color Icon'), o => { if (o.ty === 'fl' && c.length === 2 && nums(o.c.k)) c.push(hx(o.c.k.slice(0, 3))); });
  return c.length === 3 ? c : ['#5d6877', '#39414d', '#20262e'];
}
// адрес собираем сами, по переходам не ходим
async function pull(env, id, ext) {
  const r = await fetch((env.NFT_API || 'https://nft.fragment.com') + '/gift/' + id + ext, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
  if (r.status !== 200) { r.body?.cancel().catch(() => { }); throw r.status === 404 ? fail(NONE, 404) : new Error(id + ext + ': ответ ' + r.status); } return bytes(r, SIZE);
}
const tries = new Map(), none = new Map(), going = new Map(); let kept = -1, busy = 0;
async function turn() { for (const t = Date.now(); busy > 5; await wait(100)) if (Date.now() - t > 8000) throw fail(LATER, 503); busy++; } // разом качаем не больше шести
function spend(uid) { const t = now(), a = (tries.get(uid) || []).filter(x => x > t - 3600); if (a.length >= HOUR) throw fail(MANY, 429); if (tries.size > 5000) tries.clear(); tries.set(uid, [...a, t]); }
const word = v => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
async function load(env, id) {
  let m, d, L, W; await turn();
  try {
    [m, L, W] = await Promise.all([pull(env, id, '.json'), pull(env, id, '.lottie.json'), pull(env, id, '.webp')]);
    const text = b => JSON.parse(new TextDecoder().decode(b)); m = text(m); d = text(L); if (!Array.isArray(d.layers) || W[0] !== 82 || W[8] !== 87) throw new Error(id + ': не похоже на NFT'); // RIFF….WEBP
  } catch (e) { if (e.status === 404) { if (none.size > 2000) none.clear(); none.set(id, now() + 600); throw e; } oops(env, 'NFT', e); throw fail(LATER, 502); } finally { busy--; }
  const a = Object.fromEntries((Array.isArray(m.attributes) ? m.attributes : []).map(x => [x.trait_type, x.value])), n = /^(.+?)\s*#\s*(\d+)$/.exec(word(m.name)); // имён людей из описания не берём
  const o = { id, kind: 'nft', name: n ? n[1] : word(m.name) || id, num: +id.split('-')[1], model: word(a.Model), backdrop: word(a.Backdrop), symbol: word(a.Symbol), c: tint(d) };
  L = await zip(L);
  if (env.STORE) try { const k = 'gifts/nft/' + id; await env.STORE.put(k + '.json.gz', L); await env.STORE.put(k + '.webp', W); await save(env, k + '.info.json', o); await prune(env, id); } catch (e) { oops(env, 'склад NFT', e); }
  return { o, 'json.gz': L, webp: W };
}
async function prune(env, id) { // не больше 400: самые старые уходят, понадобятся — скачаются снова
  if (kept >= 0 && ++kept <= KEEP) return;
  const L = (await env.STORE.list('gifts/nft/')).filter(x => x.key.endsWith('.info.json')).sort((a, b) => a.at - b.at); kept = L.length;
  for (const x of L.filter(x => x.key !== `gifts/nft/${id}.info.json`).slice(0, Math.max(0, L.length - KEEP))) { const k = x.key.slice(0, -10); for (const e of ['.info.json', '.json.gz', '.webp']) await env.STORE.del(k + e); kept--; }
}
const get = (env, uid, id) => { // один и тот же NFT одновременно качаем один раз
  if (going.has(id)) return going.get(id); if (none.get(id) > now()) throw fail(NONE, 404); spend(uid);
  const p = load(env, id).catch(e => { if (e.status !== 404) tries.get(uid)?.pop(); throw e; }).finally(() => going.delete(id)); going.set(id, p); return p; // сбой не у человека — попытку возвращаем
};
export async function nft(env, uid, q) {
  const id = parse(q); if (!id) throw fail(NONE, 404);
  return await find(env, id) || await read(env, `gifts/nft/${id}.info.json`) || (await get(env, uid, id)).o;
}
// ответ студии: GET /studio/nft?q=
const sorry = (env, e) => { if (!e.status) oops(env, 'подарки', e); return json({ error: e.status ? e.message : LATER }, e.status || 502); };
// lock — запертые NFT, если доступ неполный; по ссылке тогда можно взять только открытые
export async function answer(env, uid, q, lock) {
  if (lock && lock.size) { const id = parse(q), x = id && await find(env, id); if (id && (!x || lock.has(id))) return json({ error: x ? LOCK : 'NFT по ссылке добавляются с полным доступом', why: 'lock' }, 403); }
  return nft(env, uid, q).then(json, e => sorry(env, e));
}

/* ---------- файлы ---------- */
async function part(env, uid, id, ext) { // json.gz или webp; null — нет такого подарка
  const r = await env.ASSETS.fetch(`https://site/gifts/${id}.${ext}`); if (r.ok) return r.body; r.body?.cancel().catch(() => { });
  if (isStar(id)) { if (env.STORE) return env.STORE.get(`gifts/${id}.${ext}`); const g = (await store(env)).find(x => 'g' + x.id === id); return g ? fetchStar(env, g, ext) : null; }
  if (await find(env, id)) return null; // запись есть в сборке, файла нет: снаружи не ищем
  return (env.STORE && await env.STORE.get(`gifts/nft/${id}.${ext}`)) || (await get(env, uid, id))[ext];
}
export async function picture(env, uid, id) { const b = await part(env, uid, id, 'webp'); return b instanceof Uint8Array || !b ? b : bytes(new Response(b), SIZE); }
export async function serve(env, uid, f, req, lock) {
  if (f === 'list.json') { const L = await list(env); return json(lock && lock.size ? L.map(x => lock.has(x.id) ? { ...x, lock: 1 } : x) : L); }
  const m = /^([\w-]+)\.(json|webp)$/.exec(f), ok = m && (isStar(m[1]) || isNft(m[1])), mam = f === 'mammoth.webp', H = { 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin', 'x-robots-tag': 'noindex, noai, noimageai' };
  if (ok && m[2] === 'json' && lock && lock.size && isNft(m[1]) && (lock.has(m[1]) || !await find(env, m[1]))) return json({ error: LOCK, why: 'lock' }, 403); // картинку запертого подарка видно, анимацию не отдаём
  let b = null; if (mam) { const r = await env.ASSETS.fetch('https://site/gifts/mammoth.webp'); return new Response(r.ok ? r.body : 'Не найдено', { status: r.ok ? 200 : 404, headers: { ...H, 'content-type': r.ok ? 'image/webp' : 'text/plain; charset=utf-8' } }); } // картинка, из которой студия рисует мамонтов
  if (ok) try { b = await part(env, uid, m[1], m[2] === 'json' ? 'json.gz' : 'webp'); } catch (e) { return sorry(env, e); }
  if (!b) return new Response('Не найдено', { status: 404 });
  if (m[2] === 'webp') { let t = 'image/webp'; if (b instanceof Uint8Array) t = b[0] === 0xff ? 'image/jpeg' : b[0] === 0x89 ? 'image/png' : t; return new Response(b, { headers: { ...H, 'content-type': t } }); } // картинка нового подарка бывает и JPEG
  H['content-type'] = 'application/json; charset=utf-8'; H.vary = 'accept-encoding';
  if (!/gzip/.test(req.headers.get('accept-encoding') || '')) return new Response(new Response(b).body.pipeThrough(new DecompressionStream('gzip')), { headers: H });
  return new Response(b, { headers: { ...H, 'content-encoding': 'gzip' }, encodeBody: 'manual' }); // manual — для Cloudflare: тело уже сжато
}
