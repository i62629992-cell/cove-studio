// Экраны бота: одна карточка с картинкой, кнопки меняют её на месте. Здесь же NFT по ссылке, вопросы людей и ссылки ?start=
import { log } from './acts.js';
import { DAY, now, tg, say, read, save, oops, bytes, getUser, addUser, plan, usd, days, plural, date, short, span, nameOf, botName } from './base.js';
import { STREAK, FRIENDS, refs, mins, mine, fresh, invited, day, row, linkOf, shareOf, isTalk, keepText } from './bonus.js';
import { PAY, ways, order, settle } from './pay.js';
import { admin } from './boss.js';
import { missing, addSub } from './sub.js';
import { find, nft, picture, linkIn, parse, locked } from './gifts.js';

/* ---------- файлы сайта: какие картинки есть и как называются сценарии ---------- */
const site = {}, file = async (env, f) => site[f] ||= await env.ASSETS.fetch('https://site/' + f).then(r => r.ok ? r.json() : {}).catch(() => ({}));
export const names = env => file(env, 'tpl.json');
const pics = env => file(env, 'pics.json');

/* ---------- значки на кнопках: бесплатные из Телеграма. Разрешены не всем ботам: откажут — запоминаем и шлём без них ---------- */
const ICON = { open: '🎬', gifts: '🛍🎉', nft: '💎', nums: '📱☎', mine: '📁📺', how: '💡', help: '❓💬', admin: '📈💼', pay: '💰💸', ask: '✍💬', bonus: '🔥🎉⭐', text: '📝✍💬' };
let icons = null, asked = 0;
async function iconSet(env) {
  if (icons || now() - asked < 600) return icons || {}; asked = now();
  const off = await read(env, 'bot/icons.json'); if (off && now() - off.at < 7 * DAY) return icons = {};
  try { const by = new Map((await tg(env, 'getForumTopicIconStickers')).map(x => [String(x.emoji).replace(/\ufe0f/g, ''), x.custom_emoji_id])); icons = {}; for (const [k, s] of Object.entries(ICON)) { const e = [...s].find(x => by.get(x)); if (e) icons[k] = by.get(e); } } catch (e) { oops(env, 'значки', e); }
  return icons || {};
}
// отказ из-за картинки или значков: можно попробовать иначе. Остальное (карточку удалили, бота закрыли, сеть) этим не лечится
const soft = e => e.code >= 400 && e.code < 500 && e.code !== 403 && e.code !== 429 && !/message (is not|to |can't|not found|identifier|is too long|text is|caption)|there is no|chat not found/i.test(e.text);
async function put(env, method, params, kb, files) {
  const I = await iconSet(env), go = i => tg(env, method, { ...params, ...(kb ? { reply_markup: { inline_keyboard: kb.map(r => r.map(({ icon, ...b }) => i[icon] ? { ...b, icon_custom_emoji_id: i[icon] } : b)) } } : {}) }, files);
  try { return await go(I); } catch (e) {
    if (!soft(e) || !kb || !kb.flat().some(b => I[b.icon])) throw e;
    const r = await go({}); icons = {}; await save(env, 'bot/icons.json', { at: now() }); return r; // без значков прошло — значит, дело было в них
  }
}

/* ---------- картинка карточки: первый раз Телеграм берёт её с сайта, дальше шлём по номеру файла ---------- */
let ids = null;
async function withPic(env, origin, f, send) { // send(ссылка на файл, вложение)
  const h = (await pics(env))[f] || '', type = /mp4$/.test(f) ? 'video/mp4' : 'image/jpeg'; ids ||= await read(env, 'bot/pics.json', {}); let err;
  for (const how of ['id', 'url', 'file']) {
    let ref = `${origin}/${f}?${h}`, files; if (how === 'id') { if (!ids[f] || ids[f][0] !== h) continue; ref = ids[f][1]; }
    if (how === 'file') { const r = await env.ASSETS.fetch('https://site/' + f); if (!r.ok) break; ref = 'attach://pic'; files = { pic: { data: await bytes(r, 2e7), name: f, type } }; }
    try {
      const r = await send(ref, files), x = r && (r.animation || r.video || r.document || (r.photo || []).at(-1));
      if (how !== 'id' && x && x.file_id) { ids[f] = [h, x.file_id]; await save(env, 'bot/pics.json', ids); } return r;
    } catch (e) { if (!soft(e)) throw e; err = e; }
  }
  throw err || new Error('нет картинки ' + f);
}

/* ---------- карточка. m — та, на которой нажали: меняем её, новых сообщений не плодим ---------- */
const bold = (t, L = []) => [{ type: 'bold', offset: 0, length: (t + '\n').indexOf('\n') }, ...L.map(x => ({ type: 'bold', offset: t.indexOf('\n' + x + '\n') + 1, length: x.length })).filter(x => x.offset)]; // заголовок — первая строка
export async function card(env, origin, id, v, m, step) { // step — сейчас на карточке картинка шага, её надо сменить обратно
  const { text, kb } = v, B = bold(text, v.heads), cap = { caption: text, caption_entities: B }, plain = { text, entities: B, link_preview_options: { is_disabled: true } }, f = v.pic || ((await pics(env))['hello.mp4'] ? 'hello.mp4' : 'hello.jpg'), kind = /mp4$/.test(f) ? 'animation' : 'photo';
  if (m && m.message_id) try {
    const at = { chat_id: id, message_id: m.message_id }; if (!(m.photo || m.animation || m.document)) return await put(env, 'editMessageText', { ...at, ...plain }, kb);
    if (v.pic || step) try { return await withPic(env, origin, f, (ref, files) => put(env, 'editMessageMedia', { ...at, media: { type: kind, media: ref, ...cap } }, kb, files)); } catch (e) { if (!soft(e)) throw e; oops(env, 'картинка ' + f, e); }
    return await put(env, 'editMessageCaption', { ...at, ...cap }, kb);
  } catch (e) { if (/not modified/.test(e.message)) return; if (e.code !== 400) throw e; } // карточку удалили или она слишком старая — пришлём новую
  try { return await withPic(env, origin, f, (ref, files) => put(env, kind === 'photo' ? 'sendPhoto' : 'sendAnimation', { chat_id: id, [kind]: ref, ...cap }, kb, files)); }
  catch (e) { if (e.code === 403) throw e; oops(env, 'карточка', e); return put(env, 'sendMessage', { chat_id: id, ...plain }, kb); }
}

/* ---------- экраны ---------- */
const rest = s => span(s).replace('минуту', 'минута'); // «осталась 21 минута», а не «21 минуту»
const to = (text, callback_data, icon) => ({ text, callback_data, icon }), web = (origin, text, go, icon, style) => ({ text, icon, web_app: { url: origin + '/' + (go ? '?go=' + go : '') }, ...(style ? { style } : {}) });
const open = (origin, go) => [web(origin, 'Открыть студию', go, 'open', 'danger')], back = (v = 'home', s = '') => [to('‹ Назад', v + s)], HOME = [to('На главную', 'new')];
const pager = (v, n, all, s = '') => [to('‹', `${v}:${n > 1 ? n - 1 : all}${s}`), to(`${n} из ${all}`, 'stay'), to('›', `${v}:${n < all ? n + 1 : 1}${s}`)];
const STEPS = [
  ['Выберите подарок', 'Откройте студию: там подарки, NFT и номера стран. Нажмите на любой, и ролик уже почти собран.'],
  ['Впишите ник и фото', 'Вкладка «Люди»: нажмите «Изменить», впишите ник и поставьте своё фото или подарок.'],
  ['Поменяйте сообщения и подарки', 'Вкладка «Чат»: нажмите на любое сообщение и впишите своё. Подарки меняются так же.'],
  ['Нажмите «Скачать»', 'Ролик соберётся и придёт сюда, в этот чат. Сохраните его в галерею и выложите со своей музыкой.']];
const FAQ = [
  ['Видео не скачивается', 'Внутри Телеграма ролик приходит файлом сюда, в этот чат. Нажмите «Скачать» и не сворачивайте студию, пока он собирается.\n\nЧтобы сохранить его в галерею, откройте файл в чате, нажмите «Поделиться» или три точки и выберите «Сохранить».\n\nЕсли сборка останавливается, выберите 720p.', 'Открыть студию', ''],
  ['Как поменять ник и фото', 'Вкладка «Люди»: нажмите на человека, впишите имя, поставьте фото из галереи или подарок.\n\nСвой ник достаточно вписать один раз, он подставится во все ролики.', 'Открыть студию', ''],
  ['Как добавить NFT по ссылке', 'Скопируйте ссылку на NFT, например t.me/nft/PlushPepe-22, и пришлите её сюда. Бот покажет подарок и кнопку «Сделать ролик с ним».\n\nВ студии ссылку можно вставить на вкладке «Подарки».', 'Открыть NFT', 'nft'],
  ['Студия не открывается', '1. Закройте студию и откройте снова кнопкой ниже.\n2. Обновите Телеграм.\n3. Включите или выключите VPN: бывает, мешает сеть.\n\nНе помогло? Напишите, какой у вас телефон и что видно на экране.', 'Открыть студию', '']];
const TERMS = [
  'Условия\n\n1. Студия работает внутри Телеграма. Пока она бесплатная, платить не нужно. Когда станет платной, вы покупаете доступ на указанный срок: один раз, криптовалютой через CryptoBot или xRocket, само ничего не списывается.\n\n2. Ролики постановочные. Нельзя выдавать их за настоящую переписку, чтобы обмануть людей, продавать несуществующее или выдавать себя за других.\n\n3. Доступ личный и открыт на одном устройстве. Передавать и перепродавать его, копировать код студии нельзя: доступ закроем без возврата.\n\n4. Если студия не работает, напишите нам: починим или вернём деньги.',
  'Что хранит бот\n\n1. Проекты остаются на вашем устройстве.\n\n2. Бот хранит ваш ID и имя, срок доступа, оплаты и дни, когда вы заходили. Время входа и тип устройства — двое суток. Ещё бонусные минуты, серию дней и кто кого пригласил.\n\n3. Ещё он 30 дней помнит, что вы делали в студии и в боте: какие разделы открывали, что добавляли в ролик, собралось ли видео, сколько времени провели. Это видит владелец студии. Тексты сообщений из роликов и ваши фото туда не попадают. Переписка, которую вы прислали для «Ролика из текста», хранится сутки и стирается, в админке её не видно.\n\n4. Вопросы в поддержку и ответы на них хранятся в боте.\n\n5. Готовый ролик 30 дней лежит в «Мои ролики». Если под кнопкой скачивания написано, что копию видит владелец студии, он тоже получает этот ролик.'];
const page = (n, all) => Math.min(Math.max(1, n || 1), all);
const VIEWS = { // (env, origin, кто, номер страницы, куда открыть студию)
  async home(env, origin, id, n, go) {
    const u = await getUser(env, id), p = await plan(env), b = await mine(env, id), boss = id === +env.ADMIN_ID, on = !!u && u.until > now(), first = fresh(p, b, u), left = b.bank + (first ? p.trial * 60 : 0), lite = !p.free && !on && !boss && left > 0, ok = p.free || on || boss || lite, w = ways(env); // lite — открыто на минуты
    return { text: ['Cove', p.hello || 'Ролики-переписки с подарками, NFT и номерами стран. Соберите в студии, а готовое видео придёт сюда.', p.free ? 'Сейчас студия бесплатная.' : on ? `Доступ открыт до ${date(u.until)}.` : lite ? `${first ? `Попробуйте бесплатно: ${span(left)} в студии.` : `Осталось: ${rest(left)} в студии.`}${p.open ? ' Часть NFT под замком, спам и 1080p закрыты. С полным доступом открыто всё.' : ' Спам и 1080p закрыты. С полным доступом открыто всё.'}` : !w.length ? 'Доступ выдаёт владелец студии. Напишите нам, и его откроют.' : `Доступ на ${days(p.days)}: ${usd(p.cents)}, без автосписания.`, ...(boss && p.pause ? ['Включена пауза: студию видите только вы.'] : [])].join('\n\n'), kb: [
      ...(ok ? [open(origin, go)] : []),
      ...(p.free || boss || (on && !w.length) ? [] : !w.length ? [[{ ...to('Попросить доступ', 'ask', 'ask'), style: 'success' }]] : [[{ ...to(`${on ? 'Продлить' : 'Купить доступ'} · ${usd(p.cents)}`, 'buy', 'pay'), style: 'success' }]]),
      ...(ok ? [[web(origin, 'Подарки', 'gifts', 'gifts'), web(origin, 'NFT', 'nft', 'nft')], [web(origin, 'Номера', 'nums', 'nums'), to('Мои ролики', 'mine', 'mine')]] : []),
      ...(ok || refs(p) || p.streak ? [[to('Ролик из текста', 'text', 'text'), ...(refs(p) || p.streak || lite ? [to('Бонусы', 'bonus', 'bonus')] : [])]] : []),
      [to('Как сделать', 'how', 'how'), to('Помощь', 'help', 'help')], ...(ok ? [] : [[to('Мои ролики', 'mine', 'mine')]]),
      ...(boss ? [[{ text: 'Админка', icon: 'admin', web_app: { url: origin + '/?to=admin' }, style: 'primary' }]] : [])] };
  },
  async how(env, origin, id, n) {
    n = page(n, 4); const P = await pics(env), pic = [1, 2, 3, 4].every(i => P[`how${i}.jpg`]) ? `how${n}.jpg` : undefined, s = pic ? '*' : ''; // нет хотя бы одной картинки — листаем только текст
    return { text: `Шаг ${n}. ${STEPS[n - 1][0]}\n\n${STEPS[n - 1][1]}`, pic, kb: [pager('how', n, 4, s), open(origin), back('home', s)] };
  },
  async mine(env, origin, id, n) {
    const L = (await env.DB.prepare('SELECT id, name, at FROM videos WHERE uid = ? AND file IS NOT NULL ORDER BY at DESC, rowid DESC LIMIT 8').bind(id).all()).results, all = Math.ceil(L.length / 4); n = page(n, all || 1);
    if (!L.length) return { text: 'Мои ролики\n\nЗдесь пока пусто. Соберите ролик в студии, и он появится в этом списке.', kb: [open(origin), back()] };
    const cut = s => { const a = [...(s || 'Ролик').replace(/\.\w+$/, '')]; return a.length > 26 ? a.slice(0, 25).join('') + '…' : a.join(''); };
    return { text: 'Мои ролики\n\nНажмите на ролик, и бот пришлёт его ещё раз. Они хранятся 30 дней.', kb: [...L.slice(n * 4 - 4, n * 4).map(v => [to(`${cut(v.name)} · ${short(v.at)}`, 'v:' + v.id)]), ...(all > 1 ? [pager('mine', n, all)] : []), back()] };
  },
  // минуты: сколько осталось, ссылка для друга, серия дней
  async bonus(env, origin, id) {
    const [u, p, b, bot] = await Promise.all([getUser(env, id), plan(env), mine(env, id), botName(env)]), on = !!u && u.until > now(), n = row(b), next = STREAK.find(x => x[0] > n) || STREAK[0], c = refs(p) ? await env.DB.prepare('SELECT COUNT(*) came, COALESCE(SUM(paid > 0), 0) done, COALESCE(SUM(EXISTS (SELECT 1 FROM orders o WHERE o.uid = bonus.uid AND o.done = 1)), 0) bought FROM bonus WHERE inviter = ?').bind(id).first() : {};
    return { text: ['Бонусы', p.free ? `Сейчас студия бесплатная${b.bank ? `. На потом у вас ${mins(Math.round(b.bank / 60))}` : ', а минуты копятся на потом'}.` : on ? `Доступ открыт до ${date(u.until)}. Бонусные минуты прибавляются к нему.` : b.bank ? `Осталось: ${rest(b.bank)} в студии. Время идёт, только пока она открыта.` : fresh(p, b, u) ? `Попробуйте бесплатно: ${span(p.trial * 60)} в студии. Время пойдёт, когда вы её откроете.` : 'Сейчас минут нет.',
      ...(refs(p) ? [`Друзья\nОтправьте свою ссылку. ${p.friend ? `Друг получит ${mins(p.friend)}, и вы столько же, когда он проведёт в студии три минуты. Покупать ничего не нужно. ` : ''}Друг должен быть новым.${p.friend ? ` За сутки считаем не больше ${FRIENDS} друзей.` : ''}${p.bring ? `\nА если друг купит доступ, вам ${p.friend ? 'ещё ' : ''}${days(p.bring)} полного доступа.` : ''}${c.came ? `\nПришло: ${c.came}${p.friend ? `, засчитано: ${c.done}` : ''}${c.bought ? `, купили: ${c.bought}` : ''}.` : ''}`] : []),
      ...(p.streak ? [`Серия дней\n${n ? `Сейчас ${days(n)} подряд. Через ${days(n < 14 ? next[0] - n : 3)} получите ${mins(next[1])}.` : 'Заходите каждый день.'}\n${STREAK.map(([d, m]) => `${days(d)}: ${mins(m)}`).join('\n')}\nПосле двух недель серия начинается заново.`] : [])].join('\n\n'), heads: ['Друзья', 'Серия дней'],
      kb: [...(refs(p) ? [[{ text: 'Позвать друга', url: shareOf(bot, b, p), style: 'success', icon: 'bonus' }], [{ text: 'Скопировать ссылку', copy_text: { text: linkOf(bot, b) } }]] : []), back()] };
  },
  text: (env, origin) => ({ text: 'Ролик из текста\n\nПришлите сюда переписку одним сообщением, и она сразу станет роликом. В начале строки пишите, кто говорит:\n\nя: привет, что делаешь?\nон: зашёл подарить тебе кое-что\nон: подарок: мишка\nя: ого, спасибо!\n\nПодарком может быть мишка, сердце, роза, торт или NFT по названию. Номер страны: «номер: Япония». Ник, фото и тему поменяете в студии.', kb: [[web(origin, 'Написать в студии', 'text', 'text')], back()] }),
  help: () => ({ text: 'Помощь\n\nВыберите вопрос или напишите нам.', kb: [...FAQ.map((q, i) => [to(q[0], 'faq:' + (i + 1))]), [to('Написать нам', 'ask', 'ask'), to('Условия', 'terms')], back()] }),
  faq(env, origin, id, n) { const q = FAQ[page(n, FAQ.length) - 1]; return { text: q[0] + '\n\n' + q[1], kb: [[web(origin, q[2], q[3], q[3] || 'open', 'danger')], [to('Написать нам', 'ask', 'ask')], back('help')] }; },
  terms: (env, origin, id, n) => ({ text: TERMS[page(n, 2) - 1], kb: [pager('terms', page(n, 2), 2), back('help')] }),
  async buy(env, origin, id) {
    const w = ways(env), p = await plan(env); if (p.free) return { text: 'Доступ\n\nСейчас студия бесплатная, платить не нужно.', kb: [open(origin), back()] };
    if (!w.length) return { text: 'Доступ\n\n' + (id === +env.ADMIN_ID ? 'Оплата ещё не подключена. Пришлите ключи:\n/cryptobot КЛЮЧ\n/xrocket КЛЮЧ' : 'Доступ выдаёт владелец студии. Напишите нам, и его откроют.'), kb: [...(id === +env.ADMIN_ID ? [] : [[to('Попросить доступ', 'ask', 'ask')]]), back()] };
    return { text: `Доступ на ${days(p.days)}\n\n${usd(p.cents)} криптовалютой, один раз: само ничего не спишется. Чем заплатите?`, kb: [...w.map(x => [to(x.name, 'pay:' + x.id)]), back()] };
  }
};
export const show = async (env, origin, id, view, m, n, step, go) => card(env, origin, id, await VIEWS[view](env, origin, id, n, go), m, step);
export const PAUSE = 'Обновляем студию. Загляните чуть позже.';
const closed = (env, origin, id, p, m, step) => card(env, origin, id, { text: 'Закрыто на обновление\n\n' + (p.pauseText || PAUSE).slice(0, 900), kb: [[to('Проверить снова', 'home')]] }, m, step);

/* ---------- обязательная подписка ---------- */
const gate = (env, origin, id, L, m, step) => card(env, origin, id, { text: `${L.length > 1 ? 'Подпишитесь на каналы' : 'Подпишитесь на канал'}\n\nСтудия открыта для подписчиков. Подпишитесь и нажмите «Я подписался».`, kb: [...L.map(c => [{ text: c.title, url: c.url }]), [{ ...to('Я подписался', 'sub', 'open'), style: 'success' }], [to('Помощь', 'help', 'help')]] }, m, step);
const FREE = ['help', 'faq', 'terms']; // помощь открыта и без подписки: вдруг не получается подписаться

/* ---------- подарок или NFT отдельным сообщением ---------- */
const shots = new Map(); // номера картинок, которые Телеграм уже видел
async function gift(env, origin, id, x) {
  const shut = x.kind === 'nft' && await isShut(env, id, x.id), kb = shut ? [[to(ways(env).length ? 'Купить доступ' : 'Попросить доступ', ways(env).length ? 'buy' : 'ask')], HOME] : [[web(origin, 'Сделать ролик с ним', 'gift:' + x.id, 'open', 'danger')], HOME]; if (x.kind !== 'nft') return card(env, origin, id, { text: `${x.name}\n\nПодарок за ${x.stars} ${plural(x.stars, 'звезду', 'звезды', 'звёзд')}. Откройте его в студии и соберите ролик.`, kb });
  const text = [`${x.name} #${x.num}`, '', ...[['Модель', x.model], ['Фон', x.backdrop], ['Узор', x.symbol]].filter(a => a[1]).map(a => a.join(': ')), ...(shut ? ['', 'Этот NFT откроется с полным доступом.'] : [])].join('\n'), cap = { chat_id: id, caption: text, caption_entities: bold(text) };
  try {
    const old = shots.get(x.id); if (old) try { return await put(env, 'sendPhoto', { ...cap, photo: old }, kb); } catch (e) { if (e.code !== 400) throw e; }
    const b = await picture(env, id, x.id), r = await put(env, 'sendPhoto', cap, kb, { photo: { data: b, name: x.id + '.webp', type: 'image/webp' } }), ph = (r.photo || []).at(-1); // картинку шлём файлом, без ссылок на чужой сайт
    if (ph) { if (shots.size > 500) shots.clear(); shots.set(x.id, ph.file_id); } return r;
  } catch (e) { if (e.code === 403) throw e; oops(env, 'картинка NFT', e); return put(env, 'sendMessage', { chat_id: id, text, entities: bold(text), link_preview_options: { is_disabled: true } }, kb); }
}
// человек на минутах: часть NFT под замком, и кнопка «Сделать ролик» его бы обманула
async function isShut(env, id, x) { const p = await plan(env), u = await getUser(env, id); return !p.free && p.open > 0 && id !== +env.ADMIN_ID && !(u && u.until > now()) && (!await find(env, x) || (await locked(env, p.open)).has(x)); }
async function byLink(env, origin, id, q) {
  tg(env, 'sendChatAction', { chat_id: id, action: 'upload_photo' }).catch(() => { });
  let x; try { x = await nft(env, id, q); } catch (e) { if (!e.status) oops(env, 'NFT', e); return put(env, 'sendMessage', { chat_id: id, text: e.status ? e.message : 'Не получилось загрузить NFT, попробуйте позже.' }, [HOME]); }
  return gift(env, origin, id, x);
}
// t.me/бот?start=tpl_gbear, gift_…, nft_plushpepe-22, gifts, songs, mine, help…
async function start(env, origin, id, q) {
  const m = /^(tpl|gift|nft)_([\w-]{1,60})$/.exec(q);
  if (m && m[1] === 'tpl') { const N = await names(env); if (Object.hasOwn(N, m[2])) return card(env, origin, id, { text: `${N[m[2]]}\n\nСценарий уже готов: впишите ник и свои слова, потом нажмите «Скачать».`, kb: [[web(origin, 'Открыть сценарий', 'tpl:' + m[2], 'open', 'danger')], HOME] }); }
  else if (m) { const x = await find(env, m[2]); return x ? gift(env, origin, id, x) : parse(m[2]) ? byLink(env, origin, id, m[2]) : show(env, origin, id, 'home'); }
  if (['mine', 'help', 'how', 'buy', 'bonus', 'text'].includes(q)) return show(env, origin, id, q);
  return show(env, origin, id, 'home', null, 0, false, /^(gifts|nft|nums)$/.test(q) ? q : '');
}

/* ---------- вопросы: человек пишет, хозяин отвечает на сообщение, ответ уходит человеку ---------- */
const ASK = 'Напишите вопрос одним сообщением. Можно приложить скриншот.', FROM = /^(Ответ|Сообщение) от студии/, HEAD = /^Вопрос(?: (\d+))? · ID (\d+)\n/;
const KIND = { photo: 'Фото', animation: 'Гифка', video: 'Видео', document: 'Файл', voice: 'Голосовое', video_note: 'Кружок', audio: 'Аудио', sticker: 'Стикер' };
const inside = m => { const kind = Object.keys(KIND).find(k => m[k]); return kind ? { kind, file: kind === 'photo' ? m.photo.at(-1).file_id : m[kind].file_id, cap: !/note|sticker/.test(kind) } : { kind: 'text', file: null }; };
const quiet = env => e => { if (e.code !== 403) oops(env, 'сообщение', e); }; // письмо не дошло — остальное всё равно делаем
const talks = new Map(), awaitText = id => { if (talks.size > 5000) talks.clear(); talks.set(id, now() + 900); }; // кто открыл «Ролик из текста»: 15 минут ждём переписку
const waiting = new Map(), albums = new Map(); // кто нажал «Написать нам» (15 минут) и чьи снимки пришли пачкой
const ask = (env, id) => { if (waiting.size > 5000) waiting.clear(); waiting.set(id, now() + 900); return tg(env, 'sendMessage', { chat_id: id, text: ASK, reply_markup: { force_reply: true, input_field_placeholder: 'Что случилось?' } }); };
async function question(env, m, text) {
  const id = m.from.id, boss = +env.ADMIN_ID, x = inside(m), t = now(), g = m.media_group_id; text = String(text || '').slice(0, 3000); waiting.delete(id);
  if (g && albums.has(g)) return tg(env, 'copyMessage', { chat_id: boss, from_chat_id: id, message_id: m.message_id, caption: albums.get(g) }).catch(e => oops(env, 'вопрос', e)); // остальные снимки той же пачки — к тому же вопросу
  if ((await env.DB.prepare('SELECT COUNT(*) n FROM asks WHERE uid = ? AND at > ?').bind(id, t - 3600).first()).n >= 20) return say(env, id, 'Мы уже видим ваши вопросы. Ответ придёт сюда.', [HOME]);
  const { id: n } = await env.DB.prepare('INSERT INTO asks (uid, at, text, file, kind) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(id, t, text || null, x.file, x.kind).first(), head = `Вопрос ${n} · ID ${id}\n${nameOf(m.from)}`;
  if (g) { if (albums.size > 200) albums.clear(); albums.set(g, head + `\n\nК вопросу ${n}`); }
  if (boss) try {
    const full = `${head}\n\n${text || KIND[x.kind] || 'Без текста'}\n\nЧтобы ответить, ответьте на это сообщение.`, one = x.cap && full.length <= 1024;
    if (!one) await say(env, boss, full); if (x.file) await tg(env, 'copyMessage', { chat_id: boss, from_chat_id: id, message_id: m.message_id, ...(x.cap ? { caption: one ? full : head } : {}) });
  } catch (e) { oops(env, 'вопрос', e); } // вопрос уже в базе: хозяин увидит его в пульте
  return say(env, id, 'Передали. Ответ придёт сюда.', [HOME]);
}
async function reply(env, m, n, uid) {
  const me = m.from.id, x = inside(m), text = m.text || m.caption || '', head = 'Ответ от студии' + (text ? ':\n\n' + text : ''), kb = [[to('Ответить', 'ask')]];
  try {
    if (!x.file) await put(env, 'sendMessage', { chat_id: uid, text: head.slice(0, 4096), link_preview_options: { is_disabled: true } }, kb);
    else { if (!x.cap || head.length > 1024) await say(env, uid, head.slice(0, 4096)); await put(env, 'copyMessage', { chat_id: uid, from_chat_id: me, message_id: m.message_id, ...(x.cap ? { caption: head.length > 1024 ? 'Ответ от студии' : head } : {}) }, kb); }
  } catch (e) { if (e.code !== 403) oops(env, 'ответ', e); return say(env, me, e.code === 403 ? 'Не дошло: человек закрыл бота.' : 'Не отправилось, попробуйте ещё раз.'); }
  const r = await env.DB.prepare("UPDATE asks SET answer = COALESCE(answer || char(10) || char(10), '') || ?1, answered = ?2 WHERE id = COALESCE(?3, (SELECT MAX(id) FROM asks WHERE uid = ?4 AND answered = 0)) AND uid = ?4").bind(text || KIND[x.kind] || '', now(), n || null, uid).run();
  if (!r.meta.changes) await env.DB.prepare("INSERT INTO asks (uid, at, kind, answer, answered) VALUES (?1, ?2, 'out', ?3, ?2)").bind(uid, now(), text || KIND[x.kind] || '').run(); // вопроса без ответа нет — это новое сообщение от студии
  return say(env, me, 'Ответ отправлен.');
}

/* ---------- что видно до «Старта» и в профиле бота ---------- */
export const ABOUT = {
  cmds: [['start', 'Главная'], ['how', 'Как сделать ролик'], ['text', 'Ролик из текста'], ['bonus', 'Бонусы и минуты'], ['mine', 'Мои ролики'], ['help', 'Помощь'], ['buy', 'Доступ и оплата'], ['terms', 'Условия'], ['id', 'Мой ID']].map(([command, description]) => ({ command, description })),
  boss: { command: 'admin', description: 'Админка' },
  text: 'Студия роликов-переписок с подарками, NFT и номерами стран.\n\nВыберите подарок, впишите свой ник и сообщения. Готовое видео в 1080p придёт сюда, в чат.\n\nПришлите ссылку на NFT, и он появится в вашем ролике.',
  short: 'Ролики-переписки с подарками, NFT и номерами стран. Готовое видео приходит в чат.'
};

/* ---------- что пришло от Телеграма ---------- */
const lately = new Map(); // непонятные сообщения: карточку шлём не чаще раза в 3 секунды
const again = id => { const t = Date.now(), a = lately.get(id) || 0; if (t - a < 3000) return true; if (lately.size > 5000) lately.clear(); lately.set(id, t); return false; };
async function pressed(env, origin, q) {
  const id = q.from.id, m = q.message, boss = id === +env.ADMIN_ID, d = q.data || '', done = (text, show_alert) => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text, show_alert: !!show_alert } : {}) }).catch(() => { });
  const [, view, n, step] = /^([a-z]+)(?::(\d+))?(\*)?$/.exec(d) || [], p = await plan(env); await addUser(env, id, nameOf(q.from)).run(); if (view || d === 'ask' || /^v:/.test(d)) await log(env, id, 'bot', view ? view : d === 'ask' ? 'ask' : 'video');
  if (p.pause && !boss) { await done('Пока закрыто'); return closed(env, origin, id, p, m, step); }
  const op = /^op:(-\d{5,18})$/.exec(d); if (op) { // бота сделали админом канала — хозяин нажал «Включить»
    if (!boss) return done(); const c = await addSub(env, p, op[1]); if (c.error) return done(c.error.slice(0, 190), true);
    await done('Включено'); return tg(env, 'editMessageText', { chat_id: id, message_id: m && m.message_id, text: `Готово. Без подписки на «${c.title}» студия не откроется. Вас это не касается.\n\nВыключить можно в админке или командой /sub off` }).catch(e => oops(env, 'подписка', e));
  }
  if (!boss && !FREE.includes(view) && d !== 'ask') { const L = await missing(env, id, p, d === 'sub'); if (L.length) { await done(d === 'sub' ? 'Подписки пока не видно. Подпишитесь и нажмите ещё раз' : '', d === 'sub'); return d === 'sub' ? undefined : gate(env, origin, id, L, m, step); } }
  if (!p.pause) { const t = await day(env, id, p); if (t) await say(env, id, t + '.', [[to('Мои бонусы', 'bonus')]]).catch(e => oops(env, 'серия', e)); }
  if (d === 'sub') { await done('Готово, студия открыта'); return show(env, origin, id, 'home', m); }
  if (view && Object.hasOwn(VIEWS, view)) { await done(); if (view === 'text') { waiting.delete(id); awaitText(id); } return show(env, origin, id, view, m, +n, !!step); }
  if (d === 'new') { await done(); return show(env, origin, id, 'home'); }
  if (d === 'ask') { await done(); return ask(env, id); }
  const lock = /^(shut|free):(\d{1,15})$/.exec(d); // письмо о попытке копирования: закрыть вход и открыть обратно
  if (lock) {
    if (!boss || +lock[2] === id) return done(); const shut = lock[1] === 'shut', u = +lock[2]; await env.DB.prepare(shut ? 'INSERT INTO bans (uid, at) VALUES (?1, ?2) ON CONFLICT DO NOTHING' : 'DELETE FROM bans WHERE uid = ?1 AND ?2 > 0').bind(u, now()).run();
    await tg(env, 'editMessageReplyMarkup', { chat_id: id, message_id: m && m.message_id, reply_markup: { inline_keyboard: [[shut ? { text: 'Открыть вход обратно', callback_data: 'free:' + u } : { text: 'Закрыть вход', callback_data: 'shut:' + u, style: 'danger' }]] } }).catch(() => { });
    return done(shut ? 'Вход закрыт' : 'Вход снова открыт');
  }
  const vid = /^v:([0-9a-f]{16})$/.exec(d);
  if (vid) {
    const x = await env.DB.prepare('SELECT file FROM videos WHERE id = ? AND uid = ? AND file IS NOT NULL').bind(vid[1], id).first(); if (!x) return done('Этого ролика уже нет: они хранятся 30 дней.', true);
    try { await tg(env, 'sendDocument', { chat_id: id, document: x.file }); return done('Ролик в чате'); } catch (e) { oops(env, 'мои ролики', e); return done('Не получилось отправить. Попробуйте ещё раз.', true); }
  }
  const k = /^(pay|chk):(cb|xr)$/.exec(d); if (!k) return done();
  if (p.free) { await done(); return show(env, origin, id, 'buy', m); }
  if (k[1] === 'pay') {
    let o; try { o = await order(env, id, k[2]); } catch (e) { oops(env, 'счёт', e); return done('Счёт не создался. Попробуйте ещё раз или выберите другой способ.', true); }
    await done(); return card(env, origin, id, { text: `Счёт на ${usd(o.cents)}\n\n${PAY[k[2]].name}, действует час. После оплаты доступ откроется сам в течение минуты.`, kb: [[{ text: `Оплатить ${usd(o.cents)}`, url: o.url, icon: 'pay', style: 'success' }], [to('Я оплатил', 'chk:' + k[2])], back('buy')] }, m);
  }
  await settle(env, origin, DAY, id); const o = await env.DB.prepare('SELECT done FROM orders WHERE uid = ? AND prov = ? ORDER BY at DESC LIMIT 1').bind(id, k[2]).first(); // счёт мог успеть проверить и сам бот
  if (!o || !o.done) return done('Оплату пока не видно. Если вы только что заплатили, подождите минуту: доступ откроется сам.', true);
  await done(); return show(env, origin, id, 'home', m);
}
export async function onUpdate(env, origin, up) {
  if (up.callback_query) return pressed(env, origin, up.callback_query);
  const j = up.my_chat_member; if (j) { // хозяин сделал бота админом канала: предлагаем включить подписку
    const st = x => x && x.status === 'administrator'; if (!j.from || j.from.id !== +env.ADMIN_ID || !/^(channel|supergroup)$/.test(j.chat.type) || !st(j.new_chat_member) || st(j.old_chat_member) || (await plan(env)).subs.some(c => c.id === j.chat.id)) return;
    return say(env, j.from.id, `Бот теперь админ канала «${j.chat.title || 'без названия'}».\n\nПускать в студию только его подписчиков?`, [[{ text: 'Включить', callback_data: 'op:' + j.chat.id, style: 'success' }]]);
  }
  const m = up.message; if (!m || !m.from || m.from.is_bot || m.chat.type !== 'private') return;
  const id = m.from.id, boss = id === +env.ADMIN_ID, body = m.text || m.caption || '', [c0, ...a] = (m.text || '').trim().split(/\s+/), cmd = c0[0] === '/' ? c0.split('@')[0].toLowerCase() : '', re = m.reply_to_message, was = re && (re.text || re.caption) || '', p = await plan(env), ref = cmd === '/start' && (/^r_([0-9a-f]{10})$/.exec(a[0] || '') || [])[1], first = ref && !await getUser(env, id);
  await addUser(env, id, nameOf(m.from)).run(); if (ref) { const t = await invited(env, id, ref, first, p); if (t) await say(env, id, t).catch(quiet(env)); } // до проверки подписки: иначе приглашение потеряется
  if (cmd) waiting.delete(id); if (cmd) await log(env, id, 'bot', cmd + (cmd === '/start' && /^[\w-]{1,64}$/.test(a[0] || '') ? ' ' + a[0] : ''));
  if (boss) { if (cmd && await admin(env, origin, id, cmd, a) !== false) return; const q = HEAD.exec(was); if (q) return reply(env, m, +q[1], +q[2]); }
  else if (p.pause) return again(id) ? undefined : closed(env, origin, id, p);
  if (!boss && (!cmd || ['/start', '/mine', '/how', '/buy', '/text', '/bonus'].includes(cmd)) && !(/^Напишите вопрос/.test(was) || FROM.test(was) || waiting.get(id) > now() || albums.has(m.media_group_id))) { const L = await missing(env, id, p); if (L.length) return again(id) ? undefined : gate(env, origin, id, L); }
  const gift = await day(env, id, p); if (gift) await say(env, id, gift + '.', [[to('Мои бонусы', 'bonus')]]).catch(quiet(env));
  if (cmd === '/start') return start(env, origin, id, a[0] || '');
  if (cmd === '/text') awaitText(id); if (['/mine', '/how', '/terms', '/buy', '/text', '/bonus'].includes(cmd)) return show(env, origin, id, cmd.slice(1));
  if (cmd === '/id') return say(env, id, 'Ваш ID: ' + id);
  if (['/help', '/paysupport', '/support'].includes(cmd)) return a.length ? question(env, m, a.join(' ')) : show(env, origin, id, 'help');
  if (!cmd && (/^Напишите вопрос/.test(was) || (!boss && FROM.test(was)) || waiting.get(id) > now() || albums.has(m.media_group_id))) return question(env, m, body);
  const hot = talks.get(id) > now(); if (!cmd && m.text && isTalk(m.text, hot)) { talks.delete(id); await log(env, id, 'bot', 'talk'); return card(env, origin, id, { text: 'Ролик из текста\n\nСобрали из вашей переписки. Откройте и проверьте: ник, фото, тему и подарки можно поменять.', kb: [[web(origin, 'Открыть ролик', 'text:' + await keepText(env, id, m.text), 'open', 'danger')], HOME] }); }
  // ссылка может быть спрятана под словом или прийти в пересланном сообщении
  const hidden = [...(m.entities || []), ...(m.caption_entities || [])].map(e => e.url).filter(Boolean).join(' '), link = linkIn(body) || linkIn(hidden) || (/^[^\n]{3,60}[#№]\s*\d{1,7}$|^[a-z0-9]{3,40}-\d{1,7}$/i.test(body.trim()) && parse(body)); if (link && !cmd) { await log(env, id, 'bot', 'link'); return byLink(env, origin, id, link); }
  if (hot && m.text && !cmd) return say(env, id, 'Не вижу, кто говорит. Начинайте каждую строку так:\n\nя: привет\nон: держи подарок\nон: подарок: мишка\n\nПришлите переписку ещё раз одним сообщением.', [HOME]);
  if (!again(id)) return show(env, origin, id, 'home');
}
